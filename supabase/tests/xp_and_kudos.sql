-- =============================================================================
-- XP, COMPLIMENTS AND REWARDS — what counts, who may praise whom, and that
-- nothing is given twice.
--
-- Run:  node supabase/tests/run.mjs xp_and_kudos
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

-- Ana, Ben and Cy play together; Dee never does. Ages are in days back.
insert into auth.users (id, email)
select ('f1000000-0000-0000-0000-00000000000' || n)::uuid, 'xp-' || n || '@test.invalid' from generate_series(1, 4) n;
insert into public.players (id, nickname, country, skill_level, email, auth_user_id, home_city)
select ('f2000000-0000-0000-0000-00000000000' || n)::uuid, (array['XpAna', 'XpBen', 'XpCy', 'XpDee'])[n], 'CZ', 'beginner',
       'xp-' || n || '@test.invalid', ('f1000000-0000-0000-0000-00000000000' || n)::uuid, (array['prague', 'bangkok', 'zurich', null])[n]
  from generate_series(1, 4) n;

create function pg_temp.player(n integer) returns uuid language sql as $$ select ('f2000000-0000-0000-0000-00000000000' || n)::uuid $$;
create function pg_temp.act(n integer) returns void language sql as $$ select pg_temp.act_as(('f1000000-0000-0000-0000-00000000000' || n)::uuid) $$;
create function pg_temp.game(p_id integer, p_days numeric, p_venue text, p_status text default 'played') returns uuid language sql security definer as $$
  insert into public.games (id, venue, starts_at, duration_minutes, capacity, price_czk, format, surface, status, city)
  values (('f3000000-0000-0000-0000-' || lpad(p_id::text, 12, '0'))::uuid, p_venue, now() - make_interval(secs => p_days * 86400), 90, 14, 180,
          '5v5', 'turf', p_status::public.game_status, 'prague') returning id $$;
create function pg_temp.book(p_game uuid, n integer, p_guests integer default 0, p_status text default 'confirmed') returns void language sql security definer as $$
  insert into public.bookings (game_id, player_id, status, payment_method, price_czk, guest_count)
  values (p_game, pg_temp.player(n), p_status::public.booking_status, 'qr', 180, p_guests) $$;
create function pg_temp.g(p_id integer) returns uuid language sql as $$ select ('f3000000-0000-0000-0000-' || lpad(p_id::text, 12, '0'))::uuid $$;
create function pg_temp.xp(n integer) returns integer language sql security definer as $$ select xp from public.xp_totals(array[pg_temp.player(n)]) $$;

-- Nothing yet.
select pg_temp.ok(pg_temp.xp(4) = 0, 'a new player has no XP');
select pg_temp.act(4);
select pg_temp.ok((select (p ->> 'level')::int = 1 and (p ->> 'levelTo')::int = 300 and (p ->> 'freeGamesReady')::int = 0
    and not (p ->> 'passDiscountReady')::boolean and jsonb_array_length(p -> 'accomplishments') = 6 and p -> 'kudos' = '[]'::jsonb
    from public.my_progress() p), 'and starts at level 1 with nothing to take');
reset role;

-- One game two days ago, with five guests (three count); one cancelled, one still ahead.
select pg_temp.game(1, 2, 'XP pitch A');
select pg_temp.book(pg_temp.g(1), n, case n when 1 then 5 else 0 end) from generate_series(1, 3) n;
select pg_temp.book(pg_temp.game(2, 2.2, 'XP pitch B', 'cancelled'), 1);
select pg_temp.book(pg_temp.game(3, -2, 'XP pitch C', 'published'), 1);
select pg_temp.book(pg_temp.game(4, 2.4, 'XP pitch D'), 1, 0, 'cancelled');
-- 100 game + 3x20 guests + first game 50 + guests 50 + 100 (five guests is the second step)
select pg_temp.ok(pg_temp.xp(1) = 360, 'a game, its guests and the first accomplishments', pg_temp.xp(1)::text);
select pg_temp.ok(pg_temp.xp(2) = 150, 'a game alone, with the first accomplishment', pg_temp.xp(2)::text);

