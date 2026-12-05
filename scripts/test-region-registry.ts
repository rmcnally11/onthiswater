import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import sitemap from "@/app/sitemap";
import { COAST_HUBS } from "@/lib/coast-hubs";
import { AREAS, AREA_BY_ID } from "@/lib/data/areas";
import { chartedWreckSpecies } from "@/lib/engine";
import { SPECIES } from "@/lib/data/species";
import { MONTH_THEATER, REGION_ESSAYS, areasForType, type WaterTypeId } from "@/lib/data/fundamentals";
import {
  HUBS,
  LETTER_DESK_IDS,
  REGISTERED_AREA_IDS,
  THEATER_IDS,
  WATER_IDS,
  registeredHubAreaIds,
  theaterById,
  theaterUsesModeledTide,
  wreckSpeciesFor,
  wreckSpeciesFrom,
} from "@/lib/data/theaters";
import { DESK_TITLE_SUFFIX, deskTitle } from "@/lib/desk-title";
import { DESKS } from "@/lib/desks";
import { desksDue } from "@/lib/dispatch";
import { calendarDigestText, morningDigestHtml, morningDigestText } from "@/lib/mail";
import { regsStamp } from "@/lib/regs";
import { WATER_PAGES } from "@/lib/water-pages";
import type { Briefing } from "@/lib/types";

const RESERVED = new Set([
  "book",
  "calendar",
  "card",
  "compare",
  "enter",
  "for-the-letter",
  "fundamentals",
  "join",
  "map",
  "method",
  "morning",
  "newsletter",
  "species",
  "water",
  "api",
]);

/** Hub titles already over 60 with the site suffix. A new landing may not join this list. */
const GRANDFATHERED_HUBS = new Set([
  "louisiana",
  "florida",
  "keys",
  "bahamas",
  "puerto-rico",
  "seychelles",
  "north-carolina",
  "south-carolina",
]);

const ZONE_COUNTS: Record<string, number> = {
  "America/Chicago": 10,
  "America/New_York": 14,
  "America/Nassau": 4,
  "America/Cancun": 2,
  "America/Mazatlan": 2,
  "America/Puerto_Rico": 3,
  "Indian/Mahe": 3,
  "Atlantic/Azores": 2,
};

type Surface = {
  deskTitles: Array<{ id: string; title: string }>;
  hubs: Array<{
    slug: string;
    theater: string;
    title: string;
    h1: string;
    kicker: string;
    intro: string;
    waters: string[];
  }>;
  waters: Array<{
    id: string;
    path: string;
    waterName: string;
    title: string;
    description: string;
    h1: string;
    kicker: string;
    explainer: string;
  }>;
  species: Array<{ id: string; role: string; theaters: string[] }>;
  structure: Record<string, Record<string, string[]>>;
  morningText: string;
  morningHtml: string;
  calendarText: string;
};

const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/region-surface.json", import.meta.url), "utf8"),
) as Surface;

assert.equal(THEATER_IDS.length, 10);
assert.equal(REGISTERED_AREA_IDS.length, 40);
assert.equal(LETTER_DESK_IDS.length, 15);
assert.equal(WATER_IDS.length, 15);
assert.equal(HUBS.length, 11);
assert.deepEqual([...WATER_IDS], [...LETTER_DESK_IDS]);
assert.deepEqual(REGISTERED_AREA_IDS, AREAS.map((area) => area.id));
assert.deepEqual([...LETTER_DESK_IDS], DESKS.map((desk) => desk.areaId));
assert.deepEqual(
  WATER_PAGES.map((page) => page.id),
  DESKS.map((desk) => desk.areaId),
);

