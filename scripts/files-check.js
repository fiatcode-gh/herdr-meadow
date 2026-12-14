// Checks the Files panel's tab rules from the same pure code the mod runs
// (`mods/meadow-files/tabs.js` and `places.js`): a single click previews a
// file in the one preview tab, which the next preview replaces; a double-click
// (or opening a kept file) keeps it; an open file is never opened twice, only
// focused (and kept when asked); at most 8 file tabs, the preview included,
// the least recently used closing first; closing the active tab shows the
// most recently used one left, or the tree; a dragged tab takes the place of
// the tab it is dropped on, changing only the order; the tab menu closes a
// tab, the others, the ones to its left or right, or all, and the tab it was
// opened on shows when the shown one closes; each place (a repository's top
// folder, or a folder outside one) keeps its own tabs and open folders, at
// most 64 places, the least recently visited dropped first, saved and read
// back with anything unreadable ignored; a folder under a repository top
// Git has given is placed in that repository without asking Git first; a
// line that defines a name in JS/TS, Dart, PHP, Python, Go, Rust or Kotlin is
// told from calls, imports and uses (`definitions.js`); and a search
// (`search.js`) looks for the whole word at the caret or the exact one-line
// selection, runs rg with a fixed argument list (no config, hidden files but
// not `.git`, ignored files only when asked, at most 201 bounded lines per
// file), reads rg's `path\0line:text` lines, and lists the matches grouped by
// file, files and lines holding a definition first, at most 200; steps are
// recorded per place (`jumps.js`) on every change of the shown file, the
// file left keeping its caret's line, stepped back and forward like a
// browser, a new step dropping the steps ahead, each place keeping at most 50;
// and the find box (`find.js`) finds every case-insensitive match of its
// query, overlapping ones included, selects the first at or after the caret,
// steps through them with wrap both ways and labels them "N of M"; find
// steps join the history by VS Code's rule (`recordFind`: the caret before
// the step, then the match, each 10 lines or more from the current spot is a
// new step, nearer replaces it, another file always adds), and the box steps
// from the editor's selection (`nextMatch`); and the tree (`tree.js`) reads
// Git's status into change marks and ignored paths, at most 5,000 marks with
// ignored entries not counted, and dims a row Git ignores, a folder whose own
// `.gitignore` Git ignores (`.venv`, `.pytest_cache`), and every row inside
// either, but not another folder that only holds ignored files (checked
// against real Git in a scratch repository).
//
// Run: node scripts/files-check.js   (exit 0 and PASS when every check holds)

