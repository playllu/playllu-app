import { BuyPassButton } from "@/components/pass/BuyPassButton";
import { stripePassUrl } from "@/lib/payments/stripeLinks";
import { embeddedCheckoutEnabled } from "@/lib/payments/embeddedCheckout";
import { isPlayllu } from "@/lib/brand";
import { formatMoney } from "@/lib/format";
import { fillTemplate } from "@/lib/i18n/template";
import { getPlaylluWords } from "@/lib/playllu/server";
import { discountedPrice } from "@/lib/progress/progress";
import { soldByLink } from "@/lib/pass/soldByLink";
import { creditPrice } from "@/lib/cities/money";
import type { PassTier } from "@/lib/pass/queries";
import { getLocale, getStrings } from "@/lib/i18n/server";
import { creditsLabel } from "@/lib/pass/credits";

/**
 * One tier, with its per-game price, its saving, and ITS EXPIRY STATED LOUDLY.
 *
 * The expiry sits above the button in its own line rather than in small print
 * beside the price, because §4.2 rules that it is the thing a buyer has to
 * read before deciding: "An expiry discovered after purchase is a complaint;
 * an expiry read before purchase is a choice."
 *
 * EVERY TIER ON THIS PAGE IS A DISCOUNT, as of the 2026-08-02 ruling. The
 * 1-game tier — 150 for 150, no expiry — used to sit at the top as a reference
 * point, and the reference-point argument was wrong in practice: the first card
 * a reader saw was the one that saved them nothing, and the page read as "the
 * pass is not a discount". Tiers now start at five, the row is gone from
 * `pass_tiers` (migration 36), and the reference price is stated once in the
 * "How it works" panel where an explanation belongs.
 *
 * The saving is therefore unconditional here. There is no "standard price"
 * branch to fall back to, because a tier that saves nothing can no longer
 * exist: `pass_tiers_not_a_penalty` already forbade costing more than it
 * credits, and the seed no longer contains one at par.
 */
