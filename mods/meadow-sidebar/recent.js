// The sidebar's Recent spaces rules, as plain data with no Herdr imports, so
// `node scripts/sidebar-check.js` runs the rules the sidebar runs: an entry's key
// (machine + folder + shown name); recording a closed space on top of the list,
// its key once and at most 8 kept; the guard under which a close counts (every
// machine connected and its layout loaded); reading the shared list defensively;
// one settle pass that records what closed, prunes colours and icons of spaces
// gone, gives a space that just opened a matching entry's colour and icon, and
// snapshots the open spaces; and which copied pictures stay on disk.

/** The most entries Recent keeps. */
export const RECENT_MAX = 8;
/** How long after a space first shows it still takes a matching entry's look, in ms. */
export const MATCH_MS = 5000;

/** A copied space picture: a file directly in space-icons/, the only kind ever deleted. */
export const ICON_FILE = /^space-icons\/[^/]+$/;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const nullOrString = (v) => v === null || typeof v === "string";

/** The key a space or entry is matched by: machine (null when local), folder and shown name. */
export function recentKey(s) {
  return JSON.stringify([s.machine ?? null, s.folder, s.name]);
}

/** Whether closes may count: spaces listed, every machine's layout loaded and every known machine connected. */
export function everyMachineReady(sp, ms, known, loaded) {
  return sp.length > 0 && loaded === true && ms.length > 0 && ms.every(m => m.layout === "ready")
    && known.every(m => m.state === "connected" && ms.some(slot => slot.name === m.name));
}

const isEntry = (e) => isObject(e) && typeof e.id === "string" && nullOrString(e.machine)
  && typeof e.folder === "string" && typeof e.name === "string" && typeof e.named === "boolean"
  && nullOrString(e.color) && (e.icon === null || (typeof e.icon === "string" && ICON_FILE.test(e.icon)))
  && Number.isFinite(e.closedAt);

/** The Recent list from shared state: well-formed entries only, each key once, at most RECENT_MAX. */
export function readRecent(value) {
  if (!Array.isArray(value)) return [];
  const keys = new Set();
  const list = [];
  for (const e of value) {
    if (list.length === RECENT_MAX) break;
    if (!isEntry(e)) continue;
    const key = recentKey(e);
    if (keys.has(key)) continue;
    keys.add(key);
    list.push(e);
  }
  return list;
}

/** A new list with `entry` on top, any entry of its key removed, cut to RECENT_MAX. */
export function record(recent, entry) {
  const key = recentKey(entry);
  return [entry, ...recent.filter(e => recentKey(e) !== key)].slice(0, RECENT_MAX);
}

/**
 * Gives open space `id` the entry's colour and icon and takes the entry out of the list.
 * Mutates `colors`; never `icons` (a new object is returned when it changes, else null).
 */
export function adopt({ entry, id, recent, colors, icons }) {
  let colorsChanged = false;
  if (typeof entry.color === "string" && entry.color !== colors[id]) {
    colors[id] = entry.color;
    colorsChanged = true;
  }
  const changedIcons = typeof entry.icon === "string" && entry.icon !== icons[id] ? { ...icons, [id]: entry.icon } : null;
  return { recent: recent.filter(e => e.id !== entry.id), icons: changedIcons, colorsChanged };
}

/**
 * One pass while every machine is ready: records spaces that closed since the last
 * snapshot, prunes colours (mutating `colors`) and icons of spaces no longer open,
 * gives a space that just opened a matching entry's look, and snapshots the open
 * spaces. `seen`, `recent` and `icons` come back as the new value, or null when unchanged.
 */
export function settle({ open, seen, recent, colors, icons, now }) {
  const first = !isObject(seen);
  const openIds = new Set(open.map(s => s.id));
  let list = recent;
  let listChanged = false;
  let workIcons = icons;
  let colorsChanged = false;

  if (!first) {
    for (const id of Object.keys(seen)) {
      if (openIds.has(id) || list.some(e => e.id === id)) continue;
      const s = seen[id];
      if (!isObject(s) || typeof s.folder !== "string" || typeof s.name !== "string"
        || typeof s.named !== "boolean" || !nullOrString(s.machine)) continue;
      list = record(list, {
        id, machine: s.machine, folder: s.folder, name: s.name, named: s.named,
        color: typeof colors[id] === "string" ? colors[id] : null,
        icon: typeof icons[id] === "string" && ICON_FILE.test(icons[id]) ? icons[id] : null,
        closedAt: now,
      });
      listChanged = true;
    }
  }

  for (const id of Object.keys(colors)) {
    if (openIds.has(id)) continue;
    delete colors[id];
    colorsChanged = true;
  }
  if (Object.keys(icons).some(id => !openIds.has(id)))
    workIcons = Object.fromEntries(Object.entries(icons).filter(([id]) => openIds.has(id)));

  if (!first) {
    for (const s of open) {
      const eligible = !Object.hasOwn(seen, s.id) || (typeof seen[s.id]?.at === "number" && now - seen[s.id].at < MATCH_MS);
      if (!eligible) continue;
      // Only an entry that closed by the time the space showed: a space a few seconds old
      // keeps its look when an older sibling with its key closes.
      const key = recentKey(s);
      const arrived = Object.hasOwn(seen, s.id) ? seen[s.id].at : now;
      const entry = list.find(e => recentKey(e) === key && e.closedAt <= arrived);
      if (!entry) continue;
      const done = adopt({ entry, id: s.id, recent: list, colors, icons: workIcons });
      list = done.recent;
      listChanged = true;
      if (done.icons) workIcons = done.icons;
      if (done.colorsChanged) colorsChanged = true;
    }
  }

  const atOf = (s) => {
    const had = !first && Object.hasOwn(seen, s.id);
    const at = had ? seen[s.id]?.at : undefined;
    if (typeof at === "number") return at;
    return first || had ? 0 : now;
  };
  let same = !first;
  if (same) {
    let count = 0;
    for (const id in seen) if (Object.hasOwn(seen, id)) count++;
    same = count === open.length && open.every(s => {
      const p = Object.hasOwn(seen, s.id) ? seen[s.id] : undefined;
      return isObject(p) && p.machine === s.machine && p.folder === s.folder && p.name === s.name
        && p.named === s.named && p.at === atOf(s);
    });
  }
  let snapshot = null;
  if (!same) {
    snapshot = {};
    for (const s of open) snapshot[s.id] = { machine: s.machine, folder: s.folder, name: s.name, named: s.named, at: atOf(s) };
  }

  return { seen: snapshot, recent: listChanged ? list : null, icons: workIcons !== icons ? workIcons : null, colorsChanged };
}

/** A new list without the entry whose id is `id`. */
export function forget(recent, id) {
  return recent.filter(e => e.id !== id);
}

/** Every copied picture an open space (`icons`) or a Recent entry names; these stay on disk. */
export function picturesInUse(icons, recent) {
  const files = new Set();
  for (const file of Object.values(isObject(icons) ? icons : {})) if (typeof file === "string") files.add(file);
  for (const e of recent) if (e.icon !== null) files.add(e.icon);
  return files;
}
