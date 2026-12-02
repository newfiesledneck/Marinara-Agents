// The Realistic body, the maker's one body, built from the Vitruvian character (assets/scripts/make_realistic.py;
// CC0). Its files in the kit are realistic-*: its shape sliders, skin, eyes and strand hair, and its clothes
// (realistic-clothes.js). avatar.js createAvatar hands every look here.
//
// What it gives back is the same figure the rest of the maker works with (figure.js standFigure): the stage
// poses and animates it, face.js moves its face by the same key names, and the exporter saves it.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  Matrix4,
  MeshStandardMaterial,
  RGBAFormat,
  Skeleton,
  SkinnedMesh,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import { CARRY_NEAREST, carry, nearestOf } from "./carry.js";
import { drape, skinCloud, strandOrder } from "./drape.js";
import { liveCloth, liveDrape } from "./live-drape.js";
import { applyLook } from "./look.js";
import { FACE_MOVES } from "./face.js";
import { gripHands, holdInFist, standFigure } from "./figure.js";
import { wearHeels } from "./heels.js";
import { geometryOf, load, rigOf, texture, urlOf, view } from "./kitfiles.js";
import {
  EYE_COLOURS,
  EYE_PICTURES,
  HAIR_COLOURS,
  NEUTRAL_LOOK,
  REALISTIC,
  REALISTIC_BEARDS,
  REALISTIC_BROWS_USUAL,
  REALISTIC_FLUSH_USUAL,
  REALISTIC_HAIR,
  REALISTIC_SHAPES,
  SHAPE_RANGE,
  SKIN_TINT_USUAL,
  TINT,
} from "./looks.js";
import { physicsOf } from "./physics.js";
import { coveredSkin, garmentsOf, LAYER_CLEAR, uncovered, wear } from "./realistic-clothes.js";
import { hairLine, softParts } from "./realistic-physics.js";
import { bandsOf, cutHair, dyedUvs, dyeOf, dyePicture, lengthOf, scalpColourOf, strandsOf } from "./realistic-hair.js";
import { partsFor } from "./realistic-parts.js";
import { accessoriesFor, pressHair } from "./realistic-accessories.js";
import { hidesHair, loadPacks } from "./packs.js";

const BODY_FILE = "realistic-body.pack.png";
const hairFile = (style) => `realistic-hair-${style}.pack.png`;
const browsFile = (style) => `realistic-brows-${String(style).padStart(2, "0")}.pack.png`;
const beardFile = (style) => `realistic-beard-${style}.pack.png`;
/** How smooth each part is (0 a mirror, 1 chalk) where no picture says, and whether both its sides are drawn. */
const ROUGHNESS = {
  mouth: 0.35,
  iris: 0.7, // (matt: its middle is the pupil, which a shine would turn grey; the glint is the clear front's)
  eye_white: 0.25,
  cornea: 0.03,
  brows: 0.6,
  lashes: 0.5,
  hair: 0.55,
  beard: 0.6,
};
// The irises' picture (realistic-eyes.webp, scripts/build-3d-avatar-maker-kit.mjs): EYES_ACROSS tiles each way,
// the eye pictures' in looks.js EYE_PICTURES' order and then the model's own in grey, each with the iris's
// middle in its tile's middle and its edge IRIS_FIT of the tile's width out (make_realistic.py IRIS_FIT).
const EYES_ACROSS = 5;
const IRIS_FIT = 0.47;
const TINT_BRIGHT = 1.5; // (the grey iris is mid grey: a colour is laid on it this much brighter)
const LASH_SHADE = 0.3; // how bright the lashes are, of the brows' colour
const SCALP_SHADE = 0.62; // how bright the scalp is painted under the hair, of the hair's own colour
/**
 * Makeup and nail colour laid on the skin as a tint: [how strong at full, how much of that is the colour
 * itself]. The rest keeps the skin's own light and dark under the colour, so lips keep their creases.
 */
const MAKEUP_KINDS = new Set(["blush", "eyeshadow", "lips"]); // (the tints makeup's strengths can take past 1)
const TINTS = {
  lips: [0.92, 0.55],
  eyeshadow: [0.85, 0.5],
  blush: [0.6, 0.2],
  nails: [0.96, 0.8],
  flush: [0.85, 0.3],
  warmth: [0.5, 0],
  freckles: [0.9, 0.55],
  skin: [1, 0.55], // (a fantasy skin's colour: its hue over the skin's light and dark, and half of the colour itself, for its depth)
};
/**
 * The skin's own colour, laid on as the other paints are (`realFlush`, `realFreckles`): the blood under it
 * (cheeks, nose, ears, chin and lips), and freckles over the nose and cheeks, each a colour over a dark and a
 * light skin, blended by the tone. With the flush, all the skin is a little warmer (WARMTH_COLOURS, its colour
 * only, not its light and dark): the kit's skin pictures are greyer than living skin. Each is in the skin's
 * picture, so a saved file has it too.
 */
const WARMTH_COLOURS = [0xe0987c, 0x6e3a28];
const FLUSH_COLOURS = [0xd8685e, 0x7a3a30];
const LIP_FLUSH_COLOURS = [0xc85a66, 0x6a3236]; // (the lips: rose, rather than the cheeks' red)
const FLUSH_DARK = 0.55; // how much less the flush shows on the dark skin than on the light (it shows less through more melanin)
const FRECKLE_COLOURS = [0x9a5232, 0x3a1a10];
const LINER_STRENGTH = 0.9;
/** Stubble (looks.js STUBBLE): [the kit's picture of where, how strong at full density]. */
const STUBBLE_PAINT = {
  light: ["stubble", 0.2],
  heavy: ["stubble", 0.42],
  moustache: ["moustache", 0.45],
  goatee: ["goatee", 0.45],
  short: ["stubble", 0.72],
};
const STUBBLE_SHADE = 0.7; // how bright stubble is, of the hair's colour: short hairs and their shadow
const CORNEA_SOLID = 0.3; // how much of the clear front of the eye's glint is kept (it's drawn see-through)
/**
 * How rough the skin is, of what its picture says: a little less, so the forehead, nose and cheekbones catch a
 * soft shine. (The skin's material is a plain standard one, as a saved file has it: what the maker shows is what
 * another app shows under the same light.)
 */
const SKIN_ROUGHNESS = 0.92;

/** A packed mesh's shape keys as floats: { key: { ids, delta, normal } } (scripts/build-3d-avatar-maker-kit.mjs packMesh). */
function morphsOf(mesh) {
  const out = {};
  for (const [key, packed] of Object.entries(mesh.morphs ?? {})) {
    const ids = Uint32Array.from(view(mesh.count > 65535 ? Uint32Array : Uint16Array, packed.ids));
    const q = packed.q ?? 32767;
    const delta = Float32Array.from(view(Int16Array, packed.delta), (value, i) => (value / q) * packed.d[i % 3]);
    const normal = Float32Array.from(view(Int8Array, packed.normal), (value, i) => (value / 127) * packed.n[i % 3]);
    out[key] = { ids, delta, normal };
  }
  return out;
}

/**
 * The irises' texture coordinates as places in a tile of the irises' picture: the iris's middle at the tile's
 * middle, its edge IRIS_FIT out (x, y each, 0…1).
 */
function discOf(uv) {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let at = 0; at < uv.length; at += 2) {
    left = Math.min(left, uv[at]);
    right = Math.max(right, uv[at]);
    top = Math.min(top, uv[at + 1]);
    bottom = Math.max(bottom, uv[at + 1]);
  }
  const radius = Math.max(right - left, bottom - top) / 2 || 1;
  return Float32Array.from(
    uv,
    (value, at) => 0.5 + ((value - (at % 2 ? (top + bottom) / 2 : (left + right) / 2)) / radius) * IRIS_FIT,
  );
}

/** The irises' texture coordinates for tile `tile` of the irises' picture (made once a tile and kept). */
function irisUvs(mesh, tile) {
  if (!mesh.tiles.has(tile)) {
    const [column, row] = [tile % EYES_ACROSS, Math.floor(tile / EYES_ACROSS)];
    mesh.tiles.set(
      tile,
      new BufferAttribute(
        Float32Array.from(mesh.disc, (value, at) => ((at % 2 ? row : column) + value) / EYES_ACROSS),
        2,
      ),
    );
  }
  return mesh.tiles.get(tile);
}

