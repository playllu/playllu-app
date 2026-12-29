import type { Metadata, MetadataRoute } from "next";
import { isPlayllu, SITE_NAME } from "@/lib/brand";

/**
 * How the site presents itself to search engines (2026-11-06, the owner: "the
 * website doesn't show the logo on the web ... and the header beneath the
 * clickable link — could we have a different text there that reflects the
 * homepage?").
 *
 * PURE, taking the site's origin, so the three route files (`app/robots.ts`,
 * `app/sitemap.ts`, the home page's JSON-LD) only resolve the origin and hand
 * it over.
 */

/**
 * The home page's JSON-LD: a WebSite (the site name a result shows) and an
 * Organization (the logo). The logo is the 512px icon the PWA manifest already
 * serves — square, and well over the 112px floor search engines ask for.
 */
export function homeStructuredData(site: string) {
  const url = `${site}/`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: SITE_NAME, alternateName: isPlayllu() ? "Hraj Fotbal" : "HrajFotbal", url },
      { "@type": "Organization", name: SITE_NAME, url, logo: `${site}${isPlayllu() ? "/playllu/app-512.png" : "/icons/icon-512.png"}` },
    ],
  };
}

/**
 * THE ONLY PAGES A SEARCH RESULT MAY LIST (2026-12-01, the owner: "I want there
 * to be the main site, under which will be Přihlášení, Nadcházející zápasy and
 * Game Pass. Not the rest.").
 *
 * Google picks a result's sub-links itself and offers no way to choose them; the
 * one dependable lever is leaving it nothing else to pick. So EVERY page is
 * noindex by default (`app/layout.tsx` sets `NOT_INDEXED`) and these four opt
 * back in with `searchListing()`. The round before did the opposite: it marked
 * Kontakt and Obchodní podmínky noindex one by one, and the game pages, which
 * nobody named, kept showing up as "SC Koráb — Středa 2. prosince 20:00".
 * A page added tomorrow stays out of the results unless it is added here.
 */
export const INDEXED_PATHS = ["/", "/games", "/login", "/pass"] as const;
export type IndexedPath = (typeof INDEXED_PATHS)[number];

/** Every page's default: kept out of the results, its links still followed. */
export const NOT_INDEXED: Metadata["robots"] = { index: false, follow: true };

/**
 * What one of the four indexed pages adds to its metadata. The canonical folds
 * `/football/games`, `/login?game=…` and the other spellings into one address,
 * resolved against the root layout's `metadataBase`.
 */
export function searchListing(path: IndexedPath): Pick<Metadata, "robots" | "alternates"> {
  return { robots: { index: true, follow: true }, alternates: { canonical: path } };
}

/**
 * robots.txt. Before this, `/robots.txt` answered with the site's HTML page
 * and a 200 — the soft 404 CLAUDE.md describes — which a crawler reads as an
 * unparseable file.
 *
 * `/account` and `/my-games` are NOT disallowed, though no crawler should see
 * them: the tab bar links both from every page, and a crawler that may not
 * fetch a page can never read its noindex, so it may still list the bare
 * address. Let in, they say noindex themselves.
 */
export function robotsFor(site: string): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api", "/payment"],
    },
    sitemap: `${site}/sitemap.xml`,
  };
}

/** The sitemap: exactly the indexed pages, and nothing a crawler would then find noindex. */
export function sitemapFor(site: string, playlluPaths: readonly string[] = []): MetadataRoute.Sitemap {
  const listed: MetadataRoute.Sitemap = INDEXED_PATHS.map((path) => ({
    url: path === "/" ? `${site}/` : `${site}${path}`,
    changeFrequency: path === "/" || path === "/games" ? "daily" : "monthly",
    priority: path === "/" ? 1 : path === "/games" ? 0.9 : 0.5,
  }));
  return [...listed, ...playlluPaths.map((path) => ({ url: `${site}${path}`, changeFrequency: "weekly" as const, priority: 0.7 }))];
}

/** The same listing for Playllu's own pages, whose addresses Hraj Fotbal does not have. */
export function playlluListing(path: string): Pick<Metadata, "robots" | "alternates"> {
  return { robots: { index: true, follow: true }, alternates: { canonical: path } };
}
