# Meadow

A calm, solid layout for the [Herdr](https://herdr.dev) app. The sidebar, the
work area and the Files/Changes panel sit on separate dark cards, the pane with
the keyboard gets a sky-blue border, and a strip along the bottom keeps a small
pixel creature for each of your agents: it roams the strip while its agent
works, passing the others, stands with a `!` when it needs you, sits with a ✓
when it is done and sleeps when it is idle. The creature of the pane you are
in has a small pointer above its head. A creature that needs you walks to the
left end and waves until you look, and the strip's edge blinks meanwhile. Once
its agent has needed you for 10 minutes it sits with an hourglass, and if you had
looked and left it, it comes back to the line once. A finished
agent's creature jumps with a sparkle; creatures walk in and out as agents come
and go. Each finished run plants a flower where its creature stood, or grows one
there, so the meadow fills through the day; it starts bare again at dawn
(04:45). Behind them the sky follows your clock and, if you tell it where you
are, the weather. On clear nights fireflies glow over the grass and, once or twice
an hour, a star falls; a rainbow can follow rain.

Meadow draws in a pixel style: a pixel font, square edges and pixel icons, all
on the creatures' 2 px grid. Every Meadow menu is square (space, machines,
agents sort, tab, terminal and new-tab menus) and the Files/Changes panel is
pixel too; the toast and Herdr's own windows (the worktree and machine
dialogs, Settings) keep Herdr's rounded frame. A large empty panel shows a
still Puff over its text: sitting with a check when there is nothing to
commit, standing until you pick a file, asleep when there is no folder, an
empty folder or no agent (with Creatures off, just the text). A loading line ends in
three pixel dots that light in turn and go out again.

![Meadow](preview.png)

There are 32 creatures, each with its own outline, so you can tell them apart
without colour. A new agent gets one at random that no other agent on the
strip has yet, and keeps it for as long as it lives.

![The 32 pasture creatures](preview-creatures.png)

Status never relies on colour alone, and each state has its own shape:
"needs you" is a pixel `!` tile, "done" a pixel check, "working" a ring with
a filled core that fades in and out, and "idle" a hollow ring. The creatures
show `!`, an hourglass after a long wait, and ✓. The colours come from the Okabe-Ito palette, so Meadow reads
the same with red-green colour blindness.

## What's in it

