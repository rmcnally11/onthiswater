import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseNoaaGmt } from "@/lib/time";

export type CommittedPredictions = {
  hilo: { time: string; height: number; type: "H" | "L"; at: Date }[];
  hourly: { time: string; height: number; at: Date }[];
  fetchedAt: string;
};

type TableFile = {
  station?: string;
  fetchedAt?: string;
  error?: string | null;
  hilo?: { t: string; v: string; type: string }[];
  hourly?: { t: string; v: string }[];
};

const cache = new Map<string, CommittedPredictions | null>();

function tablePath(station: string) {
  return path.join(process.cwd(), "data", "tide-predictions", `${station}.json`);
}

/** Published NOAA predictions committed under data/tide-predictions. Null when the station has none. */
export async function readCommittedPredictions(station: string): Promise<CommittedPredictions | null> {
  if (cache.has(station)) return cache.get(station) ?? null;
  try {
    const raw = await readFile(tablePath(station), "utf8");
    const json = JSON.parse(raw) as TableFile;
    const hourly = (json.hourly ?? [])
      .map((row) => ({
        time: row.t,
        height: Number(row.v),
        at: parseNoaaGmt(row.t),
      }))
      .filter((row) => Number.isFinite(row.height));
    const hilo = (json.hilo ?? [])
      .filter((row): row is { t: string; v: string; type: "H" | "L" } => row.type === "H" || row.type === "L")
      .map((row) => ({
        time: row.t,
        height: Number(row.v),
        type: row.type,
        at: parseNoaaGmt(row.t),
      }))
      .filter((row) => Number.isFinite(row.height));
    if (hourly.length < 2) {
      cache.set(station, null);
      return null;
    }
    const loaded = { hilo, hourly, fetchedAt: json.fetchedAt ?? "" };
    cache.set(station, loaded);
    return loaded;
  } catch {
    cache.set(station, null);
    return null;
  }
}

export function clearCommittedPredictionCacheForTests() {
  cache.clear();
}