/** Which tile of the irises' picture the look's eyes are: an eye picture's, or the grey one a colour is laid on. */
const eyeTile = (look) => {
  const at = EYE_PICTURES.findIndex(([picture]) => picture === look.eyePicture);
  return at >= 0 ? at : EYE_PICTURES.length;
};

/**
 * Ties for a mesh of strands (hair, brows, lashes: ribbons whose `u` is their strand's own shade and whose `v`
 * runs from 1 at the root to 0 at the tip, as the kit's files have it): every point tied to the `skin` under
 * its strand's root, so a strand moves whole with the skin it grows from and keeps its shape. A strand's points
 * come one after another: where `u` changes a new strand starts, and its root is the point with the most `v`.
 */
function strandTies(geometry, skin) {
  const position = geometry.attributes.position.array;
  const uv = geometry.attributes.uv.array;
  const count = position.length / 3;
  const strandOf = new Uint32Array(count);
  const roots = [];
  for (let start = 0; start < count;) {
    let end = start;
    let rootAt = start;
    while (end < count && Math.abs(uv[end * 2] - uv[start * 2]) < 1e-4) {
      if (uv[end * 2 + 1] > uv[rootAt * 2 + 1]) rootAt = end;
      strandOf[end] = roots.length / 3;
      end++;
    }
    roots.push(position[rootAt * 3], position[rootAt * 3 + 1], position[rootAt * 3 + 2]);
    start = end;
  }
  const each = nearestOf(Float32Array.from(roots), skin);
  const tied = { ids: new Uint32Array(count * CARRY_NEAREST), shares: new Float32Array(count * CARRY_NEAREST) };
  for (let v = 0; v < count; v++)
    for (let k = 0; k < CARRY_NEAREST; k++) {
      tied.ids[v * CARRY_NEAREST + k] = each.ids[strandOf[v] * CARRY_NEAREST + k];
      tied.shares[v * CARRY_NEAREST + k] = each.shares[strandOf[v] * CARRY_NEAREST + k];
    }
  return tied;
}

/** The face's moves (face.js FACE_MOVES) for a mesh tied to the head's skin: each as the skin under it moves. */
function tiedFaceMoves(body, tied, length) {
  return FACE_MOVES.map((key) => {
    if (!body.head.morphs[key]) return null;
    const moves = new Float32Array(length);
    carry(moves, tied, wholeMove(body.head, key), 1);
    const attribute = new BufferAttribute(moves, 3);
    attribute.name = key;
    return attribute;
  });
}

let kit = null;
/**
 * The body from the kit, read once and shared: each of its meshes with its points as floats, its shape keys,
 * and the face's moves as whole-mesh arrays; the brows tied to the skin of the head they lie on.
 */
async function bodyKit() {
  kit ??= load(BODY_FILE).then((file) => {
    const meshes = file.meshes.map((mesh) => {
      const geometry = geometryOf(mesh);
      return {
        part: mesh.part,
        piece: mesh.piece ?? null,
        alpha: mesh.alpha ?? null,
        geometry,
        position: geometry.attributes.position.array,
        normal: geometry.attributes.normal.array,
        morphs: morphsOf(mesh),
        disc: mesh.part === "iris" ? discOf(geometry.attributes.uv.array) : null,
        tiles: new Map(),
      };
    });
    const head = meshes.find((mesh) => mesh.part === "skin_head");
    addHeadSize(file, meshes);
    for (const mesh of meshes) {
      // (A piece on the face, the lashes, has no keys of its own: each lash moves as the skin under its root does.)
      mesh.tied = mesh.piece && head ? strandTies(mesh.geometry, head.position) : null;
      mesh.faceMoves = FACE_MOVES.map((key) => {
        const moves = new Float32Array(mesh.position.length);
        const own = mesh.morphs[key];
        if (own)
          for (let i = 0; i < own.ids.length; i++)
            for (let c = 0; c < 3; c++) moves[own.ids[i] * 3 + c] = own.delta[i * 3 + c];
        else if (mesh.tied && head.morphs[key]) carry(moves, mesh.tied, wholeMove(head, key), 1);
        else return null;
        const attribute = new BufferAttribute(moves, 3);
        attribute.name = key;
        return attribute;
      });
    }
    return {
      file,
      meshes,
      head,
      sliders: new Map(file.sliders.map(([key, least, most]) => [key, [least, most]])),
    };
  });
  return kit;
}

/**
 * The head's size (looks.js REALISTIC_SHAPES `head_size`), a slider made here rather than in the body's file: every
 * point the head and eyes carry (their joints' weights) moved out from the Head joint, at the skull's base, by
 * HEAD_GROWS of how far it is from it, as much as those joints carry it. So the head, its eyes, mouth and teeth
 * grow together, the neck blends into it, and what's tied to the skin (hair, brows, a beard, clothes) follows as
 * it follows any slider. The eyes' joints move with it (the file's `jointMoves`).
 */
const HEAD_SIZE = "head_size";
const HEAD_GROWS = 0.2; // (of its size, at the key's end: a fifth larger, or smaller the other way)
const HEAD_JOINTS = ["Head", "eye_l", "eye_r"];
function addHeadSize(file, meshes) {
  if (file.sliders.some(([key]) => key === HEAD_SIZE)) return;
  const { root, bones } = rigOf(file);
  root.updateMatrixWorld(true);
  const pivot = bones.get("Head").getWorldPosition(new Vector3()).toArray();
  const joints = new Set(HEAD_JOINTS.map((name) => file.joints.indexOf(name)).filter((i) => i >= 0));
  for (const mesh of meshes) {
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    if (!skinIndex) continue;
    const ids = [];
    const delta = [];
    for (let v = 0; v < skinIndex.count; v++) {
      let carried = 0;
      for (let k = 0; k < skinIndex.itemSize; k++)
        if (joints.has(skinIndex.getComponent(v, k))) carried += skinWeight.getComponent(v, k);
      if (carried < 1e-4) continue;
      ids.push(v);
      for (let c = 0; c < 3; c++) delta.push((mesh.position[v * 3 + c] - pivot[c]) * HEAD_GROWS * carried);
    }
    if (ids.length)
      mesh.morphs[HEAD_SIZE] = {
        ids: Uint32Array.from(ids),
        delta: Float32Array.from(delta),
        normal: new Float32Array(delta.length),
      };
  }
  file.jointMoves ??= {};
  file.jointMoves[HEAD_SIZE] = Object.fromEntries(
    ["eye_l", "eye_r"].map((name) => [
      name,
      bones
        .get(name)
        .getWorldPosition(new Vector3())
        .toArray()
        .map((value, c) => (value - pivot[c]) * HEAD_GROWS),
    ]),
  );
  file.sliders.push([HEAD_SIZE, -1, 1]);
  file.keys?.push(HEAD_SIZE);
}

/**
 * A pair of tusks' face moves (FACE_MOVES, as a mesh's morph attributes): each tusk moved whole as the lower lip
 * beside its root is, so it rises from the lip as the mouth opens, smiles or pouts. The lip there is the skin
 * nearest the root that the mouth's opening (`aa`) moves down by LIP_DROPS at least (not the upper lip, which
 * meets it there), LIP_TIES points of it, shared as carry.js shares them. `side`: which root each point goes with.
 */
const LIP_DROPS = 0.002;
const LIP_TIES = 4;
function tuskMoves(head, roots, side) {
  const open = wholeMove(head, "aa");
  const lip = [];
  for (let v = 0; v < open.length / 3; v++) if (open[v * 3 + 1] < -LIP_DROPS) lip.push(v);
  if (!lip.length) return [];
  const ties = roots.map((root) => {
    const near = lip
      .map((v) => [v, Math.hypot(...[0, 1, 2].map((c) => head.position[v * 3 + c] - root[c]))])
      .sort((a, b) => a[1] - b[1])
      .slice(0, LIP_TIES);
    const total = near.reduce((sum, [, d]) => sum + 1 / (d + 1e-4), 0);
    return near.map(([v, d]) => [v, 1 / (d + 1e-4) / total]);
  });
  return FACE_MOVES.flatMap((key) => {
    if (!head.morphs[key]) return [];
    const whole = wholeMove(head, key);
    const at = ties.map((tie) =>
      [0, 1, 2].map((c) => tie.reduce((sum, [v, share]) => sum + whole[v * 3 + c] * share, 0)),
    );
    const moves = new Float32Array(side.length * 3);
    for (let p = 0; p < side.length; p++) moves.set(at[side[p]], p * 3);
    const attribute = new BufferAttribute(moves, 3);
    attribute.name = key;
    return [attribute];
  });
}

