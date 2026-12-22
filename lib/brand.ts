/**
 * WHICH SITE THIS DEPLOYMENT IS.
 *
 * Hraj Fotbal is becoming Playllu on the same code and the same database. Until
 * the founders switch over, the same commit has to be able to be either: the
 * live site stays exactly as it is, and a preview shows the new one. One
 * variable decides, read at build time:
 *
 *   NEXT_PUBLIC_SITE_BRAND=playllu   the Playllu site
 *   (unset, or anything else)        Hraj Fotbal, unchanged
 *
 * Deleted once playllu.com has been stable: then there is only one answer.
 */
export function isPlayllu(value: string | undefined = process.env.NEXT_PUBLIC_SITE_BRAND): boolean {
  return value === "playllu";
}

/** The name a tab, a home-screen icon and a search result show. */
export const SITE_NAME = isPlayllu() ? "Playllu" : "Hraj Fotbal";
