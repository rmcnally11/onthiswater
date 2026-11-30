import type { TheaterId } from "@/lib/types";
import { unstable_rethrow } from "next/navigation";
import { withFetchRevalidate } from "@/lib/external-fetch";
import { getNewsletter, letterWeekId, loadLetterTomorrows, withCoastWaters } from "@/lib/newsletter";
import { FieldLetterHeader, PrintSheet, RoomSaltWater } from "@/components/house-art";
import { JsonLd } from "@/components/json-ld";
import { LetterIssue } from "@/components/letter-issue";
import { LETTER_SEO } from "@/lib/letter-copy";
import { letterArticleJsonLd, letterPageTitle } from "@/lib/seo";

/**
 * All-coasts when `coasts` is null. The default page passes null and is cached.
 * `/newsletter/me` passes the cookie or query election and stays dynamic.
 * Gauge reads stay on the five-minute letter cache either way.
 */
export async function LiveLetter({ coasts }: { coasts: TheaterId[] | null }) {
  const jsonLd = (
    <JsonLd
      data={letterArticleJsonLd({
        headline: letterPageTitle(LETTER_SEO.title),
        description: LETTER_SEO.description,
        path: "/newsletter",
        datePublished: letterWeekId(),
      })}
    />
  );

  let issue;
  let tomorrows: Awaited<ReturnType<typeof loadLetterTomorrows>> | null = null;
  let error: string | null = null;
  try {
    const loaded = await withFetchRevalidate(300, async () => {
      const next = await withCoastWaters(await getNewsletter(), coasts, { chainTomorrows: true });
      return { issue: next, tomorrows: await loadLetterTomorrows(next) };
    });
    issue = loaded.issue;
    tomorrows = loaded.tomorrows;
  } catch (e) {
    unstable_rethrow(e);
    error = e instanceof Error ? e.message : "The letter did not set.";
  }

  if (error || !issue || !tomorrows) {
    return (
      <div className="space-y-6">
        {jsonLd}
        <PrintSheet />
        <FieldLetterHeader priority />
        <div className="rounded-2xl border border-rose-400/40 bg-rose-50 p-6 text-rose-900">
          <p className="font-heading text-xl">The letter did not set.</p>
          <p className="mt-2 text-sm opacity-80">{error}</p>
        </div>
        <RoomSaltWater />
      </div>
    );
  }

  return (
    <>
      {jsonLd}
      <LetterIssue issue={issue} coasts={coasts} tomorrows={tomorrows} />
    </>
  );
}
