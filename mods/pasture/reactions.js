// What the strip does when agents change: who arrived, turned done, finished
// or went, and when the strip is settled enough for one-offs (greetings,
// cheers, the finish party) to play; who needs you and whether you have
// looked, the room the others make for the line-up, and the trips creatures
// take: to the line-up and back, walking in from the nearer edge, and waving
// and walking off it. Pure: runs in Herdr and in Node
// (`scripts/pasture-check.js` checks it).

export const SETTLE_MS = 5000; // ms after the strip starts before one-offs play (greetings, cheers, walk-in, walk-out, finish party)

/**
 * Remembers each agent's status in `prev` (Map address -> status, changed in
 * place) and says what changed since: `arrived` (new addresses), `turned`
 * (now done, before not: its neighbours cheer), `finished` (working before,
 * now done, or idle while its tab is on screen, `onScreen` from withFocus: it
 * jumps; Herdr turns done into idle once the tab is shown, so pane focus is
 * not asked), and `gone` (Map address -> last status of each agent no longer
 * in `list`, forgotten).
 */
export function statusChanges(prev, list) {
  const arrived = new Set();
  const turned = new Set();
  const finished = new Set();
  const seen = new Set();
  for (const a of list) {
    const before = prev.get(a.address);
    if (before === undefined) arrived.add(a.address);
    else {
      if (a.status === "done" && before !== "done") turned.add(a.address);
      if (before === "working" && (a.status === "done" || (a.status === "idle" && a.onScreen))) finished.add(a.address);
    }
    seen.add(a.address);
    prev.set(a.address, a.status);
  }
  const gone = new Map();
  for (const [address, status] of prev) {
    if (seen.has(address)) continue;
    gone.set(address, status);
    prev.delete(address);
  }
  return { arrived, turned, finished, gone };
}

/**
 * `list` (agents()) with `focused` meaning you are in that agent's pane: its address is the focused
 * terminal (`f`, Herdr's focused(), may be null: then nobody), and
 * `onScreen` meaning its tab is the shown one (`a.tab === f.tab`; nobody when `f` is null).
 * AgentInfo.focused is not that: it is true for each tab's own focused pane, shown or not. Nor is
 * `f.agent`: when the focused pane has no agent, it can name the first agent in the list.
 * Returns new entries; Herdr's list is left as it was.
 */
export function withFocus(list, f) {
  const terminal = f?.terminal ?? null;
  return list.map((a) => ({ ...a, focused: a.address === terminal, onScreen: !!f && a.tab === f.tab }));
}

/** Whether one-offs may play: measured and drawn now and last render, SETTLE_MS after start, creatures already on it. */
export function stripLive({ measured, drawn, wasReady, placed, now, born }) {
  return measured && drawn && wasReady && placed > 0 && now - born >= SETTLE_MS;
}

/**
 * Whether a creature that just arrived walks in: whenever one-offs are live (`stripLive(s)`), and on an
 * empty settled strip (placed 0, measured, drawn, wasReady, SETTLE_MS since start) for an agent whose
 * state changed at or after the strip started (`since !== null && since >= s.born`), so a Herdr
 * restart's agents simply appear.
 */
export function walksIn(s, since) {
  if (stripLive(s)) return true;
  return stripLive({ ...s, placed: 1 }) && s.placed === 0 && since !== null && since >= s.born;
}

/** The strip edge nearer to a creature whose lane left is `left`: -boxW when its middle (left + boxW / 2) is left of width / 2, else width. */
export function nearerEdge(left, boxW, width) {
  return left + boxW / 2 < width / 2 ? -boxW : width;
}

export const TRIP_SPEED = 42;   // px/s, every trip (today's peak walking speed, docs/decisions/pasture-walk.md)
export const TRIP_MIN_MS = 200; // the shortest trip

export const LONG_WAIT_MS = 10 * 60_000; // how long an agent needs you before its creature shows a long wait

const waitedLong = (n, now) => now - n.at >= LONG_WAIT_MS;

