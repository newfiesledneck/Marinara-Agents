// Cutting a garment family to the variant chosen (docs/GARMENTS.md). A family is built once at its fullest
// (assets/scripts/make_realistic.py); its options say where its edges run (EDGES, with parameters from
// realistic-garments.json) and how each is finished (FINISHES). Here the base garment is cut along its edges,
// cleanly, through its triangles, and a band in from each edge is split off as its trim; each point is told how
// far it is from its edge and how far along it, for the finish to be drawn (`finishPicture`).
//
// Everything is measured on the base shape, in Blender's axes (x across, y towards the back, z up; metres), from
// the body's landmarks (assets/models/realistic-landmarks.json, packed into the body's file as `landmarks`).
// A garment file's points are glTF's: (x, up, forward), so Blender's (x, y, z) is (x, -forward, up).
import { BufferAttribute, BufferGeometry, Uint16BufferAttribute, Uint32BufferAttribute } from "three";
import GARMENTS from "./realistic-garments.json" with { type: "json" };

const smoothstep = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** A value of a table ({ z: [...], [key]: [...] }) at height `z`, straight between its rows, held at its ends. */
function interp(table, key, z) {
  const zs = table.z;
  const values = table[key];
  if (z <= zs[0]) return values[0];
  if (z >= zs.at(-1)) return values.at(-1);
  let lo = 0;
  let hi = zs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (zs[mid] <= z) lo = mid;
    else hi = mid;
  }
  return values[lo] + ((values[hi] - values[lo]) * (z - zs[lo])) / (zs[hi] - zs[lo]);
}

/** A spec height (make_realistic.py `_height`): { at, by } or { between: [a, b], share }, on these landmarks. */
export function heightOf(marks, h) {
  if (h.between) {
    const [a, b] = h.between.map((name) => marks.heights[name]);
    return a + (b - a) * h.share;
  }
  return marks.heights[h.at] + (h.by ?? 0);
}

/** An edge's parameters with a patch merged in (make_realistic.py `_edge_with`): a new height replaces the old. */
export function edgeWith(edge, patch) {
  const out = { ...edge };
  if ("at" in patch || "between" in patch) for (const key of ["at", "by", "between", "share"]) delete out[key];
  return Object.assign(out, patch);
}

// A leg edge's shapes (EDGES.leg), metres. A cheeky cut's rise goes from its front height to its back height over
// BACK_EASE either side of the legs' middle (front to back), and from the crotch outwards reaches two thirds of its
// height BACK_SPREAD out from the middle behind (curving up under the buttock), FRONT_SPREAD in front (nearer a
// straight line from the crotch up to the hip).
const BACK_EASE = 0.025;
const BACK_SPREAD = 0.05;
const FRONT_SPREAD = 0.09;
// Behind the crotch (CLEFT_FROM to CLEFT_TO behind the legs' middle) the rise is as it is CLEFT out from the middle:
// the cloth across the cleft ends at the fold under the buttocks, not hanging below it, while the gusset stays.
const CLEFT = 0.022;
const CLEFT_FROM = 0.02;
const CLEFT_TO = 0.06;
// A split's arch: SPLIT_WIDE round the leg either side of its top, unless the edge says; its foot rounded off
// into the hem (SPLIT_FOOT: the larger, the rounder and the more of the arch's height is left at its foot).
const SPLIT_WIDE = 0.07;
// A ragged hem (a look's `ragged`): its line RAGGED up and down from where it runs, in waves along it (raggedWave),
// finished frayed (realistic-finish.js).
const RAGGED = 0.003;
/** How far a ragged hem runs off its line at `s` metres along it, -1 to 1: waves of a few lengths, uneven. */
const raggedWave = (s) =>
  0.5 * Math.sin((s / 0.019) * 2 * Math.PI) +
  0.3 * Math.sin((s / 0.031) * 2 * Math.PI + 1.7) +
  0.2 * Math.sin((s / 0.013) * 2 * Math.PI + 0.4);
/**
 * Where a pair of pants can be torn (a look's `tears`), each [name, label, where]: round a leg (`leg`: its outside, its
 * front or its back; `side`, +1 the left), its middle at `at` (the landmarks' heights, from the crotch or the knee),
 * or over a buttock (`buttock`, its middle `across` out from the middle behind, low on it, under a back pocket); `half`, how far either side round
 * and up the tear reaches, metres (realistic-finish.js draws it).
 */
export const TEAR_SPOTS = [
  ["knee_left", "Left knee", { leg: "front", side: 1, at: ["knee", 0.01], half: [0.045, 0.022] }],
  ["knee_right", "Right knee", { leg: "front", side: -1, at: ["knee", 0.01], half: [0.045, 0.022] }],
  ["thigh_front_left", "Left thigh, front", { leg: "front", side: 1, at: ["crotch", -0.11], half: [0.04, 0.018] }],
  ["thigh_front_right", "Right thigh, front", { leg: "front", side: -1, at: ["crotch", -0.11], half: [0.04, 0.018] }],
  ["thigh_side_left", "Left thigh, side", { leg: "side", side: 1, at: ["crotch", -0.07], half: [0.035, 0.02] }],
  ["thigh_side_right", "Right thigh, side", { leg: "side", side: -1, at: ["crotch", -0.07], half: [0.035, 0.02] }],
  ["thigh_back_left", "Left thigh, back", { leg: "back", side: 1, at: ["crotch", -0.13], half: [0.04, 0.016] }],
  ["thigh_back_right", "Right thigh, back", { leg: "back", side: -1, at: ["crotch", -0.13], half: [0.04, 0.016] }],
  [
    "buttock_left",
    "Over the left buttock",
    { buttock: true, side: 1, across: 0.075, at: ["crotch", -0.005], half: [0.035, 0.014] },
  ],
  [
    "buttock_right",
    "Over the right buttock",
    { buttock: true, side: -1, across: 0.075, at: ["crotch", -0.005], half: [0.035, 0.014] },
  ],
];
const TEAR_AROUND = 2.5; // times a tear's reach either way its points carry where they are on it (`tear`)
/** A tear's kinds: [kind, label, what it is] (realistic-finish.js draws them). */
export const TEAR_KINDS = [
  ["threads", "Threads across", "A hole with pale threads running across it, some broken, and a frayed edge."],
  ["open", "Open", "A hole open right through, its edge frayed."],
  ["worn", "Worn thin", "Worn through to its pale threads, the skin barely showing between them."],
];
/** How much narrower or wider, and shorter or longer, a tear can be than its place's own (a tear's `wide`, `high`). */
export const TEAR_SIZE = [0.5, 2];
/** Metres a tear can be moved either way within its place, up and down (`up`) and across (`across`). */
export const TEAR_SHIFT = 0.04;
// (Which way `across` moves a tear: out from the legs' middle in front, behind and over a buttock, back at a side.)
const TEAR_ACROSS = { front: 1, back: -1, side: 1 };

/**
 * A look's tear (a TEAR_SPOTS name, or { spot, kind, wide, high, up, across }) as all of them, kept within their
 * ends: { spot, kind (TEAR_KINDS'), wide and high (TEAR_SIZE), up and across (TEAR_SHIFT) }, or null for no place.
 */
export function tearOf(entry) {
  const given = typeof entry === "string" ? { spot: entry } : entry && typeof entry === "object" ? entry : null;
  if (!given || !TEAR_SPOTS.some(([spot]) => spot === given.spot)) return null;
  const within = (value, [least, most], usual) =>
    Number.isFinite(value) ? Math.round(Math.max(least, Math.min(most, value)) * 1000) / 1000 : usual;
  return {
    spot: given.spot,
    kind: TEAR_KINDS.some(([kind]) => kind === given.kind) ? given.kind : TEAR_KINDS[0][0],
    wide: within(given.wide, TEAR_SIZE, 1),
    high: within(given.high, TEAR_SIZE, 1),
    up: within(given.up, [-TEAR_SHIFT, TEAR_SHIFT], 0),
    across: within(given.across, [-TEAR_SHIFT, TEAR_SHIFT], 0),
  };
}
const TUCK_UNDER = 0.015; // metres under the top of the waistband a tucked-in top is cut (variantOf `tuck`)
const SLIT_WIDE = 0.007; // metres either side of a slit's line at its foot: a narrow V, the two edges nearly meeting
// Where a split is (an edge's `splitAt`, its places joined with "+", any of these): each place's [angle, which].
// Round the body from its middle in front (the figure's left positive) for a hem; round each leg from its outside
// (in front negative) for pants' legs, with the leg it's on (the figure's left at +x; 0 both), the left and the
// right only on that leg.
const SPLIT_ROUND = {
  front: [0, "front"],
  back: [Math.PI, "back"],
  left: [Math.PI / 2, "side"],
  right: [-Math.PI / 2, "side"],
};
const SPLIT_LEG = {
  front: [-Math.PI / 2, "front", 0],
  back: [Math.PI / 2, "back", 0],
  left: [0, "side", 1],
  right: [0, "side", -1],
};
const SPLIT_AT_USUAL = ["left", "right"];
/** The places named in an edge's `splitAt` or `slopeFrom` ("front+left"), SPLIT_ROUND's, in its order. */
const placesOf = (named) => {
  const asked = String(named ?? "").split("+");
  return Object.keys(SPLIT_ROUND).filter((place) => asked.includes(place));
};
/**
 * A value of garment option `spec` (realistic-garments.json): one of its values, or, for a `many` option, any of
 * them joined with "+" in the option's order ("" for none, where it may have none: `none`). Undefined for neither.
 */
export function optionValue(spec, value) {
  if (typeof value !== "string") return undefined;
  if (!spec?.many) return spec?.values.some(([name]) => name === value) ? value : undefined;
  const asked = value.split("+");
  const kept = spec.values.map(([name]) => name).filter((name) => asked.includes(name));
  if (kept.length) return kept.join("+");
  return spec.none && value === "" ? "" : undefined;
}
/** A garment option's value as made: its first, or none for a `many` option that may have none. */
export const optionUsual = (spec) => (spec.many && spec.none ? "" : spec.values[0][0]);
/** How far round from angle `c` angle `a` is (radians, 0…π). */
const roundFrom = (a, c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c)));
// Metres under the edge a split rises to that it stops, clear of that edge's band; and how long a split is, as
// made, of the way up to there (a look's `splitHeight`, 0 to 1).
const SPLIT_UNDER = 0.035;
export const SPLIT_USUAL = 0.5;
// How high a slope is, as made, of the way up to there (a look's `slopeHeight`, 0 to 1).
export const SLOPE_USUAL = 0.5;

/**
 * How high a split at `which` ("front", "back" or "side") can rise, metres: to the edge above it (`edge.splitTo`):
 * "waistband", the garment's own top edge (pants', a skirt's); "waist"; or "top", a top's or a dress's neckline in
 * front and behind and its armhole at the sides. SPLIT_UNDER under it.
 */
function splitTop(marks, edge, edges, which) {
  const to = edge.splitTo ?? "waistband";
  let top = marks.heights.waist;
  if (to === "waistband" && edges?.top?.type === "level") top = heightOf(marks, edges.top);
  if (to === "top") {
    const { neck, arm } = edges ?? {};
    if (which === "side") top = marks.heights.armpit - (arm && !(arm.sleeve > 0) ? (arm.drop ?? 0) : 0);
    else if (neck?.shape === "level") top = heightOf(marks, neck);
    else top = marks.heights.shoulder - ((which === "back" ? neck?.back : neck?.front) ?? 0.06);
  }
  return top - SPLIT_UNDER;
}

/**
 * A hem's split (`edge.splitShape`: "slit", a narrow V, or "arch", a rounded arch whose foot eases into the hem), as
 * a function of how far round the body or the leg a point is from the split's middle (`s`, metres), how far the
 * point is from the body's or the leg's middle (`round`) and which place it's at (`which`, SPLIT_ROUND's), giving
 * how far over the hem the edge is there: `splitShare` of the way from the hem up to the edge above it (splitTop).
 * Its foot is the shape's own width either side (SLIT_WIDE, SPLIT_WIDE) at `splitWidth` 0, widening to a quarter of
 * the way round at 1, as far as the middle in front and behind from a side's split: the split's two sides then rise
 * from there. Null for none. `height`: the hem's; `edges`: the garment's.
 */
function splitOf(marks, edge, height, edges) {
  if (!edge.splitShape || edge.splitShape === "none") return null;
  const share = edge.splitShare ?? SPLIT_USUAL;
  if (!(share > 0)) return null;
  const tall = Object.fromEntries(
    ["front", "back", "side"].map((which) => [
      which,
      Math.max(0, splitTop(marks, edge, edges, which) - height) * share,
    ]),
  );
  const own = edge.splitShape === "slit" ? SLIT_WIDE : (edge.splitWide ?? SPLIT_WIDE);
  const widen = edge.splitWidth ?? 0;
  const wideAt = (round) => own + widen * Math.max(0, (round * Math.PI) / 2 - own);
  if (edge.splitShape === "slit") return (s, round, which) => tall[which] * Math.max(0, 1 - s / wideAt(round));
  return (s, round, which) => {
    const g = 1 - (s / wideAt(round)) ** 2;
    return tall[which] * Math.sqrt((g + Math.hypot(g, SPLIT_FOOT)) / 2);
  };
}
/**
 * A hem's slope (`edge.slopeFrom`: its places joined with "+"), rising towards them: `slopeShare` of the way from
 * the hem up to the lowest of their edges above (splitTop, as a split). Each axis picked gives a share round the
 * hem, from `sx` (across, the figure's left +1) or `sy` (front to back, the front +1): one side, from 1 there to 0
 * at the other; both, from 1 at either to 0 between. Two axes are averaged, so the front and the left run from the
 * front left down to the back right; and the whole is stretched to run from 0 to 1 round the hem. `rise(sx, sy)`
 * is how far over the hem the edge is there; `room` how far it could be at most, which a split on top of it is held
 * to. Null for none.
 */
