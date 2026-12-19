// Accessories from the packs (packs.js) on the Realistic body: glasses, masks, earrings, circlets, antlers… each
// fitted in Blender to the body as it's built (assets/scripts/make_accessories.py) and worn as a look says
// (looks.js realAccessories). Here each is carried as the sliders move the skin, as the race's horns are
// (realistic-parts.js): a rigid piece (`kind` "rigid") moves whole with the skin under each of its roots, so a pair
// of earrings moves apart as the head widens and glasses stay on the nose; one that lies on the skin ("hug", a
// mask) is carried point by point by the skin nearest it, the face's moves too, so a mask opens with the mouth.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  MeshStandardMaterial,
  SRGBColorSpace,
  Uint16BufferAttribute,
} from "three";
import { CARRY_NEAREST, carry, nearestOf } from "./carry.js";
import { FACE_MOVES } from "./face.js";
import { geometryOf, loadUrl, texture } from "./kitfiles.js";
import { wornAccessories } from "./looks.js";
import { ACCESSORIES } from "./packs.js";
import { byRoots, skinMoveAt } from "./realistic-parts.js";

/**
 * The accessories `look` wears that an installed pack has, made for this body: { made: [{ id, geometry, material,
 * joints, moves (the face's moves, as morph attributes: a hugging piece's) }], ceilings (the hats' insides, for the
 * hair to go under: hatCeiling) }. `skin`: the head's skin as built and as shaped ({ base, shaped }); `grow`: how
 * much larger the head is made (a rigid piece grows round its roots by it); `faceMove(key)`: the head's skin's move
 * for one of the face's moves (FACE_MOVES), every vertex; `centre`: the head's middle, [x, y, z]; `around`: the
 * head's and torso's skin together, for a hugging piece that reaches the shoulders (a hood, a veil): { base, shaped,
 * index, weight (each vertex's four joints and weights), joints (the body's), faces (how many of its first
 * vertices are the head's, which the face moves) }.
 */
