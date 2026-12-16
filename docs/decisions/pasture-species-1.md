# Pasture: eight new species (batch 1 of 3)

The pasture grows from 7 to 15 species so creatures repeat less: Peep (chick),
Pinch (crab), Prickle (cactus), Wick (candle), Plod (turtle), Bristle
(hedgehog), Bumble (bee) and Cairn (stacked stones). Each has all seven
poses and joins the random pick (`pasture-random-pick.md`). Code: grids in
`mods/pasture/art-src/sprites.py`, generated SVGs in `mods/pasture/art/`,
names in `mods/pasture/species.js`; proof: `build.py --check`,
`node scripts/{species,toast,sidebar}-check.js`. Work: `c79f865`.

## Decisions

- **A new outline for every species, no recolours** (user, 2026-12-16). The
  user is colour-blind, so two creatures must differ by shape and parts.
  Peep and Bumble share yellow, Prickle and Plod share green; they stay
  apart by silhouette (egg and tuft against stripes and wings; arms and bud
  against a dome).
- **Concepts were agreed before drawing**, and the user reviewed every
  creature on a sheet (all poses large, all species at 16 px and 32 px, and
  outline-only silhouettes) before it joined the pick. All 8 were kept as
  first drawn.
- **Plod and Bristle face the front.** The strip never flips a walking
  creature, so a side view would walk backwards half the time. Bristle's
  snout is a round muzzle: pointed ones read as an owl or a penguin.
- **Wick stands in a grey dish**: a plain wax block with a flame read as a
  box. Its flame goes out when it sleeps, leaving a curl of smoke.
- **Small waves where 16 × 16 leaves no room**: Pinch snaps a claw, Plod
  lifts a one-pixel foot, Bumble lifts a leg.
- **No new palette colours.**
- **The toast and sidebar checks read `SPECIES`** instead of their own list
  of the first seven, so a missing picture of any species fails them.

## Traps

- The species list lives twice: `SPECIES` in `species.js` (the pick) and
  `SPECIES` in `sprites.py` (what `build.py` generates). Since batch 2,
  `scripts/species-check.js` fails when they differ in names or order, so a
  new species goes into both.
- The "!" bubble covers a standing creature's top right, as it does Puff's
  horn: Pinch's right claw and Bumble's right wing.

## Open

- Prickle's flower stays on the same row when it sits; only the body drops
  (Nook does the same).