function slopeOf(marks, edge, height, edges) {
  const from = placesOf(edge.slopeFrom);
  const share = edge.slopeShare ?? SLOPE_USUAL;
  if (!from.length || !(share > 0)) return null;
  const has = (place) => from.includes(place);
  const axis = (s, plus, minus) => (plus && minus ? Math.abs(s) : plus ? (1 + s) / 2 : minus ? (1 - s) / 2 : null);
  const raw = (sx, sy) => {
    const parts = [axis(sx, has("left"), has("right")), axis(sy, has("front"), has("back"))].filter(
      (part) => part !== null,
    );
    return parts.reduce((sum, part) => sum + part, 0) / parts.length;
  };
  let low = Infinity;
  let high = -Infinity;
  for (let step = 0; step < 360; step++) {
    const value = raw(Math.sin((step * Math.PI) / 180), Math.cos((step * Math.PI) / 180));
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const room = Math.max(
    0,
    Math.min(...from.map((place) => splitTop(marks, edge, edges, SPLIT_ROUND[place][1]))) - height,
  );
  const tall = room * share;
  return {
    room,
    rise: (sx, sy) => (high > low ? (tall * (raw(sx, sy) - low)) / (high - low) : tall),
  };
}
// A leg cut that rises up the leg near the crotch (EDGES.leg: a hem within GAP_SHORT under the crotch, rising in
// front or behind): within GAP_WIDE of the middle, easing off over as far again, no lower than GAP_TOP over the
// crotch landmark, the top of the gap between the thighs; and a strip GAP_STRIP either side of the middle under
// the crotch, as panties' gusset is (GUSSET_FROM).
const GAP_SHORT = 0.05;
const GAP_WIDE = 0.02;
const GAP_TOP = 0.045;
const GAP_STRIP = 0.014;
const SPLIT_FOOT = 0.15;

const LEGS_EVEN = 3; // rows of the legs' table (a centimetre each) either side each row is evened out with
const smoothed = new WeakMap();
/**
 * The landmarks' `legs` table (each leg's middle, measured row by row: a few millimetres off from one row to the
 * next) evened out, each row the weighted mean of LEGS_EVEN rows either side (held at the ends): a line measured
 * round the legs (a split's arch, a cheeky rise) would otherwise zigzag with it.
 */
function smoothLegs(marks) {
  if (!smoothed.has(marks)) {
    const { z, x, y } = marks.legs;
    const even = (values) =>
      values.map((_, i) => {
        let sum = 0;
        let weight = 0;
        for (let k = -LEGS_EVEN; k <= LEGS_EVEN; k++) {
          const w = LEGS_EVEN + 1 - Math.abs(k);
          sum += values[Math.min(values.length - 1, Math.max(0, i + k))] * w;
          weight += w;
        }
        return sum / weight;
      });
    smoothed.set(marks, { z, x: even(x), y: even(y) });
  }
  return smoothed.get(marks);
}

/** 0 behind the trunk's middle, 1 in front, easing across the sides (make_realistic.py `_front`). */
const frontOf = (marks, y, z) => 1 - smoothstep(-0.03, 0.03, y - interp(marks.middle, "y", z));

/**
 * The body round the shoulders unrolled, as a top's pattern lies over it (make_realistic.py `_unrolled`): [how far
 * across from the middle, how far from the ridge along the top of the shoulders (in front under 0, behind over 0)].
 */
function unrolled(marks, x, y, z) {
  const ax = Math.abs(x);
  const ridge = ridgeOf(marks);
  const ry = interp(ridge, "y", ax);
  const rz = interp(ridge, "up", ax);
  const away = Math.hypot(rz - z, y - ry);
  return [ax, y < ry ? -away : away];
}
// (interp's tables are looked up by their `z`; the ridge's is by distance across, its `x`, and its height is `up`.)
const ridgeTable = new WeakMap();
function ridgeOf(marks) {
  if (!ridgeTable.has(marks)) ridgeTable.set(marks, { z: marks.ridge.x, y: marks.ridge.y, up: marks.ridge.z });
  return ridgeTable.get(marks);
}

const NECK_UP = 0.02; // metres over the shoulders' ridge, by the neck, a round neckline keeps nothing (EDGES.neckline)
const ARM_GAP = 0.012; // metres out past the trunk's side at a height where the arm begins (make_realistic.py ARM_GAP)
/**
 * How far out the arm begins at height `z` (make_realistic.py `_arm_from`): under the armpit, the trunk's side; above
 * it, straight up from there and over the shoulder, as a sleeve is set in.
 */
const armFrom = (marks, z) => interp(marks.sides, "x", Math.min(z, marks.heights.armpit));
const ARM_NEAR = 0.15; // metres from the arm's line within which cloth is the arm's (make_realistic.py ARM_NEAR)

/**
 * How far along the arm a point lies, metres from the shoulder joint down its line through the elbow to the wrist
 * (make_realistic.py `_along_arm`; the left arm's line, mirrored for the right), and the line's nearest point:
 * [s, nx, ny, nz]. Before the shoulder and past the wrist the line runs straight on.
 */
function alongArm(marks, x, y, z) {
  const ax = Math.abs(x);
  const line = marks.arm;
  let best = Infinity;
  let out = [0, 0, 0, 0];
  let start = 0;
  for (let k = 0; k < line.length - 1; k++) {
    const [a, b] = [line[k], line[k + 1]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const length = Math.hypot(...d);
    let t = ((ax - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / length ** 2;
    if (k > 0) t = Math.max(0, t);
    if (k < line.length - 2) t = Math.min(1, t);
    const c = [a[0] + t * d[0], a[1] + t * d[1], a[2] + t * d[2]];
    const far = Math.hypot(ax - c[0], y - c[1], z - c[2]);
    if (far < best) {
      best = far;
      out = [start + t * length, x < 0 ? -c[0] : c[0], c[1], c[2]];
    }
    start += length;
  }
  return out;
}

/**
 * Whether a point is on an arm (make_realistic.py `_on_arm`): further out than where it begins, and near the arm's
 * line (a flared skirt is as far out as the arm hanging beside it, but a long way from its line).
 */
function onArm(marks, x, y, z) {
  if (Math.abs(x) <= armFrom(marks, z) + ARM_GAP) return false;
  const [, nx, ny, nz] = alongArm(marks, x, y, z);
  return Math.hypot(Math.abs(x) - Math.abs(nx), y - ny, z - nz) < ARM_NEAR;
}

const HIP_RISE_FROM = [0.03, 0.15]; // metres across over which a waistband's `hipRise` comes in (EDGES.level)
// A shoe's top line (EDGES.topline): it rises to its `heel` over this far before the back of the heel, comes down
// from its `front` over this far behind its `throat`, and turns across the foot at the throat, its corners rounded
// this much; and how far round the ankle is measured from (its `along`).
const TOPLINE_HEEL = 0.07;
const TOPLINE_FRONT = 0.05;
const TOPLINE_CORNER = 0.012;
const TOPLINE_ROUND = 0.06;
const SIDE_UNDER = 0.015; // metres under the waistband a pair of panties' leg openings reach at the hip, at most
const GUSSET_STRIP = 0.8; // of a pair of panties' gusset's width either side of the middle the strip under the crotch is (EDGES.opening)…
const GUSSET_FROM = 0.028; // …from this far over the crotch landmark up: the crotch's underside is 4 to 5 cm over it, the thighs under it
const STRING_UNDER = 0.004; // and with strings at the sides (`string`): the waistband's band is all that's left there
const CUP_UNDER = 0.06; // metres under the bust's point that the breast meets the chest: a bra's cups' lower edge (EDGES.cups)
const STRAP_OVER = 0.1; // metres out from the middle a bra's strap crosses the shoulder
const STRAP_OUT_MOST = 0.145; // metres from the middle an armhole may leave the shoulders' ridge, at most
const ARM_ROUND = 0.045; // metres: about an arm's radius, which turns an angle round it into a distance along a sleeve's hem
// Overalls' bib and straps (EDGES.bib; make_realistic.py the same): a strap reaches BIB_STRAP_INTO down into the bib
// or the back it's sewn to; a side opening comes to its point over BIB_SLIT_POINT and runs on BIB_SLIT_OVER past the
// waist's top.
const BIB_STRAP_INTO = 0.01;
const BIB_SLIT_POINT = 0.04;
const BIB_SLIT_OVER = 0.03;

/**
 * The kinds of edge: each, given the landmarks and an edge's parameters, gives `inside(x, y, z)` (metres inside
 * the edge, under 0 outside; not yet true metres along the cloth: `fieldOf` makes them so) and `along(x, y, z)`
 * (how far round the body the point is, metres, for a finish's stitches).
 */
export const EDGES = {
  // A level line round the body, dipping at the middle in front: a waistband. Keeps what's under it, or with `keep`
  // "above", what's over it (a top's hem).
  level(marks, edge, edges) {
    const height = heightOf(marks, edge);
    const dip = edge.dip ?? 0;
    const backDip = edge.backDip ?? 0;
    const hipRise = edge.hipRise ?? 0;
    const wide = edge.dipWide ?? 0.09;
    const sign = edge.keep === "above" ? -1 : 1;
    // (Lower at the middle in front by `dip` and behind by `backDip`, easing out over `wide`; higher over each hip
    // by `hipRise`, from HIP_RISE_FROM across: a waistband that sits up on the hips.)
    const shape = (x, y, z) => {
      const middle = Math.exp(-((x / wide) ** 2));
      const front = frontOf(marks, y, z);
      return (
        hipRise * smoothstep(HIP_RISE_FROM[0], HIP_RISE_FROM[1], Math.abs(x)) -
        (dip * front + backDip * (1 - front)) * middle
      );
    };
    // (A hem's split: round the body from its middle in front, at each of its `splitAt`'s places.)
    const split = edge.keep === "above" ? splitOf(marks, edge, height, edges) : null;
    const places = (placesOf(edge.splitAt).length ? placesOf(edge.splitAt) : SPLIT_AT_USUAL).map(
      (place) => SPLIT_ROUND[place],
    );
    // (And its slope, from the sides it's sloped from down to the hem: slopeOf.)
    const slope = edge.keep === "above" ? slopeOf(marks, edge, height, edges) : null;
    return {
      // (With `metres`, its field is the height over the line as it is, however the cloth slopes: a shoe's sole band
      // reaches the same height up its side and round its toe spring, and covers its underside.)
      metres: edge.metres === true,
      inside: (x, y, z) => {
        const dy = y - interp(marks.middle, "y", z);
        const round = Math.hypot(x, dy);
        // (A ragged hem runs up and down round the body.)
        const ragged = edge.ragged ? edge.ragged * raggedWave(Math.atan2(x, -dy) * round) : 0;
        if (!split && !slope) return sign * (height + shape(x, y, z) + ragged - z);
        const angle = Math.atan2(x, -dy);
        let rise = split
          ? Math.max(...places.map(([c, which]) => split(roundFrom(angle, c) * round, round, which)))
          : 0;
        if (slope) rise = Math.min(rise + slope.rise(Math.sin(angle), Math.cos(angle)), slope.room);
        return sign * (height + shape(x, y, z) + rise + ragged - z);
      },
      along: (x, y, z) => {
        const dy = y - interp(marks.middle, "y", z);
        return Math.atan2(x, -dy) * Math.hypot(x, dy);
      },
    };
  },
  // A shoe's top line round each foot, measured along the foot (marks.foot: the left one's toes' tip and its heel's
  // back, on the floor; the right is its mirror): its height at the sides, `heel` metres higher at the back of the
  // heel, `front` higher where the opening ends in front, and with a `throat` (metres back from the toes' tip), closed
  // over the foot in front of that: a flat's vamp, a trainer's tongue. With no throat, level all round (a boot's).
  // Keeps what's under it.
  topline(marks, edge) {
    const height = heightOf(marks, edge);
    const [tx, ty] = marks.foot.tip;
    const [hx, hy] = marks.foot.heel;
    const long = Math.hypot(tx - hx, ty - hy);
    const [ax, ay] = [(tx - hx) / long, (ty - hy) / long];
    const alongOf = (x, y) => (tx - Math.abs(x)) * ax + (ty - y) * ay;
    const acrossOf = (x, y) => (Math.abs(x) - tx) * -ay + (y - ty) * ax;
    const heel = edge.heel ?? 0;
    const front = edge.front ?? 0;
    const throat = edge.throat ?? null;
    const lineAt = (u) =>
      height +
      heel * smoothstep(long - TOPLINE_HEEL, long, u) +
      (throat === null ? 0 : front * (1 - smoothstep(throat, throat + TOPLINE_FRONT, u)));
    // (In front of the throat everything is kept: the larger of how far under the line a point is and how far in front
    // of the throat, rounded where they meet (by at most a quarter of TOPLINE_CORNER, right at the corner). Raised there
    // by a steep ramp instead, the line's field counted the sole's side under it as near the top line, and drew the
    // collar's colour down into the sole.)
    const inside = (x, y, z) => {
      const u = alongOf(x, y);
      const under = lineAt(u) - z;
      if (throat === null) return under;
      const ahead = throat - u;
      const near = Math.max(0, 1 - Math.abs(under - ahead) / TOPLINE_CORNER);
      return Math.max(under, ahead) + (near * near * TOPLINE_CORNER) / 4;
    };
    return {
      inside,
      // (Round the ankle: the angle from the foot's line, about a point TOPLINE_ROUND in front of the heel.)
      along: (x, y) => Math.atan2(acrossOf(x, y), alongOf(x, y) - (long - TOPLINE_ROUND)) * TOPLINE_ROUND,
    };
  },
  // A line round each leg at its height, with rises: a cheeky cut's, `front` and `back`, rising from the crotch
  // out towards each hip, in front and across each buttock behind (steeply by the crotch, levelling out towards
  // the hip: from behind, a line from the crotch up and out, so no cloth is left under the buttock between the
  // thighs); and `side`, a dolphin short's split, a rounded arch up the outside of each leg, `sideWide` metres round
  // the leg either side of its top, its foot eased into the hem. Keeps what's over it.
  leg(marks, edge, edges) {
    const height = heightOf(marks, edge);
    const side = edge.side ?? 0;
    const sideWide = edge.sideWide ?? SPLIT_WIDE;
    const back = edge.back ?? 0;
    const front = edge.front ?? 0;
    const legs = smoothLegs(marks);
    const legX = (z) => interp(legs, "x", z);
    const legY = (z) => interp(legs, "y", z);
    const angleOf = (x, y, z) => Math.atan2(y - legY(z), Math.abs(x) - legX(z));
    // (An arch's height, 0 to 1, `s` metres round the leg from its top: a half ellipse, its foot rounded off.)
    const arch = (s) => {
      const g = 1 - (s / sideWide) ** 2;
      return Math.sqrt((g + Math.hypot(g, SPLIT_FOOT)) / 2);
    };
    const crotch = marks.heights.crotch;
    const cutHigh = (front > 0 || back > 0) && height > crotch - GAP_SHORT;
    // (Its split: a dolphin short's `side`, or a hem's split, round each leg from its outside, its front or its back.)
    const splitLeg = side ? (s) => side * arch(s) : splitOf(marks, edge, height, edges);
    // (The left or the right: that leg's only, the figure's left at +x.)
    const legPlaces = (placesOf(edge.splitAt).length ? placesOf(edge.splitAt) : SPLIT_AT_USUAL).map(
      (place) => SPLIT_LEG[place],
    );
    // (And its slope, across both legs from the left to the right and round each leg from front to back: slopeOf.)
    const slope = slopeOf(marks, edge, height, edges);
    return {
      inside: (x, y, z) => {
        const behind = smoothstep(-BACK_EASE, BACK_EASE, y - legY(z));
        // (And behind the crotch, where the cloth bridges the cleft, a little even at the middle.)
        const cleft = CLEFT * smoothstep(CLEFT_FROM, CLEFT_TO, y - legY(z));
        const rise =
          front * (1 - behind) * (1 - Math.exp(-Math.abs(x) / FRONT_SPREAD)) +
          back * behind * (1 - Math.exp(-(Math.abs(x) + cleft) / BACK_SPREAD));
        const round = Math.hypot(Math.abs(x) - legX(z), y - legY(z));
        const onLeg = legPlaces.filter(([, , legSide]) => !legSide || Math.sign(x) === legSide);
        let split =
          splitLeg && onLeg.length
            ? Math.max(...onLeg.map(([c, which]) => splitLeg(roundFrom(angleOf(x, y, z), c) * round, round, which)))
            : 0;
        if (slope) {
          const sx = Math.max(-1, Math.min(1, x / (legX(z) + round)));
          const sy = round > 1e-6 ? Math.max(-1, Math.min(1, (legY(z) - y) / round)) : 0;
          split = Math.min(split + slope.rise(sx, sy), slope.room);
        }
        // (A ragged hem runs up and down round the leg.)
        const ragged = edge.ragged ? edge.ragged * raggedWave(angleOf(x, y, z) * round) : 0;
        const legs = z - (height + rise + split + ragged);
        if (!cutHigh) return legs;
        // (A cut that rises up the leg (cheeky): by the middle behind, no lower than the top of the gap between the
        // thighs, and a gusset strip under the crotch. Left as it rose, the cloth lining that gap hung below the hem
        // behind; in front the line is up the crease already, and lifted there too it was cut in notches.)
        const ax = Math.abs(x);
        const gap = legs + (z - crotch - GAP_TOP - legs) * (1 - smoothstep(GAP_WIDE, 2 * GAP_WIDE, ax)) * behind;
        return Math.max(Math.min(legs, gap), Math.min(GAP_STRIP - ax, z - crotch - GUSSET_FROM));
      },
      along: (x, y, z) => angleOf(x, y, z) * Math.hypot(Math.abs(x) - legX(z), y - legY(z)),
    };
  },
  // A neckline (make_realistic.py `_neck`). `round`: a superellipse on the body unrolled over the shoulders, its
  // middle `front` down from the shoulders' ridge in front and `back` behind, meeting the ridge `width` out from the
  // middle, `square` its power (1 a V, 2 an oval, higher a squarer U). `level`: level round the body and the upper
  // arms at its height (strapless, off the shoulders). Keeps what's outside it, below.
  neckline(marks, edge) {
    if (edge.shape === "level") return EDGES.level(marks, { ...edge, dip: 0 });
    const { front, back, width } = edge;
    const square = edge.square ?? 2;
    return {
      inside: (x, y, z) => {
        const [ax, v] = unrolled(marks, x, y, z);
        const low = v < 0 ? front : back;
        const field = (((ax / width) ** square + (Math.abs(v) / low) ** square) ** (1 / square) - 1) * width;
        // (And nothing up the neck, inside where the ridge's table starts and NECK_UP over it: unrolled, a point far
        // enough up the back of the neck is as far from the ridge as one down the back, and outerwear's collar as
        // built, standing up the neck, kept a strip round the back of it over the neckline.)
        return ax < marks.ridge.x[0] ? Math.min(field, marks.ridge.z[0] + NECK_UP - z) : field;
      },
      // (Round the curve from the middle in front to the middle behind, each side its own way.)
      along: (x, y, z) => {
        const [ax, v] = unrolled(marks, x, y, z);
        return Math.sign(x || 1) * Math.atan2(v / (v < 0 ? front : back), ax / width) * width;
      },
    };
  },
  // A pair of panties' leg openings. Each runs from a narrow gusset between the legs (`gusset`: metres either side
  // of the middle it stays at the crotch, `drop` under it) up the crease of the leg to the hip, `side` metres over
  // the hips there (no higher than SIDE_UNDER under the waistband, `edges.top`), and behind across the buttocks: how it rises is a curve, `front` and `back` its power
  // (under 1 it rises steeply from the gusset and follows the crease; over 1 it stays low and covers the buttocks),
  // `backGusset` how wide the strip behind is where it starts (a thong's narrow); with `string`, up to the waistband
  // at the hip, so only its band is left there, a string. With `down`, a level line round
  // each thigh that far under the crotch instead (boyshorts, boxer briefs). Keeps what's over it.
  opening(marks, edge, edges) {
    const crotch = marks.heights.crotch;
    const down = edge.down ?? 0;
    if (down > 0) return EDGES.level(marks, { at: "crotch", by: -down, keep: "above" });
    const top = edges?.top ? heightOf(marks, edges.top) + (edges.top.hipRise ?? 0) : Infinity;
    // (A waistband up high over the hips takes the sides up with it, as high again: the side stays as tall.)
    const side = edge.string
      ? top - STRING_UNDER
      : Math.min(marks.heights.hips + (edge.side ?? 0.065) + (edges?.top?.hipRise ?? 0), top - SIDE_UNDER);
    const sideX = interp(marks.sides, "x", side);
    const base = crotch + (edge.drop ?? 0);
    const rise = (ax, gusset, power) =>
      (side - base) * Math.min(1, Math.max(0, (ax - gusset) / (sideX - gusset))) ** power;
    const level = EDGES.level(marks, { at: "crotch" });
    // (And never nearer the waistband than that where it runs, not only at the hip: a waistband dipping behind ran
    // under a G-string's line there, and its string across the back was cut away.)
    const waistband = edges?.top ? EDGES[edges.top.type](marks, edges.top) : null;
    const under = edge.string ? STRING_UNDER : SIDE_UNDER;
    return {
      inside: (x, y, z) => {
        const ax = Math.abs(x);
        const f = frontOf(marks, y, z);
        const front = rise(ax, edge.gusset ?? 0.018, edge.front ?? 0.5);
        const back = rise(ax, edge.backGusset ?? edge.gusset ?? 0.018, edge.back ?? 0.7);
        const line = base + back + (front - back) * f;
        const legs = z - (waistband ? Math.min(line, z + waistband.inside(x, y, z) - under) : line);
        // (And the gusset itself, a strip under the crotch from front to back as wide as the gusset's middle,
        // whatever its height: the leg line starts at the top of the gap between the thighs, `drop`, which the
        // crotch's underside dips under, and cut by it alone the crotch was left bare.)
        const wide =
          ((edge.backGusset ?? edge.gusset ?? 0.018) +
            ((edge.gusset ?? 0.018) - (edge.backGusset ?? edge.gusset ?? 0.018)) * f) *
          GUSSET_STRIP;
        return Math.max(legs, Math.min(wide - ax, z - crotch - GUSSET_FROM));
      },
      along: level.along,
    };
  },
  // A bra's cups and straps: the top edge of its cups and band, and its straps, all as one edge. In front, from the
  // gore between the cups (`gore` over the cups' lower edge, CUP_UNDER under the bust's point) up over each cup to
  // where its strap is sewn on (`strapOut` out from the bust's point, `apex` over it), as a curve (`rise` its power:
  // under 1 it climbs steeply from the gore and runs level across the cup, a balconette's; over 1 it stays low by the
  // gore, a plunge's), then down to the band at the side, `wing` over the band's lower edge (`edges.band`); behind,
  // from there to `back` over it at the hooks. A strap `strap` wide from where it's sewn on up over the shoulder at
  // STRAP_OVER out from the middle and down behind to the band `strapBack` out from the middle (a racerback's near
  // it); none with `strap` 0. With `shape` "level", the top is level round the body `apex` over the bust's point (a
  // bandeau). Keeps what's under it.
  cups(marks, edge, edges) {
    const [bx, , bz] = marks.bust;
    const low = edges?.band ? heightOf(marks, edges.band) : bz - CUP_UNDER - 0.02;
    const strapInside = (x, y, z, top, sx, sz, f) => {
      if (!(edge.strap > 0)) return -1;
      const ax = Math.abs(x);
      const shoulder = marks.heights.shoulder;
      const strapFront = sx + (STRAP_OVER - sx) * Math.min(1, Math.max(0, (z - sz) / (shoulder - sz)));
      const backTop = low + (edge.back ?? 0.034);
      const strapBack =
        STRAP_OVER +
        ((edge.strapBack ?? 0.088) - STRAP_OVER) * Math.min(1, Math.max(0, (shoulder - z) / (shoulder - backTop)));
      const strapX = strapBack + (strapFront - strapBack) * f;
      return Math.min(edge.strap / 2 - Math.abs(ax - strapX), z - (top - 0.01));
    };
    if (edge.shape === "level") {
      const level = bz + (edge.apex ?? 0.03);
      return {
        inside: (x, y, z) =>
          Math.max(level - z, strapInside(x, y, z, level, bx + (edge.strapOut ?? 0), level, frontOf(marks, y, z))),
        along: EDGES.level(marks, { at: "bust" }).along,
      };
    }
    const gore = bz - CUP_UNDER + (edge.gore ?? 0.016);
    const [sx, sz] = [bx + (edge.strapOut ?? 0.018), bz + (edge.apex ?? 0.045)];
    const side = interp(marks.sides, "x", bz);
    const wing = low + (edge.wing ?? 0.07);
    const back = low + (edge.back ?? 0.034);
    const rise = edge.rise ?? 1.3;
    return {
      inside: (x, y, z) => {
        const ax = Math.abs(x);
        const f = frontOf(marks, y, z);
        const t = Math.min(1, Math.max(0, (ax - sx) / Math.max(side - sx, 1e-3)));
        const frontTop =
          ax < sx ? gore + (sz - gore) * (ax / Math.max(sx, 1e-3)) ** rise : sz - (sz - wing) * smoothstep(0, 1, t);
        const backTop = back + (wing - back) * Math.min(1, ax / side) ** 2;
        const top = backTop + (frontTop - backTop) * f;
        return Math.max(top - z, strapInside(x, y, z, top, sx, sz, f));
      },
      along: EDGES.level(marks, { at: "bust" }).along,
    };
  },
  // An armhole or a sleeve's hem (make_realistic.py `_sleeve`). With `sleeve` 0 the arms are bare: the armhole runs
  // from the shoulders' ridge, `strap` out past the neckline's width (the strap left over the shoulder), round the
  // arm to `drop` under the armpit. Else the sleeve is cut straight across the arm, `sleeve` metres along it from the
  // shoulder joint. Keeps the body's side.
  sleeve(marks, edge, edges) {
    const sleeve = edge.sleeve ?? 0;
    if (sleeve > 0) {
      // (Round the arm: the angle from straight up and out across it, as the left arm has it.)
      const [shoulder, elbow] = marks.arm;
      const [dx, dz] = [elbow[0] - shoulder[0], elbow[2] - shoulder[2]];
      const [ux, uz] = [-dz / Math.hypot(dx, dz), dx / Math.hypot(dx, dz)];
      return {
        inside: (x, y, z) => (onArm(marks, x, y, z) ? sleeve - alongArm(marks, x, y, z)[0] : sleeve),
        along: (x, y, z) => {
          const [, nx, ny, nz] = alongArm(marks, x, y, z);
          return Math.atan2(y - ny, (Math.abs(x) - Math.abs(nx)) * ux + (z - nz) * uz) * ARM_ROUND;
        },
      };
    }
    const neck = edges?.neck;
    const strapOut = Math.min(STRAP_OUT_MOST, (neck?.shape === "level" ? 0.09 : (neck?.width ?? 0.09)) + edge.strap);
    const drop = edge.drop ?? 0.025;
    const wide = interp(marks.sides, "x", marks.heights.armpit - drop) + 0.012 - strapOut;
    const deep = marks.heights.shoulder - marks.heights.armpit + drop;
    return {
      inside: (x, y, z) => {
        if (onArm(marks, x, y, z)) return -0.05;
        const [ax, v] = unrolled(marks, x, y, z);
        return (Math.hypot((ax - strapOut - wide) / wide, v / deep) - 1) * wide;
      },
      along: (x, y, z) => {
        const [ax, v] = unrolled(marks, x, y, z);
        return Math.atan2(v / deep, (ax - strapOut - wide) / wide) * wide;
      },
    };
  },
  // Overalls' bib, straps and waist, as one edge (make_realistic.py `_bib`, measured the same way): the waist's top at
  // `waistFront` in front and `waistBack` behind; a bib in front up to `bib`, `bibTop` either side of the middle at
  // its top and `bibFoot` at the waist; two straps `strap` wide from the bib's top corners up over the shoulders,
  // `strapOver` out from the middle, and down the back to its waist `strapBack` out from the middle, on their own side
  // or crossed to the other (`cross`); and an opening down each side from the waist's top to `slit`, `slitWide`
  // either side of the side seam, coming to a point. Keeps what's inside.
  bib(marks, edge) {
    const [top, front, back, slit] = ["bib", "waistFront", "waistBack", "slit"].map((key) =>
      heightOf(marks, edge[key]),
    );
    const shoulder = marks.heights.shoulder;
    const half = edge.strap / 2;
    const corner = edge.bibTop - half;
    const end = edge.cross ? -edge.strapBack : edge.strapBack;
    const within = (t) => Math.min(1, Math.max(0, t));
    return {
      inside: (x, y, z) => {
        const f = frontOf(marks, y, z);
        const dy = y - interp(marks.middle, "y", z);
        const wide = edge.bibTop + (edge.bibFoot - edge.bibTop) * within((top - z) / (top - front));
        let inside = Math.max(back + (front - back) * f - z, Math.min(top - z, wide - Math.abs(x), -dy));
        const xFront = corner + (edge.strapOver - corner) * within((z - top) / (shoulder - top));
        const xBack = edge.strapOver + (end - edge.strapOver) * within((shoulder - z) / (shoulder - back));
        const at = xBack + (xFront - xBack) * f;
        const low = back + (top - back) * f - BIB_STRAP_INTO;
        for (const side of [1, -1]) inside = Math.max(inside, Math.min(half - Math.abs(x - side * at), z - low));
        const gap = (edge.slitWide ?? 0) * smoothstep(slit, slit + BIB_SLIT_POINT, z);
        return Math.min(inside, Math.max(Math.abs(dy) - gap, slit - z, z - front - BIB_SLIT_OVER));
      },
      // (Along the straps, how far from the shoulders' ridge; along the bib, the waist and the side openings, that and
      // how far out from the middle, so the stitches run on round the bib's corners.)
      along: (x, y, z) => {
        const [ax, v] = unrolled(marks, x, y, z);
        const onStrap = z > back + (top - back) * frontOf(marks, y, z) + 0.005;
        return onStrap ? Math.abs(v) : ax + Math.abs(v);
      },
    };
  },
  // A front opening down the middle in front (make_realistic.py `_opening`): its two edges `open` metres either side
  // of the middle (a zip's or buttons' few millimetres, or apart, hanging open), straight down from the collar to the
  // hem; none with `open` 0 (a pullover). Measured across, and on round the sides behind the trunk's middle, so the
  // field runs on smoothly round the body. Keeps the sides.
  front(marks, edge) {
    const open = edge.open ?? 0;
    if (!(open > 0)) return { inside: () => 1, along: (x, y, z) => z };
    return {
      inside: (x, y, z) => Math.abs(x) - open + Math.max(0, y - interp(marks.middle, "y", z)),
      along: (x, y, z) => z,
      metres: true,
    };
  },
  // A hood's face edge (make_realistic.py with_hoods): a hood isn't cut from the skin, so its points carry how far in
  // from its face edge they are and how far along it (`hood`), measured as it's made; the rest of the garment is
  // nowhere near it (cutMeshes).
  hood() {
    return { stored: true, inside: () => 1, along: () => 0 };
  },
};

// A garment's hoods (a variant's `hood`), numbered as make_realistic.py with_hoods numbers them in each point's `hood`.
export const HOODS = ["up", "down"];
// The front opening cuts a hood only near its front ends (cutMeshes): under HOOD_FRONT_TOP over the shoulders' height
// (round the front of the neck; not over the forehead). Over that its field rises HOOD_FRONT_STEEP times as fast, so
// the opening's band (a zip's) isn't drawn on the hood.
const HOOD_FRONT_TOP = 0.03;
const HOOD_FRONT_STEEP = 10;

/**
 * A family's variant for `options` (each option's value, as looks.js wornOptions gives them): { key, edges (each
 * edge's parameters, its patches merged), finish (each edge's finish), picture (its style picture's name, any
 * option it names filled in), file (the built base it's cut from: the family's, or `<family>-<base>` for a family
 * with `bases`, whose cut chooses one) }, or null for a family with no edges (one garment, as built).
 */
export function variantOf(
  familyName,
  options = {},
  {
    hemWidth = 1,
    splitWidth = 0,
    splitHeight = SPLIT_USUAL,
    slopeHeight = SLOPE_USUAL,
    tuck = null,
    ragged = false,
    tears = [],
  } = {},
) {
  const family = GARMENTS.families[familyName];
  if (!family?.edges) return null;
  const edges = Object.fromEntries(Object.entries(family.edges).map(([name, edge]) => [name, { ...edge }]));
  let finish = { ...family.finish };
  let picture = family.picture;
  let base = family.base;
  let pieces = null;
  let crease = false;
  let metal = null;
  let knot = false;
  let fasten = null;
  let rivets = false;
  let heel = null;
  let hood = null;
  // (An option only for some values of others, `onlyWith`, is its first value with any other: the panel hides it.)
  const chosen = (option) => options[option] ?? family.options[option].values[0][0];
  for (const [option, spec] of Object.entries(family.options ?? {})) {
    const { values, onlyWith } = spec;
    const shown = Object.entries(onlyWith ?? {}).every(([other, list]) => list.includes(chosen(other)));
    // (A `many` option, its values joined with "+" (Split at, Sloped from), sets one field of its edges to them.)
    if (spec.many) {
      const value = (shown ? optionValue(spec, options[option]) : undefined) ?? optionUsual(spec);
      for (const [edge, field] of Object.entries(spec.sets)) edges[edge] = edgeWith(edges[edge], { [field]: value });
      continue;
    }
    const patch = ((shown && values.find(([value]) => value === options[option])) || values[0])[2];
    for (const [key, part] of Object.entries(patch)) {
      if (key === "finish") finish = { ...finish, ...part };
      else if (key === "picture") picture = part;
      else if (key === "base") base = part;
      // (A style's pieces, then the Pockets choice's changes to them.)
      else if (key === "pieces") pieces = { ...pieces, ...part };
      // (A pressed crease down the legs, creasesOf; the colour of its metal, realistic-metal.js METAL_FINISHES.)
      else if (key === "crease") crease = part === true;
      else if (key === "metal") metal = part;
      // (A top's hem tied in a knot in front, placeKnot.)
      else if (key === "knot") knot = part === true;
      // (What closes a front opening, placeFasten: a zip's pull, or buttons of a METAL kind.)
      else if (key === "fasten") fasten = part;
      // (Overalls' rivets at their front pockets' ends, placeBib.)
      else if (key === "rivets") rivets = part === true;
      // (A shoe's heel, its height and shape: heels.js, which poses the foot on it and models it.)
      else if (key === "heel") heel = { ...heel, ...part };
      // (Outerwear's hood, up or down: HOODS, cutMeshes.)
      else if (key === "hood") hood = part;
      else edges[key] = edgeWith(edges[key], part);
    }
  }
  const filled = picture.replace(/\{(\w+)\}/gu, (_, option) => options[option] ?? family.options[option].values[0][0]);
  const key = `${familyName}:${Object.keys(family.options ?? {})
    .map((option) => `${option}=${options[option] ?? ""}`)
    .join(",")}`;
  const file = family.bases ? `${familyName}-${base}` : familyName;
  // (A split's foot widened by `splitWidth`, and how long it is by `splitHeight`, a look's, 0 to 1 each: splitOf.)
  for (const edge of Object.values(edges))
    if (edge.splitShape && edge.splitShape !== "none") {
      if (splitWidth > 0) edge.splitWidth = splitWidth;
      edge.splitShare = splitHeight;
    }
  // (A slope's height by `slopeHeight`, a look's, 0 to 1: slopeOf.)
  const sloped = Object.values(edges).filter((edge) => placesOf(edge.slopeFrom).length);
  for (const edge of sloped) edge.slopeShare = slopeHeight;
  // (Tucked in, a top: its hem cut along the waistband of what's worn below it, `tuck` (that edge's parameters),
  // TUCK_UNDER under its top, where the band covers it, with no split: realistic-clothes.js wornOf.)
  if (tuck && edges.hem?.type === "level")
    edges.hem = {
      ...tuck,
      label: edges.hem.label,
      keep: "above",
      by: (tuck.by ?? 0) - TUCK_UNDER,
      splitShape: "none",
      slopeFrom: "",
    };
  const tuckKey = tuck ? `,tuck=${JSON.stringify(edges.hem)}` : "";
  // (Nothing sewn on, all of a style's pieces left off, or a style with none the Pockets choice changed: none.)
  if (pieces && !Object.values(pieces).some(Boolean)) pieces = null;
  // (Ragged hems, a look's: the legs' or a skirt's hem cut RAGGED up and down, finished frayed.)
  const hems = Object.entries(edges).filter(
    ([, edge]) => edge.type === "leg" || (edge.type === "level" && edge.keep === "above"),
  );
  if (ragged)
    for (const [name, edge] of hems) {
      edge.ragged = RAGGED;
      finish = { ...finish, [name]: "frayed" };
    }
  // (Tears, a look's: pants' only, where TEAR_SPOTS has them, in its order, each with its place's `where` and its
  // reach as made wider and longer: tearOf.)
  const asked = tears.map(tearOf).filter(Boolean);
  const torn = Object.values(edges).some((edge) => edge.type === "leg")
    ? TEAR_SPOTS.flatMap(([name, , where]) => {
        const tear = asked.find(({ spot }) => spot === name);
        return tear ? [{ ...tear, where, half: [where.half[0] * tear.wide, where.half[1] * tear.high] }] : [];
      })
    : [];
  const tearKey = torn.map(
    ({ spot, kind, wide, high, up, across }) => `${spot}:${kind}:${wide}:${high}:${up}:${across}`,
  );
  const distressKey = `${ragged && hems.length ? ",ragged" : ""}${torn.length ? `,tears=${tearKey.join("+")}` : ""}`;
  // (Its hems and bands as wide as their finishes say, times `hemWidth`, a look's: looks.js HEM_WIDTH.)
  const splitKey = `${splitWidth > 0 ? `,splitWidth=${splitWidth}` : ""},splitHeight=${splitHeight}${sloped.length ? `,slopeHeight=${slopeHeight}` : ""}${tuckKey}${distressKey}`;
  // (Its finishes in the order of the edges' numbers in a point's hem: its edges', then what's sewn on's, sewOn.)
  const finishes = [
    ...Object.keys(edges).map((edge) => finish[edge]),
    ...(pieces ? PIECE_EDGES.map(([, name]) => name) : []),
  ];
  return {
    key: `${key},hem=${hemWidth}${splitKey}`,
    family: familyName,
    file,
    edges,
    finish,
    finishes,
    pieces,
    tears: torn,
    picture: filled,
    hemWidth,
    crease: crease && Object.values(edges).some((edge) => edge.type === "leg"),
    metal,
    knot: knot && edges.hem?.type === "level" && edges.hem.keep === "above",
    fasten: edges.front?.type === "front" && edges.front.open > 0 ? fasten : null,
    rivets: rivets && edges.top?.type === "bib",
    heel: heel?.height > 0 ? { shape: "block", ...heel } : null,
    hood: HOODS.includes(hood) && Object.values(edges).some((edge) => edge.type === "hood") ? hood : null,
  };
}

const STEP = 0.003; // metres: how far apart a field is sampled to measure how steeply it changes along the cloth
const LEAST_SLOPE = 0.25; // a field never counts as changing more slowly than this, metre for metre

/**
 * Each point's distance inside an edge along the cloth (metres): the edge's `inside`, divided by how steeply it
 * changes along the surface there (its gradient with the part across the surface taken out). So an edge running
 * at a slant, a dolphin short's arch, is measured in true metres too. An edge whose `inside` is in metres already
 * (`metres`: a front opening's, which has no slope on its own middle line, where the garment's halves meet) is taken
 * as it is.
 */
function fieldOf(kind, position, normal) {
  const count = position.length / 3;
  const out = new Float32Array(count);
  const along = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [position[i * 3], -position[i * 3 + 2], position[i * 3 + 1]];
    const [nx, ny, nz] = [normal[i * 3], -normal[i * 3 + 2], normal[i * 3 + 1]];
    const f = kind.inside(x, y, z);
    let gx = (kind.inside(x + STEP, y, z) - kind.inside(x - STEP, y, z)) / (2 * STEP);
    let gy = (kind.inside(x, y + STEP, z) - kind.inside(x, y - STEP, z)) / (2 * STEP);
    let gz = (kind.inside(x, y, z + STEP) - kind.inside(x, y, z - STEP)) / (2 * STEP);
    const n = Math.hypot(nx, ny, nz) || 1;
    const across = (gx * nx + gy * ny + gz * nz) / n;
    gx -= (across * nx) / n;
    gy -= (across * ny) / n;
    gz -= (across * nz) / n;
    out[i] = kind.metres ? f : f / Math.max(LEAST_SLOPE, Math.hypot(gx, gy, gz));
    along[i] = kind.along(x, y, z);
  }
  return { field: out, along };
}

const WELD = 1e-4; // metres: points nearer than this are one point of the cloth, cut apart at a seam

/**
 * `normal` (one a point of `position`) with the points at one place given one normal, their sum's direction: a
 * seam's two sides, each panel's normal leaning its own way, are measured alike, so a band runs on across it.
 */
function weldedNormals(position, normal) {
  const sums = new Map();
  const keyOf = (i) =>
    `${Math.round(position[i * 3] / WELD)},${Math.round(position[i * 3 + 1] / WELD)},${Math.round(position[i * 3 + 2] / WELD)}`;
  const count = position.length / 3;
  for (let i = 0; i < count; i++) {
    const key = keyOf(i);
    const sum = sums.get(key) ?? [0, 0, 0];
    for (let c = 0; c < 3; c++) sum[c] += normal[i * 3 + c];
    sums.set(key, sum);
  }
  const out = new Float32Array(normal.length);
  for (let i = 0; i < count; i++) out.set(sums.get(keyOf(i)), i * 3);
  return out;
}

/**
 * A triangle soup split along where `values` (a number per point) is `level`: every triangle it crosses cut in
 * three along the line, the new points made between the two they lie on (every attribute in `soup.attributes`,
 * and every per-point list in `soup.fields`, in between too; skin weights, which can't be, from the nearer).
 * Gives the soup with its triangles' `under` (whether each lies under the level).
 */
/** A new point of `soup`, `t` of the way from point `i` to point `j` (skin weights from the nearer); its number. */
function pointBetween(soup, i, j, t) {
  const at = soup.count++;
  for (const { size, list, nearest } of Object.values(soup.attributes))
    for (let c = 0; c < size; c++)
      list.push(
        nearest
          ? list[(t < 0.5 ? i : j) * size + c]
          : list[i * size + c] + (list[j * size + c] - list[i * size + c]) * t,
      );
  for (const list of Object.values(soup.fields)) list.push(list[i] + (list[j] - list[i]) * t);
  return at;
}

const edgeKey = (i, j) => (i < j ? i * 0x100000 + j : j * 0x100000 + i);

function splitAt(soup, values, level) {
  const crossings = new Map();
  const crossing = (i, j) => {
    const key = edgeKey(i, j);
    if (!crossings.has(key)) {
      const t = Math.min(1, Math.max(0, (values[i] - level) / (values[i] - values[j])));
      crossings.set(key, pointBetween(soup, i, j, t));
      values.push(level);
    }
    return crossings.get(key);
  };
  const tris = [];
  const under = [];
  for (let t = 0; t < soup.tris.length; t += 3) {
    const ids = [soup.tris[t], soup.tris[t + 1], soup.tris[t + 2]];
    const below = ids.map((v) => values[v] < level);
    const n = below.filter(Boolean).length;
    if (n === 0 || n === 3) {
      tris.push(...ids);
      under.push(n === 3);
      continue;
    }
    // (The one point on its own side, and the two on the other: a triangle and a quad's two.)
    const k = n === 1 ? below.indexOf(true) : below.indexOf(false);
    const [a, b, c] = [ids[k], ids[(k + 1) % 3], ids[(k + 2) % 3]];
    const [ab, ac] = [crossing(a, b), crossing(a, c)];
    const alone = n === 1;
    tris.push(a, ab, ac, ab, b, c, ab, c, ac);
    under.push(alone, !alone, !alone);
  }
  soup.tris = tris;
  return under;
}

// The gap between the thighs under the crotch: SLOT_X either side of the middle, from SLOT_DOWN under the crotch
// landmark up to GAP_TOP over it, where the crotch's underside is.
const SLOT_X = 0.035;
const SLOT_DOWN = 0.08;

/**
 * A garment whose legs end near the crotch (panties' leg openings, or a leg cut within GAP_SHORT under it) with its
 * cloth in the gap between the thighs lifted onto the gap's top, in place, before it's cut: there it spans from one
 * thigh to the other as a crotch seam does, where fitted to the skin it lined the gap, and cut there it hung as a flap
 * between the thighs, behind most. Eased off over the gap's outer half. A longer leg keeps lining the gap, as cloth
 * sandwiched between the thighs does.
 */
function bridgeCrotch(soup, variant, marks) {
  const crotch = marks.heights.crotch;
  const short = Object.values(variant.edges).some(
    (edge) =>
      (edge.type === "opening" && !(edge.down > 0)) ||
      (edge.type === "leg" && heightOf(marks, edge) > crotch - GAP_SHORT),
  );
  if (!short) return;
  const position = soup.attributes.position.list;
  const top = crotch + GAP_TOP;
  for (let v = 0; v < soup.count; v++) {
    const [x, up] = [position[v * 3], position[v * 3 + 1]];
    if (up >= top || up < crotch - SLOT_DOWN) continue;
    const lift = 1 - smoothstep(SLOT_X / 2, SLOT_X, Math.abs(x));
    position[v * 3 + 1] = up + (top - up) * lift;
  }
}

const CUT_SMOOTH = 3; // times the points along a cut are evened out with their neighbours along it (smoothCuts)
const CUT_WELD = 0.0006; // metres: points this near are one for smoothCuts (a seam's two panels lie up to 0.5 mm apart)

/**
 * The lines a cut made, its garment's edges and where its trim meets its cloth, evened out along themselves, in
 * place (`trim`: whether each triangle is the trim's). Cut straight across each of the cloth's triangles, a centimetre
 * or so wide, a curve was drawn as a zigzag; each point on the line moves halfway to the middle of its two
 * neighbours along it, CUT_SMOOTH times. A point where lines meet, a corner, stays.
 */
function smoothCuts(soup, trim, region = null) {
  const position = soup.attributes.position.list;
  const one = new Int32Array(soup.count);
  const firsts = new Map();
  for (let v = 0; v < soup.count; v++) {
    const key = [0, 1, 2].map((c) => Math.round(position[v * 3 + c] / CUT_WELD)).join(",");
    if (!firsts.has(key)) firsts.set(key, v);
    one[v] = firsts.get(key);
  }
  // (An edge, its two points' first copies → [triangles, the first's part, whether another's differs]: the trim
  // -1, else its region, sewOn's.)
  const uses = new Map();
  for (let t = 0; t < soup.tris.length / 3; t++)
    for (let k = 0; k < 3; k++) {
      const [a, b] = [one[soup.tris[t * 3 + k]], one[soup.tris[t * 3 + ((k + 1) % 3)]]];
      if (a === b) continue;
      const key = a < b ? a * soup.count + b : b * soup.count + a;
      const part = trim[t] ? -1 : (region?.[t] ?? 0);
      const use = uses.get(key) ?? [0, part, false];
      use[0]++;
      if (part !== use[1]) use[2] = true;
      uses.set(key, use);
    }
  const along = new Map();
  for (const [key, [count, , differs]] of uses) {
    if (!(count === 1 || (count === 2 && differs))) continue;
    const [a, b] = [Math.floor(key / soup.count), key % soup.count];
    for (const [p, q] of [
      [a, b],
      [b, a],
    ]) {
      if (!along.has(p)) along.set(p, []);
      along.get(p).push(q);
    }
  }
  const at = new Map([...along.keys()].map((p) => [p, [0, 1, 2].map((c) => position[p * 3 + c])]));
  for (let pass = 0; pass < CUT_SMOOTH; pass++) {
    const next = new Map(at);
    for (const [p, near] of along) {
      if (near.length !== 2) continue;
      const [a, b] = near.map((q) => at.get(q));
      next.set(
        p,
        at.get(p).map((value, c) => value * 0.5 + (a[c] + b[c]) * 0.25),
      );
    }
    for (const [p, value] of next) at.set(p, value);
  }
  for (let v = 0; v < soup.count; v++) {
    const moved = at.get(one[v]);
    if (moved) for (let c = 0; c < 3; c++) position[v * 3 + c] = moved[c];
  }
}

// What jeans, trousers and cargo pants have sewn on (a family style's `pieces`, docs/GARMENTS.md "What pants have
// sewn on"): built from their own cloth as they're cut, so they follow every rise, waistband, length, leg shape and
// fit. Each is placed by how far under the waistband's lower edge a point is (`d`, along the cloth), how far across
// from the middle, how far in front of the side seam (the `side` field), or where round the leg it is. In Blender's
// axes, metres.
//
// Front pockets (`pockets`: "scoop", or true, or "slant"): an opening from the band `in` across from the middle,
// down and out to `in` + `out` across `down` under the band, past the side seam, which it meets first: a scoop as a
// quarter ellipse, jeans', a slant straight, trousers'. The cloth inside it is the pocket's facing, cut free of the
// front along the opening and lying FACE_IN under it, with a strip UNDERLAP wide running on under the front, so
// nothing shows through. The front's edge along it is finished (pocket_edge) and stands off a little (`lip`; how
// far, realistic-clothes.js POCKET_LIP), easing off over LIP_EASE. The opening's ends, END_EASE long, are tacked shut.
const POCKET_CUTS = {
  scoop: { in: 0.095, out: 0.085, down: 0.075, round: true },
  slant: { in: 0.11, out: 0.07, down: 0.15, round: false },
};
const UNDERLAP = 0.014;
const FACE_IN = 0.0008;
const LIP_EASE = 0.025;
const END_EASE = 0.012;
// Back patch pockets: a pentagon each side behind, [across from the middle, down from its top], going round
// clockwise seen from behind, BACK_DEEP to its point; its top BACK_UNDER under the band's lower edge behind at every
// rise, so it sits as far from the waistline on high-, mid- and low-rise pants alike; shorter only where its point
// would reach past BACK_FOOT under the crotch's landmark, into the fold under the buttocks (BACK_TOP over the hips'
// landmark where no band is found).
const BACK_POCKET = [
  [0.035, 0],
  [0.125, 0],
  [0.125, 0.105],
  [0.08, 0.125],
  [0.035, 0.105],
];
// (A welt pocket, trousers': a welt across the opening's foot, WELT [across, down] from the pocket's top. A flapped
// one, cargo pants': a patch pocket with a flap over its top, BACK_FLAP, fastened with a snap at SNAP_AT on it.)
const WELT = [
  [0.035, 0.012],
  [0.125, 0.012],
  [0.125, 0.032],
  [0.035, 0.032],
];
const BACK_FLAP = [
  [0.03, -0.006],
  [0.13, -0.006],
  [0.13, 0.04],
  [0.08, 0.05],
  [0.03, 0.04],
];
const SNAP_AT = [0.08, 0.04];
const BACK_DEEP = 0.125;
const BACK_UNDER = 0.047;
const BACK_TOP = 0.085;
const BACK_FOOT = 0.025;
// The fly: over the zip on the left front, FLY_WIDE across from the middle, FLY_DOWN under the band at the middle,
// its J's straight side FLY_STRAIGHT of that long; shorter where the crotch is nearer the band (FLY_CLEAR over it).
const FLY_WIDE = 0.036;
const FLY_DOWN = 0.13;
const FLY_STRAIGHT = 0.69;
const FLY_CLEAR = 0.045;
// Belt loops: LOOP_HALF either side of each one's middle, the band's height, at these places [across, behind].
const LOOP_HALF = 0.005;
const LOOPS = [
  [0, true],
  [0.12, true],
  [-0.12, true],
  [0.115, false],
  [-0.115, false],
];
// Cargo pockets (`cargo`): a bellows pocket on the outside of each thigh, CARGO_HALF either side of the leg's outside
// round it, from CARGO_UNDER under the crotch down CARGO_DEEP; filled out to CARGO_PUFF at its middle (`puff`, easing
// in over CARGO_EASE from its edges), a flap over its top (CARGO_FLAP deep, a little wider) fastened with a snap
// CARGO_SNAP under the pocket's top.
const CARGO_HALF = 0.08;
const CARGO_UNDER = 0.03;
const CARGO_DEEP = 0.2;
const CARGO_PUFF = 0.01;
const CARGO_EASE = 0.035;
const CARGO_FLAP = 0.058;
const CARGO_SNAP = 0.046;
// What's sewn on is copied RAISE_GAP out from the cloth (so the two aren't one, realistic-clothes.js WELD); worn, it's
// lifted onto the cloth's outside (`raise`: how many layers of cloth are under it there).
const RAISE_GAP = 0.0007;
/** The edges what's sewn on adds, numbered after a variant's own edges, and their finishes. */
export const PIECE_EDGES = [
  ["pocket", "pocket_edge"],
  ["backPocket", "patch_pocket"],
  ["fly", "fly"],
  ["loop", "belt_loop"],
  ["welt", "welt"],
  ["cargo", "cargo_pocket"],
  ["flap", "pocket_flap"],
];
/** The metal and buttons (realistic-metal.js), by their number in a point's `anchor` (1 the first). */
export const METAL = ["button", "rivet", "zip", "snap", "flat", "knot", "buckle", "slider"];

/** How far in front of the side seam a point is (Blender's axes), for fieldOf to measure along the cloth. */
const sideKind = (marks) => ({ inside: (x, y, z) => interp(marks.middle, "y", z) - y, along: () => 0 });

/**
 * The front pockets' scoop as two fields for fieldOf (Blender's axes), from the waistband's edge kind (`top`, its
 * band `band` wide): `pocket`, how far outside the scoop (negative inside it, where the facing is: in front of the
 * side seam, under the band, out past the curve), and `underlap`, the same UNDERLAP further out.
 */
function scoopKinds(marks, top, band, cut) {
  const shape = POCKET_CUTS[cut === true ? "scoop" : cut];
  const parts = (x, y, z) => {
    const d = top.inside(x, y, z) - band;
    const down = Math.min(Math.max(d, 0), shape.down) / shape.down;
    const out = shape.round ? 1 - Math.sqrt(Math.max(0, 1 - down * down)) : down;
    const across = shape.in + shape.out * out;
    return [across - Math.abs(x) + Math.max(0, d - shape.down), d, y - interp(marks.middle, "y", z)];
  };
  return {
    pocket: { inside: (x, y, z) => Math.max(...parts(x, y, z).map((v, i) => (i === 1 ? -v : v))), along: () => 0 },
    underlap: {
      inside: (x, y, z) => {
        const [c, d, behind] = parts(x, y, z);
        return Math.max(c - UNDERLAP, -d, behind);
      },
      along: () => 0,
    },
  };
}

/**
 * A convex polygon's field ([[across, down], …], clockwise in those): how far inside it a point (`u` across, `v`
 * down) is, to its nearest side; negative outside.
 */
export function polygonField(polygon, u, v) {
  let least = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[(i + 1) % polygon.length];
    least = Math.min(least, ((v - ay) * (bx - ax) - (u - ax) * (by - ay)) / Math.hypot(bx - ax, by - ay));
  }
  return least;
}

/**
 * Each point of `soup`'s place on a garment's sewn-on pieces (`variant.pieces`), from its fields `in_top` (the
 * waistband's; `band` its width), `pocket` and `underlap` (scoopKinds'): { pocket (negative inside the front
 * pockets' scoop, the facing), facing (negative within UNDERLAP of it, the underlap), list (each copied piece:
 * { edge, loop }), pieces (each point's [field, along] for each: positive inside) }.
 */
function piecesOf(soup, variant, marks, band) {
  const position = soup.attributes.position.list;
  const top = soup.fields.in_top;
  const side = soup.fields.side;
  const { pieces } = variant;
  const behind = (y, z) => y > interp(marks.middle, "y", z);
  // (The band's lower edge's height at the middle in front, and behind: how far the fly may reach over the crotch,
  // and where the back pockets begin.)
  const foot = [-Infinity, Infinity];
  for (let v = 0; v < soup.count; v++)
    if (Math.abs(position[v * 3]) < 0.01 && Math.abs(top[v] - band) < 0.004) {
      const [up, ahead] = [position[v * 3 + 1], position[v * 3 + 2] > 0];
      if (ahead) foot[0] = Math.max(foot[0], up);
      else foot[1] = Math.min(foot[1], up);
    }
  const { crotch, hips } = marks.heights;
  const flyDown = Number.isFinite(foot[0])
    ? Math.max(0.05, Math.min(FLY_DOWN, foot[0] - crotch - FLY_CLEAR))
    : FLY_DOWN;
  const backTop = Number.isFinite(foot[1]) ? foot[1] - BACK_UNDER : hips + BACK_TOP;
  const backDeep = Math.max(0.05, Math.min(BACK_DEEP, backTop - crotch + BACK_FOOT)) / BACK_DEEP;
  const list = [];
  // (A back pocket's shape, [across, down from its top] scaled by `deep` down, as a field.)
  const backField = (polygon, sign, deep) => (x, y, z) =>
    behind(y, z) ? polygonField(polygon, sign * x, (backTop - z) / deep) * deep : -1;
  const back = pieces.backPockets === true ? "patch" : pieces.backPockets;
  if (back)
    for (const sign of [1, -1]) {
      const around = (x, y, z) => Math.atan2(backTop - z - 0.06 * backDeep, sign * x - 0.08) * 0.08;
      if (back === "welt") list.push({ edge: "welt", field: backField(WELT, sign, 1), along: (x) => sign * x });
      else list.push({ edge: "backPocket", field: backField(BACK_POCKET, sign, backDeep), along: around });
      if (back === "flap")
        list.push({
          edge: "flap",
          over: 1,
          field: backField(BACK_FLAP, sign, 1),
          along: around,
          snap: (x, y, z) => (sign * x - SNAP_AT[0]) ** 2 + (backTop - z - SNAP_AT[1]) ** 2,
        });
    }
  if (pieces.cargo) {
    // (Round each leg from its outside: as EDGES.leg measures a split.)
    const legs = smoothLegs(marks);
    const top = crotch - CARGO_UNDER;
    const round = (sign, x, y, z) => {
      if (Math.sign(x) !== sign) return null;
      const [cx, cy] = [Math.abs(x) - interp(legs, "x", z), y - interp(legs, "y", z)];
      return Math.atan2(cy, cx) * Math.hypot(cx, cy);
    };
    const pocket = (sign) => (x, y, z) => {
      const s = round(sign, x, y, z);
      return s === null ? -1 : Math.min(CARGO_HALF - Math.abs(s), top - z, z - (top - CARGO_DEEP));
    };
    for (const sign of [1, -1]) {
      const inside = pocket(sign);
      const puff = (x, y, z) => CARGO_PUFF * eased(Math.max(0, inside(x, y, z)) / CARGO_EASE);
      list.push({ edge: "cargo", field: inside, along: (x, y, z) => (round(sign, x, y, z) ?? 0) + z, puff });
      list.push({
        edge: "flap",
        over: 1,
        field: (x, y, z) => {
          const s = round(sign, x, y, z);
          return s === null ? -1 : Math.min(CARGO_HALF + 0.006 - Math.abs(s), top + 0.006 - z, z - (top - CARGO_FLAP));
        },
        along: (x, y, z) => (round(sign, x, y, z) ?? 0) + z,
        puff,
        snap: (x, y, z) => (round(sign, x, y, z) ?? 1) ** 2 + (top - CARGO_SNAP - z) ** 2,
      });
    }
  }
  if (pieces.fly)
    list.push({
      edge: "fly",
      field: (x, y, z, d) => {
        if (behind(y, z)) return -1;
        const straight = flyDown * FLY_STRAIGHT;
        const end = straight + (flyDown - straight) * Math.sqrt(Math.max(0, 1 - (x / FLY_WIDE) ** 2));
        return Math.min(x, FLY_WIDE - x, end - d, d);
      },
      along: (x, y, z, d) => d + x,
    });
  if (pieces.loops)
    for (const [across, back] of LOOPS)
      list.push({
        edge: "loop",
        loop: true,
        field: (x, y, z, d) => (behind(y, z) === back ? Math.min(LOOP_HALF - Math.abs(x - across), -d) : -1),
        along: (x, y, z, d) => d,
      });
  const out = { pocket: soup.fields.pocket, facing: soup.fields.underlap, list, pieces: [], backTop };
  for (let v = 0; v < soup.count; v++) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    const d = top[v] - band;
    out.pieces.push(list.map(({ field, along }) => [field(x, y, z, d), along(x, y, z, d)]));
  }
  return out;
}

const eased = (x) => smoothstep(0, 1, x);

/**
 * A garment's sewn-on pieces begun (cutMeshes, before its trim is found): the soup split along each one's outline.
 * Gives each triangle's region (0 the garment, 1 a pocket's facing, 2 the front over its underlap), which copied
 * pieces it's in (`member`: a bit for each of piecesOf's list; a flap's and its pocket's both), and the places.
 */
function outlinePieces(soup, variant, marks, band) {
  let places = piecesOf(soup, variant, marks, band);
  // (Each outline split in turn, the places measured again after each: the new points lie between two.)
  const splits = [];
  if (variant.pieces.pockets)
    splits.push(
      (p) => p.pocket,
      (p) => p.facing,
    );
  places.list.forEach((_, k) => splits.push((p) => p.pieces.map((each) => each[k][0])));
  for (const values of splits) {
    splitAt(soup, values(places).slice(), 0);
    places = piecesOf(soup, variant, marks, band);
  }
  const triangles = soup.tris.length / 3;
  const mean = (value, t) => (value(soup.tris[t * 3]) + value(soup.tris[t * 3 + 1]) + value(soup.tris[t * 3 + 2])) / 3;
  const region = new Int32Array(triangles);
  const member = new Int32Array(triangles);
  for (let t = 0; t < triangles; t++) {
    if (variant.pieces.pockets && mean((v) => places.pocket[v], t) < 0) region[t] = 1;
    else if (variant.pieces.pockets && mean((v) => places.facing[v], t) < 0) region[t] = 2;
    for (let k = 0; k < places.list.length; k++) if (mean((v) => places.pieces[v][k][0], t) > 0) member[t] |= 1 << k;
  }
  // (Its part for smoothCuts: a line between two parts is a cut, evened out along itself.)
  const parts = Int32Array.from(region, (value, t) => value * (1 << 24) + member[t]);
  return { region, member, parts, places };
}

/**
 * A garment's sewn-on pieces finished (cutMeshes, once its hems are measured: the soup's `hem` attribute), in place:
 * the facings cut free along the scoops, the underlaps, patch pockets, fly and belt loops copied out of the cloth,
 * each lifted, and the metal's places. Adds the `raise`, `lip` and `anchor` attributes; gives how many triangles
 * it added, all cloth, at the end of the soup's.
 */
function sewOn(soup, variant, marks, band, { region, member, places }, trim, widths) {
  const position = soup.attributes.position.list;
  const normal = soup.attributes.normal.list;
  const top = soup.fields.in_top;
  const side = soup.fields.side;
  const edgeCount = widths.length;
  const numbers = Object.fromEntries(PIECE_EDGES.map(([name], i) => [name, edgeCount + i]));
  for (const name of ["raise", "lip", "anchor", "puff"])
    soup.attributes[name] = { size: 1, list: new Array(soup.count).fill(0), Type: Float32Array, normalized: false };
  const hem = soup.attributes.hem.list;
  const raise = soup.attributes.raise.list;
  const lip = soup.attributes.lip.list;
  const anchor = soup.attributes.anchor.list;
  const puff = soup.attributes.puff.list;
  const place = (kind, v) => {
    if (v >= 0) anchor[v] = METAL.indexOf(kind) + 1;
  };
  const ends = (v) => eased(Math.min(top[v] - band, side[v]) / END_EASE);
  const moveOut = (v, by) => {
    const n = Math.hypot(normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]) || 1;
    for (let c = 0; c < 3; c++) position[v * 3 + c] += (normal[v * 3 + c] / n) * by;
  };
  const copy = (v) => pointBetween(soup, v, v, 0);
  const triangles = soup.tris.length / 3;
  const added = [];
  // (Which of a point's triangles are the garment's and the front's (0, 2), a facing's (1), the trim's or a piece's.)
  const usedBy = new Map();
  for (let t = 0; t < triangles; t++)
    for (let i = 0; i < 3; i++) {
      const v = soup.tris[t * 3 + i];
      const use = usedBy.get(v) ?? { front: 0, facing: 0, other: 0 };
      if (trim[t]) use.other++;
      else if (region[t] === 1) use.facing++;
      else use.front++;
      usedBy.set(v, use);
    }
  if (variant.pieces.pockets) {
    // The facings cut free of the front along the scoops, except at their ends (tacked shut) and where they're sewn,
    // to the band and down the side seam: a point of the scoop the front shares gets a copy for the facing.
    const facingOf = new Map();
    for (const [v, use] of usedBy)
      if (
        use.facing &&
        use.front &&
        !use.other &&
        Math.abs(places.pocket[v]) < 1e-5 &&
        top[v] - band > 0.003 &&
        side[v] > 0.003
      )
        facingOf.set(v, copy(v));
    for (let t = 0; t < triangles; t++)
      if (region[t] === 1)
        for (let i = 0; i < 3; i++) soup.tris[t * 3 + i] = facingOf.get(soup.tris[t * 3 + i]) ?? soup.tris[t * 3 + i];
    // (Each underlap: the front's strip by the scoop copied for the facing, joined to it along the scoop.)
    const underlap = new Map(facingOf);
    for (let t = 0; t < triangles; t++)
      if (region[t] === 2)
        for (let i = 0; i < 3; i++) {
          const v = soup.tris[t * 3 + i];
          if (!underlap.has(v)) underlap.set(v, copy(v));
          added.push(underlap.get(v));
        }
    // (The facings FACE_IN under the front, none where they're sewn.)
    const facing = new Set(underlap.values());
    for (let t = 0; t < triangles; t++)
      if (region[t] === 1) for (let i = 0; i < 3; i++) facing.add(soup.tris[t * 3 + i]);
    for (const v of facing) moveOut(v, -FACE_IN * ends(v));
    // (Marked a facing (`raise` -1), whose edges, under the front, aren't openings: rimmed as one, the underlap's
    // edge came through the front in pale flecks.)
    for (const v of facing) raise[v] = -1;
    // (The front's edge along each scoop: its hem the pocket's, standing off a little.)
    for (const [v, use] of usedBy) {
      const c = places.pocket[v];
      if (!use.front || facing.has(v) || c < 0 || c > LIP_EASE || top[v] - band < 0 || side[v] < 0) continue;
      lip[v] = (1 - eased(c / LIP_EASE)) * ends(v);
      if (c < hem[v * 3])
        [hem[v * 3], hem[v * 3 + 1], hem[v * 3 + 2]] = [c, top[v] - band + Math.abs(position[v * 3]), numbers.pocket];
    }
  }
  // The patch, welt and cargo pockets, their flaps, the fly and the belt loops: copies of the cloth under them,
  // lifted off it, each point with its piece's hem, over as many layers of cloth as are under it there (a loop, the
  // band's; a flap, its pocket's one more) and filled out as far as its piece's `puff`; a flap's snap on it.
  const bandLayers = GARMENTS.finishes[variant.finish.top].layers;
  const blender = (v) => [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
  places.list.forEach((piece, k) => {
    const copies = new Map();
    for (let t = 0; t < triangles; t++) {
      if (!(member[t] & (1 << k))) continue;
      for (let i = 0; i < 3; i++) {
        const v = soup.tris[t * 3 + i];
        if (!copies.has(v)) {
          const at = copy(v);
          const e = hem[v * 3 + 2];
          const under = e < edgeCount && hem[v * 3] < widths[e] ? GARMENTS.finishes[variant.finishes[e]].layers : 1;
          raise[at] = piece.loop ? bandLayers : under + (piece.over ?? 0);
          if (piece.puff) puff[at] = piece.puff(...blender(v));
          [hem[at * 3], hem[at * 3 + 1], hem[at * 3 + 2]] = [...places.pieces[v][k], numbers[piece.edge]];
          moveOut(at, RAISE_GAP * (1 + (piece.over ?? 0)));
          copies.set(v, at);
        }
        added.push(copies.get(v));
      }
    }
    if (piece.snap && copies.size) {
      let [best, least] = [-1, Infinity];
      for (const [v, at] of copies) {
        const score = piece.snap(...blender(v));
        if (score < least) [best, least] = [at, score];
      }
      place("snap", best);
    }
  });
  // The metal, each on a point of the garment as cut (not a facing or a piece): the button on the band at the
  // middle in front; a rivet at each end of each front pocket's opening, on the front; the zip's pull just under
  // the band, beside the fly.
  const kept = new Uint8Array(soup.count);
  for (const [v, use] of usedBy) if (use.front || use.other) kept[v] = 1;
  const at = (v) => [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
  const inFront = (v) => !(at(v)[1] > interp(marks.middle, "y", at(v)[2]));
  const nearest = (keep, score) => {
    let [best, least] = [-1, Infinity];
    for (let v = 0; v < soup.count; v++)
      if (kept[v] && inFront(v) && keep(v) && score(v) < least) [best, least] = [v, score(v)];
    return best;
  };
  const d = (v) => top[v] - band;
  if (variant.pieces.button)
    place(
      variant.pieces.button === "flat" ? "flat" : "button",
      nearest(
        () => true,
        (v) => at(v)[0] ** 2 + (d(v) + band / 2) ** 2,
      ),
    );
  if (variant.pieces.rivets && variant.pieces.pockets)
    for (const sign of [1, -1]) {
      const own = (v) => Math.sign(at(v)[0]) === sign && places.pocket[v] >= 0 && d(v) > 0;
      place(
        "rivet",
        nearest(own, (v) => (d(v) - 0.006) ** 2 + (places.pocket[v] - 0.005) ** 2),
      );
      place(
        "rivet",
        nearest(own, (v) => (side[v] - 0.006) ** 2 + (places.pocket[v] - 0.005) ** 2 + (d(v) < 0.02)),
      );
    }
  if (variant.pieces.zip)
    place(
      "zip",
      nearest(
        () => true,
        (v) => (at(v)[0] + 0.005) ** 2 + (d(v) - 0.012) ** 2,
      ),
    );
  soup.tris.push(...added);
  return added.length / 3;
}

/**
 * Where each point of `soup` is on the tears (`tears`, a variant's) near it, as a soup attribute: [round, up, which]
 * (metres from the tear's middle round the leg or across, and up; its number in `tears`, 1 the first), or [0, 0, 0]
 * for a point further than TEAR_AROUND times its reach from all of them.
 */
function tearsOf(soup, tears, marks) {
  const position = soup.attributes.position.list;
  const legs = smoothLegs(marks);
  const spots = tears.map(({ where, half, up, across }, at) => ({
    ...where,
    half,
    shift: across,
    number: at + 1,
    z: marks.heights[where.at[0]] + where.at[1] + up,
  }));
  const list = new Array(soup.count * 3).fill(0);
  for (let v = 0; v < soup.count; v++) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    if (Math.sign(x) === 0) continue;
    for (const spot of spots) {
      if (Math.sign(x) !== spot.side) continue;
      let round;
      if (spot.buttock) {
        if (y < interp(marks.middle, "y", z)) continue;
        round = Math.abs(x) - spot.across - spot.shift;
      } else {
        const [dx, dy] = [Math.abs(x) - interp(legs, "x", z), y - interp(legs, "y", z)];
        const middle = { side: 0, front: -Math.PI / 2, back: Math.PI / 2 }[spot.leg];
        let angle = Math.atan2(dy, dx) - middle;
        angle = Math.atan2(Math.sin(angle), Math.cos(angle));
        round = angle * Math.hypot(dx, dy) - TEAR_ACROSS[spot.leg] * spot.shift;
      }
      const up = z - spot.z;
      if (Math.abs(round) > spot.half[0] * TEAR_AROUND || Math.abs(up) > spot.half[1] * TEAR_AROUND) continue;
      list.splice(v * 3, 3, round, up, spot.number);
      break;
    }
  }
  return { size: 3, list, Type: Float32Array, normalized: false };
}

/**
 * A top's knot (a variant's `knot`), in place: its place on the hem (`anchor` "knot", realistic-metal.js knotOf
 * models it), the point of the hem's edge nearest the middle in front.
 */
function placeKnot(soup, kinds, marks) {
  const e = kinds.findIndex(([name]) => name === "hem");
  if (e < 0) return;
  const position = soup.attributes.position.list;
  const hem = soup.attributes.hem.list;
  const used = new Set(soup.tris);
  let [best, least] = [-1, Infinity];
  for (const v of used) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    if (hem[v * 3 + 2] !== e || hem[v * 3] > 0.002 || y > interp(marks.middle, "y", z)) continue;
    if (Math.abs(x) < least) [best, least] = [v, Math.abs(x)];
  }
  if (best < 0) return;
  soup.attributes.anchor ??= { size: 1, list: new Array(soup.count).fill(0), Type: Float32Array, normalized: false };
  soup.attributes.anchor.list[best] = METAL.indexOf("knot") + 1;
  // (And each point in front of the body's place from the knot, for the gathers drawn round it: [across, up, how
  // much of them there is there], within GATHER_REACH; realistic-finish.js.)
  const [kx, kz] = [position[best * 3], position[best * 3 + 1]];
  const list = new Array(soup.count * 3).fill(0);
  for (let v = 0; v < soup.count; v++) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    if (y > interp(marks.middle, "y", z)) continue;
    const [across, up] = [x - kx, z - kz];
    list.splice(v * 3, 3, across, up, 1 - smoothstep(GATHER_REACH * 0.6, GATHER_REACH, Math.hypot(across, up)));
  }
  soup.attributes.gather = { size: 3, list, Type: Float32Array, normalized: false };
}
const GATHER_REACH = 0.13; // metres round a top's knot its cloth is gathered towards it

