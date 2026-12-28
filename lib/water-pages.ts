import { DESKS } from "@/lib/desks";

type DeskId = (typeof DESKS)[number]["areaId"];

/** Texas bay /water landings that are not Saturday-letter desks. */
export const TEXAS_BAY_WATER_IDS = [
  "sabine",
  "matagorda",
  "aransas",
  "corpus",
  "baffin",
  "lower-laguna",
] as const;

export type TexasBayWaterId = (typeof TEXAS_BAY_WATER_IDS)[number];

/** Non-desk /water landings with existing NOAA stations and fragmented /?area= demand. */
export const HIGH_DEMAND_WATER_IDS = ["grand-isle", "marathon", "key-west", "biscayne"] as const;

export type HighDemandWaterId = (typeof HIGH_DEMAND_WATER_IDS)[number];

type WaterPageId = DeskId | TexasBayWaterId | HighDemandWaterId;

export type WaterPage = {
  id: WaterPageId;
  path: string;
  waterName: string;
  title: string;
  description: string;
  h1: string;
  kicker: string;
  explainer: string;
  /** Skip the layout suffix. Letter-water titles already end with the brand. */
  absoluteTitle?: boolean;
};

type WaterCopy = Omit<WaterPage, "id" | "path">;

/** Hand-written search copy. One entry per letter desk. Titles omit the layout suffix. */
const WATER_COPY: Record<DeskId, WaterCopy> = {
  galveston: {
    waterName: "Galveston Bay",
    title: "Galveston Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Galveston Bay. The wind often moves more water than the tide table. Go or wait is the morning read.",
    h1: "This morning on Galveston Bay.",
    kicker: "Wind is the tide",
    explainer:
      "Galveston Bay is a broad estuary. The wind often moves more water than the tide table. This page reads the live tide and that wind, and the morning is go or wait.",
  },
  venice: {
    waterName: "Venice",
    title: "Venice Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on the Venice birdfoot. Wind and the river move more water than the printed tide. Go or wait is the morning read.",
    h1: "This morning on the Venice birdfoot.",
    kicker: "River is the tide",
    explainer:
      "Venice sits on the Mississippi birdfoot. Wind and the river move more water than the printed tide. This page reads that tide and the wind, and the morning is go or wait.",
  },
  "mobile-bay": {
    waterName: "Mobile Bay",
    title: "Mobile Bay Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide, wind, and live water temp on Mobile Bay. Wind often moves more water than the tide table. Alabama water, not Venice or Pensacola. Go or wait.",
    h1: "This morning on Mobile Bay.",
    kicker: "Wind moves the bay",
    explainer:
      "Mobile Bay is a broad estuary off the Mobile-Tensaw delta. The wind often moves more water than the tide table. This page reads the live NOAA tide and that wind. Dauphin Island and Perdido Pass are their own water. Go or wait stays on this bay.",
  },
  islamorada: {
    waterName: "Islamorada",
    title: "Islamorada Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Islamorada, on Matecumbe, where the windows are short. This page reads the tide and the wind. Go or wait is the morning read.",
    h1: "This morning on Islamorada.",
    kicker: "Short windows",
    explainer:
      "Islamorada, on Matecumbe, has short windows. This page reads the tide and the wind on this water. Go or wait stays here.",
  },
  andros: {
    waterName: "Andros",
    title: "Andros Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Andros. There is no NOAA gauge, so the tide is a modeled clock. Go or wait is the morning read.",
    h1: "This morning on Andros.",
    kicker: "A modeled tide",
    explainer:
      "Andros has no NOAA gauge, so the tide on this page is a modeled clock. Wind is the other half of the read. Go or wait comes from those two.",
  },
  ascension: {
    waterName: "Ascension Bay",
    title: "Ascension Bay Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Ascension Bay. The tide is a modeled Caribbean clock, with no NOAA gauge. Go or wait is the morning read.",
    h1: "This morning on Ascension Bay.",
    kicker: "A modeled tide",
    explainer:
      "Ascension Bay has no NOAA gauge. The tide is a modeled Caribbean clock, and the wind is the rest of the read. Go or wait comes from those two.",
  },
  "san-juan": {
    waterName: "San Juan",
    title: "San Juan Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on San Juan and Condado. This page reads the NOAA tide through the harbor. Go or wait is the morning read.",
    h1: "This morning on San Juan.",
    kicker: "Harbor tide",
    explainer:
      "The tide at San Juan runs through the harbor and Condado. This page reads the NOAA tide and the wind. Go or wait is that read.",
  },
  alphonse: {
    waterName: "Alphonse",
    title: "Alphonse Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Alphonse and St François. There is no NOAA gauge, so the tide is a modeled Indian Ocean clock. Go or wait is the morning read.",
    h1: "This morning on Alphonse.",
    kicker: "A modeled tide",
    explainer:
      "Alphonse and St François have no NOAA gauge. The tide is a modeled Indian Ocean clock, and the wind on the atoll is the rest of the read. Go or wait comes from those two.",
  },
  hatteras: {
    waterName: "Hatteras",
    title: "Hatteras Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Hatteras and Oregon Inlet. This page reads the NOAA tide and the wind. Go or wait is the morning read.",
    h1: "This morning on Hatteras.",
    kicker: "Inlet and wind",
    explainer:
      "At Hatteras and Oregon Inlet, the wind moves more water than a marsh table. This page reads the NOAA tide and that wind. Go or wait follows the pair.",
  },
  "morehead-city": {
    waterName: "Morehead City",
    title: "Morehead City Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide, wind, and live water temp at Morehead City and Beaufort Inlet. This page reads the NOAA tide and the wind. Go or wait is the morning read.",
    h1: "This morning on Morehead City.",
    kicker: "Inlet and wind",
    explainer:
      "Morehead City watches the tide through Beaufort Inlet and the wind outside. This page reads both. Go or wait is the morning on this water.",
  },
  wilmington: {
    waterName: "Wilmington",
    title: "Wilmington Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide, wind, and live water temp at Wilmington and Wrightsville, on the Cape Fear. This page reads the NOAA tide. Go or wait is the morning read.",
    h1: "This morning on Wilmington.",
    kicker: "Cape Fear tide",
    explainer:
      "Wilmington and Wrightsville sit on the Cape Fear. This page reads the NOAA tide and the wind over that water. Go or wait is the pair.",
  },
  charleston: {
    waterName: "Charleston",
    title: "Charleston Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide, wind, and live water temp on Charleston harbor. The creeks want a moving tide. Go or wait is the morning read.",
    h1: "This morning on Charleston.",
    kicker: "A moving tide",
    explainer:
      "Charleston has a harbor tide, and the creeks want it moving. This page reads the NOAA tide and the wind. Go or wait is about that water.",
  },
  "hilton-head": {
    waterName: "Hilton Head",
    title: "Hilton Head Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide, wind, and live water temp on Hilton Head and Port Royal Sound. This page reads that large tide and the wind. Go or wait is the morning read.",
    h1: "This morning on Hilton Head.",
    kicker: "A large tide",
    explainer:
      "Hilton Head looks over Port Royal Sound, where the tide range is large. This page reads that tide and the wind. The morning is go or wait.",
  },
  "myrtle-beach": {
    waterName: "Myrtle Beach",
    title: "Myrtle Beach Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Myrtle Beach and the Grand Strand. Inlet and river tide meet the beach wind. Go or wait is the morning read.",
    h1: "This morning on Myrtle Beach.",
    kicker: "Inlet and wind",
    explainer:
      "Myrtle Beach and the Grand Strand mix a beach wind with inlet and river tide. This page reads both. Go or wait stays on this water.",
  },
  horta: {
    waterName: "Horta",
    title: "Horta Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on Horta, Faial. There is no NOAA gauge, so the tide is a modeled Atlantic clock. Go or wait is the morning read.",
    h1: "This morning on Horta.",
    kicker: "A modeled tide",
    explainer:
      "Horta, on Faial, has no NOAA gauge. The tide is a modeled Atlantic clock, and the wind is the open-water read. Go or wait comes from those two.",
  },
  "sao-miguel": {
    waterName: "São Miguel",
    title: "São Miguel Fishing Report & Conditions | On This Water",
    absoluteTitle: true,
    description:
      "Live tide and wind on São Miguel, at Ponta Delgada. The tide is modeled. Go or wait is this island's morning read.",
    h1: "This morning on São Miguel.",
    kicker: "A modeled tide",
    explainer:
      "São Miguel, at Ponta Delgada, has no NOAA gauge. The tide is modeled, and the wind on this island is its own read. Go or wait stays here.",
  },
};

