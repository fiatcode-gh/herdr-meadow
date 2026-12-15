// Meadow's pixel kit code, shared by Meadow's mods: the fonts, text, icons, marks, empty scenes,
// loading mark and popup frame Meadow draws with on the creatures' 2 px grid. A mod can't import
// from another mod's folder, so every Meadow mod keeps an identical copy of this file. The
// original is mods/meadow-pixel/pixel.js; `node scripts/pixel-check.js` fails when a copy differs.
import { div, image, svg } from "gpui-kit";
import { layoutOptions } from "herdr";

const KIT = "mods/meadow-pixel";
const ART = "mods/pasture/art"; // the pasture's creatures, 16x16 art drawn at 2 px

export const FONT = "Pixel Operator"; // body text
export const MARK_FONT = "Pixel Operator 8"; // space-mark letters (2 px pixels)
export const TEXT = 16; // the one text size: whole font pixels in both fonts
export const LINE = "16px"; // ascent + descent of both at 16 px
export const ICON = 14; // 7x7 art at 2 px
export const BORDER = 2;
export const SHADOW = 2; // the hard shadow under Meadow's popups
export const CLEAR = "#00000000"; // an unselected row's border, so selecting it moves nothing

/** Body text, on an element whose children inherit it. */
export const pixelText = (el) => el.font_family(FONT).text_size(TEXT).line_height(LINE);
/** Heading text: the body font in bold, so a heading is no taller than its rows. */
export const headText = (el) => el.font_family(FONT).font_bold().text_size(TEXT).line_height(LINE);
/** A space mark's letter: the chunky 2 px font on its own tile. */
export const markText = (el) => el.font_family(MARK_FONT).text_size(TEXT).line_height(LINE);

/** Meadow's pixel icon `name`, 14 px, tinted with the text colour. */
export const pixelIcon = (name) => svg(`${KIT}/icons/${name}.svg`).size(ICON);

// The working core's pulse: Herdr's native `loop`, opacity only, so nothing moves.
const PULSE = { from: 0.25, to: 1, period: 1000 };

/**
 * The working mark: the idle ring at full colour with a 3x3 core in its hollow whose opacity
 * pulses. Nothing in it moves, so no screen scale can shift or crop it; a still frame is a ring
 * with a filled core, unlike the hollow idle ring.
 * Every pulse runs on Herdr's one clock. `key`: unique within the view.
 */
export function spinner(t, key) {
  return div().id(`spin-${key}`).relative().size(ICON).flex_none().text_color(t.working)
    .child(pixelIcon("mark-idle").absolute().left(0).top(0))
    .child(pixelIcon("core").id(`spin-core-${key}`).absolute().left(0).top(0).loop("opacity", PULSE));
}

const MARK = { blocked: "mark-blocked", done: "check", idle: "mark-idle" };

/** An agent state's 14 px mark, its shape telling the state (`!` tile, check, ring, ring with a core); an empty slot otherwise. */
export function statusMark(t, status, key) {
  if (status === "working") return spinner(t, key);
  if (!MARK[status]) return div().w(ICON).flex_none();
  return pixelIcon(MARK[status]).flex_none().text_color(status === "idle" ? t.idle ?? t.dim : t[status]);
}

// An empty scene: the puff at 32 px with what shows beside it, as the pasture draws them (a
// bubble at the top, a `z` by the head, both starting at the creature's last column).
const BODY = 32;
const SCENE_H = 42;
const BESIDE = 30;
const SCENES = { check: ["sit", "bubble-check", 24, 0], stand: ["stand"], sleep: ["sleep", "z", 14, 10] };

/**
 * An empty scene's pictures (app-home relative, placed in a box SCENE_H tall): `check` sits with
 * a check bubble, `stand` stands, `sleep` sleeps with a `z`. None with Creatures off.
 */
export function sceneArt(kind, creaturesOn) {
  if (!creaturesOn) return [];
  const [pose, beside, size, top] = SCENES[kind];
  const puff = { file: `${ART}/puff-${pose}.svg`, left: 0, top: SCENE_H - BODY, size: BODY };
  return beside ? [puff, { file: `${ART}/${beside}.svg`, left: BESIDE, top, size }] : [puff];
}

/**
 * An empty state's scene: the still puff (see sceneArt) over `text`, centred in a full-width
 * column; the caller centres it in its area. Null with Creatures off, where the state keeps its
 * plain text. A short label never wraps; `wrap` lets a sentence wrap, centred.
 */
export function emptyScene(t, kind, text, wrap = false) {
  const art = sceneArt(kind, layoutOptions().creatures !== false);
  if (!art.length) return null;
  return div().w_full().flex().flex_col().items_center().gap(8).text_color(t.dim).map(pixelText)
    .child(div().relative().flex_none().w(Math.max(...art.map((a) => a.left + a.size))).h(SCENE_H).opacity(0.6)
      .children(art.map((a) => image(a.file).absolute().left(a.left).top(a.top).size(a.size))))
    .child(div().map((el) => (wrap ? el.w_full().text_center() : el.whitespace_nowrap())).child(text));
}

// The loading mark's dots swing on Herdr's one triangle clock (no phase): dot i is lit while
// the swing is past ON[i], so on the way up they light in turn and on the way down go out in
// turn. A steep linear swing, clamped to 0..1, makes each hard on or off.
const ON = [0.25, 0.5, 0.75];
const STEEP = 100;
export const DOTS = ON.map((on) => ({ from: 0.5 - STEEP * on, to: 0.5 + STEEP * (1 - on), period: 1200, easing: "linear" }));
const DOT = 2; // one art pixel
const DOT_TOP = 10; // on the 2 px grid; the text's baseline is 13 px down its 16 px line

/** The loading mark: three 2 px dots, 2 px apart, lighting in turn; only opacity animates. `key`: unique within the view. */
export function loadingMark(t, key) {
  return div().id(`loading-${key}`).relative().flex_none().w(5 * DOT).h(TEXT)
    .children(DOTS.map((swing, i) => div().id(`loading-${key}-${i}`).absolute().left(2 * DOT * i).top(DOT_TOP).size(DOT).bg(t.dim).loop("opacity", swing)));
}

/** A loading line: `words` (no "…") and the loading mark where the "…" was. */
export const loadingLine = (t, words, key) => div().flex().flex_row().whitespace_nowrap().map(pixelText)
  .child(words).child(loadingMark(t, key).ml(DOT));

/** The overlay size of one of Meadow's popups: without Herdr's frame, with room for popupFrame's. */
export const popupSize = (width, height) => ({ width: width + 2 * BORDER + SHADOW, height: height + 2 * BORDER + SHADOW, frame: "none" });

/** A popup's content: square, a 2 px border, a hard 2 px shadow down and right.
 *  The box stays in normal flow (only the shadow is absolute): a popup whose content is all
 *  absolute has no size and shows nothing. */
export const popupFrame = (t, content) => div().size_full().relative().pr(SHADOW).pb(SHADOW)
  .child(div().absolute().left(SHADOW).top(SHADOW).right(0).bottom(0).bg(t.canvas))
  .child(div().size_full().flex().flex_col()
    .bg(t.popover).border(BORDER).border_color(t.border).child(content));
