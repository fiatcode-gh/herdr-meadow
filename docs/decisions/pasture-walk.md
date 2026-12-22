# Pasture: livelier creatures

Working creatures used to pace their whole lane at one speed set by the lane
width, so two agents' creatures mirrored each other, and a creature hopped
only once, when its agent turned done. Now each walker paces its own way,
skips now and then, done and needs-you creatures keep hopping, neighbours
greet a newcomer and cheer a finisher, and no two creatures are ever in the
air at once. Working creatures used to pace only their own slot, so they
never met; now they roam the whole strip right of the needs-you line and
pass each other. The creature of the pane you are in has a small accent
pointer above its head and draws on top. Code: `mods/pasture/{walk,hops,hash}.js`
and `main.js`; proof: `node scripts/pasture-check.js`.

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
  A creature on a long wait keeps its slots and plays none (`pasture-long-wait.md`).
  Too many hoppers: every count steps down together.
- **Greetings and cheers** are one-offs placed in the next free kept slot by a
  hidden round probe (a `frames` element whose size report says which round
  the clock is in). A one-off takes off within 30 s or is dropped; a placed
  one is dropped once it has surely played (30 s + one round), so a stopped
  probe can never replay it a cycle late.
- **Only the body hops (8 px; skips 4 px)**, with the focus pointer above
  it. Bubbles and `z`s stay put at the top of the creature's box, by the
  head.
- **Roam range**: from the home slots' start to the usable right end (left
  of the `+N` chip when it shows) less one box (`roamRange`). Each walker
  keeps the shape rule on that range: a hashed share of at least half, a
  hashed place and way round, its own rung. So walkers spread out. A range
  under 4 px means no walk. Periods are rounded up to even ms (see Traps).
- **Own spot**: a fixed hashed place in the creature's home slot
  (`ownSpot`). A creature that is not working stands, sits or sleeps there.
  Resting spots are no longer saved; a stored `rests` value is removed at
  start.
- **Step-on meets the loop.** The walk's phase is read once from two hidden
  probes: a linear `width` loop 16000 px wide (`PHASE_W`) and a two-entry
  `frames` text, `period / 2` ms per entry. Then the creature walks, at most
  28 px/s (`JOIN_SPEED`) and at least 200 ms (`JOIN_MIN_MS`), to where its
  loop will be when it gets there (`meet`), and the loop takes over there.
  Only the lane moves. A render early or late can push the pace a little
  over 28 px/s; the check keeps it under 42 px/s. A move rendered so late
  (a stalled frame, the strip hidden in between) that it would go faster
  than 42 px/s does not go: the step-on is planned again from where the
  creature stands, its new pace set a render before it moves. A pace set on
  a render that carried no transition (the strip only now shows) lets
  nothing move until a render that carries it. A creature that comes on
  screen working (start, a swap from `+N`, the strip coming back) simply
  appears walking.
- **Stop walks home.** A walker whose agent stops is set down where its
  loop has got to, computed from the phase (`walkAt`; its own spot while
  the phase is not read yet), and walks home at 42 px/s like any trip
  (`homeTrip`). The line-up and the walk-out start from there too. While
  the strip is hidden or only now shows, it is at its own spot at once. A
  creature that starts working on its way home finishes the walk first,
  then steps on from its own spot.
- **Range change** (the line forms or empties, the chip comes or goes, a
  resize, an agent joins or leaves): a walker whose `{ from, to, period }`
  no longer matches is set down where it is and steps onto its new walk
  from there, as on start.
- **Focus pointer and order.** The focused creature (from `withFocus`) shows
  a small downward triangle in the theme's accent colour, three rows 6, 4
  and 2 art px wide, centred over the body, in a 1-art-px outline in the theme's
  background colour on every side, so brightness, not hue, sets it apart
  from clouds and sky (the user is colour-blind). Two art rows lie between
  its fill and row 0 (the top row of the tallest heads), one of them clear
  of the outline too. It shows in every state (none on a leaver). It sits in the
  body column, so it hops with the body; it is drawn elements rather than an
  SVG, so it follows the theme. Bottom to top: others, the focused creature,
  leavers, the line-up. A click stops at the top creature
  (`stop_propagation`).
