// The Look tab's settings, drawn and saved. A part with its Look on (looks.js LOOK_PARTS: skin, hair, eyes,
// clothes) is drawn with MToon, the toon material a VRM carries (VRMC_materials_mtoon): shading with an edge
// between light and shade, a rim of light and an outline. The values the preview is drawn with are the ones
// mtoonValues gives, and a saved VRM holds those same values (exporter.js), read back by three-vrm's loader the
// way any VRM app reads them, so the preview is what the VRM shows. A GLB has no place for them and is saved
// with the realistic materials.
import { BackSide, Color } from "three";
import { MToonMaterial } from "@pixiv/three-vrm";
import { LOOK_PARTS, lookPart } from "./looks.js";

/** The Look part a mesh of the figure belongs to, by its name, or null for none. */
export function lookPartOf(name = "") {
  if (name.startsWith("skin_") || name === "mouth") return "skin";
  // (Horns, tusks and a tail are drawn as the skin is: realistic-parts.js.)
  if (name === "tail" || name.startsWith("horns-") || name.startsWith("tusks-")) return "skin";
  if (["hair", "brows", "lashes", "beard"].includes(name)) return "hair";
  if (["iris", "eye_white", "cornea"].includes(name)) return "eyes";
  if (name.startsWith("cloth-")) return "clothes";
  // (Accessories from the packs, realistic-accessories.js, are drawn as the clothes are, without an outline.)
  if (name.startsWith("acc-")) return "clothes";
  return null;
}

/** Whether a mesh may have an outline: the skin (not the mouth's inside), the hair and beard, the clothes (not their trims or metal). */
const outlined = (name) =>
  name.startsWith("skin_") ||
  name === "tail" ||
  name.startsWith("horns-") ||
  name === "hair" ||
  name === "beard" ||
  (name.startsWith("cloth-") && !name.endsWith("-trim") && !name.endsWith("-metal"));

/**
 * How much darker a part's own colour is in its shade, unless a shade colour is chosen (linear red, green, blue):
 * the skin's a little warmer, as shade on skin is.
 */
const SHADE_OF = {
  skin: [0.6, 0.45, 0.43],
  hair: [0.45, 0.45, 0.45],
  eyes: [0.55, 0.55, 0.55],
  clothes: [0.5, 0.5, 0.5],
};
/** MToon's own value for how far the ambient light is evened out. */
const GI_EQUALIZATION = 0.9;
/**
 * The render order three-vrm's loader gives every mesh drawn in MToon (19 plus the material's queue offset, which
 * the maker leaves at 0): the preview gives its MToon meshes the same, to draw in the order a VRM app does.
 */
export const MTOON_RENDER_ORDER = 19;

const linear = (hex) => new Color().setHex(hex);
const round = (value) => Math.round(value * 1e5) / 1e5;
const rgb = (colour) => [round(colour.r), round(colour.g), round(colour.b)];

/**
 * A part's MToon values, as VRMC_materials_mtoon holds them (colours linear, [r, g, b]), for a material of the
 * part's whose own colour is `own` (a linear Color). `settings` are the part's (looks.js lookPart); `outline`
 * whether this mesh may have one.
 */
export function mtoonValues(part, settings, own, outline) {
  const shade =
    settings.shade !== undefined ? linear(settings.shade) : own.clone().multiply(new Color(...SHADE_OF[part]));
  const rim = linear(settings.rim).multiplyScalar(settings.rimStrength);
  const width = outline ? settings.outline : 0;
  return {
    specVersion: "1.0",
    shadeColorFactor: rgb(shade),
    shadingToonyFactor: settings.toony,
    shadingShiftFactor: settings.shift,
    giEqualizationFactor: GI_EQUALIZATION,
    parametricRimColorFactor: rgb(rim),
    rimLightingMixFactor: 1,
    parametricRimFresnelPowerFactor: settings.rimPower,
    parametricRimLiftFactor: settings.rimLift,
    outlineWidthMode: width > 0 ? "worldCoordinates" : "none",
    outlineWidthFactor: round(width / 1000),
    outlineColorFactor: rgb(linear(settings.outlineColour)),
    outlineLightingMixFactor: settings.outlineMix,
  };
}

/** A material's own colour, linear: a garment's from its points' colours (the cloth's, averaged), else its own. */
function ownColour(mesh, material) {
  const colours = material.vertexColors ? mesh.geometry.attributes.color : null;
  if (!colours) return material.color.clone();
  const sum = new Color(0, 0, 0);
  for (let at = 0; at < colours.count; at++) {
    sum.r += colours.getX(at);
    sum.g += colours.getY(at);
    sum.b += colours.getZ(at);
  }
  return sum.multiplyScalar(1 / Math.max(1, colours.count));
}

/**
 * The figure drawn with the look's Look: each mesh of a part that's on given an MToon material (and, with an
 * outline, a second one drawn from the back, as three-vrm's loader adds), its realistic material kept for a GLB
 * and the VRM's fallback (`mesh.userData.look`: { plain, colour, values }). Returns a function that lets the
 * MToon materials go.
 */
export function applyLook(figure, look) {
  const made = [];
  for (const mesh of figure.meshes) {
    const part = lookPartOf(mesh.name);
    const settings = part && look.realLook?.[part];
    if (!settings?.on || Array.isArray(mesh.material)) continue;
    const plain = mesh.material;
    const colour = ownColour(mesh, plain);
    const values = mtoonValues(part, lookPart(settings), colour, outlined(mesh.name));
    const surface = new MToonMaterial({
      name: plain.name,
      color: colour,
      map: plain.map ?? null,
      normalMap: plain.normalMap ?? null,
      ...(plain.normalMap ? { normalScale: plain.normalScale.clone() } : {}),
      transparent: plain.transparent,
      opacity: plain.opacity,
      alphaTest: plain.alphaTest,
      side: plain.side,
      depthWrite: plain.depthWrite,
      ...materialParams(values),
      // (Shade is the shade colour times the part's own picture, as a VRM writes it: exporter.js.)
      shadeMultiplyTexture: plain.map ?? null,
    });
    made.push(surface);
    mesh.userData.look = { plain, colour, values };
    mesh.renderOrder = MTOON_RENDER_ORDER;
    if (values.outlineWidthMode === "none") {
      mesh.material = surface;
      continue;
    }
    // (As three-vrm's loader outlines a mesh: the same points drawn again from the back, pushed out.)
    const outline = surface.clone();
    outline.name = `${plain.name} (Outline)`;
    outline.isOutline = true;
    outline.side = BackSide;
    made.push(outline);
    mesh.material = [surface, outline];
    const count = mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count;
    mesh.geometry.clearGroups();
    mesh.geometry.addGroup(0, count, 0);
    mesh.geometry.addGroup(0, count, 1);
  }
  return () => made.forEach((material) => material.dispose());
}

/** MToon's material parameters from its saved values, as three-vrm's loader reads them (colours as given). */
function materialParams(values) {
  const params = {};
  for (const [key, value] of Object.entries(values)) {
    if (key === "specVersion") continue;
    params[key] = Array.isArray(value) ? new Color().fromArray(value) : value;
  }
  return params;
}

/** Whether any part of a look has its Look on (a GLB is saved without it). */
export const lookIsOn = (look) => LOOK_PARTS.some(([part]) => look?.realLook?.[part]?.on);
