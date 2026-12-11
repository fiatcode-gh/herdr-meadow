// Checks Meadow's pixel kit (`mods/meadow-pixel/`), the assets and shared code the Pixel
// style draws with:
//   - copies: each Meadow mod that draws Pixel (`COPIES`) has a `pixel.js`, and every
//     `mods/*/pixel.js` is byte-identical to `mods/meadow-pixel/pixel.js`
//     (a mod can't import from another mod's folder, so each keeps a copy);
//   - fonts: `fonts/` holds exactly the bundled Pixel Operator files, pinned by sha256;
//   - manifest: `icons.js` lists the icon inventory and the marks, and `icons/` holds
//     exactly those files plus the spinner strip;
//   - SVG rules: every icon is 7 art pixels wide (the spinner 8 frames of 7 art rows and one
//     blank row each), one colour, crisp edges, drawn as one-row rects inside its canvas; only
//     the spinner dims cells;
//   - references: every literal `pixelIcon("…")` and `iconFor("…", "…"` in Meadow's mods
//     names an icon that exists;
//   - layout: `layouts/meadow.json` opens its options with the `style` choice (Pixel default,
//     Smooth), whose `set` patches only `pixel`, only nodes the layout has, never the sidebar's
//     size or visibility (that would lock its fold, hide and drag), and only on the 2 px grid.
//
// Run: node scripts/pixel-check.js   (exit 0 and PASS when every check holds)

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const MODS = `${ROOT}mods`;
const KIT = `${MODS}/meadow-pixel`;
const failures = [];
const fail = (what) => failures.push(what);

const INVENTORY = [
  "arrow-down", "arrow-left", "arrow-right", "arrow-up", "branch", "changes", "check", "chevron-down",
  "chevron-right", "circle-check", "clock", "close", "file", "folder", "git-branch", "layers",
  "minus", "monitor", "pin", "pin-off", "plus", "search", "server", "settings", "sidebar",
  "split-down", "split-right", "square", "square-pen", "terminal", "unzoom", "warning", "win-close",
  "win-max", "win-min", "win-restore", "x", "zoom",
];
const MARK_NAMES = ["mark-blocked", "mark-idle"];
const SPIN_FRAMES = 8;
const SPIN_PITCH = 8; // art rows per spinner frame: 7 drawn and a blank one under them
const COPIES = ["meadow-changes", "meadow-files", "meadow-menu", "meadow-new-menu", "meadow-pane", "meadow-sidebar", "meadow-tabs", "meadow-toast"];
const FONTS = {
  "PixelOperator.ttf": "8d805274eaf227855147153182a96a86ff395ddbc7d2d378095af8831b764a3e",
  "PixelOperator-Bold.ttf": "c1963fa21043a357212e0a9e8ae1986bc375c1759e68bd3533c4f71b164614b0",
  "PixelOperator8.ttf": "5cccb9ef6cf18977b6e5721d49a1a6e78dd6a6f1c4f69537470f7dc1dc829ffc",
  "PixelOperator8-Bold.ttf": "b46a109cdac6c2f7acb4a57451dc3c8f7e2d391b871500270eadf139f0ac906e",
  "LICENSE-PixelOperator.txt": "98ae88ee43274470dd8a33e5cff0e057c6c11e2fe52eecb2513ba0b54321848d",
};

const list = (dir) => (existsSync(dir) ? readdirSync(dir) : []);
const sameSet = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const diffNames = (have, want) => {
  const missing = want.filter((n) => !have.includes(n));
  const extra = have.filter((n) => !want.includes(n));
  return `missing [${missing.join(", ")}], extra [${extra.join(", ")}]`;
};

// Copies --------------------------------------------------------------------

function copies() {
  const original = `${KIT}/pixel.js`;
  if (!existsSync(original)) return fail("copies: mods/meadow-pixel/pixel.js is missing");
  const text = readFileSync(original);
  for (const mod of COPIES) if (!existsSync(`${MODS}/${mod}/pixel.js`)) fail(`copies: mods/${mod}/pixel.js is missing`);
  for (const mod of list(MODS)) {
    const copy = `${MODS}/${mod}/pixel.js`;
    if (mod === "meadow-pixel" || !existsSync(copy)) continue;
    if (!readFileSync(copy).equals(text)) fail(`copies: mods/${mod}/pixel.js differs from mods/meadow-pixel/pixel.js`);
  }
}

// Fonts ---------------------------------------------------------------------

function fonts() {
  const dir = `${KIT}/fonts`;
  const have = list(dir);
  if (!sameSet(have, Object.keys(FONTS))) fail(`fonts: fonts/ ${diffNames(have, Object.keys(FONTS))}`);
  for (const [name, sha] of Object.entries(FONTS)) {
    if (!have.includes(name)) continue;
    const got = createHash("sha256").update(readFileSync(`${dir}/${name}`)).digest("hex");
    if (got !== sha) fail(`fonts: ${name} sha256 ${got}, want ${sha}`);
  }
}

// Manifest and SVG rules ----------------------------------------------------

async function manifest() {
  const svgs = list(`${KIT}/icons`).filter((n) => n.endsWith(".svg")).map((n) => n.slice(0, -4));
  if (!existsSync(`${KIT}/icons.js`)) {
    fail("manifest: mods/meadow-pixel/icons.js is missing");
    return svgs;
  }
  const { ICONS, MARKS } = await import("../mods/meadow-pixel/icons.js");
  if (!sameSet(ICONS, INVENTORY)) fail(`manifest: ICONS ${diffNames(ICONS, INVENTORY)}`);
  if (JSON.stringify(MARKS) !== JSON.stringify(MARK_NAMES)) fail(`manifest: MARKS is ${JSON.stringify(MARKS)}, want ${JSON.stringify(MARK_NAMES)}`);
  const want = [...ICONS, ...MARKS, "spinner"];
  if (!sameSet(svgs, want)) fail(`manifest: icons/ ${diffNames(svgs, want)}`);
  return svgs;
}

