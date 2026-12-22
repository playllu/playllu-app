import { CITY_COOKIE, FALLBACK_CITIES } from "@/lib/cities/catalog";
import { withQuery } from "@/lib/cities/links";

export { CITY_COOKIE };

/** Addresses that mean "my games" rather than a page of their own. */
const FORWARDED_PATHS: readonly string[] = ["/", "/games"];

/**
 * Where a visitor whose city is already known goes, or null to carry on.
 *
 * The pages behind these addresses make the same decision, but only after they
 * have started answering, so the reader sees a loading screen and then a jump.
 * Decided here it is one ordinary redirect. The page stays the authority for
 * everyone this cannot answer: a player on a new phone, or no cookie at all.
 */
export function cityForward(
  pathname: string,
  search: URLSearchParams,
  rememberedCity: string | undefined,
  liveSlugs: readonly string[],
): string | null {
  if (!FORWARDED_PATHS.includes(pathname) || !rememberedCity || !liveSlugs.includes(rememberedCity)) return null;
  const query: Record<string, string[]> = {};
  for (const key of new Set(search.keys())) query[key] = search.getAll(key);
  return withQuery(`/${rememberedCity}`, query);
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
