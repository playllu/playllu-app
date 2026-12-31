/**
 * A city, as the app reads it. The rows live in `public.cities`
 * (20261222100000_cities.sql); this file is the shape and the pure rules.
 */
export type CityStatus = "draft" | "coming_soon" | "live" | "paused";
export const SPORTS = ["football", "volleyball", "basketball"] as const;
export type Sport = (typeof SPORTS)[number];

export function isSport(value: unknown): value is Sport {
  return typeof value === "string" && (SPORTS as readonly string[]).includes(value);
}

export interface City {
  /** The address: `/prague`. */
  slug: string;
  name: string;
  countryCode: string;
  currency: string;
  timeZone: string;
  /** Played now. */
  sports: Sport[];
  /** Announced, with no games yet. */
  comingSports: Sport[];
  status: CityStatus;
}

/**
 * What the app believes before the migration has run, and if the read ever
 * fails: the rows the migrations create. A database hiccup must not take Prague off
 * the site.
 */
export const FALLBACK_CITIES: readonly City[] = [
  {
    slug: "prague", name: "Prague", countryCode: "CZ", currency: "CZK", timeZone: "Europe/Prague",
    sports: ["football"], comingSports: [], status: "live",
  },
  {
    slug: "zurich", name: "Zurich", countryCode: "CH", currency: "CHF", timeZone: "Europe/Zurich",
    sports: ["football"], comingSports: [], status: "coming_soon",
  },
  {
    slug: "bangkok", name: "Bangkok", countryCode: "TH", currency: "THB", timeZone: "Asia/Bangkok",
    sports: ["volleyball"], comingSports: ["football"], status: "coming_soon",
  },
  {
    slug: "ho-chi-minh-city", name: "Ho Chi Minh City", countryCode: "VN", currency: "VND", timeZone: "Asia/Ho_Chi_Minh",
    sports: ["football"], comingSports: [], status: "coming_soon",
  },
];

/**
 * First path segments the app already uses. A city can never be called one of
 * these: `/games` would open the games page and the city would be unreachable.
 * A test compares this list with the folders in `app/`.
 */
export const RESERVED_SLUGS: readonly string[] = [
  "account", "admin", "api", "auth", "blog", "bridge", "cities", "city", "contact", "cookies", "fonts", "game", "games",
  "locale", "login", "my-games", "notifications", "pass", "payment", "player", "privacy",
  "reviews", "signup", "terms", "test-account",
  // Not folders: the sport prefixes `next.config.ts` already serves, and the
  // names a `<city>.playllu.com` address must leave alone.
  "football", "volleyball", "basketball", "www", "hq",
];

/** `/prague`: one word that is not a page of the app. */
export function isCityPath(pathname: string): boolean {
  const slug = /^\/([a-z][a-z0-9-]+)$/.exec(pathname)?.[1];
  return slug !== undefined && !RESERVED_SLUGS.includes(slug);
}

/** The city `/` opens: a player's own, or the last one a visitor opened. A slug, nothing about them. */
export const CITY_COOKIE = "pl_city";
export const CITY_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function findCity(cities: readonly City[], slug: string | null | undefined): City | null {
  return cities.find((city) => city.slug === slug) ?? null;
}

/**
 * Whose games to open, or null for the landing page.
 *
 * THE ACCOUNT WINS OVER THE BROWSER. A player from Prague who looked at Zurich
 * yesterday is still a player from Prague; the cookie only speaks for someone
 * whose account has no city, or who has no account.
 *
 * ONLY A LIVE CITY. One that was paused since sends its players to the landing
 * page, where they can choose again, rather than to an empty list.
 */
export function cityToOpen(
  cities: readonly City[],
  { homeCity, rememberedCity }: { homeCity: string | null | undefined; rememberedCity: string | null | undefined },
): City | null {
  for (const slug of [homeCity, rememberedCity]) {
    const city = findCity(cities, slug);
    if (city?.status === "live") return city;
  }
  return null;
}

/**
 * The visitor's own country first, then the cities that are open, then the ones
 * that are only announced, each in their set order. A SUGGESTION:
 * it moves a card and labels it, and never opens a city by itself. An address
 * on a train or behind a VPN is wrong often enough that acting on it would
 * lock people into somebody else's city.
 */
export function suggestCity(
  cities: readonly City[],
  countryCode: string | null | undefined,
): { cities: City[]; suggested: City | null } {
  const suggested =
    cities.find((city) => city.status === "live" && city.countryCode === countryCode?.toUpperCase()) ?? null;
  const place = (city: City) => (city === suggested ? 0 : city.status === "live" ? 1 : 2);
  return { suggested, cities: [...cities].sort((a, b) => place(a) - place(b)) };
}
