-- Every city's money is its own (REQUESTS.md row 487, 29 Dec 2026).
--
-- A Bangkok game is paid in baht and a Prague game in crowns. Until now one
-- Credit was worth 180 whatever the game, one wallet paid for everything, and
-- the only thing keeping the two apart was a guard that refused to publish any
-- game outside CZK. This migration replaces that guard with the real thing:
--
--   · a city has its own currency and its own price for one Credit;
--   · a Credit belongs to the city where it was bought and pays only there;
--   · a pass is sold per city, and says how long its Credits last;
--   · a payment in the wrong currency never becomes a seat or a Credit.
--
-- THE `_czk` COLUMN NAMES STAY, and from here they mean "whole units of the
-- city's currency". Renaming them would touch every function and HQ at once.
--
-- SAFE BEFORE THE CODE. Every new argument has a default that means Prague, so
-- the app that is live today works unchanged on this database. Bangkok's passes
-- are NOT inserted here: that app lists every tier it finds, so it would offer
-- them in Prague. `supabase/launch/open_bangkok.sql` adds them.

-- =============================================================================
-- 1. The city's Credit
-- =============================================================================

alter table public.cities
  add column credit_price integer,
  add constraint cities_credit_price_positive check (credit_price is null or credit_price > 0),
  add constraint cities_live_can_take_money check (status <> 'live' or credit_price is not null) not valid;

comment on column public.cities.credit_price is
  'What one Credit (one seat) is worth, in the city''s currency. Null: the city cannot publish games yet.';

update public.cities set credit_price = 180 where slug = 'prague';
update public.cities set credit_price = 300 where slug = 'bangkok';
alter table public.cities validate constraint cities_live_can_take_money;

insert into public.cities
  (slug, name, country_code, currency, time_zone, locales, default_locale, sports, coming_sports, status, sort)
values
  ('ho-chi-minh-city', 'Ho Chi Minh City', 'VN', 'VND', 'Asia/Ho_Chi_Minh', array['en'], 'en', array['football'], '{}', 'coming_soon', 40);

create function public.credit_price(p_city text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$ select c.credit_price from public.cities c where c.slug = p_city $$;

revoke all on function public.credit_price(text) from public;
grant execute on function public.credit_price(text) to anon, authenticated, service_role;

-- Money already on the books was written in this currency and at this price.
create function public.cities_money_is_fixed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.currency is distinct from old.currency
      or (old.credit_price is not null and new.credit_price is distinct from old.credit_price))
     and (exists (select 1 from public.credit_ledger l where l.city = old.slug)
          or exists (select 1 from public.bookings b join public.games g on g.id = b.game_id where g.city = old.slug)) then
    raise exception 'CITY_MONEY_IS_FIXED' using errcode = 'P0001',
      detail = 'the city already has bookings or credits in its currency';
  end if;
  return new;
end $$;

create trigger cities_money_is_fixed
  before update of currency, credit_price on public.cities
  for each row execute function public.cities_money_is_fixed();

revoke all on function public.cities_money_is_fixed() from public, anon, authenticated;

-- =============================================================================
-- 2. A game takes its city's money, and stays in that city once somebody booked
-- =============================================================================

create or replace function public.games_follow_city()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_city public.cities%rowtype;
begin
  if new.venue_id is not null then
    new.city := coalesce((select v.city from public.venues v where v.id = new.venue_id), new.city);
  end if;

  select * into v_city from public.cities c where c.slug = new.city;

  -- Bookings and open payments were priced in the old city's currency.
  if tg_op = 'UPDATE' and new.city is distinct from old.city
     and (exists (select 1 from public.bookings b where b.game_id = old.id)
          or exists (select 1 from public.checkout_sessions s where s.game_id = old.id)) then
    raise exception 'GAME_CITY_LOCKED' using errcode = 'P0001';
  end if;

  -- A new game is the sport its city plays, unless it named another one of them.
  if tg_op = 'INSERT' and v_city.slug is not null and not (new.sport = any (v_city.sports)) then
    new.sport := v_city.sports[1];
  end if;

  if new.status in ('published', 'full') and v_city.credit_price is null then
    raise exception 'CITY_PAYMENTS_NOT_READY' using errcode = 'P0001';
  end if;

  return new;
end $$;

-- A venue with games does not move to another city either.
create function public.venues_stay_in_city()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.city is distinct from old.city
     and exists (select 1 from public.games g where g.venue_id = old.id) then
    raise exception 'VENUE_CITY_LOCKED' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger venues_stay_in_city
  before update of city on public.venues
  for each row execute function public.venues_stay_in_city();

revoke all on function public.venues_stay_in_city() from public, anon, authenticated;

-- =============================================================================
-- 3. A Credit belongs to a city
-- =============================================================================

alter table public.credit_ledger
  add column city text not null default 'prague' references public.cities (slug);
-- The default was for the rows that exist. A new row's city comes from the
-- trigger below, which knows what the row is about.
alter table public.credit_ledger alter column city drop default;

grant select (city) on public.credit_ledger to authenticated;
create index credit_ledger_player_city_idx on public.credit_ledger (player_id, city);

create function public.credit_ledger_city()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_booking_city text;
  v_batch_city   text;
