import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import MorningCardPage from "../app/(cards)/card/page.tsx";
import WaterLandingPage from "../app/(public)/water/[id]/page.tsx";
import { getMorningSnapshot, resolveMorningHour } from "../lib/briefing.ts";
import { getArea } from "../lib/data/areas.ts";
import { snapshotStore, type MorningSnapshot } from "../lib/snapshot-store.ts";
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

const CARD_AREAS = ["galveston", "biscayne", "key-west"] as const;

async function renderCard(area: string) {
  return renderToStaticMarkup(await MorningCardPage({ searchParams: Promise.resolve({ area }) }));
}

const warns: string[] = [];
const warn = console.warn;
console.warn = (...args: unknown[]) => {
  warns.push(args.map(String).join(" "));
};
for (const id of CARD_AREAS) {
  const html = await renderCard(id);
  assert.match(html, new RegExp(getArea(id).shortName));
  assert.doesNotMatch(html, /Gauge quiet/);
  assert.doesNotMatch(html, /already exists/);
  await snapshotStore().retire?.(resolveMorningHour(id).key);
}
console.warn = warn;
assert.ok(warns.some((line) => line.includes(resolveMorningHour("galveston").key) && (line.includes("miss") || line.includes("not-ready"))));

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
