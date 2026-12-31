-- =============================================================================
-- Compliments, XP and rewards (REQUESTS.md row 491, 31 Dec 2026).
--
--   * `player_kudos`  — "great passer": a player praises another one they shared
--     a game with, for seven days after it. Praise only; there is no score.
--   * XP is COUNTED, NEVER STORED, like the badges it replaces: everything it is
--     made of is already in the database, so an old game counts from the first
--     day and a cancelled one stops counting by itself.
--   * `xp_rewards`    — what was actually given for it: a free game every
--     2,500 XP, taken when the player taps it, and 10% off one Game Pass at
--     levels 3, 5 and 7. The row is what stops a reward being given twice.
--
-- THE NUMBERS LIVE HERE AND NOWHERE ELSE (`xp_rules`, `xp_levels`,
-- `accomplishment_tiers`); the app reads them. A weekly player earns about 160 XP a
-- game, so a free game is roughly every fifteenth.
--
-- A free game is a credit with the reason `admin_grant`, which HQ already
-- counts as a gift: no revenue, not a paid visit.
--
-- ADDITIVE. Hraj Fotbal neither reads nor writes any of this, and buying a pass
-- without a discount is the same call as before.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. The rules
-- -----------------------------------------------------------------------------

create function public.xp_rules()
returns table (
  game integer, week_in_a_row integer, guest integer, guests_max integer,
  kudos_received integer, kudos_received_max integer, kudos_given integer,
  free_game_every integer, pass_discount_percent integer, kudos_days integer, kudos_per_player integer)
language sql immutable set search_path = ''
as $$ select 100, 20, 20, 3, 5, 4, 10, 2500, 10, 7, 3 $$;

-- `reward` is what reaching the level gives: a ring round the photo, or the pass discount.
create function public.xp_levels()
returns table (level integer, needs integer, reward text)
language sql immutable set search_path = ''
as $$
  values (1, 0, null), (2, 300, 'ring_sand'), (3, 1000, 'pass_discount'), (4, 2500, 'ring_terracotta'),
         (5, 5000, 'pass_discount'), (6, 10000, 'ring_gold'), (7, 20000, 'pass_discount')
$$;

create function public.accomplishment_tiers()
returns table (key text, tier integer, goal integer, xp integer)
language sql immutable set search_path = ''
as $$
  values ('games', 1, 1, 50),   ('games', 2, 10, 100),   ('games', 3, 50, 250),
         ('streak', 1, 3, 50),  ('streak', 2, 6, 100),   ('streak', 3, 12, 250),
         ('kudos', 1, 5, 50),   ('kudos', 2, 25, 100),   ('kudos', 3, 100, 250),
         ('met', 1, 20, 50),    ('met', 2, 75, 100),     ('met', 3, 200, 250),
         ('pitches', 1, 2, 50), ('pitches', 2, 4, 100),  ('pitches', 3, 8, 250),
         ('guests', 1, 1, 50),  ('guests', 2, 5, 100),   ('guests', 3, 15, 250)
$$;

create function public.kudos_kinds(p_sport text)
returns text[]
language sql immutable set search_path = ''
as $$
  select case p_sport
    when 'volleyball' then array['setting', 'spiking', 'blocking', 'digging', 'serving', 'vibes']
    when 'basketball' then array['passing', 'shooting', 'defending', 'rebounding', 'workrate', 'vibes']
    else                   array['passing', 'finishing', 'defending', 'goalkeeping', 'workrate', 'vibes']
  end
$$;

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------