begin
  if new.booking_id is not null then
    select g.city into v_booking_city
      from public.bookings b join public.games g on g.id = b.game_id
     where b.id = new.booking_id;
  end if;
  if new.batch_id is not null then
    select l.city into v_batch_city from public.credit_ledger l where l.id = new.batch_id;
  end if;

  new.city := coalesce(new.city, v_booking_city, v_batch_city, 'prague');

  -- THE LAST LINE OF DEFENCE, whatever function wrote the row: crowns never
  -- pay for a game in baht, and a refund never lands in another city's wallet.
  if new.city is distinct from coalesce(v_booking_city, new.city)
     or new.city is distinct from coalesce(v_batch_city, new.city) then
    raise exception 'CREDIT_WRONG_CITY' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger credit_ledger_city
  before insert on public.credit_ledger
  for each row execute function public.credit_ledger_city();

revoke all on function public.credit_ledger_city() from public, anon, authenticated;

-- What one player holds in one city.
create function public.credit_balance(p_player_id uuid, p_city text)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(l.delta_czk), 0)::integer
    from public.credit_ledger l
   where l.player_id = p_player_id and l.city = p_city
$$;

revoke all on function public.credit_balance(uuid, text) from public, anon, authenticated;
grant execute on function public.credit_balance(uuid, text) to service_role;

-- The two batch readers gain `city`. A result shape cannot change in place.
drop function public.my_credit_batches();
drop function public.credit_batches(uuid);

