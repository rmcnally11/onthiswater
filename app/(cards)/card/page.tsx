import type { ReactNode } from "react";
import { getMorningSnapshot } from "@/lib/briefing";
import { getArea } from "@/lib/data/areas";
import { theaterLabel } from "@/lib/data/theaters";
import { morningLine } from "@/lib/morning";
import { skyCopy } from "@/lib/wx";
import { AlmanacSubscribe } from "@/components/almanac-subscribe";
import { WindCompass } from "@/components/viz/wind-compass";
import { MoonDisk } from "@/components/viz/moon-disk";
import { TideCurve } from "@/components/viz/tide-curve";
import { HouseCardFrame } from "@/components/house-frame";
import { CHARCOAL } from "@/lib/house";
import { Waterline } from "@/components/viz/waterline";
import type { Briefing, CalendarDay } from "@/lib/types";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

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

export const metadata: Metadata = pageMeta({
  title: "Morning card",
  description: "Share card for this morning.",
  path: "/card",
  index: false,
});

export function MorningCard({
  area,
  briefing,
  yolo,
  heading = "h1",
}: {
  area: ReturnType<typeof getArea>;
  briefing: Briefing;
  yolo: CalendarDay | null;
  heading?: "h1" | "h2";
}) {
  const w = briefing.conditions.weather;
  const line = morningLine(briefing, yolo, { noScore: true });
  const titleClass = "mt-1 font-heading text-5xl text-[color:var(--cream)]";
  let title;
  switch (heading) {
    case "h1":
      title = <h1 className={titleClass}>{area.shortName}</h1>;
      break;
    case "h2":
      title = <h2 className={titleClass}>{area.shortName}</h2>;
      break;
    default: {
      const exhaustive: never = heading;
      throw new Error(`Unhandled card heading ${exhaustive}`);
    }
  }

  return (
    <HouseCardFrame className="box-border h-[675px] w-[1200px]">
    <article className="flex h-full flex-col p-6">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="kicker text-[color:var(--copper)]">
            On This Water · {theaterLabel(area.theater)} desk
          </p>
          {title}
          <p className="mt-2 max-w-3xl font-heading text-2xl leading-snug text-[color:var(--cream)]/80">{line}</p>
        </div>
      </header>
      <Waterline className="my-4" />
      <div className="grid flex-1 grid-cols-[160px_160px_1fr_200px] items-center gap-4">
        <WindCompass
          degrees={w.windDirDeg}
          mph={w.windMph}
          gust={w.windGustMph}
          cardinal={w.windCardinal}
          size={150}
        />
        <MoonDisk
          phase={briefing.conditions.moon.phase}
          illumination={briefing.conditions.moon.illumination}
          name={briefing.conditions.moon.name}
          springNeap={briefing.conditions.moon.springNeap}
          size={120}
        />
        <TideCurve
          hourly={briefing.conditions.tides.hourly}
          nextHiLo={briefing.conditions.tides.nextHiLo}
          timezone={area.timezone}
          nowHeight={briefing.conditions.tides.predictedNow}
          stage={briefing.conditions.tides.stage}
          source={briefing.conditions.tides.source}
          station={area.noaaStation}
          fallback={briefing.conditions.tides.fallback}
          publishedTable={briefing.conditions.tides.publishedTable}
          windows={briefing.when}
          height={168}
        />
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[color:var(--cream)]/40">Sky</p>
          <p className="mt-1 font-heading text-3xl text-[color:var(--cream)]">
            {w.wx === "storm" ? "Storms" : w.wx === "rain" ? "Rain" : w.wx === "clouds" ? "Clouds" : w.wx === "clear" ? "Clear" : "Sky n/a"}
          </p>
          <p className="mt-2 text-sm text-[color:var(--cream)]/60">{skyCopy(w.wx, w.precipChance, w.sky)}</p>
        </div>
      </div>
    </article>
    </HouseCardFrame>
  );
}

export default async function MorningCardPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string; theater?: string; h?: string }>;
}) {
  const q = await searchParams;
  const area = getArea(q.area);
  let briefing;
  let yolo = null;
  try {
    const snap = await getMorningSnapshot(area.id, undefined, undefined, q.h, "card");
    briefing = snap.briefing;
    yolo = snap.yolo;
  } catch (error) {
    console.error("card snapshot", area.id, error);
    briefing = null;
  }

  if (!briefing) {
    return belowCard(
      <HouseCardFrame className="box-border h-[675px] w-full max-w-[1200px] min-[1200px]:flex min-[1200px]:w-[1200px]">
        <div className="flex h-full w-full items-center justify-center px-4 min-[1200px]:w-auto min-[1200px]:px-0">
          <p className="text-center font-heading text-3xl min-[1200px]:text-left" style={{ color: CHARCOAL }}>
            Gauge quiet · {area.shortName}
          </p>
        </div>
      </HouseCardFrame>,
    );
  }

  return belowCard(<MorningCard area={area} briefing={briefing} yolo={yolo} />);
}