// What closes a front opening (a variant's `fasten`, placeFasten): a zip's pull ZIP_UNDER under the opening's top
// (`zip`), or ZIP_OVER over its foot, unzipped (`zip_low`); or buttons (a METAL kind) down it, the top one
// BUTTON_UNDER under its top, the lowest BUTTON_OVER over its foot, about BUTTON_EVERY apart.
const ZIP_UNDER = 0.012;
const ZIP_OVER = 0.02;
const BUTTON_UNDER = 0.018;
const BUTTON_OVER = 0.022;
const BUTTON_EVERY = 0.09;

/**
 * A front opening's zip pull or buttons (a variant's `fasten`), in place: each an `anchor` on a point of the
 * opening's edge on the figure's left (+x, where a woman's garment has them), as the metal is placed (sewOn). The
 * buttons sit on the edge, over the middle, where a button sits on the band under the other side's buttonhole.
 */
function placeFasten(soup, kinds, marks, fasten) {
  const e = kinds.findIndex(([name]) => name === "front");
  if (e < 0) return;
  const position = soup.attributes.position.list;
  const hem = soup.attributes.hem.list;
  const edge = [];
  for (const v of new Set(soup.tris)) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    if (hem[v * 3 + 2] === e && hem[v * 3] < 0.002 && x > 0 && y < interp(marks.middle, "y", z)) edge.push([v, z]);
  }
  if (!edge.length) return;
  const zs = edge.map(([, z]) => z);
  const [top, foot] = [Math.max(...zs), Math.min(...zs)];
  const nearest = (z) => edge.reduce((best, each) => (Math.abs(each[1] - z) < Math.abs(best[1] - z) ? each : best))[0];
  soup.attributes.anchor ??= { size: 1, list: new Array(soup.count).fill(0), Type: Float32Array, normalized: false };
  const anchor = soup.attributes.anchor.list;
  if (fasten === "zip" || fasten === "zip_low") {
    anchor[nearest(fasten === "zip" ? top - ZIP_UNDER : foot + ZIP_OVER)] = METAL.indexOf("zip") + 1;
    return;
  }
  const [high, low] = [top - BUTTON_UNDER, foot + BUTTON_OVER];
  const count = Math.max(2, Math.round((high - low) / BUTTON_EVERY) + 1);
  for (let k = 0; k < count; k++) anchor[nearest(high + ((low - high) * k) / (count - 1))] = METAL.indexOf(fasten) + 1;
}

