// The Files panel find box's rules, as plain data with no Herdr imports, so
// `node scripts/files-check.js` runs the rules the panel runs: every match of
// the query in the open file, case-insensitive, overlapping ones too, as
// UTF-16 offsets; where typing lands (the first match at or after the caret);
// stepping through the matches with wrap both ways, and from the editor's
// selection; and the count label.

/** The label when the query is not in the file. */
export const NO_MATCHES = "No matches";

// RegExp syntax characters and "/", escaped so the query is matched as written. Only these:
// with the `u` flag an escaped "-" or other character is a syntax error.
const SYNTAX = /[\\^$.*+?()[\]{}|/]/g;

/**
 * The UTF-16 start offsets of every match of `query` in `value`, in order, overlapping ones
 * included; none for an empty query. Case-insensitive by simple case folding, which keeps a
 * code point's plane, so each match spans `query.length` code units.
 */
export function findMatches(value, query) {
  if (!query) return [];
  const re = new RegExp(query.replace(SYNTAX, "\\$&"), "giu"), starts = [];
  for (let m = re.exec(value); m; m = re.exec(value)) {
    starts.push(m.index);
    re.lastIndex = m.index + (value.codePointAt(m.index) > 0xffff ? 2 : 1);
  }
  return starts;
}

/** The index of the first of `starts` at or after `at`; 0 when all are before it, -1 when there are none. */
export function firstAtOrAfter(starts, at) {
  if (!starts.length) return -1;
  let lo = 0, hi = starts.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (starts[mid] < at) lo = mid + 1;
    else hi = mid;
  }
  return lo === starts.length ? 0 : lo;
}

/** The match one step (`way` 1 or -1) from `index` of `count`, wrapping; -1 when there are none. */
export function stepMatch(index, count, way) {
  return count ? (index + way + count) % count : -1;
}

/**
 * The match one step `way` (1 or -1) from the editor's selection `range` ({ start, end }, either
 * order), wrapping; -1 when there are none. When the selection is exactly a match (it starts at
 * one and is `length` long) that is the next or previous match; otherwise way 1 is the first
 * match at or after the selection's start and way -1 the last one before it.
 */
export function nextMatch(starts, range, length, way) {
  if (!starts.length) return -1;
  const start = Math.min(range.start, range.end), i = firstAtOrAfter(starts, start);
  const onMatch = starts[i] === start && Math.abs(range.end - range.start) === length;
  return onMatch || way < 0 ? stepMatch(i, starts.length, way) : i;
}

/** The box's label: nothing for an empty query, NO_MATCHES for none, else "N of M". */
export function findLabel(query, index, count) {
  if (!query) return "";
  return count ? `${index + 1} of ${count}` : NO_MATCHES;
}
