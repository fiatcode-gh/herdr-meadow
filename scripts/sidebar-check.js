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
//
// Run: node scripts/sidebar-check.js   (exit 0 and PASS when every check holds)

import {
  PALETTE, DEFAULT_COLOR, LEGACY, parseHex, fillOf, migrateColors, assignColors, swatchesFor, contrast, letterColor,
} from "../mods/meadow-sidebar/colors.js";
import { creatureArt } from "../mods/meadow-sidebar/creature.js";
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

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");
