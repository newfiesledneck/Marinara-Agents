// The Realistic body's hair coloured and cut as the look says (realistic.js wears it): a way of colouring it
// (looks.js HAIR_DYES) and a length (HAIR_LENGTHS), both worked out from what each hair style's file already
// holds, so no model changed.
//
// - The strands (`strandsOf`). A style is thousands of ribbons, each a strip of triangles of its own: a strand is
//   the points its triangles join, in pairs across it, from the root (`v` 1) to the tip (`v` 0). (Its `u`, its own
//   shade, can't tell strands apart alone: two strands in a row now and then have the same.)
// - Colouring (`dyePicture`, `dyedUvs`). The dyed hair is drawn with a picture of four bands across it, each a
//   colour along the strand from tip to root, shaded as the one-colour hair's picture is (realistic.js
//   strandPicture). Each strand's texture coordinate across is moved into one band, keeping its own shade there:
//   which band by chance (highlights), or by where its root is on the head (left or right, at the front, low at
//   the back). A picture and coordinates are what a GLB or VRM keeps as they are, and the Look tab's toon shading
//   reads the same picture.
// - Length (`cutHair`). Each strand is cut back along itself, its points spread along what's left, or grown on
//   from its tip the way its end points, bending down a little. A long style is measured from where it leaves the
//   head (realistic-physics.js hairLine), so its top and fringe stay as made; a short one along the whole strand.
//   The points stay the same points, so the hair's chains (realistic-physics.js) follow it: each joint goes to
//   the middle of the same points, wherever they are now.
import { Color, DataTexture, LinearFilter, RGBAFormat, SRGBColorSpace } from "three";
import { HAIR_DYES, HAIR_LENGTHS, hairLengthShare } from "./looks.js";

const strandsKept = new WeakMap(); // a style's geometry (the kit's) → strandsOf's
/**
 * The strands of a strand hair geometry, found once: { count, levels (for each strand, where its levels start
 * in `at`, and one past the last), at (for each level, where its points start in `order`), order (the points,
 * strand by strand, root to tip), root (each strand's root, x y z), shade (its own `u`) }.
 */
export function strandsOf(geometry) {
  if (strandsKept.has(geometry)) return strandsKept.get(geometry);
  const index = geometry.index.array;
  const uv = geometry.attributes.uv.array;
  const position = geometry.attributes.position.array;
  const count = uv.length / 2;
  const parent = Int32Array.from({ length: count }, (_, i) => i);
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let t = 0; t < index.length; t += 3) {
    const a = find(index[t]);
    for (const other of [index[t + 1], index[t + 2]]) {
      const b = find(other);
      if (a !== b) parent[b] = a;
    }
  }
  // (The points strand by strand, then root first within one.)
  const strandOf = new Int32Array(count);
  const ids = new Map();
  for (let i = 0; i < count; i++) {
    const top = find(i);
    if (!ids.has(top)) ids.set(top, ids.size);
    strandOf[i] = ids.get(top);
  }
  const strands = ids.size;
  const start = new Uint32Array(strands + 1);
  for (let i = 0; i < count; i++) start[strandOf[i] + 1]++;
  for (let s = 0; s < strands; s++) start[s + 1] += start[s];
  const order = new Uint32Array(count);
  const fill = start.slice(0, strands);
  for (let i = 0; i < count; i++) order[fill[strandOf[i]]++] = i;
  const levels = new Uint32Array(strands + 1);
  const at = [];
  const root = new Float32Array(strands * 3);
  const shade = new Float32Array(strands);
  for (let s = 0; s < strands; s++) {
    const own = Array.from(order.subarray(start[s], start[s + 1])).sort((a, b) => uv[b * 2 + 1] - uv[a * 2 + 1]);
    order.set(own, start[s]);
    levels[s] = at.length;
    own.forEach((id, k) => {
      if (!k || Math.abs(uv[id * 2 + 1] - uv[own[k - 1] * 2 + 1]) > 1e-4) at.push(start[s] + k);
    });
    // (Its root: the middle of its first level.)
    const first = start[s] + (at.length > levels[s] + 1 ? at[levels[s] + 1] - at[levels[s]] : own.length);
    for (let p = start[s]; p < first; p++)
      for (let c = 0; c < 3; c++) root[s * 3 + c] += position[order[p] * 3 + c] / (first - start[s]);
    shade[s] = uv[own[0] * 2];
  }
  levels[strands] = at.length;
  at.push(count);
  const made = { count: strands, levels, at: Uint32Array.from(at), order, root, shade };
  strandsKept.set(geometry, made);
  return made;
}

