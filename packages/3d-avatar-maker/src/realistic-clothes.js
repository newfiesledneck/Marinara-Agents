// The Realistic body's clothes (realistic.js wears them). Each garment was made on the body's base shape
// (assets/scripts/make_realistic.py and tailor.py; the T-shirt and joggers are the Vitruvian character's own), so
// here every point of it is tied to the skin nearest it there and carried as that skin is moved by the sliders,
// and weighted to the bones as that skin is (the bust's and buttocks' springs too): one garment fits every shape
// and moves with the body. Garments are worn inner to outer, each kept a little off the skin and off what's under
// it, and the skin well under a garment isn't drawn, so it can't show through the cloth however the body moves.
// A skirt, and a dress below the waist (a family that `hangs`: realistic-garments.json), hangs and swings as the other bodies' do: on chains of bones from
// the hips (hair.js hangPlan and rigChains), which springs.js swings and the legs under it push.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Matrix4,
  MeshStandardMaterial,
  RepeatWrapping,
  ShaderChunk,
  Skeleton,
  SkinnedMesh,
  SRGBColorSpace,
  Uint16BufferAttribute,
  Uint32BufferAttribute,
  Vector2,
  Vector3,
} from "three";
import { CARRY_NEAREST, carry, nearestOf } from "./carry.js";
import { hugSkin, keepClear, skinCloud } from "./drape.js";
import { CLOTH, hangPlan, rigChains } from "./hair.js";
import { geometryOf, load, textureOf } from "./kitfiles.js";
import { garmentPreset, REALISTIC_FABRICS, REALISTIC_GARMENTS, REALISTIC_SLOTS, wornOptions } from "./looks.js";
import { fabricHere, filesHere, presetOffered } from "./wardrobe.js";
import { cutMeshes, SLOPE_USUAL, SPLIT_USUAL, variantOf } from "./realistic-cut.js";
import { finishedPicture } from "./realistic-finish.js";
import { knotOf, metalOf } from "./realistic-metal.js";
import { jointAt } from "./physics.js";
import { CLOTH_JOINT } from "./springs.js";

const clothFile = (name) => `realistic-cloth-${name}.pack.png`;
/** Metres each layer lies off the skin (looks.js REALISTIC_CLOTHES' layer; make_realistic.py LAYER_CLEAR). */
export const LAYER_CLEAR = [0.0016, 0.0034, 0.006, 0.009];
const OVER_CLOTH = 0.0022; // metres a garment is kept off one worn under it…
const OVER_SNUG = 0.0035; // …a skin-tight or fitted one a little more, standing out over it so its shape shows (FIT_EVEN)
// Metres from a garment worn under another within which it pushes that one out: a skirt's rings bridge the hollow of
// the back a few centimetres out, and a top worn over it, out of reach, was left inside it there.
const UNDER_REACH = 0.04;
// Metres cloth may lie under skin it hides (which isn't drawn): the garments are fitted over the skin smoothed for
// cloth (make_realistic.py), and a nipple stands some 2.5 mm out of that.
const SINK = 0.002;
const CLEAR_REACH = 0.012; // metres: only skin or cloth this near a garment's point can push it out (drape.js keepClear)
const HIDE_IN = 0.015; // a garment's points this far in from its edges hide the skin under them…
const HIDE_IN_UNDER = 0.008; // …and an undergarment's, this far in (coveredSkin)
const HIDE_NEAR = 0.008; // …when that skin is no further under them than this
const ENCLOSED_BY = 0.75; // of a patch's rim one garment must cover for the patch to be covered too (coveredSkin)
const SEAM_CLOSE = 0.003; // metres: points on a garment's open edges this close are one, a seam closed up (garmentKit)…
const SEAM_STEPS = 4; // …unless this few steps apart along the cloth
const OPENING = 0.15; // metres round an open edge must be to count as one of a garment's edges (tailor.py OPENING)
const COVER_REACH = 0.02; // metres: a garment's point this near a point of the skin can hide it (coveredSkin)…
const COVER_ACROSS = 0.009; // …if it lies over the skin, no further across it than this
const TRIM_SHOWN = 0.004; // metres past a cut-out band (a lace trim) the skin under it stays drawn (coveredSkin)
const FILL_AROUND = 0.75; // of a point of the skin's neighbours one garment must hide for it to hide that point too
const COVER_NEAR = 0.02; // metres: a garment's cloth this near another's worn over it isn't drawn (hideUnder): a belt loop or a band standing out between the outer one's points too
const ENCLOSED = 600; // a patch of skin no bigger than this many points, one garment covering all round it, is covered too (coveredSkin)
const LOOSE = 0.015; // a garment's points further than this off the skin hang: they share their weights with the cloth round them
const SPREAD = 24; // how many times over
// Times every point's weights are first evened out with the cloth round it: two points side by side over a fold
// of skin (between the buttocks, under the arm) are tied to skin either side of it, which moves apart.
const EVEN_WEIGHTS = 4;
// Bones on either side of the body, and the bone between them: what a point has on both sides goes to that one,
// so a skirt's middle hangs from the hips and isn't pulled down by both legs at once as they part.
const SIDES = [
  ["thigh_l", "thigh_r", "pelvis"],
  ["calf_l", "calf_r", "pelvis"],
  ["glute_l", "glute_r", "pelvis"],
];
// How much of what a point has on both sides goes to the bone between: all of it, and a skirt's middle stays back
// as the thighs come forward round it; none, and it drops as they part.
const BETWEEN = 0.5;
const REACH = 12; // cells out (of carry.js's) the skin is looked for: a skirt's hem between the legs is some centimetres from either
const EVEN_MOVES = 6; // times the skin's moves are evened out over its neighbours before a garment takes them
const TRIM_SHADE = 0.88; // how bright a garment's hems and bands are, of its colour
// Metres: points this close are one. A garment's cloth and trim meet at its seams, each packed in its own box, so
// the two copies of a seam's point can be a few thousandths of a millimetre apart; and the panels either side of a
// seam, made lighter apart, keep their points up to half a millimetre apart. Not welded, each took its weights from
// its own side, and the seam down the back of shorts opened over the buttocks' cleft as the legs moved.
const WELD = 0.0005;
// Where hanging cloth leaves the body: at the waist, this share of the hips-to-knees length above the hip joints,
// or 3 cm under the garment's top where that is lower (hair.js).
const HANG_FROM = 0.3;
// Metres off the skin (as made): cloth this close follows the skin, and from here to SWINGS it goes over to its
// chains. A fitted skirt lies on the hips and the tops of the thighs and only stands off them towards its hem;
// on chains there, a thigh lifting under it came through the cloth between two chains.
const FOLLOWS = 0.016;
const SWINGS = 0.035;
const SWING_EVEN = 8; // times each point's share on the chains is evened out with the cloth round it
// Metres past a hugging finish's band over which the cloth goes from hugging the skin to lying as made (hugSkin).
const HUG_EASE = 0.03;
// Metres off the skin, as made, within which a hugging band draws in all of it, easing to none at the second: a band
// made close to the body hugs it (a cheeky leg across the fold under the buttocks, a cuff); one made to stand off it,
// a wide leg's hem, hangs as made. The second is as far as the skin cloud's search is sure to reach (drape.js CELL,
// a cell either side): drawn in from further, some of a wide leg's hem found the skin and some didn't, and it stood
// out at the side seams in a flap.
const HUG_MADE = [0.014, 0.02];
const HEM_EASE = 0.003; // metres past a hem its doubled cloth eases back to one layer over
const THICK_MOST = 0.008;
const SOLID_SPAN = 0.011; // metres across a garment narrower than which a cut-out band (lace) is drawn solid (withDetail)…
const SOLID_EASE = 1.5; // …easing back to open lace by this many times as wide
const SCALLOPS_FROM = 0.02; // and metres across under which its edge has no scallops cut out: from both edges they cut through it
const ROLL_STEPS = 4; // pieces round the fold along a garment's openings (rimmed)
const BLOUSE_OVER = 0.045; // metres past a gathered band the cloth puffs out over (finishes' `gathers`)
// What's sewn on (realistic-cut.js sewOn): lifted onto the cloth's outside and RAISE_OVER more; a pocket's edge
// standing POCKET_LIP off its facing; the metal's shine (METAL_SHINE of the way to all metal, METAL_ROUGH rough: no
// scene round it to reflect, all metal is drawn dark).
const RAISE_OVER = 0.0002;
const POCKET_LIP = 0.0018;
const METAL_SHINE = 0.55;
const METAL_ROUGH = 0.38;
const KNOT_SHADE = 0.92; // a top's knot's colour, of the cloth's
// Metres thick a garment's cloth may be for what's worn under it to show through it whole (realistic-finish.js lines).
const LINE_CLOTH = 0.0007;
const UNDER_SLOT = { bra: 0.5 }; // how strongly what's in a place shows through, as made
// Frayed cloth (ragged hems, tears: realistic-finish.js FRAY): a pixel of its picture clearer than FRAY_CUT isn't drawn,
// one between that and FRAY_SOLID is a loose thread, drawn FRAY_PALE of the way to FRAY_COLOUR (linear), pale as a
// denim's weft: read from the picture itself, not its smaller copies, which from a little way off blend a worn patch's
// threads, gaps and faded cloth into one in-between clearness, all of it drawn as thread. Under a tear's middle,
// TEAR_SHOWN of its reach, the skin stays drawn.
const FRAY_CUT = 0.5;
const FRAY_SOLID = 0.9;
const FRAY_PALE = 0.85;
const FRAY_COLOUR = [0.78, 0.77, 0.72];
const TEAR_SHOWN = 1.35;
const ROLLED_LAYERS = 1.5; // layers a finish has from which its edge is a fold, drawn round, not cut flat // metres thick a garment's cloth and hems are at most, however thick it's made
const PUSH_EVEN = 6; // times a garment's push out over what's under it is evened over the cloth round it (evenPush)…
// …or as its fit has it, over the garments under it: a skin-tight or fitted garment only a little, so what's under it
// shows through it (a pair of panties' elastic under leggings, a waistband under a fitted top); a relaxed one as
// PUSH_EVEN; a baggy one more, draping over it.
const FIT_EVEN = { tight: 1, fitted: 2, relaxed: PUSH_EVEN, baggy: 10 };
// Metres a garment's gripping bands (a finish that `hugs`: an elastic, a waistband, a casing) stand out in what's worn
// over it, as an elastic's edge shows through leggings as a line and a waistband through a fitted top.
const GRIP_SHOWS = 0.0015;

// Metres of cloth in a unit of a garment's texture coordinates (tailor.py UV_METRES): the kit keeps them between 0
// and 1, so a garment's pieces are laid out in units this big.
const CLOTH_UV_METRES = 4;
// A garment's detail picture (withDetail): how dark its shading may be, how strongly its height bumps the cloth,
// and its thread: gold where the fabric says (the denims), else this share of the cloth's colour.
const DETAIL_SHADE = 1;
const DETAIL_BUMP = 1.2;
const GOLD = 0xc8902e;
const THREAD_SHADE = 0.82;
const CUT_AWAY = 0.02; // how clear a cut-out fabric's picture is where nothing of it is drawn

const isSkin = (mesh) => mesh.part.startsWith("skin_");

const hexOf = (text) => Number.parseInt(text.slice(1), 16);
/**
 * What a look wears, inner to outer (docs/GARMENTS.md): [{ slot, name (its preset), label, family, hangs, layer,
 * options (each of its family's), variant (realistic-cut.js variantOf: null for a garment as built), fabric (its
 * row), colour, colour2 (fading to it top to bottom; null: one colour), trims (each edge's band its own colour,
 * { edge: colour }; an edge not named: the cloth's, a little darker) }].
 */
