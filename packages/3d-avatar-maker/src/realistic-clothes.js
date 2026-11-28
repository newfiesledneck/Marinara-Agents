// The Realistic body's clothes (realistic.js wears them). Each garment was made on the body's base shape
// (assets/scripts/make_realistic.py and tailor.py; the T-shirt and joggers are the Vitruvian character's own), so
// here every point of it is tied to the skin nearest it there and carried as that skin is moved by the sliders,
// and weighted to the bones as that skin is (the bust's and buttocks' springs too): one garment fits every shape
// and moves with the body. Garments are worn inner to outer, each kept a little off the skin and off what's under
// it, and the skin well under a garment isn't drawn, so it can't show through the cloth however the body moves.
// A skirt, and a dress below the waist (HANGING), hangs and swings as the other bodies' do: on chains of bones from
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
  Vector2,
  Vector3,
} from "three";
import { CARRY_NEAREST, carry, nearestOf } from "./carry.js";
import { keepClear, skinCloud } from "./drape.js";
import { CLOTH, hangPlan, rigChains } from "./hair.js";
import { geometryOf, load, texture } from "./kitfiles.js";
import { REALISTIC_CLOTHES, REALISTIC_FABRICS, REALISTIC_SLOTS } from "./looks.js";
import { jointAt } from "./physics.js";
import { CLOTH_JOINT } from "./springs.js";

const clothFile = (name) => `realistic-cloth-${name}.pack.png`;
/** Metres each layer lies off the skin (looks.js REALISTIC_CLOTHES' layer; make_realistic.py LAYER_CLEAR). */
export const LAYER_CLEAR = [0.0016, 0.0034, 0.006];
const OVER_CLOTH = 0.0022; // metres a garment is kept off one worn under it
// Metres cloth may lie under skin it hides (which isn't drawn): the garments are fitted over the skin smoothed for
// cloth (make_realistic.py), and a nipple stands some 2.5 mm out of that.
const SINK = 0.002;
const CLEAR_REACH = 0.012; // metres: only skin or cloth this near a garment's point can push it out (drape.js keepClear)
const HIDE_IN = 0.015; // a garment's points this far in from its edges hide the skin under them…
const HIDE_NEAR = 0.008; // …when that skin is no further under them than this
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
// the two copies of a seam's point can be a few thousandths of a millimetre apart.
const WELD = 0.0001;
/** The garments whose cloth hangs from the hips and swings (looks.js REALISTIC_CLOTHES): the rest follow the skin. */
export const HANGING = new Set(["miniskirt", "minidress"]);
// Where hanging cloth leaves the body: at the waist, this share of the hips-to-knees length above the hip joints
// (avatar.js HANG_FROM, for the other bodies), or 3 cm under the garment's top where that is lower (hair.js).
const HANG_FROM = 0.3;
// Metres off the skin (as made): cloth this close follows the skin, and from here to SWINGS it goes over to its
// chains. A fitted skirt lies on the hips and the tops of the thighs and only stands off them towards its hem;
// on chains there, a thigh lifting under it came through the cloth between two chains.
const FOLLOWS = 0.016;
const SWINGS = 0.035;
const SWING_EVEN = 8;
const PUSH_EVEN = 6; // times a garment's push out over what's under it is evened over the cloth round it (evenPush) // times each point's share on the chains is evened out with the cloth round it

// Metres of cloth in a unit of a garment's texture coordinates (tailor.py UV_METRES): the kit keeps them between 0
// and 1, so a garment's pieces are laid out in units this big.
const CLOTH_UV_METRES = 4;
// A garment's detail picture (withDetail): how dark its shading may be, how strongly its height bumps the cloth,
// and its thread: gold on these fabrics, else this share of the cloth's colour.
const DETAIL_SHADE = 1;
const DETAIL_BUMP = 1.2;
const GOLD_THREAD = new Set(["denim"]);
const GOLD = 0xc8902e;
const THREAD_SHADE = 0.82;

const isSkin = (mesh) => mesh.part.startsWith("skin_");