/**
 * All the body's skin together, for an accessory carried by the skin nearest it (realistic-accessories.js
 * accessoriesFor `around`: a hood, a necklace, a bracelet's or anklet's root): { base, shaped, index, weight, joints,
 * faces }, the head's first.
 */
function skinAround(body, shapedSkin) {
  const meshes = [
    body.head,
    ...["skin_torso", "skin_arms", "skin_legs"].map((part) => body.meshes.find((mesh) => mesh.part === part)),
  ];
  const total = meshes.reduce((sum, mesh) => sum + mesh.position.length / 3, 0);
  const out = {
    base: new Float32Array(total * 3),
    shaped: new Float32Array(total * 3),
    index: new Uint16Array(total * 4),
    weight: new Float32Array(total * 4),
    joints: body.file.joints,
    faces: body.head.position.length / 3,
  };
  let at = 0;
  for (const mesh of meshes) {
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    out.base.set(mesh.position, at * 3);
    out.shaped.set(shapedSkin.get(mesh).position, at * 3);
    for (let v = 0; v < skinIndex.count; v++)
      for (let k = 0; k < 4; k++) {
        out.index[(at + v) * 4 + k] = skinIndex.getComponent(v, k);
        out.weight[(at + v) * 4 + k] = skinWeight.getComponent(v, k);
      }
    at += mesh.position.length / 3;
  }
  return out;
}

/**
 * The head's middle, as shaped, that a hat's inside is measured from (realistic-accessories.js hatCeiling): the middle
 * of the head's skin above the eyes, across and front to back, at the eyes' height.
 */
function headMiddle(head, bones) {
  const eyes = bones.get("eye_l").getWorldPosition(new Vector3()).y;
  const low = [Infinity, Infinity];
  const high = [-Infinity, -Infinity];
  for (let v = 0; v < head.length; v += 3) {
    if (head[v + 1] < eyes) continue;
    low[0] = Math.min(low[0], head[v]);
    high[0] = Math.max(high[0], head[v]);
    low[1] = Math.min(low[1], head[v + 2]);
    high[1] = Math.max(high[1], head[v + 2]);
  }
  return [(low[0] + high[0]) / 2, eyes, (low[1] + high[1]) / 2];
}

/** A mesh's key as a move for every one of its vertices (made once a key and kept). */
function wholeMove(mesh, key) {
  mesh.whole ??= {};
  if (!mesh.whole[key]) {
    const moves = new Float32Array(mesh.position.length);
    const own = mesh.morphs[key];
    if (own)
      for (let i = 0; i < own.ids.length; i++)
        for (let c = 0; c < 3; c++) moves[own.ids[i] * 3 + c] = own.delta[i * 3 + c];
    mesh.whole[key] = moves;
  }
  return mesh.whole[key];
}

/** The sliders that open the lids wider (looks.js REALISTIC_SHAPES), and the face's moves that shut them. */
const LID_SLIDERS = ["upper_lids", "lower_lids"];
const BLINKS = ["blink", "blinkLeft", "blinkRight"];
/**
 * The head's blinks for a look whose lids a slider has opened wider: { blink…: every vertex's move }, or null
 * when no such slider is used. A blink brings the upper lid down to where the lower lid is on the body as
 * made, so with a lid opened wider the eye would stop short of shut. Each blink here also takes back what
 * those sliders moved, on the side of the face it shuts.
 */
function lidBlinks(body, weights) {
  const used = LID_SLIDERS.filter((key) => weights[key] && body.head.morphs[key]);
  if (!used.length) return null;
  const out = {};
  for (const key of BLINKS) {
    if (!body.head.morphs[key]) continue;
    const blink = wholeMove(body.head, key);
    const moves = blink.slice();
    // (Which side a one-eyed blink shuts: the side its own moves are on.)
    let side = 0;
    if (key !== "blink")
      for (let at = 0; at < blink.length; at += 3) if (blink[at + 1]) side += Math.sign(body.head.position[at]);
    for (const slider of used) {
      const opened = wholeMove(body.head, slider);
      for (let at = 0; at < moves.length; at += 3) {
        if (side && Math.sign(body.head.position[at]) !== Math.sign(side)) continue;
        for (let c = 0; c < 3; c++) moves[at + c] -= opened[at + c] * weights[slider];
      }
    }
    out[key] = moves;
  }
  return out;
}

/**
 * The look's sliders as { key: weight }, each held within its range (looks.js SHAPE_RANGE: as far as the body's
 * file says its key goes, times how much further a weak one's track runs).
 */
function sliderWeights(body, look) {
  const weights = {};
  for (const [key] of body.sliders) {
    const value = Number(look.realShape?.[key]);
    const [least, most] = SHAPE_RANGE[key] ?? [-1, 1];
    if (Number.isFinite(value) && value !== 0) weights[key] = Math.max(least, Math.min(most, value));
  }
  return weights;
}

/** A mesh's points and normals with the sliders worked in. */
function shaped(body, mesh, weights) {
  const position = mesh.position.slice();
  const normal = mesh.normal.slice();
  let turned = false;
  for (const [key, weight] of Object.entries(weights)) {
    const own = mesh.morphs[key];
    if (own) {
      for (let i = 0; i < own.ids.length; i++) {
        const at = own.ids[i] * 3;
        for (let c = 0; c < 3; c++) {
          position[at + c] += own.delta[i * 3 + c] * weight;
          normal[at + c] += own.normal[i * 3 + c] * weight;
        }
      }
      turned = true;
    } else if (mesh.tied && body.head.morphs[key]) carry(position, mesh.tied, wholeMove(body.head, key), weight);
  }
  if (turned)
    for (let at = 0; at < normal.length; at += 3) {
      const length = Math.hypot(normal[at], normal[at + 1], normal[at + 2]) || 1;
      normal[at] /= length;
      normal[at + 1] /= length;
      normal[at + 2] /= length;
    }
  return { position, normal };
}

/** The skeleton as the file has it, each joint moved as the sliders move it (the file's `jointMoves`). */
function shapedRig(body, weights) {
  const { root, bones } = rigOf(body.file);
  const { names, parents } = body.file.skeleton;
  root.updateMatrixWorld(true);
  const at = names.map((name) => bones.get(name).getWorldPosition(new Vector3()));
  for (const [key, weight] of Object.entries(weights)) {
    for (const [joint, move] of Object.entries(body.file.jointMoves?.[key] ?? {})) {
      const i = names.indexOf(joint);
      if (i >= 0) at[i].add(new Vector3(move[0] * weight, move[1] * weight, move[2] * weight));
    }
  }
  // (Parents first: each bone is put where it now belongs under a parent already in its place.)
  const depth = (i) => (parents[i] < 0 ? 0 : 1 + depth(parents[i]));
  for (const i of names.map((_, n) => n).sort((a, b) => depth(a) - depth(b))) {
    const bone = bones.get(names[i]);
    bone.parent.updateWorldMatrix(true, false);
    bone.position.copy(bone.parent.worldToLocal(at[i].clone()));
  }
  root.updateMatrixWorld(true);
  return { root, bones };
}

/**
 * Where a part's painted underwear isn't (`made-bare-<part><cover>`, coverOf), for a paint that's the skin's own and
 * not the underwear's (a fantasy skin's colour): white where the part's light picture with its underwear is the
 * same as the one without, clear where they differ, softened over BARE_SOFT of a difference.
 */
