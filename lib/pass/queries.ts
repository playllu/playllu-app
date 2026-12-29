import { isPlayllu } from "@/lib/brand";
import { creditPrice } from "@/lib/cities/money";
import { inCity } from "@/lib/cities/query";
import { policy } from "@/lib/policy";
import { createServerSupabaseClient } from "@/lib/supabase/clients";

/**
 * Reads for the game pass (§4.2).
 *
 * The tiers are anon-readable — the pass panel sits on the games list, which a
 * signed-out visitor reaches from a shared link — and the batches are read
 * through `my_credit_batches()`, which takes no argument and answers only
 * about the caller. Its player-id sibling `credit_batches()` is service-role
 * only, deliberately: a function that takes a player id and bypasses the
 * ledger's own-row RLS must not be handed to sessions.
 */

export interface PassTier {
  city: string;
  games: number;
  priceCzk: number;
  creditedCzk: number;
  /** How long its Credits last. */
  validityDays: number;
  /** What one game works out at. The number the offer is actually judged on. */
  perGameCzk: number;
  /** `creditedCzk - priceCzk`. Zero on the 1-game tier, and that is the point. */
  savingCzk: number;
}

export interface CreditBatch {
  city: string;
  batchId: string;
  originalCzk: number;
  remainingCzk: number;
  expiresAt: string;
}

export async function listPassTiers(city: string): Promise<PassTier[]> {
  const supabase = await createServerSupabaseClient();

  // `*`: `city` and `validity_days` exist once 20261229100000 has run.
  const { data, error } = await inCity(supabase.from("pass_tiers").select("*"), city).order("games", {
    ascending: true,
  });

  if (error || !data) return [];

  return data.map((row) => ({
    city,
    games: row.games,
    priceCzk: row.price_czk,
    creditedCzk: row.credited_czk,
    validityDays: row.validity_days ?? policy.credits.validityDays,
    // Rounded to a whole unit for display. Every current tier divides
    // exactly; the rounding is here so a future one that does not cannot
    // render "139.99999".
    perGameCzk: Math.round(row.price_czk / row.games),
    savingCzk: row.credited_czk - row.price_czk,
  }));
}

export async function passTier(city: string, games: number): Promise<PassTier | null> {
  return (await listPassTiers(city)).find((tier) => tier.games === games) ?? null;
}

/**
 * The caller's own expiring batches, soonest first.
 *
 * Returns an empty list for a signed-out visitor, which is the right answer
 * rather than an error: `my_credit_batches()` resolves the player from the
 * session and finds none.
 */
export async function listMyBatches(): Promise<CreditBatch[]> {
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase.rpc("my_credit_batches");
  if (error || !data) return [];

  return data
    // A spent-out batch is history, and the account page is answering "what
    // have I got" rather than "what did I have".
    .filter((row) => row.remaining_czk > 0)
    .map((row) => ({
      city: row.city ?? "prague",
      batchId: row.batch_id,
      originalCzk: row.original_czk,
      remainingCzk: row.remaining_czk,
      expiresAt: row.expires_at,
    }));
}

/**
 * The tier the pass page tags "Most popular".
 *
 * A RULING, not a measurement — nothing counts purchases per tier yet, and a
 * tag that claims to be data while being a constant is worse than one that is
 * openly a recommendation. Named here rather than compared inline so the day
 * it becomes a real number, there is one place to change.
 */
export function mostPopularGames(tiers: readonly PassTier[]): number {
  // Playllu's design tags 15; a city that does not sell it (Bangkok) falls back to 12.
  return isPlayllu() && tiers.some((tier) => tier.games === 15) ? 15 : 12;
}

/**
 * The best discount any tier offers, as a whole percent, floored.
 *
 * COMPUTED FROM THE TIERS, never written down. The insufficient-credits state
 * claims "save up to N %", and a hardcoded number drifts the first time a tier
 * price moves — a stale discount claim is a promise the pass page does not
 * keep, on the one screen that is asking someone to spend money.
 *
 * FLOORED, not rounded: claiming 23 % when the true figure is 23.3 % is
 * conservative, and claiming 24 % when it is 23.6 % would not be. The anchor
 * is `games x 150`, the same reference the tier cards strike through.
 */
export function bestDiscountPercent(tiers: PassTier[]): number {
  const best = tiers.reduce((max, tier) => {
    const anchor = tier.games * creditPrice(tier.city);
    if (anchor <= 0) return max;
    return Math.max(max, ((anchor - tier.priceCzk) / anchor) * 100);
  }, 0);
  return Math.floor(best);
}

/**
 * "≈ 5 games" for an amount of credit.
 *
 * THE GAMES-EQUIVALENT IS THE WHOLE REASON CZK WORKS AS THE UNIT (§4.2).
 * Unit-credits were rejected because per-game pricing varies — a "5 games"
 * balance starts owing fractions of a game the moment two games cost
 * differently. CZK with an approximate games count gives the same mental model
 * without lying about what is stored, and the "≈" is doing real work: it says
 * this is a guide, not a promise.
 *
 * Floored, never rounded up. Telling someone they have five games left when
 * they have four and a half is the one direction this must not err in.
 */
export function gamesEquivalent(amountCzk: number, city: string): number {
  return Math.floor(Math.max(0, amountCzk) / creditPrice(city));
}