/**
 * Who needs you and whether you have looked: `needs` (Map address -> { at, seen, here, long }, changed in
 * place) for this render's `list` ([{ address, status, since, focused }], `focused` from withFocus: you
 * are in its pane). An agent seen blocked with no entry starts a spell at `since ?? now`, seen if
 * focused. One still blocked becomes seen once focused. An entry whose agent is not blocked, or gone, is
 * dropped, so needing you again starts unseen.
 * `long`: it has needed you for LONG_WAIT_MS. The first render to find that makes it unseen again, once a
 * spell, unless you were in its pane: `here`, as of the last render, since you may have left between the
 * moment and this render. A spell first seen when already long starts long, so it does not come back.
 */
export function trackNeeds(needs, list, now) {
  const blocked = new Set();
  for (const a of list) {
    if (a.status !== "blocked") continue;
    blocked.add(a.address);
    const here = !!a.focused;
    const n = needs.get(a.address);
    if (!n) {
      const at = a.since ?? now;
      needs.set(a.address, { at, seen: here, here, long: waitedLong({ at }, now) });
      continue;
    }
    if (!n.long && waitedLong(n, now)) {
      n.long = true;
      n.seen = n.here;
    }
    n.here = here;
    if (here) n.seen = true;
  }
  for (const address of [...needs.keys()]) if (!blocked.has(address)) needs.delete(address);
}

/**
 * A click on `address`'s creature at `now`: seen, if it needs you. When its wait turned long since the last
 * render, this is already the look it would come back for. Returns whether that changed anything.
 */
export function lookAt(needs, address, now) {
  const n = needs.get(address);
  if (!n) return false;
  const turned = !n.long && waitedLong(n, now);
  if (n.seen && !turned) return false;
  if (turned) n.long = true;
  n.seen = true;
  return true;
}

/** Whether the strip blinks: anyone needs you and has not been looked at. */
export function blinks(needs) {
  for (const n of needs.values()) if (!n.seen) return true;
  return false;
}

export const SLOT = 60; // narrowest room one creature gets; places in the line-up are this far apart

/**
 * The home slots of `n` creatures on screen (n >= 1) in `usable` px while `k` of them wait in line
 * (lineUp's length): { start, slot }, creature i's slot starting at start + i * slot. Homes start after
 * the line (k places SLOT apart), but never so far that a slot gets narrower than `boxW` (a creature's
 * box); with nobody in line, start 0 and slot usable / n.
 */
export function homeSlots(usable, n, k, boxW) {
  const start = Math.min(k * SLOT, Math.max(0, usable - n * boxW));
  return { start, slot: (usable - start) / n };
}

/** The line-up: unseen addresses in `shown` (a Set), by `at`, then address (string order). */
export function lineUp(needs, shown) {
  const line = [];
  for (const [address, n] of needs) if (!n.seen && shown.has(address)) line.push(address);
  return line.sort((p, q) => needs.get(p).at - needs.get(q).at || (p < q ? -1 : p > q ? 1 : 0));
}

/**
 * The trip a creature should be on: `trip` (or null), `forward` (it belongs in the line-up), `n` (a new
 * trip's number). Same object while the side holds; null when home with no trip; a new
 * { side, stage: "wait", via, ms, n, arriveAt } when the side changes, `via` = where the old trip was
 * heading (its `to` in go/there, else its `from`), `ms` = the old trip's ms, `arriveAt` = when the old
 * slide ends (all undefined without one).
 */
export function steer(trip, forward, n) {
  const side = forward ? "forward" : "home";
  if (trip ? trip.side === side : !forward) return trip ?? null;
  const via = !trip ? undefined : trip.stage === "go" || trip.stage === "there" ? trip.to : trip.from;
  return { side, stage: "wait", via, ms: trip?.ms, n, arriveAt: trip?.arriveAt };
}

/**
 * The trip a creature on screen takes, from its `old` one (see steer). `appear` when it only now comes on
 * screen or the strip only now shows: no walk, so one in line stands there (stage "there", `old` if it
 * already does) and any other has no trip.
 */
