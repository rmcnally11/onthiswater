import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { waterTempNowLine, waterTempPageLine } from "../app/(public)/water/[id]/page.tsx";
import { fetchLatest } from "../lib/noaa.ts";
import {
  clearLastGoodWaterTempForTests,
  rememberLastGoodWaterTemp,
  seedLastGoodWaterTempForTests,
  setLastGoodWaterTempBlobForTests,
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
globalThis.fetch = (async () => new Response(JSON.stringify({ data: [{ t: "2026-12-28 16:05", v: "71.2" }] }), { status: 200 })) as typeof fetch;
assert.equal(await waterTempPageLine(miss, "galveston", now), "Water temperature now: 71.2°F (NOAA 8771450)");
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
console.log("test-water-temp-last-good: live > last-good < 24h > hidden");
