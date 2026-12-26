// Checks the sky's visitors: fireflies and the shooting star.
//   - rules (`mods/pasture/visitors.js`): how many fireflies, where and how they
//     swing, on every width; where a star starts.
//   - drawing: `main.js` itself, on stand-ins for Herdr's two modules, a clock
//     that is set by hand and a made-up weather service: when each shows and when
//     not (day and night edges, every kind of weather, none, off, hidden),
//     that each is redrawn by itself, eased, over in time and leaves no timer,
//     how often a star comes, and that both stand behind the creatures with
//     nothing to click or hover.
//   - art: their pictures' own rects.
// The strip here is drawn only when main.js asks for it (`cx.notify`), so a
// missing redraw fails. How it looks and moves only shows in the app.
//
// Run: node scripts/visitors-check.js   (exit 0 and PASS when every check holds)

import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fireflies, starStart } from "../mods/pasture/visitors.js";

const failures = [];
const expect = (what, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
const hold = (what, ok, got) => {
  if (!ok) failures.push(`${what}: ${JSON.stringify(got)}`);
};
const MINUTE = 60_000;

/** mulberry32: a small seeded random source, so the draws below repeat exactly. */
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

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

for (const width of [60, 200, 600, 1228, 2400]) {
  const [first, last] = [starStart(width, () => 0), starStart(width, () => 1 - 1e-9)];
  if (width >= 200) hold(`star on ${width} px: its whole flight on the strip`, first - 150 >= 0 && last + 34 <= width, [first, last]);
  if (width >= 600) hold(`star on ${width} px: anywhere along it`, first < 200 && last > width - 60, [first, last]);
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

const star = art("shooting-star");
const tail = Array.from({ length: star.w }, (_, x) => star.rows.flatMap((row, y) => (row[x] ? [[...row[x], y]] : [])));
hold("star: a line one pixel thick", tail.every((c) => c.length === 1), tail);
expect("star: a pale head, a blue tail", tail.map(([c]) => c[0]), tail.map((_, x) => (x < 3 ? "#d4d8e0" : "#8ccdf5")));
hold("star: fades from the head on, falling to the left", tail.every(([c], x) => x === 0 || (c[1] <= tail[x - 1][0][1] && c[2] <= tail[x - 1][0][2])) && tail[0][0][1] === 1 && tail.at(-1)[0][1] <= 0.1 && tail[0][0][2] === star.h - 1 && tail.at(-1)[0][2] === 0, tail);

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

/** Draws while main.js asks for it, telling the strip and a star new on it their size as Herdr's layout does. */
async function draw() {
  await settled();
  for (let n = 0; world.dirty; n++) {
    if (n > 20) throw new Error("the strip never stops redrawing");
    world.dirty = false;
    world.strip = world.view.render(cx).el;
    world.drawings.push(world.strip);
    for (const el of all(world.strip)) {
      const { id, on_size_change } = el.set;
      if (id === "pasture") on_size_change({ width: world.width, height: 54 }, cx);
      else if (world.visible && id?.startsWith("shooting-star") && on_size_change && !world.laid.has(id)) world.laid.add(id), on_size_change({ width: 34, height: 12 }, cx);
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
  Object.assign(world, { now, code, place: PLACE, options: {}, visible: true, width: 1228, saved: {}, asked: [], timers: [], drawings: [], laid: new Set(), random: () => 0.999, agents: [{ address: "t1", status: "idle", since: 0, title: "t1" }] }, more);
  world.view = new Pasture();
  world.view.init({}, cx);
  world.dirty = true;
  await draw();
}

const ofArt = (el, name) => el.type === "image" && el.path === `mods/pasture/art/sky/${name}.svg`;
const find = (name) => all(world.strip).filter((el) => ofArt(el, name));
const NONE = { set: {}, eases: {}, kids: [{ set: {}, eases: {} }] }; // stands for what should have been drawn, so the check goes on
const flying = () => find("firefly").length > 0;
const shooting = () => find("shooting-star").length > 0;
// Fireflies and stars: a clear night, whatever the weather is otherwise.
for (const [h, m, night] of [[18, 59, false], [19, 0, true], [23, 59, true], [0, 0, true], [4, 44, true], [4, 45, false], [12, 0, false]]) {
  await start(at(h, m), 0);
  expect(`${h}:${m}: fireflies`, flying(), night);
  await start(at(h, m) - MINUTE, 0, { random: () => 0 });
  await pass(MINUTE);
  expect(`${h}:${m}: a star that is due`, shooting(), night);
}
for (const [code, clear] of [[0, true], [1, true], [2, false], [3, false], [45, false], [51, false], [61, false], [71, false], [80, false], [95, false], [4, true], [null, true]]) {
  await start(at(22), code, { random: () => 0 });
  expect(`night, weather ${code}: fireflies`, flying(), clear);
  await pass(MINUTE);
  expect(`night, weather ${code}: a star that is due`, shooting(), clear);
}
for (const [what, more] of [["weather off", { options: { weather: false } }], ["no place", { place: null }]]) {
  await start(at(22), 61, { ...more, random: () => 0 });
  expect(`night, ${what}: fireflies, requests`, [flying(), world.asked.length], [true, 0]);
  await pass(MINUTE);
  expect(`night, ${what}: a star that is due`, shooting(), true);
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

// A star, from the tick it is due to its end.
{
  await start(at(22), 0);
  await pass(5 * MINUTE);
  expect("no star without luck", world.laid.size, 0);
  world.random = () => 0.02;
  world.drawings = [];
  await pass(MINUTE);
  world.random = () => 0.999;
  const [laid = NONE, off = NONE, ...rest] = world.drawings.flatMap((strip) => all(strip).filter((el) => el.set.id && /^shooting-star-\d+$/.test(el.set.id)));
  expect("star: first at its start, then on its way, nothing else drawn", rest.length, 0);
  const place = ({ set, kids }) => [set.left, set.top, set.opacity, kids[0].set.opacity];
  const x = starStart(1228, () => 0.02);
  expect("star: laid out unseen at its start", place(laid), [x, -6, 0, 1]);
  expect("star: sent off to the left and down", place(off), [x - 150, 26, 1, 0]);
  for (const el of [laid, off]) {
    expect("star: how it moves and fades in", el.eases, { left: { duration: 900, easing: "linear" }, top: { duration: 900, easing: "linear" }, opacity: { duration: 180, easing: "linear" } });
    expect("star: how it fades out", el.kids[0].eases, { opacity: { duration: 405, easing: "linear", delay: 720 } });
    expect("star: its picture at 2 px a pixel", [el.set.w, el.set.h, el.kids[0].set.w, el.kids[0].set.h, el.kids[0].set.left, el.kids[0].set.top], [star.w * 2, star.h * 2, star.w * 2, star.h * 2, 0, 0]);
  }
  await pass(1200);
  expect("star: still in as its light goes out", shooting(), true);
  await pass(300);
  expect("star: gone, one timer left (the clock)", [shooting(), world.timers.length, world.timers[0].every], [false, 1, MINUTE]);
}
{
  // Two in a row get an id each, so each is laid out and sent off.
  await start(at(22), 0, { random: () => 0 });
  await pass(3 * MINUTE);
  expect("a star each minute it is due", world.laid.size, 3);
}
{
  // Hidden: none is sent, and none is kept for later.
  for (const hide of [{ visible: false }, { options: { creatures: false } }]) {
    await start(at(22), 0, { random: () => 0 });
    await pass(MINUTE / 2);
    Object.assign(world, hide, { dirty: true });
    await draw();
    await pass(30 * MINUTE);
    expect(`hidden by ${Object.keys(hide)}: stars and timers`, [world.laid.size, world.timers.length], [0, 0]);
    Object.assign(world, { visible: true, options: {}, dirty: true, random: () => 0.999 });
    await draw();
    await pass(5 * MINUTE);
    expect(`shown again after ${Object.keys(hide)}: stars`, world.laid.size, 0);
  }
  await start(at(22), 0, { random: () => 0 });
  world.timers.find((t) => t.every).then(cx);
  world.visible = false;
  await draw();
  await pass(5 * MINUTE);
  Object.assign(world, { visible: true, dirty: true, random: () => 0.999 });
  await draw();
  expect("hidden as a star was due: not there later", [world.laid.size, shooting()], [0, false]);
}
{
  // How often: 1500 hours of ticks at 22:00 on a clear night.
  await start(at(22), 0, { random: seeded(7) });
  const tick = world.timers.find((t) => t.every);
  let stars = 0;
  for (let i = 0; i < 1500 * 60; i++) {
    tick.then(cx);
    stars += world.timers.length - 1;
    world.timers = [tick];
  }
  hold("stars an hour, on average", stars / 1500 > 1.3 && stars / 1500 < 1.7, stars / 1500);
}

// Behind every creature and mark, in front of the sky, with nothing to meet.
for (const agents of [[], [{ address: "t1", status: "blocked", since: 0, title: "t1" }, { address: "t2", status: "done", since: 0, title: "t2" }]]) {
  const layer = (test) => world.strip.kids.findIndex((kid) => all(kid).some(test));
  const front = () => world.strip.kids.findIndex((kid) => /^(lane-|pasture-empty)/.test(kid.set.id));
  const flower = { flowers: JSON.stringify({ day: "2026-11-12", flowers: [[3, "tulip", 3]] }) };
  const what = `${agents.length} agents`;
  await start(at(22), 0, { agents, random: () => 0, saved: { ...flower } });
  await pass(MINUTE);
  const night = [layer((el) => ofArt(el, "star")), layer((el) => el.set.id === "cloud-0"), layer((el) => ofArt(el, "shooting-star")), layer((el) => /tuft/.test(el.path)), layer((el) => /flower-/.test(el.path)), layer((el) => ofArt(el, "firefly")), front()];
  hold(`${what}: back to front`, night[0] >= 0 && night.every((n, i) => i === 0 || n > night[i - 1]), night);
  expect(`${what}: the strip cuts off what leaves it`, world.strip.set.overflow_hidden, true);
  for (const name of ["firefly", "shooting-star"]) {
    for (const el of all(world.strip.kids[layer((e) => ofArt(e, name))])) for (const call of Object.keys(el.set)) hold(`${what}: ${name} can be met`, !/^(tooltip|accessibility|cursor|on_(?!size_change$))/.test(call), call);
  }
}

if (failures.length) {
  console.log(`FAIL ${failures.length}\n${failures.slice(0, 20).join("\n")}`);
  process.exit(1);
}
console.log("PASS");
