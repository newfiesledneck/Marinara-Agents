// A bust that moves: a spring bone in each breast, as VRoid models have, so the chest sways a little as the
// body turns and settles, and an arm pressing on it pushes it up, aside or in. What's worn over it moves with
// it, so nothing clips.
//
// - Where: realistic-physics.js finds each breast from the body's `breasts` key, and the ball that fills it best
//   while staying under the skin (`ballIn`), which the arms press on. A chest that stands out less than a small
//   bust does (realistic-physics.js `SOFT.bust.least`) gets none.
// - The bones (`rigBust`): `breast_l` and `breast_r` under the middle chest (spine_02), from deep in the chest
//   to the middle of that ball, and a tip there (`breast_l_tip`). springs.js swings them, and keeps the ball
//   out of the arms' colliders: an arm pressing on it turns the bone, so the breast is pushed up or aside,
//   and in the maker's preview it is squashed in as well.
// - The weights (`bustWeights`): round each front, a share of a point's middle and upper chest weight
//   (spine_02 and spine_03) goes over onto its side's bone, all of it near the front and easing to none at
//   the edge. The skin and underwear take it from where they are; the clothes over them take the share of the
//   skin nearest them, so they move together.
// - Rest: the bones are placed where the body rests, so nothing moves until the chest does.
import { Bone, Matrix4, Quaternion, Vector3 } from "three";

/**
 * How a bust is weighted and rigged: `reach` (metres round each breast's front that move with it, from the
 * front, seen from ahead), `full` (metres round the front that move with it wholly), `behind` (metres behind
 * the ball's middle the bone turns from), `chest` (the bones whose weight goes over: the middle and upper
 * chest) and `parent` (the bones' parent, the middle chest, which most of that weight is on).
 */
export const BUST = {
  reach: 0.085,
  full: 0.03,
  behind: 0.1,
  chest: ["spine_02", "spine_03"],
  parent: "spine_02",
};

/**
 * The ball that fills a breast best and stays under the skin: { middle, radius }. Of the balls whose middles
 * lie round and behind its `front` (a coarse grid, then a fine one about the best), each as big as reaches
 * the nearest point of `around` (the skin about the breast, so it stays under that too), the one that leaves
 * least room between it and `breast` (the breast's own skin, in front of the breastbone). Both are points.
 */
export function ballIn(front, breast, around) {
  const place = new Vector3();
  let best = { gap: Infinity, middle: front.clone(), radius: 0.01 };
  const tryAt = (x, y, z) => {
    place.set(x, y, z);
    let radius = Infinity;
    for (const point of around) radius = Math.min(radius, place.distanceTo(point));
    let gap = 0;
    for (const point of breast) gap += place.distanceTo(point) - radius;
    if (radius > 0.01 && gap < best.gap) best = { gap, middle: place.clone(), radius };
  };
  for (let dx = -0.02; dx <= 0.0201; dx += 0.01)
    for (let dy = -0.06; dy <= 0.0201; dy += 0.01)
      for (let dz = 0.01; dz <= 0.1201; dz += 0.01) tryAt(front.x + dx, front.y + dy, front.z - dz);
  const coarse = best.middle.clone();
  for (let dx = -0.006; dx <= 0.0061; dx += 0.003)
    for (let dy = -0.006; dy <= 0.0061; dy += 0.003)
      for (let dz = -0.006; dz <= 0.0061; dz += 0.003) tryAt(coarse.x + dx, coarse.y + dy, coarse.z + dz);
  return { middle: best.middle, radius: best.radius };
}

const TRACE = 0.05; // a weight small enough to drop for the bust's bone
/**
 * The weights of a mesh (`index`, `weight`: four a point, naming `joints`) with some of its chest weight
 * (BUST.chest) moved onto the bust's bones, as `amountOf` says: (i, own) → [side (0 left, 1 right), weight]. The bones are numbered from `first` (left, its tip, right, its tip). A point whose weights are
 * full (four bones) and on a bone in `still` (those stretched or moved for this avatar, which would move it at
 * rest) keeps its weights. { skinIndex, skinWeight (new arrays), shares ([left, right]: the share of each
 * point's chest weight that went onto each side) }, or null if nothing of it lies over the bust.
 */
