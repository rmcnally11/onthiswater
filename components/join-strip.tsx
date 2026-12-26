import { almanacSubscribeHref } from "@/components/almanac-subscribe";
import { letterDeskForArea } from "@/lib/coasts";
import { AREA_BY_ID } from "@/lib/data/areas";
import { theaterLabel } from "@/lib/data/theaters";
import { cn } from "@/lib/utils";

const GENERIC_LINE = "The Saturday Field Letter, free in your inbox.";

function joinStripLine(areaId?: string) {
  if (!areaId) return GENERIC_LINE;
  const area = AREA_BY_ID[areaId];
  const deskId = letterDeskForArea(areaId);
  if (!area || !deskId) return GENERIC_LINE;
  if (deskId === areaId) {
    return `The Saturday Field Letter reads ${area.shortName}. Free in your inbox.`;
  }
  const desk = AREA_BY_ID[deskId];
  if (!desk) return GENERIC_LINE;
  return `${area.shortName} isn't a letter desk. Saturday's letter reads ${theaterLabel(area.theater)} from ${desk.shortName}. Free in your inbox.`;
}

export function JoinStrip({
  className,
  areaId,
}: {
  className?: string;
  areaId?: string;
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
          {joinStripLine(areaId)}
        </p>
      </div>
      <a
        href={almanacSubscribeHref("join-strip", areaId)}
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[color:var(--copper-deep)] px-3.5 py-1.5 text-sm font-medium tracking-wide text-white shadow-[0_1px_0_rgba(11,31,51,0.12)] transition hover:bg-[color:var(--copper-deep-hover)] w-full sm:w-auto"
      >
        Get the Saturday letter free
      </a>
    </aside>
  );
}
