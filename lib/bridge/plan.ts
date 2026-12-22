import { RESERVED_SLUGS } from "@/lib/cities/catalog";

/**
 * Which address a request belongs to, once Playllu has more than one.
 *
 *   hrajfotbal.com         the old address. Its visitors move to playllu.com,
 *                          the signed-in ones by way of `/bridge/out`.
 *   prague.playllu.com     a short address for a poster. Opens playllu.com/prague.
 *   playllu.com            the site.
 *
 * OFF UNTIL `BRIDGE_HOSTS` NAMES THE OLD ADDRESSES. Nothing forwards before
 * go-live, and taking the variable away is how it is stopped.
 */
export interface BridgeRequest {
  host: string | null;
  method: string;
  pathname: string;
  search: string;
  hasSession: boolean;
}

export interface BridgeConfig {
  /** The site's own origin, `https://playllu.com`. */
  site: string | undefined;
  /** The old addresses, separated by commas. */
  oldHosts: string | undefined;
}

export type BridgePlan =
  | { kind: "redirect"; url: string }
  /** Stay on this host and ask it for a one-time code first. */
  | { kind: "handoff"; next: string };

/**
 * NEVER FORWARDED FROM THE OLD ADDRESS.
 *   /api/    Stripe's webhook does not follow a redirect: a forwarded one is a
 *            payment nobody confirms.
 *   /auth/   a sign-in link opened here finishes here, because half of its
 *            secret can be in this address's cookies. The page after it moves on.
 *   /bridge/ is the way out itself.
 */
const STAY = ["/api/", "/auth/", "/bridge/", "/_next/"] as const;

/** Hraj Fotbal was Prague, so its front pages open Prague and not the choice of cities. */
export function newPath(pathname: string): string {
  return pathname === "/" || pathname === "/games" || pathname === "/football" ? "/prague" : pathname;
}

export function bridgePlan(request: BridgeRequest, config: BridgeConfig): BridgePlan | null {
  const site = config.site?.replace(/\/$/, "");
  const host = request.host?.toLowerCase();
  if (!site || !host || !["GET", "HEAD"].includes(request.method)) return null;
  if (STAY.some((prefix) => request.pathname.startsWith(prefix))) return null;

  const oldHosts = (config.oldHosts ?? "").split(",").map((name) => name.trim().toLowerCase()).filter(Boolean);
  if (oldHosts.includes(host)) {
    const next = `${newPath(request.pathname)}${request.search}`;
    return request.hasSession ? { kind: "handoff", next } : { kind: "redirect", url: `${site}${next}` };
  }

  const siteHost = new URL(site).host;
  const city = host.endsWith(`.${siteHost}`) ? host.slice(0, -siteHost.length - 1) : "";
  if (/^[a-z][a-z0-9-]+$/.test(city) && !RESERVED_SLUGS.includes(city)) {
    const path = request.pathname === "/" ? `/${city}` : request.pathname;
    return { kind: "redirect", url: `${site}${path}${request.search}` };
  }
  return null;
}

/**
 * NOT `code`. The proxy takes any `code` or `token_hash` for a stray sign-in
 * link and sends it to `/auth/callback`, which cannot read ours.
 */
export const HANDOFF_PARAM = "handoff";

/** Whether the browser sent a Supabase login. Whether it is a good one is for `/bridge/out` to ask. */
export function hasSessionCookie(names: readonly string[]): boolean {
  return names.some((name) => /^sb-.+-auth-token(\.\d+)?$/.test(name));
}

/** A path on this site, or the front page. `//evil.example` is a path to a browser and an address to a server. */
export function safePath(value: string | null): string {
  return value && /^\/(?![/\\])/.test(value) ? value : "/";
}
