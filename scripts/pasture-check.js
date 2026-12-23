// Checks the pasture's motion the way Herdr plays it, from the same pure code
// the mod runs (`mods/pasture/walk.js`): every walk stays inside its range, no
// faster than WALK_MAX on average (so no faster than three times that at its
// quickest), no slower than WALK_MIN where the range allows, no two walkers on
// one strip (up to 12) move alike (in step or mirrored) for longer than two
// periods, and a walker keeps its rung while the strip changes around it.
//
// Walkers roam: each walks a stretch of the roam range, the strip right of the
// needs-you line and left of the "+N" chip's room, and every walk and own spot
// stays inside it for any width, line and chip. A walker's phase is read from
// two hidden probes: a linear `width` loop over its period (where in the swing)
// and a two-entry `frames` text, half a period apart (which half). It steps on
// by walking at most JOIN_SPEED to where its loop will be and meeting it there
// (a move rendered so late it would go faster than TRIP_SPEED is planned again),
// walks home at TRIP_SPEED, and re-joins the same way when its range changes.
//
// Herdr 0.1.21's loop, read from the binary (herdr_shell::materialize::materialize_node):
//   p = (clock mod period) / period
//   tri = p < 0.5 ? 2p : 2 - 2p
//   value = from + (to - from) * ease(tri)
// with one clock (ms since one start) for every loop, so a loop has no phase of
// its own. gpui_base's cubic easings:
//   linear       t
//   ease-in      t^3
//   ease-out     1 - (1 - t)^3
//   ease-in-out  t < .5 ? 4t^3 : 1 - (2 - 2t)^3 / 2
// Peak speed over the average: 1 for linear, 3 for each cubic.
//
// Hops (`mods/pasture/hops.js`) are native `frames`. Herdr 0.1.21 shows
//   list[floor(clock / ms) mod list.length]
// on the same clock as the loops (read from the binary), so lists of one
// length and `ms` stay slot-aligned across creatures, and rendering a list
// again never restarts it. Checked: no two creatures are ever in the air at
// once (nor one frame apart), each hopper hops at least once a minute, needs
// you more often than done, idle never, and no two walkers skip alike.
//
// Greetings and cheers play in each round's kept slot. The mod learns the
// round from a hidden probe whose `frames` grow one line a round and report
// their size when first laid out and at every round; `beat` places and drops
// them on those reports. Checked against that model (renders at each event,
// after each report that changes them, and as other agents update;
// `queueCheers` and `beat` are the mod's own): each plays once and in full,
// never with another hop, within 10 s of its event plus 3 s for each one-off
// of an earlier event still waiting then, promptly when nothing waits, and is
// dropped only where that allows about 30 s.
//
// The finish party (`mods/pasture/reactions.js` says who finished): a finisher
// jumps once in a kept slot, before its neighbours' cheers, kept while asleep;
// checked in the same model, where its own jump may add a round to its limit.
// The reaction rules (status changes, when the strip is live, who needs you
// and whether you have looked, the line-up and the room the others make for
// it, the blink, trips) are checked case by case; so is a long wait: when it
// starts, that a creature you looked at comes back for it once, and its pose.
// The bubbles tell "needs you", a long wait and done apart by drawing: checked in
// the pictures' own rects.
//
// Flowers (`mods/pasture/flowers.js`): one change for each finish, at the
// nearest place still open, or any for a creature off screen; none on a full
// strip; the day turning at dawn; saved ones read back; and their art, each
// kind with its own outline.
//
// Run: node scripts/pasture-check.js   (exit 0 and PASS when every check holds)

import { existsSync, readFileSync } from "node:fs";
import {
  walkRungs,
  walkSwing,
  WALK_EASING,
  WALK_MAX,
  MIN_PERIOD,
  RUNGS,
  JOIN_SPEED,
  JOIN_MIN_MS,
  STEP_LEAD,
  PHASE_W,
  ownSpot,
  roamRange,
  swingAt,
  clockShift,
  meet,
  stepTarget,
  walkAt,
} from "../mods/pasture/walk.js";
import {
  hopSlots,
  lift,
  airFrames,
  AIR_TEXT,
  AIR_LINES,
  ARC,
  ARC_START,
  SLOT_FRAMES,
  ROUND_SLOTS,
  CYCLE_SLOTS,
  CYCLE_FRAMES,
  ROUND_MS,
  ROUNDS,
  FRAME_MS,
  CHEER_TTL,
  cheerSlot,
  openSlot,
  neighbours,
  beat,
  queueCheers,
  finishesIn,
  TAKE_OFF,
} from "../mods/pasture/hops.js";
import { DAWN, FLOWER, PLACE_W, KINDS, FULL, dayOf, placesIn, placeLeft, plant, readFlowers, writeFlowers } from "../mods/pasture/flowers.js";
import { statusChanges, withFocus, stripLive, SETTLE_MS, LONG_WAIT_MS, trackNeeds, lookAt, blinks, lineUp, homeSlots, SLOT, steer, tripFor, leaveTrip, stillSliding, tripNext, slideTo, slideAt, tripMs, pose, walksIn, nearerEdge, homeTrip, TRIP_SPEED } from "../mods/pasture/reactions.js";

const EASE = {
  linear: (t) => t,
  "ease-in": (t) => t ** 3,
  "ease-out": (t) => 1 - (1 - t) ** 3,
  "ease-in-out": (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2),
};
const PEAK = { linear: 1, "ease-in": 3, "ease-out": 3, "ease-in-out": 3 };

function loopAt(s, clock, ease) {
  const p = (clock % s.period) / s.period;
  const tri = p < 0.5 ? 2 * p : 2 - 2 * p;
  return s.from + (s.to - s.from) * ease(tri);
}

let seed = 1; // deterministic; every section draws from the same stream
const rand = () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 2 ** 32;

const failures = new Map();
function fail(kind, detail) {
  if (!failures.has(kind)) failures.set(kind, []);
  failures.get(kind).push(detail);
}

const fmt = (n, d = 2) => (Number.isFinite(n) ? n.toFixed(d) : String(n));

function table(title, head, rows) {
  const cells = [head, ...rows.map((r) => r.map(String))];
  const widths = head.map((_, i) => Math.max(...cells.map((r) => r[i].length)));
  console.log(title);
  for (const r of cells) console.log("  " + r.map((c, i) => c.padStart(widths[i])).join("  "));
  console.log("");
}

// Walk ----------------------------------------------------------------------

const X = 180;
const T0 = 10_000_000;
const DT = 25;
const SPAN = 3600;
const K = PEAK[WALK_EASING];
const RANGES = [4, 6, 10, 20, 42, 57, 75, 100, 200, 400, 640, 1300, 1900];

function walkParams() {
  for (let len = 4; len <= 2400; len += len < 1500 ? 1 : 9) {
    for (let a = 0; a < 300; a++) {
      const id = `a${a}`;
      for (let rung = 0; rung < RUNGS; rung++) {
        const s = walkSwing(id, X, len, rung);
        const where = `range ${len} ${id} rung ${rung}: ${JSON.stringify(s)}`;
        if (![s.from, s.to, s.period].every(Number.isInteger)) fail("param", `${where} not integers`);
        if (s.period % 2 !== 0) fail("param", `${where} odd period`);
        if (s.period < MIN_PERIOD) fail("param", `${where} period under ${MIN_PERIOD}`);
        if (Math.min(s.from, s.to) < X || Math.max(s.from, s.to) > X + len) fail("param", `${where} outside the range`);
        const avg = (2000 * Math.abs(s.to - s.from)) / s.period;
        if (avg > WALK_MAX + 1e-9) fail("param", `${where} average ${fmt(avg, 4)} px/s`);
        if (len >= 42 && avg < 8.5) fail("param", `${where} average ${fmt(avg, 4)} px/s`);
      }
    }
  }
}

function walkRungSets() {
  for (let n = 1; n <= 12; n++) {
    for (let set = 0; set < 50; set++) {
      const ids = Array.from({ length: n }, (_, i) => `s${set}-${i}`);
      const rungs = walkRungs(ids);
      const values = ids.map((id) => rungs.get(id));
      const where = `n ${n} set ${set}: ${JSON.stringify(values)}`;
      if (values.some((v) => !Number.isInteger(v) || v < 0 || v >= RUNGS)) fail("rungs", `${where} missing or out of range`);
      else if (new Set(values).size !== n) fail("rungs", `${where} not distinct`);
    }
  }
  // As creatures come, go or swap places with the "+N" chip, the others keep their rungs.
  for (let set = 0; set < 200; set++) {
    let next = 1 + (set % RUNGS);
    let ids = Array.from({ length: next }, (_, i) => `k${set}-${i}`);
    let rungs = walkRungs(ids);
    for (let step = 0; step < 30; step++) {
      const after = [...ids];
      const act = Math.floor(rand() * 3);
      if ((act === 0 && after.length < RUNGS) || after.length === 1) after.splice(Math.floor(rand() * (after.length + 1)), 0, `k${set}-${next++}`);
      else if (act === 1) after.splice(Math.floor(rand() * after.length), 1);
      else after[Math.floor(rand() * after.length)] = `k${set}-${next++}`;
      const got = walkRungs(after, rungs);
      const where = `set ${set} step ${step}: ${JSON.stringify(after.map((id) => got.get(id)))}`;
      if (after.some((id) => !Number.isInteger(got.get(id)) || got.get(id) < 0 || got.get(id) >= RUNGS)) fail("rungs", `${where} missing or out of range`);
      else if (new Set(after.map((id) => got.get(id))).size !== after.length) fail("rungs", `${where} not distinct`);
      for (const id of after) if (rungs.has(id) && got.get(id) !== rungs.get(id)) fail("sticky", `${where}: ${id} moved from rung ${rungs.get(id)} to ${got.get(id)}`);
      ids = after;
      rungs = got;
    }
  }
}

/** Prefix sums of a series (shifted by X, so the squares stay small). */
function prefixes(pos) {
  const n = pos.length;
  const s = new Float64Array(n + 1);
  const q = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const v = pos[i] - X;
    s[i + 1] = s[i] + v;
    q[i + 1] = q[i] + v * v;
  }
  return { s, q };
}

/** The longest run, in ms, of consecutive windows where `a` and `b` move alike. */
function alikeRun(a, b, pa, pb, period) {
  const n = a.length;
  const ab = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) ab[i + 1] = ab[i] + (a[i] - X) * (b[i] - X);
  const w = Math.round(period / DT);
  const step = Math.max(1, Math.floor(w / 4));
  let run = 0;
  let worst = 0;
  for (let i = 0; i + w <= n; i += step) {
    const sa = pa.s[i + w] - pa.s[i];
    const sb = pb.s[i + w] - pb.s[i];
    const va = (pa.q[i + w] - pa.q[i]) / w - (sa / w) ** 2;
    const vb = (pb.q[i + w] - pb.q[i]) / w - (sb / w) ** 2;
    const cov = (ab[i + w] - ab[i]) / w - (sa / w) * (sb / w);
    const r = va <= 1e-9 || vb <= 1e-9 ? 0 : cov / Math.sqrt(va * vb);
    run = Math.abs(r) > 0.9 ? run + 1 : 0;
    worst = Math.max(worst, run);
  }
  return worst * step * DT;
}

