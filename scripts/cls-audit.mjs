/**
 * CLS audit against a local Next server.
 * Slow 4G (Lighthouse): 1.6 Mbps down, 750 Kbps up, 150 ms RTT. Cache disabled.
 * Uses headless Chrome's Layout Instability API. No npm dependency.
 *
 *   CLS_BASE=http://127.0.0.1:43217 node scripts/cls-audit.mjs
 *
 * Chrome binary: CHROME, or /usr/bin/google-chrome.
 */
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";

const BASE = process.env.CLS_BASE ?? "http://127.0.0.1:43217";
const OUT = process.env.CLS_OUT ?? "/tmp/cls-before.json";
const SHOTS = process.env.CLS_SHOTS ?? "/tmp/cls-shots";
const PORT = Number(process.env.CLS_CDP ?? 9333);
const CHROME = process.env.CHROME ?? "/usr/bin/google-chrome";

const WIDTHS = [390, 1440];
const ROUTES = [
  "/",
  "/?area=galveston",
  "/calendar",
  "/for-the-letter",
  "/join",
  "/join/thanks",
  "/map",
  "/newsletter",
  "/newsletter/me",
  "/newsletter/2026-12-05",
  "/texas",
  "/water/galveston",
  "/book",
  "/compare",
  "/fundamentals",
  "/method",
  "/species",
  "/morning/galveston",
  "/morning/galveston/2026-12-13",
  "/card",
  "/card/calendar",
];

const SLOW_4G = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

const OBSERVER = `(() => {
  if (window.__clsInstalled) return;
  window.__clsInstalled = true;
  window.__shifts = [];
  const describe = (node) => {
    if (!node || node.nodeType !== 1) return null;
    const el = node;
    let sel = el.tagName.toLowerCase();
    if (el.id) sel += "#" + el.id;
    const raw = typeof el.className === "string" ? el.className : "";
    const cls = raw.trim().split(/\\s+/).filter((c) => c && c.length < 40).slice(0, 3);
    if (cls.length) sel += "." + cls.join(".");
    const text = (el.innerText || "").replace(/\\s+/g, " ").trim().slice(0, 90);
    return { sel, text };
  };
  const rect = (r) => r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const sources = [];
        for (const s of entry.sources || []) {
          sources.push({
            node: describe(s.node),
            prev: rect(s.previousRect),
            cur: rect(s.currentRect),
          });
        }
        window.__shifts.push({
          value: entry.value,
          hadRecentInput: entry.hadRecentInput,
          startTime: entry.startTime,
          sources,
        });
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch (e) {
    window.__clsError = String(e);
  }
})();`;

function sessionCls(shifts) {
  const entries = shifts.filter((e) => !e.hadRecentInput);
  let sessionValue = 0;
  let sessionStart = 0;
  let last = 0;
  let max = 0;
  let maxEntries = [];
  let current = [];
  for (const entry of entries) {
    const fresh =
      current.length === 0 ||
      (entry.startTime - last < 1000 && entry.startTime - sessionStart < 5000);
    if (!fresh) {
      sessionValue = 0;
      current = [];
    }
    if (current.length === 0) sessionStart = entry.startTime;
    sessionValue += entry.value;
    current.push(entry);
    last = entry.startTime;
    if (sessionValue > max) {
      max = sessionValue;
      maxEntries = current.slice();
    }
  }
  return { cls: max, window: maxEntries };
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of this.listeners) fn(msg);
      }
    });
  }
  send(method, params = {}, timeout = 120000) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`timeout ${method}`));
      }, timeout);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  on(fn) {
    this.listeners.push(fn);
  }
}

async function connectBrowser() {
  const chrome = spawn(
    CHROME,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      `--remote-debugging-port=${PORT}`,
      "--user-data-dir=/tmp/cls-chrome-profile",
      "--disable-background-networking",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let version;
  for (let i = 0; i < 40; i++) {
    try {
      version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json());
      break;
    } catch {
      await delay(250);
    }
  }
  if (!version) throw new Error("chrome did not open a debugging port");
  const browser = new Cdp(new WebSocket(version.webSocketDebuggerUrl));
  await new Promise((resolve, reject) => {
    browser.ws.addEventListener("open", resolve);
    browser.ws.addEventListener("error", reject);
  });
  return { chrome, browser };
}