const RECT = /<rect x="(\d+)" y="(\d+)" width="(\d+)" height="1"( fill-opacity="0\.3")?\/>/y;

function svgRules(names) {
  for (const name of names) {
    const h = name === "spinner" ? SPIN_FRAMES * SPIN_PITCH : 7;
    const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 ${h}" width="7" height="${h}" shape-rendering="crispEdges" fill="currentColor">`;
    const tail = "</svg>\n";
    const text = readFileSync(`${KIT}/icons/${name}.svg`, "utf8");
    if (!text.startsWith(head) || !text.endsWith(tail)) {
      fail(`svg: ${name}.svg root or ending is not the kit's`);
      continue;
    }
    const body = text.slice(head.length, -tail.length);
    if (body === "") fail(`svg: ${name}.svg draws nothing`);
    RECT.lastIndex = 0;
    while (RECT.lastIndex < body.length) {
      const at = RECT.lastIndex;
      const m = RECT.exec(body);
      if (!m) {
        fail(`svg: ${name}.svg has something other than a one-row rect at ${at}`);
        break;
      }
      const [x, y, w] = [m[1], m[2], m[3]].map(Number);
      if (w < 1 || x + w > 7 || y + 1 > h) fail(`svg: ${name}.svg rect ${m[0]} leaves the canvas`);
      if (m[4] && name !== "spinner") fail(`svg: ${name}.svg dims a cell (only the spinner may)`);
      // The blank row under each frame: a frame shown a row off at a fractional scale shows no neighbour.
      if (name === "spinner" && y % SPIN_PITCH === 7) fail(`svg: spinner.svg draws on row 7 of frame ${Math.floor(y / SPIN_PITCH)} (left blank)`);
    }
  }
}

// References ----------------------------------------------------------------

function jsFiles(dir) {
  return list(dir).flatMap((n) => {
    const path = `${dir}/${n}`;
    if (statSync(path).isDirectory()) return jsFiles(path);
    return n.endsWith(".js") ? [path] : [];
  });
}

function references(names) {
  const files = list(MODS).filter((m) => m.startsWith("meadow-")).flatMap((m) => jsFiles(`${MODS}/${m}`));
  for (const file of files) {
    if (file === `${KIT}/icons.js`) continue;
    const text = readFileSync(file, "utf8");
    const used = [
      ...[...text.matchAll(/pixelIcon\("([a-z0-9-]+)"\)/g)].map((m) => m[1]),
      ...[...text.matchAll(/iconFor\("[^"]+",\s*"([a-z0-9-]+)"/g)].map((m) => m[1]),
    ];
    for (const name of used) if (!names.includes(name)) fail(`references: ${file.slice(ROOT.length)} uses icon "${name}", not in icons/`);
  }
}

// Layout --------------------------------------------------------------------

function nodeIds(node, ids = new Set()) {
  if (node.id) ids.add(node.id);
  for (const child of node.children ?? []) nodeIds(child, ids);
  return ids;
}

// Every `radius` and every `border.width` / `focus.width` number under `value` is even.
function onGrid(value, path) {
  if (value === null || typeof value !== "object") return;
  for (const [key, v] of Object.entries(value)) {
    const at = `${path}.${key}`;
    if (key === "radius" && typeof v === "number" && v % 2 !== 0) fail(`layout: ${at} is ${v}, off the 2 px grid`);
    if ((key === "border" || key === "focus") && typeof v?.width === "number" && v.width % 2 !== 0) fail(`layout: ${at}.width is ${v.width}, off the 2 px grid`);
    onGrid(v, at);
  }
}

function layout() {
  const doc = JSON.parse(readFileSync(`${ROOT}layouts/meadow.json`, "utf8"));
  const options = doc.options ?? {};
  const style = options.style;
  if (Object.keys(options)[0] !== "style") return fail("layout: `style` is not the first option");
  if (style.kind !== "choice" || style.label !== "Style" || style.default !== "pixel") fail("layout: style is not a choice labelled Style defaulting to pixel");
  const choices = JSON.stringify([{ value: "pixel", label: "Pixel" }, { value: "smooth", label: "Smooth" }]);
  if (JSON.stringify(style.choices) !== choices) fail(`layout: style choices are ${JSON.stringify(style.choices)}, want ${choices}`);
  if (typeof style.description !== "string" || style.description.trim() === "") fail("layout: style has no description");
  const keys = Object.keys(style.set ?? {});
  if (JSON.stringify(keys) !== '["pixel"]') return fail(`layout: style.set keys are ${JSON.stringify(keys)}, want ["pixel"]`);
  const pixel = style.set.pixel;
  const ids = nodeIds(doc);
  for (const id of Object.keys(pixel)) if (!ids.has(id)) fail(`layout: style.set.pixel patches "${id}", not a node in the layout`);
  const locked = ["size", "min", "max", "hidden"].filter((k) => k in (pixel.sidebar ?? {}));
  if (locked.length) fail(`layout: style.set.pixel.sidebar sets ${locked.join(", ")} (would lock the sidebar's fold, hide and drag)`);
  onGrid(pixel, "style.set.pixel");
}

// Report --------------------------------------------------------------------

copies();
fonts();
const names = await manifest();
svgRules(names);
references(names);
layout();

if (failures.length === 0) {
  console.log("PASS");
} else {
  for (const what of failures) console.log(`FAIL: ${what}`);
  process.exitCode = 1;
}
