-- =============================================================================
-- LOGIN HANDOFFS — a code works once, for a minute, and only for the server.
--
-- Run:  node supabase/tests/run.mjs login_handoffs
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

insert into auth.users (id, email) values ('d1000000-0000-0000-0000-000000000001', 'handoff@test.invalid');

select public.create_login_handoff('d1000000-0000-0000-0000-000000000001', repeat('a', 64));
select pg_temp.ok(public.consume_login_handoff(repeat('b', 64)) is null, 'a code nobody issued is worth nothing');
select pg_temp.ok(public.consume_login_handoff(repeat('a', 64)) = 'd1000000-0000-0000-0000-000000000001', 'the right code names its player');
select pg_temp.ok(public.consume_login_handoff(repeat('a', 64)) is null, 'and not a second time');

select public.create_login_handoff('d1000000-0000-0000-0000-000000000001', repeat('c', 64));
update public.login_handoffs set expires_at = now() - interval '1 second' where code_hash = repeat('c', 64);
select pg_temp.ok(public.consume_login_handoff(repeat('c', 64)) is null, 'an expired code is refused');

select pg_temp.ok_probe($q$select public.create_login_handoff('d1000000-0000-0000-0000-000000000001', 'the code itself')$q$,
  'error:23514', 'an unhashed code cannot be stored');

select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select pg_temp.ok_probe($q$select public.consume_login_handoff(repeat('a', 64))$q$, 'denied', 'a player cannot exchange a code');
select pg_temp.ok_probe($q$select public.create_login_handoff('d1000000-0000-0000-0000-000000000001', repeat('e', 64))$q$, 'denied', 'nor issue one');
select pg_temp.ok_probe($q$select code_hash from public.login_handoffs$q$, 'denied', 'nor read them');
reset role;

select seq, label, case when passed then 'PASS' else 'FAIL' end as result, detail
from _results order by seq;

select count(*) as total,
       count(*) filter (where passed) as passed,
       count(*) filter (where not passed) as failed,
       case when count(*) filter (where not passed) = 0
            then 'ALL PASS' else 'HAS FAILURES' end as summary
from _results;

rollback;