export function wornOf(look) {
  const out = [];
  for (const [slot] of REALISTIC_SLOTS) {
    const entry = look.realWear?.[slot];
    const preset = garmentPreset(entry?.item);
    const family = preset && REALISTIC_GARMENTS.families[preset.family];
    if (!family || family.slot !== slot) continue;
    // (A garment of the clothing pack's, without the pack, isn't worn; the look keeps it, for when it's installed.
    // One of the maker's own in a fabric or with a choice whose files are the pack's is worn in its own, as made.)
    if (!presetOffered(preset.name)) continue;
    const fabricName = fabricHere(entry.fabric ?? preset.fabric) ? (entry.fabric ?? preset.fabric) : preset.fabric;
    let options = wornOptions(preset, entry.options);
    if (!filesHere(preset.family, options, fabricName)) options = wornOptions(preset);
    if (!filesHere(preset.family, options, fabricName)) continue;
    const colour = Number.isInteger(entry.colour) ? entry.colour : hexOf(preset.colour);
    out.push({
      slot,
      name: preset.name,
      label: preset.label,
      family: preset.family,
      hangs: !!family.hangs,
      layer: family.layer,
      options,
      variant: variantOf(preset.family, options, {
        hemWidth: entry.hemWidth ?? 1,
        splitWidth: entry.splitWidth ?? 0,
        splitHeight: entry.splitHeight ?? preset.splitHeight ?? SPLIT_USUAL,
        slopeHeight: entry.slopeHeight ?? preset.slopeHeight ?? SLOPE_USUAL,
        ragged: Boolean(entry.ragged),
        tears: entry.tears ?? [],
      }),
      fabric: REALISTIC_FABRICS.find(([kind]) => kind === fabricName) ?? REALISTIC_FABRICS[0],
      // (How thick it's made and its hems are, shares of its fabric's own: looks.js CLOTH_THICKNESS.)
      thickness: entry.thickness ?? 1,
      hemThickness: entry.hemThickness ?? 1,
      // (And how it fits: skin-tight, fitted (as made), relaxed or baggy, a family's that has fits.)
      fit: family.fits ? (entry.fit ?? preset.fit ?? "fitted") : "fitted",
      // (And whether it's tucked in, a top: below; and whether the edges of what's worn under it show through it.)
      tucked: Boolean(entry.tucked),
      ragged: Boolean(entry.ragged),
      // (How much: a look's `underShows`, looks.js UNDER_SHOWS; 1 as made, 0 none.)
      underShows: entry.underShows ?? 1,
      hemWidth: entry.hemWidth ?? 1,
      splitWidth: entry.splitWidth ?? 0,
      splitHeight: entry.splitHeight ?? preset.splitHeight ?? SPLIT_USUAL,
      slopeHeight: entry.slopeHeight ?? preset.slopeHeight ?? SLOPE_USUAL,
      colour,
      colour2: entry.blend === "gradient" && Number.isInteger(entry.colour2) ? entry.colour2 : null,
      trims: Object.fromEntries(
        Object.keys(family.edges ?? {}).flatMap((edge) => {
          // (The garment's own, once it has any, even none; else its preset's.)
          if (entry.trims) return Number.isInteger(entry.trims[edge]) ? [[edge, entry.trims[edge]]] : [];
          return preset.trims?.[edge] ? [[edge, hexOf(preset.trims[edge])]] : [];
        }),
      ),
    });
  }
  // (Within a layer a top goes over what's worn below: a tank top over leggings, a T-shirt over joggers.)
  out.sort((a, b) => a.layer - b.layer || WORN_ORDER.indexOf(a.slot) - WORN_ORDER.indexOf(b.slot));
  // (A top and what's worn below it: tucked in, the top is cut along that one's waistband and worn under it, the
  // band covering its cut; else it's worn over it, a skirt too. Overalls (a family `overTop`) are worn over a top,
  // tucked in or not, its hem left as it is inside them; a dress, which hangs, still goes over them.)
  const top = out.find((worn) => worn.slot === "top");
  const bottom = out.find((worn) => worn.slot === "bottom");
  if (top && !bottom) top.tucked = false;
  if (top && bottom) {
    const waistband = bottom.variant?.edges.top;
    const under = REALISTIC_GARMENTS.families[bottom.family]?.overTop && !top.hangs;
    top.tucked = !under && top.tucked && waistband?.type === "level" && top.variant?.edges.hem?.type === "level";
    if (top.tucked)
      top.variant = variantOf(top.family, top.options, {
        hemWidth: top.hemWidth,
        splitWidth: top.splitWidth,
        splitHeight: top.splitHeight,
        slopeHeight: top.slopeHeight,
        tuck: waistband,
        ragged: top.ragged,
      });
    out.splice(out.indexOf(top), 1);
    out.splice(out.indexOf(bottom) + (top.tucked || under ? 0 : 1), 0, top);
  }
  return out;
}
const WORN_ORDER = ["socks", "shoes", "bra", "panties", "bottom", "top", "outer"];

const skins = new WeakMap();
/**
 * The body's skin as one: its meshes' points end to end (`position`), where each mesh's start (`starts`), each
 * point's first copy (`same`: the skin is cut apart at its meshes' edges and its pictures' seams, the areola a patch
 * of its own), each point's neighbours across those cuts (`next`, `nextAt`: the neighbours of point v are
 * next[nextAt[v]] … next[nextAt[v + 1] - 1], first copies) and whether it's on an edge of the skin itself (`open`:
 * round the neck, the wrists, the ankles). Made once for a body.
 */
function skinOf(body) {
  if (!skins.has(body)) {
    const meshes = body.meshes.filter(isSkin);
    const starts = [];
    let total = 0;
    for (const mesh of meshes) {
      starts.push(total);
      total += mesh.position.length / 3;
    }
    const position = new Float32Array(total * 3);
    const normal = new Float32Array(total * 3);
    meshes.forEach((mesh, m) => {
      position.set(mesh.position, starts[m] * 3);
      normal.set(mesh.normal, starts[m] * 3);
    });
    const same = new Uint32Array(total);
    const firsts = new Map();
    for (let v = 0; v < total; v++) {
      const key = `${Math.round(position[v * 3] * 1e5)},${Math.round(position[v * 3 + 1] * 1e5)},${Math.round(position[v * 3 + 2] * 1e5)}`;
      if (!firsts.has(key)) firsts.set(key, v);
      same[v] = firsts.get(key);
    }
    const sets = Array.from({ length: total }, () => new Set());
    const uses = new Map();
    meshes.forEach((mesh, m) => {
      const index = mesh.geometry.index.array;
      for (let t = 0; t < index.length; t += 3)
        for (let k = 0; k < 3; k++) {
          const a = same[starts[m] + index[t + k]];
          const b = same[starts[m] + index[t + ((k + 1) % 3)]];
          sets[a].add(b);
          sets[b].add(a);
          const key = a < b ? a * total + b : b * total + a;
          uses.set(key, (uses.get(key) ?? 0) + 1);
        }
    });
    const open = new Uint8Array(total);
    for (const [key, count] of uses)
      if (count === 1) {
        open[Math.floor(key / total)] = 1;
        open[key % total] = 1;
      }
    const nextAt = new Uint32Array(total + 1);
    for (let v = 0; v < total; v++) nextAt[v + 1] = nextAt[v] + sets[same[v]].size;
    const next = new Uint32Array(nextAt[total]);
    for (let v = 0; v < total; v++) next.set([...sets[same[v]]], nextAt[v]);
    for (let v = 0; v < total; v++) open[v] = open[same[v]];
    skins.set(body, { meshes, starts, position, normal, same, open, next, nextAt, total });
  }
  return skins.get(body);
}

const kits = new Map();
const KITS_KEPT = 12; // garments (each variant one) kept ready, the last used
/**
 * A garment from the kit, read once and kept: a family's file, cut to `variant` (realistic-cut.js cutMeshes; null:
 * as built). Its meshes (its cloth and its trim) end to end, and for every point the skin it is tied to, how far
 * that skin is, its neighbours across both meshes and how far it is in from the garment's edges.
 */
