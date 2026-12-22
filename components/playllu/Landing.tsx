import Image from "next/image";
import { headers } from "next/headers";
import { CityCard } from "@/components/playllu/CityCard";
import { HeroVideo } from "@/components/playllu/HeroVideo";
import { ReviewPlaceholders } from "@/components/playllu/ReviewPlaceholders";
import { getLocale } from "@/lib/i18n/server";
import { suggestCity } from "@/lib/cities/catalog";
import { cityPhoto } from "@/lib/cities/photos";
import { listCities } from "@/lib/cities/server";
import { getPlaylluStrings } from "@/lib/playllu/server";
import { cityName, type PlaylluStrings } from "@/lib/playllu/strings";

const WRAP = "mx-auto w-full max-w-[1240px] px-gutter";
const TITLE = "m-0 font-display text-[clamp(44px,6vw,84px)] leading-[0.92]";
const SECTION = "py-16 md:py-24";

/** The founders' WhatsApp for partners, from the design. */
const PARTNER_WHATSAPP = "https://wa.me/420722298380";

/**
 * Everyone in Playllu's communities, in every city and on every channel, not
 * accounts in this app (Jachym, 22 Dec 2026). HQ's count of accounts is lower
 * and is a different number, which is why the label says "communities".
 */
const COMMUNITY_PLAYERS = 1500;

/**
 * playllu.com for someone who has not chosen a city.
 *
 * THE DESIGN'S TIKTOK AND YOUTUBE LINKS wait for a handle and a channel.
 */