export function bustWeights(index, weight, joints, first, amountOf, still = new Set()) {
  const chest = BUST.chest.map((name) => joints.indexOf(name)).filter((at) => at >= 0);
  if (!chest.length) return null;
  const count = index.length / 4;
  const skinIndex = Uint16Array.from(index);
  const skinWeight = Float32Array.from(weight);
  const shares = [new Float32Array(count), new Float32Array(count)];
  let changed = false;
  for (let i = 0; i < count; i++) {
    let own = 0;
    for (let c = 0; c < 4; c++) if (chest.includes(index[i * 4 + c])) own += weight[i * 4 + c];
    if (!own) continue;
    const [side, amount] = amountOf(i, own);
    if (amount < 1e-4) continue;
    const share = amount / own;
    for (let c = 0; c < 4; c++) if (chest.includes(skinIndex[i * 4 + c])) skinWeight[i * 4 + c] *= 1 - share;
    let moved = amount;
    // (Its bone takes an empty place; or, when none is left, the least one's if that one is a trace (dropping
    // more would change how the point bends as the arms move); or else, when it's on both chest bones, the
    // smaller one's, whose weight goes over to the other: it bends a little more with the middle chest or the
    // upper one, where left behind it would tear from the points about it as the bust moved. Dropping one a
    // stretch or a moved joint shapes would move it at rest, so then the point keeps its weights.)
    let place = -1;
    for (let c = 0; c < 4 && place < 0; c++) if (!skinWeight[i * 4 + c]) place = c;
    if (place < 0) {
      if ([0, 1, 2, 3].some((c) => still.has(joints[index[i * 4 + c]]))) {
        skinWeight.set(weight.subarray(i * 4, i * 4 + 4), i * 4);
        continue;
      }
      place = 0;
      for (let c = 1; c < 4; c++) if (skinWeight[i * 4 + c] < skinWeight[i * 4 + place]) place = c;
      const pair = [0, 1, 2, 3].filter((c) => chest.includes(skinIndex[i * 4 + c]));
      if (skinWeight[i * 4 + place] <= TRACE) {
        const total = 1 - skinWeight[i * 4 + place];
        for (let c = 0; c < 4; c++) skinWeight[i * 4 + c] /= total;
        moved /= total;
      } else if (pair.length === 2) {
        const [keep, give] = skinWeight[i * 4 + pair[0]] >= skinWeight[i * 4 + pair[1]] ? pair : [pair[1], pair[0]];
        skinWeight[i * 4 + keep] += skinWeight[i * 4 + give];
        place = give;
      } else {
        skinWeight.set(weight.subarray(i * 4, i * 4 + 4), i * 4);
        continue;
      }
    }
    skinIndex[i * 4 + place] = first + side * 2;
    skinWeight[i * 4 + place] = moved;
    shares[side][i] = share;
    changed = true;
  }
  return changed ? { skinIndex, skinWeight, shares } : null;
}

// (A bone's own axes as the bust's stand: y forward along the bone, x to the figure's left, z down.)
const FACING = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);

/**
 * The bones for `bust` on one avatar, under its middle chest (`bones`, built, in the bind pose): each from
 * BUST.behind behind the middle of its breast's ball to that middle, and a tip there; each bone's own y axis
 * along it. { bones (left, its tip, right, its tip), inverses (each one's inverse bind matrix), springs:
 * [{ name, bones, radius (its ball's), squash }] }; the bones are added to `bones`.
 */
export function rigBust(bust, bones) {
  const chest = bones.get(BUST.parent);
  chest.updateMatrixWorld(true);
  const facing = chest.getWorldQuaternion(new Quaternion()).invert().multiply(FACING);
  const made = [];
  const springs = [];
  for (const { side, middle, radius } of bust.sides) {
    const base = new Bone();
    base.name = `breast_${side}`;
    base.userData.squashes = true; // (figure.js restPose puts its size back: springs.js squashes it)
    chest.add(base);
    base.position.copy(chest.worldToLocal(middle.clone().setZ(middle.z - BUST.behind)));
    base.quaternion.copy(facing);
    base.updateMatrixWorld(true);
    const tip = new Bone();
    tip.name = `breast_${side}_tip`;
    base.add(tip);
    tip.position.copy(base.worldToLocal(middle.clone()));
    tip.updateMatrixWorld(true);
    for (const bone of [base, tip]) bones.set(bone.name, bone);
    made.push(base, tip);
    springs.push({ name: `Bust (${side === "l" ? "left" : "right"})`, bones: [base, tip], radius, squash: true });
  }
  return { bones: made, inverses: made.map((bone) => new Matrix4().copy(bone.matrixWorld).invert()), springs };
}
