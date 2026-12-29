import type { Area, BuoyNow, Conditions, HabNow, MarineAlert, RiverNow, SalinityNow, SargassumNow, WeatherNow } from "@/lib/types";
import { fetchAirPressure, fetchLatest } from "@/lib/noaa";
import { rememberLastGoodWaterTemp } from "@/lib/water-temp-last-good";
import { fetchNwsAlerts, fetchNwsForecast, nwsWindAt, nwsWindNow } from "@/lib/nws";
import { fetchOpenMeteo } from "@/lib/openmeteo";
import { fetchUsgsDischarge } from "@/lib/rivers";
import { fetchNdbc } from "@/lib/ndbc";
import { fetchHab } from "@/lib/hab";
import { fetchSargassum } from "@/lib/sargassum";
import { fetchSalinity } from "@/lib/salinity";
import { loadTides } from "@/lib/tides";
import { moonPhase } from "@/lib/moon";
import { cardinalFromDeg, degreesFromCardinal, parseUtcStamp, ymdInZone } from "@/lib/time";
import { coerceSky, skyFromWmo, skyPhraseFromWmo } from "@/lib/wx";
import { tideGauge } from "@/lib/data/tide-gauges";
import { usesModeledOcean } from "@/lib/data/areas";
import { theaterUsesNws } from "@/lib/data/theaters";

function blankWeather(source: WeatherNow["source"]): WeatherNow {
  return {
    airF: null,
    windMph: null,
    windGustMph: null,
    windDirDeg: null,
    windCardinal: null,
    pressureMb: null,
    pressureTrendMb: null,
    pressureSource: null,
    pressureCite: null,
    precipChance: null,
    precipIn: null,
    sky: null,
    wx: null,
    source,
    fetchedAt: new Date().toISOString(),
  };
}

