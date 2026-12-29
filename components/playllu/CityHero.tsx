import Image from "next/image";
import { BackLink } from "@/components/playllu/BackLink";
import { Flag } from "@/components/playllu/Flag";
import type { City } from "@/lib/cities/catalog";
import { cityPhoto } from "@/lib/cities/photos";
import { getLocale } from "@/lib/i18n/server";
import { cityName, type PlaylluStrings } from "@/lib/playllu/strings";

/** The top of a city page: its photograph, its name, and the way to the others. */
export async function CityHero({ city, t }: { city: City; t: PlaylluStrings }) {
  const locale = await getLocale();
  const photo = cityPhoto(city.slug);
  return (
    <section data-full-bleed data-hero className="relative z-10 h-[300px] overflow-hidden bg-cocoa md:h-[440px]">
      {photo && (
        <Image
          src={photo.src}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
          style={{ objectPosition: photo.position }}
        />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ground via-ground/30 to-ground/60" />
      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-shell flex-col items-start gap-3 px-gutter pb-6">
        <BackLink href="/cities?all=1#cities">{t.allCities}</BackLink>
        <p className="m-0 flex items-center gap-2.5 text-[16px] font-bold text-oat">
          <Flag code={city.countryCode} className="h-9 w-[54px]" />
          {new Intl.DisplayNames(locale, { type: "region" }).of(city.countryCode)}
        </p>
        <h1 className="m-0 font-display text-[clamp(60px,11vw,136px)] leading-[0.9] text-oat">{cityName(t, city)}</h1>
      </div>
      {photo && (
        <p className="absolute bottom-1 right-3 m-0 text-[10px] text-oat/70">
          {t.photoBy}: {photo.credit}
        </p>
      )}
    </section>
  );
}