import { MAX_TABS, noTabs, openTab, keepTab, showTab, closeTab, closeTabs, moveTab } from "../mods/meadow-files/tabs.js";
import { MAX_PLACES, MAX_TOPS, placeIn, savePlace, readPlaces, writePlaces, knownTop, rememberTop } from "../mods/meadow-files/places.js";
import { WORD, languageOf, isDefinition } from "../mods/meadow-files/definitions.js";
import { MAX_MATCHES, NO_WORD, ONE_LINE, NEEDS_RG, pickSearch, lineAt, lineOffset, matchColumn, searchArgs, parseMatches, searchFailure, listMatches, countText } from "../mods/meadow-files/search.js";
import { MAX_STEPS, FIND_LINES, recordStep, markSpot, stepJump, canStep, recordFind } from "../mods/meadow-files/jumps.js";
import { NO_MATCHES, findMatches, firstAtOrAfter, stepMatch, nextMatch, findLabel } from "../mods/meadow-files/find.js";
import { STATUS_ARGS, readStatus, walkTree } from "../mods/meadow-files/tree.js";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const failures = [];
const expect = (what, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
// Opens each of `paths` in turn (kept unless `keep` is false); the tabs after, and every path closed on the way.
const opened = (paths, keep = true, from = noTabs()) => paths.reduce(({ tabs, closed }, path) => {
  const next = openTab(tabs, path, keep);
  return { tabs: next.tabs, closed: [...closed, ...next.closed] };
}, { tabs: from, closed: [] });
const view = ({ open, active, preview }) => ({ open, active, preview });

expect("tree shows when nothing is open", view(noTabs()), { open: [], active: null, preview: null });

// Preview
{
  const { tabs, closed } = opened(["a.md", "b.md"], false);
  expect("a second single click replaces the preview", view(tabs), { open: ["b.md"], active: "b.md", preview: "b.md" });
  expect("the replaced preview is closed", closed, ["a.md"]);
}
{
  const { tabs } = opened(["c.md"], false, opened(["a.md", "b.md"]).tabs);
  expect("a preview opens after the kept tabs", view(tabs), { open: ["a.md", "b.md", "c.md"], active: "c.md", preview: "c.md" });
  const middle = opened(["d.md"], false, showTab(opened(["e.md"], true, tabs).tabs, "b.md"));
  expect("a new preview takes the old preview's place in the strip", view(middle.tabs), { open: ["a.md", "b.md", "d.md", "e.md"], active: "d.md", preview: "d.md" });
  expect("only the old preview closes", middle.closed, ["c.md"]);
}

// Keep
{
  const { tabs, closed } = opened(["a.md"], true, opened(["a.md"], false).tabs);
  expect("a double-click keeps the preview", view(tabs), { open: ["a.md"], active: "a.md", preview: null });
  expect("keeping closes nothing", closed, []);
}
expect("a double-click on the preview tab keeps it", view(keepTab(opened(["a.md"], false).tabs, "a.md")), { open: ["a.md"], active: "a.md", preview: null });
{
  const tabs = opened(["c.md"], false, opened(["a.md", "b.md"]).tabs).tabs;
  expect("keeping a kept tab changes nothing, the preview on another tab included", view(keepTab(tabs, "a.md")), { open: ["a.md", "b.md", "c.md"], active: "c.md", preview: "c.md" });
}
{
  const { tabs, closed } = opened(["b.md"], false, opened(["a.md"]).tabs);
  expect("a preview leaves a kept tab open", view(tabs), { open: ["a.md", "b.md"], active: "b.md", preview: "b.md" });
  expect("previewing beside a kept tab closes nothing", closed, []);
}
{
  const { tabs, closed } = opened(["c.md"], false, opened(["b.md"], true, opened(["a.md"], false).tabs).tabs);
  expect("opening another file kept leaves the preview for the next single click", view(tabs), { open: ["c.md", "b.md"], active: "c.md", preview: "c.md" });
  expect("and that click replaces it", closed, ["a.md"]);
}

// Dedupe
{
  const { tabs, closed } = opened(["a.md"], false, opened(["a.md", "b.md"]).tabs);
  expect("a single click on an open kept file focuses it, still kept", view(tabs), { open: ["a.md", "b.md"], active: "a.md", preview: null });
  expect("focusing closes nothing", closed, []);
}
{
  const { tabs } = opened(["a.md"], false, opened(["a.md"], false).tabs);
  expect("a single click on the previewed file keeps one preview tab", view(tabs), { open: ["a.md"], active: "a.md", preview: "a.md" });
}
{
  const { tabs } = opened(["a.md"], true, opened(["b.md"], true, opened(["a.md"], false).tabs).tabs);
  expect("opening the previewed file kept (a ctrl-click) keeps it in place", view(tabs), { open: ["a.md", "b.md"], active: "a.md", preview: null });
}

// Cap
const eight = Array.from({ length: MAX_TABS }, (_, i) => `f${i + 1}`);
expect("the cap is 8 file tabs", MAX_TABS, 8);
{
  const full = opened(eight);
  expect("eight tabs stay open", full.tabs.open, eight);
  expect("eight tabs close nothing", full.closed, []);
  const { tabs, closed } = opened(["f9"], true, showTab(full.tabs, "f1"));
  expect("a ninth tab closes the least recently used", closed, ["f2"]);
  expect("the strip keeps eight with the new one", tabs.open, ["f1", "f3", "f4", "f5", "f6", "f7", "f8", "f9"]);
  expect("the new tab shows", tabs.active, "f9");
}
{
  const withPreview = opened(["p"], false, opened(eight.slice(0, 7)).tabs);
  expect("the preview counts toward the cap", withPreview.tabs.open.length, 8);
  const { tabs, closed } = opened(["k"], true, showTab(withPreview.tabs, "f1"));
  expect("a kept ninth closes the least recently used, here a kept one", closed, ["f2"]);
  expect("the preview stays a preview", tabs.preview, "p");
  const replaced = opened(["q"], false, withPreview.tabs);
  expect("replacing the preview at the cap closes only the preview", replaced.closed, ["p"]);
}
{
  const { tabs, closed } = opened(["k"], true, showTab(showTab(opened(["p"], false, opened(eight.slice(0, 7)).tabs).tabs, "f1"), "f2"));
  expect("at the cap, use decides what closes, not the order opened", closed, ["f3"]);
  expect("a ninth tab leaves eight", tabs.open.length, 8);
}
{
  // The preview least recently used: opened, then every kept tab used after it.
  let tabs = opened(["p"], false, opened(eight.slice(0, 7)).tabs).tabs;
  for (const path of eight.slice(0, 7)) tabs = showTab(tabs, path);
  const next = openTab(tabs, "k", true);
  expect("the least recently used preview closes at the cap", next.closed, ["p"]);
  expect("no preview is left", next.tabs.preview, null);
}

// Close
{
  let tabs = showTab(showTab(opened(["a", "b", "c"]).tabs, "a"), "c");
  tabs = closeTab(tabs, "c");
  expect("closing the active tab shows the most recently used one left", tabs.active, "a");
  expect("the closed tab leaves the strip", tabs.open, ["a", "b"]);
  tabs = closeTab(tabs, "a");
  expect("then the next most recently used", tabs.active, "b");
  tabs = closeTab(tabs, "b");
  expect("closing the last tab shows the tree", view(tabs), { open: [], active: null, preview: null });
}
{
  const tabs = closeTab(opened(["a", "b"]).tabs, "a");
  expect("closing another tab keeps the active one", view(tabs), { open: ["b"], active: "b", preview: null });
}
{
  const tabs = closeTab(opened(["b"], false, opened(["a"]).tabs).tabs, "b");
  expect("closing the preview clears it", view(tabs), { open: ["a"], active: "a", preview: null });
}
{
  const tabs = closeTab(showTab(opened(["a", "b"]).tabs, null), "b");
  expect("closing a tab while the tree shows keeps the tree", view(tabs), { open: ["a"], active: null, preview: null });
  expect("the tree keeps its tabs", view(showTab(opened(["a", "b"]).tabs, null)), { open: ["a", "b"], active: null, preview: null });
}
expect("closing a file that is not open changes nothing", view(closeTab(opened(["a"]).tabs, "z")), { open: ["a"], active: "a", preview: null });
expect("showing a file that is not open changes nothing", view(showTab(opened(["a"]).tabs, "z")), { open: ["a"], active: "a", preview: null });

// Move
{
  const tabs = showTab(opened(["c", "d"], false, opened(["a", "b"]).tabs).tabs, "b");
  expect("moving left takes the tab's place, the ones between shift right", moveTab(tabs, "d", "a").open, ["d", "a", "b"]);
  const four = opened(["a", "b", "c", "d"]).tabs;
  expect("moving right takes the tab's place, the ones between shift left", moveTab(four, "a", "c").open, ["b", "c", "a", "d"]);
  expect("a move to the first place", moveTab(four, "c", "a").open, ["c", "a", "b", "d"]);
  expect("a move to the last place", moveTab(four, "b", "d").open, ["a", "c", "d", "b"]);
  const moved = moveTab(tabs, "a", "d");
  expect("a move keeps the shown tab and the preview", view(moved), { open: ["b", "d", "a"], active: "b", preview: "d" });
  expect("a move keeps the use order", moved.used, tabs.used);
  expect("a move leaves the tabs it came from as they were", tabs.open, ["a", "b", "d"]);
  expect("a tab dropped on itself changes nothing", moveTab(four, "b", "b"), four);
  expect("moving a file that is not open changes nothing", moveTab(four, "z", "b"), four);
  expect("dropping on a file that is not open changes nothing", moveTab(four, "b", "z"), four);
}

// The tab menu
{
  // a b c d e, c the preview, d shown; used least to most recently: a b c e d.
  const five = showTab(opened(["d", "e"], true, opened(["c"], false, opened(["a", "b"]).tabs).tabs).tabs, "d");
  const shape = ({ tabs, closed }) => ({ ...view(tabs), used: tabs.used, closed });
  expect("the starting tabs", shape({ tabs: five, closed: [] }), { open: ["a", "b", "c", "d", "e"], active: "d", preview: "c", used: ["a", "b", "c", "e", "d"], closed: [] });
  expect("Close closes that tab as × does", closeTabs(five, "b", "this"), { tabs: closeTab(five, "b"), closed: ["b"] });
  expect("Close on the shown tab shows the last one used", shape(closeTabs(five, "d", "this")),
    { open: ["a", "b", "c", "e"], active: "e", preview: "c", used: ["a", "b", "c", "e"], closed: ["d"] });
  expect("Close others leaves that tab, shown and the most recently used", shape(closeTabs(five, "b", "others")),
    { open: ["b"], active: "b", preview: null, used: ["b"], closed: ["a", "c", "d", "e"] });
  expect("Close to the left closes the tabs before it and keeps the shown one after it", shape(closeTabs(five, "c", "left")),
    { open: ["c", "d", "e"], active: "d", preview: "c", used: ["c", "e", "d"], closed: ["a", "b"] });
  expect("Close to the left closing the shown one shows that tab", shape(closeTabs(five, "e", "left")),
    { open: ["e"], active: "e", preview: null, used: ["e"], closed: ["a", "b", "c", "d"] });
  expect("Close to the right closes the tabs after it, the shown one too, and shows that tab", shape(closeTabs(five, "b", "right")),
    { open: ["a", "b"], active: "b", preview: null, used: ["a", "b"], closed: ["c", "d", "e"] });
  expect("Close to the right keeps the shown one before it, the preview and the use order", shape(closeTabs(five, "d", "right")),
    { open: ["a", "b", "c", "d"], active: "d", preview: "c", used: ["a", "b", "c", "d"], closed: ["e"] });
  expect("the tabs left keep their use order", shape(closeTabs(showTab(five, "a"), "c", "right")),
    { open: ["a", "b", "c"], active: "a", preview: "c", used: ["b", "c", "a"], closed: ["d", "e"] });
  expect("a tab the menu shows becomes the most recently used", closeTabs(showTab(showTab(five, "a"), "d"), "b", "right").tabs.used, ["a", "b"]);
  expect("Close all shows the tree", shape(closeTabs(five, "c", "all")),
    { open: [], active: null, preview: null, used: [], closed: ["a", "b", "c", "d", "e"] });
  expect("Close all while the tree shows keeps the tree", view(closeTabs(showTab(five, null), "a", "all").tabs), view(noTabs()));
  expect("Close others while the tree shows keeps the tree", view(closeTabs(showTab(five, null), "a", "others").tabs), { open: ["a"], active: null, preview: null });
  const one = opened(["a"]).tabs;
  for (const [what, tabsBefore, path, which] of [
    ["Close others with one tab", one, "a", "others"],
    ["Close to the left on the first tab", five, "a", "left"],
    ["Close to the right on the last tab", five, "e", "right"],
  ]) expect(`${what} closes nothing and changes nothing`, closeTabs(tabsBefore, path, which), { tabs: tabsBefore, closed: [] });
  for (const which of ["this", "others", "left", "right", "all"])
    expect(`the menu on a file that is not open (${which}) changes nothing`, closeTabs(five, "z", which), { tabs: five, closed: [] });
  expect("the menu leaves the tabs it came from as they were", five.open, ["a", "b", "c", "d", "e"]);
}

// Places
const place = (tabs, folders = []) => ({ folders, tabs });
const keys = (places) => [...places.keys()];
{
  const places = new Map();
  expect("a place not seen yet has nothing open", placeIn(places, "A"), place(noTabs()));
  const inA = opened(["p.md"], false, opened(["x.md", "y.md"]).tabs).tabs;
  savePlace(places, "A", place(inA, ["src", "src/lib"]));
  savePlace(places, "B", place(opened(["z.md"]).tabs));
  expect("a place's tabs come back, shown and preview", view(placeIn(places, "A").tabs), { open: ["x.md", "y.md", "p.md"], active: "p.md", preview: "p.md" });
  expect("with their use order", placeIn(places, "A").tabs.used, ["x.md", "y.md", "p.md"]);
  expect("and its open folders", placeIn(places, "A").folders, ["src", "src/lib"]);
  expect("another place keeps its own", view(placeIn(places, "B").tabs), { open: ["z.md"], active: "z.md", preview: null });
  expect("places are kept least recently visited first", keys(places), ["A", "B"]);
  savePlace(places, "A", placeIn(places, "A"));
  expect("saving a place again makes it the most recently visited", keys(places), ["B", "A"]);
}
{
  const places = new Map();
  savePlace(places, "A", place(opened(["x.md"]).tabs));
  expect("saving a place with something open changes the store", savePlace(places, "B", place(noTabs(), ["src"])), true);
  expect("open folders alone are kept", placeIn(places, "B").folders, ["src"]);
  savePlace(places, "A", place(closeTab(placeIn(places, "A").tabs, "x.md")));
  expect("a place left with nothing open is not kept", keys(places), ["B"]);
  expect("saving a place with nothing open, not kept before, changes nothing", savePlace(places, "C", place(noTabs())), false);
  expect("and keeps nothing", keys(places), ["B"]);
}
{
  const fill = (n) => {
    const places = new Map();
    for (let i = 0; i < n; i++) savePlace(places, `p${i}`, place(opened([`f${i}`]).tabs));
    return places;
  };
  expect("the cap is 64 places", MAX_PLACES, 64);
  const full = fill(64);
  expect("64 places are all kept", full.size, 64);
  savePlace(full, "p64", place(opened(["f64"]).tabs));
  expect("a 65th drops the least recently visited", [full.size, full.has("p0"), full.has("p1"), keys(full).at(-1)], [64, false, true, "p64"]);
  const revisited = fill(64);
  savePlace(revisited, "p0", placeIn(revisited, "p0"));
  savePlace(revisited, "p64", place(opened(["f64"]).tabs));
  expect("a place visited again is not the one dropped", [revisited.has("p0"), revisited.has("p1")], [true, false]);
}

// Stored places
{
  const places = new Map();
  const moved = moveTab(opened(["x.md", "y.md", "z.md"]).tabs, "z.md", "x.md");
  savePlace(places, '[null,"/r"]', place(showTab(moved, null), ["src"]));
  savePlace(places, '["box","/r"]', place(opened(["q.md"], false).tabs));
  const back = readPlaces(writePlaces(places));
  expect("stored places read back as they were, in visiting order", [...back], [...places]);
  expect("tabs come back in the order they were moved to", placeIn(back, '[null,"/r"]').tabs.open, ["z.md", "x.md", "y.md"]);
}
expect("nothing stored yet: no places", keys(readPlaces(null)), []);
for (const [what, text] of [["text that is not JSON", "{oops"], ["something not a list", '{"A":{}}'], ["null", "null"]])
  expect(`stored ${what}: no places, no error`, keys(readPlaces(text)), []);
{
  const many = Array.from({ length: 70 }, (_, i) => [`p${i}`, place(opened([`f${i}`]).tabs)]);
  const back = readPlaces(JSON.stringify(many));
  expect("more than 64 stored keeps the 64 most recently visited", [back.size, keys(back)[0], keys(back).at(-1)], [64, "p6", "p69"]);
}
{
  // a.md and b.md open, b.md shown, no preview.
  const tabs = opened(["a.md", "b.md"]).tabs, good = ["A", place(tabs, ["src"])];
  const nine = Array.from({ length: MAX_TABS + 1 }, (_, i) => `f${i}`);
  const withTabs = (change) => ["B", place({ ...tabs, ...change })];
  for (const [what, entry] of [
    ["a place that is not a key and a value", ["B"]],
    ["a key that is not text", [1, place(tabs)]],
    ["a place with no tabs", ["B", { folders: [] }]],
    ["folders that are not a list", ["B", { folders: "src", tabs }]],
    ["a folder that is not text", ["B", { folders: [3], tabs }]],
    ["open files that are not a list", withTabs({ open: "a.md" })],
    ["an open file that is not text", withTabs({ open: ["a.md", 2], used: ["a.md", 2] })],
    ["a file open twice", withTabs({ open: ["a.md", "a.md"], used: ["a.md", "a.md"], active: "a.md" })],
    ["more than 8 tabs", withTabs({ open: nine, used: nine, active: null })],
    ["a shown file that is not open", withTabs({ active: "c.md" })],
    ["no shown file at all", withTabs({ active: undefined })],
    ["a preview that is not open", withTabs({ preview: "c.md" })],
    ["a use order missing an open file", withTabs({ used: ["b.md"] })],
    ["a use order with a file not open", withTabs({ used: ["a.md", "c.md"] })],
    ["a use order with a file twice", withTabs({ used: ["b.md", "b.md"] })],
    ["an entry of 3 elements", ["B", place(tabs), 1]],
  ]) expect(`stored ${what} is ignored, the other places kept`, [...readPlaces(JSON.stringify([good, entry]))], [good]);
}

expect("a null entry is dropped without throwing, the other places kept", [...readPlaces(JSON.stringify([["B", null], ["A", place(opened(["a.md"]).tabs)]]))].map((e) => e[0]), ["A"]);

// Which repository a folder is in
{
  const tops = new Map();
  rememberTop(tops, "/r/src", "/r");
  rememberTop(tops, "/home", null);
  rememberTop(tops, "/r/vendor/lib/x", "/r/vendor/lib");
  expect("Git's own answer for a folder", knownTop(tops, "/r/src"), "/r");
  expect("a folder Git said is in no repository", knownTop(tops, "/home"), null);
  expect("a folder under a known top is in that repository", knownTop(tops, "/r/docs/a"), "/r");
  expect("the top itself", knownTop(tops, "/r"), "/r");
  expect("the deepest known top wins, for a repository inside another", knownTop(tops, "/r/vendor/lib/y"), "/r/vendor/lib");
  {
    const t = new Map();
    rememberTop(t, "/r/vendor/lib/x", "/r/vendor/lib");
    rememberTop(t, "/r/src", "/r");
    expect("the deepest known top wins whichever was stored first", knownTop(t, "/r/vendor/lib/src"), "/r/vendor/lib");
  }
  expect("a folder whose name only starts like a top is not under it", knownTop(tops, "/rx"), undefined);
  expect("a folder under one in no repository is unknown", knownTop(tops, "/home/me"), undefined);
  expect("a folder nothing tells of is unknown", knownTop(tops, "/elsewhere"), undefined);
  rememberTop(tops, "/r/vendor/lib/x", null);
  expect("a later answer replaces an earlier one", [knownTop(tops, "/r/vendor/lib/x"), knownTop(tops, "/r/vendor/lib/y")], [null, "/r"]);
}
{
  const tops = new Map();
  for (let i = 0; i <= MAX_TOPS; i++) rememberTop(tops, `/f${i}`, null);
  expect("past MAX_TOPS answers the oldest is forgotten", [tops.size, tops.has("/f0"), tops.has(`/f${MAX_TOPS}`)], [MAX_TOPS, false, true]);
}
{
  const tops = new Map();
  for (let i = 0; i < MAX_TOPS; i++) rememberTop(tops, `/f${i}`, null);
  rememberTop(tops, "/f0", null); rememberTop(tops, "/new", null);
  expect("re-remembering a folder makes it the newest", [tops.has("/f0"), tops.has("/f1")], [true, false]);
}

// Definitions
{
  // [line, want] or [line, want, name]; the name is `Thing` unless given.
  const tables = {
    "a.ts": [
      ["function Thing(a) {", true],
      ["export function Thing(a, b) {", true],
      ["export default function Thing() {}", true],
      ["export async function* Thing() {", true],
      ["declare function Thing(x: number): void;", true],
      ["class Thing {", true],
      ["export default class Thing extends Base {", true],
      ["export abstract class Thing {", true],
      ["export interface Thing<T> {", true],
      ["type Thing = string;", true],
      ["export const enum Thing {", true],
      ["namespace Thing {", true],
      ["const Thing = 1;", true],
      ["export let Thing: number = 2;", true],
      ["var Thing;", true],
      ["  Thing(path, cx) {", true],
      ["  async Thing() {", true],
      ["  static Thing(x) {", true],
      ["  get Thing() {", true],
      ["  #Thing() {", true],
      ["  private async Thing(a: string): Promise<void> {", true],
      ["  Thing<T>(x: T): T {", true],
      ["  Thing: function (a) {", true],
      ["  Thing: async (a) => {", true],
      ["  Thing = (e) => {", true],
      ["  static Thing = async () => 1;", true],
      ["  Thing: x => x,", true],
      ["  @Input() Thing(a) {", true],
      ["Thing(a, b);", false],
      ["const x = Thing(a);", false],
      ["const { tabs, closed } = Thing(this.tabs, path);", false],
      ['import { Thing } from "./a.js";', false],
      ["export { Thing };", false],
      ["return Thing(x);", false],
      ["new Thing();", false],
      ["Thing(a, function () {", false],
      ["Thing(a, () => {", false],
      ["x.Thing(a) {", false],
      ["Thing = 5;", false],
      ["// function Thing() {", false],
      ["function Things() {", false],
      ["const $Thing = 1;", false],
      ["if (Thing) {", false],
      ["if (a) {", false, "if"],
      ["function $el() {", true, "$el"],
    ],
    "a.dart": [
      ["class Thing {", true],
      ["abstract class Thing {", true],
      ["sealed class Thing {", true],
      ["abstract interface class Thing {", true],
      ["mixin Thing on Base {", true],
      ["enum Thing {", true],
      ["extension Thing on String {", true],
      ["extension type Thing(int v) {", true],
      ["typedef Thing = void Function();", true],
      ["void Thing() {", true],
      ["Future<void> Thing(String a) async {", true],
      ["static int Thing(int x) => x;", true],
      ["Thing() {", true],
      ["int get Thing => 1;", true],
      ["set Thing(int v) {", true],
      ["Stream<int> Thing() async* {", true],
      ["final Thing = 1;", true],
      ["const Thing = 2;", true],
      ['final String Thing = "a";', true],
      ["static const int Thing = 4;", true],
      ["late final Foo Thing;", true],
      ["@override void Thing() {", true],
      ["Thing();", false],
      ["final x = Thing(a);", false],
      ["import 'package:a/Thing.dart';", false],
      ["Thing(a, () {", false],
      ["return Thing;", false],
      ["print(Thing);", false],
      ["const Thing({super.key});", false],
      ["Thing(this.a);", false],
    ],
    "a.php": [
      ["class Thing {", true],
      ["final class Thing", true],
      ["abstract class Thing extends Base", true],
      ["readonly class Thing {", true],
      ["interface Thing", true],
      ["trait Thing {", true],
      ["enum Thing: string {", true],
      ["function Thing($a) {", true],
      ["public function Thing(): void", true],
      ["public static function Thing(", true],
      ["private function &Thing(", true],
      ["abstract protected function Thing();", true],
      ["const Thing = 1;", true],
      ["public const Thing = 'a';", true],
      ["final public const string Thing = 'x';", true],
      ["define('Thing', 1);", true],
      ["#[Route('/')] public function Thing() {", true],
      ["private $thing;", true, "$thing"],
      ["public ?string $thing = null;", true, "$thing"],
      ["protected static array $thing = [];", true, "$thing"],
      ["public readonly int $thing;", true, "$thing"],
      ["Thing();", false],
      ["$x = new Thing();", false],
      ["use App\\Thing;", false],
      ["Thing::create();", false],
      ["$this->Thing();", false],
      ["return Thing($x);", false],
      ["$thing = 5;", false, "$thing"],
    ],
    "a.py": [
      ["def Thing(a):", true],
      ["    def Thing(self):", true],
      ["async def Thing():", true],
      ["class Thing:", true],
      ["class Thing(Base):", true],
      ["type Thing = int", true],
      ["Thing = 1", true],
      ["Thing: int = 1", true],
      ["Thing()", false],
      ["x = Thing()", false],
      ["from a import Thing", false],
      ["import Thing", false],
      ["    Thing = 1", false],
      ["Thing == 1", false],
      ["@Thing", false],
      ["print(Thing)", false],
    ],
    "a.go": [
      ["func Thing(a int) {", true],
      ["func Thing[T any](v T) T {", true],
      ["func (s *Server) Thing(w http.ResponseWriter) {", true],
      ["func (Server) Thing() {", true],
      ["type Thing struct {", true],
      ["type Thing interface {", true],
      ["type Thing = int", true],
      ["var Thing = 1", true],
      ["var Thing int", true],
      ["const Thing = 2", true],
      ["Thing()", false],
      ["x := Thing(a)", false],
      ["s.Thing(a)", false],
      ["return Thing", false],
      ["go Thing()", false],
      ["defer Thing()", false],
    ],
    "a.rs": [
      ["fn Thing() {", true],
      ["pub fn Thing<T>(v: T) -> T {", true],
      ["pub(crate) async fn Thing() {", true],
      ["const fn Thing() -> u8 {", true],
      ["pub unsafe fn Thing()", true],
      ['pub extern "C" fn Thing(', true],
      ["struct Thing {", true],
      ["pub struct Thing<T>(T);", true],
      ["enum Thing {", true],
      ["pub trait Thing: Clone {", true],
      ["type Thing = u32;", true],
      ["union Thing {", true],
      ["mod Thing;", true],
      ["pub mod Thing {", true],
      ["const Thing: u32 = 1;", true],
      ['static Thing: &str = "";', true],
      ["static mut Thing: u32 = 0;", true],
      ["macro_rules! Thing {", true],
      ["#[inline] pub fn Thing() {", true],
      ["Thing();", false],
      ["let x = Thing(a);", false],
      ["use crate::Thing;", false],
      ["impl Thing {", false],
      ["impl Clone for Thing {", false],
      ["Thing::new()", false],
      ["let Thing = 1;", false],
      ["Thing!(x);", false],
    ],
    "a.kt": [
      ["fun Thing() {", true],
      ["private fun Thing(a: Int) {", true],
      ["suspend fun Thing()", true],
      ["override fun Thing() =", true],
      ["fun <T> Thing(v: T): T", true],
      ["fun String.Thing(): Int", true],
      ["inline fun <reified T> Thing()", true],
      ["class Thing", true],
      ["data class Thing(val a: Int)", true],
      ["sealed class Thing {", true],
      ["enum class Thing {", true],
      ["interface Thing {", true],
      ["fun interface Thing {", true],
      ["object Thing {", true],
      ["companion object Thing {", true],
      ["typealias Thing = Int", true],
      ["val Thing = 1", true],
      ["var Thing: Int = 0", true],
      ["private val Thing by lazy {", true],
      ["const val Thing = 1", true],
      ["lateinit var Thing: Foo", true],
      ["@JvmStatic fun Thing() {", true],
      ["Thing()", false],
      ["val x = Thing(a)", false],
      ["import a.b.Thing", false],
      ["x.Thing(a)", false],
      ["return Thing", false],
      ["Thing(a) {", false],
    ],
  };
  for (const [file, cases] of Object.entries(tables)) {
    const lang = languageOf(file);
    for (const [line, want, name = "Thing"] of cases) expect(`${lang}: ${line}${name === "Thing" ? "" : ` (${name})`}`, isDefinition(line, name, file), want);
  }
  for (const file of ["README.md", "a.sh", "Makefile"])
    expect(`no definitions in ${file}`, isDefinition("function Thing() {", "Thing", file), false);
  for (const [file, want] of [["a.TS", "js"], ["a.d.ts", "js"], ["a.md", null], ["Makefile", null], ["a.kts", "kt"], ["a.mjs", "js"], ["a.pyi", "py"], ["src/a.b/Makefile", null]])
    expect(`the language of ${file}`, languageOf(file), want);
  for (const name of ["meadow-files.open", "a b", ""])
    expect(`a name that is not a word (${JSON.stringify(name)}) is never defined`, isDefinition(`function ${name}() {`, name, "a.ts"), false);
  expect("a name's characters take letters, marks, digits, _ and $", new RegExp(`^[${WORD}]+$`, "u").test("é_1$x"), true);
}

// Search
{
  const caret = (value, at) => pickSearch(value, { start: at, end: at });
  const thing = { text: "thing", word: true };
  for (const at of [2, 4, 7]) expect(`the caret at ${at} in "a thing b" picks the word`, caret("a thing b", at), thing);
  expect("a caret right after a space picks the word after it", caret("a thing b", 8), { text: "b", word: true });
  expect("a word keeps its $", caret("x = $el.y", 5), { text: "$el", word: true });
  expect("a word keeps letters with marks, digits and _", caret("naïve_1 + 2", 0), { text: "naïve_1", word: true });
  expect("an astral letter is kept whole", caret("𝑥y = 1", 2), { text: "𝑥y", word: true });
  expect("a caret right after an astral letter picks it", caret("a 𝑥", 4), { text: "𝑥", word: true });
  expect("a caret between non-word characters has no word", caret("a + b", 2), { error: NO_WORD });
  expect("an empty file has no word", caret("", 0), { error: NO_WORD });
  expect("a reversed selection is read as its range", pickSearch("meadow-files.open x", { start: 4, end: 0 }), { text: "mead", word: false });
  expect("a selection is searched literally", pickSearch("meadow-files.open x", { start: 0, end: 17 }), { text: "meadow-files.open", word: false });
  expect("a selection is not trimmed", pickSearch("x a y", { start: 1, end: 4 }), { text: " a ", word: false });
  expect("a selection over two lines is refused", pickSearch("a\nb", { start: 0, end: 3 }), { error: ONE_LINE });
  expect("a selection holding a CR is refused", pickSearch("a\r\n", { start: 0, end: 2 }), { error: ONE_LINE });

  expect("line and column of an offset", lineAt("ab\ncd\n", 4), { line: 2, col: 1 });
  expect("the first offset is line 1, column 0", lineAt("ab", 0), { line: 1, col: 0 });
  expect("the offset of a line and column", lineOffset("ab\ncd\nef", 3, 1), 7);
  expect("a column past the line's end is clamped", lineOffset("ab\ncd\nef", 2, 99), 5);
  expect("a line's final CR is not part of it", lineOffset("ab\r\ncd", 1, 9), 2);
  expect("the column defaults to 0", lineOffset("ab\ncd\nef", 2), 3);
  expect("a line past the end has no offset", lineOffset("ab\ncd\nef", 4), null);
  expect("line 0 has no offset", lineOffset("ab\ncd\nef", 0), null);
  const v = "ab\ncd\n\nef";
  for (let o = 0; o <= v.length; o++) {
    const { line, col } = lineAt(v, o);
    expect(`offset ${o} comes back from its line and column`, lineOffset(v, line, col), o);
  }

  expect("the caret goes on the first whole word", matchColumn("  a = thing(thing)", "thing", true), 6);
  expect("a longer word is not the word", matchColumn("things thing", "thing", true), 7);
  expect("a $ before it makes another word", matchColumn("$thing thing", "thing", true), 7);
  expect("an astral letter before it makes another word", matchColumn("𝑥thing thing", "thing", true), 8);
  expect("a selection matches anywhere", matchColumn("a.open(", ".open", false), 1);
  expect("no occurrence: column 0", matchColumn("nothing here", "thing", true), 0);
  expect("no literal occurrence: column 0", matchColumn("abc", "x", false), 0);

  const head = ["--no-config", "--no-heading", "--with-filename", "--line-number", "--null", "--color", "never",
    "--max-columns", "300", "--max-columns-preview", "--max-count", "201",
    "--hidden", "--no-ignore-dot", "--no-ignore-parent", "--glob", "!.git", "--case-sensitive"];
  const thingRegexp = ["--regexp", `(?:^|[^${WORD}])thing(?:[^${WORD}]|$)`, "--", "."];
  expect("rg arguments for a word", searchArgs("thing", true, false), [...head, ...thingRegexp]);
  expect("rg arguments for a word with ignored files", searchArgs("thing", true, true), [...head, "--no-ignore", ...thingRegexp]);
  expect("a word's $ is escaped", searchArgs("$el", true, false).at(-3), `(?:^|[^${WORD}])\\$el(?:[^${WORD}]|$)`);
  expect("rg arguments for a selection", searchArgs("-x y", false, false), [...head, "--fixed-strings", "--regexp", "-x y", "--", "."]);
  expect("the word pattern finds whole words only", ["foo($x)", "a$x", "é$x", "$xy", "$x"].map((s) => new RegExp(searchArgs("$x", true, false).at(-3), "u").test(s)), [true, false, false, false, true]);

  expect("rg lines are read", parseMatches("./a.js\u00002:x = thing\r\n./b/c.ts\u000010:thing()\n\n"),
    [{ path: "a.js", line: 2, text: "x = thing" }, { path: "b/c.ts", line: 10, text: "thing()" }]);
  expect("a Windows path uses /", parseMatches(".\\src\\a.js\u00003:y"), [{ path: "src/a.js", line: 3, text: "y" }]);
  expect("lines without a NUL or a line number are skipped, a last line without \\n is kept",
    parseMatches("./a:1:x\n./b\u0000x:y\n./c\u00004:z"), [{ path: "c", line: 4, text: "z" }]);
  expect("a text holding colons is kept whole", parseMatches("./a\u00001:a:b:c"), [{ path: "a", line: 1, text: "a:b:c" }]);

  expect("rg not installed (exec)", searchFailure(undefined, new Error("cannot start rg: program not found")), NEEDS_RG);
  expect("another exec failure shows as is", searchFailure(undefined, new Error("output too large")), "Error: output too large");
  expect("rg not found (code 127)", searchFailure({ code: 127, stdout: "", stderr: "sh: rg: not found" }), NEEDS_RG);
  expect("code 0 is no failure", searchFailure({ code: 0, stdout: "./a\u00001:x\n", stderr: "" }), null);
  expect("code 1 is no failure", searchFailure({ code: 1, stdout: "", stderr: "" }), null);
  expect("code 2 with matches shows the matches", searchFailure({ code: 2, stdout: "./a\u00001:x\n", stderr: "rg: ./b: Permission denied" }), null);
  expect("code 2 without matches shows rg's first line", searchFailure({ code: 2, stdout: "", stderr: "\nrg: regex parse error\nmore" }), "rg: regex parse error");
  expect("a silent failure names its code", searchFailure({ code: 3, stdout: "", stderr: "" }), "rg stopped with code 3");

  const row = (path, line, text) => ({ path, line, text });
  const rows = [row("b.js", 5, "Thing();"), row("z.js", 9, "Thing(a);"), row("z.js", 2, "function Thing() {"), row("a.md", 1, "function Thing"), row("m.ts", 3, "x = Thing")];
  const shape = ({ groups }) => groups.map((g) => `${g.path}:${g.rows.map((r) => r.line).join(",")}`);
  const listed = listMatches(rows, "Thing");
  expect("files with a definition come first, then the rest by path", shape(listed), ["z.js:2,9", "a.md:1", "b.js:5", "m.ts:3"]);
  expect("rows are marked as definitions", listed.groups[0].rows.map((r) => r.definition), [true, false]);
  expect("the one definition is the jump", listed.single, { path: "z.js", line: 2, text: "function Thing() {", definition: true });
  expect("count and cut", [listed.count, listed.cut], [5, false]);
  const two = listMatches([...rows, row("m.ts", 7, "export const Thing = 1;")], "Thing");
  expect("two definitions: both files first, by path", shape(two), ["m.ts:7,3", "z.js:2,9", "a.md:1", "b.js:5"]);
  expect("two definitions: no jump", two.single, null);
  const none = listMatches([row("b.js", 9, "Thing"), row("a.js", 4, "x(Thing)"), row("b.js", 2, "Thing()")], "Thing");
  expect("no definitions: files by path, rows by line", shape(none), ["a.js:4", "b.js:2,9"]);
  expect("no definitions: no jump", none.single, null);
  expect("paths are ordered by code unit", shape(listMatches([row("b.js", 1, "Thing"), row("B.js", 1, "Thing"), row("a.js", 1, "Thing")], "Thing")), ["B.js:1", "a.js:1", "b.js:1"]);

  const many = (files, per, extra = []) => [...files.flatMap((f) => Array.from({ length: per }, (_, i) => row(f, per - i, "x = Thing"))), ...extra];
  const over = listMatches(many(["a.js", "b.js", "c.js"], 67), "Thing");
  expect(`${MAX_MATCHES + 1} rows: ${MAX_MATCHES} kept, cut`, [over.count, over.cut], [MAX_MATCHES, true]);
  expect("the cut file keeps its first lines", over.groups.map((g) => [g.path, g.rows.length, g.rows[0].line, g.rows.at(-1).line]), [["a.js", 67, 1, 67], ["b.js", 67, 1, 67], ["c.js", 66, 1, 66]]);
  const full = listMatches(many(["a.js", "b.js"], 100), "Thing");
  expect(`${MAX_MATCHES} rows: all kept, not cut`, [full.count, full.cut], [MAX_MATCHES, false]);
  const late = listMatches(many(["a.js", "b.js", "c.js", "d.js", "e.js"], 50).map((r) => r.path === "e.js" && r.line === 30 ? row("e.js", 30, "function Thing() {") : r), "Thing");
  expect("250 rows: a definition in the last file by path is kept", [late.groups[0].path, late.groups[0].rows[0].line, late.count, late.cut], ["e.js", 30, MAX_MATCHES, true]);
  expect("and it is the jump", late.single?.line, 30);
  expect("no matches", listMatches([], "Thing"), { groups: [], count: 0, cut: false, single: null });

  expect("one match", countText(1, false), "1 match");
  expect("no matches", countText(0, false), "0 matches");
  expect("cut matches", countText(200, true), "200+ matches");
  expect("the cap is 200", MAX_MATCHES, 200);
}

// Jump history
{
  const A = { path: "a.js", line: 3, col: 4 };
  const B = { path: "b.js", line: 7, col: 0 };
  const C = { path: "c.js", line: 1, col: 2 };
  const D = { path: "d.js", line: 9, col: 0 };
  const E = { path: "e.js", line: 5, col: 1 };
  const state = (h, key) => { const { spots, at } = h.get(key); return { spots, at }; };
  const chain = (...spots) => {
    const h = new Map();
    for (let i = 1; i < spots.length; i++) recordStep(h, "P", spots[i - 1], spots[i]);
    return h;
  };

  const none = new Map();
  expect("no history: cannot step back or forward", [canStep(none, "P", -1), canStep(none, "P", 1)], [false, false]);
  expect("no history: a step back opens nothing", stepJump(none, "P", -1), null);
  expect("no history: still none after a step", none.has("P"), false);

  const ab = chain(A, B);
  expect("one step: the spot left and the spot reached", state(ab, "P"), { spots: [A, B], at: 1 });
  expect("one step: back yes, forward no", [canStep(ab, "P", -1), canStep(ab, "P", 1)], [true, false]);
  expect("a step back opens where the step started", stepJump(ab, "P", -1), A);
  expect("and stands there", ab.get("P").at, 0);
  expect("no step back past the first spot", stepJump(ab, "P", -1), null);
  expect("which leaves it where it was", ab.get("P").at, 0);
  expect("a step forward opens the step's end again", stepJump(ab, "P", 1), B);

  const ahead = chain(A, B, C);
  stepJump(ahead, "P", -1);
  stepJump(ahead, "P", -1);
  recordStep(ahead, "P", A, D);
  expect("a new step drops the steps ahead", state(ahead, "P"), { spots: [A, D], at: 1 });
  expect("and there is no step forward", canStep(ahead, "P", 1), false);

  const elsewhere = chain(A, B);
  recordStep(elsewhere, "P", D, E);
  expect("a step from elsewhere keeps both its ends", state(elsewhere, "P"), { spots: [A, B, D, E], at: 3 });

  const fromHere = chain(A, B);
  recordStep(fromHere, "P", { ...B, col: 9 }, C);
  expect("a step from the current file updates its spot instead of adding one", state(fromHere, "P"), { spots: [A, { ...B, col: 9 }, C], at: 2 });

  const B30 = { ...B, line: 30, col: 2 };
  const N = { path: "n.js", line: null, col: 0 };
  const leftOn = chain(A, B);
  recordStep(leftOn, "P", B30, C);
  expect("a file left on another line keeps that line", state(leftOn, "P"), { spots: [A, B30, C], at: 2 });

  const round = chain(A, B);
  recordStep(round, "P", B30, A);
  expect("a jump to B, a click in B, a tab click back to A", state(round, "P"), { spots: [A, B30, A], at: 2 });
  expect("then back shows B at the line clicked", stepJump(round, "P", -1), B30);

  const within = chain(A, B);
  recordStep(within, "P", B, { ...B, line: 40, col: 0 });
  expect("a move within one file records nothing", state(within, "P"), { spots: [A, B], at: 1 });
  const withinNew = new Map();
  recordStep(withinNew, "Q", A, { ...A, line: 40 });
  expect("nor starts a history", withinNew.has("Q"), false);

  const noLine = chain(A, B);
  recordStep(noLine, "P", { path: "b.js", line: null, col: 0 }, C);
  expect("a file left with no line keeps its spot", state(noLine, "P"), { spots: [A, B, C], at: 2 });

  const noLineElse = chain(A, B);
  recordStep(noLineElse, "P", N, C);
  expect("a file with no line elsewhere is added as it is", state(noLineElse, "P"), { spots: [A, B, N, C], at: 3 });

  const toNoLine = new Map();
  recordStep(toNoLine, "P", A, N);
  expect("a step to a file with no line", state(toNoLine, "P"), { spots: [A, N], at: 1 });

  const fresh = new Map();
  recordStep(fresh, "P", null, A);
  expect("nothing shown before and no history: nothing recorded", fresh.has("P"), false);

  const treeBack = chain(A, B, C);
  stepJump(treeBack, "P", -1);
  stepJump(treeBack, "P", -1);
  recordStep(treeBack, "P", null, E);
  expect("nothing shown, with a history: the step drops the ones ahead", state(treeBack, "P"), { spots: [A, E], at: 1 });

  const treeSame = chain(A, B);
  recordStep(treeSame, "P", null, { ...B, line: 12, col: 0 });
  expect("nothing shown, back to the current file at a line: its spot takes the line", state(treeSame, "P"), { spots: [A, { ...B, line: 12, col: 0 }], at: 1 });
  const treeSameNoLine = chain(A, B);
  recordStep(treeSameNoLine, "P", null, { path: "b.js", line: null, col: 0 });
  expect("nothing shown, back to the current file with no line: its spot stays", state(treeSameNoLine, "P"), { spots: [A, B], at: 1 });

  const marked = chain(A, B);
  const unmarked = marked.get("P");
  markSpot(marked, "P", { ...B, line: 50, col: 1 });
  expect("leaving the current file marks its line", state(marked, "P"), { spots: [A, { ...B, line: 50, col: 1 }], at: 1 });
  expect("and leaves the history read before it unchanged", [unmarked.spots, unmarked.at], [[A, B], 1]);

  const unmoved = chain(A, B);
  const standing = unmoved.get("P");
  markSpot(unmoved, "P", { ...C, line: 50 });
  expect("leaving another file marks nothing", unmoved.get("P") === standing, true);
  markSpot(unmoved, "P", { path: "b.js", line: null, col: 0 });
  expect("nor does leaving with no line", unmoved.get("P") === standing, true);
  const unmarkedNew = new Map();
  markSpot(unmarkedNew, "P", A);
  expect("nor does it start a history", unmarkedNew.has("P"), false);

  const markBack = chain(A, B);
  stepJump(markBack, "P", -1);
  markSpot(markBack, "P", { ...A, line: 7, col: 0 });
  expect("after a step back, the spot it stands on is marked", state(markBack, "P"), { spots: [{ ...A, line: 7, col: 0 }, B], at: 0 });

  const leaveBack = chain(A, B);
  markSpot(leaveBack, "P", B30);
  expect("leave, back", stepJump(leaveBack, "P", -1), A);
  expect("forward shows the line left", stepJump(leaveBack, "P", 1), B30);

  const still = new Map();
  recordStep(still, "Q", A, { ...A, col: 0 });
  expect("a jump to where it starts records nothing", still.has("Q"), false);
  const stillAB = chain(A, B);
  recordStep(stillAB, "P", C, { ...C, col: 7 });
  expect("nor changes a history", state(stillAB, "P"), { spots: [A, B], at: 1 });

  const S = Array.from({ length: 61 }, (_, i) => ({ path: `s${i}.js`, line: 1, col: 0 }));
  const long = chain(...S);
  expect("60 steps keep the last 50 spots", state(long, "P"), { spots: S.slice(11), at: 49 });
  let back = null;
  for (let i = 0; i < 49; i++) back = stepJump(long, "P", -1);
  expect("49 steps back reach the oldest kept spot", back, S[11]);
  expect("and the 50th opens nothing", stepJump(long, "P", -1), null);
  expect("the cap is 50 steps", MAX_STEPS, 50);

  const two = new Map();
  recordStep(two, "P", A, B);
  recordStep(two, "Q", C, D);
  recordStep(two, "Q", D, E);
  expect("each place keeps its own steps: P", state(two, "P"), { spots: [A, B], at: 1 });
  expect("each place keeps its own steps: Q", state(two, "Q"), { spots: [C, D, E], at: 2 });
  stepJump(two, "Q", -1);
  stepJump(two, "Q", -1);
  expect("stepping in Q leaves P where it was", two.get("P").at, 1);
  expect("Q steps only within Q", [canStep(two, "Q", -1), canStep(two, "Q", 1), stepJump(two, "Q", -1)], [false, true, null]);
  recordStep(two, "P", B, A);
  expect("a step in P leaves Q as it was", state(two, "Q"), { spots: [C, D, E], at: 0 });
  expect("an unknown place sees nothing", [canStep(two, "R", -1), stepJump(two, "R", 1)], [false, null]);

  const kept = chain(A, B);
  const before = kept.get("P");
  const spotsBefore = [...before.spots];
  stepJump(kept, "P", -1);
  expect("a step leaves the history read before it unchanged", [before.spots, before.at], [spotsBefore, 1]);
  const stepped = kept.get("P");
  recordStep(kept, "P", A, C);
  expect("a recorded step leaves the history read before it unchanged", [stepped.spots, stepped.at], [spotsBefore, 0]);
  expect("the arrays are not shared either", stepped.spots === kept.get("P").spots, false);

  // Find steps
  const M = (n) => ({ path: "m.js", line: n, col: 4 });
  const MN = { path: "m.js", line: null, col: 0 };
  // `h` after a find step from `from` to `to`.
  const found = (h, from, to) => { recordFind(h, "P", from, to); return h; };

  expect("9 lines from the spot replaces it", state(found(chain(A, M(10)), M(10), M(19)), "P"), { spots: [A, M(19)], at: 1 });
  expect("10 lines away adds a step", state(found(chain(A, M(10)), M(10), M(20)), "P"), { spots: [A, M(10), M(20)], at: 2 });
  expect("upward: 9 lines replaces", state(found(chain(A, M(20)), M(20), M(11)), "P"), { spots: [A, M(11)], at: 1 });
  expect("upward: 10 lines adds", state(found(chain(A, M(20)), M(20), M(10)), "P"), { spots: [A, M(20), M(10)], at: 2 });
  expect("a caret near the spot replaces it, then the match is measured from the caret", state(found(chain(A, M(10)), M(15), M(22)), "P"), { spots: [A, M(22)], at: 1 });
  expect("a caret near the spot and a near match replace it", state(found(chain(A, M(10)), M(15), M(18)), "P"), { spots: [A, M(18)], at: 1 });
  // Typing found line 500 (recording nothing) and Shift-Enter went to 480: Back lands on 500, not the line the file was entered at.
  const typed = found(chain(A, M(1)), M(500), M(480));
  expect("a caret far from the spot is a step of its own", state(typed, "P"), { spots: [A, M(1), M(500), M(480)], at: 3 });
  expect("Back from the match lands on the caret before the step", stepJump(typed, "P", -1), M(500));
  expect("a far caret is kept when the match wraps back near the spot", state(found(chain(A, M(1)), M(300), M(5)), "P"), { spots: [A, M(1), M(300), M(5)], at: 3 });

  const nearAhead = chain(A, M(10), C);
  stepJump(nearAhead, "P", -1);
  expect("a near step keeps the steps ahead", state(found(nearAhead, M(10), M(12)), "P"), { spots: [A, M(12), C], at: 1 });
  const farAhead = chain(A, M(10), C);
  stepJump(farAhead, "P", -1);
  expect("a far step drops the steps ahead", state(found(farAhead, M(10), M(30)), "P"), { spots: [A, M(10), M(30)], at: 2 });

  expect("another file always adds: near", state(found(chain(A, B), M(10), M(12)), "P"), { spots: [A, B, M(12)], at: 2 });
  expect("another file always adds: far", state(found(chain(A, B), M(10), M(40)), "P"), { spots: [A, B, M(10), M(40)], at: 3 });
  expect("a spot of the file with no line takes the caret: near", state(found(chain(A, MN), M(10), M(15)), "P"), { spots: [A, M(15)], at: 1 });
  expect("a spot of the file with no line takes the caret: far", state(found(chain(A, MN), M(10), M(40)), "P"), { spots: [A, M(10), M(40)], at: 2 });
  expect("no history: a near step records nothing", found(new Map(), M(10), M(15)).has("P"), false);
  expect("no history: a far step starts one", state(found(new Map(), M(10), M(40)), "P"), { spots: [M(10), M(40)], at: 1 });

  const walked = found(found(found(chain(A, M(10)), M(10), M(30)), M(30), M(33)), M(33), M(60));
  expect("Back walks the far steps only: the spots", state(walked, "P"), { spots: [A, M(10), M(33), M(60)], at: 3 });
  expect("Back walks the far steps only: the steps", [1, 2, 3].map(() => stepJump(walked, "P", -1)), [M(33), M(10), A]);

  const S60 = { path: "s60.js", line: 20, col: 0 };
  expect("the cap holds", state(found(chain(...S), S[60], S60), "P"), { spots: [...S.slice(12), S60], at: 49 });

  const findKept = chain(A, M(10));
  const findBefore = findKept.get("P");
  const findSpots = [...findBefore.spots];
  recordFind(findKept, "P", M(10), M(40));
  expect("the history read before is unchanged", [findBefore.spots, findBefore.at], [findSpots, 1]);
  const nearKept = chain(A, M(10));
  const nearBefore = nearKept.get("P");
  const nearSpots = [...nearBefore.spots];
  recordFind(nearKept, "P", M(10), M(15));
  expect("a near step leaves the history read before unchanged", [nearBefore.spots, nearBefore.at], [nearSpots, 1]);
  expect("the threshold is 10", FIND_LINES, 10);
}

// Find in the file
{
  expect("find ignores case", findMatches("Cx cX CX cx", "cx"), [0, 3, 6, 9]);
  expect("find ignores the query's case too", findMatches("Cx cX CX cx", "CX"), [0, 3, 6, 9]);
  expect("adjacent matches are both found", findMatches("cxcx", "cx"), [0, 2]);
  expect("overlapping matches are found", findMatches("aaa", "aa"), [0, 1]);
  expect("overlapping matches are all found", findMatches("aaaa", "aa"), [0, 1, 2]);
  expect("an empty query finds nothing", findMatches("abc", ""), []);
  expect("empty text has no match", findMatches("", "a"), []);
  expect("a query longer than the text has no match", findMatches("ab", "abc"), []);
  expect("no match", findMatches("abc", "x"), []);
  for (const ch of [".", "*", "+", "?", "(", ")", "[", "]", "{", "}", "|", "^", "$", "\\", "/", "-"])
    expect(`"${ch}" is found as written`, findMatches(`a${ch}b`, ch), [1]);
  expect('"." is not any character', findMatches("axb", "."), []);
  expect('"a.b" finds only itself', findMatches("a.b axb", "a.b"), [0]);
  expect("non-ASCII matches are UTF-16 offsets", findMatches("𝑥 é É", "É"), [3, 5]);
  expect("an astral case pair matches", findMatches("𐐨𐐀", "𐐀"), [0, 2]);
  expect("overlap steps by a whole code point", findMatches("𝑥𝑥𝑥", "𝑥𝑥"), [0, 2]);
  expect("the Kelvin sign folds to k", findMatches("\u212A", "k"), [0]);
  expect("only simple folding: ß does not find SS", findMatches("STRASSE", "ß"), []);
  {
    const value = "𝑥 é É", query = "É";
    expect("each match spans the query's length", findMatches(value, query).map((s) => value.slice(s, s + query.length).toLowerCase()), ["é", "é"]);
  }

  const starts = [2, 5, 9];
  expect("before every match: the first", firstAtOrAfter(starts, 0), 0);
  expect("a match starting at the caret counts", firstAtOrAfter(starts, 2), 0);
  expect("a caret inside a match goes to the next", firstAtOrAfter(starts, 3), 1);
  expect("the caret on the last match", firstAtOrAfter(starts, 9), 2);
  expect("none after the caret: the first in the file", firstAtOrAfter(starts, 10), 0);
  expect("no matches: -1", firstAtOrAfter([], 4), -1);
  expect("typing selects the first match from the caret", firstAtOrAfter(findMatches("cx a cx b cx", "cx"), 3), 1);

  expect("next", stepMatch(0, 3, 1), 1);
  expect("next wraps to the first", stepMatch(2, 3, 1), 0);
  expect("previous wraps to the last", stepMatch(0, 3, -1), 2);
  expect("previous", stepMatch(1, 3, -1), 0);
  expect("one match: next stays", stepMatch(0, 1, 1), 0);
  expect("one match: previous stays", stepMatch(0, 1, -1), 0);
  expect("no matches: no step", stepMatch(0, 0, 1), -1);

  expect("on a match: next", nextMatch(starts, { start: 5, end: 7 }, 2, 1), 2);
  expect("on a match: previous", nextMatch(starts, { start: 5, end: 7 }, 2, -1), 0);
  expect("on the last match: next wraps", nextMatch(starts, { start: 9, end: 11 }, 2, 1), 0);
  expect("on the first match: previous wraps", nextMatch(starts, { start: 2, end: 4 }, 2, -1), 2);
  expect("a selection made backwards counts", nextMatch(starts, { start: 7, end: 5 }, 2, 1), 2);
  expect("a selection made backwards counts: previous", nextMatch(starts, { start: 7, end: 5 }, 2, -1), 0);
  expect("caret between matches: next is the first after it", nextMatch(starts, { start: 3, end: 3 }, 2, 1), 1);
  expect("caret between matches: previous is the last before it", nextMatch(starts, { start: 3, end: 3 }, 2, -1), 0);
  expect("caret on a match's start: next is that match", nextMatch(starts, { start: 5, end: 5 }, 2, 1), 1);
  expect("caret on a match's start: previous is the one before", nextMatch(starts, { start: 5, end: 5 }, 2, -1), 0);
  expect("caret past the last: next wraps to the first", nextMatch(starts, { start: 10, end: 10 }, 2, 1), 0);
  expect("caret past the last: previous is the last", nextMatch(starts, { start: 10, end: 10 }, 2, -1), 2);
  expect("caret before the first: previous wraps to the last", nextMatch(starts, { start: 0, end: 0 }, 2, -1), 2);
  expect("a longer selection from a match's start is not that match", nextMatch(starts, { start: 5, end: 8 }, 2, 1), 1);
  expect("no matches", nextMatch([], { start: 0, end: 0 }, 2, 1), -1);
  expect("overlapping: from the first aa in aaa", nextMatch([0, 1], { start: 0, end: 2 }, 2, 1), 1);
  expect("overlapping: from the second, wrapping", nextMatch([0, 1], { start: 1, end: 3 }, 2, 1), 0);

  expect("empty query: no label", findLabel("", -1, 0), "");
  expect("no matches label", [findLabel("cx", -1, 0), NO_MATCHES], ["No matches", "No matches"]);
  expect("first of twelve", findLabel("cx", 0, 12), "1 of 12");
  expect("last of twelve", findLabel("cx", 11, 12), "12 of 12");

  const walk = findMatches("aaa", "aa");
  let at = firstAtOrAfter(walk, 0);
  const labels = [findLabel("aa", at, walk.length)];
  for (const way of [1, 1, -1]) {
    at = stepMatch(at, walk.length, way);
    labels.push(findLabel("aa", at, walk.length));
  }
  expect("walk aa in aaa", [walk, labels], [[0, 1], ["1 of 2", "2 of 2", "1 of 2", "2 of 2"]]);
}

// The tree: change marks, ignored paths and dimmed rows
{
  // A listing from { folder: [name or name + "/" for a folder] }.
  const listing = (folders) => new Map(Object.entries(folders).map(([folder, names]) =>
    [folder, names.map((name) => name.endsWith("/") ? { name: name.slice(0, -1), dir: true } : { name, dir: false })]));
  const visits = (entries, folders, ignored, total) => {
    const seen = [];
    walkTree(entries, folders, ignored, total, (path, entry, depth, open, dim) => seen.push([path, depth, dim]));
    return seen;
  };

  // Git sees only this scratch repository: no user, global or system config or excludes.
  const dir = mkdtempSync(join(tmpdir(), "files-check-"));
  const env = { PATH: process.env.PATH, HOME: dir, XDG_CONFIG_HOME: dir, GIT_CONFIG_NOSYSTEM: "1" };
  const git = (args) => spawnSync("git", args, { cwd: dir, env, encoding: "utf8" });
  const file = (path, text = "x\n") => {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  let status = null;
  try {
    git(["init", "-q"]);
    file(".gitignore", "node_modules/\n*.log\n");
    file("node_modules/m/i.js");
    file("src/a.js");
    git(["add", "src/a.js"]);
    file("src/new.js");
    file("src/x.log");
    file(".venv/.gitignore", "*\n");
    file(".venv/lib/p.py");
    file("pkg/sub/.pytest_cache/.gitignore", "*\n");
    file("pkg/sub/.pytest_cache/v/c");
    file("pkg/sub/t.py");
    file("logs/a.log");
    file("cache/.gitignore", "*\n!.gitignore\n");
    file("cache/data");
    const run = git(STATUS_ARGS);
    if (run.status !== 0) failures.push(`git ${STATUS_ARGS.join(" ")} failed: ${run.stderr || run.error}`);
    else status = readStatus(run.stdout, 5000);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  if (status) {
    const { marks, ignored } = status;
    expect("real Git: the ignored paths, self-ignoring folders included", [...ignored].sort(),
      [".venv", ".venv/.gitignore", ".venv/lib", "cache/data", "logs/a.log", "node_modules", "pkg/sub/.pytest_cache", "pkg/sub/.pytest_cache/.gitignore", "pkg/sub/.pytest_cache/v", "src/x.log"]);
    expect("real Git: the change marks", Object.entries(marks).sort(),
      [[".gitignore", "A"], ["cache/.gitignore", "A"], ["pkg/sub/t.py", "A"], ["src/a.js", "A"], ["src/new.js", "A"]]);

    const entries = listing({
      "": [".venv/", "cache/", "logs/", "node_modules/", "pkg/", "src/", ".gitignore"],
      ".venv": ["lib/", ".gitignore"], ".venv/lib": ["p.py"],
      "cache": [".gitignore", "data"], "logs": ["a.log"],
      "node_modules": ["m/"], "node_modules/m": ["i.js"],
      "pkg": ["sub/"], "pkg/sub": [".pytest_cache/", "t.py"],
      "pkg/sub/.pytest_cache": ["v/", ".gitignore"], "pkg/sub/.pytest_cache/v": ["c"],
      "src": ["a.js", "new.js", "x.log"],
    });
    const rows = visits(entries, new Set(entries.keys()), ignored, 5000);
    const dim = (...paths) => paths.map((path) => rows.find((row) => row[0] === path)?.[2]);
    expect("an ignored file dims", dim("src/x.log", "src/a.js"), [true, false]);
    expect("an ignored folder and the files under it dim, at any depth", dim("node_modules", "node_modules/m", "node_modules/m/i.js"), [true, true, true]);
    expect("a self-ignoring folder (its own .gitignore ignored) and the files under it dim",
      dim(".venv", ".venv/lib", ".venv/lib/p.py", ".venv/.gitignore"), [true, true, true, true]);
    expect("a self-ignoring folder deeper in the tree dims, its parents do not",
      dim("pkg/sub/.pytest_cache", "pkg/sub/.pytest_cache/v", "pkg/sub/.pytest_cache/v/c", "pkg/sub/.pytest_cache/.gitignore", "pkg", "pkg/sub", "pkg/sub/t.py"),
      [true, true, true, true, false, false, false]);
    expect("a folder whose .gitignore is not ignored and holds only ignored files does not dim",
      dim("cache", "cache/.gitignore", "cache/data"), [false, false, true]);
    expect("a folder with no .gitignore holding only ignored files does not dim", dim("logs", "logs/a.log"), [false, true]);
    expect("an untracked file keeps A and does not dim", [marks["src/new.js"], ...dim("src/new.js")], ["A", false]);
    expect("the rows of the repository, in order", rows, [
      [".venv", 0, true], [".venv/lib", 1, true], [".venv/lib/p.py", 2, true], [".venv/.gitignore", 1, true],
      ["cache", 0, false], ["cache/.gitignore", 1, false], ["cache/data", 1, true],
      ["logs", 0, false], ["logs/a.log", 1, true],
      ["node_modules", 0, true], ["node_modules/m", 1, true], ["node_modules/m/i.js", 2, true],
      ["pkg", 0, false], ["pkg/sub", 1, false], ["pkg/sub/.pytest_cache", 2, true],
      ["pkg/sub/.pytest_cache/v", 3, true], ["pkg/sub/.pytest_cache/v/c", 4, true],
      ["pkg/sub/.pytest_cache/.gitignore", 3, true], ["pkg/sub/t.py", 2, false],
      ["src", 0, false], ["src/a.js", 1, false], ["src/new.js", 1, false], ["src/x.log", 1, true], [".gitignore", 0, false],
    ]);
  }

  // Git lists ignored entries last, so one also follows the capped marks: reading goes on past the cap.
  const many = readStatus([...Array.from({ length: 6 }, (_, i) => `!! dep/f${i}.js`), " M src/a.js", "?? src/b.js", " D src/c.js", "!! dist/"].join("\0") + "\0", 2);
  expect("many ignored entries keep the change marks", [many.marks, many.ignored.size, many.ignored.has("dist")], [{ "src/a.js": "M", "src/b.js": "A" }, 7, true]);

  expect("the mark letters",
    readStatus(["UU u.js", "AA aa.js", " D d.js", "D  d2.js", "AM am.js", "MD md.js", " M m.js", "?? n.js"].join("\0") + "\0", 5000).marks,
    { "u.js": "U", "aa.js": "A", "d.js": "D", "d2.js": "D", "am.js": "A", "md.js": "D", "m.js": "M", "n.js": "A" });

  const small = listing({ "": ["a/", "b", "c"], "a": ["x"] });
  expect("the row cap stops the tree", visits(small, new Set(["a"]), new Set(), 2), [["a", 0, false], ["a/x", 1, false]]);
  expect("a closed folder is not walked", visits(small, new Set(), new Set(), 5000), [["a", 0, false], ["b", 0, false], ["c", 0, false]]);

  expect("a top-level or folder-named .gitignore adds no folder",
    [...readStatus("!! .gitignore\0!! d/.gitignore/\0", 5000).ignored].sort(), [".gitignore", "d/.gitignore"]);
}

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");