/** What a look wears, inner to outer: [{ slot, name, layer, fabric (its row), colour }]. */
export function wornOf(look) {
  const out = [];
  for (const [slot] of REALISTIC_SLOTS) {
    const entry = look.realWear?.[slot];
    const row = REALISTIC_CLOTHES.find(([name, , of]) => of === slot && name === entry?.item);
    if (!row) continue;
    const [name, , , layer, fabric, colour] = row;
    out.push({
      slot,
      name,
      layer,
      fabric: REALISTIC_FABRICS.find(([kind]) => kind === (entry.fabric ?? fabric)) ?? REALISTIC_FABRICS[0],
      colour: Number.isInteger(entry.colour) ? entry.colour : colour,
    });
  }
  // (Within a layer a top goes over what's worn below: a tank top over leggings, a T-shirt over joggers.)
  return out.sort((a, b) => a.layer - b.layer || WORN_ORDER.indexOf(a.slot) - WORN_ORDER.indexOf(b.slot));
}
const WORN_ORDER = ["bra", "panties", "bottom", "top"];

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
    meshes.forEach((mesh, m) => position.set(mesh.position, starts[m] * 3));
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
    skins.set(body, { meshes, starts, position, same, open, next, nextAt, total });
  }
  return skins.get(body);
}

const kits = new Map();
/**
 * A garment from the kit, read once and shared: its meshes (its cloth and its trim, as the kit splits them by
 * material) end to end, and for every point the skin it is tied to, how far that skin is, its neighbours across
 * both meshes and how far it is in from the garment's edges.
 */
function garmentKit(body, name) {
  if (!kits.has(name))
    kits.set(
      name,
      load(clothFile(name)).then((packed) => {
        const skin = skinOf(body);
        const meshes = [];
        let count = 0;
        for (const each of packed.meshes) {
          const geometry = geometryOf(each);
          meshes.push({ part: each.part, geometry, start: count });
          count += geometry.attributes.position.count;
        }
        const position = new Float32Array(count * 3);
        const normal = new Float32Array(count * 3);
        for (const mesh of meshes) {
          position.set(mesh.geometry.attributes.position.array, mesh.start * 3);
          normal.set(mesh.geometry.attributes.normal.array, mesh.start * 3);
        }
        const tied = nearestOf(position, skin.position, REACH);
        // (How far each point is from the skin it's tied to: tight cloth hides the skin, loose cloth hangs.)
        const off = new Float32Array(count);
        for (let p = 0; p < count; p++) {
          const v = tied.ids[p * CARRY_NEAREST];
          off[p] = Math.hypot(
            position[p * 3] - skin.position[v * 3],
            position[p * 3 + 1] - skin.position[v * 3 + 1],
            position[p * 3 + 2] - skin.position[v * 3 + 2],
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
              const key = a < b ? `${a},${b}` : `${b},${a}`;
              edges.set(key, (edges.get(key) ?? 0) + 1);
            }
        }
        // (How far in from an open edge each point is, along the cloth: a few hops out from the edges are enough.)
        const inside = new Float32Array(count).fill(Infinity);
        for (const [key, uses] of edges) if (uses === 1) for (const p of key.split(",")) inside[Number(p)] = 0;
        const length = (a, b) =>
          Math.hypot(
            position[a * 3] - position[b * 3],
            position[a * 3 + 1] - position[b * 3 + 1],
            position[a * 3 + 2] - position[b * 3 + 2],
          );
        for (let pass = 0; pass < 8; pass++)
          for (let p = 0; p < count; p++) {
            if (same[p] !== p) continue;
            for (const q of near[p]) inside[p] = Math.min(inside[p], inside[q] + length(p, q));
          }
        return {
          name,
          meshes,
          count,
          position,
          normal,
          tied,
          off,
          same,
          near: near.map((set) => [...set]),
          inside: Float32Array.from(same, (p) => inside[p]),
        };
      }),
    );
  return kits.get(name);
}

/**
 * The garments a look wears, read from the kit: [{ ...worn (wornOf), kit }] inner to outer; a garment whose file
 * can't be read is left off.
 */
export async function garmentsOf(body, look) {
  const out = [];
  for (const worn of wornOf(look)) {
    const kit = await garmentKit(body, worn.name).catch(() => null);
    if (kit) out.push({ ...worn, kit });
  }
  return out;
}

