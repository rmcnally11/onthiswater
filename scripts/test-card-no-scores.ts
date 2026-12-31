import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MorningCard } from "../app/(cards)/card/page.tsx";
import { CalendarCard } from "../app/(cards)/card/calendar/page.tsx";
import JoinPage from "../app/(public)/join/page.tsx";
import JoinThanksPage from "../app/(public)/join/thanks/page.tsx";
import { ALMANAC_PLACEMENTS, almanacSubscribeHref } from "../components/almanac-subscribe.tsx";
import { CoastHubWaters, coastTopAfter } from "../components/coast-hub-waters.tsx";
import { JoinStrip } from "../components/join-strip.tsx";
import { SiteFooter } from "../components/site-footer.tsx";
import { AmazingChip, MonthGrid } from "../components/month-grid.tsx";
import { YoloBanner } from "../components/yolo-banner.tsx";
import { resolveMorningHour } from "../lib/briefing.ts";
import { coastHub } from "../lib/coast-hubs.ts";
import { getArea } from "../lib/data/areas.ts";
import { morningHref } from "../lib/hrefs.ts";
import { letterHasScore } from "../lib/letter-copy.ts";
import { morningLine } from "../lib/morning.ts";
import { snapshotKey } from "../lib/snapshot-store.ts";
import { formatYmdLong, parseHourStamp, snapshotHour, snapshotHourStamp } from "../lib/time.ts";
import {
  calendarCardUrl,
  calendarTweetText,
  morningAlt,
  morningCardUrl,
  morningTweetText,
  withHourStamp,
} from "../lib/tweet.ts";
import type { Briefing, CalendarDay } from "../lib/types.ts";

function visibleCard(html: string) {
  const attrs = [...html.matchAll(/\s(?:alt|aria-label|title)="([^"]*)"/gi)].map((match) => match[1] ?? "");
  const text = html.replace(/<[^>]+>/g, " ");
  return `${text}\n${attrs.join("\n")}`;
}

function assertNoPrintedScore(label: string, html: string, scores: string[]) {
  assert.doesNotMatch(html, /of 10|OF 10|Scores are 1/i, `${label} still says of 10`);
  const visible = visibleCard(html);
  assert.equal(letterHasScore(visible), false, `${label}: ${visible.slice(0, 500)}`);
  for (const score of scores) {
    const escaped = score.replace(".", "\\.");
    assert.doesNotMatch(
      visible,
      new RegExp(`(?<![0-9.])${escaped}(?![0-9])`),
      `${label} still prints ${score}`,
    );
  }
}

const area = getArea("galveston");
const yoloDate = "2026-10-18";

function briefing(overall: number): Briefing {
  return {
    area,
    activity: "all",
    generatedAt: "2026-10-17T12:00:00.000Z",
    forDate: "2026-10-17",
    kind: "today",
    confidence: "high",
    overall,
    headline: "Reds today.",
    where: [],
    when: [],
    why: [],
    species: [],
    conditions: {
      areaId: "galveston",
      waterTempF: 78.4,
      waterTempSource: "NOAA",
      tides: {
        stage: "incoming",
        anomalyFt: 0.8,
        source: "noaa",
        hourly: [],
        nextHiLo: [],
        predictedNow: 1.2,
        rangeFt: 1.4,
        station: "8771450",
      },
      weather: {
        airF: 80,
        windMph: 12,
        windGustMph: 16,
        windDirDeg: 140,
        windCardinal: "SE",
        pressureMb: 1016.2,
        pressureTrendMb: 1.4,
        pressureSource: "open-meteo",
        pressureCite: "Open-Meteo modeled",
        precipChance: 20,
        precipIn: 0,
        sky: "Partly cloudy",
        wx: "clouds",
        source: "open-meteo",
        fetchedAt: "2026-10-17T12:00:00.000Z",
      },
      moon: { phase: 0.6, name: "Waxing gibbous", illumination: 0.72, springNeap: "mid" },
    },
    warnings: [],
    access: [],
    legal: [],
  } as Briefing;
}

