import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GamesView } from "@/components/game/GamesView";
import { CityHero } from "@/components/playllu/CityHero";
import { RememberCity } from "@/components/playllu/RememberCity";
import { isPlayllu } from "@/lib/brand";
import { findCity, playedElsewhere, type City } from "@/lib/cities/catalog";
import { listCities } from "@/lib/cities/server";
import { getStrings } from "@/lib/i18n/server";
import { getPlaylluStrings } from "@/lib/playllu/server";
import { cityName, type PlaylluStrings } from "@/lib/playllu/strings";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Spots left change as people book — the same reason as the games list.
export const dynamic = "force-dynamic";

async function cityFrom(params: Props["params"]): Promise<City | null> {
  // Hraj Fotbal has no city pages: every unknown address stays its 404.
  if (!isPlayllu()) return null;
  return findCity(await listCities(), (await params).slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const city = await cityFrom(params);
  if (!city) return {};
  const [t, words] = await Promise.all([getStrings(), getPlaylluStrings()]);
  return {
    title: `${cityName(words, city)} · ${t.games.listTitle}`,
    robots: { index: city.status === "live", follow: true },
    alternates: { canonical: `/${city.slug}` },
  };
}

/**
 * `/prague`: one city's games.
 *
 * SERVED FROM `/city/prague` BY A REWRITE in `next.config.ts`, rather than from
 * an `app/[city]` folder. That folder would match every unknown one-word
 * address, on Hraj Fotbal too, and turn its real 404s into 200s.
 */
export default async function CityPage({ params, searchParams }: Props) {
  const city = await cityFrom(params);
  if (!city) notFound();
  const t = await getPlaylluStrings();

  if (city.status !== "live") {
    return (
      <>
        <CityHero city={city} t={t} />
        <CitySports city={city} t={t} />
      </>
    );
  }

  return (
    <>
      <RememberCity slug={city.slug} />
      <GamesView query={await searchParams} city={city.slug} heading={<CityHero city={city} t={t} />} />
    </>
  );
}

/** A city without games in this app yet: what is played there, where, and what is coming. */
function CitySports({ city, t }: { city: City; t: PlaylluStrings }) {
  const elsewhere = playedElsewhere(city);
  const playing = elsewhere ? city.sports : [];
  const coming = elsewhere ? city.comingSports : [...city.sports, ...city.comingSports];
  const row = "flex items-center justify-between gap-4 rounded-card border border-hairline-strong bg-surface p-6";
  return (
    <main className="relative z-10 mx-auto flex w-full max-w-shell flex-col gap-4 px-gutter py-10">
      {playing.map((sport) => (
        <section key={sport} className={row}>
          <h2 className="m-0 font-display text-title text-bone">{t[sport]}</h2>
          <a
            href={elsewhere ?? undefined}
            className="inline-flex min-h-11 items-center rounded-pill bg-volt px-5 text-body font-extrabold text-ink no-underline"
          >
            {t.playOn} →
          </a>
        </section>
      ))}
      {coming.map((sport) => (
        <section key={sport} className={row}>
          <h2 className="m-0 font-display text-title text-bone">{t[sport]}</h2>
          <span className="text-body font-bold text-muted">{t.comingSoon}</span>
        </section>
      ))}
      {playing.length === 0 && <p className="m-0 text-body text-muted">{t.comingSoonBody}</p>}
    </main>
  );
}
