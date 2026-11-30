// The metal on a garment (realistic-cut.js sewOn's `anchor`s): a jeans button, rivets and a zip's pull, modelled,
// each set on its point of the cloth as worn, facing out of it, upright. Metres; colours as made (sRGB).
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  LatheGeometry,
  Matrix4,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import { METAL } from "./realistic-cut.js";

// Each piece's profile, round its middle (radius, height out of the cloth), from its rim at the cloth to its top.
const BUTTON = [
  [0.0062, 0],
  [0.0085, 0.0008],
  [0.0086, 0.0019],
  [0.0074, 0.0027],
  [0.0064, 0.0024],
  [0.0035, 0.0029],
  [0, 0.003],
];
const RIVET = [
  [0.0028, 0],
  [0.0036, 0.0004],
  [0.0033, 0.0011],
  [0.0019, 0.0016],
  [0, 0.0017],
];
// A snap on a flap, and a trousers' flat button (horn), its rim a little proud of its middle.
const SNAP = [
  [0.0048, 0],
  [0.0058, 0.0007],
  [0.0052, 0.0018],
  [0.0028, 0.0025],
  [0, 0.0026],
];
const FLAT = [
  [0.0065, 0],
  [0.0075, 0.0008],
  [0.0068, 0.0015],
  [0.005, 0.0012],
  [0, 0.001],
];
const PROFILES = { button: BUTTON, rivet: RIVET, snap: SNAP, flat: FLAT };
const SEGMENTS = 20; // round each
// A zip's slider (across, up, out), and its pull hanging under it.
const SLIDER = [0.006, 0.009, 0.0026];
const PULL = [0.0045, 0.014, 0.0011];
const COLOURS = { button: 0xa8874f, rivet: 0xb5703c, zip: 0x9c9a92, snap: 0x8d8b86, flat: 0x2b2420 };
const LIFT = 0.0002; // metres out from the cloth each sits

/** A piece of `kind`'s shape, in its own axes: x across, y up, z out of the cloth. */
function shapeOf(kind) {
  if (kind === "zip") {
    const slider = new BoxGeometry(...SLIDER).translate(0, 0, SLIDER[2] / 2);
    const pull = new BoxGeometry(...PULL).translate(0, -SLIDER[1] / 2 - PULL[1] / 2 + 0.001, SLIDER[2] * 0.6);
    return [slider, pull];
  }
  // (A lathe turns round y: its profile's height laid along z.)
  const turned = new LatheGeometry(
    PROFILES[kind].map(([r, h]) => new Vector2(r, h)),
    SEGMENTS,
  );
  return [turned.applyMatrix4(new Matrix4().makeRotationX(Math.PI / 2))];
}

/**
 * The metal on a worn garment, one geometry: each of `anchors` ([point, kind number], realistic-cut.js METAL) set
 * on that point of `position` (the garment's outside as worn), facing along `normal` (its normals as made), its up
 * the world's up laid along the cloth. Gives { geometry (with position, normal and color), at (each of its points'
 * anchor point) }, or null for none.
 */
export function metalOf(anchors, position, normal) {
  const parts = [];
  const at = [];
  const up = new Vector3(0, 1, 0);
  for (const [p, number] of anchors) {
    const kind = METAL[number - 1];
    const out = new Vector3(normal[p * 3], normal[p * 3 + 1], normal[p * 3 + 2]).normalize();
    const along = up.clone().addScaledVector(out, -up.dot(out));
    if (along.lengthSq() < 1e-8) along.set(0, 0, 1);
    along.normalize();
    const across = new Vector3().crossVectors(along, out);
    const where = new Vector3(position[p * 3], position[p * 3 + 1], position[p * 3 + 2]).addScaledVector(out, LIFT);
    const placed = new Matrix4().makeBasis(across, along, out).setPosition(where);
    const colour = new Color().setHex(COLOURS[kind], SRGBColorSpace);
    for (const shape of shapeOf(kind)) {
      const geometry = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(placed);
      const count = geometry.attributes.position.count;
      const colours = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) colours.set([colour.r, colour.g, colour.b], i * 3);
      geometry.setAttribute("color", new BufferAttribute(colours, 3));
      parts.push(geometry);
      for (let i = 0; i < count; i++) at.push(p);
    }
  }
  if (!parts.length) return null;
  const total = at.length;
  const geometry = new BufferGeometry();
  for (const name of ["position", "normal", "color"]) {
    const array = new Float32Array(total * 3);
    let offset = 0;
    for (const part of parts) {
      array.set(part.attributes[name].array, offset);
      offset += part.attributes[name].array.length;
    }
    geometry.setAttribute(name, new BufferAttribute(array, 3));
  }
  // (Indexed, each triangle its own three points: hidden under a garment over it as the cloth is, by its triangles.)
  geometry.setIndex(Array.from({ length: total }, (_, i) => i));
  for (const part of parts) part.dispose();
  return { geometry, at };
}