function day(date: string, score: number, yolo = false): CalendarDay {
  return {
    date,
    score,
    confidence: "forecast",
    drivers: ["waxing gibbous · mid", "tide range ~1.4 ft", "wind to 12 mph"],
    bestWindow: null,
    amazing: score >= 8,
    yolo,
    moon: {
      name: "Waxing gibbous",
      glyph: "☽",
      phase: 0.6,
      illumination: 0.72,
      springNeap: "mid",
    },
    tides: [
      { type: "H", time: "6:12a", height: 1.2 },
      { type: "L", time: "12:40p", height: 0.2 },
    ],
    tideRangeFt: 1.4,
    windMph: 12,
    precipChance: 20,
    wx: "clouds",
  };
}

const today = briefing(7.9);
const yolo = day(yoloDate, 9.3, true);
const dry = formatYmdLong(yoloDate, area.timezone);

const scored = morningLine(today, yolo);
assert.match(scored, /Galveston 7\.9 this morning/);
assert.match(scored, /Scores are 1–10, not a bite/);
assert.match(scored, /Wind versus the table: \+0\.8 ft/);
assert.equal(letterHasScore(scored), true);

const clean = morningLine(today, yolo, { noScore: true });
assert.equal(letterHasScore(clean), false, clean);
assert.match(clean, /Galveston this morning\. 12 mph SE\./);
assert.match(clean, /Partly cloudy/);
assert.match(clean, new RegExp(`Best dry day is ${dry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
assert.doesNotMatch(clean, /7\.9|9\.3|of 10|Scores are 1/);
assert.match(clean, /\+0\.8 ft/);

const forecast = morningLine({ ...today, kind: "forecast", forDate: yoloDate }, yolo, { noScore: true });
assert.equal(letterHasScore(forecast), false, forecast);
assert.match(forecast, /Galveston on /);
assert.match(forecast, /12 mph SE/);
assert.doesNotMatch(forecast, /7\.9|Scores are/);

const astro = morningLine({ ...today, kind: "astronomical", forDate: yoloDate }, null, { noScore: true });
assert.equal(letterHasScore(astro), false, astro);
assert.match(astro, /tide, moon, and season only/);
assert.doesNotMatch(astro, /7\.9|Scores are|Best dry day/);

const morningHtml = renderToStaticMarkup(createElement(MorningCard, { area, briefing: today, yolo }));
assertNoPrintedScore("card", morningHtml, ["7.9", "9.3", "8.6", "9.0"]);
assert.match(morningHtml, /On This Water/);
assert.match(morningHtml, /Galveston/);
assert.match(visibleCard(morningHtml), /12 mph/);
assert.match(visibleCard(morningHtml), /Partly cloudy/);
assert.match(visibleCard(morningHtml), /Best dry day is/);
assert.doesNotMatch(morningHtml, /ScoreRing|score-ring/);

const gridDays = [day("2026-10-02", 8.6), day("2026-10-04", 9)];
const gridProps = {
  year: 2026,
  month: 10,
  days: gridDays,
  timezone: area.timezone,
  areaId: area.id,
  theater: area.theater,
  activity: "all",
};

const hiddenGrid = renderToStaticMarkup(createElement(MonthGrid, { ...gridProps, hideScores: true }));
assertNoPrintedScore("month grid", hiddenGrid, ["8.6", "9.0", "9.3", "7.9"]);
assert.match(hiddenGrid, /title="2026-10-02 · Waxing gibbous ·/);
assert.match(hiddenGrid, /title="2026-10-04 · Waxing gibbous ·/);
assert.doesNotMatch(hiddenGrid, /title="[^"]*· (?:8\.6|9) ·/);
assert.doesNotMatch(hiddenGrid, />8\.6<|>9\.0<|>9</);

const shownGrid = renderToStaticMarkup(createElement(MonthGrid, gridProps));
assert.match(shownGrid, />8\.6</);
assert.match(shownGrid, />9\.0</);
assert.doesNotMatch(shownGrid, />9</);
assert.match(shownGrid, /title="2026-10-02 · 8\.6 ·/);
assert.match(shownGrid, /title="2026-10-04 · 9 ·/);

const hiddenChip = renderToStaticMarkup(
  createElement(AmazingChip, {
    day: gridDays[0]!,
    areaId: area.id,
    theater: area.theater,
    activity: "all",
    timezone: area.timezone,
    hideScores: true,
  }),
);
assertNoPrintedScore("chip", hiddenChip, ["8.6"]);
assert.doesNotMatch(hiddenChip, />8\.6</);

const shownChip = renderToStaticMarkup(
  createElement(AmazingChip, {
    day: gridDays[0]!,
    areaId: area.id,
    theater: area.theater,
    activity: "all",
    timezone: area.timezone,
  }),
);
assert.match(shownChip, />8\.6</);

const hiddenYolo = renderToStaticMarkup(
  createElement(YoloBanner, {
    day: yolo,
    areaId: area.id,
    theater: area.theater,
    activity: "all",
    timezone: area.timezone,
    hideScore: true,
  }),
);
assertNoPrintedScore("yolo", hiddenYolo, ["9.3"]);
assert.match(hiddenYolo, /Best dry day left this month/);
assert.match(visibleCard(hiddenYolo), new RegExp(dry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.doesNotMatch(hiddenYolo, />9\.3</);

const shownYolo = renderToStaticMarkup(
  createElement(YoloBanner, {
    day: yolo,
    areaId: area.id,
    theater: area.theater,
    activity: "all",
    timezone: area.timezone,
  }),
);
assert.match(shownYolo, />9\.3</);

const ascension = getArea("ascension");
const calendarHtml = renderToStaticMarkup(
  createElement(CalendarCard, {
    area: ascension,
    months: [{ year: 2026, month: 10, label: "October", days: gridDays }],
    yolo,
  }),
);
assertNoPrintedScore("card calendar", calendarHtml, ["7.9", "8.6", "9.0", "9.3"]);
assert.match(calendarHtml, /Ascension/);
assert.match(calendarHtml, /On This Water/);
assert.match(visibleCard(calendarHtml), /Best dry day/);
assert.doesNotMatch(calendarHtml, />8\.6<|>9\.0<|>9\.3<|>9</);
assert.doesNotMatch(calendarHtml, /of 10|OF 10/i);

const quietCalendar = renderToStaticMarkup(
  createElement(CalendarCard, { area: ascension, months: null, yolo: null }),
);
assertNoPrintedScore("quiet calendar", quietCalendar, ["7.9", "8.6", "9.0"]);
assert.match(quietCalendar, /Calendar did not set/);

const cardSource = readFileSync(new URL("../app/(cards)/card/page.tsx", import.meta.url), "utf8");
assert.doesNotMatch(cardSource, /ScoreRing|of 10|OF 10|Scores are 1/);
assert.match(cardSource, /noScore:\s*true/);
assert.match(cardSource, /getMorningSnapshot\(area\.id, undefined, undefined, q\.h, "card"\)/);
assert.match(cardSource, /HouseCardFrame className="box-border h-\[675px\] w-\[1200px\]"/);
assert.match(
  cardSource,
  /HouseCardFrame className="box-border h-\[675px\] w-full max-w-\[1200px\] min-\[1200px\]:flex min-\[1200px\]:w-\[1200px\]"/,
);
assert.match(cardSource, /Gauge quiet · \{area\.shortName\}/);

const calendarSource = readFileSync(new URL("../app/(cards)/card/calendar/page.tsx", import.meta.url), "utf8");
assert.match(calendarSource, /hideScores/);
assert.match(calendarSource, /hideScore/);
assert.doesNotMatch(calendarSource, /ScoreRing|of 10|toFixed/);

const gridSource = readFileSync(new URL("../components/month-grid.tsx", import.meta.url), "utf8");
assert.match(gridSource, /score\.toFixed\(1\)/);
assert.doesNotMatch(gridSource, /toFixed\(0\)/);
assert.match(gridSource, /hideScores \? null : <ScoreDot/);

const now = new Date("2026-10-06T11:10:00Z");
const later = new Date("2026-10-07T18:40:00Z");
for (const areaId of ["alphonse", "ascension", "galveston"]) {
  const desk = getArea(areaId);
  const stamp = snapshotHourStamp(now, desk.timezone);
  const image = withHourStamp(morningCardUrl(desk.id, desk.theater), stamp);
  const calendarImage = withHourStamp(calendarCardUrl(desk.id, desk.theater), stamp);
  const h = new URL(image).searchParams.get("h");
  assert.equal(h, stamp, image);
  assert.equal(new URL(calendarImage).searchParams.get("h"), stamp);
  assert.match(image, new RegExp(`/card\\?area=${desk.id}&theater=${desk.theater}&h=${stamp}$`));
  const parsed = parseHourStamp(h);
  assert.ok(parsed);
  const feed = resolveMorningHour(desk.id, undefined, undefined, stamp, now);
  const card = resolveMorningHour(desk.id, undefined, undefined, h, later);
  assert.equal(card.key, feed.key, `${areaId} /card?h= drifted from the tweet snapshot`);
  assert.equal(card.dateYmd, parsed.ymd);
  assert.equal(card.hourKey, parsed.hour);
  assert.equal(card.key, snapshotKey(desk.id, "all", parsed.ymd, parsed.hour));
  const unpinned = resolveMorningHour(desk.id, undefined, undefined, undefined, later);
  assert.notEqual(unpinned.key, feed.key);
}

assert.equal(snapshotHour(now, "America/Chicago").hour, "06");
assert.equal(snapshotHourStamp(now, "Indian/Mahe"), "2026-10-06-15");
assert.equal(parseHourStamp("2026-10-06-24"), null);
assert.equal(parseHourStamp("2026-10-06-8"), null);
assert.deepEqual(parseHourStamp("2026-10-06-06"), { ymd: "2026-10-06", hour: "06" });

const dated = resolveMorningHour("galveston", "all", "2026-11-02", null, now);
assert.equal(dated.dateYmd, "2026-11-02");
assert.equal(dated.hourKey, "08");
const pinnedOverDate = resolveMorningHour("galveston", "all", "2099-01-01", "2026-10-06-06", later);
assert.equal(pinnedOverDate.dateYmd, "2026-10-06");
assert.equal(pinnedOverDate.hourKey, "06");

const tweet = morningTweetText(today, yolo, "Wind is the tide");
assert.match(tweet, /Galveston fishing weather: 7\.9 this morning/);
assert.match(tweet, /1–10, not a bite/);
assert.match(tweet, /Best dry day left is 10-18/);
assert.match(morningAlt(today), /7\.9 of 10/);
assert.match(calendarTweetText("Ascension", "ascension", "mexico", [yolo]), /\(9\.3\)/);

const tweetSource = readFileSync(new URL("../lib/tweet.ts", import.meta.url), "utf8");
assert.match(tweetSource, /getMorningSnapshot\(area\.id, undefined, undefined, stamp\)/);
assert.match(tweetSource, /withHourStamp\(morningCardUrl\(/);
assert.match(tweetSource, /withHourStamp\(calendarCardUrl\(/);
assert.match(tweetSource, /briefing\.overall\.toFixed\(1\)/);

assert.doesNotMatch(morningHtml, /substack\.com\/subscribe/);
assert.doesNotMatch(calendarHtml, /substack\.com\/subscribe/);
assert.match(cardSource, /<AlmanacSubscribe placement="card"/);
assert.match(calendarSource, /<AlmanacSubscribe placement="card"/);
assert.doesNotMatch(cardSource, /opengraph-image|\/api\/og/);

const subscribeOrigin = "https://thegoodpiratesalmanac.substack.com/subscribe";
for (const placement of [
  "home",
  "morning",
  "field-letter",
  "for-the-letter",
  "join",
  "join-thanks",
  "join-strip",
  "card",
  "coast",
  "coast-top",
  "footer",
] as const) {
  const href = almanacSubscribeHref(placement);
  assert.equal(href.includes("amp;"), false, href);
  assert.equal(
    href,
    `${subscribeOrigin}?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=${placement}`,
  );
}
const coastHref = almanacSubscribeHref("coast");
const footerHref = almanacSubscribeHref("footer");
assert.equal(coastHref.includes("amp;"), false, coastHref);
assert.equal(
  coastHref,
  `${subscribeOrigin}?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=coast`,
);
assert.equal(footerHref.includes("amp;"), false, footerHref);
assert.equal(
  footerHref,
  `${subscribeOrigin}?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=footer`,
);

const coastSource = readFileSync(new URL("../app/(public)/[coast]/page.tsx", import.meta.url), "utf8");
const coastBlock = coastSource.indexOf('<AlmanacSubscribe placement="coast" />');
const coastWaters = coastSource.indexOf("<CoastHubWaters");
assert.ok(coastWaters > 0 && coastBlock > coastWaters, "coast block sits under the waters list");

assert.equal(ALMANAC_PLACEMENTS.includes("coast-top"), true);
const coastTopHref = almanacSubscribeHref("coast-top");
assert.equal(coastTopHref.includes("amp;"), false, coastTopHref);
assert.equal(coastTopHref.endsWith("utm_content=coast-top"), true);
assert.equal(coastTopHref.endsWith("utm_content=coast"), false);
assert.equal(almanacSubscribeHref("coast").endsWith("utm_content=coast-top"), false);
assert.equal(coastTopAfter(0), 0);
assert.equal(coastTopAfter(1), 1);
assert.equal(coastTopAfter(2), 2);
assert.equal(coastTopAfter(8), 2);

const watersSource = readFileSync(new URL("../components/coast-hub-waters.tsx", import.meta.url), "utf8");
assert.match(watersSource, /almanacSubscribeHref\("coast-top"\)/);
assert.match(watersSource, /min-h-11/);
assert.match(watersSource, /Get the Saturday letter free/);
assert.match(watersSource, /The Saturday Field Letter, free in your inbox\./);
assert.match(watersSource, /The Good Pirate&apos;s Almanac/);
assert.match(watersSource, /border-\[color:var\(--copper\)\]/);
assert.equal(watersSource.includes('placement="coast"'), false);

function hrefsIn(html: string) {
  return [...html.matchAll(/href="([^"]+)"/g)].map((match) => (match[1] ?? "").replaceAll("&amp;", "&"));
}

const texas = coastHub("texas");
assert.ok(texas && texas.waters.length >= 3, "texas hub has a third water card");
const texasRows = texas.waters.slice(0, 3).map((area) => ({ area, briefing: null }));
const texasHtml = renderToStaticMarkup(createElement(CoastHubWaters, { rows: texasRows }));
const texasHrefs = hrefsIn(texasHtml);
const thirdCard = morningHref({ areaId: texasRows[2].area.id, theater: texasRows[2].area.theater });
const secondCard = morningHref({ areaId: texasRows[1].area.id, theater: texasRows[1].area.theater });
const secondAt = texasHrefs.indexOf(secondCard);
const topAt = texasHrefs.indexOf(coastTopHref);
const thirdAt = texasHrefs.indexOf(thirdCard);
assert.ok(secondAt >= 0 && topAt >= 0 && thirdAt >= 0, texasHrefs.join("\n"));
assert.ok(topAt > secondAt, texasHrefs.join("\n"));
assert.ok(topAt < thirdAt, "coast page renders coast-top before the third card");
assert.equal(texasHrefs.includes(almanacSubscribeHref("coast")), false);
assert.equal(texasHrefs.includes(almanacSubscribeHref("footer")), false);
const coastTopAside = texasHtml.slice(
  texasHtml.indexOf('data-testid="almanac-coast-top"'),
  texasHtml.indexOf("</aside>") + "</aside>".length,
);
assert.match(coastTopAside, /data-placement="coast-top"/);
assert.match(coastTopAside, /aria-labelledby="almanac-coast-top-heading"/);
assert.match(coastTopAside, /id="almanac-coast-top-heading"/);
assert.match(coastTopAside, /min-h-11/);
assert.doesNotMatch(coastTopAside, /of 10|honey hole|Scores are/i);
assert.equal(coastTopAside.includes("--panel"), false);

const oneHtml = renderToStaticMarkup(
  createElement(CoastHubWaters, { rows: texasRows.slice(0, 1) }),
);
const oneHrefs = hrefsIn(oneHtml);
const onlyCard = morningHref({ areaId: texasRows[0].area.id, theater: texasRows[0].area.theater });
assert.ok(oneHrefs.indexOf(onlyCard) < oneHrefs.indexOf(coastTopHref), oneHrefs.join("\n"));
assert.equal(oneHrefs.includes(thirdCard), false);
assert.equal(oneHrefs.filter((href) => href === coastTopHref).length, 1);
const twoHrefs = hrefsIn(
  renderToStaticMarkup(createElement(CoastHubWaters, { rows: texasRows.slice(0, 2) })),
);
assert.equal(twoHrefs.indexOf(thirdCard), -1);
assert.ok(twoHrefs.indexOf(secondCard) < twoHrefs.indexOf(coastTopHref));
console.log(`ok almanac utm_content=coast-top before third card ${coastTopHref}`);

const footerHtml = renderToStaticMarkup(createElement(SiteFooter));
const footerLink = footerHtml.match(/<a\b[^>]*data-testid="almanac-footer-link"[^>]*>/);
assert.ok(footerLink, "SiteFooter renders data-testid=almanac-footer-link");
const footerLinkHref = (footerLink[0].match(/href="([^"]+)"/)?.[1] ?? "").replaceAll("&amp;", "&");
assert.equal(footerLinkHref, footerHref);
assert.equal(footerHref.includes("utm_content=footer"), true, footerHref);
assert.equal(footerHref.includes("amp;"), false, footerHref);
assert.match(footerHtml, /Want the Saturday letter\?/);
assert.match(footerHtml, /Join the list/);
assert.ok(
  footerHtml.indexOf('data-testid="almanac-footer-link"') < footerHtml.search(/href="\/join/),
  "almanac-footer-link before /join",
);
console.log(`ok almanac utm_content=coast utm_content=footer ${coastHref} ${footerHref}`);
assert.equal(almanacSubscribeHref("join-thanks").endsWith("utm_content=join"), false);
assert.equal(almanacSubscribeHref("join").endsWith("utm_content=join"), true);
assert.equal(almanacSubscribeHref("join-strip").endsWith("utm_content=join"), false);
const joinStripHref = almanacSubscribeHref("join-strip");
assert.equal(
  joinStripHref,
  `${subscribeOrigin}?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=join-strip`,
);

function decodedHrefs(html: string) {
  return [...html.matchAll(/href="([^"]+)"/g)].map((match) => (match[1] ?? "").replaceAll("&amp;", "&"));
}

const joinHtml = renderToStaticMarkup(createElement(JoinPage));
const joinHrefs = decodedHrefs(joinHtml);
assert.ok(joinHrefs.includes(almanacSubscribeHref("join")), joinHrefs.join("\n"));
assert.equal(
  joinHrefs.some((href) => href.endsWith("utm_content=join-thanks")),
  false,
);

const thanksHtml = renderToStaticMarkup(createElement(JoinThanksPage));
const thanksHrefs = decodedHrefs(thanksHtml);
assert.ok(thanksHrefs.includes(almanacSubscribeHref("join-thanks")), thanksHrefs.join("\n"));
assert.equal(
  thanksHrefs.some((href) => href.endsWith("utm_content=join")),
  false,
);
assert.match(thanksHtml, /on the list/);
assert.match(thanksHtml, /data-placement="join-thanks"/);
assert.doesNotMatch(thanksHtml, /of 10|affiliate|sponsor/i);

const mailSource = readFileSync(new URL("../components/morning-mail.tsx", import.meta.url), "utf8");
assert.match(mailSource, /\/join\/thanks\$\{window\.location\.search\}/);
const joinSource = readFileSync(new URL("../app/(public)/join/page.tsx", import.meta.url), "utf8");
assert.match(joinSource, /<AlmanacSubscribe placement="join"/);
assert.equal(joinSource.includes("searchParams"), false);
assert.equal(joinSource.includes("join-strip"), false);
assert.equal(joinSource.includes("JoinStrip"), false);
assert.equal(joinHrefs.includes(joinStripHref), false);

const stripSource = readFileSync(new URL("../components/join-strip.tsx", import.meta.url), "utf8");
assert.match(stripSource, /almanacSubscribeHref\("join-strip", areaId\)/);
assert.match(stripSource, /Get the Saturday letter free/);
assert.match(stripSource, /The Good Pirate&apos;s Almanac/);
assert.match(stripSource, /The Saturday Field Letter, free in your inbox\./);
assert.match(stripSource, /areaId\?: string/);
assert.match(stripSource, /data-testid="join-strip"/);
assert.match(stripSource, /w-full sm:w-auto/);
assert.equal(stripSource.includes("joinHref"), false);
assert.equal(stripSource.includes("JoinLink"), false);
assert.equal(stripSource.includes('href="/join"'), false);
assert.equal(stripSource.includes("'/join"), false);
assert.equal(stripSource.includes("does not use it"), false);

assert.equal(
  almanacSubscribeHref("join-strip"),
  `${subscribeOrigin}?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=join-strip`,
);
assert.equal(
  almanacSubscribeHref("join-strip", "grand-isle").endsWith("utm_content=join-strip&utm_term=grand-isle"),
  true,
);

const stripHtml = renderToStaticMarkup(createElement(JoinStrip));
const stripHrefs = decodedHrefs(stripHtml);
assert.deepEqual(stripHrefs, [joinStripHref]);
assert.equal(
  stripHrefs.some((href) => href === "/join" || href.startsWith("/join?") || href.includes("/join")),
  false,
);
assert.match(stripHtml, /data-testid="join-strip"/);
assert.match(stripHtml, /aria-labelledby="almanac-join-strip-heading"/);
assert.match(stripHtml, /id="almanac-join-strip-heading"/);
assert.match(stripHtml, /Get the Saturday letter free/);
assert.match(stripHtml, /Saturday Field Letter/);
assert.match(stripHtml, /The Saturday Field Letter, free in your inbox\./);
assert.doesNotMatch(stripHtml, /of 10|Scores are 1/i);

const galvestonStrip = renderToStaticMarkup(createElement(JoinStrip, { areaId: "galveston" }));
assert.match(galvestonStrip, /reads Galveston/);
assert.equal(
  decodedHrefs(galvestonStrip)[0]?.endsWith("utm_content=join-strip&utm_term=galveston"),
  true,
);
assert.doesNotMatch(galvestonStrip, /of 10|Scores are 1/i);

const grandIsleStrip = renderToStaticMarkup(createElement(JoinStrip, { areaId: "grand-isle" }));
assert.match(grandIsleStrip, /Grand Isle/);
assert.match(grandIsleStrip, /Venice/);
assert.equal(
  decodedHrefs(grandIsleStrip)[0]?.endsWith("utm_content=join-strip&utm_term=grand-isle"),
  true,
);
assert.doesNotMatch(grandIsleStrip, /of 10|Scores are 1/i);

const footerSource = readFileSync(new URL("../components/site-footer.tsx", import.meta.url), "utf8");
assert.match(footerSource, /joinHref\(joinRefForPath\(pathname\)\)/);
assert.match(footerSource, /almanacSubscribeHref\("footer"\)/);
assert.match(footerSource, /Join the list/);
assert.match(footerSource, /Want the Saturday letter\?/);
assert.equal(footerSource.includes("AlmanacSubscribe"), false);
assert.equal(footerSource.includes("join-strip"), false);
const almanacSrc = footerSource.indexOf('almanacSubscribeHref("footer")');
const joinSrc = footerSource.indexOf("Join the list");
assert.ok(almanacSrc !== -1 && joinSrc > almanacSrc, "Almanac href before the Join the list anchor");
assert.equal(footerLinkHref === joinStripHref, false);
console.log(`ok almanac utm_content=join-strip ${joinStripHref}`);

console.log("ok card");
console.log(clean);
