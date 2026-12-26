// The sky's visitors: when fireflies show, and where. Pure: runs in Herdr
// and in Node (`scripts/visitors-check.js` checks it, and how main.js draws them).

import { hash } from "./hash.js";

/** A night for fireflies: `phase` and `kind` as the sky has them, no weather known (null) counting as clear. */
export const clearNight = (phase, kind) => phase === "night" && (kind === null || kind === "clear");

// Fireflies -------------------------------------------------------------------

export const FLY = 6;            // px, a light with its glow, 3x3 art
const FLY_EVERY = 100;           // px of strip for each light
const FLY_X = 14;                // px it drifts sideways, there and back
const FLY_Y = 6;                 // and up and down
const FLY_LIT = [-0.6, 1];       // opacity from and to: under 0 is dark, a bit under half of each swing

/**
 * The lights over a strip `width` x `height` px: for each its `left`, `top`
 * and `opacity` loops ({ from, to, period }). Each has its own 100 px of the
 * strip, so a wider strip only adds lights at the right end, and its point stays
 * in the lower two thirds. All loops share one clock and have no phase, so what
 * keeps lights out of step is a period of their own, spread over 3 to 6 s by
 * the golden ratio, and every other one starting lit.
 */
export function fireflies(width, height) {
  const low = Math.round(height / 3) - 2; // the glow starts 2 px over the point
  const room = Math.max(1, Math.round((height * 2) / 3) - 14);
  const swing = (from, to, turned, period) => (turned ? { from: to, to: from, period } : { from, to, period });
  return Array.from({ length: Math.floor(width / FLY_EVERY) }, (_, i) => {
    const h = hash(`${i}:fly`);
    const x = i * FLY_EVERY + (h % (FLY_EVERY - FLY_X - FLY));
    const y = low + ((h >>> 8) % room);
    return {
      left: swing(x, x + FLY_X, h & 1, 10_000 + ((h >>> 12) % 4000)),
      top: swing(y, y + FLY_Y, h & 2, 5000 + ((h >>> 16) % 2000)),
      opacity: swing(...FLY_LIT, i % 2, Math.round(3000 * (1 + ((i * 0.618) % 1)))),
    };
  });
}
