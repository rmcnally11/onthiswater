import assert from "node:assert/strict";
import { register } from "node:module";
import type { Metadata } from "next";
import { AREAS } from "@/lib/data/areas";
import { deskRegionLabel } from "@/lib/desk-title";
import { HOME_DESCRIPTION, HOME_TITLE } from "@/lib/seo";
import { formatYmdLong } from "@/lib/time";
import type { Area } from "@/lib/types";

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

const { generateMetadata, homeQueryKeepsShortTitle, areaQueryDescription, HILTON_HEAD_AREA_TITLE } =
  await import("../app/(public)/page.tsx");

const YMD = "2026-09-30";
const ISO = /\d{4}-\d{2}-\d{2}/;
const SITE = "https://www.onthiswater.com";

function textTitle(meta: Metadata) {
  if (typeof meta.title === "string") return meta.title;
  assert.ok(meta.title && typeof meta.title === "object" && "absolute" in meta.title);
  return String(meta.title.absolute);
}

function imageUrl(meta: Metadata) {
  const images = meta.openGraph?.images;
  assert.ok(Array.isArray(images));
  const first = images[0];
  assert.equal(typeof first, "object");
  assert.ok(first && "url" in first);
  return String(first.url);
}

function imageAlt(meta: Metadata) {
  const images = meta.openGraph?.images;
  assert.ok(Array.isArray(images));
  const first = images[0];
  assert.equal(typeof first, "object");
  assert.ok(first && "alt" in first);
  return String(first.alt);
}

async function metaFor(areaId?: string, date?: string) {
  return generateMetadata({ searchParams: Promise.resolve({ area: areaId, date }) });
}

function oldUndated(area: Area) {
  return `${area.shortName} this morning — tide, wind, go or wait`;
}

function oldDated(area: Area) {
  return `${area.shortName}, ${YMD} — tide and wind`;
}

const bare = await metaFor();
assert.deepEqual(bare.title, { absolute: HOME_TITLE });
assert.equal(bare.description, HOME_DESCRIPTION);
assert.equal(bare.alternates?.canonical, `${SITE}/`);

const unknown = await metaFor("nope");
assert.deepEqual(unknown.title, { absolute: HOME_TITLE });

const junkDate = await metaFor("mahe", "yesterday");
const maheUndatedMeta = await metaFor("mahe");
assert.equal(textTitle(junkDate), textTitle(maheUndatedMeta));

assert.equal(
  homeQueryKeepsShortTitle({ id: "made-up", shortName: "Rockport, TX", theater: "texas" }),
  true,
);
assert.equal(
  homeQueryKeepsShortTitle({ id: "made-up", shortName: "Andros, Bahamas", theater: "bahamas" }),
  true,
);
assert.equal(
  homeQueryKeepsShortTitle({ id: "made-up", shortName: "Flamingo", theater: "florida" }),
  false,
);
assert.equal(
  homeQueryKeepsShortTitle({ id: "made-up", shortName: "Calcasieu", theater: "louisiana" }),
  false,
);
assert.equal(
  homeQueryKeepsShortTitle({ id: "made-up", shortName: "La Paz", theater: "mexico" }),
  false,
);
assert.equal(
  homeQueryKeepsShortTitle({ id: "made-up", shortName: "Ascension", theater: "mexico" }),
  false,
);

const kept = AREAS.filter((area) => homeQueryKeepsShortTitle(area)).map((area) => area.id);
assert.deepEqual(kept, ["galveston", "vieques"]);

const mahe = AREAS.find((area) => area.id === "mahe");
const galveston = AREAS.find((area) => area.id === "galveston");
const vieques = AREAS.find((area) => area.id === "vieques");
assert.ok(mahe && galveston && vieques);

assert.match(textTitle(maheUndatedMeta), /Seychelles/);
assert.equal(textTitle(await metaFor("galveston")), oldUndated(galveston));
assert.equal(textTitle(await metaFor("vieques")), oldUndated(vieques));
assert.equal(textTitle(await metaFor("galveston", YMD)), oldDated(galveston));
assert.equal(textTitle(await metaFor("vieques", YMD)), oldDated(vieques));
assert.doesNotMatch(textTitle(await metaFor("mahe", YMD)), ISO);

