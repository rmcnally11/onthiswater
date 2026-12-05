import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sitemap from "@/app/sitemap";
import { AlmanacSubscribe, almanacSubscribeHref } from "../components/almanac-subscribe.tsx";
import { AREA_BY_ID } from "@/lib/data/areas";
import { DESK_TITLE_SUFFIX, deskTitle } from "@/lib/desk-title";
import { LETTER_DESK_IDS } from "@/lib/data/theaters";
import { DESKS } from "@/lib/desks";
import { WATER_PAGES, type WaterPage } from "@/lib/water-pages";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const pageSource = read("app/(public)/water/[id]/page.tsx");
const cardSource = read("app/(cards)/card/page.tsx");
const layoutSource = read("app/layout.tsx");

assert.match(layoutSource, /template: "%s — On This Water"/);
assert.match(pageSource, /export const revalidate = 300/);
assert.match(pageSource, /export const fetchCache = "force-cache"/);
assert.match(pageSource, /export const dynamic = "error"/);
assert.match(pageSource, /withFetchRevalidate\(300/);
assert.doesNotMatch(pageSource, /force-dynamic/);
assert.doesNotMatch(pageSource, /cookies\(/);
assert.doesNotMatch(pageSource, /headers\(/);
assert.doesNotMatch(pageSource, /draftMode\(/);
assert.doesNotMatch(pageSource, /searchParams/);
assert.match(cardSource, /export const dynamic = "force-dynamic"/);
assert.match(pageSource, /dynamicParams = false/);
assert.match(pageSource, /generateStaticParams/);
assert.match(pageSource, /notFound\(\)/);
assert.match(pageSource, /<MorningCard /);
assert.match(pageSource, /getMorningSnapshot\(area\.id\)/);
assert.match(cardSource, /getMorningSnapshot\(/);
assert.match(pageSource, /<AlmanacSubscribe placement="water-page"/);
assert.doesNotMatch(pageSource, /site-header/);

assert.doesNotMatch(read("components/almanac-subscribe.tsx"), /amp;/);

const href = almanacSubscribeHref("water-page");
assert.equal(href.includes("amp;"), false, href);
assert.equal(href.endsWith("utm_content=water-page"), true, href);
assert.equal(
  href,
  "https://thegoodpiratesalmanac.substack.com/subscribe?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=water-page",
);

const cta = renderToStaticMarkup(createElement(AlmanacSubscribe, { placement: "water-page" }));
assert.equal(cta.includes(href.replaceAll("&", "&amp;")), true, cta);
assert.equal(cta.includes("utm_content=water-page"), true, cta);
assert.equal(cta.includes("utm_content=header"), false, cta);
assert.equal(cta.includes("utm_content=water-page-"), false, cta);

const scoreDigits = /\d\s*\/\s*10/;
const scoreWord = /score/i;

function visible(page: WaterPage) {
  return [page.waterName, page.title, page.description, page.h1, page.kicker, page.explainer].join("\n");
}

assert.equal(WATER_PAGES.length, DESKS.length);
assert.equal(WATER_PAGES.length, LETTER_DESK_IDS.length);
assert.deepEqual(
  WATER_PAGES.map((page) => page.id),
  DESKS.map((desk) => desk.areaId),
);

const titles = WATER_PAGES.map((page) => `${page.title}${DESK_TITLE_SUFFIX}`);
assert.equal(new Set(titles).size, titles.length, "titles are unique");
for (const title of titles) {
  assert.ok(title.length <= 60, `${title.length} ${title}`);
}

const paths = sitemap().map((row) => new URL(row.url).pathname);

for (const page of WATER_PAGES) {
  const area = AREA_BY_ID[page.id];
  assert.ok(area, page.id);
  assert.equal(page.path, `/water/${page.id}`);
  assert.equal(paths.includes(page.path), true, page.path);
  assert.match(page.title, /^.+ — tide, wind, go or wait$/);
  assert.equal(page.title.includes("On This Water"), false, page.title);
  assert.equal(page.title.includes(page.id), false, page.id);
  assert.notEqual(page.title, deskTitle(area), page.id);
  assert.ok(`${page.title}${DESK_TITLE_SUFFIX}`.length <= 60, page.id);

  const copy = visible(page);
  assert.doesNotMatch(copy, scoreDigits, page.id);
  assert.doesNotMatch(copy, scoreWord, page.id);
  assert.doesNotMatch(copy, /rollover/i, page.id);
  assert.doesNotMatch(copy, /honey hole/i, page.id);
  assert.doesNotMatch(copy, /rooster/i, page.id);
  assert.doesNotMatch(copy, /amberjack/i, page.id);
  assert.doesNotMatch(copy, /\bjacks?\b/i, page.id);
  assert.doesNotMatch(copy, /-?\d{1,3}\.\d{2,}/, page.id);
  if (/\bGT\b|trevally/i.test(copy)) assert.equal(page.id, "alphonse");
  if (page.id === "islamorada") {
    assert.equal(page.kicker, "Short windows");
    assert.match(page.description, /windows are short/);
    assert.match(page.explainer, /short windows/);
    assert.doesNotMatch(copy, /short tide/i);
    assert.doesNotMatch(copy, /key largo/i);
    assert.doesNotMatch(copy, /flamingo/i);
    assert.match(copy, /Matecumbe/);
  }
  for (const field of [page.waterName, page.description, page.h1, page.kicker, page.explainer]) {
    assert.equal(field.includes(page.id), false, `${page.id} ${field}`);
  }
}

assert.doesNotMatch(pageSource, scoreDigits);
assert.doesNotMatch(pageSource, scoreWord);
assert.doesNotMatch(read("lib/water-pages.ts"), scoreWord);

console.log(`ok water pages ${WATER_PAGES.length}; sitemap includes ${WATER_PAGES.length}`);
