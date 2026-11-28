import { unstable_cache } from "next/cache";
import { get, put } from "@vercel/blob";
import { headers } from "next/headers";
import { after } from "next/server";
import type { Briefing, TheaterId } from "@/lib/types";
import { getBriefing } from "@/lib/briefing";
import { COAST_DEADLINE_MS, withDeadline } from "@/lib/deadline";
import { addDaysYmd, clockParts, isYmd, mostRecentSaturday, ymdInZone } from "@/lib/time";
import { SPECIES } from "@/lib/data/species";
import {
  MONTH_NAMES,
  MONTH_THEATER,
  closuresForCoasts,
  closuresThisMonth,
  peaksThisMonth,
  theaterLabel,
  type ClosureNote,
} from "@/lib/data/fundamentals";
import { AREAS, getArea } from "@/lib/data/areas";
import { DESKS } from "@/lib/desks";
import { isAllCoasts } from "@/lib/coasts";
import { publishLetter } from "@/lib/letter-copy";

export { DESKS };

export function fieldLetterMonth(month: number) {
  return LETTERS[month] ?? "";
}

const LETTERS: Record<number, string> = {
  1: "January is a gut month. Texas fish slide to holes and granite; a norther is a plan, not a cancellation. The Keys get the front that was yesterday’s Texas story, then a bluebird day that makes bones look easy. Andros winter is the single-bone season — fewer fish, bigger shoulders, longer leaders. Dress for the wind. Midday sun is legal. The gauges below are this week’s weather, not a promise.",
  2: "February still owes you a coat. Sheep and drum own the Texas rocks. Reds start to show on warm mud in the afternoon if you are patient. Keys permit are a maybe that becomes a fish when the front misses you. Bahamas is the last honest month of winter singles. Fly if the morning is glass. The spoon is what you came for when it is not.",
  3: "March is the coast waking up. Texas reds and trout both peak, water finally in the window, wind still the tax. Islamorada starts talking permit like it means it. Andros mixes winter singles with the first schools. This is the week people should have booked in November. The letter is late on purpose — go look at the desks.",
  4: "April is why the rest of the year exists. Texas grass fills in. Keys tarpon show in the harbor and on the oceanside. Bahamas looks like the photograph. Fly when the day allows it. Carry the spinning rod because April wind has a sense of humor. The week below is wind, sky, and the water.",
  5: "May is still prime if you beat the heat. Texas first light, then deeper. Keys tarpon peak and the afternoon storm rewrites the flat. Andros west-side permit turn on. This is the grand-slam calendar month if you can stand the glare and the logistics. Jacks will find you. They do not own the headline.",
  6: "June is when the coast tells the truth about heat. Texas trout leave the flat at midday. SE Florida snook typically close for the spawn — catch-and-release is still fishing. Bahamas goes to summer schools of 3-pound bones. Early is not a vibe. It is the method.",
  7: "July is a bathtub with a tide table. Night and first-light reds on the Texas coast. Keys snook still closed; a shower can switch a Key West flat on once it clears. Andros is a heat-management problem as much as a fish problem. If the afternoon looks kind, believe the water temperature. Heat still owns the middle of the day.",
  8: "August is the short-day version of July, which is to say: still hot, still honest. Texas reds work the first moving water; trout stay deep. Keys bones at first light, thunder by two. Andros summer schools and west-side permit if it lays down. Flounder are a September story — do not force them. Fly in the morning. Shade at noon. The desks below are this week, live.",
  9: "September is the exhale. Texas reds peak again, trout come back up, jetty bulls start to show. Snook typically reopen on the SE calendar — verify FWC the morning you keep one. Bahamas still has bones and permit. The water loses a few degrees and the coast remembers why you live here.",
  10: "October is the best month many years. Texas reds, trout, and the flounder run to the Gulf — nights at the passes, measure every flatfish, the closure is coming. Keys backcountry gets its color back. Andros permit taper and bones start to look like winter. Book the day that has wind you can actually stand on.",
  11: "November has a rule: Texas flounder are closed the entire month. Do not keep one. Reds still peak. Drum arrive with the first real front. Keys bones like the cooler water. Andros winter singles begin, which is why people book this week in March. Long leaders. Soft landings. Fewer boats.",
  12: "December is granite and guts on the Texas coast. Flounder stay closed through the 14th. Drum and sheep take the jetties. A Christmas cold snap is a plan. Keys bones if the front missed you; sailfish live on the edge, not in this letter. Andros is peak winter bonefishing. You came for the grey ghost. The rest is noise.",
};

