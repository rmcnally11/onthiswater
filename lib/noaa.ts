import { USER_AGENT } from "@/lib/brand";
import { fetchExternal, UpstreamTimeout } from "@/lib/external-fetch";
import { noaaDateSpan, parseNoaaGmt } from "@/lib/time";

const APP = USER_AGENT;
const BASE = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter";
/** Tide predictions get a longer budget than observed products. One retry still follows. */
export const TIDE_PREDICTION_TIMEOUT_MS = 6000;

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
  const started = Date.now();
  const res = await fetchExternal(url, {
    headers: { "User-Agent": APP, Accept: "application/json" },
    timeoutMs,
  });
  const text = await res.text().catch(() => "");
  let json: unknown = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  const message = noaaErrorMessage(json);
  if (!res.ok) {
    if (res.status === 403) {
      logNoaa403(new URL(url).searchParams.get("station"), url, res, text, Date.now() - started);
    }
    const detail = message ?? text.replace(/\s+/g, " ").trim().slice(0, 160);
    throw new Error(detail ? `NOAA ${res.status}: ${detail}` : `NOAA ${res.status}`);
  }
  if (message) throw new Error(message);
  if (!json || typeof json !== "object") throw new Error("NOAA json");
  return json as {
    predictions?: { t: string; v: string; type: "H" | "L" }[];
    data?: {
      t: string;
      v: string;
      s?: string;
      d?: string;
      g?: string;
    }[];
    metadata?: { name?: unknown };
    error?: { message?: unknown };
  };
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

function tideMissFields(url: string) {
  const params = new URL(url).searchParams;
  return {
    station: params.get("station"),
    product: params.get("product"),
    begin_date: params.get("begin_date"),
    end_date: params.get("end_date"),
    datum: params.get("datum"),
    interval: params.get("interval"),
    units: params.get("units"),
    time_zone: params.get("time_zone"),
    application: params.get("application"),
  };
}

function errorFields(error: unknown) {
  if (error instanceof Error) return { name: error.name, message: error.message };
  return { name: "Error", message: String(error ?? "") };
}

/** Greppable in Vercel runtime logs. No secrets. */
export function logTideMiss(detail: Record<string, unknown>) {
  console.warn("[tide-miss]", JSON.stringify(detail));
}

const logged403 = new Set<string>();
let probedNoaa = false;

function headerValue(headers: Headers, name: string) {
  return headers.get(name);
}

function logNoaa403(station: string | null, url: string, res: Response, body: string, elapsedMs: number) {
  const product = new URL(url).searchParams.get("product") ?? "unknown";
  const key = `${station ?? "none"}:${product}`;
  if (logged403.has(key)) return;
  logged403.add(key);
  console.warn(
    "[tide-403]",
    JSON.stringify({
      station,
      status: res.status,
      elapsedMs,
      server: headerValue(res.headers, "server"),
      via: headerValue(res.headers, "via"),
      xCache: headerValue(res.headers, "x-cache"),
      xAmzCfId: headerValue(res.headers, "x-amz-cf-id"),
      xAmznRequestId: headerValue(res.headers, "x-amzn-requestid"),
      xAmzApigwId: headerValue(res.headers, "x-amz-apigw-id"),
      akamai: headerValue(res.headers, "x-akamai-request-id") ?? headerValue(res.headers, "akamai-cache-status"),
      body: body.replace(/\s+/g, " ").trim().slice(0, 300),
      url,
    }),
  );
}

async function probeOnce(label: string, url: string, headers: Record<string, string>) {
  const started = Date.now();
  try {
    const res = await fetchExternal(url, { headers, timeoutMs: TIDE_PREDICTION_TIMEOUT_MS });
    const body = await res.text().catch(() => "");
    console.warn(
      "[tide-probe]",
      JSON.stringify({
        label,
        status: res.status,
        elapsedMs: Date.now() - started,
        server: res.headers.get("server"),
        via: res.headers.get("via"),
        xCache: res.headers.get("x-cache"),
        body: body.replace(/\s+/g, " ").trim().slice(0, 180),
      }),
    );
  } catch (error) {
    console.warn(
      "[tide-probe]",
      JSON.stringify({
        label,
        status: null,
        elapsedMs: Date.now() - started,
        name: error instanceof Error ? error.name : "Error",
        message: error instanceof Error ? error.message : String(error ?? ""),
      }),
    );
  }
}