// Overalls' metal (placeBib): a button on each of the bib's top corners BIB_BUTTON_UNDER under its top, where a strap
// fastens; one on the front edge of each side opening SIDE_BUTTON_UNDER under the waist's top, SIDE_BUTTON_IN in past
// the edge's band; and with rivets, one at each end of each front pocket's opening, OVERALL_RIVETS (make_realistic.py, the
// same: metres out from the middle, metres under the front waistband's foot, OVERALLS_BAND under the waist's top).
const BIB_BUTTON_UNDER = 0.022;
// And where each strap fastens, as on real dungarees: the bib's button with a clasp hooked onto it (`buckle`: one
// piece, realistic-metal.js), and on the strap SLIDER_OVER over the bib's top, a slider that sets its length.
const SLIDER_OVER = 0.075;
const SIDE_BUTTON_UNDER = 0.018;
const SIDE_BUTTON_IN = 0.006;
const OVERALL_RIVETS = [
  [0.093, 0.004],
  [0.135, 0.072],
];
const OVERALLS_BAND = 0.035;

/**
 * Overalls' buttons, strap clasps and sliders, and rivets (a `bib` edge's), in place: each an `anchor` on the point of the cloth nearest its
 * place, as the metal is placed (sewOn). Looked for in front of the body's middle, seen from in front (across and up),
 * and off the line where the edge's band (`width` wide) meets the cloth: a point there is in both, and was given two.
 */
