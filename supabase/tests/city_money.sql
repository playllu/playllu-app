-- =============================================================================
-- CITY MONEY — a Czech game is paid in crowns with Prague's Credits, a Thai game
-- in baht with Bangkok's, and nothing crosses between them.
--
-- Run:  node supabase/tests/run.mjs city_money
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

-- --- fixtures: Bangkok open, one player, a pitch and a game in each city ------

update public.cities set status = 'live' where slug = 'bangkok';
insert into public.pass_tiers (city, games, price_czk, credited_czk, validity_days) values ('bangkok', 5, 1400, 1500, 30);

insert into auth.users (id, email) values ('d1000000-0000-0000-0000-000000000001', 'money-1@test.invalid');
insert into public.players (id, nickname, email, auth_user_id) values
  ('d2000000-0000-0000-0000-000000000001', 'MoneyOne', 'money-1@test.invalid', 'd1000000-0000-0000-0000-000000000001');
insert into public.venues (id, name, city) values
  ('d3000000-0000-0000-0000-000000000001', 'Money Prague Pitch', 'prague'),
  ('d3000000-0000-0000-0000-000000000002', 'Money Bangkok Court', 'bangkok'),
  ('d3000000-0000-0000-0000-000000000003', 'Money Zurich Pitch', 'zurich');
insert into public.games (id, venue, venue_id, starts_at, capacity, price_czk, status) values
  ('d4000000-0000-0000-0000-000000000001', 'Money Prague Pitch',  'd3000000-0000-0000-0000-000000000001', now() + interval '2 days', 10, 180, 'published'),
  ('d4000000-0000-0000-0000-000000000002', 'Money Bangkok Court', 'd3000000-0000-0000-0000-000000000002', now() + interval '2 days', 10, 300, 'published'),
  ('d4000000-0000-0000-0000-000000000003', 'Money Bangkok Court', 'd3000000-0000-0000-0000-000000000002', now() + interval '3 days', 10, 300, 'published'),
  ('d4000000-0000-0000-0000-000000000004', 'Money Zurich Pitch',  'd3000000-0000-0000-0000-000000000003', now() + interval '3 days', 10, 20, 'draft');

create function pg_temp.as_service() returns void language plpgsql as $$
begin
  perform set_config('role', 'service_role', true);
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
end $$;
create function pg_temp.bal(c text) returns integer language sql security definer as $$
  select public.credit_balance('d2000000-0000-0000-0000-000000000001', c) $$;

-- =============================================================================
-- A GAME TAKES ITS CITY'S SPORT AND MONEY
-- =============================================================================

select pg_temp.ok((select sport from public.games where id = 'd4000000-0000-0000-0000-000000000002') = 'volleyball',
  'a Bangkok game is volleyball without being told');
select pg_temp.ok_probe($q$update public.games set status = 'published' where id = 'd4000000-0000-0000-0000-000000000004' returning id$q$,
  'raise:CITY_PAYMENTS_NOT_READY', 'a city without a Credit price cannot publish');
select pg_temp.ok_probe($q$update public.cities set status = 'live' where slug = 'zurich' returning slug$q$,
  'error:23514', 'nor open');

-- =============================================================================
-- CREDITS STAY IN THEIR CITY
-- =============================================================================

select pg_temp.as_service();
select public.grant_credit('d2000000-0000-0000-0000-000000000001', 1800);
reset role;
select pg_temp.ok(pg_temp.bal('prague') = 1800 and pg_temp.bal('bangkok') = 0,
  'credit given without a city is Prague''s, as before');

select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select public.create_booking('d4000000-0000-0000-0000-000000000002', 'qr');
reset role;
select pg_temp.ok((select credit_applied_czk = 0 and price_czk = 300 and status = 'reserved' from public.bookings
    where game_id = 'd4000000-0000-0000-0000-000000000002'),
  'ten Prague credits pay nothing towards a Bangkok game');
select pg_temp.ok(pg_temp.bal('prague') = 1800, 'and none of them is touched');

select pg_temp.ok_probe($q$insert into public.credit_ledger (player_id, delta_czk, reason, booking_id, city)
  select player_id, -300, 'redemption', id, 'prague' from public.bookings where game_id = 'd4000000-0000-0000-0000-000000000002' returning id$q$,
  'raise:CREDIT_WRONG_CITY', 'the ledger itself refuses a Prague credit on a Bangkok booking');