function garmentKit(body, family, variant) {
  const key = variant?.key ?? family;
  if (kits.has(key)) {
    const kept = kits.get(key);
    kits.delete(key);
    kits.set(key, kept); // (the last used, last out)
    return kept;
  }
  kits.set(
    key,
    load(clothFile(variant?.file ?? family)).then((packed) => {
      const skin = skinOf(body);
      const parts = packed.meshes.map((each) => ({ part: each.part, geometry: geometryOf(each) }));
      const meshes = [];
      let count = 0;
      for (const { part, geometry } of variant ? cutMeshes(parts, variant, body.file.landmarks) : parts) {
        meshes.push({ part, geometry, start: count });
        count += geometry.attributes.position.count;
      }
      const position = new Float32Array(count * 3);
      const normal = new Float32Array(count * 3);
      // (What's sewn on, a jeans style's, realistic-cut.js sewOn: how many layers of cloth each copied piece's point
      // lies over, how far a pocket's edge stands off its facing, and the metal's places: [point, kind].)
      const raise = new Float32Array(count);
      const lip = new Float32Array(count);
      const puff = new Float32Array(count); // (and how far a cargo pocket is filled out there, metres)
      const anchors = [];
      for (const mesh of meshes) {
        const { attributes } = mesh.geometry;
        if (attributes.raise) raise.set(attributes.raise.array, mesh.start);
        if (attributes.lip) lip.set(attributes.lip.array, mesh.start);
        if (attributes.puff) puff.set(attributes.puff.array, mesh.start);
        attributes.anchor?.array.forEach((kind, p) => kind > 0 && anchors.push([mesh.start + p, kind]));
      }
      // (And each point's move for each of its fits, a family's that has them: make_realistic.py tight_moves and
      // settled_moves.)
      const fits = Object.fromEntries(
        ["tight", "relaxed", "baggy"]
          .map((fit) => [fit, `fit${fit[0].toUpperCase()}${fit.slice(1)}`])
          .filter(([, name]) => meshes.every(({ geometry }) => geometry.attributes[name]))
          .map(([fit, name]) => {
            const moves = new Float32Array(count * 3);
            for (const mesh of meshes) moves.set(mesh.geometry.attributes[name].array, mesh.start * 3);
            return [fit, moves];
          }),
      );
      for (const mesh of meshes) {
        position.set(mesh.geometry.attributes.position.array, mesh.start * 3);
        normal.set(mesh.geometry.attributes.normal.array, mesh.start * 3);
      }
      const tied = nearestOf(position, skin.position, REACH);
      // (How far each point is from the skin it's tied to: tight cloth hides the skin, loose cloth hangs.)
      const off = new Float32Array(count);
      // (And how far out from the skin's surface, along its normal, for what it hides: the skin's points lie a
      // centimetre and more apart on the buttocks, and measured to the nearest of them, panties 1.6 mm off it seemed
      // 9 mm off and hid none of it.)
      const above = new Float32Array(count);
      for (let p = 0; p < count; p++) {
        const v = tied.ids[p * CARRY_NEAREST];
        off[p] = Math.hypot(
          position[p * 3] - skin.position[v * 3],
          position[p * 3 + 1] - skin.position[v * 3 + 1],
          position[p * 3 + 2] - skin.position[v * 3 + 2],
        );
        const [nx, ny, nz] = [skin.normal[v * 3], skin.normal[v * 3 + 1], skin.normal[v * 3 + 2]];
        above[p] = Math.abs(
          ((position[p * 3] - skin.position[v * 3]) * nx +
            (position[p * 3 + 1] - skin.position[v * 3 + 1]) * ny +
            (position[p * 3 + 2] - skin.position[v * 3 + 2]) * nz) /
            (Math.hypot(nx, ny, nz) || 1),
        );
      }
      // (One point where the cloth and its trim meet, so the two are one garment for its edges and weights.)
      const same = new Int32Array(count);
      const cells = new Map(); // (a cell WELD wide → the first points in it)
      const cellOf = (x, y, z) => `${x},${y},${z}`;
      for (let p = 0; p < count; p++) {
        const [x, y, z] = [0, 1, 2].map((c) => Math.floor(position[p * 3 + c] / WELD));
        same[p] = p;
        search: for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dz = -1; dz <= 1; dz++)
              for (const q of cells.get(cellOf(x + dx, y + dy, z + dz)) ?? [])
                if (
                  Math.hypot(
                    position[p * 3] - position[q * 3],
                    position[p * 3 + 1] - position[q * 3 + 1],
                    position[p * 3 + 2] - position[q * 3 + 2],
                  ) < WELD
                ) {
                  same[p] = q;
                  break search;
                }
        if (same[p] === p) {
          const key = cellOf(x, y, z);
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(p);
        }
      }
      // (And the panels either side of a seam closed up where they don't quite meet: made lighter apart, a panel's
      // edge can stray a millimetre or two off its neighbour's where seams cross, and the skin showed through the gap.
      // Points on an open edge within SEAM_CLOSE of another's are one.)
      // (Not a triangle two of whose points are one: welded, its two edges between them counted one edge twice, and
      // a hem through it wasn't open there, nor long enough on either side to count as an opening, so the skin past
      // a leg opening of panties was hidden as if well under them, and showed as a notch of nothing.)
      const flat = (mesh, t) => {
        const [a, b, c] = [0, 1, 2].map((k) => same[mesh.start + mesh.geometry.index.array[t + k]]);
        return a === b || b === c || a === c;
      };
      const uses = new Map();
      for (const mesh of meshes) {
        const index = mesh.geometry.index.array;
        for (let t = 0; t < index.length; t += 3)
          for (let k = 0; k < 3 && !flat(mesh, t); k++) {
            const [a, b] = [same[mesh.start + index[t + k]], same[mesh.start + index[t + ((k + 1) % 3)]]];
            const key = a < b ? a * count + b : b * count + a;
            uses.set(key, (uses.get(key) ?? 0) + 1);
          }
      }
      const open = new Uint8Array(count);
      const linked = Array.from({ length: count }, () => []);
      for (const [key, n] of uses) {
        const [a, b] = [Math.floor(key / count), key % count];
        linked[a].push(b);
        linked[b].push(a);
        if (n === 1) open[a] = open[b] = 1;
      }
      // (Not points a few steps apart along the cloth, as two of one hem's are: where a cut runs through small
      // triangles its points lie closer than SEAM_CLOSE, and closing them up shrank a narrow band to nothing, the
      // sides of low panties between the waistband and the leg openings.)
      const steps = (p) => {
        const seen = new Set([p]);
        let ring = [p];
        for (let step = 0; step < SEAM_STEPS; step++) {
          const next = [];
          for (const a of ring)
            for (const b of linked[a])
              if (!seen.has(b)) {
                seen.add(b);
                next.push(b);
              }
          ring = next;
        }
        return seen;
      };
      const gaps = new Map(); // (a cell SEAM_CLOSE wide → the open points in it)
      const gapOf = (c) => Math.floor(c / SEAM_CLOSE);
      const closed = Int32Array.from(same);
      for (let p = 0; p < count; p++) {
        if (!open[p] || same[p] !== p) continue;
        const [x, y, z] = [0, 1, 2].map((c) => gapOf(position[p * 3 + c]));
        const own = steps(p);
        let best = -1;
        let nearest = SEAM_CLOSE;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dz = -1; dz <= 1; dz++)
              for (const q of gaps.get(cellOf(x + dx, y + dy, z + dz)) ?? []) {
                const far = Math.hypot(
                  position[p * 3] - position[q * 3],
                  position[p * 3 + 1] - position[q * 3 + 1],
                  position[p * 3 + 2] - position[q * 3 + 2],
                );
                if (far < nearest && !own.has(q)) {
                  nearest = far;
                  best = q;
                }
              }
        if (best >= 0) closed[p] = best;
        else {
          const key = cellOf(x, y, z);
          if (!gaps.has(key)) gaps.set(key, []);
          gaps.get(key).push(p);
        }
      }
      for (let p = 0; p < count; p++) same[p] = closed[closed[same[p]]];
      const near = Array.from({ length: count }, () => new Set());
      const edges = new Map(); // an edge (its two welded points) → how many triangles have it
      for (const mesh of meshes) {
        const index = mesh.geometry.index.array;
        for (let t = 0; t < index.length; t += 3)
          for (let k = 0; k < 3; k++) {
            const a = same[mesh.start + index[t + k]];
            const b = same[mesh.start + index[t + ((k + 1) % 3)]];
            near[a].add(b);
            near[b].add(a);
            if (flat(mesh, t)) continue;
            const key = a < b ? `${a},${b}` : `${b},${a}`;
            edges.set(key, (edges.get(key) ?? 0) + 1);
          }
      }
      // (How far in from an open edge each point is, along the cloth: a few hops out from the edges are enough. Only
      // an opening OPENING round counts, a hem or a neckline: where two seams cross, a garment as made can have a gap
      // of a few millimetres, and counted as an edge, it kept the skin round it drawn, which showed through.)
      const length = (a, b) =>
        Math.hypot(
          position[a * 3] - position[b * 3],
          position[a * 3 + 1] - position[b * 3 + 1],
          position[a * 3 + 2] - position[b * 3 + 2],
        );
      const rim = new Map(); // (each point on an open edge → the points beside it along the edge)
      for (const [key, uses] of edges)
        if (uses === 1) {
          const [a, b] = key.split(",").map(Number);
          for (const [p, q] of [
            [a, b],
            [b, a],
          ]) {
            if (!rim.has(p)) rim.set(p, []);
            rim.get(p).push(q);
          }
        }
      // (An open edge's points from `start` on, not yet `looked` at, and how far round it they go: not through
      // those `skip` says.)
      const along = (start, looked, skip = () => false) => {
        const loop = [start];
        looked.add(start);
        let round = 0;
        for (let k = 0; k < loop.length; k++)
          for (const q of rim.get(loop[k])) {
            if (skip(q)) continue;
            round += length(loop[k], q) / 2;
            if (!looked.has(q)) {
              looked.add(q);
              loop.push(q);
            }
          }
        return { loop, round };
      };
      // (A sewn-on piece's edges and a pocket's opening are edges however short: a belt loop is 2 cm round.)
      const opening = ({ loop, round }) => round >= OPENING || loop.some((p) => raise[p] > 0 || lip[p] > 0.5);
      // (A pocket's: its facing, under the front (realistic-cut.js sewOn marks it, `raise` -1), and the front's edge
      // along its opening, which the facing's end closes.)
      const pocket = (p) => raise[p] < 0 || lip[p] > 0;
      const inside = new Float32Array(count).fill(Infinity);
      const looked = new Set();
      const apart = new Set();
      for (const start of rim.keys()) {
        if (looked.has(start)) continue;
        const edge = along(start, looked);
        if (!edge.loop.some((p) => raise[p] < 0)) {
          if (opening(edge)) for (const p of edge.loop) inside[p] = 0;
          continue;
        }
        // (Not a pocket's edges: the rest of the edge they're joined to only, each stretch of it as an edge of its own.
        // A trousers' slant pocket's opening ends under a belt loop, whose edges the seams closed up join to it and to
        // the waistband's top; left out with the pocket, the band's top wasn't an edge, the skin under it was hidden
        // right up to it, and the cloth behind showed between the two in spikes.)
        for (const p of edge.loop) {
          if (pocket(p) || apart.has(p)) continue;
          const rest = along(p, apart, pocket);
          if (opening(rest)) for (const q of rest.loop) inside[q] = 0;
        }
      }
      for (let pass = 0; pass < 8; pass++)
        for (let p = 0; p < count; p++) {
          if (same[p] !== p) continue;
          for (const q of near[p]) inside[p] = Math.min(inside[p], inside[q] + length(p, q));
        }
      // (Its openings' edges, four numbers each: the mesh, the two points of a triangle on an opening and the
      // triangle's third, the side the cloth is on. The garment's thickness is drawn along them, wear's rims.)
      const rims = [];
      meshes.forEach((mesh, m) => {
        const index = mesh.geometry.index.array;
        for (let t = 0; t < index.length; t += 3) {
          if (flat(mesh, t)) continue;
          for (let k = 0; k < 3; k++) {
            const [i, j, o] = [index[t + k], index[t + ((k + 1) % 3)], index[t + ((k + 2) % 3)]];
            const [a, b] = [same[mesh.start + i], same[mesh.start + j]];
            if (inside[a] === 0 && inside[b] === 0 && edges.get(a < b ? `${a},${b}` : `${b},${a}`) === 1)
              rims.push(m, i, j, o);
          }
        }
      });
      // (How much each point hugs the skin: all of it in a band whose finish hugs (an elastic or a waistband),
      // easing out over HUG_EASE past it; none elsewhere, or in a garment as built.)
      const hug = new Float32Array(count);
      // (And how far in from its nearest edge the skin under it stays drawn: past a band of a cut-out fabric, a lace
      // trim, the skin shows through that band.)
      const shown = new Float32Array(count);
      // (And how many layers of cloth each point is: a hem's as its finish has it (turned under, a band doubled),
      // easing to one over HEM_EASE past it.)
      const layers = new Float32Array(count).fill(1);
      // (And whether its edge is turned under or bound, so drawn round (rimmed): not one bonded or cut out, a lace's.)
      const rolled = new Float32Array(count).fill(1);
      // (And how far it stands out just past a gathered band, an elastic's or a cuff's: metres, rising from the band
      // and easing off over BLOUSE_OVER, as cloth gathered in puffs out over it.)
      const blouse = new Float32Array(count);
      // (And whether it's over a tear, where the skin under it stays drawn whatever covers it round about.)
      const torn = new Uint8Array(count);
      if (variant) {
        const finishes = variant.finishes.map((finish) => REALISTIC_GARMENTS.finishes[finish]);
        for (const mesh of meshes) {
          const hem = mesh.geometry.attributes.hem.array;
          for (let p = 0; p < mesh.geometry.attributes.position.count; p++) {
            const finish = finishes[hem[p * 3 + 2]];
            const width = finish.width * variant.hemWidth;
            if (finish.fabric) shown[mesh.start + p] = width + TRIM_SHOWN;
            // (And under a tear, the skin and what's worn under it shown: realistic-cut.js tearsOf.)
            const tear = mesh.geometry.attributes.tear?.array;
            if (tear?.[p * 3 + 2]) {
              const [wide, high] = variant.tears[tear[p * 3 + 2] - 1].half;
              if (Math.hypot(tear[p * 3] / wide, tear[p * 3 + 1] / high) < TEAR_SHOWN) {
                shown[mesh.start + p] = Infinity;
                torn[mesh.start + p] = 1;
              }
            }
            const doubled = Math.min(1, Math.max(0, (hem[p * 3] - width) / HEM_EASE));
            layers[mesh.start + p] = 1 + (finish.layers - 1) * (1 - doubled * doubled * (3 - 2 * doubled));
            rolled[mesh.start + p] = finish.layers >= ROLLED_LAYERS ? 1 : 0;
            const past = (hem[p * 3] - width) / BLOUSE_OVER;
            if (finish.gathers && past > 0 && past < 1)
              blouse[mesh.start + p] = finish.gathers * Math.sin(Math.PI * past);
            if (!finish.hugs) continue;
            const t = Math.min(1, Math.max(0, (hem[p * 3] - width) / HUG_EASE));
            const off = Math.min(1, Math.max(0, (above[mesh.start + p] - HUG_MADE[0]) / (HUG_MADE[1] - HUG_MADE[0])));
            const made = 1 - off * off * (3 - 2 * off);
            hug[mesh.start + p] = (1 - t * t * (3 - 2 * t)) * made;
          }
        }
      }
      // (Its top and bottom, as made: a second colour fades between them.)
      let [top, bottom] = [-Infinity, Infinity];
      for (let p = 0; p < count; p++) {
        top = Math.max(top, position[p * 3 + 1]);
        bottom = Math.min(bottom, position[p * 3 + 1]);
      }
      return {
        name: family,
        hug,
        top,
        bottom,
        meshes,
        count,
        position,
        normal,
        tied,
        off,
        above,
        same,
        near: near.map((set) => [...set]),
        inside: Float32Array.from(same, (p) => inside[p]),
        shown: Float32Array.from(same, (p) => shown[p]),
        layers,
        fits,
        rolled,
        blouse,
        raise,
        lip,
        puff,
        anchors,
        torn: Uint8Array.from(same, (p) => torn[p]),
        // (Whether its picture cuts it, ragged hems' threads or tears: withDetail's `frayed`.)
        frayed:
          Boolean(variant?.tears?.length) ||
          (variant?.finishes ?? []).some((finish) => REALISTIC_GARMENTS.finishes[finish]?.frays),
        rims: Int32Array.from(rims),
      };
    }),
  );
  if (kits.size > KITS_KEPT) kits.delete(kits.keys().next().value);
  return kits.get(key);
}

