import { THEATERS, theaterIsPublic, type TheaterId } from "@/lib/data/theaters";

/** A coast's `speciesSet`. Carolina is shared by North Carolina and South Carolina. */
export const SPECIES_SET_IDS = [
  "gulf-texas",
  "gulf-louisiana",
  "florida",
  "bahamas",
  "mexico",
  "puerto-rico",
  "seychelles",
  "carolina",
  "azores",
] as const;

export type SpeciesSetId = (typeof SPECIES_SET_IDS)[number];

/** Published coast list for a set. Hidden rows share the set in the engine and stay off this list. */
export function theatersInSet(set: SpeciesSetId): TheaterId[] {
  return THEATERS.filter((row) => row.speciesSet === set && theaterIsPublic(row.id)).map((row) => row.id);
}

/** Coasts in `order` when given, otherwise registry order. A missing order entry drops that coast. */
export function theatersForSets(
  sets: readonly SpeciesSetId[],
  order?: readonly TheaterId[],
): TheaterId[] {
  const members = new Set<TheaterId>();
  for (const set of sets) {
    for (const id of theatersInSet(set)) members.add(id);
  }
  const sequence = order ?? THEATERS.map((row) => row.id);
  return sequence.filter((id) => members.has(id));
}
