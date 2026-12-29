-- Rollback for 20261229100000_city_money.
--
-- Back to one wallet at Prague's price. REFUSES once another city has taken
-- money: a baht Credit read as crowns would be spendable in Prague.
begin;

do $$
begin
  if exists (select 1 from public.credit_ledger where city <> 'prague')
     or exists (select 1 from public.bookings b join public.games g on g.id = b.game_id where g.city <> 'prague')
     or exists (select 1 from public.credit_topups where city <> 'prague') then
    raise exception 'city money: another city has bookings or credits; rolling back would mix currencies';
  end if;
end $$;

update public.games set status = 'draft' where city <> 'prague' and status in ('published', 'full');
update public.cities set status = 'coming_soon' where slug <> 'prague' and status = 'live';
delete from public.pass_tiers where city <> 'prague';
delete from public.cities where slug = 'ho-chi-minh-city';

drop trigger if exists credit_ledger_city on public.credit_ledger;
drop function if exists public.credit_ledger_city();
drop trigger if exists cities_money_is_fixed on public.cities;
drop function if exists public.cities_money_is_fixed();
drop trigger if exists venues_stay_in_city on public.venues;
drop function if exists public.venues_stay_in_city();
drop trigger if exists pass_tiers_credited_rule on public.pass_tiers;
drop function if exists public.pass_tiers_credited_rule();

drop function public.my_credit_batches();
drop function public.credit_batches(uuid);
drop function public.batches_expiring_soon(integer);
drop function public.begin_pass_purchase(integer, text);
drop function public.create_pass_topup(integer, text);
drop function public.settle_checkout_session(text, integer, text);
drop function public.confirm_online_purchase(uuid, text, integer, text);
drop function public.grant_credit(uuid, integer, public.credit_reason, boolean, text, text);
drop function public.next_weekly_kickoff(timestamptz, text);
drop function public.credit_balance(uuid, text);
drop function public.set_venue_city(uuid, text);

alter table public.credit_topups drop constraint credit_topups_pass_tier_fkey;
alter table public.pass_tiers drop constraint pass_tiers_pkey, add primary key (games);
alter table public.pass_tiers drop column validity_days, drop column city;
alter table public.pass_tiers add constraint pass_tiers_credited_rule check (credited_czk = games * public.credit_seat_price_czk());
alter table public.credit_topups
  add constraint credit_topups_pass_games_fkey foreign key (pass_games) references public.pass_tiers (games);
drop index if exists public.credit_ledger_player_city_idx;
alter table public.credit_ledger drop column city;

update public.games set language = 'en-cs' where language in ('en', 'en-th');
alter table public.games drop constraint games_language_catalog;
alter table public.games add constraint games_language_catalog check (language in ('en-cs', 'uk-ru'));
update public.venues set amenities = array(select a from unnest(amenities) a
  where a not in ('organizer', 'snacks', 'changing_rooms', 'towel_rental'))
 where amenities && array['organizer', 'snacks', 'changing_rooms', 'towel_rental'];
alter table public.venues drop constraint venues_amenities_catalog;
alter table public.venues add constraint venues_amenities_catalog check (amenities <@ array[
  'bibs', 'gloves', 'balls', 'water', 'showers', 'parking', 'lockers', 'wifi', 'first_aid', 'drinks']);

-- The functions as they were.