function placeBib(soup, kinds, marks, edge, rivets, width) {
  const e = kinds.findIndex(([name]) => name === "top");
  if (e < 0) return;
  const position = soup.attributes.position.list;
  const hem = soup.attributes.hem.list;
  const front = [];
  for (const v of new Set(soup.tris)) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    const dy = y - interp(marks.middle, "y", z);
    if (dy < 0 && Math.abs(soup.fields.in_top[v] - width) > 0.0015) front.push([v, x, z, dy]);
  }
  if (!front.length) return;
  soup.attributes.anchor ??= { size: 1, list: new Array(soup.count).fill(0), Type: Float32Array, normalized: false };
  const anchor = soup.attributes.anchor.list;
  const place = (kind, among, x, z) => {
    if (!among.length) return;
    const best = among.reduce((a, b) => (Math.hypot(b[1] - x, b[2] - z) < Math.hypot(a[1] - x, a[2] - z) ? b : a));
    anchor[best[0]] = METAL.indexOf(kind) + 1;
  };
  const [top, waist] = [heightOf(marks, edge.bib), heightOf(marks, edge.waistFront)];
  for (const side of [1, -1]) {
    const across = side * (edge.bibTop - edge.strap / 2);
    place("buckle", front, across, top - BIB_BUTTON_UNDER);
    // (The slider: on the strap's middle, across it from its edges at that height: the point nearest their middle.)
    const strap = front.filter(([, x, z]) => Math.sign(x) === side && Math.abs(z - top - SLIDER_OVER) < 0.012);
    if (strap.length)
      place("slider", strap, strap.reduce((sum, [, x]) => sum + x, 0) / strap.length, top + SLIDER_OVER);
    // (On the side opening's front edge, in from it: its points that far from the edge, at the side.)
    const opening = front.filter(
      ([v, x, , dy]) =>
        Math.sign(x) === side &&
        dy > -0.04 &&
        hem[v * 3 + 2] === e &&
        Math.abs(hem[v * 3] - width - SIDE_BUTTON_IN) < 0.004,
    );
    const z = waist - SIDE_BUTTON_UNDER;
    if (opening.length)
      anchor[opening.reduce((a, b) => (Math.abs(b[2] - z) < Math.abs(a[2] - z) ? b : a))[0]] =
        METAL.indexOf("button") + 1;
    if (rivets)
      for (const [out, under] of OVERALL_RIVETS) place("rivet", front, side * out, waist - OVERALLS_BAND - under);
  }
}

