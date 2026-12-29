import Image from "next/image";
import Link from "next/link";
import { playedElsewhere, type City } from "@/lib/cities/catalog";
import { cityPhoto } from "@/lib/cities/photos";
import type { Locale } from "@/lib/i18n/locales";
import { pluralise } from "@/lib/i18n/plural";
import { cityName, type PlaylluStrings } from "@/lib/playllu/strings";
import type { PlaylluWords } from "@/lib/playllu/words";
import { Arrow } from "@/components/playllu/Arrow";
import { Flag } from "@/components/playllu/Flag";

export function CityCard({
  city,
  t,
  words,
  locale,
  gamesThisWeek,
  suggested,
}: {
  city: City;
  t: PlaylluStrings;
  words: PlaylluWords;
  locale: Locale;
  gamesThisWeek: number;
  suggested: boolean;
}) {
  const photo = cityPhoto(city.slug);
  const name = cityName(t, city);
  const live = city.status === "live";
  const elsewhere = playedElsewhere(city);
  const action = live ? t.seeGames : elsewhere ? t.playOn : null;

  const body = (
    <>
      {photo && (
        <Image
          src={photo.src}
          alt=""
          fill
          sizes="(min-width: 768px) 33vw, 100vw"
          className="object-cover"
          style={{ objectPosition: photo.position }}
        />
      )}
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-ground via-ground/20 to-ground/40" />
      <span className="absolute inset-x-6 top-6 flex items-center justify-between">
        <Flag code={city.countryCode} className="h-8 w-12" />
        <span className="flex gap-2">
          {suggested && <Badge tone="oat">{t.nearYou}</Badge>}
          <Badge tone={live || elsewhere ? "accent" : "oat"}>{live || elsewhere ? t.live : t.comingSoon}</Badge>
        </span>
      </span>
      <span className="absolute inset-x-7 bottom-7 flex flex-col gap-2 text-oat">
        <span className="font-display text-[clamp(44px,5.4vw,76px)] leading-[0.9]">{name}</span>
        <span className="text-body">
          {city.sports.map((sport) => t[sport]).join(" · ")}
          {gamesThisWeek > 0 && ` · ${pluralise(words.gamesThisWeek, gamesThisWeek, locale)}`}
          {city.comingSports.map((sport) => (
            <span key={sport} className="block text-small text-sand">
              {t[sport]}: {t.comingSoon.toLocaleLowerCase()}
            </span>
          ))}
        </span>
        {action && (
          <span className="inline-flex items-center gap-2 text-[16px] font-extrabold text-volt">
            {action}
            <Arrow className="h-4 w-4" />
          </span>
        )}
      </span>
    </>
  );

  const shape = "relative block h-[230px] overflow-hidden rounded-[22px] bg-cocoa no-underline md:h-[520px] md:rounded-[28px]";
  if (live) {
    return (
      <Link href={`/${city.slug}`} data-testid={`city-${city.slug}`} className={shape}>
        {body}
      </Link>
    );
  }
  if (elsewhere) {
    return (
      <a href={elsewhere} data-testid={`city-${city.slug}`} className={shape}>
        {body}
      </a>
    );
  }
  return (
    <div data-testid={`city-${city.slug}`} className={shape}>
      {body}
    </div>
  );
}

function Badge({ tone, children }: { tone: "accent" | "oat"; children: React.ReactNode }) {
  const colours = tone === "accent" ? "bg-terracotta text-oat" : "bg-oat text-cocoa";
  return <span className={`rounded-pill px-3 py-1.5 text-small font-extrabold ${colours}`}>{children}</span>;
}
