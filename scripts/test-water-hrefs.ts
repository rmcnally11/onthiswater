import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { WATER_PAGES } from "@/lib/water-pages";

const port = 43219;
const origin = `http://127.0.0.1:${port}`;
const child = spawn("npx", ["next", "start", "--port", String(port), "--hostname", "127.0.0.1"], {
  stdio: "ignore",
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${origin}/`);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("local server did not start");
}

function anchorHrefs(html: string) {
  return [...html.matchAll(/<a\b[^>]*href="([^"]*)"/gi)].map((match) => match[1] ?? "");
}

try {
  await waitForServer();
  for (const path of ["/", "/water/galveston"] as const) {
    const res = await fetch(`${origin}${path}`);
    assert.equal(res.status, 200, path);
    const hrefs = new Set(anchorHrefs(await res.text()));
    for (const page of WATER_PAGES) {
      assert.equal(hrefs.has(page.path), true, `${path} missing ${page.path}`);
    }
  }
  console.log(`ok water hrefs ${WATER_PAGES.length}`);
} finally {
  child.kill("SIGTERM");
}
