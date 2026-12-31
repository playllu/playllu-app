import Image from "next/image";
import { headers } from "next/headers";
import Link from "next/link";
import { Arrow } from "@/components/playllu/Arrow";
import { BlogCard } from "@/components/playllu/BlogCard";
import { CityChoice } from "@/components/playllu/CityChoice";
import { CityCard } from "@/components/playllu/CityCard";
import { HeroVideo } from "@/components/playllu/HeroVideo";
import { PartnerActions } from "@/components/playllu/PartnerActions";
import { Slider } from "@/components/playllu/Slider";
import { GameCard } from "@/components/game/GameCard";
import { Reel } from "@/components/playllu/Reel";
import { ReviewPlaceholders } from "@/components/playllu/ReviewPlaceholders";
import { SocialIcon, type Social } from "@/components/playllu/SocialIcon";
import { StatsPreview } from "@/components/playllu/StatsPreview";
import { getCurrentPlayer } from "@/lib/auth/session";
import { featuredPosts } from "@/lib/blog/posts";
import { findCity, suggestCity, type City } from "@/lib/cities/catalog";
import { cityPhoto } from "@/lib/cities/photos";
import { listCities } from "@/lib/cities/server";
import { listPitchNamesByGame, listRostersByGame, listUpcomingGames, listVenueImagesByGame } from "@/lib/games/queries";
import { formatGameDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/locales";
import { getLocale, getStrings } from "@/lib/i18n/server";
import { OPERATOR_CONTACT } from "@/lib/legal";
import { getPlaylluStrings, getPlaylluWords } from "@/lib/playllu/server";
import { cityName, type PlaylluStrings } from "@/lib/playllu/strings";
import type { PlaylluWords } from "@/lib/playllu/words";

const WRAP = "mx-auto w-full max-w-[1240px] px-gutter";
const TITLE = "m-0 font-display text-[clamp(44px,6vw,84px)] leading-[0.92]";
const SECTION = "py-14 md:py-28";
const EYEBROW = "m-0 text-small font-extrabold uppercase tracking-[0.16em]";

/**
 * Everyone in Playllu's communities, in every city and on every channel, not
 * accounts in this app (Jachym, 22 Dec 2026). HQ's count of accounts is lower
 * and is a different number, which is why the label says "communities".
 */
const COMMUNITY_PLAYERS = 1500;
const NEXT_GAMES = 6;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * playllu.com for someone who has not chosen a city, after the design of
 * 29 December 2026.
 *
 * THE DESIGN'S TIKTOK AND YOUTUBE TILES wait for a handle and a channel; the
 * WhatsApp and Telegram groups stand there, because those two exist.
 */
export async function Landing({ showAllCities = false }: { showAllCities?: boolean }) {
  const [t, words, locale, allCities, requestHeaders, player] = await Promise.all([
    getPlaylluStrings(),
    getPlaylluWords(),
    getLocale(),
    listCities(),
    headers(),
    getCurrentPlayer(),
  ]);
  const { cities, suggested } = suggestCity(allCities, requestHeaders.get("x-vercel-ip-country"));
  const thisWeek = await gamesThisWeek(cities);
  // Signed in: their own city, whatever country they are in today.
  const home = findCity(cities, player?.home_city);
  const title = <h2 className={TITLE}>{t.citiesTitle}</h2>;
  const card = (city: City) => (
    <CityCard
      key={city.slug}
      city={city}
      t={t}
      words={words}
      locale={locale}
      gamesThisWeek={thisWeek.get(city.slug) ?? 0}
      suggested={!home && city === suggested}
    />
  );

  return (
    <main data-full-bleed data-hero data-testid="playllu-landing" className="relative z-10 bg-ground text-oat">
      <Hero t={t} players={new Intl.NumberFormat(locale).format(COMMUNITY_PLAYERS)} />
      <HowItWorks t={t} words={words} />

      <section id="cities" className={`${SECTION} scroll-mt-12 bg-oat text-cocoa`}>
        <div className={`${WRAP} flex flex-col gap-8 md:gap-10`}>
          {home ? (
            <CityChoice
              title={title}
              own={card(home)}
              games={home.status === "live" ? <NextGames city={home.slug} locale={locale} /> : null}
              others={cities.filter((city) => city !== home).map(card)}
              startOpen={showAllCities}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                {title}
                <p className="m-0 text-body-lg text-bark">{t.citiesHint}</p>
              </div>
              <Slider label={t.citiesTitle}>{cities.map(card)}</Slider>
            </>
          )}
          <p className="m-0 text-[11px] text-bark/70">
            {t.photoBy}:{" "}
            {allCities
              .flatMap((city) => {
                const photo = cityPhoto(city.slug);
                return photo ? [`${cityName(t, city)}: ${photo.credit}`] : [];
              })
              .join(" · ")}
          </p>
        </div>
      </section>

      <Players t={t} />

      <section className="bg-oat py-14 text-cocoa md:py-20">
        <div className={`${WRAP} grid items-center gap-10 md:grid-cols-2 md:gap-14`}>
          <div className="flex flex-col gap-5">
            <p className={`${EYEBROW} text-terracotta`}>{t.comingSoon}</p>
            <h2 className={TITLE}>
              {t.statsTitle1}
              <br />
              {t.statsTitle2}
            </h2>
            <p className="m-0 max-w-[520px] text-body-lg text-bark">{t.statsBody}</p>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-body-lg font-bold">
              {words.statsPoints.map((point) => (
                <li key={point} className="flex items-center gap-3.5">
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-pill bg-terracotta" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <StatsPreview />
        </div>
      </section>

      <FaqAndSocials t={t} words={words} />

      <section id="blog" className={`${SECTION} scroll-mt-12 bg-oat text-cocoa`}>
        <div className={`${WRAP} flex flex-col gap-8 md:gap-9`}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className={`${EYEBROW} text-terracotta`}>{words.blog.teaser}</p>
              <h2 className={`${TITLE} mt-3.5`}>
                {words.blog.title1}
                <br />
                {words.blog.title2}.
              </h2>
            </div>
            <Link
              href="/blog"
              data-testid="read-the-blog"
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-pill bg-cocoa px-7 text-body-lg font-extrabold text-oat no-underline hover:bg-terracotta md:w-auto"
            >
              {words.blog.read}
              <Arrow />
            </Link>
          </div>
          <ul className="-mx-gutter m-0 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto px-gutter py-0 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
            {featuredPosts().map((post) => (
              <li key={post.slug} className="w-[78%] shrink-0 snap-start md:w-auto">
                <BlogCard post={post} words={words} locale={locale} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="partner" className={`${SECTION} relative scroll-mt-12 overflow-hidden bg-terracotta`}>
        <Image
          src="/playllu/llama.svg"
          alt=""
          width={760}
          height={760}
          className="pointer-events-none absolute -bottom-16 -right-36 w-[420px] opacity-[0.14] md:w-[760px]"
        />
        <div className={`${WRAP} relative grid items-center gap-10 md:grid-cols-2`}>
          <div>
            <p className={`${EYEBROW} text-oat`}>{words.partnerEyebrow}</p>
            <h2 className={`${TITLE} mt-4`}>
              {t.partnerTitle1}
              <br />
              <span className="text-cocoa">{t.partnerTitle2}</span>
            </h2>
          </div>
          <div className="flex flex-col gap-7">
            <ul className="m-0 flex list-none flex-col gap-3.5 p-0 text-[19px] font-bold leading-snug">
              {t.partnerPoints.map((point) => (
                <li key={point} className="flex gap-3.5">
                  <span aria-hidden className="pt-1 text-cocoa">
                    <Arrow />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <PartnerActions email={OPERATOR_CONTACT.email} />
          </div>
        </div>
      </section>
    </main>
  );
}

/** The player's own city's next games, two to a column, beside the city's card. Too much for a phone, where the card leads to them. */
async function NextGames({ city, locale }: { city: string; locale: Locale }) {
  const { games } = await listUpcomingGames(null, city);
  const next = games.slice(0, NEXT_GAMES);
  const [rosters, images, pitches] = await Promise.all([
    listRostersByGame(next.map(({ game }) => game.id)),
    listVenueImagesByGame(next.map(({ game }) => game)),
    listPitchNamesByGame(next.map(({ game }) => game)),
  ]);
  return (
    <div className="hidden shrink-0 snap-start auto-cols-[360px] grid-flow-col grid-rows-2 content-between gap-x-5 gap-y-4 md:grid" data-testid="next-games">
      {next.map(({ game, bookedCount, inProgress }) => (
        <div key={game.id}>
          <p className="m-0 mb-1.5 text-body font-extrabold leading-tight text-cocoa">{formatGameDate(game.starts_at, locale, game.city)}</p>
          <GameCard
            game={game}
            bookedCount={bookedCount}
            live={inProgress}
            roster={rosters.get(game.id) ?? []}
            supabaseUrl={process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}
            pitchName={pitches.get(game.id)}
            venueImagePath={images.get(game.id) ?? null}
          />
        </div>
      ))}
    </div>
  );
}

/** How many games each live city has in the next seven days. Counted, not typed in. */
async function gamesThisWeek(cities: readonly City[]): Promise<ReadonlyMap<string, number>> {
  const live = cities.filter((city) => city.status === "live");
  const counts = await Promise.all(
    live.map(async (city) => {
      const { games, now } = await listUpcomingGames(null, city.slug);
      const until = new Date(now).getTime() + WEEK_MS;
      return [city.slug, games.filter(({ game }) => new Date(game.starts_at).getTime() < until).length] as const;
    }),
  );
  return new Map(counts);
}

function Hero({ t, players }: { t: PlaylluStrings; players: string }) {
  return (
    <section className="relative flex min-h-[min(780px,92svh)] items-center overflow-hidden">
      <Image src="/playllu/hero.webp" alt="" fill priority sizes="100vw" className="object-cover object-[50%_42%]" />
      <HeroVideo />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ground/90 via-ground/50 to-ground/10" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ground to-transparent" />
      <div className={`${WRAP} relative pb-12 pt-24`}>
        <h1 className="m-0 font-display text-[clamp(52px,8vw,100px)] leading-[0.9]">
          {t.heroLine1}
          <br />
          {t.heroLine2}
          <br />
          <span className="text-terracotta">{t.heroAccent}</span>
        </h1>
        <a
          href="#cities"
          data-testid="play-now"
          className="mt-7 inline-flex h-[58px] items-center gap-2.5 rounded-pill bg-terracotta px-8 text-cta font-extrabold text-oat no-underline"
        >
          {t.playNow}
          <Arrow />
        </a>
        <dl className="mb-0 mt-8 flex max-w-[680px] flex-wrap gap-x-10 gap-y-4 border-t border-hairline-strong pt-5">
          {[
            [players, t.playersHint],
            [t.formats, t.formatsHint],
            [t.levels, t.levelsHint],
          ].map(([value, hint]) => (
            <div key={hint} className="flex flex-col-reverse justify-end gap-1">
              <dt className="text-small text-sand">{hint}</dt>
              <dd className="m-0 font-display text-[clamp(30px,3vw,40px)] leading-none">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const INCLUDED_ICONS = [
  <g key="organiser">
    <circle cx="12" cy="7" r="3.5" />
    <path d="M5 21c.6-4 3.4-6.5 7-6.5s6.4 2.5 7 6.5" />
  </g>,
  <g key="ball">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" />
  </g>,
  <path key="levels" d="M4 20V14M10 20V9M16 20V4M22 20H2" />,
  <g key="world">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
  </g>,
];

function HowItWorks({ t, words }: { t: PlaylluStrings; words: PlaylluWords }) {
  return (
    <section id="how" className="scroll-mt-12 bg-cocoa py-14 md:py-20">
      <div className={`${WRAP} flex flex-col gap-11`}>
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_340px] md:gap-14">
          <div className="flex flex-col gap-8 md:gap-10">
            <h2 className={TITLE}>{t.howTitle}</h2>
            <ol className="m-0 flex list-none flex-col p-0">
              {t.steps.map((step, index) => (
                <li key={step.title} className="flex gap-4 border-t border-bark py-5 last:border-b md:gap-7">
                  <span className="w-9 shrink-0 pt-1 text-body font-extrabold text-terracotta-light md:w-12">0{index + 1}</span>
                  <div>
                    <h3 className="m-0 text-[20px] font-extrabold leading-tight md:text-[22px]">{step.title}</h3>
                    <p className="mb-0 mt-2 text-[16px] leading-relaxed text-sand md:text-body-lg">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="mx-auto w-[210px] rounded-[36px] border border-bark bg-ground p-2 shadow-2xl md:w-[292px] md:rounded-[48px] md:p-2.5">
            <Image
              src="/playllu/app-preview.webp"
              alt={words.appPreview}
              width={542}
              height={1156}
              sizes="(min-width: 768px) 270px, 190px"
              className="h-auto w-full rounded-[28px] md:rounded-[38px]"
            />
          </div>
        </div>
        <div>
          <p className={`${EYEBROW} text-terracotta-light`}>{t.everyGame}</p>
          <ul className="m-0 mt-5 grid list-none grid-cols-2 gap-2.5 p-0 md:grid-cols-4 md:gap-4">
            {t.included.map((item, index) => (
              <li
                key={item}
                className="flex flex-col gap-2.5 rounded-card border border-bark bg-surface p-4 text-[14px] font-bold leading-snug md:flex-row md:items-center md:gap-4 md:p-5 md:text-[16px]"
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="h-[22px] w-[22px] shrink-0 text-terracotta md:h-7 md:w-7"
                >
                  {INCLUDED_ICONS[index]}
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** The crew's photograph, beside what players say once there is something real to quote. */
function Players({ t }: { t: PlaylluStrings }) {
  const quotes = process.env.VERCEL_ENV === "production" ? null : <ReviewPlaceholders />;
  return (
    <section id="players" className={`${SECTION} bg-cocoa`}>
      <div className={`${WRAP} flex flex-col gap-8 md:gap-10`}>
        {quotes && <h2 className={TITLE}>{t.reviewsTitle}</h2>}
        <div className={`grid gap-5 ${quotes ? "md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" : ""}`}>
          <figure className="relative m-0 h-[380px] overflow-hidden rounded-[22px] md:h-auto md:min-h-[560px]">
            <Image
              src="/playllu/crew-prague.webp"
              alt={t.crewHint}
              fill
              sizes={quotes ? "(min-width: 768px) 45vw, 100vw" : "100vw"}
              className="object-cover object-[50%_72%]"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ground/90 to-transparent to-50%" />
            <figcaption className="absolute bottom-6 left-7 right-7">
              <span className="block font-display text-[clamp(30px,4vw,40px)] leading-none">{t.crewTitle}</span>
              <span className="mt-2 block text-body text-sand">{t.crewHint}</span>
            </figcaption>
          </figure>
          {quotes}
        </div>
      </div>
    </section>
  );
}

async function FaqAndSocials({ t, words }: { t: PlaylluStrings; words: PlaylluWords }) {
  const { community } = (await getStrings()).landing;
  const socials: { icon: Social; name: string; href: string; note: string | null }[] = [
    { icon: "instagram", name: community.instagram, href: community.instagramUrl, note: "@hrajfotbal" },
    { icon: "whatsapp", name: community.whatsapp, href: community.whatsappUrl, note: null },
    { icon: "telegram", name: community.telegram, href: community.telegramUrl, note: null },
  ];
  return (
    <section id="faq" className={`${SECTION} scroll-mt-12 bg-cocoa`}>
      <div className={`${WRAP} grid items-start gap-12 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-16`}>
        <div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className={TITLE}>{t.faqTitle}</h2>
            <p className="m-0 text-[16px] text-sand">
              {words.faqElse}{" "}
              <a href={community.instagramUrl} target="_blank" rel="noreferrer" className="font-bold text-terracotta-light">
                {words.faqMessage}
              </a>
            </p>
          </div>
          <div className="mt-7">
            {t.faqs.map((faq, index) => (
              <details key={faq.q} open={index === 0} className="group border-t border-bark">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-4 text-[18px] font-extrabold md:text-[20px] [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill border border-bark text-terracotta-light"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} className="h-4 w-4">
                      <path d="M5 12h14" />
                      <path d="M12 5v14" className="group-open:hidden" />
                    </svg>
                  </span>
                </summary>
                <p className="m-0 pb-6 pr-10 text-[16px] leading-relaxed text-sand md:text-body-lg">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>

        <aside aria-label={words.followTitle} className="flex flex-col gap-5 rounded-[26px] border border-bark bg-surface p-5 md:p-7">
          <div>
            <h2 className="m-0 font-display text-[40px] leading-[0.92]">{words.followTitle}</h2>
            <p className="mb-0 mt-2 text-body text-sand">{words.followBody}</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Reel name="reel-1" label="" />
            <Still name="social-evening" />
            <Reel name="reel-2" label="" />
            <Still name="social-dome" />
            <Reel name="reel-3" label="" />
            <Still name="social-crew" />
          </div>
          <ul className="m-0 grid list-none grid-cols-3 gap-2 p-0">
            {socials.map((social, index) => (
              <li key={social.name}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`flex h-full min-h-[76px] flex-col justify-between gap-2 rounded-[16px] border p-3.5 text-oat no-underline transition-colors hover:border-terracotta ${
                    index === 0 ? "border-terracotta bg-terracotta/20" : "border-bark bg-cocoa"
                  }`}
                >
                  <span className="flex items-start justify-between text-terracotta-light">
                    <span className="flex h-9 w-9 items-center justify-center rounded-[11px] border border-hairline-volt bg-terracotta/10">
                      <SocialIcon name={social.icon} />
                    </span>
                    <Arrow className="h-3.5 w-3.5 -rotate-45" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-extrabold">{social.name}</span>
                    {social.note && <span className="block truncate text-[12px] text-sand">{social.note}</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}

function Still({ name }: { name: string }) {
  return (
    <span className="relative block aspect-square overflow-hidden rounded-[12px] bg-cocoa">
      <Image src={`/playllu/${name}.webp`} alt="" fill sizes="160px" className="object-cover" />
    </span>
  );
}