function walkSampled() {
  const ease = EASE[WALK_EASING];
  const n = (SPAN * 1000) / DT + 1;
  const rows = [];
  for (const len of RANGES) {
    let lo = Infinity;
    let hi = -Infinity;
    let avgMin = Infinity;
    let avgMax = -Infinity;
    let peak = 0;
    let worstAlike = 0;
    for (let strip = 0; strip < 3; strip++) {
      const ids = Array.from({ length: 12 }, (_, i) => `%${strip * 12 + i + 1}`);
      const rungs = walkRungs(ids);
      const series = ids.map((id) => {
        const swing = walkSwing(id, X, len, rungs.get(id));
        const pos = new Float64Array(n);
        for (let k = 0; k < n; k++) pos[k] = loopAt(swing, T0 + k * DT, ease);
        return { id, swing, pos, sums: prefixes(pos) };
      });
      for (const { id, pos } of series) {
        let dist = 0;
        let fastest = 0;
        for (let k = 0; k < n; k++) {
          const v = pos[k];
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
          if (v < X - 1e-6 || v > X + len + 1e-6) {
            fail("bounds", `range ${len} ${id} at ${fmt(v, 3)} (k ${k})`);
            break;
          }
          if (k > 0) {
            const d = Math.abs(v - pos[k - 1]);
            dist += d;
            fastest = Math.max(fastest, (d * 1000) / DT);
          }
        }
        const avg = dist / SPAN;
        avgMin = Math.min(avgMin, avg);
        avgMax = Math.max(avgMax, avg);
        peak = Math.max(peak, fastest);
        if (fastest > K * WALK_MAX + 1e-6) fail("peak", `range ${len} ${id} peaks at ${fmt(fastest, 3)} px/s`);
        if (avg > WALK_MAX + 0.1 || (len >= 42 && avg < 8.4)) fail("avg", `range ${len} ${id} averages ${fmt(avg, 3)} px/s`);
      }
      for (let i = 0; i < series.length; i++) {
        for (let j = i + 1; j < series.length; j++) {
          const a = series[i];
          const b = series[j];
          const period = Math.max(a.swing.period, b.swing.period);
          const run = alikeRun(a.pos, b.pos, a.sums, b.sums, period);
          worstAlike = Math.max(worstAlike, run / period);
          if (run > 2 * period) fail("alike", `range ${len} ${a.id} ${b.id} alike for ${fmt(run / period, 1)} periods (${period} ms)`);
        }
      }
    }
    rows.push([len, fmt(lo - X), fmt(hi - X), fmt(avgMin), fmt(avgMax), fmt(peak), fmt(worstAlike, 1)]);
  }
  return rows;
}

function walk() {
  walkParams();
  walkRungSets();
  const rows = walkSampled();
  table(`walk: ${WALK_EASING}, ${SPAN} s at ${DT} ms, 3 strips of 12 per range (px, px/s, periods)`, ["range", "lo", "hi", "avg min", "avg max", "peak", "alike"], rows);
}

// Roaming -------------------------------------------------------------------

const BOX_W = 54;  // main.js: a creature's box
const CHIP_W = 44; // main.js: room kept for the "+N" chip
const WALL = () => 1.7e12 + rand() * 1e9; // a wall time (Date.now())
const pick = (list) => list[Math.floor(rand() * list.length)];
const inRange = (v, r, slack = 1e-9) => v >= r.x - slack && v <= r.x + r.len + slack;
/** Circular distance between two clocks on a loop of `period` ms. */
const lapGap = (a, b, period) => {
  const d = (((a - b) % period) + period) % period;
  return Math.min(d, period - d);
};

/**
 * The strip as main.js lays it out for width `W`, `N` agents and `k` in line (at most the creatures
 * shown): who fits, the "+N" chip, the home slots, the roam range, and each home's left `x`.
 */
function roamLayout(W, N, k) {
  const fits = Math.max(1, Math.floor(W / SLOT));
  const chip = N > fits;
  const n = chip ? Math.max(1, Math.floor((W - CHIP_W) / SLOT)) : N;
  const usable = chip ? W - CHIP_W : W;
  const line = Math.min(k, n);
  const { start, slot } = homeSlots(usable, n, line, BOX_W);
  const homes = Array.from({ length: n }, (_, i) => Math.round(start + i * slot));
  return { W, N, k: line, fits, chip, n, usable, start, slot, homes, range: roamRange(start, usable, BOX_W) };
}

/** A random strip whose roam range is at least 4 px long (a walk). */
function walkingLayout() {
  for (;;) {
    const W = 60 + Math.floor(rand() * 2341);
    const N = 1 + Math.floor(rand() * 16);
    const L = roamLayout(W, N, Math.floor(rand() * 7));
    if (L.range.len >= 4) return L;
  }
}

/** Where a walker in `L` sets off from: an own spot (half the time) or anywhere in the range. */
function startAt(L) {
  if (rand() < 0.5) {
    const i = Math.floor(rand() * L.n);
    return ownSpot(`%${i}`, L.homes[i], L.slot, BOX_W);
  }
  return L.range.x + rand() * L.range.len;
}

function roamRanges() {
  for (let W = 60; W <= 2400; W += 7) {
    for (let N = 1; N <= 16; N++) {
      const n = roamLayout(W, N, 0).n;
      for (let k = 0; k <= Math.min(n, 6); k++) {
        const L = roamLayout(W, N, k);
        const r = L.range;
        const where = `W ${W} N ${N} k ${k} (usable ${L.usable}, start ${fmt(L.start)}, slot ${fmt(L.slot)}): ${JSON.stringify(r)}`;
        if (r.x !== Math.round(L.start)) fail("range", `${where} does not start at the homes`);
        if (!Number.isInteger(r.len) || r.len < 0) fail("range", `${where} length`);
        // A strip narrower than one box has no room for a creature at all: nothing can hold there.
        if (L.usable >= BOX_W && r.x + r.len + BOX_W > L.usable) fail("range", `${where} a box at its end passes the usable end`);
        for (let i = 0; i < L.n; i++) {
          const spot = ownSpot(`%${i}`, L.homes[i], L.slot, BOX_W);
          if (!inRange(spot, r, 0)) fail("range", `${where} own spot of %${i} at ${spot}`);
        }
        if (r.len < 4) continue;
        for (const id of ["%1", "%7", "%23"]) {
          for (const rung of [0, 5, 11]) {
            const s = walkSwing(id, r.x, r.len, rung);
            if (!inRange(s.from, r, 0) || !inRange(s.to, r, 0)) fail("range", `${where} ${id} rung ${rung} walks ${s.from}..${s.to}`);
          }
        }
      }
    }
  }
}

function roamPhase() {
  const ease = EASE[WALK_EASING];
  for (let c = 0; c < 1000; c++) {
    const s = walkSwing(`%${c}`, Math.floor(rand() * 300), 4 + Math.floor(rand() * 2397), Math.floor(rand() * RUNGS));
    const clock = WALL();
    const d = Math.abs(swingAt(s, clock) - loopAt(s, clock, ease));
    if (!(d <= 1e-9)) fail("phase", `swingAt ${JSON.stringify(s)} at ${clock}: off by ${d}`);
  }
  let worst = 0;
  for (let c = 0; c < 3000; c++) {
    const len = 4 + Math.floor(rand() * 2397);
    const rung = c % 7 === 0 ? 11 : Math.floor(rand() * RUNGS);
    const s = walkSwing(`%${c}`, 0, len, rung);
    const P = s.period;
    const K = Math.floor(rand() * 1e9);
    const t = WALL();
    const half = Math.floor((t + K) / (P / 2)) % 2;
    const exact = clockShift(loopAt({ from: 0, to: 1, period: P }, t + K, EASE.linear), half, P, t);
    const off = lapGap(t + exact, t + K, P);
    if (!(off <= 1e-6 * P)) fail("phase", `len ${len} rung ${rung} period ${P}: clock off by ${fmt(off, 4)} ms`);
    // As the mod reads it: the width sampled up to a tick before its report, to whole px.
    const d = pick([8, 17, 34]);
    const tri = Math.round(PHASE_W * loopAt({ from: 0, to: 1, period: P }, t + K - d, EASE.linear)) / PHASE_W;
    const shift = clockShift(tri, half, P, t);
    for (let j = 0; j < 20; j++) {
      const u = t + rand() * 120_000;
      const miss = Math.abs(swingAt(s, u + shift) - loopAt(s, u + K, ease));
      worst = Math.max(worst, miss);
      if (!(miss <= 3)) {
        fail("phase", `len ${len} rung ${rung} period ${P} lag ${d}: predicted ${fmt(miss, 3)} px off`);
        break;
      }
    }
  }
  return worst;
}

/** The bound on a step-on's time from `x` onto `s`. */
const meetBound = (s, x) => JOIN_MIN_MS + (1000 * Math.max(Math.abs(s.from - x), Math.abs(s.to - x))) / JOIN_SPEED + 1;

function roamMeet() {
  const ease = EASE[WALK_EASING];
  let longest = 0;
  for (let c = 0; c < 3000; c++) {
    const L = walkingLayout();
    const s = walkSwing(`%${c}`, L.range.x, L.range.len, Math.floor(rand() * RUNGS));
    const x = startAt(L);
    const shift = rand() * s.period;
    const t0 = WALL();
    const { at, to } = meet(s, shift, x, t0, JOIN_SPEED);
    const where = `${JSON.stringify(s)} from ${fmt(x, 3)} shift ${fmt(shift, 3)}: at t0+${fmt(at - t0, 3)} to ${fmt(to, 3)}`;
    longest = Math.max(longest, at - t0);
    if (!(at >= t0 + JOIN_MIN_MS)) fail("meet", `${where} sooner than ${JOIN_MIN_MS} ms`);
    if (!(Math.abs(to - loopAt(s, at + shift, ease)) <= 0.01)) fail("meet", `${where} misses the loop (${fmt(loopAt(s, at + shift, ease), 3)})`);
    const reach = (JOIN_SPEED * (at - t0)) / 1000;
    if (!(Math.abs(to - x) <= reach + 0.05)) fail("meet", `${where} faster than ${JOIN_SPEED} px/s`);
    if (at > t0 + JOIN_MIN_MS + 1) {
      if (!(Math.abs(to - x) >= reach - 0.5)) fail("meet", `${where} slower than ${JOIN_SPEED} px/s`);
      for (let t = t0 + JOIN_MIN_MS; t <= at - 2; t += 4) {
        if (!(Math.abs(loopAt(s, t + shift, ease) - x) - (JOIN_SPEED * (t - t0)) / 1000 > -1.2)) {
          fail("meet", `${where} could have met at t0+${fmt(t - t0, 1)}`);
          break;
        }
      }
    }
    if (!(at - t0 <= meetBound(s, x))) fail("meet", `${where} later than ${fmt(meetBound(s, x), 1)} ms`);
    if (!inRange(to, L.range)) fail("meet", `${where} outside the range ${JSON.stringify(L.range)}`);
  }
  return longest;
}

/**
 * The step-on as Herdr plays it: phase read with a lag, the move a render later, the loop added after it.
 * A move rendered late (a stalled frame, the strip hidden in between) never goes faster than TRIP_SPEED:
 * past that it is planned again from where it stands, and that plan goes when rendered on time.
 */
function roamStep() {
  const ease = EASE[WALK_EASING];
  const DS = [0, 17, 34];
  const LAGS = [0, 16, 33, 66];
  const LATE = [100, 400, 2000];
  const worst = new Map(DS.flatMap((d) => LAGS.map((lag) => [`${d}/${lag}`, { pace: 0, jump: 0 }])));
  const replans = new Map(LATE.map((late) => [late, 0]));
  let cases = 0;
  for (let c = 0; c < 1500; c++) {
    const L = walkingLayout();
    const s = walkSwing(`%${c}`, L.range.x, L.range.len, Math.floor(rand() * RUNGS));
    const P = s.period;
    const x = startAt(L);
    const K = Math.floor(rand() * 1e9);
    const tDec = WALL();
    for (const d of DS) {
      const tri = Math.round(PHASE_W * loopAt({ from: 0, to: 1, period: P }, tDec + K - d, EASE.linear)) / PHASE_W;
      const shift = clockShift(tri, Math.floor((tDec + K) / (P / 2)) % 2, P, tDec);
      const t0 = tDec + STEP_LEAD;
      const ms = meet(s, shift, x, t0, JOIN_SPEED).at - t0;
      for (const e of [-40, 0, 40]) {
        const tGo = t0 + e;
        const target = stepTarget(s, shift, x, ms, tGo, TRIP_SPEED);
        const where = `${JSON.stringify(s)} from ${fmt(x, 3)} lag ${d} go ${e}: ${fmt(ms, 1)} ms to ${fmt(target, 3)}`;
        if (target === null) {
          fail("step", `${where}: on time, yet planned again`);
          continue;
        }
        if (!inRange(x, L.range) || !inRange(target, L.range)) fail("step", `${where} outside the range ${JSON.stringify(L.range)}`);
        const pace = (Math.abs(target - x) * 1000) / ms;
        if (!(pace <= TRIP_SPEED + 1e-9)) fail("step", `${where} at ${fmt(pace, 3)} px/s`);
        if (d === 0 && e === 0 && ms > JOIN_MIN_MS + 1 && !(Math.abs(pace - JOIN_SPEED) <= 0.5)) fail("step", `${where} at ${fmt(pace, 3)} px/s, not ${JOIN_SPEED}`);
        for (const lag of LAGS) {
          const jump = Math.abs(loopAt(s, tGo + ms + lag + K, ease) - target);
          const w = worst.get(`${d}/${lag}`);
          w.pace = Math.max(w.pace, pace);
          w.jump = Math.max(w.jump, jump);
          const bound = d === 0 && lag === 0 ? 0.5 : (42 * (lag + 2 * d)) / 1000 + 0.5;
          if (!(jump <= bound)) fail("step", `${where} swap lag ${lag}: jumps ${fmt(jump, 3)} px`);
        }
      }
      cases++;
      for (const late of LATE) {
        const tGo = t0 + 40 + late;
        const target = stepTarget(s, shift, x, ms, tGo, TRIP_SPEED);
        const where = `${JSON.stringify(s)} from ${fmt(x, 3)} lag ${d} go ${late} ms late: ${fmt(ms, 1)} ms`;
        if (target !== null) {
          const pace = (Math.abs(target - x) * 1000) / ms;
          if (!(pace <= TRIP_SPEED + 1e-9)) fail("late", `${where} to ${fmt(target, 3)} at ${fmt(pace, 3)} px/s`);
          const off = Math.abs(target - loopAt(s, tGo + ms + K, ease));
          if (!(off <= (42 * 2 * d) / 1000 + 0.5)) fail("late", `${where} to ${fmt(target, 3)}: ${fmt(off, 3)} px from where the loop will be`);
          continue;
        }
        replans.set(late, replans.get(late) + 1);
        const t1 = tGo + STEP_LEAD;
        const ms1 = meet(s, shift, x, t1, JOIN_SPEED).at - t1;
        if (stepTarget(s, shift, x, ms1, t1, TRIP_SPEED) === null) fail("late", `${where}: planned again (${fmt(ms1, 1)} ms), still too fast on time`);
      }
    }
  }
  // At 2 s late most loops have moved on: a bound that never bites is no bound.
  if (!(replans.get(LATE.at(-1)) > 0)) fail("late", `no go ${LATE.at(-1)} ms late was planned again`);
  return {
    rows: [...worst].map(([k, w]) => [...k.split("/"), fmt(w.pace), fmt(w.jump)]),
    late: LATE.map((late) => `${late} ms ${fmt((100 * replans.get(late)) / cases, 0)}%`).join(", "),
  };
}

