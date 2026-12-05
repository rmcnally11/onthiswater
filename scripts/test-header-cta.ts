import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ALMANAC_PLACEMENTS, almanacSubscribeHref } from "../components/almanac-subscribe.tsx";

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

const footer = readFileSync(new URL("../components/site-footer.tsx", import.meta.url), "utf8");
assert.match(footer, /Join the list/);
assert.match(footer, /almanacSubscribeHref\("footer"\)/);
assert.match(footer, /Almanac/);

console.log(`ok header cta ${href}`);
