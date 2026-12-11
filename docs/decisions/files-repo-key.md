# Files panel places

The Files panel belongs to a place: the focused pane's repository, or its
folder when that is in no repository, on the pane's machine. A `cd` within
the repository changes nothing in the panel; focusing a terminal in another
repository brings that one's tree and tabs. Each place keeps its open tree
folders and tabs across restarts. Code: `mods/meadow-files/main.js`
(`locate`, `settle`, `keep`, `refresh`) and `mods/meadow-files/places.js`
(the saved places and which repository a folder is in, no Herdr imports);
proof: `node scripts/files-check.js`.

## Decisions

- **Keyed by repository top and machine, not the space.** A place's key is
  `[machine, root]`, the root being the top folder Git gives
  (`git rev-parse --show-toplevel`, run on the pane's machine) or, outside a
  repository, the pane's folder. The same repository in two spaces shares
  one state, and each Git worktree has its own top, so its own state.
  Outside a repository a `cd` is a new place, as before.
- **The tree starts at the repository top**, and the heading and the tree
  tab's tooltip name it. The change marks come from `git status` at the top,
  so the tree's paths and the marks now line up directly, and a ctrl-clicked
  path anywhere in the repository opens relative to the root.
- **No flash while a new folder is placed.** Where the pane stands (folder
  and machine) is checked on every render, cheaply; Git's answer is not.
  The panel remembers each answer per machine (up to 256): a folder answered
  before is placed at once, and a folder under a top Git has given is taken
  to be in that repository at once while Git is asked to confirm. Any other
  folder waits for Git and the panel stays as it is meanwhile. Only a
  different place switches the panel; in the same place only the folder it
  stands in changes. An answer for a folder the pane has already left is
  remembered and changes nothing.
- **Git is asked again on every refresh**, as the change marks always did.
  When it puts the folder elsewhere (a repository made or removed, or a guess
  under a repository inside another put right), the panel places it again.
  When Git cannot be reached, a guess stands, and a folder with none is its
  own place, as outside a repository.
- **What is kept, and where.** For each place: the open tree folders and the
  tabs (order, shown tab, preview, use order), in the panel's `localStorage`
  under `places`, a list of `[key, { folders, tabs }]` from least to most
  recently visited. Read once when the panel starts; written when it enters
  a place, when its tabs change and when a tree folder opens or closes, at
  the pace of clicks (typically tens of KB). Not kept: scroll positions,
  editors, cursors, the Markdown or source view per tab. A tab shown again
  loads its file, as after a switch; a file that is gone shows "This file is
  no longer available".
- **At most 64 places**, the least recently visited dropped first; entering
  a place is a visit. A place with nothing open is not kept, so folders only
  passed through never push a repository out.
- **Stored data is read defensively.** Text that is not JSON, or not a list,
  gives no places; a place in the wrong shape (tabs that the tab rules could
  not have made, more than 8 tabs, folders that are not text) is left out
  and the others kept. Never an error.
- **Nothing is written while `herdr-app check` runs** (`checking()`, as the
  pasture does).
- **An open folder that can no longer be listed closes** on the next
  refresh, whether it went while open or while its place was saved, instead
  of the tree showing an error no click could clear.
- **A ctrl-clicked path waits for the place.** One that arrives while the
  panel is still asking Git where the focused pane is opens once that is
  known, among that place's tabs.
- **`localStorage` belongs to a mod and its props.** Herdr shares it only
  between copies with the same props, so a `bare` Files panel and a framed
  one keep separate places. Accepted. The tab menu, a copy with its own
  props, never reads or writes them.

## Rejected

- **A blank tree while Git is asked:** a flash on every `cd`.
- **The space in the key:** the same repository in two spaces would keep two
  sets of tabs.
- **Rooting at a subfolder, or a setting for the root:** not needed.
- **Keeping scroll positions, cursors and per-tab views:** not needed.

## Traps

- A folder under a repository inside another, not yet seen, is first taken
  to be in the outer one; Git's answer then switches the panel once.
- Git gives real paths with forward slashes. A folder reached through a
  symlink, or a Windows path with backslashes, is never taken to be under a
  known top: it waits for Git the first time (no flash, a short wait), and a
  ctrl-clicked path through the symlink opens as an absolute path.
