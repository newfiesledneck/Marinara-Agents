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
const SLIT_WIDE = 0.007; // metres either side of a slit's line at its foot: a narrow V, the two edges nearly meeting

/**
 * A hem's split (`edge.splitShape`: "slit", a narrow V, or "arch", a rounded arch whose foot eases into the hem), as
 * a function of how far round the body or the leg a point is from the split's middle (`s`, metres) and how far the
 * point is from the body's or the leg's middle (`round`), giving how far over the hem the edge is there;
 * `splitHeight` metres tall, or with `splitTo` up to that landmark (the hips). Its foot is the shape's own width
 * either side (SLIT_WIDE, SPLIT_WIDE) at `splitWidth` 0, widening to a quarter of the way round at 1, as far as the
 * middle in front and behind from a side's split: the split's two sides then rise from there. Null for none.
 * `height`: the hem's.
 */
function splitOf(marks, edge, height) {
  if (!edge.splitShape || edge.splitShape === "none") return null;
  const tall = edge.splitTo ? Math.max(0, marks.heights[edge.splitTo] - height) : (edge.splitHeight ?? 0);
  if (!(tall > 0)) return null;
  const own = edge.splitShape === "slit" ? SLIT_WIDE : (edge.splitWide ?? SPLIT_WIDE);
  const widen = edge.splitWidth ?? 0;
  const wideAt = (round) => own + widen * Math.max(0, (round * Math.PI) / 2 - own);
  if (edge.splitShape === "slit") return (s, round) => tall * Math.max(0, 1 - s / wideAt(round));
  return (s, round) => {
    const g = 1 - (s / wideAt(round)) ** 2;
    return tall * Math.sqrt((g + Math.hypot(g, SPLIT_FOOT)) / 2);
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
const SIDE_UNDER = 0.015; // metres under the waistband a pair of panties' leg openings reach at the hip, at most
const GUSSET_STRIP = 0.8; // of a pair of panties' gusset's width either side of the middle the strip under the crotch is (EDGES.opening)…
const GUSSET_FROM = 0.028; // …from this far over the crotch landmark up: the crotch's underside is 4 to 5 cm over it, the thighs under it
const STRING_UNDER = 0.004; // and with strings at the sides (`string`): the waistband's band is all that's left there
const CUP_UNDER = 0.06; // metres under the bust's point that the breast meets the chest: a bra's cups' lower edge (EDGES.cups)
const STRAP_OVER = 0.1; // metres out from the middle a bra's strap crosses the shoulder
const STRAP_OUT_MOST = 0.145; // metres from the middle an armhole may leave the shoulders' ridge, at most
const ARM_ROUND = 0.045; // metres: about an arm's radius, which turns an angle round it into a distance along a sleeve's hem

/**
 * The kinds of edge: each, given the landmarks and an edge's parameters, gives `inside(x, y, z)` (metres inside
 * the edge, under 0 outside; not yet true metres along the cloth: `fieldOf` makes them so) and `along(x, y, z)`
 * (how far round the body the point is, metres, for a finish's stitches).
 */
export const EDGES = {
  // A level line round the body, dipping at the middle in front: a waistband. Keeps what's under it, or with `keep`
  // "above", what's over it (a top's hem).
  level(marks, edge) {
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
    // (A hem's split: round the body from its middle in front, `splitAt` the sides, the front or the back.)
    const split = edge.keep === "above" ? splitOf(marks, edge, height) : null;
    const centre = { sides: Math.PI / 2, front: 0, back: Math.PI }[edge.splitAt ?? "sides"];
    return {
      inside: (x, y, z) => {
        if (!split) return sign * (height + shape(x, y, z) - z);
        const dy = y - interp(marks.middle, "y", z);
        const round = Math.hypot(x, dy);
        const from = Math.abs(Math.abs(Math.atan2(x, -dy)) - centre) * round;
        return sign * (height + shape(x, y, z) + split(from, round) - z);
      },
      along: (x, y, z) => {
        const dy = y - interp(marks.middle, "y", z);
        return Math.atan2(x, -dy) * Math.hypot(x, dy);
      },
    };
  },
  // A line round each leg at its height, with rises: a cheeky cut's, `front` and `back`, rising from the crotch
  // out towards each hip, in front and across each buttock behind (steeply by the crotch, levelling out towards
  // the hip: from behind, a line from the crotch up and out, so no cloth is left under the buttock between the
  // thighs); and `side`, a dolphin short's split, a rounded arch up the outside of each leg, `sideWide` metres round
  // the leg either side of its top, its foot eased into the hem. Keeps what's over it.
  leg(marks, edge) {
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
    const splitLeg = side ? (s) => side * arch(s) : splitOf(marks, edge, height);
    const legCentre = { sides: 0, front: -Math.PI / 2, back: Math.PI / 2 }[edge.splitAt ?? "sides"];
    return {
      inside: (x, y, z) => {
        const behind = smoothstep(-BACK_EASE, BACK_EASE, y - legY(z));
        // (And behind the crotch, where the cloth bridges the cleft, a little even at the middle.)
        const cleft = CLEFT * smoothstep(CLEFT_FROM, CLEFT_TO, y - legY(z));
        const rise =
          front * (1 - behind) * (1 - Math.exp(-Math.abs(x) / FRONT_SPREAD)) +
          back * behind * (1 - Math.exp(-(Math.abs(x) + cleft) / BACK_SPREAD));
        const round = Math.hypot(Math.abs(x) - legX(z), y - legY(z));
        const split = splitLeg ? splitLeg(Math.abs(angleOf(x, y, z) - legCentre) * round, round) : 0;
        const legs = z - (height + rise + split);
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
        return (((ax / width) ** square + (Math.abs(v) / low) ** square) ** (1 / square) - 1) * width;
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
};

/**
 * A family's variant for `options` (each option's value, as looks.js wornOptions gives them): { key, edges (each
 * edge's parameters, its patches merged), finish (each edge's finish), picture (its style picture's name, any
 * option it names filled in), file (the built base it's cut from: the family's, or `<family>-<base>` for a family
 * with `bases`, whose cut chooses one) }, or null for a family with no edges (one garment, as built).
 */
export function variantOf(familyName, options = {}, { hemWidth = 1, splitWidth = 0 } = {}) {
  const family = GARMENTS.families[familyName];
  if (!family?.edges) return null;
  const edges = Object.fromEntries(Object.entries(family.edges).map(([name, edge]) => [name, { ...edge }]));
  let finish = { ...family.finish };
  let picture = family.picture;
  let base = family.base;
  for (const [option, { values }] of Object.entries(family.options ?? {})) {
    const patch = (values.find(([value]) => value === options[option]) ?? values[0])[2];
    for (const [key, part] of Object.entries(patch)) {
      if (key === "finish") finish = { ...finish, ...part };
      else if (key === "picture") picture = part;
      else if (key === "base") base = part;
      else edges[key] = edgeWith(edges[key], part);
    }
  }
  const filled = picture.replace(/\{(\w+)\}/gu, (_, option) => options[option] ?? family.options[option].values[0][0]);
  const key = `${familyName}:${Object.keys(family.options ?? {})
    .map((option) => `${option}=${options[option] ?? ""}`)
    .join(",")}`;
  const file = family.bases ? `${familyName}-${base}` : familyName;
  // (A split's foot widened by `splitWidth`, a look's, 0 to 1: splitOf.)
  if (splitWidth > 0)
    for (const edge of Object.values(edges))
      if (edge.splitShape && edge.splitShape !== "none") edge.splitWidth = splitWidth;
  // (Its hems and bands as wide as their finishes say, times `hemWidth`, a look's: looks.js HEM_WIDTH.)
  const splitKey = splitWidth > 0 ? `,splitWidth=${splitWidth}` : "";
  return {
    key: `${key},hem=${hemWidth}${splitKey}`,
    family: familyName,
    file,
    edges,
    finish,
    picture: filled,
    hemWidth,
  };
}

const STEP = 0.003; // metres: how far apart a field is sampled to measure how steeply it changes along the cloth
const LEAST_SLOPE = 0.25; // a field never counts as changing more slowly than this, metre for metre

/**
 * Each point's distance inside an edge along the cloth (metres): the edge's `inside`, divided by how steeply it
 * changes along the surface there (its gradient with the part across the surface taken out). So an edge running
 * at a slant, a dolphin short's arch, is measured in true metres too.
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
    out[i] = f / Math.max(LEAST_SLOPE, Math.hypot(gx, gy, gz));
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
function smoothCuts(soup, trim) {
  const position = soup.attributes.position.list;
  const one = new Int32Array(soup.count);
  const firsts = new Map();
  for (let v = 0; v < soup.count; v++) {
    const key = [0, 1, 2].map((c) => Math.round(position[v * 3 + c] / CUT_WELD)).join(",");
    if (!firsts.has(key)) firsts.set(key, v);
    one[v] = firsts.get(key);
  }
  const uses = new Map(); // (an edge, its two points' first copies → [triangles, the trim's of them])
  for (let t = 0; t < soup.tris.length / 3; t++)
    for (let k = 0; k < 3; k++) {
      const [a, b] = [one[soup.tris[t * 3 + k]], one[soup.tris[t * 3 + ((k + 1) % 3)]]];
      if (a === b) continue;
      const key = a < b ? a * soup.count + b : b * soup.count + a;
      const use = uses.get(key) ?? [0, 0];
      use[0]++;
      if (trim[t]) use[1]++;
      uses.set(key, use);
    }
  const along = new Map();
  for (const [key, [count, trimmed]] of uses) {
    if (!(count === 1 || (count === 2 && trimmed === 1))) continue;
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
  const names = ["position", "normal", "uv", "uv1", "fitTight", "fitRelaxed", "fitBaggy", "skinIndex", "skinWeight"];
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
  bridgeCrotch(soup, variant, marks);
  // Each edge's field, in true metres, and how far along it each point is.
  const position = Float32Array.from(soup.attributes.position.list);
  const normal = weldedNormals(position, Float32Array.from(soup.attributes.normal.list));
  kinds.forEach(([name, kind]) => {
    const { field, along } = fieldOf(kind, position, normal);
    soup.fields[`in_${name}`] = Array.from(field);
    soup.fields[`along_${name}`] = Array.from(along);
  });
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
  const trim = Array.from({ length: soup.tris.length / 3 }, (_, t) =>
    kinds.some(([name], e) => {
      const field = soup.fields[`in_${name}`];
      const [a, b, c] = [0, 1, 2].map((k) => field[soup.tris[t * 3 + k]]);
      return (a + b + c) / 3 < widths[e];
    }),
  );
  smoothCuts(soup, trim);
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