/**
 * How much hair grown on from its tip bends down, the down direction's share against its own: hanging hair falls,
 * a short style (an afro, a mohawk) mostly grows the way it stands.
 */
const GROW_FALL = { hang: 1.5, root: 0.3 };
/**
 * `position` and `normal` (a copy of a style's points and normals, as made: changed in place) with each strand
 * cut or grown to `share` of its length (hairLengthShare), measured as HAIR_LENGTHS says for the style: from the
 * root, or from `line` (the height under which hair hangs) for one that hangs. A strand that never reaches the line
 * stays as it is. Says whether anything moved.
 */
export function cutHair(position, normal, strands, share, { from = "root", line = Infinity } = {}) {
  if (share === 1) return false;
  const { count, levels, at, order } = strands;
  let moved = false;
  const centre = [];
  const side = [];
  const facing = [];
  const arc = [];
  for (let s = 0; s < count; s++) {
    const n = levels[s + 1] - levels[s];
    if (n < 2) continue;
    // Each level's middle, how far along the strand it is, the way across it (one way all along), and its normal.
    centre.length = side.length = facing.length = arc.length = 0;
    for (let k = 0; k < n; k++) {
      const [a, b] = [at[levels[s] + k], at[levels[s] + k + 1]];
      const middle = [0, 0, 0];
      const face = [0, 0, 0];
      for (let p = a; p < b; p++)
        for (let c = 0; c < 3; c++) {
          middle[c] += position[order[p] * 3 + c] / (b - a);
          face[c] += normal[order[p] * 3 + c];
        }
      const across = [0, 1, 2].map((c) => position[order[a] * 3 + c] - middle[c]);
      let size = Math.hypot(...across);
      const before = side[k - 1];
      if (size < 1e-7) [across[0], across[1], across[2], size] = before ? [...before, 1] : [1, 0, 0, 1];
      const flip = before && across[0] * before[0] + across[1] * before[1] + across[2] * before[2] < 0 ? -1 : 1;
      side.push(across.map((value) => (value / size) * flip));
      facing.push(unit(face));
      arc.push(k ? arc[k - 1] + Math.hypot(...[0, 1, 2].map((c) => middle[c] - centre[k - 1][c])) : 0);
      centre.push(middle);
    }
    // Where its length is measured from: the root, or where it last goes under the line (hair up into a tie and
    // down a tail hangs from there). One that ends over the line doesn't hang, and stays; one all under it (at the
    // nape) hangs from its highest point.
    let keep = 0;
    if (from === "hang") {
      let over = -1;
      for (let k = 0; k < n; k++) if (centre[k][1] >= line) over = k;
      if (over === n - 1) continue;
      if (over >= 0) {
        const t = (centre[over][1] - line) / (centre[over][1] - centre[over + 1][1] || 1);
        keep = arc[over] + t * (arc[over + 1] - arc[over]);
      } else {
        let top = 0;
        for (let k = 1; k < n; k++) if (centre[k][1] > centre[top][1]) top = k;
        keep = arc[top];
      }
    }
    const length = arc[n - 1];
    const last = unit([0, 1, 2].map((c) => centre[n - 1][c] - centre[n - 2][c]));
    const grow = unit([last[0], last[1] - GROW_FALL[from], last[2]]);
    const growSide = unit(minus(side[n - 1], grow, dot(side[n - 1], grow)));
    let j = 0;
    for (let k = 0; k < n; k++) {
      if (arc[k] <= keep) continue;
      const to = keep + (arc[k] - keep) * share;
      let place;
      let across;
      let face;
      if (to >= length) {
        place = [0, 1, 2].map((c) => centre[n - 1][c] + grow[c] * (to - length));
        across = growSide;
        face = facing[n - 1];
      } else {
        while (j < n - 2 && arc[j + 1] < to) j++;
        const t = (to - arc[j]) / (arc[j + 1] - arc[j] || 1);
        const mix = (list) => [0, 1, 2].map((c) => list[j][c] + (list[j + 1][c] - list[j][c]) * t);
        place = mix(centre);
        across = unit(mix(side));
        face = unit(mix(facing));
      }
      // (Each point keeps how far across its strand it is, so a strand keeps its taper to the tip.)
      for (let p = at[levels[s] + k]; p < at[levels[s] + k + 1]; p++) {
        const v = order[p] * 3;
        const off = [0, 1, 2].map((c) => position[v + c] - centre[k][c]);
        const wide = dot(off, side[k]);
        const rest = minus(off, side[k], wide);
        for (let c = 0; c < 3; c++) {
          position[v + c] = place[c] + across[c] * wide + rest[c];
          normal[v + c] = face[c];
        }
      }
      moved = true;
    }
  }
  return moved;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a, b, times) => [a[0] - b[0] * times, a[1] - b[1] * times, a[2] - b[2] * times];
