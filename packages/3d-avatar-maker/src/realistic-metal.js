// The metal on a garment (realistic-cut.js sewOn's `anchor`s): a jeans button, rivets and a zip's pull, modelled,
// each set on its point of the cloth as worn, facing out of it, upright. Metres; colours as made (sRGB). And a top's
// knot (realistic-cut.js placeKnot), set on the cloth the same way but drawn in the cloth's own fabric.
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
const FLAT_BUTTON = [
  [0.0065, 0],
  [0.0075, 0.0008],
  [0.0068, 0.0015],
  [0.005, 0.0012],
  [0, 0.001],
];
const PROFILES = { button: BUTTON, rivet: RIVET, snap: SNAP, flat: FLAT_BUTTON };
const SEGMENTS = 20; // round each
// A zip's slider (across, up, out), and its pull hanging under it.
const SLIDER = [0.006, 0.009, 0.0026];
const PULL = [0.0045, 0.014, 0.0011];
// Each piece's colour, for each metal a garment can have (realistic-garments.json `metal`; brass as made). A
// trousers' flat button is horn, the same in each.
const HORN = 0x2b2420;
export const METAL_FINISHES = {
  brass: { button: 0xa8874f, rivet: 0xb5703c, zip: 0x9c9a92, snap: 0x8d8b86, flat: HORN },
  silver: { button: 0xc4c4c0, rivet: 0xbabab5, zip: 0xb2b2ae, snap: 0xbebeba, flat: HORN },
  gold: { button: 0xd6ae55, rivet: 0xcfa64d, zip: 0xc9a650, snap: 0xd2ab53, flat: HORN },
  antique: { button: 0x7b6140, rivet: 0x6c5235, zip: 0x6e6658, snap: 0x74603f, flat: HORN },
  copper: { button: 0xb87445, rivet: 0xb5703c, zip: 0xae6c40, snap: 0xb27143, flat: HORN },
  gunmetal: { button: 0x5a5b60, rivet: 0x55565b, zip: 0x58595e, snap: 0x56575c, flat: HORN },
  black: { button: 0x26262a, rivet: 0x242428, zip: 0x2a2a2e, snap: 0x252529, flat: HORN },
};
const LIFT = 0.0002; // metres out from the cloth each sits
// Dungarees' strap fastenings (realistic-cut.js placeBib), in the garment's metal, a button's colour: the bib's button
// with a clasp hooked onto it, a plate BUCKLE across, high and thick, its middle BUCKLE_OVER over the button, with a
// bar across its top the strap loops round (BUCKLE_BAR: how much wider, high and deep), its face BUCKLE_SHADE of the
// button's colour (a flat plate catches the light whole); and a slider, a frame SLIDE across, high and deep, of bars
// SLIDE_BAR wide, with one across its middle.
const BUCKLE = [0.034, 0.036, 0.0012];
const BUCKLE_OVER = 0.012;
const BUCKLE_SHADE = 0.45;
const BUCKLE_BAR = [0.006, 0.006, 0.003];
const SLIDE = [0.044, 0.024, 0.0025];
const SLIDE_BAR = 0.004;

// A top's knot: a lump of cloth KNOT across, high and deep, KNOT_DOWN under the hem's edge and KNOT_OUT off the
// cloth, twisted in KNOT_FOLDS; its two ends hang from under it TAIL_LONG down, TAIL_WIDE across at the knot
// narrowing to TAIL_NARROW, splaying out TAIL_SPLAY each.
const KNOT = [0.019, 0.014, 0.009];
const KNOT_DOWN = -0.004;
const KNOT_OUT = 0.008;
const KNOT_FOLDS = 0.16;
const TAIL_LONG = 0.06;
const TAIL_WIDE = 0.024;
const TAIL_NARROW = 0.016;
const TAIL_SPLAY = 0.016;

/**
 * A top's knot in its own axes (x across, y up, z out of the cloth), one indexed geometry with its normals and its
 * cloth's texture coordinates in metres.
 */