function mergeSky(primary: WeatherNow, fallback: WeatherNow | null): WeatherNow {
  if (!fallback) return primary;
  return {
    ...primary,
    airF: primary.airF ?? fallback.airF,
    precipChance: primary.precipChance ?? fallback.precipChance,
    precipIn: primary.precipIn ?? fallback.precipIn,
    sky: primary.sky ?? fallback.sky,
    wx: primary.wx ?? fallback.wx,
    pressureMb: primary.pressureMb ?? fallback.pressureMb,
    pressureTrendMb: primary.pressureTrendMb ?? fallback.pressureTrendMb,
    pressureSource: primary.pressureSource ?? fallback.pressureSource,
    pressureCite: primary.pressureCite ?? fallback.pressureCite,
  };
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function atIndex(values: Array<number | null> | undefined, index: number): number | null {
  if (!values || index < 0) return null;
  return finite(values[index]);
}

/**
 * Keep a live speed when we have one. Borrow direction (and speed, only when
 * ours is missing) from the other feed so the compass is not blank.
 */
export function fillWind(primary: WeatherNow, fallback: WeatherNow | null): WeatherNow {
  const speedFromFallback = primary.windMph == null && fallback?.windMph != null;
  const next: WeatherNow = {
    ...primary,
    windMph: primary.windMph ?? fallback?.windMph ?? null,
    windGustMph: speedFromFallback ? (fallback?.windGustMph ?? null) : primary.windGustMph,
    windDirDeg: primary.windDirDeg ?? fallback?.windDirDeg ?? null,
    windCardinal: primary.windCardinal ?? fallback?.windCardinal ?? null,
  };
  if (next.windDirDeg != null && Number.isFinite(next.windDirDeg) && !next.windCardinal) {
    next.windCardinal = cardinalFromDeg(next.windDirDeg);
  }
  if ((next.windDirDeg == null || !Number.isFinite(next.windDirDeg)) && next.windCardinal) {
    next.windDirDeg = degreesFromCardinal(next.windCardinal);
  }
  if (next.windDirDeg != null && !Number.isFinite(next.windDirDeg)) next.windDirDeg = null;
  return next;
}

export function openMeteoAt(
  om: Awaited<ReturnType<typeof fetchOpenMeteo>>,
  at: Date,
): WeatherNow {
  const target = at.getTime();
  let best = 0;
  let bestDelta = Infinity;
  om.hourly.time.forEach((t, i) => {
    const delta = Math.abs(parseUtcStamp(t).getTime() - target);
    if (delta < bestDelta) {
      best = i;
      bestDelta = delta;
    }
  });
  const useHour = bestDelta < 18 * 3600000;
  const hourlyWind = useHour ? atIndex(om.hourly.wind_speed_10m, best) : null;
  const currentWind = finite(om.current.wind_speed_10m);
  const windFromHour = hourlyWind != null;
  const precipChance = useHour ? (om.hourly.precipitation_probability[best] ?? null) : null;
  const precipIn = useHour ? (om.hourly.precipitation[best] ?? null) : (om.current.precipitation ?? null);
  const code = useHour ? om.hourly.weather_code[best] : om.current.weather_code;
  const hourlyP = om.hourly.pressure_msl;
  const pressureMb = useHour ? (hourlyP?.[best] ?? om.current.pressure_msl) : om.current.pressure_msl;
  const earlier = useHour && hourlyP && best >= 3 ? hourlyP[best - 3] : null;
  const hourlyDir = windFromHour ? atIndex(om.hourly.wind_direction_10m, best) : null;
  return fillWind({
    airF: useHour ? finite(om.hourly.temperature_2m[best]) ?? finite(om.current.temperature_2m) : finite(om.current.temperature_2m),
    windMph: hourlyWind ?? currentWind,
    windGustMph: windFromHour
      ? atIndex(om.hourly.wind_gusts_10m, best) ?? finite(om.current.wind_gusts_10m)
      : finite(om.current.wind_gusts_10m),
    windDirDeg: hourlyDir ?? finite(om.current.wind_direction_10m),
    windCardinal: cardinalFromDeg(hourlyDir ?? finite(om.current.wind_direction_10m)),
    pressureMb: pressureMb ?? null,
    pressureTrendMb:
      pressureMb != null && earlier != null ? Number((pressureMb - earlier).toFixed(1)) : null,
    pressureSource: pressureMb != null ? "open-meteo" : null,
    pressureCite: pressureMb != null ? "Open-Meteo modeled" : null,
    precipChance,
    precipIn,
    sky: skyPhraseFromWmo(code),
    wx: coerceSky(skyFromWmo(code), precipChance),
    source: "open-meteo",
    fetchedAt: new Date().toISOString(),
  }, null);
}

async function weatherFor(area: Area, at: Date, today: boolean): Promise<WeatherNow> {
  const modeledOcean = usesModeledOcean(area);

  if (today && area.noaaStation) {
    const [noaaWind, nws, om] = await Promise.allSettled([
      fetchLatest(area.noaaStation, "wind"),
      fetchNwsForecast(area.lat, area.lon),
      fetchOpenMeteo(area.lat, area.lon),
    ]);
    const wind = noaaWind.status === "fulfilled" ? noaaWind.value.reading : null;
    const nwsVal = nws.status === "fulfilled" ? nws.value : null;
    const nwsNow = nwsVal ? nwsWindNow(nwsVal.periods, at) : null;
    const omNow = om.status === "fulfilled" ? openMeteoAt(om.value, at) : null;
    if (wind?.speed != null) {
      return fillWind(mergeSky(
        {
          airF: nwsNow?.airF ?? null,
          windMph: wind.speed,
          windGustMph: wind.gust,
          windDirDeg: wind.dir,
          windCardinal: cardinalFromDeg(wind.dir),
          pressureMb: null,
          pressureTrendMb: null,
          pressureSource: null,
          pressureCite: null,
          precipChance: nwsNow?.precipChance ?? null,
          precipIn: null,
          sky: nwsNow?.sky ?? null,
          wx: nwsNow?.wx ?? null,
          source: "noaa",
          fetchedAt: new Date().toISOString(),
        },
        omNow,
      ), omNow);
    }
    if (nwsNow) {
      return fillWind(mergeSky(
        {
          airF: nwsNow.airF,
          windMph: nwsNow.windMph,
          windGustMph: null,
          windDirDeg: nwsNow.windDirDeg,
          windCardinal: nwsNow.windCardinal,
          pressureMb: null,
          pressureTrendMb: null,
          pressureSource: null,
          pressureCite: null,
          precipChance: nwsNow.precipChance,
          precipIn: null,
          sky: nwsNow.sky,
          wx: nwsNow.wx,
          source: "nws",
          fetchedAt: new Date().toISOString(),
        },
        omNow,
      ), omNow);
    }
    if (omNow) return omNow;
  }

  if (!modeledOcean && area.noaaStation) {
    const [nws, om] = await Promise.allSettled([
      fetchNwsForecast(area.lat, area.lon),
      fetchOpenMeteo(area.lat, area.lon),
    ]);
    const nwsVal = nws.status === "fulfilled" ? nws.value : null;
    const atHour = nwsVal ? nwsWindAt(nwsVal.periods, at) : null;
    const omNow = om.status === "fulfilled" ? openMeteoAt(om.value, at) : null;
    if (atHour?.windMph != null) {
      return fillWind(mergeSky(
        {
          airF: atHour.airF,
          windMph: atHour.windMph,
          windGustMph: null,
          windDirDeg: atHour.windDirDeg,
          windCardinal: atHour.windCardinal,
          pressureMb: null,
          pressureTrendMb: null,
          pressureSource: null,
          pressureCite: null,
          precipChance: atHour.precipChance,
          precipIn: null,
          sky: atHour.sky,
          wx: atHour.wx,
          source: "nws",
          fetchedAt: new Date().toISOString(),
        },
        omNow,
      ), omNow);
    }
    if (omNow) return omNow;
  }

  try {
    const om = await fetchOpenMeteo(area.lat, area.lon);
    return openMeteoAt(om, at);
  } catch {
    return blankWeather(modeledOcean ? "open-meteo" : "nws");
  }
}

function attachPressure(
  weather: WeatherNow,
  opts: {
    buoy: BuoyNow | null;
    air: Awaited<ReturnType<typeof fetchAirPressure>>;
    station: string | null;
  },
): WeatherNow {
  if (opts.air?.mb != null) {
    const gauge = tideGauge(opts.station);
    return {
      ...weather,
      pressureMb: opts.air.mb,
      pressureTrendMb: opts.air.trendMb,
      pressureSource: "noaa",
      pressureCite: gauge ? `NOAA ${gauge.id} · ${gauge.name}` : `NOAA ${opts.station}`,
    };
  }
  if (opts.buoy?.pressureMb != null) {
    return {
      ...weather,
      pressureMb: opts.buoy.pressureMb,
      pressureTrendMb: opts.buoy.pressureTrendMb,
      pressureSource: "ndbc",
      pressureCite: `NDBC ${opts.buoy.id}`,
    };
  }
  return weather;
}

function nwsCovers(area: Area) {
  return theaterUsesNws(area.theater);
}

export async function loadConditions(area: Area, at = new Date()): Promise<Conditions> {
  const today = ymdInZone(at, area.timezone) === ymdInZone(new Date(), area.timezone);
  const tempStation = area.noaaTempStation ?? area.noaaStation;
  const [tides, weatherRaw, wt, river, alerts, buoy, hab, sargassum, salinity, air] = await Promise.all([
    loadTides(area, at, { observe: today }),
    weatherFor(area, at, today),
    today && tempStation
      ? fetchLatest(tempStation, "water_temperature")
      : Promise.resolve({ failed: false, reading: null }),
    fetchUsgsDischarge(area.id).catch(() => null as RiverNow | null),
    nwsCovers(area) ? fetchNwsAlerts(area.lat, area.lon).catch(() => [] as MarineAlert[]) : Promise.resolve([] as MarineAlert[]),
    today ? fetchNdbc(area.id).catch(() => null as BuoyNow | null) : Promise.resolve(null as BuoyNow | null),
    today ? fetchHab(area).catch(() => null as HabNow | null) : Promise.resolve(null as HabNow | null),
    today ? fetchSargassum(area).catch(() => null as SargassumNow | null) : Promise.resolve(null as SargassumNow | null),
    today ? fetchSalinity(area.id).catch(() => null as SalinityNow | null) : Promise.resolve(null as SalinityNow | null),
    today && area.noaaStation
      ? fetchAirPressure(area.noaaStation, at).catch(() => null)
      : Promise.resolve(null),
  ]);
  const weather = attachPressure(weatherRaw, { buoy, air, station: area.noaaStation });
  let waterTempF: number | null = null;
  let waterTempSource: string | null = null;
  const waterTempFailed = Boolean(tempStation && today && wt.failed);
  if (wt.reading?.value != null && tempStation) {
    waterTempF = wt.reading.value;
    waterTempSource = `NOAA ${tempStation}`;
    await rememberLastGoodWaterTemp(tempStation, waterTempF, wt.reading.at.toISOString()).catch(() => undefined);
  }
  return {
    areaId: area.id,
    waterTempF,
    waterTempSource,
    waterTempFailed,
    tides,
    weather,
    moon: moonPhase(at),
    river,
    buoy,
    hab,
    sargassum,
    salinity,
    alerts,
  };
}
