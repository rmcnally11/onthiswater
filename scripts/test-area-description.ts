import assert from "node:assert/strict";
import { register } from "node:module";
import { AREAS } from "@/lib/data/areas";
import { formatYmdLong } from "@/lib/time";

// Node ESM does not resolve Next's extensionless package entries. The homepage
// imports next/navigation (the filter bar) and next/image (the house art).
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

const { areaQueryDescription } = await import("../app/(public)/page.tsx");

assert.equal(AREAS.length, 43);

const dates: Array<string | null> = [null, "2026-12-13", "2026-09-28", "2026-09-30"];
let modeled = 0;

for (const area of AREAS) {
  if (area.noaaStation == null) modeled += 1;
  for (const date of dates) {
    const text = areaQueryDescription(area, date);
    const when = date ? formatYmdLong(date, area.timezone) : "today";
    assert.ok(text.length <= 160, `${area.id} ${when} ${text.length}: ${text}`);
    assert.equal(text.includes(`${area.shortName} tides`), true, text);
    assert.equal(text.includes(when), true, text);
    assert.equal(text.includes("Live NOAA tides"), false, text);
    if (area.noaaStation) assert.equal(text.includes("live NOAA gauge"), true, text);
    else assert.equal(text.includes("No NOAA gauge"), true, text);
    if (date) assert.equal(/this morning/i.test(text), false, text);
  }
}

assert.equal(modeled, 13);

const eleuthera = AREAS.find((area) => area.id === "eleuthera");
const hiltonHead = AREAS.find((area) => area.id === "hilton-head");
assert.ok(eleuthera && hiltonHead);

const eleutheraDated = areaQueryDescription(eleuthera, "2026-12-13");
assert.equal(/this morning/i.test(eleutheraDated), false, eleutheraDated);
assert.equal(eleutheraDated.includes("No NOAA gauge"), true, eleutheraDated);

const hiltonToday = areaQueryDescription(hiltonHead, null);
assert.equal(hiltonToday.includes(`${hiltonHead.shortName} tides`), true, hiltonToday);
assert.equal(hiltonToday.includes("live NOAA gauge"), true, hiltonToday);

console.log(`ok area descriptions ${AREAS.length} areas, ${modeled} modeled, dated and undated`);
