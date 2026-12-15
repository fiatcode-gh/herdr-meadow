// Pasture: a strip of small pixel creatures, one per agent. A creature's pose
// says what its agent is doing, by shape rather than colour:
//   working  walks its own stretch of its lane, at its own pace, now and then a small skip
//   blocked  stands still, facing front, with a "!" bubble, hopping every few seconds;
//            until you look at it (go to its pane or click it) it walks to the left
//            end of the strip, lines up there with others waiting, and waves, and
//            the strip's top edge blinks; meanwhile the others move over to make
//            room for the line
//   done     sits with a check-mark bubble, hopping now and then
//   idle     sleeps, eyes closed, with a floating "z"
// Each agent keeps one species for as long as it keeps its address. Click a
// creature to focus its agent; hover for its name and space. A new agent's
// creature walks in from the nearer edge of the strip; an ended agent's waves
// once and walks off the nearer edge. Neither happens while the strip starts
// or comes back: then creatures simply appear and go.
//
// Behind them, the sky follows the local clock (dawn, day, dusk, night: a sun
// or moon crossing the strip, stars at night) with clouds drifting by, and the
// weather from Open-Meteo where the user is: `pasture.json` in the app's
// folder, the person's own file, never shipped with the mod. Without it there
// is no weather and no request.
//
// Every movement is native (`loop`, `frames`, `transition`). No two creatures
// are ever in the air at once: their hops take turns on one schedule
// (hops.js). Creatures greet a newcomer and cheer a neighbour whose agent
// finishes: one hop or skip each, played once (hops.js). The finisher itself
// jumps once, with a sparkle behind it at the top (reactions.js says who
// finished: working to done, or to idle while its tab is on screen). The one
// timer ticks once a minute for the clock and, every 30 minutes of that, the
// weather; it stops while the window is hidden or the strip is switched off.

import { View, div, image, PathBuilder, Background } from "gpui-kit";
import { agents, focused, spaces, run, theme, settings, checking, layoutOptions, readTextFile, appHome, setShared, window as appWindow } from "herdr";
import { hash } from "./hash.js";
import { walkRungs, walkSwing, WALK_EASING } from "./walk.js";
import { hopSlots, airFrames, AIR_TEXT, AIR_LINES, FRAME_MS, ROUND_TEXT, ROUND_MS, ROUNDS, TAKE_OFF, cheerSlot, beat, queueCheers, finishesIn } from "./hops.js";
import { statusChanges, withFocus, stripLive, trackNeeds, lookAt, blinks, lineUp, homeSlots, SLOT, tripFor, leaveTrip, stillSliding, tripNext, tripMs, pose, walksIn, nearerEdge } from "./reactions.js";

const ART = "mods/pasture/art";
const SKY_ART = `${ART}/sky`;
const SPECIES = ["puff", "capling", "noodle", "wisp", "nook", "sprig", "flap"];

const PX = 2;                 // screen px per art pixel
const BODY = 16 * PX;         // a creature, 16x16 art
const BUBBLE = 12 * PX;       // speech bubble, 12x12 art
const Z = 7 * PX;             // the big "z", 7x7 art
const Z_SMALL = 6 * PX;       // the small "z", 6x6 art
const BUBBLE_X = 15 * PX;     // bubbles start at the creature's last column, so its tail touches the head without covering it
const BOX_W = BUBBLE_X + BUBBLE;
const BOX_H = 42;             // a 44 px block less its border
const BODY_Y = BOX_H - BODY - 1;
const CHIP_W = 44;            // room kept for the "+N" chip
const JOIN_SPEED = 28;        // px per second while stepping onto its walk
const STEP_MS = 560;          // one full trot cycle (two frames)
const PROBE_PAD = 1;          // keeps a walk probe wider than nothing
const SPARK_W = 20 * PX;      // the finish sparkle, 20x12 art
const SPARK_H = 12 * PX;
const SPARK_X = Math.round((BODY - SPARK_W) / 2);  // centred on the body
const SPARK_Y = BODY_Y - AIR_LINES * PX;           // at the body's highest point
const SPARK_AT = TAKE_OFF + 2 * FRAME_MS;          // ms from the jump's round start to the sparkle
const SPARK_A_MS = 4 * FRAME_MS;                   // its first picture
const SPARK_B_MS = 5 * FRAME_MS;                   // its second
const WAVE_MS = 700;          // a full wave (two frames, swapped like the trot)
const OUT_WAVE_MS = 2 * WAVE_MS; // a leaver's goodbye: it waves once (two swaps)
const BLINK_MS = 1000;        // the needs-you edge: on half of it, off the other half
const EDGE_H = PX;            // that edge's height, one art pixel
const SHUFFLE_MS = tripMs(0, SLOT); // moving up one place in the line-up
const LANE_EASE = { duration: 360, easing: "ease-out" }; // a lane's slide to its new spot when the strip changes

const RANK = { blocked: 0, done: 1, working: 2, idle: 3 };
const WORD = { working: "working", blocked: "needs you", done: "done", idle: "idle" };

const GRASS = "#1fb58a";
const MINUTE = 60_000;
const WEATHER_EVERY = 30 * MINUTE;

// Minutes into the day where each part of it starts, and when the sun and the
// moon are up. Near the equator these hardly move through the year.
const DAWN = 4 * 60 + 45;
const DAY = 6 * 60 + 15;
const DUSK = 17 * 60 + 30;
const NIGHT = 19 * 60;
const SUN = [5 * 60 + 15, 18 * 60 + 30];
const MOON = [18 * 60 + 45, 5 * 60];

// Top and bottom of the sky gradient: clear, and under cloud.
const SKY = {
  dawn: ["#56b4e918", "#e69f0024"],
  day: ["#56b4e930", "#56b4e906"],
  dusk: ["#cc79a72c", "#e69f0020"],
  night: ["#14161b90", "#56b4e90c"],
};
const GREY_SKY = {
  dawn: ["#9aa3b220", "#e69f0014"],
  day: ["#9aa3b230", "#9aa3b208"],
  dusk: ["#9aa3b224", "#cc79a714"],
  night: ["#14161b98", "#6b728010"],
};
const CLOUDS = [
  { art: "cloud-a", w: 14, h: 5 },
  { art: "cloud-b", w: 10, h: 4 },
  { art: "cloud-c", w: 18, h: 6 },
];

