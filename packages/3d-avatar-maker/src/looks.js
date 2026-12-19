// What an avatar can look like, as plain data: the menus the maker offers, and the check a saved look goes
// through (checkLook). A look is the choices made, each optional (missing: the body as made):
//
//   { body,                            "realistic": the one body (realistic.js)
//     height,                          a share of a usual adult's height (HEIGHTS)
//     realShape: { gender, … },        its sliders (REALISTIC_SHAPES), each -1 or 0 to 1
//     realRace,                        the race last picked (RACES): what it set is in the fields here
//     realTone, realFlush, realFreckles, realSkinTint,  its skin's tone (0 light to 1 dark), the flush of blood
//                                      under it, freckles and how much of a fantasy colour (colours.skin), 0 to 1
//     realHair, hairTint,              a hair style (REALISTIC_HAIR) and its colour (0xRRGGBB)
//     hairDye: { style, colour, colour3, amount },  how it's coloured beyond that (HAIR_DYES)
//     hairLength,                      its length, -1 to 1 on its style's own range (HAIR_LENGTHS), 0 as made
//     realBrows, realBeard,            a brow style (1 … REALISTIC_BROWS) and a beard (REALISTIC_BEARDS)
//     realAccessories: { slot: [{ id, side }] },  accessories from installed packs (packs.js), one in each of
//                                      ACCESSORY_SLOTS or several in a MANY_SLOTS one, each on its SIDES (missing: as
//                                      made); one whose pack isn't installed is kept, and not drawn, until it is
//     realHorns, realTusks, realTail,  horns and tusks (REALISTIC_HORNS, REALISTIC_TUSKS: a style or "none") and
//                                      a tail (true), with colours.horns (realistic-parts.js)
//     eyePicture,                      an eye picture (EYE_PICTURES), or "tint": the grey iris in colours.eyes
//     colours: { eyes, brows, beard, lips, nails, skin },  REALISTIC_COLOURS, each 0xRRGGBB (skin: a fantasy
//                                      skin's colour over its tone, as much as realSkinTint says)
//     makeup: { eyeshadow: { colour, amount }, eyeliner, blush, lipstick: { amount } },  MAKEUP_LAYERS
//     stubble: { shape, density, colour },  stubble painted on the skin (STUBBLE)
//     toenails, realBare,              painted toenails or not; its painted underwear off
//     realWear: { slot: { item, options, colour, colour2, blend, trims, fabric, thickness, hemThickness, hemWidth, splitWidth, splitHeight, slopeHeight, fit } },
//                                      its clothes (docs/GARMENTS.md)
//     physics: { part: { on, amount } },  what moves on springs (physics.js)
//     preset }                         the name of the preset it began from
import { checkPhysics } from "./physics.js";
import { optionUsual, optionValue, TEAR_SPOTS, tearOf } from "./realistic-cut.js";
import GARMENTS from "./realistic-garments.json" with { type: "json" };
import REACH from "./realistic-reach.json" with { type: "json" };

/** A choice of nothing ("none": no stubble). */
export const BARE = "none";
/** Hair colours: [hex, label]; a look holds the place in this list. */
export const HAIR_COLOURS = [
  [0x2b1d14, "Dark brown"],
  [0x4a2f1c, "Brown"],
  [0x7a4a26, "Chestnut"],
  [0xb08850, "Dark blond"],
  [0xe0c890, "Blond"],
  [0x1a1a1a, "Black"],
  [0x8c2f1e, "Red"],
  [0xbcbcbc, "Grey"],
  [0xf2f2f2, "White"],
  [0x4a6fa8, "Blue"],
  [0x7a4a9a, "Violet"],
  [0x3f8a5a, "Green"],
  [0xd06a8c, "Pink"],
];
/** Heights a look may have, as a share of the usual. */
export const HEIGHTS = [0.55, 1.15];

const isColour = (value) => Number.isInteger(value) && value >= 0 && value <= 0xffffff;
const isRecord = (value) => !!value && typeof value === "object" && !Array.isArray(value);
/**
 * A look as saved or sent, made safe: only the choices there are, each one of its menu (or left out). Returns {}
 * for anything else. Every look is the Realistic body's (realistic.js): a look saved for the MakeHuman Male or
 * Female body the maker had before 0.1.38 (or from Wanderworld) opens as one of that build, its height, hair
 * colour, eye picture, colours, makeup and stubble kept, and the rest of it (its sliders, clothes) left out.
 */
export function checkLook(raw) {
  if (!isRecord(raw)) return {};
  const look = { body: REALISTIC };
  if (Number.isFinite(raw.height)) look.height = Math.max(HEIGHTS[0], Math.min(HEIGHTS[1], Number(raw.height)));
  // Its sliders, its skin's tone (0 light to 1 dark) and its hair style. (An old body's build: male or female.)
  if (isRecord(raw.realShape)) {
    look.realShape = {};
    for (const [key] of REALISTIC_SHAPES) {
      const value = Number(raw.realShape[key]);
      const [least, most] = SHAPE_RANGE[key];
      const held = Number.isFinite(value) ? Math.max(least, Math.min(most, value)) : 0;
      if (held !== 0) look.realShape[key] = held;
    }
  } else if (raw.body === "male" || raw.body === "female") look.realShape = { gender: raw.body === "male" ? -1 : 1 };
  if (Number.isFinite(raw.realTone)) look.realTone = Math.max(0, Math.min(1, Number(raw.realTone)));
  if (REALISTIC_HAIR.some(([style]) => style === raw.realHair)) look.realHair = raw.realHair;
  // (Its hair's colour; an old look's from its list of hair colours.)
  if (isColour(raw.hairTint)) look.hairTint = raw.hairTint;
  else if (Number.isInteger(raw.hairColour) && HAIR_COLOURS[raw.hairColour])
    look.hairTint = HAIR_COLOURS[raw.hairColour][0];
  // (How it's coloured beyond that, HAIR_DYES: a style of colouring, its colours and its amount, 0 to 1. And its
  // length, a place on its style's range: -1 shortest, 0 as made, 1 longest; HAIR_LENGTHS.)
  const dye = isRecord(raw.hairDye) ? HAIR_DYES.find(([style]) => style === raw.hairDye.style) : null;
  if (dye && dye[0] !== "solid") {
    look.hairDye = { style: dye[0] };
    if (isColour(raw.hairDye.colour)) look.hairDye.colour = raw.hairDye.colour;
    if (dye[3].third && isColour(raw.hairDye.colour3)) look.hairDye.colour3 = raw.hairDye.colour3;
    if (dye[3].amount && Number.isFinite(raw.hairDye.amount))
      look.hairDye.amount = Math.round(Math.max(0, Math.min(1, raw.hairDye.amount)) * 1000) / 1000;
  }
  if (Number.isFinite(raw.hairLength)) {
    const place = Math.round(Math.max(-1, Math.min(1, raw.hairLength)) * 1000) / 1000;
    if (place !== 0) look.hairLength = place;
  }
  if (Number.isInteger(raw.realBrows) && raw.realBrows >= 1 && raw.realBrows <= REALISTIC_BROWS)
    look.realBrows = raw.realBrows;
  if (REALISTIC_BEARDS.some(([style]) => style === raw.realBeard)) look.realBeard = raw.realBeard;
  // (Horns, tusks and a tail: realistic-parts.js.)
  if (REALISTIC_HORNS.some(([style]) => style === raw.realHorns) && raw.realHorns !== BARE)
    look.realHorns = raw.realHorns;
  if (REALISTIC_TUSKS.some(([style]) => style === raw.realTusks) && raw.realTusks !== BARE)
    look.realTusks = raw.realTusks;
  if (raw.realTail === true) look.realTail = true;
  // (Accessories from the packs: kept by their id while their pack isn't installed. One a slot, or several in a
  // MANY_SLOTS one; a look made before sides were has one id a slot.)
  if (isRecord(raw.realAccessories)) {
    const worn = {};
    for (const [slot] of ACCESSORY_SLOTS) {
      const given = raw.realAccessories[slot];
      const kept = [];
      for (const each of Array.isArray(given) ? given : given === undefined ? [] : [given]) {
        const entry = typeof each === "string" ? { id: each } : each;
        if (!isRecord(entry) || typeof entry.id !== "string" || !PIECE_ID.test(entry.id)) continue;
        if (kept.some((other) => other.id === entry.id)) continue;
        kept.push(SIDES.includes(entry.side) ? { id: entry.id, side: entry.side } : { id: entry.id });
      }
      if (kept.length) worn[slot] = kept.slice(-(MANY_SLOTS.has(slot) ? MOST_IN_SLOT : 1));
    }
    if (Object.keys(worn).length) look.realAccessories = worn;
  }
  if (raw.eyePicture === TINT || EYE_PICTURES.some(([picture]) => picture === raw.eyePicture))
    look.eyePicture = raw.eyePicture;
  if (typeof raw.toenails === "boolean") look.toenails = raw.toenails;
  // (Its painted underwear is on unless this is set.)
  if (raw.realBare === true) look.realBare = true;
  // Its skin's own colour (realistic.js): the flush of blood under it (missing: REALISTIC_FLUSH_USUAL) and freckles, 0…1.
  for (const field of ["realFlush", "realFreckles", "realSkinTint"])
    if (Number.isFinite(raw[field])) look[field] = Math.round(Math.max(0, Math.min(1, raw[field])) * 1000) / 1000;
  // Its clothes: { slot: { item, options, colour, colour2, blend, trims, fabric, thickness, hemThickness } }, each a
  // garment of that slot's, its options, colours, fabric and thicknesses its own if given (docs/GARMENTS.md).
  if (isRecord(raw.realWear)) {
    const worn = {};
    for (const [slot] of REALISTIC_SLOTS) {
      const entry = raw.realWear[slot];
      const item = REALISTIC_CLOTHES.find(([name, , of]) => of === slot && name === entry?.item);
      if (!item) continue;
      worn[slot] = { item: item[0] };
      if (isColour(entry.colour)) worn[slot].colour = entry.colour;
      if (REALISTIC_FABRICS.some(([fabric]) => fabric === entry.fabric)) worn[slot].fabric = entry.fabric;
      // (Its family's options, only values it has; a second colour and how it's laid over the first; a trim colour.)
      if (isRecord(entry.options)) {
        // (Pants' old Sides, a split up the sides, is a short rounded arch at the sides now; and Split at was one
        // place or a pair, toggles now.)
        const given =
          entry.options.sides === "split"
            ? { ...entry.options, split: "arch", splitAt: "sides" }
            : { ...entry.options };
        given.splitAt = OLD_SPLIT_PLACES[given.splitAt] ?? given.splitAt;
        // (A split's height was a choice of four; it's a length now, of the way up to the edge above it.)
        const height = OLD_SPLIT_HEIGHTS[given.splitHeight];
        if (height !== undefined && !Number.isFinite(entry.splitHeight)) worn[slot].splitHeight = height;
        const options = {};
        for (const [option, spec] of optionsOf(garmentPreset(item[0]).family)) {
          const value = optionValue(spec, given[option]);
          if (value !== undefined) options[option] = value;
        }
        if (Object.keys(options).length) worn[slot].options = options;
      }
      if (isColour(entry.colour2)) worn[slot].colour2 = entry.colour2;
      // (How thick its cloth and its hems are, each a share of its fabric's own: CLOTH_THICKNESS.)
      for (const field of ["thickness", "hemThickness"])
        if (Number.isFinite(entry[field]))
          worn[slot][field] =
            Math.round(Math.max(CLOTH_THICKNESS[0], Math.min(CLOTH_THICKNESS[1], entry[field])) * 100) / 100;
      // (And how wide its hems and bands are, a share of its finishes' own: HEM_WIDTH.)
      if (Number.isFinite(entry.hemWidth))
        worn[slot].hemWidth = Math.round(Math.max(HEM_WIDTH[0], Math.min(HEM_WIDTH[1], entry.hemWidth)) * 100) / 100;
      // (And how wide its split's foot is, 0 (the split's own) to 1 (to the middle in front and behind): realistic-cut.js splitOf.)
      if (Number.isFinite(entry.splitWidth) && entry.splitWidth > 0)
        worn[slot].splitWidth = Math.round(Math.min(1, entry.splitWidth) * 100) / 100;
      // (And how long it is, 0 to 1 of the way up to the edge above it: realistic-cut.js splitTop.)
      if (Number.isFinite(entry.splitHeight))
        worn[slot].splitHeight = Math.round(Math.max(0, Math.min(1, entry.splitHeight)) * 100) / 100;
      // (And how high its slope is, 0 to 1 of the way up to the edge above it: realistic-cut.js slopeOf.)
      if (Number.isFinite(entry.slopeHeight))
        worn[slot].slopeHeight = Math.round(Math.max(0, Math.min(1, entry.slopeHeight)) * 100) / 100;
      // (And how it fits, one of REALISTIC_FITS: a family's that has fits.)
      if (REALISTIC_FITS.some(([fit]) => fit === entry.fit)) worn[slot].fit = entry.fit;
      // (And a top tucked into what's worn below it: realistic-clothes.js wornOf.)
      if (slot === "top" && entry.tucked === true) worn[slot].tucked = true;
      // (And whether its hems are ragged, and where it's torn: what's worn below, realistic-cut.js variantOf.)
      if (slot === "bottom" && entry.ragged === true) worn[slot].ragged = true;
      if (slot === "bottom" && Array.isArray(entry.tears)) {
        // (Each place once, in TEAR_SPOTS' order; a tear as made by its place's name alone, else what's changed.)
        const given = entry.tears.map(tearOf).filter(Boolean);
        const usual = tearOf(TEAR_SPOTS[0][0]);
        const tears = TEAR_SPOTS.flatMap(([name]) => {
          const tear = given.find(({ spot }) => spot === name);
          if (!tear) return [];
          const changed = Object.entries(tear).filter(([key, value]) => key !== "spot" && value !== usual[key]);
          return [changed.length ? { spot: name, ...Object.fromEntries(changed) } : name];
        });
        if (tears.length) worn[slot].tears = tears;
      }
      // (And how much the edges of what's worn under it show through it: realistic-finish.js lines. As made unless said.)
      if (Number.isFinite(entry.underShows))
        worn[slot].underShows =
          Math.round(Math.max(UNDER_SHOWS[0], Math.min(UNDER_SHOWS[1], entry.underShows)) * 100) / 100;
      if (REALISTIC_BLENDS.some(([blend]) => blend === entry.blend)) worn[slot].blend = entry.blend;
      // (Each edge's band its own colour: only the edges its family has.)
      if (isRecord(entry.trims)) {
        const edges = Object.keys(REALISTIC_GARMENTS.families[garmentPreset(item[0]).family].edges ?? {});
        const trims = Object.fromEntries(
          edges.filter((edge) => isColour(entry.trims[edge])).map((edge) => [edge, entry.trims[edge]]),
        );
        // (Kept even when empty: then none of its edges has a colour of its own, though its preset's had.)
        worn[slot].trims = trims;
      }
    }
    if (Object.keys(worn).length) look.realWear = worn;
  }
  // Stubble painted on the skin: one of its shapes, its density within 0 to 1 (missing: STUBBLE_DENSITY) and a
  // colour of its own if it has one.
  if (isRecord(raw.stubble) && STUBBLE.some(([shape]) => shape === raw.stubble.shape)) {
    const density = Number.isFinite(raw.stubble.density) ? raw.stubble.density : STUBBLE_DENSITY;
    look.stubble = { shape: raw.stubble.shape, density: Math.round(Math.max(0, Math.min(1, density)) * 1000) / 1000 };
    if (isColour(raw.stubble.colour)) look.stubble.colour = raw.stubble.colour;
  }
  const colours = {};
  for (const part of REALISTIC_COLOURS)
    if (isRecord(raw.colours) && isColour(raw.colours[part])) colours[part] = raw.colours[part];
  if (Object.keys(colours).length) look.colours = colours;
  // Makeup: each layer's colour and amount (0 to MAKEUP_MOST; none at 0), the lipstick's amount alone (its colour
  // is colours.lips).
  const makeup = {};
  for (const [layer] of MAKEUP_LAYERS) {
    const entry = isRecord(raw.makeup) && isRecord(raw.makeup[layer]) ? raw.makeup[layer] : {};
    if (!Number.isFinite(entry.amount)) continue;
    const amount = Math.round(Math.max(0, Math.min(MAKEUP_MOST, entry.amount)) * 1000) / 1000;
    if (layer === "lipstick") makeup.lipstick = { amount };
    else if (amount > 0 && isColour(entry.colour)) makeup[layer] = { colour: entry.colour, amount };
  }
  if (Object.keys(makeup).length) look.makeup = makeup;
  if (typeof raw.preset === "string" && raw.preset.trim()) look.preset = raw.preset.trim().slice(0, PRESET_NAME);
  // (The race last picked, RACES, for the Race page to show: what it set is in the sliders and colours.)
  if (RACES.some(([value]) => value === raw.realRace) && raw.realRace !== "human") look.realRace = raw.realRace;
  // Which of the hair, bust and buttocks move on springs, and how much (physics.js): { part: { on, amount } },
  // only where it differs from the usual (on, amount 1).
  const physics = checkPhysics(raw.physics);
  if (physics) look.physics = physics;
  // The Look tab's settings for each part (look.js): { part: { on, toony, shift, shade?, rim, rimStrength, rimPower,
  // rimLift, outline, outlineColour, outlineMix } }, each within its range (LOOK_SETTINGS).
  const realLook = checkRealLook(raw.realLook);
  if (realLook) look.realLook = realLook;
  return look;
}

