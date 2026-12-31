import Image from "next/image";
import Link from "next/link";
import { passHref } from "@/lib/pass/href";
import { CountryFlag, hasFlag } from "@/components/flags/CountryFlag";
import { CapacityBar } from "@/components/game/CapacityBar";
import { LanguagePill } from "@/components/game/LanguagePill";
import { OrganizerAvatar } from "@/components/game/OrganizerAvatar";
import { SkillBadges } from "@/components/game/SkillBadges";
import { Icon, type IconName } from "@/components/Icon";
import { Arrow } from "@/components/playllu/Arrow";
import { BackLink } from "@/components/playllu/BackLink";
import { SocialIcon } from "@/components/playllu/SocialIcon";
import { findCity } from "@/lib/cities/catalog";
import { listCities } from "@/lib/cities/server";
import { cancellationReassurance } from "@/lib/booking/reassurance";
import { formatGameDate, formatTime, formatTimeSpan } from "@/lib/format";
import { resolveDurationMinutes } from "@/lib/games/duration";
import { gameLanguageOf, messagingAppFor } from "@/lib/games/language";
import { toRosterAvatar, type GameOrganizer, type RosterAvatar } from "@/lib/games/queries";
import { gameUrgency, spotsLeftLabel, spotsTone, urgencyLabel } from "@/lib/games/urgency";
import type { Locale } from "@/lib/i18n/locales";
import { pluralise } from "@/lib/i18n/plural";
import { fillTemplate } from "@/lib/i18n/template";
import { getStrings } from "@/lib/i18n/server";
import { getPlaylluStrings, getPlaylluWords } from "@/lib/playllu/server";
import { cityName } from "@/lib/playllu/strings";
import type { PlaylluWords } from "@/lib/playllu/words";
import { refundCutoffHours } from "@/lib/policy/refundCutoff";
import { guestLabel } from "@/lib/roster/guests";
import { initials } from "@/lib/roster/initials";
import { lineupOrder } from "@/lib/roster/lineup";
import { rosterSummary } from "@/lib/roster/summary";
import { avatarUrl, venuePhotoUrl } from "@/lib/storage/avatar";
import { RING_CLASS, ringFor, type Ring } from "@/lib/progress/progress";
import { profilePhotoVersion, venuePhotoVersion } from "@/lib/storage/photoVersions";
import type { Strings } from "@/lib/strings";
import type { Database } from "@/lib/types/database";
import { defaultVenuePhoto, venuePhotoPosition } from "@/lib/venues/defaultPhoto";
import { amenityItems, INCLUDED_AMENITIES, PITCH_AMENITIES } from "@/lib/venues/amenities";
import { venueAddressLine, venueMapsHref } from "@/lib/venues/mapsHref";

type Row<View extends keyof Database["public"]["Views"]> = Database["public"]["Views"][View]["Row"];
type GameRow = Database["public"]["Tables"]["games"]["Row"];
type VenueRow = Database["public"]["Tables"]["venues"]["Row"];

interface GameScreenProps {
  game: GameRow;
  title: string;
  venueRow: VenueRow | null;
  endsAt: Date;
  bookedCount: number;
  isLive: boolean;
  /** Before kick-off, and not cancelled. */
  canBook: boolean;
  locale: Locale;
  roster: Row<"game_roster_public">[];
  countries: ReadonlyMap<string, string>;
  /** Who is past level 1, by nickname. */
  levels: ReadonlyMap<string, number>;
  waitlist: Row<"game_waitlist_public">[];
  viewerNickname: string | null;
  organizer: GameOrganizer;
  supabaseUrl: string;
  /** What the game page already works out and draws for this viewer: notices and their own booking. */
  panels: React.ReactNode;
  claim: React.ReactNode;
  share: React.ReactNode;
}

const PANEL = "rounded-[22px] border border-hairline-strong bg-surface p-5 md:p-7";
const PANEL_TITLE = "m-0 font-display text-[30px] leading-none text-bone md:text-[34px]";
const TILE = "flex min-h-[92px] flex-col justify-between gap-3 rounded-[16px] bg-surface-raised p-4";
const TILE_LABEL = "m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-sand";

