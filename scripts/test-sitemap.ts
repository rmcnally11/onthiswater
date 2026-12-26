import assert from "node:assert/strict";
import sitemap from "@/app/sitemap";
import { COAST_HUBS } from "@/lib/coast-hubs";
import { AREAS } from "@/lib/data/areas";
import { HIGH_DEMAND_WATER_IDS, TEXAS_BAY_WATER_IDS, WATER_PAGES, waterPageById } from "@/lib/water-pages";
import { contentLastMod } from "@/lib/archive-paths";
import { sitemapLetterWeeks } from "@/lib/letter-issues";
import { mostRecentSaturday } from "@/lib/time";

const now = new Date();
const rows = sitemap();
const urls = rows.map((row) => row.url);
const paths = urls.map((url) => new URL(url).pathname);

assert.equal(new Set(urls).size, urls.length, "sitemap URLs are unique");
assert.ok(urls.every((url) => url.startsWith("https://www.onthiswater.com/")));
assert.ok(urls.every((url) => !url.startsWith("https://onthiswater.com/")));
assert.ok(urls.every((url) => !url.includes("?")), "sitemap URLs have no query");
assert.ok(
  paths.every((path) => !/^\/morning\/[^/]+\/\d{4}-\d{2}-\d{2}$/.test(path)),
  "sitemap has no dated morning URLs",
);

const expected = new Set<string>([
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
  ...sitemapLetterWeeks(now).map((week) => `/newsletter/${week}`),
]);

assert.equal(COAST_HUBS.length, 12);
assert.equal(AREAS.length, 43);
assert.equal(paths.includes("/morning"), false);
assert.equal(paths.includes(`/newsletter/${mostRecentSaturday(now)}`), false);
assert.equal(paths.includes("/newsletter"), true);
assert.equal(paths.includes("/join"), true);

for (const path of expected) assert.equal(paths.includes(path), true, path);

assert.equal(paths.length, expected.size);
assert.deepEqual([...paths].sort(), [...expected].sort());

const galvestonLanding = rows.find((row) => row.url === "https://www.onthiswater.com/water/galveston");
assert.ok(galvestonLanding);
assert.equal(galvestonLanding.changeFrequency, "hourly");
assert.equal(galvestonLanding.priority, 0.8);

assert.equal(TEXAS_BAY_WATER_IDS.length, 6);
for (const id of TEXAS_BAY_WATER_IDS) {
  const url = `https://www.onthiswater.com/water/${id}`;
  assert.equal(urls.filter((row) => row === url).length, 1, url);
  const row = rows.find((entry) => entry.url === url);
  assert.ok(row, url);
  assert.equal(row.changeFrequency, galvestonLanding.changeFrequency, url);
  assert.equal(row.priority, galvestonLanding.priority, url);
  assert.equal(url.includes("?"), false, url);
  assert.equal(paths.includes(`/water/${id}?date=`), false, id);
  assert.equal(
    paths.some((path) => path.startsWith(`/water/${id}?`)),
    false,
    id,
  );
  assert.equal(
    paths.some((path) => path.startsWith(`/morning/${id}/`)),
    false,
    id,
  );

  const page = waterPageById(id);
  assert.ok(page, id);
  const searchPlace =
    id === "aransas" ? "Aransas Bay" : id === "baffin" ? "Baffin Bay" : page.waterName;
  assert.equal(page.title, `${searchPlace} fishing report: tide & wind`, page.title);
  assert.ok(page.title.length < 60, `${page.title.length} ${page.title}`);
  assert.match(page.title, / fishing report: tide & wind$/);
  assert.ok(page.description.length >= 120 && page.description.length <= 160, page.description);
  assert.match(page.description, /live wind, tide, and go or wait read/i);
  assert.match(page.description, /updated each morning/);
  assert.equal(
    page.description.endsWith("This page reads conditions on that water, not a bite."),
    true,
    page.description,
  );
}

assert.equal(
  urls.some((url) => /\/water\/(sabine|matagorda|aransas|corpus|baffin|lower-laguna)\?/.test(url)),
  false,
);
assert.equal(HIGH_DEMAND_WATER_IDS.length, 2);
for (const id of HIGH_DEMAND_WATER_IDS) {
  const url = `https://www.onthiswater.com/water/${id}`;
  assert.equal(urls.filter((row) => row === url).length, 1, url);
  const row = rows.find((entry) => entry.url === url);
  assert.ok(row, url);
  assert.equal(row.changeFrequency, "hourly", url);
  assert.equal(row.priority, 0.8, url);
  assert.equal(url.includes("?"), false, url);
  assert.equal(row.lastModified, undefined, url);
}

assert.equal(WATER_PAGES.length, 24);

for (const row of rows) {
  const path = new URL(row.url).pathname;
  const dated = path.match(/^\/newsletter\/(\d{4}-\d{2}-\d{2})$/);
  if (dated) {
    assert.equal(row.lastModified instanceof Date, true, path);
    assert.equal((row.lastModified as Date).toISOString(), contentLastMod(dated[1]).toISOString(), path);
  } else {
    assert.equal(row.lastModified, undefined, path);
  }
}

console.log(`ok sitemap ${urls.length}`);
