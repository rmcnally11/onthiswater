import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sitemap from "@/app/sitemap";
import { AlmanacSubscribe, almanacSubscribeHref } from "../components/almanac-subscribe.tsx";
import { AREA_BY_ID, AREAS } from "@/lib/data/areas";
import { deskTitle } from "@/lib/desk-title";
import { LETTER_DESK_IDS } from "@/lib/data/theaters";
import { DESKS } from "@/lib/desks";
import { HIGH_DEMAND_WATER_IDS, TEXAS_BAY_WATER_IDS, WATER_PAGES, waterPageById, type WaterPage } from "@/lib/water-pages";
import { CoastHubWaters } from "../components/coast-hub-waters.tsx";
import { MorningDesk } from "../components/morning-desk.tsx";
import WaterLandingPage, { waterTempNowLine } from "../app/(public)/water/[id]/page.tsx";
import { waterPageFaq } from "@/lib/water-faq";
import { faqJsonLd } from "@/lib/seo";
import { WaterFaq } from "../components/water-faq.tsx";
import { fetchLatest } from "@/lib/noaa";
import { fetchCacheFields, withFetchRevalidate } from "@/lib/external-fetch";
import { noaaDateSpan } from "@/lib/time";
import { clearTidePredictionCacheForTests, loadTides } from "@/lib/tides";
import { WATER_PAGE_REVALIDATE_S, waterAsOfLine } from "@/lib/water-revalidate";
import { TideCurve, tideModeledLine } from "../components/viz/tide-curve.tsx";
import { MorningCard } from "../app/(cards)/card/page.tsx";
import {
  memorySnapshotStore,
  readOrCreate,
  snapshotReady,
  type MorningSnapshot,
} from "@/lib/snapshot-store";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

const pageSource = read("app/(public)/water/[id]/page.tsx");
const cardSource = read("app/(cards)/card/page.tsx");
const layoutSource = read("app/layout.tsx");