// A pressed crease (a variant's `crease`): down the middle of each leg in front, from CREASE_FRONT_TOP over the crotch
// (fading in over CREASE_FADE) to the hem, and behind from CREASE_BACK_TOP under it. Each is a line straight in front
// of or behind the leg's middle (the legs' table), CREASE_ROUND of the way round either side of it its reach.
const CREASE_FRONT_TOP = 0.11;
const CREASE_BACK_TOP = -0.06;
const CREASE_FADE = 0.05;
const CREASE_ROUND = 0.35; // of a quarter turn round the leg

/**
 * Where each point of `soup` is from the creases down its leg, as a soup attribute: [front, how much there is of it
 * there, back, how much]: metres round the leg from the line straight in front of (behind) the leg's middle, and 0 to
 * 1 (none away from it, at the top of a crease or between the legs). Drawn by realistic-finish.js.
 */
function creasesOf(soup, marks) {
  const position = soup.attributes.position.list;
  const legs = smoothLegs(marks);
  const crotch = marks.heights.crotch;
  const list = new Array(soup.count * 4).fill(0);
  for (let v = 0; v < soup.count; v++) {
    const [x, y, z] = [position[v * 3], -position[v * 3 + 2], position[v * 3 + 1]];
    if (Math.sign(x) === 0) continue;
    const [dx, dy] = [Math.abs(x) - interp(legs, "x", z), y - interp(legs, "y", z)];
    const radius = Math.hypot(dx, dy);
    [
      [-Math.PI / 2, crotch + CREASE_FRONT_TOP],
      [Math.PI / 2, crotch + CREASE_BACK_TOP],
    ].forEach(([middle, top], k) => {
      let angle = Math.atan2(dy, dx) - middle;
      angle = Math.atan2(Math.sin(angle), Math.cos(angle));
      const near = 1 - smoothstep(CREASE_ROUND * 0.5, CREASE_ROUND, Math.abs(angle) / (Math.PI / 2));
      list[v * 4 + k * 2] = angle * radius;
      list[v * 4 + k * 2 + 1] = near * (1 - smoothstep(top - CREASE_FADE, top, z));
    });
  }
  return { size: 4, list, Type: Float32Array, normalized: false };
}

