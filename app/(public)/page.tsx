import { Suspense } from "react";
import type { Metadata } from "next";
import type { Area } from "@/lib/types";
import { getBriefing, parseActivity, parseBriefDate } from "@/lib/briefing";
import { FilterBar } from "@/components/filters";
import { filterQuery } from "@/lib/filter-query";
import { BriefingPanel } from "@/components/briefing-panel";
import { AllWaterLoader, AllWaterSkeleton } from "@/components/all-water-board";
import { UpcomingLoader, UpcomingSkeleton } from "@/components/upcoming-loader";
import { isAllWaterQuery, readWaterPref, resolveDeskForTheater } from "@/lib/prefs";
import { getYoloDay } from "@/lib/calendar";
import { addDaysYmd, formatYmdLong, ymdInZone } from "@/lib/time";
import { AREA_BY_ID } from "@/lib/data/areas";
import { deskRegionLabel } from "@/lib/desk-title";
import { AlmanacSubscribe } from "@/components/almanac-subscribe";
import { OtherWaters } from "@/components/other-waters";
import { FieldLetterHeader, PrintSheet, RoomSaltWater } from "@/components/house-art";
import { JsonLd } from "@/components/json-ld";
import {
  faqJsonLd,
  HOME_DESCRIPTION,
  HOME_TITLE,
  hasDateOrActivityQuery,
  ogImageForArea,
  organizationJsonLd,
  pageMeta,
  webAppJsonLd,
} from "@/lib/seo";

export const dynamic = "force-dynamic";

/** Homepage titles that already read right. Galveston and Vieques stay short. */
const HOME_TITLE_KEEP = new Set(["galveston", "vieques"]);

/** Homepage place only. Desk titles still use `area.name`. */
const HOME_PLACE: Partial<Record<string, string>> = {
  aransas: "Rockport / Aransas / Copano, TX",
};

/** Bonefish signed off this undated `/?area=hilton-head` document title. */
export const HILTON_HEAD_AREA_TITLE =
  "Hilton Head tides today — wind, go or wait — On This Water";

/**
 * Keep the short title when `shortName` already contains the region, or the
 * area is on the keep list. A state code counts only as its own token, so
 * "Flamingo" does not contain "FL".
 */
export function homeQueryKeepsShortTitle(area: Pick<Area, "id" | "shortName" | "theater">) {
  if (HOME_TITLE_KEEP.has(area.id)) return true;
  const region = deskRegionLabel(area.theater);
  if (/^[A-Z]{2,3}$/.test(region)) {
    return new RegExp(`(?:^|[^A-Za-z])${region}(?:[^A-Za-z]|$)`).test(area.shortName);
  }
  return area.shortName.toLowerCase().includes(region.toLowerCase());
}

/** Place and region from `deskTitle` when the short name hides it. The suffix stays. */
function homeQueryTitle(area: Area, date: string | null) {
  if (!date && area.id === "hilton-head") return HILTON_HEAD_AREA_TITLE;
  const keep = homeQueryKeepsShortTitle(area);
  const place =
    HOME_PLACE[area.id] ??
    (keep ? area.shortName : `${area.name}, ${deskRegionLabel(area.theater)}`);
  if (!date) return `${place} this morning — tide, wind, go or wait`;
  const when = keep ? date : formatYmdLong(date, area.timezone);
  return `${place}, ${when} — tide and wind`;
}

/** The signed-off Hilton Head title already ends with the brand. */
function homeQueryUsesAbsoluteTitle(area: Area, date: string | null) {
  return !date && area.id === "hilton-head";
}

