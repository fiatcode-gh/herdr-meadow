// Pasture: a strip of small pixel creatures, one per agent. A creature's pose
// says what its agent is doing, by shape rather than colour:
//   working  walks its own stretch of its lane, at its own pace, now and then a small skip
//   blocked  stands still, facing front, with a "!" bubble, hopping every few seconds
//   done     sits with a check-mark bubble, hopping now and then
//   idle     sleeps, eyes closed, with a floating "z"
// Each agent keeps one species for as long as it keeps its address. Click a
// creature to focus its agent; hover for its name and space.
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
// finishes: one hop or skip each, played once (hops.js). The one timer ticks
// once a minute for the clock and, every 30 minutes of that, the weather; it
// stops while the window is hidden or the strip is switched off.

import { View, div, image, PathBuilder, Background } from "gpui-kit";
import { agents, spaces, run, theme, settings, checking, layoutOptions, readTextFile, appHome, setShared, window as appWindow } from "herdr";
import { hash } from "./hash.js";
import { walkRungs, walkSwing, WALK_EASING } from "./walk.js";
import { hopSlots, airFrames, AIR_TEXT, AIR_LINES, FRAME_MS, ROUND_TEXT, ROUND_MS, ROUNDS, cheerSlot, beat, queueCheers } from "./hops.js";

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
const SLOT = 60;              // narrowest room one creature gets
const CHIP_W = 44;            // room kept for the "+N" chip
const JOIN_SPEED = 28;        // px per second while stepping onto its walk
const STEP_MS = 560;          // one full trot cycle (two frames)
const PROBE_PAD = 1;          // keeps a walk probe wider than nothing
const GREET_AFTER = 5000;     // ms after the strip starts before creatures greet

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
    this.cheers = [];        // greetings and cheers, waiting or placed: { id, arc, at, from, round } (see cheer)
    this.beats = 0;          // which round probe is current (see roundProbe)
    this.ready = false;      // the last render showed the strip
    this.rungs = new Map();  // address -> its walk's rung last render (see walkRungs)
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
   * Remembers each agent's last status, and forgets an agent that has gone,
   * with its resting spot, and says which agents arrived and which turned done.
   */
  track(list) {
    const seen = new Set();
    const arrived = new Set();
    const turned = new Set();
    for (const a of list) {
      const before = this.prev.get(a.address);
      if (before === undefined) arrived.add(a.address);
      else if (a.status === "done" && before !== "done") turned.add(a.address);
      seen.add(a.address);
      this.prev.set(a.address, a.status);
    }
    for (const address of [...this.prev.keys()]) {
      if (!seen.has(address)) {
        this.prev.delete(address);
        this.rests.delete(address);
      }
    }
    return { arrived, turned };
  }

  /**
   * Greetings and cheers: a newcomer's awake neighbours each hop once, a
   * finisher's each do a small skip (hops.js `queueCheers`). They wait in
   * `this.cheers` until the round probe gives them a free cheer slot (hops.js
   * `beat`); one whose creature has gone or fallen asleep, or that waited too
   * long, is dropped, and none are kept while the strip is not drawn.
   */
  cheer(shown, arrived, turned, live, drawn) {
    if (!drawn) {
      this.cheers = [];
      return;
    }
    const strip = shown.map((a) => ({ id: a.address, status: a.status }));
    // New greetings or cheers get a new probe, which reports as soon as it is laid out.
    if (queueCheers(this.cheers, strip, arrived, turned, Date.now(), live)) this.beats++;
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
    const list = agents();
    const { arrived, turned } = this.track(list);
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
    const slot = shown.length ? usable / shown.length : usable;
    // Stand on the bottom edge whatever the block's height.
    const top = Math.max(0, this.height - BOX_H);
    const spaceNames = new Map(spaces().map((s) => [s.id, s.name]));
    const phase = phaseAt(this.minutes);
    const kind = weatherOn && this.weather ? weatherKind(this.weather.code) : null;

    // Creatures greet and cheer only on a strip already showing creatures, not as it starts or comes back.
    const live = measured && drawn && this.ready && this.placed.size > 0 && Date.now() - this.born >= GREET_AFTER;
    this.cheer(shown, arrived, turned, live, drawn);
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
      .when(measured, (el) =>
        el
          .children(shown.length ? this.creatures(shown, slot, top, spaceNames) : [this.empty(width, top)])
          .when(hidden.length > 0, (el) => el.child(this.chip(hidden, t, top))),
      )
      .when(this.cheers.length > 0, (el) => el.child(this.roundProbe()));
  }

  /** The creatures on screen; a walk is forgotten once its creature is off screen. */
  creatures(shown, slot, top, spaceNames) {
    const placed = new Set(shown.map((a) => a.address));
    const rungs = walkRungs(shown.map((a) => a.address), this.rungs);
    const hops = hopSlots(shown.map((a) => ({ id: a.address, status: a.status })));
    const airs = new Map();
    const list = shown.map((a, i) => {
      // Its repeated hops and its placed greetings and cheers, by slot.
      const events = [
        ...(hops.get(a.address) ?? []),
        ...this.cheers.filter((c) => c.id === a.address && c.round !== null).map((c) => ({ slot: cheerSlot(c.round), arc: c.arc })),
      ].sort((p, q) => p.slot - q.slot);
      return this.creature(
        a,
        Math.round(i * slot),
        slot,
        top,
        spaceNames,
        !this.placed.has(a.address),
        rungs.get(a.address),
        this.hopFrames(events, airs),
      );
    });
    for (const map of [this.walks, this.still]) for (const address of [...map.keys()]) if (!placed.has(address)) map.delete(address);
    this.placed = placed;
    this.rungs = rungs;
    this.airs = airs;
    return list;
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
      this.rests.set(id, walk.lane ? Math.min(1, Math.max(0, (there - walk.x) / walk.lane)) : 0);
      this.walks.delete(id);
      this.still.add(id);
      localStorage.setItem("rests", JSON.stringify([...this.rests].filter(([address]) => this.prev.has(address))));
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

  /** One agent's creature, in a slot `slotW` wide starting at `x`; `fresh` if it was not on screen last render; `frames` its hops, if any. */
  creature(a, x, slotW, top, spaceNames, fresh, rung, frames) {
    const id = a.address;
    const h = hash(id);
    const species = this.species.get(id) ?? SPECIES[h % SPECIES.length];
    const lane = Math.max(0, Math.floor(slotW - BOX_W - 4));
    const rest = x + (this.rests.has(id) ? lane * this.rests.get(id) : Math.floor((lane * ((h >>> 8) % 100)) / 100));
    const walk = this.walkFor(id, a.status === "working" && lane >= 4, x, lane, rest, rung, fresh);
    const space = a.space_name || spaceNames.get(a.space) || "";
    const label = [agentName(a), space].filter(Boolean).join(" · ") + ` (${WORD[a.status] ?? a.status})`;

    const box = div()
      .id(`creature-${id}`)
      .relative()
      .w(BOX_W)
      .h(BOX_H)
      .cursor_pointer()
      .tooltip(label)
      .accessibility_label(label)
      .on_click(() => run("agent.focus", { terminal: id }))
      .child(this.bodyColumn(id, a.status, species, frames))
      .children(this.marks(a.status, id));

    // A working creature wanders its lane on a native loop. It sets off from
    // where it stands, stepping onto the loop, and stops where it is: there it
    // sits (hopping now and then when done or needing you), stands or sleeps
    // until it walks again. Otherwise, as the lane moves, it slides to the
    // same place along it.
    const still = this.still.delete(id);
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
      .left(rest)
      .w(BOX_W)
      .h(BOX_H)
      .when(looping, (el) => el.loop("left", { from: walk.from, to: walk.to, period: walk.period, easing: WALK_EASING }))
      .when(!still, (el) => el.transition("left", { duration: 360, easing: "ease-out" }))
      .child(step)
      .when(walk && walk.stage !== "walk", (el) => el.child(this.probe(id, walk)));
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
   * played. A newer probe makes an older one's reports stale.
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
        const round = Math.min(ROUNDS - 1, Math.max(0, Math.round(size.height / zoom() / PX) - 1));
        if (beat(this.cheers, round, Date.now())) cx.notify();
      });
  }

  /** The body sprites for one state, in a BODY x BODY box. */
  bodies(status, species, id) {
    const body = (pose) => sprite(`${species}-${pose}`, BODY, BODY).left(0).top(0);
    switch (status) {
      case "working":
        // Two trot frames: the second one blinks on and off over the first.
        // Overshooting 0..1 makes the native fade a near-instant swap.
        return [body("walk-a"), body("walk-b").id(`trot-${id}`).loop("opacity", { from: -30, to: 31, period: STEP_MS, easing: "linear" })];
      case "blocked":
        return [body("stand")];
      case "done":
        return [body("sit")];
      default:
        return [body("sleep")];
    }
  }

  /** What shows beside the body for one state, in the BOX_W x BOX_H box: a bubble, or the "z"s. It never hops. */
  marks(status, id) {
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
        return this.snore(id);
    }
  }

  /**
   * The body standing on a spacer of blank lines, at BODY_Y when on the
   * ground. A hop is native frames that shorten the spacer (hops.js), so only
   * the body leaves the ground: a bubble touches the strip's top and would be
   * cut off. Every creature has the spacer, hopping or not.
   */
  bodyColumn(id, status, species, frames) {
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
      .child(div().relative().w(BODY).h(BODY).children(this.bodies(status, species, id)));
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