/**
 * The Look tab's parts (look.js draws each with the toon material a VRM saves): [part, label, what it covers,
 * whether it may have an outline]. A part keeps its realistic material until its Look is turned on.
 */
export const LOOK_PARTS = [
  ["skin", "Skin", "The skin of the face and body, and the inside of the mouth.", true],
  ["hair", "Hair", "The hair, brows, lashes and beard. The outline goes round the hair and beard only.", true],
  ["eyes", "Eyes", "The whites, the irises and the clear front of each eye. Eyes have no outline.", false],
  ["clothes", "Clothes", "Every garment worn.", true],
];
/**
 * A part's Look settings, [setting, least, most, usual]: how sharp the edge between light and shade is (MToon's
 * shading toony factor), where it falls (its shading shift), how strong, tight and lifted the rim of light is,
 * the outline's width in millimetres and how much the light colours it. Colours (shade, rim, outlineColour) are
 * apart: LOOK_COLOURS.
 */
export const LOOK_SETTINGS = [
  ["toony", 0, 1, 0.9],
  ["shift", -1, 1, 0],
  ["rimStrength", 0, 1, 0],
  ["rimPower", 0.5, 20, 5],
  ["rimLift", 0, 1, 0],
  ["outline", 0, 10, 0],
  ["outlineMix", 0, 1, 1],
];
/** A part's Look colours and their usual ones: the shade has none (the part's own colour, darker, look.js). */
export const LOOK_COLOURS = { shade: undefined, rim: 0xffffff, outlineColour: 0x1a1414 };

/** A part's Look settings filled in: `raw`'s where valid, the usual for the rest; `on` only if it says so. */
export function lookPart(raw = {}) {
  const part = { on: raw?.on === true };
  for (const [setting, least, most, usual] of LOOK_SETTINGS) {
    const value = Number(raw?.[setting]);
    part[setting] = Number.isFinite(value) ? Math.round(Math.max(least, Math.min(most, value)) * 1000) / 1000 : usual;
  }
  for (const [colour, usual] of Object.entries(LOOK_COLOURS)) {
    if (isColour(raw?.[colour])) part[colour] = raw[colour];
    else if (usual !== undefined) part[colour] = usual;
  }
  return part;
}

/** A look's `realLook` made safe: each part of LOOK_PARTS it names, filled in (lookPart); undefined if none. */
function checkRealLook(raw) {
  if (!isRecord(raw)) return undefined;
  const parts = LOOK_PARTS.filter(([part]) => isRecord(raw[part])).map(([part]) => [part, lookPart(raw[part])]);
  return parts.length ? Object.fromEntries(parts) : undefined;
}

/**
 * Ready-made Looks, each for every part at once: [value, label, what it does, a part's settings (lookPart), or
 * null for every part's Look off]. `parts` has what differs for a part: the hair is made of thin strands, which an
 * outline would draw each in a dark line, so the presets leave it without one.
 */
export const LOOK_PRESETS = [
  ["realistic", "Realistic", "Every part as it's made: each part's Look off.", null],
  [
    "soft",
    "Soft toon",
    "A soft edge between light and shade, a faint rim of light, and no outlines.",
    { on: true, toony: 0.5, shift: -0.1, rimStrength: 0.2, rimPower: 4, rimLift: 0.1 },
  ],
  [
    "outlined",
    "Outlined",
    "Smooth shading with a thin dark outline round the figure and its clothes.",
    { on: true, toony: 0.7, shift: 0, outline: 1, outlineMix: 1, parts: { hair: { outline: 0 } } },
  ],
  [
    "cel",
    "Cel shaded",
    "Light and shade as two flat tones with a hard edge, a bright rim, and a bold outline.",
    {
      on: true,
      toony: 1,
      shift: -0.05,
      rimStrength: 0.35,
      rimPower: 6,
      rimLift: 0,
      outline: 1.6,
      outlineMix: 0.5,
      // (A rim on thin strands lights a whole lock: the hair's is fainter.)
      parts: { hair: { outline: 0, rimStrength: 0.12 } },
    },
  ],
];

/** The `realLook` a Look preset sets: every part with the preset's settings, or undefined (every part off). */
export function lookPreset(value) {
  const [, , , settings] = LOOK_PRESETS.find(([preset]) => preset === value) ?? [];
  if (!settings) return undefined;
  const { parts = {}, ...all } = settings;
  return Object.fromEntries(LOOK_PARTS.map(([part]) => [part, lookPart({ ...all, ...parts[part] })]));
}

/** The body (realistic.js), the maker's one: a look's `body`. */
export const REALISTIC = "realistic";
/**
 * The Realistic body's sliders: [key (the shape key in its file), label, tab, what it changes, its ends, both
 * ways, the group it's shown in]. One-way sliders start at the left; two-way ones have the body's own shape in
 * the middle. (assets/scripts/make_realistic.py SLIDERS has the same keys, and names each one's morph.)
 */
