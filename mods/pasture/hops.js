// When each creature is in the air. Hops run on native `frames` that all share
// one clock: a 60 s cycle of 20 rounds of 3 s, each round five 600 ms slots
// of 15 frames. The first four slots of a round are for repeated hops (done,
// needs you) and skips (working), the last is kept for one-offs: greetings,
// cheers and a finisher's own jump.
// A slot holds at most one creature's hop, so no two are ever in the air at
// once. Pure: runs in Herdr and in Node (`scripts/pasture-check.js` checks it).

import { hash } from "./hash.js";

export const FRAME_MS = 40;
export const SLOT_FRAMES = 15;
export const ROUND_SLOTS = 5;
export const ROUNDS = 20;
export const ROUND_MS = FRAME_MS * SLOT_FRAMES * ROUND_SLOTS;
export const CYCLE_SLOTS = ROUND_SLOTS * ROUNDS;
export const CYCLE_FRAMES = CYCLE_SLOTS * SLOT_FRAMES;
export const ARC = { hop: [1, 2, 3, 4, 4, 3, 2, 1], skip: [1, 2, 2, 1] }; // lift per frame, in lines
export const ARC_START = 2;     // ground frames in a slot before its hop
export const AIR_LINES = 4;     // the highest lift
export const CHEER_TTL = 30_000; // ms a greeting or cheer may wait before it is dropped

const OPEN = CYCLE_SLOTS - ROUNDS; // slots for repeated hops in a cycle
const lines = (n) => Array(n).fill(" ").join("\n");
/** The spacer under a body, by lift: AIR_LINES + 1 lines on the ground, one at the top of a hop. */
export const AIR_TEXT = Array.from({ length: AIR_LINES + 1 }, (_, up) => lines(AIR_LINES + 1 - up));
/** The round probe's text, by round: one more line each round. */
export const ROUND_TEXT = Array.from({ length: ROUNDS }, (_, r) => lines(r + 1));

/** The cycle slot of open slot `m` (0 .. OPEN-1): the rounds' first four slots in turn. */
export const openSlot = (m) => m + Math.floor(m / (ROUND_SLOTS - 1));

/** The cycle slot kept for greetings and cheers in round `r`. */
export const cheerSlot = (r) => r * ROUND_SLOTS + ROUND_SLOTS - 1;

/** Hops per cycle for each of `hoppers` at `level` (6: as wanted, lower: stretched). */
function counts(hoppers, level) {
  return hoppers.map((c) =>
    c.status === "working" ? Math.max(1, Math.round((level * (5 + (hash(`${c.id}:skip`) % 4))) / 6)) : (c.status === "blocked" ? 2 : 1) * level,
  );
}

/** The gaps between `ms`' slots in the cycle, read from where they sort first: alike for two rhythms that only start apart. */
function rhythm(ms) {
  const s = ms.map(openSlot).sort((a, b) => a - b);
  const gaps = s.map((x, i) => (s[(i + 1) % s.length] - x + CYCLE_SLOTS) % CYCLE_SLOTS || CYCLE_SLOTS);
  let best = null;
  for (let i = 0; i < gaps.length; i++) {
    const r = [...gaps.slice(i), ...gaps.slice(0, i)].join(",");
    if (best === null || r < best) best = r;
  }
  return best;
}

/**
 * Each hopping creature's repeated hops in the cycle, from the strip's
 * creatures `list` ([{ id, status }]): a Map from id to its [{ slot, arc }],
 * by slot. Needs you: 12 hops a cycle, done: 6, working: 5 to 8 small skips
 * (hashed); idle: none. When they do not fit the 80 open slots, every count
 * shrinks by a level (needs you still twice done, everyone at least one) down
 * to level 1. Each creature's hops spread evenly from a hashed start (skips
 * jittered, and moved on until no two walkers share a rhythm), each onto the
 * nearest free slot, creatures taken in hash order so one creature's change
 * moves few others.
 */
export function hopSlots(list) {
  const hoppers = list.filter((c) => c.status === "working" || c.status === "done" || c.status === "blocked");
  let level = 6;
  let want = counts(hoppers, level);
  while (level > 1 && want.reduce((a, b) => a + b, 0) > OPEN) want = counts(hoppers, --level);
  const order = hoppers
    .map((c, i) => ({ c, n: want[i], h: hash(`${c.id}:hop`) }))
    .sort((a, b) => a.h - b.h || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0));
  const taken = new Array(OPEN).fill(false);
  let free = OPEN;
  const rhythms = new Set();
  const out = new Map();
  for (const { c, n, h } of order) {
    const skip = c.status === "working";
    const count = Math.min(n, free);
    const gap = OPEN / Math.max(1, count);
    const ms = [];
    for (let j = 0; j < count; j++) {
      let ideal = ((h % 1000) / 1000) * gap + j * gap;
      if (skip) ideal += ((hash(`${c.id}:skip${j}`) % 1000) / 1000 - 0.5) * 0.6 * gap;
      const m0 = ((Math.floor(ideal) % OPEN) + OPEN) % OPEN;
      for (let d = 0; d < 2 * OPEN; d++) {
        const m = (((m0 + (d % 2 ? (d + 1) / 2 : -d / 2)) % OPEN) + OPEN) % OPEN;
        if (taken[m]) continue;
        taken[m] = true;
        free--;
        ms.push(m);
        break;
      }
    }
    if (skip) {
      // No two walkers skip in the same rhythm: move this one's last skip on until its rhythm is its own.
      for (let tries = 0; ms.length > 1 && rhythms.has(rhythm(ms)) && tries < OPEN; tries++) {
        const last = ms.pop();
        taken[last] = false;
        let m = last;
        do m = (m + 1) % OPEN;
        while (taken[m]);
        taken[m] = true;
        ms.push(m);
      }
      rhythms.add(rhythm(ms));
    }
    out.set(c.id, ms.map((m) => ({ slot: openSlot(m), arc: skip ? "skip" : "hop" })).sort((a, b) => a.slot - b.slot));
  }
  return out;
}

