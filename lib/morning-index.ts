import { addDaysYmd, ymdInZone } from "@/lib/time";

/** Inclusive window around today in America/Chicago. Outside it, the dated morning is noindex. */
export const MORNING_INDEX_PAST_DAYS = 7;
export const MORNING_INDEX_FUTURE_DAYS = 14;

/**
 * Index a dated morning only inside the window. `follow` stays on so a
 * noindex page can still pass equity when Google crawls it.
 * robots.txt does not disallow these paths. That file is static, so a year
 * rule would go stale and block the next January's in-window days.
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
