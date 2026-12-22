# Pasture: creature reactions

A creature used to show that its agent needed you only by standing with a `!`
where it was, and a finisher's neighbours cheered while the finisher itself
did nothing; creatures popped in and out as agents came and went. Now a
creature that needs you comes to the left end of the strip and waves until
you look at it, the strip's top edge blinks meanwhile, a finisher jumps with
a small sparkle, and creatures walk in and walk out. Code:
`mods/pasture/{reactions,hops}.js` and `main.js`; art:
`art-src/sprites.py` (wave, sparkle); proof:
`node scripts/pasture-check.js`,
`python3 mods/pasture/art-src/build.py --check`. Work commit: `6705967`.

## Decisions

- **Looked at** means you are in its pane (Herdr's `focused().terminal` names
  it) or you clicked its creature, at any time from the moment it starts needing
  you. An agent you are already in when it starts needing you is seen at once. Needing you
  again later starts unseen, and a wait that reaches 10 minutes makes it unseen
  once more (`pasture-long-wait.md`). Not remembered across a restart: after one,
  every agent that needs you is unseen unless you are in its pane.
- **Line-up order** is when it started needing you (`since`, else the first
  render that saw it), then the address. Places are 60 px apart from the
  left end; lined-up creatures draw above every other creature, leavers
  included, and the creature of the pane you are in draws above the rest.
- **Make room** (live trial: the line hid the creatures whose spots were at
  the left end). While anyone waits in line, every creature's home slot
  starts after the line and the strip's rest is shared out as before
  (`homeSlots` in `reactions.js`); line members' homes too, so they walk
  back there. The others slide over with the same lane slide as when an
  agent joins or leaves, and on start or coming back they simply stand
  there. Walkers roam the range right of the line and, when it changes,
  step onto their new walk from where they are (`pasture-walk.md`). A slot
  never gets narrower than a creature's box, so a line too long for the
  strip runs under the first homes rather than squeezing them. `+N` is
  unchanged.
- **Blink**: a one-art-pixel line along the strip's top edge, in the needs-you
  colour, on half of each second and off the other half. Opacity only, so it
  never moves. It shows while any agent, on screen or behind `+N`, needs you
  unseen.
- **Trips** (walk-in, come forward, go back, walk-out, walk home) are one
  native `left` transition on the creature's lane, linear at 42 px/s
  (today's peak walking speed), at least 200 ms. The transition is set a
  render before the lane moves. A walker is set down where it is and sets
  off from there; the trot plays on the way. A walker whose agent stops
  walks home to its own spot on a trip at the same pace (`homeTrip`).
- **On start, coming back, or a swap from `+N`**, an unseen creature simply
  appears in its place in line, waving (sitting, after a long wait); no walk. The blink shows at once.
  No trip is kept or started while the strip is hidden.
- **Repeated hops pause** on a trip and in the line-up. Their slots stay that
  creature's, so no other creature's hops move. One-offs (greetings, cheers,
  the finish jump) still play. A creature on a long wait plays neither.
- **Finish** is working to done, or working to idle while its tab is on
  screen (`focused()` names its tab), whichever pane you are in; Looked at
  stays at pane level. The finisher jumps once in the kept
  slot, queued before its neighbours' cheers, and the jump is kept even
  though an idle finisher is asleep. Neighbours cheer as before, only when
  an agent turns done.
- **Sparkle**: two pictures swapped by timers, started from the round
  report of the jump's round, drawn behind the body at its highest point.
- **Walk-out**: a creature on screen whose agent ended is set down where it
  is if walking, or lets the trip it was on end (trotting), waves once, then
  walks off the edge nearer to where it stood and is gone.
  It is never clickable and has no tooltip or marks. An agent that comes
  back while its creature leaves cancels the walk-out; the creature stays
  put.
- **Walk-in** comes from the nearer edge, to the creature's spot or its place
  in line. It plays only on a settled strip already showing creatures, as
  greetings do; on an empty settled strip, only for an agent whose state
  changed after the strip started, so a Herdr restart's agents simply appear.
- **The pasture art build gained `--check`**: it fails when a generated SVG
  is out of date, and needs no Pillow.

## Rejected

- **A sparkle on a native loop.** A loop has no phase, so it cannot fire in
  one chosen slot.
- **A sparkle or wave moved by text rows.** Text rows bob at the fractional
  screen scale (`pixel-style.md`); both are pictures swapped in place.

## Traps

- A transition only eases changes made after it is set, so every trip is
  probe, then policy, then move.
- A native transition starts over, with its full duration, on a new target,
  so a retargeted trip's arrival timer starts over too.
- A new round probe's first report can come mid-round, so it never starts a
  sparkle; the jump still plays.
- A trip made while the strip is hidden would be walked when it comes back,
  so none is made then, and coming back puts a creature in line whatever
  trip it had.
- Nothing reads where a sliding lane has got to, so a leaver starts from
  where its trip was heading and waits for that trip's end before waving.
  Flowers compute it (`slideAt`, `pasture-flowers.md`), closely enough for a
  place on the ground, not to set a lane down there.
  A walker's place is not read either: it is computed from its loop's
  phase (`walkAt` in `walk.js`).
- `install.sh` copies only tracked files: `git add` the new art and
  `reactions.js` before installing.
- Who needs you is tracked in `render`, which is assumed to run while the
  strip is hidden, as cheers already assume.
- `AgentInfo.focused` (`agents()`) is per tab: it is true for each tab's own
  focused pane even when that tab is not shown. Read as "you are in this
  pane", an agent alone in a background tab counted as looked at the moment
  it needed you (no blink, no come-forward) and its working to idle counted
  as a finish. Focus comes from `focused()` instead (`withFocus` in
  `reactions.js`), which is null without a window: then nobody is looked at.
- `focused().agent` is the agent an agent block shows, and falls back to the
  first agent in navigation order when the focused pane has none. Read as "you are
  in its pane", an agent at the top of the sidebar counted as looked at while
  you were in a shell tab: no line-up, no blink, and no return after a long wait
  (seen live 2026-12-22). Known limit: in a layout with an agent block, the agent
  it shows counts only when `focused().terminal` names it too. One it falls back
  to while the tab's focused pane is a shell does not, even with the keyboard in
  the block. Meadow's layout has no agent block.
- Herdr turns `done` into `idle` as soon as the agent's tab is on screen,
  focused pane or not. With the idle finish asking for pane focus, a visible
  but unfocused agent went working to idle at once and got no finish party,
  so the idle finish asks only that its tab is the shown one (`onScreen` in
  `withFocus`).

## Open

- Not checked live yet:
  - the blink and the come-forward with a wave when an agent needs you while
    you are in another pane, including one alone in a tab that is not shown;
  - a second one lining up behind, moving up one place when the first is
    looked at, and the blink stopping when the last one is clicked;
  - no blink or come-forward for an agent you are in as it starts needing
    you, and unseen again when it needs you a second time;
  - the others moving over as the line forms and back as it empties, walkers
    stepping onto their walk in the new range;
  - the finish jump with its sparkle, both ways (to done, to idle while its
    tab is on screen, in another pane too), and never two creatures in the
    air;
  - walk-in from the nearer edge, and walk-out with a wave, not clickable;
  - after a Herdr restart or Creatures off and on: no walk-ins, a blocked
    unseen creature appearing in line, the blink at once;
  - Creatures off shows nothing; existing reactions unchanged; wave and
    sparkle still at UI zoom 1 and 1.25 on the fractional-scale screen.
- A creature at the far end can take about 30 s to reach the line-up at
  42 px/s; the blink is the immediate signal.
