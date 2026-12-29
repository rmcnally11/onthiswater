import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { WATER_PAGES } from "@/lib/water-pages";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Cron is locked." }, { status: 401 });
  }
  const ranAt = new Date().toISOString();
  const paths = WATER_PAGES.map((page) => page.path);
  for (const path of paths) revalidatePath(path);
  const summary = { ranAt, paths };
  console.log(JSON.stringify({ scope: "warm", ...summary }));
  return NextResponse.json(summary);
}

export const POST = GET;
