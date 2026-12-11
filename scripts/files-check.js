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
// back with anything unreadable ignored; and a folder under a repository top
// Git has given is placed in that repository without asking Git first.
//
// Run: node scripts/files-check.js   (exit 0 and PASS when every check holds)

import { MAX_TABS, noTabs, openTab, keepTab, showTab, closeTab, closeTabs, moveTab } from "../mods/meadow-files/tabs.js";
import { MAX_PLACES, MAX_TOPS, placeIn, savePlace, readPlaces, writePlaces, knownTop, rememberTop } from "../mods/meadow-files/places.js";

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

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");
