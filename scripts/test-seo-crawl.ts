import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import type { Metadata } from "next";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { morningDateRobots } from "@/lib/morning-index";
import { sitemapLetterWeeks } from "@/lib/letter-issues";
import { canonicalPathForQuery, hasDateOrActivityQuery } from "@/lib/seo";
import { COAST_HUBS } from "@/lib/coast-hubs";
import { AREAS } from "@/lib/data/areas";
import { LETTER_DESK_IDS } from "@/lib/data/theaters";
import { WATER_PAGES } from "@/lib/water-pages";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const nextResolver = `
export async function resolve(specifier, context, nextResolve) {
  if (
    specifier.startsWith("next/") &&
    !specifier.endsWith(".js") &&
    !specifier.endsWith(".json") &&
    !specifier.endsWith(".css")
  ) {
    return nextResolve(specifier + ".js", context);
  }
  if (specifier.endsWith(".css")) {
    return { url: "data:text/javascript,export {}", shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
`;
await register(`data:text/javascript,${encodeURIComponent(nextResolver)}`);

const { generateMetadata: homeMetadata } = await import("../app/(public)/page.tsx");
const { generateMetadata: calendarMetadata } = await import("../app/(public)/calendar/page.tsx");

const SITE = "https://www.onthiswater.com";

function canonical(meta: Metadata) {
  const value = meta.alternates?.canonical;
  assert.equal(typeof value, "string");
  return value;
}

assert.equal(hasDateOrActivityQuery({}), false);
assert.equal(hasDateOrActivityQuery({ date: "" }), true);
assert.equal(hasDateOrActivityQuery({ activity: "" }), true);
assert.equal(hasDateOrActivityQuery({ date: "2026-12-08", activity: "fly" }), true);
assert.equal(
  canonicalPathForQuery("/water/galveston", { date: "2026-12-08", activity: "fly" }),
  "/water/galveston",
);
assert.equal(
  canonicalPathForQuery("/calendar?area=galveston&theater=texas", { activity: "fly" }),
  "/calendar",
);
assert.equal(
  canonicalPathForQuery("/calendar?area=galveston&theater=texas", {}),
  "/calendar?area=galveston&theater=texas",
);

const homeVariant = await homeMetadata({
  searchParams: Promise.resolve({ date: "2026-12-08", activity: "fly" }),
});
assert.equal(canonical(homeVariant), `${SITE}/`);

const homeDatedArea = await homeMetadata({
  searchParams: Promise.resolve({ area: "galveston", date: "2026-12-08" }),
});
assert.equal(canonical(homeDatedArea), `${SITE}/`);

const homeActivity = await homeMetadata({
  searchParams: Promise.resolve({ area: "galveston", activity: "fly" }),
});
assert.equal(canonical(homeActivity), `${SITE}/`);

const homeArea = await homeMetadata({
  searchParams: Promise.resolve({ area: "galveston" }),
});
assert.equal(canonical(homeArea), `${SITE}/morning/galveston`);

const calendarVariant = await calendarMetadata({
  searchParams: Promise.resolve({ area: "galveston", date: "2026-12-08", activity: "fly" }),
});
assert.equal(canonical(calendarVariant), `${SITE}/calendar`);

const calendarArea = await calendarMetadata({
  searchParams: Promise.resolve({ area: "galveston" }),
});
assert.equal(canonical(calendarArea), `${SITE}/calendar?area=galveston&theater=texas`);

const waterSource = read("app/(public)/water/[id]/page.tsx");
assert.match(waterSource, /path: page\.path/);
assert.doesNotMatch(waterSource, /searchParams/);
for (const page of WATER_PAGES) assert.equal(page.path.includes("?"), false, page.path);

const morningSource = read("app/(app)/morning/[area]/[date]/page.tsx");
assert.match(morningSource, /morningDateRobots\(date\)/);

const noon = new Date("2026-12-07T18:00:00Z");
assert.deepEqual(morningDateRobots("2026-12-07", noon), { index: true, follow: true });
assert.deepEqual(morningDateRobots("2026-11-30", noon), { index: true, follow: true });
assert.deepEqual(morningDateRobots("2026-11-29", noon), { index: false, follow: true });
assert.deepEqual(morningDateRobots("2026-12-21", noon), { index: true, follow: true });
assert.deepEqual(morningDateRobots("2026-12-22", noon), { index: false, follow: true });
assert.deepEqual(morningDateRobots("2027-06-01", noon), { index: false, follow: true });

const robotsFile = robots();
const rules = Array.isArray(robotsFile.rules) ? robotsFile.rules : [robotsFile.rules];
const disallow = rules[0]?.disallow;
assert.deepEqual(disallow, ["/api/", "/card", "/enter", "/book"]);
assert.equal(String(robotsFile.sitemap).endsWith("/sitemap.xml"), true);

const urls = sitemap().map((row) => row.url);
const paths = urls.map((url) => new URL(url).pathname);
assert.ok(urls.every((url) => !url.includes("?")));
assert.ok(paths.every((path) => !/^\/morning\/[^/]+\/\d{4}-\d{2}-\d{2}$/.test(path)));
const expected =
  9 + COAST_HUBS.length + AREAS.length + WATER_PAGES.length + sitemapLetterWeeks().length;
assert.equal(paths.length, expected);
assert.equal(AREAS.length, 43);
assert.equal(COAST_HUBS.length, 12);
assert.equal(WATER_PAGES.length, 22);
assert.equal(paths.includes("/newsletter"), true);
assert.equal(paths.includes("/morning/galveston"), true);
assert.equal(paths.includes("/texas"), true);

const llms = read("public/llms.txt");
assert.match(llms, /conditions instrument for sight-fishing waters/);
assert.match(llms, /not a bite report/);
assert.match(llms, /The Good Pirate's Almanac/);
assert.match(llms, /https:\/\/thegoodpiratesalmanac\.substack\.com/);
assert.match(llms, /https:\/\/www\.onthiswater\.com\/newsletter\/2026-08-22/);
for (const path of [
  "/",
  "/calendar",
  "/compare",
  "/map",
  ...LETTER_DESK_IDS.map((id) => `/water/${id}`),
]) {
  const url = path === "/" ? `${SITE}/` : `${SITE}${path}`;
  assert.equal(llms.includes(url), true, url);
}
assert.equal(llms.includes("/morning"), false);
assert.equal(llms.includes("?"), false);
assert.equal(/score/i.test(llms), false);
assert.equal(/honey/i.test(llms), false);
assert.equal(/rollover/i.test(llms), false);
assert.equal(/bite/i.test(llms.replaceAll("not a bite report", "")), false);

const briefingSource = read("components/briefing-panel.tsx");
assert.match(briefingSource, /import \{ waterPageById \} from "@\/lib\/water-pages";/);
assert.match(briefingSource, /waterPageById\(area\.id\)/);
assert.match(briefingSource, /\{waterPage \? \(/);
assert.match(briefingSource, /href=\{waterPage\.path\}/);
assert.match(briefingSource, /<JoinStrip areaId=\{area\.id\} \/>/);
const waterReportLabel = "{waterPage.waterName} fishing report";
assert.equal(briefingSource.includes(waterReportLabel), true);
assert.equal(/\d/.test(waterReportLabel), false);
assert.equal(/bite/i.test(waterReportLabel), false);
assert.equal(/honey hole/i.test(waterReportLabel), false);
assert.equal(/Rollover/.test(waterReportLabel), false);

console.log(`ok seo crawl; sitemap ${paths.length}`);
