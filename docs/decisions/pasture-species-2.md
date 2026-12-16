# Pasture: eight more species (batch 2 of 3) and two art checks

The pasture grows from 15 to 23 species: Ember (fox kit), Hoot (owl), Bolt
(robot), Ribbit (frog), Lop (bunny), Brew (teapot), Twinkle (star) and Gill
(axolotl). Two checks were added so later batches cannot drift. Code: grids
in `mods/pasture/art-src/sprites.py`, SVGs in `mods/pasture/art/`, names in
`mods/pasture/species.js`; proof: `build.py --check`,
`node scripts/species-check.js`. Work: `7761f5a`, `07b31dd`. Batch 1:
`pasture-species-1.md`.

## Decisions

- **Same approach as batch 1**: concepts agreed before drawing, all of them
  front-facing, and every creature reviewed on a sheet before it joined the
  pick. All 8 were kept as first drawn.
- **Ember and Hoot stay as drawn** (user, 2026-12-16), after being told
  their outlines are the closest pair in the set (two points on top, both
  orange). Ember's brush tail makes it the only lopsided outline; Hoot's
  tufts flare from the corners of a wide pear.
- **A penguin was dropped** from the concepts before drawing: its egg
  outline sat too close to Peep and Hoot. Gill took its place.
- **The species list check** lives in `scripts/species-check.js`: it reads
  the keys of `SPECIES = { … }` in `sprites.py` and compares them, names and
  order, with `SPECIES` in `species.js`. It fails, rather than passes, when
  the block cannot be found.
- **The ground check** in `build.py` (`validate_ground`): every pose's lowest
  drawn row, before the outline, must be row 14. A sleeping Lop drawn one row
  too high got through review; the check would have caught it.
- **Faces where the concept has none**: Bolt has no mouth (like Nook);
  Ember's nose and Hoot's beak stand in for the mouth (like Peep and
  Bristle); Ribbit's wide mouth is drawn into the body.

## Traps

- Ribbit's walk is a hop: the mid-air frame changes more between frames than
  any other species' walk.
- Gill has no `walk-b` grid; `build.py` mirrors `walk-a` for it.

## Open

- Right after install, the Agents list showed a few new species' icons blank
  for a few seconds before they loaded.
