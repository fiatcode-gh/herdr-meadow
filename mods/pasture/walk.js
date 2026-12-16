// The shape of a working creature's walk: one native `left` loop over its own
// stretch of the roam range, at its own pace; where a creature rests (its own
// spot), how a loop is predicted, how its phase is read from the probes and
// where a creature stepping on meets it. Pure: runs in Herdr and in Node
// (`scripts/pasture-check.js` samples it).

import { hash } from "./hash.js";

export const WALK_EASING = "ease-in-out";
export const WALK_MAX = 14;     // px/s: a walk's average speed at most (ease-in-out peaks at three times that)
export const WALK_MIN = 9;      // px/s: a walk's average speed at least, where the range is long enough
export const MIN_PERIOD = 3000; // ms there and back, at least
export const RUNG = 1.1;        // period ratio between two neighbouring rungs
export const RUNGS = 12;
export const JOIN_SPEED = 28;   // px/s, at most, while stepping onto a walk (today's pace)
export const JOIN_MIN_MS = 200; // the shortest step-on
export const STEP_LEAD = 40;    // ms from deciding a step-on to the render that moves it
export const PHASE_W = 16000;   // px the phase probe's width swings (main.js phaseProbes): 1 px ≈ 15 ms on the longest period

/**
 * A rung (0 .. RUNGS-1) for each of `ids`, the creatures on the strip: the
 * one it had in `previous` (the last call's answer) while no one before it
 * in hash order holds it, else the one its address hashes to or the nearest
 * one still free. Up to RUNGS creatures never share a rung, so no two walk
 * with the same period (on the shared loop clock, the same period means in
 * step or mirrored), and a walker keeps its pace while others come and go.
 */
export function walkRungs(ids, previous = new Map()) {
  const order = [...ids].sort((a, b) => hash(`${a}:walk`) - hash(`${b}:walk`) || (a < b ? -1 : a > b ? 1 : 0));
  const rungs = new Map();
  let taken = new Set();
  for (const id of order) {
    const k = previous.get(id);
    if (k === undefined || taken.has(k)) continue;
    taken.add(k);
    rungs.set(id, k);
  }
  for (const id of order) {
    if (rungs.has(id)) continue;
    if (taken.size === RUNGS) taken = new Set();
    const want = hash(`${id}:walk`) % RUNGS;
    for (let d = 0; d < 2 * RUNGS; d++) {
      const k = want + (d % 2 ? (d + 1) / 2 : -d / 2);
      if (k < 0 || k >= RUNGS || taken.has(k)) continue;
      taken.add(k);
      rungs.set(id, k);
      break;
    }
  }
  return rungs;
}

/**
 * The loop `address`'s creature walks on `rung` along the roam range, `len` px
 * wide (an integer, at least 4) starting at `x`: { from, to, period }. The
 * period is the range's base period (half the range at WALK_MAX) times RUNG
 * per rung, rounded up to even ms so `period / 2` (the half probe's frames) is
 * whole.
 * The stretch walked is a hashed share of the range, then held between WALK_MIN
 * and WALK_MAX for that period, and never wider than the range; it starts at a
 * hashed place in the range and the hash picks the way round. The address is
 * salted at the end: FNV-1a leaves the middle bits alike for addresses that
 * differ only in their last character.
 */
export function walkSwing(address, x, len, rung) {
  const w = hash(`${address}:walk`);
  const period = 2 * Math.ceil((Math.max(MIN_PERIOD, (len / WALK_MAX) * 1000) * RUNG ** rung) / 2);
  const share = 0.5 + (0.5 * ((w >>> 8) & 0x3ff)) / 0x3ff;
  const span = Math.floor(Math.min(len, ((WALK_MAX / 2) * period) / 1000, Math.max(len * share, ((WALK_MIN / 2) * period) / 1000)));
  const lo = x + Math.floor(((len - span) * ((w >>> 18) & 0x3ff)) / 0x3ff);
  const [from, to] = (w >>> 28) & 1 ? [lo, lo + span] : [lo + span, lo];
  return { from, to, period };
}

/**
 * Where `address`'s creature rests in its home slot `slotW` wide starting at `x`, its box `boxW` wide:
 * a hashed place in the slot, at least 4 px short of its right end.
 */
