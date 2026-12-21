import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { sitemapEntries } from "@/modules/seo/structured-data";
import { hasDatabase, sitemapPaintings } from "@/modules/services";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!hasDatabase()) return sitemapEntries(site.url, [], new Date());
  const result = await sitemapPaintings();
  if (!result.ok) throw new Error("The sitemap could not list paintings. Check the database connection.");
  return sitemapEntries(site.url, result.data, new Date());
}
