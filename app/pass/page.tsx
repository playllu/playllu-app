import type { Metadata } from "next";
import Link from "next/link";
import { Headline } from "@/components/playllu/Headline";
import { PassTierCard } from "@/components/pass/PassTierCard";
import { isPlayllu } from "@/lib/brand";
import { getSessionUser } from "@/lib/auth/session";
import { findCity, type City } from "@/lib/cities/catalog";
import { currentCity, listCities } from "@/lib/cities/server";
import { passHref } from "@/lib/pass/href";
import { listPassTiers, mostPopularGames } from "@/lib/pass/queries";
import { cityMoney } from "@/lib/cities/money";
import { getPlaylluStrings, getPlaylluWords } from "@/lib/playllu/server";
import { cityName } from "@/lib/playllu/strings";
import { getLocale, getStrings } from "@/lib/i18n/server";
import { fillTemplate } from "@/lib/i18n/template";
import { soldByLink } from "@/lib/pass/soldByLink";
import { myProgress } from "@/lib/progress/queries";
import { progressWords } from "@/lib/progress/words";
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
export default async function PassPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getStrings();
  const { city, live } = await passCity((await searchParams)?.city);
  const [tiers, user] = await Promise.all([listPassTiers(city), getSessionUser()]);
  const popular = mostPopularGames(tiers);
  const progress = user ? await myProgress() : null;
  const levelDiscount = progress?.passDiscountReady && !tiers.some((tier) => soldByLink(city, tier.games)) ? progress.rules.pass_discount_percent : null;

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
        {live.length > 1 && <PassCities cities={live} selected={city} />}
        {levelDiscount && (
          <p data-testid="level-discount" className="mb-0 mt-7 rounded-[18px] border border-warn/60 bg-warn/10 px-5 py-4 text-body font-bold text-oat">
            {fillTemplate(progressWords(await getLocale()).passDiscount, { percent: String(levelDiscount) })}
          </p>
        )}
        <div className="mt-9 grid gap-4 md:grid-cols-6 md:gap-5" data-testid="pass-tiers">
          {tiers.map((tier, index) => (
            // Three across, then two wider ones: the design's five passes. Four stand two by two.
            <div key={tier.games} className={tiers.length !== 4 && index < 3 ? "md:col-span-2" : "md:col-span-3"}>
              <PassTierCard tier={tier} mostPopular={tier.games === popular} signedIn={user !== null} levelDiscount={levelDiscount} />
            </div>
          ))}
        </div>
        <section className="mt-10 max-w-[720px]">
          <h2 className="m-0 font-display text-[30px] leading-none text-oat">{t.pass.howItWorks}</h2>
          <p className="mb-0 mt-3 text-body-lg leading-relaxed text-sand">
            {t.pass.howItWorksBody}
            {cityMoney(city).currency === "THB" && ` ${(await getPlaylluWords()).promptPay}`}
          </p>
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
          <PassTierCard key={tier.games} tier={tier} mostPopular={tier.games === popular} signedIn={user !== null} />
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

/** Whose passes: the city in the address, else the reader's own, else Prague. Only a live city sells any. */
async function passCity(requested: string | string[] | undefined): Promise<{ city: string; live: City[] }> {
  if (!isPlayllu()) return { city: "prague", live: [] };
  const [cities, own] = await Promise.all([listCities(), currentCity()]);
  const live = cities.filter((city) => city.status === "live");
  const asked = typeof requested === "string" ? findCity(live, requested) : null;
  return { city: (asked ?? own)?.slug ?? "prague", live };
}

/** A Credit works in one city, so the page says which one before it says a price. */
async function PassCities({ cities, selected }: { cities: City[]; selected: string }) {
  const words = await getPlaylluStrings();
  return (
    <nav aria-label={words.chooseCity} data-testid="pass-cities" className="mt-8 flex flex-wrap items-center gap-2.5">
      {cities.map((city) => (
        <Link
          key={city.slug}
          href={passHref(city.slug)}
          aria-current={city.slug === selected ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-pill px-5 text-body font-extrabold no-underline ${
            city.slug === selected ? "bg-terracotta text-oat" : "border border-bark text-oat hover:border-terracotta"
          }`}
        >
          {cityName(words, city)}
        </Link>
      ))}
      <p className="m-0 text-small text-sand">{words.passCityNote}</p>
    </nav>
  );
}