/** A soup's triangles where `keep` (one a triangle) holds, as an indexed BufferGeometry of only the points they use. */
function geometryFrom(soup, keep) {
  const remap = new Int32Array(soup.count).fill(-1);
  const index = [];
  let next = 0;
  for (let t = 0; t < soup.tris.length / 3; t++) {
    if (!keep[t]) continue;
    for (let k = 0; k < 3; k++) {
      const v = soup.tris[t * 3 + k];
      if (remap[v] < 0) remap[v] = next++;
      index.push(remap[v]);
    }
  }
  if (!index.length) return null;
  const geometry = new BufferGeometry();
  for (const [name, { size, list, Type, normalized }] of Object.entries(soup.attributes)) {
    const array = new Type(next * size);
    for (let v = 0; v < soup.count; v++)
      if (remap[v] >= 0) for (let c = 0; c < size; c++) array[remap[v] * size + c] = list[v * size + c];
    if (name === "normal")
      for (let v = 0; v < next; v++) {
        const l = Math.hypot(array[v * 3], array[v * 3 + 1], array[v * 3 + 2]) || 1;
        for (let c = 0; c < 3; c++) array[v * 3 + c] /= l;
      }
    const attribute =
      name === "skinIndex" ? new Uint16BufferAttribute(array, size) : new BufferAttribute(array, size, normalized);
    geometry.setAttribute(name, attribute);
  }
  geometry.setIndex(next > 65535 ? new Uint32BufferAttribute(index, 1) : new Uint16BufferAttribute(index, 1));
  return geometry;
}