const BARE_MASK = "made-bare-";
const BARE_SAME = 18; // (the most two pictures' red, green and blue may differ by, summed, and be the same skin)
const BARE_SOFT = 30;
async function bareMask(which) {
  const part = which.split("-")[0];
  const [bare, covered] = await Promise.all([
    pictureOf(`realistic-skin-${part}-light`),
    pictureOf(`realistic-skin-${part}-light${which.slice(part.length)}`),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = covered.width;
  canvas.height = covered.height;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const pixelsOf = (picture) => {
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return pen.getImageData(0, 0, canvas.width, canvas.height);
  };
  const a = pixelsOf(bare).data;
  const mask = pixelsOf(covered);
  const b = mask.data;
  for (let at = 0; at < b.length; at += 4) {
    const differ = Math.abs(a[at] - b[at]) + Math.abs(a[at + 1] - b[at + 1]) + Math.abs(a[at + 2] - b[at + 2]);
    b.set([255, 255, 255, 255 * Math.max(0, Math.min(1, 1 - (differ - BARE_SAME) / BARE_SOFT))], at);
  }
  pen.putImageData(mask, 0, 0);
  return canvas;
}

/** A picture read as numbers, not colours (a normal or roughness map). */
const dataMap = (name) => texture(name, null, true);

const pictures = new Map();
/** A kit picture as something a canvas draws, loaded once (or, for the skin's own colour, drawn here: MADE). */
function pictureOf(name) {
  if (!pictures.has(name) && MADE[name]) pictures.set(name, MADE[name]());
  if (!pictures.has(name) && name.startsWith(BARE_MASK)) pictures.set(name, bareMask(name.slice(BARE_MASK.length)));
  if (!pictures.has(name))
    pictures.set(
      name,
      fetch(urlOf(`${name}.webp`))
        .then((response) =>
          response.ok ? response.blob() : Promise.reject(new Error(`GET ${name}.webp → ${response.status}`)),
        )
        .then((blob) => createImageBitmap(blob)),
    );
  return pictures.get(name);
}

/**
 * What's painted on the skin of `part` for `look`, as its pictures' suffix: underwear unless the look goes
 * bare (`realBare`). Panties and a bra on the female side of the first slider, boxer briefs on the male side;
 * only the torso and the legs have any (assets/scripts/make_realistic.py write_textures).
 */
export function coverOf(part, look) {
  if (look.realBare || (part !== "torso" && part !== "legs")) return "";
  return (Number(look.realShape?.gender) || 0) >= 0 ? "-female" : "-male";
}

const tones = new Map(); // a skin picture (its part and its cover) → { recipe, map, users }: the last one made of it, kept while in use
/**
 * A part of the skin at `tone` (0 the light skin's picture, 1 the dark's, between them a blend of the two),
 * with `cover` painted on it (coverOf), and then `paints` laid over that: [{ mask (a kit picture whose alpha
 * says where), colour ("#rrggbb"), strength (0…1), body }], in order. A paint with a `body` is a tint: the
 * colour over the skin's own light and dark, and then `body` of its strength as the colour itself. Gives
 * { map, letGo }. Where there's no canvas to draw on, the nearer of the two pictures, unpainted.
 */
async function skinMap(part, tone, cover, paints = []) {
  const light = `realistic-skin-${part}-light${cover}`;
  const dark = `realistic-skin-${part}-dark${cover}`;
  const canDraw = typeof document !== "undefined" && typeof createImageBitmap === "function";
  const laid = canDraw ? paints.filter((paint) => paint.strength > 0) : [];
  if (!laid.length) {
    if (tone <= 0.001 || (!canDraw && tone < 0.5)) return { map: texture(light), letGo: () => {} };
    if (tone >= 0.999 || !canDraw) return { map: texture(dark), letGo: () => {} };
  }
  const which = `${part}${cover}`;
  const recipe = JSON.stringify([tone, laid]);
  let made = tones.get(which);
  if (!made || made.recipe !== recipe) {
    const [a, b, ...masks] = await Promise.all([
      pictureOf(light),
      tone > 0.001 ? pictureOf(dark) : null,
      ...laid.map((paint) => pictureOf(paint.mask)),
    ]);
    const canvas = document.createElement("canvas");
    canvas.width = a.width;
    canvas.height = a.height;
    const context = canvas.getContext("2d");
    context.drawImage(a, 0, 0);
    if (b) {
      context.globalAlpha = Math.min(1, tone);
      context.drawImage(b, 0, 0, a.width, a.height);
    }
    if (laid.length) {
      // (Each paint: its colour, kept only where its mask is, laid over the skin as strongly as it says.)
      const layer = document.createElement("canvas");
      layer.width = a.width;
      layer.height = a.height;
      const brush = layer.getContext("2d");
      laid.forEach((paint, i) => {
        brush.globalCompositeOperation = "source-over";
        brush.fillStyle = paint.colour;
        brush.fillRect(0, 0, layer.width, layer.height);
        brush.globalCompositeOperation = "destination-in";
        brush.drawImage(masks[i], 0, 0, layer.width, layer.height);
        const strength = Math.min(1, paint.strength);
        if (paint.body !== undefined) {
          context.globalCompositeOperation = "color";
          context.globalAlpha = strength;
          context.drawImage(layer, 0, 0);
          context.globalCompositeOperation = "source-over";
        }
        context.globalAlpha = strength * (paint.body ?? 1);
        context.drawImage(layer, 0, 0);
      });
    }
    context.globalAlpha = 1;
    const map = new CanvasTexture(canvas);
    map.flipY = false; // glTF texture coordinates
    map.colorSpace = SRGBColorSpace;
    map.name = `realistic-skin-${which}`;
    made = { recipe, map, users: 0 };
    tones.set(which, made);
  }
  const mine = made;
  mine.users++;
  return {
    map: mine.map,
    letGo: () => {
      mine.users--;
      if (!mine.users && tones.get(which) !== mine) mine.map.dispose();
    },
  };
}

// Where the skin's own colour goes, drawn here rather than kept in the kit. The head's picture is the face seen
// from the front (assets/scripts/make_realistic.py), so a place on the face is a place on it: x across, y down,
// each 0…1 of the picture. A mask is white where it paints, as the kit's are (only its alpha counts).
const MASK_SIZE = 2048;
/** [x, y, width, height, how strong]: soft round patches where the blood shows through the skin. */
const FLUSH_PATCHES = [
  [0.3, 0.475, 0.16, 0.14, 0.75], // the cheeks, up to under the eyes
  [0.705, 0.475, 0.16, 0.14, 0.75],
  [0.5, 0.49, 0.06, 0.05, 0.4], // the tip and wings of the nose
  [0.5, 0.43, 0.035, 0.05, 0.15], // its bridge, a little
  [0.13, 0.46, 0.055, 0.11, 0.8], // the ears
  [0.875, 0.46, 0.055, 0.11, 0.8],
  [0.5, 0.765, 0.085, 0.045, 0.4], // the chin
  [0.5, 0.2, 0.2, 0.08, 0.15], // the forehead, faintly
];
/** [x, y, width, height]: where freckles fall, thickest at the middle: across the nose and the upper cheeks. */
const FRECKLE_FIELDS = [
  [0.5, 0.45, 0.05, 0.05],
  [0.34, 0.47, 0.11, 0.06],
  [0.66, 0.47, 0.11, 0.06],
];
const FRECKLE_COUNT = 900;

/** A canvas of MASK_SIZE, and its pen. */
function maskCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = MASK_SIZE;
  return [canvas, canvas.getContext("2d")];
}

const MADE = {
  // (Everywhere: a paint laid over the whole of a part.)
  "made-all": async () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 4;
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, 4, 4);
    return canvas;
  },
  // (The flush; the lips have theirs through the kit's lips mask, as the lipstick has.)
  "made-flush": async () => {
    const [canvas, pen] = maskCanvas();
    for (const [x, y, w, h, strong] of FLUSH_PATCHES) {
      pen.save();
      pen.translate(x * MASK_SIZE, y * MASK_SIZE);
      pen.scale(w, h);
      const glow = pen.createRadialGradient(0, 0, 0, 0, 0, MASK_SIZE);
      glow.addColorStop(0, `rgba(255,255,255,${strong})`);
      glow.addColorStop(0.5, `rgba(255,255,255,${strong * 0.45})`);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      pen.fillStyle = glow;
      pen.fillRect(-MASK_SIZE, -MASK_SIZE, MASK_SIZE * 2, MASK_SIZE * 2);
      pen.restore();
    }
    return canvas;
  },
  // (Freckles: small dots of every size and strength, scattered thickest where FRECKLE_FIELDS are, the same
  // every time.)
  "made-freckles": async () => {
    const [canvas, pen] = maskCanvas();
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const gauss = () => (random() + random() + random() - 1.5) / 0.5;
    for (let n = 0; n < FRECKLE_COUNT; n++) {
      const [x, y, w, h] = FRECKLE_FIELDS[n % FRECKLE_FIELDS.length];
      const [at, down] = [x + gauss() * w, y + gauss() * h];
      const radius = (1.5 + random() ** 2 * 6) * (MASK_SIZE / 2048);
      pen.fillStyle = `rgba(255,255,255,${0.25 + random() * 0.6})`;
      pen.beginPath();
      pen.ellipse(
        at * MASK_SIZE,
        down * MASK_SIZE,
        radius,
        radius * (0.7 + random() * 0.3),
        random() * 3,
        0,
        Math.PI * 2,
      );
      pen.fill();
    }
    return canvas;
  },
};

