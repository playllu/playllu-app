-- =============================================================================
-- SIGN-UP DETAILS — a new player's city, sports and gender, and who sees them.
--
-- Run:  node supabase/tests/run.mjs sign_up_details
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

create function pg_temp.sign_up(n text, extra text default '') returns text language sql as $$
  select pg_temp.probe(format(
    $q$select public.complete_signup_v3(%L, true, true, 'v1', 'TH', 'beginner', false, '+66800000000'%s) as r$q$, n, extra)) $$;

insert into auth.users (id, email) values
  ('e1000000-0000-0000-0000-000000000001', 'su-1@test.invalid'),
  ('e1000000-0000-0000-0000-000000000002', 'su-2@test.invalid');

select pg_temp.act_as('e1000000-0000-0000-0000-000000000001');
select pg_temp.ok(pg_temp.sign_up('SuOne', $$, 'atlantis'$$) = 'raise:CITY_NOT_AVAILABLE', 'an unknown city is refused');
select pg_temp.ok(pg_temp.sign_up('SuOne', $$, 'bangkok', array['chess']$$) = 'error:23514', 'so is an unknown sport');
select pg_temp.ok(pg_temp.sign_up('SuOne', $$, 'bangkok', array['volleyball'], 'robot'$$) = 'error:23514', 'and an unknown gender');
reset role;
select pg_temp.ok(not exists (select 1 from public.players where nickname = 'SuOne'), 'a refused sign-up leaves no account behind');

select pg_temp.act_as('e1000000-0000-0000-0000-000000000001');
select pg_temp.ok(pg_temp.sign_up('SuOne', $$, 'bangkok', array['volleyball','football'], 'female'$$) = 'rows:1', 'a full sign-up works');
select pg_temp.ok((select home_city = 'bangkok' and sports = array['volleyball','football'] and gender = 'female' and skill_level = 'beginner'
    from public.players where nickname = 'SuOne'), 'and the player reads back all of it');
select pg_temp.ok(pg_temp.sign_up('SuAgain', $$, 'prague', '{}', 'male'$$) = 'rows:1', 'a second submit is harmless');
select pg_temp.ok((select nickname = 'SuOne' and home_city = 'bangkok' and gender = 'female' from public.players), 'and changes nothing');

-- Settings.
select pg_temp.ok_probe($q$select public.set_home_city('zurich') as r$q$, 'rows:1', 'a coming-soon city can be a home');
select pg_temp.ok_probe($q$select public.set_home_city('atlantis') as r$q$, 'raise:CITY_NOT_AVAILABLE', 'an unknown one cannot');
select pg_temp.ok_probe($q$update public.players set gender = 'undisclosed', sports = array['volleyball'] returning id$q$, 'rows:1', 'gender and sports can be changed');
select pg_temp.ok_probe($q$update public.players set home_city = 'prague' returning id$q$, 'denied', 'the city only through its function');

-- Somebody else, and nobody.
select pg_temp.act_as('e1000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(gender) = 0 from public.players), 'another player reads no gender');
select pg_temp.ok(pg_temp.sign_up('SuTwo') = 'rows:1', 'a link from an older mail, with no city, still works');
select pg_temp.ok((select home_city is null and gender is null and sports = '{}' from public.players), 'and is simply asked later');
select pg_temp.act_as_anon();
select pg_temp.ok_probe('select gender from public.players', 'denied', 'a signed-out visitor cannot read it');
select pg_temp.ok(pg_temp.sign_up('SuAnon') = 'denied', 'or sign up without a session');
reset role;
select pg_temp.ok((select to_jsonb(p) ? 'nickname' and not to_jsonb(p) ? 'gender' from public.public_player_profile('SuOne') p),
  'the public profile does not carry gender');

-- Deleting the account.
select pg_temp.act_as('e1000000-0000-0000-0000-000000000001');
select public.delete_player_account((select id from public.players));
reset role;
select pg_temp.ok((select count(*) = 1 from public.players where nickname like 'Deleted %' and gender is null and sports = '{}' and phone is null),
  'a deleted account keeps neither gender nor sports');

select seq, label, case when passed then 'PASS' else 'FAIL' end as result, detail
from _results order by seq;

select count(*) as total,
       count(*) filter (where passed) as passed,
       count(*) filter (where not passed) as failed,
       case when count(*) filter (where not passed) = 0
            then 'ALL PASS' else 'HAS FAILURES' end as summary
from _results;

rollback;
