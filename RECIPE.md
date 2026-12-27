# Meadow

A solid, dark Herdr window in three cards (sidebar, work area, Files/Changes
panel) on a near-black frame, with a sky-blue border on whatever has the
keyboard. Under the terminals a 58 px pasture card holds a 54 px strip with one
small pixel creature per agent; its pose tells the agent's state without
relying on colour, and behind it the sky follows the clock and the local
weather. Everything is drawn on the creatures' 2 px grid: square corners,
2 px borders, a pixel font and pixel icons.

![Meadow](preview.png)

## What you see

Left to right, with 8 px of frame (`#0b0d11`) around and between everything,
and square corners on every card and pane:

- **Sidebar card**, 300 px wide (44–480), folding to a 60 px rail (76 on
  macOS), background `#181b21`, 2 px border `#3a4150`:
  - a 46 px top row: search/run box and sidebar button (Herdr's `sheet-side`
    top);
  - **Spaces**: each space with a coloured letter mark (`G`, `W`, `F`), or the
    picture chosen as its icon; the list is only as tall as its rows (at most
    60% of the column). Space rows are 44 px on two lines: the name, then
    repo · branch and ahead/behind, so neither cuts the other short.
    Worktree rows are 36 px on one line. Space marks (letter or picture) are
    32 px in the list, the height of both lines, with the letter at 24 px;
    24 px on the rail. Colour-mode dots are 12 px in the list and 16 on the
    rail, square;
  - right under the last space, a hairline, then **Agents** with a count and
    a sort button, grouped as Needs you, Done, Working, Idle (folded); each
    row is 36 px: the agent's creature (16 px), `space · tab`, an age (`<1m`)
    and a mark. Helper rows are 32 px;
  - section headers (Spaces, Agents, agent groups, machine groups) are 32 px
    with a 2 px rule under them; loading and "New space there" rows 32;
  - a 32 px footer: the machine ("This computer") and settings.
- **Work card**, the rest of the width, same colours, 2 px border, 8 px side
  padding:
  - a 46 px tab bar: each 36 px tab with its program icon, name and a status
    mark; on the right Files and Changes toggles and the window buttons
    (Linux and Windows; macOS keeps its traffic lights at 12, 16);
  - the panes of the active tab, each its own square frame with a 2 px
    `#3a4150` border, 8 px apart; the focused pane's border is 2 px of the
    accent `#56b4e9`, the others are veiled 30%. Each pane has a 36 px
    header: icon, name, folder (dim), a status mark, with a 2 px divider
    under it. The terminal background is `#14161b`, fully opaque, padded
    6 px top/bottom and 18 px left/right;
  - 8 px gap, then the **pasture**: a 58 px card with a 2 px border, so the
    strip inside is 54 px, then 8 px to the card's bottom edge.
- **Panel card** (hidden until Files or Changes is clicked), 625 px (280–900),
  2 px border: a stack of Files and Changes.
- Dividers between cards are 8 px and invisible until hovered (`#56b4e940`)
  or dragged (`#56b4e980`).
- Theme `okabe-ito-night`: background `#14161b`, text `#d4d8e0`, accent and
  working `#56b4e9`, needs you `#e69f00`, done `#1fb58a`, idle `#7c8494`,
  cursor `#e69f00`; the 16 ANSI colours are the Okabe-Ito set with an orange
  red `#e0703a` and a blue-green `#1fb58a`.

The rest of the look:

- Icons 14 px, drawn from 7×7 art at 2 px per art pixel; marks 14; program
  icons 16.
- Text 16 px on a 16 px line in Pixel Operator; section headings in its Bold;
  Pixel Operator 8 only for the letters in space marks.
- Rows are square; hover and selection stay flat fills, and a selected or
  focused row also gets a 2 px accent border (others a clear one, so nothing
  moves).
- Every menu is square: Meadow's popups (space, machines, agents sort,
  hidden-tabs, tab, terminal and new-tab menus) open frameless and draw a
  2 px border and a hard 2 px shadow down and right; inside, 5 px padding,
  32 px rows, 2 px separators.
- The terminal's right-click menu is opened by Herdr in its own rounded frame
  (220 × 260); it reopens itself frameless at the same place, 224 px wide
  (the widest row, "Split right" with "Ctrl Shift Enter", needs 222) and as
  tall as its items.
- Changes panel: the heading, the "N files" chip, the +/− totals, file rows
  and notes in the pixel font, square, 2 px rules and borders; the open
  file's row gets the selected fill and a 2 px accent border; the commit box
  and Commit button square with a 2 px border on the box. The diff keeps the
  terminal font.
- Empty panels show a still scene: the Puff (32 px, 60% opacity, as on the
  empty pasture) centred in the area with the text under it. "No uncommitted
  changes": sitting with a check bubble; "Select a file to view its
  changes": standing; "No folder" (Changes and Files) and "No files": asleep
  with a `z`; the wide sidebar's empty Agents text: asleep with a `z` under
  the heading, the text centred and wrapping. With Creatures off they keep
  their plain text. Errors and one-line states stay text.
