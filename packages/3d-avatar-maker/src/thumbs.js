// The pictures on the maker's item grids: one picture sheet in the kit for each kind of item
// (kit/avatar/realistic-thumbs-<kind>.webp), its tiles in the order of the kind's list below. dev/thumbs.js
// draws the sheets from the avatar itself, from these same lists, so a tile is always where the grid looks
// for it. The eyes have no sheet of their own: their grid shows the irises in realistic-eyes.webp.
import { urlOf } from "./kitfiles.js";
import {
  BUILT_IN_PRESETS,
  EYE_PICTURES,
  MAKEUP_PRESETS,
  REALISTIC_BEARDS,
  REALISTIC_BROWS,
  REALISTIC_CLOTHES,
  REALISTIC_FABRICS,
  REALISTIC_HAIR,
  REALISTIC_HORNS,
  REALISTIC_TUSKS,
  RACES,
} from "./looks.js";

/** Tiles across a sheet, and each tile's size in pixels. */
export const SHEET_ACROSS = 8;
export const TILE = 128;

/** Each kind's tiles, as the values its grid picks: [value, …] in the order they're drawn on its sheet. */
export const SHEETS = {
  presets: BUILT_IN_PRESETS.map((_, at) => String(at)),
  hair: REALISTIC_HAIR.map(([value]) => value),
  beards: REALISTIC_BEARDS.map(([value]) => value),
  brows: Array.from({ length: REALISTIC_BROWS }, (_, at) => String(at + 1)),
  makeup: ["none", ...MAKEUP_PRESETS.map(([value]) => value)],
  clothes: REALISTIC_CLOTHES.map(([value]) => value),
  fabrics: REALISTIC_FABRICS.map(([value]) => value),
  races: RACES.map(([value]) => value),
  horns: REALISTIC_HORNS.map(([value]) => value),
  tusks: REALISTIC_TUSKS.map(([value]) => value),
};

/** The irises' picture: 5 × 5 tiles, EYE_PICTURES in order and then the model's own iris in grey. */
const EYES_ACROSS = 5;

/**
 * The CSS that shows tile `value` of `kind` as a background ("" when the kind has no such tile): the sheet
 * stretched so one tile fills the box, moved to that tile. `tint` is the eyes' own iris.
 */
export function thumbStyle(kind, value) {
  if (kind === "eyes") {
    const at = value === "tint" ? EYE_PICTURES.length : EYE_PICTURES.findIndex(([eye]) => eye === value);
    return at < 0 ? "" : tileCss(urlOf("realistic-eyes.webp"), at, EYES_ACROSS, EYES_ACROSS);
  }
  const list = SHEETS[kind];
  const at = list?.indexOf(value) ?? -1;
  if (at < 0) return "";
  return tileCss(urlOf(`realistic-thumbs-${kind}.webp`), at, SHEET_ACROSS, Math.ceil(list.length / SHEET_ACROSS));
}

function tileCss(url, at, across, down) {
  const x = across > 1 ? ((at % across) / (across - 1)) * 100 : 0;
  const y = down > 1 ? (Math.floor(at / across) / (down - 1)) * 100 : 0;
  return `background-image:url("${url}");background-size:${across * 100}% ${down * 100}%;background-position:${x}% ${y}%`;
}
