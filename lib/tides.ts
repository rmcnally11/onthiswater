import { BlobNotFoundError, head, put } from "@vercel/blob";
import type { Area, HiLo, HourlyTide, TideAnalysis, TideStage } from "@/lib/types";
import { modeledHourlyTide } from "@/lib/moon";
import {
  fetchHiLo,
  fetchHourly,
  fetchHourlyObserved,
  fetchLatest,
  logTideMiss,
  TIDE_PREDICTION_TIMEOUT_MS,
} from "@/lib/noaa";
import { snapshotEnv } from "@/lib/snapshot-store";
import { readCommittedPredictions } from "@/lib/tide-table";
import { parseNoaaGmt } from "@/lib/time";
import type { AnomalyPoint } from "@/lib/types";

/** Last good NOAA predictions stay usable for 8 hours. Predictions do not change hour to hour. */
export const TIDE_PREDICTION_REVALIDATE_S = 8 * 3600;

type HiLoPoint = { time: string; height: number; type: "H" | "L"; at: Date };
type HourlyPoint = { time: string; height: number; at: Date };
type StoredPredictions = { hilo: HiLoPoint[]; hourly: HourlyPoint[]; publishedTable?: boolean };

const lastGoodPredictions = new Map<string, StoredPredictions>();
const lastGoodStore = new Map<string, { savedAt: number; predictions: StoredPredictions }>();
const loggedTables = new Set<string>();

function predictionSlot(station: string, day: string) {
  return `${station}:${day}`;
}

function lastGoodBlobKey(station: string, day: string) {
  return `tide-last-good/v1/${snapshotEnv()}/${station}/${day}.json`;
}

const LAST_GOOD_BLOB_WRITE_MS = 6 * 3600 * 1000;
type LastGoodRecord = { savedAt: number; predictions: StoredPredictions };
let blobHead = head;
let blobPut = put;

function freshLastGood(record: LastGoodRecord | null | undefined) {
  if (!record?.predictions?.hourly?.length) return null;
  if (Date.now() - record.savedAt > TIDE_PREDICTION_REVALIDATE_S * 1000) return null;
  return record.predictions;
}

