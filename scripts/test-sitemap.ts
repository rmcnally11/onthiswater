import assert from "node:assert/strict";
import sitemap from "@/app/sitemap";
import { WATER_PAGES } from "@/lib/water-pages";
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
assert.ok(paths.every((path) => !path.startsWith("/morning")), "sitemap has no morning URLs");

const expected = new Set<string>([
  "/",
  "/calendar",
  "/compare",
  "/map",
  ...WATER_PAGES.map((page) => page.path),
  ...sitemapLetterWeeks(now).map((week) => `/newsletter/${week}`),
]);

assert.equal(paths.includes("/morning"), false);
assert.equal(paths.includes(`/newsletter/${mostRecentSaturday(now)}`), false);
assert.equal(paths.includes("/join"), false);
assert.equal(paths.includes("/newsletter"), false);

for (const path of expected) assert.equal(paths.includes(path), true, path);

assert.equal(paths.length, expected.size);
assert.deepEqual([...paths].sort(), [...expected].sort());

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
