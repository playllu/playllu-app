"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getCurrentPlayer } from "@/lib/auth/session";
import { CITY_COOKIE, CITY_COOKIE_MAX_AGE, findCity } from "@/lib/cities/catalog";
import { listCities } from "@/lib/cities/server";
import { createServerSupabaseClient } from "@/lib/supabase/clients";

async function rememberInBrowser(slug: string): Promise<void> {
  (await cookies()).set(CITY_COOKIE, slug, {
    maxAge: CITY_COOKIE_MAX_AGE,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}

async function saveHomeCity(slug: string): Promise<boolean> {
  const { error } = await (await createServerSupabaseClient()).rpc("set_home_city", { p_city: slug });
  if (error) console.error("set_home_city failed", error.message);
  return !error;
}

/**
 * Opening a city remembers it: for a visitor, in the browser; for a player
 * whose account has no city yet, on the account as well.
 *
 * A PLAYER WITH A CITY KEEPS IT. A Prague player glancing at Zurich has not
 * moved, so the browser is told their own city, not the one on screen. That is
 * what lets `proxy.ts` forward `/` from the cookie alone.
 */
export async function rememberCityAction(slug: string): Promise<void> {
  if (findCity(await listCities(), slug)?.status !== "live") return;
  const player = await getCurrentPlayer();
  if (player && player.home_city === null) await saveHomeCity(slug);
  await rememberInBrowser(player?.home_city ?? slug);
}

export interface HomeCityState {
  status: "idle" | "saved" | "error";
}

/** "Your city" on the account page: the deliberate change. */
export async function setHomeCityAction(_previous: HomeCityState, form: FormData): Promise<HomeCityState> {
  const slug = form.get("city");
  if (typeof slug !== "string" || !(await saveHomeCity(slug))) return { status: "error" };
  await rememberInBrowser(slug);
  revalidatePath("/", "layout");
  return { status: "saved" };
}