- **A taller strip.** The pasture block is 58 px (54 inside its border). The
  creature box stays 42 px on the bottom edge, so bubbles, `z`s, the
  sparkle, the `+N` chip and the empty scene keep their places by the
  creature (and the empty scenes in `pixel.js`, which copy that box, stay
  right); the 12 px above are sky, and at the top of a hop the pointer's
  outline is on the strip's row 1, 1 px under its top. The sun and moon arc spans the strip's
  height; the falling sheet is three cycles tall so drops reach the ground
  in every frame.

## Rejected

- **Two overlapping swings per creature** (a long and a short `left` loop on
  nested elements). It looked lively in the model, but live it jittered: Herdr
  snaps each element to whole screen pixels on its own, so when the swings
  move in opposite directions the sum steps forward and back a pixel several
  times a second. Measured with burst `herdr-app shot` captures.
- **Linear easing** to meet a lower peak speed: speed jumps instantly and
  turns become hard reversals.
- **Sliding an offset onto the loop** (the old step-on). Over a whole-strip
  walk the creature's place would be the sum of a moving loop and a moving
  offset for up to a minute: the jitter trap.
- **Every walker on the full range.** They would bunch at both ends, where
  the ease slows them.
- **Saved resting spots.** The user chose walking home (2026-12-15).
- **A ground underline** for the focused creature (an accent line on the
  outline row under the feet): live (2026-12-16) it was hard to see and the
  feet covered it.
- **A 4-row pointer without an outline** (rows 8, 6, 4 and 2 art px, one
  clear art row above the head): live (2026-12-16) it sat too close to the
  head and was lost against a grey cloud behind it.
- **A 2-row outlined pointer** (rows 4 and 2 art px in the outline, on a
  56 px block): live (2026-12-16) it read too small.

## Traps

- Loop position is `from + (to - from) * ease(tri(clock mod period / period))`
  on one shared clock; `frames` shows entry `floor(clock / ms) mod len` on the
  same clock (Herdr 0.1.21, read from the binary). A Herdr update could
  change either; `scripts/pasture-check.js` models them.
- Never make a sideways position the sum of two moving nested elements.
- Every loop is symmetric about clock 0, so no loop probe tells which way a
  loop is going. The two-entry `frames` probe does, and needs `period / 2`
  whole, hence even periods.
- A new period (range or rung change) needs its phase read again; each walk
  gets its own probes.
- The loop is added a timer and a render after the lane arrives, so the
  join can hitch by about 42 px/s times that lag at peak speed (a pixel or
  two). `scripts/pasture-check.js` prints the worst case.
- A walker standing past the new right end when a range shrinks walks back
  in at step-on pace, so for a while it is outside the range (under the
  `+N` chip, say). The check prints the longest time outside.
- The pointer needs the 58 px block: in a 56 px one its outline's top is cut off at
  the top of a hop. At the top of a hop its outline's top row lies under the 2 px
  needs-you edge's lower pixel for the two peak frames while the edge
  blinks.
- FNV-1a gives addresses that differ only in their last character (`t6`,
  `t7`) alike middle bits; salt at the end, not the front.
- `install.sh` copies only tracked files: `git add` a new module before
  installing, or the installed `main.js` cannot import it.

## Open

- Not checked live yet: cheers, the needs-you hop, greetings (also at UI zoom
  1.25), no greetings after a Herdr restart.
- Roaming, checked live on 2026-12-16 with 18 working agents (+3 on a
  960 px strip): the chip sits on the creature line at the right end of the
  58 px strip, and in 50 s of captures no walker stood under it; hiding and
  showing the side panel (strip 960 → 1660 → 960 px) re-joined every walker
  from where it stood, with no jump. On the shrink, one walker past the new
  right end stood under the chip for about 0.6 s and then walked back in (the
  Traps entry above). Also checked live on 2026-12-16:
  walkers passing each other, the walk home, stepping on, the line-up
  forming and emptying, the focus pointer in every state and at the top of a
  hop, overlap clicks, Creatures off and on, no jitter, and bubbles, `z`s,
  sky and rain on the 58 px strip.
- A status change can cut another creature's hop short (about 5% of changes).
- Each render sends a 1500-entry frame list per hopping creature; cost not
  measured.
