# Pasture: the last nine species (batch 3 of 3)

The pasture grows from 23 to 32 species: Inky (octopus), Flit (bat), Gourd
(pumpkin), Bramble (bear cub), Coil (snail), Glow (lantern), Frost
(cupcake), Luna (crescent moon) and Ding (bell). Code: grids in
`mods/pasture/art-src/sprites.py`, SVGs in `mods/pasture/art/`, names in
`mods/pasture/species.js`; proof: `build.py --check`,
`node scripts/species-check.js`. Work: `89d999f`. Earlier batches:
`pasture-species-1.md`, `pasture-species-2.md`; the whole epic:
`pasture-32-species.md`.

## Decisions

- **Same approach as batches 1 and 2**: concepts agreed first, all
  front-facing, every creature reviewed on a sheet. All 9 were kept as first
  drawn, after the user was shown the closest pairs: Flit with Ember and
  Hoot (a head with two points on top), and Inky with Wisp (both domes;
  only Inky's tentacles set it apart).
- **Coil's eyes are on its stalks**, the only species whose eyes are not on
  its face; drafts with the eyes on the head read as a box or a ghost. Its
  waving stalk carries an eye, so a species may now give its own wave face
  in `FACES` (`setdefault`); every other species still waves with its
  standing face.
- **Luna is tipped back**, not standing on its points: upright crescents
  with a face read as Pac-Man or a ghost, because the thick part had to be
  wide enough for the shared eyes.
- **Glow's light goes out when it sleeps**, like Wick's flame; Frost's
  cherry rolls off.

## Traps

- Coil, like Gill, has no `walk-b` grid; `build.py` mirrors `walk-a`.
- Coil's `wave-a` is its standing pose; the wave shows only in `wave-b`
  (as with Lop and Pinch).

## Open

- Flit's dark grey is low in contrast on the dark strip at 16 px.
