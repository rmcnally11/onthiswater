import { cardinalFromDeg } from "@/lib/time";

type MismatchBriefing = {
  overall?: number;
  conditions?: {
    waterTempF?: number | null;
    tides?: { stage?: string | null };
    weather?: {
      windMph?: number | null;
      windDirDeg?: number | null;
      windCardinal?: string | null;
    };
  };
};

export type MismatchSnapshot = { briefing: MismatchBriefing };

function rounded(value: number | null | undefined) {
  return value == null || !Number.isFinite(value) ? null : Math.round(value);
}

function compass(briefing: MismatchBriefing) {
  const weather = briefing.conditions?.weather;
  if (weather?.windCardinal) return weather.windCardinal;
  return cardinalFromDeg(weather?.windDirDeg ?? null);
}

function call(overall: number | undefined) {
  return overall == null || !Number.isFinite(overall) ? null : overall.toFixed(1);
}

/** Display fields that differ. Timestamps and sub-rounding noise are ignored. */
export function snapshotMismatchFields(stored: MismatchSnapshot, served: MismatchSnapshot): string[] {
  const fields: string[] = [];
  const left = stored.briefing;
  const right = served.briefing;
  if (rounded(left.conditions?.weather?.windMph) !== rounded(right.conditions?.weather?.windMph)) fields.push("wind");
  if (compass(left) !== compass(right)) fields.push("dir");
  if ((left.conditions?.tides?.stage ?? null) !== (right.conditions?.tides?.stage ?? null)) fields.push("tide");
  if (rounded(left.conditions?.waterTempF) !== rounded(right.conditions?.waterTempF)) fields.push("temp");
  if (call(left.overall) !== call(right.overall)) fields.push("call");
  return fields;
}
