# Files panel tabs

The Files panel shows open files as tabs under its heading, after a first tab
for the tree. File tabs show the whole name and the ×, scroll sideways when
they don't fit, can be dragged along the strip into a new order, and have a
right-click menu to close several at once. Each repository keeps its tabs,
in their order, across restarts (see `files-repo-key.md`). Code:
`mods/meadow-files/main.js` (`tab`, `strip`, `edgeStep`, `tabMenu`) and
`mods/meadow-files/tabs.js` (the rules, no Herdr imports); proof:
`node scripts/files-check.js`.

## Decisions

- **Whole names, no width cap** (`f6db75d`). A file tab is `flex_none`, as
  wide as its name and ×, and never cut short; the file tabs scroll sideways
  instead of shrinking. A name wider than the panel is accepted: that one tab
  is wider than the view and the strip scrolls to it. Names never wrap.
- **The tree tab is icon-only and outside the scrolling part** (`f6db75d`).
  A square folder icon the tab's height, named by its tooltip and
  `accessibility_label`, fixed at the strip's left. Only the file tabs
  scroll, so the tree tab never moves and is never a place a file tab can be
  dropped.
- **A switch to another place starts the file tabs at their beginning**
  (`f6db75d`).
  The shown file tab is brought into view after it is shown and after the
  strip is resized. After a move, the moved tab is brought into view where it
  was let go instead: after scrolling at an edge, the shown tab can be far
  away, and jumping back to it would lose the tab just placed.
- **Source keeps the heading's right edge** (`f6db75d`, asked for during the
  live look): Wrap is drawn first, so Source does not jump when Wrap shows or
  hides. The heading's chips run ←, →, Wrap, Source; the history chips
  (`files-search.md`) come and go left of Wrap and never move Source.
- **Dragging follows the Spaces sidebar.** Herdr has no generic
  in-app drag-and-drop for mod elements: `drag_tab` is for dock panels and
  `drag_paths` for native file drags to terminals. So the strip does what the
  sidebar does for spaces: a left press on a file tab marks it dragged, moving
  over another file tab marks that one, and releasing on it commits the move.
  The strip cancels on a release anywhere else in it, and on the next pointer
  move that reports no left button (a release outside it or outside the
  window). The same drag mechanics as the sidebar's spaces and the top tabs.
- **The landing line:** the file tab under the pointer shows a
  2 px `accent` line on the side the dragged tab will land, its left edge when
  moving left and its right edge when moving right; the dragged tab is dimmed
  while it is away from its own place. The same marks as the sidebar's, turned
  sideways.
- **A move changes only the order.** `moveTab` in `tabs.js` puts
  the dragged tab where the tab it was dropped on is, and the tabs between
  shift by one; the shown tab, the preview and the least-recently-used order
  stay. So the 8-tab limit and which tab closes next behave as before, and the
  order is saved with the place's tabs like the rest.
- **Clicks stay clicks.** A press and release on the same tab is a click
  (`on_click` needs both on that tab), so a release on another tab never shows
  it. The × stops its own press, so pressing it never starts a drag.
- **Auto-scroll at the edges, one tab at a time.** While a file tab is
  dragged and the pointer is within 24 px of either end of the file tabs, the
  strip brings the next tab that way into view every 200 ms, until the first
  or last tab is in view, the pointer leaves the edge or the drag ends. It
  waits for the pointer to move 4 px from the press, so a slow click at the
  edge stays a click.
  Herdr's `ScrollHandle` can only bring a child into view (`scroll_to_item`),
  not set an offset, so the strip steps by whole tabs rather than gliding. The
  pointer doesn't move while the strip scrolls under it, so no tab's move
  handler fires: each step gives the landing line to the tab it brought to
  that edge, which is the one under the pointer, and a release there lands
  on it. The step runs on a repeating timer that stops when the pointer
  leaves the edge or the drag ends, so none outlives the drag.
- **A tab menu, relative to the tab right-clicked**, as editors such as
  VS Code do: Close, Close others, Close to the left, Close to the right,
  Close all. The tree tab has none, and a right press never starts a drag.
- **Items with nothing to close are disabled, not hidden** (dimmed, no
  action), so the menu keeps one shape and the items stay where the hand
  expects them.
- **When the shown tab closes, the right-clicked tab shows**, as the most
  recently used; it survives every item but Close and Close all. Close keeps
  the × rule (the last one used, or the tree) and Close all shows the tree.
  The tabs left keep their use order and the preview, unless its tab closed.
  `closeTabs` in `tabs.js` holds the rule and returns the files closed, whose
  editors the panel releases as × does.
- **The menu is a popup copy of `meadow-files`**, as the sidebar's menus are
  copies of `meadow-sidebar`: `props` carry the tab, the panel's tabs (to
  dim the empty items), the panel copy and its place (the `place` prop),
  and the choice goes back through `shared("meadow-files.menu")` with a time
  stamp, like a link's open request. The panel acts on a stamp it hasn't
  seen, only when the copy and place are its own, so another Files panel or
  a later place never replays it.

## Rejected

- **Tabs sharing the strip's width**, as the first tabs did (72 px, 80 in
  Pixel, up to 160 px, names cut short): replaced so every tab shows its whole
  name and its ×.
- **Dragging tabs out of the strip, between places, or reordering by
  keyboard:** not needed yet.
- **More tab menu items** (copy path, reveal in the tree, keep a preview) and
  **a menu on the tree tab:** not needed yet.

## Traps

- **A scroll position kept only by element id is lost while the view isn't
  drawn.** Every view that hides and comes back needs its own `ScrollHandle`:
  each Markdown tab gets one when the file loads, the tree has one made in
  `init`, and the strip has one.
- A release over the × of another tab still lands the move: the release goes
  to that tab.
- **The edge zone must stay narrower than any tab.** A step brings the next
  tab to the edge, and the landing line is right only while that tab fills
  the zone under the pointer; a tab is at least its padding, a letter and
  the ×, about 40 px.