export function ownSpot(address, x, slotW, boxW) {
  const room = Math.max(0, Math.floor(slotW - boxW - 4));
  return x + Math.floor((room * ((hash(address) >>> 8) % 100)) / 100);
}

/**
 * The roam range: { x, len }, the lefts a box `boxW` wide may take from the home slots' `start` (right
 * of the needs-you line) to the right end of `usable` (left of the "+N" chip when it shows).
 */
export function roamRange(start, usable, boxW) {
  const x = Math.round(start);
  return { x, len: Math.max(0, Math.floor(usable - boxW - x)) };
}

/**
 * Where the loop `swing` ({ from, to, period }) is at loop clock `clock`: Herdr 0.1.21's loop as
 * recorded in docs/decisions/pasture-walk.md (Traps), with WALK_EASING (ease-in-out) only.
 */
export function swingAt(swing, clock) {
  const P = swing.period;
  const p = (((clock % P) + P) % P) / P;
  const tri = p < 0.5 ? 2 * p : 2 - 2 * p;
  const e = tri < 0.5 ? 4 * tri ** 3 : 1 - (2 - 2 * tri) ** 3 / 2;
  return swing.from + (swing.to - swing.from) * e;
}

/**
 * The loop clock less wall time `now` (mod `period`), from the phase probes read at `now`: `tri` (0..1)
 * where the linear width loop is, `half` (0 rising, 1 falling) from the two-entry frames, `period / 2`
 * ms per entry. Loops are symmetric about clock 0, so `tri` alone cannot tell the way round; `half` can.
 */
export function clockShift(tri, half, period, now) {
  const phase = half ? period - (tri * period) / 2 : (tri * period) / 2;
  return (((phase - now) % period) + period) % period;
}

/**
 * Where a creature leaving `x` at wall time `t0`, at most `speed` px/s, meets the loop `swing` (loop
 * clock = wall time + `shift`): { at, to }, the first wall time `at` at least JOIN_MIN_MS after `t0`
 * (to 1 ms, found on a 16 ms scan) at which it can be where the loop is, and that place `to`.
 */
export function meet(swing, shift, x, t0, speed) {
  const v = speed / 1000;
  const gap = (t) => Math.abs(swingAt(swing, t + shift) - x) - v * (t - t0);
  let lo = t0 + JOIN_MIN_MS;
  if (gap(lo) <= 0) return { at: lo, to: swingAt(swing, lo + shift) };
  const end = t0 + Math.max(Math.abs(swing.from - x), Math.abs(swing.to - x)) / v + JOIN_MIN_MS + 1; // gap <= 0 by then
  let hi = lo;
  while (hi < end) {
    const next = Math.min(end, hi + 16);
    if (gap(next) <= 0) {
      hi = next;
      break;
    }
    lo = hi = next;
  }
  while (hi - lo > 1) {
    const mid = (lo + hi) / 2;
    if (gap(mid) <= 0) hi = mid;
    else lo = mid;
  }
  return { at: hi, to: swingAt(swing, hi + shift) };
}

/**
 * Where a step-on of `ms` from `start` heads when its move is rendered at wall time `goAt`: where the
 * loop `swing` (loop clock = wall time + `shift`) will be at `goAt + ms`; null when getting there would
 * go faster than `speed` px/s (a late render: the step-on is planned again from `start`).
 */
export function stepTarget(swing, shift, start, ms, goAt, speed) {
  const to = swingAt(swing, goAt + ms + shift);
  return (Math.abs(to - start) * 1000) / ms > speed ? null : to;
}

/**
 * Where a creature on `walk` (main.js `walkFor`) stands at wall time `now`: where it started while it
 * measures and sets, sliding linearly from `start` to `target` over `ms` from `goAt` while it goes
 * (still at `start` before `goAt` is known), and on its loop once walking; `spot` while its loop's clock
 * is not yet known (a creature that appeared walking).
 */
export function walkAt(walk, now, spot) {
  switch (walk.stage) {
    case "measure":
    case "set":
      return walk.start;
    case "go":
      return walk.goAt === undefined ? walk.start : walk.start + (walk.target - walk.start) * Math.min(1, Math.max(0, (now - walk.goAt) / walk.ms));
    default:
      return walk.shift === null ? spot : swingAt(walk, now + walk.shift);
  }
}