create function public.credit_batches(p_player_id uuid)
returns table (batch_id uuid, original_czk integer, remaining_czk integer,
               expires_at timestamptz, created_at timestamptz, city text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    b.id,
    b.delta_czk,
    -- The batch row itself plus every row that draws from, returns to, or
    -- closes it. Redemptions and expiries are negative; refunds are positive.
    (b.delta_czk + coalesce((
      select sum(m.delta_czk) from public.credit_ledger m where m.batch_id = b.id
    ), 0))::integer,
    b.expires_at,
    b.created_at,
    b.city
  from public.credit_ledger b
  where b.player_id = p_player_id
    and b.expires_at is not null
  order by b.expires_at asc, b.created_at asc;
$$;

create function public.my_credit_batches()
returns table (batch_id uuid, original_czk integer, remaining_czk integer,
               expires_at timestamptz, created_at timestamptz, city text)
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.credit_batches(public.current_player_id())
   where public.current_player_id() is not null;
$$;

revoke all on function public.credit_batches(uuid) from public, anon, authenticated;
revoke all on function public.my_credit_batches() from public, anon;
grant execute on function public.credit_batches(uuid) to service_role;
grant execute on function public.my_credit_batches() to authenticated, service_role;

create or replace function public.apply_credit(p_player_id uuid, p_booking_id uuid, p_wanted_czk integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_need    integer := greatest(0, coalesce(p_wanted_czk, 0));
  v_applied integer := 0;
  v_take    integer;
  v_batch   record;
  v_pool    integer;
  v_city    text;
begin
  if v_need = 0 then
    return 0;
  end if;

  select g.city into v_city
    from public.bookings b join public.games g on g.id = b.game_id
   where b.id = p_booking_id;

  -- This city's batches first, soonest expiry first.
  for v_batch in
    select * from public.credit_batches(p_player_id) cb
     where cb.city = v_city
     order by cb.expires_at asc, cb.created_at asc
  loop
    exit when v_need = 0;
    continue when v_batch.remaining_czk <= 0;

    v_take := least(v_need, v_batch.remaining_czk);

    insert into public.credit_ledger (player_id, delta_czk, reason, booking_id, batch_id)
    values (p_player_id, -v_take, 'redemption', p_booking_id, v_batch.batch_id);

    v_applied := v_applied + v_take;
    v_need    := v_need - v_take;
  end loop;

  -- Then the ordinary pool: everything that is neither a batch row nor linked
  -- to one. This is the pre-Phase-20a world.
  if v_need > 0 then
    select coalesce(sum(cl.delta_czk), 0)::integer into v_pool
      from public.credit_ledger cl
     where cl.player_id = p_player_id
       and cl.city = v_city
       and cl.expires_at is null
       and cl.batch_id is null;

    v_take := least(v_need, greatest(v_pool, 0));
    if v_take > 0 then
      insert into public.credit_ledger (player_id, delta_czk, reason, booking_id)
      values (p_player_id, -v_take, 'redemption', p_booking_id);
      v_applied := v_applied + v_take;
    end if;
  end if;

  return v_applied;
end $$;

-- =============================================================================
-- 4. Passes per city
-- =============================================================================

alter table public.pass_tiers
  add column city text not null default 'prague' references public.cities (slug),
  -- How long this pass's Credits last. Null: credit_validity_days(), Prague's rule.
  add column validity_days integer,
  add constraint pass_tiers_validity_range check (validity_days is null or validity_days between 7 and 365);

alter table public.credit_topups drop constraint credit_topups_pass_games_fkey;
alter table public.pass_tiers drop constraint pass_tiers_pkey, add primary key (city, games);
alter table public.credit_topups
  add constraint credit_topups_pass_tier_fkey foreign key (city, pass_games) references public.pass_tiers (city, games);

-- "A pass of N games credits N Credits" now depends on the city, which a check
-- constraint cannot look up.
alter table public.pass_tiers drop constraint pass_tiers_credited_rule;

create function public.pass_tiers_credited_rule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.credited_czk is distinct from new.games * public.credit_price(new.city) then
    raise exception 'PASS_TIER_CREDITED_WRONG' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger pass_tiers_credited_rule
  before insert or update on public.pass_tiers
  for each row execute function public.pass_tiers_credited_rule();

revoke all on function public.pass_tiers_credited_rule() from public, anon, authenticated;

drop function public.begin_pass_purchase(integer);
drop function public.create_pass_topup(integer);

create function public.create_pass_topup(p_pass_games integer, p_city text default 'prague')
returns public.credit_topups
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player_id uuid;
  v_row       public.credit_topups;
  v_tier      public.pass_tiers;
begin
  v_player_id := public.current_player_id();
  if v_player_id is null then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'no player for this session';
  end if;

  if not exists (select 1 from public.cities c where c.slug = p_city and c.status = 'live') then
    raise exception 'CITY_NOT_AVAILABLE';
  end if;

  select * into v_tier from public.pass_tiers t where t.city = p_city and t.games = p_pass_games;
  if not found then
    raise exception 'PASS_TIER_NOT_FOUND';
  end if;

  -- A tier priced under the minimum is a data error, and refusing it by name
  -- beats writing a row nobody can pay.
  if v_tier.price_czk < public.manual_topup_min_czk() then
    raise exception 'AMOUNT_OUT_OF_RANGE'
      using detail = format('a tier must cost at least %s', public.manual_topup_min_czk());
  end if;

  insert into public.credit_topups (player_id, amount_czk, payment_code, pass_games, city)
  values (v_player_id, v_tier.price_czk, public.next_topup_code(), v_tier.games, v_tier.city)
  returning * into v_row;

  insert into public.events (event_type, player_id, metadata, city, brand, policy_version)
  values ('topup_requested', v_player_id,
          jsonb_build_object(
            'topup_id', v_row.id,
            'amount_czk', v_row.amount_czk,
            'payment_code', v_row.payment_code,
            'pass_games', v_tier.games),
          v_row.city, v_row.brand, v_row.policy_version);

  return v_row;
end $$;

create function public.begin_pass_purchase(p_pass_games integer, p_city text default 'prague')
returns public.credit_topups
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.credit_topups;
begin
  -- `create_pass_topup` finds the tier, prices it and checks the session.
  v_row := public.create_pass_topup(p_pass_games, p_city);

  update public.credit_topups
     set payment_pending_at = now()
   where id = v_row.id
   returning * into v_row;

  return v_row;
end $$;

revoke all on function public.create_pass_topup(integer, text) from public, anon;
revoke all on function public.begin_pass_purchase(integer, text) from public, anon;
grant execute on function public.create_pass_topup(integer, text) to authenticated, service_role;
grant execute on function public.begin_pass_purchase(integer, text) to authenticated, service_role;

-- =============================================================================
-- 5. The large functions, changed where they name money
-- =============================================================================
--
-- Patched in place rather than pasted again: each one is long, was last changed
-- by a different migration, and only a line or two is about money. A patch
-- whose text is not found, or found a different number of times, stops here.

create function pg_temp.patch(p_function text, p_old text, p_new text, p_times integer default 1)
returns void language plpgsql as $$
declare
  v_oid oid;
  v_def text;
begin
  select p.oid into strict v_oid from pg_proc p
   where p.pronamespace = 'public'::regnamespace and p.proname = p_function;
  v_def := pg_get_functiondef(v_oid);
  if (length(v_def) - length(replace(v_def, p_old, ''))) / length(p_old) <> p_times then
    raise exception 'city money: % no longer contains the expected text: %', p_function, p_old;
  end if;
  execute replace(v_def, p_old, p_new);
end $$;

-- Booking: this city's balance, at this city's Credit price.
select pg_temp.patch('create_booking_internal',
  E'     where cl.player_id = p_player_id;', E'     where cl.player_id = p_player_id and cl.city = v_game.city;');
select pg_temp.patch('create_booking_internal',
  'public.credit_seat_price_czk()', 'public.credit_price(v_game.city)', 3);

-- Guests added with credit, and guests removed.
select pg_temp.patch('add_guests_with_credit',
  'public.credit_seat_price_czk()', 'public.credit_price(v_game.city)');
select pg_temp.patch('add_guests_with_credit',
  'from public.credit_ledger where player_id = v_player;',
  'from public.credit_ledger where player_id = v_player and city = v_game.city;');
-- Guests take the batch that expires first, as a booking does. Drawn from no
-- batch, the same Credit was still in its batch when that expired, and the
-- player lost it twice.
select pg_temp.patch('add_guests_with_credit',
$old$  insert into public.credit_ledger (player_id, delta_czk, reason, booking_id)
       values (v_player, -v_cost, 'redemption', p_booking_id);$old$,
$new$  if public.apply_credit(v_player, p_booking_id, v_cost) <> v_cost then
    raise exception 'CREDIT_ALLOCATION_MISMATCH' using detail = 'batch allocation did not cover the guests';
  end if;$new$);
select pg_temp.patch('cancel_guests',
  'public.credit_seat_price_czk()', 'public.credit_price(v_game.city)');

-- A pass or top-up credits the city it was bought in, for as long as that pass says.
select pg_temp.patch('confirm_topup',
  'select * into v_tier from public.pass_tiers where games = v_topup.pass_games;',
  'select * into v_tier from public.pass_tiers t where t.city = v_topup.city and t.games = v_topup.pass_games;');
select pg_temp.patch('confirm_topup',
  E'      -- ROUND 40: the tier no longer sets the expiry; see the declaration.\n      null;',
  E'      -- A tier that names its own validity sets it; Prague''s name none.\n      v_expires_at := now() + make_interval(days => coalesce(v_tier.validity_days, public.credit_validity_days()));');
select pg_temp.patch('confirm_topup',
  E'(player_id, delta_czk, reason, expires_at)\n  values (v_topup.player_id, v_credited, ''topup'', v_expires_at);',
  E'(player_id, delta_czk, reason, expires_at, city)\n  values (v_topup.player_id, v_credited, ''topup'', v_expires_at, v_topup.city);');
select pg_temp.patch('confirm_topup',
  E'   where cl.player_id = v_topup.player_id;', E'   where cl.player_id = v_topup.player_id and cl.city = v_topup.city;');

-- Expired Credits are reported under their own city.
select pg_temp.patch('expire_credit_batches', E'      b.player_id,\n', E'      b.player_id,\n      b.city,\n');
select pg_temp.patch('expire_credit_batches',
  E'(event_type, player_id, metadata)', E'(event_type, player_id, city, metadata)');
select pg_temp.patch('expire_credit_batches',
  E'(''credit_expired'', v_row.player_id,', E'(''credit_expired'', v_row.player_id, v_row.city,');

-- A deleted account's unbatched Credits lapse city by city.
select pg_temp.patch('delete_player_account',
$old$  select coalesce(sum(cl.delta_czk), 0)::integer into v_pool
    from public.credit_ledger cl
   where cl.player_id = p_player_id
     and cl.expires_at is null
     and cl.batch_id is null;
  if v_pool > 0 then
    insert into public.credit_ledger (player_id, delta_czk, reason, note)
    values (p_player_id, -v_pool, 'pass_expiry', 'account deleted');
    v_lapsed := v_lapsed + v_pool;
  end if;$old$,
$new$  for v_batch in
    select cl.city, sum(cl.delta_czk)::integer as pool
      from public.credit_ledger cl
     where cl.player_id = p_player_id
       and cl.expires_at is null
       and cl.batch_id is null
     group by cl.city
    having sum(cl.delta_czk) > 0
  loop
    v_pool := v_batch.pool;
    insert into public.credit_ledger (player_id, delta_czk, reason, note, city)
    values (p_player_id, -v_pool, 'pass_expiry', 'account deleted', v_batch.city);
    v_lapsed := v_lapsed + v_pool;
  end loop;$new$);

-- What each seat was worth, for the founders' numbers: at the Credit price of
-- the booking's city, and from that city's Credits only.
select pg_temp.patch('booking_seat_values', E'\ndeclare\n  v_seat_price numeric := public.credit_seat_price_czk();\nbegin', E'\nbegin');
select pg_temp.patch('booking_seat_values', 'v_seat_price', 'v.seat_price', 5);
select pg_temp.patch('booking_seat_values',
  E'bk.price_czk, bk.credit_applied_czk, bk.guest_count\n      from public.bookings bk\n',
  E'bk.price_czk, bk.credit_applied_czk, bk.guest_count,\n           public.credit_price(gm.city)::numeric as seat_price\n      from public.bookings bk\n      join public.games gm on gm.id = bk.game_id\n');
select pg_temp.patch('booking_seat_values',
  'select l.booking_id, l.player_id, l.batch_id, (-l.delta_czk)::numeric as face',
  'select l.booking_id, l.player_id, l.city, l.batch_id, (-l.delta_czk)::numeric as face');
select pg_temp.patch('booking_seat_values',
  'select s.id, s.player_id, s.delta_czk::numeric as face,',
  'select s.id, s.player_id, s.city, s.delta_czk::numeric as face,');
select pg_temp.patch('booking_seat_values', E'    select i.player_id,\n', E'    select i.player_id, i.city,\n');
select pg_temp.patch('booking_seat_values', 'group by i.player_id', 'group by i.player_id, i.city');
select pg_temp.patch('booking_seat_values',
  'on p.player_id = red.player_id and red.batch_id is null',
  'on p.player_id = red.player_id and p.city = red.city and red.batch_id is null');

-- =============================================================================
-- 6. A payment is only accepted in its city's currency
-- =============================================================================

drop function public.settle_checkout_session(text, integer);
drop function public.confirm_online_purchase(uuid, text, integer);

-- (Both were read back before being dropped; the bodies are the live ones with
-- the currency argument and check added.)

create function public.settle_checkout_session(p_stripe_session_id text, p_amount_czk integer, p_currency text default 'CZK')
 RETURNS text
 LANGUAGE plpgsql
 security definer
 SET search_path TO ''
AS $function$
declare
  v_session public.checkout_sessions%rowtype;
  v_game    public.games%rowtype;
  v_target  public.bookings%rowtype;
  v_seats   integer;
  v_wanted  integer;
  v_booking uuid;
  v_currency text;
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION'
      using detail = 'settle_checkout_session is called by the webhook';
  end if;

  select * into v_session
    from public.checkout_sessions
   where stripe_session_id = p_stripe_session_id;

  if not found then
    return 'unknown';
  end if;

  if v_session.status <> 'open' then
    return 'already';
  end if;

  -- === LOCK ORDER: PLAYER FIRST, THEN GAME. Same as `cancel_booking`. ===
  perform pg_advisory_xact_lock(hashtextextended(v_session.player_id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(v_session.game_id::text, 0));

  select * into v_session
    from public.checkout_sessions where id = v_session.id;
  if v_session.status <> 'open' then
    return 'already';
  end if;

  select * into v_game from public.games g where g.id = v_session.game_id;

  -- WRONG MONEY NEVER BECOMES A SEAT. The app opens every form in the game's own
  -- currency, so this only fires on a mistake; a person settles it by hand.
  select c.currency into v_currency from public.cities c where c.slug = v_game.city;
  if upper(coalesce(p_currency, '')) is distinct from v_currency then
    update public.checkout_sessions
       set attention_at     = now(),
           attention_reason = 'paid in ' || coalesce(upper(p_currency), 'an unknown currency')
                           || ' for a game in ' || v_currency
     where id = v_session.id;
    return 'attention';
  end if;

  /*
   * HOW MANY SEATS THIS PAYMENT IS ASKING FOR, and it is the ONE place the two
   * kinds differ arithmetically: a booking wants the player plus their guests;
   * an add-guest payment wants only the guests, because the player is already
   * counted by the booking being extended.
   */
  v_wanted := case when v_session.kind = 'add_guests'
                   then v_session.guest_count
                   else 1 + v_session.guest_count end;
  v_seats  := public.game_seats_taken(v_session.game_id);

  if v_game.status in ('published', 'full')
     and v_seats + v_wanted <= v_game.capacity then

    if v_session.kind = 'add_guests' then
      select * into v_target
        from public.bookings b where b.id = v_session.target_booking_id;

      /*
       * THE BOOKING MUST STILL BE THERE AND STILL BE PAID. Somebody can cancel
       * between opening the form and paying — rare, but the money has already
       * moved by the time we find out, so it takes the credit path rather than
       * an error. Extending a cancelled booking would put guests on the roster
       * belonging to a player who is not coming.
       */
      if found and v_target.status = 'confirmed' then
        update public.bookings
           set guest_count = guest_count + v_session.guest_count,
               price_czk   = price_czk + p_amount_czk
         where id = v_target.id;

        insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
        values ('booking_guests_added', v_session.player_id, v_session.game_id,
                v_target.id,
                jsonb_build_object('added', v_session.guest_count,
                                   'paid_czk', p_amount_czk, 'rail', 'checkout'),
                v_game.city, v_game.brand);

        insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
        values ('payment_confirmed', v_session.player_id, v_session.game_id,
                v_target.id,
                jsonb_build_object('amount_czk', p_amount_czk,
                                   'session', p_stripe_session_id),
                v_game.city, v_game.brand);

        update public.checkout_sessions
           set status = 'booked', booking_id = v_target.id, settled_at = now()
         where id = v_session.id;

        perform public.sync_game_fullness(v_session.game_id);
        return 'booked';
      end if;

    else
      insert into public.bookings
             (game_id, player_id, status, payment_method, price_czk,
              credit_applied_czk, guest_count, stripe_session_id)
           values (v_session.game_id, v_session.player_id, 'confirmed', 'qr',
                   v_session.amount_czk, 0, v_session.guest_count,
                   p_stripe_session_id)
        returning id into v_booking;

      insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
      values ('booking_created', v_session.player_id, v_session.game_id, v_booking,
              jsonb_build_object('seats', v_wanted, 'paid_czk', p_amount_czk,
                                 'rail', 'checkout'),
              v_game.city, v_game.brand);

      insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
      values ('payment_confirmed', v_session.player_id, v_session.game_id, v_booking,
              jsonb_build_object('amount_czk', p_amount_czk,
                                 'session', p_stripe_session_id),
              v_game.city, v_game.brand);

      update public.checkout_sessions
         set status = 'booked', booking_id = v_booking, settled_at = now()
       where id = v_session.id;

      perform public.sync_game_fullness(v_session.game_id);
      return 'booked';
    end if;
  end if;

  /*
   * NO SEAT. THE MONEY BECOMES CREDIT, IN FULL — and this is now the ending
   * for a vanished booking as well as for a full pitch. Both are "we cannot
   * give you what you paid for", and both pay back the same way.
   */
  -- ROUND 40: the payment bought a Credit today, valid credit_validity_days().
  insert into public.credit_ledger (player_id, delta_czk, reason, expires_at, city)
       values (v_session.player_id, p_amount_czk, 'cancellation_credit',
               now() + make_interval(days => public.credit_validity_days()), v_game.city);

  insert into public.events (event_type, player_id, game_id, metadata, city, brand)
  values ('credit_issued', v_session.player_id, v_session.game_id,
          jsonb_build_object('amount_czk', p_amount_czk,
                             'reason', 'checkout_game_full',
                             'kind', v_session.kind,
                             'session', p_stripe_session_id),
          v_game.city, v_game.brand);

  perform public.notify_player(
    v_session.player_id,
    case when v_session.kind = 'add_guests'
         then 'The game filled before your guests were added'
         else 'The game filled while you were paying' end,
    case when v_session.kind = 'add_guests'
         then 'Your payment arrived just after the last spot went, so your '
           || 'guests could not be added. The full amount is in your wallet as '
           || 'credit and applies to your next booking automatically.'
         else 'Your payment arrived just after the last spot went. The full '
           || 'amount is in your wallet as credit and applies to your next '
           || 'booking automatically.' end,
    'checkout_game_full',
    null);

  update public.checkout_sessions
     set status           = 'credited',
         settled_at       = now(),
         attention_at     = now(),
         attention_reason = 'paid ' || p_amount_czk::text
                         || ' ' || v_currency || ' for ' || v_session.kind
                         || ' after the game filled — credited in full',
         booking_id       = null
   where id = v_session.id;

  return 'credited';
end;
$function$;

create function public.confirm_online_purchase(p_reference uuid, p_session_id text, p_amount_czk integer, p_currency text default 'CZK')
 RETURNS text
 LANGUAGE plpgsql
 security definer
 SET search_path TO ''
AS $function$
declare
  v_topup  public.credit_topups%rowtype;
  v_reason text;
  v_currency text;
begin
  if not public.is_service_role() then
    raise exception 'INSUFFICIENT_PERMISSION'
      using detail = 'confirm_online_purchase is called by the Stripe webhook only';
  end if;

  if p_session_id is null or btrim(p_session_id) = '' then
    raise exception 'INVALID_SESSION';
  end if;

  -- A BOOKING FIRST, because that is the commoner reference by far and
  -- `confirm_online_payment` already answers 'unknown' harmlessly when the id
  -- names nothing of its kind.
  if exists (select 1 from public.bookings b where b.id = p_reference) then
    select c.currency into v_currency
      from public.bookings b join public.games g on g.id = b.game_id join public.cities c on c.slug = g.city
     where b.id = p_reference;
    if upper(coalesce(p_currency, '')) is distinct from v_currency then
      update public.bookings
         set payment_attention_at     = now(),
             payment_attention_reason = 'paid in ' || coalesce(upper(p_currency), 'an unknown currency')
                                     || ' for a game in ' || v_currency
       where id = p_reference;
      return 'attention';
    end if;
    return public.confirm_online_payment(p_reference, p_session_id, p_amount_czk);
  end if;

  select * into v_topup from public.credit_topups t where t.id = p_reference;
  if not found then
    -- Neither. A Payment Link is a public URL and test events carry references
    -- that never existed here; the route logs it and answers 200.
    return 'unknown';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_topup.player_id::text, 0));
  select * into v_topup from public.credit_topups t where t.id = p_reference;

  if v_topup.stripe_session_id is not distinct from p_session_id then
    return 'already';
  end if;

  if v_topup.stripe_session_id is not null then
    v_reason := 'a second checkout session paid a purchase already settled by '
             || v_topup.stripe_session_id;
  end if;

  /*
   * `>=`, NOT `=`, for the same reason bookings use it: the owner may enable
   * adjustable quantity on a link. Anything at or above the tier's price is
   * acceptable and `confirm_topup` credits what actually ARRIVED, so an
   * overpayment becomes credit rather than being lost.
   *
   * NEVER POINT A TIER AT THE SINGLE-GAME LINK. Tier prices are discounted, so
   * a quantity multiple of the single-game price charges the wrong amount —
   * usually MORE than the tier, which this check would happily accept. The
   * guard against that is one link per tier, in the JSON.
   */
  select c.currency into v_currency from public.cities c where c.slug = v_topup.city;
  if v_reason is null and upper(coalesce(p_currency, '')) is distinct from v_currency then
    v_reason := 'paid in ' || coalesce(upper(p_currency), 'an unknown currency')
             || ' for a pass in ' || v_currency;
  end if;

  if v_reason is null and p_amount_czk < v_topup.amount_czk then
    v_reason := 'paid ' || p_amount_czk::text || ' ' || v_currency || ' against '
             || v_topup.amount_czk::text || ' ' || v_currency || ' for this pass';
  end if;

  if v_reason is null and v_topup.status <> 'pending' then
    v_reason := 'purchase status is ' || v_topup.status::text;
  end if;

  if v_reason is not null then
    update public.credit_topups
       set payment_attention_at     = now(),
           payment_attention_reason = v_reason,
           stripe_session_id        = coalesce(stripe_session_id, p_session_id)
     where id = p_reference;

    insert into public.events (event_type, player_id, metadata, city, brand)
    values ('payment_unmatched', v_topup.player_id,
            jsonb_build_object('topup_id', p_reference, 'session_id', p_session_id,
                               'amount_czk', p_amount_czk, 'reason', v_reason),
            v_topup.city, v_topup.brand);

    return 'attention';
  end if;

  update public.credit_topups
     set payment_pending_at = null,
         stripe_session_id  = p_session_id
   where id = p_reference;

  -- The existing ledger path, unchanged: it writes the credit batch with the
  -- pass expiry §4.2 requires and emits `topup_confirmed`.
  perform public.confirm_topup(p_reference, null, p_amount_czk);

  return 'confirmed';
end;
$function$;

revoke all on function public.settle_checkout_session(text, integer, text) from public, anon, authenticated;
revoke all on function public.confirm_online_purchase(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.settle_checkout_session(text, integer, text) to service_role;
grant execute on function public.confirm_online_purchase(uuid, text, integer, text) to service_role;

-- =============================================================================
-- 7. Admin credit, and the reminder before Credits expire, name the city
-- =============================================================================

drop function public.grant_credit(uuid, integer, public.credit_reason, boolean, text);

create function public.grant_credit(p_player_id uuid, p_delta_czk integer, p_reason credit_reason DEFAULT 'admin_grant'::credit_reason, p_unmatched_payment boolean DEFAULT false, p_note text DEFAULT NULL::text, p_city text DEFAULT 'prague'::text)
 RETURNS integer
 LANGUAGE plpgsql
 security definer
 SET search_path TO ''
AS $function$
declare
  v_player  public.players%rowtype;
  v_balance integer;
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION'
      using detail = 'grant_credit requires an admin session or service role';
  end if;

  if public.credit_price(p_city) is null then
    raise exception 'CITY_NOT_AVAILABLE';
  end if;

  if p_delta_czk is null or p_delta_czk = 0 then
    raise exception 'INVALID_CREDIT_DELTA';
  end if;

  -- The reason set is the `credit_reason` enum, so an unknown value cannot
  -- reach here. `redemption` is excluded on purpose: that reason belongs to
  -- create_booking spending a balance, and an admin hand-writing one would put
  -- a spend in the ledger with no booking behind it.
  if p_reason = 'redemption' then
    raise exception 'INVALID_CREDIT_REASON'
      using detail = 'redemption rows are written by create_booking, not by hand';
  end if;

  select * into v_player from public.players p where p.id = p_player_id;
  if not found then
    raise exception 'PLAYER_NOT_FOUND';
  end if;

  -- Player lock, matching create_booking's player-then-game order (there is no
  -- game here, so this is a prefix of it and cannot deadlock against it). The
  -- lock is what makes the balance re-read below meaningful: without it two
  -- concurrent negative adjustments could each see a sufficient balance.
  perform pg_advisory_xact_lock(hashtextextended(p_player_id::text, 0));

  select coalesce(sum(l.delta_czk), 0) into v_balance
    from public.credit_ledger l
   where l.player_id = p_player_id and l.city = p_city;

  -- Same non-negativity rule create_booking enforces, applied here because an
  -- adjustment may be negative. A wallet is never allowed to go into debt.
  -- THIS IS THE "FLOOR AT ZERO" the admin remove-credit control relies on, and
  -- it lives here rather than in the form: a floor enforced by a disabled
  -- button is not a floor.
  if v_balance + p_delta_czk < 0 then
    raise exception 'CREDIT_NEGATIVE_BLOCKED'
      using detail = 'balance ' || v_balance::text || ' cannot absorb ' || p_delta_czk::text;
  end if;

  -- THE NOTE TRAVELS WITH THE MONEY (round 28, item 5b).
  insert into public.credit_ledger (player_id, delta_czk, reason, note, city)
  values (p_player_id, p_delta_czk, p_reason, nullif(btrim(coalesce(p_note, '')), ''), p_city);

  insert into public.events (event_type, player_id, metadata, city, brand)
  values ('credit_issued', p_player_id,
          jsonb_build_object(
            'amount_czk', p_delta_czk,
            'reason', p_reason::text,
            'note', p_note,
            'granted_by', public.current_player_id(),
            'via_service_role', public.is_service_role()),
          p_city, 'hrajfotbal');

  -- The unmatched-payment trail lands in the SAME transaction as the money it
  -- explains. Split across two statements it could be missing from the very
  -- row it exists to justify — which is the one case anybody ever goes looking.
  if p_unmatched_payment then
    insert into public.events (event_type, player_id, metadata, city, brand)
    values ('payment_unmatched', p_player_id,
            jsonb_build_object(
              'amount_czk', p_delta_czk,
              'note', p_note,
              'resolved_by', public.current_player_id()),
            p_city, 'hrajfotbal');
  end if;

  return v_balance + p_delta_czk;
end;
$function$;

revoke all on function public.grant_credit(uuid, integer, public.credit_reason, boolean, text, text) from public, anon;
grant execute on function public.grant_credit(uuid, integer, public.credit_reason, boolean, text, text)
  to authenticated, service_role;

drop function public.batches_expiring_soon(integer);

create function public.batches_expiring_soon(p_days integer DEFAULT 3)
 RETURNS TABLE(batch_id uuid, player_id uuid, remaining_czk integer, expires_at timestamp with time zone, city text)
 LANGUAGE plpgsql
 security definer
 SET search_path TO ''
AS $function$
begin
  if not public.is_service_role() then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'service role only';
  end if;

  return query
  with due as (
    select b.id, b.player_id, b.expires_at, b.city as in_city,
           (b.delta_czk + coalesce((
             select sum(m.delta_czk) from public.credit_ledger m where m.batch_id = b.id
           ), 0))::integer as remaining
      from public.credit_ledger b
     where b.expires_at is not null
       and b.expiry_notified_at is null
       and b.expires_at > now()
       and b.expires_at <= now() + make_interval(days => p_days)
  ),
  worth_telling as (
    -- Nothing left in the batch is nothing to warn about. Emailing "your 0 CZK
    -- expires on Friday" is worse than silence.
    select * from due where remaining > 0
  ),
  stamped as (
    update public.credit_ledger cl
       set expiry_notified_at = now()
      from worth_telling w
     where cl.id = w.id
    returning cl.id
  )
  select w.id, w.player_id, w.remaining, w.expires_at, w.in_city
    from worth_telling w
   where w.id in (select id from stamped);
end $function$;

revoke all on function public.batches_expiring_soon(integer) from public, anon, authenticated;
grant execute on function public.batches_expiring_soon(integer) to service_role;

-- =============================================================================
-- 8. Weekly games and announcements on the city's own clock
-- =============================================================================

drop function public.next_weekly_kickoff(timestamptz);
create function public.next_weekly_kickoff(p_starts_at timestamptz, p_time_zone text default 'Europe/Prague')
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select ((p_starts_at at time zone p_time_zone) + interval '7 days') at time zone p_time_zone
$$;

create function public.city_time_zone(p_city text)
returns text
language sql
stable
security definer
set search_path = ''
as $$ select coalesce((select c.time_zone from public.cities c where c.slug = p_city), 'Europe/Prague') $$;

revoke all on function public.city_time_zone(text) from public;
grant execute on function public.city_time_zone(text) to anon, authenticated, service_role;

select pg_temp.patch('extend_recurring_series',
  'public.next_weekly_kickoff(v_template.starts_at)',
  'public.next_weekly_kickoff(v_template.starts_at, public.city_time_zone(v_template.city))');
select pg_temp.patch('extend_recurring_series',
  'public.next_weekly_kickoff(v_next)',
  'public.next_weekly_kickoff(v_next, public.city_time_zone(v_template.city))');
select pg_temp.patch('extend_recurring_series',
  'language, indoor, series_id, recurring', 'language, indoor, sport, series_id, recurring');
select pg_temp.patch('extend_recurring_series',
  'g.language, g.indoor, p_series_id, true', 'g.language, g.indoor, g.sport, p_series_id, true');
select pg_temp.patch('cancel_game_with_reason',
  '''Europe/Prague''', 'public.city_time_zone(v_game.city)');

-- =============================================================================
-- 9. Bangkok's words: its languages and what its venues offer
-- =============================================================================

alter table public.games drop constraint games_language_catalog;
alter table public.games add constraint games_language_catalog
  check (language in ('en-cs', 'uk-ru', 'en', 'en-th'));
select pg_temp.patch('set_game_language',
  'p_language not in (''en-cs'', ''uk-ru'')', 'p_language not in (''en-cs'', ''uk-ru'', ''en'', ''en-th'')');

alter table public.venues drop constraint venues_amenities_catalog;
alter table public.venues add constraint venues_amenities_catalog check (amenities <@ array[
  'bibs', 'gloves', 'balls', 'water', 'showers', 'parking', 'lockers', 'wifi', 'first_aid', 'drinks',
  'organizer', 'snacks', 'changing_rooms', 'towel_rental']);
select pg_temp.patch('set_venue_amenities',
  '''first_aid'', ''drinks''', '''first_aid'', ''drinks'',
    ''organizer'', ''snacks'', ''changing_rooms'', ''towel_rental''');

-- 800 and 1,200 are what a Prague pitch costs. Elsewhere the cost is unknown
-- until somebody types it, and the admin shows a dash.
create or replace function public.venue_pitch_costs_default()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.city = 'prague' then
    insert into public.venue_pitch_costs (venue_id) values (new.id)
    on conflict (venue_id) do nothing;
  end if;
  return new;
end $$;

-- The admin's venue form makes a venue in Prague; this puts it where it is.
create function public.set_venue_city(p_venue_id uuid, p_city text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'admin only';
  end if;
  update public.venues set city = p_city where id = p_venue_id;
  if not found then
    raise exception 'VENUE_NOT_FOUND';
  end if;
  if p_city <> 'prague' then
    delete from public.venue_pitch_costs where venue_id = p_venue_id;
  end if;
  return p_city;
end $$;

revoke all on function public.set_venue_city(uuid, text) from public, anon;
grant execute on function public.set_venue_city(uuid, text) to authenticated, service_role;

-- =============================================================================
-- 10. The shape this leaves
-- =============================================================================

drop function pg_temp.patch(text, text, text, integer);

do $$
declare
  v_left text;
begin
  if exists (select 1 from public.credit_ledger where city <> 'prague') then
    raise exception 'city money: an existing credit left Prague';
  end if;
  if exists (select 1 from public.pass_tiers where city <> 'prague') then
    raise exception 'city money: another city''s passes are on sale already';
  end if;
  -- `price_for_duration` keeps the old name: it is the admin form's prefill.
  select string_agg(p.proname, ', ') into v_left
    from pg_proc p
   where p.pronamespace = 'public'::regnamespace
     and p.prosrc like '%credit_seat_price_czk()%'
     and p.proname <> 'price_for_duration';
  if v_left is not null then
    raise exception 'city money: still at Prague''s credit price: %', v_left;
  end if;
  if has_function_privilege('authenticated', 'public.settle_checkout_session(text, integer, text)', 'execute')
     or has_function_privilege('authenticated', 'public.confirm_online_purchase(uuid, text, integer, text)', 'execute')
     or has_function_privilege('anon', 'public.begin_pass_purchase(integer, text)', 'execute')
     or has_function_privilege('anon', 'public.grant_credit(uuid, integer, public.credit_reason, boolean, text, text)', 'execute') then
    raise exception 'city money: a money function is open to a player';
  end if;
end $$;
