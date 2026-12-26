"use client";

import { usePathname } from "next/navigation";
import { almanacSubscribeHref } from "@/components/almanac-subscribe";
import { BrandMark } from "@/components/house-art";
import { PRODUCT_NAME } from "@/lib/brand";
import { dockPostedHomeHref } from "@/lib/dock-posted";
import { joinHref, joinRefForPath } from "@/lib/join-ref";
import { letterChromeLegend } from "@/lib/letter-copy";

export function SiteFooter() {
  const pathname = usePathname() ?? "";
  const legend =
    letterChromeLegend(pathname) ??
    "Scores are a go-or-wait read, not a bite forecast.";
  return (
    <footer className="border-t border-[color:var(--line)] px-4 py-8 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center">
      <a href="/" className="mb-4 inline-flex items-center justify-center gap-2">
        <BrandMark pixels={32} />
        <span className="wordmark text-[#4A4742]">{PRODUCT_NAME}</span>
      </a>
      <p className="text-sm text-[color:var(--cream)]/80">Want the Saturday letter?</p>
      <a
        data-testid="almanac-footer-link"
        href={almanacSubscribeHref("footer")}
        className="mt-3 inline-flex shrink-0 items-center justify-center rounded-full bg-[color:var(--copper-deep)] px-4 py-2 text-sm font-medium tracking-wide text-white shadow-[0_1px_0_rgba(11,31,51,0.12)] transition hover:bg-[color:var(--copper-deep-hover)]"
      >
        Get the Saturday letter free
      </a>
      <p className="mt-3 text-xs text-[color:var(--cream)]/80">
        Want this morning in the inbox?{" "}
        <a
          href={joinHref(joinRefForPath(pathname))}
          className="font-medium text-[color:var(--copper)] underline decoration-[color:var(--copper)]/40 underline-offset-2"
        >
          Join the list
        </a>
        .
      </p>
      <p data-testid="dock-posted-credit" className="mt-3 text-xs text-[color:var(--cream)]/75">
        What they posted on the pump —{" "}
        <a
          href={dockPostedHomeHref()}
          className="font-medium text-[color:var(--copper)] underline decoration-[color:var(--copper)]/40 underline-offset-2"
        >
          marina fuel on this water
        </a>
        . Tide and wind live here.
      </p>
      <p className="mt-3 text-xs text-[color:var(--cream)]/75">
        <a
          href="https://the-good-pirates-almanac.myshopify.com/collections/all?utm_source=onthiswater&utm_medium=site&utm_campaign=shop&utm_content=footer"
          rel="nofollow noopener"
          target="_blank"
          className="font-medium text-[color:var(--copper)] underline decoration-[color:var(--copper)]/40 underline-offset-2"
        >
          The Almanac shop
        </a>
        : caps, shirts and a few things for the dock.
      </p>
      <p className="mt-3 text-xs text-[color:var(--cream)]/75">
        {legend}{" "}
        Verify TPWD, FWC, Bahamas, FKNMS, and NPS rules before you fish. Your book is yours, on this
        phone.
      </p>
    </footer>
  );
}
