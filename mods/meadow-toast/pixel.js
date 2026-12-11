// Meadow's Pixel style (Settings > Look > Style), shared by Meadow's mods. A mod can't
// import from another mod's folder, so every mod that draws Pixel keeps an identical copy
// of this file. The original is mods/meadow-pixel/pixel.js; `node scripts/pixel-check.js`
// fails when a copy differs.
import { div, svg } from "gpui-kit";
import { checking, layoutOptions } from "herdr";

// The style `herdr-app check` renders (a check has no layout options): Pixel, the one with
// the new code paths. A scratch copy set to "smooth" shows Smooth still renders as before.
const CHECK_STYLE = "pixel";
const KIT = "mods/meadow-pixel";

/** The layout's Style option is Pixel. */
export const pixel = () => (checking() ? CHECK_STYLE : layoutOptions().style) === "pixel";

export const FONT = "Pixel Operator"; // body text
export const MARK_FONT = "Pixel Operator 8"; // space-mark letters (2 px pixels)
export const TEXT = 16; // the one text size: whole font pixels in both fonts
export const LINE = "16px"; // ascent + descent of both at 16 px
export const ICON = 14; // 7x7 art at 2 px
export const BORDER = 2;
export const SHADOW = 2; // the hard shadow under Meadow's popups
export const CLEAR = "#00000000"; // an unselected row's border, so selecting it moves nothing

/** Body text in Pixel, on an element whose children inherit it. */
export const pixelText = (el) => el.font_family(FONT).text_size(TEXT).line_height(LINE);
/** Heading text in Pixel: the body font in bold, so a heading is no taller than its rows. */
export const headText = (el) => el.font_family(FONT).font_bold().text_size(TEXT).line_height(LINE);
/** A space mark's letter in Pixel: the chunky 2 px font on its own tile. */
export const markText = (el) => el.font_family(MARK_FONT).text_size(TEXT).line_height(LINE);
/** A text size: `size` in Smooth, TEXT in Pixel. */
export const ts = (size) => (pixel() ? TEXT : size);
/** A corner radius: `r` in Smooth, square in Pixel. */
export const rad = (r) => (pixel() ? 0 : r);

/** Meadow's pixel icon `name`, 14 px, tinted with the text colour. */
export const pixelIcon = (name) => svg(`${KIT}/icons/${name}.svg`).size(ICON);
/** Herdr's icon `mods/<from>/<name>.svg` at `size` in Smooth; Meadow's pixel icon `name` in Pixel. */
export const iconFor = (from, name, size) => (pixel() ? pixelIcon(name) : svg(`mods/${from}/${name}.svg`).size(size));

const SPIN_FRAMES = 8;
const SPIN_MS = 110;
// A frame's 7 art rows and the blank row under them, at 2 px: a frame drawn up to a row off
// (spacer rounding at a fractional screen scale) shows a blank row, never one of its neighbour's.
const SPIN_PITCH = 16;
// The spacer above the strip, by frame: 8 blank lines show the strip's first frame, 1 its last.
const SPIN_AIR = Array.from({ length: SPIN_FRAMES }, (_, i) => Array(SPIN_FRAMES - i).fill(" ").join("\n"));

/**
 * The working spinner: icons/spinner.svg stacks 8 frames 16 px apart; native `frames` shorten a
 * blank-line spacer above it (the pasture's hop trick), so one frame's 7 art rows at a time show
 * in a 14 px window.
 * Every spinner runs on Herdr's one clock. `key`: unique within the view.
 */
export function spinner(t, key) {
  return div().id(`spin-${key}`).relative().size(ICON).flex_none().overflow_hidden().text_color(t.working)
    .child(div().absolute().left(0).top(-SPIN_FRAMES * SPIN_PITCH).w(ICON).flex().flex_col()
      .child(div().id(`spin-air-${key}`).w(ICON).flex_none().text_size(1).line_height(`${SPIN_PITCH}px`).frames(SPIN_AIR, SPIN_MS))
      .child(svg(`${KIT}/icons/spinner.svg`).w(ICON).h(SPIN_FRAMES * SPIN_PITCH).flex_none()));
}

const MARK = { blocked: "mark-blocked", done: "check", idle: "mark-idle" };

/** An agent state's 14 px mark, its shape telling the state (`!` tile, check, ring, spinner); an empty slot otherwise. */
export function statusMark(t, status, key) {
  if (status === "working") return spinner(t, key);
  if (!MARK[status]) return div().w(ICON).flex_none();
  return pixelIcon(MARK[status]).flex_none().text_color(status === "idle" ? t.idle ?? t.dim : t[status]);
}

/** The overlay size of one of Meadow's popups; in Pixel without Herdr's frame, with room for popupFrame's. */
export const popupSize = (width, height) => (pixel()
  ? { width: width + 2 * BORDER + SHADOW, height: height + 2 * BORDER + SHADOW, frame: "none" }
  : { width, height });

/** A popup's content in Pixel: square, a 2 px border, a hard 2 px shadow down and right.
 *  The box stays in normal flow (only the shadow is absolute): a popup whose content is all
 *  absolute has no size and shows nothing. */
export const popupFrame = (t, content) => div().size_full().relative().pr(SHADOW).pb(SHADOW)
  .child(div().absolute().left(SHADOW).top(SHADOW).right(0).bottom(0).bg(t.canvas))
  .child(div().size_full().flex().flex_col()
    .bg(t.popover).border(BORDER).border_color(t.border).child(content));