select pg_temp.as_service();
select public.grant_credit('d2000000-0000-0000-0000-000000000001', 600, 'admin_grant', false, null, 'bangkok');
reset role;
select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select public.create_booking('d4000000-0000-0000-0000-000000000003', 'qr');
select public.create_booking('d4000000-0000-0000-0000-000000000001', 'qr');
reset role;
select pg_temp.ok((select credit_applied_czk = 300 and status = 'confirmed' from public.bookings
    where game_id = 'd4000000-0000-0000-0000-000000000003'), 'a Bangkok credit pays one Bangkok seat, 300');
select pg_temp.ok((select credit_applied_czk = 180 and status = 'confirmed' from public.bookings
    where game_id = 'd4000000-0000-0000-0000-000000000001'), 'a Prague credit pays one Prague seat, 180');
select pg_temp.ok(pg_temp.bal('prague') = 1620 and pg_temp.bal('bangkok') = 300, 'each wallet paid for its own');

select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select public.add_guests_with_credit((select id from public.bookings where game_id = 'd4000000-0000-0000-0000-000000000003'), 1);
reset role;
select pg_temp.ok(pg_temp.bal('bangkok') = 0 and pg_temp.bal('prague') = 1620, 'a guest in Bangkok costs a Bangkok credit');
select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select pg_temp.ok_probe($q$select public.add_guests_with_credit((select id from public.bookings where game_id = 'd4000000-0000-0000-0000-000000000003'), 1)$q$,
  'raise:CREDIT_NEGATIVE_BLOCKED', 'and with none left, Prague''s do not step in');
select public.cancel_guests((select id from public.bookings where game_id = 'd4000000-0000-0000-0000-000000000003'), 1);
select public.cancel_booking((select id from public.bookings where game_id = 'd4000000-0000-0000-0000-000000000003'));
reset role;
select pg_temp.ok(pg_temp.bal('bangkok') = 600 and pg_temp.bal('prague') = 1620, 'cancelling gives back Bangkok credits, to Bangkok');

-- =============================================================================
-- PASSES ARE SOLD PER CITY
-- =============================================================================

select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select pg_temp.ok((public.begin_pass_purchase(5)).amount_czk = 840, 'a 5-game pass is 840 crowns in Prague');
select pg_temp.ok((public.begin_pass_purchase(5, 'bangkok')).amount_czk = 1400, 'and 1,400 baht in Bangkok');
select pg_temp.ok_probe($q$select public.begin_pass_purchase(5, 'zurich')$q$, 'raise:CITY_NOT_AVAILABLE', 'none in a city that is not open');
select pg_temp.ok_probe($q$select public.begin_pass_purchase(15, 'bangkok')$q$, 'raise:PASS_TIER_NOT_FOUND', 'a Prague-only pass is not sold in Bangkok');
reset role;

select pg_temp.as_service();
select pg_temp.ok(public.confirm_online_purchase((select id from public.credit_topups where city = 'bangkok'), 'cs_wrong', 1400, 'CZK') = 'attention',
  'crowns do not buy a Bangkok pass');
reset role;
update public.credit_topups set stripe_session_id = null where city = 'bangkok';
select pg_temp.ok(pg_temp.bal('bangkok') = 600, 'and credit nothing');
select pg_temp.as_service();
select pg_temp.ok(public.confirm_online_purchase((select id from public.credit_topups where city = 'bangkok'), 'cs_bkk', 1400, 'thb') = 'confirmed',
  'baht do');
select pg_temp.ok(public.confirm_online_purchase((select id from public.credit_topups where city = 'prague'), 'cs_prg', 840) = 'confirmed',
  'the app that is live today still settles a Prague pass');
reset role;
select pg_temp.ok(pg_temp.bal('bangkok') = 2100 and pg_temp.bal('prague') = 2520, 'each pass filled its own wallet');
select pg_temp.ok((select expires_at::date = (now() + interval '30 days')::date from public.credit_ledger where reason = 'topup' and city = 'bangkok'),
  'a Bangkok 5-pass lasts its own 30 days');
select pg_temp.ok((select expires_at::date = (now() + interval '60 days')::date from public.credit_ledger where reason = 'topup' and city = 'prague'),
  'a Prague pass still lasts 60');

-- A guest's Credit comes out of the pass it was bought with, so it cannot expire a second time.
select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select public.add_guests_with_credit((select id from public.bookings where game_id = 'd4000000-0000-0000-0000-000000000001'), 1);
reset role;
select pg_temp.ok(pg_temp.bal('prague') = 2340, 'a guest in Prague costs one Prague credit');
select pg_temp.as_service();
select pg_temp.ok((select remaining_czk from public.credit_batches('d2000000-0000-0000-0000-000000000001') where city = 'prague') = 720,
  'taken from the pass that expires first');
