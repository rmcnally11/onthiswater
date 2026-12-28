// Read Lighthouse CI JSON reports, write a job summary, and compare mobile
// TBT against lighthouse/baseline.json.
//
//   node scripts/lighthouse-report.mjs
//   node scripts/lighthouse-report.mjs --self-test
//   node scripts/lighthouse-report.mjs --write-baseline
//
// Default gate mode is warn: a TBT regression or a missed 25% drop prints a
// warning and the process still exits 0. Set LIGHTHOUSE_TBT_GATE=hard to fail
// the job when a tide-charts URL has not dropped median TBT by 25% versus the
// committed baseline. Home is reported and never hard-gated.

import { appendFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CATALOG_PATH = join(ROOT, "lighthouse/urls.json");
const BASELINE_PATH = join(ROOT, "lighthouse/baseline.json");
const REPORT_DIR = process.env.LIGHTHOUSE_REPORT_DIR || join(ROOT, ".lighthouseci");
const DROP_TARGET = 0.25;

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function median(values) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function round(value, digits) {
  if (value == null || !Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function pathKey(urlString, origin) {
  const url = new URL(urlString, origin);
  return `${url.pathname}${url.search}`;
}

function metric(lhr, id) {
  const audit = lhr?.audits?.[id];
  if (!audit || audit.numericValue == null || !Number.isFinite(audit.numericValue)) return null;
  return audit.numericValue;
}

function loadReports(dir) {
  let names;
  try {
    names = readdirSync(dir);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Could not read Lighthouse reports in ${dir}: ${message}`);
  }
  return names
    .filter((name) => name.endsWith(".json") && name !== "manifest.json")
    .map((name) => {
      const parsed = readJson(join(dir, name));
      return parsed?.lhr ?? parsed;
    })
    .filter((lhr) => lhr && (lhr.requestedUrl || lhr.finalDisplayedUrl || lhr.finalUrl));
}

function summarize(catalog, reports) {
  const origin = catalog.origin;
  const byPath = new Map();
  for (const lhr of reports) {
    const requested = lhr.requestedUrl || lhr.finalDisplayedUrl || lhr.finalUrl;
    const key = pathKey(requested, origin);
    const bucket = byPath.get(key) ?? [];
    bucket.push(lhr);
    byPath.set(key, bucket);
  }

  const rows = [];
  const missing = [];
  for (const entry of catalog.urls) {
    const key = pathKey(entry.path, origin);
    const runs = byPath.get(key) ?? [];
    if (runs.length < catalog.runs) {
      missing.push(`${entry.path} has ${runs.length} run(s), need ${catalog.runs}`);
    }
    const tbt = runs.map((lhr) => metric(lhr, "total-blocking-time")).filter((n) => n != null);
    const lcp = runs.map((lhr) => metric(lhr, "largest-contentful-paint")).filter((n) => n != null);
    const cls = runs.map((lhr) => metric(lhr, "cumulative-layout-shift")).filter((n) => n != null);
    const perf = runs
      .map((lhr) => lhr?.categories?.performance?.score)
      .filter((n) => n != null && Number.isFinite(n));
    rows.push({
      path: entry.path,
      role: entry.role,
      runs: runs.length,
      tbtMs: round(median(tbt), 2),
      lcpMs: round(median(lcp), 2),
      cls: round(median(cls), 4),
      performance: round(median(perf), 3),
    });
  }
  return { rows, missing };
}

function pctChange(current, baseline) {
  if (current == null || baseline == null || baseline === 0) return null;
  return ((current - baseline) / baseline) * 100;
}

function compare(rows, baseline, gateMode) {
  const warnings = [];
  const failures = [];
  const comparisons = [];
  const baselineReady = baseline?.status === "measured" && baseline.urls && typeof baseline.urls === "object";

  for (const row of rows) {
    const recorded = baselineReady ? baseline.urls[row.path] : null;
    const baselineTbt = recorded?.tbtMs;
    const changePct = pctChange(row.tbtMs, baselineTbt);
    const dropPct = changePct == null ? null : -changePct;
    const metDrop = dropPct != null && dropPct >= DROP_TARGET * 100;
    comparisons.push({
      ...row,
      baselineTbtMs: baselineTbt ?? null,
      tbtChangePct: round(changePct, 1),
      tbtDropPct: round(dropPct, 1),
      metDrop,
    });

    if (!baselineReady) continue;
    if (baselineTbt == null) {
      warnings.push(`${row.path}: baseline has no TBT for this URL`);
      continue;
    }
    if (row.tbtMs == null) {
      const message = `${row.path}: Lighthouse did not record TBT`;
      if (gateMode === "hard" && row.role === "tide-charts") failures.push(message);
      else warnings.push(message);
      continue;
    }
    if (row.role !== "tide-charts") {
      if (changePct != null && changePct > 0) {
        warnings.push(
          `${row.path}: median TBT ${row.tbtMs} ms is ${round(changePct, 1)}% above baseline ${baselineTbt} ms`,
        );
      }
      continue;
    }
    if (!metDrop) {
      const changeLabel =
        dropPct == null
          ? "n/a"
          : dropPct >= 0
            ? `${round(dropPct, 1)}% drop`
            : `${round(-dropPct, 1)}% rise`;
      const message =
        `${row.path}: median TBT ${row.tbtMs} ms vs baseline ${baselineTbt} ms ` +
        `(${changeLabel}; need ${DROP_TARGET * 100}% drop)`;
      if (gateMode === "hard") failures.push(message);
      else warnings.push(message);
    }
  }

  if (!baselineReady) {
    warnings.push("Baseline TBT is not recorded yet. This run only reports metrics.");
  }

  return { comparisons, warnings, failures };
}

function formatMs(value) {
  return value == null ? "—" : `${value}`;
}

function formatPct(value) {
  if (value == null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value}%`;
}

function renderSummary({ comparisons, warnings, failures, gateMode, missing, uploadLinks }) {
  const lines = [
    "## Lighthouse CI (mobile)",
    "",
    `Gate mode: \`${gateMode}\`. Median of 3 runs. Tide-charts success bar is a 25% drop in TBT versus \`lighthouse/baseline.json\`.`,
    "",
    "| URL | Role | Runs | Perf | LCP (ms) | CLS | TBT (ms) | Baseline TBT | TBT change | 25% drop |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
  ];
  for (const row of comparisons) {
    lines.push(
      `| \`${row.path}\` | ${row.role} | ${row.runs} | ${row.performance ?? "—"} | ${formatMs(row.lcpMs)} | ${row.cls ?? "—"} | ${formatMs(row.tbtMs)} | ${formatMs(row.baselineTbtMs)} | ${formatPct(row.tbtChangePct)} | ${row.role !== "tide-charts" ? "n/a" : row.baselineTbtMs == null ? "—" : row.metDrop ? "yes" : "no"} |`,
    );
  }
  if (missing.length > 0) {
    lines.push("", "### Missing runs", "");
    for (const item of missing) lines.push(`- ${item}`);
  }
  if (uploadLinks.length > 0) {
    lines.push("", "### Temporary public reports", "");
    for (const link of uploadLinks) lines.push(`- ${link}`);
  }
  if (warnings.length > 0) {
    lines.push("", "### Warnings", "");
    for (const item of warnings) lines.push(`- ${item}`);
  }
  if (failures.length > 0) {
    lines.push("", "### Failures", "");
    for (const item of failures) lines.push(`- ${item}`);
  }
  lines.push(
    "",
    "To flip the tide-charts PR to a hard gate, set `LIGHTHOUSE_TBT_GATE: hard` in `.github/workflows/lighthouse.yml`. See `docs/lighthouse-ci.md`.",
    "",
  );
  return lines.join("\n");
}

function workflowCommand(kind, message) {
  const escaped = message.replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A");
  console.log(`::${kind}::${escaped}`);
}

function uploadLinksFromEnv() {
  const raw = process.env.LIGHTHOUSE_UPLOAD_LINKS;
  if (!raw) return [];
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^https?:\/\//.test(line));
}

function writeBaseline(catalog, rows) {
  const urls = {};
  for (const row of rows) {
    urls[row.path] = {
      role: row.role,
      tbtMs: row.tbtMs,
      lcpMs: row.lcpMs,
      cls: row.cls,
      performance: row.performance,
      runs: row.runs,
    };
  }
  const payload = {
    status: "measured",
    note: "Median mobile metrics from a GitHub Actions Lighthouse CI run. Do not invent these numbers.",
    measuredAt: new Date().toISOString(),
    commit: process.env.GITHUB_SHA || process.env.LIGHTHOUSE_BASELINE_COMMIT || null,
    runUrl: process.env.LIGHTHOUSE_RUN_URL || null,
    formFactor: catalog.formFactor,
    runs: catalog.runs,
    aggregation: "median",
    origin: catalog.origin,
    urls,
  };
  writeFileSync(BASELINE_PATH, `${JSON.stringify(payload, null, 2)}\n`);
  return payload;
}

function selfTest() {
  const checks = [];
  const catalog = {
    origin: "http://127.0.0.1:43217",
    runs: 3,
    formFactor: "mobile",
    urls: [
      { path: "/", role: "home" },
      { path: "/newsletter", role: "tide-charts" },
    ],
  };

  function fakeLhr(path, tbt, lcp, cls, score) {
    return {
      requestedUrl: `http://127.0.0.1:43217${path === "/" ? "/" : path}`,
      categories: { performance: { score } },
      audits: {
        "total-blocking-time": { numericValue: tbt },
        "largest-contentful-paint": { numericValue: lcp },
        "cumulative-layout-shift": { numericValue: cls },
      },
    };
  }

  const reports = [
    fakeLhr("/", 100, 2000, 0.01, 0.9),
    fakeLhr("/", 120, 2100, 0.02, 0.8),
    fakeLhr("/", 110, 1900, 0.015, 0.85),
    fakeLhr("/newsletter", 4000, 3000, 0.05, 0.4),
    fakeLhr("/newsletter", 2000, 2800, 0.04, 0.5),
    fakeLhr("/newsletter", 3000, 2900, 0.045, 0.45),
  ];
  const { rows, missing } = summarize(catalog, reports);
  checks.push(missing.length === 0);
  checks.push(rows[0].tbtMs === 110);
  checks.push(rows[1].tbtMs === 3000);
  checks.push(rows[1].lcpMs === 2900);
  checks.push(rows[0].performance === 0.85);

  const baseline = {
    status: "measured",
    urls: {
      "/": { tbtMs: 110 },
      "/newsletter": { tbtMs: 4000 },
    },
  };

  const warn = compare(rows, baseline, "warn");
  checks.push(warn.failures.length === 0);
  checks.push(warn.comparisons[1].metDrop === true);
  checks.push(warn.comparisons[1].tbtDropPct === 25);

  const short = compare(
    rows.map((row) => (row.path === "/newsletter" ? { ...row, tbtMs: 3200 } : row)),
    baseline,
    "warn",
  );
  checks.push(short.failures.length === 0);
  checks.push(short.warnings.some((item) => item.includes("/newsletter")));
  checks.push(short.warnings.some((item) => item.includes("20% drop")));

  const rose = compare(
    rows.map((row) => (row.path === "/newsletter" ? { ...row, tbtMs: 5000 } : row)),
    baseline,
    "warn",
  );
  checks.push(rose.warnings.some((item) => item.includes("25% rise")));

  const hard = compare(
    rows.map((row) => (row.path === "/newsletter" ? { ...row, tbtMs: 3200 } : row)),
    baseline,
    "hard",
  );
  checks.push(hard.failures.some((item) => item.includes("/newsletter")));

  const pending = compare(rows, { status: "pending-ci", urls: {} }, "hard");
  checks.push(pending.failures.length === 0);
  checks.push(pending.warnings.some((item) => item.includes("not recorded")));

  if (checks.some((ok) => !ok)) {
    console.error("self-test failed");
    process.exit(1);
  }
  console.log("self-test passed");
}

function main() {
  const arg = process.argv[2];
  if (arg === "--self-test") {
    selfTest();
    return;
  }

  const catalog = readJson(CATALOG_PATH);
  const reports = loadReports(REPORT_DIR);
  const { rows, missing } = summarize(catalog, reports);

  if (arg === "--write-baseline") {
    if (missing.length > 0) {
      console.error(missing.join("\n"));
      process.exit(1);
    }
    const payload = writeBaseline(catalog, rows);
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  let baseline = { status: "pending-ci", urls: {} };
  try {
    baseline = readJson(BASELINE_PATH);
  } catch {
    // A missing baseline is a warning, not a crash.
  }

  const gateMode = process.env.LIGHTHOUSE_TBT_GATE === "hard" ? "hard" : "warn";
  const compared = compare(rows, baseline, gateMode);
  const markdown = renderSummary({
    ...compared,
    gateMode,
    missing,
    uploadLinks: uploadLinksFromEnv(),
  });
  console.log(markdown);

  mkdirSync(join(ROOT, "lighthouse-results"), { recursive: true });
  writeFileSync(join(ROOT, "lighthouse-results/summary.md"), markdown);
  writeFileSync(
    join(ROOT, "lighthouse-results/metrics.json"),
    `${JSON.stringify({ gateMode, rows: compared.comparisons, missing }, null, 2)}\n`,
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${markdown}\n`);
  }
  for (const item of compared.warnings) workflowCommand("warning", item);
  for (const item of compared.failures) workflowCommand("error", item);

  if (missing.length > 0) {
    for (const item of missing) workflowCommand("error", item);
    process.exit(1);
  }
  process.exit(compared.failures.length > 0 ? 1 : 0);
}

main();