/**
 * The base garment's meshes (`meshes`: [{ part, geometry }], as kitfiles.js geometryOf reads them) cut to
 * `variant` (variantOf) on the body's landmarks `marks`. Gives [{ part: "cloth" | "trim", geometry }]: the cloth,
 * and the trim (each edge's band, its finish's width in from it). Each point of either has a `hem` attribute:
 * (how far it is in from its nearest edge along the cloth, metres; how far along that edge; that edge's number,
 * in the order of `variant.edges`).
 */
export function cutMeshes(meshes, variant, marks) {
  const kinds = Object.entries(variant.edges).map(([name, edge]) => [
    name,
    EDGES[edge.type](marks, edge, variant.edges),
  ]);
  const widths = kinds.map(([name]) => GARMENTS.finishes[variant.finish[name]].width * (variant.hemWidth ?? 1));
  // One soup of every base mesh's points and triangles.
  const soup = { count: 0, tris: [], attributes: {}, fields: {} };
  const names = [
    "position",
    "normal",
    "uv",
    "uv1",
    "fitTight",
    "fitRelaxed",
    "fitBaggy",
    "skinIndex",
    "skinWeight",
    "hood",
  ];
  // (What a jeans style has sewn on, with a waistband to place it from: sewOn.)
  const top = kinds.findIndex(([name]) => name === "top");
  const pieces = variant.pieces && top >= 0;
  for (const name of names) {
    const sample = meshes[0].geometry.attributes[name];
    if (sample)
      soup.attributes[name] = {
        size: sample.itemSize,
        list: [],
        Type: sample.array.constructor,
        normalized: sample.normalized,
        nearest: name === "skinIndex" || name === "skinWeight",
      };
  }
  for (const { geometry } of meshes) {
    for (const [name, slot] of Object.entries(soup.attributes)) {
      const array = geometry.attributes[name]?.array;
      if (!array) throw new Error(`realistic-cut: a mesh of the garment has no ${name}`);
      for (let i = 0; i < array.length; i++) slot.list.push(array[i]);
    }
    const index = geometry.index.array;
    for (let i = 0; i < index.length; i++) soup.tris.push(index[i] + soup.count);
    soup.count += geometry.attributes.position.count;
  }
  // (A garment with hoods (make_realistic.py with_hoods): only the hood chosen is kept, the others' triangles left out;
  // each point's `hood` says which it's of, HOODS's number, 0 for the rest of the garment.)
  const hoods = soup.attributes.hood?.list;
  const hoodOf = (v) => (hoods ? Math.round(hoods[v * 3]) : 0);
  if (hoods) {
    const wanted = HOODS.indexOf(variant.hood) + 1;
    const kept = [];
    for (let t = 0; t < soup.tris.length; t += 3) {
      const tri = soup.tris.slice(t, t + 3);
      if (tri.every((v) => [0, wanted].includes(hoodOf(v)))) kept.push(...tri);
    }
    soup.tris = kept;
  }
  bridgeCrotch(soup, variant, marks);
  // Each edge's field, in true metres, and how far along it each point is.
  const position = Float32Array.from(soup.attributes.position.list);
  const normal = weldedNormals(position, Float32Array.from(soup.attributes.normal.list));
  kinds.forEach(([name, kind]) => {
    // (A hood's face edge is as the hood says (EDGES.hood), and nowhere on the rest; no other edge cuts the hood but
    // a front opening round the front of the neck (HOOD_FRONT_TOP), where its front ends meet it.)
    if (kind.stored) {
      soup.fields[`in_${name}`] = Array.from({ length: soup.count }, (_, v) => (hoodOf(v) ? hoods[v * 3 + 1] : 1));
      soup.fields[`along_${name}`] = Array.from({ length: soup.count }, (_, v) => (hoodOf(v) ? hoods[v * 3 + 2] : 0));
      return;
    }
    const { field, along } = fieldOf(kind, position, normal);
    if (hoods)
      for (let v = 0; v < soup.count; v++)
        if (hoodOf(v))
          field[v] =
            variant.edges[name].type === "front"
              ? Math.max(field[v], HOOD_FRONT_STEEP * (position[v * 3 + 1] - marks.heights.shoulder - HOOD_FRONT_TOP))
              : 1;
    soup.fields[`in_${name}`] = Array.from(field);
    soup.fields[`along_${name}`] = Array.from(along);
  });
  if (pieces) {
    soup.fields.side = Array.from(fieldOf(sideKind(marks), position, normal).field);
    const scoop = scoopKinds(marks, kinds[top][1], widths[top], variant.pieces.pockets || "scoop");
    soup.fields.pocket = Array.from(fieldOf(scoop.pocket, position, normal).field);
    soup.fields.underlap = Array.from(fieldOf(scoop.underlap, position, normal).field);
  }
  // Where the garment is (inside every edge), and where its trim is (inside some edge's band). Cut along each edge
  // in turn: cut by the nearer edge's field at each corner, a triangle wider than the band between two edges fell
  // out whole, and the sides of low panties, between the waistband and the leg openings, came apart in pieces.
  for (const [name] of kinds) {
    const outside = splitAt(soup, Array.from(soup.fields[`in_${name}`]), 0);
    soup.tris = soup.tris.filter((_, i) => !outside[Math.floor(i / 3)]);
  }
  kinds.forEach(([name], e) =>
    splitAt(
      soup,
      soup.fields[`in_${name}`].map((value) => value - widths[e]),
      0,
    ),
  );
  const outlined = pieces ? outlinePieces(soup, variant, marks, widths[top]) : null;
  const trim = Array.from({ length: soup.tris.length / 3 }, (_, t) =>
    kinds.some(([name], e) => {
      const field = soup.fields[`in_${name}`];
      const [a, b, c] = [0, 1, 2].map((k) => field[soup.tris[t * 3 + k]]);
      return (a + b + c) / 3 < widths[e];
    }),
  );
  smoothCuts(soup, trim, outlined?.parts);
  // Each point's nearest edge: its field, along it, which edge.
  const hem = [];
  for (let v = 0; v < soup.count; v++) {
    let best = 0;
    kinds.forEach(([name], e) => {
      if (soup.fields[`in_${name}`][v] < soup.fields[`in_${kinds[best][0]}`][v]) best = e;
    });
    const name = kinds[best][0];
    hem.push(soup.fields[`in_${name}`][v], soup.fields[`along_${name}`][v], best);
  }
  soup.attributes.hem = { size: 3, list: hem, Type: Float32Array, normalized: false };
  // (And how narrow the garment is at each point: its two nearest edges' fields together, metres; a string's
  // side is a few millimetres. Where it's narrow a cut-out band is drawn solid: realistic-clothes.js withDetail.)
  const span = [];
  for (let v = 0; v < soup.count; v++) {
    const near = kinds.map(([name]) => soup.fields[`in_${name}`][v]).sort((a, b) => a - b);
    span.push(near.length > 1 ? near[0] + near[1] : 1);
  }
  soup.attributes.span = { size: 1, list: span, Type: Float32Array, normalized: false };
  if (pieces) trim.push(...new Array(sewOn(soup, variant, marks, widths[top], outlined, trim, widths)).fill(false));
  if (variant.tears?.length) soup.attributes.tear = tearsOf(soup, variant.tears, marks);
  if (variant.crease) soup.attributes.crease = creasesOf(soup, marks);
  if (variant.knot) placeKnot(soup, kinds, marks);
  if (variant.fasten) placeFasten(soup, kinds, marks, variant.fasten);
  if (variant.edges.top?.type === "bib")
    placeBib(
      soup,
      kinds,
      marks,
      variant.edges.top,
      variant.rivets,
      widths[kinds.findIndex(([name]) => name === "top")],
    );
  const out = [];
  const cloth = geometryFrom(
    soup,
    trim.map((under) => !under),
  );
  const trimmed = geometryFrom(soup, trim);
  if (cloth) out.push({ part: "cloth", geometry: cloth });
  if (trimmed) out.push({ part: "trim", geometry: trimmed });
  return out;
}
