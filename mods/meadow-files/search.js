// The Files panel's word search, as plain code with no Herdr imports, so
// `node scripts/files-check.js` runs the rules the panel runs: what is
// searched (the whole word at the caret, or the exact selection on one line),
// the caret's line and column, the rg arguments, reading rg's lines, what a
// failure says, and how the matches are listed.
//
//   match  one matching line: { path, line /*1-based*/, text }
//   row    a listed match: { path, line, text, definition }
//   group  one file's rows: { path, rows }

import { WORD, isDefinition } from "./definitions.js";

/** At most this many rows are listed. */
export const MAX_MATCHES = 200;

export const NO_WORD = "No word at the caret";
export const ONE_LINE = "Select text on one line";
export const NEEDS_RG = "Needs ripgrep (rg)";

const WORD_CHAR = new RegExp(`^[${WORD}]$`, "u");
const isWord = (ch) => ch !== "" && WORD_CHAR.test(ch);

// The code point that ends at UTF-16 offset `i`, or "".
function before(value, i) {
  if (i <= 0) return "";
  const low = value.charCodeAt(i - 1);
  if (low >= 0xdc00 && low <= 0xdfff && i >= 2) {
    const high = value.charCodeAt(i - 2);
    if (high >= 0xd800 && high <= 0xdbff) return value.slice(i - 2, i);
  }
  return value[i - 1];
}

// The code point that starts at UTF-16 offset `i`, or "".
const after = (value, i) => (i < value.length ? String.fromCodePoint(value.codePointAt(i)) : "");

/** What to search: the selection when there is one, else the word around the caret. */
export function pickSearch(value, range) {
  const lo = Math.min(range.start, range.end);
  const hi = Math.max(range.start, range.end);
  if (lo !== hi) {
    const selection = value.slice(lo, hi);
    return /[\n\r]/.test(selection) ? { error: ONE_LINE } : { text: selection, word: false };
  }
  let start = lo;
  for (let ch = before(value, start); isWord(ch); ch = before(value, start)) start -= ch.length;
  let end = lo;
  for (let ch = after(value, end); isWord(ch); ch = after(value, end)) end += ch.length;
  return start === end ? { error: NO_WORD } : { text: value.slice(start, end), word: true };
}

/** The 1-based line and the 0-based UTF-16 column of `offset`. */
export function lineAt(value, offset) {
  let line = 1;
  let start = 0;
  for (let nl = value.indexOf("\n"); nl >= 0 && nl < offset; nl = value.indexOf("\n", start)) {
    line++;
    start = nl + 1;
  }
  return { line, col: offset - start };
}

/** The UTF-16 offset of `line` (1-based) and `col`, the column clamped to the line; null past the lines. */
export function lineOffset(value, line, col = 0) {
  if (line < 1) return null;
  let start = 0;
  for (let n = 1; n < line; n++) {
    const nl = value.indexOf("\n", start);
    if (nl < 0) return null;
    start = nl + 1;
  }
  let end = value.indexOf("\n", start);
  if (end < 0) end = value.length;
  if (end > start && value[end - 1] === "\r") end--;
  return start + Math.min(col, end - start);
}

/** The UTF-16 column of the first occurrence of `text` in `lineText` (a whole word when `word`), else 0. */
export function matchColumn(lineText, text, word) {
  for (let at = lineText.indexOf(text); at >= 0; at = lineText.indexOf(text, at + 1)) {
    if (!word || (!isWord(before(lineText, at)) && !isWord(after(lineText, at + text.length)))) return at;
  }
  return 0;
}

/** rg's arguments, run in the place's folder: one bounded `path\0line:text` line per match. */
export function searchArgs(text, word, ignored) {
  return [
    "--no-config", "--no-heading", "--with-filename", "--line-number", "--null", "--color", "never",
    "--max-columns", "300", "--max-columns-preview", "--max-count", String(MAX_MATCHES + 1),
    "--hidden", "--no-ignore-dot", "--no-ignore-parent", "--glob", "!.git", "--case-sensitive",
    ...(ignored ? ["--no-ignore"] : []),
    // A word holds only WORD characters, so `$` is the only one a regex reads
    // as more than itself.
    ...(word ? ["--regexp", `(?:^|[^${WORD}])${text.replaceAll("$", "\\$")}(?:[^${WORD}]|$)`]
      : ["--fixed-strings", "--regexp", text]),
    "--", ".",
  ];
}

/** The matches in rg's output, in its order; lines of any other shape are skipped. */
export function parseMatches(stdout) {
  const matches = [];
  for (const piece of stdout.split("\n")) {
    const nul = piece.indexOf("\0");
    if (nul < 0) continue;
    const rest = piece.slice(nul + 1);
    const number = /^(\d+):/.exec(rest);
    if (!number) continue;
    let text = rest.slice(number[0].length);
    if (text.endsWith("\r")) text = text.slice(0, -1);
    let path = piece.slice(0, nul);
    if (path.startsWith("./")) path = path.slice(2);
    else if (path.startsWith(".\\")) path = path.slice(2).replaceAll("\\", "/");
    matches.push({ path, line: Number(number[1]), text });
  }
  return matches;
}

/** What to say instead of the matches, or null to show them. */
export function searchFailure(result, error) {
  if (error) return /program not found/i.test(String(error)) ? NEEDS_RG : String(error);
  const { code } = result;
  if (code === 0 || code === 1) return null;
  if (code === 127) return NEEDS_RG;
  if (code === 2 && result.stdout.includes("\0")) return null;
  return result.stderr.split("\n").map((l) => l.trim()).find((l) => l) ?? `rg stopped with code ${code}`;
}

const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** The matches grouped by file, definitions first, at most MAX_MATCHES rows; `single` is the only definition. */
export function listMatches(matches, text) {
  const files = new Map();
  const definitions = [];
  for (const { path, line, text: lineText } of matches) {
    const row = { path, line, text: lineText, definition: isDefinition(lineText, text, path) };
    if (row.definition) definitions.push(row);
    if (!files.has(path)) files.set(path, []);
    files.get(path).push(row);
  }
  const sorted = [...files].map(([path, rows]) => ({
    path,
    rows: rows.sort((a, b) => b.definition - a.definition || a.line - b.line),
    defines: rows.some((r) => r.definition),
  })).sort((a, b) => b.defines - a.defines || byPath(a, b));
  const groups = [];
  let count = 0;
  for (const { path, rows } of sorted) {
    if (count === MAX_MATCHES) break;
    const kept = rows.slice(0, MAX_MATCHES - count);
    count += kept.length;
    groups.push({ path, rows: kept });
  }
  return { groups, count, cut: matches.length > MAX_MATCHES, single: definitions.length === 1 ? definitions[0] : null };
}

/** The header's count of rows. */
export function countText(count, cut) {
  if (cut) return `${MAX_MATCHES}+ matches`;
  return count === 1 ? "1 match" : `${count} matches`;
}
