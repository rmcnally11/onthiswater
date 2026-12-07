import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { LetterIssue } from "@/components/letter-issue";
import { withFetchRevalidate, withHistoricalFetches } from "@/lib/external-fetch";
import { letterWeekMeta } from "@/lib/letter-copy";
import { getNewsletter, letterWeekId, loadLetterTomorrows, withCoastWaters } from "@/lib/newsletter";
import { indexableLetterArchives } from "@/lib/archive-paths";
import { letterArticleJsonLd, letterBreadcrumbJsonLd, pageMeta } from "@/lib/seo";
import { isPastYmd, isYmd, ymdInZone } from "@/lib/time";

// Dynamic segments otherwise render per request and send `private, no-store`.
// A passed Saturday is cached 30 days. This week's URL is redirected to /newsletter.
export const revalidate = 2592000;
export const fetchCache = "force-cache";
export const dynamic = "error";

function pastIssue(week: string) {
  return isYmd(week) && isPastYmd(week, letterWeekId());
}

/** Civil weekday of a real YYYY-MM-DD. Invalid dates (Feb 31) are not a weekday. */
function saturdayYmd(week: string) {
  if (!isYmd(week)) return false;
  const [year, month, day] = week.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    date.getUTCDay() === 6
  );
}

/**
 * First public Field Letter. The week route shipped 2026-08-24; that
 * Monday's issue is the Saturday of August 17–23. 2026-08-15 was not
 * a published issue.
 */
const FIRST_PUBLISHED_LETTER = "2026-08-22";

/**
 * A Saturday from the first published Field Letter through today in
 * America/Chicago. This week's Saturday is included; proxy.ts still
 * redirects that URL to /newsletter. The 11-week sitemap is a shorter
 * list and is not this check. Junk, other weekdays, earlier dates, and
 * future dates are not issues.
 */
function isRealLetterIssue(week: string) {
  if (!saturdayYmd(week)) return false;
  if (week < FIRST_PUBLISHED_LETTER) return false;
  return week <= ymdInZone(new Date(), "America/Chicago");
}

export function generateStaticParams() {
  return indexableLetterArchives().map((week) => ({ week }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ week: string }>;
}): Promise<Metadata> {
  const { week } = await params;
  if (!isRealLetterIssue(week)) notFound();
  const meta = letterWeekMeta(week);
  return pageMeta({
    title: meta.title,
    description: meta.description,
    path: `/newsletter/${week}`,
    imageAlt: meta.imageAlt,
  });
}

function WeekLetterJsonLd({ week }: { week: string }) {
  if (!isYmd(week)) return null;
  const meta = letterWeekMeta(week);
  const path = `/newsletter/${week}`;
  return (
    <>
      <JsonLd
        data={letterArticleJsonLd({
          // This route's document title is the week title. The root
          // "%s — On This Water" template is not applied on /newsletter/[week].
          headline: meta.title,
          description: meta.description,
          path,
          datePublished: week,
        })}
      />
      <JsonLd
        data={letterBreadcrumbJsonLd([
          { name: "On This Water", path: "/" },
          { name: "Saturday on your water", path: "/newsletter" },
          { name: meta.title, path },
        ])}
      />
    </>
  );
}

export default async function WeekLetterPage({
  params,
}: {
  params: Promise<{ week: string }>;
}) {
  const { week } = await params;
  if (!isRealLetterIssue(week)) notFound();
  const body = !pastIssue(week)
    ? await withFetchRevalidate(300, async () => {
      let issue;
      let error: string | null = null;
      try {
        issue = await withCoastWaters(await getNewsletter(isYmd(week) ? week : null), null);
      } catch (e) {
        error = e instanceof Error ? e.message : "The letter did not set.";
      }
      if (error || !issue) {
        return (
          <div className="rounded-2xl border border-rose-400/40 bg-rose-50 p-6 text-rose-900">
            <p className="font-heading text-xl">The letter did not set.</p>
            <p className="mt-2 text-sm opacity-80">{error}</p>
          </div>
        );
      }
      const tomorrows = await loadLetterTomorrows(issue);
      return <LetterIssue issue={issue} coasts={null} weekPath tomorrows={tomorrows} />;
    })
    : await withHistoricalFetches(async () => {
        const issue = { ...(await getNewsletter(week)), frozen: true as const };
        const tomorrows = await loadLetterTomorrows(issue);
        return <LetterIssue issue={issue} coasts={null} weekPath tomorrows={tomorrows} />;
      });

  return (
    <>
      <WeekLetterJsonLd week={week} />
      {body}
    </>
  );
}
