-- =============================================================================
-- PLAYLLU, STEP 2 — cities are data.
--
-- One app and one database serve every city. Until now a city was a word
-- ('prague') on games and venues that nothing checked, and its currency and
-- time zone were written into the code. This file gives the word a row.
--
--   * `public.cities`       — name, country, currency, time zone, languages,
--                             sports and status. A new city is a new row.
--   * `games.city`, `venues.city`, `credit_topups.city` must name a real city.
--   * A GAME IS WHERE ITS VENUE IS. `games.city` follows `venues.city`, so no
--     form, weekly copy or admin call can put a Zurich game on Prague's list.
--   * `games.sport`         — football unless said otherwise.
--   * `players.home_city`   — whose games a player sees first. Everyone who
--     signed up before this file plays in Prague, so nobody is asked.
--   * `set_home_city(slug)` — the player's own choice, and only their own.
--
-- THE MONEY GUARD. Prices, passes and credits are whole crowns in columns
-- named `_czk`, and one credit buys one seat in any game. Until money carries
-- its currency, a game in a city that does not use CZK could be paid for with
-- a Prague credit. So such a game may be drafted and may not be published:
-- CITY_PAYMENTS_NOT_READY. The money step removes this guard; nothing else may.
--
-- ADDITIVE. The code deployed today neither reads nor writes anything here,
-- and Prague behaves exactly as before.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Cities
-- -----------------------------------------------------------------------------

create table public.cities (
  slug text primary key,
  name text not null,
  country_code text not null,
  currency text not null,
  time_zone text not null,
  locales text[] not null,
  default_locale text not null,
  -- Played now, and announced for later. Bangkok plays volleyball and has
  -- football coming.
  sports text[] not null,
  coming_sports text[] not null default '{}',
  -- draft: admins only · coming_soon: on the landing page, no games ·
  -- live: open · paused: hidden, everything kept.
  status text not null default 'draft',
  sort integer not null default 100,
  created_at timestamptz not null default now(),

  -- The slug is an address (`playllu.com/<slug>` and `<slug>.playllu.com`).
  constraint cities_slug_format check (slug ~ '^[a-z][a-z0-9-]{1,38}[a-z0-9]$'),
  constraint cities_name_length check (char_length(name) between 1 and 60),
  constraint cities_country_format check (country_code ~ '^[A-Z]{2}$'),
  constraint cities_currency_format check (currency ~ '^[A-Z]{3}$'),
  constraint cities_status_catalog check (status in ('draft', 'coming_soon', 'live', 'paused')),
  constraint cities_sports_catalog check (
    cardinality(sports) > 0 and sports <@ array['football', 'volleyball', 'basketball']),
  constraint cities_coming_sports_catalog check (
    coming_sports <@ array['football', 'volleyball', 'basketball'] and not coming_sports && sports),
  constraint cities_default_locale_listed check (default_locale = any (locales))
);

comment on table public.cities is
  'Every city Playllu runs in. Public read except drafts; no client writes.';

alter table public.cities enable row level security;

create policy cities_select_public on public.cities
  for select to anon, authenticated
  using (status in ('coming_soon', 'live'));

grant select on public.cities to anon, authenticated;
grant select on public.cities to service_role;

-- A time zone Postgres does not know would fail on the first game, at read
-- time, in front of a player. A CHECK cannot look one up, so a trigger does.
create function public.cities_check_time_zone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = new.time_zone) then
    raise exception 'CITY_TIME_ZONE_UNKNOWN' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger cities_time_zone
  before insert or update of time_zone on public.cities
  for each row execute function public.cities_check_time_zone();

revoke all on function public.cities_check_time_zone() from public, anon, authenticated;

insert into public.cities
  (slug, name, country_code, currency, time_zone, locales, default_locale, sports, coming_sports, status, sort)
values
  ('prague',  'Prague',  'CZ', 'CZK', 'Europe/Prague', array['en','cs','ru','uk'], 'cs', array['football'],   '{}',              'live',        10),
  ('zurich',  'Zurich',  'CH', 'CHF', 'Europe/Zurich', array['en'],                'en', array['football'],   '{}',              'coming_soon', 20),
  ('bangkok', 'Bangkok', 'TH', 'THB', 'Asia/Bangkok',  array['en'],                'en', array['volleyball'], array['football'], 'coming_soon', 30);