const hubSlugs = HUBS.map((hub) => hub.slug);
assert.equal(new Set(hubSlugs).size, hubSlugs.length);
assert.deepEqual(
  COAST_HUBS.map((hub) => hub.slug),
  [...hubSlugs],
);
for (const hub of HUBS) {
  assert.equal(RESERVED.has(hub.slug), false, hub.slug);
  assert.deepEqual(
    COAST_HUBS.find((row) => row.slug === hub.slug)?.waters.map((area) => area.id),
    [...registeredHubAreaIds(hub.slug)],
    hub.slug,
  );
}
for (const theater of THEATER_IDS) {
  assert.equal(
    HUBS.some((hub) => hub.slug === theater && hub.theater === theater),
    true,
    theater,
  );
  const row = theaterById(theater);
  assert.ok(row.regionLabel);
  assert.ok(row.timezone);
  assert.ok(row.letterDesks.length >= 1, theater);
  const essay = REGION_ESSAYS[theater];
  assert.ok(essay.title && essay.dek && essay.body, theater);
  for (let month = 1; month <= 12; month++) {
    assert.ok(MONTH_THEATER[month][theater], `${theater} month ${month}`);
  }
  const stamp = regsStamp(theater);
  assert.ok(stamp.book && stamp.url && stamp.note, theater);
  for (const areaId of row.areas) {
    assert.equal(AREA_BY_ID[areaId]?.theater, theater, areaId);
  }
  for (const deskId of row.letterDesks) {
    assert.equal(row.areas.includes(deskId), true, deskId);
    assert.ok(WATER_PAGES.some((page) => page.id === deskId && page.path === `/water/${deskId}`), deskId);
  }
  const wrecks = wreckSpeciesFor(theater);
  if (theater === "seychelles") assert.deepEqual([...wrecks], ["gt", "tuna"]);
  else assert.equal(wrecks.includes("gt"), false, theater);
}
for (const area of AREAS) {
  assert.deepEqual(chartedWreckSpecies(area), [...wreckSpeciesFor(area.theater)], area.id);
}
assert.deepEqual(wreckSpeciesFrom(undefined), []);
assert.deepEqual(wreckSpeciesFrom({ wreckSpecies: [] }), []);

for (const area of AREAS) {
  if (theaterUsesModeledTide(area.theater)) assert.equal(area.noaaStation, null, area.id);
  else assert.equal(typeof area.noaaStation, "string", area.id);
  assert.equal(area.leadSpecies.includes("jacks"), false, area.id);
  assert.equal(area.offshoreLead?.includes("jacks") ?? false, false, area.id);
  if (area.theater === "texas" || area.theater === "louisiana") {
    assert.equal(area.leadSpecies.includes("roosterfish"), false, area.id);
    assert.equal(area.offshoreLead?.includes("roosterfish") ?? false, false, area.id);
  }
  if (area.theater !== "seychelles") {
    assert.equal(area.leadSpecies.includes("gt"), false, area.id);
    assert.equal(area.offshoreLead?.includes("gt") ?? false, false, area.id);
  }
}

const islamorada = AREA_BY_ID.islamorada;
const islamoradaPage = WATER_PAGES.find((page) => page.id === "islamorada");
assert.ok(islamorada && islamoradaPage);
const islamoradaCopy = [islamorada.name, islamorada.summary, islamoradaPage.waterName, islamoradaPage.title, islamoradaPage.description, islamoradaPage.h1, islamoradaPage.kicker, islamoradaPage.explainer].join("\n");
assert.doesNotMatch(islamoradaCopy, /key largo/i);
assert.doesNotMatch(islamoradaCopy, /flamingo/i);

for (const hub of COAST_HUBS) {
  const rendered = `${hub.title}${DESK_TITLE_SUFFIX}`;
  if (!GRANDFATHERED_HUBS.has(hub.slug)) {
    assert.ok(rendered.length <= 60, `${hub.slug} ${rendered.length} ${rendered}`);
  }
  assert.doesNotMatch(`${hub.title}\n${hub.h1}\n${hub.kicker}\n${hub.intro}`, /honey hole|rollover pass/i);
}

const paths = sitemap().map((row) => new URL(row.url).pathname);
assert.equal(paths.length, 646);
for (const hub of HUBS) assert.equal(paths.includes(`/${hub.slug}`), true, hub.slug);
for (const areaId of REGISTERED_AREA_IDS) assert.equal(paths.includes(`/morning/${areaId}`), true, areaId);
for (const waterId of WATER_IDS) assert.equal(paths.includes(`/water/${waterId}`), true, waterId);

const due = desksDue(new Date("2026-10-17T15:00:00Z"), true).map((area) => area.id);
assert.deepEqual(due, [...REGISTERED_AREA_IDS]);

const zoneCounts: Record<string, number> = {};
for (const area of AREAS) zoneCounts[area.timezone] = (zoneCounts[area.timezone] ?? 0) + 1;
assert.deepEqual(zoneCounts, ZONE_COUNTS);

