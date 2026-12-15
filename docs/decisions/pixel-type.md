# Pixel type

An epic to put Meadow's remaining text in pixel fonts and make keyboard
focus pixel-styled. It closed on 2026-12-15 with nothing shipped: each unit
was tried or checked and dropped. Meadow's UI keeps Pixel Operator, as
`pixel-style.md` describes.

## Decisions

- **Terminals and code keep the settings.json font** (tried live): Pixel
  Operator Mono, Terminus (TTF), Spleen 8x16 and Departure Mono all read
  badly in a terminal at the laptop's 1.15 screen scale. Recorded under
  Rejected in `pixel-style.md` (`dc40b50`).
- **Rendered markdown in Files keeps Herdr's font** (user): long reading
  text would smear the same way. Pixel Operator stays for the UI's short
  labels, which read well.
- **No focus-ring work:** everywhere Meadow takes focus it already draws
  the pixel style (panes' 2 px accent border, its own square borders on text
  fields, highlighted rows in keyboard menus). Sidebar rows, tabs and buttons
  are not reachable by keyboard; Tab navigation would be a new feature, not
  a look change.

## Rejected

- **Pixel scrollbars:** a mod cannot read scroll position, and Herdr's bar
  takes only theme colours.
- **A self-drawn toast frame:** no API styles Herdr's toast frame; drawing
  our own would mean owning stacking, timeouts and actions.

## Traps

- On a fractional screen scale a font pixel covers a fraction of screen
  pixels at every size, so "use a pixel font only at whole multiples of its
  grid" does not make it sharp there. Judge pixel fonts live, on the real
  screen, before building around them.
