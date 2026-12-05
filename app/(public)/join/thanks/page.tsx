import type { Metadata } from "next";
import { AlmanacSubscribe } from "@/components/almanac-subscribe";
import { Waterline } from "@/components/viz/waterline";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "You’re on the list",
  description: "You’re on the list for the water you picked. Welcome notes are on the way.",
  path: "/join/thanks",
  index: false,
});

export default function JoinThanksPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <p className="kicker text-[color:var(--copper)]">The list</p>
        <h1 className="page-title mt-3 text-[color:var(--cream)]">You’re on the list</h1>
        <p className="mt-3 text-sm text-[color:var(--cream)]">
          You’re on the list for the water you picked. Welcome notes are on the way.
        </p>
        <Waterline className="mt-4" />
      </header>
      <AlmanacSubscribe placement="join-thanks" />
    </div>
  );
}