/** Search copy for the six Texas bay landings. Titles stay under 60 characters. */
const TEXAS_BAY_COPY: Record<TexasBayWaterId, WaterCopy> = {
  sabine: {
    waterName: "Sabine Lake",
    title: "Sabine Lake fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Sabine Lake, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Sabine Lake.",
    kicker: "River and wind",
    explainer:
      "Sabine Lake is a brackish border estuary. River water and the wind both move this lake. This page reads the live tide and that wind, and the morning is go or wait.",
  },
  matagorda: {
    waterName: "Matagorda Bay",
    title: "Matagorda Bay fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Matagorda Bay, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Matagorda Bay.",
    kicker: "Wind on a long bay",
    explainer:
      "Matagorda Bay is a long Texas estuary. The wind often moves more water than the tide table. This page reads the live tide and that wind, and the morning is go or wait.",
  },
  aransas: {
    waterName: "Aransas / Copano / Redfish",
    title: "Aransas Bay fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Aransas / Copano / Redfish, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Aransas, Copano, and Redfish.",
    kicker: "A small tide",
    explainer:
      "This mid-coast water has a small tide. The wind and that tide are the morning read. This page reads both, and the morning is go or wait.",
  },
  corpus: {
    waterName: "Corpus Christi Bay",
    title: "Corpus Christi Bay fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Corpus Christi Bay, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Corpus Christi Bay.",
    kicker: "Pass and bay",
    explainer:
      "Corpus Christi Bay mixes bay water with pass current. This page reads the live tide and the wind. Go or wait is the morning read.",
  },
  baffin: {
    waterName: "Upper Laguna / Baffin",
    title: "Baffin Bay fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Upper Laguna / Baffin, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Upper Laguna and Baffin.",
    kicker: "Skinny water",
    explainer:
      "Upper Laguna and Baffin are shallow, and the tide range is small. This page reads that tide and the wind. Go or wait is the morning read.",
  },
  "lower-laguna": {
    waterName: "Lower Laguna Madre",
    title: "Lower Laguna Madre fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Lower Laguna Madre, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Lower Laguna Madre.",
    kicker: "Clear and shallow",
    explainer:
      "Lower Laguna Madre is shallow water with a modest tide. This page reads the live tide and the wind. Go or wait is the morning read.",
  },
};

