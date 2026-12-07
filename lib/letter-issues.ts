import { addDaysYmd, isPastYmd, isYmd, mostRecentSaturday, ymdInZone } from "@/lib/time";

/**
 * First public Field Letter. The week route shipped 2026-08-24; that
 * Monday's issue is the Saturday of August 17–23. 2026-08-15 was not
 * a published issue.
 */
export const FIRST_PUBLISHED_LETTER = "2026-08-22";

/** Civil weekday of a real YYYY-MM-DD. Invalid dates (Feb 31) are not a weekday. */
export function saturdayYmd(week: string) {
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
 * A Saturday from the first published Field Letter through today in
 * America/Chicago. This week's Saturday is included; proxy.ts still
 * redirects that URL to /newsletter. Junk, other weekdays, earlier dates,
 * and future dates are not issues.
 */
export function isRealLetterIssue(week: string, now = new Date()) {
  if (!saturdayYmd(week)) return false;
  if (week < FIRST_PUBLISHED_LETTER) return false;
  return week <= ymdInZone(now, "America/Chicago");
}

/**
 * Published Saturdays whose URL answers 200. The current Saturday is a real
 * issue, and proxy.ts redirects it to /newsletter, so it is not listed.
 */
export function sitemapLetterWeeks(now = new Date()): string[] {
  const today = ymdInZone(now, "America/Chicago");
  const current = mostRecentSaturday(now);
  const weeks: string[] = [];
  for (let week = FIRST_PUBLISHED_LETTER; week <= today; week = addDaysYmd(week, 7)) {
    if (!isRealLetterIssue(week, now)) continue;
    if (!isPastYmd(week, current)) continue;
    weeks.push(week);
  }
  return weeks;
}
