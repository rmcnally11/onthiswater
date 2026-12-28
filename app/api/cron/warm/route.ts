import { NextRequest, NextResponse } from "next/server";
import { SITE_URL } from "@/lib/brand";
import { WATER_PAGES } from "@/lib/water-pages";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ORIGIN = SITE_URL || "https://www.onthiswater.com";
const WARM_UA = "OnThisWater-Warm/1.0 (+vercel-cron)";
const TIMEOUT_MS = 15_000;
const CONCURRENCY = 3;

type WarmPage = { path: string; status: number; ms: number; asOf?: string };

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

function asOfFromHtml(html: string) {
  return html.match(/As of \d{1,2}:\d{2} [AP]M CT/)?.[0];
}

async function warmOne(path: string): Promise<WarmPage> {
  const started = Date.now();
  try {
    const res = await fetch(`${ORIGIN}${path}`, {
      headers: { "User-Agent": WARM_UA },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const asOf = asOfFromHtml(await res.text());
    return { path, status: res.status, ms: Date.now() - started, ...(asOf ? { asOf } : {}) };
  } catch {
    return { path, status: 0, ms: Date.now() - started };
  }
}

async function warmAll(paths: string[]) {
  const pages: WarmPage[] = new Array(paths.length);
  let next = 0;
  async function worker() {
    while (next < paths.length) {
      const i = next++;
      pages[i] = await warmOne(paths[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, paths.length) }, () => worker()));
  return pages;
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Cron is locked." }, { status: 401 });
  }
  const ranAt = new Date().toISOString();
  const pages = await warmAll(WATER_PAGES.map((page) => page.path));
  const ok = pages.filter((page) => page.status >= 200 && page.status < 300).length;
  const failed = pages.length - ok;
  const summary = { ranAt, pages, ok, failed };
  console.log(JSON.stringify({ scope: "warm", ...summary }));
  return NextResponse.json(summary);
}

export const POST = GET;
