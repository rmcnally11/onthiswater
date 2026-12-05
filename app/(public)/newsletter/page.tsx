import { LiveLetter } from "./live-letter";

// Five minutes, the same window as the stored gauge. This document is the
// all-coasts letter only. It does not read cookies or the query, so the CDN
// can store it. `fb_coasts` and a `coasts` / `desks` query are rewritten to
// /newsletter/me before this page runs.
//
// `dynamic = "error"` keeps a stray request API from turning the response
// into `private, no-store`. A build with no Blob token does not throw here:
// CI leaves VERCEL unset, so the snapshot store stays in memory, and a Vercel
// build that cannot read Blob records quiet desks instead of failing the
// deploy. That quiet prerender is not the preview path when the Blob token
// is present; the fill is a stored-gauge read (`letter-gauge-v2`).
export const revalidate = 300;
export const fetchCache = "force-cache";
export const dynamic = "error";

export default function NewsletterPage() {
  return <LiveLetter coasts={null} />;
}
