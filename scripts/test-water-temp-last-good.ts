import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { waterTempNowLine, waterTempPageLine } from "../app/(public)/water/[id]/page.tsx";
import { fetchHiLo, fetchHourly, fetchHourlyObserved, fetchLatest } from "../lib/noaa.ts";
import { AREA_BY_ID } from "../lib/data/areas.ts";
import { clearTidePredictionCacheForTests, loadTides } from "../lib/tides.ts";
import {
  clearLastGoodWaterTempForTests,
  rememberLastGoodWaterTemp,
  seedLastGoodWaterTempForTests,
  setLastGoodWaterTempBlobForTests,
  setLastGoodWaterTempPutForTests,
  waterTempFallbackLine,
} from "../lib/water-temp-last-good.ts";

const originalFetch = globalThis.fetch;

async function line(
  briefing: { conditions?: { waterTempF?: number | null; waterTempSource?: string | null } } | null,
  id: string,
  now: number,
) {
  return waterTempNowLine(briefing, id) ?? (await waterTempFallbackLine(id, now));
}

const now = Date.parse("2026-12-28T18:05:00.000Z");
const live = { conditions: { waterTempF: 71.2, waterTempSource: "NOAA 8771450" } };
const miss = { conditions: { waterTempF: null, waterTempSource: "NOAA 8771450" } };
clearLastGoodWaterTempForTests();
seedLastGoodWaterTempForTests("8771450", {
  tempF: 68.4,
  observedAt: "2026-12-28T16:05:00.000Z",
  savedAt: "2026-12-28T16:05:00.000Z",
});
assert.equal(await line(live, "galveston", now), "Water temperature now: 71.2°F (NOAA 8771450)");
assert.equal(await line(miss, "galveston", now), "68.4°F as of 10:05 AM CT");
assert.equal(await line(miss, "galveston", Date.parse("2026-12-29T16:06:00.000Z")), null);
clearLastGoodWaterTempForTests();
assert.equal(await line(miss, "galveston", now), null);
await rememberLastGoodWaterTemp("8771450", 70.1, "2026-12-28T18:00:00.000Z");
await rememberLastGoodWaterTemp("8771450", 60, "2026-12-28T18:04:00.000Z");
assert.equal(await waterTempFallbackLine("galveston", now), "70.1°F as of 12:00 PM CT");
const store = readFileSync(new URL("../lib/water-temp-last-good.ts", import.meta.url), "utf8");
assert.match(store, /get\(/);
assert.doesNotMatch(store, /head\(/);
assert.doesNotMatch(store, /authorization:/i);
assert.doesNotMatch(store, /token\.split/);
assert.match(store, /BlobNotFoundError/);
assert.match(store, /rememberLastGoodWaterTemp \$\{station\}/);
const pageSrc = readFileSync(new URL("../app/(public)/water/[id]/page.tsx", import.meta.url), "utf8");
assert.match(pageSrc, /waterTempPageLine/);
assert.match(pageSrc, /export const revalidate = 300/);
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
setLastGoodWaterTempBlobForTests((async () => ({
  statusCode: 200,
  stream: new Response(JSON.stringify({ tempF: 69.2, observedAt: "2026-12-28T16:05:00.000Z", savedAt: "2026-12-28T16:05:00.000Z" })).body,
})) as typeof import("@vercel/blob").get);
clearLastGoodWaterTempForTests();
assert.equal(await waterTempFallbackLine("galveston", now), "69.2°F as of 10:05 AM CT");
setLastGoodWaterTempBlobForTests(null);
delete process.env.BLOB_READ_WRITE_TOKEN;

clearLastGoodWaterTempForTests();
seedLastGoodWaterTempForTests("8771450", { tempF: 68.4, observedAt: "2026-12-28T16:05:00.000Z", savedAt: "2026-12-28T16:05:00.000Z" });
let retryPuts = 0;
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
setLastGoodWaterTempBlobForTests((async () => null) as typeof import("@vercel/blob").get);
setLastGoodWaterTempPutForTests((async () => { retryPuts += 1; return {} as never; }) as typeof import("@vercel/blob").put);
globalThis.fetch = (async () => new Response(JSON.stringify({ data: [{ t: "2026-12-28 16:05", v: "71.2" }] }), { status: 200 })) as typeof fetch;
assert.equal(await waterTempPageLine(miss, "galveston", now), "Water temperature now: 71.2°F (NOAA 8771450)");
assert.equal(retryPuts, 1);
setLastGoodWaterTempPutForTests(null);
setLastGoodWaterTempBlobForTests(null);
delete process.env.BLOB_READ_WRITE_TOKEN;
clearLastGoodWaterTempForTests();
seedLastGoodWaterTempForTests("8771450", { tempF: 68.4, observedAt: "2026-12-28T16:05:00.000Z", savedAt: "2026-12-28T16:05:00.000Z" });
globalThis.fetch = (async () => { throw new Error("fetch failed"); }) as typeof fetch;
assert.equal(await waterTempPageLine(miss, "galveston", now), "68.4°F as of 10:05 AM CT");
const logged: string[] = [];
const originalError = console.error;
console.error = (...args: unknown[]) => { logged.push(args.map(String).join(" ")); };
globalThis.fetch = (async () => new Response("{}", { status: 403 })) as typeof fetch;
assert.equal((await fetchLatest("8771450", "water_temperature")).failed, true);
console.error = originalError;
assert.match(logged.join("\n"), /8771450/);
assert.match(logged.join("\n"), /water_temperature/);
assert.match(logged.join("\n"), /403/);
globalThis.fetch = originalFetch;
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
setLastGoodWaterTempBlobForTests((async () => null) as typeof import("@vercel/blob").get);
setLastGoodWaterTempPutForTests((async () => { throw new Error("blob put failed"); }) as typeof import("@vercel/blob").put);
clearLastGoodWaterTempForTests();
const putLogs: string[] = [];
console.error = (...args: unknown[]) => { putLogs.push(args.map(String).join(" ")); };
await rememberLastGoodWaterTemp("8771450", 70.1, "2026-12-28T18:00:00.000Z");
console.error = originalError;
assert.match(putLogs.join("\n"), /8771450/);
assert.match(putLogs.join("\n"), /water-temp\/v1\//);
assert.match(putLogs.join("\n"), /blob put failed/);
assert.doesNotMatch(putLogs.join("\n"), /test-token|Bearer/i);
setLastGoodWaterTempPutForTests(null);
setLastGoodWaterTempBlobForTests(null);
delete process.env.BLOB_READ_WRITE_TOKEN;
const seen: string[] = [];
const notes: string[] = [];
const warn = console.warn;
const error = console.error;
console.warn = (...args: unknown[]) => { notes.push(args.map(String).join(" ")); };
console.error = (...args: unknown[]) => { notes.push(args.map(String).join(" ")); };
const href = (input: RequestInfo | URL) => typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = href(input);
  seen.push(url);
  if (!url.includes("tidesandcurrents.noaa.gov")) throw new Error(`unexpected fetch ${url}`);
  return new Response(JSON.stringify({ data: [{ t: "2026-12-28 16:05", v: "1.2", s: "8", d: "90" }] }), { status: 200 });
}) as typeof fetch;
for (const station of ["8771450", "8761724", "8723970", "8724580", "8723214"]) {
  seen.length = 0;
  assert.equal((await fetchLatest(station, "water_level")).failed, false, station);
  assert.equal(seen.length, 1, station);
  assert.match(seen[0] ?? "", /datum=MLLW/, station);
  assert.match(seen[0] ?? "", /product=water_level/, station);
}
for (const product of ["wind", "water_temperature"]) {
  seen.length = 0;
  assert.equal((await fetchLatest("8771450", product)).failed, false, product);
  assert.equal(seen.length, 1, product);
  assert.doesNotMatch(seen[0] ?? "", /datum=/, product);
}
for (const station of ["8776604", "9752621"]) {
  seen.length = 0;
  notes.length = 0;
  assert.deepEqual(await fetchLatest(station, "water_level"), { failed: false, reading: null });
  assert.deepEqual(await fetchHourlyObserved(station, new Date("2026-12-28T16:00:00.000Z")), []);
  assert.equal((await fetchLatest(station, "wind")).failed, false, station);
  assert.equal((await fetchLatest(station, "water_temperature")).failed, false, station);
  assert.equal(seen.some((url) => url.includes("product=water_level")), false, station);
  assert.equal(seen.filter((url) => url.includes("product=wind") || url.includes("product=water_temperature")).length, 2, station);
  assert.equal(notes.length, 0, notes.join("\n"));
}
for (const station of ["8776604", "8723689", "9752621"]) {
  seen.length = 0;
  notes.length = 0;
  await assert.rejects(() => fetchHiLo(station, new Date("2026-12-28T16:00:00.000Z")), /No Predictions data was found/);
  await assert.rejects(() => fetchHourly(station, new Date("2026-12-28T16:00:00.000Z")), /No Predictions data was found/);
  assert.equal(seen.length, 0, station);
  assert.equal(notes.length, 0, notes.join("\n"));
}
clearTidePredictionCacheForTests();
for (const id of ["baffin", "vieques"] as const) {
  notes.length = 0;
  const tides = await loadTides(AREA_BY_ID[id], new Date("2026-12-28T16:00:00.000Z"));
  assert.equal(tides.source, "modeled", id);
  assert.equal(tides.fallback, "no_predictions", id);
  assert.equal(notes.some((line) => line.includes("[tide-miss]")), false, notes.join("\n"));
}
async function statusOnce(status: number) {
  seen.length = 0;
  notes.length = 0;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    seen.push(href(input));
    return new Response("nope", { status });
  }) as typeof fetch;
  assert.equal((await fetchLatest("8771450", "water_level")).failed, true);
  assert.equal(seen.length, status >= 500 ? 2 : 1, String(status));
  assert.equal(notes.length, 1, notes.join("\n"));
  assert.match(notes[0] ?? "", new RegExp(String(status)));
}
await statusOnce(400);
await statusOnce(403);
await statusOnce(500);
console.warn = warn;
console.error = error;
globalThis.fetch = originalFetch;
console.log("test-water-temp-last-good: live > last-good < 24h > hidden");
