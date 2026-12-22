import Image from "next/image";
import Link from "next/link";
import { CountryFlag } from "@/components/flags/CountryFlag";
import type { City } from "@/lib/cities/catalog";
import { cityPhoto } from "@/lib/cities/photos";
import { cityName, type PlaylluStrings } from "@/lib/playllu/strings";

/** The top of a city page: its photograph, its name, and the way to the others. */
export function CityHero({ city, t }: { city: City; t: PlaylluStrings }) {
  const photo = cityPhoto(city.slug);
  return (
    <section data-full-bleed className="relative z-10 h-[300px] overflow-hidden bg-cocoa md:h-[440px]">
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
      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1240px] flex-col items-start gap-3 px-gutter pb-6">
        <Link
          href="/cities#cities"
          className="inline-flex min-h-11 items-center rounded-pill bg-ground/70 px-4 text-small font-bold text-oat no-underline"
        >
          ← {t.allCities}
        </Link>
        <h1 className="m-0 flex items-center gap-4 font-display text-[clamp(56px,11vw,136px)] leading-[0.9] text-oat">
          {cityName(t, city)}
          <CountryFlag code={city.countryCode} />
        </h1>
      </div>
      {photo && (
        <p className="absolute bottom-1 right-3 m-0 text-[10px] text-oat/70">
          {t.photoBy}: {photo.credit}
        </p>
      )}
    </section>
  );
}
