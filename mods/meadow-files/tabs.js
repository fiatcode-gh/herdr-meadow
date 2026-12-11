// The Files panel's open tabs, as plain data with no Herdr imports, so
// `node scripts/files-check.js` runs the rules the panel runs. A value is never
// changed in place: each function returns a new one, so a folder's saved tabs
// stay as they were left.
//
//   open     the open files, in strip order (the tree tab is not one of them)
//   active   the file shown, or null for the tree
//   preview  the one temporary tab, which the next single click replaces; or null
//   used     the open files from least to most recently shown

/** At most this many file tabs, the preview included. */
export const MAX_TABS = 8;

/** No files open: the tree shows. */
export const noTabs = () => ({ open: [], active: null, preview: null, used: [] });

const without = (list, path) => list.filter((p) => p !== path);
const touched = (used, path) => [...without(used, path), path];

/**
 * Shows `path` in a tab: a preview (single click) or a kept tab (`keep`: a
 * double-click or a ctrl-clicked path). An open file is only focused, and
 * kept when asked. Returns the tabs and the files whose tabs closed: the
 * preview a new one replaced, and the least recently used past MAX_TABS.
 */
export function openTab(tabs, path, keep) {
  if (tabs.open.includes(path)) {
    const shown = showTab(tabs, path);
    return { tabs: keep ? keepTab(shown, path) : shown, closed: [] };
  }
  const closed = [];
  let open, used = tabs.used;
  if (!keep && tabs.preview) {
    open = tabs.open.map((p) => (p === tabs.preview ? path : p));
    used = without(used, tabs.preview);
    closed.push(tabs.preview);
  } else {
    open = [...tabs.open, path];
  }
  used = [...used, path];
  let preview = keep ? tabs.preview : path;
  while (open.length > MAX_TABS) {
    const oldest = used[0];
    open = without(open, oldest);
    used = used.slice(1);
    if (preview === oldest) preview = null;
    closed.push(oldest);
  }
  return { tabs: { open, active: path, preview, used }, closed };
}

/** Makes the preview tab `path` a kept one (a double-click on it). */
export const keepTab = (tabs, path) => (tabs.preview === path ? { ...tabs, preview: null } : tabs);

/** Shows the open file `path` (one that isn't open: no change), or the tree for null. */
export const showTab = (tabs, path) => (path === null
  ? { ...tabs, active: null }
  : tabs.open.includes(path) ? { ...tabs, active: path, used: touched(tabs.used, path) } : tabs);

/** Closes `path`'s tab; when it was shown, the most recently used one left shows, or the tree. */
export function closeTab(tabs, path) {
  if (!tabs.open.includes(path)) return tabs;
  const used = without(tabs.used, path);
  return {
    open: without(tabs.open, path),
    active: tabs.active === path ? used.at(-1) ?? null : tabs.active,
    preview: tabs.preview === path ? null : tabs.preview,
    used,
  };
}

/**
 * The tab menu on `path`'s tab: closes that tab ("this", as closeTab), every other one
 * ("others"), the ones before or after it in the strip ("left", "right"), or every one ("all").
 * When the shown tab closes, `path`'s shows, as the most recently used (the tree after "all");
 * the tabs left keep their use order, and the preview stays unless its tab closed. Returns the
 * tabs and the files whose tabs closed. Nothing to close, or `path` not open: no change.
 */
export function closeTabs(tabs, path, which) {
  const at = tabs.open.indexOf(path);
  if (at === -1) return { tabs, closed: [] };
  if (which === "this") return { tabs: closeTab(tabs, path), closed: [path] };
  const closed = tabs.open.filter((p, i) => which === "all" || (which === "others" ? i !== at : which === "left" ? i < at : i > at));
  if (!closed.length) return { tabs, closed };
  const left = (list) => list.filter((p) => !closed.includes(p));
  const kept = {
    open: left(tabs.open),
    active: tabs.active,
    preview: closed.includes(tabs.preview) ? null : tabs.preview,
    used: left(tabs.used),
  };
  if (!closed.includes(tabs.active)) return { tabs: kept, closed };
  return { tabs: showTab(kept, which === "all" ? null : path), closed };
}

/**
 * Moves `path`'s tab to where `to`'s is (a drag dropped on it): the tabs between shift by one
 * toward the place it left. Only the order changes. Either file not open, or the two the same:
 * no change.
 */
export function moveTab(tabs, path, to) {
  const at = tabs.open.indexOf(to);
  if (path === to || at === -1 || !tabs.open.includes(path)) return tabs;
  const open = without(tabs.open, path);
  open.splice(at, 0, path);
  return { ...tabs, open };
}

/**
 * Leaving folder `from` (null: none yet) for `to`. `saved` maps each folder left to what the panel
 * keeps of it, `{ tabs, ... }` (the panel adds its open tree folders): stores `left` for `from` and
 * returns `to`'s, or no tabs for a folder not seen yet.
 */
export function switchFolder(saved, from, left, to) {
  if (from !== null) saved.set(from, left);
  return saved.get(to) ?? { tabs: noTabs() };
}
