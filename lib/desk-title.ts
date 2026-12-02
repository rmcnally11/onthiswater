import type { TheaterId } from "@/lib/types";

/** Region a searcher types. THEATER_META shorts are the long coast names ("Texas", "P. Rico"). */
const REGION: Record<TheaterId, string> = {
  texas: "TX",
  louisiana: "LA",
  florida: "FL",
  bahamas: "Bahamas",
  mexico: "Mexico",
  "puerto-rico": "Puerto Rico",
  seychelles: "Seychelles",
  "north-carolina": "NC",
  "south-carolina": "SC",
  azores: "Azores",
};

/** Layout `title.template` suffix. The metadata title does not include it. */
export const DESK_TITLE_SUFFIX = " — On This Water";
const LIMIT = 65;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

export function deskRegionLabel(theater: TheaterId) {
  return REGION[theater];
}

function fits(title: string) {
  return title.length + DESK_TITLE_SUFFIX.length <= LIMIT;
}

function dateForms(when: string) {
  const parsed = /^[A-Za-z]+, ([A-Za-z]+) (\d{1,2})$/.exec(when);
  if (!parsed) return [when];
  const month = parsed[1];
  const day = String(Number(parsed[2]));
  const index = MONTHS.indexOf(month as (typeof MONTHS)[number]);
  const abbr = month.slice(0, 3);
  const numeric = index >= 0 ? `${index + 1}/${day}` : `${abbr}${day}`;
  return [when, `${month} ${day}`, `${abbr} ${day}`, numeric];
}

/** `<name>, <region> tide & wind forecast`, or `— <when>`. Over 65, drop ` forecast`, then ` & wind`, then shorten the date. */
export function deskTitle(area: { name: string; theater: TheaterId }, when?: string) {
  const place = `${area.name}, ${REGION[area.theater]}`;
  const dates: Array<string | null> = when ? dateForms(when) : [null];
  for (const date of dates) {
    const withWind = date ? `${place} tide & wind — ${date}` : `${place} tide & wind forecast`;
    if (fits(withWind)) return withWind;
    if (!date) {
      const noForecast = `${place} tide & wind`;
      if (fits(noForecast)) return noForecast;
    }
    const tide = date ? `${place} tide — ${date}` : `${place} tide`;
    if (fits(tide)) return tide;
  }
  const last = dates[dates.length - 1];
  return last ? `${place} tide — ${last}` : `${place} tide`;
}
