# Files panel: ignored files dimmed

In the Files tree, a file or folder Git ignores shows dimmed (its name and
icon in the theme's `dim`), so does a folder whose own `.gitignore` Git
ignores (`.venv`, `.pytest_cache`, `.mypy_cache`, `.ruff_cache`), and so does
everything inside either. Untracked files keep their green A at full
brightness. Code: `mods/meadow-files/main.js` (`refresh`, `rows`),
`mods/meadow-files/tree.js` (`STATUS_ARGS`, `readStatus`, `walkTree`, no
Herdr imports) and `mods/meadow-changes/main.js` (the shared scan); proof:
`node scripts/files-check.js`. Work: `245395d`.

## Decisions

- **Ignored dims, untracked does not** (user, 2026-12-14). An untracked file
  keeps its green A at full brightness; "U" stays the conflict mark.
- **`--ignored=matching` with `--untracked-files=all`.** An ignored folder
  comes back once, as `dir/`, and Git does not walk it; it dims with
  everything in it (user: a folder dims only when it is ignored as a whole).
  Measured cost: 56 → 57 ms with 125k ignored files under ignored folders,
  55 → 58 ms with 5,000 ignored files beside sources, 28 → 30 ms on this
  repository.
- **Self-ignoring folders dim as a whole** (user, after the plan showed they
  would otherwise stay bright). `.venv`, `.pytest_cache`, `.mypy_cache` and
  `.ruff_cache` hold a `*` in their own `.gitignore`, so Git reports only their
  contents (`!! .venv/.gitignore`, `!! .venv/lib/`), never the folder; left to
  Git alone their rows would stay bright among dimmed contents. `readStatus`
  adds `<dir>` to the ignored paths when Git reports `<dir>/.gitignore`
  ignored, at any depth. A top-level ignored `.gitignore` adds nothing more
  (the repository top has no row).
- **Any other folder that is not ignored itself never dims**, even when all
  it holds is ignored: `logs/` under `*.log`, or a cache folder whose
  `.gitignore` is `*` plus `!.gitignore` (that `.gitignore` is untracked, not
  ignored).
- **One scan for Files and Changes**, under the Meadow-owned key
  `meadow.repoStatus.v1`, with identical arguments; Changes drops the `!!`
  entries before reading anything else, so it lists, counts and limits
  exactly what it did.
- **Ignored entries do not count toward the 5,000 marks and are not capped.**
- **The dim is carried down the tree walk**, so a row at any depth costs one
  Set lookup.
- **Name and icon take `dim`** (the icon was `muted`; the chevron already was
  `dim`). No opacity, so hover stays as it is. Same in both styles, nothing
  Pixel-specific.

## Rejected

- **`--ignored=traditional`.** With `-uall` it lists every file inside ignored
  folders: 141 ms and 3.96 MB against 57 ms and 206 bytes. With `-unormal` it
  reports every folder whose contents are all ignored, `logs/` of `*.log`
  files too, and collapses untracked folders into one entry.
- **A second scan for the ignored paths** (`git ls-files -oi --directory` or
  another `git status`): it walks the tree twice.
- **Keeping the `herdr.repoStatus.v2` key:** the shipped `files` and
  `changes` mods use it with the old arguments.
- **Hiding ignored files, or a toggle:** not asked for.

## Traps

- **The two argument lists must stay identical** (`STATUS_ARGS` in `tree.js`
  and the literal copy in `meadow-changes`): a scan started by either panel
  serves both.
- A folder holding a tracked file is not ignored as a whole, so only its
  ignored contents dim. Inside a self-ignoring folder it is the other way: a
  force-added or `!`-re-included file dims with the folder and keeps its
  change mark.
- The self-ignoring rule keys on Git reporting the file `.gitignore` itself
  as ignored. A folder with no `.gitignore` of its own whose contents are
  ignored another way (`.venv/*` in `.git/info/exclude`) stays bright.
- `--ignored=<mode>` needs Git 2.16 (the scan already needed 2.15 for
  `--no-optional-locks`), on remote machines too.
- `exec`'s 8 MiB output limit now includes ignored entries (about 20 bytes
  each), so more than about 400k ignored entries outside ignored folders fail
  the scan for both panels.
- `readStatus` and `walkTree` replace upstream `files`' mark loop and `rows`
  traversal, so an upstream change there conflicts in `main.js` and is ported
  into `tree.js`.
