import type { HiLo, HourlyTide } from "@/lib/types";
import { layoutTideChart } from "@/lib/tide-chart";
import { tideGauge } from "@/lib/data/tide-gauges";
import { TideChartGraphic } from "@/components/viz/tide-chart-graphic";

/** Modeled-card line. A mapped station must not be described as missing. */
function tideModeledLine(
  station: string | null | undefined,
  fallback?: "no_predictions" | "fetch_failed",
) {
  if (!station) return "Modeled M2 clock — no NOAA gauge on this water. Not a buoy.";
  if (fallback === "no_predictions") {
    return `Modeled M2 clock — NOAA gauge ${station} has no tide predictions. Not a buoy.`;
  }
  if (fallback === "fetch_failed" || fallback == null) {
    return `NOAA gauge ${station} didn't answer this hour, so this is the modeled M2 clock. Not a buoy.`;
  }
  const exhaustive: never = fallback;
  return exhaustive;
}

export function TideCurveStatic({
  hourly,
  nextHiLo,
  timezone,
  nowHeight,
  stage,
  source,
  station,
  fallback,
  publishedTable,
  windows,
  href,
  fillId,
}: {
  hourly: HourlyTide[];
  nextHiLo?: HiLo[];
  timezone: string;
  nowHeight?: number | null;
  stage?: string;
  source?: string;
  station?: string | null;
  fallback?: "no_predictions" | "fetch_failed";
  publishedTable?: boolean;
  windows?: { start: string; end: string }[];
  href: string;
  fillId: string;
}) {
  const layout = layoutTideChart({
    hourly,
    nextHiLo,
    timezone,
    windows,
    width: 720,
    height: 140,
  });
  const gauge = tideGauge(station);

  if (!layout.ok) {
    return (
      <div className="flex h-40 items-center justify-center text-sm text-[color:var(--cream)]/75">
        Tide curve needs more hourly points from the gauge.
      </div>
    );
  }

  return (
    <div className="w-full">
      <TideChartGraphic layout={layout} fit="fluid" fillId={fillId} />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[color:var(--cream)]/75">
        <span className="capitalize">
          {stage?.replace("-", " ") ?? "tide"}
          {nowHeight != null ? ` · ${nowHeight.toFixed(2)} ft` : ""}
          {" · "}
          <a
            href={href}
            className="normal-case text-[color:var(--sea)] underline decoration-[color:var(--sea)]/40 underline-offset-4"
          >
            Drag the tide clock →
          </a>
        </span>
        <span>
          {publishedTable && station ? (
            `NOAA tide predictions, gauge ${station}, published table. Not a buoy.`
          ) : source === "noaa" && gauge ? (
            <>
              NOAA tide gauge{" "}
              <a
                className="underline decoration-[color:var(--copper)]/40"
                href={gauge.href}
                target="_blank"
                rel="noreferrer"
              >
                {gauge.id}
              </a>
              {` · ${gauge.name} · ft MLLW · not a weather buoy`}
            </>
          ) : source === "modeled" ? (
            tideModeledLine(station, fallback)
          ) : (
            "ft"
          )}
        </span>
      </div>
    </div>
  );
}
