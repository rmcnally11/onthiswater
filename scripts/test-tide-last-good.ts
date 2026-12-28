import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync } from "node:fs";

(globalThis as typeof globalThis & { AsyncLocalStorage?: typeof AsyncLocalStorage }).AsyncLocalStorage = AsyncLocalStorage;
const { AREA_BY_ID } = await import("@/lib/data/areas");
const { clearTidePredictionCacheForTests, loadTides, TIDE_PREDICTION_REVALIDATE_S } = await import("@/lib/tides");
assert.equal(TIDE_PREDICTION_REVALIDATE_S, 8 * 3600);

const store = new Map<string, { isStale?: boolean; value: { data: { body: string } } }>();
(globalThis as typeof globalThis & { __incrementalCache?: unknown }).__incrementalCache = {
  async generateSimpleCacheKey(input: string) { return input; },
  async get(key: string) { return store.get(key) ?? null; },
  async set(key: string, value: { data: { body: string } }) { store.set(key, { value }); },
};

const now = new Date("2026-12-23T05:00:00Z");
const hourly = JSON.parse(readFileSync(new URL("./fixtures/noaa-galveston-hourly.json", import.meta.url), "utf8"));
const hilo = JSON.parse(readFileSync(new URL("./fixtures/noaa-galveston-hilo.json", import.meta.url), "utf8"));
const logs: string[] = [];
console.warn = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
console.error = (...args: unknown[]) => { logs.push(args.map(String).join(" ")); };
const urlOf = (input: RequestInfo | URL) => typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
const liveFetch = () => {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = urlOf(input);
    if (!url.includes("tidesandcurrents.noaa.gov")) throw new Error(`unexpected fetch ${url}`);
    const body = url.includes("interval=hilo") ? hilo : url.includes("product=predictions") ? hourly : { data: [] };
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
};
const failFetch = () => {
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    if (!urlOf(input).includes("tidesandcurrents.noaa.gov")) throw new Error(`unexpected fetch ${urlOf(input)}`);
    throw new Error("fetch failed");
  }) as typeof fetch;
};
const bodies = () => [...store.values()].map((entry) => entry.value.data.body);
const noLastGoodLog = () => assert.equal(logs.some((line) => line.includes("no last good NOAA predictions")), false, logs.join("\n"));

clearTidePredictionCacheForTests();
failFetch();
const empty = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(empty.publishedTable, true, "empty cache falls through to the committed table");
assert.equal(store.size, 0);
noLastGoodLog();
assert.equal(logs.some((line) => line.includes("[tide-miss]") && line.includes("loadPredictions")), true, logs.join("\n"));

logs.length = 0;
store.clear();
clearTidePredictionCacheForTests();
liveFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).hourly[0]?.height, 0.3);
const good = bodies();
assert.equal(good.length > 0, true);

clearTidePredictionCacheForTests();
failFetch();
const cached = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(cached.hourly[0]?.height, 0.3, "live-then-fail returns cached last-good");
assert.equal(cached.publishedTable, undefined);
assert.deepEqual(bodies(), good, "failure must not replace a good cached entry");

for (const entry of store.values()) entry.isStale = true;
clearTidePredictionCacheForTests();
failFetch();
assert.equal((await loadTides(AREA_BY_ID.galveston, now)).hourly[0]?.height, 0.3, "stale last-good is a lookup");
assert.deepEqual(bodies(), good);
noLastGoodLog();
console.log("ok tide last-good");
