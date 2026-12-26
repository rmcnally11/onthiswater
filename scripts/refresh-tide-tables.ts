/**
 * Refresh committed NOAA prediction tables from this machine.
 * Run: node --experimental-strip-types --import ./scripts/register-alias.mjs scripts/refresh-tide-tables.ts
 * No cron and no GitHub Action. Re-run when the window needs to move.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { AREAS } from "../lib/data/areas.ts";
import { USER_AGENT } from "../lib/brand.ts";

const BEGIN = "20261220";
const END = "20270331";
const OUT = path.join(process.cwd(), "data", "tide-predictions");
const BASE = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter";

function stations() {
  return [...new Set(AREAS.map((area) => area.noaaStation).filter((id): id is string => Boolean(id)))].sort();
}

function url(station: string, interval: "hilo" | "h", begin: string, end: string) {
  const params = new URLSearchParams({
    product: "predictions",
    application: USER_AGENT,
    begin_date: begin,
    end_date: end,
    datum: "MLLW",
    station,
    time_zone: "gmt",
    units: "english",
    interval,
    format: "json",
  });
  return `${BASE}?${params}`;
}

function chunks(begin: string, end: string) {
  const out: Array<{ begin: string; end: string }> = [];
  let cursor = Date.UTC(
    Number(begin.slice(0, 4)),
    Number(begin.slice(4, 6)) - 1,
    Number(begin.slice(6, 8)),
  );
  const last = Date.UTC(Number(end.slice(0, 4)), Number(end.slice(4, 6)) - 1, Number(end.slice(6, 8)));
  while (cursor <= last) {
    const chunkEnd = Math.min(cursor + 29 * 86400000, last);
    const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
    out.push({ begin: stamp(cursor), end: stamp(chunkEnd) });
    cursor = chunkEnd + 86400000;
  }
  return out;
}

async function getJson(href: string) {
  const res = await fetch(href, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`NOAA ${res.status} ${text.slice(0, 160)}`);
  const json = JSON.parse(text) as { predictions?: { t: string; v: string; type?: string }[]; error?: { message?: string } };
  if (json.error?.message) throw new Error(json.error.message);
  return json.predictions ?? [];
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const fetchedAt = new Date().toISOString();
  for (const station of stations()) {
    const hilo: { t: string; v: string; type: string }[] = [];
    const hourly: { t: string; v: string }[] = [];
    let error: string | null = null;
    try {
      for (const chunk of chunks(BEGIN, END)) {
        const hi = await getJson(url(station, "hilo", chunk.begin, chunk.end));
        const hr = await getJson(url(station, "h", chunk.begin, chunk.end));
        for (const row of hi) hilo.push({ t: row.t, v: row.v, type: row.type ?? "" });
        for (const row of hr) hourly.push({ t: row.t, v: row.v });
      }
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
    }
    const payload = {
      station,
      fetchedAt,
      begin: BEGIN,
      end: END,
      datum: "MLLW",
      units: "english",
      time_zone: "gmt",
      error,
      hilo,
      hourly,
    };
    await writeFile(path.join(OUT, `${station}.json`), `${JSON.stringify(payload)}\n`);
    console.log(station, error ? `error ${error}` : `hilo ${hilo.length} hourly ${hourly.length}`);
  }
}

await main();