export async function accessoriesFor(look, skin, grow, faceMove, centre, around) {
  const made = [];
  const ceilings = [];
  for (const { id, side } of wornAccessories(look)) {
    const entry = ACCESSORIES.get(id);
    if (!entry) continue;
    // (A piece made for one side, worn on the other, or on both: mirrored across the middle. mirrorPiece.)
    const ways = !entry.sided || !side || side === entry.sided ? [false] : side === "both" ? [false, true] : [true];
    let file;
    try {
      file = await loadUrl(entry.url);
    } catch {
      continue; // (A pack's bundle that can't be read: the piece isn't drawn, as if its pack weren't there.)
    }
    for (const [source, mirrored] of file.meshes
      .filter((each) => each.piece === id)
      .flatMap((each) => ways.map((way) => [each, way]))) {
      const mesh = mirrored ? mirrorPiece(source) : source;
      const geometry = mirrored ? mesh.geometry : geometryOf(mesh);
      const position = geometry.attributes.position.array.slice();
      let moves = [];
      let grip = null;
      let joints = mirrored ? file.joints.map(otherSide) : file.joints;
      const own = new BufferGeometry();
      for (const name of ["normal", "uv", "skinIndex", "skinWeight"])
        if (geometry.attributes[name]) own.setAttribute(name, geometry.attributes[name]);
      if (mesh.kind === "hug") {
        // (Every point carried by the skin nearest it, as the clothes are: the sliders' moves, then the face's; and
        // bound as that skin is, so a hood's sides move with the neck and shoulders as the head turns.)
        const tied = nearestOf(position, around.base);
        const moved = new Float32Array(around.base.length);
        for (let i = 0; i < moved.length; i++) moved[i] = around.shaped[i] - around.base[i];
        carry(position, tied, moved, 1);
        moves = FACE_MOVES.map((key) => {
          const face = faceMove(key);
          const all = new Float32Array(around.base.length);
          all.set(face.subarray(0, Math.min(face.length, around.faces * 3)));
          const each = new Float32Array(position.length);
          carry(each, tied, all, 1);
          const attribute = new BufferAttribute(each, 3);
          attribute.name = key;
          return attribute;
        });
        const count = position.length / 3;
        const index = new Uint16Array(count * 4);
        const weight = new Float32Array(count * 4);
        for (let p = 0; p < count; p++) {
          const v = tied.ids[p * CARRY_NEAREST];
          index.set(around.index.subarray(v * 4, v * 4 + 4), p * 4);
          weight.set(around.weight.subarray(v * 4, v * 4 + 4), p * 4);
        }
        own.setAttribute("skinIndex", new Uint16BufferAttribute(index, 4));
        own.setAttribute("skinWeight", new BufferAttribute(weight, 4));
        joints = around.joints;
      } else if (file.joints[geometry.attributes.skinIndex?.getComponent(0, 0) ?? -1] === "Head") {
        // (On the head: moved whole with the head's skin under each root, grown with the head, and given the face's
        // moves there, so a lip ring goes with the lip and a nose stud with the nose.)
        const side = byRoots(position, mesh.roots ?? [], skin.base, skin.shaped, grow);
        moves = rootFaceMoves(mesh.roots ?? [], side, skin.base, faceMove);
      } else {
        // (A bracelet, an anklet, a navel stud, something held: moved whole with the skin under its roots. A held
        // thing's grip line goes with it, for the hand to close round: figure.js holdInFist.)
        byRoots(position, mesh.roots ?? [], around.base, around.shaped);
        if (mesh.grip) {
          grip = Float32Array.from(mesh.grip.flat());
          byRoots(grip, mesh.roots ?? [], around.base, around.shaped);
        }
      }
      own.setAttribute("position", new BufferAttribute(position, 3));
      own.setIndex(geometry.index);
      // (A tail's middle line, moved as its root was: the maker hangs a swinging chain on it. realistic-physics.js
      // wearTail.)
      const rootMove =
        mesh.centreline && mesh.roots?.[0] ? skinMoveAt(mesh.roots[0], around.base, around.shaped) : null;
      const centreline = rootMove ? mesh.centreline.map((point) => point.map((value, c) => value + rootMove[c])) : null;
      made.push({
        id: mirrored ? `${id}-other` : id,
        geometry: own,
        material: materialOf(mesh, file, id),
        joints,
        moves,
        centreline,
        slot: entry.slot,
        grip,
      });
      // (A hat the hair goes under, rather than one that leaves it out: pressHair.)
      if (entry.slot === "head" && !entry.hides.includes("hair"))
        ceilings.push(hatCeiling(position, geometry.index.array, centre));
    }
  }
  return { made, ceilings };
}

/** A bone's name on the other side (upperarm_l ↔ upperarm_r); one in the middle as it is. */
const otherSide = (name) => name.replace(/_([lr])(?=$|_)/u, (_, side) => (side === "l" ? "_r" : "_l"));

/**
 * A pack's mesh mirrored across the body's middle (x to -x), for a piece worn on the other side: its points, normals
 * and roots turned over, its triangles wound the other way so they face out; its bones are swapped where it's bound
 * (otherSide). Gives a mesh like the bundle's, with its geometry made (`geometry`).
 */
function mirrorPiece(mesh) {
  const geometry = geometryOf(mesh);
  const flip = (name) => {
    const attribute = geometry.attributes[name];
    if (!attribute) return;
    const values = attribute.array.slice();
    for (let i = 0; i < values.length; i += 3) values[i] = -values[i];
    geometry.setAttribute(name, new BufferAttribute(values, 3));
  };
  flip("position");
  flip("normal");
  const index = geometry.index.array.slice();
  for (let t = 0; t + 2 < index.length; t += 3) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]];
  geometry.setIndex(new BufferAttribute(index, 1));
  const turn = (points) => points?.map(([x, y, z]) => [-x, y, z]);
  return { ...mesh, geometry, roots: turn(mesh.roots ?? []), grip: turn(mesh.grip), centreline: turn(mesh.centreline) };
}

const ROOT_TIES = 4; // the head's skin points nearest a root that a rigid piece takes the face's moves from