assert.equal(
  HILTON_HEAD_AREA_TITLE,
  "Hilton Head tides today — wind, go or wait — On This Water",
);
const hiltonUndatedMeta = await metaFor("hilton-head");
assert.deepEqual(hiltonUndatedMeta.title, { absolute: HILTON_HEAD_AREA_TITLE });
assert.equal(textTitle(hiltonUndatedMeta), HILTON_HEAD_AREA_TITLE);
assert.equal(hiltonUndatedMeta.openGraph?.title, HILTON_HEAD_AREA_TITLE);
assert.equal(hiltonUndatedMeta.twitter?.title, HILTON_HEAD_AREA_TITLE);
const hiltonDatedMeta = await metaFor("hilton-head", YMD);
assert.equal(typeof hiltonDatedMeta.title, "string");
assert.equal(
  textTitle(hiltonDatedMeta),
  `Hilton Head / Port Royal, SC, ${formatYmdLong(YMD, "America/New_York")} — tide and wind`,
);

const isoDated: string[] = [];

for (const area of AREAS) {
  const undatedMeta = await metaFor(area.id);
  const datedMeta = await metaFor(area.id, YMD);
  const undated = textTitle(undatedMeta);
  const dated = textTitle(datedMeta);
  const keep = homeQueryKeepsShortTitle(area);
  const region = deskRegionLabel(area.theater);
  const place =
    area.id === "aransas" ? "Rockport / Aransas / Copano, TX" : `${area.name}, ${region}`;
  const when = formatYmdLong(YMD, area.timezone);
  if (area.id === "aransas") {
    assert.equal(undated.startsWith("Rockport"), true);
    assert.equal(dated.startsWith("Rockport"), true);
  }

  if (area.id === "hilton-head") {
    assert.deepEqual(undatedMeta.title, { absolute: HILTON_HEAD_AREA_TITLE }, area.id);
    assert.equal(undated, HILTON_HEAD_AREA_TITLE, area.id);
    assert.equal(dated, `${place}, ${when} — tide and wind`, area.id);
    assert.doesNotMatch(dated, ISO, area.id);
    assert.doesNotMatch(undated, ISO, area.id);
  } else if (keep) {
    assert.equal(typeof undatedMeta.title, "string", area.id);
    assert.equal(undated, oldUndated(area), area.id);
    assert.equal(dated, oldDated(area), area.id);
  } else {
    assert.equal(typeof undatedMeta.title, "string", area.id);
    assert.equal(undated, `${place} this morning — tide, wind, go or wait`, area.id);
    assert.equal(dated, `${place}, ${when} — tide and wind`, area.id);
    assert.match(undated, new RegExp(region.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), area.id);
    assert.doesNotMatch(dated, ISO, area.id);
    assert.doesNotMatch(undated, ISO, area.id);
  }

  const undatedBlurb = areaQueryDescription(area, null);
  const datedBlurb = areaQueryDescription(area, YMD);
  assert.equal(undatedMeta.description, undatedBlurb, area.id);
  assert.equal(datedMeta.description, datedBlurb, area.id);
  assert.equal(undatedMeta.openGraph?.description, undatedBlurb, area.id);
  assert.equal(datedMeta.openGraph?.description, datedBlurb, area.id);
  assert.equal(undatedMeta.alternates?.canonical, `${SITE}/morning/${area.id}`, area.id);
  assert.equal(datedMeta.alternates?.canonical, `${SITE}/`, area.id);
  assert.equal(imageUrl(undatedMeta), `/api/og/tide?area=${area.id}`, area.id);
  assert.equal(imageUrl(datedMeta), `/api/og/tide?area=${area.id}`, area.id);
  assert.equal(imageAlt(undatedMeta), `${area.shortName} tide`, area.id);
  assert.equal(imageAlt(datedMeta), `${area.shortName} tide`, area.id);
  assert.equal(undatedMeta.openGraph?.title, undated, area.id);
  assert.equal(datedMeta.openGraph?.title, dated, area.id);
  assert.equal(undatedMeta.twitter?.title, undated, area.id);
  assert.equal(datedMeta.twitter?.title, dated, area.id);
  assert.equal(undatedMeta.twitter?.description, undatedBlurb, area.id);
  assert.equal(datedMeta.twitter?.description, datedBlurb, area.id);
  if (ISO.test(dated)) isoDated.push(area.id);
}

assert.deepEqual(isoDated, ["galveston", "vieques"]);

console.log(
  `home titles: ${AREAS.length} areas, ${kept.length} kept short, ${AREAS.length - kept.length} name the region; rewritten dated titles have no ISO date`,
);
