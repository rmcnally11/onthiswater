import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import MorningCardPage from "../app/(cards)/card/page.tsx";
import WaterLandingPage from "../app/(public)/water/[id]/page.tsx";
import { getMorningSnapshot, resolveMorningHour } from "../lib/briefing.ts";
import { getArea } from "../lib/data/areas.ts";
import { snapshotReady, snapshotStore, type MorningSnapshot } from "../lib/snapshot-store.ts";
import { clearTidePredictionCacheForTests } from "../lib/tides.ts";
import { clearLastGoodWaterTempForTests } from "../lib/water-temp-last-good.ts";
import { waterAsOfLine } from "../lib/water-revalidate.ts";

delete process.env.BLOB_READ_WRITE_TOKEN;
delete process.env.VERCEL;

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const waterSrc = read("app/(public)/water/[id]/page.tsx");
const cardSrc = read("app/(cards)/card/page.tsx");
const storeSrc = read("lib/snapshot-store.ts");
const briefingSrc = read("lib/briefing.ts");

assert.match(waterSrc, /getMorningSnapshot\(area\.id, undefined, undefined, undefined, "water"\)/);
assert.match(cardSrc, /getMorningSnapshot\(area\.id, undefined, undefined, q\.h, "card"\)/);
assert.match(briefingSrc, /readOrCreate\(/);
assert.match(briefingSrc, /snapshotStore\(\)/);
assert.match(storeSrc, /get\(key, \{ access: "private", useCache: false/);
assert.doesNotMatch(storeSrc, /head\(/);
assert.doesNotMatch(storeSrc, /authorization: `Bearer \$\{token\}`/);
assert.doesNotMatch(storeSrc, /_nextOriginalFetch/);
assert.doesNotMatch(storeSrc, /token\.split/);
assert.doesNotMatch(storeSrc, /blob\.vercel-storage\.com/);
assert.match(cardSrc, /console\.error\("card snapshot", area\.id, error\)/);
assert.match(waterSrc, /waterAsOfLine\(briefing\?\.generatedAt\)/);

type ProviderFixture = {
  wind: { s: string; d: string; g: string };
  waterTempF: string;
  waterLevelFt: string;
  airPressureMb: string;
  hourlyTideFt: string;
  hilo: Array<{ hourUtc: number; v: string; type: "H" | "L" }>;
  nws: {
    cwa: string;
    windSpeed: string;
    windDirection: string;
    temperature: number;
    shortForecast: string;
    precipChance: number;
  };
  openMeteo: {
    temperature_2m: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m: number;
    pressure_msl: number;
    precipitation: number;
    precipitation_probability: number;
    weather_code: number;
  };
};

const providers = JSON.parse(read("scripts/fixtures/water-card-providers.json")) as ProviderFixture;
const CARD_AREAS = ["galveston", "biscayne", "key-west"] as const;
const CLOCKS = process.env.WATER_CARD_SNAPSHOT_NOW
  ? [process.env.WATER_CARD_SNAPSHOT_NOW]
  : ["2026-12-31T04:30:00.000Z", "2027-01-01T00:30:00.000Z"];

const RealDate = Date;
const originalFetch = globalThis.fetch;
const originalWarn = console.warn;

function freezeClock(iso: string) {
  const fixed = new RealDate(iso).getTime();
  class MockDate extends RealDate {
    constructor(...args: [] | [string | number | Date]) {
      if (args.length === 0) super(fixed);
      else super(args[0]);
    }
    static now() {
      return fixed;
    }
  }
  globalThis.Date = MockDate as DateConstructor;
}

function restoreClock() {
  globalThis.Date = RealDate;
}

function requestUrl(input: RequestInfo | URL) {
  return typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function noaaStamp(at: Date) {
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())} ${pad(at.getUTCHours())}:00`;
}

function parseNoaaDay(raw: string | null) {
  if (!raw || !/^\d{8}$/.test(raw)) return null;
  return new RealDate(Date.UTC(Number(raw.slice(0, 4)), Number(raw.slice(4, 6)) - 1, Number(raw.slice(6, 8))));
}

function eachUtcHour(begin: Date, end: Date) {
  const rows: Date[] = [];
  for (let t = begin.getTime(); t <= end.getTime() + 23 * 3600000; t += 3600000) {
    rows.push(new RealDate(t));
  }
  return rows;
}

function predictionBody(url: URL) {
  const begin = parseNoaaDay(url.searchParams.get("begin_date")) ?? new RealDate(Date.now());
  const end = parseNoaaDay(url.searchParams.get("end_date")) ?? begin;
  const hours = eachUtcHour(begin, end);
  if (url.searchParams.get("interval") === "hilo") {
    return {
      predictions: hours.flatMap((hour) =>
        providers.hilo
          .filter((row) => row.hourUtc === hour.getUTCHours())
          .map((row) => ({ t: noaaStamp(hour), v: row.v, type: row.type })),
      ),
    };
  }
  return {
    predictions: hours.map((hour) => ({ t: noaaStamp(hour), v: providers.hourlyTideFt })),
  };
}

function latestBody(product: string | null) {
  const stamp = noaaStamp(new RealDate(Date.now()));
  if (product === "wind") {
    return { data: [{ t: stamp, s: providers.wind.s, d: providers.wind.d, g: providers.wind.g }] };
  }
  if (product === "water_temperature") {
    return { data: [{ t: stamp, v: providers.waterTempF }] };
  }
  if (product === "water_level") {
    return { data: [{ t: stamp, v: providers.waterLevelFt }] };
  }
  if (product === "air_pressure") {
    return { data: [{ t: stamp, v: providers.airPressureMb }] };
  }
  return { data: [] };
}

function openMeteoBody(url: URL) {
  const count = (url.searchParams.get("latitude") ?? "0").split(",").length;
  const start = new RealDate(Date.now());
  start.setUTCMinutes(0, 0, 0);
  const hours = Array.from({ length: 48 }, (_, i) => new RealDate(start.getTime() + (i - 12) * 3600000));
  const series = providers.openMeteo;
  const forecast = {
    current: {
      time: hours[12].toISOString().slice(0, 16),
      temperature_2m: series.temperature_2m,
      wind_speed_10m: series.wind_speed_10m,
      wind_direction_10m: series.wind_direction_10m,
      wind_gusts_10m: series.wind_gusts_10m,
      pressure_msl: series.pressure_msl,
      precipitation: series.precipitation,
      weather_code: series.weather_code,
    },
    hourly: {
      time: hours.map((hour) => hour.toISOString().slice(0, 16)),
      temperature_2m: hours.map(() => series.temperature_2m),
      wind_speed_10m: hours.map(() => series.wind_speed_10m),
      wind_direction_10m: hours.map(() => series.wind_direction_10m),
      wind_gusts_10m: hours.map(() => series.wind_gusts_10m),
      precipitation: hours.map(() => series.precipitation),
      precipitation_probability: hours.map(() => series.precipitation_probability),
      weather_code: hours.map(() => series.weather_code),
      pressure_msl: hours.map(() => series.pressure_msl),
    },
  };
  return count === 1 ? forecast : Array.from({ length: count }, () => forecast);
}

function nwsPeriods() {
  const start = new RealDate(Date.now());
  start.setUTCMinutes(0, 0, 0);
  return Array.from({ length: 24 }, (_, i) => ({
    startTime: new RealDate(start.getTime() + i * 3600000).toISOString(),
    temperature: providers.nws.temperature,
    windSpeed: providers.nws.windSpeed,
    windDirection: providers.nws.windDirection,
    shortForecast: providers.nws.shortForecast,
    probabilityOfPrecipitation: { value: providers.nws.precipChance },
  }));
}

function readyFetch(input: RequestInfo | URL) {
  const href = requestUrl(input);
  const url = new URL(href);
  if (url.hostname === "api.tidesandcurrents.noaa.gov") {
    if (url.searchParams.get("product") === "predictions") return jsonResponse(predictionBody(url));
    if (url.searchParams.get("date") === "latest") return jsonResponse(latestBody(url.searchParams.get("product")));
    return jsonResponse({ data: [{ t: noaaStamp(new RealDate(Date.now())), v: providers.waterLevelFt }] });
  }
  if (url.hostname === "api.open-meteo.com") return jsonResponse(openMeteoBody(url));
  if (url.hostname === "api.weather.gov" && url.pathname.startsWith("/points/")) {
    return jsonResponse({
      properties: {
        cwa: providers.nws.cwa,
        forecastHourly: "https://api.weather.gov/gridpoints/TEST/1,1/forecast/hourly",
        forecast: "https://api.weather.gov/gridpoints/TEST/1,1/forecast",
      },
    });
  }
  if (url.hostname === "api.weather.gov") {
    return jsonResponse({ properties: { periods: nwsPeriods() }, features: [] });
  }
  if (url.hostname === "www.dockposted.com") return jsonResponse({ docks: [] });
  return jsonResponse({});
}

function failFetch(input: RequestInfo | URL) {
  const href = requestUrl(input);
  if (href.includes("tidesandcurrents.noaa.gov")) {
    return jsonResponse({ message: "Forbidden" }, 403);
  }
  throw new Error("fetch failed");
}

async function renderCard(area: string) {
  return renderToStaticMarkup(await MorningCardPage({ searchParams: Promise.resolve({ area }) }));
}

async function retireCardHours() {
  for (const id of CARD_AREAS) {
    await snapshotStore().retire?.(resolveMorningHour(id).key);
  }
}

async function missLoop(warns: string[]) {
  const galvestonKey = resolveMorningHour("galveston").key;
  for (const id of CARD_AREAS) {
    const html = await renderCard(id);
    assert.match(html, new RegExp(getArea(id).shortName));
    assert.doesNotMatch(html, /Gauge quiet/);
    assert.doesNotMatch(html, /already exists/);
    await snapshotStore().retire?.(resolveMorningHour(id).key);
  }
  assert.ok(warns.some((line) => line.includes(galvestonKey) && line.includes("miss")));
}

async function notReadyCheck(warns: string[]) {
  const key = resolveMorningHour("galveston").key;
  await snapshotStore().retire?.(key);
  clearTidePredictionCacheForTests();
  clearLastGoodWaterTempForTests();
  const before = warns.length;
  globalThis.fetch = (async (input: RequestInfo | URL) => failFetch(input)) as typeof fetch;
  const snap = await getMorningSnapshot("galveston", undefined, undefined, undefined, "card");
  assert.equal(snapshotReady(snap), false);
  assert.equal(await snapshotStore().read(key), null);
  const slice = warns.slice(before);
  assert.ok(slice.some((line) => line.includes(key) && line.includes("not-ready")));
  assert.equal(slice.some((line) => line.includes(key) && line.includes("miss")), false);
  await snapshotStore().retire?.(key);
  globalThis.fetch = (async (input: RequestInfo | URL) => readyFetch(input)) as typeof fetch;
}

const warns: string[] = [];
console.warn = (...args: unknown[]) => {
  warns.push(args.map(String).join(" "));
};

try {
  globalThis.fetch = (async (input: RequestInfo | URL) => readyFetch(input)) as typeof fetch;

  for (const clock of CLOCKS) {
    freezeClock(clock);
    clearTidePredictionCacheForTests();
    clearLastGoodWaterTempForTests();
    await retireCardHours();
    await missLoop(warns);
    await notReadyCheck(warns);
  }

  freezeClock(CLOCKS[0]);
  clearTidePredictionCacheForTests();
  clearLastGoodWaterTempForTests();
  await retireCardHours();

  const waterHour = resolveMorningHour("galveston");
  const cardHour = resolveMorningHour("galveston", undefined, undefined, undefined);
  assert.equal(waterHour.key, cardHour.key);
  assert.equal(waterHour.hourKey, cardHour.hourKey);
  assert.equal(waterHour.dateYmd, cardHour.dateYmd);

  const generatedAt = "2026-12-28T14:13:00.000Z";
  const stored: MorningSnapshot = {
    v: 1,
    yolo: null,
    briefing: {
      kind: "today",
      overall: 6,
      generatedAt,
      area: getArea("galveston"),
      conditions: {
        weather: { windMph: 3, windGustMph: 5, windCardinal: "ENE", wx: "clear", precipChance: 0, sky: "Clear" },
        tides: { source: "noaa", predictedNow: 1.2, hourly: [], nextHiLo: [], stage: "incoming" },
        moon: { phase: 0.6, illumination: 0.72, name: "Waxing gibbous", springNeap: "mid" },
      },
      when: [],
    } as MorningSnapshot["briefing"],
  };

  assert.equal(await snapshotStore().create(waterHour.key, stored), "created");

  const waterSnap = await getMorningSnapshot("galveston");
  const cardSnap = await getMorningSnapshot("galveston", undefined, undefined, undefined);
  assert.equal(waterSnap.briefing.conditions.weather.windMph, 3);
  assert.equal(cardSnap.briefing.conditions.weather.windMph, 3);
  assert.equal(waterSnap.briefing.conditions.weather.windGustMph, 5);
  assert.equal(cardSnap.briefing.conditions.weather.windCardinal, "ENE");
  assert.equal(waterSnap.briefing.conditions.tides.predictedNow, 1.2);
  assert.equal(cardSnap.briefing.conditions.tides.predictedNow, 1.2);
  assert.equal(waterSnap.briefing.generatedAt, generatedAt);
  assert.equal(cardSnap.briefing.generatedAt, generatedAt);
  assert.equal(waterAsOfLine(waterSnap.briefing.generatedAt), "As of 8:13 AM CT");
  assert.equal(waterSnap.briefing.generatedAt, cardSnap.briefing.generatedAt);

  const cardHtml = await renderCard("galveston");
  const waterHtml = renderToStaticMarkup(await WaterLandingPage({ params: Promise.resolve({ id: "galveston" }) }));
  for (const html of [cardHtml, waterHtml]) {
    assert.match(html, /3 mph ENE/);
    assert.match(html, /From ENE/);
    assert.doesNotMatch(html, /Gauge quiet/);
  }

  const recomputed = await getMorningSnapshot("galveston");
  assert.equal(recomputed.briefing.conditions.weather.windMph, 3);
  assert.equal(recomputed.briefing.generatedAt, generatedAt);

  for (const id of CARD_AREAS) {
    const area = getArea(id);
    if (id !== "galveston") {
      const snap: MorningSnapshot = {
        ...stored,
        briefing: { ...stored.briefing, area, generatedAt },
      };
      assert.equal(await snapshotStore().create(resolveMorningHour(id).key, snap), "created");
    }
    const html = await renderCard(id);
    assert.match(html, new RegExp(area.shortName));
    assert.match(html, /3 mph/);
    assert.doesNotMatch(html, /Gauge quiet/);
  }

  console.log("ok water card snapshot");
} finally {
  console.warn = originalWarn;
  globalThis.fetch = originalFetch;
  restoreClock();
}
