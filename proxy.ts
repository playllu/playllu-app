import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isPlayllu } from "@/lib/brand";
import { bridgePlan, hasSessionCookie } from "@/lib/bridge/plan";
import { CITY_COOKIE, cityForward, isForwardedPath, liveCitySlugs } from "@/lib/cities/forward";
import { legacyHostRedirect } from "@/lib/legacyHost";

/** Query params that carry a magic-link credential worth rescuing. */
const CREDENTIAL_PARAMS = ["code", "token_hash"] as const;

const AUTH_CALLBACK_PATH = "/auth/callback";

/**
 * Session refresh, plus rescuing a misdirected magic link.
 *
 * Server Components cannot write cookies, so a session that needs refreshing
 * would otherwise expire mid-visit and silently sign the user out. This runs
 * before them and can set cookies, so the refresh happens here.
 *
 * Named `proxy.ts` rather than `middleware.ts`: Next.js 16 renamed the
 * convention and warns on the old filename.
 *
 * `getUser()` is called deliberately rather than `getSession()`: it revalidates
 * against the auth server, which is both what triggers the refresh and what
 * makes the result trustworthy. Do not "optimise" it to getSession().
 */
export default async function proxy(request: NextRequest) {
  const url = new URL(request.url);

  // The old address forwards, first and permanently — `lib/legacyHost.ts`.
  const forward = legacyHostRedirect(
    request.headers.get("host"),
    url.pathname,
    url.search,
    process.env.NEXT_PUBLIC_SITE_URL,
  );
  if (forward) return NextResponse.redirect(forward, 308);

  /*
   * Supabase validates `emailRedirectTo` against the project's redirect
   * allow-list and, on a miss, SILENTLY falls back to the project Site URL
   * rather than erroring. The credential still arrives — just on whatever page
   * the Site URL points at, where nothing exchanges it. The user ends up
   * authenticated at the auth server while holding no session cookie, so every
   * gated route bounces them to /login and signup can never complete.
   *
   * Forwarding the credential to the callback makes the flow survive that,
   * which matters because the mismatch is the normal state of affairs when
   * testing from a phone: the origin is then a LAN address or a fresh tunnel
   * URL that nobody has allow-listed yet.
   */
  if (
    url.pathname !== AUTH_CALLBACK_PATH &&
    CREDENTIAL_PARAMS.some((p) => url.searchParams.has(p))
  ) {
    const callback = new URL(AUTH_CALLBACK_PATH, url.origin);
    url.searchParams.forEach((value, key) => callback.searchParams.set(key, value));

    // Resume where the link dropped them, unless it already carries an intent
    // or the drop point was the landing page — never a useful destination for
    // someone mid-signup.
    if (!callback.searchParams.has("next") && url.pathname !== "/") {
      callback.searchParams.set("next", url.pathname);
    }

    return NextResponse.redirect(callback);
  }

  // Below here no sign-in credential is in the address, so forwarding loses nothing.

  const signedIn = hasSessionCookie(request.cookies.getAll().map((cookie) => cookie.name));

  // Between our own addresses: the old one, and a city's short one.
  const plan = bridgePlan(
    {
      host: request.headers.get("host"),
      method: request.method,
      pathname: url.pathname,
      search: url.search,
      hasSession: signedIn,
    },
    { site: process.env.NEXT_PUBLIC_SITE_URL, oldHosts: process.env.BRIDGE_HOSTS },
  );
  if (plan?.kind === "redirect") return NextResponse.redirect(plan.url, 307);
  if (plan?.kind === "handoff") {
    // On the host the browser used, or it would not send this address's cookies.
    const out = new URL(`${url.protocol}//${request.headers.get("host")}/bridge/out`);
    out.searchParams.set("next", plan.next);
    return NextResponse.redirect(out, 307);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // Playllu: someone whose city we know goes straight to its games. Temporary
  // (307), because which city that is can change. A signed-in player's is on
  // the account, which their own login reads, so it costs one short question.
  if (isPlayllu() && isForwardedPath(url.pathname)) {
    const homeCity = signedIn ? await accountCity(supabase) : null;
    const rememberedCity = request.cookies.get(CITY_COOKIE)?.value;
    const target =
      homeCity || rememberedCity
        ? cityForward(url.pathname, url.searchParams, { signedIn, homeCity, rememberedCity }, await liveCitySlugs())
        : null;
    if (target) {
      const forwarded = NextResponse.redirect(new URL(target, url.origin), 307);
      // Reading the account may have renewed the login; losing that would sign them out.
      for (const cookie of response.cookies.getAll()) forwarded.cookies.set(cookie);
      return forwarded;
    }
  }

  await supabase.auth.getUser();

  return response;
}

/** The city on the reader's own account (RLS shows them no other row), or null when it cannot be read. */
async function accountCity(supabase: SupabaseClient): Promise<string | null> {
  const { data, error } = await supabase
    .from("players")
    .select("home_city")
    .abortSignal(AbortSignal.timeout(1500))
    .maybeSingle();
  if (error) console.error("reading the account's city failed", error.message);
  return data?.home_city ?? null;
}

export const config = {
  matcher: [
    // Everything except static assets and image optimisation.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