/**
 * One game on Playllu, from the 29 December design: the pitch edge to edge,
 * what a player needs in tiles, and on a computer a booking card that stays in
 * view beside them.
 *
 * It only draws. Who may book, cancel, wait or bring a guest is decided in
 * `app/game/[id]/page.tsx`, which hands the working controls in.
 */
export async function GameScreen(props: GameScreenProps) {
  const { game, title, venueRow, supabaseUrl, canBook, panels, claim, share } = props;
  const [t, words, names, cities] = await Promise.all([getStrings(), getPlaylluWords(), getPlaylluStrings(), listCities()]);
  const city = findCity(cities, game.city);
  const cutoffHours = await refundCutoffHours();
  const photo =
    venuePhotoUrl(supabaseUrl, venueRow?.image_path, await venuePhotoVersion(venueRow?.image_path)) ??
    defaultVenuePhoto(game.venue);
  const address = venueRow?.address?.trim() || venueAddressLine({ name: venueRow?.name ?? game.venue, mapQuery: venueRow?.map_query ?? null });

  return (
    <div data-full-bleed>
      <header data-hero data-testid="game-hero" className="relative flex min-h-[250px] items-end overflow-hidden pt-24 md:min-h-[460px]">
        <Image
          src={photo}
          alt=""
          fill
          priority
          sizes="100vw"
          data-testid="hero-photo"
          className="object-cover"
          style={{ objectPosition: venuePhotoPosition(photo) }}
        />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/10 to-ink" />
        <div className="relative mx-auto flex w-full max-w-[1168px] flex-col items-start gap-3 px-gutter pb-5 md:pb-9">
          <BackLink href={city ? `/${city.slug}` : "/games"} testId="game-back">
            {city ? cityName(names, city) : t.games.backToGames}
          </BackLink>
          {/* Room above the capitals: Ž and Č reach past the line, and sat on the button above. */}
          <h1 className="m-0 pt-[0.12em] font-display text-[clamp(50px,9.5vw,116px)] leading-[0.98] text-bone [overflow-wrap:anywhere]">
            {title}
          </h1>
          {address && (
            <p data-testid="game-hero-address" className="m-0 text-body-lg text-bone">
              {address}
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[1168px] items-start gap-4 px-gutter pt-2 md:grid-cols-[minmax(0,1fr)_320px] md:gap-6">
        <div className="flex min-w-0 flex-col gap-4 md:gap-5 [&>*]:mt-0">
          <Facts {...props} t={t} words={words} />
          {panels}
          <Availability {...props} t={t} words={words} />
          {props.organizer.name && <Organiser {...props} t={t} words={words} />}
          <Lineup {...props} t={t} words={words} />
          <Included
            amenities={venueRow?.amenities ?? null}
            venueTitle={isFootball(game) ? t.games.pitchAmenitiesTitle : words.courtAmenities}
            t={t}
          />
        </div>

        <aside className="flex min-w-0 flex-col gap-3 md:sticky md:top-24">
          <div data-testid="booking-card" className="md:rounded-[22px] md:border md:border-volt md:bg-surface md:p-6">
            {claim}
            {canBook && (
              <p className="mb-0 mt-4 hidden text-center text-small leading-snug text-sand md:block">
                {isFootball(game)
                  ? cancellationReassurance(cutoffHours, t)
                  : fillTemplate(words.cancelBeforeStart, { hours: String(cutoffHours) })}
              </p>
            )}
          </div>
          {share}
          <Link
            href={passHref(game.city)}
            data-testid="play-often"
            className="flex min-h-[60px] items-center justify-between gap-4 rounded-[20px] border border-hairline-strong px-5 py-3 text-bone no-underline hover:border-volt"
          >
            <span>
              <span className="block text-body font-extrabold">{words.playOften}</span>
              <span className="block text-small text-sand">{words.playOftenBody}</span>
            </span>
            <span className="text-volt">
              <Arrow />
            </span>
          </Link>
        </aside>
      </div>
    </div>
  );
}

/** `games.sport` came with the cities; before that every game was football. */
function isFootball(game: { sport?: string }): boolean {
  return (game.sport ?? "football") === "football";
}

type SectionProps = GameScreenProps & { t: Strings; words: PlaylluWords };

function Facts({ game, venueRow, endsAt, locale, t, words }: SectionProps) {
  const mapHref = venueMapsHref({
    name: venueRow?.name ?? game.venue,
    mapQuery: venueRow?.map_query ?? null,
    mapUrl: venueRow?.map_url ?? null,
  });
  return (
    <section data-testid="game-info-card" className={PANEL}>
      <h2 className={PANEL_TITLE}>{t.games.gameInfoTitle}</h2>
      <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="col-span-2 flex min-h-[108px] flex-col justify-between gap-2 rounded-[16px] bg-volt p-4 text-oat">
          <p className="m-0 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]">
            {isFootball(game) ? words.kickOff : words.start}
            <Icon name="calendar" className="h-5 w-5" />
          </p>
          <div>
            <span className="block font-display text-[30px] leading-none">{formatGameDate(game.starts_at, locale, game.city)}</span>
            <span className="mt-2 flex flex-wrap items-center gap-2.5 text-[18px] font-extrabold">
              <span data-testid="game-time-span">{formatTimeSpan(game.starts_at, endsAt, locale, game.city)}</span>
              <span data-testid="game-duration" className="rounded-pill bg-cocoa px-3 py-0.5 text-small">
                {t.games.practicalDurationValue.replace("{minutes}", String(resolveDurationMinutes(game.duration_minutes)))}
              </span>
            </span>
          </div>
        </div>

        {game.format && (
          <div className={TILE}>
            <p className={TILE_LABEL}>{words.format}</p>
            <div>
              <span className="block font-display text-[30px] leading-none text-bone">{game.format}</span>
              <span data-testid={game.subs_per_team === null ? undefined : "game-subs"} className="mt-1.5 block text-small text-sand">
                {game.subs_per_team === null
                  ? (game.format.split("v").length > 2 ? words.threeTeams : words.aSide)
                  : pluralise(
                      { one: t.games.subsPerTeamOne, few: t.games.subsPerTeamFew, many: t.games.subsPerTeamMany },
                      game.subs_per_team,
                      locale,
                    )}
              </span>
            </div>
          </div>
        )}

        {game.surface && (
          <div className={TILE}>
            <p className={TILE_LABEL}>{isFootball(game) ? words.pitch : words.court}</p>
            <p data-testid="game-surface" className="m-0 text-[20px] font-extrabold text-bone">
              {t.games.surface[game.surface as keyof Strings["games"]["surface"]]}
            </p>
          </div>
        )}

        <a
          href={mapHref}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="venue-open-map"
          className={`${TILE} col-span-2 text-bone no-underline transition-colors hover:bg-bark`}
        >
          <span className={TILE_LABEL}>{words.where}</span>
          <span className="flex items-center gap-2.5 text-[18px] font-extrabold">
            <Icon name="pin" className="h-5 w-5 text-volt" />
            <span className="min-w-0 flex-1">{t.games.openMapFull}</span>
            <span className="text-volt">
              <Arrow className="h-4 w-4 -rotate-45" />
            </span>
          </span>
        </a>

        <div className={TILE}>
          <p className={TILE_LABEL}>{words.spoken}</p>
          <div>
            <LanguagePill language={gameLanguageOf((game as { language?: unknown }).language)} />
          </div>
        </div>

        <div
          data-testid="game-arrival"
          className="flex min-h-[92px] flex-col justify-between gap-2 rounded-[16px] border border-dashed border-volt p-4"
        >
          <p className="m-0 text-volt">
            <Icon name="clock" className="h-5 w-5" />
          </p>
          <p className="m-0 text-body font-extrabold leading-snug text-bone">{t.games.practicalArrival}</p>
        </div>

        {game.allowed_skill_levels && (
          <div className="col-span-2 flex flex-wrap items-center gap-3 rounded-[16px] bg-surface-raised p-4 md:col-span-4">
            <p className={TILE_LABEL}>{t.games.infoLevel}</p>
            <div>
              <SkillBadges levels={game.allowed_skill_levels} />
            </div>
          </div>
        )}
      </div>
      {game.notes && (
        <div data-testid="game-notes" className="mt-5 border-t border-hairline pt-4">
          <p className={TILE_LABEL}>{t.games.notesLabel}</p>
          <p className="mb-0 mt-2 whitespace-pre-line text-body leading-relaxed text-bone">{game.notes}</p>
        </div>
      )}
    </section>
  );
}

/** Colour is never the only carrier: the pill and the count say the same in words. */
const TONES = {
  plenty: { panel: "border-hairline-strong", text: "text-bone", pill: "border border-hairline-strong text-bone" },
  few: { panel: "border-warn/40", text: "text-warn", pill: "border border-warn text-warn" },
  critical: { panel: "border-live bg-gradient-to-br from-live/25 to-surface", text: "text-danger", pill: "bg-live text-oat" },
  full: { panel: "border-volt bg-gradient-to-br from-volt/20 to-surface", text: "text-bone", pill: "bg-volt text-oat" },
} as const;

function Availability({ game, bookedCount, endsAt, isLive, locale, t, words }: SectionProps) {
  const tone = isLive ? TONES.critical : TONES[spotsTone(bookedCount, game.capacity)];
  const isFull = bookedCount >= game.capacity;
  return (
    <section data-testid="availability-card" className={`rounded-[22px] border bg-surface p-5 md:p-7 ${tone.panel}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={TILE_LABEL}>{t.games.availabilityLabel}</h2>
        <span
          data-testid="urgency-label"
          className={`rounded-pill px-3 py-1 text-[12px] font-extrabold uppercase tracking-[0.06em] ${tone.pill}`}
        >
          {isLive ? words.live : urgencyLabel(gameUrgency(bookedCount, game.capacity), t)}
        </span>
      </div>
      <p className="mb-0 mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <span data-testid="spots-left" className={`font-display text-[clamp(40px,7vw,64px)] leading-[0.9] ${tone.text}`}>
          {isFull ? words.gameFull : spotsLeftLabel(bookedCount, game.capacity, locale, t)}
        </span>
        <span className="text-body text-sand">
          {isLive
            ? fillTemplate(words.playingUntil, { time: formatTime(endsAt.toISOString(), undefined, game.city) })
            : fillTemplate(words.booked, { n: String(bookedCount), max: String(game.capacity) })}
        </span>
      </p>
      <div className="mt-5">
        <CapacityBar bookedCount={bookedCount} capacity={game.capacity} />
      </div>
    </section>
  );
}

async function Organiser({ game, organizer, supabaseUrl, t }: SectionProps) {
  const name = organizer.name ?? "";
  const { profile } = organizer;
  const photoUrl = profile?.photoPath
    ? avatarUrl(supabaseUrl, profile.photoPath, await profilePhotoVersion(profile.photoPath))
    : null;
  const prefersTelegram = messagingAppFor(gameLanguageOf((game as { language?: unknown }).language)) === "telegram";
  const app = prefersTelegram && organizer.telegram ? "telegram" : "whatsapp";
  const reachable = app === "telegram" || organizer.phone;
  const who = (
    <>
      <OrganizerAvatar name={name} photoUrl={photoUrl} t={t} />
      <span className="min-w-0">
        <span className={`${TILE_LABEL} block`}>{t.games.organizerLabel}</span>
        <span data-testid="organizer-name" className="mt-1 block truncate text-[20px] font-extrabold text-bone">
          {name}
        </span>
      </span>
    </>
  );
  return (
    <section data-testid="game-organizer" className={`${PANEL} flex flex-wrap items-center justify-between gap-4`}>
      {profile ? (
        <Link
          href={`/player/${encodeURIComponent(profile.nickname)}`}
          data-testid="organizer-profile-link"
          className="flex min-w-0 items-center gap-4 no-underline"
        >
          {who}
        </Link>
      ) : (
        <div className="flex min-w-0 items-center gap-4">{who}</div>
      )}
      {reachable && (
        <a
          href={`/api/${app === "telegram" ? "tg" : "wa"}/${game.id}`}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={app === "telegram" ? "organizer-telegram" : "organizer-whatsapp"}
          data-app={app}
          className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-pill bg-volt px-6 text-body font-extrabold text-oat no-underline hover:brightness-110 md:w-auto"
        >
          <SocialIcon name={app} />
          {app === "telegram" ? t.games.organizerTelegram : t.games.organizerWhatsApp}
        </a>
      )}
    </section>
  );
}

function Lineup({ roster, levels, countries, waitlist, viewerNickname, organizer, supabaseUrl, locale, t, words }: SectionProps) {
  const seats = lineupOrder(roster.map(toRosterAvatar));
  const summary = rosterSummary(seats, countries);
  const facts = [
    pluralise(words.players, summary.players, locale),
    summary.nationalities > 1 && pluralise(words.nationalities, summary.nationalities, locale),
    summary.firstTimers > 0 && pluralise(words.firstTimers, summary.firstTimers, locale),
  ].filter(Boolean);
  return (
    <section data-testid="players-list" className={PANEL}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <h2 className={PANEL_TITLE}>{words.whosPlaying}</h2>
        {seats.length > 0 && <p className="m-0 text-small text-sand">{facts.join(" · ")}</p>}
      </div>
      {seats.length === 0 ? (
        <p data-testid="lineup-empty" className="mb-0 mt-4 text-body text-sand">
          {t.games.rosterEmpty}
        </p>
      ) : (
        <ul data-testid="roster" className="m-0 mt-5 grid list-none gap-2 p-0 md:grid-cols-2">
          {seats.map((seat, index) => (
            <Seat
              key={`${seat.guestOf ?? seat.nickname ?? "guest"}-${seat.guestIndex ?? 0}-${index}`}
              seat={seat}
              country={(seat.nickname && countries.get(seat.nickname)) || null}
              ring={ringFor(seat.nickname ? levels.get(seat.nickname) : null)}
              isOrganiser={seat.nickname !== null && seat.nickname === organizer.profile?.nickname}
              supabaseUrl={supabaseUrl}
              locale={locale}
              t={t}
              words={words}
            />
          ))}
        </ul>
      )}

      {waitlist.length > 0 && (
        <div data-testid="waitlist-panel" className="mt-6 border-t border-hairline pt-5">
          <h3 className="m-0 text-body-lg font-extrabold text-bone">
            {t.games.waitlistTitle} <span className="font-normal text-sand">· {waitlist.length}</span>
          </h3>
          <ol className="m-0 mt-3 grid list-none gap-2 p-0 md:grid-cols-2">
            {waitlist.map((row) => {
              const isYou = viewerNickname !== null && row.nickname === viewerNickname;
              return (
                <li
                  key={`${row.nickname}-${row.position}`}
                  data-testid={isYou ? "waitlist-row-you" : "waitlist-row"}
                  className={`flex min-h-[60px] items-center gap-3 rounded-[16px] border border-dashed px-3.5 ${
                    isYou ? "border-volt bg-volt/10" : "border-hairline-strong"
                  }`}
                >
                  <span className="font-display text-[20px] text-volt">#{row.position}</span>
                  <span className="min-w-0 flex-1 truncate text-body font-bold text-bone">{row.nickname}</span>
                  <span className="text-small text-sand">{isYou ? t.games.waitlistYou : words.waiting}</span>
                </li>
              );
            })}
          </ol>
          <p className="mb-0 mt-3 text-small leading-snug text-sand">{t.games.waitlistHint}</p>
        </div>
      )}
    </section>
  );
}

async function Seat({
  seat,
  country,
  ring,
  isOrganiser,
  supabaseUrl,
  locale,
  t,
  words,
}: {
  seat: RosterAvatar;
  country: string | null;
  ring: Ring | null;
  isOrganiser: boolean;
  supabaseUrl: string;
  locale: Locale;
  t: Strings;
  words: PlaylluWords;
}) {
  const card = "flex min-h-[60px] items-center gap-3 rounded-[16px] border border-hairline bg-surface-raised/40 px-3 py-2";
  if (seat.isGuest || !seat.nickname) {
    return (
      <li data-guest="true" className={card}>
        <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-bark text-body font-bold text-sand">
          +1
        </span>
        <span className="min-w-0 flex-1 truncate text-body text-sand">{guestLabel(seat, t)}</span>
      </li>
    );
  }

  const photo = seat.photoPath ? avatarUrl(supabaseUrl, seat.photoPath, await profilePhotoVersion(seat.photoPath)) : null;
  const games = seat.gamesPlayed;
  const isNew = games === 0;
  return (
    <li>
      <Link
        href={`/player/${encodeURIComponent(seat.nickname)}`}
        data-testid="roster-player-link"
        className={`${card} no-underline transition-colors hover:border-volt`}
      >
        <span className="relative shrink-0">
          <span
            data-testid="roster-avatar"
            className={`flex h-11 w-11 items-center justify-center overflow-hidden rounded-pill bg-bark text-body font-extrabold text-bone ${ring ? RING_CLASS[ring] : ""}`}
          >
            {photo ? (
              <Image src={photo} alt="" width={96} height={96} loading="lazy" className="h-full w-full object-cover" />
            ) : (
              initials(seat.nickname, t)
            )}
          </span>
          {country && hasFlag(country) && (
            <span data-testid="roster-avatar-flag" className="absolute -bottom-0.5 -right-0.5 flex rounded-full ring-2 ring-surface">
              <CountryFlag code={country} size="compact" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-extrabold text-bone">{seat.nickname}</span>
          {typeof games === "number" && (
            <span data-testid="player-games-played" data-count={games} className="block text-small text-sand">
              {isNew
                ? t.games.gamesPlayedNone
                : pluralise(
                    { one: t.games.gamesPlayedOne, few: t.games.gamesPlayedFew, many: t.games.gamesPlayedMany },
                    games,
                    locale,
                  )}
            </span>
          )}
        </span>
        {isOrganiser ? (
          <span className="shrink-0 rounded-pill bg-volt px-2.5 py-0.5 text-[12px] font-extrabold text-oat">{words.organiser}</span>
        ) : (
          isNew && (
            <span className="shrink-0 rounded-pill border border-volt px-2.5 py-0.5 text-[12px] font-extrabold text-bone">
              {words.newPlayer}
            </span>
          )
        )}
      </Link>
    </li>
  );
}

function Included({
  amenities,
  venueTitle,
  t,
}: {
  amenities: string[] | null;
  venueTitle: string;
  t: Strings;
}) {
  const items = amenityItems(amenities, t);
  const included = items.filter((item) => (INCLUDED_AMENITIES as readonly string[]).includes(item.key));
  const venue = items.filter((item) => (PITCH_AMENITIES as readonly string[]).includes(item.key));
  if (items.length === 0) return null;
  return (
    <section className={PANEL}>
      {included.length > 0 && (
        <div data-testid="amenity-grid">
          <h2 className={PANEL_TITLE}>{t.games.includedTitle}</h2>
          <Amenities items={included} solid />
        </div>
      )}
      {venue.length > 0 && (
        <div data-testid="pitch-amenity-grid" className={included.length > 0 ? "mt-6" : undefined}>
          <h2 className={included.length > 0 ? TILE_LABEL : PANEL_TITLE}>{venueTitle}</h2>
          <Amenities items={venue} />
        </div>
      )}
    </section>
  );
}

function Amenities({ items, solid = false }: { items: { key: string; icon: IconName; label: string }[]; solid?: boolean }) {
  return (
    <ul className="m-0 mt-4 grid list-none gap-2 p-0 md:grid-cols-3">
      {items.map((item) => (
        <li
          key={item.key}
          data-testid="amenity"
          data-amenity={item.key}
          className={`flex min-h-[60px] items-center gap-3 rounded-[16px] px-3 ${solid ? "bg-surface-raised" : "border border-hairline-strong"}`}
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${solid ? "bg-volt text-oat" : "bg-surface-raised text-bone"}`}
          >
            <Icon name={item.icon} className="h-5 w-5" />
          </span>
          <span className="text-body font-extrabold leading-tight text-bone">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
