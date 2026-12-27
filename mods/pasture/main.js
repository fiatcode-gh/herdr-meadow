// Pasture: a strip of small pixel creatures, one per agent. A creature's pose
// says what its agent is doing, by shape rather than colour:
//   working  roams the strip right of the needs-you line, on its own stretch at its
//            own pace, passing the others, now and then a small skip; it sets off
//            from its own spot and, when its agent stops, walks back there
//   blocked  stands still, facing front, with a "!" bubble, hopping every few seconds;
//            until you look at it (go to its pane or click it) it walks to the left
//            end of the strip, lines up there with others waiting, and waves, and
//            the strip's top edge blinks; meanwhile the others move over to make
//            room for the line. After 10 minutes it sits with an hourglass bubble
//            and hops no more; if you had looked, it comes back to the line once
//   done     sits with a check-mark bubble, hopping now and then
//   idle     sleeps, eyes closed, with a floating "z"
// A new agent's species is picked at random from those no creature on the
// strip has yet (species.js), kept while it lives (see assignSpecies). Click a
// creature to focus its agent; hover for its name and space. The creature of
// the pane you are in has a small accent pointer above its head and draws
// above the others, below creatures walking off and the line-up. A new agent's
// creature walks in from the nearer edge of the strip; an ended agent's waves
// once and walks off the nearer edge. Neither happens while the strip starts
// or comes back: then creatures simply appear and go.
//
// On the ground behind them grow the day's flowers: each finished run plants one
// where its creature stood, or grows one there, until dawn (flowers.js).
//
// Behind them, the sky follows the local clock (dawn, day, dusk, night: a sun
// or moon crossing the strip, stars at night) with clouds drifting by, and the
// weather from Open-Meteo where the user is: `pasture.json` in the app's
// folder, the person's own file, never shipped with the mod. Without it there
// is no weather and no request. Fireflies and now and then a shooting star on
// clear nights, and a rainbow after rain, are only to look at (visitors.js).
//
// Every movement is native (`loop`, `frames`, `transition`). No two creatures
// are ever in the air at once: their hops take turns on one schedule
// (hops.js). Creatures greet a newcomer and cheer a neighbour whose agent
// finishes: one hop or skip each, played once (hops.js). The finisher itself
// jumps once, with a sparkle behind it at the top (reactions.js says who
// finished: working to done, or to idle while its tab is on screen). The one
// timer ticks once a minute for the clock, a shooting star's chance and, every
// 30 minutes of that, the weather; it stops while the window is hidden or the
// strip is switched off.

import { View, div, image, PathBuilder, Background } from "gpui-kit";
import { agents, focused, spaces, terminals, run, theme, settings, checking, layoutOptions, readTextFile, appHome, setShared, window as appWindow } from "herdr";
import { hash } from "./hash.js";
import { SPECIES, addSpecies } from "./species.js";
import { walkRungs, walkSwing, WALK_EASING, JOIN_SPEED, STEP_LEAD, PHASE_W, ownSpot, roamRange, clockShift, meet, stepTarget, walkAt } from "./walk.js";
import { hopSlots, airFrames, AIR_TEXT, AIR_LINES, FRAME_MS, ROUND_TEXT, ROUND_MS, ROUNDS, TAKE_OFF, cheerSlot, beat, queueCheers, finishesIn } from "./hops.js";
import { DAWN, FLOWER, dayOf, placesIn, placeLeft, plant, readFlowers, writeFlowers } from "./flowers.js";
import { clearNight, fireflies, FLY, STAR_CHANCE, STAR_W, STAR_H, STAR_X, STAR_Y, STAR_TOP, STAR_FLIGHT, STAR_IN, STAR_OUT, STAR_OUT_AT, STAR_GONE, starStart, BOW_W, BOW_H, BOW_OPACITY, BOW_FADE, BOW_STAYS, wet, dry, afterRain, bowLeft } from "./visitors.js";
import { statusChanges, withFocus, stripLive, trackNeeds, lookAt, blinks, lineUp, homeSlots, SLOT, tripFor, leaveTrip, stillSliding, tripNext, slideTo, slideAt, tripMs, pose, walksIn, nearerEdge, homeTrip, TRIP_SPEED } from "./reactions.js";

const ART = "mods/pasture/art";
const SKY_ART = `${ART}/sky`;

const PX = 2;                 // screen px per art pixel
const BODY = 16 * PX;         // a creature, 16x16 art
const BUBBLE = 12 * PX;       // speech bubble, 12x12 art
const Z = 7 * PX;             // the big "z", 7x7 art
const Z_SMALL = 6 * PX;       // the small "z", 6x6 art
const BUBBLE_X = 15 * PX;     // bubbles start at the creature's last column, so its tail touches the head without covering it
const BOX_W = BUBBLE_X + BUBBLE;
const BOX_H = 42;             // a creature's box, on the strip's bottom edge; the strip (a 58 px block less its border, 54 px) keeps 12 px above it for the focus pointer at the top of a hop
const BODY_Y = BOX_H - BODY - 1;
const POINTER = [6, 4, 2];    // the focus pointer's rows, widest first, in art px: a downward triangle centred over the body, in a 1-art-px outline
const POINTER_Y = -(POINTER.length + 2) * PX; // its fill's top from the body's top: two art rows between the fill and row 0 (the tallest heads' top row), one of them clear of the outline too
const CHIP_W = 44;            // room kept for the "+N" chip
const STEP_MS = 560;          // one full trot cycle (two frames)
const PROBE_PAD = 1;          // keeps a walk probe wider than nothing
const HALF_TEXT = [" ", " \n "]; // the half probe's two frames: one line, two lines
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
const FLOWER_OPACITY = 0.85;  // a little dim, so creatures and their marks stand out
const MINUTE = 60_000;
const WEATHER_EVERY = 30 * MINUTE;