/**
 * The garments a look wears, read from the kit: [{ ...worn (wornOf), kit }] inner to outer; a garment whose file
 * can't be read is left off.
 */
export async function garmentsOf(body, look) {
  const out = [];
  for (const worn of wornOf(look)) {
    const kit = await garmentKit(body, worn.family, worn.variant).catch((error) => {
      console.warn(`3D Avatar Maker: the ${worn.name} couldn't be made`, error);
      return null;
    });
    if (!kit) continue;
    // (Its detail picture: its family's style picture, or its own; a cut garment's with its edges' finishes drawn on,
    // and a snug one's with the gripping edges of what's worn under it showing through: realistic-finish.js.)
    const snug = worn.variant && worn.underShows > 0 && !worn.hangs && ["tight", "fitted"].includes(worn.fit);
    // (Each as it's fitted: a top is made hanging off the front of the body, and fitted skin-tight it lies on it.)
    const fitted = (garment, own) => {
      const moves = own.fits[garment.fit];
      if (!moves) return own.meshes;
      return own.meshes.map(({ geometry, start }) => {
        const position = geometry.attributes.position.array.map((value, i) => value + moves[start * 3 + i]);
        return {
          geometry: { attributes: { ...geometry.attributes, position: { array: position } }, index: geometry.index },
        };
      });
    };
    const under = snug
      ? out
          .filter((each) => each.variant && !each.tucked)
          .map((each) => ({
            meshes: fitted(each, each.kit),
            finishes: each.variant.finishes,
            key: `${each.variant.key}:${each.fit}`,
            slot: each.slot,
          }))
      : [];
    // (How strongly: as much as the garment's Show what's under it says, a bra's half as much as made (UNDER_SLOT:
    // a bra's cups, band and straps are many lines), and thicker cloth less: LINE_CLOTH thick or thinner, all of it.)
    const strength = Math.round(Math.min(1, LINE_CLOTH / worn.fabric[7]) * worn.underShows * 100) / 100;
    for (const each of under) each.strength = Math.round(strength * (UNDER_SLOT[each.slot] ?? 1) * 100) / 100;
    const detail = kit.meshes.some(({ geometry }) => geometry.attributes.uv1)
      ? await finishedPicture(
          `${worn.variant?.key ?? worn.family}${under.map((each) => `|under:${each.key}`).join("")}${under.length ? `|${under.map((each) => each.strength).join(",")}|${worn.fit}` : ""}`,
          worn.variant
            ? `realistic-cloth-${worn.variant.file}-${worn.variant.picture}-detail`
            : `realistic-cloth-${worn.family}-detail`,
          worn.variant ? (under.length ? fitted(worn, kit) : kit.meshes) : [],
          worn.variant ? worn.variant.finishes : [],
          worn.variant?.hemWidth ?? 1,
          under,
          worn.variant?.tears ?? [],
        )
      : null;
    out.push({ ...worn, kit, detail });
  }
  return out;
}

/**
 * The skin under the garments, not to be drawn: a Map of each skin mesh (the kit's) to a Uint8Array saying of
 * each of its points whether it's covered (1). A point is covered where a garment's cloth lies close over it, well
 * in from the garment's edges; then any point all of whose neighbours are covered is too.
 */
/**
 * A garment worn under another not drawn where that one covers it, as the skin under a garment isn't: within
 * COVER_NEAR of the outer garment's cloth well in from its edges (HIDE_IN). Posed, tight panties under shorts, each
 * weighted as its own cloth is, came through them; hidden, they can't, and a saved file is lighter. Not under a sheer
 * or cut-out garment, which shows what's under it. `placed`: each garment as worn, inner to outer.
 */
function hideUnder(placed) {
  for (let o = 1; o < placed.length; o++) {
    const { garment, kit, position } = placed[o];
    if (garment.fabric[4] > 0 || garment.fabric[5]) continue;
    // (The outer garment's points in cells, each with how far in from its edges it is.)
    const cells = new Map();
    const cellOf = (x, y, z) =>
      `${Math.floor(x / COVER_NEAR)},${Math.floor(y / COVER_NEAR)},${Math.floor(z / COVER_NEAR)}`;
    for (let p = 0; p < kit.count; p++) {
      const key = cellOf(position[p * 3], position[p * 3 + 1], position[p * 3 + 2]);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(p);
    }
    for (let i = 0; i < o; i++) {
      const inner = placed[i];
      const covered = new Uint8Array(inner.kit.count);
      for (let p = 0; p < inner.kit.count; p++) {
        const [x, y, z] = [inner.position[p * 3], inner.position[p * 3 + 1], inner.position[p * 3 + 2]];
        const [cx, cy, cz] = [x, y, z].map((v) => Math.floor(v / COVER_NEAR));
        let best = -1;
        let nearest = COVER_NEAR * COVER_NEAR;
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dz = -1; dz <= 1; dz++)
              for (const q of cells.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
                const d = (x - position[q * 3]) ** 2 + (y - position[q * 3 + 1]) ** 2 + (z - position[q * 3 + 2]) ** 2;
                if (d < nearest) {
                  nearest = d;
                  best = q;
                }
              }
        if (best >= 0 && kit.inside[best] >= Math.max(HIDE_IN, kit.shown[best])) covered[p] = 1;
      }
      inner.drawn.forEach((mesh, m) => {
        const start = inner.kit.meshes[m].start;
        // (A rim's points as the point on the opening each is on: rimmed's `rimOf`.)
        const rimOf = mesh.geometry.userData.rimOf ?? [];
        const made = mesh.geometry.attributes.position.count - rimOf.length;
        const own = Uint8Array.from(
          { length: made + rimOf.length },
          (_, i) => covered[start + (i < made ? i : rimOf[i - made])],
        );
        mesh.geometry.setIndex(uncovered(mesh.geometry.index, own));
      });
      // (And its metal and knot where the cloth they're on is covered: a button doesn't show through a top worn over it.)
      for (const piece of [inner.metal, inner.knot]) {
        if (!piece) continue;
        const { mesh, at } = piece;
        mesh.geometry.setIndex(
          uncovered(
            mesh.geometry.index,
            Uint8Array.from(at, (p) => covered[p]),
          ),
        );
      }
    }
  }
}

export function coveredSkin(body, garments) {
  const skin = skinOf(body);
  // (Which garments cover each point, a bit each: a patch is only filled in when one garment covers most of its rim.)
  const covered = new Uint8Array(skin.total);
  const by = new Uint32Array(skin.total);
  // (Never the skin by a garment's edge, for that garment: where the skin's points lie a centimetre apart, cloth well
  // in from a hem can be nearest to skin just past it, which, left undrawn, showed as notches of nothing under the
  // hem. Skin under one garment's edge that another covers well in from its own stays hidden: panties' leg line
  // under shorts was drawn, and showed through the shorts as the legs moved. No ring more past that: one kept the
  // skin a centimetre or two in from a leg opening drawn, and it came through the cloth over it in flecks.)
  const edge = new Uint32Array(skin.total);
  // (And the skin under a tear, which a garment covers all round but not over it: kept drawn.)
  const underTear = new Uint8Array(skin.total);
  garments.forEach(({ kit, fabric, layer }, g) => {
    // (A sheer or cut-out garment hides nothing: the skin shows through it.)
    if (fabric[4] > 0 || fabric[5]) return;
    // (Underwear lies on the skin, its elastic drawn onto it: its edges can't stand off it, so it hides the skin
    // closer to them, and over the hollows of the lower back the skin under its waistband didn't show through it.
    // But not under a band of a cut-out fabric of its own, a lace trim: the skin shows through that (kit.shown, by
    // that edge only: by all of them, the skin under a lace pair's waistband showed through its back in flecks).)
    const hideIn = layer === 0 ? HIDE_IN_UNDER : HIDE_IN;
    for (let p = 0; p < kit.count; p++) {
      if (kit.inside[p] < Math.max(hideIn, kit.shown[p]) || kit.above[p] > HIDE_NEAR) continue;
      for (let k = 0; k < CARRY_NEAREST; k++) by[kit.tied.ids[p * CARRY_NEAREST + k]] |= 1 << g;
    }
    // (And each point of the skin the other way round: hidden when the garment lies over it, `over`. Where the
    // cloth's points lie further apart than the skin's, patches of skin none of them was nearest to were left drawn
    // under it, a fraction of a millimetre under, and showed through in flecks.)
    const cells = new Map();
    const cellOf = (x, y, z) =>
      `${Math.floor(x / COVER_REACH)},${Math.floor(y / COVER_REACH)},${Math.floor(z / COVER_REACH)}`;
    for (let p = 0; p < kit.count; p++) {
      const key = cellOf(kit.position[p * 3], kit.position[p * 3 + 1], kit.position[p * 3 + 2]);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(p);
    }
    const nearestTo = (x, y, z) => {
      const [cx, cy, cz] = [x, y, z].map((c) => Math.floor(c / COVER_REACH));
      let best = -1;
      let nearest = COVER_REACH * COVER_REACH;
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++)
            for (const p of cells.get(`${cx + dx},${cy + dy},${cz + dz}`) ?? []) {
              const d =
                (x - kit.position[p * 3]) ** 2 +
                (y - kit.position[p * 3 + 1]) ** 2 +
                (z - kit.position[p * 3 + 2]) ** 2;
              if (d < nearest) {
                nearest = d;
                best = p;
              }
            }
      return best;
    };
    // (Whether the garment lies over a point of the skin, well in from its edges: its nearest point to it, within
    // COVER_REACH, no further under or over it than SINK or HIDE_NEAR along `n` (the skin's normal there), nor
    // further across it than COVER_ACROSS: across a leg's crease, the thigh's skin is as near cloth well inside
    // panties whose edge it's outside.)
    const over = (x, y, z, [nx, ny, nz]) => {
      const best = nearestTo(x, y, z);
      if (best < 0 || kit.inside[best] < Math.max(hideIn, kit.shown[best])) return false;
      const n = Math.hypot(nx, ny, nz) || 1;
      const [ox, oy, oz] = [kit.position[best * 3] - x, kit.position[best * 3 + 1] - y, kit.position[best * 3 + 2] - z];
      const height = (ox * nx + oy * ny + oz * nz) / n;
      const across = Math.sqrt(Math.max(0, ox * ox + oy * oy + oz * oz - height * height));
      return height > -SINK && height <= HIDE_NEAR && across <= COVER_ACROSS;
    };
    for (let v = 0; v < skin.total; v++) {
      const [x, y, z] = [skin.position[v * 3], skin.position[v * 3 + 1], skin.position[v * 3 + 2]];
      const best = nearestTo(x, y, z);
      if (best < 0) continue;
      if (kit.torn[best]) underTear[v] = 1;
      // (The skin by an edge, the cloth nearest it at its edge, stays drawn for this garment: there the cloth well in
      // from a hem can be nearest to skin just past it, which, left undrawn, showed as notches of nothing under the
      // hem. Marked from the skin's side: marked from the cloth's, an edge's nearest skin, on the buttocks 2 or 3 cm
      // in, kept most of a cheeky pair's back drawn.)
      if (kit.inside[best] < Math.max(hideIn / 2, kit.shown[best])) {
        edge[v] |= 1 << g;
        continue;
      }
      if (over(x, y, z, [skin.normal[v * 3], skin.normal[v * 3 + 1], skin.normal[v * 3 + 2]])) by[v] |= 1 << g;
    }
  });
  // (And a small patch of skin that one garment covers most of the way round, the nipples and the navel: few of its points are
  // nearest to it, and left drawn it pushed the cloth out over it and showed through. Not the bare midriff between a
  // crop top and leggings, which two garments bound, one above and one below.)
  // (On the skin as one, each point's copies as the first: skinOf.)
  for (let v = 0; v < skin.total; v++) by[skin.same[v]] |= by[v];
  // (And a point of the skin no point of a garment is nearest to, among skin it hides: where the cloth's points lie
  // further apart than the skin's, such a point was left drawn, and its triangles showed through the cloth in a V.
  // Hidden by a garment that hides FILL_AROUND of its neighbours, twice over, so it doesn't spread past an edge.)
  for (let pass = 0; pass < 2; pass++) {
    const next = by.slice();
    for (let v = 0; v < skin.total; v++) {
      if (skin.same[v] !== v || by[v]) continue;
      const [from, to] = [skin.nextAt[v], skin.nextAt[v + 1]];
      if (from === to) continue;
      for (let g = 0; g < garments.length; g++) {
        let count = 0;
        for (let i = from; i < to; i++) if (by[skin.same[skin.next[i]]] & (1 << g)) count++;
        if (count >= (to - from) * FILL_AROUND) next[v] |= 1 << g;
      }
    }
    by.set(next);
  }
  for (let v = 0; v < skin.total; v++) edge[skin.same[v]] |= edge[v];
  for (let v = 0; v < skin.total; v++) by[v] &= ~edge[skin.same[v]];
  for (let v = 0; v < skin.total; v++) by[v] = by[skin.same[v]];
  for (let v = 0; v < skin.total; v++) covered[v] = by[v] ? 1 : 0;
  const filled = covered.slice();
  const seen = new Uint8Array(skin.total);
  const patch = [];
  for (let start = 0; start < skin.total; start++) {
    if (skin.same[start] !== start || covered[start] || seen[start]) continue;
    patch.length = 0;
    patch.push(start);
    seen[start] = 1;
    let open = false;
    const rim = new Map(); // (each covered point round it, once, and which garments cover it)
    // (The whole patch, open or not: stopped short, its rest would seem a patch of its own, bounded by this one.)
    for (let k = 0; k < patch.length; k++) {
      const v = patch[k];
      if (skin.open[v] || patch.length > ENCLOSED) open = true;
      for (let i = skin.nextAt[v]; i < skin.nextAt[v + 1]; i++) {
        const w = skin.next[i];
        if (covered[w]) rim.set(w, by[w]);
        if (covered[w] || seen[w]) continue;
        seen[w] = 1;
        patch.push(w);
      }
    }
    // (Filled when one garment covers most of its rim, ENCLOSED_BY: a garment worn under it, panties under shorts,
    // covering a little of the rim on its own, doesn't leave a patch under the shorts drawn.)
    let most = 0;
    for (let g = 0; g < garments.length; g++) {
      let count = 0;
      for (const mask of rim.values()) if (mask & (1 << g)) count++;
      most = Math.max(most, count);
    }
    if (!open && rim.size && most >= rim.size * ENCLOSED_BY) for (const v of patch) if (!underTear[v]) filled[v] = 1;
  }
  for (let v = 0; v < skin.total; v++) filled[v] = filled[skin.same[v]];
  return new Map(
    skin.meshes.map((mesh, m) => [mesh, filled.subarray(skin.starts[m], skin.starts[m] + mesh.position.length / 3)]),
  );
}

