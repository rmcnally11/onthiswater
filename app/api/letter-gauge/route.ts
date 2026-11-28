import { after, NextRequest, NextResponse } from "next/server";
import { refreshLetterGauges } from "@/lib/newsletter";

export const maxDuration = 60;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/** Returns before the rebuild. The rebuild does not share the page invocation. */
export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "The gauge refresh is locked." }, { status: 401 });
  }
  after(() => refreshLetterGauges());
  return NextResponse.json({ ok: true });
}