async function probeNoaaAccess() {
  if (probedNoaa || !process.env.VERCEL) return;
  probedNoaa = true;
  const station = "8771450";
  const current = qs({
    product: "predictions",
    application: APP,
    date: "today",
    datum: "MLLW",
    station,
    time_zone: "gmt",
    units: "english",
    interval: "hilo",
    format: "json",
  });
  const descriptive = qs({
    product: "predictions",
    application: "onthiswater",
    date: "today",
    datum: "MLLW",
    station,
    time_zone: "gmt",
    units: "english",
    interval: "hilo",
    format: "json",
  });
  const minimum = qs({
    product: "predictions",
    station,
    date: "today",
    interval: "hilo",
    format: "json",
  });
  await probeOnce("a-current-ua-and-application", current, {
    "User-Agent": APP,
    Accept: "application/json",
  });
  await probeOnce("b-application-only", current, { Accept: "application/json" });
  await probeOnce("c-descriptive-ua", descriptive, {
    "User-Agent": "OnThisWater/1.0 (+https://www.onthiswater.com)",
    Accept: "application/json",
  });
  await probeOnce("d-minimum-params", minimum, {
    "User-Agent": "OnThisWater/1.0 (+https://www.onthiswater.com)",
    Accept: "application/json",
  });
}

async function getPredictionJson(url: string, timeoutMs: number) {
  await probeNoaaAccess();
  const started = Date.now();
  try {
    return await getJson(url, timeoutMs);
  } catch (error) {
    const statusMatch = error instanceof Error ? /^NOAA (\d{3})\b/.exec(error.message) : null;
    const status = statusMatch ? Number(statusMatch[1]) : null;
    logTideMiss({
      ...tideMissFields(url),
      status,
      ...errorFields(error),
      elapsedMs: Date.now() - started,
    });
    throw error;
  }
}

export async function fetchHiLo(station: string, start: Date, days = 3, timeoutMs = TIDE_PREDICTION_TIMEOUT_MS) {
  const { begin, end } = noaaDateSpan(new Date(start.getTime() - 86400000), days + 1);
  const json = await getPredictionJson(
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

export async function fetchHourly(station: string, start: Date, days = 3, timeoutMs = TIDE_PREDICTION_TIMEOUT_MS) {
  const { begin, end } = noaaDateSpan(new Date(start.getTime() - 6 * 3600000), days);
  const json = await getPredictionJson(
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
    timeoutMs,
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
  const json = await getJson(
    qs({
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
    }),
  );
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

export type LatestReading = {
  time: string;
  value: number | null;
  speed: number | null;
  dir: number | null;
  gust: number | null;
  at: Date;
};

export type LatestResult =
  | { failed: false; reading: LatestReading | null }
  | { failed: true; reading: null };

export async function fetchLatest(station: string, product: string): Promise<LatestResult> {
  try {
    const json = await getJson(
      qs({
        date: "latest",
        station,
        product,
        datum: "MLLW",
        time_zone: "gmt",
        units: "english",
        format: "json",
        application: APP,
      }),
    );
    const row = json.data?.[0];
    if (!row) return { failed: false, reading: null };
    return {
      failed: false,
      reading: {
        time: row.t as string,
        value: row.v != null ? Number(row.v) : null,
        speed: row.s != null ? Number(row.s) : null,
        dir: row.d != null ? Number(row.d) : null,
        gust: row.g != null ? Number(row.g) : null,
        at: parseNoaaGmt(row.t),
      },
    };
  } catch {
    return { failed: true, reading: null };
  }
}
