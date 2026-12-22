-- Rollback for 20261222100000_cities.
--
-- `games.city`, `venues.city` and `credit_topups.city` were there before and
-- keep their values. What is lost is each player's chosen city.
begin;
drop trigger if exists games_follow_city on public.games;
drop function if exists public.games_follow_city();
drop function if exists public.set_home_city(text);
alter table public.players drop column if exists home_city;
alter table public.games drop constraint if exists games_sport_catalog, drop column if exists sport;
drop index if exists public.games_city_starts_at_idx;
alter table public.credit_topups drop constraint if exists credit_topups_city_fkey;
alter table public.venues drop constraint if exists venues_city_fkey;
alter table public.games drop constraint if exists games_city_fkey;
drop table if exists public.cities;
drop function if exists public.cities_check_time_zone();
commit;