export type DeskIssue = {
  theater: TheaterId;
  areaId: string;
  desk: string;
  kicker: string;
  briefing: Briefing | null;
  error: string | null;
  seasonal: string;
};

export type NewsletterIssue = {
  weekId: string;
  weekLabel: string;
  weekNumber: number;
  year: number;
  month: number;
  monthName: string;
  rangeLabel: string;
  letter: string;
  desks: DeskIssue[];
  peaks: { name: string; theaters: string; why: string }[];
  closures: ClosureNote[];
  generatedAt: string;
  frozen: boolean;
};

function mondayOffset(weekday: string) {
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const dow = map[weekday] ?? 1;
  return dow === 0 ? -6 : 1 - dow;
}

function isoWeek(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function letterWeekId(now = new Date(), timeZone = "America/Chicago") {
  return mostRecentSaturday(now, timeZone);
}

export function recentLetterWeeks(now = new Date(), count = 8) {
  const current = letterWeekId(now);
  return Array.from({ length: count }, (_, i) => addDaysYmd(current, -7 * i));
}

export function weekWindow(now = new Date(), timeZone = "America/Chicago") {
  const parts = clockParts(now, timeZone);
  const monday = new Date(now.getTime() + mondayOffset(parts.weekday) * 86400000);
  const sunday = new Date(monday.getTime() + 6 * 86400000);
  const start = clockParts(monday, timeZone);
  const end = clockParts(sunday, timeZone);
  const startLabel = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "long",
    day: "numeric",
  }).format(monday);
  const endLabel = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(sunday);
  return {
    month: start.month,
    year: start.year,
    weekNumber: isoWeek(monday),
    rangeLabel: `${startLabel} – ${endLabel}`,
    weekLabel: `Week of ${startLabel}`,
  };
}

async function computeNewsletter(weekId: string): Promise<NewsletterIssue> {
  const now = isYmd(weekId) ? new Date(`${weekId}T16:00:00Z`) : new Date();
  const week = weekWindow(now);
  const settled = await Promise.allSettled(
    DESKS.map((desk) => withDeadline(getBriefing(desk.areaId), COAST_DEADLINE_MS, desk.areaId)),
  );

  const desks: DeskIssue[] = DESKS.map((meta, i) => {
    const result = settled[i];
    if (result.status === "fulfilled") {
      return {
        theater: meta.theater,
        areaId: meta.areaId,
        desk: meta.desk,
        kicker: meta.kicker,
        briefing: result.value,
        error: null,
        seasonal: MONTH_THEATER[week.month][meta.theater],
      };
    }
    const reason = result.reason;
    return {
      theater: meta.theater,
      areaId: meta.areaId,
      desk: meta.desk,
      kicker: meta.kicker,
      briefing: null,
      error: reason instanceof Error ? reason.message : "The gauge did not answer.",
      seasonal: MONTH_THEATER[week.month][meta.theater],
    };
  });

  const peaks = peaksThisMonth(week.month).map((s) => ({
    name: s.commonName,
    theaters: s.theaters.map(theaterLabel).join(" · "),
    why: s.why,
  }));

  return publishLetter({
    weekId,
    weekLabel: week.weekLabel,
    weekNumber: week.weekNumber,
    year: week.year,
    month: week.month,
    monthName: MONTH_NAMES[week.month - 1],
    rangeLabel: week.rangeLabel,
    letter: LETTERS[week.month],
    desks,
    peaks,
    closures: closuresThisMonth(week.month, now),
    generatedAt: new Date().toISOString(),
    frozen: weekId !== letterWeekId(),
  });
}