assert.match(layoutSource, /template: "%s — On This Water"/);
assert.equal(WATER_PAGE_REVALIDATE_S, 300);
assert.match(pageSource, /export const revalidate = 300/);
assert.match(pageSource, new RegExp(`export const revalidate = ${WATER_PAGE_REVALIDATE_S}`));
assert.match(pageSource, /WATER_PAGE_REVALIDATE_S/);
assert.match(pageSource, /export const fetchCache = "force-cache"/);
assert.match(pageSource, /export const dynamic = "error"/);
assert.match(pageSource, /withFetchRevalidate\(WATER_PAGE_REVALIDATE_S/);
assert.doesNotMatch(pageSource, /withFetchRevalidate\(300/);
assert.match(pageSource, /waterAsOfLine\(briefing\?\.generatedAt\)/);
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
assert.match(pageSource, /getMorningSnapshot\(area\.id, undefined, undefined, undefined, "water"\)/);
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

assert.equal(
  WATER_PAGES.length,
  DESKS.length + TEXAS_BAY_WATER_IDS.length + HIGH_DEMAND_WATER_IDS.length,
);
assert.equal(WATER_PAGES.length, 26);
assert.equal(LETTER_DESK_IDS.length, DESKS.length);
assert.deepEqual(
  WATER_PAGES.map((page) => page.id),
  [...DESKS.map((desk) => desk.areaId), ...TEXAS_BAY_WATER_IDS, ...HIGH_DEMAND_WATER_IDS],
);

const titles = WATER_PAGES.map((page) => page.title);
assert.equal(new Set(titles).size, titles.length, "titles are unique");
const modeledLetterIds = ["andros", "ascension", "alphonse", "horta", "sao-miguel"] as const;

const paths = sitemap().map((row) => new URL(row.url).pathname);

for (const page of WATER_PAGES) {
  const area = AREA_BY_ID[page.id];
  assert.ok(area, page.id);
  assert.equal(page.path, `/water/${page.id}`);
  assert.equal(paths.includes(page.path), true, page.path);
  assert.equal(page.absoluteTitle, true, page.id);
  const texasBay = (TEXAS_BAY_WATER_IDS as readonly string[]).includes(page.id);
  const highDemand = (HIGH_DEMAND_WATER_IDS as readonly string[]).includes(page.id);
  if (texasBay || highDemand) {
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
    const modeledLetter = (modeledLetterIds as readonly string[]).includes(page.id);
    assert.equal(
      page.title.includes(modeledLetter ? "Fishing Report & Conditions" : "Fishing Report & Tides"),
      true,
      page.title,
    );
    assert.ok(page.title.length <= 60, `${page.title.length} ${page.title}`);
  }
  if (page.id === "galveston") {
    assert.equal(page.title, "Galveston Fishing Report & Tides | On This Water");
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
  if (/NOAA tide/i.test(copy)) {
    assert.equal(
      typeof AREA_BY_ID[page.id]?.noaaStation,
      "string",
      `${page.id} copy mentions NOAA tide`,
    );
  }
}

assert.equal(AREA_BY_ID["grand-isle"]?.noaaStation, "8761724");
assert.equal(AREA_BY_ID.marathon?.noaaStation, "8723970");
assert.equal(AREA_BY_ID["key-west"]?.noaaStation, "8724580");
assert.equal(AREA_BY_ID.biscayne?.noaaStation, "8723214");
assert.match(WATER_PAGES.find((page) => page.id === "grand-isle")?.explainer ?? "", /NOAA tide/);
assert.match(WATER_PAGES.find((page) => page.id === "marathon")?.explainer ?? "", /NOAA tide/);
assert.match(WATER_PAGES.find((page) => page.id === "key-west")?.explainer ?? "", /NOAA tide/);
assert.match(WATER_PAGES.find((page) => page.id === "biscayne")?.explainer ?? "", /NOAA tide/);
assert.doesNotMatch(
  [
    WATER_PAGES.find((page) => page.id === "key-west"),
    WATER_PAGES.find((page) => page.id === "biscayne"),
  ]
    .flatMap((page) => (page ? [page.waterName, page.title, page.description, page.h1, page.kicker, page.explainer] : []))
    .join("\n"),
  /key largo|flamingo|islamorada|rollover|honey hole|\bjacks?\b/i,
);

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
  if (page.id !== "galveston" && page.id !== "aransas" && page.id !== "matagorda") {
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
  assert.match(copy, /NOAA/);
  assert.match(copy, /tide/);
  if (page.id === "aransas") {
    assert.match(copy, /not whether fish are biting/);
    continue;
  }
  if (page.id === "matagorda") {
    for (const item of faq) assert.equal(item.answer.startsWith("No"), false, item.answer);
    assert.equal(faq[0]?.question, "Is there a Matagorda Bay fishing report for this weekend?");
    assert.match(faq[0]?.answer ?? "", /^Yes\. This page is a Matagorda Bay fishing report/);
    assert.match(copy, /Matagorda Bay/);
    assert.match(copy, /through the day/);
    assert.match(copy, /As of/);
    continue;
  }
  assert.match(copy, /not a bite/);
  if (page.id !== "galveston") continue;
  assert.match(copy, /five minutes/);
  assert.match(copy, /Wind/);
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

const fixture = (name: string) => JSON.parse(read("scripts/fixtures/" + name));
const now = new Date("2026-12-23T05:00:00Z");
const originalFetch = globalThis.fetch;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function requestUrl(input: RequestInfo | URL) {
  return typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
}

function galvestonBody(url: string) {
  if (url.includes("product=predictions") && url.includes("interval=hilo")) {
    return fixture("noaa-galveston-hilo.json");
  }
  if (url.includes("product=predictions")) return fixture("noaa-galveston-hourly.json");
  if (url.includes("product=water_temperature")) return fixture("noaa-galveston-temp.json");
  if (url.includes("product=water_level") && url.includes("date=latest")) {
    return fixture("noaa-galveston-level.json");
  }
  if (url.includes("product=water_level")) return fixture("noaa-galveston-observed.json");
  return { data: [] };
}

function baffinBody(url: string) {
  if (url.includes("product=predictions")) return fixture("noaa-predictions-missing.json");
  if (url.includes("product=water_temperature")) return fixture("noaa-baffin-temp.json");
  return { data: [] };
}

globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = requestUrl(input);
  if (!url.includes("tidesandcurrents.noaa.gov")) {
    throw new Error(`unexpected fetch ${url}`);
  }
  if (url.includes("station=8776604")) {
    const body = baffinBody(url);
    const status = body && typeof body === "object" && "error" in body ? 400 : 200;
    return jsonResponse(body, status);
  }
  return jsonResponse(galvestonBody(url));
}) as typeof fetch;

const noaaSource = read("lib/noaa.ts");
assert.match(noaaSource, /TIDE_PREDICTION_TIMEOUT_MS = 6000/);
assert.match(noaaSource, /timeoutMs = 2800/);
assert.match(noaaSource, /\[tide-miss\]/);
assert.match(noaaSource, /\[tide-403\]/);
assert.doesNotMatch(noaaSource, /NOAA 403/);
assert.match(read("lib/tides.ts"), /TIDE_PREDICTION_REVALIDATE_S = 8 \* 3600/);
assert.match(read("lib/tides.ts"), /\[tide-miss\]|logTideMiss/);
const spanNow = new Date("2026-12-26T02:36:00Z");
const hiloSpan = noaaDateSpan(new Date(spanNow.getTime() - 86400000), 5);
const hourlySpan = noaaDateSpan(new Date(spanNow.getTime() - 6 * 3600000), 4);
assert.equal(hiloSpan.begin, "20261225");
assert.equal(hiloSpan.end, "20261230");
assert.equal(hourlySpan.begin, "20261225");
assert.equal(hourlySpan.end, "20261229");
assert.ok(hiloSpan.begin < hiloSpan.end);
assert.ok(hourlySpan.begin < hourlySpan.end);

const galvestonTides = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(galvestonTides.source, "noaa");
assert.ok(galvestonTides.hourly.length >= 2);
const galvestonTemp = await fetchLatest("8771450", "water_temperature");
assert.equal(galvestonTemp.failed, false);
assert.equal(galvestonTemp.reading?.value, 62.2);
assert.equal(
  waterTempNowLine(
    { conditions: { waterTempF: galvestonTemp.reading?.value ?? null, waterTempSource: "NOAA 8771450" } },
    "galveston",
  ),
  "Water temperature now: 62.2°F (NOAA 8771450)",
);

const baffinTides = await loadTides(AREA_BY_ID.baffin, now);
assert.equal(baffinTides.source, "modeled", "Baffin has no tide predictions");
assert.equal(baffinTides.fallback, "no_predictions");
const baffinTemp = await fetchLatest("8776604", "water_temperature");
assert.equal(baffinTemp.failed, false);
assert.equal(baffinTemp.reading?.value, 70.9);
assert.equal(
  waterTempNowLine(
    { conditions: { waterTempF: baffinTemp.reading?.value ?? null, waterTempSource: "NOAA 8776604" } },
    "baffin",
  ),
  "Water temperature now: 70.9°F (NOAA 8776604)",
);

const androsTides = await loadTides(AREA_BY_ID.andros, now);
assert.equal(androsTides.source, "modeled");
assert.equal(AREA_BY_ID.andros.noaaStation, null);

let galvestonAttempts = 0;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = requestUrl(input);
  galvestonAttempts += 1;
  if (galvestonAttempts <= 4) throw new Error("fetch failed");
  return jsonResponse(galvestonBody(url));
}) as typeof fetch;
const retriedTides = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(retriedTides.source, "noaa", "one NOAA retry must recover a transient miss");

