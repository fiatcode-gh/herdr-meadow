# Pasture: livelier creatures

Working creatures used to pace their whole lane at one speed set by the lane
width, so two agents' creatures mirrored each other, and a creature hopped
only once, when its agent turned done. Now each walker paces its own way,
skips now and then, done and needs-you creatures keep hopping, neighbours
greet a newcomer and cheer a finisher, and no two creatures are ever in the
air at once. Code: `mods/pasture/{walk,hops,hash}.js` and `main.js`; proof:
`node scripts/pasture-check.js`.

## Decisions

- **One native `left` loop per walker.** Its period comes from a ladder of
  rungs 10% apart, and the creatures on the strip hold distinct rungs. A loop
  has no phase setting and every loop runs on one shared clock, so two equal
  periods stay locked together forever; distinct rungs are the only way to
  rule out mirroring by construction. Rungs are sticky: a creature keeps its
  rung while it is free, so swaps behind the `+N` chip do not change a walk in
  place. Distinct rungs hold for up to 12 creatures.
- **Speed bound is today's peak, 42 px/s.** Herdr's `ease-in-out` is cubic, so
  an eased swing peaks at 3x its average; averages stay at 9-14 px/s.
- **All hops on one shared 60 s cycle** of 20 rounds x 5 slots x 15 frames x
  40 ms, played by a native `frames` spacer under the body. One creature per
  slot, with ground time around each slot, gives "never two in the air" by
  construction. Slots 0-3 of each round hold repeated hops (needs you 12 a
  minute, done 6, walkers 5-8 skips); slot 4 is kept for greetings and cheers.
  Too many hoppers: every count steps down together.
- **Greetings and cheers** are one-offs placed in the next free kept slot by a
  hidden round probe (a `frames` element whose size report says which round
  the clock is in). A one-off takes off within 30 s or is dropped; a placed
  one is dropped once it has surely played (30 s + one round), so a stopped
  probe can never replay it a cycle late.
- **Only the body hops (8 px; skips 4 px).** Bubbles sit at the strip's top
  edge and would be clipped.

## Rejected

- **Two overlapping swings per creature** (a long and a short `left` loop on
  nested elements). It looked lively in the model, but live it jittered: Herdr
  snaps each element to whole screen pixels on its own, so when the swings
  move in opposite directions the sum steps forward and back a pixel several
  times a second. Measured with burst `herdr-app shot` captures.
- **Linear easing** to meet a lower peak speed: speed jumps instantly and
  turns become hard reversals.

## Traps

- Loop position is `from + (to - from) * ease(tri(clock mod period / period))`
  on one shared clock; `frames` shows entry `floor(clock / ms) mod len` on the
  same clock (Herdr 0.1.21, read from the binary). A Herdr update could
  change either; `scripts/pasture-check.js` models them.
- Never make a sideways position the sum of two moving nested elements.
- FNV-1a gives addresses that differ only in their last character (`t6`,
  `t7`) alike middle bits; salt at the end, not the front.
- `install.sh` copies only tracked files: `git add` a new module before
  installing, or the installed `main.js` cannot import it.

## Open

- Not checked live yet: cheers, the needs-you hop, greetings (also at UI zoom
  1.25), no greetings after a Herdr restart, no jump on start/stop, sliding on
  resize.
- A status change can cut another creature's hop short (about 5% of changes).
- Each render sends a 1500-entry frame list per hopping creature; cost not
  measured.
