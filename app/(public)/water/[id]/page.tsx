import type { Metadata } from "next";
import { notFound, unstable_rethrow } from "next/navigation";
import { MorningCard } from "@/app/(cards)/card/page";
import { AlmanacSubscribe } from "@/components/almanac-subscribe";
import { FuelDocks } from "@/components/fuel-docks";
import { OtherWaters } from "@/components/other-waters";
import { HouseCardFrame } from "@/components/house-frame";
import { JsonLd } from "@/components/json-ld";
import { WaterFaq } from "@/components/water-faq";
import { Waterline } from "@/components/viz/waterline";
import { getMorningSnapshot } from "@/lib/briefing";
import { AREA_BY_ID } from "@/lib/data/areas";
import { nearbyDockPrices } from "@/lib/dock-prices";
import { theaterLabel } from "@/lib/data/theaters";
import { withFetchRevalidate } from "@/lib/external-fetch";
import { CHARCOAL } from "@/lib/house";
import { fetchLatest } from "@/lib/noaa";
import { breadcrumbJsonLd, faqJsonLd, ogImageForArea, pageMeta } from "@/lib/seo";
import { waterPageFaq } from "@/lib/water-faq";
import { WATER_PAGES, waterPageById } from "@/lib/water-pages";
import { WATER_PAGE_REVALIDATE_S, waterAsOfLine } from "@/lib/water-revalidate";
import { rememberLastGoodWaterTemp, waterTempFallbackLine } from "@/lib/water-temp-last-good";

const NON_NOAA_WATER_IDS = new Set(["andros", "ascension", "alphonse", "horta", "sao-miguel"]);

type WaterTempBriefing = {
  conditions?: {
    waterTempF?: number | null;
    waterTempSource?: string | null;
  } | null;
} | null;

/** Live NOAA water temp for a letter water. Null when the gauge did not answer. */
export function waterTempNowLine(
  briefing: WaterTempBriefing | undefined,
  waterId: string,
): string | null {
  if (NON_NOAA_WATER_IDS.has(waterId)) return null;
  if (briefing == null) return null;
  const tempF = briefing.conditions?.waterTempF;
  if (tempF == null || !Number.isFinite(tempF)) return null;
  const source = briefing.conditions?.waterTempSource?.trim() || "NOAA gauge";
  return `Water temperature now: ${tempF.toFixed(1)}°F (${source})`;
}

export async function waterTempPageLine(
  briefing: WaterTempBriefing | undefined,
  waterId: string,
  now = Date.now(),
): Promise<string | null> {
  const current = waterTempNowLine(briefing, waterId);
  if (current) return current;
  if (NON_NOAA_WATER_IDS.has(waterId)) return null;
  if (briefing != null) {
    const station = AREA_BY_ID[waterId]?.noaaTempStation ?? AREA_BY_ID[waterId]?.noaaStation;
    if (station) {
      const latest = await withFetchRevalidate(WATER_PAGE_REVALIDATE_S, () =>
        fetchLatest(station, "water_temperature", 4000),
      );
      const tempF = latest.reading?.value;
      if (tempF != null && Number.isFinite(tempF) && latest.reading) {
        await rememberLastGoodWaterTemp(station, tempF, latest.reading.at.toISOString()).catch(() => undefined);
        return `Water temperature now: ${tempF.toFixed(1)}°F (NOAA ${station})`;
      }
    }
  }
  return waterTempFallbackLine(waterId, now);
}

// WATER_PAGE_REVALIDATE_S: the ISR document and the gauge fetches share it.
// This document does not read cookies, headers, draft mode, or the query, so
// the CDN can store it. `dynamic = "error"` keeps a stray request API from
// turning the response private. Gauge fetches pass that same window. Left as
// `cache: "no-store"`, `fetchCache = "force-cache"` would keep them for a year.
// `revalidate` stays a numeric literal: Next.js will not read an imported id.
// A build with no Blob token does not throw: CI leaves VERCEL unset, so the
// snapshot store stays in memory, and a miss that cannot be filled prerenders
// the quiet card.
export const revalidate = 300;
export const fetchCache = "force-cache";
export const dynamic = "error";
export const dynamicParams = false;

export function generateStaticParams() {
  return WATER_PAGES.map((page) => ({ id: page.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const page = waterPageById(id);
  if (!page) notFound();
  return pageMeta({
    title: page.title,
    description: page.description,
    path: page.path,
    image: ogImageForArea(page.id),
    imageAlt: `${page.waterName} tide`,
    absoluteTitle: page.absoluteTitle,
  });
}

function quietCard(name: string) {
  return (
    <HouseCardFrame className="box-border flex h-[675px] w-[1200px]">
      <div className="flex h-full items-center justify-center">
        <p className="font-heading text-3xl" style={{ color: CHARCOAL }}>
          Gauge quiet · {name}
        </p>
      </div>
    </HouseCardFrame>
  );
}

export default async function WaterLandingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const page = waterPageById(id);
  if (!page) notFound();
  const area = AREA_BY_ID[page.id];
  if (!area) notFound();

  let briefing;
  let yolo = null;
  try {
    const snap = await withFetchRevalidate(WATER_PAGE_REVALIDATE_S, () => getMorningSnapshot(area.id, undefined, undefined, undefined, "water"));
    briefing = snap.briefing;
    yolo = snap.yolo;
  } catch (error) {
    unstable_rethrow(error);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "NEXT_STATIC_GEN_BAILOUT"
    ) {
      throw error;
    }
    briefing = null;
  }

  const card = briefing ? (
    <MorningCard area={area} briefing={briefing} yolo={yolo} heading="h2" />
  ) : (
    quietCard(page.waterName)
  );
  const faq = waterPageFaq(page.id);
  const waterTempLine = await waterTempPageLine(briefing, page.id);
  const asOfLine = waterAsOfLine(briefing?.generatedAt);
  const fuelDocks = await nearbyDockPrices(area.lat, area.lon);

  return (
    <div className="space-y-8">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "On This Water", path: "/" },
          { name: theaterLabel(area.theater), path: `/${area.theater}` },
          { name: page.waterName, path: page.path },
        ])}
      />
      {faq ? <JsonLd data={faqJsonLd(faq)} /> : null}
      <div className="mx-auto max-w-3xl">
        <p className="kicker text-[color:var(--copper)]">{page.kicker}</p>
        <h1 className="page-title mt-3 text-[color:var(--cream)]">{page.h1}</h1>
        <Waterline className="mt-4" />
      </div>
      <div className="overflow-x-auto">{card}</div>
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          {asOfLine ? (
            <p className="mb-2 max-w-2xl text-sm leading-relaxed text-[color:var(--cream)]/80">
              {asOfLine}
            </p>
          ) : null}
          {waterTempLine ? (
            <p className="mb-2 max-w-2xl text-sm leading-relaxed text-[color:var(--cream)]/80">
              {waterTempLine}
            </p>
          ) : null}
          <p className="max-w-2xl text-sm leading-relaxed text-[color:var(--cream)]">{page.explainer}</p>
        </div>
        {faq ? <WaterFaq items={faq} /> : null}
        {fuelDocks ? <FuelDocks docks={fuelDocks} /> : null}
        <OtherWaters />
        <AlmanacSubscribe placement="water-page" />
      </div>
    </div>
  );
}