/** Open-Meteo's WMO weather codes, as the few kinds the strip can show. */
function weatherKind(code) {
  if (code === 0 || code === 1) return "clear";
  if (code === 2 || code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 && code <= 99) return "storm";
  return null;
}

function phaseAt(minutes) {
  if (minutes < DAWN || minutes >= NIGHT) return "night";
  if (minutes < DAY) return "dawn";
  if (minutes < DUSK) return "day";
  return "dusk";
}

/** How far through [start, end) the clock is (0..1), wrapping past midnight; null outside it. */
function through(minutes, [start, end]) {
  const span = (end - start + 1440) % 1440;
  const gone = (minutes - start + 1440) % 1440;
  return gone < span ? gone / span : null;
}

function agentName(a) {
  return a.pane_name || a.title || a.program?.name || a.app || a.address;
}

const sprite = (file, w, h) => image(`${ART}/${file}.svg`).absolute().w(w).h(h);
const skySprite = (file, w, h) => image(`${SKY_ART}/${file}.svg`).absolute().w(w).h(h);
const zoom = () => Number(settings()?.zoom) || 1;

export default class Pasture extends View {
  init(_props, cx) {
    this.width = 0;
    this.height = BOX_H;
    this.prev = new Map();   // address -> last status seen
    this.airs = new Map();   // frames for a creature's hops, by their slots (see hopFrames)
    this.species = this.savedPairs("species", (s) => SPECIES.includes(s));
    this.rests = this.savedPairs("rests", (f) => Number.isFinite(f) && f >= 0 && f <= 1); // address -> where its creature last stopped, 0..1 along its lane
    this.walks = new Map();  // address -> the walk its creature is on (see walkFor)
    this.still = new Set();  // addresses whose creature has just stopped: drawn there at once
    this.placed = new Set(); // addresses whose creature was on screen last render
    this.minutes = this.clockMinutes();
    this.clock = null;
    this.place = null;       // { latitude, longitude } from pasture.json
    this.weather = null;     // { at, code, url } from the last answer, null when it failed
    this.asked = 0;          // when the last request went out
    this.rect = PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();
    this.cheers = [];        // greetings, cheers and finish jumps, waiting or placed: { id, arc, at, from, round, finish?, sparked? } (see cheer)
    this.beats = 0;          // which round probe is current (see roundProbe)
    this.beatSeen = -1;      // the round probe that has reported at least once
    this.sparkles = new Map(); // address -> { token, frame: "a" | "b" } while its finish sparkle shows
    this.ready = false;      // the last render showed the strip
    this.rungs = new Map();  // address -> its walk's rung last render (see walkRungs)
    this.needs = new Map();  // address -> { at, seen } while its agent needs you (reactions.js trackNeeds)
    this.trips = new Map();  // address -> the trip its creature is on: walk-in, to the line-up or back (see creature)
    this.tripN = 0;          // the last trip's number, so each trip's probes have their own ids
    this.leaving = new Map(); // address -> { trip, species, status, x, slotW, left }: creatures walking off after their agent ended
    this.spots = new Map();  // address -> { x, slotW, left }: its slot and lane left last render (what a leaver starts from)
    this.born = Date.now();
    if (checking()) return;
    // Notifications (meadow-toast) and the Agents list (meadow-sidebar) show an agent's creature;
    // they read the species from here.
    setShared("pasture.species", Object.fromEntries(this.species));
    this.startClock(cx);
    cx.spawn(async (cx) => {
      this.place = await this.readPlace();
      const saved = this.load("weather");
      if (this.place && saved?.url === this.weatherUrl() && Date.now() - saved.at < WEATHER_EVERY) {
        this.weather = saved;
        this.asked = saved.at;
      }
      this.askWeather(cx);
      cx.notify();
    });
  }

  /** Saved address -> value pairs under `key`; anything malformed is dropped and starts afresh. */
  savedPairs(key, valid) {
    const saved = this.load(key);
    if (Array.isArray(saved) && saved.every((e) => Array.isArray(e) && typeof e[0] === "string" && valid(e[1]))) return new Map(saved);
    if (saved !== null && !checking()) localStorage.removeItem(key);
    return new Map();
  }