/** Search copy for Grand Isle, Marathon, Key West, and Biscayne. Titles stay under 60 characters. */
const HIGH_DEMAND_COPY: Record<HighDemandWaterId, WaterCopy> = {
  "grand-isle": {
    waterName: "Grand Isle",
    title: "Grand Isle fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Grand Isle, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Grand Isle.",
    kicker: "Bay and beach",
    explainer:
      "Grand Isle is a Louisiana barrier island. Barataria and Caminada sit on either side of it. This page reads the live NOAA tide and the wind, and the morning is go or wait.",
  },
  marathon: {
    waterName: "Marathon",
    title: "Marathon fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Marathon, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Marathon.",
    kicker: "Middle Keys",
    explainer:
      "Marathon sits in the Middle Keys. This page reads the live NOAA tide at Vaca Key and the wind, and the morning is go or wait.",
  },
  "key-west": {
    waterName: "Key West",
    title: "Key West fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Key West, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Key West.",
    kicker: "Lower Keys",
    explainer:
      "Key West sits in the Lower Keys. This page reads the live NOAA tide at Key West and the wind, and the morning is go or wait.",
  },
  biscayne: {
    waterName: "Biscayne Bay",
    title: "Biscayne Bay fishing report: tide & wind",
    absoluteTitle: true,
    description:
      "Live wind, tide, and go or wait read for Biscayne Bay, updated each morning. This page reads conditions on that water, not a bite.",
    h1: "This morning on Biscayne Bay.",
    kicker: "Miami side",
    explainer:
      "Biscayne Bay sits on the Miami side. This page reads the live NOAA tide at Virginia Key and the wind, and the morning is go or wait.",
  },
};

export const WATER_PAGES: WaterPage[] = [
  ...DESKS.map((desk) => {
    const copy = WATER_COPY[desk.areaId];
    return {
      id: desk.areaId,
      path: `/water/${desk.areaId}`,
      ...copy,
    };
  }),
  ...TEXAS_BAY_WATER_IDS.map((id) => {
    const copy = TEXAS_BAY_COPY[id];
    return {
      id,
      path: `/water/${id}`,
      ...copy,
    };
  }),
  ...HIGH_DEMAND_WATER_IDS.map((id) => {
    const copy = HIGH_DEMAND_COPY[id];
    return {
      id,
      path: `/water/${id}`,
      ...copy,
    };
  }),
];

export function waterPageById(id: string) {
  return WATER_PAGES.find((page) => page.id === id);
}
