import type { MetadataRoute } from "next";
import { AREAS } from "@/lib/data/areas";
import { COAST_HUBS } from "@/lib/coast-hubs";
import { WATER_PAGES } from "@/lib/water-pages";
import { SITE_URL } from "@/lib/brand";
import { contentLastMod } from "@/lib/archive-paths";
import { sitemapLetterWeeks } from "@/lib/letter-issues";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = SITE_URL;

  // Dated /morning/[area]/[date] paths and query URLs are omitted.
  // Undated pages have no per-entry content date, so they carry no lastmod.
  const staticPages: MetadataRoute.Sitemap = [
    "",
    "/calendar",
    "/join",
    "/method",
    "/species",
    "/fundamentals",
    "/newsletter",
    "/compare",
    "/map",
  ].map((path) => ({
    url: `${origin}${path || "/"}`,
    changeFrequency: path === "" ? "hourly" : "weekly",
    priority: path === "" ? 1 : 0.6,
  }));

  const coasts: MetadataRoute.Sitemap = COAST_HUBS.map((hub) => ({
    url: `${origin}/${hub.slug}`,
    changeFrequency: "daily" as const,
    priority: hub.slug === "texas" || hub.slug === "keys" ? 0.9 : 0.8,
  }));

  const landings: MetadataRoute.Sitemap = WATER_PAGES.map((page) => ({
    url: `${origin}${page.path}`,
    changeFrequency: "hourly" as const,
    priority: 0.8,
  }));

  const desks: MetadataRoute.Sitemap = AREAS.map((area) => ({
    url: `${origin}/morning/${area.id}`,
    changeFrequency: "hourly" as const,
    priority: 0.85,
  }));

  const letters = sitemapLetterWeeks();
  const letterPages: MetadataRoute.Sitemap = letters.map((saturday, i) => ({
    url: `${origin}/newsletter/${saturday}`,
    lastModified: contentLastMod(saturday),
    changeFrequency: "weekly" as const,
    priority: i === letters.length - 1 ? 0.7 : 0.4,
  }));

  return [...staticPages, ...coasts, ...landings, ...desks, ...letterPages];
}
