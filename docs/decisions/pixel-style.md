# Pixel style

Meadow has one look, Pixel. It was a Settings > Look choice "Style" (Pixel
by default, or Smooth) until `drop-smooth` removed Smooth. Pixel draws
Meadow's own mods on the pasture's 2 px grid: the bundled Pixel Operator
fonts, square 2 px edges, pixel-art icons and status marks, a bigger sidebar
and square menus. Left out: the terminal font (also in the Changes diff), the
pasture itself, and Herdr's own large windows (worktree and machine dialogs,
Settings), which keep Herdr's font and frame. Code: `mods/meadow-pixel/`
(kit) and the `meadow-*` mods; proof:
`node scripts/pixel-check.js`. Smooth dropped: `576ad37`.

## Decisions

- **Smooth dropped** (user, 2026-12-14): Meadow has one look. No code the
  user never sees: Smooth branches took Herdr's edits silently into a style
  nobody ran. The merge cost is accepted: a Herdr edit to a look line only
  Smooth used now comes as a conflict or a skipped change in
  `scripts/upstream-merge.sh`, and the seven Smooth-only SVGs (four in
  `meadow-files`, two in `meadow-tabs`, one in `meadow-sidebar`) as "changed
  upstream but removed here". The Style option's Pixel `set` became the
  layout's own look; a stored `style` value is ignored.
- **Pixel Operator, CC0, bundled** in `mods/meadow-pixel/fonts/`, so nothing
  needs installing. Body text is Pixel Operator 16 px and headings Pixel
  Operator Bold 16 px; Pixel Operator 8 at 24 px only for space-mark letters.
  Only whole multiples of the font's grid, so glyph edges land on whole
  pixels. The layout's `ui_font` stays unset: Herdr's shipped mods use 11–13
  px text, where a pixel font blurs.
- **One `pixel.js` copied into each Meadow mod**, byte-identical, because a
  mod cannot import another mod's file. `pixel-check` fails on any drift and
  on a Pixel-drawing mod without its copy.
- **Pixel lines sit where the shipped lines were**, never a rewrite, so
  `upstream-merge.sh` keeps merging Herdr updates into the clones. A Herdr
  edit on a Pixel-changed line gives a marked conflict, which is expected.
- **Sidebar width:** the layout file sets 300 px; the option's `set` never
  held the width, since that would lock its fold, hide and drag. The rail is
  60 px (76 on macOS), in `sidebar.js`. No Meadow code moves a width the
  person chose. The file's change from 268 makes Herdr drop a saved sidebar
  width once: a deliberate layout-file edit beats a click on that field.
- **Two-line space rows (44 px) with 32 px marks**: the name over
  repo · branch, so neither cuts the other short (user, after seeing one-line
  rows and 28 px marks live).
- **All menus square** (user): Meadow opens its popups with `frame: "none"` and
  draws a 2 px border and hard 2 px shadow. The tab, terminal and new-tab
  menus are clones of Herdr's `menu` and `new-menu` (`meadow-menu`,
  `meadow-new-menu`); the agents sort menu is meadow-sidebar's own, with the
  shipped sort ids and `agents.sort` key. Herdr opens the terminal menu
  itself inside its frame, so it closes and reopens itself frameless
  at the pointer; no flash was visible live.
- **Changes** (`meadow-changes`, a clone of `changes`): in Meadow it
  is a panel tab beside Files, not a window. Its diff keeps the terminal
  font and size, like the terminal.
- **A Pixel working mark that never moves** (user, from a live probe): the
  idle ring at full colour with a 3×3 core in its hollow whose opacity
  swings 0.25 to 1 every second (native `loop`). Only opacity animates, so no
  screen scale can shift, bob or crop it (see the spinner trap below), and a
  still frame still differs from idle by shape: a filled core in the ring.
- **Empty scenes** (user, 2026-12-15): large empty panels show the still
  Puff from the pasture's art over their text: sitting with a check (nothing
  to commit), standing (no file picked), asleep with a `z` (no folder, no
  files, no agents). With Creatures off, the text only. Errors and one-line
  states stay text. Code: `emptyScene` and `sceneArt` in `pixel.js`
  (`bcb6c9c`).
- **A loading mark of three dots** (user, 2026-12-15) in place of a loading
  line's "…": they light in turn and go out again, opacity only. Loops share
  one clock and have no phase, so each dot has its own steep, clamped swing
  that crosses on at a different point of the triangle (25%, 50%, 75% of a
  1200 ms cycle). Code: `loadingMark`, `loadingLine` and `DOTS` in
  `pixel.js`; proof: `pixel-check` models the clock (`bcb6c9c`).

## Rejected

- **Pixel Operator 8 for headings:** too big next to 16 px rows.
- **A pixel font for terminals and code** (tried live, 2026-12-15): Pixel
  Operator Mono, Terminus (TTF), Spleen 8x16 and Departure Mono all read
  badly in a terminal on the laptop's 1.15 screen scale. There a font pixel
  covers 1.15 screen pixels at any size, so the glyphs smear, and the thin
  8 × 16 designs look faint and spaced out. Terminals, the Files code view
  and the Changes diff keep the settings.json font.
- **Reopening the toast frameless:** it would leave Herdr's notification
  handling (stacking, timeout, action). The toast keeps Herdr's slightly
  rounded outer frame.
- **Copying Herdr's dialogs and Settings:** too much logic to own and keep
  merged for a frame.
- **The 8-frame pixel spinner strip** (`icons/spinner.svg`, a blank-line
  spacer shortened by `frames`): it moved by whole rows, and a fractional
  screen scale rounds rows (see Traps).
- **A pulsing filled disc or Herdr's spinning arc** for working: the
  user chose the ring with a fading core over both, side by side live.

## Traps

- **A popup whose content is all `absolute` shows nothing:** Herdr sizes it
  from in-flow content. `popupFrame` keeps the box in flow and only the
  shadow absolute.
- Popups never appear in `herdr-app shot`, not even in a headless compositor
  capture; check them by eye.
- `herdr-app check` writes `gpui-kit.d.ts` and `jsconfig.json` into the mod
  folder; delete them afterwards.
- **At a fractional screen scale (about 1.15) a mark that moves by rows
  can't hold still:** the old spinner strip's blank-line spacer rounded, so a
  frame landed a row off, bobbing and showing a row of the frame next to it.
  A blank art row under every frame (`2a96e7e`) hid the neighbour but not the
  bob, so the working mark now animates only opacity (see Decisions).
- **Changes opens the first file itself**, so its "no file picked" scene
  shows only after a list change leaves nothing selected; two changed files
  are not enough to see it.
- **`herdr-app check` shows only the states of an empty context:** Changes
  and Files "No folder" and the new-tab menu's checking line. The other
  scenes and marks show only live.
- **At a fractional scale a label as wide as its text can wrap or cut**
  ("Wra" / "p", "Worki…"): every chip, badge, button and menu row is
  `whitespace_nowrap`, and a fixed short label never `truncate`s
  (`2a96e7e`).

## Open

- Herdr's text renderer adds sub-pixel colour fringes to all text; Pixel
  glyph edges stay on whole pixels, but the fringes cannot be turned off from
  a mod.
- The first time the + menu opens, its agent cache is empty and it sizes for
  one row; a longer list then scrolls.
- Empty scenes seen live (2026-12-16): Changes with nothing to commit, at
  zoom 1 and 1.3, and with Creatures off. Not seen live yet: Changes with no
  file picked (see Traps), Files "No folder" and an empty tree, and the
  empty Agents sidebar.
