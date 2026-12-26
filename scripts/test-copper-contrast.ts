import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

function channelLin(value: number) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string) {
  const raw = hex.replace("#", "");
  assert.equal(raw.length, 6, hex);
  const r = Number.parseInt(raw.slice(0, 2), 16);
  const g = Number.parseInt(raw.slice(2, 4), 16);
  const b = Number.parseInt(raw.slice(4, 6), 16);
  return 0.2126 * channelLin(r) + 0.7152 * channelLin(g) + 0.0722 * channelLin(b);
}

function contrastWhiteOn(hex: string) {
  const darker = relativeLuminance(hex);
  return 1.05 / (darker + 0.05);
}

function tokenHex(css: string, name: string) {
  const match = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  assert.ok(match, `${name} hex in app/globals.css`);
  return match[1].toLowerCase();
}

function walk(dir: string, files: string[] = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (entry === "node_modules" || entry === ".next") continue;
      walk(full, files);
    } else if (/\.(tsx|ts|css)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

const css = readFileSync(path.join(root, "app/globals.css"), "utf8");
const copper = tokenHex(css, "--copper");
const deep = tokenHex(css, "--copper-deep");
const hover = tokenHex(css, "--copper-deep-hover");

assert.equal(copper, "#e23b3b");
assert.notEqual(deep, copper);
assert.notEqual(hover, deep);

const restRatio = contrastWhiteOn(deep);
const hoverRatio = contrastWhiteOn(hover);
assert.ok(restRatio >= 4.5, `white on ${deep} is ${restRatio.toFixed(2)}:1`);
assert.ok(hoverRatio >= 4.5, `white on ${hover} is ${hoverRatio.toFixed(2)}:1`);
assert.ok(
  relativeLuminance(hover) < relativeLuminance(deep),
  `${hover} must be darker than ${deep}`,
);

const ctaFiles = [
  "components/join-strip.tsx",
  "components/briefing-panel.tsx",
  "components/join-link.tsx",
  "components/site-footer.tsx",
  "components/almanac-subscribe.tsx",
  "components/coast-hub-waters.tsx",
  "components/morning-mail.tsx",
  "components/log-catch.tsx",
  "components/book-portal.tsx",
];

for (const rel of ctaFiles) {
  const source = readFileSync(path.join(root, rel), "utf8");
  assert.equal(
    source.includes("bg-[color:var(--copper)]/90") || source.includes("hover:bg-[color:var(--copper)]/90"),
    false,
    `${rel} still uses copper/90 as a hover`,
  );
  assert.equal(source.includes("var(--copper-deep)"), true, `${rel} uses --copper-deep`);
}

const copperHover = /(?:hover:)?bg-\[color:var\(--copper\)\]\/90/;
for (const dir of ["components", "app"]) {
  for (const file of walk(path.join(root, dir))) {
    const source = readFileSync(file, "utf8");
    assert.equal(
      copperHover.test(source),
      false,
      `${path.relative(root, file)} still uses copper/90 as a hover`,
    );
  }
}

console.log(`ok copper-deep ${deep} white ${restRatio.toFixed(2)}:1`);
console.log(`ok copper-deep-hover ${hover} white ${hoverRatio.toFixed(2)}:1`);