/** A colour between a light skin's and a dark one's ([light, dark] as numbers), for the tone. */
const toneColour = ([light, dark], tone) =>
  hexOf(new Color(light).lerp(new Color(dark), Math.max(0, Math.min(1, tone))).getHex());

/** A colour as "#rrggbb", `times` as bright. */
const cssOf = (colour, times = 1) => `#${colour.clone().multiplyScalar(times).getHexString(SRGBColorSpace)}`;

/** A look's colour (a number) as "#rrggbb". */
const hexOf = (colour) => `#${colour.toString(16).padStart(6, "0")}`;

/**
 * A tint of `kind` (TINTS) through `mask`, in `colour` ("#rrggbb"), `amount` of its full strength. Makeup (`bold`)
 * may go past 1 (looks.js MAKEUP_MOST): it's laid on more, and its colour itself shows more over the skin's light
 * and dark.
 */
const tintOf = (kind, mask, colour, amount, bold = false) => ({
  mask,
  colour,
  strength: Math.min(1, TINTS[kind][0] * amount),
  body: bold ? Math.min(1, TINTS[kind][1] * Math.max(1, amount)) : TINTS[kind][1],
});

/**
 * What the look paints over a part of the skin (skinMap's `paints`), each through a picture of where in the
 * kit (assets/scripts/make_realistic.py scalp_paint, write_paints). `hair` is the hair's colour.
 *
 * - The head: the scalp under the hair, in the hair's colour a little darker, so no skin shows between the
 *   strands; stubble (`stubble`: its shape, density and colour, else the hair's); then makeup (`makeup`: blush,
 *   eyeshadow and eyeliner, each a colour and an amount) and the lips (`colours.lips`, as strong as
 *   `makeup.lipstick.amount`, full unless said).
 * - The arms and legs: the nails in `colours.nails`; the toenails unless `toenails` is false.
 * - Every part, first: a fantasy skin's colour (`colours.skin`, as much as `realSkinTint` says), then the skin's
 *   own colour, a little warmer with `realFlush` (less under a fantasy colour); on the head its flush and freckles
 *   (`realFreckles`) too.
 */
export function paintsOf(part, look, hair) {
  const paints = [];
  const makeup = look.makeup ?? {};
  // (The skin's own colour first, under everything painted on it: the whole skin a little warmer, and on the
  // head the flush and freckles.)
  const tone = look.realTone ?? 0;
  // (A fantasy skin's colour, over all of it; the blood under it shows that much less, as it's not a human's.)
  const recoloured = Number.isInteger(look.colours?.skin) ? (look.realSkinTint ?? SKIN_TINT_USUAL) : 0;
  const flush = (look.realFlush ?? REALISTIC_FLUSH_USUAL) * (1 - FLUSH_DARK * Math.min(1, tone)) * (1 - recoloured);
  const tint = (kind, mask, colour, amount = 1, made = false) =>
    paints.push(
      made
        ? tintOf(kind, mask, colour, amount)
        : tintOf(kind, `realistic-paint-${mask}`, hexOf(colour), amount, MAKEUP_KINDS.has(kind)),
    );
  // (Not over the painted underwear: bareMask.)
  const cover = coverOf(part, look);
  if (recoloured > 0)
    paints.push(
      tintOf("skin", cover ? `${BARE_MASK}${part}${cover}` : "made-all", hexOf(look.colours.skin), recoloured),
    );
  if (flush > 0) paints.push(tintOf("warmth", "made-all", toneColour(WARMTH_COLOURS, tone), flush));
  if (part === "head") {
    if (flush > 0) {
      tint("flush", "made-flush", toneColour(FLUSH_COLOURS, tone), flush, true);
      tint("flush", "realistic-paint-lips", toneColour(LIP_FLUSH_COLOURS, tone), flush * 1.2, true);
    }
    if (look.realFreckles > 0)
      tint("freckles", "made-freckles", toneColour(FRECKLE_COLOURS, tone), look.realFreckles, true);
    if (look.realHair !== "none")
      paints.push({
        mask: `realistic-hair-${look.realHair}-scalp`,
        colour: cssOf(scalpColourOf(look, hair), SCALP_SHADE),
        strength: 0.96,
      });
    // (Under a beard the skin is painted in its colour, darker, so none shows between its strands.)
    if (look.realBeard && look.realBeard !== "none")
      paints.push({
        mask: `realistic-beard-${look.realBeard}-skin`,
        colour: cssOf(beardColourOf(look, hair), BEARD_GROUND),
        strength: 0.8,
      });
    const stubble = STUBBLE_PAINT[look.stubble?.shape];
    if (stubble) {
      const density = Math.min(1, Math.max(0, look.stubble.density ?? 1));
      const colour = Number.isInteger(look.stubble.colour)
        ? new Color().setHex(look.stubble.colour, SRGBColorSpace)
        : hair;
      paints.push({
        mask: `realistic-paint-${stubble[0]}`,
        colour: cssOf(colour, STUBBLE_SHADE),
        strength: stubble[1] * (0.4 + 0.6 * density),
      });
    }
    for (const layer of ["blush", "eyeshadow"])
      if (Number.isInteger(makeup[layer]?.colour)) tint(layer, layer, makeup[layer].colour, makeup[layer].amount ?? 1);
    if (Number.isInteger(makeup.eyeliner?.colour))
      paints.push({
        mask: "realistic-paint-eyeliner",
        colour: hexOf(makeup.eyeliner.colour),
        strength: Math.min(1, LINER_STRENGTH * (makeup.eyeliner.amount ?? 1)),
      });
    if (Number.isInteger(look.colours?.lips)) tint("lips", "lips", look.colours.lips, makeup.lipstick?.amount ?? 1);
  }
  if (Number.isInteger(look.colours?.nails)) {
    if (part === "arms") tint("nails", "nails", look.colours.nails);
    if (part === "legs" && look.toenails !== false) tint("nails", "toenails", look.colours.nails);
  }
  return paints;
}

let strandMap = null;
/**
 * The hair ribbons' picture: across it each strand's own shade, along it the strand from tip to root (darker;
 * the kit's ribbons have `v` 1 at the root).
 */
function strandPicture() {
  if (!strandMap) {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const along = 1 - y / (size - 1);
        const shade = 0.74 + 0.26 * Math.abs((Math.sin(x * 12.9898) * 43758.5453) % 1);
        const value = shade * (0.6 + 0.4 * Math.min(1, along * 3.5));
        data.set([value * 255, value * 255, value * 255, 255], (y * size + x) * 4);
      }
    strandMap = new DataTexture(data, size, size, RGBAFormat);
    strandMap.colorSpace = SRGBColorSpace;
    strandMap.magFilter = LinearFilter;
    strandMap.minFilter = LinearFilter;
    strandMap.needsUpdate = true;
    strandMap.userData.shared = true;
    strandMap.name = "realistic-strands";
  }
  return strandMap;
}

/**
 * The skin's colour as one colour (a tail's, which has no picture of its own): the skin pictures' middle colour at
 * the look's tone (SKIN_MIDDLE, light and dark), with a fantasy skin's colour laid over it as paintsOf lays it.
 */
