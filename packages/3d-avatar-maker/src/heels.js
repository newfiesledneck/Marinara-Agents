// Shoes on a heel (the shoes family's Heel option, realistic-cut.js variantOf `heel`).
//
// In a heel the foot stands on its toes: the ankle turned toes-down until the sole under the heel is the heel's
// height over the floor, and the toes turned back up by as much, so they lie flat on it. That pose is made the figure's
// rest (as figure.js gripHands makes a grip its rest), so the preview's stand and every motion start from it
// (motions.js measures where the feet rest from the rest pose), and a saved file rests in it too: a .glb's bones are
// saved as they rest, and a .vrm bakes its T-pose from the rest pose, feet and all. The Engine's 3D Avatars agent turns
// only the hips, spine, neck, head and arms, so in a chat the feet stay on their heels.
//
// The shoe itself is the one the family has without a heel: its cloth is weighted as the foot's skin is, so the pose
// bends it with the foot, its sole under the toes flat on the floor and under the heel lifted, curving between. The
// heel is modelled here once the foot is posed, from the sole's underside straight down to the floor under the toes,
// so it stands on the floor on any build, and it's weighted wholly to the foot's bone. Then the figure is stood again
// on the lowest point of all it wears: the heel's tip and the sole under the toes.
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Matrix3,
  Matrix4,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from "three";
import { restPose, turnInWorld } from "./figure.js";

/**
 * Each heel shape: its half widths across and along the foot at its top and at its tip (metres), how square it is
 * round (a superellipse's power: 2 round, more squarer), how far forward of its top's middle its tip is, and how its
 * width comes down (`flare` 1 straight; more, wide at the top and narrowing fast, as a stiletto does).
 */
export const HEEL_SHAPES = {
  block: { top: [0.025, 0.026], tip: [0.021, 0.02], square: 4, ahead: 0.004, flare: 1 },
  stiletto: { top: [0.022, 0.024], tip: [0.005, 0.005], square: 2.4, ahead: 0.012, flare: 2.6 },
};
const SEAT = 0.031; // metres forward of the sole's back the middle of a heel's top is
const HEEL_REGION = 0.07; // metres forward of the shoe's back its sole counts as the heel's seat
const SOLE_LOW = 0.012; // metres over a sole's lowest point its points count as the sole (its underside and side)
const SEAT_NEAR = 0.008; // metres across within which the sole's lowest point is its underside over a point
const SUNK = 0.004; // metres a heel's top goes up into the sole, so no gap shows between them
const AROUND = 28; // points round a heel
const RINGS = 10; // rings from its top to its tip
const MOST_TURN = 1.2; // radians the ankle turns at most…
const TURN_STEPS = 16; // …found in this many halvings

/**
 * The figure (figure.js standFigure, standing as built) on the heels of the shoes in `heels` (realistic-clothes.js
 * wear's: each { height, shape, name, colour, meshes (the shoe's cloth as drawn) }): its feet posed on them and made
 * its rest, a heel modelled under each, and the figure stood on them. Gives a function that lets the heels go.
 */