/** A skin mesh's triangles without those whose three points are all covered (coveredSkin), or its own if none are. */
export function uncovered(index, covered) {
  if (!covered?.some((value) => value)) return index;
  const kept = [];
  const array = index.array;
  for (let t = 0; t < array.length; t += 3)
    if (!(covered[array[t]] && covered[array[t + 1]] && covered[array[t + 2]]))
      kept.push(array[t], array[t + 1], array[t + 2]);
  return new BufferAttribute(new array.constructor(kept), 1);
}

/**
 * A fabric's three pictures (one file, side by side: kitfiles.js textureOf), shared, repeating once every so many
 * metres of cloth (looks.js REALISTIC_FABRICS).
 */
function fabricMaps([name, , tile]) {
  const maps = {
    map: textureOf(`realistic-fabric-${name}`, 0, 3),
    normalMap: textureOf(`realistic-fabric-${name}`, 1, 3, true),
    roughnessMap: textureOf(`realistic-fabric-${name}`, 2, 3, true),
  };
  for (const map of Object.values(maps))
    if (map.wrapS !== RepeatWrapping) {
      map.wrapS = RepeatWrapping;
      map.wrapT = RepeatWrapping;
      map.repeat.set(CLOTH_UV_METRES / tile, CLOTH_UV_METRES / tile);
      if (map.image) map.needsUpdate = true;
    }
  return maps;
}

/**
 * `material` drawn with its garment's detail picture (make_realistic.py, detail.py: its hems, bands, seams and
 * stitching), on the mesh's second texture coordinates: red, how much light reaches the cloth, as its occlusion
 * (what a saved file keeps too); green, how high the cloth stands, as a bump over the fabric's own weave; blue,
 * where thread lies on top, in its thread's colour (gold on denim, else a little darker than the cloth).
 */
function withDetail(material, garment, cutByDetail = false, frayed = false) {
  const { detail } = garment;
  detail.channel = 1;
  material.aoMap = detail;
  material.aoMapIntensity = DETAIL_SHADE;
  material.bumpMap = detail;
  material.bumpScale = DETAIL_BUMP;
  // (Gold on denim; else the cloth's own colour where the thread lies, a little darker: with a fading second
  // colour, the colour under it.)
  const gold = garment.fabric[6] === "gold";
  const thread = new Color().setHex(GOLD, SRGBColorSpace);
  material.onBeforeCompile = (shader) => {
    // (A cut-out band, a lace trim's, unscalloped where the garment is narrower than SCALLOPS_FROM and solid where narrower than SOLID_SPAN: on a string its
    // scallops and open net left only bits of it.)
    if (cutByDetail)
      shader.vertexShader = `attribute float span;\nvarying float vSpan;\n${shader.vertexShader}`.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvSpan = span;",
      );
    shader.uniforms.threadColour = { value: thread };
    shader.uniforms.threadOwn = { value: gold ? 0 : THREAD_SHADE };
    shader.fragmentShader =
      `uniform vec3 threadColour;\nuniform float threadOwn;\n${cutByDetail ? "varying float vSpan;\n" : ""}${shader.fragmentShader}`
        // (Height from the picture's green: three reads a bump map's red.)
        .replace("#include <bumpmap_pars_fragment>", ShaderChunk.bumpmap_pars_fragment.replaceAll(").x", ").y"))
        // (The bump over the fabric's normal map: three draws one or the other.)
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\nnormal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );",
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, threadOwn > 0.0 ? diffuseColor.rgb * threadOwn : threadColour, texture2D( bumpMap, vBumpMapUv ).z );${
            frayed
              ? `\nfloat frayAlpha = textureLod( bumpMap, vBumpMapUv, 0.0 ).a;\nif ( frayAlpha < ${FRAY_CUT.toFixed(2)} ) discard;\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( ${FRAY_COLOUR.map((c) => c.toFixed(3)).join(", ")} ), ( 1.0 - smoothstep( ${FRAY_SOLID.toFixed(2)}, 1.0, frayAlpha ) ) * ${FRAY_PALE.toFixed(2)} );`
              : ""
          }${
            cutByDetail
              ? `\nfloat solid = 1.0 - smoothstep( ${SOLID_SPAN.toFixed(4)}, ${(SOLID_SPAN * SOLID_EASE).toFixed(4)}, vSpan );\nfloat whole = 1.0 - smoothstep( ${SCALLOPS_FROM.toFixed(4)}, ${(SCALLOPS_FROM * SOLID_EASE).toFixed(4)}, vSpan );\nif ( texture2D( bumpMap, vBumpMapUv ).a + whole < 0.5 ) discard;`
              : ""
          }`,
        )
        .replace(
          "#include <alphatest_fragment>",
          `${cutByDetail ? "diffuseColor.a = max( diffuseColor.a, solid );\n" : ""}#include <alphatest_fragment>`,
        );
  };
  material.customProgramCacheKey = () => `realistic-cloth-detail${cutByDetail ? "-cut" : ""}${frayed ? "-frayed" : ""}`;
}

/**
 * The garments worn, made and put on the figure being built. `garments` (garmentsOf), `body` (the kit's body),
 * `shaped` (a Map of each skin mesh to { position, normal } as the sliders shape it), `made` (a Map of each skin mesh to
 * its skinned mesh, its weights and bones as they are worn: the springs' too), `covered` (coveredSkin), `root`
 * (the figure's root, to add them to), `rig` (the figure's bones by name, in the pose it's built in: a hanging
 * garment's chains are added to it) and `skirt` (physics.js's { on, amount } for hanging cloth). Gives { meshes,
 * springs (the hanging cloth's, for springs.js), dressed (the cloth that doesn't hang, as springs.js bodyColliders
 * takes it: what it is worn over is that much thicker), dispose }.
 */
