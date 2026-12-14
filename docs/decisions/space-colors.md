# Space colours

A space's colour is one of six fixed colour-blind-safe presets (Okabe-Ito)
or any hex colour typed into the Color section of its right-click menu. The
section shows the presets in one row, plus the space's own colour as a 7th
swatch when it is no preset, and a field under them that takes `#rrggbb` or
`#rgb`. Colours look the same in both Space marks modes and every theme;
spaces still holding a colour of the old theme-following swatches move to
the matching preset once. Code: `mods/meadow-sidebar/colors.js` (the rules,
no imports: `PALETTE`, `DEFAULT_COLOR`, `LEGACY`, `parseHex`, `fillOf`,
`migrateColors`, `assignColors`, `swatchesFor`, `letterColor`),
`mods/meadow-sidebar/menus.js` (`openColors`, `closeColors`, `focusField`,
`chooseColor`, `KEYS`, the swatch row and field in `render`) and
`mods/meadow-sidebar/spaces.js` (`SpaceList.rows`, `letterMark`, `menu`);
proof: `node scripts/sidebar-check.js`. Work: `5dd33c7`.

## Decisions

- **Six fixed presets, in this order:** orange `#e69f00`, sky blue
  `#56b4e9`, bluish green `#009e73`, yellow `#f0e442`, blue `#0072b2`,
  reddish purple `#cc79a7`. Vermillion is left out: under red-green colour
  blindness it is too close to orange (user, 2026-12-14).
- **No theme colours.** Marks, dots, picture tiles and swatches draw the
  stored hex in both Space marks modes and every theme; nothing reads the
  theme's `ansi*` colours for a space, and the one strong colour per hue
  that stood in for them under a letter is gone.
- **The letter rule stays:** near-black `#1b1b1b` on a fill whose relative
  luminance is over 0.18, white otherwise (`letterColor`), now for every
  fill. On the presets: orange 7.65:1, sky blue 7.46:1, bluish green
  5.03:1, yellow 13.03:1 and reddish purple 5.63:1 in near-black; blue
  5.19:1 in white. The swatch's check mark uses the same colour, so it shows
  on any custom colour.
- **Old theme colours draw as their preset at once and are written once.**
  `fillOf` maps a stored `ansi6`, `ansi3`, `ansi4`, `ansi5`, `ansi2` or
  `ansi1` to sky blue, yellow, blue, reddish purple, bluish green or orange
  (`LEGACY`, a `Map`, so `toString` and the like are no tokens), so no space
  ever shows a theme colour and the menu checks the right preset.
  `migrateColors` rewrites `space.colors` in `rows()`, under the guard that
  records closed spaces into Recent before pruning the rest
  (`everyMachineReady` in `recent.js`; see `recent-spaces.md`), with the
  same single write, only when something changed. It lowercases hex and
  drops anything it cannot read, so `space.colors` holds only lowercase
  `#rrggbb`.
- **The old fixed colours stay** (gold `#b8860b`, sky `#2b8fc4`, rose
  `#c43d52`, lime `#6a9a1f`, brown `#8a6142`, slate `#5b6b80`): they are
  hex already, so they become custom colours, shown as the 7th swatch.
- **A space with no colour shows sky blue** (`DEFAULT_COLOR`), the preset
  the old default cyan moves to, so `~` keeps its hue.
- **New spaces get the least-used preset**, ties to the earliest from
  orange; only exact preset hex counts, custom colours toward nothing. `~`
  is never given one, as before.
- **The field sits under the swatches.** Enter applies a valid value and
  closes the menu; anything else shows "Use #rrggbb or #rgb" under it,
  leaves the colour and keeps the menu open, and the note goes on the next
  change of text or when the section closes. Esc in the field closes the
  Color section, the keyboard back to the menu (user, 2026-12-14). Typed
  values are trimmed, `#` optional, any case, `#rgb` doubled to `#rrggbb`.
- **The field is never focused on its own**, so Left and Right stay the
  swatches'. Tab while the section is open, or a click, puts the keyboard in
  it, the text all selected. It shows the space's colour as `#rrggbb` each
  time the section opens.
- **Tab and Esc are bound, with fallbacks.** `tab` is bound to
  `meadow_sidebar::color_field` in `MeadowSidebarColors`, a key context on
  the menu only while the section is open, and `escape` to
  `meadow_sidebar::color_close` in `MeadowSidebarColorField > Input`, the
  field's wrapper. The menu's `on_key_down` handles Tab and, while typing,
  Esc too, calling the same methods, which do nothing the second time. A
  wrapper's key handler may never see an input's keys, so neither path is
  trusted alone.
- **While the field has the keyboard the menu ignores every key but Esc**,
  so Enter, Up, Down, Left and Right are the field's and never fire twice.
- **The custom swatch** (user, 2026-12-14): a colour that is no preset shows
  as a 7th swatch, checked, its hex as name and tooltip; Left and Right reach
  it, and choosing it changes nothing and closes the menu. A choice writes
  `space.colors` only when the value differs and the space still exists.
- **One row of 24 px cells**, a 16 px swatch in each, 3 px apart: seven fit
  in the menu's 194 px (186 px). Swatch ids are `swatch-0` to `swatch-6`.
- **The space menu is 216 × 350, 360 in Pixel**, room for the most items
  (a linked worktree with an icon) and the open section with its note.

## Rejected

- **A colour picker, `rgb()`, alpha and named colours:** a hex field and six
  presets cover it.
- **Presets that follow the theme:** a theme can make them too pale under a
  letter or too alike, the reason the old palette needed strong stand-ins.
- **Focusing the field when the section opens:** it would take Left and
  Right from the swatches.
- **Typing a hex anywhere in the menu to start the field:** the menu's keys
  stay its own.
- **Esc only leaving the field, the section staying open:** one Esc closes
  the section, the next the menu.

## Traps

- **`InputState.new` only in an action handler** (`openColors`), never in
  `render`: it needs a live host call. The field is made the first time
  the section opens and kept while the menu lives.
- **Key bindings live in Herdr's app keymap until a restart.** They are
  bound once under `Symbol.for("meadow-sidebar.keys.v1")`; when the
  bindings change, bump the name, or running apps keep the old ones.
- **`install.sh` copies tracked files only**, so a new file such as
  `colors.js` must be `git add`ed before installing.
- **Popups never show in `herdr-app shot`**: the Color section can only be
  checked by eye.
- **Merging Herdr's `sheet-side` changes:** `colors.js` is the mod's own and
  `scripts/upstream-merge.sh` never touches it, but these spots differ from
  upstream and conflict if Herdr edits them: in `spaces.js` the palette
  block, the colour lookup, the fill line in `grouped` and the colour
  counting in `rows()`, now beside `settle`; in `menus.js` the imports, the
  Color item in `spaceItems`, `chooseColor`, the key handler in `render`
  and the swatch row.
