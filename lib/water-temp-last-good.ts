import { put } from "@vercel/blob";
import { AREA_BY_ID } from "@/lib/data/areas";
import { snapshotEnv } from "@/lib/snapshot-store";
import { WATER_PAGE_REVALIDATE_S } from "@/lib/water-revalidate";

export type LastGoodWaterTemp = { tempF: number; observedAt: string; savedAt: string };

const memory = new Map<string, LastGoodWaterTemp>();
const keyFor = (station: string) => `water-temp/v1/${snapshotEnv()}/${station}.json`;

async function readRow(station: string): Promise<LastGoodWaterTemp | null> {
  const key = keyFor(station);
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return memory.get(key) ?? null;
  try {
    // Blob get() calls fetch() with no cache option. /water fetchCache=force-cache
    // then keeps that GET forever and overrides cache:"no-store". cache=0 is
    // useCache:false. next.revalidate matches the page so a miss is not frozen.
    const storeId = token.split("_")[3];
    const res = await fetch(`https://${storeId}.private.blob.vercel-storage.com/${key}?cache=0`, {
      headers: { authorization: `Bearer ${token}` },
      next: { revalidate: WATER_PAGE_REVALIDATE_S },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return memory.get(key) ?? null;
    const row = JSON.parse(await res.text()) as LastGoodWaterTemp;
    return Number.isFinite(row.tempF) && row.observedAt ? row : null;
  } catch {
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
  await put(keyFor(station), JSON.stringify(row), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  }).catch(() => undefined);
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