/**
 * The skin under the garments, not to be drawn: a Map of each skin mesh (the kit's) to a Uint8Array saying of
 * each of its points whether it's covered (1). A point is covered where a garment's cloth lies close over it, well
 * in from the garment's edges; then any point all of whose neighbours are covered is too.
 */
export function coveredSkin(body, garments) {
  const skin = skinOf(body);
  // (Which garments cover each point, a bit each: a patch is only filled in when one garment covers all round it.)
  const covered = new Uint8Array(skin.total);
  const by = new Uint32Array(skin.total);
  // (Never the skin a garment's edge is tied to: where the skin's points lie a centimetre apart, cloth well in from
  // a hem can be nearest to skin just past it, which, left undrawn, showed as notches of nothing under the hem.)
  const edge = new Uint8Array(skin.total);
  garments.forEach(({ kit }, g) => {
    for (let p = 0; p < kit.count; p++) {
      if (kit.inside[p] < HIDE_IN / 2)
        for (let k = 0; k < CARRY_NEAREST; k++) edge[kit.tied.ids[p * CARRY_NEAREST + k]] = 1;
      if (kit.inside[p] < HIDE_IN || kit.off[p] > HIDE_NEAR) continue;
      for (let k = 0; k < CARRY_NEAREST; k++) by[kit.tied.ids[p * CARRY_NEAREST + k]] |= 1 << g;
    }
  });
  // (And a small patch of skin that one garment covers all round, the nipples and the navel: few of its points are
  // nearest to it, and left drawn it pushed the cloth out over it and showed through. Not the bare midriff between a
  // crop top and leggings, which two garments bound, one above and one below.)
  // (On the skin as one, each point's copies as the first: skinOf.)
  for (let v = 0; v < skin.total; v++) by[skin.same[v]] |= by[v];
  for (let v = 0; v < skin.total; v++) if (edge[v]) edge[skin.same[v]] = 1;
  for (let v = 0; v < skin.total; v++) if (edge[skin.same[v]]) by[v] = 0;
  // (And one ring of points in from where the covered skin meets drawn skin: the cloth reaches HIDE_IN past it.)
  const ring = [];
  for (let v = 0; v < skin.total; v++) {
    if (skin.same[v] !== v || !by[v]) continue;
    for (let i = skin.nextAt[v]; i < skin.nextAt[v + 1]; i++)
      if (!by[skin.next[i]]) {
        ring.push(v);
        break;
      }
  }
  for (const v of ring) by[v] = 0;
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
    let round = ~0; // (the garments covering all of its rim so far)
    // (The whole patch, open or not: stopped short, its rest would seem a patch of its own, bounded by this one.)
    for (let k = 0; k < patch.length; k++) {
      const v = patch[k];
      if (skin.open[v] || patch.length > ENCLOSED) open = true;
      for (let i = skin.nextAt[v]; i < skin.nextAt[v + 1]; i++) {
        const w = skin.next[i];
        if (covered[w]) round &= by[w];
        if (covered[w] || seen[w]) continue;
        seen[w] = 1;
        patch.push(w);
      }
    }
    if (!open && round) for (const v of patch) filled[v] = 1;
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

/** A fabric's three pictures, shared, repeating once every so many metres of cloth (looks.js REALISTIC_FABRICS). */
function fabricMaps([name, , tile]) {
  const maps = {
    map: texture(`realistic-fabric-${name}-colour`),
    normalMap: texture(`realistic-fabric-${name}-normal`, null, true),
    roughnessMap: texture(`realistic-fabric-${name}-rough`, null, true),
  };
  for (const map of Object.values(maps))
    if (map.wrapS !== RepeatWrapping) {
      map.wrapS = RepeatWrapping;
      map.wrapT = RepeatWrapping;
      map.repeat.set(CLOTH_UV_METRES / tile, CLOTH_UV_METRES / tile);
      map.needsUpdate = true;
    }
  return maps;
}

/**
 * `material` drawn with its garment's detail picture (make_realistic.py, detail.py: its hems, bands, seams and
 * stitching), on the mesh's second texture coordinates: red, how much light reaches the cloth, as its occlusion
 * (what a saved file keeps too); green, how high the cloth stands, as a bump over the fabric's own weave; blue,
 * where thread lies on top, in its thread's colour (gold on denim, else a little darker than the cloth).
 */
function withDetail(material, garment) {
  const detail = texture(`realistic-cloth-${garment.name}-detail`, null, true);
  detail.channel = 1;
  material.aoMap = detail;
  material.aoMapIntensity = DETAIL_SHADE;
  material.bumpMap = detail;
  material.bumpScale = DETAIL_BUMP;
  const thread = GOLD_THREAD.has(garment.fabric[0])
    ? new Color().setHex(GOLD, SRGBColorSpace)
    : new Color().setHex(garment.colour, SRGBColorSpace).multiplyScalar(THREAD_SHADE);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.threadColour = { value: thread };
    shader.fragmentShader = `uniform vec3 threadColour;\n${shader.fragmentShader}`
      // (Height from the picture's green: three reads a bump map's red.)
      .replace("#include <bumpmap_pars_fragment>", ShaderChunk.bumpmap_pars_fragment.replaceAll(").x", ").y"))
      // (The bump over the fabric's normal map: three draws one or the other.)
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nnormal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );",
      )
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, threadColour, texture2D( bumpMap, vBumpMapUv ).z );",
      );
  };
  material.customProgramCacheKey = () => "realistic-cloth-detail";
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
  const skinOfCovered = (hidden) =>
    skinCloud(
      skin.meshes.map((mesh) => ({
        ...shaped.get(mesh),
        keep: (_x, _y, _z, v) => Boolean(covered.get(mesh)?.[v]) === hidden,
      })),
    );
  const skinCloudNow = skinOfCovered(false);
  const hiddenCloud = skinOfCovered(true);
  const under = []; // the clouds of the garments already worn, for the next to keep off
  const meshes = [];
  const owned = [];
  const springs = [];
  const dressed = [];
  const names = bones.map((bone) => bone.name);
  const heightOf = (name) => rig.get(name)?.getWorldPosition(new Vector3()).y;
  const [hip, knee] = [heightOf("thigh_l"), heightOf("calf_l")];
  const centre = rig.get("pelvis")?.getWorldPosition(new Vector3());
  for (const garment of garments) {
    const { kit } = garment;
    const position = kit.position.slice();
    carry(position, kit.tied, moved, 1);
    // (Any skin under the garment counts here: there's no hole in what's hidden for a point to be misjudged by. The
    // push evened over the cloth round it, as for a garment under it below: a nipple or the navel's rim pushed
    // the cloth out over it point by point, a small bump that showed through.)
    if (hiddenCloud) {
      const before = position.slice();
      keepClear(position, hiddenCloud, LAYER_CLEAR[garment.layer] - SINK);
      evenPush(kit, before, position);
    }
    if (skinCloudNow) keepClear(position, skinCloudNow, LAYER_CLEAR[garment.layer], CLEAR_REACH);
    // (Pushed out over what's under it, the push evened over the cloth round it, as cloth drapes over a band, and
    // then out once more where that left a point under: pushed point by point, a hem over a waistband zigzagged.)
    if (under.length) {
      const before = position.slice();
      for (const cloud of under) keepClear(position, cloud, OVER_CLOTH, CLEAR_REACH);
      evenPush(kit, before, position);
      for (const cloud of under) keepClear(position, cloud, OVER_CLOTH, CLEAR_REACH);
    }
    // (A seam's two copies of a point where they're one: its cloth and trim stay sewn together.)
    for (let p = 0; p < kit.count; p++)
      if (kit.same[p] !== p) for (let c = 0; c < 3; c++) position[p * 3 + c] = position[kit.same[p] * 3 + c];
    const cloud = skinCloud([{ position, normal: kit.normal, keep: () => true }], 0);
    if (cloud) under.push(cloud);
    let { skinIndex, skinWeight } = weightsOf(kit, joint, weight, bones);
    // A skirt's cloth under the waist on chains from the hips, weighted to them by how far under the waist it
    // hangs and where round the hips it is (hair.js hangPlan); the chains' bones placed in it as it rests here.
    // (Cloth that moves mostly with the buttocks' springs is on the body, as much as the hips' and legs' is.)
    const plan =
      HANGING.has(garment.name) && skirt?.on && centre && hip !== undefined && knee !== undefined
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
              title: REALISTIC_CLOTHES.find(([name]) => name === garment.name)?.[1] ?? garment.name,
            },
          )
        : null;
    const chains = plan ? rigChains(plan, { joints: names }, position, rig) : null;
    if (chains) {
      const own = { skinIndex, skinWeight };
      ({ skinIndex, skinWeight } = swingWeights(kit, own, plan));
      // (Each chain swings towards where the skin would carry its cloth, not straight down from the hips: a fitted
      // skirt lies on the thighs of a seated figure and is stretched over the buttocks in a crouch.)
      chains.springs.forEach((spring, c) =>
        springs.push({
          ...spring,
          joint: jointAt(CLOTH_JOINT, skirt.amount),
          meets: "cloth",
          ring: chains,
          follows: plan.chains[c].bands
            .slice(1)
            .map((band, k) => followOf(band, own, bones, inverses, spring.bones[k + 1])),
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
    for (const mesh of kit.meshes) {
      const geometry = new BufferGeometry();
      const count = mesh.geometry.attributes.position.count;
      geometry.setAttribute(
        "position",
        new BufferAttribute(position.slice(mesh.start * 3, (mesh.start + count) * 3), 3),
      );
      for (const name of ["normal", "uv", "uv1"])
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
      const colour = new Color().setHex(garment.colour, SRGBColorSpace);
      if (mesh.part === "trim") colour.multiplyScalar(TRIM_SHADE);
      const material = new MeshStandardMaterial({
        name: `cloth_${garment.name}${mesh.part === "trim" ? "_trim" : ""}`,
        color: colour,
        ...maps,
        // (glTF texture coordinates, and no tangents on the mesh: the map's up is the other way, as for the skin.)
        normalScale: new Vector2(1, -1),
        roughness: 1,
        metalness: 0,
        side: DoubleSide,
      });
      if (geometry.attributes.uv1) withDetail(material, garment);
      const drawn = new SkinnedMesh(geometry, material);
      drawn.name = `cloth-${garment.name}${mesh.part === "trim" ? "-trim" : ""}`;
      drawn.frustumCulled = false; // (its box is the rest pose's; an animation moves it out of it)
      root.add(drawn);
      drawn.bind(new Skeleton(...skeleton), new Matrix4());
      meshes.push(drawn);
      owned.push(() => {
        geometry.dispose();
        material.dispose();
      });
    }
  }
  return { meshes, springs, dressed, dispose: () => owned.forEach((letGo) => letGo()) };
}

/**
 * How far each point of a garment (`kit`) was pushed, from `before` to `position`, evened out with the cloth round
 * it PUSH_EVEN times, in place: a push at one point is shared out over its neighbours, so cloth over a band rises
 * to it and falls from it smoothly.
 */
function evenPush(kit, before, position) {
  let push = Float32Array.from(position, (value, i) => value - before[i]);
  for (let pass = 0; pass < PUSH_EVEN; pass++) {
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
 * Where the skin would carry a chain's joint (springs.js `follows`): the joint `tip` as it rests, and the bones
 * that would carry it, each with its inverse bind matrix and its share: the weights the cloth round it (`band`)
 * has of its own (`own`, weightsOf's, on `bones`), added up, at most four. Null for a band with no cloth in it.
 */
function followOf(band, own, bones, inverses, tip) {
  if (!band.length || !tip) return null;
  const sum = new Map();
  for (const p of band)
    for (let c = 0; c < 4; c++) {
      const w = own.skinWeight[p * 4 + c];
      if (w) sum.set(own.skinIndex[p * 4 + c], (sum.get(own.skinIndex[p * 4 + c]) ?? 0) + w);
    }
  const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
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
 * bones a point. Gives { skinIndex, skinWeight }.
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
  return { skinIndex, skinWeight };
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