function unit(a) {
  const size = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
}

/** A look's hair length as cutHair takes it: { share, from }, or null for the style as made. */
export function lengthOf(look) {
  const share = hairLengthShare(look.realHair, look.hairLength);
  return share === 1 ? null : { share, from: HAIR_LENGTHS[look.realHair][2] };
}

/**
 * A look's colouring, filled in: { style, how (HAIR_DYES' entry), colour (the second, a Color), third (a Color or
 * null), amount }, or null for one colour.
 */
export function dyeOf(look) {
  const dye = HAIR_DYES.find(([style]) => style === look.hairDye?.style);
  if (!dye || dye[0] === "solid") return null;
  const how = dye[3];
  const colour = (hex) => new Color().setHex(hex, SRGBColorSpace);
  return {
    style: dye[0],
    how,
    colour: colour(Number.isInteger(look.hairDye.colour) ? look.hairDye.colour : how.colour),
    third: how.third && Number.isInteger(look.hairDye.colour3) ? colour(look.hairDye.colour3) : null,
    amount: Number.isFinite(look.hairDye.amount) ? look.hairDye.amount : (how.amount?.usual ?? 0.5),
  };
}

/** The colour the scalp under the hair is painted in: the roots' for dark roots, else the hair's own. */
export const scalpColourOf = (look, hair) => {
  const dye = dyeOf(look);
  return dye?.style === "roots" ? dye.colour : hair;
};

const BANDS = 4; // the dye picture's bands across
const BAND = 64; // pixels across each
const PAD = 10; // pixels each side of a band that no strand uses: a saved JPEG's blur stays inside the band
const ROWS = 128; // pixels along it, tip (the first row) to root
const smooth = (from, to, x) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from || 1e-6)));
  return t * t * (3 - 2 * t);
};

/**
 * The colour of band `band` at `d` along the strand (0 at the root, 1 at the tip), for `dye` (dyeOf) on hair of
 * colour `hair` (both linear Colors), into `out`.
 */
function bandColour(dye, hair, band, d, out) {
  const { style, colour, third, amount } = dye;
  out.copy(hair);
  if (style === "ombre") {
    const begin = 0.6 - 0.45 * amount;
    if (!third) return out.lerp(colour, smooth(begin, Math.min(1, begin + 0.35), d));
    out.lerp(colour, smooth(begin, begin + 0.2, d));
    return out.lerp(third, smooth(begin + 0.3, Math.min(1, begin + 0.6), d));
  }
  if (style === "roots") return out.copy(colour).lerp(hair, smooth(0.03 + 0.3 * amount, 0.12 + 0.32 * amount, d));
  if (style === "tips") return out.lerp(colour, smooth(0.9 - 0.45 * amount, 0.96 - 0.4 * amount, d));
  if (band === 0) return out;
  if (style === "balayage") return out.lerp(colour, smooth(0.15, 0.75, d) * 0.95);
  return out.copy(band === 2 && third ? third : colour);
}

/**
 * The picture dyed hair is drawn with, for `dye` (dyeOf) on hair of colour `hair` (a linear Color): BANDS bands
 * across, each BAND pixels, its columns the strands' own shades and its rows the strand from tip to root, darker
 * at the root, as realistic.js strandPicture is; times the band's colour there. The material is then white.
 */
