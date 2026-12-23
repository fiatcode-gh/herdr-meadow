# Pasture: a long wait

A creature whose agent had just asked for you looked the same as one that had
waited for an hour, and one you looked at and then forgot stood at home with its
`!` for good. Now, after 10 minutes, it sits with an hourglass, and one you had
looked at comes back to the line once. Code: `trackNeeds`, `lookAt` and `pose` in
`mods/pasture/reactions.js`, `creatures` and `marks` in `main.js`; art:
`art-src/sprites.py` (`bubble-hourglass`); proof: `node scripts/pasture-check.js`,
`python3 mods/pasture/art-src/build.py --check`.

## Decisions

- **The count** runs from the time the line order uses (`at`: `since`, else the
  first render that saw it need you) for `LONG_WAIT_MS`. Looking does not restart
  it; an agent that stops needing you ends it.
- **Coming back is one flag per wait.** The first render at or after 10 minutes
  marks the entry `long` and, if you had looked, unseen again. The line-up, the
  blink and the trips then follow by themselves, also for a creature still on its
  way home, which turns round.
- **No timer of its own.** The minute clock redraws the strip, so the change shows
  up to a minute late.
- **"In its pane" is as of the render before** (`here`). A focus change redraws the
  strip, so that is where you were at the 10 minutes, even if you left before the
  render that notices. Then it does not come back, then or later in that wait.
- **A look between the 10 minutes and that render counts as the next look**: it
  does not come back for a wait you have just looked at.
- **A wait first seen when already long** (a Herdr restart, or a strip first shown)
  starts long and, as any wait after a restart, unseen: in the line, sitting, and
  home for good after one look.
- **Look.** The species' sitting picture at home, in the line and while a trip is
  being set; the trot on the way. The hourglass pulses as the `!` does.
- **No hop at all**, greetings and cheers included. `hopSlots` and the one-offs'
  queue are left alone and only its own are not played, so its slots stay taken and
  no other creature's hops move.
- **The hourglass** is two caps 6 art px wide and a hollow glass with a narrow waist.
  The `!` is one upright stroke and the check one slanted one, so the three differ
  by drawing at real size; the hourglass and the `!` share the needs-you yellow.
- **A leaver is not a long waiter**: its agent ended, so it waves goodbye as before.

## Rejected

- **A solid hourglass, or sand in the lower half**: at real size both read as a
  capital I, close to the `!`.
- **Caps as wide as the bubble**: the drawing read as an envelope.
- **Dropping long waiters from `hopSlots`**: it frees their slots and moves other
  creatures' hops.

## Traps

- A done creature sits too. Only the bubble tells the two apart, so keep the
  hourglass unlike the check.
- `since` can come from another machine's clock (remote agents); the wait is then
  off by the difference, as the line order is.
- Entries change in `render`. If renders stopped for a while, the pane you were in
  at the last one decides, and an agent that stopped needing you and started again
  in between keeps its old count.
- `install.sh` copies only tracked files: `git add` the hourglass before
  installing.
