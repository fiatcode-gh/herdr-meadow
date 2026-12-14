// Checks the sidebar's space colours (`mods/meadow-sidebar/colors.js`): the six
// colour-blind-safe presets in their menu order; what the Color field accepts as a
// hex colour (#rrggbb or #rgb, any case, with or without "#"); how a stored colour
// is drawn, old theme colours as their matching preset; how stored colours are
// tidied once (theme colours become presets, old fixed hex colours stay, anything
// unreadable is dropped, and nothing is written when nothing changed); which preset
// a new space gets (the least-used, ties to the first, never the home space "~");
// the swatches the menu shows (a seventh for a custom colour); and that the letter
// on every preset reads at 4.5:1 or better.
// Also the Agents list's row icon (`mods/meadow-sidebar/creature.js`): an agent
// with a pasture creature shows it standing, whatever its state, and every such
// picture exists; with Creatures off or no creature yet, the row keeps its harness
// icon (null).
// Also the Recent spaces rules (`mods/meadow-sidebar/recent.js`): an entry's key
// (machine + folder + name); recording puts an entry on top, replaces its key and
// keeps 8; the guard (every machine connected and loaded) under which closes count;
// reading the shared list defensively; one settle pass (record what closed, prune
// colours and icons, give a space that just opened a matching entry's look, and
// snapshot the open spaces, writing nothing when nothing changed); and which
// pictures stay on disk.
//
// Run: node scripts/sidebar-check.js   (exit 0 and PASS when every check holds)