clearTidePredictionCacheForTests();
let forbiddenCalls = 0;
globalThis.fetch = (async () => {
  forbiddenCalls += 1;
  return new Response("forbidden", { status: 403, headers: { "content-type": "text/plain", server: "CloudFront" } });
}) as typeof fetch;
const blocked403 = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(blocked403.source, "noaa", "a NOAA 403 falls through to the published table");
assert.equal(blocked403.publishedTable, true);
assert.equal(blocked403.fallback, undefined);
assert.ok(forbiddenCalls <= 4, "a 403 must not be retried");
const tableCard = renderToStaticMarkup(
  createElement(TideCurve, {
    hourly: blocked403.hourly,
    nextHiLo: blocked403.nextHiLo,
    timezone: "America/Chicago",
    source: blocked403.source,
    station: AREA_BY_ID.galveston.noaaStation,
    publishedTable: blocked403.publishedTable,
  }),
);
assert.match(tableCard, /NOAA tide predictions, gauge 8771450, published table\. Not a buoy\./);
assert.doesNotMatch(tableCard, /didn't answer this hour/);

globalThis.fetch = (async (input: RequestInfo | URL) => jsonResponse(galvestonBody(requestUrl(input)))) as typeof fetch;
const refilled = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(refilled.source, "noaa");

globalThis.fetch = (async () => {
  throw new Error("fetch failed");
}) as typeof fetch;
const cachedTides = await loadTides(AREA_BY_ID.galveston, now);
assert.equal(cachedTides.source, "noaa", "a live miss must serve the last good NOAA predictions");
assert.equal(cachedTides.fallback, undefined);
assert.ok(cachedTides.hourly.length >= 2);
const cachedCard = renderToStaticMarkup(
  createElement(TideCurve, {
    hourly: cachedTides.hourly,
    nextHiLo: cachedTides.nextHiLo,
    timezone: "America/Chicago",
    source: cachedTides.source,
    station: AREA_BY_ID.galveston.noaaStation,
  }),
);
assert.match(cachedCard, /NOAA tide gauge/);
assert.match(cachedCard, /8771450/);
assert.doesNotMatch(cachedCard, /modeled M2 clock/);
assert.doesNotMatch(cachedCard, /didn't answer this hour/);

clearTidePredictionCacheForTests();
const tideMissLines: string[] = [];
const warn = console.warn;
console.warn = (...args: unknown[]) => {
  tideMissLines.push(args.map(String).join(" "));
};
const missedTides = await loadTides(AREA_BY_ID.galveston, now);
console.warn = warn;
assert.equal(missedTides.source, "noaa");
assert.equal(missedTides.publishedTable, true);
assert.equal(missedTides.fallback, undefined);
assert.equal(
  tideMissLines.some((line) => line.includes("[tide-miss]") && line.includes("8771450") && line.includes("hilo")),
  true,
  tideMissLines.join("\n"),
);
assert.equal(
  tideMissLines.some((line) => line.includes("[tide-miss]") && line.includes("loadPredictions")),
  true,
  tideMissLines.join("\n"),
);
const missedTemp = await fetchLatest("8771450", "water_temperature");
assert.equal(missedTemp.failed, true);
assert.equal(missedTemp.reading, null);
assert.equal(
  waterTempNowLine({ conditions: { waterTempF: missedTemp.reading?.value ?? null, waterTempSource: null } }, "galveston"),
  null,
);

globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = requestUrl(input);
  if (url.includes("product=water_temperature")) {
    return jsonResponse(fixture("noaa-galveston-temp-empty.json"));
  }
  return jsonResponse(galvestonBody(url));
}) as typeof fetch;
const emptyTemp = await fetchLatest("8771450", "water_temperature");
assert.equal(emptyTemp.failed, false);
assert.equal(emptyTemp.reading, null);

