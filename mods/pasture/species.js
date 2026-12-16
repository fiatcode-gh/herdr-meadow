// Which species a new agent's creature is: one picked at random from those no
// agent on the strip has yet, so a few agents rarely look alike and a strip
// does not open with the same species every time. Pure, so
// scripts/species-check.js runs it in Node.

export const SPECIES = [
  "puff", "capling", "noodle", "wisp", "nook", "sprig", "flap",
  "peep", "pinch", "prickle", "wick", "plod", "bristle", "bumble", "cairn",
  "ember", "hoot", "bolt", "ribbit", "lop", "brew", "twinkle", "gill",
  "inky", "flit", "gourd", "bramble", "coil", "glow", "frost", "luna", "ding",
];

/** A species not in `taken`, any of them alike; any species at all once every one is taken. */
export function pickSpecies(taken, random = Math.random) {
  const free = SPECIES.filter((s) => !taken.has(s));
  const from = free.length ? free : SPECIES;
  return from[Math.floor(random() * from.length)];
}

/**
 * Gives each of `addresses` without an entry in `species` (address -> species)
 * a pick, counting the species of every one of `addresses` as taken, including
 * those picked just before it. Entries already there never change. Returns
 * whether it added any.
 */
export function addSpecies(species, addresses, random = Math.random) {
  const taken = new Set(addresses.map((a) => species.get(a)).filter(Boolean));
  let added = false;
  for (const a of addresses) {
    if (species.has(a)) continue;
    const pick = pickSpecies(taken, random);
    species.set(a, pick);
    taken.add(pick);
    added = true;
  }
  return added;
}
