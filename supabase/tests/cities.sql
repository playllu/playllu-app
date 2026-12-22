-- =============================================================================
-- CITIES — a city is a row, a game is where its venue is, and a Prague credit
-- cannot reach a game priced in another currency.
--
-- Run:  node supabase/tests/run.mjs cities
-- =============================================================================
begin;

create temp table _results (
  seq serial primary key, label text, passed boolean, detail text
) on commit drop;

create function pg_temp.ok(cond boolean, label text, detail text default '')
returns void language plpgsql security definer as $$
begin
  insert into _results (label, passed, detail) values (label, coalesce(cond, false), detail);
end $$;

create function pg_temp.act_as(p_uid uuid)
returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
end $$;

create function pg_temp.act_as_anon()
returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
end $$;

create function pg_temp.probe(sql text)
returns text language plpgsql as $$
declare n integer;
begin
  -- `count(_p::text)`, never `count(*)` — see cancel_guests.sql.
  execute 'with _p as (' || sql || ') select count(_p::text) from _p' into n;
  return 'rows:' || n;
exception
  when insufficient_privilege then return 'denied';
  when others then
    if sqlstate = 'P0001' then return 'raise:' || sqlerrm; end if;
    return 'error:' || sqlstate;
end $$;

create function pg_temp.ok_probe(sql text, expected text, label text)
returns void language plpgsql as $$
declare r text;
begin
  r := pg_temp.probe(sql);
  perform pg_temp.ok(r = expected, label, r);
end $$;

-- --- fixtures ----------------------------------------------------------------

insert into auth.users (id, email) values
  ('c1000000-0000-0000-0000-000000000001', 'city-1@test.invalid'),
  ('c1000000-0000-0000-0000-000000000002', 'city-2@test.invalid');

insert into public.players (id, nickname, email, auth_user_id) values
  ('c2000000-0000-0000-0000-000000000001', 'CityOne', 'city-1@test.invalid', 'c1000000-0000-0000-0000-000000000001'),
  ('c2000000-0000-0000-0000-000000000002', 'CityTwo', 'city-2@test.invalid', 'c1000000-0000-0000-0000-000000000002');

insert into public.venues (id, name, city) values
  ('c3000000-0000-0000-0000-000000000001', 'City Prague Pitch', 'prague'),
  ('c3000000-0000-0000-0000-000000000002', 'City Zurich Pitch', 'zurich');

insert into public.cities (slug, name, country_code, currency, time_zone, locales, default_locale, sports, status)
values ('testville', 'Testville', 'CZ', 'CZK', 'Europe/Prague', array['en'], 'en', array['football'], 'draft');

-- =============================================================================
-- WHO SEES A CITY
-- =============================================================================

select pg_temp.act_as_anon();
select pg_temp.ok_probe($q$select slug from public.cities where slug in ('prague','zurich','bangkok')$q$,
  'rows:3', 'a signed-out visitor sees live and coming cities');
select pg_temp.ok_probe($q$select slug from public.cities where slug = 'testville'$q$,
  'rows:0', 'but not a draft');
select pg_temp.ok_probe($q$insert into public.cities (slug, name, country_code, currency, time_zone, locales, default_locale, sports) values ('hack', 'Hack', 'CZ', 'CZK', 'Europe/Prague', array['en'], 'en', array['football']) returning slug$q$,
  'denied', 'and cannot create one');
select pg_temp.ok_probe($q$select public.set_home_city('prague')$q$, 'denied', 'nor choose a home city');
reset role;

-- =============================================================================
-- A CITY MUST MAKE SENSE
-- =============================================================================

select pg_temp.ok_probe($q$insert into public.cities (slug, name, country_code, currency, time_zone, locales, default_locale, sports) values ('nowhere', 'Nowhere', 'CZ', 'CZK', 'Europe/Pragu', array['en'], 'en', array['football']) returning slug$q$,
  'raise:CITY_TIME_ZONE_UNKNOWN', 'a misspelled time zone is refused');
