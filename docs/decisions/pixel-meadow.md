# Pixel Meadow

Meadow was made more "pixel" and more fun to watch in two units. It now has
one look, Pixel, and its creatures do more to show what agents are doing,
above all when an agent needs you. Records: `pixel-style.md` (unit 1, Smooth
dropped, `576ad37`) and `creature-reactions.md` (unit 2, `6705967`).

## Decisions

- **Two units, Smooth first** (user, 2026-12-14): `drop-smooth` went first,
  so the creature work was built for Pixel alone and adds no style branches.
- **Remove Smooth fully**, rather than hard-wiring Pixel on: no code the user
  never sees. The cost, accepted: a Herdr edit to a look line that only Smooth
  used now comes as a conflict or a skipped change in
  `scripts/upstream-merge.sh`, which itself is unchanged.
- **Unit 2 picked from a longer list:** creature reactions and a stronger
  needs-you signal, because the strip is what the user glances at while
  agents run.

## Rejected

Considered for unit 2 and not chosen: a pixel terminal font, a self-drawn
toast frame, pixel scrollbars and focus rings, a taller pasture with day and
night, chiptune sounds, status bubbles and elapsed time in the Working list,
bigger click targets and keyboard hints. Herdr's own dialogs, Settings and
the terminal font stay out of the epic.