  load(key) {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      return null;
    }
  }

  clockMinutes(date = new Date()) {
    return date.getHours() * 60 + date.getMinutes();
  }

  /** The person's place, from `<app folder>/pasture.json`: { "name", "latitude", "longitude" }. */
  async readPlace() {
    try {
      const c = JSON.parse((await readTextFile(`${appHome()}/pasture.json`)) ?? "null");
      if (Number.isFinite(c?.latitude) && Number.isFinite(c?.longitude)) return { latitude: c.latitude, longitude: c.longitude };
    } catch {}
    return null;
  }

  weatherOn() {
    return layoutOptions().weather !== false;
  }

  /** The strip is on screen: the window is showing and the Creatures switch is on. */
  drawn() {
    return appWindow()?.visible !== false && layoutOptions().creatures !== false;
  }

  weatherUrl() {
    const { latitude, longitude } = this.place;
    return `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=weather_code&timezone=auto`;
  }

  /** Once a minute: move the sun on, and every half hour ask about the weather. Stops while not drawn; render restarts it. */
  startClock(cx) {
    this.clock = cx.timer.every(MINUTE, (cx) => {
      if (!this.drawn()) {
        this.clock?.cancel();
        this.clock = null;
        return;
      }
      this.minutes = this.clockMinutes();
      this.askWeather(cx);
      cx.notify();
    });
  }

  /**
   * Asks Open-Meteo for the current weather when the last request is half an
   * hour old. fetch takes no timeout or abort option (the runtime gives up on
   * an unreachable host by itself); only the newest request's answer is kept.
   */
  askWeather(cx) {
    if (checking() || !this.place || !this.weatherOn() || !this.drawn()) return;
    const now = Date.now();
    if (now - this.asked < WEATHER_EVERY) return;
    const url = this.weatherUrl();
    this.asked = now;
    cx.spawn(async (cx) => {
      let code = null;
      try {
        const r = await fetch(url);
        if (r.ok) code = (await r.json())?.current?.weather_code ?? null;
      } catch {}
      if (this.asked !== now) return;
      // No answer: back to the plain sky rather than an old guess.
      this.weather = Number.isInteger(code) ? { at: now, code, url } : null;
      localStorage.setItem("weather", JSON.stringify(this.weather));
      cx.notify();
    });
  }

  /**
   * Remembers each agent's last status and says what changed (reactions.js
   * `statusChanges`); an agent that has gone is forgotten with its resting spot.
   */
  track(list) {
    const changes = statusChanges(this.prev, list);
    for (const address of changes.gone.keys()) this.rests.delete(address);
    return changes;
  }

  /**
   * Greetings, cheers and finish jumps: a newcomer's awake neighbours each hop
   * once, a finisher jumps once and its awake neighbours, when it is done, each
   * do a small skip (hops.js `queueCheers`). They wait in `this.cheers` until
   * the round probe gives them a free cheer slot (hops.js `beat`); one whose
   * creature has gone or fallen asleep (not a finisher's own jump), or that
   * waited too long, is dropped, and none are kept, nor sparkles shown, while
   * the strip is not drawn.
   */
  cheer(shown, arrived, turned, finished, live, drawn) {
    if (!drawn) {
      this.cheers = [];
      this.sparkles.clear();
      return;
    }
    const strip = shown.map((a) => ({ id: a.address, status: a.status }));
    // New one-offs get a new probe, which reports as soon as it is laid out.
    if (queueCheers(this.cheers, strip, arrived, turned, finished, Date.now(), live)) this.beats++;
  }

  /**
   * A finisher's sparkle, from the report of its jump's round: two pictures
   * behind the body at its highest point, swapped by timers. A newer sparkle
   * for the same creature, or the strip going away, makes these timers stale.
   */
  spark(id, cx) {
    const token = {};
    const mine = () => this.sparkles.get(id)?.token === token;
    cx.timer.after(SPARK_AT, (cx) => {
      if (!this.drawn()) return;
      this.sparkles.set(id, { token, frame: "a" });
      cx.notify();
      cx.timer.after(SPARK_A_MS, (cx) => {
        if (!mine()) return;
        this.sparkles.get(id).frame = "b";
        cx.notify();
        cx.timer.after(SPARK_B_MS, (cx) => {
          if (!mine()) return;
          this.sparkles.delete(id);
          cx.notify();
        });
      });
    });
  }

  /**
   * Gives each new agent a species: the one its address hashes to, or the next
   * one no agent on screen has yet, so a few agents rarely look alike. Kept,
   * so an agent never changes species while it has its address.
   */
  assignSpecies(list) {
    const taken = new Set(list.map((a) => this.species.get(a.address)).filter(Boolean));
    let added = false;
    for (const a of list) {
      if (this.species.has(a.address)) continue;
      const h = hash(a.address);
      let pick = SPECIES[h % SPECIES.length];
      for (let i = 0; i < SPECIES.length; i++) {
        const s = SPECIES[(h + i) % SPECIES.length];
        if (!taken.has(s)) {
          pick = s;
          break;
        }
      }
      this.species.set(a.address, pick);
      taken.add(pick);
      added = true;
    }
    if (!added || checking()) return;
    if (this.species.size > 64) {
      const here = new Set(list.map((a) => a.address));
      for (const address of [...this.species.keys()]) if (!here.has(address)) this.species.delete(address);
    }
    localStorage.setItem("species", JSON.stringify([...this.species]));
    setShared("pasture.species", Object.fromEntries(this.species));
  }

  render(cx) {
    const drawn = this.drawn();
    const weatherOn = this.weatherOn();
    if (!checking() && !this.clock && drawn) {
      this.minutes = this.clockMinutes();
      this.startClock(cx);
    }
    this.askWeather(cx);
    const t = theme();
    // You are in an agent's pane only when Herdr's focused() names it:
    // AgentInfo.focused is true for each tab's own focused pane, shown or not.
    const list = withFocus(agents(), focused());
    const { arrived, turned, finished, gone } = this.track(list);
    trackNeeds(this.needs, list, Date.now());
    this.assignSpecies(list);

    // Until the block reports its real width, the sky is drawn at a guess
    // but no creature is placed, so none slides in from the wrong spot.
    const measured = this.width > 0;
    const width = this.width || 600;
    const fits = Math.max(1, Math.floor(width / SLOT));
    let shown = list;
    let hidden = [];
    if (list.length > fits) {
      // Keep the ones that need attention; the rest go into "+N".
      const room = Math.max(1, Math.floor((width - CHIP_W) / SLOT));
      const keep = new Set(
        list
          .map((a, i) => ({ a, i }))
          .sort((x, y) => RANK[x.a.status] - RANK[y.a.status] || x.i - y.i)
          .slice(0, room)
          .map((x) => x.a.address),
      );
      shown = list.filter((a) => keep.has(a.address));
      hidden = list.filter((a) => !keep.has(a.address));
    }

    const usable = hidden.length ? width - CHIP_W : width;
    // Stand on the bottom edge whatever the block's height.
    const top = Math.max(0, this.height - BOX_H);
    const spaceNames = new Map(spaces().map((s) => [s.id, s.name]));
    const phase = phaseAt(this.minutes);
    const kind = weatherOn && this.weather ? weatherKind(this.weather.code) : null;

    // One-offs play only on a strip already showing creatures, not as it starts or comes back.
    const wasReady = this.ready;
    const strip = { measured, drawn, wasReady, placed: this.placed.size, now: Date.now(), born: this.born };
    const live = stripLive(strip);
    // An ended agent's creature on screen waves and walks off (see leavers); one that comes back while leaving stays.
    for (const [id, status] of gone) {
      if (live && this.placed.has(id)) {
        this.leaving.set(id, {
          trip: leaveTrip(this.trips.get(id), ++this.tripN, Date.now()),
          species: this.species.get(id) ?? SPECIES[hash(id) % SPECIES.length],
          status,
          ...this.spots.get(id),
        });
      }
      this.trips.delete(id);
      this.spots.delete(id);
    }
    for (const id of arrived) {
      if (!this.leaving.has(id)) continue;
      this.leaving.delete(id);
      this.still.add(id);
    }
    this.cheer(shown, arrived, turned, finished, live, drawn);
    if (!drawn) {
      this.trips.clear();
      this.leaving.clear();
    }
    this.ready = measured && drawn;

    return div()
      .id("pasture")
      .relative()
      .size_full()
      .overflow_hidden()
      .on_size_change((size, cx) => {
        const w = Math.round(size.width / zoom());
        const h = Math.round(size.height / zoom());
        if (w !== this.width || h !== this.height) {
          this.width = w;
          this.height = h;
          cx.notify();
        }
      })
      .child(this.sky(width, phase, kind))
      .child(this.clouds(width, phase, kind))
      .when(kind !== null, (el) => el.child(this.weatherLayer(width, kind)))
      .child(this.ground(width))
      .when(measured, (el) => {
        const { home, forward } = shown.length
          ? this.creatures(shown, usable, top, spaceNames, cx, !wasReady, arrived, strip)
          : { home: [this.empty(width, top)], forward: [] };
        return el.children([...home, ...this.leavers(top, cx), ...forward]).when(hidden.length > 0, (el) => el.child(this.chip(hidden, t, top)));
      })
      .when(this.cheers.length > 0, (el) => el.child(this.roundProbe()))
      .when(drawn && blinks(this.needs), (el) =>
        el.child(
          // Overshooting 0..1 makes the native fade a near-instant swap, as the trot does.
          div().id("needs-blink").absolute().top(0).left(0).w_full().h(EDGE_H).bg(t.blocked).loop("opacity", { from: -30, to: 31, period: BLINK_MS, easing: "linear" }),
        ),
      );
  }

  /**
   * The creatures on screen, as `home` (drawn first) and `forward` (the
   * line-up, drawn above the others and above leavers), sharing `usable` px;
   * a walk or a trip is forgotten once its creature is off screen and not
   * leaving. Creatures that need you and have not been looked at go to the
   * line-up at the left end (reactions.js `lineUp`), and while anyone waits
   * there every creature's home slot starts after the line (reactions.js
   * `homeSlots`): the others slide over as when an agent joins or leaves,
   * walkers keep walking in their new lanes. One that comes on screen, or a
   * strip that only now shows (`snap`), puts it there at once, and one no
   * longer in line simply stands at home (reactions.js `tripFor`). No trip is
   * kept while the strip is not drawn. A new agent's creature (`arrived`)
   * walks in from the nearer edge to its spot or place in line when
   * reactions.js `walksIn` says so for `strip`; one whose agent came back
   * while it was leaving stays where it is.
   */
  creatures(shown, usable, top, spaceNames, cx, snap, arrived, strip) {
    const placed = new Set(shown.map((a) => a.address));
    const line = lineUp(this.needs, placed);
    const { start, slot } = homeSlots(usable, shown.length, line.length, BOX_W);
    const rungs = walkRungs(shown.map((a) => a.address), this.rungs);
    const hops = hopSlots(shown.map((a) => ({ id: a.address, status: a.status })));
    const airs = new Map();
    const home = [];
    const forward = [];
    shown.forEach((a, i) => {
      const id = a.address;
      const fresh = !this.placed.has(id);
      const k = line.indexOf(id);
      const x = Math.round(start + i * slot);
      let trip = null;
      // `still` here: it came back while leaving (see render), so it stays put.
      if (arrived.has(id) && fresh && !this.still.has(id) && walksIn(strip, a.since)) {
        const { rest } = this.spotOf(id, x, slot);
        trip = { side: k >= 0 ? "forward" : "home", stage: "set", via: nearerEdge(rest, BOX_W, this.width), n: ++this.tripN };
      } else if (strip.drawn) {
        const old = this.trips.get(id) ?? null;
        trip = tripFor(old, k >= 0, this.tripN + 1, fresh || snap);
        if (trip && trip !== old) this.tripN++;
      }
      if (trip) this.trips.set(id, trip);
      else this.trips.delete(id);
      // Its repeated hops (paused on a trip; their slots stay its own) and its placed greetings and cheers, by slot.
      const events = [
        ...(trip ? [] : hops.get(id) ?? []),
        ...this.cheers.filter((c) => c.id === id && c.round !== null).map((c) => ({ slot: cheerSlot(c.round), arc: c.arc })),
      ].sort((p, q) => p.slot - q.slot);
      const el = this.creature(a, {
        x,
        slotW: slot,
        top,
        spaceNames,
        fresh,
        rung: rungs.get(id),
        frames: this.hopFrames(events, airs),
        trip,
        lineX: k >= 0 ? k * SLOT : null,
        snap,
        cx,
      });
      if (trip?.side === "forward") forward[k] = el;
      else home.push(el);
    });
    for (const map of [this.walks, this.still]) for (const address of [...map.keys()]) if (!placed.has(address) && !this.leaving.has(address)) map.delete(address);
    for (const map of [this.trips, this.spots]) for (const address of [...map.keys()]) if (!placed.has(address)) map.delete(address);
    this.placed = placed;
    this.rungs = rungs;
    this.airs = airs;
    return { home, forward: forward.filter(Boolean) };
  }

  /** The creatures walking off after their agent ended, from where they last stood (see creature). */
  leavers(top, cx) {
    return [...this.leaving].map(([id, rec]) =>
      this.creature({ address: id, status: rec.status }, { x: rec.x, slotW: rec.slotW, top, fresh: false, frames: null, trip: rec.trip, leaving: rec, cx }),
    );
  }

  /** The spacer frames for a creature's hops (`events`: [{ slot, arc }]), the same list while they stay the same; null for none. */
  hopFrames(events, airs) {
    if (!events?.length) return null;
    const key = events.map((e) => `${e.slot}${e.arc}`).join(" ");
    const frames = airs.get(key) ?? this.airs.get(key) ?? airFrames(events);
    airs.set(key, frames);
    return frames;
  }

  /**
   * The walk an agent's creature is on, moved on for this render. A native
   * loop follows one clock shared by every loop, not the moment it was added,
   * and nothing reads where it has got to. So a hidden probe loops its width
   * the same way and reports it: at the start, to step the creature from where
   * it stands onto the moving loop; at the stop, to leave it where it is. A
   * transition only eases changes made after it is set, so the offset back to
   * where the creature stood is put in place first, then given its slide.
   *   measure  standing still, probing where the loop is
   *   snap     looping, held back by that offset, set at once
   *   hold     looping, held back, the offset's slide now set
   *   walk     looping, the offset sliding to nothing
   *   stop     still looping, probing where it has got to (`before`: the stage it left)
   * The loop's shape (its stretch of the lane, its pace, its way round) comes from `walk.js`.
   */
  walkFor(id, walking, x, lane, rest, rung, fresh) {
    let walk = this.walks.get(id);
    if (!walking) {
      if (walk?.stage === "measure") this.walks.delete(id);
      else if (walk && walk.stage !== "stop") {
        walk.before = walk.stage;
        walk.stage = "stop";
      }
      return this.walks.get(id);
    }
    if (!walk) {
      // A creature that only now comes on screen has nowhere to step from.
      walk = { stage: fresh ? "walk" : "measure", rest, offset: 0 };
      this.walks.set(id, walk);
    } else if (walk.stage === "stop") {
      walk.stage = walk.before;
    }
    ({ from: walk.from, to: walk.to, period: walk.period } = walkSwing(id, x, lane, rung));
    walk.x = x;
    walk.lane = lane;
    return walk;
  }

  /** The probe's report: where `id`'s walk loop is now. */
  probed(id, at, cx) {
    const walk = this.walks.get(id);
    // Reports from a frame drawn before the last change are stale.
    if (!walk || walk.shown !== walk.stage) return;
    if (walk.stage === "measure") {
      walk.offset = walk.rest - at;
      walk.join = Math.max(200, Math.round((Math.abs(walk.offset) / JOIN_SPEED) * 1000));
      walk.stage = "snap";
    } else if (walk.stage === "snap") {
      walk.stage = "hold";
    } else if (walk.stage === "hold") {
      walk.joinAt = Date.now();
      walk.stage = "walk";
    } else if (walk.stage === "stop") {
      // The part of the offset not yet slid away (the slide is linear) stays in the resting spot.
      const slid = walk.before === "walk" && walk.joinAt ? Math.min(1, (Date.now() - walk.joinAt) / walk.join) : 0;
      const there = at + walk.offset * (1 - slid);
      const leaving = this.leaving.get(id);
      if (leaving) {
        // A leaver waves and walks off from here; its agent is gone, so nothing is saved.
        leaving.left = Math.round(Math.min(walk.x + walk.lane, Math.max(walk.x, there)));
      } else {
        this.rests.set(id, walk.lane ? Math.min(1, Math.max(0, (there - walk.x) / walk.lane)) : 0);
        localStorage.setItem("rests", JSON.stringify([...this.rests].filter(([address]) => this.prev.has(address))));
      }
      this.walks.delete(id);
      this.still.add(id);
    } else {
      return;
    }
    cx.notify();
  }

  /** The time of day: a tinted gradient, the sun or the moon on its arc, stars at night. */
  sky(width, phase, kind) {
    const grey = kind !== null && kind !== "clear";
    const [from, to] = (grey ? GREY_SKY : SKY)[phase];
    const layer = div()
      .absolute()
      .top(0)
      .left(0)
      .size_full()
      .child(globalThis.window.paint_path(this.rect, Background.linear_gradient(180, from, to)).absolute().top(0).left(0).size_full());
    // Behind cloud the sun and moon are only a glow; behind rain, barely there.
    const veiled = !grey ? 1 : kind === "overcast" || kind === "fog" ? 0.4 : 0.2;
    const arc = (f, size) => ({
      left: Math.round(f * (width - size)),
      top: Math.round(24 - 20 * Math.sin(Math.PI * f)),
    });
    const sun = through(this.minutes, SUN);
    if (sun !== null) {
      const at = arc(sun, 9 * PX);
      layer.child(skySprite("sun", 9 * PX, 9 * PX).left(at.left).top(at.top).opacity(veiled));
    }
    const moon = through(this.minutes, MOON);
    if (moon !== null) {
      const at = arc(moon, 7 * PX);
      layer.child(skySprite("moon", 7 * PX, 7 * PX).left(at.left).top(at.top).opacity(0.9 * veiled));
    }
    if (phase !== "night" || grey) return layer;
    const stars = [];
    for (let i = 0; i * 120 < width; i++) {
      const h = hash(`star${i}`);
      const star = skySprite("star", 3 * PX, 3 * PX)
        .left(i * 120 + (h % 90))
        .top(3 + ((h >>> 8) % 14))
        .opacity(0.45);
      // Every other star twinkles, each at its own pace.
      stars.push(i % 2 ? star : star.id(`star-${i}`).loop("opacity", { from: 0.1, to: 0.65, period: 2400 + ((h >>> 4) % 1600) }));
    }
    return layer.children(stars);
  }

  /**
   * A few clouds, each swinging slowly across its own stretch of sky (minutes
   * there and back, some starting each way). Under a grey sky, more and darker.
   */
  clouds(width, phase, kind) {
    const grey = kind !== null && kind !== "clear";
    const count = grey ? 6 : Math.min(4, Math.max(2, Math.round(width / 450)));
    const opacity = phase === "night" ? 0.35 : phase === "day" ? 0.8 : 0.65;
    const clouds = [];
    for (let i = 0; i < count; i++) {
      const h = hash(`cloud${i}`);
      const shape = CLOUDS[(i + (h % 3)) % CLOUDS.length];
      const w = shape.w * PX;
      const span = 120 + (h % 160);
      const start = Math.round((i * width) / count + ((h >>> 8) % 60)) - 40;
      const there = h & 1 ? [start, start + span] : [start + span, start];
      clouds.push(
        skySprite(grey ? `${shape.art}-dark` : shape.art, w, shape.h * PX)
          .id(`cloud-${i}`)
          .left(there[0])
          .top(1 + ((h >>> 4) % (grey ? 6 : 10)))
          .opacity(grey ? Math.min(1, opacity + 0.1) : opacity)
          .loop("left", { from: there[0], to: there[1], period: 240_000 + ((h >>> 12) % 240_000) }),
      );
    }
    return div().absolute().top(0).left(0).size_full().children(clouds);
  }

  /** Rain, drizzle, snow, fog or a storm, drawn behind the creatures. */
  weatherLayer(width, kind) {
    const layer = div().absolute().top(0).left(0).size_full();
    switch (kind) {
      case "drizzle":
        return layer.child(this.falling("drizzle", width, { gap: 34, art: "drizzle", w: 1, h: 2, step: 2, ms: 40, opacity: 0.45 }));
      case "rain":
        return layer.child(this.falling("rain", width, { gap: 16, art: "rain", w: 1, h: 3, step: 4, ms: 33, opacity: 0.5 }));
      case "storm":
        return layer
          .child(
            // A flash: the overshoot keeps it invisible except for a moment at
            // the top of each swing, about once every eleven seconds.
            div().id("flash").absolute().top(0).left(0).size_full().bg("#d4d8e0").opacity(0).loop("opacity", { from: -14, to: 0.3, period: 11_000, easing: "linear" }),
          )
          .child(this.falling("storm", width, { gap: 11, art: "rain", w: 1, h: 3, step: 4, ms: 25, opacity: 0.55 }));
      case "snow":
        return layer.child(
          div()
            .id("snow-sway")
            .absolute()
            .top(0)
            .left(-4)
            .size_full()
            .loop("left", { from: -4, to: 4, period: 5200 })
            .child(this.falling("snow", width, { gap: 26, art: "flake", w: 3, h: 3, small: "flake-small", step: 2, ms: 110, opacity: 0.8 })),
        );
      case "fog":
        return layer.child(this.fog(width));
      default:
        return layer;
    }
  }

  /**
   * Things falling forever. A loop swings back, which would send rain up
   * again, so the sheet of drops is moved by native text frames instead: a
   * spacer above it grows one `step`-high line per frame. The sheet repeats
   * every `CYCLE` px, so jumping back to the first frame looks like one more
   * step down.
   */
  falling(id, width, { gap, art, w, h, small, step, ms, opacity }) {
    const CYCLE = 48;
    const drops = [];
    for (let i = 0; i * gap < width; i++) {
      const r = hash(`${id}${i}`);
      const x = i * gap + (r % gap);
      const y = (r >>> 8) % CYCLE;
      const tiny = small && r & 2;
      const dw = (tiny ? 1 : w) * PX;
      const dh = (tiny ? 1 : h) * PX;
      for (const shift of [0, CYCLE]) drops.push(skySprite(tiny ? small : art, dw, dh).left(x).top(y + shift));
    }
    const lines = Array.from({ length: CYCLE / step }, (_, k) => "\n".repeat(k));
    return div()
      .absolute()
      .left(0)
      .top(-CYCLE - step)
      .w_full()
      .flex()
      .flex_col()
      .opacity(opacity)
      .child(div().id(`${id}-fall`).text_size(1).line_height(step).frames(lines, ms))
      .child(div().relative().w_full().h(2 * CYCLE).children(drops));
  }

  /** A soft band of mist across the middle of the strip, breathing slowly, and low clouds. */
  fog(width) {
    const band = (top, from, to) =>
      globalThis.window.paint_path(this.rect, Background.linear_gradient(180, from, to)).absolute().left(0).top(top).w_full().h(12);
    const wisps = [];
    for (let i = 0; i < 3; i++) {
      const h = hash(`fog${i}`);
      const start = Math.round((i * width) / 3 + (h % 80));
      wisps.push(
        skySprite("cloud-c", 18 * PX, 6 * PX)
          .id(`fog-${i}`)
          .left(start)
          .top(16 + (h % 6))
          .opacity(0.3)
          .loop("left", { from: start, to: start + 60 + (h % 60), period: 90_000 + (h % 60_000) }),
      );
    }
    return div()
      .absolute()
      .top(0)
      .left(0)
      .size_full()
      .child(
        div()
          .id("fog-band")
          .absolute()
          .top(0)
          .left(0)
          .size_full()
          .loop("opacity", { from: 0.6, to: 1, period: 7000 })
          .child(band(12, "#9aa3b200", "#9aa3b250"))
          .child(band(24, "#9aa3b250", "#9aa3b200")),
      )
      .children(wisps);
  }

  ground(width) {
    const tufts = [];
    for (let i = 0; i * 70 < width; i++) {
      const h = hash(`tuft${i}`);
      tufts.push(sprite("tuft", 5 * PX, 3 * PX).left(i * 70 + (h % 46)).bottom(1).opacity(0.5));
    }
    return div()
      .absolute()
      .left(0)
      .bottom(0)
      .w_full()
      .h(8)
      .child(div().absolute().left(0).bottom(0).w_full().h(1).bg(`${GRASS}44`))
      .children(tufts);
  }

  /** Where `id`'s creature lives in a slot `slotW` wide starting at `x`: its `lane` (how far it may walk) and its resting spot `rest`. */
  spotOf(id, x, slotW) {
    const lane = Math.max(0, Math.floor(slotW - BOX_W - 4));
    const rest = x + (this.rests.has(id) ? lane * this.rests.get(id) : Math.floor((lane * ((hash(id) >>> 8) % 100)) / 100));
    return { lane, rest };
  }

  /**
   * One agent's creature, in a slot `slotW` wide starting at `x`; `fresh` if
   * it was not on screen last render; `rung` its walk's rung; `frames` its
   * hops, if any; `trip` the trip it is on (or null) and `lineX` its place in
   * the line-up (or null); `snap` when the strip only now shows, so nothing
   * slides; `cx` for a trip's timer. `leaving` is a leaver's record (see
   * render): it starts from where it last stood, heads for the nearer edge,
   * and has no click, tooltip, marks or sparkle.
   */
  creature(a, { x, slotW, top, spaceNames, fresh, rung, frames, trip, lineX, snap, leaving, cx }) {
    const id = a.address;
    const species = leaving?.species ?? this.species.get(id) ?? SPECIES[hash(id) % SPECIES.length];
    const { lane, rest } = leaving ? { lane: 0, rest: leaving.left } : this.spotOf(id, x, slotW);
    const walk = this.walkFor(id, !leaving && a.status === "working" && lane >= 4 && !trip, x, lane, rest, rung, fresh);

    let box = div().id(`creature-${id}`).relative().w(BOX_W).h(BOX_H);
    if (!leaving) {
      const space = a.space_name || spaceNames.get(a.space) || "";
      const label = [agentName(a), space].filter(Boolean).join(" · ") + ` (${WORD[a.status] ?? a.status})`;
      box = box
        .cursor_pointer()
        .tooltip(label)
        .accessibility_label(label)
        .on_click((_, cx) => {
          lookAt(this.needs, id);
          run("agent.focus", { terminal: id });
          cx.notify();
        })
        .when(this.sparkles.has(id), (el) => el.child(sprite(`sparkle-${this.sparkles.get(id).frame}`, SPARK_W, SPARK_H).left(SPARK_X).top(SPARK_Y)));
    }
    box = box.child(this.bodyColumn(id, pose(a.status, trip), species, frames)).children(leaving ? [] : this.marks(a.status, id, trip));

    // A working creature wanders its lane on a native loop. It sets off from
    // where it stands, stepping onto the loop, and stops where it is: there it
    // sits (hopping now and then when done or needing you), stands or sleeps
    // until it walks again. Otherwise, as the lane moves, it slides to the
    // same place along it.
    //
    // A trip (walk-in, to the line-up or back) is one native `left`
    // transition on the lane, linear at the trip's pace (see tripLane). As
    // with the walk's hold stage, the transition is set a render before the
    // value moves: a probe reports each of those renders laid out, then the
    // lane is given its target, and a timer says when it should be there. No
    // walk runs on a trip (a walker stops first), so the lane is the only
    // thing moving sideways. A walk-in starts at an edge; a leaver stops if
    // walking, or lets its old trip end, waves, then walks off the edge
    // nearer to where it stood.
    const still = this.still.delete(id);
    const go = this.tripLane(id, trip, rest, leaving ? nearerEdge(leaving.left, BOX_W, this.width) : lineX ?? rest, cx);
    if (!leaving) this.spots.set(id, { x, slotW, left: go.left });
    const stage = walk?.stage === "stop" ? walk.before : walk?.stage;
    const step = div()
      .id(`step-${id}`)
      .absolute()
      .left(stage === "snap" || stage === "hold" ? walk.offset : 0)
      .top(0)
      .w(BOX_W)
      .h(BOX_H)
      .when(!still && stage !== "snap", (el) => el.transition("left", { duration: walk?.join ?? 200, easing: "linear" }))
      .child(box);
    if (walk) walk.shown = walk.stage;
    const looping = walk && walk.stage !== "measure";
    return div()
      .id(`lane-${id}`)
      .absolute()
      .top(top)
      .left(go.left)
      .w(BOX_W)
      .h(BOX_H)
      .when(looping, (el) => el.loop("left", { from: walk.from, to: walk.to, period: walk.period, easing: WALK_EASING }))
      .when(!still && !snap, (el) => el.transition("left", go.policy))
      .child(step)
      .when(walk && walk.stage !== "walk", (el) => el.child(this.probe(id, walk)))
      .when(go.probe, (el) => el.child(this.tripProbe(id, trip)));
  }

  /**
   * Where `id`'s lane stands this render, the transition it is given, and
   * whether the trip's probe goes in, for `trip` heading to `target`:
   *   none   at its resting spot, sliding there when the strip changes
   *   wait   where the last trip was heading (or home), the new pace set; probed once no walk is stopping
   *          (a leaver's report waits for its old trip's end, see advance)
   *   wave   a leaver, still there, waving until its timer (see advance)
   *   set    still there (a walk-in: at its edge), the pace for the way to `target` set; probed
   *   go     at `target`; a new target restarts the slide, and its timer
   *   there  at its place in line, moving up one place at a time
   */
  tripLane(id, trip, rest, target, cx) {
    const linear = (ms) => ({ duration: ms, easing: "linear" });
    switch (trip?.stage) {
      case "wait":
        trip.from = trip.via ?? rest;
        return { left: trip.from, policy: trip.ms ? linear(trip.ms) : LANE_EASE, probe: !this.walks.has(id) };
      case "wave":
        trip.from = trip.via ?? rest;
        return { left: trip.from, policy: trip.ms ? linear(trip.ms) : LANE_EASE, probe: false };
      case "set":
        trip.from = trip.via ?? rest;
        trip.ms = tripMs(trip.from, target);
        return { left: trip.from, policy: linear(trip.ms), probe: true };
      case "go":
        if (trip.to !== target) {
          // A native transition starts over, with its full duration, on a new target.
          const next = { ...trip, to: target, arriveAt: Date.now() + trip.ms };
          this.setTrip(id, next);
          cx.timer.after(next.ms, (cx) => this.advance(id, next, "arrived", cx));
        }
        return { left: target, policy: linear(trip.ms), probe: false };
      case "there":
        trip.to = target;
        return { left: target, policy: linear(SHUFFLE_MS), probe: false };
      default:
        return { left: rest, policy: LANE_EASE, probe: false };
    }
  }

  /** An invisible dot, new for each stage of `trip`, that reports once laid out (see tripLane). */
  tripProbe(id, trip) {
    return div()
      .id(`trip-${id}-${trip.n}-${trip.stage}`)
      .absolute()
      .left(0)
      .top(0)
      .w(1)
      .h(1)
      .on_size_change((_, cx) => this.advance(id, trip, "laid", cx));
  }

  /** The trip `id`'s creature is on: a leaver's, or one on screen's. */
  tripOf(id) {
    return this.leaving.get(id)?.trip ?? this.trips.get(id);
  }

  /** Puts `id` on `trip`, or, for null, ends its trip (a leaver's ends with it gone). */
  setTrip(id, trip) {
    const rec = this.leaving.get(id);
    if (rec) {
      if (trip) rec.trip = trip;
      else this.leaving.delete(id);
    } else if (trip) this.trips.set(id, trip);
    else this.trips.delete(id);
  }

  /**
   * Moves `id`'s trip on by `event` (reactions.js `tripNext`); a report from an
   * older trip or stage is stale. A leaver's wave ends by timer, and one still
   * carried along by its old trip waits for it (reactions.js `stillSliding`).
   */
  advance(id, trip, event, cx) {
    if (this.tripOf(id) !== trip) return;
    const sliding = stillSliding(trip, Date.now());
    if (sliding) {
      cx.timer.after(sliding, (cx) => this.advance(id, trip, event, cx));
      return;
    }
    const next = tripNext(trip, event);
    this.setTrip(id, next);
    if (next?.stage === "wave") cx.timer.after(OUT_WAVE_MS, (cx) => this.advance(id, next, "waved", cx));
    cx.notify();
  }

  /**
   * An invisible line, new for each stage of `walk`, so it reports as soon as
   * it is first laid out (a loop's width can sit still for a second at either
   * end). While measuring or stopping, its width loops as the walk does, PROBE_PAD
   * wider (a loop starting at 0 would lay it out with no width), so the report
   * says where the walk has got to.
   */
  probe(id, walk) {
    const probe = div()
      .id(`probe-${id}-${walk.stage}`)
      .absolute()
      .left(0)
      .top(0)
      .h(1)
      .on_size_change((size, cx) => this.probed(id, size.width / zoom() - PROBE_PAD, cx));
    if (walk.stage !== "measure" && walk.stage !== "stop") return probe.w(1);
    return probe
      .w(walk.from + PROBE_PAD)
      .loop("width", { from: walk.from + PROBE_PAD, to: walk.to + PROBE_PAD, period: walk.period, easing: WALK_EASING });
  }

  /**
   * An invisible line whose height counts the shared clock's 3 s rounds
   * (native frames). It reports when first laid out and at every round:
   * where to place a waiting greeting or cheer, and when a placed one has
   * played; a later report of a finish jump's round starts its sparkle (the
   * first report can come mid-round, too late for it). A newer probe makes an
   * older one's reports stale.
   */
  roundProbe() {
    const n = this.beats;
    return div()
      .id(`beat-${n}`)
      .absolute()
      .left(0)
      .top(0)
      .w(1)
      .text_size(1)
      .line_height(PX)
      .frames(ROUND_TEXT, ROUND_MS)
      .on_size_change((size, cx) => {
        if (n !== this.beats) return;
        const first = this.beatSeen !== n;
        this.beatSeen = n;
        const round = Math.min(ROUNDS - 1, Math.max(0, Math.round(size.height / zoom() / PX) - 1));
        const changed = beat(this.cheers, round, Date.now());
        if (!first) {
          for (const c of finishesIn(this.cheers, round)) {
            c.sparked = true;
            this.spark(c.id, cx);
          }
        }
        if (changed) cx.notify();
      });
  }

  /** The body sprites for one pose (reactions.js `pose`), in a BODY x BODY box. */
  bodies(look, species, id) {
    const body = (pose) => sprite(`${species}-${pose}`, BODY, BODY).left(0).top(0);
    switch (look) {
      case "walk":
        // Two trot frames: the second one blinks on and off over the first.
        // Overshooting 0..1 makes the native fade a near-instant swap.
        return [body("walk-a"), body("walk-b").id(`trot-${id}`).loop("opacity", { from: -30, to: 31, period: STEP_MS, easing: "linear" })];
      case "wave":
        // The same swap, the paw up and down.
        return [body("wave-a"), body("wave-b").id(`wave-${id}`).loop("opacity", { from: -30, to: 31, period: WAVE_MS, easing: "linear" })];
      default:
        return [body(look)];
    }
  }

  /**
   * What shows beside the body for one state, in the BOX_W x BOX_H box: a
   * bubble, or the "z"s. It never hops. The "!" shows on any trip; a sleeper
   * walking (on a trip, in set or go) has no "z".
   */
  marks(status, id, trip) {
    const bubble = (kind) => sprite(`bubble-${kind}`, BUBBLE, BUBBLE).left(BUBBLE_X).top(0);
    switch (status) {
      case "working":
        return [];
      case "blocked":
        // A gentle pulse that never fades the "!" below high contrast.
        return [bubble("alert").id(`alert-${id}`).loop("opacity", { from: 0.85, to: 1, period: 1400 })];
      case "done":
        return [bubble("check")];
      default:
        return trip?.stage === "set" || trip?.stage === "go" ? [] : this.snore(id);
    }
  }

  /**
   * The body standing on a spacer of blank lines, at BODY_Y when on the
   * ground. A hop is native frames that shorten the spacer (hops.js), so only
   * the body leaves the ground: a bubble touches the strip's top and would be
   * cut off. Every creature has the spacer, hopping or not.
   */
  bodyColumn(id, look, species, frames) {
    const spacer = div().id(`jump-${id}`).w(BODY).text_size(1).line_height(PX);
    return div()
      .id(`air-${id}`)
      .absolute()
      .left(0)
      .top(BODY_Y - (AIR_LINES + 1) * PX)
      .w(BODY)
      .flex()
      .flex_col()
      .child(frames ? spacer.frames(frames, FRAME_MS) : spacer.child(AIR_TEXT[0]))
      .child(div().relative().w(BODY).h(BODY).children(this.bodies(look, species, id)));
  }

  snore(id) {
    return [
      sprite("z", Z, Z).id(`z1-${id}`).left(BUBBLE_X).top(10).loop("top", { from: 12, to: 8, period: 2600 }).opacity(0.9),
      sprite("z-small", Z_SMALL, Z_SMALL).id(`z2-${id}`).left(BUBBLE_X + Z).top(1).loop("top", { from: 0, to: 3, period: 2600 }).loop("opacity", { from: 0.3, to: 0.8, period: 2600 }),
    ];
  }

  /** No agents: one puff dozing in the middle, nothing else. */
  empty(width, top) {
    return div()
      .id("pasture-empty")
      .absolute()
      .top(top)
      .left(Math.max(0, Math.round(width / 2 - BOX_W / 2)))
      .w(BOX_W)
      .h(BOX_H)
      .opacity(0.6)
      .tooltip("No agents yet")
      .children([sprite("puff-sleep", BODY, BODY).left(0).top(BODY_Y), ...this.snore("empty")]);
  }

  chip(hidden, t, top) {
    const lines = hidden.map((a) => `${agentName(a)} (${WORD[a.status] ?? a.status})`);
    return div()
      .id("pasture-more")
      .absolute()
      .right(6)
      .top(top + BOX_H - 26)
      .h(20)
      .px(7)
      .flex()
      .items_center()
      .rounded(10)
      .bg(t.raised)
      .border(1)
      .border_color(t.border)
      .text_size(11)
      .text_color(t.muted)
      .tooltip(lines.join("\n"))
      .accessibility_label(`${hidden.length} more agents`)
      .child(`+${hidden.length}`);
  }
}