const SKIN_MIDDLE = [0xbe8e79, 0x4a2f23];
function skinColourOf(look) {
  const tone = look.realTone ?? 0;
  const colour = new Color()
    .setHex(SKIN_MIDDLE[0], SRGBColorSpace)
    .lerp(new Color().setHex(SKIN_MIDDLE[1], SRGBColorSpace), tone);
  if (!Number.isInteger(look.colours?.skin)) return colour;
  const amount = look.realSkinTint ?? SKIN_TINT_USUAL;
  const fantasy = new Color().setHex(look.colours.skin, SRGBColorSpace);
  // (Its hue at the skin's own lightness, as the canvas's "color" blend lays it, then that share of the colour itself.)
  const luminance = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const hued = fantasy.clone().multiplyScalar(luminance(colour) / (luminance(fantasy) || 1));
  colour.lerp(hued, amount * TINTS.skin[0]);
  return colour.lerp(fantasy, amount * TINTS.skin[1]);
}

/** A beard's colour: its own, else the hair's a little darker. */
const beardColourOf = (look, hair) =>
  Number.isInteger(look.colours?.beard)
    ? new Color().setHex(look.colours.beard, SRGBColorSpace)
    : hair.clone().multiplyScalar(BEARD_SHADE);
const BEARD_SHADE = 0.85;
const BEARD_GROUND = 0.6; // how bright the skin under a beard is painted, of the beard's colour

/** The hair's colour (a list colour or one's own) as a Color. */
const hairColourOf = (look) =>
  new Color().setHex(look.hairTint ?? HAIR_COLOURS[look.hairColour ?? 0]?.[0] ?? HAIR_COLOURS[0][0], SRGBColorSpace);

/** The material of a part of the body: { material, letGo }. */
async function materialFor(mesh, look, hair) {
  const { part } = mesh;
  if (part.startsWith("skin_")) {
    const name = part.slice("skin_".length);
    const cover = coverOf(name, look);
    const skin = await skinMap(name, look.realTone ?? 0, cover, paintsOf(name, look, hair));
    const material = new MeshStandardMaterial({
      name: part,
      map: skin.map,
      normalMap: dataMap(`realistic-skin-${name}-normal${cover}`),
      // (glTF texture coordinates, and no tangents on the mesh: the map's up is the other way, as three's own loader has it.)
      normalScale: new Vector2(1, -1),
      roughnessMap: dataMap(`realistic-skin-${name}-rough${cover}`),
      roughness: SKIN_ROUGHNESS,
      metalness: 0,
    });
    return { material, letGo: skin.letGo };
  }
  const base = { name: part, roughness: ROUGHNESS[part] ?? 0.6, metalness: 0 };
  if (part === "mouth") return { material: new MeshStandardMaterial({ ...base, map: texture("realistic-mouth") }) };
  if (part === "iris") {
    // (An eye picture as it is; the grey iris in the look's eye colour.)
    const tinted = eyeTile(look) === EYE_PICTURES.length;
    const colour = tinted
      ? new Color().setHex(look.colours?.eyes ?? EYE_COLOURS[1][0], SRGBColorSpace).multiplyScalar(TINT_BRIGHT)
      : new Color(0xffffff);
    return { material: new MeshStandardMaterial({ ...base, map: texture("realistic-eyes"), color: colour }) };
  }
  if (part === "eye_white") return { material: new MeshStandardMaterial({ ...base, map: texture("realistic-eye") }) };
  if (part === "cornea")
    return {
      material: new MeshStandardMaterial({
        ...base,
        color: 0x000000,
        transparent: true,
        opacity: CORNEA_SOLID,
        depthWrite: false,
      }),
    };
  if (part === "brows" || part === "lashes") {
    // (The brows in their own colour, else the hair's a little darker; the lashes darker than the brows.)
    const brows = Number.isInteger(look.colours?.brows)
      ? new Color().setHex(look.colours.brows, SRGBColorSpace)
      : hair.clone().multiplyScalar(0.8);
    return {
      material: new MeshStandardMaterial({
        ...base,
        color: part === "lashes" ? brows.multiplyScalar(LASH_SHADE) : brows,
        side: DoubleSide,
      }),
    };
  }
  if (part === "hair")
    return { material: new MeshStandardMaterial({ ...base, color: hair, map: strandPicture(), side: DoubleSide }) };
  if (part === "beard")
    return {
      material: new MeshStandardMaterial({
        ...base,
        color: beardColourOf(look, hair),
        map: strandPicture(),
        side: DoubleSide,
      }),
    };
  return { material: new MeshStandardMaterial({ ...base, side: FrontSide }) };
}

/** A skinned mesh of `geometry` on `bones` (the file's joints, in its order), bound as they stand. */
function skinned(name, geometry, material, joints, bones, root) {
  const mesh = new SkinnedMesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false; // (its box is the rest pose's; an animation moves it out of it)
  root.add(mesh);
  mesh.bind(new Skeleton(joints.map((joint) => bones.get(joint) ?? root)), new Matrix4());
  return mesh;
}

const strandKits = new Map();
/**
 * A file of strands from the kit (a hair style, a brow style, a beard), read once and shared: its ribbons,
 * each point tied to the head's skin under its strand's root (strandTies). `faces`: also the face's moves for
 * it, as the skin under it moves (the brows and a beard move with the face; hair on the scalp doesn't).
 * `drape`: metres it is kept off the body it is draped over (drapeHair), or 0 for none (the brows).
 */
function strandKit(body, file, faces = false, drape = faces ? 0 : DRAPE_CLEAR) {
  if (!strandKits.has(file))
    strandKits.set(
      file,
      load(file).then((packed) => ({
        file: packed,
        meshes: packed.meshes.map((each) => {
          const geometry = geometryOf(each);
          const position = geometry.attributes.position.array;
          const tied = strandTies(geometry, body.head.position);
          return {
            part: each.part,
            geometry,
            position,
            tied,
            faceMoves: faces ? tiedFaceMoves(body, tied, position.length).filter(Boolean) : [],
            // (Its points in order along each strand, to drape it over the body: drape.js.)
            order: drape ? strandOrder(geometry) : null,
            drape,
            // (A beard grows on the face, which the sliders swell and narrow: it is draped from its roots, over
            // the face as well. Hair is draped from under the head, where it starts to hang.)
            wholly: faces && drape > 0,
          };
        }),
      })),
    );
  return strandKits.get(file);
}

const DRAPE_CLEAR = 0.004; // metres hair is kept off the skin it is draped over
const BEARD_CLEAR = 0.0015; // and a beard: it lies close, its strands' own layers made in the groomer
const DRAPE_FACE = 0.13; // metres over the head's joint to which the face counts, for a beard: up past the cheekbones
const DRAPE_OVER = 0.03; // metres over the head's joint from which hair is draped (above, it lies on the head as made)
const DRAPE_DOWN = 0.6; // metres under it to which the skin counts: the neck, shoulders, chest and back
const DRAPE_ARM = 0.09; // metres out from a shoulder's joint to which an arm's skin counts: its cap, which no pose moves far
const drapes = new WeakMap(); // a hair style's mesh → { key, position }: its hair as last draped, and the body's shape then
/**
 * A hair style's points draped over the body as this look shapes it (drape.js), in place. `skins` are the
 * body's skin meshes as shaped ([{ part, position, normal }]), `bones` its skeleton, `key` its shape in words:
 * the same shape gives the same drape, which is kept.
 */
function drapeHair(position, mesh, skins, bones, key) {
  const had = drapes.get(mesh);
  if (had?.key === key) return void position.set(had.position);
  const head = bones.get("Head").getWorldPosition(new Vector3());
  const shoulder = Math.abs(bones.get("upperarm_l").getWorldPosition(new Vector3()).x);
  const high = (y) => y < head.y + (mesh.wholly ? DRAPE_FACE : DRAPE_OVER * 2) && y > head.y - DRAPE_DOWN;
  const cloud = skinCloud(
    skins.map((skin) => ({
      ...skin,
      keep: skin.part === "skin_arms" ? (x, y) => high(y) && Math.abs(x) < shoulder + DRAPE_ARM : (_x, y) => high(y),
    })),
    mesh.wholly ? 0 : undefined, // (a beard: every point of the skin it lies close on)
  );
  if (cloud)
    drape(position, mesh.order, cloud, { top: mesh.wholly ? Infinity : head.y + DRAPE_OVER, clear: mesh.drape });
  drapes.set(mesh, { key, position: position.slice() });
}

