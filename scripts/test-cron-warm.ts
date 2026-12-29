import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";
import { WATER_PAGES } from "@/lib/water-pages";

const require = createRequire(import.meta.url);
const cache = require("next/cache") as { revalidatePath: (path: string) => void };
const revalidated: string[] = [];
cache.revalidatePath = (path) => {
  revalidated.push(path);
};

const { GET, POST } = await import("@/app/api/cron/warm/route");

const FAKE = "warm-test-secret";
const originalFetch = globalThis.fetch;
let fetches = 0;
globalThis.fetch = (async () => {
  fetches += 1;
  return new Response("blocked", { status: 500 });
}) as typeof fetch;

function request(auth?: string, query = "") {
  const headers = new Headers();
  if (auth) headers.set("authorization", auth);
  return new NextRequest(`http://localhost/api/cron/warm${query}`, { headers });
}

delete process.env.CRON_SECRET;
assert.equal((await GET(request())).status, 401);
assert.equal((await GET(request(`Bearer ${FAKE}`))).status, 401);

process.env.CRON_SECRET = "   ";
assert.equal((await GET(request(`Bearer ${FAKE}`))).status, 401);

process.env.CRON_SECRET = FAKE;
assert.equal((await GET(request())).status, 401);
assert.equal((await GET(request("Bearer wrong"))).status, 401);
assert.equal((await GET(request(undefined, `?secret=${FAKE}`))).status, 401);
assert.deepEqual(revalidated, []);
assert.equal(fetches, 0);

const ok = await GET(request(`Bearer ${FAKE}`));
assert.equal(ok.status, 200);
const body = (await ok.json()) as { ranAt: string; paths: string[] };
assert.equal(Number.isNaN(Date.parse(body.ranAt)), false);
assert.deepEqual(body.paths, WATER_PAGES.map((page) => page.path));
assert.deepEqual(revalidated, WATER_PAGES.map((page) => page.path));
assert.equal(revalidated.includes("/"), false);
assert.equal(fetches, 0);
assert.equal((await POST(request(`Bearer ${FAKE}`))).status, 200);
assert.equal(fetches, 0);

globalThis.fetch = originalFetch;
delete process.env.CRON_SECRET;
console.log(`ok cron warm ${WATER_PAGES.length} paths`);