let tempAttempts = 0;
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = requestUrl(input);
  if (url.includes("product=water_temperature")) {
    tempAttempts += 1;
    if (tempAttempts === 1) throw new Error("fetch failed");
    return jsonResponse(fixture("noaa-galveston-temp.json"));
  }
  return jsonResponse(galvestonBody(url));
}) as typeof fetch;
const retriedTemp = await fetchLatest("8771450", "water_temperature");
assert.equal(retriedTemp.failed, false);
assert.equal(retriedTemp.reading?.value, 62.2);
assert.equal(tempAttempts, 2);

globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = requestUrl(input);
  if (url.includes("product=water_temperature")) {
    return jsonResponse(fixture("noaa-temp-error.json"), 400);
  }
  return jsonResponse(galvestonBody(url));
}) as typeof fetch;
const errorTemp = await fetchLatest("8771450", "water_temperature");
assert.equal(errorTemp.failed, true);

globalThis.fetch = originalFetch;

function morningSnap(
  areaId: "galveston" | "andros" | "baffin",
  source: "noaa" | "modeled",
  waterTempF: number | null,
  extra: { fallback?: "no_predictions" | "fetch_failed"; waterTempFailed?: boolean } = {},
): MorningSnapshot {
  const area = AREA_BY_ID[areaId];
  return {
    v: 1,
    yolo: null,
    briefing: {
      kind: "today",
      overall: 6,
      area,
      conditions: {
        waterTempF,
        waterTempFailed: extra.waterTempFailed ?? false,
        tides: { source, fallback: extra.fallback },
        weather: { windMph: 8 },
      },
    } as MorningSnapshot["briefing"],
  };
}

