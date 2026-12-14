// The sidebar's space colour rules, as plain data with no Herdr imports, so
// `node scripts/sidebar-check.js` runs the rules the sidebar runs: six fixed
// colour-blind-safe presets (Okabe–Ito), the same in every theme; reading a typed
// hex colour; drawing a stored colour, old theme colours as their matching preset;
// tidying stored colours once; the least-used preset for a new space; the menu's
// swatches; and the letter colour that reads on a fill.

/** The presets, in menu order: [hex, name]. */
export const PALETTE = [
  ["#e69f00", "Orange"], ["#56b4e9", "Sky blue"], ["#009e73", "Bluish green"],
  ["#f0e442", "Yellow"], ["#0072b2", "Blue"], ["#cc79a7", "Reddish purple"],
];
/** The colour of a space with none stored. */
export const DEFAULT_COLOR = "#56b4e9";
/** The theme colour names spaces used to store, each to the preset of its hue. */
export const LEGACY = new Map([
  ["ansi6", "#56b4e9"], ["ansi3", "#f0e442"], ["ansi4", "#0072b2"],
  ["ansi5", "#cc79a7"], ["ansi2", "#009e73"], ["ansi1", "#e69f00"],
]);

const TYPED = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const HEX = /^#[0-9a-f]{6}$/i;
const LOWER = /^#[0-9a-f]{6}$/;

/** A typed colour (#rrggbb or #rgb, any case, "#" optional) as lowercase #rrggbb; null when it isn't one. */
export function parseHex(text) {
  const digits = TYPED.exec(text.trim())?.[1].toLowerCase();
  if (!digits) return null;
  return `#${digits.length === 3 ? [...digits].map((c) => c + c).join("") : digits}`;
}

/** The lowercase #rrggbb a stored colour draws as. */
export function fillOf(color) {
  if (typeof color !== "string") return DEFAULT_COLOR;
  if (LOWER.test(color)) return color;
  if (HEX.test(color)) return color.toLowerCase();
  return LEGACY.get(color) ?? DEFAULT_COLOR;
}

/** Rewrites `colors` to lowercase #rrggbb only (tokens to presets, unreadable values dropped); true when anything changed. */
export function migrateColors(colors) {
  let changed = false;
  for (const id in colors) {
    const color = colors[id];
    const next = typeof color !== "string" ? undefined
      : HEX.test(color) ? color.toLowerCase()
      : LEGACY.get(color);
    if (next === color) continue;
    if (next === undefined) delete colors[id];
    else colors[id] = next;
    changed = true;
  }
  return changed;
}

/** Gives every uncoloured space but "~" the least-used preset (ties to the earliest) in `colors`; true when it assigned. */
export function assignColors(colors, sp) {
  let counts;
  for (const s of sp) {
    if (colors[s.id] || s.name === "~") continue;
    if (!counts) {
      counts = PALETTE.map(() => 0);
      for (const color of Object.values(colors)) {
        const i = PALETTE.findIndex((p) => p[0] === color);
        if (i >= 0) counts[i]++;
      }
    }
    let best = 0;
    for (let i = 1; i < counts.length; i++) if (counts[i] < counts[best]) best = i;
    colors[s.id] = PALETTE[best][0];
    counts[best]++;
  }
  return counts !== undefined;
}

/** The menu's swatches for a stored colour: the presets, plus the colour itself when it is custom. */
export function swatchesFor(color) {
  const hex = fillOf(color);
  return PALETTE.some((p) => p[0] === hex) ? PALETTE : [...PALETTE, [hex, hex]];
}

/** The WCAG relative luminance of a #rrggbb colour. */
export const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The WCAG contrast ratio of two #rrggbb colours, lighter over darker. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The letter colour that reads on a fill: near-black on light fills, white on dark ones. */
export const letterColor = fill => luminance(fill) > 0.18 ? "#1b1b1b" : "#ffffff";
