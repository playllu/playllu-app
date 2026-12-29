import type { Metadata } from "next";
import { Headline } from "@/components/playllu/Headline";
import { PassTierCard } from "@/components/pass/PassTierCard";
import { isPlayllu } from "@/lib/brand";
import { getSessionUser } from "@/lib/auth/session";
import { listPassTiers } from "@/lib/pass/queries";
import { getStrings } from "@/lib/i18n/server";
import { searchListing } from "@/lib/seo/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getStrings();
  // "Game Pass" in search (2026-11-06, the owner); the page's own heading is unchanged.
  return { title: t.meta.passTitle, description: t.meta.passDescription, ...searchListing("/pass") };
}

export const dynamic = "force-dynamic";

/**
 * `/pass` — the tiers, with the expiry stated before the button (§4.2).
 *
 * A PASS IS DISCOUNTED WALLET CREDIT WITH AN EXPIRY. Not a ticket, not a
 * counter of games. The copy says so and the page shows CZK with a
 * games-equivalent beside it, because unit-credits were rejected for a good
 * reason: per-game pricing already varies, and a "5 games" balance starts
 * owing fractions of a game the moment two games cost differently.
 *
 * THE EXPIRY IS ON EVERY CARD, above the button, in its own line. §4.2 is
 * explicit: "An expiry discovered after purchase is a complaint; an expiry
 * read before purchase is a choice." That is the whole reason this page exists
 * rather than a dropdown on the top-up form.
 *
 * Readable signed out. Someone deciding whether this product is worth an
 * account should be able to see what it costs first; the buy button is what
 * needs a session, and it says so.
 */
export default async function PassPage() {
  const t = await getStrings();
  const [tiers, user] = await Promise.all([listPassTiers(), getSessionUser()]);

  if (isPlayllu()) {
    return (
      <main data-full-bleed className="relative z-10 mx-auto w-full max-w-shell px-gutter pb-16 pt-28 md:pt-32">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[640px]">
            <Headline text={t.pass.title} />
            <p className="mb-0 mt-5 text-body-lg leading-relaxed text-oat">{t.pass.lede}</p>
          </div>
          <div className="rounded-[20px] border border-bark px-6 py-4">
            <p data-testid="credit-equivalence" className="m-0 font-display text-[26px] leading-none text-terracotta-light">
              {t.pass.creditEqualsGame}
            </p>
            <p data-testid="pass-credit-unit" className="mb-0 mt-2 max-w-[280px] text-small text-sand">
              {t.pass.creditUnit}
            </p>
          </div>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-6 md:gap-5" data-testid="pass-tiers">
          {tiers.map((tier, index) => (
            // Three across, then two wider ones: the design's five passes.
            <div key={tier.games} className={index < 3 ? "md:col-span-2" : "md:col-span-3"}>
              <PassTierCard tier={tier} signedIn={user !== null} />
            </div>
          ))}
        </div>
        <section className="mt-10 max-w-[720px]">
          <h2 className="m-0 font-display text-[30px] leading-none text-oat">{t.pass.howItWorks}</h2>
          <p className="mb-0 mt-3 text-body-lg leading-relaxed text-sand">{t.pass.howItWorksBody}</p>
        </section>
      </main>
    );
  }

  return (
    <main className="relative z-10 mx-auto w-full max-w-shell px-gutter pb-16 pt-24">
      {/* `page-title`, the step every redesigned page heading uses since
          round 3 — the pass page was still on `section-title`, which clamps to
          24px at phone width and made this the one quiet title in the
          product. */}
      <h1 className="m-0 font-display text-page-title uppercase tracking-wide text-white">
        {t.pass.title}
      </h1>
      <p className="mt-3 max-w-[520px] text-[14px] leading-relaxed text-muted">
        {t.pass.lede}
      </p>
      {/*
        WHAT A CREDIT BUYS, BEFORE THE PRICES (round 35 v5, item 1). A credit is
        one 90-minute game and a 60-minute game is online-only — which is a fact
        about what this page is selling, so it belongs above the tiers rather
        than at the payment step, where somebody has already decided.
      */}
      <p
        data-testid="pass-credit-unit"
        className="mt-2 max-w-[520px] text-[13px] leading-relaxed text-bone"
      >
        {t.pass.creditUnit}
      </p>

      {/*
        THE EQUIVALENCE, DIRECTLY ABOVE THE TIERS.

        Every figure below counts in credits, and this is the one line that
        makes them legible — without it "5 credits" is a unit the reader has
        to convert, and removing that conversion is the whole reason the
        product counts in credits rather than crowns.
      */}
      <p
        data-testid="credit-equivalence"
        /* A capsule with a `border-2` stroke: the frames give every outlined
           control both, and R11 forbids the sub-pixel widths this page never
           had but its neighbours did. */
        className="mt-6 inline-flex rounded-pill border-2 border-hairline-volt px-4 py-2 text-body-lg font-semibold text-volt"
      >
        {t.pass.creditEqualsGame}
      </p>

      <div className="mt-4 flex flex-col gap-3" data-testid="pass-tiers">
        {tiers.map((tier) => (
          <PassTierCard key={tier.games} tier={tier} signedIn={user !== null} />
        ))}
      </div>

      {/* `.lifted`, like every other panel in the redesign. `rounded-card
          bg-surface` was the pre-round-3 spelling — an edgeless box five points
          of luminance off the page, which is the exact problem `.lifted`
          exists to solve. */}
      <section className="lifted mt-10 rounded-card p-5">
        <h2 className="m-0 font-display text-community-title uppercase text-white">
          {t.pass.howItWorks}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-bone">
          {t.pass.howItWorksBody}
        </p>
        {/*
          ~~The reference price, stated once beneath the body.~~ REMOVED
          (round 13, item 15). Every tier card already shows its own per-game
          figure, so this was the seventh statement of the same arithmetic and
          the only one detached from a price it explained. The box shrinks by
          its height, which is the visible half of the change.
        */}
      </section>
    </main>
  );
}
