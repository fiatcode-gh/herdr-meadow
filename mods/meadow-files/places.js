// The Files panel's places, as plain data with no Herdr imports, so
// `node scripts/files-check.js` runs the rules the panel runs. A place is a
// repository's top folder, or a folder outside any repository, on one
// machine; the panel keys it by `JSON.stringify([machine, folder])`. For each
// place the panel keeps what it had open, across restarts:
//
//   places   a Map from a place's key to { folders, tabs }, least recently visited first
//   folders  the tree's open folders, as paths under the place's folder
//   tabs     the file tabs, as tabs.js has them

import { MAX_TABS, noTabs } from "./tabs.js";

/** At most this many places are kept; past it the least recently visited goes. */
export const MAX_PLACES = 64;

/** What the panel kept of the place `key`, or nothing open for a place not kept. */
export const placeIn = (places, key) => places.get(key) ?? { folders: [], tabs: noTabs() };

/**
 * Keeps `kept` for the place `key` as the most recently visited. A place with
 * nothing open is not kept: it would only push out others. Returns whether
 * the places changed, so an unchanged store isn't written again.
 */
export function savePlace(places, key, kept) {
  const had = places.delete(key);
  if (!kept.folders.length && !kept.tabs.open.length) return had;
  places.set(key, kept);
  while (places.size > MAX_PLACES) places.delete(places.keys().next().value);
  return true;
}

/** The places as text to store, least recently visited first. */
export const writePlaces = (places) => JSON.stringify([...places]);

const texts = (list) => Array.isArray(list) && list.every((p) => typeof p === "string");

const validTabs = (tabs) => {
  if (tabs === null || typeof tabs !== "object") return false;
  const { open, active, preview, used } = tabs;
  if (!texts(open) || open.length > MAX_TABS || new Set(open).size !== open.length) return false;
  if (!(active === null || open.includes(active)) || !(preview === null || open.includes(preview))) return false;
  return texts(used) && used.length === open.length && new Set(used).size === used.length && used.every((p) => open.includes(p));
};

/**
 * The places from stored text (null: nothing stored yet). Text that cannot be
 * read gives no places; a place that cannot be read is left out, the others
 * kept. Never throws.
 */
export function readPlaces(text) {
  const places = new Map();
  let stored;
  try { stored = JSON.parse(text ?? "[]"); } catch { return places; }
  if (!Array.isArray(stored)) return places;
  for (const entry of stored) {
    if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string") continue;
    const kept = entry[1];
    if (kept === null || typeof kept !== "object" || !texts(kept.folders) || !validTabs(kept.tabs)) continue;
    const { open, active, preview, used } = kept.tabs;
    savePlace(places, entry[0], { folders: kept.folders, tabs: { open, active, preview, used } });
  }
  return places;
}

/** At most this many of Git's answers are remembered; past it the oldest goes. */
export const MAX_TOPS = 256;

/**
 * Remembers Git's answer for `folder` (one machine's `tops`): its repository's
 * top folder, or null when it is in none.
 */
export function rememberTop(tops, folder, top) {
  tops.delete(folder);
  tops.set(folder, top);
  if (tops.size > MAX_TOPS) tops.delete(tops.keys().next().value);
}

/**
 * The repository top `folder` is in, from what Git said of folders on the same
 * machine: its own answer (null: in none), else the deepest top it lies under,
 * else undefined (unknown: ask Git).
 */
export function knownTop(tops, folder) {
  if (tops.has(folder)) return tops.get(folder);
  let found;
  for (const top of tops.values()) {
    if (!top || (found && found.length >= top.length)) continue;
    if (folder === top || folder.startsWith(top.endsWith("/") ? top : `${top}/`)) found = top;
  }
  return found;
}
