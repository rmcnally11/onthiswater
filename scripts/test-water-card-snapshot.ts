import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getMorningSnapshot, resolveMorningHour } from "../lib/briefing.ts";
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

assert.match(waterSrc, /getMorningSnapshot\(area\.id\)/);
assert.match(cardSrc, /getMorningSnapshot\(area\.id, undefined, undefined, q\.h\)/);
assert.match(briefingSrc, /readOrCreate\(/);
assert.match(briefingSrc, /snapshotStore\(\)/);
assert.match(storeSrc, /head\(/);
assert.match(storeSrc, /BlobNotFoundError/);
assert.match(storeSrc, /next: \{ revalidate: WATER_PAGE_REVALIDATE_S \}/);
assert.doesNotMatch(storeSrc, /_nextOriginalFetch/);
assert.doesNotMatch(storeSrc, /token\.split/);
assert.doesNotMatch(storeSrc, /blob\.vercel-storage\.com/);
assert.match(waterSrc, /waterAsOfLine\(briefing\?\.generatedAt\)/);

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
    area: { id: "galveston", noaaStation: "8771450" },
    conditions: {
      weather: { windMph: 3, windGustMph: 5, windCardinal: "ENE" },
      tides: { source: "noaa", predictedNow: 1.2 },
    },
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

const recomputed = await getMorningSnapshot("galveston");
assert.equal(recomputed.briefing.conditions.weather.windMph, 3);
assert.equal(recomputed.briefing.generatedAt, generatedAt);

console.log("ok water card snapshot");
