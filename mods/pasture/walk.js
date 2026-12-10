// The shape of a working creature's walk: one native `left` loop over its own
// stretch of its lane, at its own pace. Pure: runs in Herdr and in Node
// (`scripts/pasture-check.js` samples it).

import { hash } from "./hash.js";

export const WALK_EASING = "ease-in-out";
export const WALK_MAX = 14;     // px/s: a walk's average speed at most (ease-in-out peaks at three times that)
export const WALK_MIN = 9;      // px/s: a walk's average speed at least, where the lane is long enough
export const MIN_PERIOD = 3000; // ms there and back, at least
export const RUNG = 1.1;        // period ratio between two neighbouring rungs
export const RUNGS = 12;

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
 * The loop `address`'s creature walks on `rung` along a lane `lane` px wide
 * (an integer, at least 4) starting at `x`: { from, to, period }. The period
 * is the lane's base period (half the lane at WALK_MAX) times RUNG per rung.
 * The stretch walked is a hashed share of the lane, then held between WALK_MIN
 * and WALK_MAX for that period, and never wider than the lane; it starts at a
 * hashed place in the lane and the hash picks the way round. The address is
 * salted at the end: FNV-1a leaves the middle bits alike for addresses that
 * differ only in their last character.
 */
export function walkSwing(address, x, lane, rung) {
  const w = hash(`${address}:walk`);
  const period = Math.ceil(Math.max(MIN_PERIOD, (lane / WALK_MAX) * 1000) * RUNG ** rung);
  const share = 0.5 + (0.5 * ((w >>> 8) & 0x3ff)) / 0x3ff;
  const span = Math.floor(Math.min(lane, ((WALK_MAX / 2) * period) / 1000, Math.max(lane * share, ((WALK_MIN / 2) * period) / 1000)));
  const lo = x + Math.floor(((lane - span) * ((w >>> 18) & 0x3ff)) / 0x3ff);
  const [from, to] = (w >>> 28) & 1 ? [lo, lo + span] : [lo + span, lo];
  return { from, to, period };
}