export async function PassTierCard({
  tier,
  mostPopular,
  signedIn,
  levelDiscount = null,
}: {
  tier: PassTier;
  /** The one pass of the page that is tagged; see `mostPopularGames`. */
  mostPopular: boolean;
  signedIn: boolean;
  /** Per cent off that this player's level gives them on their next pass. */
  levelDiscount?: number | null;
}) {
  const t = await getStrings();

  // The credits ruling: the tier is counted in credits, and one credit is one
  // game. Same quantity as the games count it replaces, under the noun the
  // wallet and the ledger also use.
  const locale = await getLocale();
  const heading = creditsLabel(tier.games, locale, t);

  /*
   * THE ANCHOR: what these games cost bought one at a time.
   *
   * `games x 150`, from the flat-150 fiat — not `creditedCzk`, which is the
   * wallet value a tier lands and is a different number. Struck through in
   * `danger` beside the price, because a discount nobody can see the original
   * of is not a discount, it is just a price.
   */
  const anchorCzk = tier.games * creditPrice(tier.city);

  /*
   * COMPUTED, NEVER TABULATED. A hardcoded percent list drifts the first time
   * a tier price moves and nothing catches it, because a wrong percentage is
   * still a plausible percentage.
   *
   * WHOLE PERCENT, ROUNDED TO NEAREST (owner's call). It was one decimal, so
   * the 5-credit tier advertised "−6.7 %" — a precision nobody needs on a
   * price comparison and one that reads as a calculation rather than as an
   * offer. `maximumFractionDigits: 0` rounds half away from zero, which is
   * what "nearest" means: 6.66… becomes 7.
   *
   * IT ROUNDS THE DISPLAY AND NOTHING ELSE. The price, the anchor and the
   * credited value are all exact integers from `pass_tiers`, and the buyer
   * pays `tier.priceCzk`. A rounded percentage beside two exact figures is a
   * summary, not a term — and it can only ever round in the range where the
   * two crowns figures above it already say precisely what the deal is.
   */
  const discountPercent = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(((anchorCzk - tier.priceCzk) / anchorCzk) * 100);

  // Through the embedded form at the city's own Stripe account; Prague also has
  // the older Payment Links, one per tier.
  const sellable =
    embeddedCheckoutEnabled(tier.city) || (tier.city === "prague" && stripePassUrl(tier.games) !== null);

  /*
   * THE PASS'S OWN DAYS: sixty for every Prague tier (Obchodní podmínky 5.4),
   * thirty to ninety in Bangkok. `confirm_topup` sets the same date in SQL.
   */
  const expiry = t.pass.tierExpiresDays.replace(
    "{days}",
    String(tier.validityDays),
  );

  if (isPlayllu()) {
    const words = await getPlaylluWords();
    const off = soldByLink(tier.city, tier.games) ? null : levelDiscount;
    const price = off ? discountedPrice(tier.priceCzk, off) : tier.priceCzk;
    const perGame = off ? Math.round(price / tier.games) : tier.perGameCzk;
    const [, amount, unit] = t.pass.tierPerGame.replace("{amount}", formatMoney(perGame, tier.city)).match(/^([\d\s.,]*)(.*)$/)!;
    return (
      <article
        data-testid="pass-tier"
        data-games={tier.games}
        data-most-popular={mostPopular ? "true" : "false"}
        className={`relative flex h-full flex-col rounded-[22px] p-6 ${
          mostPopular ? "border-2 border-terracotta bg-surface" : "border border-bark"
        }`}
      >
        {mostPopular && (
          <span
            data-testid="pass-tier-popular"
            className="absolute -top-3.5 right-5 rounded-pill bg-terracotta px-3.5 py-1 text-small font-extrabold text-oat"
          >
            {t.pass.tierMostPopular}
          </span>
        )}
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-[16px] font-extrabold text-oat">{heading}</h2>
          <span data-testid="pass-tier-discount" className="rounded-pill bg-terracotta px-3 py-0.5 text-small font-extrabold text-oat">
            {fillTemplate(words.save, { n: off ? String(Math.round((1 - price / anchorCzk) * 100)) : discountPercent })}
          </span>
        </div>
        <p data-testid="pass-tier-per-game" className="mb-0 mt-3 font-display leading-none">
          <span className="text-[56px] text-oat">{amount.trim()}</span>{" "}
          <span className="text-[24px] text-terracotta-light">{unit}</span>
        </p>
        <p className="mb-0 mt-3 flex flex-wrap items-baseline gap-x-3">
          <span data-testid="pass-tier-price" className="text-[19px] font-extrabold text-oat">
            {formatMoney(price, tier.city)}
          </span>
          <span data-testid="pass-tier-anchor" className="text-body text-sand line-through">
            {formatMoney(anchorCzk, tier.city)}
          </span>
        </p>
        <p data-testid="pass-tier-expiry" className="mb-5 mt-2 text-small text-sand">
          {expiry}
        </p>
        <div className="mt-auto">
          <BuyPassButton
            city={tier.city}
            games={tier.games}
            label={fillTemplate(words.buy, { credits: heading })}
            signedIn={signedIn}
            configured={sellable}
            variant={mostPopular ? "pill" : "pill-quiet"}
          />
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid="pass-tier"
      data-games={tier.games}
      data-most-popular={mostPopular ? "true" : "false"}
      className="lifted relative rounded-card p-5"
    >
      {/*
        The tag, on the card's top corner. A volt OUTLINE rather than a fill:
        a filled volt pill here would outrank the per-game price, and the
        hierarchy this card exists to fix is exactly that — one loud thing.

        `lifted` FOR THE FILL, `border-volt` OVER IT. The tag straddles the
        card's top edge, so its fill has to be the card's fill or the half
        sitting on the card reads as a darker notch cut out of it — which is
        what `bg-surface` became the moment item 2 lifted the card to
        `surface-raised`. The utility border wins over the component layer, so
        this keeps its volt edge while taking the shared fill.
      */}
      {mostPopular && (
        <span
          data-testid="pass-tier-popular"
          className="lifted absolute -top-2 right-4 rounded-pill border-volt px-3 py-1 text-small font-semibold text-volt"
        >
          {t.pass.tierMostPopular}
        </span>
      )}

      <h2 className="m-0 text-body-lg font-semibold text-bone">{heading}</h2>

      {/* LOUDEST: what a game costs at this tier. It is the number that
          differs between tiers and the one a reader is comparing. */}
      <p
        data-testid="pass-tier-per-game"
        className="mt-2 mb-0 font-display text-[34px] leading-none text-volt"
      >
        {t.pass.tierPerGame.replace("{amount}", formatMoney(tier.perGameCzk, tier.city))}
      </p>

      {/* Then the pass price, with the anchor struck beside it at the same
          size, and the discount quiet after both. */}
      <p className="mt-3 mb-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span data-testid="pass-tier-price" className="text-body-lg font-bold text-bone">
          {formatMoney(tier.priceCzk, tier.city)}
        </span>
        {/*
          THE STRUCK ANCHOR GOES `muted`, NOT `danger`.

          `danger` is the spots-left ladder's "nearly gone" red — the one place
          in this palette where colour carries MEANING rather than character.
          Spending it on a crossed-out price says the old price is an alarm,
          and it also means two unrelated things on two surfaces render in the
          same alarming red. The strike-through already says "not this one";
          the colour only has to say "quieter than the real price".

          All the pass law is untouched: the anchor is still the flat per-seat
          reference, still struck, still beside the real price at the same
          size, with the computed whole-percent discount after both.
        */}
        <span
          data-testid="pass-tier-anchor"
          className="text-body-lg text-muted line-through"
        >
          {formatMoney(anchorCzk, tier.city)}
        </span>
        <span data-testid="pass-tier-discount" className="text-small text-muted">
          {`\u2212${discountPercent}\u202f%`}
        </span>
      </p>

      {/* Then the expiry — still before the button, per §4.2: an expiry
          discovered after purchase is a complaint, read before it is a
          choice. Quieter than it was, because the price hierarchy above now
          carries the card. */}
      <p data-testid="pass-tier-expiry" className="mt-3 mb-0 text-small text-muted">
        {expiry}
      </p>

      {/* Quietest: the control. */}
      <div className="mt-4">
        {/*
          `configured` IS RESOLVED HERE, on the server (round 13, item 7).
          `NEXT_PUBLIC_*` is inlined at build time either way, but reading it
          in the card keeps the button a presentational component and keeps
          the one question "can this tier be sold" in the same place as the
          price it would be sold at.
        */}
        <BuyPassButton
          city={tier.city}
          games={tier.games}
          label={t.pass.tierPurchase}
          signedIn={signedIn}
          // Sellable through EITHER rail: the embedded form prices the tier
          // from `pass_tiers`, so it needs no per-tier link (round 25, item 2).
          configured={
            sellable
          }
          variant="quiet"
        />
      </div>
    </article>
  );
}