import {
  PALETTE, DEFAULT_COLOR, LEGACY, parseHex, fillOf, migrateColors, assignColors, swatchesFor, contrast, letterColor,
} from "../mods/meadow-sidebar/colors.js";
import { creatureArt } from "../mods/meadow-sidebar/creature.js";
import {
  RECENT_MAX, MATCH_MS, recentKey, everyMachineReady, readRecent, record, adopt, settle, forget, picturesInUse,
} from "../mods/meadow-sidebar/recent.js";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const failures = [];
const expect = (what, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
const spaces = (...ids) => ids.map((id) => ({ id, name: id }));
const [orange, sky, green, yellow, blue, purple] = PALETTE.map((p) => p[0]);

// Palette
expect("preset order", PALETTE.map((p) => p[0]), ["#e69f00", "#56b4e9", "#009e73", "#f0e442", "#0072b2", "#cc79a7"]);
expect("default colour", DEFAULT_COLOR, "#56b4e9");
expect("theme colour tokens", [...LEGACY], [
  ["ansi6", "#56b4e9"], ["ansi3", "#f0e442"], ["ansi4", "#0072b2"], ["ansi5", "#cc79a7"], ["ansi2", "#009e73"], ["ansi1", "#e69f00"],
]);

// Hex field input
for (const [text, want] of [["#E69F00", "#e69f00"], ["e69f00", "#e69f00"], ["#abc", "#aabbcc"], ["ABC", "#aabbcc"], [" #0072B2 ", "#0072b2"]]) {
  expect(`parseHex ${JSON.stringify(text)}`, parseHex(text), want);
}
for (const text of ["", "#", "#ab", "#abcd", "#abcde", "#abcdeff", "ggg", "#12345g", "##abc", "rgb(1,2,3)", "orange"]) {
  expect(`parseHex ${JSON.stringify(text)}`, parseHex(text), null);
}

// Drawn colour
expect("fillOf nothing stored", fillOf(undefined), "#56b4e9");
for (const [token, preset] of LEGACY) expect(`fillOf ${token}`, fillOf(token), preset);
expect("fillOf old fixed hex", fillOf("#b8860b"), "#b8860b");
expect("fillOf uppercase hex", fillOf("#B8860B"), "#b8860b");
expect("fillOf unknown", fillOf("nope"), "#56b4e9");
expect("fillOf prototype name", fillOf("constructor"), "#56b4e9");

// Tidying stored colours
const migrated = (what, colors, want, changed) => {
  expect(`${what} changed`, migrateColors(colors), changed);
  expect(`${what} result`, colors, want);
};
for (const [token, preset] of LEGACY) migrated(`token ${token}`, { a: token }, { a: preset }, true);
const oldHex = { a: "#b8860b", b: "#2b8fc4", c: "#c43d52", d: "#6a9a1f", e: "#8a6142", f: "#5b6b80", g: "#123456" };
migrated("old fixed hex kept", { ...oldHex }, oldHex, false);
const presets = { a: orange, b: sky, c: green, d: yellow, e: blue, f: purple };
migrated("presets kept", { ...presets }, presets, false);
migrated("nothing stored", {}, {}, false);
migrated("mixed", { a: "ansi1", b: "#e69f00", c: "#2b8fc4" }, { a: "#e69f00", b: "#e69f00", c: "#2b8fc4" }, true);
migrated("uppercase hex", { a: "#B8860B" }, { a: "#b8860b" }, true);
migrated("unreadable dropped", { a: "nope", b: 5, c: "constructor", d: "#0072b2" }, { d: "#0072b2" }, true);

// New spaces
const assigned = (what, colors, sp, want, changed) => {
  expect(`${what} changed`, assignColors(colors, sp), changed);
  expect(`${what} result`, colors, want);
};
assigned("seven new spaces", {}, spaces("s1", "s2", "s3", "s4", "s5", "s6", "s7"),
  { s1: orange, s2: sky, s3: green, s4: yellow, s5: blue, s6: purple, s7: orange }, true);
assigned("the one unused preset", { a: orange, b: sky, c: green, d: yellow, e: blue }, spaces("a", "b", "c", "d", "e", "f"),
  { a: orange, b: sky, c: green, d: yellow, e: blue, f: purple }, true);
assigned("least used, ties to the first", { a: orange, b: orange, c: sky }, spaces("a", "b", "c", "d"),
  { a: orange, b: orange, c: sky, d: green }, true);
assigned("custom colours not counted", { a: "#123456", b: "#b8860b" }, spaces("a", "b", "c"),
  { a: "#123456", b: "#b8860b", c: orange }, true);
assigned("home space never assigned", {}, [{ id: "h", name: "~" }], {}, false);
assigned("every space coloured", { a: blue, b: "#123456" }, spaces("a", "b"), { a: blue, b: "#123456" }, false);

// Menu swatches
expect("swatches for a preset", swatchesFor("#0072b2"), PALETTE);
expect("swatches for nothing stored", swatchesFor(undefined), PALETTE);
expect("swatches for a theme token", swatchesFor("ansi4"), PALETTE);
const custom = swatchesFor("#b8860b");
expect("swatches for a custom colour count", custom.length, 7);
expect("swatches for a custom colour last", custom.at(-1), ["#b8860b", "#b8860b"]);
expect("swatches for an uppercase custom colour last", swatchesFor("#B8860B").at(-1), ["#b8860b", "#b8860b"]);

// Letter contrast
for (const [hex, name] of PALETTE) {
  const ratio = contrast(hex, letterColor(hex));
  if (!(ratio >= 4.5)) failures.push(`${name} ${hex}: letter ${letterColor(hex)} at ${ratio.toFixed(2)}:1, under 4.5:1`);
}
expect("letter per preset", PALETTE.map((p) => letterColor(p[0])), ["#1b1b1b", "#1b1b1b", "#1b1b1b", "#1b1b1b", "#ffffff", "#1b1b1b"]);
expect("letter on gold", letterColor("#b8860b"), "#1b1b1b");
expect("letter on slate", letterColor("#5b6b80"), "#ffffff");
expect("white on black", Math.round(contrast("#ffffff", "#000000")), 21);

// Agent row icon
const species = { t1: "puff", t2: "wisp" };
expect("an agent's creature, standing", creatureArt(species, "t1", true), "mods/pasture/art/puff-stand.svg");
expect("each agent its own creature", creatureArt(species, "t2", true), "mods/pasture/art/wisp-stand.svg");
expect("Creatures off", creatureArt(species, "t1", false), null);
expect("agent without a creature", creatureArt(species, "t3", true), null);
expect("no species published yet", creatureArt(undefined, "t1", true), null);
expect("species that is no name", creatureArt({ t1: 5 }, "t1", true), null);
expect("prototype name as address", creatureArt(species, "constructor", true), null);
const root = fileURLToPath(new URL("..", import.meta.url));
for (const kind of ["puff", "capling", "noodle", "wisp", "nook", "sprig", "flap"]) {
  const art = creatureArt({ t9: kind }, "t9", true);
  if (!existsSync(`${root}${art}`)) failures.push(`${kind}: ${art} does not exist`);
}

// Recent spaces
const a = { id: "a", machine: null, folder: "/w/api", name: "api", named: true, color: "#e69f00", icon: "space-icons/a-1.png", closedAt: 1 };
const ent = (n) => ({ id: `e${n}`, machine: null, folder: `/w/e${n}`, name: `e${n}`, named: true, color: null, icon: null, closedAt: n });
const opened = (id, folder, name, named = true, machine = null) => ({ id, machine, folder, name, named });
const seenAs = (folder, name, named, at, machine = null) => ({ machine, folder, name, named, at });

expect("limits", [RECENT_MAX, MATCH_MS], [8, 5000]);
expect("key same machine, folder, name", recentKey(a) === recentKey(opened("q", "/w/api", "api")), true);
expect("key undefined machine is local", recentKey({ folder: "/w/api", name: "api" }) === recentKey(a), true);
expect("key same folder, other name", recentKey(a) === recentKey(opened("q", "/w/api", "api2")), false);
expect("key other machine", recentKey(a) === recentKey(opened("q", "/w/api", "api", true, "vps")), false);

expect("record onto nothing", record([], a), [a]);
const twin = { ...a, id: "a2", closedAt: 9 };
const withTwin = record([ent(1), a, ent(2)], twin);
expect("record replaces its key, on top", withTwin, [twin, ent(1), ent(2)]);
let nine = [];
for (let n = 1; n <= 9; n++) nine = record(nine, ent(n));
expect("record keeps 8, newest first", nine.map((e) => e.id), ["e9", "e8", "e7", "e6", "e5", "e4", "e3", "e2"]);
const untouched = [ent(1)];
record(untouched, ent(2));
expect("record leaves its input", untouched, [ent(1)]);

const sp = [{ id: "s" }];
const ms = [{ name: "local", layout: "ready" }, { name: "vps", layout: "ready" }];
const known = [{ name: "vps", state: "connected" }];
expect("guard every machine ready", everyMachineReady(sp, ms, known, true), true);
expect("guard a layout loading", everyMachineReady(sp, [ms[0], { name: "vps", layout: "loading" }], known, true), false);
expect("guard a layout unavailable", everyMachineReady(sp, [ms[0], { name: "vps", layout: "unavailable" }], known, true), false);
expect("guard a machine unreachable", everyMachineReady(sp, ms, [{ name: "vps", state: "unreachable" }], true), false);
expect("guard a known machine without a slot", everyMachineReady(sp, [ms[0]], known, true), false);
expect("guard machines not loaded", everyMachineReady(sp, ms, known, false), false);
expect("guard no machines", everyMachineReady(sp, [], [], true), false);
expect("guard no spaces", everyMachineReady([], ms, known, true), false);

for (const value of [undefined, {}, "x"]) expect(`readRecent ${JSON.stringify(value)}`, readRecent(value), []);
expect("readRecent keeps valid entries", readRecent([a, ent(1)]), [a, ent(1)]);
expect("readRecent drops a non-boolean named", readRecent([{ ...a, named: "yes" }, ent(1)]), [ent(1)]);
expect("readRecent drops an icon outside space-icons", readRecent([{ ...a, icon: "../x.png" }]), []);
expect("readRecent drops a nested icon", readRecent([{ ...a, icon: "space-icons/a/b.png" }]), []);
expect("readRecent drops a missing closedAt", readRecent([{ ...a, closedAt: undefined }, null, 5]), []);
expect("readRecent keeps the first of a key", readRecent([a, twin]), [a]);
expect("readRecent keeps 8", readRecent(Array.from({ length: 10 }, (_, i) => ent(i + 1))).length, 8);

const first = { a: "#e69f00", gone: "#56b4e9" };
expect("first pass", settle({
  open: [opened("a", "/w/api", "api")], seen: undefined, recent: [], colors: first, icons: { gone: "space-icons/g.png" }, now: 100,
}), { seen: { a: seenAs("/w/api", "api", true, 0) }, recent: null, icons: {}, colorsChanged: true });
expect("first pass prunes colours", first, { a: "#e69f00" });

const xFile = "space-icons/x-1.png";
const seenXY = () => ({ x: seenAs("/w/x", "x", false, 0), y: seenAs("/w/y", "y", true, 0) });
const y = opened("y", "/w/y", "y");
const xEntry = { id: "x", machine: null, folder: "/w/x", name: "x", named: false, color: "#009e73", icon: xFile, closedAt: 50 };
const closeColors = { x: "#009e73", y: "#e69f00" };
const closed = settle({ open: [y], seen: seenXY(), recent: [], colors: closeColors, icons: { x: xFile }, now: 50 });
expect("close records", closed.recent, [xEntry]);
expect("close prunes its colour", closeColors, { y: "#e69f00" });
expect("close prunes its icon", closed.icons, {});
expect("close snapshot", closed.seen, { y: seenAs("/w/y", "y", true, 0) });
expect("close keeps its picture", picturesInUse(closed.icons, closed.recent).has(xFile), true);
expect("already recorded", settle({
  open: [y], seen: seenXY(), recent: [{ ...xEntry, closedAt: 10 }], colors: { x: "#009e73" }, icons: { x: xFile }, now: 50,
}).recent, null);
expect("home space closes uncoloured", settle({
  open: [y], seen: { h: seenAs("/home/u", "~", false, 0), y: seenAs("/w/y", "y", true, 0) }, recent: [], colors: {}, icons: {}, now: 50,
}).recent, [{ id: "h", machine: null, folder: "/home/u", name: "~", named: false, color: null, icon: null, closedAt: 50 }]);

const z = opened("z", "/w/x", "x", false);
const arrivalColors = { y: "#e69f00", z: "#e69f00" };
const arrival = settle({
  open: [y, z], seen: { y: seenAs("/w/y", "y", true, 0) }, recent: [{ ...xEntry, closedAt: 10 }], colors: arrivalColors, icons: {}, now: 1000,
});
expect("arrival takes the colour", arrivalColors.z, "#009e73");
expect("arrival takes the icon", arrival.icons, { z: xFile });
expect("arrival clears the entry", arrival.recent, []);
expect("arrival time", arrival.seen.z.at, 1000);
expect("arrival colours changed", arrival.colorsChanged, true);

const samePassColors = { x: "#009e73" };
const samePass = settle({ open: [z], seen: { x: seenAs("/w/x", "x", false, 0) }, recent: [], colors: samePassColors, icons: { x: xFile }, now: 50 });
expect("same pass takes the colour", samePassColors, { z: "#009e73" });
expect("same pass takes the icon", samePass.icons, { z: xFile });
expect("same pass clears the entry", samePass.recent, []);
expect("same pass keeps the picture", picturesInUse(samePass.icons, samePass.recent).has(xFile), true);

const siblingColors = { x: "#009e73", w: "#e69f00" };
const sibling = settle({
  open: [opened("w", "/w/x", "x", false)], seen: { x: seenAs("/w/x", "x", false, 0), w: seenAs("/w/x", "x", false, 10000) },
  recent: [], colors: siblingColors, icons: {}, now: 20000,
});
expect("sibling not matched, entry kept", sibling.recent, [{ ...xEntry, icon: null, closedAt: 20000 }]);
expect("sibling keeps its colour", siblingColors.w, "#e69f00");

// A space new for under 5 s is still older than a same-key space that closes now.
const youngColors = { x: "#009e73", w: "#e69f00" };
const young = settle({
  open: [opened("w", "/w/x", "x", false)], seen: { x: seenAs("/w/x", "x", false, 0), w: seenAs("/w/x", "x", false, 18000) },
  recent: [], colors: youngColors, icons: {}, now: 20000,
});
expect("young sibling not matched, entry kept", young.recent, [{ ...xEntry, icon: null, closedAt: 20000 }]);
expect("young sibling keeps its colour", youngColors.w, "#e69f00");

const otherNameColors = { y: "#e69f00", z: "#e69f00" };
expect("arrival with another name not matched", settle({
  open: [y, opened("z", "/w/x", "x2", true)], seen: { y: seenAs("/w/y", "y", true, 0) }, recent: [xEntry], colors: otherNameColors, icons: {}, now: 1000,
}).recent, null);
expect("arrival with another name keeps its colour", otherNameColors.z, "#e69f00");

const laterColors = { y: "#e69f00", z: "#e69f00" };
const later = settle({
  open: [y, z], seen: { y: seenAs("/w/y", "y", true, 0), z: seenAs("/w/x", "x", false, 9000) }, recent: [xEntry], colors: laterColors, icons: {}, now: 10000,
});
expect("arrival within the window on a later pass", [later.recent, laterColors.z, later.icons], [[], "#009e73", { z: xFile }]);

const keepColors = { z: "#e69f00" };
const kept = adopt({ entry: { ...xEntry, color: null }, id: "z", recent: [xEntry, ent(1)], colors: keepColors, icons: {} });
expect("adopt without a colour", [kept, keepColors], [{ recent: [ent(1)], icons: { z: xFile }, colorsChanged: false }, { z: "#e69f00" }]);
const sameIcons = { z: xFile };
expect("adopt the icon it has", adopt({ entry: xEntry, id: "z", recent: [xEntry], colors: { z: "#009e73" }, icons: sameIcons }),
  { recent: [], icons: null, colorsChanged: false });

expect("unchanged pass", settle({
  open: [y], seen: { y: seenAs("/w/y", "y", true, 5) }, recent: [], colors: { y: "#e69f00" }, icons: { y: "space-icons/y.png" }, now: 9000,
}), { seen: null, recent: null, icons: null, colorsChanged: false });
expect("snapshot follows a rename", settle({
  open: [opened("y", "/w/y", "yy")], seen: { y: seenAs("/w/y", "y", true, 7) }, recent: [], colors: {}, icons: {}, now: 9000,
}).seen, { y: seenAs("/w/y", "yy", true, 7) });

expect("forget", forget([a], "a"), []);
expect("forgotten picture goes", picturesInUse({}, forget([a], "a")).has(a.icon), false);
expect("picture an open space names stays", picturesInUse({ q: a.icon }, []).has(a.icon), true);
expect("picture of no icons object", [...picturesInUse(undefined, [a])], [a.icon]);
let pushed = record([], { ...ent(1), icon: "space-icons/e1.png" });
for (let n = 2; n <= 9; n++) pushed = record(pushed, ent(n));
expect("picture pushed past 8 goes", picturesInUse({}, pushed).has("space-icons/e1.png"), false);

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");