export function tripFor(old, forward, n, appear) {
  if (!appear) return steer(old, forward, n);
  if (!forward) return null;
  return old?.side === "forward" && old.stage === "there" ? old : { side: "forward", stage: "there", n };
}

/**
 * The trip of a creature whose agent ended, from its `old` one (or undefined) at `now`: it waits where
 * it was heading, at the old pace, and until the old slide would have ended (`until`, only when that is
 * still to come), so it does not wave while it is still carried along.
 */
export function leaveTrip(old, n, now) {
  const trip = { side: "out", stage: "wait", n, ms: old?.ms };
  if (old?.arriveAt > now) trip.until = old.arriveAt;
  return trip;
}

/** How long a leaver waiting on its old slide (see leaveTrip) has to go at `now`, in ms; 0 for any other trip. */
export function stillSliding(trip, now) {
  return trip?.side === "out" && trip.stage === "wait" && trip.until > now ? trip.until - now : 0;
}

/**
 * A trip's next stage on `event`: "laid" (its probe was laid out), "arrived" (its walk's time is up),
 * "waved" (a leaver's wave is over).
 *   wait --laid--> set --laid--> go --arrived--> there (forward) | null (home: the trip is over)
 *   wait --laid--> wave --waved--> set --laid--> go --arrived--> null (out: the creature is gone)
 * A walk-in starts at set. Any other pairing returns `trip` unchanged (a stale report). Returns a new
 * object on a change.
 */
export function tripNext(trip, event) {
  if (!trip) return trip;
  if (event === "laid" && trip.stage === "wait") return { ...trip, stage: trip.side === "out" ? "wave" : "set" };
  if (event === "waved" && trip.stage === "wave") return { ...trip, stage: "set" };
  if (event === "laid" && trip.stage === "set") return { ...trip, stage: "go" };
  if (event === "arrived" && trip.stage === "go") return trip.side === "forward" ? { ...trip, stage: "there" } : null;
  return trip;
}

/**
 * The trip of a creature whose walk just ended at `there`: home to its own spot through the usual
 * stages (wait, set, go), in the walk pose throughout (`from` set so `steer` turns it around from there).
 */
export function homeTrip(there, n) {
  return { side: "home", stage: "wait", via: there, from: there, n, walked: true };
}

/**
 * A lane's slide for this render, from its last one `old` (or undefined): the lane's left is `left`, its
 * transition takes `ms` (0: none, it stands there at once). Unchanged while it keeps its target; on a new
 * one the native transition starts over from where the lane has got to.
 */
export function slideTo(old, left, ms, now) {
  if (old && old.to === left && ms > 0) return old;
  return { from: old && ms > 0 ? slideAt(old, now) : left, to: left, at: now, ms };
}

/** Where a lane on `slide` is at `now`, taken as linear (trips are; the 360 ms lane ease is close enough). */
export function slideAt({ from, to, at, ms }, now) {
  return now - at >= ms ? to : from + ((to - from) * (now - at)) / ms;
}

/** How long a trip from `from` to `to` (px) takes at TRIP_SPEED, at least TRIP_MIN_MS. */
export function tripMs(from, to) {
  return Math.max(TRIP_MIN_MS, Math.ceil((Math.abs(to - from) * 1000) / TRIP_SPEED));
}

/**
 * The body's pose: on a trip, "wave" in stage there (or wave), "walk" in set/go (and in a leaver's wait
 * while its old slide goes on, see leaveTrip, or a walk-home trip, `walked`), the status pose in wait;
 * otherwise working "walk", blocked "stand", done "sit", anything else "sleep". A blocked one that has
 * waited long (`long`, trackNeeds) sits instead of standing, and in stage there instead of waving.
 */
export function pose(status, trip, long = false) {
  if (trip?.stage === "wave" || (trip?.stage === "there" && !long)) return "wave";
  if (trip?.stage === "set" || trip?.stage === "go" || trip?.until !== undefined || trip?.walked) return "walk";
  return status === "working" ? "walk" : status === "blocked" ? (long ? "sit" : "stand") : status === "done" ? "sit" : "sleep";
}