CREATE OR REPLACE FUNCTION public.credit_batches(p_player_id uuid)
 RETURNS TABLE(batch_id uuid, original_czk integer, remaining_czk integer, expires_at timestamp with time zone, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    b.id,
    b.delta_czk,
    -- The batch row itself plus every row that draws from, returns to, or
    -- closes it. Redemptions and expiries are negative; refunds are positive.
    (b.delta_czk + coalesce((
      select sum(m.delta_czk)
        from public.credit_ledger m
       where m.batch_id = b.id
    ), 0))::integer,
    b.expires_at,
    b.created_at
  from public.credit_ledger b
  where b.player_id = p_player_id
    and b.expires_at is not null
  order by b.expires_at asc, b.created_at asc;
$function$;

CREATE OR REPLACE FUNCTION public.my_credit_batches()
 RETURNS TABLE(batch_id uuid, original_czk integer, remaining_czk integer, expires_at timestamp with time zone, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select * from public.credit_batches(public.current_player_id())
   where public.current_player_id() is not null;
$function$;

CREATE OR REPLACE FUNCTION public.apply_credit(p_player_id uuid, p_booking_id uuid, p_wanted_czk integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_need    integer := greatest(0, coalesce(p_wanted_czk, 0));
  v_applied integer := 0;
  v_take    integer;
  v_batch   record;
  v_pool    integer;
begin
  if v_need = 0 then
    return 0;
  end if;

  -- Batches first, soonest expiry first. `credit_batches` already orders them.
  for v_batch in
    select * from public.credit_batches(p_player_id)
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
  -- to one. This is the pre-Phase-20a world, and it is still most of the
  -- ledger.
  if v_need > 0 then
    select coalesce(sum(cl.delta_czk), 0)::integer into v_pool
      from public.credit_ledger cl
     where cl.player_id = p_player_id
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
end $function$;

CREATE OR REPLACE FUNCTION public.batches_expiring_soon(p_days integer DEFAULT 3)
 RETURNS TABLE(batch_id uuid, player_id uuid, remaining_czk integer, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_service_role() then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'service role only';
  end if;

  return query
  with due as (
    select b.id, b.player_id, b.expires_at,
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
  select w.id, w.player_id, w.remaining, w.expires_at
    from worth_telling w
   where w.id in (select id from stamped);
end $function$;

CREATE OR REPLACE FUNCTION public.create_pass_topup(p_pass_games integer)
 RETURNS credit_topups
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_player_id uuid;
  v_row       public.credit_topups;
  v_tier      public.pass_tiers;
begin
  v_player_id := public.current_player_id();
  if v_player_id is null then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'no player for this session';
  end if;

  select * into v_tier from public.pass_tiers where games = p_pass_games;
  if not found then
    raise exception 'PASS_TIER_NOT_FOUND';
  end if;

  -- ~~The same 50–2000 bounds the ordinary path enforces.~~ THE CEILING WAS
  -- NEVER THIS PATH'S TO ENFORCE. Those bounds guard an amount a PERSON
  -- TYPES; a tier price comes from `pass_tiers`, which only an admin writes
  -- and which already constrains it. Copying the cap here made the 15- and
  -- 20-game passes unbuyable the day round 35 v2 priced them over 2000 — the
  -- "tier nobody could pay for" the old comment warned about, caused by the
  -- check that was warning about it.
  --
  -- THE FLOOR STAYS. A tier priced under the minimum is a data error, and
  -- refusing it by name beats writing a row nobody can pay.
  if v_tier.price_czk < public.manual_topup_min_czk() then
    raise exception 'AMOUNT_OUT_OF_RANGE'
      using detail = format('a tier must cost at least %s CZK',
                            public.manual_topup_min_czk());
  end if;

  insert into public.credit_topups (player_id, amount_czk, payment_code, pass_games)
  values (v_player_id, v_tier.price_czk, public.next_topup_code(), v_tier.games)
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
end $function$;

CREATE OR REPLACE FUNCTION public.begin_pass_purchase(p_pass_games integer)
 RETURNS credit_topups
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_row public.credit_topups;
begin
  -- `create_pass_topup` resolves the tier, prices it from `pass_tiers` and
  -- checks the session itself. Doing any of that again here would be a second
  -- opinion about the price, which is the one thing a payment flow must not
  -- have.
  v_row := public.create_pass_topup(p_pass_games);

  update public.credit_topups
     set payment_pending_at = now()
   where id = v_row.id
   returning * into v_row;

  return v_row;
end;
$function$;

CREATE OR REPLACE FUNCTION public.settle_checkout_session(p_stripe_session_id text, p_amount_czk integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_session public.checkout_sessions%rowtype;
  v_game    public.games%rowtype;
  v_target  public.bookings%rowtype;
  v_seats   integer;
  v_wanted  integer;
  v_booking uuid;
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
  insert into public.credit_ledger (player_id, delta_czk, reason, expires_at)
       values (v_session.player_id, p_amount_czk, 'cancellation_credit',
               now() + make_interval(days => public.credit_validity_days()));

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
                         || ' CZK for ' || v_session.kind
                         || ' after the game filled — credited in full',
         booking_id       = null
   where id = v_session.id;

  return 'credited';
end;
$function$;

CREATE OR REPLACE FUNCTION public.confirm_online_purchase(p_reference uuid, p_session_id text, p_amount_czk integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_topup  public.credit_topups%rowtype;
  v_reason text;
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
  if v_reason is null and p_amount_czk < v_topup.amount_czk then
    v_reason := 'paid ' || p_amount_czk::text || ' CZK against '
             || v_topup.amount_czk::text || ' CZK for this pass';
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

CREATE OR REPLACE FUNCTION public.grant_credit(p_player_id uuid, p_delta_czk integer, p_reason credit_reason DEFAULT 'admin_grant'::credit_reason, p_unmatched_payment boolean DEFAULT false, p_note text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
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
   where l.player_id = p_player_id;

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
  insert into public.credit_ledger (player_id, delta_czk, reason, note)
  values (p_player_id, p_delta_czk, p_reason, nullif(btrim(coalesce(p_note, '')), ''));

  insert into public.events (event_type, player_id, metadata, city, brand)
  values ('credit_issued', p_player_id,
          jsonb_build_object(
            'amount_czk', p_delta_czk,
            'reason', p_reason::text,
            'note', p_note,
            'granted_by', public.current_player_id(),
            'via_service_role', public.is_service_role()),
          -- `players` carries no city/brand of its own; a grant is an act on a
          -- wallet rather than on a game, so the columns take the table
          -- defaults the same way the auth events do.
          'prague', 'hrajfotbal');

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
            'prague', 'hrajfotbal');
  end if;

  return v_balance + p_delta_czk;
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_booking_internal(p_game_id uuid, p_player_id uuid, p_payment_method payment_method, p_from_waitlist_id uuid, p_booked_by_admin boolean, p_guest_count integer DEFAULT 0, p_online boolean DEFAULT false)
 RETURNS booking_result
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  -- THE PARTY CEILING, RESTATED FROM `lib/policy.ts`. SQL cannot read a
  -- TypeScript module, so this is one of three policy windows that exist in
  -- two places. THIS is the authority; a route guard is skipped by curl.
  v_max_guests constant integer := public.max_party_guests();

  v_game            public.games%rowtype;
  v_player          public.players%rowtype;
  v_taken           integer;
  v_seats           integer;
  v_balance         integer;
  v_price           integer;
  v_credit_applied  integer;
  v_amount_due      integer;
  v_method          public.payment_method;
  v_status          public.booking_status;
  v_payment_code    bigint;
  v_booking_id      uuid;
  v_pending_at      timestamptz;
  v_waitlist        public.waitlist%rowtype;
  v_result          public.booking_result;
begin
  if p_payment_method is null or p_payment_method not in ('qr', 'cash') then
    raise exception 'INSUFFICIENT_PERMISSION'
      using detail = 'payment_method must be qr or cash; credit and seed_free are derived';
  end if;

  if p_guest_count is null or p_guest_count < 0 then
    raise exception 'INVALID_GUEST_COUNT';
  end if;

  if p_guest_count > v_max_guests then
    raise exception 'PARTY_TOO_LARGE'
      using detail = 'at most ' || v_max_guests::text || ' guests per booking';
  end if;

  v_seats := 1 + p_guest_count;

  -- === LOCK ORDER: PLAYER FIRST, THEN GAME. Do not reorder. ===
  perform pg_advisory_xact_lock(hashtextextended(p_player_id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(p_game_id::text, 0));

  select * into v_player from public.players p where p.id = p_player_id;
  if not found then
    raise exception 'PLAYER_NOT_FOUND';
  end if;

  select * into v_game from public.games g where g.id = p_game_id;
  if not found then
    raise exception 'GAME_NOT_FOUND';
  end if;

  if v_game.status not in ('published', 'full') then
    raise exception 'GAME_NOT_BOOKABLE'
      using detail = 'game status is ' || v_game.status::text;
  end if;

  if v_game.starts_at <= now() then
    raise exception 'GAME_ALREADY_STARTED';
  end if;

  if exists (
    select 1 from public.bookings b
     where b.game_id = p_game_id
       and b.player_id = p_player_id
       and b.status in ('reserved', 'confirmed')
  ) then
    raise exception 'DUPLICATE_ACTIVE_BOOKING';
  end if;

  -- Capacity in SEATS. The whole party fits or none of it does.
  v_taken := public.game_seats_taken(p_game_id);

  if v_taken + v_seats > v_game.capacity then
    raise exception 'CAPACITY_FULL'
      using detail = 'seats taken ' || v_taken::text
                  || ', requested ' || v_seats::text
                  || ', capacity ' || v_game.capacity::text;
  end if;

  v_price := v_game.price_czk * v_seats;

  if v_player.is_seed then
    v_method         := 'seed_free';
    v_price          := 0;
    v_credit_applied := 0;
    v_amount_due     := 0;
    v_payment_code   := null;
    v_status         := 'confirmed';
  else
    select coalesce(sum(cl.delta_czk), 0) into v_balance
      from public.credit_ledger cl
     where cl.player_id = p_player_id;

    -- ROUND 35: CREDIT BUYS WHOLE SEATS AT A FLAT RATE, never a slice of
    -- the card price. Floor the balance into credits, cap at the seats
    -- being booked, and charge what is left at the game's own price. A
    -- free game spends nothing.
    -- ROUND 40: A CREDIT PAYS FOR A GAME OF ANY LENGTH. Every game is one
    -- Credit (Obchodní podmínky 5.1–5.2); the 90-minute rule is gone.
    v_credit_applied := case when v_game.price_czk > 0 then
        least(v_seats, greatest(v_balance, 0) / public.credit_seat_price_czk())
          * public.credit_seat_price_czk()
      else 0 end;
    v_price          := v_credit_applied
      + (v_seats - v_credit_applied / public.credit_seat_price_czk()) * v_game.price_czk;
    v_amount_due     := v_price - v_credit_applied;

    if v_balance - v_credit_applied < 0 then
      raise exception 'CREDIT_NEGATIVE_BLOCKED';
    end if;

    if v_credit_applied = v_price and v_price > 0 then
      v_method := 'credit';
    else
      v_method := p_payment_method;
    end if;

    if v_amount_due = 0 then
      v_status       := 'confirmed';
      v_payment_code := null;
    else
      v_status := 'reserved';
      if v_method = 'qr' then
        v_payment_code := public.next_payment_code();
      else
        v_payment_code := null;
      end if;
    end if;
  end if;

  /*
   * THE CLOCK STARTS ONLY IF THERE IS SOMETHING TO WAIT FOR.
   *
   * A wallet that covered the whole party comes back `credit` and `confirmed`
   * — nothing is owed, so nothing is pending, and stamping it would expire a
   * paid seat after thirty minutes. Same for a seed booking. The condition is
   * the derived outcome, never the caller's intent.
   */
  if p_online and v_status = 'reserved' then
    v_pending_at := now();
  else
    v_pending_at := null;
  end if;

  insert into public.bookings (
    game_id, player_id, status, payment_method, payment_code,
    price_czk, credit_applied_czk, is_seed, booked_by_admin, guest_count,
    payment_pending_at
  ) values (
    p_game_id, p_player_id, v_status, v_method, v_payment_code,
    v_price, v_credit_applied, v_player.is_seed, p_booked_by_admin, p_guest_count,
    v_pending_at
  ) returning id into v_booking_id;

  if v_credit_applied > 0 then
    if public.apply_credit(p_player_id, v_booking_id, v_credit_applied) <> v_credit_applied then
      raise exception 'CREDIT_ALLOCATION_MISMATCH'
        using detail = 'batch allocation did not cover the applied credit';
    end if;

    insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
    values ('credit_redeemed', p_player_id, p_game_id, v_booking_id,
            jsonb_build_object('amount_czk', v_credit_applied), v_game.city, v_game.brand);
  end if;

  insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
  values ('booking_created', p_player_id, p_game_id, v_booking_id,
          jsonb_build_object(
            'payment_method', v_method,
            'price_czk', v_price,
            'credit_applied_czk', v_credit_applied,
            'amount_due_czk', v_amount_due,
            'guest_count', p_guest_count,
            'seats', v_seats,
            'awaiting_online_payment', v_pending_at is not null,
            'booked_by_admin', p_booked_by_admin),
          v_game.city, v_game.brand);

  if v_status = 'confirmed' then
    insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
    values ('payment_confirmed', p_player_id, p_game_id, v_booking_id,
            jsonb_build_object('method', v_method, 'amount_czk', 0),
            v_game.city, v_game.brand);
  end if;

  if p_from_waitlist_id is not null then
    select * into v_waitlist from public.waitlist w where w.id = p_from_waitlist_id;
    if not found then
      raise exception 'WAITLIST_ENTRY_NOT_FOUND';
    end if;
    if v_waitlist.player_id <> p_player_id or v_waitlist.game_id <> p_game_id then
      raise exception 'INSUFFICIENT_PERMISSION'
        using detail = 'waitlist entry does not belong to this player and game';
    end if;

    update public.waitlist
       set converted_booking_id = v_booking_id
     where id = p_from_waitlist_id;

    insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
    values ('waitlist_converted', p_player_id, p_game_id, v_booking_id,
            jsonb_build_object('waitlist_id', p_from_waitlist_id),
            v_game.city, v_game.brand);
  end if;

  perform public.sync_game_fullness(p_game_id);

  v_result := (v_booking_id, v_status, v_method, v_payment_code,
               v_price, v_credit_applied, v_amount_due)::public.booking_result;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.add_guests_with_credit(p_booking_id uuid, p_guest_count integer)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_booking public.bookings%rowtype;
  v_game    public.games%rowtype;
  v_player  uuid;
  v_room    integer;
  v_cost    integer;
  v_balance integer;
begin
  v_player := public.current_player_id();
  if v_player is null then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'no player';
  end if;

  if p_guest_count is null or p_guest_count < 1 then
    raise exception 'INVALID_GUEST_COUNT';
  end if;

  select * into v_booking from public.bookings b where b.id = p_booking_id;
  if not found or v_booking.player_id <> v_player then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'not your booking';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_player::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(v_booking.game_id::text, 0));

  -- Re-read everything under the lock; the panel's numbers are a snapshot.
  select * into v_booking from public.bookings b where b.id = p_booking_id;
  select * into v_game    from public.games   g where g.id = v_booking.game_id;

  v_room := public.can_add_guests(p_booking_id);
  if p_guest_count > v_room then
    raise exception 'CAPACITY_FULL'
      using detail = 'only ' || v_room::text || ' further guest(s) fit';
  end if;

  -- ROUND 40: a Credit pays for a game of any length.

  v_cost := public.credit_seat_price_czk() * p_guest_count;  -- ROUND 35: flat per seat

  select coalesce(sum(delta_czk), 0) into v_balance
    from public.credit_ledger where player_id = v_player;

  if v_balance < v_cost then
    raise exception 'CREDIT_NEGATIVE_BLOCKED'
      using detail = 'balance ' || v_balance::text || ' < ' || v_cost::text;
  end if;

  insert into public.credit_ledger (player_id, delta_czk, reason, booking_id)
       values (v_player, -v_cost, 'redemption', p_booking_id);

  update public.bookings
     set guest_count        = guest_count + p_guest_count,
         price_czk          = price_czk + v_cost,
         credit_applied_czk = credit_applied_czk + v_cost
   where id = p_booking_id;

  insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
  values ('booking_guests_added', v_player, v_booking.game_id, p_booking_id,
          jsonb_build_object('added', p_guest_count, 'paid_czk', v_cost,
                             'rail', 'credit'),
          v_game.city, v_game.brand);

  insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
  values ('credit_redeemed', v_player, v_booking.game_id, p_booking_id,
          jsonb_build_object('amount_czk', v_cost, 'reason', 'add_guests'),
          v_game.city, v_game.brand);

  perform public.sync_game_fullness(v_booking.game_id);
  return 'added';
end;
$function$;

CREATE OR REPLACE FUNCTION public.cancel_guests(p_booking_id uuid, p_count integer)
 RETURNS cancel_guests_result
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cutoff_hours numeric;
  v_seat_credit  integer;

  v_booking      public.bookings%rowtype;
  v_game         public.games%rowtype;
  v_player_id    uuid;
  v_seats        integer;
  v_lead_hours   numeric(6, 2);

  v_credit_seats integer;   -- seats on this booking that credit paid for
  v_from_credit  integer;   -- of the removed seats, how many those are
  v_from_card    integer;
  v_card_seats   integer;
  v_card_total   integer;
  v_card_share   integer;
  v_worth        integer;   -- what the removed seats are worth, however paid
  v_credit       integer := 0;
  v_forfeited    integer := 0;
begin
  v_player_id := public.current_player_id();
  if v_player_id is null then
    raise exception 'INSUFFICIENT_PERMISSION'
      using detail = 'no player row for the calling session';
  end if;

  select * into v_booking from public.bookings b where b.id = p_booking_id;
  if not found then
    raise exception 'BOOKING_NOT_FOUND';
  end if;

  if v_booking.player_id <> v_player_id then
    raise exception 'INSUFFICIENT_PERMISSION'
      using detail = 'cancel_guests removes guests from the caller''s own booking';
  end if;

  -- === LOCK ORDER: PLAYER FIRST, THEN GAME. Do not reorder. ===
  perform pg_advisory_xact_lock(hashtextextended(v_booking.player_id::text, 0));
  perform pg_advisory_xact_lock(hashtextextended(v_booking.game_id::text, 0));

  select * into v_booking from public.bookings b where b.id = p_booking_id;
  select * into v_game    from public.games    g where g.id = v_booking.game_id;

  if v_booking.status not in ('reserved', 'confirmed') then
    raise exception 'INVALID_TRANSITION'
      using detail = 'booking status is ' || v_booking.status::text;
  end if;

  if v_game.status not in ('published', 'full') or v_game.starts_at <= now() then
    raise exception 'CANCEL_WINDOW_CLOSED'
      using detail = 'game status ' || v_game.status::text
                  || ', starts_at ' || v_game.starts_at::text;
  end if;

  if p_count is null or p_count < 1 or p_count > v_booking.guest_count then
    raise exception 'INVALID_GUEST_COUNT'
      using detail = 'asked for ' || coalesce(p_count::text, 'null')
                  || ' of ' || v_booking.guest_count::text;
  end if;

  v_cutoff_hours := public.cancellation_refund_cutoff_hours();
  v_seat_credit  := public.credit_seat_price_czk();
  v_seats        := 1 + v_booking.guest_count;
  v_lead_hours   := round(extract(epoch from (v_game.starts_at - now()))::numeric / 3600.0, 2);

  -- How this booking was paid for, seat by seat.
  v_credit_seats := v_booking.credit_applied_czk / v_seat_credit;
  if v_credit_seats > v_seats then v_credit_seats := v_seats; end if;

  v_from_credit := least(p_count, v_credit_seats);
  v_from_card   := p_count - v_from_credit;
  v_card_seats  := v_seats - v_credit_seats;
  v_card_total  := v_booking.price_czk - v_booking.credit_applied_czk;

  if v_card_seats > 0 and v_from_card > 0 then
    v_card_share := round(v_card_total::numeric * v_from_card / v_card_seats);
  else
    v_card_share := 0;
  end if;

  v_worth := v_from_credit * v_seat_credit + v_card_share;

  if v_lead_hours >= v_cutoff_hours then
    /*
     * WHAT COMES BACK. A confirmed booking's card money arrived, so it returns
     * as credit like everything else — ruling O's refund-in-kind. A reserved
     * one never received the card half, so only the credit half can come back,
     * which is `cancel_booking`'s rule for the same reason.
     */
    v_credit := case
                  when v_booking.status = 'confirmed' then v_worth
                  else v_from_credit * v_seat_credit
                end;

    update public.bookings
       set guest_count        = guest_count - p_count,
           price_czk          = price_czk - v_worth,
           credit_applied_czk = credit_applied_czk - v_from_credit * v_seat_credit
     where id = p_booking_id;
  else
    v_forfeited := case
                     when v_booking.status = 'confirmed' then v_worth
                     else v_from_credit * v_seat_credit
                   end;

    -- THE SEAT GOES, THE MONEY STAYS. Leaving the amounts alone is what keeps
    -- the record of what was paid, which is the only thing that can answer a
    -- question about this booking afterwards.
    update public.bookings
       set guest_count = guest_count - p_count
     where id = p_booking_id;
  end if;

  if v_credit > 0 then
    /*
     * UNEXPIRING, AND IT IS A DECISION (round 34, row 271, closed AS BUILT by
     * the owner). `cancel_booking` mirrors each redemption back to the batch it
     * came from, carrying that batch's expiry. A PARTIAL refund has no
     * unambiguous batch — the ledger records that credit was spent on a
     * booking, never which seat it bought — so it lands in the ordinary
     * unexpiring pool, which is never worse for the player.
     */
    -- ROUND 40: the CARD share is a Credit bought when it was paid, valid
    -- credit_validity_days() from then, in a batch of its own. The CREDIT
    -- share keeps row 271's ruling and lands in the unexpiring pool.
    if v_booking.status = 'confirmed' and v_card_share > 0 then
      insert into public.credit_ledger (player_id, delta_czk, reason, booking_id, expires_at)
      values (v_booking.player_id, v_card_share, 'cancellation_credit', p_booking_id,
              public.booking_paid_at(p_booking_id)
                + make_interval(days => public.credit_validity_days()));
    end if;
    if v_credit - (case when v_booking.status = 'confirmed' then v_card_share else 0 end) > 0 then
      insert into public.credit_ledger (player_id, delta_czk, reason, booking_id)
      values (v_booking.player_id,
              v_credit - (case when v_booking.status = 'confirmed' then v_card_share else 0 end),
              'cancellation_credit', p_booking_id);
    end if;

    insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
    values ('credit_issued', v_booking.player_id, v_booking.game_id, p_booking_id,
            jsonb_build_object(
              'amount_czk', v_credit,
              'reason', 'cancellation_credit',
              'guests_removed', p_count,
              'seats_from_credit', v_from_credit,
              'returned_to_batches_czk', 0),
            v_game.city, v_game.brand);
  end if;

  insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
  values ('booking_guests_removed', v_booking.player_id, v_booking.game_id, p_booking_id,
          jsonb_build_object(
            'removed', p_count,
            'remaining', v_booking.guest_count - p_count,
            'seats_from_credit', v_from_credit,
            'seats_from_card', v_from_card,
            'cancel_lead_hours', v_lead_hours,
            'credit_issued_czk', v_credit,
            'forfeited_czk', v_forfeited,
            'cutoff_hours', v_cutoff_hours,
            'booking_status', v_booking.status),
          v_game.city, v_game.brand);

  /*
   * THE SAME RELEASE EVENT ANY CANCELLATION EMITS. `spot_released` is what the
   * waitlist machinery reads as "a seat exists again"; emitting something that
   * MEANS the same would not fire it.
   */
  insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
  values ('spot_released', v_booking.player_id, v_booking.game_id, p_booking_id,
          jsonb_build_object('previous_status', v_booking.status,
                             'guests_removed', p_count),
          v_game.city, v_game.brand);

  perform public.sync_game_fullness(v_booking.game_id);

  return (p_booking_id,
          v_booking.guest_count - p_count,
          v_credit,
          v_forfeited,
          v_lead_hours)::public.cancel_guests_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.confirm_topup(p_topup_id uuid, p_confirmed_by uuid DEFAULT NULL::uuid, p_received_amount_czk integer DEFAULT NULL::integer)
 RETURNS topup_result
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_topup      public.credit_topups;
  v_actor      uuid;
  v_received   integer;
  v_credited   integer;
  v_balance    integer;
  v_tier       public.pass_tiers;
  -- ROUND 40: EVERY top-up is a Credit batch valid credit_validity_days()
  -- from today (Obchodní podmínky 5.4) — a pass or anything else.
  v_expires_at timestamptz := now() + make_interval(days => public.credit_validity_days());
  -- Set only when BOTH halves of the rule hold. `found` alone is not enough:
  -- the tier row is found whenever a tier was chosen, whatever arrived.
  v_is_pass    boolean := false;
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'admin or service role only';
  end if;

  select * into v_topup from public.credit_topups where id = p_topup_id;
  if not found then
    raise exception 'TOPUP_NOT_FOUND';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_topup.player_id::text, 0));

  select * into v_topup from public.credit_topups where id = p_topup_id;
  if v_topup.status <> 'pending' then
    raise exception 'TOPUP_NOT_PENDING'
      using detail = 'status is ' || v_topup.status::text;
  end if;

  -- Null received amount means "credit what was asked for" — the one-tap path.
  v_received := coalesce(p_received_amount_czk, v_topup.amount_czk);
  if v_received <= 0 then
    raise exception 'AMOUNT_OUT_OF_RANGE' using detail = 'received amount must be positive';
  end if;

  v_credited := v_received;

  /*
   * THE PASS MATCH: intent AND amount, both required.
   *
   * `pass_games` is null on every ordinary top-up, so the whole branch is
   * skipped for them and `v_credited` stays `v_received` — §4.1 unchanged, and
   * an ordinary 700 can never become 750.
   *
   * When a tier WAS chosen, the received amount must equal that tier's price
   * exactly. Not "some tier's price": paying the 8-pass amount against a
   * 5-pass request is a mispayment, and crediting the 8-pass value would hand
   * over 450 CZK nobody asked for on the strength of a coincidence.
   */
  if v_topup.pass_games is not null then
    select * into v_tier from public.pass_tiers where games = v_topup.pass_games;

    if found and v_received = v_tier.price_czk then
      v_is_pass  := true;
      v_credited := v_tier.credited_czk;
      -- ROUND 40: the tier no longer sets the expiry; see the declaration.
      null;
    end if;
  end if;

  v_actor := coalesce(p_confirmed_by, public.current_player_id());

  update public.credit_topups
     set status = 'confirmed',
         received_amount_czk = v_received,
         confirmed_by = v_actor,
         confirmed_at = now()
   where id = p_topup_id;

  -- Always a batch row since round 40.
  insert into public.credit_ledger (player_id, delta_czk, reason, expires_at)
  values (v_topup.player_id, v_credited, 'topup', v_expires_at);

  select coalesce(sum(cl.delta_czk), 0) into v_balance
    from public.credit_ledger cl
   where cl.player_id = v_topup.player_id;

  -- ALL THREE NUMBERS ON THE EVENT, because they differ and a receipt showing
  -- only one is the thing a dispute is argued from (§4.2).
  insert into public.events (event_type, player_id, metadata, city, brand, policy_version)
  values ('topup_confirmed', v_topup.player_id,
          jsonb_build_object(
            'topup_id', v_topup.id,
            'received_czk', v_received,
            'credited_czk', v_credited,
            'expires_at', v_expires_at,
            -- The tier that was HONOURED, not merely the one requested. A
            -- mispaid pass records null here and reads, correctly, as an
            -- ordinary top-up in the audit trail.
            'pass_games', case when v_is_pass then v_tier.games end,
            'confirmed_by', v_actor),
          v_topup.city, v_topup.brand, v_topup.policy_version);

  return (v_topup.id, 'confirmed'::public.topup_status, v_credited, v_balance)::public.topup_result;
end $function$;

CREATE OR REPLACE FUNCTION public.expire_credit_batches()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_row     record;
  v_expired integer := 0;
begin
  if not public.is_service_role() then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'service role only';
  end if;

  for v_row in
    select
      b.id as batch_id,
      b.player_id,
      b.expires_at,
      (b.delta_czk + coalesce((
        select sum(m.delta_czk) from public.credit_ledger m where m.batch_id = b.id
      ), 0))::integer as remaining_czk
    from public.credit_ledger b
    where b.expires_at is not null
      and b.expires_at <= now()
  loop
    continue when v_row.remaining_czk <= 0;

    insert into public.credit_ledger (player_id, delta_czk, reason, batch_id)
    values (v_row.player_id, -v_row.remaining_czk, 'pass_expiry', v_row.batch_id);

    insert into public.events (event_type, player_id, metadata)
    values ('credit_expired', v_row.player_id,
            jsonb_build_object(
              'batch_id', v_row.batch_id,
              'expired_czk', v_row.remaining_czk,
              'expired_at', v_row.expires_at));

    v_expired := v_expired + 1;
  end loop;

  return v_expired;
end $function$;

CREATE OR REPLACE FUNCTION public.delete_player_account(p_player_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_actor     uuid;
  v_self      boolean;
  v_player    public.players%rowtype;
  v_booking   public.bookings%rowtype;
  v_game      public.games%rowtype;
  v_batch     record;
  v_pool      integer;
  v_cancelled integer := 0;
  v_lapsed    integer := 0;
begin
  v_actor := public.current_player_id();
  v_self  := v_actor is not null and v_actor = p_player_id;
  if not (v_self or public.is_admin_caller()) then
    raise exception 'INSUFFICIENT_PERMISSION';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_player_id::text, 0));

  select * into v_player from public.players where id = p_player_id;
  if not found then
    raise exception 'PLAYER_NOT_FOUND';
  end if;
  if v_player.deleted_at is not null then
    return null;  -- already deleted; idempotent, and no second event
  end if;
  if v_player.is_admin then
    raise exception 'CANNOT_DELETE_ADMIN';
  end if;

  -- Future bookings: cancelled, seats released, nothing comes back (4.7).
  for v_booking in
    select b.* from public.bookings b
      join public.games g on g.id = b.game_id
     where b.player_id = p_player_id
       and b.status in ('reserved', 'confirmed')
       and g.starts_at > now()
  loop
    select * into v_game from public.games where id = v_booking.game_id;
    update public.bookings set status = 'cancelled' where id = v_booking.id;
    insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
    values ('booking_cancelled', p_player_id, v_booking.game_id, v_booking.id,
            jsonb_build_object('reason', 'account_deleted', 'by_player_id', v_actor,
                               'credit_issued_czk', 0,
                               'previous_status', v_booking.status),
            v_game.city, v_game.brand);
    insert into public.events (event_type, player_id, game_id, booking_id, metadata, city, brand)
    values ('spot_released', p_player_id, v_booking.game_id, v_booking.id,
            jsonb_build_object('previous_status', v_booking.status, 'reason', 'account_deleted'),
            v_game.city, v_game.brand);
    perform public.sync_game_fullness(v_booking.game_id);
    v_cancelled := v_cancelled + 1;
  end loop;

  delete from public.waitlist where player_id = p_player_id;

  -- Unused Credits lapse (4.7): every batch's remainder, then the pool.
  for v_batch in
    select * from public.credit_batches(p_player_id) where remaining_czk > 0
  loop
    insert into public.credit_ledger (player_id, delta_czk, reason, batch_id, note)
    values (p_player_id, -v_batch.remaining_czk, 'pass_expiry', v_batch.batch_id, 'account deleted');
    v_lapsed := v_lapsed + v_batch.remaining_czk;
  end loop;

  select coalesce(sum(cl.delta_czk), 0)::integer into v_pool
    from public.credit_ledger cl
   where cl.player_id = p_player_id
     and cl.expires_at is null
     and cl.batch_id is null;
  if v_pool > 0 then
    insert into public.credit_ledger (player_id, delta_czk, reason, note)
    values (p_player_id, -v_pool, 'pass_expiry', 'account deleted');
    v_lapsed := v_lapsed + v_pool;
  end if;

  -- The person goes; the bookings and the ledger stay, for the books.
  update public.players
     set nickname         = 'Deleted ' || player_number::text,  -- unique by construction
         email            = null,
         phone            = null,
         photo_path       = null,
         cover_path       = null,
         country          = null,
         skill_level      = null,
         positions        = '{}',
         marketing_opt_in = false,
         auth_user_id     = null,
         banned_at        = coalesce(banned_at, now()),
         deleted_at       = now()
   where id = p_player_id;

  insert into public.events (event_type, player_id, metadata)
  values ('account_deleted', p_player_id,
          jsonb_build_object('by', case when v_self then 'self' else 'admin' end,
                             'by_player_id', v_actor,
                             'bookings_cancelled', v_cancelled,
                             'credits_lapsed_czk', v_lapsed));

  return jsonb_build_object(
    'auth_user_id', v_player.auth_user_id,
    'photo_path', v_player.photo_path,
    'cover_path', v_player.cover_path,
    'bookings_cancelled', v_cancelled);
end
$function$;

CREATE OR REPLACE FUNCTION public.booking_seat_values(p_game_ids uuid[])
 RETURNS TABLE(booking_id uuid, game_id uuid, player_id uuid, status booking_status, seats integer, single_seats numeric, pass_seats numeric, credit_seats numeric, free_seats numeric, unpaid_seats numeric, single_czk numeric, pass_czk numeric, credit_czk numeric, kept_czk numeric, owed_czk integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
#variable_conflict use_column
declare
  v_seat_price numeric := public.credit_seat_price_czk();
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'admin only';
  end if;

  return query
  with b as (
    select bk.id, bk.game_id, bk.player_id, bk.status, bk.payment_method,
           bk.price_czk, bk.credit_applied_czk, bk.guest_count
      from public.bookings bk
     where bk.game_id = any(coalesce(p_game_ids, array[]::uuid[]))
       and bk.status in ('reserved', 'confirmed', 'cancelled')
  ),
  -- What a cancelled booking kept: `forfeited_czk` on a player's late
  -- cancellation, `withheld_czk` on an admin removal that returned nothing.
  kept as (
    select e.booking_id,
           max(greatest(coalesce((e.metadata ->> 'forfeited_czk')::numeric, 0),
                        coalesce((e.metadata ->> 'withheld_czk')::numeric, 0))) as face
      from public.events e
     where e.booking_id in (select b.id from b where b.status = 'cancelled')
       and e.event_type in ('booking_cancelled', 'admin_booking_removed')
     group by e.booking_id
  ),
  red as (
    select l.booking_id, l.player_id, l.batch_id, (-l.delta_czk)::numeric as face
      from public.credit_ledger l
     where l.booking_id in (select b.id from b)
       and l.reason = 'redemption'
       and l.delta_czk < 0
  ),
  -- Every inflow a redemption could have drawn on: the batches named, and the
  -- unexpiring pool of every player who drew on it.
  inflow as (
    select s.id, s.player_id, s.delta_czk::numeric as face,
           (s.expires_at is null) as in_pool,
           case
             when s.reason = 'topup' and t.pass_games is not null then 'pass'
             when s.reason in ('topup', 'cancellation_credit') then 'credit'
             when s.reason in ('admin_grant', 'adjustment') and paid.recorded then 'credit'
             when s.reason in ('admin_grant', 'adjustment') then 'free'
             else 'credit'
           end as kind,
           case
             when s.reason = 'topup' and t.id is not null
               then coalesce(t.received_amount_czk, t.amount_czk)::numeric
             when s.reason in ('admin_grant', 'adjustment') and not paid.recorded then 0
             else s.delta_czk::numeric
           end as paid
      from public.credit_ledger s
      left join lateral (
        select t.id, t.pass_games, t.received_amount_czk, t.amount_czk
          from public.credit_topups t
         where s.reason = 'topup'
           and t.player_id = s.player_id
           and t.status = 'confirmed'
           and t.confirmed_at = s.created_at
         order by t.id
         limit 1
      ) t on true
      cross join lateral (
        select exists (
          select 1 from public.events e
           where s.reason in ('admin_grant', 'adjustment')
             and e.event_type = 'payment_unmatched'
             and e.player_id = s.player_id
             and e.created_at = s.created_at
             and e.metadata ->> 'amount_czk' = s.delta_czk::text
        ) as recorded
      ) paid
     where s.delta_czk > 0
       and s.batch_id is null
       and (s.id in (select red.batch_id from red where red.batch_id is not null)
            or (s.expires_at is null
                and s.player_id in (select red.player_id from red where red.batch_id is null)))
  ),
  pool as (
    select i.player_id,
           sum(i.face) as face,
           coalesce(sum(i.face) filter (where i.kind = 'pass'), 0)   as pass_face,
           coalesce(sum(i.paid) filter (where i.kind = 'pass'), 0)   as pass_paid,
           coalesce(sum(i.face) filter (where i.kind = 'credit'), 0) as credit_face,
           coalesce(sum(i.paid) filter (where i.kind = 'credit'), 0) as credit_paid
      from inflow i
     where i.in_pool
     group by i.player_id
  ),
  -- Each redemption split into what it was, at what was paid for it.
  part as (
    select red.booking_id, red.face,
           case
             when bt.id is not null then case when bt.kind = 'pass' then red.face else 0 end
             when p.face > 0 then red.face * p.pass_face / p.face
             else 0
           end as pass_face,
           case
             when bt.id is not null then case when bt.kind = 'pass' then red.face * bt.paid / bt.face else 0 end
             when p.face > 0 then red.face * p.pass_paid / p.face
             else 0
           end as pass_value,
           case
             when bt.id is not null then case when bt.kind = 'credit' then red.face else 0 end
             when p.face > 0 then red.face * p.credit_face / p.face
             else red.face
           end as credit_face,
           case
             when bt.id is not null then case when bt.kind = 'credit' then red.face * bt.paid / bt.face else 0 end
             when p.face > 0 then red.face * p.credit_paid / p.face
             else red.face
           end as credit_value
      from red
      left join inflow bt on bt.id = red.batch_id and not bt.in_pool
      left join pool p on p.player_id = red.player_id and red.batch_id is null
  ),
  spent as (
    select part.booking_id,
           sum(part.face) as face,
           sum(part.pass_face) as pass_face, sum(part.pass_value) as pass_value,
           sum(part.credit_face) as credit_face, sum(part.credit_value) as credit_value
      from part
     group by part.booking_id
  ),
  -- The Credit face each booking still holds, and the money it took.
  basis as (
    select b.*,
           case when b.status = 'cancelled'
                then least(coalesce(k.face, 0), b.credit_applied_czk)
                else b.credit_applied_czk end::numeric as credit_face,
           case
             when b.status = 'cancelled'
               then greatest(coalesce(k.face, 0) - b.credit_applied_czk, 0)
             when b.status = 'confirmed' and b.payment_method <> 'seed_free'
               then greatest(b.price_czk - b.credit_applied_czk, 0)
             else 0
           end::numeric as cash,
           sp.face as r_face, sp.pass_face as r_pass_face, sp.pass_value as r_pass_value,
           sp.credit_face as r_credit_face, sp.credit_value as r_credit_value
      from b
      left join kept k on k.booking_id = b.id
      left join spent sp on sp.booking_id = b.id
  ),
  valued as (
    select x.*,
           case when coalesce(x.r_face, 0) > 0 then x.credit_face * x.r_pass_face / x.r_face else 0 end as c_pass_face,
           case when coalesce(x.r_face, 0) > 0 then x.credit_face * x.r_pass_value / x.r_face else 0 end as c_pass_value,
           case when coalesce(x.r_face, 0) > 0 then x.credit_face * x.r_credit_face / x.r_face else x.credit_face end as c_credit_face,
           case when coalesce(x.r_face, 0) > 0 then x.credit_face * x.r_credit_value / x.r_face else x.credit_face end as c_credit_value,
           case when x.status = 'cancelled' then 0 else 1 + x.guest_count end as held
      from basis x
  )
  select v.id,
         v.game_id,
         v.player_id,
         v.status,
         v.held,
         round(case
                 when v.status <> 'confirmed' then 0
                 when v.payment_method = 'seed_free' then 0
                 else greatest(v.held - least(v.credit_face / v_seat_price, v.held), 0)
               end, 2),
         round(case when v.status = 'cancelled' then 0 else v.c_pass_face / v_seat_price end, 2),
         round(case when v.status = 'cancelled' then 0 else v.c_credit_face / v_seat_price end, 2),
         round(case
                 when v.status = 'cancelled' then 0
                 when v.status = 'confirmed' and v.payment_method = 'seed_free' then v.held
                 else (v.credit_face - v.c_pass_face - v.c_credit_face) / v_seat_price
               end, 2),
         round(case
                 when v.status = 'reserved'
                   then greatest(v.held - least(v.credit_face / v_seat_price, v.held), 0)
                 else 0
               end, 2),
         round(case when v.status = 'cancelled' then 0 else v.cash end, 2),
         round(case when v.status = 'cancelled' then 0 else v.c_pass_value end, 2),
         round(case when v.status = 'cancelled' then 0 else v.c_credit_value end, 2),
         round(case when v.status = 'cancelled'
                    then v.cash + v.c_pass_value + v.c_credit_value else 0 end, 2),
         case when v.status = 'reserved'
              then greatest(v.price_czk - v.credit_applied_czk, 0) else 0 end
    from valued v;
end $function$;

CREATE OR REPLACE FUNCTION public.next_weekly_kickoff(p_starts_at timestamp with time zone)
 RETURNS timestamp with time zone
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select ((p_starts_at at time zone 'Europe/Prague') + interval '7 days') at time zone 'Europe/Prague'
$function$;

CREATE OR REPLACE FUNCTION public.extend_recurring_series(p_series_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_template public.games%rowtype;
  v_next     timestamptz;
  v_id       uuid;
  v_created  integer := 0;
  v_horizon  constant interval := make_interval(days => public.recurring_horizon_days());
begin
  perform pg_advisory_xact_lock(hashtextextended('recurring:' || p_series_id::text, 0));

  loop
    -- The latest game of the series, whatever its status: a cancelled week is
    -- still the shape of the one after it.
    select * into v_template
      from public.games g
     where g.series_id = p_series_id
     order by g.starts_at desc
     limit 1;
    exit when not found or not v_template.recurring;

    v_next := public.next_weekly_kickoff(v_template.starts_at);
    -- Weeks already gone are skipped: a series nobody extended for a month
    -- resumes next week, it does not create games in the past.
    while v_next <= now() loop
      v_next := public.next_weekly_kickoff(v_next);
    end loop;
    exit when v_next >= now() + v_horizon;

    insert into public.games (
      venue, venue_id, starts_at, capacity, price_czk, status, city, brand,
      format, surface, notes, duration_minutes, allowed_skill_levels, subs_per_team,
      meeting_point, pitch_name, guest_count, language, indoor, series_id, recurring
    )
    select
      g.venue, g.venue_id, v_next, g.capacity, g.price_czk, 'published', g.city, g.brand,
      g.format, g.surface, g.notes, g.duration_minutes, g.allowed_skill_levels, g.subs_per_team,
      g.meeting_point, g.pitch_name, 0, g.language, g.indoor, p_series_id, true
      from public.games g
     where g.id = v_template.id
    returning id into v_id;

    -- The organizer comes with the game — name, phone, handle and the linked
    -- player — so the copy's card and contact block read like the original's.
    insert into public.game_organizer_contacts
      (game_id, organizer_name, organizer_phone, organizer_telegram, organizer_player_id)
    select v_id, c.organizer_name, c.organizer_phone, c.organizer_telegram, c.organizer_player_id
      from public.game_organizer_contacts c
     where c.game_id = v_template.id;

    insert into public.events (event_type, game_id, metadata, city, brand)
    values ('game_published', v_id,
            jsonb_build_object('capacity', v_template.capacity, 'price_czk', v_template.price_czk,
                               'rail', 'recurring', 'series_id', p_series_id,
                               'copied_from', v_template.id),
            v_template.city, v_template.brand);

    v_created := v_created + 1;
  end loop;

  return v_created;
end $function$;

CREATE OR REPLACE FUNCTION public.cancel_game_with_reason(p_game_id uuid, p_reason text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_game   public.games%rowtype;
  v_reason text;
  v_count  integer;
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION';
  end if;

  v_reason := nullif(btrim(coalesce(p_reason, '')), '');
  if v_reason is null then
    raise exception 'REASON_REQUIRED';
  end if;
  if length(v_reason) > 500 then
    raise exception 'REASON_TOO_LONG';
  end if;

  select * into v_game from public.games g where g.id = p_game_id;
  if not found then raise exception 'GAME_NOT_FOUND'; end if;

  -- The loop, the credits, the waitlist clear and the status change.
  v_count := public.cancel_game(p_game_id);

  /*
   * THE REASON GOES ON THE EVENT `cancel_game` JUST WROTE rather than onto a
   * second one. Two `game_cancelled` rows for one cancellation would make the
   * count of cancellations wrong for anybody reading the log, which is the
   * one thing an audit trail must not be.
   */
  update public.events
     set metadata = metadata || jsonb_build_object('reason', v_reason)
   where event_type = 'game_cancelled'
     and game_id = p_game_id
     and created_at >= now() - interval '1 minute';

  -- The public announcement. Titles and bodies are plain text; the reason is
  -- an admin's own words and is stored verbatim.
  insert into public.notifications (title, body)
  values (
    'Game cancelled — ' || v_game.venue,
    to_char(v_game.starts_at at time zone 'Europe/Prague', 'Dy DD Mon, HH24:MI')
      || E'\n' || v_reason
  );

  return v_count;
end
$function$;

CREATE OR REPLACE FUNCTION public.set_game_language(p_game_id uuid, p_language text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION';
  end if;

  if p_language is null or p_language not in ('en-cs', 'uk-ru') then
    raise exception 'INVALID_LANGUAGE' using detail = coalesce(p_language, '<null>');
  end if;

  update public.games set language = p_language where id = p_game_id;

  if not found then
    raise exception 'GAME_NOT_FOUND';
  end if;
end
$function$;

CREATE OR REPLACE FUNCTION public.set_venue_amenities(p_venue_id uuid, p_amenities text[])
 RETURNS text[]
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_clean text[];
begin
  if not (public.is_admin_caller() or public.is_service_role()) then
    raise exception 'INSUFFICIENT_PERMISSION' using detail = 'admin only';
  end if;

  if not exists (select 1 from public.venues where id = p_venue_id) then
    raise exception 'VENUE_NOT_FOUND';
  end if;

  -- Distinct and ordered, so two admins ticking the same boxes in a different
  -- order produce the same row and the grid renders in one stable order rather
  -- than in the order somebody happened to click.
  select coalesce(array_agg(a order by a), array[]::text[])
    into v_clean
    from (select distinct unnest(coalesce(p_amenities, array[]::text[])) as a) s;

  if not (v_clean <@ array[
    'bibs', 'gloves', 'balls', 'water',
    'showers', 'parking', 'lockers', 'wifi', 'first_aid', 'drinks'
  ]::text[]) then
    raise exception 'AMENITY_UNKNOWN' using detail = array_to_string(v_clean, ',');
  end if;

  update public.venues set amenities = v_clean where id = p_venue_id;

  return v_clean;
end $function$;

CREATE OR REPLACE FUNCTION public.games_follow_city()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_city text;
  v_currency text;
begin
  if new.venue_id is not null then
    select v.city into v_city from public.venues v where v.id = new.venue_id;
    new.city := coalesce(v_city, new.city);
  end if;

  if new.status in ('published', 'full') then
    select c.currency into v_currency from public.cities c where c.slug = new.city;
    if v_currency is distinct from 'CZK' then
      raise exception 'CITY_PAYMENTS_NOT_READY' using errcode = 'P0001';
    end if;
  end if;

  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.venue_pitch_costs_default()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.venue_pitch_costs (venue_id) values (new.id)
  on conflict (venue_id) do nothing;
  return new;
end $function$;

drop function if exists public.credit_price(text);
drop function if exists public.city_time_zone(text);
alter table public.cities drop constraint cities_live_can_take_money, drop constraint cities_credit_price_positive, drop column credit_price;

revoke all on function public.credit_batches(uuid) from public, anon, authenticated;
revoke all on function public.my_credit_batches() from public, anon;
revoke all on function public.batches_expiring_soon(integer) from public, anon, authenticated;
revoke all on function public.create_pass_topup(integer) from public, anon;
revoke all on function public.begin_pass_purchase(integer) from public, anon;
revoke all on function public.settle_checkout_session(text, integer) from public, anon, authenticated;
revoke all on function public.confirm_online_purchase(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.grant_credit(uuid, integer, public.credit_reason, boolean, text) from public, anon;
grant execute on function public.credit_batches(uuid) to service_role;
grant execute on function public.my_credit_batches() to authenticated, service_role;
grant execute on function public.batches_expiring_soon(integer) to service_role;
grant execute on function public.create_pass_topup(integer) to authenticated, service_role;
grant execute on function public.begin_pass_purchase(integer) to authenticated, service_role;
grant execute on function public.settle_checkout_session(text, integer) to service_role;
grant execute on function public.confirm_online_purchase(uuid, text, integer) to service_role;
grant execute on function public.grant_credit(uuid, integer, public.credit_reason, boolean, text) to authenticated, service_role;
commit;
