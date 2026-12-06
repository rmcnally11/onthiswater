import { almanacSubscribeHref } from "@/components/almanac-subscribe";
import { cn } from "@/lib/utils";

export function JoinStrip({
  className,
}: {
  className?: string;
  /** Callers still pass a desk or page ref. This button does not use it. */
  place?: string;
}) {
  const headingId = "almanac-join-strip-heading";
  return (
    <aside
      data-testid="join-strip"
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-[color:var(--copper)] bg-[color:var(--ink)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5",
        className,
      )}
    >
      <div className="min-w-0">
        <p id={headingId} className="kicker text-[color:var(--copper)]">The Good Pirate&apos;s Almanac</p>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--cream)]/75">
          The Saturday Field Letter, free in your inbox.
        </p>
      </div>
      <a
        href={almanacSubscribeHref("join-strip")}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[color:var(--copper)] px-3.5 py-1.5 text-sm font-medium tracking-wide text-white shadow-[0_1px_0_rgba(11,31,51,0.12)] transition hover:bg-[color:var(--copper)]/90 w-full sm:w-auto"
      >
        Get the Saturday letter free
      </a>
    </aside>
  );
}
