// The sky's visitors: when fireflies, a shooting star and a rainbow show, and
// where. Pure: runs in Herdr and in Node (`scripts/visitors-check.js` checks it,
// and how main.js draws them).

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

// Rainbow ---------------------------------------------------------------------

const MINUTE = 60_000;
export const BOW_W = 164;         // px, 82x24 art
export const BOW_H = 48;
export const BOW_OPACITY = 0.45;
export const BOW_FADE = MINUTE;   // ms to fade in, and out
export const BOW_STAYS = 13.5 * MINUTE; // ms until it fades out: at the 14 minute tick, so it is gone at about 15
export const RAIN_AGE = 65 * MINUTE;    // ms from the last wet answer to the dry one at most: two asks, one of them failed
const PARTLY_CLOUDY = 2;          // Open-Meteo's code; 0 and 1 are clear, 3 is overcast

/** Weather a rainbow can follow, as main.js `weatherKind` names it. */
export const wet = (kind) => kind === "drizzle" || kind === "rain" || kind === "storm";

/** Open-Meteo `code` is a sky a rainbow can stand in. */
export const dry = (code) => code <= PARTLY_CLOUDY;

/** Whether the dry answer at `now` comes soon enough after the rain; `rained` is when the answer before it came if that was wet, else null. */
export const afterRain = (rained, now) => rained !== null && now - rained <= RAIN_AGE;

/** The left of the arch on a strip `width` px wide: in the middle of its right or left half; null when a half is too narrow for the whole arch. */
export function bowLeft(width, right) {
  const half = width / 2;
  return half < BOW_W ? null : Math.round((right ? half : 0) + (half - BOW_W) / 2);
}
