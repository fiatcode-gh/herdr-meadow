// Checks the sky's visitors: fireflies.
//   - rules (`mods/pasture/visitors.js`): how many fireflies, where and how they
//     swing, on every width.
//   - drawing: `main.js` itself, on stand-ins for Herdr's two modules, a clock
//     that is set by hand and a made-up weather service: when each shows and when
//     not (day and night edges, every kind of weather, none, off), and that they
//     come by the clock alone and stand behind the creatures with nothing to
//     click or hover.
//   - art: their pictures' own rects.
// The strip here is drawn only when main.js asks for it (`cx.notify`), so a
// missing redraw fails. How it looks and moves only shows in the app.
//
// Run: node scripts/visitors-check.js   (exit 0 and PASS when every check holds)

import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fireflies } from "../mods/pasture/visitors.js";

const failures = [];
const expect = (what, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
const hold = (what, ok, got) => {
  if (!ok) failures.push(`${what}: ${JSON.stringify(got)}`);
};
const MINUTE = 60_000;

// Rules -----------------------------------------------------------------------

/** Herdr's loop at `clock` ms (docs/decisions/pasture-walk.md, Traps), ease-in-out. */
function loopAt({ from, to, period }, clock) {
  const p = (clock % period) / period;
  const tri = p < 0.5 ? 2 * p : 2 - 2 * p;
  return from + (to - from) * (tri < 0.5 ? 4 * tri ** 3 : 1 - (2 - 2 * tri) ** 3 / 2);
}
const ends = ({ from, to }) => [Math.min(from, to), Math.max(from, to)];

for (const height of [54, 42]) {
  const widest = fireflies(2400, height);
  for (let width = 0; width <= 2400; width += 7) {
    const flies = fireflies(width, height);
    const where = `fireflies on ${width} x ${height}`;
    hold(`${where}: about one for each 100 px`, Math.abs(flies.length - width / 100) <= 1, flies.length);
    expect(`${where}: the same lights as on a wider strip`, flies, widest.slice(0, flies.length));
    for (const { left, top, opacity } of flies) {
      const [x0, x1] = ends(left);
      const [y0, y1] = ends(top);
      // The point is the middle 2 px of the 6 px picture.
      hold(`${where}: inside the strip`, x0 >= 0 && x1 + 6 <= width && y1 + 6 <= height, { left, top });
      hold(`${where}: in the lower two thirds`, y0 + 2 >= height / 3, top);
      hold(`${where}: drifts a few pixels each way`, x1 - x0 >= 4 && x1 - x0 <= 16 && y1 - y0 >= 2 && y1 - y0 <= 8, { left, top });
      hold(`${where}: 3 to 6 s a swing, up to full light`, opacity.period >= 3000 && opacity.period <= 6000 && ends(opacity)[1] === 1, opacity);
    }
  }
  const flies = widest.slice(0, 12);
  for (let i = 1; i < 12; i++) {
    const gap = ends(flies[i].left)[0] - ends(flies[i - 1].left)[0];
    hold("fireflies are spread along the strip", gap >= 15 && gap <= 185, gap);
    for (let j = 0; j < i; j++) hold(`fireflies ${j} and ${i} keep out of step`, Math.abs(flies[i].opacity.period / flies[j].opacity.period - 1) >= 0.01, [flies[i].opacity, flies[j].opacity]);
  }
  // An hour of a night, Herdr up since noon.
  let mixed = 0;
  const dark = flies.map(() => 0);
  const STEPS = 36_000;
  for (let k = 0; k < STEPS; k++) {
    const lit = flies.filter((f, i) => loopAt(f.opacity, 7 * 3600_000 + k * 100) > 0 || (dark[i]++, false)).length;
    if (lit >= 3 && lit <= 10) mixed++;
  }
  hold("each firefly is dark for part of each swing", dark.every((n) => n > 0.25 * STEPS && n < 0.6 * STEPS), dark.map((n) => n / STEPS));
  hold("nearly always 3 to 10 of 12 fireflies are lit", mixed > 0.95 * STEPS, mixed / STEPS);
}

// Art -------------------------------------------------------------------------

/** A picture of the sky as rows of [colour, opacity] (null: nothing), one per art pixel. */
function art(name) {
  const text = readFileSync(new URL(`../mods/pasture/art/sky/${name}.svg`, import.meta.url), "utf8");
  const [w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(text).slice(1).map(Number);
  const rows = Array.from({ length: h }, () => Array(w).fill(null));
  for (const [, x, y, rw, rh, fill, , o] of text.matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9a-f]{6})"( fill-opacity="([\d.]+)")?\/>/g))
    for (let j = 0; j < +rh; j++) for (let i = 0; i < +rw; i++) rows[+y + j][+x + i] = [fill, o === undefined ? 1 : +o];
  expect(`${name}: every rect read`, text.split("<rect").length - 1, [...text.matchAll(/<rect x="\d+" y="\d+" width="\d+" height="\d+" fill="#[0-9a-f]{6}"( fill-opacity="[\d.]+")?\/>/g)].length);
  return { w, h, rows };
}
const GLOW = ["#1fb58a", 0.32];
const fly = art("firefly");
expect("firefly: a green point with a faint green glow", fly.rows, [[null, GLOW, null], [GLOW, ["#7fe0b0", 1], GLOW], [null, GLOW, null]]);

// Drawing ---------------------------------------------------------------------

// An element that remembers what was called on it; `child`, `children` and `when` work as in gpui-kit.
function element(type, path) {
  const el = { type, path, kids: [], set: {}, loops: {}, eases: {} };
  const proxy = new Proxy(el, {
    get(_, name) {
      if (name === "el") return el;
      return (...args) => {
        if (name === "child") el.kids.push(args[0]?.el ?? args[0]);
        else if (name === "children") el.kids.push(...args[0].map((k) => k.el ?? k));
        else if (name === "when") return args[0] ? args[1](proxy) : proxy;
        else if (name === "loop") el.loops[args[0]] = args[1];
        else if (name === "transition") el.eases[args[0]] = args[1];
        else el.set[name] = args[0] ?? true;
        return proxy;
      };
    },
  });
  return proxy;
}

const RealDate = Date;
const world = {};
/** Local time `h`:`m` on a day with nothing special about it. */
const at = (h, m = 0) => new RealDate(2026, 10, 12, h, m).getTime();
globalThis.Date = class extends RealDate {
  constructor(...args) {
    super(...(args.length ? args : [world.now]));
  }
  static now() {
    return world.now;
  }
};
Math.random = () => world.random();
const path = { fill: () => path, move_to: () => path, line_to: () => path, close: () => path, build: () => null };
globalThis.stand = {
  "gpui-kit": { View: class {}, div: () => element("div"), image: (file) => element("image", file), PathBuilder: path, Background: { linear_gradient: () => null } },
  herdr: {
    agents: () => world.agents, focused: () => null, spaces: () => [], terminals: () => [], run: () => null, theme: () => ({}), settings: () => ({}), checking: () => false,
    layoutOptions: () => world.options, window: () => ({ visible: world.visible }), appHome: () => "/home", setShared: () => null,
    readTextFile: async () => (world.place ? JSON.stringify(world.place) : null),
  },
};
globalThis.localStorage = { getItem: (key) => world.saved[key] ?? null, setItem: (key, value) => (world.saved[key] = value), removeItem: (key) => delete world.saved[key] };
globalThis.window = { paint_path: () => element("path") };
/** The weather service: answers `world.code`, or fails when that is null. */
globalThis.fetch = async (url) => {
  world.asked.push([world.now, url]);
  if (world.code === null) throw new Error("no network");
  return { ok: true, json: async () => ({ current: { weather_code: world.code } }) };
};
registerHooks({
  resolve: (name, context, next) => (stand[name] ? { url: `stand:${name}`, shortCircuit: true } : next(name, context)),
  load: (url, context, next) => {
    if (!url.startsWith("stand:")) return next(url, context);
    const name = url.slice(6);
    return { format: "module", shortCircuit: true, source: `export const { ${Object.keys(stand[name]).join(", ")} } = stand["${name}"];` };
  },
});
const { default: Pasture } = await import("../mods/pasture/main.js");

const cx = {
  notify: () => (world.dirty = true),
  spawn: (work) => work(cx),
  timer: {
    after: (ms, then) => void world.timers.push({ at: world.now + ms, then }),
    every: (ms, then) => {
      const timer = { at: world.now + ms, then, every: ms, cancel: () => (world.timers = world.timers.filter((t) => t !== timer)) };
      world.timers.push(timer);
      return timer;
    },
  },
};
const settled = () => new Promise((done) => setImmediate(done));
const all = (el, found = []) => {
  if (el?.kids) for (const kid of (found.push(el), el.kids)) all(kid, found);
  return found;
};

/** Draws while main.js asks for it, telling the strip its size as Herdr's layout does. */
async function draw() {
  await settled();
  for (let n = 0; world.dirty; n++) {
    if (n > 20) throw new Error("the strip never stops redrawing");
    world.dirty = false;
    world.strip = world.view.render(cx).el;
    for (const el of all(world.strip)) {
      const { id, on_size_change } = el.set;
      if (id === "pasture") on_size_change({ width: world.width, height: 54 }, cx);
    }
    await settled();
  }
}

/** Lets `ms` pass: every timer due in it, in order, each followed by a drawing if one was asked for. */
async function pass(ms) {
  const end = world.now + ms;
  for (;;) {
    const next = world.timers.filter((t) => t.at <= end).sort((a, b) => a.at - b.at)[0];
    if (!next) break;
    world.now = next.at;
    if (next.every) next.at += next.every;
    else world.timers = world.timers.filter((t) => t !== next);
    next.then(cx);
    await draw();
  }
  world.now = end;
}

const PLACE = { latitude: 1, longitude: 2 };
/** A strip that starts at `now`, 1228 px wide with one sleeping agent, in a place whose weather is `code`; `more` changes that. */
async function start(now, code, more = {}) {
  Object.assign(world, { now, code, place: PLACE, options: {}, visible: true, width: 1228, saved: {}, asked: [], timers: [], random: () => 0.999, agents: [{ address: "t1", status: "idle", since: 0, title: "t1" }] }, more);
  world.view = new Pasture();
  world.view.init({}, cx);
  world.dirty = true;
  await draw();
}

const ofArt = (el, name) => el.type === "image" && el.path === `mods/pasture/art/sky/${name}.svg`;
const find = (name) => all(world.strip).filter((el) => ofArt(el, name));
const flying = () => find("firefly").length > 0;

// Fireflies: a clear night, whatever the weather is otherwise.
for (const [h, m, night] of [[18, 59, false], [19, 0, true], [23, 59, true], [0, 0, true], [4, 44, true], [4, 45, false], [12, 0, false]]) {
  await start(at(h, m), 0);
  expect(`${h}:${m}: fireflies`, flying(), night);
}
for (const [code, clear] of [[0, true], [1, true], [2, false], [3, false], [45, false], [51, false], [61, false], [71, false], [80, false], [95, false], [4, true], [null, true]]) {
  await start(at(22), code);
  expect(`night, weather ${code}: fireflies`, flying(), clear);
}
for (const [what, more] of [["weather off", { options: { weather: false } }], ["no place", { place: null }]]) {
  await start(at(22), 61, more);
  expect(`night, ${what}: fireflies, requests`, [flying(), world.asked.length], [true, 0]);
}
{
  await start(at(18, 58), 0);
  await pass(MINUTE);
  expect("fireflies a minute before night", flying(), false);
  await pass(MINUTE);
  expect("fireflies come with the night, by the clock alone", flying(), true);
  expect("fireflies: how they are drawn", find("firefly").map(({ set, loops }) => [set.w, set.h, loops]), fireflies(1228, 54).map((loops) => [6, 6, loops]));
  expect("fireflies: one id each", new Set(find("firefly").map((el) => el.set.id)).size, 12);
}

// Behind every creature and mark, in front of the sky, with nothing to meet.
for (const agents of [[], [{ address: "t1", status: "blocked", since: 0, title: "t1" }, { address: "t2", status: "done", since: 0, title: "t2" }]]) {
  const layer = (test) => world.strip.kids.findIndex((kid) => all(kid).some(test));
  const front = () => world.strip.kids.findIndex((kid) => /^(lane-|pasture-empty)/.test(kid.set.id));
  const flower = { flowers: JSON.stringify({ day: "2026-11-12", flowers: [[3, "tulip", 3]] }) };
  const what = `${agents.length} agents`;
  await start(at(22), 0, { agents, saved: flower });
  const night = [layer((el) => ofArt(el, "star")), layer((el) => el.set.id === "cloud-0"), layer((el) => /tuft/.test(el.path)), layer((el) => /flower-/.test(el.path)), layer((el) => ofArt(el, "firefly")), front()];
  hold(`${what}: back to front`, night[0] >= 0 && night.every((n, i) => i === 0 || n > night[i - 1]), night);
  expect(`${what}: the strip cuts off what leaves it`, world.strip.set.overflow_hidden, true);
  for (const el of all(world.strip.kids[layer((e) => ofArt(e, "firefly"))])) for (const call of Object.keys(el.set)) hold(`${what}: firefly can be met`, !/^(tooltip|accessibility|cursor|on_)/.test(call), call);
}

if (failures.length) {
  console.log(`FAIL ${failures.length}\n${failures.slice(0, 20).join("\n")}`);
  process.exit(1);
}
console.log("PASS");
