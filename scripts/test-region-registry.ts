import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import sitemap from "@/app/sitemap";
import { COAST_HUBS } from "@/lib/coast-hubs";
import { AREAS, AREA_BY_ID, HIDDEN_AREAS, getArea } from "@/lib/data/areas";
import { buildBriefing, chartedWreckSpecies, scoreSpecies } from "@/lib/engine";
import { SPECIES } from "@/lib/data/species";
import { theatersInSet } from "@/lib/data/species-sets";
import { tideGauge } from "@/lib/data/tide-gauges";
import { MONTH_THEATER, REGION_ESSAYS, areasForType, monthLine, monthLineText, type WaterTypeId } from "@/lib/data/fundamentals";
import {
  HUBS,
  LETTER_DESK_IDS,
  REGISTERED_AREA_IDS,
  THEATER_IDS,
  THEATER_META,
  THEATERS,
  WATER_IDS,
  registeredHubAreaIds,
  theaterById,
  theaterIsPublic,
  type TheaterId,
  theaterUsesModeledTide,
  theaterUsesNws,
  wreckSpeciesFor,
  wreckSpeciesFrom,
} from "@/lib/data/theaters";
import { DESK_TITLE_SUFFIX, deskTitle } from "@/lib/desk-title";
import { DESKS } from "@/lib/desks";
import { desksDue } from "@/lib/dispatch";
import { calendarDigestText, morningDigestHtml, morningDigestText } from "@/lib/mail";
import { daysUntilRollover, regsStamp } from "@/lib/regs";
import { salinityCoast } from "@/lib/salinity";
import { timezoneForTheater } from "@/lib/time";
import { sitemapLetterWeeks } from "@/lib/letter-issues";
import { HIGH_DEMAND_WATER_IDS, TEXAS_BAY_WATER_IDS, WATER_PAGES } from "@/lib/water-pages";
import type { Briefing, Conditions } from "@/lib/types";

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
  "America/Chicago": 13,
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