export function dyePicture(dye, hair) {
  const width = BANDS * BAND;
  const data = new Uint8Array(width * ROWS * 4);
  const shade = new Color();
  const tint = new Color();
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < ROWS; y++) {
    const d = 1 - y / (ROWS - 1);
    for (let band = 0; band < BANDS; band++) {
      bandColour(dye, hair, band, d, tint);
      for (let x = 0; x < BAND; x++) {
        // (strandPicture's shade for its column, there 64 across.)
        const column = Math.round((x / (BAND - 1)) * 63);
        const own = 0.74 + 0.26 * Math.abs((Math.sin(column * 12.9898) * 43758.5453) % 1);
        const value = own * (0.6 + 0.4 * Math.min(1, d * 3.5));
        shade.setRGB(value, value, value, SRGBColorSpace).multiply(tint).getRGB(out, SRGBColorSpace);
        data.set(
          [Math.round(out.r * 255), Math.round(out.g * 255), Math.round(out.b * 255), 255],
          (y * width + band * BAND + x) * 4,
        );
      }
    }
  }
  const picture = new DataTexture(data, width, ROWS, RGBAFormat);
  picture.colorSpace = SRGBColorSpace;
  picture.magFilter = LinearFilter;
  picture.minFilter = LinearFilter;
  picture.needsUpdate = true;
  picture.name = `realistic-hair-${dye.style}`;
  return picture;
}

/** A hash of a strand's own shade, 0 to 1: its chance, unrelated to the shade it's drawn with. */
const chance = (shade) => Math.abs((Math.sin(shade * 7919.123 + 1.7) * 24634.6345) % 1);
const quantile = (values, share) => {
  if (!values.length) return -Infinity;
  const sorted = Float32Array.from(values).sort();
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * share)))];
};

/** Which band of the dye picture each strand of `strands` (strandsOf) is drawn from, for `dye` (dyeOf). */
export function bandsOf(strands, dye) {
  const { count, root, shade } = strands;
  const band = new Uint8Array(count);
  const { style, third, amount } = dye;
  if (["ombre", "roots", "tips"].includes(style)) return band;
  // (Where the roots are: about the middle of the scalp, seen from above. Round the head 0 is straight behind,
  // growing towards the avatar's left, +X, as realistic-physics.js has it: the front is at ±π.)
  let [cx, cz] = [0, 0];
  for (let s = 0; s < count; s++) [cx, cz] = [cx + root[s * 3] / count, cz + root[s * 3 + 2] / count];
  const round = (s) => Math.atan2(root[s * 3] - cx, cz - root[s * 3 + 2]);
  if (style === "highlights" || style === "balayage") {
    const share = style === "highlights" ? 0.04 + 0.3 * amount : 0.12 + 0.5 * amount;
    for (let s = 0; s < count; s++) {
      const h = chance(shade[s]);
      band[s] = h < share ? 1 : third && h > 1 - share * 0.5 ? 2 : 0;
    }
  } else if (style === "streaks") {
    // (Two chunks from the hairline back, each side of the middle at the front; not at the crown, where every
    // way round is near.)
    const wide = 0.14 + 0.4 * amount;
    for (let s = 0; s < count; s++) {
      if (Math.hypot(root[s * 3] - cx, root[s * 3 + 2] - cz) < 0.035) continue;
      const angle = round(s);
      const off = Math.PI - Math.abs(angle);
      if (Math.abs(off - 0.42) < wide / 2) band[s] = angle > 0 ? 1 : 2;
    }
    if (!third) for (let s = 0; s < count; s++) if (band[s] === 2) band[s] = 1;
  } else if (style === "half") {
    // (The share of the strands, from the avatar's left, by their roots.)
    const split = quantile(
      Array.from({ length: count }, (_, s) => root[s * 3]),
      1 - amount,
    );
    for (let s = 0; s < count; s++) band[s] = amount > 0 && root[s * 3] >= split ? 1 : 0;
  } else if (style === "peekaboo") {
    // (The lowest roots, at the back and sides: not those at the front, which lie over the face.)
    const under = [];
    for (let s = 0; s < count; s++) if (Math.abs(round(s)) < 2.2) under.push(s);
    const line = quantile(
      under.map((s) => root[s * 3 + 1]),
      0.1 + 0.4 * amount,
    );
    for (const s of under) if (root[s * 3 + 1] <= line) band[s] = 1;
  }
  return band;
}

/**
 * The texture coordinates of a style's points (`uv`, its own) for dyed hair: each strand's `u` moved into its band
 * (bandsOf), its own shade kept within it; `v` as it is.
 */
export function dyedUvs(uv, strands, bands) {
  const out = uv.slice();
  const { count, levels, at, order } = strands;
  const width = BANDS * BAND;
  for (let s = 0; s < count; s++) {
    const left = bands[s] * BAND + PAD;
    for (let p = at[levels[s]]; p < at[levels[s + 1]]; p++) {
      const i = order[p] * 2;
      out[i] = (left + Math.max(0, Math.min(1, uv[i])) * (BAND - PAD * 2)) / width;
    }
  }
  return out;
}