/** What the kit has for this body: what the maker's controls offer (avatar.js avatarChoices). */
export async function realisticChoices() {
  // (The accessory packs too, so the Outfit tab lists their pieces from the first: packs.js.)
  const [body] = await Promise.all([bodyKit(), loadPacks()]);
  return {
    keys: body.file.keys,
    sliders: body.file.sliders,
    hair: REALISTIC_HAIR.map(([style]) => style),
    beards: REALISTIC_BEARDS.map(([style]) => style),
    races: [],
    tops: [],
    bottoms: [],
    brows: [],
    lashes: [],
    clothes: [],
    wings: false,
    tail: false,
  };
}

/** The Realistic body for `look` as a figure (figure.js standFigure), its face's keys live and its eyes on bones. */
export async function createRealistic(look = {}) {
  const body = await bodyKit();
  const filled = {
    ...NEUTRAL_LOOK,
    clothes: [],
    ...look,
    body: REALISTIC,
    realShape: Object.fromEntries(REALISTIC_SHAPES.map(([key]) => [key, Number(look.realShape?.[key]) || 0])),
    realTone: Math.max(0, Math.min(1, Number(look.realTone) || 0)),
    realHair: REALISTIC_HAIR.some(([style]) => style === look.realHair) ? look.realHair : REALISTIC_HAIR[1][0],
    realBare: look.realBare === true,
    realFlush: Number.isFinite(look.realFlush) ? look.realFlush : REALISTIC_FLUSH_USUAL,
    realFreckles: Number(look.realFreckles) || 0,
    makeup: look.makeup ?? {},
    colours: look.colours ?? {},
    eyePicture: look.eyePicture ?? TINT,
    realBrows: Number.isInteger(look.realBrows) ? look.realBrows : REALISTIC_BROWS_USUAL,
    realBeard: REALISTIC_BEARDS.some(([style]) => style === look.realBeard) ? look.realBeard : "none",
    height: Number.isFinite(look.height) ? look.height : 1,
  };
  const weights = sliderWeights(body, filled);
  const { root, bones } = shapedRig(body, weights);
  const hairColour = hairColourOf(filled);
  // (The hair, bust and buttocks on springs, each with the look's switch and amount: realistic-physics.js.)
  filled.physics = physicsOf(look);
  const soft = softParts(body, weights, bones, filled.physics);
  const lids = lidBlinks(body, weights);
  // (The packs first: the clothing pack's garments are lent to the kit, and under a hood or helmet from the packs
  // the hair is left out, its painted scalp too: packs.js hidesHair.)
  await loadPacks();
  // (The clothes worn, and the skin under them that isn't drawn: realistic-clothes.js.)
  const garments = await garmentsOf(body, filled);
  // (And under outerwear's hood up, as under a hood from the packs: realistic-cut.js HOODS.)
  const hooded = garments.some((worn) => worn.variant?.hood === "up");
  const drawn = hidesHair(filled) || hooded ? { ...filled, realHair: "none" } : filled;
  const covered = coveredSkin(body, garments);
  const owned = [];
  const skins = []; // the skin the hair is draped over, as shaped
  const shapedSkin = new Map(); // and all of it, and each part as drawn, for the clothes
  const madeSkin = new Map();
  let headMoved = body.head.position;
  for (const mesh of body.meshes) {
    const { position, normal } = shaped(body, mesh, weights);
    if (mesh === body.head) headMoved = position;
    if (["skin_head", "skin_torso", "skin_arms"].includes(mesh.part)) skins.push({ part: mesh.part, position, normal });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(position, 3));
    geometry.setAttribute("normal", new BufferAttribute(normal, 3));
    for (const name of ["uv", "skinIndex", "skinWeight"]) geometry.setAttribute(name, mesh.geometry.attributes[name]);
    if (mesh.disc) geometry.setAttribute("uv", irisUvs(mesh, eyeTile(filled)));
    geometry.setIndex(uncovered(mesh.geometry.index, covered.get(mesh)));
    const moves = mesh.faceMoves.filter(Boolean).map((move) => {
      // (With the lids opened wider by a slider, the blinks are this look's own: lidBlinks. The lashes take
      // theirs from the skin under them, as ever.)
      const lid = lids?.[move.name];
      if (!lid || !(mesh === body.head || mesh.tied)) return move;
      const own = mesh === body.head ? lid : new Float32Array(mesh.position.length);
      if (mesh !== body.head) carry(own, mesh.tied, lid, 1);
      const attribute = new BufferAttribute(own, 3);
      attribute.name = move.name;
      return attribute;
    });
    if (moves.length) {
      geometry.morphAttributes.position = moves;
      geometry.morphTargetsRelative = true;
    }
    const { material, letGo } = await materialFor(mesh, drawn, hairColour);
    const made = skinned(mesh.piece ?? mesh.part, geometry, material, body.file.joints, bones, root);
    soft.wear(made, mesh);
    if (mesh.part.startsWith("skin_")) {
      shapedSkin.set(mesh, { position, normal });
      madeSkin.set(mesh, made);
    }
    if (moves.length) {
      made.morphTargetDictionary = Object.fromEntries(moves.map((move, i) => [move.name, i]));
      made.morphTargetInfluences = moves.map(() => 0);
    }
    if (mesh.part === "cornea") made.renderOrder = 2;
    owned.push(() => {
      geometry.dispose();
      material.dispose();
      letGo?.();
    });
  }
  let heels = []; // (shoes on a heel: heels.js)
  const lower = []; // (what's worn on the hips and legs, kept out of the legs as they move: live-drape.js liveCloth)
  if (garments.length) {
    const clothes = wear({
      garments,
      body,
      shaped: shapedSkin,
      made: madeSkin,
      covered,
      root,
      rig: bones,
      skirt: filled.physics.skirt,
    });
    soft.wearClothes(clothes);
    owned.push(clothes.dispose);
    lower.push(...clothes.lower);
    heels = clothes.heels;
  }
  // Horns, tusks and a tail, carried by the skin under their roots; the horns and tusks as large as the head's
  // made, the tail the skin's colour (realistic-parts.js).
  const torso = body.meshes.find((mesh) => mesh.part === "skin_torso");
  const parts = await partsFor(
    filled,
    {
      head: { base: body.head.position, shaped: shapedSkin.get(body.head).position },
      torso: { base: torso.position, shaped: shapedSkin.get(torso).position },
    },
    1 + HEAD_GROWS * (weights[HEAD_SIZE] ?? 0),
    skinColourOf(filled),
  );
  for (const { piece, kind, geometry, material, centreline, joints, roots, side } of parts) {
    // (Tusks go with the lower lip as the mouth opens and moves: tuskMoves.)
    const moves = kind === "tusks" ? tuskMoves(body.head, roots, side) : [];
    if (moves.length) {
      geometry.morphAttributes.position = moves;
      geometry.morphTargetsRelative = true;
    }
    const made = skinned(piece, geometry, material, joints, bones, root);
    if (moves.length) {
      made.morphTargetDictionary = Object.fromEntries(moves.map((move, i) => [move.name, i]));
      made.morphTargetInfluences = moves.map(() => 0);
    }
    if (kind === "tail") soft.wearTail(made, centreline);
    owned.push(() => {
      geometry.dispose();
      material.dispose();
    });
  }
  // Accessories from the packs, carried as the horns are, or point by point with the face's moves
  // (realistic-accessories.js).
  const ceilings = [];
  const held = []; // (things held in a hand, each with its grip line: figure.js holdInFist)
  if (filled.realAccessories) {
    const { made: worn, ceilings: hats } = await accessoriesFor(
      filled,
      { base: body.head.position, shaped: shapedSkin.get(body.head).position },
      1 + HEAD_GROWS * (weights[HEAD_SIZE] ?? 0),
      (key) => (body.head.morphs[key] ? wholeMove(body.head, key) : new Float32Array(body.head.position.length)),
      headMiddle(shapedSkin.get(body.head).position, bones),
      skinAround(body, shapedSkin),
    );
    ceilings.push(...hats);
    for (const { id, geometry, material, joints, moves, centreline, slot, grip } of worn) {
      if (moves.length) {
        geometry.morphAttributes.position = moves;
        geometry.morphTargetsRelative = true;
      }
      const made = skinned(`acc-${id}`, geometry, material, joints, bones, root);
      // (A tail from the pack swings on a chain of its own, as the race's does.)
      if (centreline) soft.wearTail(made, centreline, "acc_tail", "Tail (accessory)");
      // (Something in a hand: the hand closes on it; one with a grip line is put in the fist.)
      if (slot === "hand_right" || slot === "hand_left") {
        const at = geometry.attributes.position.array;
        let x = 0;
        for (let v = 0; v < at.length; v += 3) x += at[v];
        held.push({ made, grip, side: (grip ? grip[0] : x) < 0 ? "right" : "left" });
      }
      if (moves.length) {
        made.morphTargetDictionary = Object.fromEntries(moves.map((move, i) => [move.name, i]));
        made.morphTargetInfluences = moves.map(() => 0);
      }
      owned.push(() => {
        geometry.dispose();
        material.dispose();
      });
    }
  }
  // The hair, the brows and a beard: strands from files of their own, carried by the skin the sliders moved.
  const headMove = new Float32Array(headMoved.length);
  for (let i = 0; i < headMove.length; i++) headMove[i] = headMoved[i] - body.head.position[i];
  const strands = [[browsFile(filled.realBrows), true]];
  if (drawn.realHair !== "none") strands.push([hairFile(drawn.realHair), false]);
  // (A beard moves with the face, as the brows do, and is draped over the chest and neck, as the hair is.)
  if (filled.realBeard !== "none") strands.push([beardFile(filled.realBeard), true, BEARD_CLEAR]);
  // (The hair as styled, before it's draped as the body rests: in the preview it's draped again as the body moves.)
  const lives = [];
  // (The hair cut or grown, and coloured, as the look says: realistic-hair.js.)
  const cut = lengthOf(drawn);
  const dye = dyeOf(drawn);
  for (const [file, faces, drape] of strands) {
    const kept = await strandKit(body, file, faces, drape);
    for (const mesh of kept.meshes) {
      const position = mesh.position.slice();
      const hair = mesh.part === "hair";
      const normal = hair && cut ? mesh.geometry.attributes.normal.array.slice() : null;
      if (normal) cutHair(position, normal, strandsOf(mesh.geometry), cut.share, { ...cut, line: hairLine(body).line });
      carry(position, mesh.tied, headMove, 1);
      // (Under a hat, the hair pressed in under it: realistic-accessories.js pressHair.)
      if (mesh.part === "hair" && mesh.order && ceilings.length) pressHair(position, mesh.order, ceilings);
      const styled = position.slice();
      // (Draped again when the sliders or the hat change; under a hat, pressed again after: the drape keeps the hair
      // off the skin, which may take it out past the hat's inside.)
      if (mesh.order) {
        drapeHair(
          position,
          mesh,
          skins,
          bones,
          JSON.stringify([weights, ceilings.length ? filled.realAccessories.head : null, hair ? cut?.share : null]),
        );
        if (mesh.part === "hair" && ceilings.length) pressHair(position, mesh.order, ceilings);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(position, 3));
      for (const name of ["normal", "uv", "skinIndex", "skinWeight"])
        geometry.setAttribute(name, mesh.geometry.attributes[name]);
      if (normal) geometry.setAttribute("normal", new BufferAttribute(normal, 3));
      const dyed = hair && dye ? strandsOf(mesh.geometry) : null;
      if (dyed)
        geometry.setAttribute(
          "uv",
          new BufferAttribute(dyedUvs(mesh.geometry.attributes.uv.array, dyed, bandsOf(dyed, dye)), 2),
        );
      geometry.setIndex(mesh.geometry.index);
      if (mesh.faceMoves.length) {
        geometry.morphAttributes.position = mesh.faceMoves;
        geometry.morphTargetsRelative = true;
      }
      const { material } = await materialFor(mesh, filled, hairColour);
      // (Dyed hair: its colours in a picture of its own, the material white.)
      const picture = dyed ? dyePicture(dye, hairColour) : null;
      if (picture) {
        material.color.setRGB(1, 1, 1);
        material.map = picture;
      }
      const made = skinned(mesh.part, geometry, material, kept.file.joints, bones, root);
      if (mesh.faceMoves.length) {
        made.morphTargetDictionary = Object.fromEntries(mesh.faceMoves.map((move, i) => [move.name, i]));
        made.morphTargetInfluences = mesh.faceMoves.map(() => 0);
      }
      soft.wearHair(made, mesh);
      if (mesh.part === "hair" && filled.physics.hair.on) lives.push({ hair: made, styled, order: mesh.order });
      owned.push(() => {
        geometry.dispose();
        material.dispose();
        picture?.dispose();
      });
    }
  }
  const headAt = bones.get("Head").getWorldPosition(new Vector3()); // (as built: the skin's points as bound)
  const figure = standFigure(root, bones, filled.height);
  // (A hand holding something from the packs closes round it, and the thing is put in the fist: figure.js gripHands,
  // holdInFist. Which hand: the side its grip line is on.)
  const holding = [...new Set(held.map(({ side }) => side))];
  if (holding.length) {
    gripHands(figure, holding);
    for (const { made, grip } of held) if (grip) holdInFist(figure, made, grip);
  }
  // (Shoes on a heel: the feet stood on their toes, made the figure's rest, the heels modelled under them, and the
  // figure stood on them: heels.js.)
  if (heels.length) owned.push(wearHeels(figure, heels));
  figure.springs = [];
  figure.colliders = [];
  figure.ceilings = ceilings; // (the hats' insides the hair was pressed under, as built: for the checks)
  soft.finish(figure);
  // The Look tab's toon shading, rim light and outlines on the parts it's on for (look.js): before the hair is draped
  // as it moves, so the drape reaches its toon material too.
  const letLookGo = applyLook(figure, filled);
  owned.push(letLookGo);
  // The hair draped over the body as it is now, each frame (the preview's: live-drape.js), with the hair's Movement
  // switch: over the neck, shoulders, chest, back and arms.
  const drapes = [];
  if (lives.length) {
    const near = (_x, y) => y < headAt.y + DRAPE_OVER * 2 && y > headAt.y - DRAPE_DOWN;
    const skinsNow = figure.meshes
      .filter((each) => ["skin_torso", "skin_arms", "skin_head"].includes(each.name))
      .map((each) => ({ mesh: each, keep: near }));
    for (const each of lives)
      drapes.push(
        liveDrape({ ...each, skins: skinsNow, head: bones.get("Head"), over: DRAPE_OVER, clear: DRAPE_CLEAR }),
      );
  }
  // And what's worn on the hips and legs kept out of the legs, the hands under the hips and each other, as they move
  // (the preview's: live-drape.js). The skin from the waist down.
  if (lower.length) {
    const hips = bones.get("pelvis").getWorldPosition(new Vector3()).y;
    const waist = bones.get("spine_02").getWorldPosition(new Vector3()).y;
    const skinsNow = figure.meshes
      .filter((each) => ["skin_legs", "skin_torso", "skin_arms"].includes(each.name))
      .map((each) => ({
        mesh: each,
        keep: (_x, y) => each.name === "skin_legs" || y < (each.name === "skin_torso" ? waist : hips),
        round: each.name === "skin_legs",
      }));
    const legs = ["l", "r"].flatMap((side) =>
      [
        ["thigh", "calf"],
        ["calf", "foot"],
      ].map(([from, to]) => [bones.get(`${from}_${side}`), bones.get(`${to}_${side}`)]),
    );
    const garments = lower.map(({ meshes, layer, hangs }) => ({ meshes, clear: LAYER_CLEAR[layer], loose: hangs }));
    drapes.push(liveCloth({ garments, skins: skinsNow, legs }));
  }
  if (drapes.length) figure.liveDrape = () => drapes.forEach((each) => each.update());
  figure.dispose = () => {
    for (const letGo of owned) letGo();
    for (const mesh of figure.meshes) mesh.skeleton?.dispose();
  };
  figure.avatar = filled;
  figure.kit = body;
  return figure;
}
