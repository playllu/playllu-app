import { cityMoney } from "@/lib/cities/money";
import { isPlayllu, SITE_NAME } from "@/lib/brand";
import type { Database } from "@/lib/types/database";
import { gameEndsAt } from "@/lib/games/duration";
import { strings } from "@/lib/strings";

type GameRow = Database["public"]["Tables"]["games"]["Row"];

/**
 * schema.org `Event` markup for a game page.
 *
 * Game links are shared in WhatsApp and pasted into Google. The Open Graph
 * tags (Phase 13) already own how the link *looks* in a chat; this owns what a
 * search engine understands it to *be* — a dated, located, priced event with a
 * ticket count, which is the difference between a blue link and a result with
 * the kick-off time on it.
 *
 * Kept as a pure function so it is unit-testable without rendering: the
 * failure mode of structured data is silent (a bad `offers` block is simply
 * ignored by the consumer), so the assertions here are the only feedback loop.
 */

/** `games.sport`, as a search engine reads it. */
const SPORT_NAME = { football: "Football", volleyball: "Volleyball", basketball: "Basketball" } as const;

/** schema.org availability, as the vocabulary spells it. */
const IN_STOCK = "https://schema.org/InStock";
const SOLD_OUT = "https://schema.org/SoldOut";

/**
 * Event status. `cancelled` is the one that matters: a cancelled game whose
 * link is still circulating should announce itself as cancelled rather than
 * quietly disappearing from the index.
 */
function eventStatus(game: GameRow): string {
  return game.status === "cancelled"
    ? "https://schema.org/EventCancelled"
    : "https://schema.org/EventScheduled";
}

/**
 * End time.
 *
 * READS THE PER-GAME COLUMN, falling back to the policy constant only when the
 * organizer stated no duration (§5.2, REQ-GAME-008). Structured data fails
 * SILENTLY — a consumer that disagrees with the page simply ignores the block,
 * or worse, indexes the wrong end time — so this site cannot be the one left
 * on the constant. `gameEndsAt` is the single fallback for all four surfaces.
 */
function endTime(game: GameRow): string {
  return gameEndsAt(game.starts_at, game.duration_minutes).toISOString();
}

export interface GameEventSchemaInput {
  game: GameRow;
  spotsLeft: number;
  /** Absolute URL of the game page — schema.org URLs may not be relative. */
  url: string;
  /** Venue display name, from `venues` when the game has one. */
  venueName: string;
  city: string;
}

export function gameEventSchema({
  game,
  spotsLeft,
  url,
  venueName,
  city,
}: GameEventSchemaInput): Record<string, unknown> {
  // "6v6 football · Prazacka". The format leads when the game has one, because
  // that is the thing a player scanning results is deciding on.
  const brand = isPlayllu() ? SITE_NAME : `${strings.brand.wordmarkLead} ${strings.brand.wordmarkAccent}`;
  const name = game.format
    ? `${game.format} · ${venueName} · ${brand}`
    : `${venueName} · ${brand}`;

  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name,
    description: strings.meta.description,
    url,
    startDate: new Date(game.starts_at).toISOString(),
    endDate: endTime(game),
    eventStatus: eventStatus(game),
    // Everyone is physically on a pitch; there is no stream.
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    sport: SPORT_NAME[game.sport ?? "football"],
    maximumAttendeeCapacity: game.capacity,
    remainingAttendeeCapacity: spotsLeft,
    location: {
      "@type": "Place",
      name: venueName,
      address: { "@type": "PostalAddress", addressLocality: city },
    },
    organizer: {
      "@type": "Organization",
      name: brand,
      url: new URL("/", url).toString(),
    },
    offers: {
      "@type": "Offer",
      url,
      // The city's currency, whatever language the page is read in: it is a
      // fact about the money, not about the locale.
      price: game.price_czk,
      priceCurrency: cityMoney(game.city).currency,
      availability: spotsLeft > 0 ? IN_STOCK : SOLD_OUT,
      validFrom: new Date(game.created_at).toISOString(),
    },
  };
}
