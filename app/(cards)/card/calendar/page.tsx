import type { ReactNode } from "react";
import { getCalendarSnapshot } from "@/lib/calendar";
import { getArea } from "@/lib/data/areas";
import { theaterLabel } from "@/lib/data/theaters";
import { calendarSnapshotYolo, type CalendarMonthSnapshot } from "@/lib/snapshot-store";
import { ymdInZone } from "@/lib/time";
import { AlmanacSubscribe } from "@/components/almanac-subscribe";
import { MonthGrid } from "@/components/month-grid";
import { YoloBanner } from "@/components/yolo-banner";
import { HouseCardFrame } from "@/components/house-frame";
import { Waterline } from "@/components/viz/waterline";
import type { CalendarDay } from "@/lib/types";

function belowCard(card: ReactNode) {
  return (
    <>
      {card}
      <div className="box-border w-full max-w-[1200px] px-4 py-8">
        <AlmanacSubscribe placement="card" className="max-w-3xl" />
      </div>
    </>
  );
}

export const dynamic = "force-dynamic";

export function CalendarCard({
  area,
  months,
  yolo,
}: {
  area: ReturnType<typeof getArea>;
  months: CalendarMonthSnapshot[] | null;
  yolo: CalendarDay | null;
}) {
  const days = months?.[0]?.days ?? [];

  return (
    <HouseCardFrame className="box-border w-[1200px]">
    <article className="p-6 text-[color:var(--cream)]">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="kicker text-[color:var(--copper)]">
            On This Water · {theaterLabel(area.theater)} calendar
          </p>
          <h1 className="mt-1 font-heading text-5xl">{area.shortName}</h1>
          <p className="mt-2 text-sm text-[color:var(--cream)]/60">
            This month. Gold outline = amazing dry day. The outline is the best dry day left. Rain
            and t-storm labels are live from this site.
          </p>
        </div>
        <p className="font-heading text-3xl text-[color:var(--cream)]/50">{months?.[0]?.label}</p>
      </header>
      <Waterline className="my-4" />
      {yolo ? (
        <div className="mb-4">
          <YoloBanner
            day={yolo}
            areaId={area.id}
            theater={area.theater}
            activity="all"
            timezone={area.timezone}
            hideScore
          />
        </div>
      ) : null}
      {months ? (
        <MonthGrid
          year={months[0].year}
          month={months[0].month}
          days={days}
          timezone={area.timezone}
          areaId={area.id}
          theater={area.theater}
          activity="all"
          hideScores
        />
      ) : (
        <p className="py-16 text-center font-heading text-2xl text-rose-900">Calendar did not set.</p>
      )}
    </article>
    </HouseCardFrame>
  );
}

export default async function CalendarCardPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string; theater?: string }>;
}) {
  const q = await searchParams;
  const area = getArea(q.area);
  let snap;
  try {
    snap = await getCalendarSnapshot(area, "all");
  } catch {
    snap = null;
  }

  const months = snap?.months ?? null;
  const yolo = snap ? calendarSnapshotYolo(snap, ymdInZone(new Date(), area.timezone)) : null;

  return belowCard(<CalendarCard area={area} months={months} yolo={yolo} />);
}
