// Checks how a new agent's pasture creature gets its species
// (`mods/pasture/species.js`): picked at random from the species no agent on the
// strip has (agents given one earlier in the same pass count as taken), from all
// species once every one is taken, and never tied to the agent's address; a
// species already given is kept. Randomness is injected, so every run here is
// the same. Also checks that `SPECIES` there and `SPECIES` in
// `mods/pasture/art-src/sprites.py` (what build.py draws) name the same species
// in the same order.
//
// Run: node scripts/species-check.js   (exit 0 and PASS when every check holds)

import { readFileSync } from "node:fs";
import { SPECIES, pickSpecies, addSpecies } from "../mods/pasture/species.js";

const failures = [];
const expect = (what, got, want) => {
  if (got !== want) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};

/** mulberry32: a small seeded random source, so the draws below repeat exactly. */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const addresses = (n) => Array.from({ length: n }, (_, i) => `t${i + 1}`);

// While a species is free, a pick never repeats one on the strip.
{
  const random = seeded(1);
  let repeats = 0;
  for (let trial = 0; trial < 2000; trial++) {
    const list = addresses(1 + Math.floor(random() * SPECIES.length));
    const saved = new Map();
    for (const a of list) if (random() < 0.4) saved.set(a, pickSpecies(new Set(saved.values()), random));
    addSpecies(saved, list, random);
    if (new Set(list.map((a) => saved.get(a))).size !== list.length) repeats++;
  }
  expect("strips of up to one agent per species with a repeat", repeats, 0);
  for (let trial = 0; trial < 2000; trial++) {
    const taken = new Set(SPECIES.filter(() => random() < 0.6));
    if (taken.size === SPECIES.length) continue;
    const pick = pickSpecies(taken, random);
    if (taken.has(pick)) failures.push(`pick with ${[...taken]} taken: got ${pick}, which is taken`);
  }
}

// With every species taken, a pick is still a species.
{
  const random = seeded(2);
  for (let i = 0; i < 500; i++) {
    const pick = pickSpecies(new Set(SPECIES), random);
    if (!SPECIES.includes(pick)) failures.push(`pick with all taken: got ${JSON.stringify(pick)}, not a species`);
  }
  const list = addresses(SPECIES.length + 5);
  const species = new Map();
  addSpecies(species, list, random);
  expect("first agents, one per species, all different", new Set(list.slice(0, SPECIES.length).map((a) => species.get(a))).size, SPECIES.length);
  expect("every agent on a crowded strip has a species", list.every((a) => SPECIES.includes(species.get(a))), true);
}

// With no other agents, the first one gets any species, evenly, whatever its address.
{
  const random = seeded(3);
  const counts = new Map(SPECIES.map((s) => [s, 0]));
  const draws = 700 * SPECIES.length;
  for (let i = 0; i < draws; i++) {
    const species = new Map();
    addSpecies(species, ["t1"], random);
    counts.set(species.get("t1"), counts.get(species.get("t1")) + 1);
  }
  expect("species seen first for t1", [...counts.values()].filter((n) => n > 0).length, SPECIES.length);
  for (const [s, n] of counts) if (n < 600 || n > 800) failures.push(`${s} first ${n} of ${draws} times, want about 700`);
}

// A pick follows the random source, so a fixed source picks the same each time.
{
  expect("lowest draw, none taken", pickSpecies(new Set(), () => 0), SPECIES[0]);
  expect("highest draw, none taken", pickSpecies(new Set(), () => 0.999999), SPECIES[SPECIES.length - 1]);
  expect("lowest draw, first taken", pickSpecies(new Set([SPECIES[0]]), () => 0), SPECIES[1]);
  expect("highest draw, last taken", pickSpecies(new Set([SPECIES[SPECIES.length - 1]]), () => 0.999999), SPECIES[SPECIES.length - 2]);
  const run = (seed) => {
    const species = new Map();
    addSpecies(species, addresses(5), seeded(seed));
    return JSON.stringify([...species]);
  };
  expect("same seed, same species", run(4), run(4));
}

// A species already given is kept; only agents without one get one.
{
  const species = new Map([["t1", SPECIES[0]], ["t2", SPECIES[1]]]);
  expect("adds for a new agent", addSpecies(species, ["t1", "t2", "t3"], () => 0), true);
  expect("t1 keeps its species", species.get("t1"), SPECIES[0]);
  expect("t2 keeps its species", species.get("t2"), SPECIES[1]);
  expect("t3 gets the first free species", species.get("t3"), SPECIES[2]);
  const before = JSON.stringify([...species]);
  expect("adds nothing when every agent has one", addSpecies(species, ["t1", "t2", "t3"], () => 0.5), false);
  expect("nothing changes when every agent has one", JSON.stringify([...species]), before);
  const gone = new Map([["t9", SPECIES[3]]]);
  addSpecies(gone, ["t1"], () => 0.5);
  expect("an agent no longer on the strip keeps its species", gone.get("t9"), SPECIES[3]);
}

// The pick and the art list the same species, in the same order.
{
  const sprites = readFileSync(new URL("../mods/pasture/art-src/sprites.py", import.meta.url), "utf8");
  const block = /^SPECIES = \{[^\n]*\n([\s\S]*?)^\}/m.exec(sprites);
  const art = block ? [...block[1].matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]) : [];
  expect("species in species.js against sprites.py", SPECIES.join(" "), art.join(" "));
}

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");