/**
 * A rigid piece's face moves (FACE_MOVES, as morph attributes; none where the face doesn't move it): each of its parts
 * (`side`: which of `roots` each point goes with) moved whole as the head's skin (`head`, as built) moves at its root.
 */
function rootFaceMoves(roots, side, head, faceMove) {
  if (!roots.length) return [];
  const ties = roots.map((root) => {
    const near = [];
    for (let v = 0; v < head.length / 3; v++) {
      const d = Math.hypot(head[v * 3] - root[0], head[v * 3 + 1] - root[1], head[v * 3 + 2] - root[2]);
      if (near.length < ROOT_TIES || d < near.at(-1)[1]) {
        near.push([v, d]);
        near.sort((a, b) => a[1] - b[1]);
        if (near.length > ROOT_TIES) near.pop();
      }
    }
    const total = near.reduce((sum, [, d]) => sum + 1 / (d + 1e-4), 0);
    return near.map(([v, d]) => [v, 1 / (d + 1e-4) / total]);
  });
  return FACE_MOVES.flatMap((key) => {
    const whole = faceMove(key);
    const at = ties.map((tie) =>
      [0, 1, 2].map((c) => tie.reduce((sum, [v, share]) => sum + whole[v * 3 + c] * share, 0)),
    );
    if (at.every((move) => Math.hypot(...move) < 1e-5)) return [];
    const moves = new Float32Array(side.length * 3);
    for (let p = 0; p < side.length; p++) moves.set(at[side[p]], p * 3);
    const attribute = new BufferAttribute(moves, 3);
    attribute.name = key;
    return [attribute];
  });
}

/**
 * A piece's material as its bundle says (scripts/build-3d-avatar-maker-packs.mjs): its picture (`texture`, in the
 * bundle's `pictures`) or its colour, how rough and how metal it is, and its clear parts: `alpha` "mask" (cut out:
 * a lens's frame) or "blend" (see-through: a lens).
 */
function materialOf(mesh, file, id) {
  const colour = Number.isInteger(mesh.colour) ? mesh.colour : 0xffffff;
  return new MeshStandardMaterial({
    name: `acc-${id}`,
    color: new Color().setHex(colour, SRGBColorSpace),
    map: mesh.texture ? texture(mesh.texture, file.pictures) : null,
    roughness: Number.isFinite(mesh.rough) ? mesh.rough : 0.6,
    metalness: Number.isFinite(mesh.metal) ? mesh.metal : 0,
    opacity: Number.isFinite(mesh.opacity) ? mesh.opacity : 1,
    transparent: mesh.alpha === "blend",
    depthWrite: mesh.alpha !== "blend",
    alphaTest: mesh.alpha === "mask" ? 0.5 : 0,
    side: mesh.alpha ? DoubleSide : FrontSide,
  });
}

// ── Hair under a hat: the hat keeps its own size and the hair moves to fit under it ──
const CEILING_AROUND = 96; // the hat's inside, mapped in this many directions round the head
const CEILING_UP = 48; // and this many from straight down to straight up
const HAIR_UNDER = 0.004; // metres the hair is kept inside the hat's inside
const HAIR_EASE = 0.05; // metres along a strand over which the hair coming out under a hat eases back to where it lay

