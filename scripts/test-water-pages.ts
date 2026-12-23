import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sitemap from "@/app/sitemap";
import { AlmanacSubscribe, almanacSubscribeHref } from "../components/almanac-subscribe.tsx";
import { AREA_BY_ID } from "@/lib/data/areas";
import { deskTitle } from "@/lib/desk-title";
import { LETTER_DESK_IDS } from "@/lib/data/theaters";
import { DESKS } from "@/lib/desks";
import { TEXAS_BAY_WATER_IDS, WATER_PAGES, type WaterPage } from "@/lib/water-pages";
import { waterTempNowLine } from "../app/(public)/water/[id]/page.tsx";
import { waterPageFaq } from "@/lib/water-faq";
import { faqJsonLd } from "@/lib/seo";
import { WaterFaq } from "../components/water-faq.tsx";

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

assert.equal(WATER_PAGES.length, DESKS.length + TEXAS_BAY_WATER_IDS.length);
assert.equal(LETTER_DESK_IDS.length, DESKS.length);
assert.deepEqual(
  WATER_PAGES.map((page) => page.id),
  [...DESKS.map((desk) => desk.areaId), ...TEXAS_BAY_WATER_IDS],
);

const titles = WATER_PAGES.map((page) => page.title);
assert.equal(new Set(titles).size, titles.length, "titles are unique");

const paths = sitemap().map((row) => new URL(row.url).pathname);