/** `/?area=` snippet. Every area, dated or not, stays within 160 characters. */
export function areaQueryDescription(
  area: Pick<Area, "shortName" | "noaaStation" | "timezone">,
  date: string | null,
) {
  const when = date ? formatYmdLong(date, area.timezone) : "today";
  const gauge = area.noaaStation
    ? "From the live NOAA gauge."
    : "Tides modeled from the moon. No NOAA gauge here.";
  return `${area.shortName} tides ${when}: high and low times, rise or fall, wind. ${gauge} Scores are 1–10, not a bite.`;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ area?: string; date?: string; activity?: string }>;
}): Promise<Metadata> {
  const q = await searchParams;
  const area = q.area ? AREA_BY_ID[q.area] : null;
  const date = parseBriefDate(q.date);
  // ?date= and ?activity= are this same page. The canonical stays on /.
  const path = hasDateOrActivityQuery(q) ? "/" : area ? `/morning/${area.id}` : "/";
  if (area && date) {
    return pageMeta({
      title: homeQueryTitle(area, date),
      description: areaQueryDescription(area, date),
      path,
      image: ogImageForArea(area.id),
      imageAlt: `${area.shortName} tide`,
    });
  }
  if (area) {
    return pageMeta({
      title: homeQueryTitle(area, null),
      description: areaQueryDescription(area, null),
      path,
      image: ogImageForArea(area.id),
      imageAlt: `${area.shortName} tide`,
      absoluteTitle: homeQueryUsesAbsoluteTitle(area, null),
    });
  }
  return pageMeta({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    path: "/",
    imageAlt: "A wooden skiff with a small pirate flag on a pastel dawn flat.",
    absoluteTitle: true,
  });
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ area?: string; activity?: string; theater?: string; date?: string }>;
}) {
  const q = await searchParams;
  const pref = await readWaterPref();
  const date = parseBriefDate(q.date);

  if (isAllWaterQuery(q)) {
    const activity = parseActivity(q.activity);
    return (
      <div className="space-y-6">
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={webAppJsonLd()} />
        <JsonLd data={faqJsonLd()} />
        <FilterBar
          areaId={undefined}
          activity={q.activity ?? activity}
          theater="all"
          search={filterQuery({ activity: q.activity, theater: q.theater, date: q.date })}
        />
        <Suspense fallback={<AllWaterSkeleton />}>
          <AllWaterLoader activity={activity} date={date} />
        </Suspense>
        <AlmanacSubscribe placement="home" className="max-w-3xl" />
        <OtherWaters />
      </div>
    );
  }

  const desk = resolveDeskForTheater(q, pref);
  let briefing;
  let yolo = null;
  let tomorrow = null;
  let error: string | null = null;
  try {
    const todayYmd = date ?? ymdInZone(new Date(), desk.area.timezone);
    const tomorrowYmd = addDaysYmd(todayYmd, 1);
    [briefing, yolo, tomorrow] = await Promise.all([
      getBriefing(desk.area.id, desk.activity, date, "home"),
      getYoloDay(desk.area, desk.activity),
      date
        ? Promise.resolve(null)
        : getBriefing(desk.area.id, desk.activity, tomorrowYmd, "home").catch(() => null),
    ]);
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not build the briefing.";
  }

  return (
    <div className="space-y-6">
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webAppJsonLd()} />
      <JsonLd data={faqJsonLd()} />
      <FilterBar
        areaId={briefing?.area.id ?? desk.area.id}
        activity={q.activity ?? desk.activity}
        theater={q.theater ?? desk.theater}
        search={filterQuery({
          area: q.area,
          activity: q.activity,
          theater: q.theater,
          date: q.date,
        })}
      />
      {error || !briefing ? (
        <div className="space-y-6">
          <PrintSheet />
          <FieldLetterHeader priority />
          <div className="rounded-2xl border border-rose-400/40 bg-rose-50 p-6 text-rose-900">
            <p className="font-heading text-xl">The gauges did not answer.</p>
            <p className="mt-2 text-sm opacity-80">{error}</p>
          </div>
          <RoomSaltWater />
        </div>
      ) : (
        <BriefingPanel
          briefing={briefing}
          yolo={yolo}
          tomorrow={tomorrow}
          upcomingSlot={
            <Suspense fallback={<UpcomingSkeleton />}>
              <UpcomingLoader area={briefing.area} activity={parseActivity(q.activity ?? desk.activity)} />
            </Suspense>
          }
        />
      )}
      <AlmanacSubscribe placement="home" className="max-w-3xl" />
      <OtherWaters />
    </div>
  );
}
