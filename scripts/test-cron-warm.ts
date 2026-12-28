import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/cron/warm/route";
import { SITE_URL } from "@/lib/brand";
import { WATER_PAGES } from "@/lib/water-pages";

const FAKE = "warm-test-secret";
const originalFetch = globalThis.fetch;
let fetches = 0;

function request(auth?: string, query = "") {
  const headers = new Headers();
  if (auth) headers.set("authorization", auth);
  return new NextRequest(`http://localhost/api/cron/warm${query}`, { headers });
}

function stubFetch(handler: typeof fetch) {
  fetches = 0;
  globalThis.fetch = (async (input, init) => {
    fetches += 1;
    return handler(input, init);
  }) as typeof fetch;
}

stubFetch(async () => new Response("blocked", { status: 500 }));

delete process.env.CRON_SECRET;
assert.equal((await GET(request())).status, 401);
assert.equal((await GET(request(`Bearer ${FAKE}`))).status, 401);

process.env.CRON_SECRET = "   ";
assert.equal((await GET(request(`Bearer ${FAKE}`))).status, 401);

process.env.CRON_SECRET = FAKE;
assert.equal((await GET(request())).status, 401);
assert.equal((await GET(request("Bearer wrong"))).status, 401);
assert.equal((await GET(request(undefined, `?secret=${FAKE}`))).status, 401);
assert.equal(fetches, 0);

const urls: string[] = [];
stubFetch(async (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  urls.push(url);
  assert.equal(new Headers(init?.headers).get("user-agent"), "OnThisWater-Warm/1.0 (+vercel-cron)");
  return new Response("<p>As of 5:12 AM CT</p>", { status: 200 });
});

const ok = await GET(request(`Bearer ${FAKE}`));
assert.equal(ok.status, 200);
const body = (await ok.json()) as {
  ranAt: string;
  pages: Array<{ path: string; status: number; ms: number; asOf?: string }>;
  ok: number;
  failed: number;
};
assert.equal(Number.isNaN(Date.parse(body.ranAt)), false);
assert.deepEqual(
  urls.slice().sort(),
  WATER_PAGES.map((page) => `${SITE_URL}${page.path}`).sort(),
);
assert.deepEqual(
  body.pages.map((page) => page.path),
  WATER_PAGES.map((page) => page.path),
);
assert.equal(body.ok, WATER_PAGES.length);
assert.equal(body.failed, 0);
assert.equal(body.pages[0]?.asOf, "As of 5:12 AM CT");
assert.equal((await POST(request(`Bearer ${FAKE}`))).status, 200);

globalThis.fetch = originalFetch;
delete process.env.CRON_SECRET;
console.log(`ok cron warm ${WATER_PAGES.length} pages`);