- Loading lines ("Loading changes", "Loading files", "Loading file",
  "Searching", the space list's "Loading" and its rail cell, "Checking
  installed agents") end in the loading mark in place of "…": three 2 px
  dots with 2 px gaps, that light one after another and go out again every
  1.2 s.
- Herdr's frame (rounded) stays on the toast (reopening it would take it out
  of Herdr's notification handling) and on Herdr's own windows: the worktree
  and machine dialogs, Settings.

**The pasture**, inside its 54 px:

- a sky gradient by time of day (from the machine clock): dawn 04:45, day
  06:15, dusk 17:30, night 19:00; tinted with the accent, orange and pink at
  low alpha, greyer under cloud;
- a 9×9 art-pixel sun crossing in an arc from 05:15 to 18:30, a 7×7 moon from
  18:45 to 05:00, stars at night (one per 120 px, every other one twinkling);
- two to four pixel clouds drifting slowly (four to eight minutes there and
  back), six darker ones under a grey sky;
- weather from Open-Meteo: clear, overcast (grey sky, sun as a glow), fog (a
  breathing mist band and low clouds), drizzle and rain (falling streaks),
  snow (swaying flakes), storm (heavier rain and a faint flash about every 11
  seconds);
- on clear nights (or with no weather known) fireflies, one for each 100 px in
  the lower two thirds, in front of the flowers and behind every creature: a 2 px
  point in `#7fe0b0` with a `#1fb58a` glow at 32%, fading in and out every 3 to 6
  seconds, dark for almost half of that, and drifting 14 px across and 6 px up
  and down; and once or twice an hour a shooting star in front of the clouds, a
  17×6 streak with a pale head and a fading blue tail, falling 150 px left and
  32 px down in 0.9 seconds;
- by day, when rain clears, a rainbow in front of the clouds: one whole arch, 82×24,
  of six bands at 45% opacity, in the middle of the half away from the sun; it fades
  in and out over a minute and is gone after about 15; none on a strip under
  328 px;
- a ground line in `#1fb58a44` with grass tufts every ~70 px;
- the day's flowers on it, in front of the grass and the weather, behind every
  creature: 9×9 art (18 px) at 85% opacity, places 24 px apart from 4 px in;
  three kinds, each with its own outline (daisy, a ray of petals; tulip, a cup;
  bell, hanging from a bent stem), as a sprout, a small flower or in full bloom
  (at most 7 art px tall); grey, pinks and dark green, never the needs-you or
  done colours;
- the creatures, at 2 screen px per art pixel: a 16×16 body (32 px) standing
  on the bottom edge, and a 12×12 speech bubble (24 px) at its head. The
  creature of the pane you are in has a downward pointer in the accent colour
  above its head (a stepped triangle 6, 4 and 2 art px wide in 3 rows, in a
  1-art-px outline in the theme background, its fill two rows above the
  tallest heads, one clear row between the outline and the heads) that hops
  with it, and draws above the other
  creatures, below creatures walking off and the line-up. Thirty-two
  fictional species, each with one fixed palette from the theme and its own
  outline: Puff (woolly, curly-horned), Capling (mushroom on stilts), Noodle
  (long and low), Wisp (a small ghost), Nook (a house on legs, its window is
  the face), Sprig (a walking seed), Flap (tiny, big leaf ears), Peep (a round
  chick, beak and stub wings), Pinch (a crab, claws held up), Prickle (a
  cactus, arms bent up, a flower on top), Wick (a candle in its dish, the
  flame out when it sleeps), Plod (a turtle under a domed shell), Bristle (a
  hedgehog, a dome of quills), Bumble (a striped bee with wings), Cairn (three
  stacked stones, pebble hands), Ember (a fox kit, a brush tail curled up its
  side), Hoot (an owl, ear tufts and a hooked beak), Bolt (a small robot, an
  antenna and a panel), Ribbit (a squat frog, eyes in bumps on top), Lop (a
  bunny, one tall ear and one folded), Brew (a teapot on legs, spout and
  handle), Twinkle (a five-pointed star on little feet), Gill (an axolotl,
  gill fronds on each side), Inky (an octopus, four tentacles curling out),
  Flit (a light grey bat, pointed ears and wings held out and down), Gourd (a ribbed
  pumpkin, a curly stem and one leaf), Bramble (a bear cub, round ears and a
  light muzzle), Coil (a snail from the front, its eyes on stalks beside its
  spiral shell), Glow (a lantern on legs, its lit window is the face), Frost
  (a cupcake, frosting and a cherry on a ribbed wrapper), Luna (a crescent
  moon tipped back on little legs), Ding (a bell, the clapper between its
  feet). A new agent's species is
  picked at random from those no agent on the strip has yet (any of them once
  every species is taken), and it keeps that species while it lives. Once it
  ends and its creature has walked off, the species is forgotten, so the next
  agent on that address (the same shell, or `t1` again after the core
  restarts) gets a new pick.
- With no agents: one Puff dozing in the middle at 60% opacity.

## How it behaves

- **Agent states**, the same in every place they show:
  - working: a spinner in the sidebar row, tab and pane header (the idle
    ring with a filled core that fades in and out); the creature
    roams the strip right of the needs-you line on its own stretch, at its
    own pace and way round (two-frame walk), passing the others, so no two
    walk alike, and now and then does a small happy skip (4 px); it sets off
    from its own spot in its slot and, when its agent stops working, walks
    back there;
  - needs you (blocked): an orange `!` badge in the sidebar and tab, never just
    a dot (a pixel tile with the `!` knocked out, which also replaces the
    "Needs you" pills in the sidebar row and pane header); the creature
    stops, faces front and shows a yellow `!` bubble that
    pulses gently, and hops about every 5 s. Until you look at it (go to its
    pane or click it), it walks to the left end of the strip, keeps its `!`
    bubble and waves (two frames); then it walks back and stands, pulsing
    and hopping as before. Several line up by when they started, and while
    any waits in line the other creatures move over to make room, so none is
    hidden unless the strip is nearly full (a home slot never shrinks below
    one creature's width). While any is unseen, the strip's top edge blinks
    in the needs-you colour about once a second. One already needing you at start
    is unseen unless you are in its pane; one whose pane you are in as it
    starts needing you is seen at once. After 10 minutes without a break
    (looking does not restart the count) the creature sits instead of standing
    or waving, shows a yellow hourglass bubble instead of the `!`, pulsing
    alike, and does not hop; on the way it trots. If you had looked by then,
    it is unseen again, once per wait: it walks to the line and the edge blinks,
    and after the next look it goes home and stays. Not if you are in its pane
    at that moment. The change shows at the strip's next minute tick or redraw;
  - done: a blue-green pixel check; the creature sits with a
    ✓ bubble and hops (8 px)
    about every 10 s for as long as it is done;
  - idle: a hollow ring in the sidebar row (tabs and pane headers show
    nothing); the creature sleeps with a big and a small floating `z`.
- No two creatures are ever in the air at once: hops take turns, and with many
  creatures each hops less often, but at least once a minute (a long waiter
  never). Only the body
  hops, with the focus pointer above it; bubbles stay put.
- Creatures notice each other: when a new agent's creature appears, its awake
  neighbours each hop once to greet it; when an agent turns done, its awake
  neighbours each do one small skip. Each takes its turn within about 10 s,
  about 3 s more for each earlier greeting or cheer still waiting; one that
  would wait over 30 s is dropped. A finisher (working to done, or to idle
  while its tab is on screen) jumps once with a small sparkle in the kept slot. A
  new agent's creature walks in from the nearer edge; an ended agent's
  creature waves and walks off the nearer edge, and is not clickable on its
  way. None of these as the strip starts or comes back.
- Each finish (the same rule as the jump) plants a sprout at the place nearest
  to the middle of the creature where it then stands, or moves the flower there
  up a stage. In full bloom already: the nearest place that is not. All in full
  bloom: nothing. A creature behind `+N` or on a hidden strip gets a random
  place that is not in full bloom. The kind is random and never changes. The
  flowers clear at dawn (04:45), so late work stays with its evening; they
  outlast a restart, Creatures off and on, and the agents themselves. A
  narrower strip hides those past its right end until it widens.
- Creatures share the strip's width, at least 60 px each. If more agents than
  fit, the ones that need attention stay (needs you, done, working, idle) and
  a `+N` chip on the right lists the rest in its tooltip.
- Hover a creature: `agent name · space (state)`. Click: shows that agent.
- Clicking a space, tab or agent selects it; the sidebar button folds the
  sidebar to a 60 px rail (76 on macOS) or hides it, per the option; folds of
  the agent groups are kept per layout. Expanding it again brings back the
  width it had; a width the person dragged to stays.
- **Space colours**: a space's right-click menu has Color, with 6 swatches
  in one row, names as tooltips: orange `#e69f00`, sky blue `#56b4e9`,
  bluish green `#009e73`, yellow `#f0e442`, blue `#0072b2` and reddish
  purple `#cc79a7`, the Okabe-Ito set without vermillion, which is too close
  to orange under red-green colour blindness. They look the same in both
  Space marks modes and every theme, and a letter on any colour is white or
  near-black, whichever reads better (5.0:1 or more on every preset). Left
  and Right walk the swatches, wrapping; Enter or a click applies one and
  closes the menu. Under them a field shows the space's colour as
  `#rrggbb`; Tab or a click puts the keyboard in it. It takes `#rrggbb` or
  `#rgb`, with or without `#`, in any case; Enter applies it and closes the
  menu, and anything else shows "Use #rrggbb or #rgb" under the field until
  the text changes. Esc in the field closes the Color section; Esc again
  closes the menu. A colour that is not a preset shows as a 7th swatch,
  checked, its hex as tooltip. Spaces coloured with the old theme swatches
  move once to the nearest preset (cyan to sky blue, yellow to yellow, blue
  to blue, magenta to reddish purple, green to bluish green, red to orange);
  the old fixed ones (gold, sky, rose, lime, brown, slate) stay as custom
  colours. New spaces get the least-used preset; a space with none shows sky
  blue.
- **Space icons**: a space's right-click menu has Icon, which opens the
  system file picker. The chosen SVG, PNG, JPEG, GIF, WebP, BMP, TIFF or ICO
  file is copied into Herdr's folder and drawn in place of the space's mark,
  in the list and on the rail, in both Space marks modes: on a square tile the
  size of the letter mark (32 px in the list, 24 on the rail) in the space's
  colour, the picture 2 px inside it, square, so every logo shows the same
  outline. A second pick replaces it; Remove icon brings the emoji,
  letter or dot back. Any other file, or a copy that fails, leaves the space
  as it was and shows a notification. Closing the space moves its picture
  into its Recent entry; the picture is removed once the entry is forgotten,
  pushed out or replaced by a later close with the same key, and no open
  space uses it.
- **Recent spaces**: a space that closes (`ctrl-d` on its last shell, or on
  purpose) shows under a "Recent" heading at the bottom of the open
  sidebar's spaces list, with its mark (colour dot, letters or icon, as an
  open row) and its name. The heading shows a clock, the count and a
  chevron; it starts folded, its fold is remembered, it is hidden while the
  list is empty and never shown on the rail. An entry is one machine,
  folder (the space's first terminal's current folder) and shown name: a
  close with a key already listed replaces that entry and moves it to the
  top. The 8 most recent are kept. Closes only count while every machine
  is connected and its layout loaded. A click on a row makes the space
  again on its machine, in its folder, named if it was, with its colour and
  icon, and the row goes; if the machine isn't connected, the folder is
  gone or no space shows within 10 seconds, a "Space not reopened"
  notification says why and the row stays. A space that opens with an
  entry's key, however it was opened, takes its colour and icon within its
  first 5 seconds and the row goes; a space already open when another with
  its key closes keeps its own look.
  Hovering a row shows a `×`: the first click turns it into a red trash with
  the tooltip "Click again to forget", the second forgets the entry. It goes
  back to `×` after 3 seconds, when the pointer leaves the row, or when
  another row's `×` is clicked. It is all square and on one line, like the
  rest of the sidebar.
- **Files panel**: a tree of the focused pane's repository, from its top
  folder (outside a repository, the pane's folder), with open files as
  tabs under its heading. The first tab is the tree: a small square with the
  folder icon, the root folder's name as its tooltip, fixed at the strip's
  left and never closed. A single click on a file previews it in one
  temporary tab (its
  name underlined), which the next single click replaces; a
  double-click on the file or on that tab keeps it. An open file is never
  opened twice, only shown. At most 8 file tabs: one more closes the least
  recently used. File tabs show the whole name and the ×. × or a middle-click
  closes a tab; closing the shown one shows the last one used, or the tree.
  When the file tabs don't fit, they scroll sideways beside the tree tab and
  the shown one comes into view. Drag a file tab onto another to move it
  there: a line on that tab shows the side it lands, and the tabs between
  shift by one; the tree tab stays first. Held at either end of the file
  tabs, a dragged tab scrolls them that way, a tab at a time. Right-click a
  file tab for Close, Close others, Close to the left, Close to the right and
  Close all; an item with nothing to close is dimmed, and when the shown tab
  closes the right-clicked one shows (the tree after Close all). Each tab
  keeps its scroll (source and formatted Markdown each), cursor and Markdown
  view while open. A `cd` within the repository changes nothing in the
  panel; a terminal in another repository brings that one's tree and tabs.
  Each repository (per machine, the same in every space) keeps its open tree
  folders and its tabs, in their order, across restarts, for the 64 most
  recently visited. Files and folders Git ignores show dimmed in the tree,
  and so do folders that ignore themselves with their own `.gitignore`
  (`.venv`, `.pytest_cache`), with everything inside them; any other folder
  stays bright even when all it holds is ignored, and untracked files keep
  their green A.
  Markdown shows formatted, with a **Source** chip to see the text; other
  files show as read-only code with a **Wrap** chip (soft wrap, on by default,
  for every tab). Both choices are remembered.
  **F12** in a file shown as source searches the repository for the word at
  the caret (whole word, case-sensitive; letters, digits, `_` and `$`), or
  for the selected text as written when it is on one line. When exactly one
  matching line looks like where the name is defined (JS/TS, Dart, PHP,
  Python, Go, Rust and Kotlin), the file opens there in a kept tab, caret on
  the name, unless F12 was on that definition itself, which lists its uses.
  Otherwise the matches take the editor's place: a header with the
  text, the count, an **Ignored** chip (off for every new search; on, it
  searches the files Git ignores too) and a ×, then the matching lines
  grouped by file, definitions first, at most 200. A click on a line opens
  it the same way; Esc, the × or showing another tab or the tree closes the
  list. A caret on no word, a selection over lines, no matches and a
  missing ripgrep each say so there. After the first step, **←** and **→**
  chips left of Wrap, and Alt-Left and Alt-Right in the editor, go back and
  forward through the files shown (jumps, tab clicks, tree opens, links)
  like a browser, up to 50 per repository (or folder, outside one), for as
  long as Herdr runs. **Ctrl-F** in a file opens that tab's find box under
  the tab strip (formatted Markdown shows its source for that tab): typing
  selects the first match, case-insensitive, at or after the caret, and the
  box reads "k of N" or "No matches". Enter hands the keyboard to the
  editor, where Enter and Shift-Enter step down and up from the selection
  with wrap, and Esc (or ×) closes the box with the match left selected, so
  F12 searches it; Ctrl-F with the box open goes back to its field. Each tab
  keeps its own box: another tab, the tree, the results or another
  repository only hide it, and it shows again as it was; closing the tab
  forgets it. Find steps 10 lines or more apart are ← and → steps, and so is
  where the caret was before a step when that was 10 lines or more away; ←
  back to such a step shows the box with its match.
- **Changes panel**: the uncommitted files of the focused pane's repository
  with their +/− counts; click one to see its diff. A message and **Commit**
  commit them all.
- **Ctrl-click a file path** in a terminal (with an optional `:line`): the
  Files panel opens it in a kept tab, at that line (as source). Folders,
  images, media, archives, PDFs and remote paths go to the usual opener.
- **Notifications**: Herdr's toasts, bottom right. While the window isn't
  active, each one also goes to the desktop through `notify-send`, with no
  button. A notification about an agent shows its creature (32 px), in the
  pose the strip shows for its state, in the toast and on the desktop.
- **Agents list**: each agent row's icon is its creature (16 px), always
  standing; the row's tooltip adds
  the harness's name. With Creatures off, or before the pasture has given the
  agent a creature, the row shows its harness icon as before. Helper rows keep
  their harness icon; clicking the icon still folds or shows helpers. The
  folded rail shows the same creature, by the same rule.
- **Options** (Settings > Look): Sidebar button (fold to rail / hide), Space
  marks (letter / colour), Helpers (shown / folded), Creatures (hides the
  strip and its gap), Weather (no weather and no requests when off).
- Animation is all native (`loop`, `frames`, `transition`). One script timer
  ticks once a minute for the clock and, every 30 minutes, the weather; it
  stops while the window is hidden or the strip is off.
- Extra, `resize`: bound to a key, it opens a small popup at the top; arrows
  or `h j k l` move the focused pane's border by 40 px (shift: 120), `Esc` or
  `Enter` closes it.

## Built from

- `layouts/meadow.json` (cloned from Herdr's `main`): root `row`, padding 8,
  background `canvas`, `theme: okabe-ito-night`, `colors` overriding
  `background #14161b`, `canvas #0b0d11`, `chrome #181b21`,
  `border #3a4150`; `terminal_opacity: 1`, `window_blur: false`,
  `titlebar: none`, `link_handlers: ["meadow-files"]`,
  `toast: "meadow-toast"`, `terminal_menu: "meadow-menu"`,
  `preview: layouts/meadow.svg`, the five `options`. No option's `set`
  holds the sidebar's width (that would lock its fold, hide and drag).
  - `sidebar` column (chrome, border 2, radius 0, 300 px, 44–480): `sidebar-top` block
    `meadow-sidebar {part: "top"}` 46 px with `window_drag`;
    `sidebar-lists` block `meadow-sidebar {part: "lists"}`;
    `sidebar-footer` block `meadow-sidebar {part: "foot"}` 32 px.
  - `workspace` row: `work` column (chrome, border 2, radius 0, padding
    [0, 8]) with `tabs` block `meadow-tabs` 46 px (`window_drag`), `main`
    block `{tab: "active", pane: {...}}` with header mod `meadow-pane` (36
    px, `program_background`), pane border 2 `border`, focus 2 `accent`,
    veil 0.3, radius 0, gap 8, `lone: true`; `pasture-gap` 8 px;
    `pasture` block (mod `pasture`, 58 px, border 2, radius 0); `work-bottom`
    8 px. Then the hidden `panel` column (border 2, radius 0) with a stack `panel-body` of
    `meadow-files {bare: true}` and `meadow-changes {bare: true}` (id
    `changes`, which the tab bar's Changes button and `workspace.panels` use).
  - The Creatures option's `off` value hides `pasture` and `pasture-gap`.
- Mods (the `meadow-*` ones are `mod.clone`s of Herdr 0.1.21's, so their
  `mods/<name>/` paths and overlay names carry the new name):
  - `meadow-pixel` (Meadow's own): the Pixel Operator fonts (`fonts/`, four
    TTFs and their licence; Herdr loads `fonts/` from any mod folder), the
    pixel icons (`icons/*.svg` and the manifest `icons.js`, generated by
    `art-src/build.py` from the grids in `art-src/icons.py`; one, `trash`,
    is Meadow's own with no Herdr counterpart), the canonical
    `pixel.js`, and a `main.js` specimen view, "Meadow pixel kit" (fonts,
    every icon, the four marks, a "Show a toast" button).
  - `pixel.js`: the constants `FONT`, `MARK_FONT`, `TEXT` (16), `LINE`
    (`"16px"`), `ICON` (14), `BORDER` (2), `SHADOW` (2), `CLEAR`, and
    `pixelText` (body), `headText` (headings, bold), `markText` (space-mark
    letters, `MARK_FONT`), `pixelIcon`, `spinner`, `statusMark`,
    `sceneArt`, `emptyScene`, `DOTS`, `loadingMark`, `loadingLine`,
    `popupSize`, `popupFrame`. A mod can't
    import another mod's file, so each of `meadow-sidebar`, `meadow-tabs`,
    `meadow-pane`, `meadow-files`, `meadow-changes`, `meadow-toast`, `meadow-menu` and `meadow-new-menu` keeps a byte-identical
    copy of the one in `meadow-pixel`, nine in all; `scripts/pixel-check.js`
    fails on any difference.
  - The working mark (`spinner`): `icons/mark-idle.svg` at full colour
    with `icons/core.svg` (3×3, centred in the ring) over it, the core's
    opacity swinging 0.25 to 1 every 1000 ms (native `loop`). Only opacity
    animates, so the mark never moves at any screen scale, and a still frame
    is a ring with a filled core, never the hollow idle ring.
  - Empty scenes (`emptyScene(t, kind, text, wrap)`): `sceneArt(kind,
    creaturesOn)` places the pasture's art by path in a 42 px box, the Puff
    (`mods/pasture/art/puff-<pose>.svg`, 32 px) on its bottom edge and a
    bubble (24 px, top 0) or `z` (14 px, top 10) at x 30, as the pasture
    does: `check` sits with `bubble-check`, `stand` stands, `sleep` sleeps
    with `z`. Nothing animates. With `layoutOptions().creatures === false`
    `emptyScene` returns null and the caller draws its old text. Callers
    centre it: in Changes' empty list, which then takes the diff's room; in
    the Files tree's place; over the diff area (absolute, inset 0); and in
    the sidebar block under Agents, 12 px down.
  - The loading mark (`loadingMark(t, key)`, `loadingLine(t, words, key)`):
    three 2×2 divs in `t.dim` with 2 px gaps, 10 px down a 16 px box, each with
    a native opacity `loop` from `DOTS`. Loops share one clock and have no
    phase, so each dot gets its own clamped linear swing over 1200 ms,
    crossing 0.5 at 25%, 50% or 75% of the triangle (`from: 0.5 - 100 *
    on`, `to: 0.5 + 100 * (1 - on)`): on the way up the dots light in turn,
    on the way down they go out in turn, each hard on or off, 150 ms per
    step. Only opacity animates.
  - Popups: Meadow's own popups open with `frame: "none"` and 6 px more each
    way, and `popupFrame` draws the 2 px border and the hard 2 px shadow.
  - Glyphs Pixel Operator lacks are replaced: `↑` `↓` `←` `→` with
    arrow icons, `⚠` with the warning icon, `»` with the chevron-right icon;
    on the rail a space's `●`/`·` status glyph becomes the kit's
    `statusMark` (the `!` tile for needs you, the check for done) or a 2×2
    dot in its status colour; shortcut hints
    become words (`Ctrl Alt Shift Super Fn`, on macOS `Ctrl Opt Shift Cmd
    Fn`); the search box's Herdr logo becomes the search icon.
  - `meadow-sidebar` (from `sheet-side`): adds `part: "lists"`, spaces and
    agents in one block (spaces sized to fit, agents under a `border_t`
    hairline); agent ages
    use the core's `since`. In `sidebar.js` (also copied into `meadow-tabs`)
    `SIDEBAR_WIDTH` is 300, the layout file's width, and `railWidth()` is 60
    (76 on macOS). Space icons: shared `space.icons`
    `{ [spaceId]: "space-icons/<id>-<time>.<ext>" }` (the id with characters
    other than `[\w-]` as `_`, the time in base-36 ms) next to `space.colors`.
    Agent rows (`AgentList.row` in `agents.js`): `creature.js` `creatureArt(
    shared("pasture.species"), address, layoutOptions().creatures !== false)`
    (no Herdr imports) gives `mods/pasture/art/<species>-stand.svg`, drawn
    `image(art).size(16)` in place of the 16 px program icon
    inside the same `agent-icon-*` div, and the tooltip gets `program.name`
    as a last ` · ` part unless the row's detail already is that name.
    Null (Creatures off, no species for the address) leaves the row as
    before. `AgentList.rows` reads `pasture.species` once per render and
    hands each row its `art`; the rail's agent cells use the same art and
    `agentIcon`, with the harness name after `space · tab` in their tooltip
    unless the tab is named after it; `subRow` keeps the program icon.
    The menu's Icon sets shared `space.iconPick` to `{space, at}` and closes;
    the spaces list's 250 ms timer takes it (dropped when older than 5 s), runs
    `pickFiles`, checks the extension, `exec`s `mkdir -p` and `cp` into
    `appHome()/space-icons/` under a new name each time (no stale image cache).
    Remove icon and pruning (under the same all-machines-loaded guard as
    `space.colors`) only change `space.icons`. At start and on each change of
    `space.icons` or `space.recent`, the spaces list lists the folder once
    (`find -P`, so a linked folder lists nothing): it `rm`s every file
    neither `space.icons` nor a `space.recent` entry names
    (`picturesInUse`; but not copies still in flight), so files of entries
    forgotten while it wasn't running go too, and spaces whose file is
    missing show their mark.
    `image(file)` draws it, `size - 4` with `rounded(0)`, on an `h_flex` tile
    with `rounded(0)` filled with the space's mark colour.
    Recent: shared `space.recent`, a list newest first, at most 8, each key
    once, of `{ id, machine, folder, name, named, color, icon, closedAt }`;
    the key is `[machine, folder, name]` with the live folder (first
    terminal's `cwd`, else `SpaceInfo.folder`) and the shown name. Shared
    `space.seen` `{ [id]: { machine, folder, name, named, at } }` is the open
    spaces at the last guarded pass, `at` when the id first showed. The rules
    are in `recent.js` (no imports). In `rows()`, under the guard
    (`everyMachineReady`), `settle` in one pass records every id in
    `space.seen` that is gone and not yet in the list (its colour and icon
    with it), prunes `space.colors` and `space.icons` of closed ids, gives a
    space new in the last 5 s (`MATCH_MS`) the colour and icon of a matching
    entry that closed by the time the space showed (`adopt`), and returns a
    new snapshot only when it changed. Then the
    reopen claim: the first space on the reopened entry's machine that was
    not listed before `space.new` takes the entry (`adopt`), outside the
    guard. Writes go `space.recent` first, then `space.icons`, then
    `space.colors`, so the pictures sweep never sees a picture named by
    neither. `reopen` checks the machine's layout is ready, runs `test -d`
    on the folder (empty folder: `home()`, or `sh -c 'printf "%s" "$HOME"'`
    on another machine), then `space.new` with `machine`, `folder` and
    `name` only when named, waits 10 s and else notifies "Space not
    reopened" (`warning`). One reopen at a time. The `×` arms (`arm`, a 3 s
    timer, one armed row compared by identity) and forgets on the second
    click (`forgetRecent`); the armed icon is `pixelIcon("trash")`, in
    `ansi1`.
    Open and Recent rows draw their mark with `spaceMark`. The fold is
    localStorage `recent.open`.
    The Agents heading's sort button opens `meadow-sidebar {menu: "sort"}`
    (`popupSize(200, 100)`): the
    shipped `agents` mod's sort menu (`{sortMenu: true}`) with its `SORTS`
    (in `agents.js`), writing the same shared `agents.sort`.
  - `meadow-tabs` (from `sheet-tabs`): the kit's `statusMark` for each tab's
    state.
  - `meadow-pane` (from `sheet-pane`): `border_b(BORDER)` (2 px) in `border`.
  - `meadow-files` (from `files`): `TextView.markdown` for `.md`, `Wrap` and
    `Source` chips in `localStorage`; `link.js` exports `handleLink`, sets
    shared `meadow-files.open` `{path, line, at}` and runs `layout.select
    {stack: "panel-body", child: "files"}` and `layout.show {id: "panel"}`;
    `mod.json` has `link_handlers: [{kind: "file", pattern: "."}]`. Tabs
    instead of the shipped ← back: the rules are pure code in `tabs.js`
    (`openTab`, `keepTab`, `showTab`, `closeTab`, `closeTabs`, `moveTab`;
    no Herdr imports), each open tab keeps its own
    `EditorState`, Markdown text, Source choice and, for Markdown, a
    `ScrollHandle` made when the file loads
    and attached to the formatted view with `track_scroll` (a scroll position
    kept by element id alone is lost while that view isn't drawn); all
    released when the tab closes or the place changes (a place keeps only
    its tab paths, beside its open tree folders in one saved entry, and
    reloads the shown one). A place is `[machine, root]`, the root being
    `git rev-parse --show-toplevel` run on the pane's machine in its folder,
    or that folder outside Git; the space is not part of it. Answers are
    remembered per machine (`rememberTop`, `knownTop` in `places.js`): a
    folder answered before, or under a known top, is placed at once (Git
    then confirms a guess), any other waits for Git with the panel left as
    it is, and only a different place switches it. Each refresh asks Git
    again, and `git status` in the top folder gives the change marks and the
    ignored paths (`STATUS_ARGS` and `readStatus` in `tree.js`):
    `--ignored=matching` reports an ignored folder as one entry and does not
    walk it, a folder whose own `.gitignore` Git reports ignored is counted as
    ignored too, and ignored entries do not count toward the 5,000 marks.
    `walkTree` in `tree.js` lists the tree's rows and carries the dim down to
    everything inside an ignored folder. The scan is shared with
    `meadow-changes` under `meadow.repoStatus.v1` (both run the same
    arguments), which drops the ignored entries. The saved places live in
    `localStorage` `places` (`readPlaces`, `savePlace`, `writePlaces`,
    `placeIn` in `places.js`: at most 64, the least recently visited dropped,
    a place with nothing open not kept, unreadable data ignored), read in
    `init` and written on entering a place and on each change of its tabs or
    open folders, never while `checking()`. An open folder that can no longer
    be listed closes on the next refresh. A ctrl-clicked path waits until the
    focused pane's place is known. A file row opens on the press
    (`on_mouse_down`), a double-click being the press's `click_count` 2; a
    press keeps the tree
    up 500 ms so the second press still lands on its row. In the tab strip,
    the tree tab is icon-only and square (28 px, the tab height), named by
    its tooltip and `accessibility_label`,
    and sits outside the scrolling part. File tabs are `flex_none`, as wide
    as the whole name and the ×, in an `overflow_x_scroll` row with a
    `ScrollHandle` whose `scroll_to_item` reveals a newly shown file tab,
    again after that row is resized. The tree's position is a `ScrollHandle`
    made in `init`, moved to the top on a place switch. Tabs are square
    with 2 px borders, the shown one's `accent` and the
    others `CLEAR`. A file tab moves like a space in the sidebar: a left
    press on it (not on its ×, which stops its press) marks it dragged, a
    move over another file tab marks that one, and the release there runs
    `moveTab`, which changes only the order; the dragged tab is at 50%
    opacity while away from its place and the target gets a 2 px `accent`
    line on its left or right edge. A release anywhere else, or a move with
    no left button held, ends the drag; a place switch clears it. The tree
    tab takes no drop. While dragging, a pointer within 24 px of either end
    of the file tabs (`on_window_mouse_move` on the scrolling row, window px
    divided by `settings().zoom`) starts a `cx.timer.every(200)` that runs
    `scroll_to_item` on the next tab that way and gives it the landing line,
    until the first or last tab shows; leaving the edge or ending the drag
    cancels the timer. After a move the moved tab is brought into view. A
    right press on a file tab opens the tab menu: `openOverlay` of
    `meadow-files` itself as a popup at the pointer (`popupSize(200, 170)`,
    drawn with `popupFrame`) with props `{menu: "tab",
    path, tabs, copy, place}`; that copy
    draws only the menu, dims items for which `closeTabs` closes nothing,
    and writes the choice to shared `meadow-files.menu` `{copy, place, path,
    which, at}`, which the panel applies once, when the copy and place are
    its own, releasing the closed tabs' editors. That copy never reads or
    writes the saved places. The word search's rules are pure code in
    `definitions.js` (`isDefinition`, by file extension), `search.js`
    (`pickSearch`, `searchArgs`, `parseMatches`, `searchFailure`,
    `listMatches`) and `jumps.js` (`recordStep`, `markSpot`, `stepJump`, `canStep`),
    none with Herdr imports. F12, `alt-left` and `alt-right` are bound once
    per VM with `cx.bind_keys` (guard `Symbol.for("meadow-files.keys.v3")`,
    never while `checking()`) to `meadow_files::find`, `::back` and
    `::forward` in key context `MeadowFilesCode`, set on a `v_flex` around
    the `Editor` with `on_action`. `ctrl-f` is bound the same way to
    `meadow_files::find_box` in `MeadowFilesCode`, `MeadowFilesCode > Input`
    and `MeadowFilesCode > Editor`, and in `MeadowFilesMarkdown` (the
    formatted Markdown's wrapper, with its own focus handle); `escape` to
    `meadow_files::find_close` and `shift-enter` to `::find_prev` in
    `MeadowFilesFind > Input`; and `enter`, `shift-enter`, `escape` and
    `ctrl-f` to `::find_next`, `::find_prev`, `::find_close` and
    `::find_box` in `MeadowFilesFinding`, `MeadowFilesFinding > Input` and
    `MeadowFilesFinding > Editor`, the key context of the `files-editor`
    wrapper around the `Editor`, set only while the box shows. The find
    box's rules are pure code in `find.js` (`findMatches`, `firstAtOrAfter`,
    `stepMatch`, `nextMatch`, `findLabel`, no imports at all), and find
    steps join the history by `recordFind` in `jumps.js` (`FIND_LINES` = 10).
    Its bar (id `files-find`, key context `MeadowFilesFind`) sits between
    the tab strip and the file; each tab's field is its own `InputState`,
    made in `openFind`, Esc closes the box through `on_key_down` and the
    bindings alike, and Shift-Enter in the field is the submit's `e.shift`.
    The boxes are `this.finds`, by place and path, per panel copy and never
    saved. The search runs `exec("rg", args, {cwd:
    root, on})` with exactly `--no-config --no-heading --with-filename
    --line-number --null --color never --max-columns 300
    --max-columns-preview --max-count 201 --hidden --no-ignore-dot
    --no-ignore-parent --glob !.git --case-sensitive`, then `--no-ignore`
    while Ignored is on, then `--regexp (?:^|[^WORD])NAME(?:[^WORD]|$)` for
    a word (each `$` escaped) or `--fixed-strings --regexp TEXT` for a
    selection, then `-- .`. A search from F12 keeps the file shown up to
    250 ms (`cx.timer.after`) before "Searching…". The results view replaces
    the `Editor` for the tab it was opened over, holds the keyboard with its
    own `focus_handle` (`track_focus`, Esc in `on_key_down`), and closes on
    a jump, another tab, the tree or a place change; an answer for a closed
    or replaced search is dropped. A jump opens a kept tab through `openTab`
    with the caret at the line and column (`lineOffset`), the editor
    focused unless it comes from results that no longer hold the keyboard;
    a single definition on the line F12 was pressed on lists instead.
    History is a `globalThis[Symbol.for("meadow-files.jumps.v1")]`
    `Map` by place key, shared by every copy and never saved. Every change
    of the shown file records a step (`record`, before the tabs change, with
    the file left at its caret's line); a step, or closing the file left,
    gives the spot it stands on that line (`markSpot`). A step to an open
    tab only shows it and places the caret, no reload. ← and → (ids
    `files-back`, `files-forward`, kit `arrow-left`/`arrow-right` icons)
    show while the place has one.
  - `meadow-changes` (from `changes`): the same list, diff, commit, folder
    watch, polling and shared repo-status cache. The header, list, notes and
    commit bar get `pixelText`, `TEXT` sizes, square corners and 2 px
    borders and rules; the "N files" chip is 24 px high like Files'
    chips; rows get a 2 px border, `accent` on the open file and `CLEAR`
    otherwise. The diff body keeps `settings().font_family`, `font_size` and
    its row height and character width.
  - `meadow-toast` (from `toast`): its content gets the pixel font
    and a 2 px border inside its box. In `init`, when `window()?.active === false`
    and not `checking()`, `exec("notify-send", ["--app-name=Herdr",
    "--urgency=…", "--", title, body])`, its rejection ignored. No `--action`:
    on Wayland Herdr can't take the activation token, so a button could not
    bring it forward. `creature.js` `creatureArt(action, shared("pasture.species"),
    agents())`: when the action is `agent.focus {terminal}` and the pasture
    has a species for that address, `mods/pasture/art/<species>-<pose>.svg`
    (blocked stand, done sit, working walk-a, idle sleep, else stand); the
    toast draws it 32 × 32 in place of the icon or dot, and `notify-send`
    gets `--icon=<appHome()>/<that path>`. Otherwise null and nothing changes.
  - `meadow-menu` (from `menu`): the tab bar opens it on a tab right-click
    (`{tab: "tab", target: {id, space}}`; `popupSize(220, 116)`, frame
    none), and the layout's `terminal_menu` makes Herdr open it on a
    terminal right-click (`{tab: "pane", target: {pane, terminal}}`) in
    Herdr's frame at its `mod.json` size (none given, so Herdr's default
    220 × 260). Same items and actions as `menu`, each on the clicked tab or
    terminal: the pixel font, 32 px square rows, 2 px separators,
    the kit's icons (`terminal` added; `split-right` and `split-down` for
    `panel-right` and `panel-bottom`), shortcut hints in words, no empty
    hint, and `popupFrame`. The copy Herdr opens closes itself in `init`,
    draws nothing, and opens `meadow-menu` again as a `popup` with
    `popupSize(224, 10 + 32 × rows + 10 × separators)` and the same props
    plus `reopened: true`, at the pointer (a popup's default), which is still
    where the click was.
  - `meadow-new-menu` (from `new-menu`): the tab bar's + opens it
    (`popupSize(250, 178 + 32 × agents)`, the agents counted from shared
    `new-menu.agents` as the menu first lists them, 1 to 10, the list
    scrolling past that). Same items and actions as `new-menu`, with the
    pixel font, 32 px square rows, a 2 px separator,
    the kit's `terminal`, `plus` and `branch` icons (agents keep their own),
    shortcut hints in words, and `popupFrame`.
  - `pasture`: `agents()`, `spaces()`, `layoutOptions()`, `window()`,
    `settings().zoom`, `readTextFile(appHome() + "/pasture.json")`,
    `fetch("https://api.open-meteo.com/v1/forecast?latitude=…&longitude=…&current=weather_code&timezone=auto")`,
    `run("agent.focus", {terminal})`, `localStorage` for species, the
    day's flowers and the last weather (an old `rests` key is removed); the species also go to shared
    `pasture.species` `{ [address]: species }` at start and on each new
    agent, for `meadow-toast` and `meadow-sidebar`.
  - `resize`: a popup overlay (`overlay` in `mod.json`) that focuses its own
    handle and runs `pane.resize {direction, px}` on keys.
- Shipped mods it uses as they are: `worktree` and
  `machine-add` (dialogs opened from meadow-sidebar and the menus).
- Art: `mods/pasture/art/*.svg`, one `<rect>` per pixel, generated by
  `art-src/build.py` from the grids in `art-src/sprites.py` (species × poses
  walk-a, walk-b, stand, sit, sleep, wave-a, wave-b; bubbles alert, hourglass and check;
  `z`, `z-small`, `sparkle-a`, `sparkle-b`; `flower-<kind>-<stage>`, daisy, tulip and
  bell, 1 to 3; `tuft` drawn by hand);
  `art/sky/*.svg` (sun, moon, star, three clouds and their dark
  versions, drizzle, rain, flake, flake-small, firefly, shooting-star, rainbow)
  drawn by hand. Colours: the theme's palette, greys, the darker `#a77608`,
  `#1c8569`, `#955b7d`, and the firefly's light `#7fe0b0`.
- Pasture walk: `mods/pasture/walk.js`, one native `left` loop per working
  creature, ease-in-out. Its period comes from a ladder of 12 rungs 10 % apart,
  each creature on the strip on its own rung (up to 12), so no two share a
  period; a creature keeps its rung while others come and go; its stretch of
  the roam range (from the home slots' start to the usable right end less one
  box) and its way round come from the agent's address hash (`hash.js`,
  salted `:walk`). It averages 9–14 px/s where the range allows, so it is
  never faster than 42 px/s. A creature that starts working walks (at most
  28 px/s) to where its loop will be, the loop's phase read once from two
  hidden probes; one that stops is set down where its loop has got to and
  walks home at 42 px/s. `scripts/pasture-check.js` samples it.
- Pasture hops: `mods/pasture/hops.js`. Each body stands on a spacer of blank
  text lines that native `frames` (40 ms, one 60 s cycle of 1500 strings, on
  the clock every view shares) shorten for a hop. The cycle is 20 rounds of
  five 600 ms slots, four for repeated hops and one kept, one creature per
  slot; needs you hops 12 times a minute, done 6, working 5–8 skips (hashed),
  fewer when they do not fit. The kept slot of each round holds greetings and
  cheers: a hidden probe's `frames` count the 3 s rounds, its report places
  them in the next free rounds they can reach within 30 s, and the report
  after their round takes them out again, so each plays once. The kept slot
  also holds a finisher's own jump. Repeated hops pause on a trip and in the
  line-up. A long waiter plays no hop of either kind; its slots stay its own, so
  no other creature's hops move.
- Pasture reactions: `mods/pasture/reactions.js`. Looked at: you are in the
  agent's pane (`focused().terminal` names it; not `AgentInfo.focused`, which
  is true for every tab's own focused pane, nor `focused().agent`, which can
  name the first agent in the list while you are in a shell)
  or its creature clicked while it needs you, never saved. A finish to idle
  needs only its tab on screen (`focused()` names its tab), since Herdr turns
  done into idle once the tab is shown. Line-up: unseen needs-you creatures on screen stand
  60 px apart from the left end, by when they started needing you (`since`);
  meanwhile every home slot starts after the line (`homeSlots`), never
  narrower than a creature's box, and the others slide there as on a join
  or leave.
  A long wait: `trackNeeds` marks an entry `long` in the first render at or
  after `LONG_WAIT_MS` (10 minutes) from its `at`, with no timer of its own
  (the minute clock redraws), and makes it unseen unless you were in its pane as
  of the render before. A wait first seen when already long starts so.
  Trips (walk-in, to the line-up and back, walk-out) are one native `left`
  transition per trip, linear at 42 px/s. Not on start: walk-in, walk-out
  and the finish party need a settled strip already showing creatures (5 s
  after it starts; on an empty one, a walk-in only for an agent whose state
  changed after that start), and as the strip starts or comes back an
  unseen creature appears in its place in line, no walk.
- Pasture flowers: `mods/pasture/flowers.js`. Places, `plant` (one finish), the
  day (a local calendar date that turns at `DAWN`, which the sky reads from
  there too) and the saved form `{day, flowers: [[place, kind, stage], …]}`,
  written only when a flower changes; another day's or unreadable data is a bare
  meadow. `plantFinished` in `main.js` runs each render before any walk moves on:
  it clears on a new day, with no timer of its own, and finds where a finisher
  stands from `walkAt` on a walk, else `slideAt` (`reactions.js`), which follows
  each lane's native transition. `scripts/pasture-check.js` checks `flowers.js`
  and the slides (`slideTo`, `slideAt`); nothing checks `plantFinished` or the
  drawing in `main.js`, so look at them in the app after a change there.
- Pasture visitors: `mods/pasture/visitors.js` has the rules and sizes, `main.js`
  the drawing. Fireflies are native loops, each with its own period, since loops
  share one clock and have no phase. The minute clock sends a star with a 1 in 40
  chance on a clear night (`shoot`): laid out unseen, sent off by its size report
  on native transitions, taken out by a timer after 1.4 s. `clearUp` starts the
  rainbow on an answer by day of code 0 to 2 at most 65 minutes after a wet one,
  and an answer over code 2 ends it; a failed one changes nothing. The arch is always in,
  at no opacity while not due, so it can fade. `scripts/visitors-check.js` runs
  `main.js` on stand-ins for `herdr` and `gpui-kit`.
- Pasture species: `mods/pasture/species.js`. A new agent's species is drawn
  with `Math.random` from the species no agent on the strip has, counting
  those given earlier in the same render, and from all of them once every
  species is taken; a kept species never changes. `assignSpecies` in
  `main.js` forgets an ended agent's species once its creature is gone, and
  drops a saved one whose terminal's `created_ms` (from `terminals()`) is not
  the one it was given to. `scripts/species-check.js`
  checks it with a seeded random source, and checks that `SPECIES` there and
  in `art-src/sprites.py` name the same species in the same order.

## Watch out

- A native `loop` swings back and forth, so falling rain is a sheet of drops
  pushed down by `frames` of growing blank lines, not a loop; and a loop runs
  on one shared clock, so a creature that starts walking reads the loop's
  phase once (a hidden width loop and a two-entry `frames` probe, since every
  loop is symmetric about clock 0) and walks to where the loop will be
  instead of jumping.
- A hop moves only the body and the focus pointer; the block is 58 px so the
  pointer's outline clears the strip's top even then (a 56 px one would cut
  it off). A `frames` list plays on the shared clock, so rendering the same list
  again never restarts it: hops keep their place through status updates.
- Greetings, cheers, walk-in, walk-out and the finish party wait 5 s after
  the strip starts; greetings and cheers are dropped while it is hidden or
  after 30 s of waiting.
- A popup's pending work (an `exec`, a file picker) ends when the popup
  closes, which is why the space menu hands the icon pick to the spaces list
  and leaves deleting files to it.
- `image()` draws nothing for a missing or unreadable file, and `Avatar`'s
  fallback shows only when no image is set, so the list checks the folder
  itself; a file that is there but can't be decoded shows an empty tile. A
  picture that isn't square fits inside the tile (gpui-kit has no cover
  fit).
- Two blocks split by weight leave an empty band under a short Spaces list;
  that is why the sidebar draws spaces and agents in one `lists` block.
- `localStorage` belongs to a mod name: renaming a clone resets its saved
  choices (Files' Wrap/Source, the sidebar's folds, the pasture's species).
- An agent whose first report is `done` shows as idle; done needs working
  first. Agents outside a Herdr space don't appear in `agents()`.
- `pasture.json` is read when the strip starts; the sun and moon times are
  fixed (set near the equator), not computed from the place.
- Up to about one creature per 60 px; the rest go into `+N`.
- Without `notify-send` only the in-window toast shows.
- A mod cannot import another mod's file, so `pixel.js` is copied into each
  Meadow mod; change the original in `meadow-pixel` and copy it, and
  `node scripts/pixel-check.js` catches a copy left behind.
- Herdr loads mod fonts when it starts or on a look change, so right after a
  first install the font can show only after one look switch.
- Pixel Operator lacks `● ↑ ↓ ← → ⚠ ⇧ ⌃ ✓`, so Meadow draws icons in their
  place; user text (names, emoji) falls back to the system font.
- The toast's outer frame (corners and shadow) is drawn by Herdr, which opens
  it; Meadow squares and borders only the content inside. Herdr also opens
  the terminal menu in its frame, at its `mod.json` size, so the menu
  reopens itself frameless at the pointer, sized to its items.
- `resize` has no key until the person binds one (`"ctrl-shift-r":
  "mod.open:resize"` in the global section).

## Done when

- `herdr-app check mods/<name>` passes for `meadow-sidebar`, `meadow-tabs`,
  `meadow-pane`, `meadow-files`, `meadow-changes`, `meadow-toast`, `meadow-menu`, `meadow-new-menu`, `pasture` and `resize`;
  `layout.switch {name: "meadow"}` shows it and `herdr-app status` has no
  errors.
- `node scripts/pasture-check.js` prints PASS, and
  `python3 mods/pasture/art-src/build.py --check` exits 0.
- `node scripts/toast-check.js` prints PASS.
- `node scripts/species-check.js` prints PASS.
- `node scripts/visitors-check.js` prints PASS.
- `node scripts/files-check.js` prints PASS.
- `node scripts/sidebar-check.js` prints PASS.
- Closing a space with `ctrl-d` shows its row under Recent
  with its mark; a click brings it back with its colour and icon. A click on
  `×` arms it to a red trash with "Click again to forget", and it disarms
  after 3 s or on leaving the row; a second click forgets it and its picture
  leaves `space-icons/`.
- In this repository: F12 on `openTab` in
  `mods/meadow-files/main.js` jumps to `tabs.js` at its `export function
  openTab`.
- F12 on `openTab` at its definition in `tabs.js` lists its uses instead of
  jumping to the same line.
- F12 on a name used in many places with no single definition lists them
  grouped by file; a click opens the right line; Esc and × close the list.
- Selecting `meadow-files.open` and pressing F12 lists its uses.
- ← and → step through two jumps; a jump after ← drops →.
- In `mods/meadow-files/main.js` (Esc and Enter in the editor noted first
  with the box closed): Ctrl-F on a line near the middle opens the box under
  the tabs with the keyboard, Wrap and Source unmoved, the query in the
  pixel font; `cx`
  selects the first `cx` after the caret, in view, with "k of N"
  (N = `grep -oi cx mods/meadow-files/main.js | wc -l`). Enter puts the
  keyboard in the editor with the match highlighted; Enter and Shift-Enter
  there step, in view, and wrap both ways; after arrow keys, Enter selects
  the first match after the caret. Ctrl-F goes back to the field with `cx`
  selected, where Shift-Enter steps exactly one back into the editor. Esc in
  the editor, Esc in the field and × each close it with the match selected;
  then Esc, Enter, F12 and Alt-Left/Right in the editor are as noted.
- Find steps: from `RECIPE.md`, then `main.js` by its tab, Enter about ten
  times through `cx`; ← walks back only through the steps 10 or more lines
  apart, each with the box shown and the match highlighted, then to
  `RECIPE.md`; → walks forward again. Between two tabs with open boxes,
  a tab click and ← show the first with its box and match.
- Each tab keeps its box: another tab (its own box, empty at first), the
  tree, F12's results, another repository and hiding the Files panel only
  hide it, and it comes back with its query, match and "k of N"; a tab
  closed and reopened starts with no box. In `README.md` formatted, Ctrl-F
  shows its source with the box open, another Markdown file still opens
  formatted, and leaving the repository and coming back shows `README.md`
  as source with its box. A selected match and F12 lists its uses. Ctrl-F
  in a terminal reaches the program. "N of M", "No matches" and
  × stay on one line; typing and Enter stay responsive in a file near the
  400 000-character cut.
- After an F12 jump to file B, a click in B, then a tab click back to file
  A, ← shows B's tab at the line clicked, with B's scroll kept and no
  reload.
- F12 on a term that appears only in files Git ignores shows "No matches"
  with Ignored off; turning Ignored on lists those files; turning it off
  again empties the list.
- With the `rg` call pointed at a program that does not exist, F12 shows
  "Needs ripgrep (rg)".
- `node scripts/pixel-check.js` prints PASS, `python3
  mods/meadow-pixel/art-src/build.py --check` exits 0, and `herdr-app check
  mods/meadow-pixel` passes.
- With uncommitted changes, the Changes tab shows the pixel heading, rows,
  marks, selected row and commit bar; picking a file shows its diff and a
  commit works.
- A tab right-click, a terminal right-click, the tab bar's + and the Agents
  sort button each show a square pixel menu, and every item acts on what was
  clicked (the tab, the pane or terminal). `scripts/upstream-merge.sh`
  merges every clone.
- The four marks show: a `!` tile, a check, a ring with a fading
  core and a hollow ring; the working mark does not move.
- At zoom 1 and 1.25, Changes shows the sitting Puff with a check on a clean
  tree, the standing one with no file picked and the sleeping one with no
  folder; Files and the wide sidebar's Agents show the sleeping one; each is
  centred over its text. With Creatures off they show only the text.
- Each loading line's dots light in turn and go out without moving (burst
  screenshots).
- After a fresh install on a machine without Pixel Operator installed, the
  pixel font shows.
- With four agents reporting working, blocked, done and idle, the strip shows
  a walking, a standing (`!` bubble), a sitting (✓ bubble) and a sleeping
  (`z`) creature, and the sidebar and tabs show the ring with a fading core,
  the `!` tile and the check.
- A done creature hops about every 10 s and a needs-you one about every 5 s,
  never two in the air at once.
- An agent left needing you for 10 minutes: its creature sits with an hourglass,
  comes back to the line once if you had looked, goes home after the next look
  and stays there. The hourglass, the `!` and the check side by side at real
  size are told apart without colour.
- A new agent is greeted by its neighbours (one hop each), a finishing one
  cheered (one skip each).
- An agent that finishes leaves a sprout where its creature stood, seen once it
  walks off, and one more finish there makes it a small flower; both are still
  there after a Herdr restart and after Creatures off and on, behind every
  creature, and a click on a creature in front of one shows its agent.
- Clicking a creature shows its agent; Creatures off hides the strip and its
  gap.
- The creature of the pane you are in shows the accent pointer above its
  head in every state, never cut off at the top of a hop, and draws above the
  other creatures.
- Each Agents list row shows the same creature as the strip,
  standing, sharp at 16 px; its tooltip names the harness;
  clicking the icon of an agent with helpers still folds or shows them, and
  helper rows show harness icons. The folded rail shows the same creatures.
  With Creatures off, every row and rail cell shows its harness icon again.
- With `pasture.json` set, one request goes to Open-Meteo and its weather
  shows; with Weather off or no file, no request and only the clock sky.
- On a clear night fireflies glow and drift behind the creatures, out of step with
  each other. By day, the answer after rain that says clear brings a rainbow that
  fades in on the half away from the sun and is gone 15 minutes later.
- Ctrl-clicking `src/app.ts:12` in a terminal opens Files at line 12, in a
  kept tab; a Markdown file opens formatted and Source switches to its text.
- Single clicks in the tree preview files in one underlined tab, a
  double-click keeps one, a ninth tab closes the
  least recently used, × and a middle-click close tabs, switching tabs keeps
  each one's scroll and Markdown view, and leaving a folder and coming back
  brings its tabs back.
- In a repository with an ignored `node_modules/` and a
  `.venv/` holding its own `.gitignore` of `*`: both folders show dimmed
  (name and icon) and, opened, so does everything in them; a folder that only
  holds ignored files but no ignored `.gitignore` of its own does not;
  tracked rows and their marks look as before; an untracked file shows its
  green A at full brightness; the Changes panel lists no ignored file.
- With a PNG chosen for one space and an SVG for another, both show in the
  list and on the rail, with Space marks on letter and on colour. A second
  pick leaves one file for that space in `space-icons/`; Remove icon brings
  the mark back and deletes the file; a `.txt` leaves the space as it was and
  shows a notification; closing the space removes its entry and file.
- With Space marks on letter and on colour: a space's
  Color shows 6 swatches in order, names as tooltips, the current one
  checked; Left and Right walk them, wrapping, and Enter applies one and
  closes the menu. The field under them shows the current `#rrggbb`; Tab
  (and a click on a second open) puts the keyboard in it, where Left and
  Right move the caret; `ABC` and Enter turn the space `#aabbcc` and close
  the menu. Reopened, its Color shows a 7th swatch `#aabbcc`, checked, with
  `#aabbcc` as tooltip, which Left and Right reach and which keeps the
  colour; a space with an old fixed colour shows its own custom swatch the
  same way. `#12` and Enter show "Use #rrggbb or #rgb" under the field, the
  colour unchanged and the menu open; typing removes the note. Esc closes
  the section and Up and Down move in the menu again; Esc again closes the
  menu. A linked worktree space with an icon, Color open and the note
  shown, clips nothing, and nothing wraps on a fractionally scaled
  screen.
- With the window in the background, a finished agent also shows a desktop
  notification, with no button; with the window in front, only the toast.
  Both show the agent's creature, sitting.
