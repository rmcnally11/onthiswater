/**
 * One row per coast. Hub slugs, area ids, letter desks, and /water ids live here.
 * Flags are the old switch defaults, moved unchanged.
 * A row with `public: false` is data only. Omit `public` and the coast stays public.
 */

const KEYS_AREA_IDS = [
  "biscayne",
  "key-largo",
  "islamorada",
  "florida-bay",
  "marathon",
  "key-west",
] as const;

export const THEATERS = [
  {
    id: "texas",
    label: "Texas",
    short: "Texas",
    regionLabel: "TX",
    timezone: "America/Chicago",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "TX",
    speciesSet: "gulf-texas",
    hab: "tpwd",
    sargassum: true,
    sargassumSample: "gulf",
    river: true,
    salinity: true,
    windIsTide: true,
    structureCoast: true,
    tideAnomaly: "wind",
    accessRadiusDeg: 0.55,
    deskPadDeg: 0.35,
    wreckSpecies: ["red-snapper", "mangrove-snapper", "sheepshead", "cobia", "amberjack"],
    legalWarning: null,
    flounderSeason: "texas",
    flounderWarning: "Texas flounder season is closed Nov 1–Dec 14. Catch-and-release only if you hook one.",
    areas: ["sabine", "galveston", "matagorda", "aransas", "corpus", "baffin", "lower-laguna"],
    letterDesks: ["galveston"],
  },
  {
    id: "louisiana",
    label: "Louisiana",
    short: "Louisiana",
    regionLabel: "LA",
    timezone: "America/Chicago",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "LA",
    speciesSet: "gulf-louisiana",
    hab: "nccos",
    sargassum: true,
    sargassumSample: "gulf",
    river: true,
    salinity: true,
    windIsTide: true,
    structureCoast: true,
    tideAnomaly: "wind",
    accessRadiusDeg: 0.28,
    deskPadDeg: 0.22,
    wreckSpecies: ["red-snapper", "mangrove-snapper", "sheepshead", "cobia", "amberjack"],
    legalWarning: null,
    flounderSeason: "louisiana",
    flounderWarning:
      "Louisiana flounder is typically closed Oct 15–Nov 30. Verify LDWF before you keep one.",
    areas: ["venice", "grand-isle", "calcasieu"],
    letterDesks: ["venice"],
  },
  {
    // Public Gulf row. Stations are NOAA CO-OPS, cited on each area: 8737048, 8735180, 8730667.
    // Southern flounder: 14 in total length, 5 a day, closed for November.
    // https://www.outdooralabama.com/flounder
    id: "alabama",
    label: "Alabama",
    short: "Alabama",
    regionLabel: "AL",
    timezone: "America/Chicago",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "AL",
    speciesSet: "gulf-louisiana",
    hab: "none",
    sargassum: true,
    sargassumSample: "gulf",
    river: false,
    salinity: false,
    windIsTide: true,
    structureCoast: true,
    tideAnomaly: "wind",
    accessRadiusDeg: 0.28,
    deskPadDeg: 0.22,
    wreckSpecies: ["red-snapper", "mangrove-snapper", "sheepshead", "cobia", "amberjack"],
    legalWarning: null,
    flounderSeason: "alabama",
    flounderWarning:
      "Alabama flounder is closed for the month of November. Catch-and-release only if you hook one. Verify ADCNR.",
    areas: ["mobile-bay", "dauphin-island", "perdido"],
    letterDesks: ["mobile-bay"],
  },
  {
    id: "florida",
    label: "Florida",
    short: "Florida",
    regionLabel: "FL",
    timezone: "America/New_York",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "FL",
    speciesSet: "florida",
    hab: "fwc",
    sargassum: true,
    sargassumSample: "florida",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: false,
    tideAnomaly: "gauge",
    accessRadiusDeg: 0.28,
    deskPadDeg: 0.22,
    wreckSpecies: ["permit", "tarpon", "hogfish", "yellowtail-snapper", "mutton-snapper", "black-grouper"],
    legalWarning: null,
    flounderSeason: null,
    flounderWarning: null,
    areas: ["biscayne", "key-largo", "islamorada", "florida-bay", "marathon", "key-west", "boca-grande", "jupiter"],
    letterDesks: ["islamorada"],
  },
  {
    id: "bahamas",
    label: "Bahamas",
    short: "Bahamas",
    regionLabel: "Bahamas",
    timezone: "America/Nassau",
    tide: "modeled",
    weather: "open-meteo",
    layers: "none",
    gnisState: "",
    speciesSet: "bahamas",
    hab: "none",
    sargassum: true,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: false,
    tideAnomaly: "model",
    accessRadiusDeg: 0.9,
    deskPadDeg: 0.35,
    wreckSpecies: ["hogfish", "yellowtail-snapper", "mutton-snapper", "black-grouper"],
    legalWarning: null,
    flounderSeason: null,
    flounderWarning: null,
    areas: ["andros", "abaco", "grand-bahama", "eleuthera"],
    letterDesks: ["andros"],
  },
  {
    id: "mexico",
    label: "Mexico",
    short: "Mexico",
    regionLabel: "Mexico",
    timezone: "America/Cancun",
    tide: "modeled",
    weather: "open-meteo",
    layers: "none",
    gnisState: "",
    speciesSet: "mexico",
    hab: "none",
    sargassum: true,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: false,
    tideAnomaly: "model",
    accessRadiusDeg: 0.4,
    deskPadDeg: 0.35,
    wreckSpecies: ["hogfish", "yellowtail-snapper", "mutton-snapper", "black-grouper"],
    legalWarning:
      "Mexico requires a CONAPESCA license. Sian Ka’an, Contoy, and Espíritu Santo are park or biosphere water — verify before you fish.",
    flounderSeason: null,
    flounderWarning: null,
    areas: ["ascension", "isla-mujeres", "east-cape", "la-paz"],
    letterDesks: ["ascension"],
  },
  {
    id: "puerto-rico",
    label: "Puerto Rico",
    short: "P. Rico",
    regionLabel: "Puerto Rico",
    timezone: "America/Puerto_Rico",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "PR",
    speciesSet: "puerto-rico",
    hab: "none",
    sargassum: true,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: false,
    tideAnomaly: "gauge",
    accessRadiusDeg: 0.4,
    deskPadDeg: 0.35,
    wreckSpecies: ["hogfish", "yellowtail-snapper", "mutton-snapper", "black-grouper"],
    legalWarning:
      "Puerto Rico is DNER water, not FWC. Marine reserves (including Mosquito Bay) are not a freelance wade. Verify before you keep a fish.",
    flounderSeason: null,
    flounderWarning: null,
    areas: ["san-juan", "vieques", "parguera"],
    letterDesks: ["san-juan"],
  },
  {
    id: "seychelles",
    label: "Seychelles",
    short: "Seychelles",
    regionLabel: "Seychelles",
    timezone: "Indian/Mahe",
    tide: "modeled",
    weather: "open-meteo",
    layers: "none",
    gnisState: "",
    speciesSet: "seychelles",
    hab: "none",
    sargassum: false,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: false,
    tideAnomaly: "model",
    accessRadiusDeg: 0.4,
    deskPadDeg: 0.35,
    wreckSpecies: ["gt", "tuna"],
    legalWarning:
      "Seychelles requires an SFA license. Outer atolls are lodge water. Ste Anne and other parks are marked — verify before you fish.",
    flounderSeason: null,
    flounderWarning: null,
    areas: ["alphonse", "farquhar", "mahe"],
    letterDesks: ["alphonse"],
  },
  {
    id: "north-carolina",
    label: "North Carolina",
    short: "N. Carolina",
    regionLabel: "NC",
    timezone: "America/New_York",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "NC",
    speciesSet: "carolina",
    hab: "none",
    sargassum: true,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: true,
    tideAnomaly: "gauge",
    accessRadiusDeg: 0.35,
    deskPadDeg: 0.35,
    wreckSpecies: ["red-snapper", "mangrove-snapper", "cobia", "amberjack", "king-mackerel"],
    legalWarning: "North Carolina is NCDMF water. Flounder seasons move. Verify before you keep a flatfish.",
    flounderSeason: null,
    flounderWarning: null,
    areas: ["hatteras", "morehead-city", "wilmington"],
    letterDesks: ["hatteras", "morehead-city", "wilmington"],
  },
  {
    id: "south-carolina",
    label: "South Carolina",
    short: "S. Carolina",
    regionLabel: "SC",
    timezone: "America/New_York",
    tide: "noaa",
    weather: "nws",
    layers: "us-gnis-enc",
    gnisState: "SC",
    speciesSet: "carolina",
    hab: "none",
    sargassum: true,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: true,
    tideAnomaly: "gauge",
    accessRadiusDeg: 0.35,
    deskPadDeg: 0.35,
    wreckSpecies: ["red-snapper", "mangrove-snapper", "cobia", "amberjack", "king-mackerel"],
    legalWarning: "South Carolina is SCDNR water. Verify bag and season the morning you keep a fish.",
    flounderSeason: null,
    flounderWarning: null,
    areas: ["charleston", "hilton-head", "myrtle-beach"],
    letterDesks: ["charleston", "hilton-head", "myrtle-beach"],
  },
  {
    id: "azores",
    label: "Azores",
    short: "Azores",
    regionLabel: "Azores",
    timezone: "Atlantic/Azores",
    tide: "modeled",
    weather: "open-meteo",
    layers: "none",
    gnisState: "",
    speciesSet: "azores",
    hab: "none",
    sargassum: true,
    sargassumSample: "default",
    river: false,
    salinity: false,
    windIsTide: false,
    structureCoast: false,
    tideAnomaly: "model",
    accessRadiusDeg: 0.4,
    deskPadDeg: 0.35,
    wreckSpecies: ["tuna", "mahi", "blue-marlin"],
    legalWarning:
      "Azores recreational fishing follows regional rules. Blue marlin is catch-and-release culture on this water. There is no NOAA tide.",
    flounderSeason: null,
    flounderWarning: null,
    areas: ["horta", "sao-miguel"],
    letterDesks: ["horta", "sao-miguel"],
  },
] as const;