function roamHome() {
  const ease = EASE[WALK_EASING];
  for (let c = 0; c < 1000; c++) {
    const L = walkingLayout();
    const s = walkSwing(`%${c}`, L.range.x, L.range.len, Math.floor(rand() * RUNGS));
    const i = Math.floor(rand() * L.n);
    const spot = ownSpot(`%${i}`, L.homes[i], L.slot, BOX_W);
    const K = Math.floor(rand() * 1e9);
    const t = WALL();
    const w = { stage: "walk", n: c, ...s, start: 0, target: 0, shift: K % s.period };
    const there = walkAt(w, t, spot);
    const where = `${JSON.stringify(w)} at ${t}`;
    if (!(Math.abs(there - loopAt(s, t + K, ease)) <= 1e-6)) fail("home", `${where}: ${there}, loop at ${loopAt(s, t + K, ease)}`);
    if (walkAt({ ...w, shift: null }, t, spot) !== spot) fail("home", `${where} with no shift: not at its own spot ${spot}`);
    if (!inRange(there, L.range) || !inRange(spot, L.range)) fail("home", `${where}: ${there} or spot ${spot} outside ${JSON.stringify(L.range)}`);
    const pace = (Math.abs(spot - there) * 1000) / tripMs(there, spot);
    if (!(pace <= TRIP_SPEED + 1e-9)) fail("home", `${where}: home from ${there} to ${spot} at ${fmt(pace, 3)} px/s`);
  }
  for (let c = 0; c < 1000; c++) {
    const start = rand() * 2400;
    const target = rand() * 2400;
    const ms = JOIN_MIN_MS + 2 * Math.floor(rand() * 45_000); // whole and even, so goAt + ms / 2 is exact
    const goAt = Math.floor(WALL());
    const w = { stage: "go", n: c, from: 0, to: 0, period: 3000, start, target, shift: null, ms, goAt };
    for (const [t, f] of [[goAt - 100, 0], [goAt, 0], [goAt + ms / 2, 0.5], [goAt + ms, 1], [goAt + ms + 100, 1]]) {
      const want = start + (target - start) * f;
      const got = walkAt(w, t, 0);
      if (!(Math.abs(got - want) <= 1e-6)) fail("home", `go ${JSON.stringify(w)} at goAt+${fmt(t - goAt, 1)}: ${got}, want ${want}`);
    }
    const { goAt: _, ...unset } = w;
    for (const rec of [unset, { ...w, stage: "measure" }, { ...w, stage: "set" }]) {
      if (walkAt(rec, goAt + ms / 2, 0) !== start) fail("home", `${rec.stage}${rec.goAt === undefined ? " without goAt" : ""}: ${walkAt(rec, goAt + ms / 2, 0)}, want ${start}`);
    }
  }
}

/** A strip change: one of the ways the roam range moves under a walker. */
function changeOf(L, kind) {
  const { W, N, k } = L;
  switch (kind) {
    case "line forms": return roamLayout(W, N, k + 1 + Math.floor(rand() * 3));
    case "line empties": return roamLayout(W, N, 0);
    case "chip": return roamLayout(W, L.chip ? L.fits : L.fits + 1 + Math.floor(rand() * 4), k);
    case "resize": return roamLayout(Math.max(60, W + (rand() < 0.5 ? -1 : 1) * (1 + Math.floor(rand() * 400))), N, k);
    default: return roamLayout(W, Math.max(1, N + (rand() < 0.5 ? -1 : 1)), k);
  }
}

function roamChange() {
  const KINDS = ["line forms", "line empties", "chip", "resize", "join/leave"];
  const tally = new Map(KINDS.map((kind) => [kind, { cases: 0, kept: 0, rejoins: 0, outside: 0 }]));
  for (let c = 0; c < 2000; c++) {
    const kind = KINDS[c % KINDS.length];
    const before = walkingLayout();
    const after = changeOf(before, kind);
    if (after.range.len < 4) continue;
    const id = `%${c}`;
    const rung = Math.floor(rand() * RUNGS);
    const s = walkSwing(id, before.range.x, before.range.len, rung);
    const s2 = walkSwing(id, after.range.x, after.range.len, rung);
    const tal = tally.get(kind);
    tal.cases++;
    const where = `${kind} ${JSON.stringify([before.W, before.N, before.k])} -> ${JSON.stringify([after.W, after.N, after.k])} ${id} rung ${rung}`;
    const same = s.from === s2.from && s.to === s2.to && s.period === s2.period;
    if (kind === "join/leave" && before.k === 0 && after.k === 0 && before.chip === after.chip && !same) fail("change", `${where}: walk changed ${JSON.stringify(s)} -> ${JSON.stringify(s2)}`);
    if (same) {
      tal.kept++;
      continue;
    }
    tal.rejoins++;
    const i = Math.floor(rand() * before.n);
    const spot = ownSpot(`%${i}`, before.homes[i], before.slot, BOX_W);
    const t0 = WALL();
    const there = walkAt({ stage: "walk", ...s, shift: rand() * s.period }, t0, spot);
    if (!inRange(there, before.range)) fail("change", `${where}: stopped at ${fmt(there, 3)} outside the old range ${JSON.stringify(before.range)}`);
    const { at, to } = meet(s2, rand() * s2.period, there, t0, JOIN_SPEED);
    const ms = at - t0;
    const pace = (Math.abs(to - there) * 1000) / ms;
    const how = `${where}: from ${fmt(there, 3)} meets ${JSON.stringify(s2)} at ${fmt(to, 3)} in ${fmt(ms, 1)} ms`;
    if (!inRange(to, after.range)) fail("change", `${how}, outside the new range ${JSON.stringify(after.range)}`);
    if (!(pace <= JOIN_SPEED + 0.05)) fail("change", `${how}, at ${fmt(pace, 3)} px/s`);
    if (!(ms <= meetBound(s2, there))) fail("change", `${how}, later than ${fmt(meetBound(s2, there), 1)} ms`);
    const out = Math.max(0, after.range.x - there, there - (after.range.x + after.range.len));
    if (out > 0) tal.outside = Math.max(tal.outside, (ms * out) / Math.abs(to - there));
  }
  return [...tally].map(([kind, t]) => [kind, t.cases, t.kept, t.rejoins, fmt(t.outside, 0)]);
}

function roam() {
  roamRanges();
  const miss = roamPhase();
  const longest = roamMeet();
  const step = roamStep();
  table(`roam: step-on (px/s, px) by phase lag and swap lag (meet within ${fmt(longest / 1000, 1)} s; phase prediction off by ${fmt(miss, 2)} px at most; a go rendered late planned again: ${step.late})`, ["lag", "swap", "pace", "jump"], step.rows);
  roamHome();
  table("roam: re-join after a range change (worst ms outside the new range)", ["change", "cases", "kept", "re-joins", "outside"], roamChange());
}

// Hops ----------------------------------------------------------------------

const STATUSES = ["working", "done", "blocked", "idle"];

function hopStrips() {
  const strips = [];
  for (let t = 0; t < 3000; t++) {
    const n = 1 + (t % 10);
    strips.push(Array.from({ length: n }, (_, i) => ({ id: `%${t}-${i}`, status: STATUSES[Math.floor(rand() * 4)] })));
  }
  const fixed = (n, status) => Array.from({ length: n }, (_, i) => ({ id: `%f${n}${status(0)}-${i}`, status: status(i) }));
  strips.push(fixed(20, (i) => (i % 2 ? "done" : "blocked")));
  strips.push(fixed(40, (i) => (i % 2 ? "done" : "blocked")));
  strips.push(fixed(40, () => "blocked"));
  return strips;
}

/** The cyclic gaps (slots) between sorted `slots`, read from the rotation that sorts first. */
function gapRhythm(slots) {
  const s = [...slots].sort((a, b) => a - b);
  const gaps = s.map((x, i) => (s[(i + 1) % s.length] - x + CYCLE_SLOTS) % CYCLE_SLOTS || CYCLE_SLOTS);
  let best = null;
  for (let i = 0; i < gaps.length; i++) {
    const r = [...gaps.slice(i), ...gaps.slice(0, i)].join(",");
    if (best === null || r < best) best = r;
  }
  return best;
}

function hopStrip(strip, t, perMinute) {
  const s = hopSlots(strip);
  const where = `strip ${t} (${strip.length})`;
  const events = new Map(strip.map((c) => [c.id, s.get(c.id) ?? []]));
  const hoppers = strip.filter((c) => c.status !== "idle");

  for (const c of strip) {
    const ev = events.get(c.id);
    if (c.status === "idle") {
      if (ev.length) fail("idle", `${where} ${c.id} has ${ev.length} events`);
      continue;
    }
    const want = c.status === "working" ? "skip" : "hop";
    for (const e of ev) {
      if (!Number.isInteger(e.slot) || e.slot < 0 || e.slot >= CYCLE_SLOTS || e.slot % ROUND_SLOTS === ROUND_SLOTS - 1) {
        fail("slots", `${where} ${c.id} slot ${e.slot}`);
      }
      if (e.arc !== want) fail("slots", `${where} ${c.id} (${c.status}) arc ${e.arc}`);
    }
    perMinute?.[c.status].push(ev.length);
  }

  if (hoppers.length <= 40) {
    let fewestBlocked = Infinity;
    let mostDone = -Infinity;
    for (const c of hoppers) {
      const slots = events.get(c.id).map((e) => e.slot).sort((a, b) => a - b);
      if (slots.length === 0) {
        fail("minute", `${where} ${c.id} (${c.status}) never hops`);
      } else {
        const gap = Math.max(...slots.map((x, i) => (slots[(i + 1) % slots.length] - x + CYCLE_SLOTS) % CYCLE_SLOTS || CYCLE_SLOTS));
        if (gap > CYCLE_SLOTS) fail("minute", `${where} ${c.id} waits ${gap} slots`);
      }
      if (c.status === "blocked") fewestBlocked = Math.min(fewestBlocked, slots.length);
      if (c.status === "done") mostDone = Math.max(mostDone, slots.length);
    }
    if (fewestBlocked !== Infinity && mostDone !== -Infinity && !(fewestBlocked > mostDone)) {
      fail("rate", `${where} needs you ${fewestBlocked} a minute, done ${mostDone}`);
    }
  }

  // Who is up at each frame of the cycle: at most one, and never one right after another.
  const owner = new Array(CYCLE_FRAMES).fill(null);
  for (const c of hoppers) {
    const ev = events.get(c.id);
    if (!ev.length) continue;
    for (let f = 0; f < CYCLE_FRAMES; f++) {
      if (lift(ev, f) <= 0) continue;
      if (owner[f] !== null) fail("together", `${where} ${owner[f]} and ${c.id} up at frame ${f}`);
      else owner[f] = c.id;
    }
  }
  for (let f = 0; f < CYCLE_FRAMES; f++) {
    const next = owner[(f + 1) % CYCLE_FRAMES];
    if (owner[f] !== null && next !== null && next !== owner[f]) fail("together", `${where} ${owner[f]} then ${next} at frame ${f}`);
  }

  if (strip.length <= 10) {
    const seen = new Map();
    for (const c of hoppers) {
      const ev = events.get(c.id);
      if (c.status !== "working" || ev.length < 2) continue;
      const r = gapRhythm(ev.map((e) => e.slot));
      if (seen.has(r)) fail("rhythm", `${where} ${seen.get(r)} and ${c.id} skip alike (${r})`);
      else seen.set(r, c.id);
    }
  }

  if (t < 50) {
    for (const c of strip) {
      const ev = events.get(c.id);
      const frames = airFrames(ev);
      if (frames.length !== CYCLE_FRAMES) fail("frames", `${where} ${c.id} has ${frames.length} frames`);
      else if (frames.some((text, f) => text !== AIR_TEXT[lift(ev, f)])) fail("frames", `${where} ${c.id} frame text off its lift`);
    }
  }
}

