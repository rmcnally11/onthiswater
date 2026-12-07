import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import path from "node:path";
import { dockPostedHomeHref, fuelHref, fuelMailLine } from "../lib/dock-posted.ts";
import {
  LETTER_DESK_IDS,
  REGISTERED_AREA_IDS,
  THEATER_IDS,
  theaterUsesNws,
  WATER_IDS,
  wreckSpeciesFor,
  wreckSpeciesFrom,
} from "../lib/data/theaters.ts";
import { morningHref } from "../lib/hrefs.ts";
import { cavalierHref } from "../lib/cavaliers.ts";

const galveston = fuelHref({ theater: "texas", areaId: "galveston" });
assert.equal(galveston.label, "Galveston posted fuel");
assert.match(galveston.href, /corridor=galveston-bay/);
assert.match(galveston.href, /#board/);
assert.match(galveston.href, /utm_source=onthiswater/);
assert.match(galveston.href, /utm_medium=handoff/);
assert.doesNotMatch(galveston.href, /\/run/);

assert.equal(fuelHref({ theater: "texas", areaId: "sabine" }).label, "Texas posted fuel");
assert.match(fuelHref({ theater: "texas", areaId: "sabine" }).href, /region=texas/);
assert.match(fuelHref({ theater: "texas", areaId: "aransas" }).href, /region=texas/);
assert.match(fuelHref({ theater: "florida", areaId: "key-largo" }).href, /corridor=upper-keys/);
assert.match(fuelHref({ theater: "florida", areaId: "islamorada" }).href, /region=keys/);
assert.match(fuelHref({ theater: "florida", areaId: "key-west" }).href, /region=keys/);
assert.match(fuelHref({ theater: "louisiana", areaId: "venice" }).href, /region=louisiana/);
assert.match(fuelHref({ theater: "florida", areaId: "boca-grande" }).href, /region=west-florida/);
assert.match(fuelHref({ theater: "florida", areaId: "biscayne" }).href, /region=east-florida/);
assert.equal(fuelHref({ theater: "bahamas", areaId: "andros" }).label, "US posted fuel");
assert.match(fuelHref({ theater: "bahamas", areaId: "andros" }).href, /#board/);
assert.doesNotMatch(fuelHref({ theater: "bahamas", areaId: "andros" }).href, /corridor=|region=/);
assert.equal(fuelHref({ theater: "north-carolina", areaId: "hatteras" }).label, "US posted fuel");
assert.equal(fuelHref({ theater: "south-carolina", areaId: "charleston" }).label, "US posted fuel");
assert.equal(fuelHref({ theater: "azores", areaId: "horta" }).label, "US posted fuel");
assert.match(dockPostedHomeHref(), /#board/);
assert.match(dockPostedHomeHref(), /utm_source=onthiswater/);
assert.doesNotMatch(dockPostedHomeHref(), /\/run/);
assert.match(fuelMailLine({ theater: "texas", areaId: "galveston" }), /corridor=galveston-bay/);
assert.doesNotMatch(fuelMailLine({ theater: "texas", areaId: "galveston" }), /\/run/);

assert.equal(morningHref({ areaId: "galveston", theater: "texas" }), "/morning/galveston");
assert.equal(
  morningHref({ areaId: "galveston", theater: "texas", date: "2026-09-04" }),
  "/morning/galveston/2026-09-04",
);
assert.equal(
  morningHref({ areaId: "islamorada", activity: "fly" }),
  "/morning/islamorada?activity=fly",
);
assert.match(cavalierHref(), /coastalcavaliers\.com/);
assert.match(cavalierHref(), /utm_source=onthiswater/);

const root = process.cwd();
const brief = readFileSync(path.join(root, "components/briefing-panel.tsx"), "utf8");
assert.match(brief, /DockPostedHandoff/);
assert.match(brief, /area\.theater/);
assert.match(brief, /area\.id/);

const desk = readFileSync(path.join(root, "components/morning-desk.tsx"), "utf8");
assert.match(desk, /DockPostedHandoff/);
assert.match(desk, /CavalierHandoff/);
assert.match(desk, /This morning on/);
assert.match(desk, /\/morning\//);

const handoff = readFileSync(path.join(root, "components/dock-posted-handoff.tsx"), "utf8");
assert.match(handoff, /What they posted on the pump/);
assert.match(handoff, /marina fuel on this water/);

const footer = readFileSync(path.join(root, "components/site-footer.tsx"), "utf8");
assert.match(footer, /dockPostedHomeHref/);
assert.match(footer, /data-testid="dock-posted-credit"/);
assert.match(footer, /marina fuel on this water/);

const mail = readFileSync(path.join(root, "lib/mail.ts"), "utf8");
assert.match(mail, /fuelMailLine/);
assert.match(mail, /fuelMailHtml/);
assert.doesNotMatch(mail, /\/run\?corridor/);

const robots = readFileSync(path.join(root, "app/robots.ts"), "utf8");
assert.match(robots, /sitemap\.xml/);
assert.match(robots, /SITE_URL/);
assert.doesNotMatch(robots, /siteOrigin/);
assert.doesNotMatch(robots, /https:\/\/onthiswater\.com/);

const sitemap = readFileSync(path.join(root, "app/sitemap.ts"), "utf8");
assert.match(sitemap, /newsletter\/\$\{saturday\}/);
assert.match(sitemap, /\/morning\/\$\{area\.id\}/);
assert.doesNotMatch(sitemap, /\/morning\/\$\{area\.id\}\//);
assert.match(sitemap, /SITE_URL/);
assert.match(sitemap, /contentLastMod/);
assert.doesNotMatch(sitemap, /vercel\.app/);
assert.doesNotMatch(sitemap, /https:\/\/onthiswater\.com/);
assert.doesNotMatch(sitemap, /const lastMod = new Date\(\)/);
assert.doesNotMatch(sitemap, /SITE_BUILD_TIME/);

const desks = readFileSync(path.join(root, "lib/desks.ts"), "utf8");
for (const id of [
  "galveston",
  "venice",
  "islamorada",
  "andros",
  "ascension",
  "san-juan",
  "alphonse",
  "hatteras",
  "morehead-city",
  "wilmington",
  "charleston",
  "hilton-head",
  "myrtle-beach",
  "horta",
  "sao-miguel",
]) {
  assert.match(desks, new RegExp(`areaId: "${id}"`));
}
assert.match(desks, /São Miguel/);

const areas = readFileSync(path.join(root, "lib/data/areas.ts"), "utf8");
assert.match(areas, /id: "hatteras"/);
assert.match(areas, /noaaStation: "8654467"/);
assert.match(areas, /id: "morehead-city"/);
assert.match(areas, /noaaStation: "8656483"/);
assert.match(areas, /id: "wilmington"/);
assert.match(areas, /noaaStation: "8658163"/);
assert.match(areas, /id: "charleston"/);
assert.match(areas, /noaaStation: "8665530"/);
assert.match(areas, /id: "hilton-head"/);
assert.match(areas, /noaaStation: "8670870"/);
assert.match(areas, /id: "myrtle-beach"/);
assert.match(areas, /noaaStation: "8661070"/);
assert.match(areas, /id: "horta"/);
assert.match(areas, /id: "sao-miguel"/);

const theaters = readFileSync(path.join(root, "lib/data/theaters.ts"), "utf8");
assert.match(theaters, /"north-carolina"/);
assert.match(theaters, /"south-carolina"/);
assert.match(theaters, /id: "azores"[\s\S]*?tide: "modeled"/);
assert.equal(wreckSpeciesFor("not-a-coast").includes("gt"), false);
assert.deepEqual(wreckSpeciesFrom(undefined), []);
assert.deepEqual(wreckSpeciesFrom({ wreckSpecies: [] }), []);
assert.deepEqual([...wreckSpeciesFor("seychelles")], ["gt", "tuna"]);
for (const id of THEATER_IDS) {
  if (id !== "seychelles") assert.equal(wreckSpeciesFor(id).includes("gt"), false, id);
}

const hubs = readFileSync(path.join(root, "lib/coast-hubs.ts"), "utf8");
assert.match(hubs, /"north-carolina"/);
assert.match(hubs, /"south-carolina"/);
assert.match(hubs, /"azores"/);

await register("./alias-hook.mjs", import.meta.url);
const { AREAS, AREA_BY_ID, usesModeledOcean } = await import("../lib/data/areas.ts");
const { DESKS } = await import("../lib/desks.ts");
const { deskRegionLabel } = await import("../lib/desk-title.ts");
const { timezoneForTheater } = await import("../lib/time.ts");
const { calendarDigestText, morningDigestText } = await import("../lib/mail.ts");

assert.deepEqual(REGISTERED_AREA_IDS, AREAS.map((area: { id: string }) => area.id));
assert.deepEqual(LETTER_DESK_IDS, DESKS.map((desk: { areaId: string }) => desk.areaId));
assert.deepEqual([...WATER_IDS], [...LETTER_DESK_IDS]);

const modeled = new Set(["bahamas", "mexico", "seychelles", "azores"]);
const nws = new Set(["texas", "louisiana", "alabama", "florida", "puerto-rico", "north-carolina", "south-carolina"]);
const region: Record<string, string> = {
  texas: "TX",
  louisiana: "LA",
  alabama: "AL",
  florida: "FL",
  bahamas: "Bahamas",
  mexico: "Mexico",
  "puerto-rico": "Puerto Rico",
  seychelles: "Seychelles",
  "north-carolina": "NC",
  "south-carolina": "SC",
  azores: "Azores",
};
const zone: Record<string, string> = {
  texas: "America/Chicago",
  louisiana: "America/Chicago",
  alabama: "America/Chicago",
  florida: "America/New_York",
  bahamas: "America/Nassau",
  mexico: "America/Cancun",
  "puerto-rico": "America/Puerto_Rico",
  seychelles: "Indian/Mahe",
  "north-carolina": "America/New_York",
  "south-carolina": "America/New_York",
  azores: "Atlantic/Azores",
};
for (const id of THEATER_IDS) {
  assert.equal(deskRegionLabel(id), region[id], id);
  assert.equal(timezoneForTheater(id), zone[id], id);
  assert.equal(theaterUsesNws(id), nws.has(id), id);
}
for (const area of AREAS) {
  assert.equal(usesModeledOcean(area), modeled.has(area.theater), area.id);
}

function sampleBriefing(areaId: string) {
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
  };
}

const sampleIds = ["galveston", "islamorada", "alphonse", "hatteras", "ascension"];
const morningText = morningDigestText(sampleIds.map((id: string) => ({ briefing: sampleBriefing(id) })));
const month = {
  year: 2026,
  month: 10,
  label: "October 2026",
  days: [
    {
      date: "2026-10-17",
      score: 7.4,
      confidence: "forecast",
      drivers: ["Incoming tide"],
      bestWindow: "First light",
      amazing: false,
      yolo: true,
      moon: { name: "Waxing gibbous", glyph: "🌔", phase: 0.6, illumination: 0.72, springNeap: "mid" },
      tides: [{ type: "H", time: "6:12a", height: 1.4 }],
      tideRangeFt: 1.4,
      windMph: 12,
      precipChance: 10,
      wx: "clouds",
    },
  ],
};
const calendarText = calendarDigestText(sampleIds.map((id: string) => ({ area: AREA_BY_ID[id], month })));
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
assert.equal(sha(morningText), "b06331c175a200a4c8a91e8cc64a40692cdf0a125e6ebe569617da48903948cf");
assert.equal(sha(calendarText), "7aeba2cf1425cc72de0754dfebf29f937314f71042791707f8498453d2fa7a69");
assert.match(morningText, /7\.4 \/ 10/);
assert.match(morningText, /Scores are 1–10, not a bite\./);
assert.match(calendarText, /Scores are 1–10, not a bite\./);

console.log("dock-posted sister tests passed");