export function wear({ garments, body, shaped, made, covered, root, rig, skirt }) {
  const skin = skinOf(body);
  // (How far each point of the skin the sliders moved, evened out over the skin round it: cloth follows the
  // breasts and hips as they grow, not the nipples or the navel within them, which it spans.)
  let moved = new Float32Array(skin.total * 3);
  skin.meshes.forEach((mesh, m) => {
    const now = shaped.get(mesh).position;
    for (let i = 0; i < now.length; i++) moved[skin.starts[m] * 3 + i] = now[i] - mesh.position[i];
  });
  for (let pass = 0; pass < EVEN_MOVES; pass++) {
    const next = moved.slice();
    for (let v = 0; v < skin.total; v++) {
      const [from, to] = [skin.nextAt[v], skin.nextAt[v + 1]];
      if (from === to) continue;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let i = from; i < to; i++) sum += moved[skin.next[i] * 3 + c];
        next[v * 3 + c] = moved[v * 3 + c] * 0.5 + (sum / (to - from)) * 0.5;
      }
    }
    moved = next;
  }
  // The bones: every bone any skin mesh is bound to (its own, and the springs' added to the torso and the legs),
  // once each, with the inverse it is bound by; and each skin point's weights on them.
  const bones = [];
  const inverses = [];
  const numberOf = new Map();
  const joint = new Uint16Array(skin.total * 4);
  const weight = new Float32Array(skin.total * 4);
  skin.meshes.forEach((mesh, m) => {
    const drawn = made.get(mesh);
    const own = drawn.skeleton.bones.map((bone, i) => {
      if (!numberOf.has(bone)) {
        numberOf.set(bone, bones.length);
        bones.push(bone);
        inverses.push(drawn.skeleton.boneInverses[i].clone());
      }
      return numberOf.get(bone);
    });
    const { skinIndex, skinWeight } = drawn.geometry.attributes;
    for (let i = 0; i < skinIndex.array.length; i++) {
      joint[skin.starts[m] * 4 + i] = own[skinIndex.array[i]];
      weight[skin.starts[m] * 4 + i] = skinWeight.array[i];
    }
  });
  // The skin to keep garments off, as shaped: what's drawn of it, and what isn't. Cloth may sink a little under
  // the skin it hides (SINK: the moves it takes are evened out, so on a much fuller build it falls a little
  // short); no more, so a breast the sliders make much fuller still fills its bra.
  // (Every point of the drawn skin, not one a few millimetres wide: kept off fewer, cloth sank between them to a
  // fraction of a millimetre over the skin, and the two flickered through each other.)
  const skinOfCovered = (hidden) =>
    skinCloud(
      skin.meshes.map((mesh) => ({
        ...shaped.get(mesh),
        keep: (_x, _y, _z, v) => Boolean(covered.get(mesh)?.[v]) === hidden,
      })),
      hidden ? undefined : 0,
    );
  const skinCloudNow = skinOfCovered(false);
  const hiddenCloud = skinOfCovered(true);
  let allSkin = null; // (all of the skin, made when a garment hugs it)
  const under = []; // the clouds of the garments already worn, for the next to keep off
  const meshes = [];
  // (What's worn on the hips and legs, inner to outer, each { meshes, layer }: kept out of the legs and each other in
  // the preview, live-drape.js liveCloth.)
  const lower = [];
  const placed = []; // (each garment as worn, inner to outer: { garment, kit, position, drawn (its meshes) })
  const owned = [];
  const springs = [];
  const dressed = [];
  const heels = []; // (shoes on a heel: the foot posed on it and the heel modelled once the figure stands, heels.js)
  const names = bones.map((bone) => bone.name);
  const heightOf = (name) => rig.get(name)?.getWorldPosition(new Vector3()).y;
  const [hip, knee] = [heightOf("thigh_l"), heightOf("calf_l")];
  const centre = rig.get("pelvis")?.getWorldPosition(new Vector3());
  for (const garment of garments) {
    const { kit } = garment;
    // (Its fit: skin-tight, relaxed or baggy, each point moved as the family was made to fit so in Blender
    // (make_realistic.py tight_moves, settled_moves); fitted, as it's made. Carried over the skin after, it fits
    // so on any build.)
    const position = kit.position.slice();
    const fit = kit.fits[garment.fit];
    if (fit) for (let i = 0; i < position.length; i++) position[i] += fit[i];
    carry(position, kit.tied, moved, 1);
    // (Its hugging bands drawn onto the skin, drawn or hidden, where the garment was made to bridge a hollow.)
    if (kit.hug.some((share) => share > 0)) {
      allSkin ??= skinCloud(skin.meshes.map((mesh) => ({ ...shaped.get(mesh), keep: () => true })));
      // (Outerwear's bands hug the skin only where nothing worn under it is near: drawn onto the skin, a sweatshirt's
      // ribbed hem went in under a top's hem standing off the belly, further in than anything pushes it back out from.
      // Over a top it hangs as made; at a bare wrist its cuff still draws in.)
      const shares =
        garment.slot === "outer" && under.length
          ? kit.hug.map((share, p) =>
              share > 0 && under.some((cloud) => keepClear(position.slice(p * 3, p * 3 + 3), cloud, 1, UNDER_REACH))
                ? 0
                : share,
            )
          : kit.hug;
      if (allSkin) hugSkin(position, allSkin, LAYER_CLEAR[garment.layer], shares);
    }
    // (Any skin under the garment counts here: there's no hole in what's hidden for a point to be misjudged by. The
    // push evened over the cloth round it, as for a garment under it below: a nipple or the navel's rim pushed
    // the cloth out over it point by point, a small bump that showed through.)
    if (hiddenCloud) {
      const before = position.slice();
      keepClear(position, hiddenCloud, LAYER_CLEAR[garment.layer] - SINK);
      evenPush(kit, before, position);
    }
    if (skinCloudNow) keepClear(position, skinCloudNow, LAYER_CLEAR[garment.layer], CLEAR_REACH);
    // (Pushed out over what's under it, the push evened over the cloth round it, as cloth drapes over a band, by as
    // much as its fit lets it (FIT_EVEN; a hanging garment drapes, as a relaxed one), and then out once more where
    // that left a point under: pushed point by point, a hem over a waistband zigzagged.)
    if (under.length) {
      // (Not if what's under it is set not to show through it: then it drapes over it as a relaxed one does.)
      const snug = garment.underShows > 0 && !garment.hangs && FIT_EVEN[garment.fit] < PUSH_EVEN;
      const over = snug ? OVER_SNUG : OVER_CLOTH;
      const before = position.slice();
      for (const cloud of under) keepClear(position, cloud, over, UNDER_REACH);
      evenPush(kit, before, position, snug ? FIT_EVEN[garment.fit] : Math.max(PUSH_EVEN, FIT_EVEN[garment.fit] ?? 0));
      for (const cloud of under) keepClear(position, cloud, over, UNDER_REACH);
    }
    // (What's sewn on lifted onto the cloth's outside, over as many layers as are under it, and a pocket's edge off
    // its facing: realistic-cut.js sewOn.)
    const layerOf = (layers) =>
      Math.min(THICK_MOST, garment.fabric[7] * garment.thickness * (1 + (layers - 1) * garment.hemThickness));
    for (let p = 0; p < kit.count; p++) {
      const q = kit.same[p];
      const lift = (kit.raise[q] > 0 ? layerOf(kit.raise[q]) + RAISE_OVER : 0) + kit.lip[q] * POCKET_LIP + kit.puff[q];
      if (!lift) continue;
      const n = Math.hypot(kit.normal[q * 3], kit.normal[q * 3 + 1], kit.normal[q * 3 + 2]) || 1;
      for (let c = 0; c < 3; c++) position[p * 3 + c] += (kit.normal[q * 3 + c] / n) * lift;
    }
    // (A seam's two copies of a point where they're one: its cloth and trim stay sewn together.)
    for (let p = 0; p < kit.count; p++)
      if (kit.same[p] !== p) for (let c = 0; c < 3; c++) position[p * 3 + c] = position[kit.same[p] * 3 + c];
    // Its thickness: the cloth's inside lies where it was put, and its outside stands out from it by the fabric's
    // thickness as chosen, more in a hem as many layers as its finish has (kit.layers). A rim joins the two along its
    // openings (rimmed), so an edge shows the cloth's thickness and doesn't stand off the skin. (And just past a
    // gathered band the cloth puffs out over it, kit.blouse: away from the edge, so no rim shows it.)
    const inside = position.slice();
    for (let p = 0; p < kit.count; p++) {
      const q = kit.same[p];
      const thick =
        Math.min(THICK_MOST, garment.fabric[7] * garment.thickness * (1 + (kit.layers[q] - 1) * garment.hemThickness)) +
        kit.blouse[q];
      const [nx, ny, nz] = [kit.normal[q * 3], kit.normal[q * 3 + 1], kit.normal[q * 3 + 2]];
      const n = Math.hypot(nx, ny, nz) || 1;
      position[p * 3] += (nx / n) * thick;
      position[p * 3 + 1] += (ny / n) * thick;
      position[p * 3 + 2] += (nz / n) * thick;
    }
    // (Its metal, set on the cloth as worn: kept clear of by what's worn over it, as the cloth is.)
    const metal = kit.anchors.length ? metalOf(kit.anchors, position, kit.normal, garment.variant?.metal) : null;
    // (And a top's knot, set on it the same way.)
    const knot = kit.anchors.length ? knotOf(kit.anchors, position, kit.normal) : null;
    // (What's worn over it is kept off its outside, and off its gripping bands a little more: GRIP_SHOWS.)
    const gripped = position.slice();
    for (let p = 0; p < kit.count; p++) {
      // (The band itself: a hug eases off over HUG_EASE past it, and a line shows only where the band is.)
      const grip = kit.hug[kit.same[p]] ** 8 * GRIP_SHOWS;
      if (!grip) continue;
      const q = kit.same[p];
      const n = Math.hypot(kit.normal[q * 3], kit.normal[q * 3 + 1], kit.normal[q * 3 + 2]) || 1;
      for (let c = 0; c < 3; c++) gripped[p * 3 + c] += (kit.normal[q * 3 + c] / n) * grip;
    }
    const cloud = skinCloud(
      [
        { position: gripped, normal: kit.normal, keep: () => true },
        // (Not a top's knot: its ends hang over what's worn below, and kept clear of, a waistband was pushed out
        // in notches.)
        ...(metal
          ? [
              {
                position: metal.geometry.attributes.position.array,
                normal: metal.geometry.attributes.normal.array,
                keep: () => true,
              },
            ]
          : []),
      ],
      0,
    );
    if (cloud) under.push(cloud);
    let { skinIndex, skinWeight } = weightsOf(kit, joint, weight, bones);
    // A skirt's cloth under the waist on chains from the hips, weighted to them by how far under the waist it
    // hangs and where round the hips it is (hair.js hangPlan); the chains' bones placed in it as it rests here.
    // (Cloth that moves mostly with the buttocks' springs is on the body, as much as the hips' and legs' is.)
    const plan =
      garment.hangs && skirt?.on && centre && hip !== undefined && knee !== undefined
        ? hangPlan(
            {
              attributes: {
                position: { array: position },
                skinIndex: { array: skinIndex },
                skinWeight: { array: skinWeight },
              },
            },
            names,
            {
              ...CLOTH,
              body: new Set([...CLOTH.body, "glute_l", "glute_r"]),
              line: hip + HANG_FROM * (hip - knee),
              centre,
              from: "pelvis",
              name: `cloth_${garment.name}`,
              title: garment.label,
            },
          )
        : null;
    const chains = plan ? rigChains(plan, { joints: names }, position, rig) : null;
    if (chains) {
      const own = { skinIndex, skinWeight };
      let share;
      ({ skinIndex, skinWeight, share } = swingWeights(kit, own, plan));
      // (Each chain swings towards where the body would carry its cloth, not straight down from the hips: seated, a
      // skirt lies along the thighs and is stretched over the buttocks in a crouch. Cloth that hangs free is carried
      // by both legs alike, so as one thigh goes forward and the other back it hangs from the hips; only cloth that
      // lies on a leg is carried by that leg: followOf.)
      chains.springs.forEach((spring, c) =>
        springs.push({
          ...spring,
          joint: jointAt(CLOTH_JOINT, skirt.amount),
          meets: "cloth",
          ring: chains,
          follows: plan.chains[c].bands
            .slice(1)
            .map((band, k) => followOf(band, own, share, bones, inverses, spring.bones[k + 1])),
        }),
      );
    } else dressed.push({ position, skinIndex, skinWeight, joints: names });
    const skeleton = chains
      ? [
          [...bones, ...chains.bones],
          [...inverses, ...chains.inverses],
        ]
      : [bones, inverses];
    const maps = fabricMaps(garment.fabric);
    // (A finish of a fabric of its own, a lace trim: the trim drawn in that fabric, cut out where it's open, its
    // scallops cut from the detail picture's alpha.)
    const trimFabricName = Object.values(garment.variant?.finish ?? {})
      .map((finish) => REALISTIC_GARMENTS.finishes[finish]?.fabric)
      .find(Boolean);
    const trimFabric = trimFabricName ? REALISTIC_FABRICS.find(([kind]) => kind === trimFabricName) : null;
    const trimMaps = trimFabric ? fabricMaps(trimFabric) : maps;
    // (Not underwear: it lies on the skin, weighted as the skin is, and where it's under shorts it isn't drawn.)
    const lowerPart =
      garment.hangs || garment.slot === "bottom" ? { meshes: [], layer: garment.layer, hangs: garment.hangs } : null;
    if (lowerPart) lower.push(lowerPart);
    const placedNow = { garment, kit, position, drawn: [] };
    placed.push(placedNow);
    for (const [m, mesh] of kit.meshes.entries()) {
      let geometry = new BufferGeometry();
      const count = mesh.geometry.attributes.position.count;
      geometry.setAttribute(
        "position",
        new BufferAttribute(position.slice(mesh.start * 3, (mesh.start + count) * 3), 3),
      );
      for (const name of ["normal", "uv", "uv1", "span"])
        if (mesh.geometry.attributes[name]) geometry.setAttribute(name, mesh.geometry.attributes[name]);
      geometry.setAttribute(
        "skinIndex",
        new Uint16BufferAttribute(skinIndex.slice(mesh.start * 4, (mesh.start + count) * 4), 4),
      );
      geometry.setAttribute(
        "skinWeight",
        new BufferAttribute(skinWeight.slice(mesh.start * 4, (mesh.start + count) * 4), 4),
      );
      geometry.setIndex(mesh.geometry.index);
      // Its colours, point by point (a saved file keeps them): the cloth's, fading to its second colour from its
      // top to its bottom where it has one; a band of its trim its edge's own colour, else the cloth's a little darker.
      const colours = new Float32Array(count * 3);
      const [first, second, at] = [
        new Color().setHex(garment.colour, SRGBColorSpace),
        garment.colour2 === null ? null : new Color().setHex(garment.colour2, SRGBColorSpace),
        new Color(),
      ];
      const trims = Object.keys(garment.variant?.edges ?? {}).map((edge) =>
        Number.isInteger(garment.trims[edge]) ? new Color().setHex(garment.trims[edge], SRGBColorSpace) : null,
      );
      const edgeOf = mesh.geometry.attributes.hem?.array;
      for (let p = 0; p < count; p++) {
        const trimColour = mesh.part === "trim" && edgeOf ? trims[edgeOf[p * 3 + 2]] : null;
        if (trimColour) at.copy(trimColour);
        else {
          const up = kit.position[(mesh.start + p) * 3 + 1];
          at.copy(first);
          if (second) at.lerp(second, Math.min(1, Math.max(0, (kit.top - up) / (kit.top - kit.bottom || 1))));
          // (A frayed edge's band is the cloth itself, raw: not darker.)
          if (
            mesh.part === "trim" &&
            !REALISTIC_GARMENTS.finishes[garment.variant?.finishes[edgeOf?.[p * 3 + 2]]]?.frays
          )
            at.multiplyScalar(TRIM_SHADE);
        }
        colours.set([at.r, at.g, at.b], p * 3);
      }
      geometry.setAttribute("color", new BufferAttribute(colours, 3));
      geometry = rimmed(geometry, kit, m, inside);
      // (A sheer fabric lets what's under it show, and a cut-out one (lace, fishnet) has holes, or is see-through
      // as far as its picture is: the skin under either isn't hidden, coveredSkin. A band or binding is the cloth
      // doubled, and solid.)
      const ownTrim = mesh.part === "trim" && trimFabric;
      const [, , , , sheer, cut] = ownTrim ? trimFabric : garment.fabric;
      const solid = mesh.part === "trim" && !ownTrim;
      const material = new MeshStandardMaterial({
        name: `cloth_${garment.name}${mesh.part === "trim" ? "_trim" : ""}`,
        vertexColors: true,
        ...(mesh.part === "trim" ? trimMaps : maps),
        // (glTF texture coordinates, and no tangents on the mesh: the map's up is the other way, as for the skin.)
        normalScale: new Vector2(1, -1),
        roughness: 1,
        metalness: 0,
        side: DoubleSide,
        // (Drawn a hair in front of what's at the same depth: a band lies on the skin by its hem, which stays drawn,
        // and posed, the two flickered through each other in flecks.)
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        // (Cut-out cloth blended as far as its picture is clear, not cut at a threshold: lace and fishnet threads are
        // finer than a pixel from afar, where their picture's smaller copies are all half clear.)
        ...((sheer > 0 || cut) && !solid ? { transparent: true, opacity: 1 - sheer, depthWrite: false } : {}),
        ...(cut && !solid ? { alphaTest: CUT_AWAY } : {}),
      });
      if (geometry.attributes.uv1 && garment.detail) withDetail(material, garment, Boolean(ownTrim), kit.frayed);
      // (A frayed garment's tears and threads, for a saved file to keep: exporter.js frayedPicture. Its detail
      // picture, its thread's colour and the pale its loose threads are drawn in.)
      if (kit.frayed && geometry.attributes.uv1 && garment.detail)
        material.userData.frayed = {
          detail: garment.detail,
          thread: garment.fabric[6] === "gold" ? GOLD : null,
          threadOwn: THREAD_SHADE,
          cut: FRAY_CUT,
          solid: FRAY_SOLID,
          pale: FRAY_PALE,
          colour: FRAY_COLOUR,
        };
      const drawn = new SkinnedMesh(geometry, material);
      drawn.name = `cloth-${garment.name}${mesh.part === "trim" ? "-trim" : ""}`;
      drawn.frustumCulled = false; // (its box is the rest pose's; an animation moves it out of it)
      root.add(drawn);
      // (Each mesh with its own copies of the inverse bind matrices: a VRM save rebinds the skeletons one at a time,
      // so a matrix the cloth and its trim shared would be changed twice and restored wrong.)
      const [boneList, inverseList] = skeleton;
      drawn.bind(
        new Skeleton(
          boneList,
          inverseList.map((inverse) => inverse.clone()),
        ),
        new Matrix4(),
      );
      meshes.push(drawn);
      placedNow.drawn.push(drawn);
      if (lowerPart) lowerPart.meshes.push(drawn);
      owned.push(() => {
        geometry.dispose();
        material.dispose();
      });
    }
    if (garment.variant?.heel) {
      // (In the sole's colour: its band's, else the cloth's a little darker, as a band is.)
      const sole = Number.isInteger(garment.trims.sole)
        ? new Color().setHex(garment.trims.sole, SRGBColorSpace)
        : new Color().setHex(garment.colour, SRGBColorSpace).multiplyScalar(TRIM_SHADE);
      heels.push({ ...garment.variant.heel, name: garment.name, colour: sole, meshes: placedNow.drawn });
    }
    if (metal) {
      const drawn = metalMesh(garment, metal, skinIndex, skinWeight, skeleton);
      placedNow.metal = { mesh: drawn, at: metal.at };
      root.add(drawn);
      meshes.push(drawn);
      owned.push(() => {
        drawn.geometry.dispose();
        drawn.material.dispose();
      });
    }
    if (knot) {
      // (In the cloth's fabric and colour, a little darker in its folds than the cloth: KNOT_SHADE.)
      const { geometry } = knot;
      const uv = geometry.attributes.uv.array;
      for (let i = 0; i < uv.length; i++) uv[i] /= CLOTH_UV_METRES;
      const colour = new Color().setHex(garment.colour, SRGBColorSpace).multiplyScalar(KNOT_SHADE);
      const colours = new Float32Array(knot.at.length * 3);
      for (let i = 0; i < knot.at.length; i++) colours.set([colour.r, colour.g, colour.b], i * 3);
      geometry.setAttribute("color", new BufferAttribute(colours, 3));
      const material = new MeshStandardMaterial({
        name: `cloth_${garment.name}_knot`,
        vertexColors: true,
        ...maps,
        normalScale: new Vector2(1, -1),
        roughness: 1,
        metalness: 0,
        side: DoubleSide,
      });
      const drawn = metalMesh(garment, knot, skinIndex, skinWeight, skeleton, material, "knot");
      placedNow.knot = { mesh: drawn, at: knot.at };
      root.add(drawn);
      meshes.push(drawn);
      owned.push(() => {
        drawn.geometry.dispose();
        drawn.material.dispose();
      });
    }
  }
  hideUnder(placed);
  return { meshes, lower, springs, dressed, heels, dispose: () => owned.forEach((letGo) => letGo()) };
}

