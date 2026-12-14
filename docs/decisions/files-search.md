# Files panel word search

F12 in a file shown as source in the Files panel searches the place's folder
(the repository top, or the pane's folder outside a repository) for the word
at the caret, or for the selected text. When exactly one matching line looks
like where that name is defined, the panel goes straight there, unless F12
was pressed on that definition itself, which lists its uses; otherwise the
matches show as a list in place of the editor. ← and → chips in the heading,
and Alt-Left and Alt-Right in the editor, step back and forward through the
files shown. Code: `mods/meadow-files/main.js` (`find`, `runSearch`, `results`,
`jumpTo`, `step`) and `mods/meadow-files/definitions.js`, `search.js` and
`jumps.js` (the rules, no Herdr imports); proof:
`node scripts/files-check.js`. Work: `58b8307`; Pixel no-wrap labels in
`2a96e7e`.

## Decisions

- **ripgrep only.** The search runs `rg` when you press F12, and nothing
  runs or is kept otherwise: no index, no results cache, no background
  process; `definitions.js` keeps only the last name's compiled patterns.
  ctags has no Dart parser and took up to 15 s to index local repositories;
  a language server needs a TCP bridge and a far larger change.
- **No on/off switch.** With no index there is nothing to switch off. The
  only chip is **Ignored**, in the results.
- **Ignored starts off for every search and is not remembered.** Ignored
  folders (`node_modules`, build output, `vendor`) are often large and
  noisy, so including them stays a deliberate step. Turning the chip on or
  off runs the same search again and always lists, so a jump never comes
  from ignored files.
- **The results replace the editor** in the panel body, under the heading
  and tab strip, for the tab they were opened over: not a split, not a
  popup. A header line holds the searched text in the editor's font, the
  count, Ignored and a ×. Esc, the ×, a jump, or showing another tab, the
  tree or another place closes them and brings the file back.
- **One action.** A single definition jumps, anything else lists. F12 on
  the definition itself lists its uses instead of jumping to the same line.
  There is no separate key for references: the list is the references.
- **What is searched.** A selection on one line is searched exactly as
  written (`--fixed-strings`); one over several lines says "Select text on
  one line". With no selection, the word around the caret is searched as a
  whole word, case-sensitive, a word being letters, marks, digits, `_` and
  `$`. So `name` does not find `$name`, and in PHP a property
  `private $name` is found by searching `$name`. A caret on no word says
  "No word at the caret".
- **A match is a line.** One row per matching line, the caret going on the
  line's first occurrence. At most 200 rows; past that, a last line says
  "Only the first 200 matches are shown" and the count reads "200+ matches".
  Rows are grouped by path from the place's root: files holding a
  definition first, then the rest, each part by path; within a file,
  definitions first, then by line.
- **The rg flags**, run with arguments, never through a shell:
  - `--no-config`: a user's `RIPGREP_CONFIG_PATH` can't add flags such as
    `--pre`;
  - `--no-ignore-dot` and `--no-ignore-parent`: with Ignored off, only what
    Git ignores is skipped, not `.ignore` files or ignore files above the
    root;
  - `--hidden` with `--glob !.git`: hidden files are searched like any
    others, as the tree shows them, and the `.git` folder never is;
  - `--max-count 201` and `--max-columns 300` (with
    `--max-columns-preview`): the output stays bounded however large the
    files are; 201 so one file alone can show the list is cut short;
  - `--null`, `--with-filename`, `--line-number`, `--no-heading`,
    `--color never`: one `path\0line:text` line per match, easy to read
    back;
  - `--no-ignore` only while Ignored is on.
- **Definitions are recognised by file extension in seven languages**:
  JS/TS, Dart, PHP, Python, Go, Rust and Kotlin, from the common declaration
  forms (`class X`, `function X`, `def X`, `fn X`, `func X`, `const X =` and
  so on). It is a line test, not a parser; every other file, Markdown
  included, never has definitions, so a search there always lists.
- **"Searching…" waits 250 ms.** A search from F12 keeps the file shown up
  to 250 ms, so a quick jump doesn't flash the results. A search run again
  from Ignored is already showing and says "Searching…" at once.
- **F12, through Herdr's key bindings.** A key test in the running app found
  that a handler around the editor gets no keys at all, but F12 bound in the
  app's keymap to an action in the editor's key context reaches the panel,
  so F12 ships and the Find chip planned in its place did not. Alt-Left and
  Alt-Right are bound the same way; Esc reaches the results' own key handler
  because the results, not the editor, hold the keyboard then.
- **History per place, in memory for as long as Herdr runs.** One map by
  place, shared by every copy of the panel, never saved. At most 50 spots
  per place, the oldest dropped first. Browser rules: a new step after
  stepping back drops the steps ahead. Every change of the shown file is a
  step: a jump to another file (a direct jump or a click on a result), a tab
  click, a file opened from the tree, a ctrl-clicked link. Showing the tree,
  moving or jumping within one file (find steps are the exception: the
  caret before the step and then the match each add a spot when 10+ lines
  from the current one and replace it when nearer; see `files-find.md`),
  and Back and Forward themselves add none. The file left
  keeps its caret's line, also when its tab closes. A
  step to an open tab shows it as it is, scroll kept, with the caret on that
  line and no reload; a step to a closed tab opens it again as a kept tab at
  its line; a step to a file that is gone shows "This file is no longer
  available" and still counts.
- **← and → sit left of Wrap** and appear after the place's first step, the
  tree shown too. Each is dimmed when it has nowhere to go. Source keeps the
  right edge.
- **In Pixel the arrows are kit icons** (`arrow-left`, `arrow-right`):
  Pixel Operator has no arrows.

## Rejected

- **ctags, a language server or an index:** see above; also no semantic
  accuracy is attempted (imports, aliases, overloads, types).
- **`rg --json`:** it ignores `--max-columns`, so a minified line comes back
  whole.
- **`rg -w`:** it treats `$` as a word boundary, so `name` would find
  `$name`.
- **Remembering Ignored:** a search that once needed `node_modules` would
  keep dragging it into every later one.
- **Saving history across restarts:** not needed yet.
- **A toast for messages:** "No word at the caret", "No matches" and
  "Needs ripgrep (rg)" show in the results view, where Ignored can still be
  turned on.

## Traps

- **Plain `rg` in an agent shell may be a builtin.** Check what the panel
  gets with `/usr/bin/rg`.
- **Herdr's `exec` cannot be cancelled.** A search closed or replaced while
  rg runs leaves that rg running until it finishes or hits the 30 s exec
  timeout; its answer is dropped.
- **The rg-missing message depends on how it is reported.** A rejection
  saying `program not found` or exit code 127 gives "Needs ripgrep (rg)";
  any other wording shows the error as it is.
- **Key bindings live in Herdr's app keymap until a restart**, and the panel
  binds them once per VM behind `Symbol.for("meadow-files.keys.v3")` (`v1`
  before the find box, `v2` for its first version, see `files-find.md`).
  Changing a binding needs a new symbol name, or the old one stays.
- **Bound keys cannot pass through.** In the Files editor Alt-Left and
  Alt-Right always mean Back and Forward (doing nothing before the first
  step), so Herdr's `pane.go` keys on them never fire there.
- **A line longer than 300 bytes shows rg's preview**, and a definition past
  that point is not seen as one.
- **A file with more than 201 matching lines contributes only its first
  201**, so a definition further down it is not seen.
- **`--max-count 201` bounds each file, not the total.** A very common word
  with Ignored on in a huge ignored tree can pass `exec`'s 8 MiB output
  limit, and the results then show that error text instead of the 200-row
  list.