create table public.player_kudos (
  id          uuid primary key default gen_random_uuid(),
  game_id     uuid not null references public.games (id) on delete cascade,
  giver_id    uuid not null references public.players (id) on delete cascade,
  receiver_id uuid not null references public.players (id) on delete cascade,
  kind        text not null,
  created_at  timestamptz not null default now(),
  constraint player_kudos_once unique (game_id, giver_id, receiver_id, kind),
  constraint player_kudos_not_yourself check (giver_id <> receiver_id),
  constraint player_kudos_kind check (kind in (
    'passing', 'finishing', 'defending', 'goalkeeping', 'workrate', 'vibes', 'setting', 'spiking',
    'blocking', 'digging', 'serving', 'shooting', 'rebounding'))
);
create index player_kudos_receiver_idx on public.player_kudos (receiver_id);
create index player_kudos_giver_idx on public.player_kudos (giver_id);

create table public.xp_rewards (
  id         uuid primary key default gen_random_uuid(),
  player_id  uuid not null references public.players (id) on delete cascade,
  kind       text not null check (kind in ('free_game', 'pass_discount')),
  -- free_game: the 1st, 2nd, 3rd … one. pass_discount: the level it came with.
  step       integer not null check (step > 0),
  ledger_id  uuid references public.credit_ledger (id) on delete set null,
  topup_id   uuid references public.credit_topups (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint xp_rewards_once unique (player_id, kind, step)
);

-- Which level's discount a purchase used. Null: full price.
alter table public.credit_topups add column discount_step integer;

alter table public.player_kudos enable row level security;
alter table public.xp_rewards enable row level security;
revoke all on public.player_kudos, public.xp_rewards from public, anon, authenticated;
grant select on public.player_kudos, public.xp_rewards to service_role;

alter table public.notifications drop constraint if exists notifications_kind_catalog;
alter table public.notifications add constraint notifications_kind_catalog check (
  kind is null or kind in ('no_show_warning', 'no_show_cleared', 'checkout_game_full', 'kudos_received'));

-- -----------------------------------------------------------------------------
-- 3. Counting
--
-- `set jit = off`: the planner overrates these small counts and compiles them,
-- which took 650 ms for an answer that takes 6.
-- -----------------------------------------------------------------------------

-- Every number XP is made of, for several players at once (a lineup is up to
-- 21). A game counts once it has ended, whether or not the job that marks it
-- played has run; a no-show does not count.
create function public.xp_facts(p_players uuid[])
returns table (
  player_id uuid, games integer, streak integer, kudos integer, met integer, pitches integer, guests integer,
  xp_games integer, xp_weeks integer, xp_guests integer, xp_kudos integer, xp_praise integer)
language sql stable security definer set search_path = ''
as $$
  with played as (
    select b.player_id, b.game_id, coalesce(b.guest_count, 0) as guests,
           coalesce(g.venue_id::text, g.venue) as pitch,
           date_trunc('week', g.starts_at at time zone coalesce(c.time_zone, 'Europe/Prague'))::date as week
      from public.bookings b
      join public.games g on g.id = b.game_id
      left join public.cities c on c.slug = g.city
     where b.player_id = any (p_players)
       and b.status in ('reserved', 'confirmed')
       and b.attendance is distinct from 'no_show'
       and g.status not in ('draft', 'cancelled')
       and g.starts_at + make_interval(mins => coalesce(g.duration_minutes, 60)) <= now()
  ),
  base as (
    select p.player_id, count(distinct p.game_id)::integer as games, count(distinct p.pitch)::integer as pitches,
           sum(p.guests)::integer as guests, sum(least(p.guests, r.guests_max))::integer as paid_guests
      from played p cross join public.xp_rules() r group by p.player_id
  ),
  runs as (
    select w.player_id, count(*)::integer as length
      from (select d.player_id, d.week,
                   d.week - 7 * (row_number() over (partition by d.player_id order by d.week))::integer as run
              from (select distinct player_id, week from played) d) w
     group by w.player_id, w.run
  ),
  weeks as (
    select runs.player_id, max(length)::integer as longest, sum(length - 1)::integer as following
      from runs group by runs.player_id
  ),
  received as (
    select k.receiver_id, sum(k.n)::integer as total, sum(least(k.n, r.kudos_received_max))::integer as counted
      from (select receiver_id, game_id, count(*) as n from public.player_kudos
             where receiver_id = any (p_players) group by receiver_id, game_id) k
      cross join public.xp_rules() r group by k.receiver_id
  ),
  given as (
    select giver_id, count(distinct game_id)::integer as games
      from public.player_kudos where giver_id = any (p_players) group by giver_id
  )
  select p.id, coalesce(b.games, 0), coalesce(w.longest, 0), coalesce(k.total, 0),
         case when b.games > 0 then public.players_met(p.id) else 0 end,
         coalesce(b.pitches, 0), coalesce(b.guests, 0),
         coalesce(b.games, 0) * r.game, coalesce(w.following, 0) * r.week_in_a_row,
         coalesce(b.paid_guests, 0) * r.guest, coalesce(k.counted, 0) * r.kudos_received,
         coalesce(g.games, 0) * r.kudos_given
    from public.players p
    cross join public.xp_rules() r
    left join base b on b.player_id = p.id
    left join weeks w on w.player_id = p.id
    left join received k on k.receiver_id = p.id
    left join given g on g.giver_id = p.id
   where p.id = any (p_players)
$$;

create function public.xp_totals(p_players uuid[])
returns table (player_id uuid, xp integer, level integer)
language sql stable security definer set search_path = '' set jit = off
as $$
  select t.player_id, t.xp, (select max(l.level) from public.xp_levels() l where l.needs <= t.xp)
    from (
      select f.player_id,
             f.xp_games + f.xp_weeks + f.xp_guests + f.xp_kudos + f.xp_praise
             + coalesce((select sum(a.xp) from public.accomplishment_tiers() a
                          where a.goal <= case a.key
                            when 'games' then f.games when 'streak' then f.streak when 'kudos' then f.kudos
                            when 'met' then f.met when 'pitches' then f.pitches when 'guests' then f.guests end), 0)::integer as xp
        from public.xp_facts(p_players) f
    ) t
$$;

create function public.free_games_taken(p_player uuid)
returns integer language sql stable security definer set search_path = ''
as $$ select coalesce(max(r.step), 0) from public.xp_rewards r where r.player_id = p_player and r.kind = 'free_game' $$;

-- The lowest level whose Game Pass discount this player has reached and not used, or null.
create function public.pass_discount_step(p_player uuid)
returns integer language sql stable security definer set search_path = '' set jit = off
as $$
  select min(l.level)
    from public.xp_levels() l
    join public.xp_totals(array[p_player]) t on t.level >= l.level
   where l.reward = 'pass_discount'
     and not exists (select 1 from public.xp_rewards r
                      where r.player_id = p_player and r.kind = 'pass_discount' and r.step = l.level)
$$;

-- What a profile shows. `p_own` adds what only the player themselves needs.
create function public.player_progress(p_player uuid, p_own boolean)
returns jsonb language sql stable security definer set search_path = '' set jit = off
as $$
  select jsonb_build_object(
    'xp', t.xp,
    'level', t.level,
    'levelFrom', (select l.needs from public.xp_levels() l where l.level = t.level),
    'levelTo', (select l.needs from public.xp_levels() l where l.level = t.level + 1),
    'nextReward', (select l.reward from public.xp_levels() l where l.level = t.level + 1),
    'accomplishments', (
      select jsonb_agg(jsonb_build_object('key', a.key, 'value', a.value, 'goals', a.goals, 'xp', a.xps) order by a.first)
        from (
          select i.key, min(i.value) as value, min(i.place) as first,
                 jsonb_agg(i.goal order by i.tier) as goals, jsonb_agg(i.xp order by i.tier) as xps
            from (select x.*, row_number() over () as place,
                         case x.key when 'games' then f.games when 'streak' then f.streak when 'kudos' then f.kudos
                           when 'met' then f.met when 'pitches' then f.pitches when 'guests' then f.guests end as value
                    from public.accomplishment_tiers() x) i
           group by i.key) a),
    'kudos', (
      select coalesce(jsonb_agg(jsonb_build_object('kind', k.kind, 'count', k.n) order by k.n desc, k.kind), '[]'::jsonb)
        from (select kind, count(*) as n from public.player_kudos where receiver_id = p_player group by kind) k)
  ) || case when not p_own then '{}'::jsonb else jsonb_build_object(
    'sources', jsonb_build_object('games', f.xp_games, 'weeks', f.xp_weeks, 'guests', f.xp_guests,
                                  'kudos', f.xp_kudos, 'praise', f.xp_praise,
                                  'accomplishments', t.xp - f.xp_games - f.xp_weeks - f.xp_guests - f.xp_kudos - f.xp_praise),
    'rules', to_jsonb(r),
    'levels', (select jsonb_agg(jsonb_build_object('level', l.level, 'needs', l.needs, 'reward', l.reward) order by l.level)
                 from public.xp_levels() l),
    'freeGamesTaken', public.free_games_taken(p_player),
    'freeGamesReady', greatest(0, t.xp / r.free_game_every - public.free_games_taken(p_player)),
    'passDiscountReady', public.pass_discount_step(p_player) is not null) end
  from public.xp_totals(array[p_player]) t
  join public.xp_facts(array[p_player]) f on f.player_id = t.player_id
  cross join public.xp_rules() r
$$;

create function public.my_progress()
returns jsonb language sql stable security definer set search_path = '' set jit = off
as $$ select public.player_progress(public.current_player_id(), true) where public.current_player_id() is not null $$;

-- Level, accomplishments and compliments are as public as games played is.
create function public.public_player_progress(p_nickname text)
returns jsonb language sql stable security definer set search_path = '' set jit = off
as $$
  select public.player_progress(p.id, false)
    from public.players p
   where lower(p.nickname) = lower(btrim(p_nickname)) and p.auth_user_id is not null and p.deleted_at is null
$$;

-- The ring round each photo in a lineup. Level 1 has none, so it is left out.
create function public.lineup_levels(p_game_id uuid)
returns table (nickname text, level integer)
language sql stable security definer set search_path = '' set jit = off
as $$
  select p.nickname, t.level
    from public.xp_totals(array(
           select b.player_id from public.bookings b
             join public.games g on g.id = b.game_id and g.status <> 'draft'
            where b.game_id = p_game_id and b.status in ('reserved', 'confirmed'))) t
    join public.players p on p.id = t.player_id and p.auth_user_id is not null and p.deleted_at is null
   where t.level > 1
$$;

-- -----------------------------------------------------------------------------
-- 4. Compliments
-- -----------------------------------------------------------------------------

-- Open to whoever may rate the game, for `kudos_days` after it ended.
create function public.kudos_open(p_player uuid, p_game_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.game_review_allowed(p_player, p_game_id) and exists (
    select 1 from public.games g cross join public.xp_rules() r
     where g.id = p_game_id
       and g.starts_at + make_interval(mins => coalesce(g.duration_minutes, 60)) > now() - make_interval(days => r.kudos_days))
$$;

-- The people the caller played this game with, and what the caller said about each.
create function public.kudos_teammates(p_game_id uuid)
returns table (nickname text, photo_path text, given text[])
language sql stable security definer set search_path = ''
as $$
  select p.nickname, p.photo_path,
         coalesce((select array_agg(k.kind order by k.created_at) from public.player_kudos k
                    where k.game_id = p_game_id and k.receiver_id = p.id and k.giver_id = public.current_player_id()), '{}')
    from public.bookings b
    join public.players p on p.id = b.player_id
   where b.game_id = p_game_id
     and b.status in ('reserved', 'confirmed')
     and b.attendance is distinct from 'no_show'
     and p.auth_user_id is not null and p.deleted_at is null
     and p.id <> public.current_player_id()
     and public.kudos_open(public.current_player_id(), p_game_id)
   order by lower(p.nickname)
$$;

-- Replaces what the caller said about one player. An empty list takes it back.
create function public.give_kudos(p_game_id uuid, p_nickname text, p_kinds text[])
returns text[]
language plpgsql security definer set search_path = ''
as $$
declare
  v_giver    uuid := public.current_player_id();
  v_receiver uuid;
  v_booking  uuid;
  v_game     public.games%rowtype;
  v_kinds    text[] := array(select distinct k from unnest(coalesce(p_kinds, '{}')) k where k is not null);
begin
  if v_giver is null then
    raise exception 'INSUFFICIENT_PERMISSION';
  end if;
  if not public.kudos_open(v_giver, p_game_id) then
    raise exception 'KUDOS_CLOSED';
  end if;
  select * into v_game from public.games g where g.id = p_game_id;
  if not (v_kinds <@ public.kudos_kinds(v_game.sport))
     or cardinality(v_kinds) > (select r.kudos_per_player from public.xp_rules() r) then
    raise exception 'KUDOS_INVALID';
  end if;

  select p.id, b.id into v_receiver, v_booking
    from public.players p
    join public.bookings b on b.player_id = p.id and b.game_id = p_game_id
     and b.status in ('reserved', 'confirmed') and b.attendance is distinct from 'no_show'
   where lower(p.nickname) = lower(btrim(p_nickname))
     and p.auth_user_id is not null and p.deleted_at is null and p.id <> v_giver
   limit 1;
  if v_receiver is null then
    raise exception 'KUDOS_NOT_TEAMMATE';
  end if;

  delete from public.player_kudos k
   where k.game_id = p_game_id and k.giver_id = v_giver and k.receiver_id = v_receiver and not (k.kind = any (v_kinds));
  insert into public.player_kudos (game_id, giver_id, receiver_id, kind)
  select p_game_id, v_giver, v_receiver, k from unnest(v_kinds) k
  on conflict on constraint player_kudos_once do nothing;

  -- One message a game, however many people praised them, and no names in it.
  if cardinality(v_kinds) > 0 and not exists (
    select 1 from public.notifications n where n.booking_id = v_booking and n.kind = 'kudos_received') then
    insert into public.notifications (title, body, recipient_id, kind, booking_id)
    values ('You got a compliment', 'Someone you played with liked your game. See it on your profile.',
            v_receiver, 'kudos_received', v_booking);
  end if;
  return v_kinds;
end $$;

-- -----------------------------------------------------------------------------
-- 5. Rewards
-- -----------------------------------------------------------------------------

-- One free game, as a credit in the player's own city. Refused when it was not
-- earned; the player's row is locked, so two taps give one.
create function public.claim_free_game()
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_player uuid := public.current_player_id();
  v_city   text;
  v_step   integer;
  v_ledger uuid;
begin
  if v_player is null then
    raise exception 'INSUFFICIENT_PERMISSION';
  end if;
  perform 1 from public.players p where p.id = v_player for update;

  v_step := public.free_games_taken(v_player) + 1;
  if (select t.xp from public.xp_totals(array[v_player]) t)
     < v_step * (select r.free_game_every from public.xp_rules() r) then
    raise exception 'XP_NOT_ENOUGH';
  end if;

  select c.slug into v_city
    from public.players p join public.cities c on c.slug = p.home_city and c.status = 'live' and c.credit_price is not null
   where p.id = v_player;
  v_city := coalesce(v_city, 'prague');

  insert into public.credit_ledger (player_id, delta_czk, reason, expires_at, note, city)
  values (v_player, public.credit_price(v_city), 'admin_grant',
          now() + make_interval(days => public.credit_validity_days()), 'XP reward', v_city)
  returning id into v_ledger;
  insert into public.xp_rewards (player_id, kind, step, ledger_id) values (v_player, 'free_game', v_step, v_ledger);
  insert into public.events (event_type, player_id, metadata, city, brand)
  values ('credit_issued', v_player,
          jsonb_build_object('amount_czk', public.credit_price(v_city), 'reason', 'admin_grant', 'note', 'XP reward', 'step', v_step),
          v_city, 'playllu');
  return v_city;
end $$;

-- A pass bought with the level's discount: an ordinary purchase, priced lower
-- before the player reaches the payment page. The discount is spent when the
-- payment arrives, so an abandoned checkout costs nobody theirs.
create function public.begin_discounted_pass_purchase(p_pass_games integer, p_city text default 'prague')
returns public.credit_topups
language plpgsql security definer set search_path = ''
as $$
declare
  v_row  public.credit_topups;
  v_step integer := public.pass_discount_step(public.current_player_id());
begin
  v_row := public.begin_pass_purchase(p_pass_games, p_city);
  if v_step is null then
    return v_row;
  end if;
  update public.credit_topups t
     set discount_step = v_step,
         amount_czk = round(t.amount_czk * (100 - (select r.pass_discount_percent from public.xp_rules() r)) / 100.0)
   where t.id = v_row.id
   returning * into v_row;
  return v_row;
end $$;

create function public.pass_discount_used()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.xp_rewards (player_id, kind, step, topup_id)
  values (new.player_id, 'pass_discount', new.discount_step, new.id)
  on conflict on constraint xp_rewards_once do nothing;
  return new;
end $$;

create trigger pass_discount_used
  after update of status on public.credit_topups
  for each row when (new.status = 'confirmed' and old.status <> 'confirmed' and new.discount_step is not null)
  execute function public.pass_discount_used();

-- `confirm_topup` gives a pass's credits only when exactly its price arrived.
-- For a discounted one that is the price the player was asked for. Patched in
-- place, as 20261229100000 does, and stops here if the text is not found once.
do $patch$
declare
  v_old constant text := 'if found and v_received = v_tier.price_czk then';
  v_new constant text := 'if found and ((v_topup.discount_step is null and v_received = v_tier.price_czk) or (v_topup.discount_step is not null and v_received = v_topup.amount_czk)) then';
  v_def text := pg_get_functiondef('public.confirm_topup(uuid, uuid, integer)'::regprocedure);
begin
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then
    raise exception 'xp: confirm_topup no longer contains the expected text';
  end if;
  execute replace(v_def, v_old, v_new);
end $patch$;

-- -----------------------------------------------------------------------------
-- 6. Who may call what
-- -----------------------------------------------------------------------------

do $grants$
declare
  v_fn regprocedure;
  v_public constant text[] := array['public_player_progress', 'lineup_levels'];
  v_players constant text[] := array['my_progress', 'kudos_teammates', 'give_kudos', 'claim_free_game', 'begin_discounted_pass_purchase'];
begin
  for v_fn in
    select p.oid::regprocedure from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname = any (v_public || v_players || array[
         'xp_rules', 'xp_levels', 'accomplishment_tiers', 'kudos_kinds', 'xp_facts', 'xp_totals', 'free_games_taken',
         'pass_discount_step', 'player_progress', 'kudos_open', 'pass_discount_used'])
  loop
    execute format('revoke all on function %s from public, anon, authenticated', v_fn);
    execute format('grant execute on function %s to service_role', v_fn);
    if (select proname from pg_proc where oid = v_fn) = any (v_players || v_public) then
      execute format('grant execute on function %s to authenticated', v_fn);
    end if;
    if (select proname from pg_proc where oid = v_fn) = any (v_public) then
      execute format('grant execute on function %s to anon', v_fn);
    end if;
  end loop;

  if has_table_privilege('authenticated', 'public.player_kudos', 'select')
     or has_table_privilege('authenticated', 'public.xp_rewards', 'insert')
     or has_function_privilege('authenticated', 'public.player_progress(uuid, boolean)', 'execute') then
    raise exception 'xp: a player can reach the tables or another player''s progress directly';
  end if;
end $grants$;
