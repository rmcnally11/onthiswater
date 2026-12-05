import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AREAS } from "@/lib/data/areas";
import { REGISTERED_AREA_IDS } from "@/lib/data/theaters";
import { DESK_TITLE_SUFFIX, deskRegionLabel, deskTitle } from "@/lib/desk-title";
import { formatYmdLong } from "@/lib/time";

assert.equal(AREAS.length, REGISTERED_AREA_IDS.length);
assert.equal(DESK_TITLE_SUFFIX, " — On This Water");

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const undatedPage = read("app/(app)/morning/[area]/page.tsx");
const datedPage = read("app/(app)/morning/[area]/[date]/page.tsx");
const alt = "imageAlt: `${area.name} tide`";

assert.match(read("app/layout.tsx"), /template: "%s — On This Water"/);
assert.match(undatedPage, /const title = deskTitle\(area\)/);
assert.match(datedPage, /const title = deskTitle\(area, when\)/);
assert.equal(undatedPage.split(alt).length - 1, 2);
assert.equal(datedPage.split(alt).length - 1, 3);
assert.match(undatedPage, /This morning on \$\{area\.shortName\}\. Live NOAA tides and wind/);
assert.match(datedPage, /This morning on \$\{area\.shortName\}, \$\{when\}\. Live NOAA tides and wind/);
assert.equal(undatedPage.includes("this morning — tide, wind, go or wait"), false);
assert.equal(datedPage.includes("— tide and wind"), false);

const longWhen = formatYmdLong("2026-09-30", "America/Chicago");
const shortDay = formatYmdLong("2026-09-02", "America/Chicago");
assert.equal(longWhen, "Wednesday, September 30");

const areaById = (id: string) => {
  const area = AREAS.find((item) => item.id === id);
  assert.ok(area, id);
  return area;
};

const sabine = areaById("sabine");
assert.equal(deskTitle(sabine), "Sabine Lake, TX tide & wind forecast");
assert.equal(
  deskTitle(sabine, formatYmdLong("2026-11-30", sabine.timezone)),
  "Sabine Lake, TX tide & wind — Monday, November 30",
);
assert.equal(deskTitle(areaById("lower-laguna")), "Lower Laguna Madre, TX tide & wind forecast");
assert.equal(deskTitle(areaById("aransas")), "Aransas / Copano / Redfish, TX tide & wind");
assert.equal(deskTitle(areaById("parguera"), longWhen), "La Parguera / southwest, Puerto Rico tide — 9/30");
assert.equal(deskTitle(sabine, longWhen), "Sabine Lake, TX tide — Wednesday, September 30");

let maxChars = 0;
for (const area of AREAS) {
  const region = deskRegionLabel(area.theater);
  const rendered = `${deskTitle(area)}${DESK_TITLE_SUFFIX}`;
  assert.equal(rendered.startsWith(`${area.name}, ${region}`), true, area.id);
  assert.ok(rendered.length <= 65, `${area.id} undated ${rendered.length}: ${rendered}`);
  maxChars = Math.max(maxChars, rendered.length);
  for (const when of [formatYmdLong("2026-11-30", area.timezone), longWhen, shortDay]) {
    const full = `${deskTitle(area, when)}${DESK_TITLE_SUFFIX}`;
    assert.equal(full.startsWith(`${area.name}, ${region}`), true, `${area.id} ${when}`);
    assert.ok(full.length <= 65, `${area.id} dated ${full.length}: ${full}`);
  }
}

assert.ok(maxChars <= 65);
console.log(
  `desk titles: ${AREAS.length}/${AREAS.length} /morning/[area], ${AREAS.length}/${AREAS.length} /morning/[area]/[date]; undated max ${maxChars}`,
);

const home = spawnSync(
  process.execPath,
  [
    "--experimental-strip-types",
    "--import",
    "./scripts/register-alias.mjs",
    "--import",
    "./scripts/register-tsx.mjs",
    "scripts/test-home-titles.ts",
  ],
  { stdio: "inherit", cwd: fileURLToPath(new URL("..", import.meta.url)) },
);
assert.equal(home.status, 0);
