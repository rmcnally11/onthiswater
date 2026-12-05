import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MorningCard } from "@/app/(cards)/card/page";
import { AlmanacSubscribe } from "@/components/almanac-subscribe";
import { HouseCardFrame } from "@/components/house-frame";
import { JsonLd } from "@/components/json-ld";
import { Waterline } from "@/components/viz/waterline";
import { getMorningSnapshot } from "@/lib/briefing";
import { AREA_BY_ID } from "@/lib/data/areas";
import { theaterLabel } from "@/lib/data/theaters";
import { CHARCOAL } from "@/lib/house";
import { breadcrumbJsonLd, ogImageForArea, pageMeta } from "@/lib/seo";
import { WATER_PAGES, waterPageById } from "@/lib/water-pages";

export const dynamic = "force-dynamic";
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
    const snap = await getMorningSnapshot(area.id);
    briefing = snap.briefing;
    yolo = snap.yolo;
  } catch {
    briefing = null;
  }

  const card = briefing ? (
    <MorningCard area={area} briefing={briefing} yolo={yolo} />
  ) : (
    quietCard(page.waterName)
  );

  return (
    <div className="space-y-8">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "On This Water", path: "/" },
          { name: theaterLabel(area.theater), path: `/${area.theater}` },
          { name: page.waterName, path: page.path },
        ])}
      />
      <div className="mx-auto max-w-3xl">
        <p className="kicker text-[color:var(--copper)]">{page.kicker}</p>
        <h1 className="page-title mt-3 text-[color:var(--cream)]">{page.h1}</h1>
        <Waterline className="mt-4" />
      </div>
      <div className="overflow-x-auto">{card}</div>
      <div className="mx-auto max-w-3xl space-y-8">
        <p className="max-w-2xl text-sm leading-relaxed text-[color:var(--cream)]">{page.explainer}</p>
        <AlmanacSubscribe placement="water-page" />
      </div>
    </div>
  );
}
