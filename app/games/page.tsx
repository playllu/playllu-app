import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GamesView } from "@/components/game/GamesView";
import { isPlayllu } from "@/lib/brand";
import { currentCity } from "@/lib/cities/server";
import { withQuery } from "@/lib/cities/links";
import { getStrings } from "@/lib/i18n/server";
import { searchListing } from "@/lib/seo/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getStrings();
  return {
    title: t.games.listTitle,
    description: t.meta.gamesDescription,
    ...searchListing("/games"),
  };
}

// Capacity changes as people book, so the list is rendered per request rather
// than statically cached — a cached spots-left count is a wrong one.
export const dynamic = "force-dynamic";

/**
 * Hraj Fotbal: the games list. Playllu: a signpost. Every link in the app, the
 * installed icon and years of shared messages point at `/games`, so it stays an
 * address that works and opens the reader's own city, or the choice of one.
 */
export default async function GamesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = searchParams ? await searchParams : {};
  if (isPlayllu()) {
    const city = await currentCity();
    redirect(city ? withQuery(`/${city.slug}`, query) : `${withQuery("/cities", query)}#cities`);
  }
  return <GamesView query={query} />;
}
