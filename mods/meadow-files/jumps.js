// The Files panel's history of the files shown, as plain data with no Herdr
// imports, so `node scripts/files-check.js` runs the rules the panel runs.
// Every change of the shown file is recorded (a jump, a tab click, a file
// opened from the tree, a ctrl-clicked link), and a spot takes the caret's
// line when its file is left. Moves within one file are not, except find
// steps: the caret before the step and then the match each add a spot when
// 10+ lines from the current one, and replace it when nearer (see
// `recordFind`). So only find steps put two spots of one file next to each
// other. Back and Forward step through them like a browser:
//
//   spot       { path, line, col }: a file's line and column; line null when no caret line is known
//              (formatted Markdown, a file not loaded yet, unreadable)
//   history    { spots, at }: a place's spots, oldest first, and the one it stands on
//   histories  a Map from a place's key to its history, kept in memory only, never saved

/** At most this many spots per place; past it the oldest go first. */
export const MAX_STEPS = 50;

// Adds `spot` to `spots` (a fresh local array): a spot of the last spot's file takes its place
// when it knows its line, and is dropped when it does not.
function put(spots, spot) {
  if (spots.at(-1)?.path !== spot.path) spots.push(spot);
  else if (spot.line != null) spots[spots.length - 1] = spot;
}

/** The shown file changes from `from` (the file left, or null when none was shown) to `to`. */
export function recordStep(histories, key, from, to) {
  if (from && from.path === to.path) return;
  const h = histories.get(key);
  if (!h && !from) return;
  const spots = h ? h.spots.slice(0, h.at + 1) : [];
  if (from) put(spots, from);
  put(spots, to);
  while (spots.length > MAX_STEPS) spots.shift();
  histories.set(key, { spots, at: spots.length - 1 });
}

/** The file `spot.path` is being left: when it is the spot the history stands on, that spot takes `spot`'s line and column. */
export function markSpot(histories, key, spot) {
  const h = histories.get(key);
  if (!h || spot.line == null || h.spots[h.at].path !== spot.path) return;
  const spots = [...h.spots];
  spots[h.at] = spot;
  histories.set(key, { spots, at: h.at });
}

/** A find step this many lines or more from the spot the history stands on is a new spot; a nearer one replaces it (VS Code's TEXT_EDITOR_SELECTION_THRESHOLD). */
export const FIND_LINES = 10;

/**
 * A find step moves the caret within one file from `from` to `to` (same path, both with a line).
 * VS Code records every caret move of FIND_LINES lines or more; the panel records only find
 * steps, so the caret before the step joins first, then the match, each by the same rule: it
 * replaces the spot the history stands on when that is this file's and fewer than FIND_LINES
 * lines away or has no line (the steps ahead kept), else it is added after it (the steps ahead
 * dropped). Another file's spot is always followed. With no history a near step records nothing.
 */
export function recordFind(histories, key, from, to) {
  const h = histories.get(key);
  if (!h && Math.abs(to.line - from.line) < FIND_LINES) return;
  let spots = h ? [...h.spots] : [], at = h ? h.at : -1;
  const join = (s) => {
    const spot = spots[at];
    if (spot?.path === s.path && (spot.line == null || Math.abs(s.line - spot.line) < FIND_LINES)) spots[at] = s;
    else { spots = spots.slice(0, at + 1); spots.push(s); at = spots.length - 1; }
  };
  join(from);
  join(to);
  while (spots.length > MAX_STEPS) { spots.shift(); at--; }
  histories.set(key, { spots, at });
}

const inRange = (h, at) => at >= 0 && at < h.spots.length;

/** Moves `way` (-1 back, 1 forward) and returns the spot to open, or null when there is none that way. */
export function stepJump(histories, key, way) {
  const h = histories.get(key);
  if (!h || !inRange(h, h.at + way)) return null;
  const at = h.at + way;
  histories.set(key, { spots: h.spots, at });
  return h.spots[at];
}

/** Whether a step `way` has somewhere to go. */
export function canStep(histories, key, way) {
  const h = histories.get(key);
  return !!h && inRange(h, h.at + way);
}