for (const page of WATER_PAGES) {
  const area = AREA_BY_ID[page.id];
  assert.ok(area, page.id);
  assert.equal(page.path, `/water/${page.id}`);
  assert.equal(paths.includes(page.path), true, page.path);
  assert.equal(page.absoluteTitle, true, page.id);
  const texasBay = (TEXAS_BAY_WATER_IDS as readonly string[]).includes(page.id);
  if (texasBay) {
    const searchPlace =
      page.id === "aransas" ? "Aransas Bay" : page.id === "baffin" ? "Baffin Bay" : page.waterName;
    assert.equal(page.title, `${searchPlace} fishing report: tide & wind`, page.title);
    assert.ok(page.title.length < 60, `${page.title.length} ${page.title}`);
    assert.ok(page.description.length >= 120 && page.description.length <= 160, page.description);
    assert.match(page.description, /live wind, tide, and go or wait read/i);
    assert.match(page.description, /updated each morning/);
    assert.equal(
      page.description.endsWith("This page reads conditions on that water, not a bite."),
      true,
      page.description,
    );
  } else {
    assert.equal(page.title.endsWith(" | On This Water"), true, page.title);
    assert.equal(page.title.includes("Fishing Report & Conditions"), true, page.title);
    assert.ok(page.title.length <= 60, `${page.title.length} ${page.title}`);
  }
  if (page.id === "galveston") {
    assert.equal(page.title, "Galveston Fishing Report & Conditions | On This Water");
  }
  assert.equal(page.title.includes(page.id), false, page.id);
  assert.notEqual(page.title, deskTitle(area), page.id);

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
assert.match(pageSource, /absoluteTitle: page.absoluteTitle/);
assert.match(pageSource, /waterPageFaq/);
assert.match(pageSource, /faqJsonLd/);
assert.match(pageSource, /<WaterFaq /);

const texasIds = WATER_PAGES.filter((page) => AREA_BY_ID[page.id]?.theater === "texas").map(
  (page) => page.id,
);
assert.deepEqual(texasIds, ["galveston", ...TEXAS_BAY_WATER_IDS]);

for (const page of WATER_PAGES) {
  const faq = waterPageFaq(page.id);
  if (page.id !== "galveston") {
    assert.equal(faq, null, page.id);
    continue;
  }
  assert.ok(faq);
  assert.ok(faq.length >= 3 && faq.length <= 4, String(faq.length));
  const html = renderToStaticMarkup(createElement(WaterFaq, { items: faq }));
  const ldDoc = faqJsonLd(faq);
  const ld = JSON.stringify(ldDoc);
  const visibleAnswers = [...html.matchAll(/<dd\b[^>]*>([\s\S]*?)<\/dd>/g)].map((match) => match[1]);
  assert.equal(visibleAnswers.length, faq.length, "visible FAQ answers");
  assert.equal(ldDoc.mainEntity.length, faq.length, "JSON-LD FAQ answers");
  for (const [index, item] of faq.entries()) {
    assert.equal(html.includes(item.question), true, item.question);
    assert.equal(html.includes(item.answer), true, item.answer);
    assert.equal(ld.includes(item.question), true, item.question);
    assert.equal(ld.includes(item.answer), true, item.answer);
    assert.equal(visibleAnswers[index], item.answer, item.question);
    assert.equal(ldDoc.mainEntity[index]?.acceptedAnswer.text, item.answer, item.question);
    assert.equal(visibleAnswers[index], ldDoc.mainEntity[index]?.acceptedAnswer.text, item.question);
  }
  const copy = faq.map((item) => `${item.question}\n${item.answer}`).join("\n");
  assert.doesNotMatch(copy, scoreWord);
  assert.doesNotMatch(copy, /honey/i);
  assert.doesNotMatch(copy, /rollover/i);
  assert.doesNotMatch(copy, /\bjacks?\b/i);
  assert.match(copy, /not a bite/);
  assert.match(copy, /five minutes/);
  assert.match(copy, /NOAA/);
  assert.match(copy, /Wind/);
  assert.match(copy, /tide/);
  assert.match(copy, /moon/i);
  assert.match(copy, /sky/i);
  assert.equal(
    faq.some((item) => item.question === "Where to fish Galveston this weekend?"),
    true,
  );
  const weekend = faq.find((item) => item.question === "Where to fish Galveston this weekend?");
  assert.ok(weekend);
  assert.equal(weekend.answer.startsWith("No"), false, weekend.answer);
  assert.match(weekend.answer, /wind/);
  assert.match(weekend.answer, /tide/);
  assert.match(weekend.answer, /go or wait/);
  assert.equal(
    faq.some((item) => item.question === "Galveston Bay tide and wind today?"),
    true,
  );
}

assert.doesNotMatch(read("lib/water-faq.ts"), scoreWord);
assert.doesNotMatch(read("components/water-faq.tsx"), scoreWord);

const moreheadTemp = {
  conditions: { waterTempF: 54.87, waterTempSource: "NOAA 8656483" },
};
assert.equal(
  waterTempNowLine(moreheadTemp, "morehead-city"),
  "Water temperature now: 54.9°F (NOAA 8656483)",
);
assert.equal(
  waterTempNowLine({ conditions: { waterTempF: 61, waterTempSource: null } }, "galveston"),
  "Water temperature now: 61.0°F (NOAA gauge)",
);
assert.equal(waterTempNowLine(null, "morehead-city"), null);
assert.equal(waterTempNowLine(undefined, "galveston"), null);
assert.equal(
  waterTempNowLine({ conditions: { waterTempF: null, waterTempSource: "NOAA 8656483" } }, "morehead-city"),
  null,
);
assert.equal(
  waterTempNowLine({ conditions: { waterTempF: undefined, waterTempSource: "NOAA 8656483" } }, "galveston"),
  null,
);
assert.equal(
  waterTempNowLine({ conditions: { waterTempF: Number.NaN, waterTempSource: "NOAA 8656483" } }, "mobile-bay"),
  null,
);
assert.equal(
  waterTempNowLine({ conditions: { waterTempF: Number.POSITIVE_INFINITY, waterTempSource: "NOAA 8656483" } }, "wilmington"),
  null,
);

const nonNoaaIds = ["andros", "ascension", "alphonse", "horta", "sao-miguel"] as const;
const fakeGauge = { conditions: { waterTempF: 78.4, waterTempSource: "NOAA 8656483" } };
for (const id of nonNoaaIds) {
  assert.equal(waterTempNowLine(fakeGauge, id), null, id);
  assert.equal(AREA_BY_ID[id]?.noaaStation, null, id);
}

const waterTempClaim = /water temp/i;
const liveWaterTemp = /live water temp|live NOAA water temperature/i;
const describedIds = ["morehead-city", "mobile-bay", "wilmington", "charleston", "hilton-head"] as const;
for (const id of describedIds) {
  const page = WATER_PAGES.find((row) => row.id === id);
  assert.ok(page, id);
  assert.match(page.description, liveWaterTemp, page.description);
  assert.ok(page.description.length <= 160, `${id} ${page.description.length}: ${page.description}`);
}
for (const page of WATER_PAGES) {
  if ((nonNoaaIds as readonly string[]).includes(page.id)) {
    assert.doesNotMatch(page.description, waterTempClaim, page.description);
    assert.doesNotMatch(page.description, /water temperature/i, page.description);
  }
}

assert.match(pageSource, /waterTempNowLine/);
assert.match(pageSource, /Water temperature now:/);
assert.match(pageSource, /°F/);
assert.doesNotMatch(pageSource, /animate-/);
assert.doesNotMatch(pageSource, /kicker.*[Ww]ater temperature/);

console.log(`ok water pages ${WATER_PAGES.length}; sitemap includes ${WATER_PAGES.length}`);