export type TheaterId = (typeof THEATERS)[number]["id"];
export type TheaterRow = (typeof THEATERS)[number];

const THEATER_BY_ID = Object.fromEntries(THEATERS.map((row) => [row.id, row])) as {
  [K in TheaterId]: Extract<TheaterRow, { id: K }>;
};

export function theaterById<T extends TheaterId>(id: T): Extract<TheaterRow, { id: T }> {
  return THEATER_BY_ID[id];
}

type HiddenTheaterId = {
  [K in TheaterId]: (typeof THEATER_BY_ID)[K] extends { public: false } ? K : never;
}[TheaterId];

/** Coasts that omit `public: false`. Public lists, mail, and the sitemap use this. */
export type PublicTheaterId = Exclude<TheaterId, HiddenTheaterId>;

function rowIsPublic(row: TheaterRow): boolean {
  return !("public" in row) || row.public !== false;
}

export function theaterIsPublic(id: string): id is PublicTheaterId {
  const row = THEATERS.find((candidate) => candidate.id === id);
  return row != null && rowIsPublic(row);
}

const PUBLIC_THEATERS = THEATERS.filter(rowIsPublic);

export const THEATER_META = PUBLIC_THEATERS;
export const THEATER_IDS = PUBLIC_THEATERS.map((t) => t.id);

