import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/brand";
import { farFutureMorningDisallows } from "@/lib/morning-index";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/card", "/enter", "/book", ...farFutureMorningDisallows()],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
