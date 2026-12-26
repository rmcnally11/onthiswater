import { almanacSubscribeHref } from "@/components/almanac-subscribe";
import { ScoreRing } from "@/components/viz/score-ring";
import { morningHref } from "@/lib/hrefs";
import { morningLine } from "@/lib/morning";
import type { Area, Briefing } from "@/lib/types";
import { waterPageById } from "@/lib/water-pages";

/** How many water cards sit above the compact signup. Two, or the whole list when it is shorter. */
export function coastTopAfter(count: number): number {
  return count < 2 ? count : 2;
}

function CoastTopSignup() {
  const headingId = "almanac-coast-top-heading";
  return (
    <aside
      data-testid="almanac-coast-top"
      data-placement="coast-top"
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-2xl border border-[color:var(--copper)] bg-[color:var(--ink)] px-4 py-4 print:hidden sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-5"
    >
      <div className="min-w-0">
        <p id={headingId} className="kicker text-[color:var(--copper)]">The Good Pirate&apos;s Almanac</p>
        <p className="mt-2 text-sm leading-relaxed text-[color:var(--cream)]/75">
          The Saturday Field Letter, free in your inbox.
        </p>
      </div>
      <a
        href={almanacSubscribeHref("coast-top")}
        className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-full bg-[color:var(--copper-deep)] px-3.5 py-1.5 text-sm font-medium tracking-wide text-white shadow-[0_1px_0_rgba(11,31,51,0.12)] transition hover:bg-[color:var(--copper-deep-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[color:var(--sea)] sm:w-auto"
      >
        Get the Saturday letter free
      </a>
    </aside>
  );
}

function WaterCard({ area, briefing }: { area: Area; briefing: Briefing | null }) {
  const waterPage = waterPageById(area.id);
  return (
    <li>
      <a
        href={morningHref({ areaId: area.id, theater: area.theater })}
        className="flex items-start justify-between gap-4 rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] px-4 py-4"
      >
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[color:var(--copper)]">
            {area.shortName}
          </p>
          <p className="mt-1 font-heading text-xl text-[color:var(--cream)]">{area.name}</p>
          <p className="mt-2 text-sm text-[color:var(--cream)]/75">
            {briefing ? morningLine(briefing) : `${area.shortName} is quiet. The gauge did not answer.`}
          </p>
        </div>
        {briefing ? <ScoreRing score={briefing.overall} size={72} label="Today" /> : null}
      </a>
      {waterPage ? (
        <a href={waterPage.path} className="mt-1 inline-block text-sm text-[color:var(--cream)]/75 underline">
          {waterPage.waterName} fishing report
        </a>
      ) : null}
    </li>
  );
}

export function CoastHubWaters({
  rows,
}: {
  rows: { area: Area; briefing: Briefing | null }[];
}) {
  if (rows.length === 0) return <ul className="space-y-3" />;

  const after = coastTopAfter(rows.length);
  const head = rows.slice(0, after);
  const tail = rows.slice(after);

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {head.map(({ area, briefing }) => (
          <WaterCard key={area.id} area={area} briefing={briefing} />
        ))}
      </ul>
      <CoastTopSignup />
      {tail.length > 0 ? (
        <ul className="space-y-3">
          {tail.map(({ area, briefing }) => (
            <WaterCard key={area.id} area={area} briefing={briefing} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