async function newPage(browser) {
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank" });
  const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json());
  const info = list.find((t) => t.id === targetId);
  const page = new Cdp(new WebSocket(info.webSocketDebuggerUrl));
  await new Promise((resolve, reject) => {
    page.ws.addEventListener("open", resolve);
    page.ws.addEventListener("error", reject);
  });
  await page.send("Page.enable");
  await page.send("Network.enable");
  await page.send("Runtime.enable");
  await page.send("Network.setCacheDisabled", { cacheDisabled: true });
  await page.send("Network.emulateNetworkConditions", SLOW_4G);
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVER });
  return { page, targetId };
}

async function readShifts(page) {
  const result = await page.send("Runtime.evaluate", {
    expression: `JSON.stringify({ shifts: window.__shifts || [], err: window.__clsError || null, fonts: document.fonts && document.fonts.status })`,
    returnByValue: true,
  });
  return JSON.parse(result.result.value);
}

async function settle(page, quietMs, maxMs) {
  const start = Date.now();
  let lastCount = -1;
  let quietSince = Date.now();
  while (Date.now() - start < maxMs) {
    const { shifts } = await readShifts(page);
    if (shifts.length !== lastCount) {
      lastCount = shifts.length;
      quietSince = Date.now();
    } else if (Date.now() - quietSince >= quietMs) {
      return;
    }
    await delay(200);
  }
}

async function measure(page, route, width) {
  const height = width === 390 ? 844 : 900;
  await page.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 500,
  });
  let status = 0;
  let finalUrl = "";
  const gate = { on: true };
  page.on((msg) => {
    if (!gate.on || msg.method !== "Network.responseReceived") return;
    const { type, response } = msg.params;
    if (type === "Document" && response.url.startsWith(BASE)) {
      status = response.status;
      finalUrl = response.url;
    }
  });
  const loaded = new Promise((resolve) => {
    page.on((msg) => {
      if (gate.on && msg.method === "Page.loadEventFired") resolve("load");
    });
  });
  try {
    await page.send("Page.navigate", { url: BASE + route });
  } catch (e) {
    gate.on = false;
    return {
      route,
      width,
      status,
      finalUrl,
      outcome: `nav-error ${e.message}`,
      fonts: null,
      observerError: null,
      cls: 0,
      shiftCount: 0,
      inputShiftCount: 0,
      shifts: [],
    };
  }
  const outcome = await Promise.race([loaded, delay(90000).then(() => "timeout")]);
  if (outcome === "load") {
    await page.send("Runtime.evaluate", {
      expression: "document.fonts && document.fonts.ready",
      awaitPromise: true,
    }).catch(() => {});
    await settle(page, 1200, 12000);
  } else {
    await delay(2000);
  }
  gate.on = false;
  const { shifts, err, fonts } = await readShifts(page);
  const scored = sessionCls(shifts);
  const inputShifts = shifts.filter((s) => s.hadRecentInput);
  return {
    route,
    width,
    status,
    finalUrl,
    outcome,
    fonts,
    observerError: err,
    cls: Number(scored.cls.toFixed(4)),
    shiftCount: shifts.filter((s) => !s.hadRecentInput).length,
    inputShiftCount: inputShifts.length,
    shifts: shifts
      .filter((s) => !s.hadRecentInput && s.value >= 0.001)
      .map((s) => ({
        value: Number(s.value.toFixed(4)),
        t: Math.round(s.startTime),
        sources: s.sources,
      })),
  };
}

async function main() {
  await mkdir(SHOTS, { recursive: true });
  const { chrome, browser } = await connectBrowser();
  const { page, targetId } = await newPage(browser);
  const rows = [];
  try {
    for (const route of ROUTES) {
      for (const width of WIDTHS) {
        const row = await measure(page, route, width);
        rows.push(row);
        await writeFile(OUT, JSON.stringify(rows, null, 2));
        const top = row.shifts[0];
        const who = top?.sources?.[0]?.node?.sel ?? "";
        console.log(
          `${route} ${width} status=${row.status} cls=${row.cls} shifts=${row.shiftCount} ${row.outcome} ${who}`,
        );
        if (row.cls >= 0.05) {
          const shot = await page.send("Page.captureScreenshot", { format: "png" });
          const name = `${route.replace(/[^a-z0-9]+/gi, "_") || "home"}-${width}.png`;
          await writeFile(`${SHOTS}/${name}`, Buffer.from(shot.data, "base64"));
        }
      }
    }
  } finally {
    await writeFile(OUT, JSON.stringify(rows, null, 2));
    await browser.send("Target.closeTarget", { targetId }).catch(() => {});
    chrome.kill("SIGKILL");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
