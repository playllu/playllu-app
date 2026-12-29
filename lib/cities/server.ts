import { cache } from "react";
import { cookies } from "next/headers";
import { getCurrentPlayer } from "@/lib/auth/session";
import { STABLE_TAGS, stableRead } from "@/lib/db/stableRead";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/clients";
import { CITY_MONEY } from "@/lib/cities/money";
import { CITY_COOKIE, cityToOpen, FALLBACK_CITIES, type City } from "@/lib/cities/catalog";

/**
 * The cities a visitor may see: live and coming soon, in their set order.
 *
 * The same answer for everyone, so it is shared for a minute like the other
 * stable reads. Read as the service role because a shared answer must not
 * depend on who asked first; the status filter below is what RLS would apply.
 */
const readCities = stableRead(["cities"], STABLE_TAGS.cities, async (): Promise<City[]> => {
  try {
    const { data, error } = await createServiceRoleSupabaseClient()
      .from("cities")
      .select("slug, name, country_code, currency, time_zone, sports, coming_sports, status")
      .in("status", ["live", "coming_soon"])
      .order("sort");
    if (error || !data || data.length === 0) return [...FALLBACK_CITIES];
    // A city this build has no currency for stays hidden until the next deploy.
    return data.filter((row) => row.slug in CITY_MONEY).map((row) => ({
      slug: row.slug,
      name: row.name,
      countryCode: row.country_code,
      currency: row.currency,
      timeZone: row.time_zone,
      sports: row.sports,
      comingSports: row.coming_sports,
      status: row.status,
    }));
  } catch {
    return [...FALLBACK_CITIES];
  }
});

export const listCities = cache(readCities);

/** The city whose games this visitor sees, or null when they have not chosen one. */
export const currentCity = cache(async (): Promise<City | null> => {
  const [cities, player, store] = await Promise.all([listCities(), getCurrentPlayer(), cookies()]);
  return cityToOpen(cities, {
    homeCity: player?.home_city,
    rememberedCity: store.get(CITY_COOKIE)?.value,
  });
});
