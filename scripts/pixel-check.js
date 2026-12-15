// Checks Meadow's pixel kit (`mods/meadow-pixel/`), the assets and shared code Meadow draws
// with:
//   - copies: each Meadow mod (`COPIES`) has a `pixel.js`, and every
//     `mods/*/pixel.js` is byte-identical to `mods/meadow-pixel/pixel.js`
//     (a mod can't import from another mod's folder, so each keeps a copy);
//   - fonts: `fonts/` holds exactly the bundled Pixel Operator files, pinned by sha256;
//   - manifest: `icons.js` lists the icon inventory and the marks (the working mark's
//     `core` among them), and `icons/` holds exactly those files;
//   - SVG rules: every icon is 7x7 art pixels, one colour, crisp edges, drawn as one-row rects
//     inside its canvas; no icon dims a cell (the working mark fades by opacity instead);
//   - references: every literal `pixelIcon("…")` in Meadow's mods names an icon that exists;
//   - layout: `layouts/meadow.json` declares no `style` option (Meadow has one look), and
//     every `radius` and `border`/`focus` width in it is on the 2 px grid;
//   - scenes: each empty scene draws the puff in its pose (sitting with a check bubble, standing,
//     asleep with a `z`) from the pasture's art, on the 2 px grid, and nothing with Creatures off;
//   - loading mark: on Herdr's one loop clock (modelled below) the three dots light one after
//     another and go out again, each hard on or off, every step long enough to see.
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
  "split-down", "split-right", "square", "square-pen", "terminal", "trash", "unzoom", "warning", "win-close",
  "win-max", "win-min", "win-restore", "x", "zoom",
];
const MARK_NAMES = ["core", "mark-blocked", "mark-idle"];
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
  const want = [...ICONS, ...MARKS];
  if (!sameSet(svgs, want)) fail(`manifest: icons/ ${diffNames(svgs, want)}`);
  return svgs;
}

const RECT = /<rect x="(\d+)" y="(\d+)" width="(\d+)" height="1"( fill-opacity="0\.3")?\/>/y;

function svgRules(names) {
  for (const name of names) {
    const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 7 7" width="7" height="7" shape-rendering="crispEdges" fill="currentColor">`;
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
      if (w < 1 || x + w > 7 || y + 1 > 7) fail(`svg: ${name}.svg rect ${m[0]} leaves the canvas`);
      if (m[4]) fail(`svg: ${name}.svg dims a cell (icons are one colour)`);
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
    const used = [...text.matchAll(/pixelIcon\("([a-z0-9-]+)"\)/g)].map((m) => m[1]);
    for (const name of used) if (!names.includes(name)) fail(`references: ${file.slice(ROOT.length)} uses icon "${name}", not in icons/`);
  }
}

// Layout --------------------------------------------------------------------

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
  if ("style" in (doc.options ?? {})) fail("layout: meadow.json declares a `style` option; Meadow has one look");
  onGrid(doc, "meadow.json");
}

// Scenes and the loading mark -----------------------------------------------

// pixel.js imports gpui-kit and herdr, which only Herdr provides; its pure parts load without them.
async function kit() {
  const text = readFileSync(`${KIT}/pixel.js`, "utf8").replace(/^import .*;$/gm, "");
  return import(`data:text/javascript,${encodeURIComponent(text)}`);
}

const SCENES = { check: ["puff-sit", "bubble-check"], stand: ["puff-stand"], sleep: ["puff-sleep", "z"] };

function scenes({ sceneArt }) {
  if (typeof sceneArt !== "function") return fail("scenes: pixel.js has no sceneArt");
  for (const [kind, want] of Object.entries(SCENES)) {
    const art = sceneArt(kind, true);
    const got = art.map((a) => a.file.replace(/^mods\/pasture\/art\/(.*)\.svg$/, "$1"));
    if (JSON.stringify(got) !== JSON.stringify(want)) fail(`scenes: ${kind} draws ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
    for (const a of art) {
      if (!existsSync(`${ROOT}${a.file}`)) fail(`scenes: ${kind} draws ${a.file}, which is missing`);
      if ([a.left, a.top, a.size].some((n) => n % 2 !== 0)) fail(`scenes: ${kind} places ${a.file} off the 2 px grid`);
    }
    if (art[0]?.size !== 32) fail(`scenes: ${kind}'s puff is ${art[0]?.size} px, want 32 (16x16 art at 2 px)`);
    if (sceneArt(kind, false).length !== 0) fail(`scenes: ${kind} draws art with Creatures off`);
  }
}

// Herdr's loop: `from + (to - from) * ease(tri(clock mod period / period))` on one clock for
// every loop (see docs/decisions/pasture-walk.md); opacity clamps to 0..1.
const tri = (p) => (p < 0.5 ? 2 * p : 2 - 2 * p);
const opacityAt = (s, p) => Math.min(1, Math.max(0, s.from + (s.to - s.from) * tri(p)));

function loadingMark({ DOTS }) {
  if (!Array.isArray(DOTS) || DOTS.length !== 3) return fail("loading mark: pixel.js has no DOTS for three dots");
  const period = DOTS[0].period;
  if (DOTS.some((s) => s.period !== period || s.easing !== "linear")) fail("loading mark: the dots need one period and linear easing");
  if (!(period >= 1000 && period <= 1500)) fail(`loading mark: period ${period} ms, want 1000-1500`);
  const N = 2400;
  const steps = [];
  let soft = 0;
  for (let i = 0; i < N; i++) {
    const values = DOTS.map((s) => opacityAt(s, i / N));
    if (values.some((v) => v > 0 && v < 1)) soft++;
    const lit = values.map((v, d) => (v >= 0.5 ? d : "")).join("");
    if (steps.at(-1)?.lit === lit) steps.at(-1).n++;
    else steps.push({ lit, n: 1 });
  }
  const order = steps.map((s) => s.lit).join(" ");
  if (order !== " 0 01 012 01 0 ") fail(`loading mark: lit dots run "${order}", want " 0 01 012 01 0 " (in turn, then out)`);
  if (soft / N > 0.05) fail(`loading mark: dots are half lit ${Math.round((100 * soft) / N)}% of the cycle, want hard on and off`);
  // The first and last runs are one "all off" step split by the cycle's end.
  const runs = steps.slice(1, -1).map((s) => s.n).concat(steps[0].n + steps.at(-1).n);
  const shortest = (Math.min(...runs) / N) * period;
  if (shortest < 100) fail(`loading mark: a step lasts ${Math.round(shortest)} ms, want 100 ms or more`);
}

// Report --------------------------------------------------------------------

copies();
fonts();
const names = await manifest();
svgRules(names);
references(names);
layout();
const pixel = await kit();
scenes(pixel);
loadingMark(pixel);

if (failures.length === 0) {
  console.log("PASS");
} else {
  for (const what of failures) console.log(`FAIL: ${what}`);
  process.exitCode = 1;
}