-- -----------------------------------------------------------------------------
-- 2. The words that already name a city must name a real one
-- -----------------------------------------------------------------------------

-- Nothing checked this word before, and the repo's own fixtures spelled it
-- 'Praha' in places. The two known spellings become the slug; anything else
-- stops the migration at the constraint below, whole, for a person to look at.
update public.games set city = 'prague' where city <> 'prague' and lower(btrim(city)) in ('praha', 'prague');
update public.venues set city = 'prague' where city <> 'prague' and lower(btrim(city)) in ('praha', 'prague');
update public.credit_topups set city = 'prague' where city <> 'prague' and lower(btrim(city)) in ('praha', 'prague');

alter table public.games
  add constraint games_city_fkey foreign key (city) references public.cities (slug);
alter table public.venues
  add constraint venues_city_fkey foreign key (city) references public.cities (slug);
alter table public.credit_topups
  add constraint credit_topups_city_fkey foreign key (city) references public.cities (slug);

-- A city page reads one city's coming games, in kick-off order.
create index games_city_starts_at_idx on public.games (city, starts_at);

alter table public.games
  add column sport text not null default 'football',
  add constraint games_sport_catalog check (sport in ('football', 'volleyball', 'basketball'));

-- -----------------------------------------------------------------------------
-- 3. A game is where its venue is, and the money guard
-- -----------------------------------------------------------------------------

create function public.games_follow_city()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_city text;
  v_currency text;
begin
  if new.venue_id is not null then
    select v.city into v_city from public.venues v where v.id = new.venue_id;
    new.city := coalesce(v_city, new.city);
  end if;

  if new.status in ('published', 'full') then
    select c.currency into v_currency from public.cities c where c.slug = new.city;
    if v_currency is distinct from 'CZK' then
      raise exception 'CITY_PAYMENTS_NOT_READY' using errcode = 'P0001';
    end if;
  end if;

  return new;
end $$;

create trigger games_follow_city
  before insert or update of venue_id, city, status on public.games
  for each row execute function public.games_follow_city();

revoke all on function public.games_follow_city() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. A player's city
-- -----------------------------------------------------------------------------

-- Filled through a DEFAULT, then the default goes: every existing player is
-- given Prague without an UPDATE (which would move everyone's `updated_at`),
-- and a new player starts with none and is asked once.
alter table public.players
  add column home_city text default 'prague' references public.cities (slug);
alter table public.players alter column home_city drop default;

grant select (home_city) on public.players to authenticated;

create function public.set_home_city(p_city text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player uuid;
begin
  select p.id into v_player
    from public.players p
   where p.auth_user_id = auth.uid() and p.deleted_at is null;
  if v_player is null then
    raise exception 'NOT_A_PLAYER' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.cities c where c.slug = p_city and c.status = 'live') then
    raise exception 'CITY_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  update public.players set home_city = p_city where id = v_player;
  return p_city;
end $$;

revoke all on function public.set_home_city(text) from public, anon;
grant execute on function public.set_home_city(text) to authenticated;

-- -----------------------------------------------------------------------------
-- VERIFICATION — SHAPE ONLY.
-- -----------------------------------------------------------------------------

do $$
begin
  if (select count(*) from public.cities where status = 'live') <> 1 then
    raise exception 'cities: exactly one city should be live, Prague';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.cities'::regclass) then
    raise exception 'cities: row level security is off';
  end if;
  if has_table_privilege('anon', 'public.cities', 'insert')
     or has_table_privilege('authenticated', 'public.cities', 'update') then
    raise exception 'cities: a player can write a city';
  end if;
  if exists (select 1 from public.players where home_city is distinct from 'prague') then
    raise exception 'cities: an existing player was not given Prague';
  end if;
  if has_function_privilege('anon', 'public.set_home_city(text)', 'execute') then
    raise exception 'cities: a signed-out visitor can set a home city';
  end if;
  if has_column_privilege('authenticated', 'public.players', 'home_city', 'update') then
    raise exception 'cities: home_city can be written without its function';
  end if;
end $$;