export function wearHeels(figure, heels) {
  const heel = heels[0];
  const shape = HEEL_SHAPES[heel.shape] ?? HEEL_SHAPES.block;
  const shoes = heel.meshes.filter((mesh) => mesh.isSkinnedMesh);
  restPose(figure);
  const nodes = figure.humanoid;
  const middle = nodes.hips.getWorldPosition(new Vector3()).x;
  // (The shoes' points where they rest, in the world, each knowing its mesh and number to be skinned again.)
  const placeOf = (mesh, v) => mesh.getVertexPosition(v, new Vector3()).applyMatrix4(mesh.matrixWorld);
  const points = [];
  for (const mesh of shoes)
    for (let v = 0; v < mesh.geometry.attributes.position.count; v++)
      points.push(Object.assign(placeOf(mesh, v), { mesh, v }));
  const made = [];
  figure.heeled = { height: heel.height, shape: heel.shape, turn: {} };
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ]) {
    const foot = nodes[`${side}Foot`];
    const toes = nodes[`${side}Toes`];
    const own = points.filter((point) => Math.sign(point.x - middle) === sign);
    if (!foot || !toes || !own.length) continue;
    const ankle = foot.getWorldPosition(new Vector3());
    const ball = toes.getWorldPosition(new Vector3());
    const ahead = ball.clone().sub(ankle).setY(0).normalize();
    // (Turned about this, the toes go down: up × ahead.)
    const axis = new Vector3(ahead.z, 0, -ahead.x).normalize();
    const along = (point) => point.clone().sub(ankle).dot(ahead);
    // (The sole's points, its underside and side, as it rests flat: under the heel, and under the toes past the ball of
    // the foot. Its back measured on the sole: a boot's leg reaches further back, over the calf.)
    const lowest = Math.min(...own.map((point) => point.y));
    const sole = own.filter((point) => point.y < lowest + SOLE_LOW);
    const back = Math.min(...sole.map(along));
    const seat = sole.filter((point) => along(point) < back + HEEL_REGION);
    const tread = sole.filter((point) => along(point) > along(ball));
    const across = seat.reduce((sum, point) => sum + point.clone().sub(ankle).dot(axis), 0) / seat.length;
    const [footRest, toesRest] = [foot.quaternion.clone(), toes.quaternion.clone()];
    // The foot turned toes-down by `angle` about the ankle and the toes back up by as much, and the sole measured as
    // the shoe then stands, skinned (between the heel and the toes its points are weighted to both bones, so it bends
    // there): the floor (the lowest of it under the toes), the heel's top's middle (SEAT forward of the sole's back)
    // and how high the sole is over the floor at the heel's back.
    const posed = (angle) => {
      foot.quaternion.copy(footRest);
      toes.quaternion.copy(toesRest);
      foot.updateMatrixWorld(true);
      turnInWorld(foot, axis, angle);
      turnInWorld(toes, axis, -angle);
      const under = seat.map((point) => placeOf(point.mesh, point.v));
      const floor = Math.min(...tread.map((point) => placeOf(point.mesh, point.v).y));
      const from = Math.min(...under.map(along)) + SEAT;
      const centre = ankle.clone().addScaledVector(ahead, from).addScaledVector(axis, across);
      centre.y = undersideAt(under, centre.x, centre.z);
      // (A heel's height is measured at its back, where it meets the sole, as a shoe's is.)
      const rear = ankle
        .clone()
        .addScaledVector(ahead, from - shape.top[1])
        .addScaledVector(axis, across);
      return { under, floor, centre, height: undersideAt(under, rear.x, rear.z) - floor };
    };
    // (How far: the sole at the heel's back as high over the floor as the heel is tall.)
    let [low, high] = [0, MOST_TURN];
    for (let step = 0; step < TURN_STEPS; step++) {
      const angle = (low + high) / 2;
      if (posed(angle).height < heel.height) low = angle;
      else high = angle;
    }
    const angle = (low + high) / 2;
    figure.heeled.turn[side] = angle;
    made.push({ foot, ahead, axis, ...posed(angle) });
  }
  for (const [name, bone] of figure.bones) figure.rest.set(name, bone.quaternion.clone());
  figure.root.updateMatrixWorld(true);
  // The heels, modelled as the feet now stand, then carried back to where the foot's bone puts them as built.
  const material = new MeshStandardMaterial({
    name: `cloth_${heel.name}_heel`,
    vertexColors: true,
    roughness: 0.42,
    metalness: 0,
  });
  const meshes = [];
  const skeleton = shoes[0]?.skeleton;
  const normalAt = new Vector3();
  for (const { foot, ahead, axis, under, floor, centre } of made) {
    const bone = skeleton?.bones.indexOf(foot) ?? -1;
    if (bone < 0) continue;
    const geometry = heelGeometry(shape, centre, under, ahead, axis, floor, heel.colour);
    // (From the world as posed to the mesh's own points: the foot's bone's skinning undone.)
    const unposed = new Matrix4().multiplyMatrices(foot.matrixWorld, skeleton.boneInverses[bone]).invert();
    geometry.applyMatrix4(unposed);
    const normal = geometry.attributes.normal;
    const turnBack = new Matrix3().getNormalMatrix(unposed);
    for (let v = 0; v < normal.count; v++) {
      normalAt.fromBufferAttribute(normal, v).applyMatrix3(turnBack).normalize();
      normal.setXYZ(v, normalAt.x, normalAt.y, normalAt.z);
    }
    const count = geometry.attributes.position.count;
    const joints = new Uint16Array(count * 4);
    const weights = new Float32Array(count * 4);
    for (let v = 0; v < count; v++) {
      joints[v * 4] = bone;
      weights[v * 4] = 1;
    }
    geometry.setAttribute("skinIndex", new Uint16BufferAttribute(joints, 4));
    geometry.setAttribute("skinWeight", new BufferAttribute(weights, 4));
    const drawn = new SkinnedMesh(geometry, material);
    drawn.name = `cloth-${heel.name}-heel`;
    drawn.frustumCulled = false;
    figure.root.add(drawn);
    drawn.bind(
      new Skeleton(
        skeleton.bones,
        skeleton.boneInverses.map((inverse) => inverse.clone()),
      ),
      new Matrix4(),
    );
    figure.meshes.push(drawn);
    meshes.push(drawn);
  }
  // Stood again on the lowest point of all it wears (each skinned mesh's box worked out afresh, as it's posed now).
  figure.root.updateMatrixWorld(true);
  for (const mesh of figure.root.children) if (mesh.isSkinnedMesh) mesh.computeBoundingBox();
  const lowest = new Box3().setFromObject(figure.root).min.y;
  if (Number.isFinite(lowest)) figure.root.position.y -= lowest;
  figure.root.updateMatrixWorld(true);
  for (const mesh of figure.root.children) if (mesh.isSkinnedMesh) mesh.computeBoundingBox();
  return () => {
    for (const mesh of meshes) mesh.geometry.dispose();
    material.dispose();
  };
}

