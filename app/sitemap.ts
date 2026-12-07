import type { MetadataRoute } from "next";
import { WATER_PAGES } from "@/lib/water-pages";
import { SITE_URL } from "@/lib/brand";
import { contentLastMod } from "@/lib/archive-paths";
import { sitemapLetterWeeks } from "@/lib/letter-issues";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = SITE_URL;

  // Core pages only. Dated mornings and query URLs are not listed.
  // Undated pages have no per-entry content date, so they carry no lastmod.
  const staticPages: MetadataRoute.Sitemap = ["", "/calendar", "/compare", "/map"].map((path) => ({
    url: `${origin}${path || "/"}`,
    changeFrequency: path === "" ? "hourly" : "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  const landings: MetadataRoute.Sitemap = WATER_PAGES.map((page) => ({
    url: `${origin}${page.path}`,
    changeFrequency: "hourly" as const,
    priority: 0.8,
  }));

  const letters = sitemapLetterWeeks();
  const letterPages: MetadataRoute.Sitemap = letters.map((saturday, i) => ({
    url: `${origin}/newsletter/${saturday}`,
    lastModified: contentLastMod(saturday),
    changeFrequency: "weekly" as const,
    priority: i === letters.length - 1 ? 0.7 : 0.4,
  }));

  return [...staticPages, ...landings, ...letterPages];
}