-- Compliments.
select pg_temp.act(1);
select pg_temp.ok((select array_agg(nickname order by nickname) = array['XpBen', 'XpCy'] from public.kudos_teammates(pg_temp.g(1))), 'the people from the game, without yourself');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['passing','vibes']) as r$q$, pg_temp.g(1)), 'rows:1', 'two compliments');
select pg_temp.ok((select given = array['passing', 'vibes'] or given = array['vibes', 'passing'] from public.kudos_teammates(pg_temp.g(1)) where nickname = 'XpBen'), 'and they are remembered');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['vibes','defending','vibes']) as r$q$, pg_temp.g(1)), 'rows:1', 'changing one replaces it');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['passing','vibes','defending','workrate']) as r$q$, pg_temp.g(1)), 'raise:KUDOS_INVALID', 'four is too many');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['spiking']) as r$q$, pg_temp.g(1)), 'raise:KUDOS_INVALID', 'volleyball praise after football is refused');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpAna', array['vibes']) as r$q$, pg_temp.g(1)), 'raise:KUDOS_NOT_TEAMMATE', 'nobody praises themselves');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpDee', array['vibes']) as r$q$, pg_temp.g(1)), 'raise:KUDOS_NOT_TEAMMATE', 'or somebody who was not there');
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['vibes']) as r$q$, pg_temp.g(3)), 'raise:KUDOS_CLOSED', 'or before the game');
select pg_temp.act(4);
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['vibes']) as r$q$, pg_temp.g(1)), 'raise:KUDOS_CLOSED', 'or without having played');
select pg_temp.ok((select count(*) = 0 from public.kudos_teammates(pg_temp.g(1))), 'an outsider is shown nobody');
select pg_temp.ok_probe('select * from public.player_kudos', 'denied', 'who praised whom cannot be read');
select pg_temp.ok_probe(format('select public.player_progress(%L, true) as r', pg_temp.player(1)), 'denied', 'nor another player''s own page');
select pg_temp.act(3);
select public.give_kudos(pg_temp.g(1), 'XpBen', array['vibes', 'finishing', 'workrate']);
reset role;
select pg_temp.ok((select count(*) = 1 from public.notifications where recipient_id = pg_temp.player(2) and kind = 'kudos_received'), 'one message for the game, not one each');
-- Ben: 150 + 4x5 (five received, four count) + 50 (five in all)
select pg_temp.ok(pg_temp.xp(2) = 220, 'compliments are worth something, up to four a game', pg_temp.xp(2)::text);
select pg_temp.ok(pg_temp.xp(1) = 370, 'and so is giving them, once a game', pg_temp.xp(1)::text);
select pg_temp.act_as_anon();
select pg_temp.ok((select p -> 'kudos' -> 0 = '{"kind": "vibes", "count": 2}'::jsonb and not p ? 'sources' and not p ? 'freeGamesReady'
    from public.public_player_progress('xpben') p), 'a visitor sees totals, and nothing of the rewards');
select pg_temp.ok((select array_agg(nickname) = array['XpAna'] from public.lineup_levels(pg_temp.g(1))), 'the lineup marks whoever is past level 1');
select pg_temp.ok_probe('select public.my_progress() as r', 'denied', 'a visitor has no progress of their own');
reset role;
select pg_temp.game(5, 8, 'XP pitch A');
select pg_temp.book(pg_temp.g(5), n) from generate_series(1, 2) n;
select pg_temp.act(1);
select pg_temp.ok_probe(format($q$select public.give_kudos(%L, 'XpBen', array['vibes']) as r$q$, pg_temp.g(5)), 'raise:KUDOS_CLOSED', 'a week later it is closed');

-- Rewards: too early, then once each.
select pg_temp.ok_probe('select public.claim_free_game() as r', 'raise:XP_NOT_ENOUGH', 'no free game before it is earned');
select pg_temp.ok((select amount_czk = 840 and discount_step is null from public.begin_discounted_pass_purchase(5)), 'a pass costs its price before level 3');
reset role;
select pg_temp.book(pg_temp.game(10 + n, 9 + 7 * n, 'XP pitch A'), 1) from generate_series(1, 13) n;
select pg_temp.ok(pg_temp.xp(1) between 2500 and 2600, 'fifteen games is a first free one', pg_temp.xp(1)::text);
select pg_temp.act(1);
select pg_temp.ok((select (p ->> 'freeGamesReady')::int = 1 and (p ->> 'passDiscountReady')::boolean and (p ->> 'level')::int = 4 from public.my_progress() p), 'and it is offered');
select pg_temp.ok((select public.claim_free_game()) = 'prague', 'taken in the player''s city');
select pg_temp.ok_probe('select public.claim_free_game() as r', 'raise:XP_NOT_ENOUGH', 'and only once');
select pg_temp.ok((select count(*) = 1 and min(delta_czk) = 180 and min(expires_at) > now() + interval '59 days'
    from public.credit_ledger where note = 'XP reward'), 'one credit, for as long as any other');

create temp table bought as select * from public.begin_discounted_pass_purchase(5);
create temp table bought_too as select * from public.begin_discounted_pass_purchase(5);
select pg_temp.ok((select amount_czk = 756 and discount_step = 3 from bought), 'ten per cent off a pass');
reset role;
select pg_temp.ok((select count(*) = 0 from public.xp_rewards where kind = 'pass_discount'), 'not spent by opening the payment page');
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select pg_temp.ok((select public.confirm_online_purchase((select id from bought), 'cs_xp_1', 756)) = 'confirmed', 'the lower price is accepted');
select pg_temp.ok((select count(*) = 1 from public.credit_ledger where player_id = pg_temp.player(1) and reason = 'topup' and delta_czk = 900 and expires_at is not null), 'for the whole pass');
select pg_temp.ok((select count(*) = 1 from public.xp_rewards where player_id = pg_temp.player(1) and kind = 'pass_discount' and step = 3), 'and the discount is spent');
select pg_temp.act(1);
select pg_temp.ok((select amount_czk = 840 from public.begin_discounted_pass_purchase(5)), 'the next pass is full price');
reset role;
-- A pass bought the ordinary way still needs its ordinary price.
select pg_temp.act(2);
create temp table plain as select * from public.begin_pass_purchase(5);
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select pg_temp.ok((select public.confirm_online_purchase((select id from plain), 'cs_xp_2', 840)) = 'confirmed', 'an ordinary pass is paid as before');
select pg_temp.ok((select count(*) = 1 from public.credit_ledger where player_id = pg_temp.player(2) and reason = 'topup' and delta_czk = 900), 'and gives its credits');

-- Somebody whose city is not open yet still gets something they can use.
select pg_temp.book(pg_temp.game(30 + n, 9 + 7 * n, 'XP pitch Z'), 3) from generate_series(1, 16) n;
select pg_temp.act(3);
select pg_temp.ok((select public.claim_free_game()) = 'prague', 'a player from a coming-soon city gets it in Prague');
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
