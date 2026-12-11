// Checks the Files panel's tab rules from the same pure code the mod runs
// (`mods/meadow-files/tabs.js`): a single click previews a file in the one
// preview tab, which the next preview replaces; a double-click (or opening a
// kept file) keeps it; an open file is never opened twice, only focused (and
// kept when asked); at most 8 file tabs, the preview included, the least
// recently used closing first; closing the active tab shows the most recently
// used one left, or the tree; and each folder remembers its own tabs.
//
// Run: node scripts/files-check.js   (exit 0 and PASS when every check holds)

import { MAX_TABS, noTabs, openTab, keepTab, showTab, closeTab, switchFolder } from "../mods/meadow-files/tabs.js";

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

// Per folder
{
  const saved = new Map();
  const inA = opened(["p.md"], false, opened(["x.md", "y.md"]).tabs).tabs;
  const inB = switchFolder(saved, "A", { tabs: inA, folders: ["src"] }, "B");
  expect("a new folder starts on the tree with no tabs", view(inB.tabs), view(noTabs()));
  const inB2 = opened(["z.md"]).tabs;
  const backInA = switchFolder(saved, "B", { tabs: inB2 }, "A");
  expect("coming back brings the folder's tabs, active and preview", view(backInA.tabs), { open: ["x.md", "y.md", "p.md"], active: "p.md", preview: "p.md" });
  expect("and what else the panel kept of it", backInA.folders, ["src"]);
  expect("and the other folder kept its own", view(switchFolder(saved, "A", backInA, "B").tabs), { open: ["z.md"], active: "z.md", preview: null });
  const used = openTab(showTab(backInA.tabs, "x.md"), "n.md", true);
  expect("a folder's tabs keep their use order", used.tabs.used, ["y.md", "p.md", "x.md", "n.md"]);
}
expect("the first folder has nothing to save", view(switchFolder(new Map(), null, { tabs: noTabs() }, "A").tabs), view(noTabs()));

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");
