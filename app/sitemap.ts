import type { MetadataRoute } from "next";
import { BLOG_POSTS } from "@/lib/blog/posts";
import { isPlayllu } from "@/lib/brand";
import { listCities } from "@/lib/cities/server";
import { sitemapFor } from "@/lib/seo/site";
import { siteUrl } from "@/lib/site";

/** `/sitemap.xml` — see `lib/seo/site.ts`. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapFor(await siteUrl(), isPlayllu() ? await playlluPaths() : []);
}

async function playlluPaths(): Promise<string[]> {
  const cities = (await listCities()).filter((city) => city.status === "live");
  return [...cities.map((city) => `/${city.slug}`), "/blog", ...BLOG_POSTS.map((post) => `/blog/${post.slug}`)];
}