export function theaterLabel(theater: TheaterId) {
  return theaterById(theater).label;
}

export function theaterUsesNws(theater: TheaterId) {
  return theaterById(theater).weather === "nws";
}

export function theaterUsesModeledTide(theater: TheaterId) {
  return theaterById(theater).tide === "modeled";
}

/** Charted-wreck species. An unknown coast is not GT water. */
export function wreckSpeciesFor(id: string): readonly string[] {
  const row = THEATERS.find((t) => t.id === id);
  return row ? row.wreckSpecies : [];
}

/** Empty or missing wreck config reads as no species, including no GT. */
export function wreckSpeciesFrom(row: { wreckSpecies?: readonly string[] } | null | undefined): readonly string[] {
  const listed = row?.wreckSpecies;
  if (!listed || listed.length === 0) return [];
  return listed;
}

export function coastWindIsTide(id: string) {
  return THEATERS.find((t) => t.id === id)?.windIsTide === true;
}

export function coastHasRiver(id: string) {
  return THEATERS.find((t) => t.id === id)?.river === true;
}

export function coastHasSalinity(id: string) {
  return THEATERS.find((t) => t.id === id)?.salinity === true;
}

/** Keys is a Florida filter, not an eleventh coast. Order matches the coast hubs. */
export const HUBS = [
  { slug: "texas", theater: "texas" },
  { slug: "louisiana", theater: "louisiana" },
  { slug: "alabama", theater: "alabama" },
  { slug: "florida", theater: "florida" },
  { slug: "keys", theater: "florida", areas: KEYS_AREA_IDS },
  { slug: "bahamas", theater: "bahamas" },
  { slug: "mexico", theater: "mexico" },
  { slug: "puerto-rico", theater: "puerto-rico" },
  { slug: "seychelles", theater: "seychelles" },
  { slug: "north-carolina", theater: "north-carolina" },
  { slug: "south-carolina", theater: "south-carolina" },
  { slug: "azores", theater: "azores" },
] as const;

export function isKeysFlorida(areaId: string) {
  return (KEYS_AREA_IDS as readonly string[]).includes(areaId);
}

export function registeredHubAreaIds(slug: string): readonly string[] {
  const hub = HUBS.find((row) => row.slug === slug);
  if (!hub) return [];
  if ("areas" in hub) return hub.areas;
  return theaterById(hub.theater).areas;
}

/** Public area ids in morning order. Hidden coasts stay off this list. */
export const REGISTERED_AREA_IDS = PUBLIC_THEATERS.flatMap((row) => [...row.areas]);

/** Public letter desks in Saturday-letter order. Each id is the /water/<id> page. */
export const LETTER_DESK_IDS = PUBLIC_THEATERS.flatMap((row) => [...row.letterDesks]);
export const WATER_IDS = LETTER_DESK_IDS;
