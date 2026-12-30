import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FuelDocks } from "../components/fuel-docks.tsx";
import { nearbyDockPrices, nearestDocks, parseDockPrices } from "../lib/dock-prices.ts";

const fixture = JSON.parse(readFileSync(new URL("./fixtures/dock-prices.json", import.meta.url), "utf8"));
const docks = parseDockPrices(fixture);
assert.ok(docks);
const near = nearestDocks(docks, 29.45, -94.85);
assert.deepEqual(near.map((dock) => dock.id), ["eagle-point-san-leon", "galveston-yacht-marina", "pelican-rest-marina"]);
assert.deepEqual(nearestDocks(docks, 24.7, -78), []);

const stale = renderToStaticMarkup(createElement(FuelDocks, { docks: [docks.find((dock) => dock.id === "galveston-yacht-marina")!] }));
assert.equal(stale.includes("Price over a week old. Call the dock."), true);
assert.equal(stale.includes("$3.89"), false);
const posted = docks.find((dock) => dock.display.price != null)!;
const postedHtml = renderToStaticMarkup(createElement(FuelDocks, { docks: [posted] }));
for (const bit of [posted.display.label, posted.display.price!, posted.display.product!, posted.display.date!]) {
  assert.equal(postedHtml.includes(bit), true, bit);
}
const nearHtml = renderToStaticMarkup(createElement(FuelDocks, { docks: [...near, posted] }));
const reportHrefs = [...nearHtml.matchAll(/href="(https:\/\/www\.dockposted\.com\/for-marinas\/report[^"]*)"/g)].map((match) => match[1].replaceAll("&amp;", "&"));
for (const dock of [...near, posted]) assert.equal(reportHrefs.includes(dock.reportUrl), true, dock.reportUrl);
assert.equal(nearHtml.includes(`href="${posted.reportUrl.replaceAll("&", "&amp;")}" rel="nofollow"`), true);
process.env.DOCK_PRICES_URL = "http://127.0.0.1:9/";
assert.equal(await nearbyDockPrices(29.45, -94.85), null);
const fixtureServer = createServer((_req, res) => { res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify(fixture)); });
await new Promise<void>((resolve) => fixtureServer.listen(43301, "127.0.0.1", resolve));
process.env.DOCK_PRICES_URL = "http://127.0.0.1:43301/";
assert.equal(await nearbyDockPrices(24.7, -78), null);
const child = spawn("npx", ["next", "start", "--port", "43220", "--hostname", "127.0.0.1"], {
  stdio: "ignore",
  env: { ...process.env, DOCK_PRICES_URL: "http://127.0.0.1:43301/" },
});
try {
  let html = "";
  for (let i = 0; i < 60 && !html; i++) {
    try { html = await (await fetch("http://127.0.0.1:43220/compare")).text(); } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  assert.equal(html.includes("Fuel at the docks nearby"), true);
  const galveston = await (await fetch("http://127.0.0.1:43220/water/galveston")).text();
  assert.equal(galveston.includes("Fuel at the docks nearby") && galveston.includes("Eagle Point Fishing Camp"), true);
  assert.equal((await (await fetch("http://127.0.0.1:43220/water/andros")).text()).includes("Fuel at the docks nearby"), false);
  console.log("test-dock-prices: ok");
} finally {
  child.kill("SIGTERM");
  fixtureServer.close();
}
