import type { Metadata } from "next";
import { LiveLetter } from "../live-letter";
import { resolveElectedCoasts } from "@/lib/coasts";
import { LETTER_SEO } from "@/lib/letter-copy";
import { readCoastsPref } from "@/lib/prefs";
import { pageMeta } from "@/lib/seo";

// Cookie and query editions. The HTML is per visitor and must not be stored
// at the edge. Gauge reads still share the five-minute letter cache.
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMeta({
  title: LETTER_SEO.title,
  description: LETTER_SEO.description,
  path: "/newsletter",
  imageAlt: LETTER_SEO.imageAlt,
  index: false,
});

export default async function PersonalizedNewsletterPage({
  searchParams,
}: {
  searchParams: Promise<{ coasts?: string; desks?: string }>;
}) {
  const q = await searchParams;
  const cookie = await readCoastsPref();
  const coasts = resolveElectedCoasts({
    coastsQuery: q.coasts,
    desksQuery: q.desks,
    cookie: cookie?.join(",") ?? null,
  });
  return <LiveLetter coasts={coasts} />;
}
