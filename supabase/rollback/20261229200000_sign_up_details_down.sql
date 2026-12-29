-- Undoes 20261229200000_sign_up_details.sql. What players answered is dropped.
-- Put Hraj Fotbal's sign-up back first: Playllu's calls `complete_signup_v3`.
begin;

drop trigger if exists players_forget_on_delete on public.players;
drop function if exists public.players_forget_on_delete();
drop function if exists public.complete_signup_v3(
  text, boolean, boolean, text, text, public.skill_level, boolean, text, text, text[], text);
alter table public.players
  drop constraint if exists players_gender_catalog,
  drop constraint if exists players_sports_catalog,
  drop column if exists gender,
  drop column if exists sports;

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

  if not exists (select 1 from public.cities c where c.slug = p_city and c.status = 'live') then
    raise exception 'CITY_NOT_AVAILABLE' using errcode = 'P0001';
  end if;

  update public.players set home_city = p_city where id = v_player;
  return p_city;
end $$;

commit;
