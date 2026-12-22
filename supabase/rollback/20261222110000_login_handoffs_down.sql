-- Rollback for 20261222110000_login_handoffs. Nothing is lost: every code lives a minute.
begin;
drop function if exists public.consume_login_handoff(text);
drop function if exists public.create_login_handoff(uuid, text);
drop table if exists public.login_handoffs;
commit;
