import type { HiLo, HourlyTide } from "@/lib/types";
import { layoutTideChart, type TideChartLayout } from "@/lib/tide-chart";
import { tideGauge } from "@/lib/data/tide-gauges";
import { copper, cream, water } from "@/lib/viz";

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

/** One SVG string. The root client TooltipProvider would serialize a React SVG tree into the flight payload. */
function tideSvgMarkup(layout: TideChartLayout, fillId: string) {
  const {
    width, height, padT, padB, innerH, bands, marks, nowX, nowOn,
    fillPath, strokePath, markR, strokeWidth, nowWidth,
  } = layout;
  const bandRects = bands
    .filter((b) => b.w > 0)
    .map((b) => `<rect x="${b.x.toFixed(1)}" y="${padT}" width="${b.w.toFixed(1)}" height="${innerH}" fill="${copper}" opacity="0.12"/>`)
    .join("");
  const markDots = marks
    .map((m) => `<circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="${markR.toFixed(1)}" fill="${m.type === "H" ? cream : copper}"/>`)
    .join("");
  const markLabels = marks
    .map((m) => {
      const y = m.type === "H" ? m.y - layout.fontSize * 0.85 : m.y + layout.fontSize * 1.5;
      return `<text x="${m.x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" fill="${cream}" fill-opacity="0.7" font-size="${layout.fontSize}" font-family="ui-sans-serif, system-ui, sans-serif">${m.type}</text>`;
    })
    .join("");
  const nowLine = nowOn
    ? `<line x1="${nowX.toFixed(1)}" x2="${nowX.toFixed(1)}" y1="${padT}" y2="${height - padB}" stroke="${copper}" stroke-dasharray="3 3" stroke-width="${nowWidth}"/>`
    : "";
  const nowLabel = nowOn
    ? `<text x="${(nowX + layout.fontSize * 0.5).toFixed(1)}" y="${(padT + layout.fontSize * 1.25).toFixed(1)}" fill="${copper}" font-size="${layout.fontSize}" letter-spacing="0.8" font-family="ui-sans-serif, system-ui, sans-serif">NOW</text>`
    : "";
  const dayLabels = layout.dayMarks
    .filter((_, i) => i % 2 === 0)
    .map((m) => `<text x="${m.x.toFixed(1)}" y="${(height - 6).toFixed(1)}" fill="${cream}" fill-opacity="0.35" font-size="${layout.fontSize}" font-family="ui-sans-serif, system-ui, sans-serif">${m.label}</text>`)
    .join("");
  return `<svg viewBox="0 0 ${width} ${height}" class="h-auto w-full" role="img" focusable="false" aria-label="Tide curve"><defs><linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${copper}" stop-opacity="0.45"/><stop offset="55%" stop-color="${water}" stop-opacity="0.55"/><stop offset="100%" stop-color="${water}" stop-opacity="0.05"/></linearGradient></defs>${bandRects}<path d="${fillPath}" fill="url(#${fillId})"/><path d="${strokePath}" fill="none" stroke="${cream}" stroke-opacity="0.85" stroke-width="${strokeWidth}"/>${markDots}${markLabels}${nowLine}${nowLabel}${dayLabels}</svg>`;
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
      <div dangerouslySetInnerHTML={{ __html: tideSvgMarkup(layout, fillId) }} />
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