| Path | What it is |
|---|---|
| `layouts/meadow.json`, `layouts/meadow.svg` | the layout and its picture in Settings |
| `themes/okabe-ito-night.json` | the theme Meadow uses |
| `mods/meadow-sidebar` | spaces and agents in one list, `!` for "needs you", a Recent section that brings a closed space back with its colour and icon, and its space, machines and agents-sort menus (from Herdr's `sheet-side`) |
| `mods/meadow-tabs` | tab bar with the same status marks (from `sheet-tabs`) |
| `mods/meadow-pane` | pane header with a divider line (from `sheet-pane`) |
| `mods/meadow-files` | Files panel: the focused pane's repository from its top folder (a `cd` inside it changes nothing), open files as tabs beside the tree (a single click previews in one temporary tab, a double-click keeps it, up to 8, dragged into a new order, a right-click menu to close the tab, the others, those to its left or right, or all), each repository's tabs and open folders kept across restarts, files and folders Git ignores dimmed in the tree, self-ignoring folders like `.venv` included, Wrap toggle, Markdown shown formatted with a Source button, F12 on a word or selection in a file searching the repository with ripgrep (straight to the one definition unless F12 is on that definition itself, which lists its uses, else a list of the matching lines by file in place of the editor, with an Ignored chip to include the files Git ignores), ← and → chips and Alt-Left and Alt-Right to go back and forward through the files shown (jumps, tab clicks, tree opens, links), Ctrl-F to find in the open file, each tab its own (case-insensitive, "N of M", Enter to the editor, then Enter and Shift-Enter through the matches, steps far apart in back and forward), and ctrl-click on a file path in a terminal opens it here at its line (from `files`) |
| `mods/meadow-changes` | Changes panel: the uncommitted files, their diff and a Commit button, in the pixel style too (from `changes`) |
| `mods/meadow-toast` | notifications that also go to the desktop while Herdr is in the background, with the agent's creature as their picture (from `toast`) |
| `mods/meadow-menu` | the tab and terminal right-click menus, in the pixel style too (from `menu`) |
| `mods/meadow-new-menu` | the tab bar's + menu: a terminal, an agent, a space or a worktree, in the pixel style too (from `new-menu`) |
| `mods/pasture` | the creature strip, its pixel art (`art/`) and the art's source (`art-src/`) |
| `mods/resize` | an extra: a kitty-style resize mode for panes |
| `mods/meadow-pixel` | what Meadow draws with: the Pixel Operator fonts (`fonts/`), the pixel icons (`icons/`, `icons.js`) and their source (`art-src/`), and `pixel.js`, the code every `meadow-*` mod keeps a copy of. Its "Meadow pixel kit" view shows the fonts, icons and marks: `herdr-app do mod.open '{"name":"meadow-pixel"}'` |
| `upstream/`, `scripts/upstream-merge.sh` | the Herdr files the `meadow-*` mods were cloned from, and a script to merge Herdr's later changes into them |
| `scripts/pasture-check.js` | checks the pasture's walk and hops the way Herdr plays them: each walk stays inside the roam range and under its speed, steps on and walks home at its pace, no two walkers alike, never two creatures in the air, greetings and cheers played once and in time, and the creature reactions' rules (looked at, line-up, blink, a wait of 10 minutes, finishes, walk-in and walk-out, nothing on start), and the flowers (one change for each finish, the nearest open place, the day turning at dawn, saved ones read back) (`node scripts/pasture-check.js`) |
| `scripts/pixel-check.js` | checks the pixel kit: every `pixel.js` copy is the same, the fonts are the bundled ones, the icons are all there and drawn on the 7×7 grid in one colour, every icon the mods name exists, `meadow.json` declares no Style option and keeps its look on the 2 px grid, the empty scenes draw the right Puff (and nothing with Creatures off), and the loading mark's dots light in turn (`node scripts/pixel-check.js`) |
| `scripts/files-check.js` | checks the Files panel's tab rules: a preview replaced by the next one and kept by a double-click, no file open twice, at most 8 tabs with the least recently used closing first, closing picks the last tab used, a dragged tab taking the place of the one it is dropped on with nothing but the order changing, the tab menu closing the right tabs and showing the right-clicked one when the shown one closes; each place keeps its tabs and open folders, at most 64 places with the least recently visited dropped, saved places read back with anything unreadable ignored, a folder under a known repository top placed in that repository; the word at the caret or the selection on one line picked for a search (one over several lines refused), definitions recognised in JS/TS, Dart, PHP, Python, Go, Rust and Kotlin (and calls and imports not taken for them), matches grouped by file with definitions first and cut at 200, rg's arguments with and without ignored files, its lines read back and its failures named, and each place's back and forward history with its 50-step limit, and the find box's rules: every match case-insensitive, overlapping ones and non-ASCII text included, the first at or after the caret, stepping with wrap both ways and from the editor's selection, the "N of M" label, and find steps 10 lines or more apart joining the history while nearer ones replace the spot; the tree's change marks and ignored paths read from Git's status, ignored entries not counted toward the 5,000 marks, a folder whose own `.gitignore` is ignored counted as ignored, and which rows dim, checked against real Git (`node scripts/files-check.js`) |
| `scripts/sidebar-check.js` | checks the space colours: the six presets, hex typed as `#rrggbb` or `#rgb` (with or without `#`, any case) read and anything else refused, old theme colours moved to their preset once and nothing written when nothing changed, new spaces given the least-used preset with custom colours not counted, the custom swatch, and a letter on every preset at 4.5:1 or more; and the Recent rules: one entry per machine, folder and name, newest first, at most 8, a reopened or matching new space taking the saved colour and icon, which pictures stay and which go, and nothing recorded while a machine is not ready (`node scripts/sidebar-check.js`) |
| `scripts/toast-check.js` | checks which picture a notification gets: an agent's creature in the pose of its state, and that picture exists (`node scripts/toast-check.js`) |
| `scripts/species-check.js` | checks which species a new creature gets: picked at random, never one another agent on the strip has while one is free, any once all are taken, and a kept species never changing; and that its `SPECIES` names the same species in the same order as `art-src/sprites.py` (`node scripts/species-check.js`) |
| `scripts/visitors-check.js` | checks the sky's visitors by running the pasture itself on a clock and weather made up for it: fireflies and a shooting star only on clear nights, a star once or twice an hour, a rainbow only when rain gives way to a clear sky by day and gone after about 15 minutes, all of them behind the creatures and with nothing to click (`node scripts/visitors-check.js`) |
| `scripts/install-check.js` | checks what `install.sh` does with files an earlier install put there: one still in Meadow is never removed, one Meadow no longer has is, unless you edited it (`node scripts/install-check.js`) |
| `RECIPE.md` | the brief to build Meadow from scratch |

What the mods reach outside Herdr:

- `pasture` reads `pasture.json` from Herdr's folder and, with a place set and
  the Weather switch on, asks [Open-Meteo](https://open-meteo.com) for the
  current weather there at most every 30 minutes. Nothing else leaves the machine.
- `meadow-toast` runs `notify-send`.
- `meadow-files` runs `test -d` on a ctrl-clicked path and reads the files you
  open in it, like Herdr's own Files panel. When you search (F12), and only
  then, it runs `rg` (ripgrep) in the place's folder; without ripgrep the
  panel says "Needs ripgrep (rg)".
- `meadow-changes` runs `git` (status and diff, and `add -A` and `commit` when
  you commit) and watches the folder, like Herdr's own Changes panel.
- `meadow-sidebar` copies the picture you choose as a space's icon into
  `space-icons/` in Herdr's folder (`mkdir`, `cp`), lists that folder (`find`),
  and deletes (`rm`) any file there that no open space and no Recent entry
  uses: a replaced or removed icon, the icon of a closed space once it has
  left Recent (forgotten, pushed out, or replaced by a later close with the
  same key), or anything else you put there. The
  folder belongs to Meadow; don't keep your own pictures in it. Reopening a
  space from Recent runs `test -d` on its folder on its machine (and, for a
  space with no folder on another machine, `sh` to read its home).

## Install

Needs Herdr 0.1.21 or later, started once (so `~/.config/herdr-app` exists).

```sh
git clone https://github.com/fiatcode-gh/herdr-meadow
cd herdr-meadow
./install.sh
```

Then pick Meadow in Settings > Look, or press `ctrl-shift-l` until it shows.
`./install.sh /some/folder` installs into another Herdr folder (default:
`$HERDR_APP_HOME`, else `~/.config/herdr-app`).

The script copies the files into Herdr's folder; it doesn't symlink them,
because Herdr doesn't hot-reload a symlinked mod folder. It never overwrites a
file you changed since the last install, or one it didn't put there, unless you
pass `--force`, and it never takes a name Herdr ships.

The pixel font ships inside `mods/meadow-pixel/fonts/`, so there is nothing to
install system-wide. Herdr loads it when it starts or on the next look change;
if a fresh install still shows Herdr's font, switch the look once (or restart
Herdr).

`meadow-files` handles ctrl-clicks on file paths in terminals. The first time
Herdr sees a mod with link rules while you're on one of your own layouts, it
adds it to that layout's `link_handlers`; remove it there if you only want it
in Meadow.

### Weather

The weather is off until you tell the pasture where you are. Create
`~/.config/herdr-app/pasture.json`:

```json
{ "name": "Lisbon", "latitude": 38.72, "longitude": -9.14 }
```

It is read when the strip starts, so switch layouts (or restart Herdr) after
creating or changing it. Meadow's "Weather" switch in Settings > Look turns it
off again with no requests; "Creatures" hides the strip.

The sun and moon follow fixed times of day (sunrise about 05:15, sunset about
18:30) chosen near the equator; they don't shift with the seasons or your
latitude.

A rainbow needs the weather: it comes by day when rain clears, up to half an
hour late, and stays about 15 minutes. A strip narrower than 328 px has no room
for one. Fireflies and shooting stars come on clear nights, and with no weather
every night is clear.

### Resize mode

`resize` has no key of its own. To use it, add a key to the `"global"`
section of Herdr's keys file:

```json
"ctrl-shift-r": "mod.open:resize"
```

Then arrows or `h j k l` move the focused pane's border (shift: further), and
`Esc` or `Enter` leaves.

### Desktop notifications (Linux)

While the Herdr window isn't the active one, `meadow-toast` also sends each
notification to the desktop with `notify-send` from libnotify (KDE Plasma shows
them), so you see it in one place: the toast while Herdr is in front, the
desktop while it isn't. The desktop notification has no button. Without
`notify-send` (macOS, Windows, a minimal Linux) only the in-window toast shows.

A notification about an agent shows that agent's pasture creature, in the
toast and on the desktop (`notify-send --icon`): standing when it needs you,
sitting when it's done. An agent with no creature yet, or any other
notification, keeps the usual icon.

## Update

```sh
git pull
./install.sh
```

Herdr reloads the changed mods and the layout by itself.

## Uninstall

Switch to another layout first, then:

```sh
./install.sh --uninstall
```

It removes exactly what the install put there, keeps anything you edited since
(say `--force` to remove those too) and leaves `pasture.json` and the space
icons in `space-icons/` alone.

## After a Herdr update

The eight `meadow-*` mods are clones of mods Herdr ships, so Herdr's later fixes
don't reach them by themselves. With a clean checkout:

```sh
scripts/upstream-merge.sh
```

It merges what changed in Herdr's shipped `files`, `changes`, `sheet-side`,
`sheet-tabs`, `sheet-pane`, `toast`, `menu` and `new-menu` since the version
in `upstream/VERSION` into the clones
(a three-way `git merge-file` per file, with Herdr's own paths renamed as
`mod.clone` does), updates `upstream/`, and reports "no upstream changes",
what it merged, or the conflicts it left marked in `mods/`. Review with
`git diff`, run `herdr-app check mods/<name>` for each clone, then commit and
`./install.sh`. `git checkout -- mods upstream && git clean -fd -- mods upstream` undoes it.

## Changing the pixel art

The creature sprites are generated from `mods/pasture/art-src/sprites.py`:

```sh
uv run --with pillow python mods/pasture/art-src/build.py
```

It rewrites the SVGs in `mods/pasture/art/` and puts review sheets in
`/tmp/pasture-art/`. The sky art in `art/sky/` is drawn by hand. In a git
checkout, `install.sh` copies only tracked files, so `git add` a new sprite
before you install it.

`python3 mods/pasture/art-src/build.py --check` (no Pillow needed) fails when
a generated SVG is out of date, or when a creature pose does not reach the
ground (its lowest drawn row must be row 14).

Meadow's pixel icons and marks are generated from
`mods/meadow-pixel/art-src/icons.py`:

```sh
uv run --with pillow python mods/meadow-pixel/art-src/build.py
```

It rewrites `mods/meadow-pixel/icons/` and `icons.js` and prints the path of a
review sheet in a fresh temporary folder.
`python3 mods/meadow-pixel/art-src/build.py --check` (no Pillow needed) fails
when a generated file is out of date.

## License

MIT, code and pixel art alike. See [LICENSE](LICENSE).

The bundled Pixel Operator fonts are by Jayvee Enaguas, under CC0 1.0. See
`mods/meadow-pixel/fonts/LICENSE-PixelOperator.txt`.