/**
 * A garment's metal (realistic-metal.js metalOf's), drawn: weighted as the point of the cloth each piece sits on
 * (`skinIndex`, `skinWeight`: the garment's), bound to the garment's bones (`skeleton`: [bones, inverses]). Or, with
 * its own `material` and `part` name, another piece set on the cloth so (a top's knot, knotOf's).
 */
function metalMesh(garment, metal, skinIndex, skinWeight, skeleton, own = null, part = "metal") {
  const { geometry, at } = metal;
  const joints = new Uint16Array(at.length * 4);
  const weights = new Float32Array(at.length * 4);
  at.forEach((p, i) => {
    joints.set(skinIndex.subarray(p * 4, p * 4 + 4), i * 4);
    weights.set(skinWeight.subarray(p * 4, p * 4 + 4), i * 4);
  });
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(joints, 4));
  geometry.setAttribute("skinWeight", new BufferAttribute(weights, 4));
  const material =
    own ??
    new MeshStandardMaterial({
      name: `cloth_${garment.name}_metal`,
      vertexColors: true,
      roughness: METAL_ROUGH,
      metalness: METAL_SHINE,
      side: DoubleSide,
    });
  const drawn = new SkinnedMesh(geometry, material);
  drawn.name = `cloth-${garment.name}-${part}`;
  drawn.frustumCulled = false;
  const [bones, inverses] = skeleton;
  drawn.bind(
    new Skeleton(
      bones,
      inverses.map((inverse) => inverse.clone()),
    ),
    new Matrix4(),
  );
  return drawn;
}

/**
 * A garment's mesh (`geometry`, the kit's `m`th, its points where the garment's outside is) with a rim along its
 * openings (kit.rims), from its outside round to its inside (`inside`: each of the kit's points where the cloth's
 * inside is). Where the edge is turned under or bound (kit.rolled) the rim is a half round, the fold of the cloth
 * standing out past the edge as far as half its thickness; else (bonded, lace) it's flat across. Each point on an
 * opening is there ROLL_STEPS + 1 times more, from the outside round to the inside, facing out of the fold, and
 * the triangles between them; their other attributes are those of the point they're on, their picture running on
 * from the cloth's by as far as they are round the fold.
 */
