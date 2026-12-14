# Recent spaces

A space that closes, by `ctrl-d` on its last shell or on purpose, shows
under a folded "Recent" heading at the bottom of the open sidebar's spaces
list, with its own mark and name. A click makes it again on its machine, in
its folder, with its name when it was named, its colour and its icon. A `×`
clicked twice forgets it. Code: `mods/meadow-sidebar/recent.js` (the rules,
no imports: `RECENT_MAX`, `MATCH_MS`, `ICON_FILE`, `recentKey`, `everyMachineReady`,
`readRecent`, `record`, `adopt`, `settle`, `forget`, `picturesInUse`),
`mods/meadow-sidebar/spaces.js` (`SpaceList.rows`, `checkIcons`,
`recentSection`, `recentRow`, `reopen`, `arm`, `disarm`, `forgetRecent`,
`spaceMark`), `mods/meadow-sidebar/trash.svg` and the pixel `trash` icon
(`mods/meadow-pixel/art-src/icons.py`); proof:
`node scripts/sidebar-check.js`. Work: `38178f4`.

## Decisions

- **A Meadow-owned Recent list, not a lock** (user, 2026-12-14). Herdr has
  no hook that stops a space from closing: the last shell exiting closes
  its pane, tab and space, and nothing is asked. Herdr's own `recent` is not
  readable by mods and keeps only name and folder. A reopened space gets a
  new id, and `space.colors` and `space.icons` are keyed by id, so the look
  has to be kept somewhere else.
- **Shared `space.recent`:** a list, newest first, at most 8 (`RECENT_MAX`),
  each key once; an entry is `{ id, machine, folder, name, named, color,
  icon, closedAt }`. `readRecent` reads it defensively and drops any entry
  whose icon is not a file directly under `space-icons/`.
- **The key is machine + live folder + shown name** (`recentKey`). The live
  folder is the space's first terminal's current folder, else Herdr's
  `folder`, the rule the sidebar already uses for a space's place. Herdr's
  `folder` is where the space was made, often the folder of the terminal
  focused when `+` was pressed, not where the space works. Spaces in one
  folder with different names are separate entries.
- **Shared `space.seen`:** a snapshot of the open spaces at the last guarded
  pass, `{ [id]: { machine, folder, name, named, at } }`, `at` being when the
  id first showed (0 for spaces in the very first snapshot). Shared, not per
  copy, so every sidebar copy agrees on what closed, and a space closed while
  Meadow was not running is still recorded. It is rewritten only when it
  changes: a space opens, closes, is renamed or its first terminal changes
  folder.
- **Closes count only under the pruning guard** (`everyMachineReady`: spaces
  listed, every machine connected and its layout loaded), so a disconnected
  or loading machine never records anything. `settle` records the closed
  spaces before pruning the rest, in one pass, so their colour and icon move
  into the entry before `space.colors` and `space.icons` lose them. An id
  already in the list is never recorded twice.
- **Closing the only space is recorded once another space exists**: the
  guard needs at least one space listed.
- **A match only while a space is new** (user, via the contract amendment,
  2026-12-14): a space that showed up in the last 5 s (`MATCH_MS`) with an
  entry's key takes its colour and icon, and the entry leaves Recent, but
  only from an entry that closed by the time the space showed. A space
  already open when a sibling with its key closes, even one a few seconds
  old, keeps its own look, and the sibling shows in Recent.
- **Match and reopen replace the assigned colour**; an entry saved with no
  colour changes nothing (`adopt`).
- **Reopen, one at a time:** it checks the machine is connected, and the
  folder exists (`test -d`, on that machine); an entry with no folder goes
  home (`home()`, or `$HOME` read with `sh` on another machine). Then
  `space.new` with the machine, the folder and, only when it was named, the
  name. The first new space on that machine takes the entry's look and the
  entry leaves. If none shows within 10 s, or a check fails, a "Space not
  reopened" notification says why and the entry stays.
- **Pictures stay while an open space or an entry names them**
  (`picturesInUse`); `checkIcons` deletes one only once neither does, so a
  forgotten entry's picture goes, as does one pushed past 8 or replaced by a
  later close with the same key.
- **Forget takes two clicks.** Hovering a row shows a `×`; the first click
  arms it: a trash icon in the theme's red (`ansi1`; the theme has no error
  colour) with the tooltip "Click again to forget". The second click
  forgets. It disarms after 3 s, when the pointer leaves the row, or when
  another row arms. Clicking the row itself reopens, never forgets.
- **The section:** a heading in the machine headers' size and colour with a
  clock icon, the count and a chevron, then rows drawn with the open rows'
  marks (`spaceMark`), nowrap in Pixel. The fold is kept in localStorage
  `recent.open`, folded at first. Hidden while the list is empty; not in
  the rail.

## Rejected

- **A lock, a respawning shell or an anchor tab:** Herdr gives no way to
  stop a close, and a hidden tab would change every space.
- **Reading Herdr's `recent`:** mods can't, and it has no colour or icon.
- **Restoring tabs, splits or agents:** a reopened space starts with one
  fresh shell.
- **Matching spaces already open:** two spaces in one repository share a
  key, so one closing would repaint the other.
- **A one-click forget:** too easy to lose an entry by aiming at the row.
- **Recent in the rail or the command palette.**

## Traps

- **`herdr-app check` has empty shared state**, so the section never
  renders there. Its spec is checked with a seeded scratch copy: the
  `let recent = …` and `recentOpen` lines in `spaces.js` replaced.
- **`install.sh` copies tracked files only**, so `recent.js`, `trash.svg`
  and `mods/meadow-pixel/icons/trash.svg` must be `git add`ed before
  installing.
- **Popups and hover never show in `herdr-app shot`**: the `×`, the armed
  trash and its tooltip can only be checked by eye.
- **Merging Herdr's `sheet-side` changes:** `recent.js` and `trash.svg` are
  the mod's own, but these spots in `spaces.js` differ from upstream and
  conflict if Herdr edits them: the imports, `spaceMark` in `row`, the
  constructor's Recent state, `rows()` (the guard, `settle`, the reopen
  claim, the writes and the appended section), `ordered`'s `locations`
  parameter and `checkIcons`' kept set.
