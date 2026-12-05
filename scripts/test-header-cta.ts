import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ALMANAC_PLACEMENTS, almanacSubscribeHref } from "../components/almanac-subscribe.tsx";
import { SiteFooter } from "../components/site-footer.tsx";

assert.equal(ALMANAC_PLACEMENTS.includes("header"), true);

const href = almanacSubscribeHref("header");
assert.equal(href.includes("utm_content=header"), true, href);
assert.equal(href.includes("thegoodpiratesalmanac.substack.com/subscribe"), true, href);
assert.equal(href.includes("amp;"), false, href);
assert.equal(
  href,
  "https://thegoodpiratesalmanac.substack.com/subscribe?utm_source=onthiswater&utm_medium=site&utm_campaign=subscribe-block&utm_content=header",
);

const header = readFileSync(new URL("../components/site-header.tsx", import.meta.url), "utf8");
const headerMarker = 'almanacSubscribeHref("header")';
assert.equal(header.split(headerMarker).length - 1, 2);
assert.ok(header.split("joinTo").length - 1 >= 2);
assert.match(header, /joinHref\(joinRefForPath\(/);

const footerHref = almanacSubscribeHref("footer");
assert.equal(footerHref.includes("utm_content=footer"), true, footerHref);
assert.equal(footerHref.includes("amp;"), false, footerHref);

const footer = readFileSync(new URL("../components/site-footer.tsx", import.meta.url), "utf8");
assert.equal(footer.split('almanacSubscribeHref("footer")').length - 1, 1);
assert.equal(footer.includes("AlmanacSubscribe"), false);
assert.equal(footer.includes("join-strip"), false);
assert.match(footer, /Want the Saturday letter\?/);
assert.match(footer, /Join the list/);
assert.match(footer, /Get the Saturday letter free/);
assert.match(footer, /Morning reads are go or wait, not a score\./);
assert.doesNotMatch(footer, /Scores are/);
assert.doesNotMatch(footer, /1–10/);
assert.doesNotMatch(footer, /1-10/);
assert.ok(
  footer.match(
    /<a\b[^>]*data-testid="almanac-footer-link"[^>]*href=\{almanacSubscribeHref\("footer"\)\}[^>]*>/,
  ),
  "almanac-footer-link is on almanacSubscribeHref footer",
);
const almanacAt = footer.indexOf('almanacSubscribeHref("footer")');
const joinAt = footer.indexOf("Join the list");
assert.ok(almanacAt !== -1 && joinAt > almanacAt, "Almanac href before the Join the list anchor");

const footerHtml = renderToStaticMarkup(createElement(SiteFooter));
const rendered = footerHtml.match(/<a\b[^>]*data-testid="almanac-footer-link"[^>]*>/);
assert.ok(rendered, "rendered almanac-footer-link");
const renderedHref = (rendered[0].match(/href="([^"]+)"/)?.[1] ?? "").replaceAll("&amp;", "&");
assert.equal(renderedHref, footerHref);
assert.ok(footerHtml.indexOf('data-testid="almanac-footer-link"') < footerHtml.search(/href="\/join/));
assert.match(footerHtml, /Want the Saturday letter\?/);
assert.match(footerHtml, /Join the list/);
assert.match(footerHtml, /Morning reads are go or wait, not a score\. Verify TPWD/);
assert.doesNotMatch(footerHtml, /Scores are|1–10|1-10/);

console.log(`ok header cta ${href}`);
console.log(`ok footer cta ${footerHref}`);