select pg_temp.ok_probe($q$insert into public.cities (slug, name, country_code, currency, time_zone, locales, default_locale, sports) values ('nowhere', 'Nowhere', 'CZ', 'CZK', 'Europe/Prague', array['en'], 'cs', array['football']) returning slug$q$,
  'error:23514', 'so is a default language the city does not list');
select pg_temp.ok_probe($q$update public.cities set coming_sports = array['football'] where slug = 'prague' returning slug$q$,
  'error:23514', 'a sport is played or coming, not both');
select pg_temp.ok_probe($q$insert into public.venues (name, city) values ('Lost Pitch', 'atlantis') returning id$q$,
  'error:23503', 'a venue cannot be in a city that does not exist');

-- =============================================================================
-- A GAME IS WHERE ITS VENUE IS
-- =============================================================================

insert into public.games (id, venue, venue_id, starts_at, capacity, price_czk, status) values
  ('c4000000-0000-0000-0000-000000000001', 'City Prague Pitch', 'c3000000-0000-0000-0000-000000000001', now() + interval '2 days', 10, 180, 'published'),
  ('c4000000-0000-0000-0000-000000000002', 'City Zurich Pitch', 'c3000000-0000-0000-0000-000000000002', now() + interval '2 days', 10, 20, 'draft');

select pg_temp.ok((select city from public.games where id = 'c4000000-0000-0000-0000-000000000001') = 'prague',
  'a Prague game publishes exactly as before');
select pg_temp.ok((select sport from public.games where id = 'c4000000-0000-0000-0000-000000000001') = 'football',
  'and is football without anyone saying so');
select pg_temp.ok((select city from public.games where id = 'c4000000-0000-0000-0000-000000000002') = 'zurich',
  'a game at a Zurich venue is a Zurich game, though nobody named the city');

update public.games set city = 'prague' where id = 'c4000000-0000-0000-0000-000000000002';
select pg_temp.ok((select city from public.games where id = 'c4000000-0000-0000-0000-000000000002') = 'zurich',
  'and cannot be moved to Prague by hand');

-- =============================================================================
-- THE MONEY GUARD
-- =============================================================================

select pg_temp.ok_probe($q$update public.games set status = 'published' where id = 'c4000000-0000-0000-0000-000000000002' returning id$q$,
  'raise:CITY_PAYMENTS_NOT_READY', 'a game priced in francs cannot be published while credits are crowns');
select pg_temp.ok_probe($q$update public.games set venue_id = 'c3000000-0000-0000-0000-000000000002' where id = 'c4000000-0000-0000-0000-000000000001' returning id$q$,
  'raise:CITY_PAYMENTS_NOT_READY', 'nor can a published Prague game be moved to a Zurich venue');

-- =============================================================================
-- A PLAYER'S CITY
-- =============================================================================

select pg_temp.ok((select home_city is null from public.players where nickname = 'CityOne'),
  'a new player has no city until they choose');

select pg_temp.act_as('c1000000-0000-0000-0000-000000000001');
select pg_temp.ok_probe($q$select public.set_home_city('prague')$q$, 'rows:1', 'a player chooses Prague');
select pg_temp.ok_probe($q$select public.set_home_city('zurich')$q$, 'raise:CITY_NOT_AVAILABLE', 'but not a city that is still coming');
select pg_temp.ok_probe($q$select public.set_home_city('atlantis')$q$, 'raise:CITY_NOT_AVAILABLE', 'nor one that does not exist');
select pg_temp.ok_probe($q$update public.players set home_city = 'zurich' where nickname = 'CityOne' returning id$q$,
  'denied', 'and cannot write it around the function');
reset role;

select pg_temp.ok((select home_city from public.players where nickname = 'CityOne') = 'prague', 'the choice is kept');
select pg_temp.ok((select home_city is null from public.players where nickname = 'CityTwo'), 'and nobody else''s moved');

select seq, label, case when passed then 'PASS' else 'FAIL' end as result, detail
from _results order by seq;

select count(*) as total,
       count(*) filter (where passed) as passed,
       count(*) filter (where not passed) as failed,
       case when count(*) filter (where not passed) = 0
            then 'ALL PASS' else 'HAS FAILURES' end as summary
from _results;

rollback;