const calendarMonth = {
  year: 2026,
  month: 10,
  label: "October 2026",
  days: [
    {
      date: "2026-10-17",
      score: 7.4,
      confidence: "forecast" as const,
      drivers: ["Incoming tide"],
      bestWindow: "First light",
      amazing: false,
      yolo: true,
      moon: { name: "Waxing gibbous", glyph: "🌔", phase: 0.6, illumination: 0.72, springNeap: "mid" as const },
      tides: [{ type: "H" as const, time: "6:12a", height: 1.4 }],
      tideRangeFt: 1.4,
      windMph: 12,
      precipChance: 10,
      wx: "clouds" as const,
    },
  ],
};
const calendarText = calendarDigestText(AREAS.map((area) => ({ area, month: calendarMonth })));
let cursor = 0;
for (const area of AREAS) {
  const at = calendarText.indexOf(area.name, cursor);
  assert.ok(at >= cursor, area.id);
  cursor = at + area.name.length;
}

assert.deepEqual(
  AREAS.map((area) => ({ id: area.id, title: deskTitle(area) })),
  fixture.deskTitles,
);
assert.deepEqual(
  COAST_HUBS.map((hub) => ({
    slug: hub.slug,
    theater: hub.theater,
    title: hub.title,
    h1: hub.h1,
    kicker: hub.kicker,
    intro: hub.intro,
    waters: hub.waters.map((area) => area.id),
  })),
  fixture.hubs,
);
assert.deepEqual(
  WATER_PAGES.map((page) => ({
    id: page.id,
    path: page.path,
    waterName: page.waterName,
    title: page.title,
    description: page.description,
    h1: page.h1,
    kicker: page.kicker,
    explainer: page.explainer,
  })),
  fixture.waters,
);
assert.deepEqual(
  SPECIES.map((species) => ({ id: species.id, role: species.role, theaters: species.theaters })),
  fixture.species,
);

const types: WaterTypeId[] = ["marsh", "skinny", "sight", "offshore", "structure", "fly", "spin", "wade", "skiff"];
const structure: Record<string, Record<string, string[]>> = {};
for (const type of types) {
  structure[type] = {};
  for (const theater of ["all", ...THEATER_IDS] as const) {
    structure[type][theater] = areasForType(type, theater).map((area) => area.id);
  }
}
assert.deepEqual(structure, fixture.structure);

function sampleBriefing(areaId: string): Briefing {
  const area = AREA_BY_ID[areaId];
  return {
    area,
    activity: "all",
    generatedAt: "2026-10-17T12:00:00.000Z",
    forDate: "2026-10-17",
    kind: "today",
    confidence: "high",
    overall: 7.4,
    headline: `${area.shortName} this morning.`,
    where: [],
    when: [],
    why: ["Tide is incoming."],
    species: [],
    conditions: {
      areaId: area.id,
      waterTempF: 78.4,
      waterTempSource: "NOAA",
      tides: {
        stage: "incoming",
        anomalyFt: 0.4,
        source: area.noaaStation ? "noaa" : "modeled",
        hourly: [],
        nextHiLo: [],
        predictedNow: 1.2,
        rangeFt: 1.4,
        station: area.noaaStation,
      },
      weather: {
        airF: 80,
        windMph: 12,
        windGustMph: 16,
        windDirDeg: 140,
        windCardinal: "SE",
        pressureMb: 1016,
        pressureTrendMb: 0.4,
        pressureSource: "open-meteo",
        pressureCite: "Open-Meteo modeled",
        precipChance: 10,
        precipIn: 0,
        sky: "Partly cloudy",
        wx: "clouds",
        source: "open-meteo",
        fetchedAt: "2026-10-17T12:00:00.000Z",
      },
      moon: { phase: 0.6, name: "Waxing gibbous", illumination: 0.72, springNeap: "mid" },
    },
    warnings: ["The score is not a safety brief."],
    access: [],
    legal: [],
  } as Briefing;
}

const sampleIds = ["galveston", "islamorada", "alphonse", "hatteras", "ascension"];
const morningRows = sampleIds.map((id) => ({ briefing: sampleBriefing(id) }));
assert.equal(morningDigestText(morningRows), fixture.morningText);
assert.equal(
  morningDigestHtml(morningRows, { origin: "https://www.onthiswater.com" }),
  fixture.morningHtml,
);
assert.equal(
  calendarDigestText(sampleIds.map((id) => ({ area: AREA_BY_ID[id], month: calendarMonth }))),
  fixture.calendarText,
);
assert.match(fixture.morningText, /7\.4 \/ 10/);
assert.match(fixture.morningText, /Scores are 1–10, not a bite\./);
assert.match(fixture.calendarText, /Scores are 1–10, not a bite\./);

console.log(`ok region registry ${THEATER_IDS.length} coasts, ${AREAS.length} areas, sitemap ${paths.length}`);
