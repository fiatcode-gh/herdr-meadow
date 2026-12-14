# Files panel find box

Ctrl-F in a file shown in the Files panel opens that tab's find box under
the tab strip: typing selects the first match of the query, case-insensitive,
at or after the caret, and the box reads "k of N" or "No matches". Enter
hands the keyboard to the editor, where Enter and Shift-Enter step down and
up through the matches from the editor's selection, wrapping at either end,
and Esc closes the box with the match left selected. Each tab keeps its own
box while Herdr runs; find steps far apart are Back/Forward steps. Code:
`mods/meadow-files/main.js` (`openFind`, `typeFind`, `seek`, `toEditor`,
`stepFind`, `selectMatch`, `syncFind`, `closeFind`, `findOf`, `forgetFind`,
`shut`, `findBar`), `mods/meadow-files/find.js` (the matching rules, no
imports) and `mods/meadow-files/jumps.js` (`recordFind`, `FIND_LINES`);
proof: `node scripts/files-check.js`. Work: `7a9364b`.

## Decisions

- **Ctrl-F, through Herdr's key bindings.** Like F12 (`files-search.md`),
  `ctrl-f` is bound in the app's keymap to `meadow_files::find_box`, handled
  by `on_action` on the element around the editor and on the formatted
  Markdown. Before the box, Ctrl-F in the Files editor did nothing, so
  nothing is taken from it. It is bound in `MeadowFilesCode`,
  `MeadowFilesCode > Input` and `MeadowFilesCode > Editor`, all to the one
  action. Formatted Markdown has no editor to hold the keyboard, so its
  wrapper gets a key context, `MeadowFilesMarkdown`, and a focus handle of
  its own (`track_focus`), so a click in it gives the binding somewhere to
  land. Ctrl-F with the box already open takes the keyboard back to its
  field, the query all selected, and finds nothing again.
- **Enter in the field hands the keyboard to the editor**, without a step:
  the editor paints its selection only while it has the keyboard, and Herdr
  has no decoration API to show the match otherwise. Shift-Enter in the
  field steps back once and hands the keyboard over too; it is read from
  the submit's `e.shift` and bound to `meadow_files::find_prev` in
  `MeadowFilesFind > Input`.
- **Enter, Shift-Enter and Esc in the editor belong to the box while it
  shows.** They are bound to `meadow_files::find_next`, `::find_prev` and
  `::find_close` in `MeadowFilesFinding`, a key context set on the
  `files-editor` wrapper around the `Editor` only while the box shows. With
  the box closed or hidden that context does not exist, no find binding
  matches, and those keys are the editor's as before; no pass-through is
  needed (bound keys cannot pass through: see `files-search.md`). The
  editor's own key handling sits in a context below the one around it
  (`Input`), and a `>` binding names only the direct parent context, so
  each key is bound in `MeadowFilesFinding`, `MeadowFilesFinding > Input`
  and `MeadowFilesFinding > Editor`. `ctrl-f` is bound there too, because
  the new context now sits between `MeadowFilesCode` and `Input`.
- **The bar sits outside the editor's key context**, a row of its own
  between the tab strip and the file, so F12, Alt-Left and Alt-Right never
  fire while typing in the field, and an editor-scoped binding never
  matches it.
- **Case-insensitive by simple case folding**, as a RegExp of the escaped
  query with flags `giu`: `ß` does not find `SS`, `İ` not `i`, and each
  match is as long as the query. Overlapping matches count: `aa` is found
  twice in `aaa`.
- **Typing selects from the start of the editor's selection**: the first
  match at or after it, or the first in the file when none is after it. So
  extending `c` to `cx` keeps the current spot. An empty query or no
  matches leaves the selection as it is.
- **Next and previous go from the editor's selection** (`nextMatch`), like
  VS Code: on a match, the one after or before it; with the caret moved
  elsewhere, the first match at or after the caret, or the last before it.
  With no matches a step only hands the keyboard to the editor.
- **Each tab has its own box and field**, in `this.finds`: by place, then
  path, per panel copy, kept while the copy lives (Herdr keeps a copy while
  its block is in the layout, shown or hidden), never saved. Another tab,
  the tree, the results, formatted Markdown and another place only hide the
  box; coming back shows it as it was. A tab whose editor is loaded again
  while its box is open (a place come back, a link, a jump) shows as source,
  the caret on its current match unless a line was asked, the matches found
  again and the match there selected. A tab closed forgets its box (its
  field released), so a file reopened starts empty; entering a place
  forgets the boxes of tabs another copy closed since.
- **Find steps join the history by VS Code's rule** (`recordFind`,
  `FIND_LINES` = 10, its `TEXT_EDITOR_SELECTION_THRESHOLD`). VS Code
  records every caret move of 10 lines or more; the panel records only find
  steps, so the caret before the step joins first and then the match, each
  by one rule: 10 or more lines from the spot the history stands on adds a
  spot (dropping the steps ahead), nearer replaces it (keeping them), a
  spot of the file with no line is replaced, another file's spot is always
  followed. So Back from a match lands where the caret was before the step,
  when that was far. With no history, a near step records nothing.
  Typing, Enter in the field, Ctrl-F, Esc and restores record nothing.
- **Back and Forward to a tab whose box is open** show the box with the
  match at the spot selected, or the next match current and unselected.
- **The query is in the pixel font in Pixel** (`pixelText` on the `Input`)
  and in the editor's font in Smooth.
- **The match is scrolled into view** by the editor taking the keyboard
  (`focus()`) after its selection is set; while typing, the field takes it
  back right after.
- **Formatted Markdown switches to Source for that tab only**: Ctrl-F there
  shows the tab's source with the box open; the remembered Source choice is
  not written, so the next Markdown file still opens formatted.
- **Closing keeps the match selected** and gives the editor the keyboard, so
  F12 right after searches exactly the match. Esc may reach the box through
  the field's key handler and a binding both; closing twice does nothing.
- **Matches are worked out only when the box opens, the query changes, or
  its editor is new**, over the file's text read once then (files are
  read-only); `render` never looks for them and writes nothing, and nothing
  of the box runs while it is closed.

## Rejected

- **One query for every copy of the panel** (the first version): the box
  now belongs to its tab.
- **One shared field refilled per tab:** `set_value` from `render` is not
  allowed, and it fires `change`.
- **Binding Enter and Esc always and passing them on with `cx.propagate()`
  while the box is closed:** unproven, and bound keys cannot pass through
  (`files-search.md`).
- **Every find step a history step:** too many for a walk through near
  matches.
- **Highlighting every match:** Herdr's editor has no decoration API; only
  the current match shows, as the selection.
- **Regex, whole-word and case toggles; replace; prev/next buttons:** not
  needed yet. The query is matched literally, every syntax character
  escaped.
- **Ctrl-Shift-F as this box's key:** it stays Herdr's find in the
  terminal; Ctrl-F is the usual key for find in a file.

## Traps

- **Key bindings live in Herdr's app keymap until a restart.** The guard is
  now `Symbol.for("meadow-files.keys.v3")`: running apps hold `v2` from the
  box's first version, so under that name the new keys would never bind
  before a restart.
- **The editor paints its selection only while it has the keyboard.** A
  match selected while the field has it is invisible.
- **`MeadowFilesFinding` must be on an element that is always rendered**
  (`files-editor`, only its key context and handlers come and go), so the
  editor's element path, and with it its state, does not change when the
  box opens or closes.
- **`InputState.new` only in an action handler** (`openFind`), never in
  `render`: it needs a live host call.
- **Matches are found again on every keystroke**: one linear RegExp pass
  over at most 400 000 characters, the size the panel cuts files at.
