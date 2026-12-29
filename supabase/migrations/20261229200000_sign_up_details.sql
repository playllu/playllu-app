-- =============================================================================
-- Sign-up asks where you play (REQUESTS.md row 488, 29 Dec 2026).
--
--   * `players.sports`  — which of the city's sports somebody plays.
--   * `players.gender`  — asked only where volleyball is played, and
--     'undisclosed' is an answer: null means nobody asked yet.
--   * `complete_signup_v3` — v2, plus the city and these two, in one
--     transaction. v2 is untouched: Hraj Fotbal still calls it.
--   * A home city may be one that is coming soon, so an opening city already
--     knows who is waiting for it.
--
-- PRIVATE. A player reads their own row and the admin panel reads all of them.
-- Neither column is in `public_player_profile` or in any lineup.
--
-- ADDITIVE. The code deployed today neither reads nor writes any of this.
-- =============================================================================

alter table public.players
  add column sports text[] not null default '{}',
  add column gender text,
  add constraint players_sports_catalog check (sports <@ array['football', 'volleyball', 'basketball']),
  add constraint players_gender_catalog check (gender in ('female', 'male', 'other', 'undisclosed'));

comment on column public.players.gender is
  'Asked where volleyball is played. undisclosed = asked and declined, null = never asked.';

-- The same pair of locks as country and skill_level: own row by policy, these
-- columns by grant.
grant select (sports, gender) on public.players to authenticated;
grant update (sports, gender) on public.players to authenticated;

create function public.complete_signup_v3(
  p_nickname          text,
  p_gdpr_consent      boolean,
  p_tos_accepted      boolean,
  p_tos_version       text,
  p_country           text,
  p_skill_level       public.skill_level,
  p_marketing_opt_in  boolean default false,
  p_phone             text default null,
  p_city              text default null,
  p_sports            text[] default '{}',
  p_gender            text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new boolean := not exists (select 1 from public.players p where p.auth_user_id = auth.uid());
  v_player_id uuid;
begin
  -- Null is allowed: a link opened from a mail sent before this existed still
  -- has to work, and that player is asked for a city on the landing page.
  if p_city is not null and not exists (
    select 1 from public.cities c where c.slug = p_city and c.status in ('live', 'coming_soon')
  ) then
    raise exception 'CITY_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  v_player_id := public.complete_signup_v2(
    p_nickname, p_gdpr_consent, p_tos_accepted, p_tos_version,
    p_country, p_skill_level, p_marketing_opt_in, p_phone);

  -- Only for the row this call made. A second submit returns the account as it
  -- is and must not undo a change made since.
  if v_new then
    update public.players
       set home_city = p_city, sports = coalesce(p_sports, '{}'), gender = p_gender
     where id = v_player_id;
  end if;

  return v_player_id;
end $$;

revoke all on function public.complete_signup_v3(
  text, boolean, boolean, text, text, public.skill_level, boolean, text, text, text[], text) from public, anon;
grant execute on function public.complete_signup_v3(
  text, boolean, boolean, text, text, public.skill_level, boolean, text, text, text[], text) to authenticated, service_role;

create or replace function public.set_home_city(p_city text)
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

  if not exists (select 1 from public.cities c where c.slug = p_city and c.status in ('live', 'coming_soon')) then
    raise exception 'CITY_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  update public.players set home_city = p_city where id = v_player;
  return p_city;
end $$;

-- Deleting an account clears what it says about the person. A trigger rather
-- than a third copy of `delete_player_account`, which would then have to be
-- kept in step.
create function public.players_forget_on_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.gender := null;
  new.sports := '{}';
  return new;
end $$;

create trigger players_forget_on_delete
  before update of deleted_at on public.players
  for each row when (new.deleted_at is not null)
  execute function public.players_forget_on_delete();

revoke all on function public.players_forget_on_delete() from public, anon, authenticated;

do $$
begin
  if has_column_privilege('anon', 'public.players', 'gender', 'select') then
    raise exception 'sign_up_details: a signed-out visitor can read gender';
  end if;
  if has_column_privilege('authenticated', 'public.players', 'home_city', 'update') then
    raise exception 'sign_up_details: home_city can be written without its function';
  end if;
end $$;
