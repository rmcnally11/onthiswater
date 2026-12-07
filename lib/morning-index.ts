import { addDaysYmd, ymdInZone } from "@/lib/time";

/** Inclusive window around today in America/Chicago. Outside it, the dated morning is noindex. */
export const MORNING_INDEX_PAST_DAYS = 7;
export const MORNING_INDEX_FUTURE_DAYS = 14;

/** Last calendar year given its own far-future robots.txt rule. Later years stay noindex only. */
const FAR_FUTURE_MORNING_YEAR = 2100;

/**
 * Index a dated morning only inside the window. `follow` stays on so a
 * noindex page can still pass equity when Google crawls it.
 */
export function morningDateRobots(
  date: string,
  now = new Date(),
): { index: boolean; follow: true } {
  const today = ymdInZone(now, "America/Chicago");
  const start = addDaysYmd(today, -MORNING_INDEX_PAST_DAYS);
  const end = addDaysYmd(today, MORNING_INDEX_FUTURE_DAYS);
  return { index: date >= start && date <= end, follow: true };
}

/**
 * Google-style wildcards for morning dates in years entirely past the index
 * window. The year of today+14 is not listed: in late December that year
 * still holds indexable days, and a noindex date in it must be crawled.
 */
export function farFutureMorningDisallows(now = new Date()): string[] {
  const today = ymdInZone(now, "America/Chicago");
  const horizonYear = Number(addDaysYmd(today, MORNING_INDEX_FUTURE_DAYS).slice(0, 4));
  const rules: string[] = [];
  for (let year = horizonYear + 1; year <= FAR_FUTURE_MORNING_YEAR; year++) {
    rules.push(`/morning/*/${year}-`);
  }
  return rules;
}