assert.equal(THEATER_IDS.length, 11);
assert.equal(REGISTERED_AREA_IDS.length, 43);
assert.equal(LETTER_DESK_IDS.length, 16);
assert.equal(WATER_IDS.length, 16);
assert.equal(HUBS.length, 12);
assert.deepEqual([...WATER_IDS], [...LETTER_DESK_IDS]);
assert.deepEqual(REGISTERED_AREA_IDS, AREAS.map((area) => area.id));
assert.deepEqual([...LETTER_DESK_IDS], DESKS.map((desk) => desk.areaId));
assert.deepEqual(
  WATER_PAGES.map((page) => page.id),
  [...DESKS.map((desk) => desk.areaId), ...TEXAS_BAY_WATER_IDS, ...HIGH_DEMAND_WATER_IDS],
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
  assert.ok(stamp, theater);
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
  if (area.theater === "texas" || area.theater === "louisiana" || area.theater === "alabama") {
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
const expectedSitemap = new Set<string>([
  "/",
  "/calendar",
  "/join",
  "/method",
  "/species",
  "/fundamentals",
  "/newsletter",
  "/compare",
  "/map",
  ...COAST_HUBS.map((hub) => `/${hub.slug}`),
  ...AREAS.map((area) => `/morning/${area.id}`),
  ...WATER_PAGES.map((page) => page.path),
  ...sitemapLetterWeeks().map((week) => `/newsletter/${week}`),
]);
assert.equal(paths.length, expectedSitemap.size);
assert.deepEqual([...paths].sort(), [...expectedSitemap].sort());
assert.equal(paths.some((path) => /^\/morning\/[^/]+\/\d{4}-\d{2}-\d{2}$/.test(path)), false);
assert.equal(paths.some((path) => path.includes("?")), false);
assert.equal(AREAS.length, 43);
assert.equal(COAST_HUBS.length, 12);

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

const sha = (value: string) => createHash("sha256").update(value).digest("hex");
assert.equal(sha(fixture.morningText), "b06331c175a200a4c8a91e8cc64a40692cdf0a125e6ebe569617da48903948cf");
assert.equal(sha(fixture.calendarText), "7aeba2cf1425cc72de0754dfebf29f937314f71042791707f8498453d2fa7a69");

const hidden = THEATERS.filter((row) => !theaterIsPublic(row.id));
assert.deepEqual(
  hidden.map((row) => row.id),
  [],
);
assert.equal(theaterIsPublic("alabama"), true);
assert.equal(theaterById("alabama").speciesSet, "gulf-louisiana");
assert.equal(theaterById("alabama").flounderSeason, "alabama");
assert.equal(theaterById("alabama").hab, "none");
assert.equal(theaterById("alabama").salinity, false);
assert.equal(theaterById("alabama").river, false);
assert.equal(wreckSpeciesFor("alabama").includes("gt"), false);
assert.deepEqual(
  [...wreckSpeciesFor("alabama")],
  ["red-snapper", "mangrove-snapper", "sheepshead", "cobia", "amberjack"],
);
assert.equal(timezoneForTheater("alabama"), "America/Chicago");
assert.equal(theaterUsesNws("alabama"), true);
assert.equal(theaterUsesModeledTide("alabama"), false);
assert.equal(salinityCoast("alabama"), false);
assert.equal(salinityCoast("texas"), true);
assert.equal(salinityCoast("louisiana"), true);
assert.deepEqual(theatersInSet("gulf-louisiana"), ["louisiana", "alabama"]);
const publicCoastIds = [...THEATER_IDS].sort();
assert.deepEqual(Object.keys(REGION_ESSAYS).sort(), publicCoastIds);
for (let month = 1; month <= 12; month++) {
  assert.deepEqual(Object.keys(MONTH_THEATER[month]).sort(), publicCoastIds, `month ${month}`);
  assert.ok(MONTH_THEATER[month].alabama, `alabama month ${month}`);
}
const alabamaStamp = regsStamp("alabama");
assert.ok(alabamaStamp);
assert.equal(alabamaStamp.url, "https://www.outdooralabama.com/flounder");
assert.match(alabamaStamp.note, /14 in total length/);
assert.match(alabamaStamp.note, /5 a day/);
assert.match(alabamaStamp.note, /month of November/);
assert.equal(daysUntilRollover("alabama") != null, true);
assert.equal(regsStamp("not-a-coast" as TheaterId), null);
assert.equal(daysUntilRollover("not-a-coast" as TheaterId), null);
assert.equal(monthLine(1, "alabama"), MONTH_THEATER[1].alabama);
assert.equal(monthLineText(1, "alabama"), MONTH_THEATER[1].alabama);
assert.notEqual(monthLineText(1, "alabama"), "");
assert.equal(monthLineText(6, "not-a-coast"), "");
for (const id of THEATER_IDS) {
  for (let month = 1; month <= 12; month++) {
    assert.equal(monthLineText(month, id), MONTH_THEATER[month][id], `${id} month ${month}`);
  }
}
const newsletterSource = readFileSync(new URL("../lib/newsletter.ts", import.meta.url), "utf8");
assert.equal(newsletterSource.includes("MONTH_THEATER"), false);
assert.equal(newsletterSource.match(/monthLineText\(week\.month, meta\.theater\)/g)?.length, 2);
const regsSource = readFileSync(new URL("../lib/regs.ts", import.meta.url), "utf8");
assert.equal(regsSource.includes("PublicCoastId"), false);
assert.match(regsSource, /satisfies Record<PublicTheaterId, RegStamp>/);

for (const row of hidden) {
  assert.equal(THEATER_IDS.includes(row.id), false, row.id);
  assert.equal(THEATER_META.some((meta) => meta.id === row.id), false, row.id);
  assert.equal(HUBS.some((hub) => hub.theater === row.id || hub.slug === row.id), false, row.id);
  assert.equal(COAST_HUBS.some((hub) => hub.theater === row.id || hub.slug === row.id), false, row.id);
  assert.equal(paths.includes(`/${row.id}`), false, row.id);
  assert.equal(DESKS.some((desk) => desk.theater === row.id), false, row.id);
  for (const areaId of row.areas) {
    assert.equal(AREAS.some((area) => area.id === areaId), false, areaId);
    assert.equal(AREA_BY_ID[areaId], undefined, areaId);
    assert.equal(getArea(areaId).id, "galveston", areaId);
    assert.equal(paths.includes(`/morning/${areaId}`), false, areaId);
    assert.equal(paths.includes(`/water/${areaId}`), false, areaId);
    assert.equal(DESKS.some((desk) => desk.areaId === areaId), false, areaId);
    assert.equal(WATER_PAGES.some((page) => page.id === areaId), false, areaId);
    assert.equal(LETTER_DESK_IDS.includes(areaId), false, areaId);
  }
}
assert.deepEqual(HIDDEN_AREAS, []);
assert.equal(SPECIES.find((species) => species.id === "redfish")?.theaters.includes("alabama"), true);
assert.equal(SPECIES.find((species) => species.id === "flounder")?.theaters.includes("alabama"), true);
assert.equal(SPECIES.find((species) => species.id === "gt")?.theaters.includes("alabama"), false);
assert.equal(SPECIES.find((species) => species.id === "roosterfish")?.theaters.includes("alabama"), false);
const dueIds = new Set(desksDue(new Date("2026-11-15T18:00:00Z"), true).map((area) => area.id));
for (const id of ["mobile-bay", "dauphin-island", "perdido"]) assert.equal(dueIds.has(id), true, id);

const closedOn = new Date("2026-11-15T18:00:00Z");
const galvestonFlounder = scoreSpecies(AREA_BY_ID.galveston, tideConditions(AREA_BY_ID.galveston), closedOn).find(
  (pick) => pick.species.id === "flounder",
);
assert.equal(galvestonFlounder?.closed, true);

for (const id of ["mobile-bay", "dauphin-island", "perdido"] as const) {
  const area = AREA_BY_ID[id];
  assert.ok(area);
  assert.equal(area.theater, "alabama");
  assert.equal(area.timezone, "America/Chicago");
  assert.equal(typeof area.noaaStation, "string");
  const gauge = tideGauge(area.noaaStation);
  assert.ok(gauge);
  assert.equal(gauge.id, area.noaaStation);
  assert.equal(gauge.name.startsWith("station "), false, area.id);
  const rendered = `${deskTitle(area)}${DESK_TITLE_SUFFIX}`;
  assert.ok(rendered.length <= 65, `${area.id} ${rendered.length} ${rendered}`);
  const copy = [area.name, area.shortName, area.summary, ...area.leadSpecies].join("\n");
  assert.doesNotMatch(copy, /honey hole|rollover|rooster|jacks|\bgt\b|\bbite\b/i, area.id);
  assert.equal(area.leadSpecies.includes("jacks"), false, area.id);
  assert.equal(area.leadSpecies.includes("roosterfish"), false, area.id);
  assert.equal(area.leadSpecies.includes("gt"), false, area.id);
  assert.deepEqual(chartedWreckSpecies(area), [...wreckSpeciesFor("alabama")]);
  const picks = scoreSpecies(area, tideConditions(area), closedOn);
  for (const speciesId of ["redfish", "speckled-trout", "flounder", "sheepshead"] as const) {
    assert.equal(picks.some((pick) => pick.species.id === speciesId), true, `${area.id} ${speciesId}`);
  }
  const flounder = picks.find((pick) => pick.species.id === "flounder");
  assert.equal(flounder?.closed, true, area.id);
  assert.equal(picks.some((pick) => pick.species.id === "roosterfish"), false, area.id);
  assert.equal(picks.some((pick) => pick.species.id === "gt"), false, area.id);
  const jacks = picks.find((pick) => pick.species.id === "jacks");
  assert.equal(jacks?.inPlay, false, area.id);
  const briefing = buildBriefing(area, tideConditions(area), "all", closedOn);
  assert.equal(briefing.area.timezone, "America/Chicago");
  assert.equal(briefing.conditions.tides.source, "noaa");
  assert.match(briefing.why.join("\n"), new RegExp(`NOAA ${area.noaaStation}`));
  assert.equal(Number.isFinite(briefing.overall), true);
  assert.doesNotMatch(briefing.headline, /jack|rooster|trevally/i, area.id);
  assert.doesNotMatch(briefing.headline, /\bbite\b/i, area.id);
  assert.match(briefing.warnings.join("\n"), /closed for the month of November/, area.id);
  assert.doesNotMatch(briefing.warnings.join("\n"), /catch-and-release|hook one/i, area.id);
  assert.doesNotMatch(briefing.warnings.join("\n"), /typically closed|TPWD|LDWF/, area.id);
}

console.log(`ok region registry ${THEATER_IDS.length} coasts, ${AREAS.length} areas, sitemap ${paths.length}`);

function tideConditions(area: { id: string }): Conditions {
  return {
    areaId: area.id,
    waterTempF: 72,
    waterTempSource: "NOAA",
    tides: {
      stage: "incoming",
      rising: true,
      predictedNow: 1.1,
      observedNow: 1.3,
      anomalyFt: 0.2,
      anomalySeries: [],
      rangeTodayFt: 1.4,
      nextHiLo: [],
      hourly: [],
      source: "noaa",
    },
    weather: {
      airF: 70,
      windMph: 10,
      windGustMph: 14,
      windDirDeg: 140,
      windCardinal: "SE",
      pressureMb: 1016,
      pressureTrendMb: 0.2,
      pressureSource: "open-meteo",
      pressureCite: "Open-Meteo modeled",
      precipChance: 10,
      precipIn: 0,
      sky: "Partly cloudy",
      wx: "clouds",
      source: "nws",
      fetchedAt: "2026-11-15T18:00:00.000Z",
    },
    moon: { phase: 0.5, name: "Full", illumination: 0.99, springNeap: "spring" },
    alerts: [],
  };
}
