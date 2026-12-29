import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
delete process.env.BLOB_READ_WRITE_TOKEN;
const { AREA_BY_ID } = await import("@/lib/data/areas");
const { clearTidePredictionCacheForTests, clearTidePredictionMemoryForTests, loadTides, setTideLastGoodBlobForTests, TIDE_PREDICTION_REVALIDATE_S } = await import("@/lib/tides");
assert.equal(TIDE_PREDICTION_REVALIDATE_S, 8 * 3600);
const now = new Date("2026-12-23T05:00:00Z");
const hourly = JSON.parse(readFileSync(new URL("./fixtures/noaa-galveston-hourly.json", import.meta.url), "utf8"));
const hilo = JSON.parse(readFileSync(new URL("./fixtures/noaa-galveston-hilo.json", import.meta.url), "utf8"));
const logs: string[] = [];
console.warn = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
console.error = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
const urlOf = (input: RequestInfo | URL) => typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
const liveFetch = () => { globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = urlOf(input);
  if (!url.includes("tidesandcurrents.noaa.gov")) throw new Error(`unexpected fetch ${url}`);
  const body = url.includes("interval=hilo") ? hilo : url.includes("product=predictions") ? hourly : { data: [] };
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
}) as typeof fetch; };
const failFetch = () => { globalThis.fetch = (async (input: RequestInfo | URL) => {
  if (!urlOf(input).includes("tidesandcurrents.noaa.gov")) throw new Error(`unexpected fetch ${urlOf(input)}`);
  throw new Error("fetch failed");
}) as typeof fetch; };
const noLastGoodLog = () => assert.equal(logs.some((line) => line.includes("no last good NOAA predictions")), false, logs.join("\n"));

clearTidePredictionCacheForTests();
failFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).publishedTable, true, "empty cache falls through to the committed table");
noLastGoodLog();
assert.equal(logs.some((line) => line.includes("[tide-miss]") && line.includes("loadPredictions")), true, logs.join("\n"));
clearTidePredictionCacheForTests();
liveFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).hourly[0]?.height, 0.3);
clearTidePredictionMemoryForTests();
failFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).hourly[0]?.height, 0.3, "live-then-fail returns cached last-good");
clearTidePredictionMemoryForTests();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).hourly[0]?.height, 0.3, "failure must not replace a good cached entry");

let puts = 0;
process.env.BLOB_READ_WRITE_TOKEN = "test-token";
setTideLastGoodBlobForTests({
  get: (async () => null) as typeof import("@vercel/blob").get,
  put: (async () => { puts += 1; return {} as never; }) as typeof import("@vercel/blob").put,
});
clearTidePredictionCacheForTests();
liveFetch();
await loadTides(AREA_BY_ID.galveston, now);
await loadTides(AREA_BY_ID.galveston, now);
assert.equal(puts, 1, "two live reads in a row produce one put");
clearTidePredictionCacheForTests();
failFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).publishedTable, true, "missing blob is a miss");
const stored = {
  savedAt: Date.now(),
  predictions: { hilo: [], hourly: hourly.predictions.map((row: { t: string; v: string }) => ({ time: row.t, height: Number(row.v) })) },
};
setTideLastGoodBlobForTests({
  get: (async () => ({ statusCode: 200, stream: new Response(JSON.stringify(stored)).body })) as typeof import("@vercel/blob").get,
  put: (async () => { puts += 1; return {} as never; }) as typeof import("@vercel/blob").put,
});
clearTidePredictionCacheForTests();
failFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).hourly[0]?.height, 0.3, "new instance reads the stored last-good");
const tidesSrc = readFileSync(new URL("../lib/tides.ts", import.meta.url), "utf8");
assert.match(tidesSrc, /get\(/);
assert.doesNotMatch(tidesSrc, /head\(/);
assert.doesNotMatch(tidesSrc, /authorization:/i);
setTideLastGoodBlobForTests(null);
delete process.env.BLOB_READ_WRITE_TOKEN;
console.log("ok tide last-good");