export async function Landing() {
  const [t, locale, allCities, requestHeaders] = await Promise.all([
    getPlaylluStrings(),
    getLocale(),
    listCities(),
    headers(),
  ]);
  const { cities, suggested } = suggestCity(allCities, requestHeaders.get("x-vercel-ip-country"));

  return (
    <main data-full-bleed data-testid="playllu-landing" className="relative z-10 bg-ground text-oat">
      <Hero t={t} players={new Intl.NumberFormat(locale).format(COMMUNITY_PLAYERS)} />
      <HowItWorks t={t} />

      <section id="cities" className={`${SECTION} scroll-mt-16 bg-oat text-cocoa`}>
        <div className={`${WRAP} flex flex-col gap-10`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className={TITLE}>{t.citiesTitle}</h2>
            <p className="m-0 text-body-lg text-bark">{t.citiesHint}</p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {cities.map((city) => (
              <CityCard key={city.slug} city={city} t={t} suggested={city === suggested} />
            ))}
          </div>
        </div>
      </section>

      <section className={`${SECTION} bg-cocoa`}>
        <div className={`${WRAP} grid items-center gap-10 md:grid-cols-2`}>
          <figure className="relative m-0 h-[420px] overflow-hidden rounded-[28px] md:h-[560px]">
            <Image
              src="/playllu/crew-prague.webp"
              alt={t.crewHint}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover object-[50%_92%]"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ground/90 to-transparent to-50%" />
            <figcaption className="absolute bottom-6 left-7 right-7">
              <span className="block font-display text-[32px] leading-none">{t.crewTitle}</span>
              <span className="mt-2 block text-small text-sand">{t.crewHint}</span>
            </figcaption>
          </figure>
          <div>
            <p className="m-0 text-small font-extrabold uppercase tracking-[0.16em] text-volt">{t.comingSoon}</p>
            <h2 className={`${TITLE} mt-4`}>
              {t.statsTitle1}
              <br />
              {t.statsTitle2}
            </h2>
            <p className="mb-0 mt-6 max-w-[46ch] text-body-lg text-sand">{t.statsBody}</p>
          </div>
        </div>
      </section>

      <ReviewPlaceholders title={t.reviewsTitle} />

      <section id="faq" className={`${SECTION} scroll-mt-16`}>
        <div className={`${WRAP} max-w-[820px]`}>
          <h2 className={TITLE}>{t.faqTitle}</h2>
          <div className="mt-8">
            {t.faqs.map((faq) => (
              <details key={faq.q} className="group border-b border-hairline-strong">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-body-lg font-bold [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span aria-hidden className="text-volt transition group-open:rotate-45">＋</span>
                </summary>
                <p className="m-0 pb-5 text-body text-sand">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Partner t={t} />

      <section className={`${SECTION} bg-cocoa text-center`}>
        <div className={`${WRAP} flex flex-col items-center gap-8`}>
          <Image src="/playllu/wordmark.svg" alt="Playllu" width={440} height={176} className="h-auto w-[min(440px,80%)]" />
          <p className={TITLE}>{t.closing}</p>
          <p className="m-0 text-[11px] text-stone">
            {allCities
              .flatMap((city) => {
                const photo = cityPhoto(city.slug);
                return photo ? [`${cityName(t, city)}: ${photo.credit}`] : [];
              })
              .join(" · ")}
          </p>
        </div>
      </section>
    </main>
  );
}

function Hero({ t, players }: { t: PlaylluStrings; players: string }) {
  return (
    <section className="relative flex min-h-[min(780px,92svh)] items-center overflow-hidden">
      <Image src="/playllu/hero.webp" alt="" fill priority sizes="100vw" className="object-cover object-[50%_42%]" />
      <HeroVideo />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ground/90 via-ground/50 to-ground/10" />
      <div className={`${WRAP} relative pb-12 pt-24`}>
        <h1 className="m-0 font-display text-[clamp(44px,8vw,100px)] leading-[0.92]">
          {t.heroLine1}
          <br />
          {t.heroLine2}
          <br />
          <span className="text-terracotta">{t.heroAccent}</span>
        </h1>
        <a
          href="#cities"
          data-testid="play-now"
          className="mt-7 inline-flex h-14 items-center rounded-pill bg-terracotta px-8 text-cta font-extrabold text-oat no-underline"
        >
          {t.playNow} →
        </a>
        <dl className="mb-0 mt-8 flex max-w-[680px] flex-wrap gap-x-10 gap-y-4 border-t border-hairline-strong pt-5">
          {[
            [players, t.playersHint],
            [t.formats, t.formatsHint],
            [t.levels, t.levelsHint],
          ].map(([value, hint]) => (
            <div key={hint} className="flex flex-col-reverse gap-1">
              <dt className="text-small text-sand">{hint}</dt>
              <dd className="m-0 font-display text-[clamp(26px,3vw,38px)] leading-none">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function HowItWorks({ t }: { t: PlaylluStrings }) {
  return (
    <section id="how" className={`${SECTION} scroll-mt-16 bg-cocoa`}>
      <div className={`${WRAP} flex flex-col gap-10`}>
        <h2 className={TITLE}>{t.howTitle}</h2>
        <ol className="m-0 grid list-none gap-6 p-0 md:grid-cols-3">
          {t.steps.map((step, index) => (
            <li key={step.title} className="border-t border-hairline-strong pt-5">
              <span className="text-small font-extrabold text-volt">0{index + 1}</span>
              <h3 className="mb-0 mt-2 text-[21px] font-extrabold">{step.title}</h3>
              <p className="mb-0 mt-2 text-body text-sand">{step.body}</p>
            </li>
          ))}
        </ol>
        <div>
          <p className="m-0 text-small font-extrabold uppercase tracking-[0.16em] text-volt">{t.everyGame}</p>
          <ul className="m-0 mt-4 grid list-none gap-3 p-0 md:grid-cols-4">
            {t.included.map((item) => (
              <li key={item} className="rounded-card border border-hairline-strong bg-surface px-5 py-5 text-body font-bold">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Partner({ t }: { t: PlaylluStrings }) {
  const actions = [t.partnerOrganiser, t.partnerManager, t.partnerBrand];
  return (
    <section id="partner" className={`${SECTION} relative overflow-hidden bg-terracotta`}>
      <Image
        src="/playllu/llama.svg"
        alt=""
        width={760}
        height={760}
        className="pointer-events-none absolute -bottom-16 -right-36 hidden opacity-[0.14] md:block"
      />
      <div className={`${WRAP} relative grid gap-10 md:grid-cols-2`}>
        <h2 className={TITLE}>
          {t.partnerTitle1}
          <br />
          <span className="text-cocoa">{t.partnerTitle2}</span>
        </h2>
        <div>
          <ul className="m-0 flex list-none flex-col gap-3 p-0 text-body-lg font-bold">
            {t.partnerPoints.map((point) => (
              <li key={point}>→ {point}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            {actions.map((label, index) => (
              <a
                key={label}
                href={`${PARTNER_WHATSAPP}?text=${encodeURIComponent(`Playllu: ${label}`)}`}
                target="_blank"
                rel="noreferrer"
                className={`inline-flex min-h-12 items-center rounded-pill px-6 text-body font-extrabold no-underline ${
                  index === 0 ? "bg-cocoa text-oat" : "border-2 border-oat text-oat"
                }`}
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