// Minutes into the day where each part of it starts, and when the sun and the
// moon are up. Near the equator these hardly move through the year. DAWN is in
// flowers.js: the meadow clears then.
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

const linear = (ms) => ({ duration: ms, easing: "linear" });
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
    // address -> its terminal's created_ms when it got its species; null when saved before this was kept
    this.created = new Map(this.species.size ? this.load("species").map((e) => [e[0], e[2] ?? null]) : []);
    this.ended = new Set(); // addresses whose agent ended this session, until their species is forgotten
    this.walks = new Map();  // address -> the walk its creature is on (see walkFor)
    this.walkN = 0;          // the last walk's number, so each walk's probes have their own ids
    this.still = new Set();  // addresses set down at once this render: a walk ended or started over, or it came back while leaving
    this.placed = new Set(); // addresses whose creature was on screen last render
    this.minutes = this.clockMinutes();
    this.clock = null;
    this.place = null;       // { latitude, longitude } from pasture.json
    this.weather = null;     // { at, code, url } from the last answer, null when it failed
    this.asked = 0;          // when the last request went out
    this.rained = null;      // when the last answer came, if it was drizzle, rain or a storm
    this.rainbow = { until: 0, right: false }; // when it starts to fade out, and which half of the strip it is on
    this.star = null;        // { id, x, off } while a shooting star plays: where it starts, and whether it is on its way
    this.rect = PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();
    this.cheers = [];        // greetings, cheers and finish jumps, waiting or placed: { id, arc, at, from, round, finish?, sparked? } (see cheer)
    this.beats = 0;          // which round probe is current (see roundProbe)
    this.beatSeen = -1;      // the round probe that has reported at least once
    this.sparkles = new Map(); // address -> { token, frame: "a" | "b" } while its finish sparkle shows
    this.ready = false;      // the last render showed the strip
    this.rungs = new Map();  // address -> its walk's rung last render (see walkRungs)
    this.needs = new Map();  // address -> { at, seen, here, long } while its agent needs you (reactions.js trackNeeds)
    this.trips = new Map();  // address -> the trip its creature is on: walk-in, to the line-up or back (see creature)
    this.tripN = 0;          // the last trip's number, so each trip's probes have their own ids
    this.leaving = new Map(); // address -> { trip, species, status, left }: creatures walking off after their agent ended
    this.spots = new Map();  // address -> its lane's left last render (where a leaver starts from)
    this.slides = new Map(); // address -> its lane's slide (reactions.js slideTo): where it is on the way to its spot
    this.day = dayOf(new Date()); // the day the flowers are from
    this.flowers = readFlowers(localStorage.getItem("flowers"), this.day); // place -> { kind, stage } (flowers.js)
    this.born = Date.now();
    if (checking()) return;
    // Resting spots saved by earlier versions; creatures now rest at their own spot.
    localStorage.removeItem("rests");
    // Notifications (meadow-toast) and the Agents list (meadow-sidebar) show an agent's creature;
    // they read the species from here.
    setShared("pasture.species", Object.fromEntries(this.species));
    this.startClock(cx);
    cx.spawn(async (cx) => {
      this.place = await this.readPlace();
      const saved = this.load("weather");
      if (this.place && saved?.url === this.weatherUrl()) {
        if (wet(weatherKind(saved.code))) this.rained = saved.at;
        if (Date.now() - saved.at < WEATHER_EVERY) {
          this.weather = saved;
          this.asked = saved.at;
        }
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

  /** The weather to show, as weatherKind names it; null when it is off or not known. */
  weatherNow() {
    return this.weatherOn() && this.weather ? weatherKind(this.weather.code) : null;
  }

  /** The strip is on screen: the window is showing and the Creatures switch is on. */
  drawn() {
    return appWindow()?.visible !== false && layoutOptions().creatures !== false;
  }

  weatherUrl() {
    const { latitude, longitude } = this.place;
    return `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=weather_code&timezone=auto`;
  }

  /** Once a minute: move the sun on, maybe send a shooting star, and every half hour ask about the weather. Stops while not drawn; render restarts it. */
  startClock(cx) {
    this.clock = cx.timer.every(MINUTE, (cx) => {
      if (!this.drawn()) {
        this.clock?.cancel();
        this.clock = null;
        return;
      }
      this.minutes = this.clockMinutes();
      this.askWeather(cx);
      if (clearNight(phaseAt(this.minutes), this.weatherNow()) && Math.random() < STAR_CHANCE) this.shoot(cx);
      cx.notify();
    });
  }

  /** Puts a shooting star in for this render (see shootingStar); a timer takes it out, seen or not, so a hidden strip keeps none for later. */
  shoot(cx) {
    const star = { id: `shooting-star-${Date.now()}`, x: starStart(this.width), off: false };
    this.star = star;
    cx.timer.after(STAR_GONE, (cx) => {
      this.star = null;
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
      if (this.weather) this.clearUp(code, now);
      localStorage.setItem("weather", JSON.stringify(this.weather));
      cx.notify();
    });
  }

  /**
   * What the weather answer `code` at `now` does to the rainbow: a dry one right
   * after a wet one brings it by day, on the half of the strip away from the sun;
   * one that is not dry ends it. A failed request is no answer and changes nothing.
   */
  clearUp(code, now) {
    if (!dry(code)) this.rainbow.until = 0;
    else if (phaseAt(this.minutes) === "day" && afterRain(this.rained, now)) this.rainbow = { until: now + BOW_STAYS, right: through(this.minutes, SUN) < 0.5 };
    this.rained = wet(weatherKind(code)) ? now : null;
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
   * Gives each new agent a species, picked at random from those no agent on
   * screen has yet (species.js), so a few agents rarely look alike. Kept while
   * the agent lives, so it never changes species. Addresses come back (a shell
   * runs one agent after another; `t1` again after the core restarts), so a
   * species is forgotten once its agent ended and its creature is gone, and a
   * saved one is dropped when its address now names a terminal created at
   * another time: either way the next agent there gets a new pick.
   */
  assignSpecies(list, arrived) {
    if (checking()) return void addSpecies(this.species, list.map((a) => a.address));
    const here = new Set(list.map((a) => a.address));
    const forget = (id) => (this.created.delete(id), this.species.delete(id));
    let changed = false;
    // An agent back while its creature was still walking off keeps its species.
    for (const id of this.ended) {
      if (this.leaving.has(id)) continue;
      this.ended.delete(id);
      if (!here.has(id)) changed = forget(id) || changed;
    }
    const created = arrived.size ? new Map(terminals().map((t) => [t.address, t.created_ms ?? null])) : null;
    for (const id of arrived) if (this.species.has(id) && (this.created.get(id) ?? null) !== (created.get(id) ?? null)) changed = forget(id) || changed;
    if (addSpecies(this.species, list.map((a) => a.address))) changed = true;
    for (const id of arrived) this.created.set(id, created.get(id) ?? null);
    if (!changed) return;
    if (this.species.size > 64) {
      // Saved from earlier sessions and never seen again. A creature still walking off keeps its entry.
      for (const address of [...this.species.keys()]) if (!here.has(address) && !this.leaving.has(address)) forget(address);
    }
    localStorage.setItem("species", JSON.stringify([...this.species].map(([a, s]) => [a, s, this.created.get(a) ?? null])));
    setShared("pasture.species", Object.fromEntries(this.species));
  }

  /**
   * Clears the meadow on a new day, then plants or grows a flower for each of
   * `finished` (flowers.js `plant`): nearest to its creature's middle where
   * that stands at `now` (`onStrip`: the strip shows and did last render), or
   * anywhere for one not on screen. Saved only when a flower changed: a saved
   * day that is over is ignored when read.
   */
  plantFinished(finished, onStrip, width, now) {
    const day = dayOf(new Date(now));
    if (day !== this.day) {
      this.day = day;
      this.flowers.clear();
    }
    let changed = false;
    for (const id of finished) {
      let x = null;
      if (onStrip && this.placed.has(id)) {
        const walk = this.walks.get(id);
        x = (walk ? walkAt(walk, now, this.spots.get(id)) : slideAt(this.slides.get(id), now)) + BODY / 2;
      }
      if (plant(this.flowers, x, width)) changed = true;
    }
    if (changed && !checking()) localStorage.setItem("flowers", writeFlowers(this.flowers, this.day));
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
    // You are in an agent's pane only when Herdr's focused().terminal names it:
    // AgentInfo.focused is true for each tab's own focused pane, shown or not.
    const list = withFocus(agents(), focused());
    const { arrived, turned, finished, gone } = statusChanges(this.prev, list);
    trackNeeds(this.needs, list, Date.now());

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
    const kind = this.weatherNow();

    // One-offs play only on a strip already showing creatures, not as it starts or comes back.
    const wasReady = this.ready;
    const strip = { measured, drawn, wasReady, placed: this.placed.size, now: Date.now(), born: this.born };
    const live = stripLive(strip);
    // An ended agent's creature on screen waves and walks off (see leavers); one that comes back while leaving stays.
    const now = Date.now();
    // Before the walks move on: a finisher's flower goes where it stands now.
    this.plantFinished(finished, drawn && wasReady, width, now);
    for (const [id, status] of gone) {
      const walk = this.walks.get(id);
      // A walker stops where it is (walk.js walkAt); any other creature starts from where its lane was heading.
      const left = walk ? walkAt(walk, now, this.spots.get(id)) : this.spots.get(id);
      if (walk) {
        this.walks.delete(id);
        this.still.add(id);
      }
      if (live && this.placed.has(id)) {
        this.leaving.set(id, {
          trip: leaveTrip(this.trips.get(id), ++this.tripN, now),
          species: this.species.get(id),
          status,
          left,
        });
      }
      this.trips.delete(id);
      this.spots.delete(id);
      this.slides.delete(id);
      this.ended.add(id);
    }
    // After the leavers took their species: this forgets ended agents' species.
    this.assignSpecies(list, arrived);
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
      .child(this.sky(width, this.height, phase, kind))
      .child(this.clouds(width, phase, kind))
      .when(weatherOn && bowLeft(width) !== null, (el) => el.child(this.bow(width, phase === "day" && now < this.rainbow.until, !wasReady)))
      .when(this.star !== null, (el) => el.child(this.shootingStar(this.star)))
      .when(kind !== null, (el) => el.child(this.weatherLayer(width, kind)))
      .child(this.ground(width))
      .child(this.meadow(width))
      .when(clearNight(phase, kind), (el) => el.child(this.flies(width)))
      .when(measured, (el) => {
        const { home, focusedEls, forward } = shown.length
          ? this.creatures(shown, usable, top, spaceNames, cx, !wasReady, arrived, strip, t.accent, t.background)
          : { home: [this.empty(width, top)], focusedEls: [], forward: [] };
        return el.children([...home, ...focusedEls, ...this.leavers(top, cx), ...forward]).when(hidden.length > 0, (el) => el.child(this.chip(hidden, t, top)));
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
   * The creatures on screen, as `home` (the others, drawn first), `focusedEls`
   * (the creature whose pane you are in, with its focus pointer, drawn above
   * them) and `forward` (the line-up, drawn above everything, leavers
   * included; leavers are drawn between `focusedEls` and it), sharing `usable` px;
   * a walk or a trip is forgotten once its creature is off screen and not
   * leaving. Creatures that need you and have not been looked at go to the
   * line-up at the left end (reactions.js `lineUp`), and while anyone waits
   * there every creature's home slot starts after the line (reactions.js
   * `homeSlots`): the others slide over as when an agent joins or leaves;
   * walkers roam the range right of the line (walk.js `roamRange`), and when
   * it changes, each steps onto its new walk from where it is. One that comes on screen, or a
   * strip that only now shows (`snap`), puts it there at once, and one no
   * longer in line simply stands at home (reactions.js `tripFor`). No trip is
   * kept while the strip is not drawn. A new agent's creature (`arrived`)
   * walks in from the nearer edge to its spot or place in line when
   * reactions.js `walksIn` says so for `strip`; one whose agent came back
   * while it was leaving stays where it is.
   */
  creatures(shown, usable, top, spaceNames, cx, snap, arrived, strip, accent, outline) {
    const placed = new Set(shown.map((a) => a.address));
    const line = lineUp(this.needs, placed);
    const { start, slot } = homeSlots(usable, shown.length, line.length, BOX_W);
    const range = roamRange(start, usable, BOX_W);
    const now = Date.now();
    const rungs = walkRungs(shown.map((a) => a.address), this.rungs);
    const hops = hopSlots(shown.map((a) => ({ id: a.address, status: a.status })));
    const airs = new Map();
    const home = [];
    const focusedEls = [];
    const forward = [];
    shown.forEach((a, i) => {
      const id = a.address;
      const fresh = !this.placed.has(id);
      const k = line.indexOf(id);
      const x = Math.round(start + i * slot);
      const spot = ownSpot(id, x, slot, BOX_W);
      let trip = null;
      // `still` here: it came back while leaving (see render), so it stays put.
      if (arrived.has(id) && fresh && !this.still.has(id) && walksIn(strip, a.since)) {
        trip = { side: k >= 0 ? "forward" : "home", stage: "set", via: nearerEdge(spot, BOX_W, this.width), n: ++this.tripN };
      } else if (strip.drawn) {
        const old = this.trips.get(id) ?? null;
        trip = tripFor(old, k >= 0, this.tripN + 1, fresh || snap);
        if (trip && trip !== old) this.tripN++;
      }
      // A working creature with no trip roams the range; one whose walk ends sets off from where it stopped.
      const swing = a.status === "working" && !trip && range.len >= 4 ? walkSwing(id, range.x, range.len, rungs.get(id)) : null;
      const there = this.walkFor(id, swing, spot, fresh, now);
      if (there !== null) {
        if (trip) trip.via = there;
        else if (strip.drawn && !snap && Math.abs(there - spot) >= 1) trip = homeTrip(there, ++this.tripN);
      }
      if (trip) this.trips.set(id, trip);
      else this.trips.delete(id);
      const long = this.needs.get(id)?.long ?? false;
      // Its repeated hops (paused on a trip) and its placed greetings and cheers, by slot. None on a long wait;
      // the slots stay its own either way, so no other creature's hops move.
      const events = long
        ? []
        : [
            ...(trip ? [] : hops.get(id) ?? []),
            ...this.cheers.filter((c) => c.id === id && c.round !== null).map((c) => ({ slot: cheerSlot(c.round), arc: c.arc })),
          ].sort((p, q) => p.slot - q.slot);
      const el = this.creature(a, {
        spot,
        top,
        spaceNames,
        frames: this.hopFrames(events, airs),
        trip,
        long,
        lineX: k >= 0 ? k * SLOT : null,
        snap,
        accent,
        outline,
        cx,
      });
      if (trip?.side === "forward") forward[k] = el;
      else if (a.focused) focusedEls.push(el);
      else home.push(el);
    });
    for (const address of [...this.still]) if (!placed.has(address) && !this.leaving.has(address)) this.still.delete(address);
    for (const map of [this.walks, this.trips, this.spots, this.slides]) for (const address of [...map.keys()]) if (!placed.has(address)) map.delete(address);
    this.placed = placed;
    this.rungs = rungs;
    this.airs = airs;
    return { home, focusedEls, forward: forward.filter(Boolean) };
  }

  /** The creatures walking off after their agent ended, from where they last stood (see creature). */
  leavers(top, cx) {
    return [...this.leaving].map(([id, rec]) =>
      this.creature({ address: id, status: rec.status }, { spot: rec.left, top, frames: null, trip: rec.trip, leaving: rec, cx }),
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
   * Moves `id`'s walk on for this render, `swing` ({ from, to, period }, walk.js
   * `walkSwing`) the loop it should be on (null: none). Returns where it stands
   * if its walk ended this render, else null. A walker is on one native loop
   * on its lane, in stages:
   *   measure  standing where it set off, the phase probes in
   *   set      still there, the step-on's pace set; a probe reports it laid out
   *   go       walking (linear, about JOIN_SPEED, never over TRIP_SPEED; a move rendered later than that is planned again, see walkLane)
   *            to where the loop will be when it gets there
   *   walk     on the loop
   * A loop has no phase of its own and nothing reads where it is, so its phase
   * is read once (phaseProbes) and its place computed from then on (walk.js
   * `swingAt`). The creature walks to the loop rather than sliding an offset
   * over it, which would make its place the sum of two moving elements. Any
   * change of `{ from, to, period }` (the range or the rung) or a stop ends the
   * walk where it stands (walk.js `walkAt`).
   */
  walkFor(id, swing, spot, fresh, now) {
    const walk = this.walks.get(id);
    if (walk && swing && walk.from === swing.from && walk.to === swing.to && walk.period === swing.period) return null;
    let there = null;
    if (walk) {
      there = walkAt(walk, now, spot);
      this.walks.delete(id);
      this.still.add(id);
    }
    if (!swing) return there;
    const stand = there ?? spot;
    // A creature that only now comes on screen appears walking; any other steps on from where it stands.
    this.walks.set(id, { ...swing, n: ++this.walkN, stage: fresh ? "walk" : "measure", start: stand, target: stand, shift: null, sets: 0 });
    return null;
  }

  /**
   * Plans `walk`'s step-on from where it set off, decided at `now`: its
   * duration (walk.js `meet`, the move rendered STEP_LEAD later), and a new set
   * stage with its own probe (`sets`, see walkProbe).
   */
  stepOn(walk, now) {
    const t0 = now + STEP_LEAD;
    walk.ms = Math.round(meet(walk, walk.shift, walk.start, t0, JOIN_SPEED).at - t0);
    walk.stage = "set";
    walk.sets++;
  }

  /**
   * A phase probe's report for `walk`: `kind` "tri" or "half" (see phaseProbes).
   * Once both are in, the loop's clock is known; a walk still measuring gets
   * its step-on's duration (walk.js `meet`) and moves to `set`.
   */
  phased(id, walk, kind, value, cx) {
    if (this.walks.get(id) !== walk || walk.shift !== null) return; // stale or already known
    walk[kind] = value;
    if (kind === "tri") walk.triAt = Date.now();
    if (walk.tri === undefined || walk.half === undefined) return;
    walk.shift = clockShift(walk.tri, walk.half, walk.period, walk.triAt);
    if (walk.stage === "measure") this.stepOn(walk, Date.now());
    cx.notify();
  }

  /**
   * Two invisible elements, new for each walk, that read its loop's phase: a
   * width looping linearly on the walk's period, PROBE_PAD wider (a loop
   * starting at 0 would lay it out with no width), says how far through its
   * swing the loop is; text frames show one line in the first half of the
   * period (going `from` → `to`) and two in the second (coming back). Loops
   * and frames share one clock (docs/decisions/pasture-walk.md, Traps).
   */
  phaseProbes(id, walk) {
    return [
      div()
        .id(`phase-${id}-${walk.n}`)
        .absolute()
        .left(0)
        .top(0)
        .h(1)
        .w(PROBE_PAD)
        .loop("width", { from: PROBE_PAD, to: PROBE_PAD + PHASE_W, period: walk.period, easing: "linear" })
        .on_size_change((size, cx) => this.phased(id, walk, "tri", Math.min(1, Math.max(0, (size.width / zoom() - PROBE_PAD) / PHASE_W)), cx)),
      div()
        .id(`half-${id}-${walk.n}`)
        .absolute()
        .left(0)
        .top(0)
        .w(1)
        .text_size(1)
        .line_height(PX)
        .frames(HALF_TEXT, walk.period / 2)
        .on_size_change((size, cx) => this.phased(id, walk, "half", Math.round(size.height / zoom() / PX) > 1 ? 1 : 0, cx)),
    ];
  }

  /**
   * An invisible dot for `walk`'s set stage, new for each plan (`sets`; an
   * older plan's report is stale) and for whether the render that put it in
   * was `bare` (see walkLane): once laid out, with the pace set, the lane may
   * move (go). While the last set render was bare (`walk.bare`) it only asks
   * for another render, which then carries the pace and a new probe. A bare
   * one while the strip is not drawn (`this.ready`, set before the creatures
   * are built) has its own id, so the strip showing lays out a new one that
   * reports. A report from a bare one on a drawn strip (`bare`) moves `sets`
   * on, so the probe that follows never reuses an id; a hidden one's does not,
   * so a hidden strip never cycles through new probes.
   */
  walkProbe(id, walk, bare) {
    const { sets } = walk;
    const how = !bare ? "paced" : this.ready ? "bare" : "hidden";
    return div()
      .id(`walk-${id}-${walk.n}-set-${sets}-${how}`)
      .absolute()
      .left(0)
      .top(0)
      .w(1)
      .h(1)
      .on_size_change((_, cx) => {
        if (this.walks.get(id) !== walk || walk.stage !== "set" || walk.sets !== sets) return;
        if (!walk.bare) walk.stage = "go";
        // A bare report moves the plan on, so the next probe is always new and reports (an id seen before may not).
        else if (how === "bare") walk.sets++;
        cx.notify();
      });
  }

  /**
   * Where `id`'s lane stands this render on `walk`, its transition, whether it
   * loops, and its probes; `bare` when this render sets no transition on the
   * lane (the strip only now shows, or the creature is set down at once: see
   * creature):
   *   measure  where it set off, no transition, the phase probes in
   *   set      still there, the step-on's pace set (linear, `walk.ms`); its probe in.
   *            Herdr needs the transition a render before the move, so only a
   *            set render that carried it lets the walk go: a bare one is
   *            recorded (`walk.bare`) and its probe only asks for another render
   *   go       at where the loop will be at `goAt + ms`; a timer then hands it to the loop.
   *            A move rendered so late (a stalled frame, the strip hidden in
   *            between) that it would go faster than TRIP_SPEED does not go:
   *            the step-on is planned again from where it stands, from now,
   *            and this render is set again, its new pace set before any move;
   *            so is a first move on a bare render
   *   walk     on the loop (the phase probes stay in until the phase is known)
   */
  walkLane(id, walk, bare, cx) {
    const probes = walk.shift === null ? this.phaseProbes(id, walk) : [];
    switch (walk.stage) {
      case "measure":
        return { left: walk.start, policy: null, loop: false, probes };
      case "set":
        walk.bare = bare;
        return { left: walk.start, policy: linear(walk.ms), loop: false, probes: [this.walkProbe(id, walk, bare)] };
      case "go":
        if (walk.goAt === undefined) {
          const now = Date.now();
          const target = stepTarget(walk, walk.shift, walk.start, walk.ms, now, TRIP_SPEED);
          // A first move with no transition this render (bare) would jump: plan again, as for a late one.
          if (bare || target === null) {
            this.stepOn(walk, now);
            return this.walkLane(id, walk, bare, cx);
          }
          // Heading for where the loop will be when it gets there: a timer then hands it to the loop.
          walk.goAt = now;
          walk.target = target;
          cx.timer.after(walk.ms, (cx) => {
            if (this.walks.get(id) !== walk || walk.stage !== "go") return;
            walk.stage = "walk";
            cx.notify();
          });
        }
        return { left: walk.target, policy: linear(walk.ms), loop: false, probes: [] };
      default:
        return { left: walk.target, policy: null, loop: true, probes };
    }
  }

  /** The time of day: a tinted gradient, the sun or the moon on its arc, stars at night. */
  sky(width, height, phase, kind) {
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
      // Lowest 18 px above the bottom (the 9x9 sun sits on it), highest 4 px under the top (24 - 20 sin on a 42 px strip, as before).
      top: Math.round(height - 18 - (height - 22) * Math.sin(Math.PI * f)),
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

  /**
   * The rainbow, `up` or not. It is always in, at no opacity while it is not due: a
   * native transition only eases changes made after it is set. On a strip that
   * only now shows (`snap`) it is there or gone at once.
   */
  bow(width, up, snap) {
    return skySprite("rainbow", BOW_W, BOW_H)
      .id("rainbow")
      .left(bowLeft(width, this.rainbow.right))
      .bottom(0)
      .opacity(up ? BOW_OPACITY : 0)
      .transition("opacity", linear(snap ? 0 : BOW_FADE));
  }

  /**
   * The shooting star `star` (see shoot), flying down to the left on native
   * transitions, fading in on the outside and out on the inside. They ease only
   * changes made after they are set, so it is first laid out at its start,
   * unseen, and its size report sends it off.
   */
  shootingStar(star) {
    return div()
      .id(star.id)
      .absolute()
      .left(star.off ? star.x - STAR_X : star.x)
      .top(star.off ? STAR_TOP + STAR_Y : STAR_TOP)
      .w(STAR_W)
      .h(STAR_H)
      .opacity(star.off ? 1 : 0)
      .transition("left", linear(STAR_FLIGHT))
      .transition("top", linear(STAR_FLIGHT))
      .transition("opacity", linear(STAR_IN))
      .on_size_change((_, cx) => {
        star.off = true;
        cx.notify();
      })
      .child(
        skySprite("shooting-star", STAR_W, STAR_H)
          .id(`${star.id}-out`)
          .left(0)
          .top(0)
          .opacity(star.off ? 0 : 1)
          .transition("opacity", { ...linear(STAR_OUT), delay: STAR_OUT_AT }),
      );
  }

  /** The fireflies (visitors.js `fireflies`), each on its own native loops. */
  flies(width) {
    return div()
      .absolute()
      .top(0)
      .left(0)
      .size_full()
      .children(
        fireflies(width, this.height).map(({ left, top, opacity }, i) =>
          skySprite("firefly", FLY, FLY).id(`firefly-${i}`).left(left.from).top(top.from).loop("left", left).loop("top", top).loop("opacity", opacity),
        ),
      );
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
   * step down. The sheet is three cycles tall, so every frame reaches the
   * bottom of the 54 px strip (with two, its bottom rows were bare for a
   * frame or two each cycle).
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
      for (const shift of [0, CYCLE, 2 * CYCLE]) drops.push(skySprite(tiny ? small : art, dw, dh).left(x).top(y + shift));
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
      .child(div().relative().w_full().h(3 * CYCLE).children(drops));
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

  /** The day's flowers, still, behind every creature; those past the right end wait for a wider strip. */
  meadow(width) {
    const count = placesIn(width);
    const layer = div().absolute().left(0).bottom(0).w_full().h(FLOWER + 1);
    for (const [i, { kind, stage }] of this.flowers) {
      if (i < count) layer.child(sprite(`flower-${kind}-${stage}`, FLOWER, FLOWER).left(placeLeft(i)).bottom(1).opacity(FLOWER_OPACITY));
    }
    return layer;
  }

  /**
   * One agent's creature, resting at `spot` (its own spot in its home slot,
   * walk.js `ownSpot`); `frames` its
   * hops, if any; `trip` the trip it is on (or null), `long` whether its agent
   * has needed you for long (reactions.js `trackNeeds`) and `lineX` its place in
   * the line-up (or null); `snap` when the strip only now shows, so nothing
   * slides; `accent` and `outline` the colours of the focus pointer and its
   * outline; `cx` for a walk's or a trip's timer.
   * `leaving` is a leaver's record (see render): it starts from where it last
   * stood, heads for the nearer edge, and has no click, tooltip, marks,
   * focus pointer or sparkle.
   */
  creature(a, { spot, top, spaceNames, frames, trip, long, lineX, snap, leaving, accent, outline, cx }) {
    const id = a.address;
    const species = leaving?.species ?? this.species.get(id);
    const walk = leaving ? undefined : this.walks.get(id);

    let box = div().id(`creature-${id}`).relative().w(BOX_W).h(BOX_H);
    if (!leaving) {
      const space = a.space_name || spaceNames.get(a.space) || "";
      const label = [agentName(a), space].filter(Boolean).join(" · ") + ` (${WORD[a.status] ?? a.status})`;
      box = box
        .cursor_pointer()
        .tooltip(label)
        .accessibility_label(label)
        .on_click((_, cx) => {
          // A click on overlapping creatures stops at the top one (front to back).
          cx.stop_propagation();
          lookAt(this.needs, id, Date.now());
          run("agent.focus", { terminal: id });
          cx.notify();
        })
        .when(this.sparkles.has(id), (el) => el.child(sprite(`sparkle-${this.sparkles.get(id).frame}`, SPARK_W, SPARK_H).left(SPARK_X).top(SPARK_Y)));
    }
    box = box.child(this.bodyColumn(id, pose(a.status, trip, long), species, frames, a.focused ? { accent, outline } : null)).children(leaving ? [] : this.marks(a.status, id, trip, long));

    // A working creature roams the range on one native loop on its lane (see
    // walkFor). It steps on by walking (linear, about JOIN_SPEED, never over
    // TRIP_SPEED) to where its loop will be, then the loop takes over; when it
    // stops it is set down where it is and walks home on a trip (or to the
    // line-up, or off the strip). Otherwise, as the strip changes, it slides
    // to its own spot.
    //
    // A trip (walk-in, to the line-up or back, or home from a walk) is one
    // native `left` transition on the lane, linear at the trip's pace (see
    // tripLane). The transition is set a render before the value moves: a
    // probe reports each of those renders laid out, then the lane is given
    // its target, and a timer says when it should be there. No walk runs on a
    // trip (a walker stops first). A walk-in starts at an edge; a leaver stops
    // if walking, or lets its old trip end, waves, then walks off the edge
    // nearer to where it stood. The lane is the only thing that moves sideways.
    // Set down at once (`still`) or on a strip that only now shows (`snap`), the lane gets no transition.
    const bare = this.still.delete(id) || snap;
    const go = walk ? this.walkLane(id, walk, bare, cx) : this.tripLane(id, trip, spot, leaving ? nearerEdge(leaving.left, BOX_W, this.width) : lineX ?? spot, cx);
    if (!leaving) {
      this.spots.set(id, go.left);
      this.slides.set(id, slideTo(this.slides.get(id), go.left, bare || !go.policy ? 0 : go.policy.duration, Date.now()));
    }
    return div()
      .id(`lane-${id}`)
      .absolute()
      .top(top)
      .left(go.left)
      .w(BOX_W)
      .h(BOX_H)
      .when(go.loop, (el) => el.loop("left", { from: walk.from, to: walk.to, period: walk.period, easing: WALK_EASING }))
      .when(!bare && go.policy, (el) => el.transition("left", go.policy))
      .child(box)
      .children(go.probes ?? [])
      .when(go.probe, (el) => el.child(this.tripProbe(id, trip)));
  }

  /**
   * Where `id`'s lane stands this render, the transition it is given, and
   * whether the trip's probe goes in, for `trip` heading to `target`:
   *   none   at its own spot, sliding there when the strip changes
   *   wait   where the last trip was heading (or home), the new pace set; its probe in
   *          (a leaver's report waits for its old trip's end, see advance)
   *   wave   a leaver, still there, waving until its timer (see advance)
   *   set    still there (a walk-in: at its edge), the pace for the way to `target` set; its probe in
   *   go     at `target`; a new target restarts the slide, and its timer
   *   there  at its place in line, moving up one place at a time
   */
  tripLane(id, trip, spot, target, cx) {
    switch (trip?.stage) {
      case "wait":
        trip.from = trip.via ?? spot;
        return { left: trip.from, policy: trip.ms ? linear(trip.ms) : LANE_EASE, probe: true };
      case "wave":
        trip.from = trip.via ?? spot;
        return { left: trip.from, policy: trip.ms ? linear(trip.ms) : LANE_EASE, probe: false };
      case "set":
        trip.from = trip.via ?? spot;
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
        return { left: spot, policy: LANE_EASE, probe: false };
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
   * bubble, or the "z"s. It never hops. The "!", or the hourglass of a `long`
   * wait, shows on any trip; a sleeper walking (on a trip in set or go, or walking home) has no "z".
   */
  marks(status, id, trip, long) {
    const bubble = (kind) => sprite(`bubble-${kind}`, BUBBLE, BUBBLE).left(BUBBLE_X).top(0);
    switch (status) {
      case "working":
        return [];
      case "blocked":
        // A gentle pulse that never fades the drawing below high contrast.
        return [bubble(long ? "hourglass" : "alert").id(`alert-${id}`).loop("opacity", { from: 0.85, to: 1, period: 1400 })];
      case "done":
        return [bubble("check")];
      default:
        return pose(status, trip) === "walk" ? [] : this.snore(id);
    }
  }

  /**
   * The body standing on a spacer of blank lines, at BODY_Y when on the
   * ground. A hop is native frames that shorten the spacer (hops.js), so only
   * the body leaves the ground, with the focus pointer (`pointer`, its
   * `{ accent, outline }` colours, or null) above it; bubbles and `z`s stay put by the head. Every
   * creature has the spacer, hopping or not.
   */
  bodyColumn(id, look, species, frames, pointer) {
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
      .child(div().relative().w(BODY).h(BODY).children(this.bodies(look, species, id)).when(pointer !== null, (el) => el.child(this.focusPointer(pointer.accent, pointer.outline))));
  }

  snore(id) {
    return [
      sprite("z", Z, Z).id(`z1-${id}`).left(BUBBLE_X).top(10).loop("top", { from: 12, to: 8, period: 2600 }).opacity(0.9),
      sprite("z-small", Z_SMALL, Z_SMALL).id(`z2-${id}`).left(BUBBLE_X + Z).top(1).loop("top", { from: 0, to: 3, period: 2600 }).loop("opacity", { from: 0.3, to: 0.8, period: 2600 }),
    ];
  }

  /**
   * The "you are here" pointer: a downward triangle (POINTER) in `accent`,
   * centred over the body, inside a 1-art-px outline in `outline` (the theme
   * background) so brightness, not hue, sets it apart from clouds and sky. Its
   * fill is two art rows above the tallest heads, the outline one; in the
   * body's box so it hops with the body. At the top of a hop its outline is on
   * the 54 px strip's row 1. The wrapper starts one art row above the fill, at
   * the outline's top.
   */
  focusPointer(accent, outline) {
    const left = (w) => ((BODY / PX - w) / 2) * PX;
    return div()
      .absolute()
      .left(0)
      .top(POINTER_Y - PX)
      .w(BODY)
      .h((POINTER.length + 2) * PX)
      .children([
        ...POINTER.map((w, r) => div().absolute().left(left(w) - PX).top(r * PX).w((w + 2) * PX).h(3 * PX).bg(outline)),
        ...POINTER.map((w, r) => div().absolute().left(left(w)).top((r + 1) * PX).w(w * PX).h(PX).bg(accent)),
      ]);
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