assert.equal(snapshotReady(morningSnap("galveston", "noaa", 62.2)), true);
assert.equal(snapshotReady(morningSnap("galveston", "modeled", 62.2, { fallback: "fetch_failed" })), false);
assert.equal(snapshotReady(morningSnap("galveston", "noaa", null)), true);
assert.equal(snapshotReady(morningSnap("galveston", "noaa", null, { waterTempFailed: true })), false);
assert.equal(snapshotReady(morningSnap("baffin", "modeled", 70.9, { fallback: "no_predictions" })), true);
assert.equal(snapshotReady(morningSnap("andros", "modeled", null)), true);

const missStore = memorySnapshotStore();
const missedHour = await readOrCreate(missStore, "galveston-miss", async () =>
  morningSnap("galveston", "modeled", null, { fallback: "fetch_failed" }),
);
assert.equal(missedHour.briefing.conditions.tides.source, "modeled");
const recoveredHour = await readOrCreate(missStore, "galveston-miss", async () =>
  morningSnap("galveston", "noaa", 62.2),
);
assert.equal(recoveredHour.briefing.conditions.tides.source, "noaa");
assert.equal(recoveredHour.briefing.conditions.waterTempF, 62.2);
const keptHour = await readOrCreate(missStore, "galveston-miss", async () =>
  morningSnap("galveston", "modeled", null, { fallback: "fetch_failed" }),
);
assert.equal(keptHour.briefing.conditions.tides.source, "noaa");
assert.equal(keptHour.briefing.conditions.waterTempF, 62.2);

const tempFailStore = memorySnapshotStore();
const tempMiss = await readOrCreate(tempFailStore, "galveston-temp-miss", async () =>
  morningSnap("galveston", "noaa", null, { waterTempFailed: true }),
);
assert.equal(tempMiss.briefing.conditions.waterTempF, null);
const tempStored = await tempFailStore.read("galveston-temp-miss");
assert.equal(tempStored, null);
const tempRecovered = await readOrCreate(tempFailStore, "galveston-temp-miss", async () =>
  morningSnap("galveston", "noaa", 62.2),
);
assert.equal(tempRecovered.briefing.conditions.waterTempF, 62.2);

const emptyTempStore = memorySnapshotStore();
await readOrCreate(emptyTempStore, "galveston-temp-empty", async () =>
  morningSnap("galveston", "noaa", null),
);
const emptyStored = await emptyTempStore.read("galveston-temp-empty");
assert.equal(emptyStored?.briefing.conditions.tides.source, "noaa");
assert.equal(emptyStored?.briefing.conditions.waterTempF, null);