function knotShape() {
  const points = [];
  const uv = [];
  const index = [];
  const grid = (rows, columns, at) => {
    const start = points.length / 3;
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= columns; j++) {
        const [x, y, z] = at(i / rows, j / columns);
        points.push(x, y, z);
        uv.push(x + z, y);
      }
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < columns; j++) {
        const a = start + i * (columns + 1) + j;
        const b = a + columns + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
  };
  // (The knot: a lump twisted round, flattened where it lies on the cloth.)
  grid(10, 18, (i, j) => {
    const [up, round] = [Math.PI * i, 2 * Math.PI * j];
    const fold = 1 + KNOT_FOLDS * Math.sin(3 * round + 2.5 * up);
    return [
      KNOT[0] * Math.sin(up) * Math.cos(round) * fold,
      KNOT_DOWN + KNOT[1] * Math.sin(up) * Math.sin(round) * fold,
      Math.max(0.0008, KNOT_OUT + KNOT[2] * Math.cos(up) * fold),
    ];
  });
  // (Its two ends, each curved a little across, from under the knot.)
  for (const side of [1, -1])
    grid(10, 4, (t, k) => {
      const across = 2 * k - 1;
      const down = t * (1 - 0.1 * across * across);
      const [dx, dy] = [side * TAIL_SPLAY, -TAIL_LONG];
      const length = Math.hypot(dx, dy);
      const half = (TAIL_WIDE + (TAIL_NARROW - TAIL_WIDE) * down) / 2;
      return [
        side * 0.006 + dx * down + (-dy / length) * across * half,
        KNOT_DOWN - 0.004 + dy * down + (dx / length) * across * half,
        0.001 + 0.011 * (1 - down) + 0.0015 * (1 - across * across),
      ];
    });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Where a piece on point `p` sits: its axes (x across, y the world's up laid along the cloth, z out of it) there. */
function placedAt(p, position, normal) {
  const out = new Vector3(normal[p * 3], normal[p * 3 + 1], normal[p * 3 + 2]).normalize();
  const along = new Vector3(0, 1, 0).addScaledVector(out, -out.y);
  if (along.lengthSq() < 1e-8) along.set(0, 0, 1);
  along.normalize();
  const across = new Vector3().crossVectors(along, out);
  const where = new Vector3(position[p * 3], position[p * 3 + 1], position[p * 3 + 2]).addScaledVector(out, LIFT);
  return new Matrix4().makeBasis(across, along, out).setPosition(where);
}

/**
 * A top's knot (its `anchors`' "knot", as metalOf places metal), one geometry: { geometry (position, normal, and
 * uv in metres of cloth), at (each of its points' anchor point) }, or null for none.
 */
export function knotOf(anchors, position, normal) {
  const tied = anchors.filter(([, number]) => METAL[number - 1] === "knot");
  if (!tied.length) return null;
  const parts = tied.map(([p]) =>
    knotShape()
      .toNonIndexed()
      .applyMatrix4(placedAt(p, position, normal)),
  );
  const at = tied.flatMap(([p], i) => new Array(parts[i].attributes.position.count).fill(p));
  const geometry = new BufferGeometry();
  for (const [name, size] of [
    ["position", 3],
    ["normal", 3],
    ["uv", 2],
  ]) {
    const array = new Float32Array(at.length * size);
    let offset = 0;
    for (const part of parts) {
      array.set(part.attributes[name].array, offset);
      offset += part.attributes[name].array.length;
    }
    geometry.setAttribute(name, new BufferAttribute(array, size));
  }
  geometry.setIndex(Array.from({ length: at.length }, (_, i) => i));
  for (const part of parts) part.dispose();
  return { geometry, at };
}

/** A piece of `kind`'s shape, in its own axes: x across, y up, z out of the cloth. */
function shapeOf(kind) {
  if (kind === "buckle") {
    const plate = new BoxGeometry(...BUCKLE).translate(0, BUCKLE_OVER, BUCKLE[2] / 2);
    const bar = new BoxGeometry(BUCKLE[0] + BUCKLE_BAR[0], BUCKLE_BAR[1], BUCKLE_BAR[2]).translate(
      0,
      BUCKLE_OVER + BUCKLE[1] / 2,
      BUCKLE_BAR[2] / 2,
    );
    // (The button on the plate, through its slot.)
    const [button] = shapeOf("button");
    button.translate(0, 0, BUCKLE[2]);
    plate.userData.shade = BUCKLE_SHADE;
    return [plate, bar, button];
  }
  if (kind === "slider") {
    const [wide, high, deep] = SLIDE;
    const across = (y) => new BoxGeometry(wide, SLIDE_BAR, deep).translate(0, y, deep / 2);
    const side = (x) => new BoxGeometry(SLIDE_BAR, high, deep).translate(x, 0, deep / 2);
    return [across(high / 2), across(0), across(-high / 2), side(wide / 2), side(-wide / 2)];
  }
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
 * anchor point) }, or null for none. `finish`: its metal's colour (METAL_FINISHES), brass unless it says.
 */
export function metalOf(anchors, position, normal, finish = "brass") {
  const colours = METAL_FINISHES[finish] ?? METAL_FINISHES.brass;
  const parts = [];
  const at = [];
  for (const [p, number] of anchors) {
    const kind = METAL[number - 1];
    // (A knot is cloth: knotOf.)
    if (kind === "knot") continue;
    const placed = placedAt(p, position, normal);
    const colour = new Color().setHex(colours[kind] ?? colours.button, SRGBColorSpace);
    for (const shape of shapeOf(kind)) {
      const shade = shape.userData.shade ?? 1;
      const geometry = (shape.index ? shape.toNonIndexed() : shape).applyMatrix4(placed);
      const count = geometry.attributes.position.count;
      const colours = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) colours.set([colour.r * shade, colour.g * shade, colour.b * shade], i * 3);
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