/** How high (lines) a creature with hops `events` ([{ slot, arc }]) is at cycle frame `frame`. */
export function lift(events, frame) {
  const slot = Math.floor(frame / SLOT_FRAMES);
  const f = (frame % SLOT_FRAMES) - ARC_START;
  for (const e of events) {
    if (e.slot !== slot) continue;
    const arc = ARC[e.arc];
    return f >= 0 && f < arc.length ? arc[f] : 0;
  }
  return 0;
}

/** The spacer's text for each frame of the cycle, for a creature with hops `events`. */
export function airFrames(events) {
  return Array.from({ length: CYCLE_FRAMES }, (_, f) => AIR_TEXT[lift(events, f)]);
}

/** The ids of the creature at `i` in `list`'s direct neighbours that are awake. */
export function neighbours(list, i) {
  return [list[i - 1], list[i + 1]].filter((c) => c && c.status !== "idle").map((c) => c.id);
}

const ahead = (a, b) => (b - a + ROUNDS) % ROUNDS;
export const TAKE_OFF = ((ROUND_SLOTS - 1) * SLOT_FRAMES + ARC_START) * FRAME_MS; // ms from a round's start to its kept slot's take-off
const PLAYED_BY = CHEER_TTL + ROUND_MS; // ms after its event by which a placed one-off has surely played (it takes off by CHEER_TTL)
const expired = (c, now) => now - c.at >= (c.round === null ? CHEER_TTL : PLAYED_BY);

/**
 * One report of the round probe, at `now` (ms, wall clock): the shared clock
 * is in `round`. Drops waiting cheers that waited CHEER_TTL, and placed ones
 * whose round has passed (played once) or that are PLAYED_BY old (played,
 * even if reports stopped meanwhile), then gives each waiting cheer the
 * next free round after this one that it can take off in before CHEER_TTL;
 * one with none waits on. `cheers`: [{ id, arc, at, from, round }], changed
 * in place; returns whether anything changed.
 */
export function beat(cheers, round, now) {
  const before = cheers.length;
  for (let i = cheers.length - 1; i >= 0; i--) {
    const c = cheers[i];
    if (expired(c, now) || (c.round !== null && ahead(c.from, round) > ahead(c.from, c.round))) cheers.splice(i, 1);
  }
  let changed = cheers.length !== before;
  const used = new Set(cheers.filter((c) => c.round !== null).map((c) => c.round));
  for (const c of cheers) {
    if (c.round !== null) continue;
    for (let j = 1; j < ROUNDS; j++) {
      if (now + j * ROUND_MS + TAKE_OFF > c.at + CHEER_TTL) break; // later rounds take off later still
      const q = (round + j) % ROUNDS;
      if (used.has(q)) continue;
      c.from = round;
      c.round = q;
      used.add(q);
      changed = true;
      break;
    }
  }
  return changed;
}

/**
 * A render's greetings, cheers and finish jumps, `cheers` changed in place.
 * Drops those whose creature has left `strip` ([{ id, status }], in strip
 * order) or fallen asleep (a finisher's own jump is kept: finishing can mean
 * going idle), waiting ones that waited CHEER_TTL and placed ones PLAYED_BY
 * old (a placed one plays out first);
 * then, while `live`, gives each creature in `finished` its own jump (a hop,
 * `finish: true`), and the awake direct neighbours of each creature in
 * `arrived` a hop and of each in `turned` a skip, all waiting from `now`.
 * Returns whether it added any: they need a new round probe.
 */
export function queueCheers(cheers, strip, arrived, turned, finished, now, live) {
  const status = new Map(strip.map((c) => [c.id, c.status]));
  for (let i = cheers.length - 1; i >= 0; i--) {
    const c = cheers[i];
    if (!status.has(c.id) || (status.get(c.id) === "idle" && !c.finish) || expired(c, now)) cheers.splice(i, 1);
  }
  if (!live) return false;
  const waiting = cheers.length;
  strip.forEach((c, i) => {
    if (finished.has(c.id)) cheers.push({ id: c.id, arc: "hop", at: now, from: null, round: null, finish: true });
    const arc = arrived.has(c.id) ? "hop" : turned.has(c.id) ? "skip" : null;
    if (arc) for (const id of neighbours(strip, i)) cheers.push({ id, arc, at: now, from: null, round: null });
  });
  return cheers.length > waiting;
}

/** The finish jumps placed in `round` whose sparkle has not started (not marked). */
export function finishesIn(cheers, round) {
  return cheers.filter((c) => c.finish && c.round === round && !c.sparked);
}