function hopShapes() {
  for (let a = 0; a <= AIR_LINES; a++) {
    const lines = AIR_TEXT[a].split("\n");
    if (lines.length !== AIR_LINES + 1 - a) fail("frames", `AIR_TEXT[${a}] has ${lines.length} lines`);
    if (lines.some((l) => l === "")) fail("frames", `AIR_TEXT[${a}] has an empty line`);
  }
  if (Math.max(...ARC.hop) !== AIR_LINES) fail("frames", `hop peaks at ${Math.max(...ARC.hop)} lines`);
  if (!(Math.max(...ARC.skip) < AIR_LINES)) fail("frames", `skip peaks at ${Math.max(...ARC.skip)} lines`);
  for (const [name, arc] of Object.entries(ARC)) {
    if (ARC_START < 2 || ARC_START + arc.length > SLOT_FRAMES - 2) fail("frames", `${name} arc leaves under 2 ground frames in its slot`);
  }
}

function hops() {
  hopShapes();
  const strips = hopStrips();
  const byN = Array.from({ length: 11 }, () => ({ working: [], done: [], blocked: [], idle: [] }));
  strips.forEach((strip, t) => hopStrip(strip, t, t < 3000 ? byN[strip.length] : null));
  const range = (xs) => (xs.length ? `${Math.min(...xs)}-${Math.max(...xs)}` : "-");
  const rows = [];
  for (let n = 1; n <= 10; n++) rows.push([n, range(byN[n].blocked), range(byN[n].done), range(byN[n].working)]);
  table("hops: per minute, by creatures on the strip (min-max over 300 strips each)", ["n", "needs you", "done", "working"], rows);
}

// Greetings and cheers --------------------------------------------------------

