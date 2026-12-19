// Which clothes the maker has itself and which need the clothing pack (`3d-avatar-maker-wardrobe-clothes`). The
// maker keeps a few garments for each build, the spec's `maker.presets`, and the kit files they're made from
// at their own choices and fabric; every other garment file is the pack's (scripts/build-3d-avatar-maker-kit.mjs
// puts each where it belongs). The spec, and all the code that cuts, finishes and wears the clothes, stay here:
// the pack is storage. With the pack installed (packs.js lends its files: kitfiles.js lendKit), every garment is
// offered; without it, the maker's own, and of their choices and fabrics those whose files it has.
import { isLent } from "./kitfiles.js";
import { garmentPreset, REALISTIC_GARMENTS, wornOptions } from "./looks.js";
import { variantOf } from "./realistic-cut.js";

export const CLOTHES_PACK = "3d-avatar-maker-wardrobe-clothes";
/** A garment's kit file's name: its cloth, a style picture, or a fabric. */
export const GARMENT_FILE = /^realistic-(?:cloth-[a-z0-9_-]+(?:\.pack\.png|-detail\.webp)|fabric-[a-z0-9_]+\.webp)$/u;

/** The presets the maker has itself, without the pack. */
export const MAKER_PRESETS = new Set(REALISTIC_GARMENTS.maker.presets);

/**
 * The kit files a garment of `family` is made from with these `options` (each of its family's) and `fabric`: its
 * cloth, its style picture, its fabric and a trim's own fabric (a lace trim's).
 */
export function garmentFiles(family, options, fabric) {
  const variant = REALISTIC_GARMENTS.families[family]?.edges ? variantOf(family, options) : null;
  const fabrics = [
    fabric,
    ...Object.values(variant?.finish ?? {})
      .map((finish) => REALISTIC_GARMENTS.finishes[finish]?.fabric)
      .filter(Boolean),
  ];
  return [
    `realistic-cloth-${variant?.file ?? family}.pack.png`,
    ...(variant ? [`realistic-cloth-${variant.file}-${variant.picture}-detail.webp`] : []),
    ...[...new Set(fabrics)].map((name) => `realistic-fabric-${name}.webp`),
  ];
}

/** The kit files the maker keeps: its own presets', each at its own choices and in its own fabric. */
export const MAKER_FILES = new Set(
  REALISTIC_GARMENTS.maker.presets.flatMap((name) => {
    const preset = garmentPreset(name);
    if (!preset) throw new Error(`wardrobe: the spec's maker.presets names "${name}", which isn't a preset`);
    return garmentFiles(preset.family, wornOptions(preset), preset.fabric);
  }),
);

/** Whether a garment file is at hand: the maker's own, or lent by the installed pack. */
export const fileHere = (name) => MAKER_FILES.has(name) || isLent(name);
const hasPack = { now: false };
/** Notes the clothing pack as installed (packs.js), once its files are lent. */
export const noteClothesPack = () => {
  hasPack.now = true;
};

/** Whether the Outfit tab offers preset `name`: the maker's own, or any with the pack installed. */
export const presetOffered = (name) => MAKER_PRESETS.has(name) || hasPack.now;
/** Whether a fabric's picture is at hand. */
export const fabricHere = (fabric) => fileHere(`realistic-fabric-${fabric}.webp`);
/** Whether a garment of `family` can be made with these choices and fabric: all its files at hand. */
export const filesHere = (family, options, fabric) => garmentFiles(family, options, fabric).every(fileHere);