const baffinStore = memorySnapshotStore();
await readOrCreate(baffinStore, "baffin-hour", async () =>
  morningSnap("baffin", "modeled", 70.9, { fallback: "no_predictions" }),
);
const baffinStored = await baffinStore.read("baffin-hour");
assert.equal(baffinStored?.briefing.conditions.tides.fallback, "no_predictions");

const tideFailStore = memorySnapshotStore();
await readOrCreate(tideFailStore, "galveston-tide-miss", async () =>
  morningSnap("galveston", "modeled", 62.2, { fallback: "fetch_failed" }),
);
assert.equal(await tideFailStore.read("galveston-tide-miss"), null);

delete process.env.BLOB_READ_WRITE_TOKEN;
delete process.env.VERCEL;
globalThis.fetch = (async () => {
  throw new Error("fetch failed");
}) as typeof fetch;

async function renderedWaterPage(id: "galveston" | "matagorda") {
  const tree = await WaterLandingPage({ params: Promise.resolve({ id }) });
  return renderToStaticMarkup(tree);
}

for (const id of ["galveston", "matagorda"] as const) {
  const html = await renderedWaterPage(id);
  const h1s = html.match(/<h1[\s>]/g) ?? [];
  assert.equal(h1s.length, 1, `${id} rendered ${h1s.length} h1 tags`);
  assert.match(html, /<h1 class="page-title mt-3 text-\[color:var\(--cream\)\]">/);
  assert.match(html, /On This Water · Texas desk/);
  const shortName = AREA_BY_ID[id].shortName;
  assert.match(
    html,
    new RegExp(`<h2 class="mt-1 font-heading text-5xl text-\\[color:var\\(--cream\\)\\]">${shortName}</h2>`),
    `${id} card title`,
  );
  if (id === "matagorda") {
    const faq = waterPageFaq("matagorda");
    assert.ok(faq);
    assert.match(html, /id="water-faq-title"/);
    assert.doesNotMatch(html, /Rollover/);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
      (match) => JSON.parse(match[1]) as { "@type"?: string; mainEntity?: { name: string; acceptedAnswer: { text: string } }[] },
    );
    const faqLd = blocks.find((block) => block["@type"] === "FAQPage");
    assert.ok(faqLd, "matagorda FAQPage JSON-LD");
    assert.deepEqual(
      faqLd.mainEntity?.map((entry) => entry.name),
      faq.map((item) => item.question),
    );
    for (const item of faq) {
      assert.equal(html.includes(item.question), true, item.question);
      assert.equal(html.includes(item.answer), true, item.answer);
      assert.equal(item.answer.startsWith("No"), false, item.answer);
    }
  }
}

globalThis.fetch = originalFetch;

const curveHours = [0, 1, 2, 3, 4, 5].map((hour) => ({
  time: `2026-12-26 ${String(hour).padStart(2, "0")}:00`,
  height: hour < 3 ? hour * 0.2 : (5 - hour) * 0.2,
}));

function curveHtml(
  station: string | null,
  fallback?: "no_predictions" | "fetch_failed",
) {
  return renderToStaticMarkup(
    createElement(TideCurve, {
      hourly: curveHours,
      timezone: "America/Chicago",
      source: "modeled",
      station,
      fallback,
    }),
  );
}

assert.equal(
  tideModeledLine("8723970", "fetch_failed"),
  "NOAA gauge 8723970 didn't answer this hour, so this is the modeled M2 clock. Not a buoy.",
);
assert.equal(
  tideModeledLine(null),
  "Modeled M2 clock — no NOAA gauge on this water. Not a buoy.",
);
assert.equal(
  tideModeledLine("8776604", "no_predictions"),
  "Modeled M2 clock — NOAA gauge 8776604 has no tide predictions. Not a buoy.",
);

