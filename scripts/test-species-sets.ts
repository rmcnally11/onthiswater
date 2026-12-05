import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SPECIES, speciesMembership } from "@/lib/data/species";
import { theatersForSets, theatersInSet } from "@/lib/data/species-sets";

const fixture = JSON.parse(
  readFileSync(new URL("./fixtures/region-surface.json", import.meta.url), "utf8"),
) as { species: Array<{ id: string; role: string; theaters: string[] }> };

assert.deepEqual(theatersInSet("carolina"), ["north-carolina", "south-carolina"]);
assert.deepEqual(theatersInSet("seychelles"), ["seychelles"]);
assert.deepEqual(theatersInSet("mexico"), ["mexico"]);

for (const species of SPECIES) {
  const membership = speciesMembership(species.id);
  const resolved = theatersForSets(membership.sets, membership.order);
  const members = theatersForSets(membership.sets);
  assert.deepEqual(species.theaters, resolved, species.id);
  assert.equal(resolved.length, members.length, species.id);
  for (const id of members) {
    assert.equal(resolved.includes(id), true, `${species.id} dropped ${id}`);
  }
  if (membership.sets.includes("carolina")) {
    assert.equal(species.theaters.includes("north-carolina"), true, species.id);
    assert.equal(species.theaters.includes("south-carolina"), true, species.id);
  }
  if (species.id === "gt") {
    assert.deepEqual(membership.sets, ["seychelles"]);
    assert.deepEqual(species.theaters, ["seychelles"]);
  }
  if (species.id === "roosterfish") {
    assert.deepEqual(membership.sets, ["mexico"]);
    assert.equal(species.theaters.includes("texas"), false);
    assert.equal(species.theaters.includes("louisiana"), false);
  }
  if (species.id === "jacks") assert.equal(species.role, "incidental");
  if (species.role === "primary" || species.role === "pacific") {
    assert.equal(species.id === "jacks", false);
  }
}

assert.deepEqual(
  SPECIES.map((species) => ({ id: species.id, role: species.role, theaters: [...species.theaters] })),
  fixture.species,
);

console.log(`ok species sets ${SPECIES.length}`);
