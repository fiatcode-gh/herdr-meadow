# Pasture: flowers

The strip showed what the agents are doing now, and nothing of what they had
done. Now each finished run plants a flower on the ground, or grows one
already there, so the meadow fills through the day and starts bare the next
morning. Code: `mods/pasture/flowers.js`, `slideTo` and `slideAt` in
`reactions.js`, `plantFinished` and `meadow` in `main.js`; art:
`art-src/sprites.py` (`flower-<kind>-<stage>`); proof:
`node scripts/pasture-check.js`,
`python3 mods/pasture/art-src/build.py --check`.

## Decisions

- **A finish is the finish jump's** (`finished` from `statusChanges`,
  `creature-reactions.md`), counted straight from it. It does not go through
  the one-offs (`cheer`), which are dropped while the strip is hidden and wait
  5 s after it starts.
- **Places are 24 px apart**, the first box 4 px from the left edge, each
  flower in an 18 px box. A place counts, and shows, only when the strip shows
  its box whole. The `+N` chip draws over the places under it.
- **Nearest** is from the middle of the creature's body, where it stands as
  the finish is seen: a walker on its loop (`walkAt`), any other part way
  along its slide (`slideAt`). Of two as near, the left one. A creature behind
  `+N`, or a strip hidden or only now showing, gets a random place that is not
  in full bloom.
- **Three kinds** (daisy, tulip, bell), picked at random when planted and
  saved with the flower. Each has its own outline at every stage, sprouts
  included, so no colour is needed.
- **Colours** are the grey, pinks and dark grass green of the pasture palette,
  at 85% opacity (60% was too faint at real size when seen live, 2026-12-22).
  No yellow or orange (needs you), no white (the bubbles), no
  blue (the focus pointer).
- **Drawn after the weather and the grass, before every creature.** They have
  no id, tooltip or click.
- **The day turns at the sky's dawn**: `DAWN` lives in `flowers.js` and the sky
  reads it there. Every render compares the day, so the minute clock, the strip
  showing and a load all clear it with no timer of its own. A finish seen at or
  after dawn belongs to the new day.
- **Saved** under `flowers` in `localStorage` as
  `{ "day": "2026-12-22", "flowers": [[place, kind, stage], …] }`, only when a
  flower changed. Clearing writes nothing: a saved day that is over is ignored
  when read. Anything unreadable in it means a bare meadow.
- **Flowers stay when the last agent goes**, behind the dozing Puff: they are
  the day's work, not the agents'.

## Rejected

- **A kind from the place's hash**, which needs no saving: every day would grow
  the same meadow.
- **Where the lane is heading as "where it stands"**: a creature answered in the
  line-up can walk home for 30 s and more, and its agent can finish meanwhile,
  hundreds of px from its spot.
- **Reading storage again before each change.** Two Pastures (a layout that has
  two) both see one finish, so the second would count it again. Each keeps its
  own flowers and the last to save wins.

## Traps

- `slideAt` takes every slide as linear. Trips are; a lane's 360 ms ease-out
  when the strip changes is not, so a finish within it can land a place or more
  off when the slide is long.
- A flower planted by a walker shows once it has walked off: a creature is
  wider than a flower.
- The day is a calendar date, not a span of milliseconds (a day the clocks
  change is 23 or 25 h long). Any other date clears the meadow, so a clock set
  back past dawn, or a flight west over it, clears it too.
- With Creatures off when Herdr starts, the pasture does not run until it is
  turned on, so finishes before that plant nothing.
- `install.sh` copies only tracked files: `git add` `flowers.js` and the
  flower art before installing.
