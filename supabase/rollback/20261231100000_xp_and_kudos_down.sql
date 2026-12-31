-- Undoes 20261231100000_xp_and_kudos.sql. Compliments and the record of rewards
-- given are dropped; credits already given stay in the players' wallets.
begin;

do $patch$
declare
  v_new constant text := 'if found and v_received = v_tier.price_czk then';
  v_old constant text := 'if found and ((v_topup.discount_step is null and v_received = v_tier.price_czk) or (v_topup.discount_step is not null and v_received = v_topup.amount_czk)) then';
begin
  execute replace(pg_get_functiondef('public.confirm_topup(uuid, uuid, integer)'::regprocedure), v_old, v_new);
end $patch$;

drop trigger if exists pass_discount_used on public.credit_topups;
drop function if exists public.pass_discount_used(), public.begin_discounted_pass_purchase(integer, text),
  public.claim_free_game(), public.give_kudos(uuid, text, text[]), public.kudos_teammates(uuid),
  public.kudos_open(uuid, uuid), public.lineup_levels(uuid), public.public_player_progress(text),
  public.my_progress(), public.player_progress(uuid, boolean), public.pass_discount_step(uuid),
  public.free_games_taken(uuid), public.xp_totals(uuid[]), public.xp_facts(uuid[]),
  public.kudos_kinds(text), public.accomplishment_tiers(), public.xp_levels(), public.xp_rules();
alter table public.credit_topups drop column if exists discount_step;
drop table if exists public.xp_rewards, public.player_kudos;

delete from public.notifications where kind = 'kudos_received';
alter table public.notifications drop constraint if exists notifications_kind_catalog;
alter table public.notifications add constraint notifications_kind_catalog check (
  kind is null or kind in ('no_show_warning', 'no_show_cleared', 'checkout_game_full'));

commit;