/** A direction's cell in the hat's map (hatCeiling): from `centre` towards (dx, dy, dz), `length` long. */
const cellOf = (dx, dy, dz, length) => {
  const around = Math.floor(((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * CEILING_AROUND) % CEILING_AROUND;
  const up = Math.min(CEILING_UP - 1, Math.floor(((Math.asin(dy / length) + Math.PI / 2) / Math.PI) * CEILING_UP));
  return up * CEILING_AROUND + around;
};

const CEILING_STEP = 0.004; // metres between the points a hat's triangles are walked in, to map its whole surface

/**
 * A hat's inside, for the hair to be pressed under it (pressHair): seen from `centre` (the head's middle), how far
 * the hat's nearest surface is in each direction (its inner side), or none where the hat isn't (below its brim). Its
 * triangles (`index`) are walked every CEILING_STEP, so a large one counts all over. A direction its surface just
 * misses, with the hat all round it, counts as covered.
 */
export function hatCeiling(position, index, centre) {
  const near = new Float32Array(CEILING_AROUND * CEILING_UP).fill(Infinity);
  const mark = (x, y, z) => {
    const [dx, dy, dz] = [x - centre[0], y - centre[1], z - centre[2]];
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-6) return;
    const cell = cellOf(dx, dy, dz, length);
    near[cell] = Math.min(near[cell], length);
  };
  const corner = (v) => [position[v * 3], position[v * 3 + 1], position[v * 3 + 2]];
  for (let t = 0; t + 2 < index.length; t += 3) {
    const [a, b, c] = [corner(index[t]), corner(index[t + 1]), corner(index[t + 2])];
    const longest = Math.max(
      Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
      Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2]),
      Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]),
    );
    const steps = Math.max(1, Math.ceil(longest / CEILING_STEP));
    for (let i = 0; i <= steps; i++)
      for (let j = 0; j <= steps - i; j++) {
        const [u, w] = [i / steps, j / steps];
        mark(
          a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w,
          a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w,
          a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * w,
        );
      }
  }
  // (Gaps between the hat's points filled from the cells round them, when most of those are the hat.)
  const filled = near.slice();
  for (let up = 0; up < CEILING_UP; up++)
    for (let around = 0; around < CEILING_AROUND; around++) {
      const cell = up * CEILING_AROUND + around;
      if (near[cell] < Infinity) continue;
      const round = [];
      for (let du = -1; du <= 1; du++)
        for (let da = -1; da <= 1; da++) {
          if ((!du && !da) || up + du < 0 || up + du >= CEILING_UP) continue;
          const other = near[(up + du) * CEILING_AROUND + ((around + da + CEILING_AROUND) % CEILING_AROUND)];
          if (other < Infinity) round.push(other);
        }
      if (round.length >= 5) filled[cell] = Math.min(...round);
    }
  return { centre, near: filled };
}

/**
 * Hair pressed under the hats worn (`ceilings`, hatCeiling each): each point of each strand (`order`: drape.js
 * strandOrder, root to tip) that lies outside a hat's inside is moved in towards the head's middle until it's
 * HAIR_UNDER inside it, and the strand where it comes out under the brim eases back to where it lay over
 * HAIR_EASE, so it falls from under the hat rather than standing out round it.
 */
export function pressHair(position, { order, points, strands }, ceilings) {
  if (!ceilings.length) return;
  const move = [0, 0, 0];
  for (let s = 0; s + 1 < strands.length; s++) {
    move.fill(0);
    let last = null;
    for (let p = strands[s]; p < strands[s + 1]; p++) {
      const ids = [];
      for (let k = points[p]; k < points[p + 1]; k++) ids.push(order[k]);
      const at = [0, 1, 2].map((c) => ids.reduce((sum, v) => sum + position[v * 3 + c], 0) / ids.length);
      // (Easing back from the last press, by how far along the strand this point is.)
      if (last) {
        const along = Math.hypot(at[0] - last[0], at[1] - last[1], at[2] - last[2]);
        const keep = Math.exp(-along / HAIR_EASE);
        for (let c = 0; c < 3; c++) move[c] *= keep;
      }
      last = at;
      const moved = at.map((value, c) => value + move[c]);
      for (const { centre, near } of ceilings) {
        const d = [0, 1, 2].map((c) => moved[c] - centre[c]);
        const length = Math.hypot(...d);
        if (length < 1e-6) continue;
        const inside = near[cellOf(d[0], d[1], d[2], length)] - HAIR_UNDER;
        if (length <= inside) continue;
        for (let c = 0; c < 3; c++) {
          const to = centre[c] + (d[c] * inside) / length;
          move[c] += to - moved[c];
          moved[c] = to;
        }
      }
      for (const v of ids) for (let c = 0; c < 3; c++) position[v * 3 + c] += move[c];
    }
  }
}
