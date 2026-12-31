import { CITY_COOKIE, FALLBACK_CITIES } from "@/lib/cities/catalog";
import { withQuery } from "@/lib/cities/links";

export { CITY_COOKIE };

/** Addresses that mean "my games" rather than a page of their own. */
const FORWARDED_PATHS: readonly string[] = ["/", "/games"];

/** Whether an address is one of those. Asked first, so no other page pays for reading the account. */
export function isForwardedPath(pathname: string): boolean {
  return FORWARDED_PATHS.includes(pathname);
}

/**
 * Where a visitor whose city is already known goes, or null to carry on.
 *
 * The pages behind these addresses make the same decision, but only after they
 * have started answering, so the reader sees a loading screen and then a jump.
 * Decided here it is one ordinary redirect. The page stays the authority for
 * everyone this cannot answer: no city on the account and no cookie either.
 *
 * WITHOUT AN ACCOUNT, `/` IS THE HOME PAGE, always (Jachym, 2026-12-31: the
 * logo took a visitor to Prague and nothing led to Bangkok). "Games" still
 * opens the city they looked at last.
 *
 * THE ACCOUNT WINS, in the same order as `cityToOpen`. The cookie may be from
 * before they signed in: somebody who looked at Bangkok and then signed up for
 * Prague was shown Bangkok (2026-12-31).
 */
export function cityForward(
  pathname: string,
  search: URLSearchParams,
  { signedIn, homeCity, rememberedCity }: { signedIn: boolean; homeCity?: string | null; rememberedCity: string | undefined },
  liveSlugs: readonly string[],
): string | null {
  if (!isForwardedPath(pathname) || (pathname === "/" && !signedIn)) return null;
  const city = [homeCity, rememberedCity].find((slug) => slug && liveSlugs.includes(slug));
  if (!city) return null;
  const query: Record<string, string[]> = {};
  for (const key of new Set(search.keys())) query[key] = search.getAll(key);
  return withQuery(`/${city}`, query);
}

const TTL_MS = 60_000;
let known: { slugs: readonly string[]; until: number } | null = null;

/** The live cities, asked at most once a minute per server. On any failure, Prague. */
export async function liveCitySlugs(now: number = Date.now()): Promise<readonly string[]> {
  if (known && known.until > now) return known.slugs;
  let slugs: readonly string[] = FALLBACK_CITIES.filter((city) => city.status === "live").map((city) => city.slug);
  try {
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/cities?select=slug&status=eq.live`,
      { headers: { apikey: key, authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(1500) },
    );
    if (response.ok) slugs = ((await response.json()) as Array<{ slug: string }>).map((row) => row.slug);
  } catch {
    // Prague, until the next try.
  }
  known = { slugs, until: now + TTL_MS };
  return slugs;
}