function cheerUnits() {
  const slots = Array.from({ length: ROUNDS }, (_, r) => cheerSlot(r));
  const open = new Set(Array.from({ length: CYCLE_SLOTS - ROUNDS }, (_, m) => openSlot(m)));
  if (new Set(slots).size !== ROUNDS) fail("slots", `cheer slots not distinct: ${slots}`);
  for (const s of slots) {
    if (!Number.isInteger(s) || s < 0 || s >= CYCLE_SLOTS) fail("slots", `cheer slot ${s} out of range`);
    if (open.has(s)) fail("slots", `cheer slot ${s} is also an open slot`);
  }

  for (let t = 0; t < 500; t++) {
    const n = 1 + (t % 10);
    const strip = Array.from({ length: n }, (_, i) => ({ id: `n${t}-${i}`, status: STATUSES[Math.floor(rand() * 4)] }));
    for (let i = 0; i < n; i++) {
      const want = [strip[i - 1], strip[i + 1]].filter((c) => c && c.status !== "idle").map((c) => c.id);
      const got = neighbours(strip, i);
      if (got.length > 2 || got.join(" ") !== want.join(" ")) fail("neighbours", `strip ${t} at ${i}: ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
    }
  }

  const old = [{ id: "a", arc: "hop", at: 0, from: null, round: null }];
  const changed = beat(old, 0, CHEER_TTL);
  if (!changed || old.length !== 0) fail("ttl", `a cheer ${CHEER_TTL} ms old: changed ${changed}, left ${old.length}`);

  // A placed one-off stays until its round has passed, however long it waited.
  const placed = [{ id: "a", arc: "hop", at: 0, from: 0, round: 1 }];
  beat(placed, 1, CHEER_TTL + 1000);
  if (placed.length !== 1) fail("ttl", `a one-off in the current round, ${CHEER_TTL + 1000} ms old, was dropped`);

  // None is placed in a round it could not take off in before CHEER_TTL; those wait on.
  const many = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, arc: "skip", at: 0, from: null, round: null }));
  beat(many, 0, 0);
  const far = many.filter((c) => c.round !== null && c.round * ROUND_MS + TAKE_OFF > CHEER_TTL);
  if (far.length > 0 || many.length !== 12) fail("ttl", `12 at once: ${far.length} placed too far, ${12 - many.length} dropped at once`);

  // A render drops a waiting one-off after CHEER_TTL, a placed one only with its creature asleep or gone.
  const strip = [{ id: "a", status: "done" }, { id: "b", status: "idle" }];
  const kept = { id: "a", arc: "hop", at: 0, from: 0, round: 1 };
  const queue = [kept, { id: "a", arc: "hop", at: 0, from: null, round: null }, { id: "b", arc: "hop", at: 0, from: 0, round: 2 }, { id: "z", arc: "hop", at: 0, from: 0, round: 3 }];
  queueCheers(queue, strip, new Set(), new Set(), new Set(), CHEER_TTL, true);
  if (queue.length !== 1 || queue[0] !== kept) fail("ttl", `a render at ${CHEER_TTL} ms kept ${JSON.stringify(queue)}`);

  // A placed one-off has surely played by CHEER_TTL + ROUND_MS: dropped then, even when no report
  // showed its round pass (reports stopped), so it never plays a cycle late or twice.
  const stale = [{ id: "a", arc: "hop", at: 0, from: 0, round: 1 }];
  beat(stale, 1, CHEER_TTL + ROUND_MS);
  if (stale.length !== 0) fail("ttl", `a placed one-off ${CHEER_TTL + ROUND_MS} ms old was kept by a report`);
  const staleRender = [{ id: "a", arc: "hop", at: 0, from: 0, round: 1 }];
  queueCheers(staleRender, [{ id: "a", status: "done" }], new Set(), new Set(), new Set(), CHEER_TTL + ROUND_MS, true);
  if (staleRender.length !== 0) fail("ttl", `a placed one-off ${CHEER_TTL + ROUND_MS} ms old was kept by a render`);

  // A finisher that went idle keeps its own jump; any other one-off of a sleeping creature is dropped.
  const own = { id: "a", arc: "hop", at: 0, from: 0, round: 1, finish: true };
  const asleep = [own, { id: "a", arc: "hop", at: 0, from: 0, round: 2 }];
  queueCheers(asleep, [{ id: "a", status: "idle" }], new Set(), new Set(), new Set(), 1000, true);
  if (asleep.length !== 1 || asleep[0] !== own) fail("finish", `an idle finisher's render kept ${JSON.stringify(asleep)}`);

  // A finisher's own jump comes first, then its awake neighbours' skips; nothing while not live.
  const party = [{ id: "x", status: "done" }, { id: "a", status: "done" }, { id: "y", status: "working" }];
  const fin = [];
  const added = queueCheers(fin, party, new Set(), new Set(["a"]), new Set(["a"]), 1000, true);
  const got = fin.map((c) => `${c.id}:${c.arc}${c.finish ? ":finish" : ""}`).join(" ");
  if (!added || got !== "a:hop:finish x:skip y:skip") fail("finish", `a done finisher queued ${got}`);
  if (fin[0]?.round !== null || fin[0]?.at !== 1000) fail("finish", `a finisher's own jump queued as ${JSON.stringify(fin[0])}`);
  const quiet = [];
  if (queueCheers(quiet, party, new Set(), new Set(["a"]), new Set(["a"]), 1000, false) || quiet.length) fail("finish", `not live queued ${JSON.stringify(quiet)}`);

  // finishesIn: the finish jumps placed in that round and not yet sparked.
  const pick = { id: "a", arc: "hop", at: 0, from: 0, round: 3, finish: true };
  const mixed = [
    pick,
    { id: "b", arc: "hop", at: 0, from: 0, round: 3, finish: true, sparked: true },
    { id: "c", arc: "hop", at: 0, from: 0, round: 3 },
    { id: "d", arc: "hop", at: 0, from: 0, round: 4, finish: true },
    { id: "e", arc: "hop", at: 0, from: null, round: null, finish: true },
  ];
  const found = finishesIn(mixed, 3);
  if (found.length !== 1 || found[0] !== pick) fail("finish", `finishesIn round 3: ${JSON.stringify(found)}`);
  if (mixed.some((c) => c.sparked && c !== mixed[1])) fail("finish", `finishesIn marked entries`);
}

const PROBE_MS = 16;  // a new round probe's first report, after the render that adds it
const CHURN_MS = 700; // other agents' updates re-render the strip this often

/**
 * Greetings and cheers on one strip, played on the model's clock the way
 * `main.js` runs them. Each render calls `queueCheers` and shows the placed
 * one-offs from then on: a render at each event (events at one time share a
 * render), `lat` ms after each report that changes them, and every CHURN_MS
 * for other agents' updates. A render that asks for a new round probe gets a
 * report PROBE_MS later; while any are pending, the probe reports at each
 * round. `events`: [{ at, k, arc }], k the strip index of the creature that
 * arrived ("hop"), turned done ("skip") or finished ("finish": its status set
 * beforehand, done or idle; neighbours cheer only when done). Each one-off
 * must play once, never with another creature in the air, never cut short,
 * and end within 10 s of its event plus ROUND_MS for each one-off of an
 * earlier event not yet started then and for each of its own past two; one
 * may only be dropped where that allows about 30 s.
 */
function cheerRun(strip, events, lat, where, tally) {
  const periodic = hopSlots(strip);
  const order = [...events].sort((a, b) => a.at - b.at || a.k - b.k);
  const t0 = order[0].at;
  const cheers = [];
  const meta = new Map(); // one-off -> { e, start, gone }
  const states = [{ t: -Infinity, offs: [] }];
  const renders = [...new Set(order.map((e) => e.at))].map((t) => ({ t, event: true }));
  let probeAt = null;
  let churn = t0 + CHURN_MS / 2;
  const note = (now) => {
    for (const [c, m] of meta) if (m.gone === undefined && !cheers.includes(c)) m.gone = now;
  };
  const render = (now, event) => {
    const here = event ? order.filter((e) => e.at === now) : [];
    const arrived = new Set(here.filter((e) => e.arc === "hop").map((e) => strip[e.k].id));
    const finished = new Set(here.filter((e) => e.arc === "finish").map((e) => strip[e.k].id));
    const turns = (e) => e.arc === "skip" || (e.arc === "finish" && strip[e.k].status === "done");
    const turned = new Set(here.filter(turns).map((e) => strip[e.k].id));
    if (queueCheers(cheers, strip, arrived, turned, finished, now, true)) probeAt = now + PROBE_MS;
    const fresh = cheers.filter((c) => !meta.has(c));
    for (const e of here) {
      if (e.arc === "finish") meta.set(fresh.shift(), { e });
      if (e.arc !== "finish" || turns(e)) neighbours(strip, e.k).forEach(() => meta.set(fresh.shift(), { e }));
    }
    note(now);
    states.push({ t: now, offs: cheers.filter((c) => c.round !== null).map((c) => ({ c, id: c.id, slot: cheerSlot(c.round), arc: c.arc })) });
  };
  const report = (now) => {
    if (beat(cheers, Math.floor(now / ROUND_MS) % ROUNDS, now)) renders.push({ t: now + lat, event: false });
    note(now);
  };
  for (let now = t0; now < t0 + 120_000; ) {
    renders.sort((a, b) => a.t - b.t);
    const pending = cheers.length > 0;
    const next = Math.min(
      renders[0]?.t ?? Infinity,
      probeAt ?? Infinity,
      pending ? (Math.floor(now / ROUND_MS) + 1) * ROUND_MS : Infinity,
      pending ? churn : Infinity,
    );
    if (next === Infinity) break;
    now = next;
    if (renders[0]?.t === now) render(now, renders.shift().event);
    else if (probeAt === now) {
      probeAt = null;
      report(now);
    } else if (now % ROUND_MS === 0) report(now);
    else {
      churn += CHURN_MS;
      render(now, false);
    }
    while (churn <= now) churn += CHURN_MS;
  }
  if (cheers.length > 0) fail("stuck", `${where}: ${cheers.length} cheers left`);

  const end = states[states.length - 1].t + 10_000;
  const flying = new Map(); // one-off -> ms its arc ends
  let s = 0;
  for (let ms = Math.floor((t0 - 1000) / FRAME_MS) * FRAME_MS; ms <= end; ms += FRAME_MS) {
    while (s + 1 < states.length && states[s + 1].t <= ms) s++;
    const offs = states[s].offs;
    for (const [c, until] of flying) {
      if (ms >= until) flying.delete(c);
      else if (!offs.some((o) => o.c === c)) {
        fail("cut", `${where}: ${c.id} cut short at ${ms - c.at} ms`);
        flying.delete(c);
      }
    }
    const f = Math.floor(ms / FRAME_MS) % CYCLE_FRAMES;
    const slot = Math.floor(f / SLOT_FRAMES);
    let up = null;
    for (const c of strip) {
      const own = offs.filter((o) => o.id === c.id);
      if (lift([...(periodic.get(c.id) ?? []), ...own], f) > 0) {
        if (up !== null) fail("together", `${where}: ${up} and ${c.id} up at ${ms}`);
        up = c.id;
      }
      if (f % SLOT_FRAMES !== ARC_START) continue;
      const off = own.find((o) => o.slot === slot);
      if (!off) continue;
      const m = meta.get(off.c);
      if (m.start !== undefined) fail("once", `${where}: ${off.id} played again ${ms - m.start} ms later`);
      else m.start = ms;
      flying.set(off.c, ms + ARC[off.arc].length * FRAME_MS);
    }
  }

  // Each event's limit: 10 s, plus a round for each earlier event's one-off still waiting then,
  // and one for each of its own one-offs past two (a finisher's own jump and two neighbours).
  for (const e of order) {
    let earlier = 0;
    let own = 0;
    for (const m of meta.values()) {
      if (m.e === e) own++;
      if (order.indexOf(m.e) < order.indexOf(e) && !(m.start < e.at) && !(m.gone <= e.at)) earlier++;
    }
    e.earlier = earlier;
    e.limit = e.at + 10_000 + ROUND_MS * (earlier + Math.max(0, own - 2));
  }
  // An event with no earlier one-off still waiting gets its first one-off in the round after the one it saw.
  for (const e of order) {
    if (e.earlier !== 0) continue;
    const first = Math.min(...[...meta.values()].filter((m) => m.e === e && m.start !== undefined).map((m) => m.start));
    const round = Math.floor((e.at + PROBE_MS) / ROUND_MS) + 1;
    if (first !== Infinity && Math.floor(first / ROUND_MS) > round) fail("prompt", `${where}: first one-off ${first - e.at} ms after its event, in round +${Math.floor(first / ROUND_MS) - round + 1}`);
  }
  for (const [c, m] of meta) {
    tally.offs++;
    if (m.start === undefined) {
      tally.dropped++;
      if (m.e.limit < c.at + CHEER_TTL - ROUND_MS) fail("once", `${where}: ${c.id} never played, owed by ${m.e.limit - m.e.at} ms`);
      continue;
    }
    const done = m.start + ARC[c.arc].length * FRAME_MS;
    if (done > m.e.limit) fail("late", `${where}: ${c.id} ends ${done - m.e.at} ms after its event, limit ${m.e.limit - m.e.at} ms`);
    if (m.start - c.at > CHEER_TTL) fail("late", `${where}: ${c.id} starts after waiting ${m.start - c.at} ms`);
    tally.worst = Math.max(tally.worst, done - m.e.at);
    tally.slack = Math.min(tally.slack, m.e.limit - done);
  }
}

/** A strip of `n` creatures whose statuses come from `pick`; the indices with an awake neighbour. */
function cheerStrip(name, n, pick) {
  for (;;) {
    const strip = Array.from({ length: n }, (_, i) => ({ id: `%${name}-${i}`, status: pick() }));
    const ks = strip.map((_, k) => k).filter((k) => neighbours(strip, k).length > 0);
    if (ks.length >= 2) return { strip, ks };
  }
}

function cheers() {
  cheerUnits();
  const any = () => STATUSES[Math.floor(rand() * 4)];
  const awake = () => STATUSES[Math.floor(rand() * 3)];
  const arc = () => (rand() < 0.5 ? "hop" : "skip");
  const when = () => 1_000_000 + Math.floor(rand() * 600_000);
  const rows = [];
  const run = (kind, count, trial) => {
    const tally = { offs: 0, dropped: 0, worst: 0, slack: Infinity };
    for (let t = 0; t < count; t++) trial(t, tally);
    rows.push([kind, count, tally.offs, tally.dropped, fmt(tally.worst / 1000), fmt(tally.slack / 1000)]);
  };
  run("single", 1000, (t, tally) => {
    const { strip, ks } = cheerStrip(`c${t}`, 2 + (t % 7), any);
    cheerRun(strip, [{ at: when(), k: ks[Math.floor(rand() * ks.length)], arc: arc() }], t % 2 ? 250 : 30, `single ${t}`, tally);
  });
  run("pair", 1000, (t, tally) => {
    const gap = 500 * (t % 25);
    const { strip, ks } = cheerStrip(`p${t}`, 3 + (t % 6), any);
    const k1 = ks[Math.floor(rand() * ks.length)];
    const rest = gap === 0 ? ks.filter((k) => k !== k1) : ks;
    const t0 = when();
    const events = [{ at: t0, k: k1, arc: arc() }, { at: t0 + gap, k: rest[Math.floor(rand() * rest.length)], arc: arc() }];
    cheerRun(strip, events, t % 2 ? 250 : 30, `pair ${t} (gap ${gap})`, tally);
  });
  run("crowd", 200, (t, tally) => {
    const { strip, ks } = cheerStrip(`w${t}`, 12, awake);
    const pool = [...ks];
    const picks = Array.from({ length: 3 + (t % 4) }, () => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    const t0 = when();
    const step = t % 2 ? 1000 : 0;
    cheerRun(strip, picks.map((k, i) => ({ at: t0 + i * step, k, arc: arc() })), t % 4 < 2 ? 250 : 30, `crowd ${t}`, tally);
  });
  run("finish", 1000, (t, tally) => {
    const { strip, ks } = cheerStrip(`f${t}`, 2 + (t % 7), any);
    const k = ks[Math.floor(rand() * ks.length)];
    strip[k].status = t % 2 ? "done" : "idle";
    const t0 = when();
    const events = [{ at: t0, k, arc: "finish" }];
    const others = strip.map((_, i) => i).filter((i) => i !== k && neighbours(strip, i).length > 0);
    if (t % 3 === 0 && others.length) events.push({ at: t0 + 500 * (t % 13), k: others[Math.floor(rand() * others.length)], arc: arc() });
    cheerRun(strip, events, t % 2 ? 250 : 30, `finish ${t} (${strip[k].status})`, tally);
  });
  table("cheers: one-offs by run (worst end after its event, least slack to its limit; s)", ["runs", "trials", "one-offs", "dropped", "worst", "slack"], rows);
}

// Reactions -------------------------------------------------------------------

function reactions() {
  const same = (set, want) => [...set].sort().join(" ") === [...want].sort().join(" ");
  const prev = new Map([
    ["w1", "working"],
    ["w2", "working"],
    ["w3", "working"],
    ["b", "blocked"],
    ["i", "idle"],
    ["d", "done"],
    ["m", "working"],
  ]);
  const list = [
    { address: "n", status: "working", onScreen: false },
    { address: "w1", status: "done", onScreen: false },  // finished, cheered
    { address: "w2", status: "idle", onScreen: true },   // finished with its tab shown: own jump only
    { address: "w3", status: "idle", onScreen: false },  // stopped unseen: nothing
    { address: "b", status: "done", onScreen: false },   // cheered, not a finish
    { address: "i", status: "done", onScreen: false },   // cheered, not a finish
    { address: "d", status: "idle", onScreen: true },    // nothing
  ];
  const { arrived, turned, finished, gone } = statusChanges(prev, list);
  if (!same(arrived, ["n"])) fail("reactions", `arrived ${[...arrived]}`);
  if (!same(turned, ["w1", "b", "i"])) fail("reactions", `turned ${[...turned]}`);
  if (!same(finished, ["w1", "w2"])) fail("reactions", `finished ${[...finished]}`);
  if (!(gone instanceof Map) || gone.size !== 1 || gone.get("m") !== "working") fail("reactions", `gone ${JSON.stringify([...(gone ?? [])])}`);
  const want = [["n", "working"], ["w1", "done"], ["w2", "idle"], ["w3", "idle"], ["b", "done"], ["i", "done"], ["d", "idle"]];
  if (prev.size !== want.length || want.some(([a, s]) => prev.get(a) !== s)) fail("reactions", `prev after ${JSON.stringify([...prev])}`);
  const again = statusChanges(prev, list);
  if (again.arrived.size || again.turned.size || again.finished.size || again.gone.size) fail("reactions", `an unchanged list reported changes`);

  const born = 1_000_000;
  const ok = { measured: true, drawn: true, wasReady: true, placed: 2, now: born + SETTLE_MS, born };
  if (!stripLive(ok)) fail("reactions", `stripLive false for ${JSON.stringify(ok)}`);
  for (const off of [{ measured: false }, { drawn: false }, { wasReady: false }, { placed: 0 }, { now: born + SETTLE_MS - 1 }]) {
    if (stripLive({ ...ok, ...off })) fail("reactions", `stripLive true with ${JSON.stringify(off)}`);
  }

  // Not on start, walk-in: always on a live strip; on an empty settled strip only for an agent new since the strip started.
  for (const since of [null, born - 1, born, born + 10]) {
    if (walksIn(ok, since) !== true) fail("reactions", `walksIn false on a live strip, since ${since}`);
  }
  for (const off of [{ wasReady: false }, { now: born + SETTLE_MS - 1 }, { drawn: false }]) {
    for (const s of [{ ...ok, ...off }, { ...ok, placed: 0, ...off }]) {
      if (walksIn(s, born) !== false) fail("reactions", `walksIn true with ${JSON.stringify(s)}`);
    }
  }
  const empty = { ...ok, placed: 0 };
  for (const [since, w] of [[born, true], [born + 10, true], [born - 1, false], [null, false]]) {
    if (walksIn(empty, since) !== w) fail("reactions", `walksIn on an empty settled strip, since ${since}: ${walksIn(empty, since)}`);
  }

  // The nearer edge; a middle exactly at the strip's middle goes right.
  for (const [left, edge] of [[100, -54], [800, 1000], [473, 1000], [472, -54]]) {
    if (nearerEdge(left, 54, 1000) !== edge) fail("reactions", `nearerEdge(${left}, 54, 1000) = ${nearerEdge(left, 54, 1000)}, want ${edge}`);
  }

  needs();
  longWaits();
  bubbles();
  focus();
  trips();
  room();
}

/**
 * While anyone waits in line, the others make room: every home slot starts after the line (`k` places
 * 60 px apart), shared by the `n` creatures on screen, and never narrower than a creature's box (54).
 */
function room() {
  const want = (usable, n, k, start, slot) => {
    const got = homeSlots(usable, n, k, 54);
    if (got?.start !== start || Math.abs(got?.slot - slot) > 1e-9) fail("room", `homeSlots(${usable}, ${n}, ${k}) = ${JSON.stringify(got)}, want ${JSON.stringify({ start, slot })}`);
  };
  // No line: today's layout.
  want(600, 4, 0, 0, 150);
  want(556, 7, 0, 0, 556 / 7);
  // Two in line: homes start after them, each slot narrower.
  want(600, 4, 2, 120, 120);
  // A long line: homes keep at least a box each, and the line runs under them.
  want(600, 5, 8, 330, 54);
  want(600, 10, 3, 60, 54);
  // One creature: after the line while it fits, else one box from the right end.
  want(600, 1, 0, 0, 600);
  want(600, 1, 3, 180, 420);
  want(600, 1, 12, 546, 54);
  want(40, 1, 1, 0, 40);
}

/**
 * The user's focus is Herdr's focused(), not AgentInfo.focused: that one is true for each tab's own
 * focused pane, shown or not. Only the focused terminal is looked at, never focused().agent.
 * A finish to idle needs only its tab on screen: Herdr turns done into idle once the tab is shown.
 */
function focus() {
  const ag = (address, status, focused, tab = "t2") => ({ address, status, since: 50, focused, tab });
  const lookedAt = (list) => list.filter((a) => a.focused).map((a) => a.address).join(" ");
  const f = { space: "s", tab: "t1", pane: "p1", terminal: "here", shown: null, agent: null, cwd: null, selection: null };

  // Its tab's focused pane, tab not shown: not looked at, and working -> idle is no finish.
  let m = new Map();
  trackNeeds(m, withFocus([ag("away", "blocked", true)], f), 100);
  if (m.get("away")?.seen !== false) fail("reactions", `its tab's focused pane counted as looked at: ${JSON.stringify(m.get("away") ?? null)}`);
  let prev = new Map([["away", "working"], ["here", "working"]]);
  let { finished } = statusChanges(prev, withFocus([ag("away", "idle", true), ag("here", "idle", true, "t1")], f));
  if ([...finished].join(" ") !== "here") fail("reactions", `finished with raw focus: ${[...finished]}, want here`);

  // Another pane in the shown tab: not looked at, but working -> idle is a finish (its tab is on screen).
  m = new Map();
  trackNeeds(m, withFocus([ag("side", "blocked", false, "t1")], f), 100);
  if (m.get("side")?.seen !== false) fail("reactions", `a pane beside the focused one counted as looked at: ${JSON.stringify(m.get("side") ?? null)}`);
  prev = new Map([["side", "working"], ["away", "working"]]);
  ({ finished } = statusChanges(prev, withFocus([ag("side", "idle", false, "t1"), ag("away", "idle", true)], f)));
  if ([...finished].join(" ") !== "side") fail("reactions", `finished with its tab shown: ${[...finished]}, want side`);

  // The focused terminal is looked at, whatever its raw field says.
  m = new Map();
  trackNeeds(m, withFocus([ag("here", "blocked", false), ag("away", "blocked", true)], f), 100);
  if (m.get("here")?.seen !== true || m.get("away")?.seen !== false) fail("reactions", `focused terminal: ${JSON.stringify([...m])}`);

  // In a shell tab, focused().agent names the first agent in the list: it is not looked at, and
  // still comes back when its wait turns long.
  const shell = { ...f, terminal: "fish", agent: "first" };
  const inShell = withFocus([ag("first", "blocked", false), ag("away", "blocked", true)], shell);
  if (lookedAt(inShell) !== "") fail("reactions", `looked at from a shell tab: ${lookedAt(inShell)}`);
  m = new Map();
  trackNeeds(m, withFocus([ag("first", "blocked", false)], { ...f, terminal: "first", agent: "first" }), 100);
  if (m.get("first")?.seen !== true) fail("reactions", `in its pane, named twice: ${JSON.stringify(m.get("first") ?? null)}`);
  for (const now of [200, 50 + LONG_WAIT_MS]) trackNeeds(m, withFocus([ag("first", "blocked", false)], shell), now);
  if (m.get("first")?.seen !== false) fail("reactions", `a long wait seen from a shell tab did not come back: ${JSON.stringify(m.get("first") ?? null)}`);

  // A layout's terminal block, or a terminal in a window, with the keyboard: only that one is looked at.
  const block = { ...f, pane: null, terminal: "blockterm", agent: "first" };
  const viaBlock = withFocus([ag("first", "blocked", false), ag("blockterm", "blocked", false), ag("away", "blocked", true)], block);
  if (lookedAt(viaBlock) !== "blockterm") fail("reactions", `focused terminal block: ${lookedAt(viaBlock)}`);

  // No focus at all (no window, a check): nobody is looked at.
  const none = withFocus([ag("a", "blocked", true), ag("b", "working", true)], null);
  if (lookedAt(none) !== "") fail("reactions", `focused() null: ${lookedAt(none)}`);
  prev = new Map([["b", "working"]]);
  ({ finished } = statusChanges(prev, withFocus([ag("b", "idle", true, "t1")], null)));
  if (finished.size) fail("reactions", `focused() null made a finish: ${[...finished]}`);

  // The list Herdr gave is left as it was.
  const raw = [ag("away", "blocked", true)];
  withFocus(raw, f);
  if (raw[0].focused !== true) fail("reactions", `withFocus changed Herdr's list`);
}

/** Who needs you, whether you have looked, the blink and the line-up. */
function needs() {
  const ag = (address, status, since, focused = false) => ({ address, status, since, focused });
  const entry = (m, a) => JSON.stringify(m.get(a) ?? null);

  // Looked at by focus, on a later render.
  let m = new Map();
  trackNeeds(m, [ag("a", "blocked", 50)], 100);
  if (m.get("a")?.at !== 50 || m.get("a").seen !== false) fail("reactions", `blocked unfocused: ${entry(m, "a")}`);
  trackNeeds(m, [ag("a", "blocked", 50, true)], 200);
  if (m.get("a")?.seen !== true) fail("reactions", `focused later: ${entry(m, "a")}`);

  // Focused at start: the first render ever sees it focused.
  m = new Map();
  trackNeeds(m, [ag("a", "blocked", 50, true)], 100);
  if (m.get("a")?.seen !== true) fail("reactions", `focused at start: ${entry(m, "a")}`);

  // Focused as it starts needing you counts; an earlier focus does not.
  m = new Map();
  trackNeeds(m, [ag("a", "working", 10, true)], 100);
  trackNeeds(m, [ag("a", "blocked", 50, true)], 200);
  if (m.get("a")?.seen !== true) fail("reactions", `focused as it turns blocked: ${entry(m, "a")}`);
  m = new Map();
  trackNeeds(m, [ag("a", "working", 10, true)], 100);
  trackNeeds(m, [ag("a", "blocked", 50, false)], 200);
  if (m.get("a")?.seen !== false) fail("reactions", `focused only before it turned blocked: ${entry(m, "a")}`);

  // A click.
  m = new Map();
  trackNeeds(m, [ag("a", "blocked", 50), ag("w", "working", 10)], 100);
  if (lookAt(m, "a", 100) !== true || m.get("a")?.seen !== true) fail("reactions", `click on unseen: ${entry(m, "a")}`);
  if (lookAt(m, "a", 100) !== false) fail("reactions", `click on seen changed something`);
  if (lookAt(m, "w", 100) !== false || m.has("w")) fail("reactions", `click on a working agent: ${entry(m, "w")}`);

  // Needing you again starts unseen; the spell's order key is frozen.
  m = new Map();
  trackNeeds(m, [ag("a", "blocked", 50, true)], 100);
  trackNeeds(m, [ag("a", "working", 60)], 200);
  if (m.has("a")) fail("reactions", `entry kept after it stopped needing you: ${entry(m, "a")}`);
  trackNeeds(m, [ag("a", "blocked", 70)], 300);
  if (m.get("a")?.at !== 70 || m.get("a").seen !== false) fail("reactions", `needing you again: ${entry(m, "a")}`);
  trackNeeds(m, [ag("a", "blocked", 80)], 400);
  if (m.get("a")?.at !== 70) fail("reactions", `since changed inside a spell moved at: ${entry(m, "a")}`);
  m = new Map();
  trackNeeds(m, [ag("a", "blocked", null)], 500);
  if (m.get("a")?.at !== 500) fail("reactions", `since null: ${entry(m, "a")}`);
  trackNeeds(m, [], 600);
  if (m.has("a")) fail("reactions", `a gone agent's entry kept`);

  // Not on start: blink and come-forward apply from the first render.
  m = new Map();
  trackNeeds(m, [ag("a", "blocked", 50)], 100);
  if (m.get("a")?.seen !== false || !blinks(m) || lineUp(m, new Set(["a"])).join(" ") !== "a") {
    fail("reactions", `first render: ${entry(m, "a")}, blinks ${blinks(m)}, line ${lineUp(m, new Set(["a"]))}`);
  }

  // Line-up order.
  m = new Map();
  trackNeeds(m, [ag("c", "blocked", 30), ag("a", "blocked", 10), ag("b", "blocked", 20), ag("s", "blocked", 5, true), ag("h", "blocked", 1)], 100);
  const shown = new Set(["a", "b", "c", "s"]);
  if (lineUp(m, shown).join(" ") !== "a b c") fail("reactions", `line-up by at: ${lineUp(m, shown)}`);
  m = new Map();
  trackNeeds(m, [ag("y", "blocked", 10), ag("x", "blocked", 10), ag("z", "blocked", 5)], 100);
  if (lineUp(m, new Set(["x", "y", "z"])).join(" ") !== "z x y") fail("reactions", `line-up ties: ${lineUp(m, new Set(["x", "y", "z"]))}`);

  // Blink on and off.
  m = new Map();
  if (blinks(m)) fail("reactions", `blinks with nobody`);
  trackNeeds(m, [ag("a", "blocked", 10), ag("b", "blocked", 20, true)], 100);
  if (!blinks(m)) fail("reactions", `no blink with one unseen`);
  lookAt(m, "a", 100);
  if (blinks(m)) fail("reactions", `blinks with all seen`);
  m = new Map();
  trackNeeds(m, [ag("a", "blocked", 10)], 100);
  trackNeeds(m, [ag("a", "working", 10)], 200);
  if (blinks(m)) fail("reactions", `blinks after the unseen one turned working`);
}

/** A long wait: when it starts, and that a creature you looked at comes back for it once. */
function longWaits() {
  const T = 1_000_000; // when it starts needing you
  const END = T + LONG_WAIT_MS;
  const ag = (address, focused = false, since = T, status = "blocked") => ({ address, status, since, focused });
  // `n` as "long seen", each 0 or 1.
  const is = (m, a = "a") => (m.has(a) ? `${+m.get(a).long} ${+m.get(a).seen}` : "none");
  const want = (m, w, what, a) => {
    if (is(m, a) !== w) fail("long", `${what}: long seen ${is(m, a)}, want ${w}`);
  };
  /** A wait's renders: [time, in its pane, click just before it?], from the first. */
  const run = (...renders) => {
    const m = new Map();
    for (const [now, focused, click] of renders) {
      if (click) lookAt(m, "a", now);
      trackNeeds(m, [ag("a", focused)], now);
    }
    return m;
  };
  if (LONG_WAIT_MS !== 600_000) fail("long", `LONG_WAIT_MS ${LONG_WAIT_MS}, want 600000`);

  // Just under and at 10 minutes, not looked at: it stays unseen in line.
  let m = run([T, false], [END - 1, false]);
  want(m, "0 0", "just under, not looked at");
  trackNeeds(m, [ag("a")], END);
  want(m, "1 0", "at 10 minutes, not looked at");
  if (lineUp(m, new Set(["a"])).join() !== "a" || !blinks(m)) fail("long", "a long waiter not looked at left the line or stopped the blink");

  // Looked at before (its pane, or a click), then left: back once, home after the next look, and never again.
  for (const [how, renders] of [["pane", [[T, false], [T + 1000, true], [T + 2000, false]]], ["click", [[T, false], [T + 1000, false, true]]]]) {
    m = run(...renders, [END - 1, false]);
    want(m, "0 1", `${how}: just under, looked at`);
    if (blinks(m)) fail("long", `${how}: blinks before the wait is long`);
    trackNeeds(m, [ag("a")], END);
    want(m, "1 0", `${how}: at 10 minutes, looked at`);
    if (lineUp(m, new Set(["a"])).join() !== "a" || !blinks(m)) fail("long", `${how}: not back in line with the blink`);
    trackNeeds(m, [ag("a")], END + 60_000);
    want(m, "1 0", `${how}: not looked at again yet`);
    if (lookAt(m, "a", END + 61_000) !== true) fail("long", `${how}: the next look changed nothing`);
    for (const later of [62_000, LONG_WAIT_MS, 5 * LONG_WAIT_MS]) {
      trackNeeds(m, [ag("a")], END + later);
      want(m, "1 1", `${how}: ${later} ms after it came back and was looked at`);
    }
  }

  // In its pane when it turns long: not back, then or later, also when you leave before the render that sees it.
  want(run([T, true], [END, true], [END + 1000, false], [END + LONG_WAIT_MS, false]), "1 1", "in its pane at 10 minutes, left later");
  want(run([T, true], [END + 30_000, false], [END + 60_000, false]), "1 1", "in its pane at 10 minutes, left before the render that sees it");
  // In its pane earlier only: back.
  want(run([T, true], [END - 1000, false], [END, false]), "1 0", "left its pane a second before");
  // A look after the 10 minutes and before the render that sees them is the look it would have come back for.
  want(run([T, false], [END + 30_000, true], [END + 60_000, false]), "1 1", "entered its pane before the render that sees it");
  want(run([T, false], [T + 1000, false, true], [END + 30_000, false, true], [END + 60_000, false]), "1 1", "clicked before the render that sees it");

  // A late first render (a restart, a strip hidden): long at once, not looked at, and back no second time.
  m = run([END + 5 * LONG_WAIT_MS, false]);
  want(m, "1 0", "first render long after");
  lookAt(m, "a", END + 5 * LONG_WAIT_MS + 1);
  trackNeeds(m, [ag("a")], END + 9 * LONG_WAIT_MS);
  want(m, "1 1", "looked at after a late first render");
  want(run([END, true], [END + 1000, false]), "1 1", "first render long after, in its pane");
  want(run([T, false], [T + 1000, true], [T + 2000, false], [END + 5 * LONG_WAIT_MS, false]), "1 0", "renders stopped before it turned long");

  // A wait that ends and starts again counts from the new start, and comes back for it again.
  m = run([T, true], [END, false]);
  trackNeeds(m, [ag("a", false, END + 1000, "working")], END + 1000);
  want(m, "none", "stopped needing you");
  const again = END + 2000;
  trackNeeds(m, [ag("a", true, again)], again);
  trackNeeds(m, [ag("a", false, again)], again + 1000);
  trackNeeds(m, [ag("a", false, again)], again + LONG_WAIT_MS - 1);
  want(m, "0 1", "needing you again, just under");
  trackNeeds(m, [ag("a", false, again)], again + LONG_WAIT_MS);
  want(m, "1 0", "needing you again, at 10 minutes");

  // No start time: from the first render that saw it.
  m = new Map();
  for (const [now, w] of [[T + 5000, "0 0"], [END + 4999, "0 0"], [END + 5000, "1 0"]]) {
    trackNeeds(m, [ag("a", false, null)], now);
    want(m, w, `no start time, at ${now - T}`);
  }
  // A start time ahead of this clock (another machine's): not long until 10 minutes after it.
  m = new Map();
  const ahead = T + 2 * LONG_WAIT_MS;
  for (const [now, w] of [[T, "0 0"], [ahead, "0 0"], [ahead + LONG_WAIT_MS - 1, "0 0"], [ahead + LONG_WAIT_MS, "1 0"]]) {
    trackNeeds(m, [ag("a", false, ahead)], now);
    want(m, w, `a start time ahead of the clock, at ${now - ahead}`);
  }

  // Line order: by when they started, so a long waiter that comes back is in front.
  m = new Map();
  const list = [ag("new", false, T + 60_000), ag("old", true, T), ag("mid", false, T + 30_000)];
  trackNeeds(m, list, T + 60_000);
  list[1] = ag("old", false, T);
  trackNeeds(m, list, T + 61_000);
  const all = new Set(["new", "old", "mid"]);
  if (lineUp(m, all).join(" ") !== "mid new") fail("long", `line before: ${lineUp(m, all)}`);
  trackNeeds(m, list, END);
  if (lineUp(m, all).join(" ") !== "old mid new") fail("long", `line once old is long: ${lineUp(m, all)}, want old mid new`);
  want(m, "0 0", "another waiter when one turns long", "mid");
}

/** The three bubbles' drawings: each pair differs in at least 12 of a bubble's 144 art pixels between ink and fill, so not by colour alone. */
function bubbles() {
  const ink = (kind) => {
    const file = new URL(`../mods/pasture/art/bubble-${kind}.svg`, import.meta.url);
    if (!existsSync(file)) return void fail("long", `no art/bubble-${kind}.svg`);
    const px = new Set();
    for (const [, x, y, w] of readFileSync(file, "utf8").matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="1" fill="#14161b"\/>/g)) {
      for (let i = 0; i < +w; i++) px.add(`${+x + i} ${y}`);
    }
    return px;
  };
  const kinds = ["alert", "hourglass", "check"].map((k) => [k, ink(k)]);
  for (const [i, [a, p]] of kinds.entries()) {
    for (const [b, q] of kinds.slice(i + 1)) {
      if (!p || !q) continue;
      const apart = [...p].filter((c) => !q.has(c)).length + [...q].filter((c) => !p.has(c)).length;
      if (apart < 12) fail("long", `bubble-${a} and bubble-${b} differ in ${apart} art pixels, want 12 or more`);
    }
  }
}

/** Trips: which one a creature is on, its stages, its time, and the pose. */
function trips() {
  const show = (t) => JSON.stringify(t);
  const want = (got, w, what) => {
    if (show(got) !== show(w)) fail("reactions", `${what}: ${show(got)}, want ${show(w)}`);
  };
  want(steer(null, true, 1), { side: "forward", stage: "wait", via: undefined, ms: undefined, n: 1 }, "steer forward from home");
  if (steer(null, true, 1)?.via !== undefined) fail("reactions", "steer from home has a via");
  want(steer(null, false, 1), null, "steer home with no trip");
  const fwd = { side: "forward", stage: "go", n: 1, from: 300, to: 0, ms: 7000 };
  if (steer(fwd, true, 2) !== fwd) fail("reactions", "steer kept side: not the same object");
  const there = { side: "forward", stage: "there", n: 1, from: 300, to: 60, ms: 900 };
  want(steer(there, false, 2), { side: "home", stage: "wait", via: 60, ms: 900, n: 2 }, "steer back from there");
  const homeSet = { side: "home", stage: "set", n: 3, from: 300, ms: 500 };
  if (steer(homeSet, true, 4)?.via !== 300) fail("reactions", `steer forward from a home set: via ${steer(homeSet, true, 4)?.via}`);
  // A turned-back trip still slides to its via until the old one would have arrived.
  if (steer({ ...fwd, arriveAt: 9000 }, false, 5)?.arriveAt !== 9000) fail("reactions", "steer back from a go dropped its arriveAt");

  // The trip a creature on screen takes: appearing (start, coming back, from +N) puts it in line at once.
  const hiddenWait = { side: "forward", stage: "wait", n: 4, from: 931 };
  const appeared = tripFor(hiddenWait, true, 5, true);
  if (appeared?.side !== "forward" || appeared.stage !== "there") fail("reactions", `forward wait on appear: ${show(appeared)}, want there`);
  if (tripFor(there, true, 5, true) !== there) fail("reactions", "there on appear: not the same object");
  want(tripFor(null, true, 5, true), { side: "forward", stage: "there", n: 5 }, "forward from home on appear");
  want(tripFor({ side: "home", stage: "go", n: 3, from: 0, to: 300, ms: 7000 }, false, 5, true), null, "home go on appear");
  want(tripFor(there, false, 5, true), null, "back from there on appear");
  want(tripFor(null, false, 5, true), null, "home with no trip on appear");
  if (tripFor(hiddenWait, true, 5, false) !== hiddenWait) fail("reactions", "forward wait, not appearing: not kept");
  want(tripFor(there, false, 5, false), steer(there, false, 5), "back from there, not appearing");
  want(tripFor(null, true, 5, false), steer(null, true, 5), "forward from home, not appearing");

  // A leaver whose old trip is still sliding waits for it, walking.
  const sliding = leaveTrip({ ...fwd, arriveAt: 9000 }, 6, 4000);
  if (sliding.side !== "out" || sliding.stage !== "wait" || sliding.n !== 6 || sliding.ms !== 7000) fail("reactions", `leaveTrip: ${show(sliding)}`);
  if (stillSliding(sliding, 4000) !== 5000) fail("reactions", `leaver still sliding at 4000: ${stillSliding(sliding, 4000)}, want 5000`);
  if (stillSliding(sliding, 9000) !== 0) fail("reactions", `leaver still sliding once arrived: ${stillSliding(sliding, 9000)}`);
  if (pose("blocked", sliding) !== "walk") fail("reactions", `pose of a sliding leaver: ${pose("blocked", sliding)}, want walk`);
  const arrived = leaveTrip({ ...fwd, arriveAt: 3000 }, 6, 4000);
  if (stillSliding(arrived, 4000) !== 0 || pose("blocked", arrived) !== "stand") fail("reactions", `leaver whose trip had arrived: ${show(arrived)}`);
  const unmoved = leaveTrip(undefined, 6, 4000);
  if (stillSliding(unmoved, 4000) !== 0 || unmoved.ms !== undefined) fail("reactions", `leaver with no trip: ${show(unmoved)}`);
  if (tripNext(sliding, "laid")?.stage !== "wave") fail("reactions", "a sliding leaver's wait+laid no longer waves");
  if (stillSliding({ side: "forward", stage: "wait", n: 1, arriveAt: 9000 }, 4000) !== 0) fail("reactions", "a forward wait is held");

  // Lifetimes.
  const run = (trip, events) => events.reduce((t, e) => tripNext(t, e), trip);
  const f0 = { side: "forward", stage: "wait", n: 1 };
  const fSet = tripNext(f0, "laid");
  if (fSet?.stage !== "set" || fSet === f0) fail("reactions", `forward wait+laid: ${show(fSet)}`);
  const fGo = tripNext(fSet, "laid");
  if (fGo?.stage !== "go") fail("reactions", `forward set+laid: ${show(fGo)}`);
  const fThere = tripNext(fGo, "arrived");
  if (fThere?.stage !== "there" || fThere.side !== "forward") fail("reactions", `forward go+arrived: ${show(fThere)}`);
  if (tripNext(fThere, "laid") !== fThere || tripNext(fThere, "arrived") !== fThere) fail("reactions", "there moved on a report");
  const h = run({ side: "home", stage: "wait", n: 2 }, ["laid", "laid"]);
  if (h?.stage !== "go") fail("reactions", `home wait+laid+laid: ${show(h)}`);
  if (tripNext(h, "arrived") !== null) fail("reactions", `home go+arrived: ${show(tripNext(h, "arrived"))}`);
  if (tripNext(fSet, "arrived") !== fSet) fail("reactions", "set+arrived changed");
  if (tripNext(fGo, "laid") !== fGo) fail("reactions", "go+laid changed");
  if (tripNext(f0, "arrived") !== f0) fail("reactions", "wait+arrived changed");

  // Walk-in: starts at set from an edge.
  const wi = run({ side: "home", stage: "set", via: -54, n: 5 }, ["laid"]);
  if (wi?.stage !== "go" || wi.via !== -54) fail("reactions", `walk-in home set+laid: ${show(wi)}`);
  if (tripNext(wi, "arrived") !== null) fail("reactions", `walk-in home go+arrived: ${show(tripNext(wi, "arrived"))}`);
  const wf = run({ side: "forward", stage: "set", via: 1000, n: 6 }, ["laid", "arrived"]);
  if (wf?.stage !== "there" || wf.side !== "forward") fail("reactions", `walk-in forward: ${show(wf)}`);

  // Walk-out: wait, wave, set, go, gone.
  const o0 = { side: "out", stage: "wait", n: 7 };
  const oWave = tripNext(o0, "laid");
  if (oWave?.stage !== "wave" || oWave.side !== "out" || oWave === o0) fail("reactions", `out wait+laid: ${show(oWave)}`);
  if (tripNext(oWave, "laid") !== oWave || tripNext(oWave, "arrived") !== oWave) fail("reactions", "wave moved on laid or arrived");
  const oSet = tripNext(oWave, "waved");
  if (oSet?.stage !== "set") fail("reactions", `out wave+waved: ${show(oSet)}`);
  const oGo = tripNext(oSet, "laid");
  if (oGo?.stage !== "go") fail("reactions", `out set+laid: ${show(oGo)}`);
  if (tripNext(oGo, "arrived") !== null) fail("reactions", `out go+arrived: ${show(tripNext(oGo, "arrived"))}`);
  if (tripNext({ side: "home", stage: "wait", n: 8 }, "laid")?.stage !== "set") fail("reactions", "home wait+laid no longer goes to set");
  if (tripNext(o0, "waved") !== o0 || tripNext(oSet, "waved") !== oSet) fail("reactions", "waved moved a stage other than wave");

  for (const [from, to, ms] of [[0, 4, 200], [100, 520, 10000], [520, 100, 10000], [0, 1, 200]]) {
    if (tripMs(from, to) !== ms) fail("reactions", `tripMs(${from}, ${to}) = ${tripMs(from, to)}, want ${ms}`);
  }

  for (const [status, p] of [["working", "walk"], ["blocked", "stand"], ["done", "sit"], ["idle", "sleep"], ["other", "sleep"]]) {
    if (pose(status, null) !== p) fail("reactions", `pose ${status}: ${pose(status, null)}`);
  }
  for (const [stage, status, p] of [["wait", "blocked", "stand"], ["wait", "working", "walk"], ["set", "blocked", "walk"], ["go", "idle", "walk"], ["there", "blocked", "wave"], ["wave", "idle", "wave"]]) {
    const got = pose(status, { side: "forward", stage, n: 1 });
    if (got !== p) fail("reactions", `pose ${status} in ${stage}: ${got}, want ${p}`);
  }

  // A long wait sits, at home, in the line and as a trip starts; it trots on the way. A leaver's wave stays.
  if (pose("blocked", null, true) !== "sit") fail("reactions", `pose of a long wait at home: ${pose("blocked", null, true)}, want sit`);
  for (const [side, stage, p] of [["forward", "wait", "sit"], ["forward", "set", "walk"], ["forward", "go", "walk"], ["forward", "there", "sit"], ["home", "wait", "sit"], ["home", "set", "walk"], ["home", "go", "walk"], ["out", "wave", "wave"]]) {
    const got = pose("blocked", { side, stage, n: 1 }, true);
    if (got !== p) fail("reactions", `pose of a long wait, ${side} ${stage}: ${got}, want ${p}`);
  }

  // Walk home: a walker whose walk ended at 100 walks to its own spot, in the walk pose throughout.
  want(homeTrip(100, 9), { side: "home", stage: "wait", via: 100, from: 100, n: 9, walked: true }, "homeTrip");
  for (const status of ["working", "blocked", "done", "idle"]) {
    if (pose(status, homeTrip(100, 9)) !== "walk") fail("reactions", `pose ${status} walking home: ${pose(status, homeTrip(100, 9))}, want walk`);
  }
  if (tripNext(homeTrip(100, 9), "laid")?.stage !== "set") fail("reactions", `walk home wait+laid: ${show(tripNext(homeTrip(100, 9), "laid"))}`);
  const turned = steer(homeTrip(100, 9), true, 10);
  want(turned, { side: "forward", stage: "wait", via: 100, ms: undefined, n: 10, arriveAt: undefined }, "steer forward from a walk home");
  if (pose("blocked", turned) !== "stand") fail("reactions", `pose blocked turned forward from a walk home: ${pose("blocked", turned)}, want stand`);
  if (run(homeTrip(100, 9), ["laid", "laid", "arrived"]) !== null) fail("reactions", `walk home laid+laid+arrived: ${show(run(homeTrip(100, 9), ["laid", "laid", "arrived"]))}`);
}

// Flowers -------------------------------------------------------------------

function flowers() {
  const show = (m) => [...m].sort((a, b) => a[0] - b[0]).map(([i, f]) => `${i}:${f.kind}:${f.stage}`).join(" ");
  const want = (what, got, w) => {
    if (got !== w) fail("flowers", `${what}: ${JSON.stringify(got)}, want ${JSON.stringify(w)}`);
  };
  const first = () => 0; // random: always the first kind, the first open place
  const mid = (i) => placeLeft(i) + FLOWER / 2;
  const W = 600;

  // Places: apart, inside the strip, one more only once it fits whole.
  want("a flower fits its place", FLOWER < PLACE_W, true);
  want("places in 600 px", placesIn(W), 25);
  for (let w = 0; w <= 2000; w++) {
    const n = placesIn(w);
    if ((n > 0 && placeLeft(n - 1) + FLOWER > w) || placeLeft(n) + FLOWER <= w) fail("flowers", `placesIn(${w}) = ${n}`);
  }

  // One finish, one change, however often the strip renders; working -> done -> idle is one finish.
  let m = new Map();
  const prev = new Map([["a", "working"], ["b", "working"]]);
  const see = (a, b) => {
    let n = 0;
    for (const id of statusChanges(prev, [{ address: "a", status: a, onScreen: true }, { address: "b", status: b, onScreen: true }]).finished) if (plant(m, id === "a" ? mid(3) : mid(9), W, first)) n++;
    return n;
  };
  want("a finish changes one flower", see("done", "working"), 1);
  want("the same list again", see("done", "working"), 0);
  want("done, then idle", see("idle", "working"), 0);
  want("one finish", show(m), "3:daisy:1");
  see("working", "working");
  want("two finishes in one render", see("idle", "done"), 2);
  want("two finishes: one grew, one planted", show(m), "3:daisy:2 9:daisy:1");
  // The strip starting: nothing was seen working, so nothing is planted.
  want("finishes on start", statusChanges(new Map(), [{ address: "a", status: "done", onScreen: true }]).finished.size, 0);

  // Plant, grow with its kind kept, then the nearest open place, left first of two as near.
  m = new Map();
  const last = () => 0.999;
  plant(m, mid(5), W, last);
  want("planted", show(m), `5:${KINDS[KINDS.length - 1]}:1`);
  plant(m, mid(5) + 11, W, first);
  plant(m, mid(5) - 11, W, first);
  want("grown, kind kept", show(m), `5:${KINDS[KINDS.length - 1]}:${FULL}`);
  plant(m, mid(5), W, first);
  want("full: the left neighbour", m.get(4)?.stage, 1);
  m.set(4, { kind: "daisy", stage: FULL });
  plant(m, mid(5), W, first);
  want("left one full too: the right neighbour", m.get(6)?.stage, 1);
  m = new Map();
  plant(m, mid(5) + PLACE_W / 2, W, first);
  want("half-way between two", show(m), "5:daisy:1");
  m = new Map();
  plant(m, -38, W, first);
  plant(m, W + 16, W, first);
  want("past either end", show(m), "0:daisy:1 24:daisy:1");

  // A full strip: 3 finishes a place, then nothing changes.
  m = new Map();
  for (let i = 0; i < 25 * FULL; i++) if (!plant(m, 300, W, rand)) fail("flowers", `finish ${i} changed nothing on an open strip`);
  const full = show(m);
  want("full strip, at a place", plant(m, 300, W, rand), false);
  want("full strip, off screen", plant(m, null, W, rand), false);
  want("full strip unchanged", show(m), full);
  want("no room for a place", plant(new Map(), 5, 21, rand), false);

  // Off screen: every visible place gets some, none past the end, and full ones are passed over.
  m = new Map([[0, { kind: "bell", stage: FULL }]]);
  const hit = new Set();
  for (let i = 0; i < 1000; i++) {
    const one = new Map([...m].map(([k, f]) => [k, { ...f }]));
    plant(one, null, W, rand);
    for (const [k, f] of one) if (k !== 0) hit.add(k);
    if (one.size !== 2) fail("flowers", `off screen: ${show(one)}`);
  }
  want("off-screen places used", [...hit].sort((a, b) => a - b).join(" "), Array.from({ length: 24 }, (_, i) => i + 1).join(" "));

  // Narrow, then wide: hidden ones are kept, and a narrow strip plants only where it shows.
  m = new Map([[20, { kind: "tulip", stage: 2 }]]);
  plant(m, mid(20), 240, first);
  want("narrow: at its last place", show(m), `${placesIn(240) - 1}:daisy:1 20:tulip:2`);
  want("wide again: 20 shows", 20 < placesIn(W), true);
  plant(m, mid(20), W, first);
  want("wide again: 20 grows", m.get(20).stage, FULL);

  // The day turns at dawn, not midnight, in calendar days.
  want("dawn", DAWN, 285);
  const zone = process.env.TZ;
  for (const [tz, y, mo, d, h, mi, day] of [
    ["UTC", 2026, 12, 22, 4, 44, "2026-12-21"],
    ["UTC", 2026, 12, 22, 4, 45, "2026-12-22"],
    ["UTC", 2026, 12, 22, 23, 59, "2026-12-22"],
    ["UTC", 2026, 12, 23, 0, 0, "2026-12-22"],
    ["UTC", 2027, 1, 1, 0, 30, "2026-12-31"],
    ["UTC", 2028, 3, 1, 4, 44, "2028-02-29"],
    ["Europe/Lisbon", 2026, 3, 29, 4, 44, "2026-03-28"], // clocks go forward at 01:00
    ["Europe/Lisbon", 2026, 3, 29, 4, 45, "2026-03-29"],
    ["Europe/Lisbon", 2026, 10, 25, 4, 44, "2026-10-24"], // and back at 02:00
    ["Europe/Lisbon", 2026, 10, 25, 4, 45, "2026-10-25"],
  ]) {
    process.env.TZ = tz;
    want(`day at ${y}-${mo}-${d} ${h}:${mi} ${tz}`, dayOf(new Date(y, mo - 1, d, h, mi)), day);
  }
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;

  // Saved and read back; another day's, or anything unreadable, is a bare meadow.
  const day = "2026-12-22";
  m = new Map([[3, { kind: "tulip", stage: 2 }], [40, { kind: "bell", stage: FULL }]]);
  want("read back", show(readFlowers(writeFlowers(m, day), day)), show(m));
  want("read back the next day", readFlowers(writeFlowers(m, day), "2026-12-23").size, 0);
  const entry = (e) => JSON.stringify({ day, flowers: [[1, "daisy", 1], e] });
  const bad = [null, "", "{", "null", "[]", "7", JSON.stringify({ day }), JSON.stringify({ day, flowers: {} }), entry(null), entry([1.5, "daisy", 1]), entry([-1, "daisy", 1]), entry(["2", "daisy", 1]), entry([2, "rose", 1]), entry([2, "daisy", 0]), entry([2, "daisy", FULL + 1]), entry([2, "daisy", 1.5])];
  for (const text of bad) want(`bad data ${text}`, readFlowers(text, day).size, 0);

  // Where a sliding lane is: part way, there, turned round part way, and set down at once.
  let s = slideTo(undefined, 900, 360, 1000);
  want("a new lane stands at its left", slideAt(s, 1000), 900);
  s = slideTo(s, 60, 20_000, 2000);
  want("setting off", slideAt(s, 2000), 900);
  want("half-way", slideAt(s, 12_000), 480);
  want("same target: same slide", slideTo(s, 60, 5000, 12_000), s);
  const back = slideTo(s, 900, 20_000, 12_000);
  want("turned round: from where it was", slideAt(back, 12_000), 480);
  want("turned round: half-way back", slideAt(back, 22_000), 690);
  want("arrived", slideAt(back, 99_000), 900);
  want("set down at once", slideAt(slideTo(s, 300, 0, 12_000), 12_000), 300);
  want("set down at its target", slideAt(slideTo(s, 60, 0, 12_000), 12_000), 60);

  // Every kind has its art, and at each stage no two have the same outline.
  for (let stage = 1; stage <= FULL; stage++) {
    const outlines = new Map();
    for (const kind of KINDS) {
      const file = new URL(`../mods/pasture/art/flower-${kind}-${stage}.svg`, import.meta.url);
      if (!existsSync(file)) {
        fail("flowers", `no art for ${kind} stage ${stage}`);
        continue;
      }
      const cells = [];
      for (const [, x, y, w, fill] of readFileSync(file, "utf8").matchAll(/x="(\d+)" y="(\d+)" width="(\d+)" height="1" fill="(#\w+)"/g)) {
        if (fill !== "#14161b") for (let i = 0; i < +w; i++) cells.push(`${+x + i},${y}`);
      }
      const outline = cells.sort().join(" ");
      if (outlines.has(outline)) fail("flowers", `${kind} and ${outlines.get(outline)} look alike at stage ${stage}`);
      outlines.set(outline, kind);
      if (!cells.some((c) => c.endsWith(",7")) || cells.some((c) => c.endsWith(",8"))) fail("flowers", `${kind} stage ${stage} does not stand on row 7`);
    }
  }
}

// Report --------------------------------------------------------------------

walk();
roam();
hops();
cheers();
reactions();
flowers();

if (failures.size === 0) {
  console.log("PASS");
} else {
  const total = [...failures.values()].reduce((n, list) => n + list.length, 0);
  console.log(`FAIL ${total}: kinds ${[...failures.keys()].join(",")}`);
  for (const [kind, list] of failures) for (const detail of list.slice(0, 3)) console.log(`  ${kind}: ${detail}`);
  process.exitCode = 1;
}
