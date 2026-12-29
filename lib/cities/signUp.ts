import type { City, Sport } from "@/lib/cities/catalog";

/** What sign-up can store about gender. "undisclosed" is an answer; null is a question never asked. */
export const GENDERS = ["female", "male", "other", "undisclosed"] as const;
export type Gender = (typeof GENDERS)[number];

export function isGender(value: unknown): value is Gender {
  return typeof value === "string" && (GENDERS as readonly string[]).includes(value);
}

/** Everything played in a city, now or soon. */
export function citySports(city: Pick<City, "sports" | "comingSports">): Sport[] {
  return [...city.sports, ...city.comingSports];
}

/** One sport is not a question. */
export function asksSport(city: Pick<City, "sports" | "comingSports">): boolean {
  return citySports(city).length > 1;
}

/** Volleyball games are mixed, and organisers balance the teams. */
export function asksGender(city: Pick<City, "sports" | "comingSports">): boolean {
  return citySports(city).includes("volleyball");
}
