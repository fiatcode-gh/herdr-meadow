// The day's flowers: where a finished run plants one or grows one already
// there, when the meadow clears, and how it is saved. Pure: runs in Herdr and
// in Node (`scripts/pasture-check.js` checks it).

export const DAWN = 4 * 60 + 45; // minutes into the day: the sky's dawn (main.js), when the meadow clears
export const FLOWER = 18;        // px, a flower's box, 9x9 art
export const PLACE_W = 24;       // px from one place to the next
export const PLACE_X = 4;        // px from the strip's left edge to the first place's box
export const KINDS = ["daisy", "tulip", "bell"]; // art/flower-<kind>-<stage>.svg
export const FULL = 3;           // stages: 1 sprout, 2 small flower, 3 full bloom

/** The meadow's day at `date`, "YYYY-MM-DD": its local date from dawn on, the date before until then. */
export function dayOf(date) {
  const early = date.getHours() * 60 + date.getMinutes() < DAWN;
  // Calendar steps, not milliseconds: a day the clocks change is not 24 h long.
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (early ? 1 : 0));
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

/** How many places a strip `width` px wide shows whole. */
export function placesIn(width) {
  return Math.max(0, Math.floor((width - PLACE_X - FLOWER) / PLACE_W) + 1);
}

/** The left of place `i`'s box. */
export function placeLeft(i) {
  return PLACE_X + i * PLACE_W;
}

/**
 * One finish in `flowers` (Map place -> { kind, stage }, changed in place): a
 * sprout of a random kind, or one stage more, at the place nearest to `x` that
 * is not in full bloom (the left one of two as near), or at any such place when
 * `x` is null. Only the places a strip `width` px wide shows count. Returns
 * whether anything changed: false when all of them are in full bloom.
 */
export function plant(flowers, x, width, random = Math.random) {
  const open = [];
  for (let i = 0; i < placesIn(width); i++) if ((flowers.get(i)?.stage ?? 0) < FULL) open.push(i);
  if (!open.length) return false;
  const away = (i) => Math.abs(placeLeft(i) + FLOWER / 2 - x);
  const at = x === null ? open[Math.floor(random() * open.length)] : open.reduce((best, i) => (away(i) < away(best) ? i : best));
  const flower = flowers.get(at);
  if (flower) flower.stage++;
  else flowers.set(at, { kind: KINDS[Math.floor(random() * KINDS.length)], stage: 1 });
  return true;
}

const valid = (e) => Array.isArray(e) && Number.isInteger(e[0]) && e[0] >= 0 && KINDS.includes(e[1]) && Number.isInteger(e[2]) && e[2] >= 1 && e[2] <= FULL;

/** The flowers saved as `text` (writeFlowers) on `day`; none when it is from another day or anything in it is unreadable. */
export function readFlowers(text, day) {
  try {
    const saved = JSON.parse(text);
    if (saved.day === day && saved.flowers.every(valid)) return new Map(saved.flowers.map(([i, kind, stage]) => [i, { kind, stage }]));
  } catch {}
  return new Map();
}

/** `flowers` of `day` as text to save. */
export function writeFlowers(flowers, day) {
  return JSON.stringify({ day, flowers: [...flowers].map(([i, f]) => [i, f.kind, f.stage]) });
}
