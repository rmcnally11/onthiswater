import { get, head } from "@vercel/blob";
import type { ActivityId, Briefing, CalendarDay } from "@/lib/types";
import { parseActivity } from "@/lib/activity";
import { getArea } from "@/lib/data/areas";
import { getYoloDay } from "@/lib/calendar";
import { loadConditions } from "@/lib/conditions";
import { buildBriefing } from "@/lib/engine";
import { loadOfficialLayers } from "@/lib/layers";
import { readOrCreate, snapshotKey, snapshotStore, type MorningSnapshot } from "@/lib/snapshot-store";
import { isYmd, parseHourStamp, snapshotHour, startOfDayInZone, ymdInZone } from "@/lib/time";

export { parseActivity };

export function parseBriefDate(raw?: string | null) {
  return isYmd(raw) ? raw : null;
}

/** A today brief with no wind must not be stored. The next read tries again. */
export class WindMiss extends Error {
  briefing: Briefing;
  constructor(briefing: Briefing) {
    super("Wind not in");
    this.name = "WindMiss";
    this.briefing = briefing;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function instantFor(dateYmd: string, hourKey: string, timeZone: string) {
  const hour = Number(hourKey);
  const start = startOfDayInZone(dateYmd, timeZone);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return start;
  return new Date(start.getTime() + hour * 3600000);
}

async function buildOnce(
  areaId: string,
  activity: ActivityId | "all",
  dateYmd: string,
  hourKey: string,
): Promise<Briefing> {
  const area = getArea(areaId);
  const at = instantFor(dateYmd, hourKey, area.timezone);
  const [conditions, official] = await Promise.all([
    loadConditions(area, at),
    loadOfficialLayers(area, { includeGnis: false, timeoutMs: 1600 }),
  ]);
  const built = buildBriefing(area, conditions, activity, at, {
    wrecks: official.wrecks,
    zones: official.zones,
    access: official.access,
  });
  return {
    ...built,
    generatedAt: new Date().toISOString(),
  };
}

async function computeBriefing(
  areaId: string,
  activity: ActivityId | "all",
  dateYmd: string,
  hourKey: string,
): Promise<Briefing> {
  let last: Briefing | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const built = await buildOnce(areaId, activity, dateYmd, hourKey);
    last = built;
    if (built.kind !== "today" || built.conditions.weather.windMph != null) return built;
    if (attempt < 2) await sleep(400 * (attempt + 1));
  }
  throw new WindMiss(last!);
}

const inflight = new Map<string, Promise<MorningSnapshot>>();

async function computeSnapshot(
  areaId: string,
  activity: ActivityId | "all",
  dateYmd: string,
  hourKey: string,
): Promise<MorningSnapshot> {
  const area = getArea(areaId);
  let briefing: Briefing;
  try {
    briefing = await computeBriefing(areaId, activity, dateYmd, hourKey);
  } catch (error) {
    if (error instanceof WindMiss) briefing = error.briefing;
    else throw error;
  }
  let yolo: CalendarDay | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      yolo = (await getYoloDay(area, activity)) ?? null;
      break;
    } catch {
      yolo = null;
      if (attempt === 0) await sleep(300);
    }
  }
  return { v: 1, briefing, yolo };
}

/** Hour the card and /api/tweets share. `hourRaw` is `<ymd>-<HH>` from `?h=`. */
export function resolveMorningHour(
  areaId?: string | null,
  activityRaw?: string | null,
  dateRaw?: string | null,
  hourRaw?: string | null,
  now = new Date(),
) {
  const area = getArea(areaId);
  const activity = parseActivity(activityRaw);
  const today = ymdInZone(now, area.timezone);
  const stamped = parseHourStamp(hourRaw);
  const dateYmd = stamped?.ymd ?? parseBriefDate(dateRaw) ?? today;
  const hourKey = stamped?.hour ?? (dateYmd === today ? snapshotHour(now, area.timezone).hour : "08");
  return {
    area,
    activity,
    dateYmd,
    hourKey,
    key: snapshotKey(area.id, activity, dateYmd, hourKey),
  };
}

export async function getMorningSnapshot(
  areaId?: string | null,
  activityRaw?: string | null,
  dateRaw?: string | null,
  hourRaw?: string | null,
): Promise<MorningSnapshot> {
  const { area, activity, dateYmd, hourKey, key } = resolveMorningHour(
    areaId,
    activityRaw,
    dateRaw,
    hourRaw,
  );
  const pending = inflight.get(key);
  if (pending) return pending;

  const at = instantFor(dateYmd, hourKey, area.timezone);
  const retire = snapshotHour(new Date(at.getTime() - 48 * 3600000), area.timezone);
  const retireKey = snapshotKey(area.id, activity, retire.ymd, retire.hour);
  const work = (async () => {
    const before = process.env.VERCEL_ENV === "preview"
      ? await snapshotStore().read(key).then((row) => row?.briefing.generatedAt ?? "miss").catch((error) => `err:${error instanceof Error ? error.message : error}`)
      : "";
    const snap = await readOrCreate(
      snapshotStore(),
      key,
      () => computeSnapshot(area.id, activity, dateYmd, hourKey),
      retireKey,
    );
    if (process.env.VERCEL_ENV === "preview") {
      const after = await snapshotStore().read(key).then((row) => row?.briefing.generatedAt ?? "miss").catch((error) => `err:${error instanceof Error ? error.message : error}`);
      const headed = await head(key).then(async (meta) => {
        const byUrl = await get(meta.url, { access: "private", useCache: true }).then((row) => row ? `urlget:${row.statusCode}` : "urlget:null").catch((error) => `urlgeterr:${error instanceof Error ? error.message : error}`);
        const raw = await fetch(meta.url).then((res) => `fetch:${res.status}`).catch((error) => `fetcherr:${error instanceof Error ? error.message : error}`);
        const dl = await fetch(meta.downloadUrl).then((res) => `dl:${res.status}`).catch((error) => `dlerr:${error instanceof Error ? error.message : error}`);
        const token = process.env.BLOB_READ_WRITE_TOKEN;
        const authed = token
          ? await fetch(meta.url, { headers: { authorization: `Bearer ${token}` } }).then((res) => `auth:${res.status}:retry=${res.headers.get("retry-after") ?? ""}`).catch((error) => `autherr:${error instanceof Error ? error.message : error}`)
          : "auth:notoken";
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const later = await get(key, { access: "private", useCache: true }).then((row) => row ? `later:${row.statusCode}` : "later:null").catch((error) => `latererr:${error instanceof Error ? error.message : error}`);
        return `head:${meta.size} ${byUrl} ${raw} ${dl} ${authed} ${later}`;
      }).catch((error) => `headerr:${error instanceof Error ? error.message : error}`);
      throw new Error(`snapshot probe before=${before} after=${after} ${headed} returned=${snap.briefing.generatedAt}`);
    }
    return snap;
  })().finally(() => {
    if (inflight.get(key) === work) inflight.delete(key);
  });
  inflight.set(key, work);
  return work;
}

export async function getBriefing(
  areaId?: string | null,
  activityRaw?: string | null,
  dateRaw?: string | null,
): Promise<Briefing> {
  const snap = await getMorningSnapshot(areaId, activityRaw, dateRaw);
  return snap.briefing;
}