// Live gauges are filled in below. Do not background-revalidate this cache:
// Next waits for that refetch before the response can finish, and a stale
// letter used to rebuild every coast with no deadline.
const cachedNewsletter = unstable_cache(computeNewsletter, ["field-letter-v4"], {
  revalidate: false,
});

export async function getNewsletter(weekRaw?: string | null): Promise<NewsletterIssue> {
  const weekId = isYmd(weekRaw) ? weekRaw : letterWeekId();
  return cachedNewsletter(weekId);
}

let loadDeskBriefing: typeof getBriefing = getBriefing;

/** Tests replace the gauge read. Production uses `getBriefing`. */
export function setLetterBriefingForTests(loader: typeof getBriefing | null) {
  loadDeskBriefing = loader ?? getBriefing;
}

/** Refresh once a stored gauge is this old. The hard cap is 10 minutes. */
export const LETTER_GAUGE_REFRESH_MS = 5 * 60 * 1000;

/** Today's letter date in the water's own zone, so the key rolls at local midnight. */
export function letterGaugeDate(areaId: string, dateRaw?: string | null, now = new Date()) {
  if (dateRaw) return dateRaw;
  return ymdInZone(now, getArea(areaId).timezone);
}

const LETTER_GAUGE_BLOB = "letter-gauge/v5.json";
const LETTER_GAUGE_MAX_AGE_MS = 10 * 60 * 1000;

type GaugeBundle = { storedAt: number; briefings: Record<string, Briefing> };

function letterGaugeKey(areaId: string, activity: string, date: string) {
  return `${areaId}:${activity}:${date}`;
}

const servedAt = new Map<string, number>();
let bundleRead: { at: number; promise: Promise<GaugeBundle | null> } | null = null;
let refreshKick: Promise<void> | null = null;
let filling: Promise<void> | null = null;

export function letterGaugeServedAt(areaId: string, date: string) {
  return servedAt.get(`${areaId}:${date}`);
}

function bundleIsCurrent(bundle: GaugeBundle, now: Date) {
  return DESKS.every((desk) => {
    const today = letterGaugeDate(desk.areaId, null, now);
    return Boolean(bundle.briefings[letterGaugeKey(desk.areaId, "all", today)]);
  });
}

async function readBundle(): Promise<GaugeBundle | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const result = await get(LETTER_GAUGE_BLOB, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const parsed: unknown = JSON.parse(await new Response(result.stream).text());
    if (!parsed || typeof parsed !== "object") return null;
    const bundle = parsed as GaugeBundle;
    if (typeof bundle.storedAt !== "number" || !bundle.briefings) return null;
    return bundle;
  } catch {
    return null;
  }
}

function loadBundle() {
  if (bundleRead && Date.now() - bundleRead.at < 1500) return bundleRead.promise;
  const promise = readBundle();
  bundleRead = { at: Date.now(), promise };
  return promise;
}