export const REALISTIC_SHAPES = [
  [
    "gender",
    "Male or female",
    "body",
    "The whole body and face, from a male build to a female one.",
    ["Male", "Female"],
    true,
    "Build",
  ],
  ["fat", "Weight", "body", "Fat all over the body and face.", ["Min", "Heavy"], false, "Build"],
  ["muscular", "Muscle", "body", "Muscle all over the body.", ["Min", "Muscular"], false, "Build"],
  ["lean", "Lean", "body", "Less fat, with the muscles showing.", ["Min", "Lean"], false, "Build"],
  ["thin", "Thin", "body", "Very little fat or muscle.", ["Min", "Thin"], false, "Build"],
  ["ectomorph", "Slight frame", "body", "A narrow, light frame.", ["Min", "Slight"], false, "Build"],
  ["mesomorph", "Athletic frame", "body", "A broad-shouldered, athletic frame.", ["Min", "Athletic"], false, "Build"],
  ["endomorph", "Stocky frame", "body", "A wide, soft frame.", ["Min", "Stocky"], false, "Build"],
  [
    "proportions",
    "Leg length",
    "body",
    "Longer legs and a shorter body, or the other way.",
    ["Shorter legs", "Longer legs"],
    true,
    "Build",
  ],
  ["old", "Age", "body", "An older face and body.", ["Min", "Old"], false, "Build"],
  [
    "head_size",
    "Head size",
    "body",
    "The whole head larger or smaller, with its eyes, hair and what's worn on it, as a dwarf's, halfling's or gnome's is larger for their height.",
    ["Smaller", "Larger"],
    true,
    "Build",
  ],
  [
    "asymmetry",
    "Asymmetry",
    "body",
    "Makes the two sides of the face and body differ a little, as real ones do.",
    ["One way", "The other"],
    true,
    "Build",
  ],
  ["breasts", "Breast size", "body", "The size of the breasts.", ["Min", "Larger"], false, "Chest and shoulders"],
  [
    "flat_chest",
    "Flat chest",
    "body",
    "Takes the breasts down to a flat chest.",
    ["Min", "Flat"],
    false,
    "Chest and shoulders",
  ],
  [
    "round_breasts",
    "Round breasts",
    "body",
    "Rounder, higher breasts, as implants are.",
    ["Min", "Rounder"],
    false,
    "Chest and shoulders",
  ],
  ["areolas", "Areolas", "body", "The size of the areolas' shape.", ["Smaller", "Larger"], true, "Chest and shoulders"],
  ["nipples", "Nipples", "body", "How far the nipples stand out.", ["Flatter", "Fuller"], true, "Chest and shoulders"],
  [
    "shoulders",
    "Shoulder width",
    "body",
    "How wide the shoulders are.",
    ["Narrower", "Wider"],
    true,
    "Chest and shoulders",
  ],
  [
    "upper_back",
    "Upper back",
    "body",
    "How broad the back is across the shoulder blades.",
    ["Narrower", "Broader"],
    true,
    "Chest and shoulders",
  ],
  [
    "trapezius",
    "Trapezius",
    "body",
    "The muscle between the neck and the shoulders.",
    ["Smaller", "Larger"],
    true,
    "Chest and shoulders",
  ],
  ["ribs", "Rib cage", "body", "How wide the rib cage is.", ["Narrower", "Wider"], true, "Chest and shoulders"],
  ["waist", "Waist", "body", "How wide the waist is.", ["Narrower", "Wider"], true, "Waist and hips"],
  ["belly", "Belly", "body", "A rounder belly.", ["Flatter", "Rounder"], true, "Waist and hips"],
  ["navel", "Navel", "body", "A navel that stands out.", ["Inward", "Outward"], true, "Waist and hips"],
  ["hips", "Hips", "body", "How wide the hips are.", ["Narrower", "Wider"], true, "Waist and hips"],
  ["glutes", "Buttocks", "body", "The size of the buttocks.", ["Smaller", "Larger"], true, "Waist and hips"],
  [
    "glute_fold",
    "Buttock crease",
    "body",
    "The crease under each buttock.",
    ["Shallower", "Deeper"],
    true,
    "Waist and hips",
  ],
  [
    "cleft_width",
    "Cleft width",
    "body",
    "How far apart the buttocks are.",
    ["Narrower", "Wider"],
    true,
    "Waist and hips",
  ],
  [
    "cleft_depth",
    "Cleft depth",
    "body",
    "How deep the cleft between the buttocks is.",
    ["Shallower", "Deeper"],
    true,
    "Waist and hips",
  ],
  [
    "biceps",
    "Upper arms, front",
    "body",
    "How thick the upper arms are at the front.",
    ["Thinner", "Thicker"],
    true,
    "Arms and hands",
  ],
  [
    "triceps",
    "Upper arms, back",
    "body",
    "How thick the upper arms are at the back.",
    ["Thinner", "Thicker"],
    true,
    "Arms and hands",
  ],
  ["forearms", "Forearms", "body", "How thick the forearms are.", ["Thinner", "Thicker"], true, "Arms and hands"],
  ["armpits", "Armpit height", "body", "How high the armpits sit.", ["Lower", "Higher"], true, "Arms and hands"],
  ["hand_size", "Hand size", "body", "The size of the hands.", ["Smaller", "Larger"], true, "Arms and hands"],
  [
    "hand_girth",
    "Hand thickness",
    "body",
    "How thick the hands and fingers are.",
    ["Thinner", "Thicker"],
    true,
    "Arms and hands",
  ],
  [
    "nail_length",
    "Fingernail length",
    "body",
    "How long the fingernails are.",
    ["Min", "Long"],
    false,
    "Arms and hands",
  ],
  [
    "nail_points",
    "Fingernail shape",
    "body",
    "Fingernails filed to a point.",
    ["Rounded", "Pointed"],
    false,
    "Arms and hands",
  ],
  ["thighs", "Thighs", "body", "How thick the thighs are.", ["Thinner", "Thicker"], true, "Legs and feet"],
  [
    "quads",
    "Thighs, front",
    "body",
    "The muscle at the front of the thighs.",
    ["Smaller", "Larger"],
    true,
    "Legs and feet",
  ],
  [
    "hamstrings",
    "Thighs, back",
    "body",
    "The muscle at the back of the thighs.",
    ["Smaller", "Larger"],
    true,
    "Legs and feet",
  ],
  ["thigh_gap", "Thigh gap", "body", "The space between the thighs.", ["Closer", "Wider"], true, "Legs and feet"],
  ["calves", "Calves", "body", "How thick the calves are.", ["Thinner", "Thicker"], true, "Legs and feet"],
  ["feet_size", "Foot size", "body", "The size of the feet.", ["Smaller", "Larger"], true, "Legs and feet"],
  ["flat_feet", "Foot arch", "body", "Feet with a low arch.", ["Arched", "Flat"], false, "Legs and feet"],
  ["toenail_length", "Toenail length", "body", "How long the toenails are.", ["Min", "Long"], false, "Legs and feet"],
  ["neck_girth", "Neck thickness", "body", "How thick the neck is.", ["Thinner", "Thicker"], true, "Neck"],
  ["neck_length", "Neck length", "body", "How long the neck is.", ["Shorter", "Longer"], true, "Neck"],
  ["adams_apple", "Adam's apple", "body", "How far the Adam's apple shows.", ["Min", "Prominent"], false, "Neck"],
  ["under_chin", "Under the chin", "body", "Where the neck meets the chin.", ["Back", "Forward"], true, "Neck"],
  ["head_top", "Top of the head", "face", "How high the top of the skull is.", ["Lower", "Higher"], true, "Head shape"],
  [
    "head_width",
    "Head width",
    "face",
    "How wide the skull is above the ears.",
    ["Narrower", "Wider"],
    true,
    "Head shape",
  ],
  [
    "head_back",
    "Back of the head",
    "face",
    "How far the back of the skull stands out.",
    ["Flatter", "Fuller"],
    true,
    "Head shape",
  ],
  ["crown", "Crown", "face", "The shape of the crown.", ["Rounder", "Flatter"], true, "Head shape"],
  ["temples", "Temples", "face", "How full the temples are.", ["Hollow", "Full"], true, "Head shape"],
  [
    "temple_ridges",
    "Temple ridges",
    "face",
    "The ridges at the sides of the forehead.",
    ["Softer", "Sharper"],
    true,
    "Head shape",
  ],
  ["forehead", "Forehead", "face", "How far forward the forehead is.", ["Back", "Forward"], true, "Forehead and brow"],
  [
    "forehead_fullness",
    "Forehead fullness",
    "face",
    "How full the forehead is across its middle.",
    ["Flatter", "Fuller"],
    true,
    "Forehead and brow",
  ],
  [
    "forehead_bumps",
    "Forehead corners",
    "face",
    "The rounded corners of the forehead.",
    ["Flatter", "Fuller"],
    true,
    "Forehead and brow",
  ],
  [
    "brow_ridge",
    "Brow ridge",
    "face",
    "How heavy the bone over the eyes is.",
    ["Flatter", "Heavier"],
    true,
    "Forehead and brow",
  ],
  [
    "brow_droop",
    "Brow, lowered",
    "face",
    "Lowers the brow over the eyes.",
    ["Min", "Lower"],
    false,
    "Forehead and brow",
  ],
  [
    "brow_raise",
    "Brow, raised",
    "face",
    "Raises the brow over the eyes.",
    ["Min", "Higher"],
    false,
    "Forehead and brow",
  ],
  [
    "brow_curve_droop",
    "Brow, lowered in a curve",
    "face",
    "Lowers the brow in an arch.",
    ["Min", "Lower"],
    false,
    "Forehead and brow",
  ],
  [
    "brow_curve_raise",
    "Brow, raised in a curve",
    "face",
    "Raises the brow in an arch.",
    ["Min", "Higher"],
    false,
    "Forehead and brow",
  ],
  [
    "inner_brows",
    "Inner brows",
    "face",
    "The inner ends of the eyebrows.",
    ["Raised", "Lowered"],
    true,
    "Forehead and brow",
  ],
  [
    "outer_brows",
    "Brow droop",
    "face",
    "How far the eyebrows droop.",
    ["Lifted", "Drooped"],
    true,
    "Forehead and brow",
  ],
  ["eye_size", "Eye size", "face", "The size of the eyes.", ["Smaller", "Larger"], true, "Eyes"],
  ["eye_distance", "Eye spacing", "face", "How far apart the eyes are.", ["Closer", "Wider"], true, "Eyes"],
  ["eye_height", "Eye height", "face", "How high the eyes sit in the face.", ["Lower", "Higher"], true, "Eyes"],
  [
    "eye_tilt",
    "Eye tilt",
    "face",
    "The eyes' slant: each eye's opening, both lids and corners, turned about its middle, the outer corner up or down.",
    ["Down", "Up"],
    true,
    "Eyes",
  ],
  [
    "inner_corners",
    "Inner eye corners",
    "face",
    "How high the inner corners of the eyes are, by the tear ducts.",
    ["Lower", "Higher"],
    true,
    "Eyes",
  ],
  [
    "upper_lids",
    "Upper lids",
    "face",
    "How far the upper lids open: narrower or wider.",
    ["Narrower", "Wider open"],
    true,
    "Eyes",
  ],
  [
    "lower_lids",
    "Lower lids",
    "face",
    "How far the lower lids open: narrower or wider.",
    ["Narrower", "Wider open"],
    true,
    "Eyes",
  ],
  ["lid_crease", "Lid crease", "face", "The crease in the upper lids.", ["Softer", "Deeper"], true, "Eyes"],
  ["monolid", "Monolid", "face", "Upper lids with no crease.", ["Min", "Monolid"], false, "Eyes"],
  ["hooded", "Hooded lids", "face", "Skin that folds down over the upper lids.", ["Min", "Hooded"], false, "Eyes"],
  ["eye_sockets", "Eye sockets", "face", "How deep the eyes are set.", ["Deeper set", "Prominent"], true, "Eyes"],
  ["eye_bags", "Eye bags", "face", "How full the skin under the eyes is.", ["Smoother", "Fuller"], true, "Eyes"],
  ["eye_bag_size", "Eye bag size", "face", "How far down the eye bags reach.", ["Smaller", "Larger"], true, "Eyes"],
  [
    "nose_height",
    "Nose length",
    "face",
    "How long the nose is, from the bridge down.",
    ["Shorter", "Longer"],
    true,
    "Nose",
  ],
  ["nose_out", "Nose projection", "face", "How far the nose stands out.", ["Flatter", "Further out"], true, "Nose"],
  [
    "nose_width",
    "Nose base width",
    "face",
    "How wide the base of the nose is, where the nostrils meet the face.",
    ["Narrower", "Wider"],
    true,
    "Nose",
  ],
  [
    "nose_sides",
    "Nose width",
    "face",
    "How wide the nose is along its sides, between the eyes and the nostrils.",
    ["Narrower", "Wider"],
    true,
    "Nose",
  ],
  [
    "nose_cheeks",
    "Beside the nose",
    "face",
    "The fuller skin between the sides of the nose and the cheeks, under the eyes.",
    ["Flatter", "Fuller"],
    true,
    "Nose",
  ],
  ["nose_root", "Nose root", "face", "The top of the nose, between the eyes.", ["Flatter", "Fuller"], true, "Nose"],
  ["nose_bridge", "Nose bridge", "face", "A scooped bridge, or one with a hump.", ["Scooped", "Humped"], true, "Nose"],
  ["nose_tip", "Nose tip", "face", "How far the tip of the nose reaches.", ["Shorter", "Longer"], true, "Nose"],
  [
    "nose_angle",
    "Nose tip angle",
    "face",
    "Whether the tip turns up or down.",
    ["Upturned", "Downturned"],
    true,
    "Nose",
  ],
  [
    "nose_tip_crease",
    "Nose tip crease",
    "face",
    "A crease down the tip of the nose.",
    ["Min", "Creased"],
    false,
    "Nose",
  ],
  ["nostrils", "Nostrils", "face", "The size of the nostrils.", ["Smaller", "Larger"], true, "Nose"],
  ["nose_base", "Nose base", "face", "The underside of the nose.", ["Rounder", "Flatter"], true, "Nose"],
  ["under_nose", "Under the nose", "face", "Where the nose meets the upper lip.", ["Back", "Forward"], true, "Nose"],
  ["cheekbones", "Cheekbones", "face", "How far the cheekbones stand out.", ["Flatter", "Fuller"], true, "Cheeks"],
  [
    "upper_cheekbones",
    "Upper cheekbones",
    "face",
    "The cheekbones beside the eyes.",
    ["Flatter", "Fuller"],
    true,
    "Cheeks",
  ],
  ["cheekbone_height", "Cheekbone height", "face", "How high the cheekbones sit.", ["Lower", "Higher"], true, "Cheeks"],
  ["cheek_fat", "Cheeks", "face", "How full the cheeks are.", ["Hollow", "Full"], true, "Cheeks"],
  ["cheek_hollows", "Cheek hollows", "face", "Hollows under the cheekbones.", ["Min", "Hollow"], false, "Cheeks"],
  ["puffy", "Puffy face", "face", "A fuller, softer lower face.", ["Min", "Puffy"], false, "Cheeks"],
  ["upper_jaw", "Upper jaw", "face", "How far forward the middle of the face is.", ["Back", "Forward"], true, "Cheeks"],
  ["lips_height", "Lip fullness", "face", "How full the lips are.", ["Thinner", "Fuller"], true, "Mouth"],
  ["lips_width", "Mouth width", "face", "How wide the mouth is.", ["Narrower", "Wider"], true, "Mouth"],
  ["upper_lip", "Upper lip", "face", "How far forward the upper lip is.", ["Back", "Forward"], true, "Mouth"],
  ["lower_lip", "Lower lip", "face", "How far forward the lower lip is.", ["Back", "Forward"], true, "Mouth"],
  ["lip_arch", "Cupid's bow", "face", "The arch of the upper lip.", ["Flatter", "Sharper"], true, "Mouth"],
  ["upper_lip_tilt", "Upper lip tilt", "face", "Which way the upper lip turns.", ["Up", "Down"], true, "Mouth"],
  ["lower_lip_tilt", "Lower lip tilt", "face", "Which way the lower lip turns.", ["Down", "Up"], true, "Mouth"],
  [
    "philtrum_depth",
    "Philtrum depth",
    "face",
    "The groove between the nose and the upper lip.",
    ["Shallower", "Deeper"],
    true,
    "Mouth",
  ],
  [
    "philtrum_height",
    "Philtrum height",
    "face",
    "Where the upper lip meets that groove.",
    ["Lower", "Higher"],
    true,
    "Mouth",
  ],
  [
    "mouth_height",
    "Mouth height",
    "face",
    "The whole mouth, with the teeth and tongue, higher or lower on the face.",
    ["Lower", "Higher"],
    true,
    "Mouth",
  ],
  ["jaw_width", "Jaw width", "face", "How wide the jaw is.", ["Narrower", "Wider"], true, "Chin and jaw"],
  ["jaw", "Lower jaw", "face", "How far forward the lower jaw is.", ["Back", "Forward"], true, "Chin and jaw"],
  [
    "jaw_corners",
    "Jaw corners",
    "face",
    "How low the corners of the jaw are.",
    ["Higher", "Lower"],
    true,
    "Chin and jaw",
  ],
  [
    "jaw_definition",
    "Jawline",
    "face",
    "How sharply the jaw stands out from the neck.",
    ["Softer", "Sharper"],
    true,
    "Chin and jaw",
  ],
  [
    "jaw_back_width",
    "Back of the jaw, width",
    "face",
    "How wide the jaw is under the ears.",
    ["Narrower", "Wider"],
    true,
    "Chin and jaw",
  ],
  [
    "jaw_back_place",
    "Back of the jaw, place",
    "face",
    "How far forward the jaw's back edge is.",
    ["Back", "Forward"],
    true,
    "Chin and jaw",
  ],
  ["chin_width", "Chin width", "face", "How wide the chin is.", ["Narrower", "Wider"], true, "Chin and jaw"],
  [
    "chin_sides",
    "Chin sides",
    "face",
    "How wide the jaw is beside the chin.",
    ["Narrower", "Wider"],
    true,
    "Chin and jaw",
  ],
  ["chin_height", "Chin height", "face", "How tall the chin is.", ["Shorter", "Taller"], true, "Chin and jaw"],
  ["chin_length", "Chin length", "face", "How far down the chin reaches.", ["Longer", "Shorter"], true, "Chin and jaw"],
  ["chin_out", "Chin projection", "face", "How far forward the chin is.", ["Back", "Forward"], true, "Chin and jaw"],
  ["chin_tilt", "Chin tilt", "face", "Which way the chin turns.", ["Down", "Up"], true, "Chin and jaw"],
  ["chin_cleft", "Chin cleft", "face", "A cleft in the chin.", ["Min", "Cleft"], false, "Chin and jaw"],
  [
    "ears_out",
    "Ears, how far out",
    "face",
    "How far the ears stand out from the head.",
    ["Flatter", "Further out"],
    true,
    "Ears",
  ],
  [
    "ears_out_top",
    "Ear tops, how far out",
    "face",
    "How far the tops of the ears stand out.",
    ["Flatter", "Further out"],
    true,
    "Ears",
  ],
  ["ear_height", "Ear height", "face", "How tall the ears are.", ["Shorter", "Taller"], true, "Ears"],
  ["ear_length", "Ear depth", "face", "How far back the ears reach.", ["Shorter", "Longer"], true, "Ears"],
  ["ear_turn", "Ear turn", "face", "Turns the ears on the head.", ["Min", "Turned"], false, "Ears"],
  ["ear_round", "Round ears", "face", "A rounder outline to the ears.", ["Min", "Rounder"], false, "Ears"],
  ["ear_lobes", "Ear lobes", "face", "How long the lobes are.", ["Shorter", "Longer"], true, "Ears"],
  ["lobes_attached", "Attached lobes", "face", "Lobes that join the head.", ["Free", "Attached"], false, "Ears"],
  ["ear_canal", "Ear canal", "face", "How wide the ear's opening is.", ["Min", "Wider"], false, "Ears"],
  ["ear_canal_depth", "Ear canal depth", "face", "How deep the ear's opening is.", ["Min", "Deeper"], false, "Ears"],
  ["tragus", "Tragus", "face", "The flap in front of the ear's opening.", ["Min", "Fuller"], false, "Ears"],
  [
    "features_african",
    "African features",
    "face",
    "Mixes in a face and skull shape. The features sliders can be mixed.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_east_asian",
    "East Asian features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_south_asian",
    "Punjabi features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_bengali",
    "Bengali features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_marathi",
    "Marathi features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  ["features_tamil", "Tamil features", "face", "Mixes in a face and skull shape.", ["None", "Full"], false, "Features"],
  [
    "features_telugu",
    "Telugu features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_kannada",
    "Kannada features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_sinhalese",
    "Sinhalese features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_hispanic",
    "Hispanic features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  [
    "features_middle_eastern",
    "Middle Eastern features",
    "face",
    "Mixes in a face and skull shape.",
    ["None", "Full"],
    false,
    "Features",
  ],
  ["features_white", "White features", "face", "Mixes in a face and skull shape.", ["None", "Full"], false, "Features"],
  [
    "pointed_ears",
    "Pointed ears",
    "face",
    "Ears that rise to a point, as an elf's do.",
    ["Min", "Pointed"],
    false,
    "Fantasy",
  ],
  ["cat_eyes", "Slit pupils", "face", "Pupils drawn up into slits, as a cat's are.", ["Min", "Slit"], false, "Fantasy"],
  ["fangs", "Fangs", "face", "Long canine teeth.", ["Min", "Long"], false, "Fantasy"],
  ["sharp_teeth", "Sharp teeth", "face", "Every tooth filed to a point.", ["Min", "Sharp"], false, "Fantasy"],
  ["forked_tongue", "Forked tongue", "face", "A tongue split at its tip.", ["Min", "Forked"], false, "Fantasy"],
  ["no_nose", "No nose", "face", "Flattens the nose away.", ["Min", "Flat"], false, "Fantasy"],
];
/**
 * Each slider's range, [least, most]: as far as its shape key goes (-1 to 1 both ways, else 0 to 1), times how
 * much further its track runs (realistic-reach.json, measured by dev/reach.mjs: a face key that moves the face
 * only a few millimetres at its end runs up to three times as far). A slider's value is how much of its key is
 * used, so the same value always makes the same shape.
 */
export const SHAPE_RANGE = Object.fromEntries(
  REALISTIC_SHAPES.map(([key, , , , , both]) => {
    const reach = REACH[key]?.reach ?? 1;
    return [key, [both ? -reach : 0, reach]];
  }),
);
/** How far each slider's far end moves the body, millimetres (its key's furthest point, at the end of its range). */
export const SHAPE_REACH_MM = Object.fromEntries(REALISTIC_SHAPES.map(([key]) => [key, REACH[key]?.mm ?? 0]));
/** The Realistic body's brow styles (kit/avatar/realistic-brows-<nn>): how many, and the one it has unless told. */
export const REALISTIC_BROWS = 14;
export const REALISTIC_BROWS_USUAL = 11;
/** How much of the skin's own flush (cheeks, nose, ears, lips) a Realistic look has unless it says. */
export const REALISTIC_FLUSH_USUAL = 0.6;
/**
 * The Realistic body's beards: strands grown on its beard's ground (assets/scripts/make_realistic.py
 * GROOMED_BEARDS; kit/avatar/realistic-beard-<style>), [value, label, what it is]. "none" is none.
 */
export const REALISTIC_BEARDS = [
  ["none", "None", "No beard. Stubble can still be painted on."],
  ["short", "Short beard", "A close-cropped full beard, a few days past stubble."],
  ["full", "Full beard", "A full beard a few centimetres long, with a moustache."],
  ["long", "Long beard", "A full beard grown long, hanging onto the chest."],
  ["goatee", "Goatee", "A moustache and a beard on the chin, joined round the mouth."],
  ["moustache", "Moustache", "A moustache alone."],
  ["walrus", "Walrus moustache", "A thick moustache that hangs over the upper lip."],
  [
    "chin_curtain",
    "Chin curtain",
    "A short beard along the jaw and under the chin, the cheeks above it and the lip bare.",
  ],
  ["mutton_chops", "Mutton chops", "Whiskers down the cheeks to the jaw, the chin and lip bare."],
];
// The Realistic body's garments, fabrics and presets are all in one spec, realistic-garments.json (docs/GARMENTS.md),
// which assets/scripts/make_realistic.py reads too. The tables below are drawn from it.
/** The whole spec: { fabrics, slots, families, presets }. */
export const REALISTIC_GARMENTS = GARMENTS;
/**
 * The fabrics the Realistic body's clothes are made of (kit/avatar/realistic-fabric-<name>: its weave in grey for
 * the colour chosen to lie over, its relief and its roughness side by side, CC0): [name, label, metres of cloth one
 * picture covers, whether it shines like satin, how sheer it is (0 opaque, 1 all but clear), whether it's cut
 * out where its picture is clear (lace, fishnet, mesh: as far as the picture is, so holes too fine to draw from
 * afar are a haze, not gone), its stitching's thread ("gold" on denim; null: the cloth's own colour, a little
 * darker), how thick it is (metres)].
 */
export const REALISTIC_FABRICS = GARMENTS.fabrics.map((fabric) => [
  fabric.name,
  fabric.label,
  fabric.tile,
  fabric.shine,
  fabric.sheer,
  fabric.cut ?? false,
  fabric.thread ?? null,
  fabric.thickness,
]);
/**
 * How much thinner or thicker a garment's cloth, and apart from it its hems, can be made than its fabric is: a
 * share of the fabric's own thickness (a look's realWear `thickness` and `hemThickness`; 1 as made).
 */
export const CLOTH_THICKNESS = [0.5, 4];
/** How much narrower or wider a cut garment's hems and bands can be made than its finishes are (a look's realWear `hemWidth`; 1 as made). */
export const HEM_WIDTH = [0.4, 2];
/** How much the edges of what's worn under a garment show through it (a look's realWear `underShows`; 1 as made, 0 none). */
export const UNDER_SHOWS = [0, 2];
/**
 * How a garment can fit, a family's that has fits (realistic-garments.json `fits`; make_realistic.py tight_moves,
 * settled_moves): [name, label, what it is]. Fitted is as the garment is made.
 */
export const REALISTIC_FITS = [
  ["tight", "Skin-tight", "In close to the body all over: under the bust and between the breasts too."],
  ["fitted", "Fitted", "Close to the body, spanning its hollows, as it's made."],
  ["relaxed", "Relaxed", "Let out a little: it falls from the bust and hangs easy."],
  ["baggy", "Baggy", "Let out a lot: it hangs loose and wide, its sleeves and hem falling free."],
];
/** Where the Realistic body's clothes are worn, inner to outer: [slot, label]. One garment in each. */
export const REALISTIC_SLOTS = GARMENTS.slots;
/** A split's old heights (a choice before 0.1.86), each as a length of the way up to the edge above it. */
const OLD_SPLIT_HEIGHTS = { notch: 0.08, short: 0.2, mid: 0.45, hip: 0.8 };
// Split at's old pairs, toggles now.
const OLD_SPLIT_PLACES = { front_back: "front+back", sides: "left+right" };
/**
 * The Realistic body's clothes, as listed (the spec's presets): [name, label, slot, layer (0 lies on the skin, 1
 * over that, 2 over that, 3 outerwear over all), its fabric unless chosen, its colour unless chosen, what it is]. Each is a family's
 * (presetOf) with its options set; most families are one garment with none.
 */
export const REALISTIC_CLOTHES = GARMENTS.presets.map((preset) => {
  const family = GARMENTS.families[preset.family];
  return [
    preset.name,
    preset.label,
    family.slot,
    family.layer,
    preset.fabric,
    Number.parseInt(preset.colour.slice(1), 16),
    preset.says,
  ];
});
/** A garment preset by name (the spec's), or undefined. */
export const garmentPreset = (name) => GARMENTS.presets.find((preset) => preset.name === name);
/**
 * The kinds of garment the Outfit tab lists in each place (realistic-garments.json `kinds`): [name, label, slot,
 * styles (the presets that are this kind, the first its picture), says]. Each preset is one kind's style.
 */
export const REALISTIC_KINDS = GARMENTS.kinds.map(({ name, label, presets, says }) => [
  name,
  label,
  GARMENTS.families[garmentPreset(presets[0]).family].slot,
  presets,
  says,
]);
/** The kind a garment preset is a style of (REALISTIC_KINDS' entry), or undefined. */
export const kindOf = (preset) => REALISTIC_KINDS.find(([, , , styles]) => styles.includes(preset));
/** A family's options as [option, { label, says, values: [[value, label, patch]] }], in the spec's order. */
export const optionsOf = (family) => Object.entries(GARMENTS.families[family]?.options ?? {});
/**
 * The options a worn garment has: its preset's, each changed where `chosen` names one of that option's values,
 * for every option its family has. `{}` for a family with none.
 */
export function wornOptions(preset, chosen = {}) {
  const out = {};
  for (const [option, spec] of optionsOf(preset.family))
    out[option] = optionValue(spec, chosen?.[option]) ?? preset.options?.[option] ?? optionUsual(spec);
  return out;
}
/** How a garment's second colour is laid over its first: [blend, label]. */
export const REALISTIC_BLENDS = [
  ["solid", "One colour"],
  ["gradient", "Fading top to bottom"],
];
/** The Realistic body's hair: strand styles turned into ribbons (kit/avatar/realistic-hair-<style>). */
export const REALISTIC_HAIR = [
  ["none", "None"],
  ["bob", "Bob"],
  ["slicked", "Slicked back"],
  ["back", "Swept back, long"],
  ["eve", "Long, parted"],
  // (Grown for this package by assets/scripts/groom.py: make_realistic.py GROOMED has each one's recipe.)
  ["buzz", "Buzz cut"],
  ["crop", "Short crop"],
  ["pixie", "Pixie"],
  ["side_part", "Side part"],
  ["undercut", "Undercut"],
  ["mohawk", "Mohawk"],
  ["afro", "Afro"],
  ["curly", "Curly, to the shoulders"],
  ["lob", "Straight, to the shoulders"],
  ["fringe", "Long, with a fringe"],
  ["wavy", "Long, wavy"],
  ["ponytail", "Ponytail"],
  ["low_ponytail", "Low ponytail"],
  ["braid", "Braid"],
  ["bun", "Bun"],
  ["twin_tails", "Twin tails"],
];
/**
 * How long each hair style may be cut or grown (realistic-hair.js cutHair): { style: [shortest, longest, from] },
 * the shortest and longest as shares of the style as made, measured `from` "root" (the whole strand, for short
 * styles) or "hang" (only what hangs below the head, so the top and a fringe stay as made). A look's
 * `hairLength` is a place on the style's own range, -1 (shortest) to 1 (longest), 0 as made. A style that
 * isn't here (the bun) has one length.
 */
export const HAIR_LENGTHS = {
  bob: [0.4, 2.2, "hang"],
  slicked: [0.6, 1.4, "root"],
  back: [0.5, 1.6, "hang"],
  eve: [0.45, 1.4, "hang"],
  buzz: [0.5, 2, "root"],
  crop: [0.6, 1.6, "root"],
  pixie: [0.6, 1.35, "root"],
  side_part: [0.6, 1.5, "root"],
  undercut: [0.6, 1.4, "root"],
  mohawk: [0.5, 1.5, "root"],
  afro: [0.6, 1.3, "root"],
  curly: [0.5, 1.3, "hang"],
  lob: [0.5, 1.35, "hang"],
  fringe: [0.45, 1.4, "hang"],
  wavy: [0.45, 1.35, "hang"],
  ponytail: [0.4, 1.6, "hang"],
  low_ponytail: [0.4, 1.6, "hang"],
  braid: [0.5, 1.25, "hang"],
  twin_tails: [0.4, 1.5, "hang"],
};
/** The share of its length as made a style is drawn at for a look's `hairLength` (-1 … 1): 1 for one it can't change. */
export function hairLengthShare(style, place = 0) {
  const range = HAIR_LENGTHS[style];
  const at = Math.max(-1, Math.min(1, Number(place) || 0));
  if (!range || !at) return 1;
  return at < 0 ? 1 + at * (1 - range[0]) : 1 + at * (range[1] - 1);
}
/**
 * Ways of colouring the hair beyond its own colour (realistic-hair.js): [value, label, what it is, how]. `how`
 * says the second colour it starts with (`colour`), whether it may have a third (`third`: what that one does) and
 * what its amount slider changes (`amount`: { name, says, ends, usual }), if it has one. A look's `hairDye` is
 * { style, colour, colour3, amount (0 to 1) }, left out for one colour.
 */
export const HAIR_DYES = [
  ["solid", "One colour", "The hair all in its own colour.", {}],
  [
    "highlights",
    "Highlights",
    "Fine strands of a second colour scattered through the hair.",
    {
      colour: 0xe0c890,
      third: "Lowlights: a few more strands in a third colour.",
      amount: { name: "How many", says: "How many strands are coloured.", ends: ["A few", "Many"], usual: 0.4 },
    },
  ],
  [
    "balayage",
    "Balayage",
    "Strands scattered through the hair fading into a second colour towards their ends, as if painted on by hand.",
    {
      colour: 0xe0c890,
      amount: { name: "How many", says: "How many strands are painted.", ends: ["A few", "Many"], usual: 0.5 },
    },
  ],
  [
    "streaks",
    "Streaks",
    "Two bold chunks of a second colour, one each side of the face, from the hairline back.",
    {
      colour: 0xd06a8c,
      third: "The chunk on the avatar's right in a third colour.",
      amount: { name: "Width", says: "How wide each chunk is.", ends: ["Thin", "Wide"], usual: 0.4 },
    },
  ],
  [
    "half",
    "Half and half",
    "The hair split down the middle: the avatar's left (your right, facing it) in a second colour.",
    {
      colour: 0x1a1a1a,
      amount: {
        name: "Split",
        says: "How much of the hair, from the avatar's left, is in the second colour.",
        ends: ["Less", "More"],
        usual: 0.5,
      },
    },
  ],
  [
    "ombre",
    "Ombré",
    "The hair fading from its own colour at the roots into a second colour at the ends.",
    {
      colour: 0xe0c890,
      third: "Three colours: the second in the middle, the third at the ends.",
      amount: {
        name: "Fade",
        says: "Where the fade begins along the hair: near the ends, or high up.",
        ends: ["Near the ends", "High up"],
        usual: 0.5,
      },
    },
  ],
  [
    "roots",
    "Dark roots",
    "The roots in a second colour, as hair grows out after it's dyed; the scalp under it in the roots' colour too.",
    {
      colour: 0x2b1d14,
      amount: {
        name: "Roots",
        says: "How far down the hair the roots' colour reaches.",
        ends: ["Short", "Long"],
        usual: 0.3,
      },
    },
  ],
  [
    "tips",
    "Coloured tips",
    "The ends of the hair dipped in a second colour, with a short fade.",
    {
      colour: 0xd06a8c,
      amount: {
        name: "Tips",
        says: "How far up the hair the tips' colour reaches.",
        ends: ["Short", "Long"],
        usual: 0.35,
      },
    },
  ],
  [
    "peekaboo",
    "Peekaboo",
    "An underlayer of a second colour at the back and sides, low on the head, that shows under the hair on top.",
    {
      colour: 0x4a6fa8,
      amount: {
        name: "Layer",
        says: "How high up the head the underlayer reaches.",
        ends: ["Low", "High"],
        usual: 0.4,
      },
    },
  ],
];
/**
 * Stubble and a short beard painted on the skin, the way games often do short facial hair: [value, label,
 * what it is]. A look's `stubble` is { shape, density (0..1,
 * how many hairs), colour (0xRRGGBB; missing: the hair's) }; missing: none.
 */
export const STUBBLE = [
  ["light", "Light stubble", "A day or two's growth over the beard's ground."],
  ["heavy", "Heavy stubble", "Several days' growth over the beard's ground."],
  ["moustache", "Moustache shadow", "Stubble on the upper lip only."],
  ["goatee", "Goatee shadow", "Stubble on the chin and upper lip, joined round the mouth."],
  ["short", "Short beard", "A close-cropped full beard, painted on the skin."],
];
/** The stubble's density in a look that doesn't say. */
export const STUBBLE_DENSITY = 0.7;
/**
 * Styles: [value, label, what it says, the look it sets]. A style is a starting point on the same body:
 * its face and head proportions (every face slider it doesn't name goes back to the face as made). How
 * the avatar is drawn (flat anime shading with outlines) is the saved file's to carry and comes later.
 */
export const STYLES = [
  ["semireal", "Semi-real", "The body and face as made.", { shape: {}, limbs: { head: 1 } }],
  [
    "anime",
    "Anime proportions (trial)",
    "Large eyes set low and apart, a small nose and mouth, a narrow pointed chin and a slightly larger head. A trial on the semi-real head: the anime look itself (its eyes, flat shading and outlines) is still to come.",
    {
      shape: {
        eyes: 1,
        eye_height: -0.35,
        eye_spacing: 0.35,
        eye_opening: 0.7,
        eye_tilt: 0.15,
        eyelid: -0.5,
        eye_depth: -0.5,
        brow_ridge: -0.8,
        brow_height: 0.4,
        nose: -0.5,
        nose_width: -0.6,
        nose_depth: -0.6,
        nose_length: -0.4,
        nostrils: -0.8,
        nose_tip: 0.4,
        nose_bridge: -0.4,
        mouth_width: -0.5,
        upper_lip: -0.5,
        lower_lip: -0.2,
        jaw: -0.5,
        jaw_width: -0.7,
        chin_width: -0.8,
        chin_height: -0.2,
        chin_prominence: -0.2,
        cheeks: -0.3,
        cheekbones: -0.4,
        cheek_fullness: 0.3,
        cheek_hollows: -0.6,
        forehead_height: 0.5,
        head_height: 0.2,
        head_width: 0.1,
      },
      limbs: { head: 1.1 },
    },
  ],
];
/** Where a new avatar starts: the body as made, at its usual height (every slider at 0). */
export const NEUTRAL_LOOK = { height: 1 };

/** Eye pictures: [value, label], in the order of the kit's avatar-eyes.webp (the packer's). "tint" is the
 *  grey iris in the eye colour. (MakeHuman's "brown" reads reddish, so its "brownlight" is the brown.) */
export const TINT = "tint";
export const EYE_PICTURES = [
  ["brownlight", "Brown"],
  ["brown", "Red-brown"],
  ["green", "Green"],
  ["bluegreen", "Blue-green"],
  ["blue", "Blue"],
  ["lightblue", "Light blue"],
  ["deepblue", "Deep blue"],
  ["grey", "Grey"],
  ["ice", "Ice"],
  // From MakeHuman's community packs (CC0): by bobby_03, Mindfront, Nyloseth,
  // Hatshj and spamrakuen.
  ["amber", "Amber"],
  ["hazel", "Hazel"],
  ["seabreeze", "Sea green"],
  ["clearblue", "Clear blue"],
  ["steel", "Steel grey"],
  ["darkbrown", "Dark brown"],
  ["sapphire", "Sapphire"],
  ["cat-blue", "Cat's eye, blue"],
  ["cat-brown", "Cat's eye, brown"],
  ["cat-green", "Cat's eye, green"],
  ["cat-sapphire", "Cat's eye, sapphire"],
  ["cat-yellow", "Cat's eye, yellow"],
  ["reptile", "Reptile, fiery"],
  ["dragon", "Dragon"],
  ["anime-navy", "Anime, navy (trial)"],
];
/**
 * Skin colours beyond a human's, for a tiefling's, an orc's or any fantasy skin: [hex, label]. A look's
 * colours.skin is laid over its skin as much as `realSkinTint` (0…1, missing: SKIN_TINT_USUAL) says, keeping the
 * skin's own light and dark (realistic.js paintsOf).
 */
export const SKIN_COLOURS = [
  [0xb03a2e, "Red"],
  [0x7a1e26, "Crimson"],
  [0x8a4a8a, "Purple"],
  [0xa890c8, "Lavender"],
  [0x2e4e9e, "Deep blue"],
  [0x6a9ad8, "Sky blue"],
  [0x3e8a5a, "Green"],
  [0x7a8a5a, "Grey-green"],
  [0x8a8a92, "Grey"],
  [0xc8c8d0, "Ash white"],
  [0xc89a3a, "Gold"],
  [0x3a3440, "Charcoal"],
];
export const SKIN_TINT_USUAL = 0.85;
/**
 * The races (the Body tab's Race): [value, label, what it is, what it sets]. A race is a start, made from the
 * sliders and colours anyone can change: its height, build, head and face (`shape`, slider values; a dwarf's,
 * halfling's or gnome's larger head is head_size), its skin's colour (`skin`, SKIN_COLOURS) and eyes (`eyes`:
 * an eye picture or a colour), horns, tusks and a tail (`horns`, `tusks`, `tail`), and a beard for a dwarf man.
 * Picking one puts back what another race set (RACE_SHAPES, the height, the skin's colour, horns, tusks and
 * tail), so Human is the body as it was; the eyes and a beard it gave are kept, as they're a look's own too.
 */
export const RACES = [
  ["human", "Human", "The body as it is made.", {}],
  [
    "elf",
    "Elf",
    "Slender and a little long in the leg, with high cheekbones, upswept eyes and tall pointed ears.",
    {
      shape: { ectomorph: 0.5, proportions: 0.3, pointed_ears: 1, cheekbones: 0.6, eye_tilt: 0.5, jaw_width: -0.4 },
    },
  ],
  [
    "half-elf",
    "Half-elf",
    "Halfway between a human and an elf: a little slighter, the ears half pointed.",
    { shape: { ectomorph: 0.25, proportions: 0.15, pointed_ears: 0.5, cheekbones: 0.3, eye_tilt: 0.25 } },
  ],
  [
    "dwarf",
    "Dwarf",
    "Short and broad, with short legs, a strong brow and nose, a short neck and a larger head; a long beard on a man.",
    {
      height: 0.8,
      shape: {
        proportions: -1,
        head_size: 0.8,
        endomorph: 0.6,
        muscular: 0.5,
        neck_length: -0.8,
        brow_ridge: 0.7,
        nose_width: 0.6,
        jaw_width: 0.6,
      },
      beard: "long",
    },
  ],
  [
    "halfling",
    "Halfling",
    "Small, with a child's height but a grown face, a larger head, round cheeks and ears a little pointed.",
    { height: 0.58, shape: { proportions: -0.4, head_size: 1, endomorph: 0.3, cheek_fat: 0.7, pointed_ears: 0.3 } },
  ],
  [
    "gnome",
    "Gnome",
    "Smaller still, with a large head, big eyes, a long nose and pointed ears.",
    {
      height: 0.6,
      shape: { proportions: -0.6, head_size: 1.8, eye_size: 0.8, nose_out: 0.8, nose_width: 0.4, pointed_ears: 0.5 },
    },
  ],
  [
    "half-orc",
    "Half-orc",
    "Tall and heavy-set, with a heavy brow and jaw, a broad flat nose, grey-green skin and amber eyes.",
    {
      height: 1.05,
      shape: {
        muscular: 0.7,
        mesomorph: 0.6,
        brow_ridge: 1,
        jaw_width: 0.8,
        nose_width: 0.8,
        nose_root: -0.6,
        fangs: 0.4,
        pointed_ears: 0.3,
      },
      skin: 0x7a8a5a,
      eyes: 0x9a7a2a,
      tusks: "small",
    },
  ],
  [
    "tiefling",
    "Tiefling",
    "Human in build, with red skin, gold eyes, sharp canines, ears a little pointed, ram's horns and a tail.",
    {
      shape: { fangs: 0.3, pointed_ears: 0.4, cheekbones: 0.4 },
      skin: 0x9e2a24,
      eyes: 0xe0a82a,
      horns: "ram",
      tail: true,
    },
  ],
];
/** An accessory's id, as a pack names it (packs.js). */
export const PIECE_ID = /^[a-z0-9_]{1,80}$/u;
/**
 * Where the accessories from the packs (packs.js) are worn, one in each: [slot, label, what goes there]. A pack's
 * piece names its slot; the Outfit tab lists them by it.
 */
export const ACCESSORY_SLOTS = [
  [
    "head",
    "Hats, hoods and helmets",
    "A hat, cap, hood or helmet. The hair goes under it, pressed close to the head, and falls from under its brim.",
  ],
  ["face", "Glasses and goggles", "Glasses, sunglasses, goggles and a gas mask, over the eyes."],
  ["mouth", "Face masks", "A mask over the mouth and nose."],
  ["ears", "Earrings and headsets", "Earrings, ear piercings and a headset."],
  ["eyebrow", "Eyebrow piercings", "A bar or a ring through the outer end of an eyebrow."],
  [
    "nose",
    "Nose piercings",
    "A stud or ring in a nostril, a septum ring, or a bar across the bridge. It moves with the nose as the face does.",
  ],
  [
    "lips",
    "Lip piercings",
    "A stud under the lip, a lip ring, snake bites or a stud above the lip. It moves with the lips as the mouth does.",
  ],
  ["brow", "Circlets and face jewellery", "A circlet, face piercings or a head mirror."],
  [
    "horns",
    "Antlers and animal horns",
    "Antlers and horns from the packs, worn as well as or instead of the Race page's horns.",
  ],
  ["neck", "Necklaces and chokers", "A necklace, a choker or a collar, lying on the neck and chest as they move."],
  ["wrists", "Bracelets", "A bracelet or bangles on one wrist, turning with the forearm."],
  ["ankles", "Anklets", "An anklet on the left ankle."],
  ["belly", "Navel piercings and belly jewellery", "A navel bar or ring, or jewellery round the belly."],
  ["fingers", "Rings", "A ring on the ring finger."],
  ["hands", "Gloves", "Gloves, short, to the elbow, or long opera gloves."],
  [
    "feet",
    "Socks from the packs",
    "Socks, leg warmers or stockings from the accessory packs. The Socks place above has the maker's own, with lengths, tops and fabrics to choose.",
  ],
  ["vest", "Vests", "A vest worn over a top."],
  ["back", "Wings", "Wings on the back, between the shoulder blades."],
  ["tail", "Tails", "A tail from the pack, swinging as the hips move, with the Tail's Movement setting."],
  ["hand_right", "In the right hand", "Something to hold. The hand closes round it."],
  ["hand_left", "In the left hand", "Something to hold. The hand closes round it."],
  ["bag", "Bags", "A bag on its strap, over the shoulder."],
  ["instrument", "Instruments", "An instrument on its strap."],
];
/** The slots that take several pieces at once (piercings), and how many at most. */
export const MANY_SLOTS = new Set(["ears", "eyebrow", "nose", "lips", "belly"]);
const MOST_IN_SLOT = 6;
/**
 * Which side a piece made for one side is worn on (realistic-accessories.js mirrors it): the avatar's left, its right,
 * or both. A piece made for both sides, or for the middle, has no choice.
 */
export const SIDES = ["left", "right", "both"];
/** A look's accessories as one list: [{ slot, id, side }]. */
export const wornAccessories = (look) =>
  Object.entries(look?.realAccessories ?? {}).flatMap(([slot, list]) =>
    (Array.isArray(list) ? list : []).map((each) => ({ slot, id: each.id, side: each.side })),
  );

/**
 * Horns, tusks and a tail (realistic-parts.js; made in Blender by ThatOneCan, CC0): [value, label, what it is].
 * "none" is none.
 */
export const REALISTIC_HORNS = [
  [BARE, "None", "No horns."],
  ["nubs", "Nubs", "Two short stubs over the temples."],
  ["swept", "Swept back", "Horns that rise from the brow and sweep back over the head."],
  ["ram", "Ram's curl", "Horns that curl back and round over the ears, as a ram's do."],
  ["tall", "Tall", "Long horns that rise straight up, curving a little back."],
];
export const REALISTIC_TUSKS = [
  [BARE, "None", "No tusks."],
  ["small", "Small", "Short tusks from the lower jaw, rising over the upper lip."],
  ["large", "Large", "Longer tusks from the lower jaw."],
];
/** Horn colours: [hex, label]. */
export const HORN_COLOURS = [
  [0x958878, "Grey-brown"],
  [0x2a2422, "Black"],
  [0x5a3a28, "Dark brown"],
  [0xd8ccb4, "Ivory"],
  [0x8a2a22, "Red"],
  [0xa8a8b0, "Grey"],
  [0xc89a3a, "Gold"],
];
/** The sliders a race sets, each put back when another is picked. */
export const RACE_SHAPES = [...new Set(RACES.flatMap(([, , , sets]) => Object.keys(sets.shape ?? {})))];
/**
 * What picking race `value` changes in `look` (a patch for the panel's change: realShape and colours merged), or
 * null for no such race.
 */
export function racePatch(value, look = {}) {
  const race = RACES.find(([each]) => each === value);
  if (!race) return null;
  const sets = race[3];
  const patch = {
    realRace: value,
    height: sets.height ?? 1,
    realShape: Object.fromEntries(RACE_SHAPES.map((key) => [key, sets.shape?.[key]])),
    colours: { skin: sets.skin },
    realSkinTint: undefined,
    realHorns: sets.horns,
    realTusks: sets.tusks,
    realTail: sets.tail,
  };
  if (sets.eyes) {
    patch.eyePicture = TINT;
    patch.colours.eyes = sets.eyes;
  }
  // (A dwarf man's beard, unless he has one.)
  const male = (Number(look.realShape?.gender) || 0) < 0;
  if (sets.beard && male && (!look.realBeard || look.realBeard === "none")) patch.realBeard = sets.beard;
  return patch;
}

/** Eye colours: [hex, label]. */
export const EYE_COLOURS = [
  [0x3b2a1e, "Dark brown"],
  [0x6b4a2a, "Brown"],
  [0x8a6a3a, "Hazel"],
  [0x9a7a2a, "Amber"],
  [0x4f7a3f, "Green"],
  [0x3f6f8a, "Blue"],
  [0x7a8a9a, "Grey"],
  [0x5a4a7a, "Violet"],
];
/** Lip colours: [hex, label]. (A name alone gives lips a little redder than the skin.) */
export const LIP_COLOURS = [
  [0xb8746c, "Rose"],
  [0xc98a7e, "Pale pink"],
  [0x9a5048, "Deep rose"],
  [0xa83a3a, "Red"],
  [0x6a2a3a, "Berry"],
  [0x7a4a3a, "Brown"],
  [0x4a2a2a, "Dark"],
];

// ── Makeup, painted on the skin (realistic.js paintsOf) ──
/** Eyeshadow, eyeliner and blush colours: [hex, label]. */
export const EYESHADOW_COLOURS = [
  [0x705432, "Brown"],
  [0x8a6a5a, "Taupe"],
  [0xd8b8a0, "Champagne"],
  [0xc09040, "Gold"],
  [0xb06070, "Rose"],
  [0x4285ae, "Blue"],
  [0x512767, "Violet"],
  [0x08350d, "Green"],
  [0x1a1a1a, "Black"],
];
export const EYELINER_COLOURS = [
  [0x050505, "Black"],
  [0x3a2416, "Brown"],
  [0x082631, "Navy"],
  [0x2a1040, "Plum"],
  [0x0e3020, "Forest"],
  [0xf0f0f0, "White"],
];
export const BLUSH_COLOURS = [
  [0xe5907b, "Peach"],
  [0xe8a090, "Coral"],
  [0xef909f, "Pink"],
  [0xdda0b1, "Mauve"],
  [0xb05a50, "Rose"],
  [0x542117, "Bronze"],
];
/**
 * The makeup layers: [look field, label, what it changes, its colours, the strength a colour picked first
 * gets]. Each is { colour, amount } in the look's `makeup`, amount 0 (none) to 1; the lipstick's colour is
 * colours.lips (as before makeup), so its `makeup.lipstick` is { amount } alone (missing: full).
 */
/**
 * How strong a makeup layer may be, as a share of what was its full strength: 1 is as it was (the ready-made
 * looks use about half), and past it the layer's own colour shows more, to a bold blush or a heavy liner.
 */
export const MAKEUP_MOST = 2;
export const MAKEUP_LAYERS = [
  ["eyeshadow", "Eyeshadow", "Colour on the upper lids, from the lashes up towards the brows.", EYESHADOW_COLOURS, 0.7],
  ["eyeliner", "Eyeliner", "A line along the lashes, round both lids.", EYELINER_COLOURS, 0.85],
  ["blush", "Blush", "A soft colour on the cheeks.", BLUSH_COLOURS, 0.5],
  ["lipstick", "Lipstick", "The lips' colour (a paler colour is a lighter lipstick).", LIP_COLOURS, 1],
];
/**
 * Ready-made makeup for any skin: [value, label, { eyeshadow, eyeliner, blush: [colour, amount], lips }].
 * Each is one of the made-up skins there were (MADE_UP_SKINS), fitted to it: its makeup painted on its plain
 * skin comes out as close to it as these layers can (docs/PLAN.md, "makeup of your own").
 */
export const MAKEUP_PRESETS = [
  [
    "natural",
    "Natural",
    { eyeshadow: [0x705432, 0.6], eyeliner: [0x5a2e12, 0.75], blush: [0xe5907b, 0.5], lips: 0xe5bc97 },
  ],
  [
    "classic",
    "Classic, blue and pink",
    { eyeshadow: [0x4285ae, 0.6], eyeliner: [0x082631, 0.8], blush: [0xef909f, 0.45], lips: 0xffa597 },
  ],
  [
    "violet",
    "Violet",
    { eyeshadow: [0x512767, 0.6], eyeliner: [0x0d0117, 0.8], blush: [0xdda0b1, 0.4], lips: 0xbea2e4 },
  ],
  [
    "bronzed",
    "Bronzed, green eyes",
    { eyeshadow: [0x08350d, 0.6], eyeliner: [0x000e02, 0.85], blush: [0x542117, 0.25], lips: 0xb39a83 },
  ],
  ["eyeliner", "Eyeliner", { eyeliner: [0x030100, 0.6] }],
  ["goth", "Goth", { eyeshadow: [0x200a00, 0.9], eyeliner: [0x040000, 1], lips: 0x795847 }],
  ["dark-eyes", "Dark eyes", { eyeshadow: [0x000000, 0.8], eyeliner: [0x000000, 1] }],
];
/** What a makeup preset (by value) sets in a look: { makeup, lips } (lips undefined: the skin's own). */
export function makeupPreset(value) {
  const [, , layers = {}] = MAKEUP_PRESETS.find(([preset]) => preset === value) ?? [];
  const makeup = {};
  for (const [layer] of MAKEUP_LAYERS)
    if (layers[layer]) makeup[layer] = { colour: layers[layer][0], amount: layers[layer][1] };
  return { makeup, lips: layers.lips };
}

/** Nail colours: [hex, label]. */
export const NAIL_COLOURS = [
  [0xf0c8bc, "Natural"],
  [0xf4e8e0, "Pale"],
  [0xc0303a, "Red"],
  [0xd890a8, "Pink"],
  [0x3a5a9a, "Blue"],
  [0x2a6a4a, "Green"],
  [0x1a1a1a, "Black"],
];
/** Cloth colours for underwear: [hex, label]. */
export const CLOTH_COLOURS = [
  [0xe8e4dc, "Off-white"],
  [0xf6f6f6, "White"],
  [0xd8c8a8, "Cream"],
  [0x8a8a8a, "Grey"],
  [0x2a2a2e, "Black"],
  [0x3a4a7a, "Navy"],
  [0x8a3a3a, "Red"],
  [0x4a6a4a, "Green"],
  [0x6a4a32, "Brown"],
  [0xd0a0b0, "Pink"],
  [0x6a4a7a, "Violet"],
];
/** A colour as a design gives it ("#rrggbb", or a number already), or undefined. */
const designColour = (value) => {
  if (isColour(value)) return value;
  const match = /^#?([0-9a-f]{6})$/iu.exec(typeof value === "string" ? value.trim() : "");
  return match ? Number.parseInt(match[1], 16) : undefined;
};

/** A design's makeup and stubble with their colours read ("#rrggbb" to numbers): { makeup, stubble }. */
const designPaints = (raw) => ({
  makeup: isRecord(raw.makeup)
    ? Object.fromEntries(
        Object.entries(raw.makeup).map(([layer, entry]) => [
          layer,
          isRecord(entry)
            ? {
                ...entry,
                colour: designColour(entry.colour),
                colour2: designColour(entry.colour2),
                trims: isRecord(entry.trims)
                  ? Object.fromEntries(Object.entries(entry.trims).map(([edge, hex]) => [edge, designColour(hex)]))
                  : undefined,
              }
            : entry,
        ]),
      )
    : undefined,
  stubble: isRecord(raw.stubble) ? { ...raw.stubble, colour: designColour(raw.stubble.colour) } : undefined,
});

/** The fields of a look a design for the Realistic body may set (generate.js realisticMenu lists them). */
export const REALISTIC_FIELDS = [
  "height",
  "realShape",
  "realTone",
  "realHair",
  "hairTint",
  "hairDye",
  "hairLength",
  "realBrows",
  "realBeard",
  "eyePicture",
  "colours",
  "makeup",
  "stubble",
  "toenails",
  "realWear",
];
/** The colours of a look: [field]. */
export const REALISTIC_COLOURS = ["eyes", "brows", "beard", "lips", "nails", "skin", "horns"];

/**
 * A look the AI designed for the Realistic body, as checked fields: only REALISTIC_FIELDS, each through
 * checkLook, so only what that body has is kept. Whatever else the answer names (a body, clothes) is dropped.
 */
export function readRealisticDesign(raw) {
  if (!isRecord(raw)) return {};
  const colours = isRecord(raw.colours)
    ? Object.fromEntries(REALISTIC_COLOURS.map((field) => [field, designColour(raw.colours[field])]))
    : undefined;
  // (Its clothes' colours written "#rrggbb" too.)
  const realWear = isRecord(raw.realWear)
    ? Object.fromEntries(
        Object.entries(raw.realWear).map(([slot, entry]) => [
          slot,
          isRecord(entry)
            ? {
                ...entry,
                colour: designColour(entry.colour),
                colour2: designColour(entry.colour2),
                trims: isRecord(entry.trims)
                  ? Object.fromEntries(Object.entries(entry.trims).map(([edge, hex]) => [edge, designColour(hex)]))
                  : undefined,
              }
            : entry,
        ]),
      )
    : undefined;
  const checked = checkLook({
    ...raw,
    body: REALISTIC,
    hairTint: designColour(raw.hairTint),
    hairDye: isRecord(raw.hairDye)
      ? { ...raw.hairDye, colour: designColour(raw.hairDye.colour), colour3: designColour(raw.hairDye.colour3) }
      : undefined,
    colours,
    realWear,
    ...designPaints(raw),
  });
  if (checked.colours && !Object.keys(checked.colours).length) delete checked.colours;
  return Object.fromEntries(
    REALISTIC_FIELDS.filter((field) => checked[field] !== undefined).map((field) => [field, checked[field]]),
  );
}

/** The longest a preset's name may be, and how many of one's own are kept. */
const PRESET_NAME = 40;
/** Ready-made looks to start from: the ready-made faces (REALISTIC_PRESETS). */
export const BUILT_IN_PRESETS = [...REALISTIC_PRESETS()].map((preset) => ({ ...preset, look: checkLook(preset.look) }));

/**
 * The Realistic body's ready-made faces (BUILT_IN_PRESETS), made from its sliders (REALISTIC_SHAPES), its skin's
 * tone, flush and freckles, its eyes, brows, hair and a little makeup. Each has a face shape of its own (oval,
 * round, long, heart-shaped, square; slim, broad, chiselled), as one slider alone changes a face only a little:
 * a shape comes from many of them, the strong ones (build, age, head width, eye size and spacing, nose and chin
 * length) far along. The features sliders give each its descent. (A function, so it is read once
 * REALISTIC_SHAPES and the rest above it are.)
 */
function REALISTIC_PRESETS() {
  const liner = (colour, amount) => ({ eyeliner: { colour, amount } });
  const MAN_FLUSH = 0.35; // (a man's cheeks and lips less rosy)
  return [
    {
      name: "Freckled redhead",
      look: {
        // (Oval and fine: a narrow jaw and a short, narrow chin, high cheekbones, a small turned-up nose, full
        // lips with a clear Cupid's bow; elf ears, as the portrait it was made from has.)
        realShape: {
          gender: 1,
          features_white: 0.4,
          ectomorph: 0.4,
          head_width: -0.2,
          cheekbones: 0.6,
          cheekbone_height: 0.5,
          upper_cheekbones: 0.5,
          jaw_width: -0.9,
          jaw_back_width: -0.6,
          chin_width: -0.6,
          chin_sides: -0.5,
          chin_length: -0.5,
          chin_height: -0.3,
          nose_height: -0.3,
          nose_width: -0.6,
          nostrils: -0.5,
          nose_tip: -0.5,
          nose_out: -0.3,
          nose_base: -0.4,
          nose_angle: 0.3,
          eye_size: 0.35,
          eye_distance: 0.2,
          eye_tilt: 0.2,
          lips_height: 0.6,
          upper_lip: 0.4,
          lower_lip: 0.3,
          lip_arch: 0.6,
          pointed_ears: 0.6,
        },
        realHair: "eve",
        hairTint: 0xb04a22,
        colours: { brows: 0x6a3420 },
        realBrows: 3,
        eyePicture: "lightblue",
        realFlush: 0.7,
        realFreckles: 0.55,
        makeup: liner(0x3a2416, 0.35),
      },
    },
    {
      name: "East Asian features, bob",
      look: {
        // (Round and flat: full cheeks, a wide head and wide-set eyes under single lids, a short chin, a short,
        // low nose, a small mouth.)
        realShape: {
          gender: 1,
          features_east_asian: 1,
          puffy: 0.5,
          cheek_fat: 0.8,
          cheekbones: 0.8,
          head_width: 0.6,
          forehead: 0.5,
          chin_length: -0.8,
          nose_height: -0.6,
          nose_out: -1,
          nose_root: -1,
          eye_size: 0.25,
          eye_distance: 0.6,
          monolid: 0.6,
          lips_width: -0.5,
          lips_height: 0.4,
          lip_arch: 0.5,
        },
        realTone: 0.15,
        realHair: "bob",
        hairColour: 5,
        colours: { brows: 0x1e1612 },
        realBrows: 2,
        eyePicture: "darkbrown",
        makeup: liner(0x050505, 0.35),
      },
    },
    {
      name: "African features, curls",
      look: {
        // (Long, with strong, high cheekbones, a high forehead, a broad nose and full lips.)
        realShape: {
          gender: 1,
          features_african: 1,
          mesomorph: 0.3,
          head_width: -0.4,
          forehead: 1,
          cheekbones: 1,
          upper_cheekbones: 0.8,
          cheek_hollows: 0.3,
          jaw_width: -0.2,
          chin_out: 0.6,
          nose_width: 0.8,
          nostrils: 0.6,
          eye_size: 0.5,
          lips_height: 1,
          upper_lip: 0.8,
          lower_lip: 1,
          lips_width: 0.4,
        },
        realTone: 0.9,
        realHair: "curly",
        hairColour: 5,
        colours: { brows: 0x141010 },
        realBrows: 4,
        eyePicture: "darkbrown",
        makeup: liner(0x050505, 0.4),
      },
    },
    {
      name: "South Asian features, braid",
      look: {
        // (Long and narrow, with large, high-set eyes and a longer, straight nose.)
        realShape: {
          gender: 1,
          features_south_asian: 0.7,
          features_tamil: 0.5,
          thin: 0.1,
          head_width: -0.6,
          cheekbones: 0.6,
          jaw_width: -0.6,
          chin_width: -0.4,
          chin_length: -0.2,
          eye_size: 0.65,
          eye_height: 0.3,
          nose_height: 0.4,
          nose_bridge: 0.5,
          nose_out: 0.4,
          nose_tip: 0.2,
          lips_height: 0.5,
          lower_lip: 0.3,
          lip_arch: 0.5,
        },
        realTone: 0.5,
        realHair: "braid",
        hairColour: 5,
        colours: { brows: 0x161210 },
        realBrows: 9,
        eyePicture: "darkbrown",
        makeup: liner(0x050505, 0.65),
      },
    },
    {
      name: "Hispanic features, dark hair",
      look: {
        // (Heart-shaped and soft: full cheeks over a small chin, a wide, full mouth.)
        realShape: {
          gender: 1,
          features_hispanic: 1,
          fat: 0.25,
          puffy: 0.3,
          head_width: 0.3,
          cheek_fat: 1,
          jaw_width: -0.3,
          chin_width: -0.8,
          chin_length: -0.4,
          eye_size: 0.3,
          eye_tilt: -0.3,
          lips_width: 0.5,
          lips_height: 0.9,
        },
        realTone: 0.3,
        realHair: "lob",
        hairColour: 0,
        colours: { brows: 0x241810 },
        realBrows: 8,
        eyePicture: "hazel",
        makeup: liner(0x3a2416, 0.4),
      },
    },
    {
      name: "Blonde, in her forties",
      look: {
        // (Square and defined: a firm jaw, lean cheeks with a little hollow, a high forehead, close-set eyes under
        // lids that have begun to fold.)
        realShape: {
          gender: 0.85,
          features_white: 1,
          old: 0.5,
          lean: 0.4,
          forehead: 0.5,
          cheekbones: 0.6,
          cheek_fat: -0.3,
          cheek_hollows: 0.35,
          jaw_width: 0.3,
          jaw_definition: 0.8,
          chin_width: 0.1,
          nose_height: 0.2,
          nose_width: -0.4,
          nose_bridge: 0.4,
          eye_size: 0.2,
          eye_distance: -0.4,
          hooded: 0.3,
          lips_height: 0.1,
        },
        realHair: "bob",
        hairColour: 3,
        colours: { brows: 0x6a5034 },
        realBrows: 3,
        eyePicture: "blue",
        makeup: { ...liner(0x3a2416, 0.3), eyeshadow: { colour: 0x8a6a5a, amount: 0.3 } },
      },
    },
    {
      name: "Young man",
      look: {
        // (Slim and boyish: a narrow head and jaw, high cheekbones, a pointed chin, larger eyes.)
        realShape: {
          gender: -0.8,
          features_white: 0.5,
          thin: 0.3,
          ectomorph: 0.6,
          head_width: -0.4,
          cheekbones: 0.8,
          jaw_width: -0.4,
          chin_width: -0.5,
          chin_length: 0.2,
          nose_height: 0.2,
          nose_width: -0.5,
          eye_size: 0.4,
          lips_height: 0.3,
        },
        realHair: "crop",
        hairColour: 1,
        eyePicture: "green",
        realFlush: MAN_FLUSH,
        stubble: { shape: "light", density: 0.4 },
      },
    },
    {
      name: "Bearded man",
      look: {
        // (Broad and heavy: a wide head and square jaw, a heavy brow over small, deep-set eyes, a broad nose.)
        realShape: {
          gender: -1,
          fat: 0.45,
          endomorph: 0.6,
          old: 0.4,
          puffy: 0.4,
          head_width: 0.8,
          brow_ridge: 1,
          cheek_fat: 0.5,
          jaw_width: 1,
          jaw_corners: 0.6,
          nose_width: 0.6,
          nostrils: 0.6,
          nose_tip: 0.6,
          eye_size: -0.3,
          eye_sockets: 0.6,
        },
        realHair: "slicked",
        hairColour: 0,
        realBeard: "short",
        eyePicture: "brownlight",
        realFlush: MAN_FLUSH,
      },
    },
    {
      name: "African features, buzz cut",
      look: {
        // (Long and chiselled: a narrow head, high cheekbones over hollow cheeks, a long, strong chin and jaw.)
        realShape: {
          gender: -1,
          features_african: 1,
          mesomorph: 0.8,
          lean: 0.6,
          head_width: -0.6,
          brow_ridge: 0.6,
          cheekbones: 1,
          cheek_hollows: 0.5,
          jaw_width: 0.3,
          jaw_definition: 1,
          chin_length: 0.6,
          chin_height: 0.6,
          chin_out: 0.8,
          nose_width: 0.7,
          eye_size: 0.2,
          lips_height: 0.8,
          lower_lip: 0.8,
        },
        realTone: 0.85,
        realHair: "buzz",
        hairColour: 5,
        eyePicture: "darkbrown",
        realFlush: MAN_FLUSH,
        stubble: { shape: "light", density: 0.5 },
      },
    },
    {
      name: "Middle Eastern features, stubble",
      look: {
        // (Long and narrow, with a strong, high-bridged nose and deep-set eyes under a heavy brow.)
        realShape: {
          gender: -1,
          features_middle_eastern: 1,
          lean: 0.4,
          head_width: -0.4,
          brow_ridge: 0.8,
          cheek_hollows: 0.4,
          jaw_width: 0.2,
          chin_length: 0.3,
          nose_height: 0.7,
          nose_out: 0.8,
          nose_bridge: 1,
          nose_tip: 0.5,
          nose_angle: -0.6,
          eye_sockets: 0.7,
          eye_distance: -0.4,
          hooded: 0.3,
        },
        realTone: 0.35,
        realHair: "undercut",
        hairColour: 5,
        eyePicture: "brown",
        realFlush: MAN_FLUSH,
        stubble: { shape: "heavy", density: 0.6 },
      },
    },
  ].map(({ name, look }) => ({ name, look: { body: REALISTIC, ...look } }));
}
