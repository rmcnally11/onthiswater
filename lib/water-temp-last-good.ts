import { BlobNotFoundError, get, put } from "@vercel/blob";
import { AREA_BY_ID } from "@/lib/data/areas";
import { snapshotEnv } from "@/lib/snapshot-store";

export type LastGoodWaterTemp = { tempF: number; observedAt: string; savedAt: string };

const memory = new Map<string, LastGoodWaterTemp>();
const keyFor = (station: string) => `water-temp/v1/${snapshotEnv()}/${station}.json`;
let blobGet = get;
let blobPut = put;

async function readRow(station: string): Promise<LastGoodWaterTemp | null> {
  const key = keyFor(station);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return memory.get(key) ?? null;
  try {
    // Private blobs need get(); a Bearer fetch of the blob URL treats a stored row as a miss.
    const result = await blobGet(key, { access: "private", useCache: false, abortSignal: AbortSignal.timeout(4000) });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    const row = JSON.parse(await new Response(result.stream).text()) as LastGoodWaterTemp;
    return Number.isFinite(row.tempF) && row.observedAt ? row : null;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    return memory.get(key) ?? null;
  }
}

export async function rememberLastGoodWaterTemp(station: string, tempF: number, observedAt: string) {
  if (!Number.isFinite(tempF) || !observedAt) return;
  const prev = await readRow(station);
  if (prev?.savedAt && Date.now() - Date.parse(prev.savedAt) < 3600000) return;
  const row = { tempF, observedAt, savedAt: new Date().toISOString() };
  memory.set(keyFor(station), row);
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  const key = keyFor(station);
  await blobPut(key, JSON.stringify(row), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  }).catch((error) => {
    const detail = error instanceof Error ? error.message : String(error ?? "error");
    console.error(`rememberLastGoodWaterTemp ${station} ${key}: ${detail}`);
  });
}

export function lastGoodWaterTempLine(row: LastGoodWaterTemp | null, now = Date.now()): string | null {
  if (!row || !Number.isFinite(row.tempF)) return null;
  const at = Date.parse(row.observedAt);
  if (!Number.isFinite(at) || now - at >= 86400000 || now < at) return null;
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(at));
  return `${row.tempF.toFixed(1)}°F as of ${clock} CT`;
}

export async function waterTempFallbackLine(waterId: string, now = Date.now()) {
  const area = AREA_BY_ID[waterId];
  const station = area?.noaaTempStation ?? area?.noaaStation;
  return station ? lastGoodWaterTempLine(await readRow(station), now) : null;
}

export function seedLastGoodWaterTempForTests(station: string, row: LastGoodWaterTemp) {
  memory.set(keyFor(station), row);
}
export function clearLastGoodWaterTempForTests() {
  memory.clear();
}
export function setLastGoodWaterTempBlobForTests(next: typeof get | null) {
  blobGet = next ?? get;
}
export function setLastGoodWaterTempPutForTests(next: typeof put | null) {
  blobPut = next ?? put;
}
