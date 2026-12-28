/**
 * One window for `/water/[id]`: the ISR document and every gauge fetch that
 * fills it. Five minutes matches the Galveston FAQ ("About every five minutes")
 * and the window the route already used. Next.js requires `export const
 * revalidate` to be a numeric literal, so the page repeats `300` and tests
 * lock that literal to this constant.
 */
export const WATER_PAGE_REVALIDATE_S = 300;

const AS_OF_ZONE = "America/Chicago";

/** Snapshot build time in Chicago, not the request clock. */
export function waterAsOfLine(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: AS_OF_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(at);
  return `As of ${clock} CT`;
}