async function writeBundle(bundle: GaugeBundle) {
  await put(LETTER_GAUGE_BLOB, JSON.stringify(bundle), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
  bundleRead = { at: Date.now(), promise: Promise.resolve(bundle) };
}

/** Rebuild on its own invocation. The page reads the blob and does not join this work. */
export async function refreshLetterGauges(now = new Date()) {
  const briefings: Record<string, Briefing> = {};
  const specs = DESKS.flatMap((desk) => {
    const today = letterGaugeDate(desk.areaId, null, now);
    return [
      { areaId: desk.areaId, date: today },
      { areaId: desk.areaId, date: addDaysYmd(today, 1) },
    ];
  });
  try {
    await Promise.all(
      specs.map(async (spec) => {
        briefings[letterGaugeKey(spec.areaId, "all", spec.date)] = await getBriefing(spec.areaId, "all", spec.date, {
          isolated: true,
        });
      }),
    );
    await writeBundle({ storedAt: now.getTime(), briefings });
  } catch (error) {
    const message = error instanceof Error ? error.message : "refresh failed";
    console.error(`letter gauge refresh failed: ${message}`);
    throw error;
  }
}

function scheduleLetterGaugeRefresh() {
  if (refreshKick) return;
  refreshKick = Promise.resolve();
  // Captured during render. Reading headers inside after() does not see the request.
  const context = headers().then((headerList) => ({
    host: headerList.get("x-forwarded-host") ?? headerList.get("host"),
    proto: headerList.get("x-forwarded-proto") ?? "https",
    cookie: headerList.get("cookie") ?? "",
    secret: process.env.CRON_SECRET?.trim() ?? "",
  }));
  try {
    after(() => {
      // The rebuild runs on its own invocation. This call only waits for the
      // route to accept the work, not for getBriefing.
      refreshKick = context
        .then(async (ctx) => {
          if (!ctx.host) return;
          await fetch(`${ctx.proto}://${ctx.host}/api/letter-gauge`, {
            method: "POST",
            headers: {
              cookie: ctx.cookie,
              ...(ctx.secret ? { authorization: `Bearer ${ctx.secret}` } : {}),
            },
            signal: AbortSignal.timeout(1500),
          });
        })
        .catch(() => undefined)
        .finally(() => {
          refreshKick = null;
        });
      return refreshKick;
    });
  } catch {
    refreshKick = null;
  }
}

async function currentBundle(now = new Date()) {
  const existing = await loadBundle();
  const age = existing ? Date.now() - existing.storedAt : Infinity;
  if (existing && age < LETTER_GAUGE_MAX_AGE_MS && bundleIsCurrent(existing, now)) {
    if (age >= LETTER_GAUGE_REFRESH_MS) scheduleLetterGaugeRefresh();
    return existing;
  }
  if (!filling) {
    filling = refreshLetterGauges(now).finally(() => {
      filling = null;
    });
  }
  await filling;
  return loadBundle();
}

async function sharedGauge(areaId: string, activity: string, date: string) {
  if (loadDeskBriefing !== getBriefing) {
    return date ? loadDeskBriefing(areaId, activity, date) : loadDeskBriefing(areaId);
  }
  const ymd = letterGaugeDate(areaId, date || null);
  const bundle = await currentBundle();
  const briefing = bundle?.briefings[letterGaugeKey(areaId, activity || "all", ymd)];
  if (!briefing || !bundle) {
    return getBriefing(areaId, activity || "all", ymd, { isolated: true });
  }
  servedAt.set(`${areaId}:${ymd}`, bundle.storedAt);
  return briefing;
}

type LetterGaugeOptions = {
  /** Start each desk's tomorrow gauge when that desk's briefing resolves. */
  chainTomorrows?: boolean;
};

/**
 * Tomorrow reads started during the briefing round. The key is the issue object
 * `loadLetterTomorrows` is given, so a later await joins work already in flight.
 */
const chainedTomorrows = new WeakMap<NewsletterIssue, Map<string, Promise<Briefing | null>>>();

function readTomorrow(areaId: string, briefing: Briefing, share: boolean) {
  const ymd = addDaysYmd(briefing.forDate, 1);
  const pending = share ? sharedGauge(areaId, "all", ymd) : loadDeskBriefing(areaId, "all", ymd);
  return withDeadline(pending, COAST_DEADLINE_MS, areaId).catch(() => null);
}

function armTomorrow(
  chain: Map<string, Promise<Briefing | null>> | null,
  areaId: string,
  pending: Promise<Briefing>,
  share: boolean,
) {
  if (chain) {
    chain.set(
      areaId,
      pending.then(
        (value) => readTomorrow(areaId, value, share),
        () => null,
      ),
    );
  }
  return pending;
}

function rememberTomorrows(issue: NewsletterIssue, slots: Map<string, Promise<Briefing | null>>) {
  if (slots.size > 0) chainedTomorrows.set(issue, slots);
}

/** This week’s desks use the same live briefings as Today. Frozen Saturday issues stay the snapshot. */
export async function hydrateLetterDesks(
  issue: NewsletterIssue,
  options?: LetterGaugeOptions,
): Promise<NewsletterIssue> {
  if (issue.frozen) return issue;
  const chain = options?.chainTomorrows ? new Map<string, Promise<Briefing | null>>() : null;
  const share = chain != null;
  const settled = await Promise.allSettled(
    issue.desks.map((desk) =>
      armTomorrow(
        chain,
        desk.areaId,
        withDeadline(
          share ? sharedGauge(desk.areaId, "all", "") : loadDeskBriefing(desk.areaId),
          COAST_DEADLINE_MS,
          desk.areaId,
        ),
        share,
      ),
    ),
  );
  const desks = issue.desks.map((desk, i) => {
    const result = settled[i];
    if (result.status === "fulfilled") {
      return { ...desk, briefing: result.value, error: null };
    }
    const reason = result.reason;
    return {
      ...desk,
      briefing: null,
      error: reason instanceof Error ? reason.message : "The gauge did not answer.",
    };
  });
  const next = { ...issue, generatedAt: new Date().toISOString(), desks };
  if (chain) rememberTomorrows(next, chain);
  return next;
}

function deskMetaForArea(areaId: string) {
  const letter = DESKS.find((d) => d.areaId === areaId);
  const area = AREAS.find((a) => a.id === areaId);
  if (letter) return { desk: letter.desk, kicker: letter.kicker };
  return {
    desk: `${theaterLabel(area?.theater ?? "texas")} water`,
    kicker: (area?.summary.split(".")[0] ?? area?.name ?? areaId).trim(),
  };
}

/**
 * Saturday copy for a welcome, with live gauges for these desks only.
 * The newsletter and the Saturday cron keep getNewsletter, which still covers every desk.
 */
export async function letterForDesks(areaIds: string[]): Promise<NewsletterIssue> {
  const ids = [...new Set(areaIds.filter((id) => AREAS.some((area) => area.id === id)))];
  const now = new Date();
  const week = weekWindow(now);
  const settled = await Promise.allSettled(
    ids.map((id) => withDeadline(getBriefing(id), COAST_DEADLINE_MS, id)),
  );
  const desks: DeskIssue[] = ids.map((id, i) => {
    const area = AREAS.find((candidate) => candidate.id === id)!;
    const meta = deskMetaForArea(id);
    const result = settled[i];
    const base = {
      theater: area.theater,
      areaId: id,
      desk: meta.desk,
      kicker: meta.kicker,
      seasonal: MONTH_THEATER[week.month][area.theater],
    };
    if (result?.status === "fulfilled") return { ...base, briefing: result.value, error: null };
    const reason = result?.status === "rejected" ? result.reason : null;
    return {
      ...base,
      briefing: null,
      error: reason instanceof Error ? reason.message : "The gauge did not answer.",
    };
  });

  return publishLetter({
    weekId: letterWeekId(now),
    weekLabel: week.weekLabel,
    weekNumber: week.weekNumber,
    year: week.year,
    month: week.month,
    monthName: MONTH_NAMES[week.month - 1],
    rangeLabel: week.rangeLabel,
    letter: LETTERS[week.month] ?? "",
    desks,
    peaks: peaksThisMonth(week.month).map((s) => ({
      name: s.commonName,
      theaters: s.theaters.map(theaterLabel).join(" · "),
      why: s.why,
    })),
    closures: closuresThisMonth(week.month, now),
    generatedAt: now.toISOString(),
    frozen: false,
  });
}

export function filterNewsletter(issue: NewsletterIssue, coasts: TheaterId[] | null): NewsletterIssue {
  if (isAllCoasts(coasts) || !coasts) return issue;
  const desks = issue.desks.filter((d) => coasts.includes(d.theater));
  const letter = coasts
    .map((t) => MONTH_THEATER[issue.month][t])
    .filter(Boolean)
    .join(" ");
  const peaks = peaksThisMonth(issue.month)
    .filter((s) => s.theaters.some((t) => coasts.includes(t)))
    .map((s) => ({
      name: s.commonName,
      theaters: s.theaters.filter((t) => coasts.includes(t)).map(theaterLabel).join(" · "),
      why: s.why,
    }));
  return publishLetter({
    ...issue,
    letter: letter || issue.letter,
    desks,
    peaks,
    closures: closuresForCoasts(issue.month, coasts),
  });
}

/** Coast chip: every micro-area on those theaters. All coasts stays the letter desks. */
export async function withCoastWaters(
  issue: NewsletterIssue,
  coasts: TheaterId[] | null,
  options?: LetterGaugeOptions,
): Promise<NewsletterIssue> {
  const filtered = await hydrateLetterDesks(filterNewsletter(issue, coasts), options);
  if (isAllCoasts(coasts) || !coasts?.length) return filtered;

  const waters = AREAS.filter((a) => coasts.includes(a.theater));
  const have = new Map(filtered.desks.map((d) => [d.areaId, d]));
  const missing = waters.filter((a) => !have.has(a.id));
  const dateRaw = filtered.frozen ? filtered.weekId : null;
  const extra = options?.chainTomorrows ? new Map<string, Promise<Briefing | null>>() : null;
  const share = extra != null;
  const settled = await Promise.allSettled(
    missing.map((a) =>
      armTomorrow(
        extra,
        a.id,
        withDeadline(
          share ? sharedGauge(a.id, "all", dateRaw ?? "") : loadDeskBriefing(a.id, "all", dateRaw),
          COAST_DEADLINE_MS,
          a.id,
        ),
        share,
      ),
    ),
  );

  const desks: DeskIssue[] = waters.map((area) => {
    const existing = have.get(area.id);
    if (existing) return existing;
    const i = missing.findIndex((a) => a.id === area.id);
    const result = settled[i];
    const meta = deskMetaForArea(area.id);
    if (result?.status === "fulfilled") {
      return {
        theater: area.theater,
        areaId: area.id,
        desk: meta.desk,
        kicker: meta.kicker,
        briefing: result.value,
        error: null,
        seasonal: MONTH_THEATER[filtered.month][area.theater],
      };
    }
    const reason = result?.status === "rejected" ? result.reason : null;
    return {
      theater: area.theater,
      areaId: area.id,
      desk: meta.desk,
      kicker: meta.kicker,
      briefing: null,
      error: reason instanceof Error ? reason.message : "The gauge did not answer.",
      seasonal: MONTH_THEATER[filtered.month][area.theater],
    };
  });

  const next = publishLetter({ ...filtered, desks });
  if (extra) {
    const slots = new Map(chainedTomorrows.get(filtered));
    extra.forEach((promise, id) => slots.set(id, promise));
    rememberTomorrows(next, slots);
  }
  return next;
}

export async function loadLetterTomorrows(issue: NewsletterIssue) {
  const chained = chainedTomorrows.get(issue);
  const pairs = await Promise.all(
    issue.desks.map(async (desk) => {
      const pending = chained?.get(desk.areaId);
      if (pending) return [desk.areaId, await pending] as const;
      if (!desk.briefing) return [desk.areaId, null] as const;
      const ymd = addDaysYmd(desk.briefing.forDate, 1);
      const next = await withDeadline(loadDeskBriefing(desk.areaId, "all", ymd), COAST_DEADLINE_MS, desk.areaId).catch(
        () => null,
      );
      return [desk.areaId, next] as const;
    }),
  );
  return Object.fromEntries(pairs) as Record<string, Briefing | null>;
}

export function incidentalNoise(month: number, coasts?: TheaterId[] | null) {
  return SPECIES.filter((s) => {
    if (s.role !== "incidental" || !s.peakMonths.includes(month)) return false;
    if (coasts && !isAllCoasts(coasts) && !s.theaters.some((t) => coasts.includes(t))) return false;
    return true;
  }).map((s) => s.commonName);
}
