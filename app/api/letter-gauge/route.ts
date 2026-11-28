import { after, NextRequest, NextResponse } from "next/server";
import { refreshLetterGauges } from "@/lib/newsletter";

export const maxDuration = 60;

function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

/** `?wait=1` finishes the rebuild in this invocation. The page kick does not wait. */
export async function POST(request: NextRequest) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "The gauge refresh is locked." }, { status: 401 });
  }
  if (request.nextUrl.searchParams.get("wait") === "1") {
    try {
      await refreshLetterGauges();
      return NextResponse.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : "refresh failed";
      return NextResponse.json({ ok: false, error: message }, { status: 500 });
    }
  }
  after(() => refreshLetterGauges());
  return NextResponse.json({ ok: true });
}