async function loadLastGoodRecord(station: string, day: string): Promise<LastGoodRecord | null> {
  const slot = predictionSlot(station, day);
  const local = lastGoodStore.get(slot);
  if (local) return local;
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const meta = await blobHead(lastGoodBlobKey(station, day), { abortSignal: AbortSignal.timeout(4000) });
    const res = await fetch(meta.url, { headers: { authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` }, next: { revalidate: TIDE_PREDICTION_REVALIDATE_S }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return null;
    const parsed = JSON.parse(await res.text()) as LastGoodRecord;
    if (!parsed?.predictions?.hourly?.length) return null;
    lastGoodStore.set(slot, parsed);
    return parsed;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    return null;
  }
}

function utcDay(at: Date) {
  return at.toISOString().slice(0, 10);
}

function reviveHiLo(rows: Array<{ time: string; height: number; type: "H" | "L"; at?: Date | string }>): HiLoPoint[] {
  return rows.map((row) => ({
    time: row.time,
    height: row.height,
    type: row.type,
    at: row.at instanceof Date ? row.at : parseNoaaGmt(row.time),
  }));
}

function reviveHourly(rows: Array<{ time: string; height: number; at?: Date | string }>): HourlyPoint[] {
  return rows.map((row) => ({
    time: row.time,
    height: row.height,
    at: row.at instanceof Date ? row.at : parseNoaaGmt(row.time),
  }));
}

function predictionsCover(hourly: HourlyPoint[], now: Date) {
  if (hourly.length < 2) return false;
  const first = hourly[0]?.at.getTime() ?? 0;
  const last = hourly[hourly.length - 1]?.at.getTime() ?? 0;
  return first <= now.getTime() + 2 * 3600000 && last >= now.getTime() - 2 * 3600000;
}

async function readCachedPredictions(station: string, day: string): Promise<StoredPredictions | null> {
  return freshLastGood(await loadLastGoodRecord(station, day));
}

async function writeCachedPredictions(station: string, day: string, payload: StoredPredictions) {
  const slot = predictionSlot(station, day);
  const existing = await loadLastGoodRecord(station, day);
  if (existing && Date.now() - existing.savedAt < LAST_GOOD_BLOB_WRITE_MS) {
    lastGoodStore.set(slot, { savedAt: existing.savedAt, predictions: payload });
    return;
  }
  const record = { savedAt: Date.now(), predictions: payload };
  lastGoodStore.set(slot, record);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    await blobPut(lastGoodBlobKey(station, day), JSON.stringify(record), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  } catch {
    /* A cache write miss must not drop a live NOAA read. */
  }
}

async function livePredictions(station: string, now: Date): Promise<StoredPredictions> {
  const [hilo, hourly] = await Promise.all([
    fetchHiLo(station, now, 4, TIDE_PREDICTION_TIMEOUT_MS),
    fetchHourly(station, now, 4, TIDE_PREDICTION_TIMEOUT_MS),
  ]);
  if (hourly.length < 2) throw new Error("NOAA predictions empty");
  return { hilo: reviveHiLo(hilo), hourly: reviveHourly(hourly) };
}

async function loadPredictions(station: string, now: Date): Promise<StoredPredictions> {
  try {
    const live = await livePredictions(station, now);
    lastGoodPredictions.set(station, live);
    await writeCachedPredictions(station, utcDay(now), live);
    return live;
  } catch (error) {
    logTideMiss({
      station,
      product: "predictions",
      stage: "loadPredictions",
      name: error instanceof Error ? error.name : "Error",
      message: error instanceof Error ? error.message : String(error ?? ""),
      elapsedMs: null,
    });
    const memory = lastGoodPredictions.get(station);
    if (memory && predictionsCover(memory.hourly, now)) return memory;
    for (const day of [utcDay(now), utcDay(new Date(now.getTime() - 86400000))]) {
      const cached = await readCachedPredictions(station, day);
      if (!cached) continue;
      const revived = { hilo: reviveHiLo(cached.hilo), hourly: reviveHourly(cached.hourly) };
      if (!predictionsCover(revived.hourly, now)) continue;
      lastGoodPredictions.set(station, revived);
      return revived;
    }
    const table = await readCommittedPredictions(station);
    if (table && predictionsCover(table.hourly, now)) {
      if (!loggedTables.has(station)) {
        loggedTables.add(station);
        console.warn("[tide-table]", JSON.stringify({ station, fetchedAt: table.fetchedAt }));
      }
      const hourlyStart = now.getTime() - 6 * 3600000;
      const hourlyEnd = now.getTime() + 4 * 86400000;
      return {
        hilo: table.hilo.filter((row) => row.at.getTime() >= now.getTime() - 2 * 86400000 && row.at.getTime() <= hourlyEnd),
        hourly: table.hourly.filter((row) => row.at.getTime() >= hourlyStart && row.at.getTime() <= hourlyEnd),
        publishedTable: true,
      };
    }
    throw error;
  }
}

export function clearTidePredictionCacheForTests() {
  lastGoodPredictions.clear();
  lastGoodStore.clear();
  loggedTables.clear();
}

export function clearTidePredictionMemoryForTests() {
  lastGoodPredictions.clear();
}

export function setTideLastGoodBlobForTests(next: { head: typeof head; put: typeof put } | null) {
  blobHead = next?.head ?? head;
  blobPut = next?.put ?? put;
}

function stageFromSlope(slope: number, nearExtrema: boolean, rising: boolean): TideStage {
  if (nearExtrema && Math.abs(slope) < 0.04) {
    return rising ? "low-slack" : "high-slack";
  }
  if (Math.abs(slope) < 0.025) {
    return rising ? "low-slack" : "high-slack";
  }
  return rising ? "incoming" : "outgoing";
}

function analyzeHourly(hourly: { time: string; height: number; at?: Date }[], now: Date): Omit<TideAnalysis, "source" | "observedNow" | "anomalyFt" | "anomalySeries" | "nextHiLo" | "rangeTodayFt"> {
  const withAt = hourly.map((h) => ({
    ...h,
    at: h.at ?? new Date(h.time.includes("T") ? h.time : h.time.replace(" ", "T") + "Z"),
  }));
  let i = 0;
  while (i < withAt.length - 1 && withAt[i + 1].at < now) i++;
  const a = withAt[Math.max(0, i)];
  const b = withAt[Math.min(withAt.length - 1, i + 1)];
  const dt = Math.max(1, (b.at.getTime() - a.at.getTime()) / 3600000);
  const slope = (b.height - a.height) / dt;
  const rising = slope >= 0;
  const predictedNow = a.height + slope * ((now.getTime() - a.at.getTime()) / 3600000);
  return {
    stage: stageFromSlope(slope, false, rising),
    rising,
    predictedNow,
    hourly: withAt.map((h) => ({ time: h.time, height: h.height })),
  };
}

function hiloFromHourly(hourly: HourlyTide[]): HiLo[] {
  const out: HiLo[] = [];
  for (let i = 1; i < hourly.length - 1; i++) {
    const prev = hourly[i - 1].height;
    const cur = hourly[i].height;
    const next = hourly[i + 1].height;
    if (cur >= prev && cur > next) out.push({ time: hourly[i].time, height: cur, type: "H" });
    if (cur <= prev && cur < next) out.push({ time: hourly[i].time, height: cur, type: "L" });
  }
  return out;
}

function anomalySeries(
  predicted: { time: string; height: number; at?: Date }[],
  observed: { height: number; at: Date }[],
): AnomalyPoint[] {
  if (!observed.length || !predicted.length) return [];
  const out: AnomalyPoint[] = [];
  for (const o of observed) {
    let best = predicted[0];
    let bestDelta = Infinity;
    for (const p of predicted) {
      const at = p.at ?? new Date(p.time.includes("T") ? p.time : `${p.time.replace(" ", "T")}Z`);
      const delta = Math.abs(at.getTime() - o.at.getTime());
      if (delta < bestDelta) {
        best = p;
        bestDelta = delta;
      }
    }
    if (bestDelta > 40 * 60000) continue;
    out.push({
      time: o.at.toISOString(),
      predicted: best.height,
      observed: o.height,
      anomaly: o.height - best.height,
    });
  }
  return out.slice(-18);
}

function noPredictions(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /no predictions data was found/i.test(msg);
}

export async function loadTides(
  area: Area,
  now = new Date(),
  opts: { observe?: boolean } = {},
): Promise<TideAnalysis> {
  const observe = opts.observe ?? true;
  let fallback: TideAnalysis["fallback"];
  if (area.noaaStation) {
    try {
      const [predictions, observed, series] = await Promise.all([
        loadPredictions(area.noaaStation, now),
        observe
          ? fetchLatest(area.noaaStation, "water_level").then((latest) => latest.reading)
          : Promise.resolve(null),
        observe
          ? fetchHourlyObserved(area.noaaStation, new Date(now.getTime() - 18 * 3600000), 1).catch(() => [])
          : Promise.resolve([]),
      ]);
      const { hilo, hourly, publishedTable } = predictions;
      const core = analyzeHourly(hourly, now);
      const todayHilo = hilo.filter((h) => Math.abs(h.at.getTime() - now.getTime()) < 20 * 3600000);
      const highs = todayHilo.filter((h) => h.type === "H").map((h) => h.height);
      const lows = todayHilo.filter((h) => h.type === "L").map((h) => h.height);
      const range =
        highs.length && lows.length ? Math.max(...highs) - Math.min(...lows) : null;
      const predicted = core.predictedNow;
      const observedNow = observed?.value ?? null;
      return {
        ...core,
        observedNow,
        anomalyFt:
          predicted != null && observedNow != null ? observedNow - predicted : null,
        anomalySeries: anomalySeries(hourly, series),
        rangeTodayFt: range,
        nextHiLo: hilo
          .filter((h) => h.at.getTime() >= now.getTime() - 2 * 3600000)
          .slice(0, 8)
          .map((h) => ({ time: h.time, height: h.height, type: h.type })),
        source: "noaa",
        publishedTable: publishedTable || undefined,
      };
    } catch (error) {
      fallback = noPredictions(error) ? "no_predictions" : "fetch_failed";
      logTideMiss({
        station: area.noaaStation,
        product: "predictions",
        stage: "loadTides",
        fallback,
        name: error instanceof Error ? error.name : "Error",
        message: error instanceof Error ? error.message : String(error ?? ""),
        elapsedMs: null,
      });
    }
  }

  const hourly = modeledHourlyTide(
    new Date(now.getTime() - 6 * 3600000),
    96,
    area.meanRangeFt,
    area.modeledTideOffsetHours ?? 0,
  );
  const core = analyzeHourly(
    hourly.map((h) => ({ ...h, at: new Date(h.time.replace(" ", "T") + "Z") })),
    now,
  );
  const hilo = hiloFromHourly(core.hourly);
  const heights = core.hourly.slice(6, 30).map((h) => h.height);
  return {
    ...core,
    observedNow: null,
    anomalyFt: null,
    anomalySeries: [],
    rangeTodayFt: heights.length ? Math.max(...heights) - Math.min(...heights) : area.meanRangeFt,
    nextHiLo: hilo.slice(0, 8),
    source: "modeled",
    fallback,
  };
}
