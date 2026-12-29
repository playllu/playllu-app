import { cache } from "react";
import { cookies } from "next/headers";
import { isPlayllu } from "@/lib/brand";
import { CITY_MONEY } from "@/lib/cities/money";
import { formatMoney } from "@/lib/format";

/**
 * WHICH CITY THE ADMIN IS LOOKING AT (29 Dec 2026).
 *
 * One city at a time, because every total on these pages is money: crowns and
 * baht added together are a number about nothing. The switcher above the pages
 * sets a cookie; without one it is Prague.
 */
export const ADMIN_CITY_COOKIE = "pl_admin_city";

/** The cities an admin can work in: the ones with a price for a Credit, open or not yet. */
export const ADMIN_CITIES: readonly string[] = Object.keys(CITY_MONEY).filter(
  (city) => CITY_MONEY[city].creditPrice !== null,
);

export function isAdminCity(value: unknown): value is string {
  return typeof value === "string" && ADMIN_CITIES.includes(value);
}

/** This request's answer, so a component deep in the page formats in the page's currency. */
const shown = cache(() => ({ city: "prague" }));

/** The chosen city. Every money page reads it before it renders, which is what sets `formatAdminMoney`. */
export const adminCity = cache(async (): Promise<string> => {
  if (!isPlayllu()) return "prague";
  const chosen = (await cookies()).get(ADMIN_CITY_COOKIE)?.value;
  const city = isAdminCity(chosen) ? chosen : "prague";
  shown().city = city;
  return city;
});

/** A page about ONE game shows that game's money, whichever city the switcher is on. */
export function showMoneyOf(city: string): void {
  shown().city = city;
}

/** Money on an admin page, in the currency of the city it is about. Server components only. */
export function formatAdminMoney(amount: number): string {
  return formatMoney(amount, shown().city);
}
