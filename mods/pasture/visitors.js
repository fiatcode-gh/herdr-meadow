// The sky's visitors: when fireflies and a shooting star show, and where. Pure:
// runs in Herdr and in Node (`scripts/visitors-check.js` checks it, and how main.js
// draws them).

import { hash } from "./hash.js";

/** A night for fireflies and shooting stars: `phase` and `kind` as the sky has them, no weather known (null) counting as clear. */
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

// Shooting star ---------------------------------------------------------------

export const STAR_CHANCE = 1 / 40; // each minute of a clear night: one and a half an hour on average
export const STAR_W = 34;          // px, 17x6 art, its head at the bottom left
export const STAR_H = 12;
export const STAR_X = 150;         // px it flies to the left
export const STAR_Y = 32;          // and down
export const STAR_TOP = -6;        // where it starts: its head just in, the end of its tail still over the top
export const STAR_FLIGHT = 900;    // ms
export const STAR_IN = 180;        // ms to fade in
export const STAR_OUT = 405;       // ms to fade out, from STAR_OUT_AT: it ends a little after it stops
export const STAR_OUT_AT = 720;
export const STAR_GONE = 1400;     // ms after it was due: played, with time for the render that sends it off

/** Where along a strip `width` px wide a star starts, its whole flight on the strip when that has the room. */
export function starStart(width, random = Math.random) {
  return STAR_X + Math.floor(random() * Math.max(0, width - STAR_X - STAR_W));
}