function rimmed(geometry, kit, m, inside) {
  const start = kit.meshes[m].start;
  const count = geometry.attributes.position.count;
  const own = []; // (this mesh's rims: [a, b, o] its points)
  for (let r = 0; r < kit.rims.length; r += 4) if (kit.rims[r] === m) own.push(kit.rims.slice(r + 1, r + 4));
  if (!own.length) return geometry;
  const position = geometry.attributes.position.array;
  const normal = geometry.attributes.normal.array;
  // (Each point on an opening once, with the way across the edge out of the cloth, summed over its edges; and the
  // way into the cloth in its picture.)
  const across = new Map();
  const inward = new Map();
  const uv = geometry.attributes.uv?.array;
  for (const [a, b, o] of own) {
    if (uv)
      for (const p of [a, b]) {
        const into = [0, 1].map((c) => uv[o * 2 + c] - (uv[a * 2 + c] + uv[b * 2 + c]) / 2);
        const length = Math.hypot(...into) || 1;
        if (!inward.has(p)) inward.set(p, [0, 0]);
        for (const c of [0, 1]) inward.get(p)[c] += into[c] / length;
      }
    const [pa, pb, po] = [a, b, o].map((p) => [0, 1, 2].map((c) => position[p * 3 + c]));
    const along = [0, 1, 2].map((c) => pb[c] - pa[c]);
    const toward = [0, 1, 2].map((c) => po[c] - (pa[c] + pb[c]) / 2);
    const dot =
      along.reduce((sum, value, c) => sum + value * toward[c], 0) / (along.reduce((sum, v) => sum + v * v, 0) || 1);
    const out = [0, 1, 2].map((c) => -(toward[c] - along[c] * dot));
    for (const p of [a, b]) {
      if (!across.has(p)) across.set(p, [0, 0, 0]);
      const sum = across.get(p);
      for (let c = 0; c < 3; c++) sum[c] += out[c];
    }
  }
  const unit = (vector) => {
    const length = Math.hypot(...vector);
    return length ? vector.map((value) => value / length) : null;
  };
  // (Each copy of each point round its fold: where it is, which way it faces, how far round it is.)
  const points = [...across.keys()];
  const copies = ROLL_STEPS + 1;
  const round = points.map((p) => {
    const outside = [0, 1, 2].map((c) => position[p * 3 + c]);
    const within = [0, 1, 2].map((c) => inside[(start + p) * 3 + c]);
    const thick = Math.hypot(...outside.map((value, c) => value - within[c]));
    const up = unit(outside.map((value, c) => value - within[c])) ??
      unit([0, 1, 2].map((c) => normal[p * 3 + c])) ?? [0, 1, 0];
    const out = unit(across.get(p)) ?? [0, 0, 0];
    const rolled = kit.rolled[start + p];
    return Array.from({ length: copies }, (_, k) => {
      const angle = (Math.PI * k) / ROLL_STEPS;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      return {
        at: [0, 1, 2].map(
          (c) => (outside[c] + within[c]) / 2 + up[c] * (thick / 2) * cos + out[c] * (thick / 2) * sin * rolled,
        ),
        facing: rolled ? (unit([0, 1, 2].map((c) => up[c] * cos + out[c] * sin)) ?? out) : out,
        far: rolled ? (Math.PI * thick * k) / (2 * ROLL_STEPS) : (thick * k) / ROLL_STEPS,
      };
    });
  });
  const firstOf = new Map(points.map((p, i) => [p, count + i * copies]));
  const total = count + points.length * copies;
  const result = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const size = attribute.itemSize;
    const array = new attribute.array.constructor(total * size);
    array.set(attribute.array);
    points.forEach((p, i) =>
      round[i].forEach(({ at, facing, far }, k) => {
        const to = (count + i * copies + k) * size;
        for (let c = 0; c < size; c++) array[to + c] = attribute.array[p * size + c];
        if (name === "position") array.set(at, to);
        if (name === "normal") array.set(facing, to);
        if (name === "uv") {
          const into = unit(inward.get(p)) ?? [0, 0];
          for (const c of [0, 1]) array[to + c] += into[c] * (far / CLOTH_UV_METRES);
        }
      }),
    );
    result.setAttribute(name, new BufferAttribute(array, size, attribute.normalized));
  }
  const index = Array.from(geometry.index.array);
  for (const [a, b] of own)
    for (let k = 0; k < ROLL_STEPS; k++) {
      const [ak, bk] = [firstOf.get(a) + k, firstOf.get(b) + k];
      index.push(ak, bk, bk + 1, ak, bk + 1, ak + 1);
    }
  result.setIndex(total > 65535 ? new Uint32BufferAttribute(index, 1) : new Uint16BufferAttribute(index, 1));
  // (Which point on the opening each of the rim's points is on, in order after the mesh's own: hideUnder.)
  result.userData.rimOf = Int32Array.from(points.flatMap((p) => Array(copies).fill(p)));
  geometry.dispose();
  return result;
}

/**
 * How far each point of a garment (`kit`) was pushed, from `before` to `position`, evened out with the cloth round
 * it `passes` times (PUSH_EVEN), in place: a push at one point is shared out over its neighbours, so cloth over a
 * band rises to it and falls from it smoothly.
 */
function evenPush(kit, before, position, passes = PUSH_EVEN) {
  let push = Float32Array.from(position, (value, i) => value - before[i]);
  for (let pass = 0; pass < passes; pass++) {
    const next = push.slice();
    for (let p = 0; p < kit.count; p++) {
      const around = kit.near[p];
      if (kit.same[p] !== p || !around.length) continue;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (const q of around) sum += push[q * 3 + c];
        next[p * 3 + c] = push[p * 3 + c] * 0.5 + (sum / around.length) * 0.5;
      }
    }
    push = next;
  }
  for (let p = 0; p < kit.count; p++) {
    const from = kit.same[p];
    for (let c = 0; c < 3; c++) position[p * 3 + c] = before[p * 3 + c] + push[from * 3 + c];
  }
}

/**
 * Where the body would carry a chain's joint (springs.js `follows`): the joint `tip` as it rests, and the bones
 * that would carry it, each with its inverse bind matrix and its share: the weights the cloth round it (`band`)
 * has of its own (`own`, weightsOf's, on `bones`), added up. What a point has on a leg's bone (a thigh, a calf)
 * stays on that leg as much as the point lies on the skin (1 less its `share` on the chains, swingWeights') and is
 * otherwise shared by both legs alike: a pencil skirt is carried by the legs it is stretched over, and cloth that
 * hangs free by the two together and the hips, so as one thigh goes forward and the other back it hangs and
 * swings. (Carried by the leg it hangs over, each side of a loose skirt went with its own leg, as if fixed to it,
 * and the hem split in two between them.) Null for a band with no cloth in it.
 */
function followOf(band, own, share, bones, inverses, tip) {
  if (!band.length || !tip) return null;
  const sum = new Map();
  const numbered = new Map(bones.map((bone, b) => [bone.name, b]));
  const add = (b, w) => sum.set(b, (sum.get(b) ?? 0) + w);
  for (const p of band)
    for (let c = 0; c < 4; c++) {
      const w = own.skinWeight[p * 4 + c];
      if (!w) continue;
      const b = own.skinIndex[p * 4 + c];
      const side = /_([lr])$/u.exec(bones[b].name);
      const other = side ? numbered.get(`${bones[b].name.slice(0, -1)}${side[1] === "l" ? "r" : "l"}`) : undefined;
      if (other === undefined) add(b, w);
      else {
        add(b, w * (1 - share[p] / 2));
        add(other, (w * share[p]) / 2);
      }
    }
  const top = [...sum].sort((a, b) => b[1] - a[1]);
  const total = top.reduce((all, [, w]) => all + w, 0) || 1;
  return {
    at: tip.getWorldPosition(new Vector3()),
    bones: top.map(([b]) => bones[b]),
    inverses: top.map(([b]) => inverses[b]),
    shares: top.map(([, w]) => w / total),
  };
}

/**
 * A hanging garment's weights: each point's own (`own`, weightsOf's, on the skin's bones) and its chains' (`plan`,
 * hair.js hangPlan's, which name the chains' bones after the skin's) blended by how far it stands off the skin
 * (FOLLOWS to SWINGS), that share evened out over the cloth round it so the cloth goes over smoothly. At most four
 * bones a point. Gives { skinIndex, skinWeight, share (each point's share on the chains) }.
 */
function swingWeights(kit, own, plan) {
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  let share = Float32Array.from(kit.off, (off) => ease((off - FOLLOWS) / (SWINGS - FOLLOWS)));
  for (let pass = 0; pass < SWING_EVEN; pass++) {
    const next = share.slice();
    for (let p = 0; p < kit.count; p++) {
      const around = kit.near[p];
      if (kit.same[p] !== p || !around.length) continue;
      let sum = 0;
      for (const q of around) sum += share[q];
      next[p] = share[p] * 0.5 + (sum / around.length) * 0.5;
    }
    share = next;
  }
  const [index, weight] = [plan.skinIndex.array, plan.skinWeight.array];
  const skinIndex = new Uint16Array(kit.count * 4);
  const skinWeight = new Float32Array(kit.count * 4);
  const mix = new Map();
  for (let p = 0; p < kit.count; p++) {
    const s = share[kit.same[p]];
    mix.clear();
    for (let c = 0; c < 4; c++) {
      const [a, b] = [own.skinIndex[p * 4 + c], index[p * 4 + c]];
      mix.set(a, (mix.get(a) ?? 0) + own.skinWeight[p * 4 + c] * (1 - s));
      mix.set(b, (mix.get(b) ?? 0) + weight[p * 4 + c] * s);
    }
    const top = [...mix].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const total = top.reduce((sum, [, w]) => sum + w, 0) || 1;
    top.forEach(([bone, w], c) => {
      skinIndex[p * 4 + c] = bone;
      skinWeight[p * 4 + c] = w / total;
    });
  }
  return { skinIndex, skinWeight, share: Float32Array.from(kit.same, (q) => share[q]) };
}

/**
 * A garment's weights on the bones (`joint`, `weight`: every skin point's, on `bones`): each point takes the
 * weights of the skin it is tied to, as it shares it, evened out with the cloth round it (EVEN_WEIGHTS); a point
 * hanging loose (LOOSE off the skin: a skirt's hem, a sleeve) then shares its weights with the cloth round it,
 * SPREAD times over, so a skirt hangs from both legs at once and doesn't tear between them. What a point then has
 * on both legs goes partly to the hips (SIDES, BETWEEN). At most four bones a point, as glTF holds. Gives
 * { skinIndex, skinWeight }, four each for every point.
 */
function weightsOf(kit, joint, weight, bones) {
  const [points, count] = [kit.count, bones.length];
  const dense = new Float32Array(points * count);
  for (let p = 0; p < points; p++)
    for (let k = 0; k < CARRY_NEAREST; k++) {
      const v = kit.tied.ids[p * CARRY_NEAREST + k];
      const share = kit.tied.shares[p * CARRY_NEAREST + k];
      for (let j = 0; j < 4; j++) dense[p * count + joint[v * 4 + j]] += weight[v * 4 + j] * share;
    }
  const all = [];
  const loose = [];
  for (let p = 0; p < points; p++)
    if (kit.same[p] === p) {
      all.push(p);
      if (kit.off[p] > LOOSE) loose.push(p);
    }
  const next = new Float32Array(count);
  const even = (which, passes) => {
    for (let pass = 0; pass < passes; pass++)
      for (const p of which) {
        const around = kit.near[p];
        if (!around.length) continue;
        next.fill(0);
        for (const q of around) for (let b = 0; b < count; b++) next[b] += dense[q * count + b];
        for (let b = 0; b < count; b++)
          dense[p * count + b] = dense[p * count + b] * 0.5 + (next[b] / around.length) * 0.5;
      }
  };
  even(all, EVEN_WEIGHTS);
  even(loose, SPREAD);
  const numbered = new Map(bones.map((bone, b) => [bone.name, b]));
  for (const [left, right, between] of SIDES) {
    const [l, r, m] = [left, right, between].map((name) => numbered.get(name));
    if (l === undefined || r === undefined || m === undefined) continue;
    for (const p of all) {
      const both = Math.min(dense[p * count + l], dense[p * count + r]) * BETWEEN;
      dense[p * count + l] -= both;
      dense[p * count + r] -= both;
      dense[p * count + m] += both * 2;
    }
  }
  const skinIndex = new Uint16Array(points * 4);
  const skinWeight = new Float32Array(points * 4);
  const best = new Int32Array(4);
  for (let p = 0; p < points; p++) {
    const from = kit.same[p] * count; // (a point at a seam weighs as the one it's welded to)
    best.fill(-1);
    for (let b = 0; b < count; b++) {
      const value = dense[from + b];
      if (value <= 0) continue;
      for (let k = 0; k < 4; k++)
        if (best[k] < 0 || value > dense[from + best[k]]) {
          for (let j = 3; j > k; j--) best[j] = best[j - 1];
          best[k] = b;
          break;
        }
    }
    let total = 0;
    for (let k = 0; k < 4; k++) if (best[k] >= 0) total += dense[from + best[k]];
    for (let k = 0; k < 4; k++) {
      skinIndex[p * 4 + k] = Math.max(0, best[k]);
      skinWeight[p * 4 + k] = best[k] >= 0 && total > 0 ? dense[from + best[k]] / total : 0;
    }
    if (total <= 0) skinWeight[p * 4] = 1;
  }
  return { skinIndex, skinWeight };
}
