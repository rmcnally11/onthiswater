import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { waterTempNowLine } from "../app/(public)/water/[id]/page.tsx";
import {
  clearLastGoodWaterTempForTests,
  rememberLastGoodWaterTemp,
  seedLastGoodWaterTempForTests,
  setLastGoodWaterTempBlobForTests,
  waterTempFallbackLine,
} from "../lib/water-temp-last-good.ts";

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
assert.match(readFileSync(new URL("../app/(public)/water/[id]/page.tsx", import.meta.url), "utf8"), /waterTempFallbackLine/);
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
setLastGoodWaterTempBlobForTests((async () => ({
  statusCode: 200,
  stream: new Response(JSON.stringify({ tempF: 69.2, observedAt: "2026-12-28T16:05:00.000Z", savedAt: "2026-12-28T16:05:00.000Z" })).body,
})) as typeof import("@vercel/blob").get);
clearLastGoodWaterTempForTests();
assert.equal(await waterTempFallbackLine("galveston", now), "69.2°F as of 10:05 AM CT");
setLastGoodWaterTempBlobForTests(null);
delete process.env.BLOB_READ_WRITE_TOKEN;
console.log("test-water-temp-last-good: live > last-good < 24h > hidden");
