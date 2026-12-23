import { USER_AGENT } from "@/lib/brand";
import { fetchExternal, UpstreamTimeout } from "@/lib/external-fetch";
import { noaaDateSpan, parseNoaaGmt } from "@/lib/time";

const APP = USER_AGENT;
const BASE = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function retryable(error: unknown) {
  if (error instanceof UpstreamTimeout) return true;
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /fetch failed|NOAA 5\d\d|ECONNRESET|ETIMEDOUT|network/i.test(msg);
}

function noaaErrorMessage(json: unknown) {
  if (!json || typeof json !== "object" || !("error" in json)) return null;
  const error = (json as { error?: { message?: unknown } }).error;
  return typeof error?.message === "string" ? error.message : "NOAA error";
}

async function getJsonOnce(url: string, timeoutMs: number) {
  const res = await fetchExternal(url, {
    headers: { "User-Agent": APP },
    timeoutMs,
  });
  const json = await res.json().catch(() => null);
  const message = noaaErrorMessage(json);
  if (!res.ok) throw new Error(message ? `NOAA ${res.status}: ${message}` : `NOAA ${res.status}`);
  if (message) throw new Error(message);
  if (!json || typeof json !== "object") throw new Error("NOAA json");
  return json;
}

async function getJson(url: string, timeoutMs = 2800) {
  try {
    return await getJsonOnce(url, timeoutMs);
  } catch (error) {
    if (!retryable(error)) throw error;
    await sleep(200);
    return await getJsonOnce(url, timeoutMs);
  }
}

function qs(params: Record<string, string>) {
  const u = new URL(BASE);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
}

function datumRejected(error: unknown) {
  const msg = error instanceof Error ? error.message : String(error ?? "");
  return /datum/i.test(msg);
}

async function getJsonWithDatum(params: Record<string, string>, timeoutMs = 2800) {
  try {
    return await getJson(qs({ ...params, datum: params.datum ?? "MLLW" }), timeoutMs);
  } catch (error) {
    if ((params.datum ?? "MLLW") === "MLLW" && datumRejected(error)) {
      return await getJson(qs({ ...params, datum: "MSL" }), timeoutMs);
    }
    throw error;
  }
}

export async function fetchHiLo(station: string, start: Date, days = 3, timeoutMs = 2800) {
  const { begin, end } = noaaDateSpan(new Date(start.getTime() - 86400000), days + 1);
  const json = await getJson(
    qs({
      product: "predictions",
      application: APP,
      begin_date: begin,
      end_date: end,
      datum: "MLLW",
      station,
      time_zone: "gmt",
      units: "english",
      interval: "hilo",
      format: "json",
    }),
    timeoutMs,
  );
  const rows = (json.predictions ?? []) as { t: string; v: string; type: "H" | "L" }[];
  return rows.map((r) => ({
    time: r.t,
    height: Number(r.v),
    type: r.type,
    at: parseNoaaGmt(r.t),
  }));
}

export async function fetchHourly(station: string, start: Date, days = 3) {
  const { begin, end } = noaaDateSpan(new Date(start.getTime() - 6 * 3600000), days);
  const json = await getJson(
    qs({
      product: "predictions",
      application: APP,
      begin_date: begin,
      end_date: end,
      datum: "MLLW",
      station,
      time_zone: "gmt",
      units: "english",
      interval: "h",
      format: "json",
    }),
  );
  const rows = (json.predictions ?? []) as { t: string; v: string }[];
  return rows.map((r) => ({
    time: r.t,
    height: Number(r.v),
    at: parseNoaaGmt(r.t),
  }));
}

export async function fetchHourlyObserved(station: string, start: Date, days = 1) {
  const { begin, end } = noaaDateSpan(new Date(start.getTime() - 6 * 3600000), days);
  const json = await getJsonWithDatum({
    product: "water_level",
    application: APP,
    begin_date: begin,
    end_date: end,
    datum: "MLLW",
    station,
    time_zone: "gmt",
    units: "english",
    interval: "h",
    format: "json",
  });
  const rows = (json.data ?? []) as { t: string; v: string }[];
  return rows
    .map((r) => ({
      time: r.t,
      height: Number(r.v),
      at: parseNoaaGmt(r.t),
    }))
    .filter((r) => Number.isFinite(r.height));
}

export async function fetchAirPressure(station: string, at = new Date()) {
  try {
    const { begin, end } = noaaDateSpan(new Date(at.getTime() - 5 * 3600000), 1);
    const json = await getJson(
      qs({
        product: "air_pressure",
        application: APP,
        begin_date: begin,
        end_date: end,
        station,
        time_zone: "gmt",
        units: "metric",
        interval: "h",
        format: "json",
      }),
    );
    const rows = (json.data ?? []) as { t: string; v: string }[];
    const pts = rows
      .map((r) => ({ at: parseNoaaGmt(r.t), mb: Number(r.v) }))
      .filter((p) => Number.isFinite(p.mb));
    if (!pts.length) return null;
    const latest = pts[pts.length - 1];
    const target = latest.at.getTime() - 3 * 3600000;
    let prior: (typeof pts)[number] | null = null;
    let best = Infinity;
    for (const p of pts) {
      const delta = Math.abs(p.at.getTime() - target);
      if (delta < best) {
        prior = p;
        best = delta;
      }
    }
    const name = typeof json.metadata?.name === "string" ? json.metadata.name : null;
    return {
      mb: latest.mb,
      trendMb: prior && best < 50 * 60_000 ? Number((latest.mb - prior.mb).toFixed(1)) : null,
      station,
      name,
      fetchedAt: latest.at.toISOString(),
    };
  } catch {
    return null;
  }
}

export async function fetchLatest(station: string, product: string) {
  try {
    const params = {
      date: "latest",
      station,
      product,
      datum: "MLLW",
      time_zone: "gmt",
      units: "english",
      format: "json",
      application: APP,
    };
    const json =
      product === "water_level" ? await getJsonWithDatum(params) : await getJson(qs(params));
    const row = json.data?.[0];
    if (!row) return null;
    return {
      time: row.t as string,
      value: row.v != null ? Number(row.v) : null,
      speed: row.s != null ? Number(row.s) : null,
      dir: row.d != null ? Number(row.d) : null,
      gust: row.g != null ? Number(row.g) : null,
      at: parseNoaaGmt(row.t),
    };
  } catch {
    return null;
  }
}