clearTidePredictionCacheForTests();
globalThis.fetch = (async () => {
  throw new Error("fetch failed");
}) as typeof fetch;
const marathonMiss = await loadTides(AREA_BY_ID.marathon, now);
assert.equal(marathonMiss.source, "noaa");
assert.equal(marathonMiss.publishedTable, true);
const marathonMissHtml = renderToStaticMarkup(
  createElement(TideCurve, {
    hourly: marathonMiss.hourly,
    timezone: "America/Chicago",
    source: marathonMiss.source,
    station: AREA_BY_ID.marathon.noaaStation,
    publishedTable: marathonMiss.publishedTable,
  }),
);
assert.match(marathonMissHtml, /NOAA tide predictions, gauge 8723970, published table\. Not a buoy\./);
assert.doesNotMatch(marathonMissHtml, /didn't answer this hour/);
assert.doesNotMatch(marathonMissHtml, /no NOAA gauge/);
const marathonCard = renderToStaticMarkup(
  createElement(MorningCard, {
    area: AREA_BY_ID.marathon,
    briefing: {
      kind: "today",
      overall: 6,
      area: AREA_BY_ID.marathon,
      when: [],
      conditions: {
        tides: { ...marathonMiss, hourly: curveHours },
        weather: { windMph: 8, wx: "clear" },
        moon: { phase: 0.5, illumination: 0.5, name: "Half", springNeap: "mid" },
      },
    } as MorningSnapshot["briefing"],
    yolo: null,
    heading: "h2",
  }),
);
assert.match(marathonCard, /NOAA tide predictions, gauge 8723970, published table\. Not a buoy\./);
assert.doesNotMatch(marathonCard, /no NOAA gauge/);
assert.doesNotMatch(marathonCard, /didn't answer this hour/);

const modeledMissHtml = curveHtml("8723970", "fetch_failed").replaceAll("&#x27;", "'");
assert.match(modeledMissHtml, /NOAA gauge 8723970 didn't answer this hour/);

const androsHtml = curveHtml(AREA_BY_ID.andros.noaaStation);
assert.match(androsHtml, /Modeled M2 clock — no NOAA gauge on this water\. Not a buoy\./);
assert.doesNotMatch(androsHtml, /didn't answer/);
const baffinHtml = curveHtml(AREA_BY_ID.baffin.noaaStation, "no_predictions");
assert.match(baffinHtml, /NOAA gauge 8776604 has no tide predictions/);
assert.doesNotMatch(baffinHtml, /no NOAA gauge/);
assert.doesNotMatch(baffinHtml, /didn't answer/);

globalThis.fetch = originalFetch;

const linkedWaterIds = ["galveston", "sabine", "grand-isle", "marathon", "key-west", "biscayne"] as const;
assert.equal(waterPageById("key-largo"), undefined);
for (const id of linkedWaterIds) assert.equal(waterPageById(id)?.path, `/water/${id}`, id);

function listItems(html: string) {
  return [...html.matchAll(/<li\b[^>]*>[\s\S]*?<\/li>/g)].map((match) => match[0]);
}

for (const id of [...linkedWaterIds, "key-largo"] as const) {
  const html = renderToStaticMarkup(
    createElement(CoastHubWaters, { rows: [{ area: AREA_BY_ID[id], briefing: null }] }),
  );
  const page = waterPageById(id);
  if (page) {
    assert.equal(html.includes(`href="${page.path}"`), true, id);
    assert.match(html, new RegExp(`${page.waterName}(?:<!-- -->)? fishing report`));
  } else assert.equal(html.includes("/water/"), false, html);
  assert.equal(/water temp/i.test(html), false, html);
  for (const li of listItems(html)) {
    for (const inner of li.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) {
      assert.equal(/<a\b/.test(inner[1] ?? ""), false, li);
    }
  }
}

for (const id of [...linkedWaterIds, "key-largo"] as const) {
  const html = renderToStaticMarkup(await MorningDesk({ areaId: id }));
  const page = waterPageById(id);
  if (page) {
    assert.equal(html.includes(`href="${page.path}"`), true, id);
    assert.equal(html.includes(">Fishing report<"), true, id);
  } else assert.equal(html.includes("/water/"), false, html);
  const report = html.match(/<a href="\/water\/[^"]+"[^>]*>[\s\S]*?<\/a>/);
  if (report) assert.equal(/water temp/i.test(report[0]), false, report[0]);
}

const predictionStations = [...new Set(AREAS.map((area) => area.noaaStation).filter((id): id is string => Boolean(id)))];
for (const station of predictionStations) {
  const table = JSON.parse(read(`data/tide-predictions/${station}.json`)) as {
    begin: string;
    end: string;
    hourly: { t: string }[];
    hilo: { t: string }[];
  };
  assert.equal(table.begin, "20261220", station);
  assert.equal(table.end, "20270331", station);
  if (station === "8776604" || station === "8723689" || station === "9752621") {
    assert.equal(table.hourly.length, 0, station);
    continue;
  }
  assert.equal(table.hourly[0]?.t, "2026-12-20 00:00", station);
  assert.equal(table.hourly.at(-1)?.t, "2027-03-31 23:00", station);
  assert.ok(table.hilo.length > 0, station);
}
assert.match(read("lib/newsletter.ts"), /getBriefing/);
assert.match(read("app/api/letter/route.ts"), /getNewsletter/);
assert.match(read("lib/conditions.ts"), /loadTides/);

const waterFetchLibs = [
  "lib/noaa.ts",
  "lib/nws.ts",
  "lib/openmeteo.ts",
  "lib/ndbc.ts",
  "lib/hab.ts",
  "lib/salinity.ts",
  "lib/sargassum.ts",
  "lib/rivers.ts",
  "lib/layers.ts",
  "lib/conditions.ts",
  "lib/briefing.ts",
  "lib/tides.ts",
  "lib/snapshot-store.ts",
] as const;
for (const path of waterFetchLibs) {
  const source = read(path);
  if (path !== "lib/tides.ts" && path !== "lib/snapshot-store.ts") {
    assert.equal(source.includes("next: { revalidate:"), false, path);
    assert.doesNotMatch(source, /revalidate:\s*\d/, path);
  }
}
assert.match(read("lib/calendar.ts"), /getYoloDay/);
assert.match(read("lib/calendar.ts"), /readOrCreateCalendar/);
assert.match(read("lib/external-fetch.ts"), /revalidate: fields\.revalidate/);
assert.match(read("lib/noaa.ts"), /fetchExternal/);
assert.match(read("lib/nws.ts"), /fetchExternal/);
assert.match(read("lib/openmeteo.ts"), /fetchExternal/);
assert.match(read("lib/conditions.ts"), /loadTides/);
assert.match(read("lib/briefing.ts"), /getYoloDay/);
assert.match(read("lib/tides.ts"), /TIDE_PREDICTION_REVALIDATE_S = 8 \* 3600/);
assert.match(read("lib/tides.ts"), /TIDE_PREDICTION_REVALIDATE_S \* 1000/);
assert.doesNotMatch(read("next.config.ts"), /\/water/);
assert.doesNotMatch(read("vercel.json"), /water/);
assert.doesNotMatch(read("proxy.ts"), /\/water/);

const waterWindow = await withFetchRevalidate(WATER_PAGE_REVALIDATE_S, async () => fetchCacheFields("no-store"));
assert.deepEqual(waterWindow, { revalidate: WATER_PAGE_REVALIDATE_S });
assert.deepEqual(fetchCacheFields("no-store"), { cache: "no-store" });

assert.equal(waterAsOfLine("2026-12-28T12:00:00.000Z"), "As of 6:00 AM CT");
assert.equal(waterAsOfLine("2026-12-28T18:07:00.000Z"), "As of 12:07 PM CT");
assert.equal(waterAsOfLine("2026-07-04T17:05:00.000Z"), "As of 12:05 PM CT");
assert.equal(waterAsOfLine(null), null);
assert.equal(waterAsOfLine("not-a-date"), null);
assert.match(pageSource, /As of |waterAsOfLine/);
assert.doesNotMatch(pageSource, /new Date\(\)/);

console.log(`ok water pages ${WATER_PAGES.length}; sitemap includes ${WATER_PAGES.length}`);