reset role;

-- =============================================================================
-- CARD PAYMENTS
-- =============================================================================

insert into public.checkout_sessions (stripe_session_id, game_id, player_id, amount_czk) values
  ('cs_game_bkk', 'd4000000-0000-0000-0000-000000000003', 'd2000000-0000-0000-0000-000000000001', 300);
select pg_temp.as_service();
select pg_temp.ok(public.settle_checkout_session('cs_game_bkk', 300) = 'attention', 'crowns do not buy a Bangkok seat');
reset role;
select pg_temp.ok((select count(*) from public.bookings where stripe_session_id = 'cs_game_bkk') = 0, 'and no seat is given');
select pg_temp.ok((select attention_reason from public.checkout_sessions where stripe_session_id = 'cs_game_bkk') = 'paid in CZK for a game in THB',
  'a person is told why');
select pg_temp.as_service();
select pg_temp.ok(public.settle_checkout_session('cs_game_bkk', 300, 'thb') = 'booked', 'baht do');
reset role;

update public.games set capacity = 1 where id = 'd4000000-0000-0000-0000-000000000003';
insert into public.checkout_sessions (stripe_session_id, game_id, player_id, amount_czk) values
  ('cs_game_full', 'd4000000-0000-0000-0000-000000000003', 'd2000000-0000-0000-0000-000000000001', 300);
select pg_temp.as_service();
select pg_temp.ok(public.settle_checkout_session('cs_game_full', 300, 'thb') = 'credited', 'paid after the game filled');
reset role;
select pg_temp.ok(pg_temp.bal('bangkok') = 2400 and pg_temp.bal('prague') = 2340, 'the baht come back as Bangkok credit');

select pg_temp.ok((select count(*) from public.venue_pitch_costs where venue_id = 'd3000000-0000-0000-0000-000000000002') = 0
  and (select winter_czk from public.venue_pitch_costs where venue_id = 'd3000000-0000-0000-0000-000000000001') = 1200,
  'a Bangkok court does not start at a Prague pitch''s price');

-- =============================================================================
-- WHAT IS BOOKED STAYS PUT
-- =============================================================================

select pg_temp.ok_probe($q$update public.games set venue_id = 'd3000000-0000-0000-0000-000000000002' where id = 'd4000000-0000-0000-0000-000000000001' returning id$q$,
  'raise:GAME_CITY_LOCKED', 'a booked Prague game cannot move to Bangkok');
select pg_temp.ok_probe($q$update public.venues set city = 'bangkok' where id = 'd3000000-0000-0000-0000-000000000001' returning id$q$,
  'raise:VENUE_CITY_LOCKED', 'nor can its venue');
select pg_temp.ok_probe($q$update public.cities set currency = 'EUR' where slug = 'bangkok' returning slug$q$,
  'raise:CITY_MONEY_IS_FIXED', 'a city with bookings keeps its currency');
select pg_temp.ok(public.next_weekly_kickoff('2027-03-25 11:00+00', 'Asia/Bangkok') = '2027-04-01 11:00+00',
  'a weekly Bangkok game does not follow Prague''s summer time');
select pg_temp.ok(public.next_weekly_kickoff('2027-03-25 18:00+00') = '2027-04-01 17:00+00',
  'and a Prague one does');

select pg_temp.act_as('d1000000-0000-0000-0000-000000000001');
select pg_temp.ok((select count(distinct city) from public.my_credit_batches()) = 2, 'a player sees which city each batch is for');
select pg_temp.ok_probe($q$select public.credit_balance('d2000000-0000-0000-0000-000000000001', 'prague')$q$, 'denied', 'but cannot ask for someone''s balance');
reset role;

-- The founders' numbers value a Bangkok seat at Bangkok's price.
select pg_temp.as_service();
select pg_temp.ok((select single_seats = 1 and single_czk = 300 from public.booking_seat_values(array['d4000000-0000-0000-0000-000000000003'::uuid]) where status = 'confirmed'),
  'a paid Bangkok seat is one seat at 300');
select pg_temp.ok((select credit_seats + free_seats + pass_seats = 2 from public.booking_seat_values(array['d4000000-0000-0000-0000-000000000001'::uuid]) where status = 'confirmed'),
  'two Prague credit seats are two seats');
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