/** The sole's underside over (x, z): the lowest of its points `under` within `reach` across, else the nearest. */
function undersideAt(under, x, z, reach = SEAT_NEAR) {
  let [low, nearest, near] = [Infinity, Infinity, 0];
  for (const point of under) {
    const far = Math.hypot(point.x - x, point.z - z);
    if (far < reach) low = Math.min(low, point.y);
    if (far < nearest) [nearest, near] = [far, point.y];
  }
  return Number.isFinite(low) ? low : near;
}

/**
 * A heel of `shape` in the world: its top's middle at `seat`, on the sole's underside (`under`, its points there) and
 * SUNK into it, and its tip on the floor (`floor`, a height), `ahead` along the foot and `axis` across it. Rings from
 * top to tip, closed at both ends, in the sole's `colour`.
 */
function heelGeometry(shape, seat, under, ahead, axis, floor, colour) {
  const onSeat = (x, z) => undersideAt(under, x, z) + SUNK;
  const positions = [];
  const index = [];
  const round = (value) => Math.sign(value) * Math.abs(value) ** (2 / shape.square);
  const ring = (t) => {
    const width = (k) => shape.tip[k] + (shape.top[k] - shape.tip[k]) * (1 - t) ** shape.flare;
    const middle = seat.clone().addScaledVector(ahead, shape.ahead * t);
    const start = positions.length / 3;
    for (let k = 0; k < AROUND; k++) {
      const phi = (k / AROUND) * Math.PI * 2;
      const [c, s] = [round(Math.cos(phi)), round(Math.sin(phi))];
      const x = middle.x + axis.x * width(0) * c + ahead.x * width(1) * s;
      const z = middle.z + axis.z * width(0) * c + ahead.z * width(1) * s;
      const top = onSeat(x, z);
      positions.push(x, top + (floor - top) * t, z);
    }
    return start;
  };
  // (Its sides: rings closer together near the tip, where a stiletto narrows fastest.)
  const rings = Array.from({ length: RINGS + 1 }, (_, r) => ring(1 - (1 - r / RINGS) ** 1.4));
  for (let r = 0; r < RINGS; r++)
    for (let k = 0; k < AROUND; k++) {
      const [a, b] = [rings[r] + k, rings[r] + ((k + 1) % AROUND)];
      const [c, d] = [rings[r + 1] + k, rings[r + 1] + ((k + 1) % AROUND)];
      index.push(a, b, c, b, d, c);
    }
  // (Its top and its tip closed, each ring again on its own, so the edge stays sharp.)
  for (const [t, down] of [
    [0, false],
    [1, true],
  ]) {
    const start = ring(t);
    let [x, y, z] = [0, 0, 0];
    for (let k = 0; k < AROUND; k++) {
      x += positions[(start + k) * 3] / AROUND;
      y += positions[(start + k) * 3 + 1] / AROUND;
      z += positions[(start + k) * 3 + 2] / AROUND;
    }
    const hub = positions.length / 3;
    positions.push(x, y, z);
    for (let k = 0; k < AROUND; k++) {
      const [a, b] = [start + k, start + ((k + 1) % AROUND)];
      index.push(...(down ? [a, b, hub] : [a, hub, b]));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const count = positions.length / 3;
  const colours = new Float32Array(count * 3);
  for (let v = 0; v < count; v++) colours.set([colour.r, colour.g, colour.b], v * 3);
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(count * 2), 2));
  return geometry;
}
