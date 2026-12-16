# Pasture: 32 species, picked at random

With 7 species and a pick tied to the agent's address, a busy strip showed
the same few creatures, and it always opened with the same one. The pasture
now has 32 species and gives a new agent a random one that no other agent on
the strip has, so up to 32 agents never share a creature. Built in four
units: the random pick, then three batches of new species (8, 8 and 9).
Records: `pasture-random-pick.md`, `pasture-species-1.md`,
`pasture-species-2.md`, `pasture-species-3.md`.

## Decisions

- **Every new species is a new shape, never a recolour** (user,
  2026-12-16). The user is colour-blind, and the pasture already shows state
  by shape, so two creatures must differ by outline and parts, not hue. The
  review sheets carried outline-only and filled silhouettes to check it.
- **Random among the free species** (user, 2026-12-16): repeats only once
  every species is in use. An agent keeps its species for as long as it
  keeps its address.
- **Concepts first, then drawing, then a sheet review per batch** (user,
  2026-12-16). Agreeing names and shapes before drawing kept look-alikes out
  early; the user saw every pose of every creature before it joined the
  pick, with the right to ask for a redraw.
- **Batches in series, not in parallel** (user, 2026-12-16). Parallel
  batches were considered; they would need the whole concept list settled up
  front and one owner merging the shared species tables, for creatures that
  could not see each other's drafts.
- **The same art rules for every species**: a 16 × 16 grid, the 7 poses, the
  shared face style and palette, readable at 16 px in the Agents list and
  32 px on the strip. No new palette colours were needed.
- **The rules are checks, not conventions**: `build.py --check` refuses a
  wave pair that moves the body (`validate_wave`) and a pose whose feet are
  not on row 14 (`validate_ground`); `species-check.js` refuses a mismatch
  between the pick's list and the art's list; the toast and sidebar checks
  loop over every species' pictures.

## Rejected

- **Recolours of the first seven** as most of the new species: much less
  work, but many pairs would differ only by hue.
- **A fully random pick**: two creatures could match while free species
  remained.

## Open

- Close pairs the user kept: Ember, Hoot and Flit (two points on top); Inky
  and Wisp (domes); Glow and Nook (a grey frame around a yellow face).
