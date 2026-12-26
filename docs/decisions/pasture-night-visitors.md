# Pasture: night visitors

The sky had a sun, a moon, stars and weather, and nothing that came by. Now
fireflies glow on clear nights, a shooting star falls once or twice an hour, and
a rainbow can follow rain. They say nothing about agents. Code:
`mods/pasture/visitors.js`, `shoot`, `clearUp`, `bow`, `shootingStar` and `flies`
in `main.js`; art: `art/sky/{firefly,shooting-star,rainbow}.svg`, drawn by hand;
proof: `node scripts/visitors-check.js`.

## Decisions

- **A clear night is the stars' clear night**: the sky's night, with weather that is
  clear (codes 0 and 1), unknown or off. Partly cloudy (2) draws a grey sky with
  no stars, so it has no fireflies either.
- **Order, back to front**: sky, clouds, rainbow or shooting star, weather, grass,
  flowers, fireflies, creatures. Rain falls in front of a rainbow still fading.
- **None has a click, a tooltip or a pointer.** Their ids are only for Herdr's
  animation.
- **Fireflies** are one 3×3 picture each on three native loops: opacity from −0.6
  to 1 (under 0 is dark, 45% of each swing), `left` 14 px, `top` 6 px. One for each
  whole 100 px of strip, at a hashed place in its own 100 px, so a wider strip only
  adds lights at the right end.
- **Out of step by period, not phase.** All loops share one clock, so each light has
  its own period, spread over 3 to 6 s by the golden ratio, and every other one
  starts lit.
- **`#7fe0b0` is the one colour outside the palette.** The point has to look like a
  light at 2 px. The palette's green (`#1fb58a`) is the glow, the grass and "done",
  and a point in it disappears in its own glow. The theme's bright green (`#45d6aa`)
  is much closer to that glow, so it stands out less, and the creatures' nearest light
  colour, `#7fd0d8`, is blue rather than green. Yellow is the `!` bubble's.
- **The star is one-off native transitions**, sent by the minute clock with a 1 in
  40 chance each minute of a clear night. It is laid out unseen at its start, its
  size report sends it off, and a timer takes it out 1.4 s after it was due, seen or
  not. A hidden strip has no clock, so no star is due there or kept for later.
- **It fades in on the outside and out on the inside** (a delayed transition), so its
  flight needs one render, not three.
- **The rainbow** starts on an answer by day of code 0, 1 or 2, when the answer
  before it was drizzle, rain or a storm at most 65 minutes ago. That is two asks
  with a minute tick's slack: one failed request in between is no answer and
  changes nothing.
- **It is always in the strip, at no opacity while not due**, because a transition
  only eases changes made after it is set. It fades for a minute each way; the
  fade out starts at the 14 minute tick, so it is gone at about 15.
- **It ends with the day at 17:30.** One that starts by day cannot last until night
  (19:00), so the end of the day is what "night falls" can mean.
- **With the weather switched off it goes at once**, as the rain does, and is back if
  the weather is switched on again within its 15 minutes.
- **It stands in the middle of the half away from the sun**, and stays there when the
  sun crosses the middle. A strip under 328 px has no half wide enough for it.
- **After a restart** the saved answer still counts as the rain before, by the same 65
  minutes. A rainbow itself is not saved.

## Rejected

- **Stars or a rainbow on timers of their own**: the minute clock is enough.
- **A pure phase for each firefly**: Herdr's loops have none.
- **Taking the rainbow in only when it is due**: it would appear at once, or need
  a probe to fade in.

## Traps

- Herdr's `ease-in-out` is cubic, so a light turns on and off a little faster than in
  the drawings, which used a cosine.
- Just after Herdr starts, the shared clock is near 0 and the lights are in two groups;
  they drift apart within a minute or two.
- `scripts/visitors-check.js` runs `main.js` on stand-ins and draws it only when it
  asks. A new import from `herdr` or `gpui-kit` in `main.js` needs a stand-in there.
- `install.sh` copies only tracked files: `git add` `visitors.js` and the three
  pictures before installing.
