// The finishes of a cut garment's edges (docs/GARMENTS.md): hems, bands, ribbing, casings, bindings, drawn into its
// detail picture along wherever realistic-cut.js cut it. The picture is the family's style picture (seams,
// pockets: assets/scripts/detail.py), copied, with each edge's finish drawn over it in the same three channels:
// red, how much light reaches the cloth; green, how high it stands (0.5 as it lies, DEPTH metres either way at 0
// and 1); blue, where thread lies on top. Drawn once for each variant and kept; a saved file keeps it as the
// garment's occlusion picture. Where there's no browser to draw in (the regression test), the style picture
// alone is used.
import { CanvasTexture, NoColorSpace } from "three";
import { bitmapOf, texture } from "./kitfiles.js";
import GARMENTS from "./realistic-garments.json" with { type: "json" };

const DEPTH = 0.0015; // metres of height either way of the picture's green (detail.py DEPTH)
const PICTURE = 2048; // pixels across a detail picture (make_realistic.py DETAIL_SIZE)

const gauss = (x, width) => Math.exp(-((x / width) ** 2));
/** A number from 0 to 1 that looks random, the same for the same `n`. */
const hash = (n) => {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};
// Frayed cloth: what of it is a loose pale thread, its picture's alpha FRAY (realistic-clothes.js withDetail draws a
// pixel between CUT and solid as a pale thread, and one under CUT not at all).
const FRAY = 0.25; // (a made()'s `a`: the picture's alpha 1 - FRAY)
/** 1 on a stitch, 0 between: dashes `length` long with `gap` between (detail.py `_dashes`). */
function dashes(along, length = 0.0035, gap = 0.0013) {
  const t = ((along % (length + gap)) + length + gap) % (length + gap);
  return t < length ? Math.min(1, Math.min(t, length - t) / 0.0004) : 0;
}

/**
 * What a finish adds at a point: { h (metres of height), k (light taken away, 0…1), t (thread, 0…1), a (cut away:
 * 1 where nothing of the cloth is drawn, the picture's alpha) }.
 */
const made = () => ({ h: 0, k: 0, t: 0, a: 0 });
const LACE_SCALLOP = 0.012; // metres along a lace trim's edge from one scallop to the next
const fold = (o, d, w, lift) => {
  if (d < w) o.h += lift * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, d / w)) ** 6));
  o.h -= lift * 0.5 * gauss(d - w, 0.0012);
};
const stitch = (o, d, along, at) => {
  const on = gauss(d - at, 0.0005) * dashes(along);
  const groove = gauss(d - at, 0.0015);
  o.h += 0.0005 * on - 0.00035 * groove;
  o.k += 0.15 * groove * (1 - on);
  o.t += on;
};
const seam = (o, d, at) => {
  const groove = gauss(d - at, 0.0012);
  o.h -= 0.0006 * groove;
  o.k += 0.3 * groove;
};

/**
 * Each finish (the spec's `finishes`, by name): given a point's distance in from the edge `d`, how far along the
 * edge `a` and the finish's width `w` (metres), what it adds there. From how real ones are made: the reference
 * notes (clothes-references.md in the shared notes).
 */
export const FINISHES = {
  // A waistband of the cloth doubled, sewn on: standing a little proud, its seam coverstitched either side.
  band(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0004);
    seam(o, d, w);
    stitch(o, d, a, w - 0.004);
    stitch(o, d, a, w + 0.004);
    return o;
  },
  // A skirt's waistband: as a band, narrower.
  skirt_band(d, a, w) {
    return FINISHES.band(d, a, w);
  },
  // A deep hem turned under and blind-stitched: its fold, and a faint ridge where it's turned under, no stitches.
  blind_hem(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0003);
    o.h += 0.00025 * gauss(d - w, 0.0012);
    return o;
  },
  // A soft elastic sewn round the edge: a little gathered, a zigzag of stitches along its inner side.
  elastic(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0003);
    if (d < w) {
      const wave = Math.cos((a / 0.004) * 2 * Math.PI);
      o.h += 0.00015 * wave;
      o.k += (0.05 * (1 - wave)) / 2;
    }
    const zig = w - 0.0025 + 0.0012 * Math.abs(((a / 0.003) % 2) - 1);
    stitch(o, d, a, zig);
    return o;
  },
  // A band of lace with a scalloped edge: its lace is the trim's own fabric (the spec's `fabric`); here, the
  // scallops cut out of its outer edge (`a`, how much of the cloth is cut away there) and a faint ridge where it's
  // sewn on.
  lace_trim(d, a, w) {
    const o = made();
    const scallop = 0.0035 * Math.abs(Math.sin((a / LACE_SCALLOP) * Math.PI));
    if (d < 0.0035 - scallop) o.a = 1;
    o.h += 0.0003 * gauss(d - w, 0.0012);
    o.k += 0.12 * gauss(d - w, 0.0012);
    return o;
  },
  // Turned under and coverstitched in two rows.
  hem(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0003);
    stitch(o, d, a, w * 0.6);
    stitch(o, d, a, w - 0.0015);
    return o;
  },
  // A ribbed knit band: ridges running away from the edge, no stitches, a faint ridge where it's knitted on.
  rib(d, a, w) {
    const o = made();
    if (d < w) {
      const wave = Math.cos((a / 0.0028) * 2 * Math.PI);
      o.h += 0.00035 * wave;
      o.k += (0.08 * (1 - wave)) / 2;
    }
    o.h += 0.0003 * gauss(d - w, 0.0015);
    return o;
  },
  // A sock's ribbed cuff, knitted on.
  sock_cuff(d, a, w) {
    return FINISHES.rib(d, a, w);
  },
  // A stocking's welt: the knit doubled, so denser and darker than the sheer leg, a faint ridge where it ends.
  stocking_welt(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0002);
    if (d < w) o.k += 0.22;
    o.h += 0.00025 * gauss(d - w, 0.0012);
    return o;
  },
  // A stay-up's deep band of lace, scalloped at its edge as a lace trim is.
  lace_band(d, a, w) {
    return FINISHES.lace_trim(d, a, w);
  },
  // A shoe's upper turned in at its edge and stitched close to it.
  shoe_edge(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0004);
    stitch(o, d, a, w * 0.6);
    return o;
  },
  // A trainer's padded collar: rolled and standing proud, stitched where it's sewn on.
  padded_collar(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0012);
    seam(o, d, w);
    stitch(o, d, a, w + 0.0025);
    return o;
  },
  // A boot's top edge, turned in and stitched in a row.
  boot_top(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0005);
    stitch(o, d, a, w - 0.003);
    return o;
  },
  // A thin sole: its edge stitched to the upper (a welt's stitches) and a groove where they meet.
  sole_thin(d, a, w) {
    const o = made();
    seam(o, d, w);
    stitch(o, d, a, w - 0.003);
    return o;
  },
  // A thick moulded sole: a groove where it meets the upper. (Its outsole's line round its side, and a boot's stacked
  // heel, are in the style's picture: make_realistic.py _details.)
  sole_thick(d, a, w) {
    const o = made();
    seam(o, d, w);
    return o;
  },
  // Cut clean and bonded inside: a faint ridge where the bonding tape ends.
  bonded(d, a, w) {
    const o = made();
    o.h += 0.0004 * gauss(d - w, 0.001);
    o.k += 0.1 * gauss(d - w, 0.001);
    return o;
  },
  // A jeans waistband: thick, sewn on, topstitched along its top edge and above its seam.
  jeans_band(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0006);
    seam(o, d, w);
    stitch(o, d, a, 0.002);
    stitch(o, d, a, w - 0.0025);
    return o;
  },
  // A jeans hem: turned under twice and topstitched once.
  jeans_hem(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0005);
    stitch(o, d, a, w - 0.004);
    return o;
  },
  // A raw edge, ragged and frayed (a look's ragged hems, realistic-cut.js RAGGED): loose pale threads hanging from it,
  // each 1.5 mm across and 2 to 7 mm long, gaps between them, and a faint fold where the threads begin.
  frayed(d, a) {
    const o = made();
    const strand = Math.floor(a / 0.0015);
    const fringe = 0.002 + 0.005 * hash(strand);
    if (d < fringe) o.a = a / 0.0015 - strand < 0.45 + 0.2 * hash(strand + 0.5) ? FRAY : 1;
    o.h -= 0.0002 * gauss(d - fringe, 0.002);
    return o;
  },
  // A jeans pocket's opening (realistic-cut.js sewOn): turned under, topstitched in two rows.
  pocket_edge(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0004);
    stitch(o, d, a, 0.003);
    stitch(o, d, a, w - 0.0015);
    return o;
  },
  // A patch pocket sewn on: its edges turned under, topstitched in two rows.
  patch_pocket(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0003);
    stitch(o, d, a, 0.002);
    stitch(o, d, a, w - 0.0015);
    return o;
  },
  // An overalls' bib, straps and side openings: faced inside, so turned in at the edge, topstitched in two rows.
  faced(d, a, w) {
    return FINISHES.patch_pocket(d, a, w);
  },
  // A fly over the zip: topstitched once along its curve and its side.
  fly(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0003);
    stitch(o, d, a, w - 0.0015);
    return o;
  },
  // A belt loop, folded: a stitch down each side.
  belt_loop(d, a, w) {
    const o = made();
    stitch(o, d, a, w - 0.0012);
    return o;
  },
  // A trousers' back pocket's welt: a narrow strip, its seams sunk either side.
  welt(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0003);
    seam(o, d, 0.0008);
    return o;
  },
  // A cargo pocket, bellows sides folded in: two rows of topstitching round it.
  cargo_pocket(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0004);
    stitch(o, d, a, 0.002);
    stitch(o, d, a, w - 0.0015);
    return o;
  },
  // A pocket's flap: turned under, topstitched in two rows.
  pocket_flap(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0004);
    stitch(o, d, a, 0.002);
    stitch(o, d, a, w - 0.0015);
    return o;
  },
  // An elastic casing, gathered in fine ripples, stitched along its lower edge.
  casing(d, a, w) {
    const o = made();
    if (d < w) {
      const wave = Math.cos((a / 0.007) * 2 * Math.PI);
      o.h += 0.0004 + 0.0004 * wave;
      o.k += (0.12 * (1 - wave)) / 2;
    }
    stitch(o, d, a, w - 0.002);
    return o;
  },
  // A band of the same knit sewn round a neckline or an armhole: a little proud, its seam under it, coverstitched in
  // two rows, one on the band and one just past it.
  neckband(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0004);
    seam(o, d, w);
    stitch(o, d, a, w - 0.0035);
    stitch(o, d, a, w + 0.003);
    return o;
  },
  // A narrow ribbed band knitted on (a crop top's hem, a ribbed top's neck): as the rib, narrower.
  narrow_rib(d, a, w) {
    return FINISHES.rib(d, a, w);
  },
  // Turned under and coverstitched, hanging free: the hem drawn the same, without hugging the body.
  loose_hem(d, a, w) {
    return FINISHES.hem(d, a, w);
  },
  // A narrow binding round the edge: rounded, stitched near its inner edge.
  binding(d, a, w) {
    const o = made();
    if (d < w) o.h += 0.0006 * Math.sin(Math.PI * Math.min(1, d / w));
    seam(o, d, w);
    stitch(o, d, a, w - 0.0025);
    return o;
  },
  // A zip down a front opening: a row of teeth along the edge, ZIP_TEETH wide and ZIP_PITCH apart, each rounded and
  // shaded at its sides; its tape beside them, sunk a little where it's sewn, and a row of stitches through it.
  zip(d, a, w) {
    const o = made();
    if (d < ZIP_TEETH) {
      const t = (((a / ZIP_PITCH) % 1) + 1) % 1;
      const tooth = Math.abs(t - 0.5) * 2;
      o.h += 0.0008 * Math.sqrt(Math.max(0, 1 - tooth * tooth)) * Math.min(1, (ZIP_TEETH - d) / 0.0008);
      o.k += 0.18 + 0.22 * tooth * tooth;
    }
    seam(o, d, ZIP_TEETH + 0.0012);
    stitch(o, d, a, w - 0.003);
    return o;
  },
  // A front band, the cloth turned back on itself: a little proud, its fold at the edge, its seam under its inner
  // edge, topstitched along both edges.
  placket(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0005);
    seam(o, d, w);
    stitch(o, d, a, 0.004);
    stitch(o, d, a, w - 0.004);
    return o;
  },
  // A cardigan's knitted button band: ribs across it, lying flat, a faint ridge where it's knitted on.
  button_band(d, a, w) {
    return FINISHES.rib(d, a, w);
  },
  // A bomber's ribbed collar: as the rib.
  collar_rib(d, a, w) {
    return FINISHES.rib(d, a, w);
  },
  // A jacket's waistband and cuffs: sewn on and topstitched along both edges, as a jeans waistband is.
  jacket_band(d, a, w) {
    return FINISHES.jeans_band(d, a, w);
  },
  cuff(d, a, w) {
    return FINISHES.jeans_band(d, a, w);
  },
  // A hood's drawstring channel: the edge turned back, rounded over the cord inside it, stitched along its inner side;
  // an eyelet each side near the front (`a` is how far along from the nearer front end: make_realistic.py
  // with_hoods), a raised ring round a dark hole, where the cord comes out.
  drawstring(d, a, w) {
    const o = made();
    fold(o, d, w, 0.0005);
    if (d < w) o.h += 0.0004 * Math.sin(Math.PI * Math.min(1, d / w));
    seam(o, d, w);
    stitch(o, d, a, w - 0.003);
    const r = Math.hypot(a - EYELET_ALONG, d - w * 0.45);
    if (r < EYELET_HOLE) {
      o.h -= 0.0006;
      o.k += 0.7;
    } else if (r < EYELET_RING) {
      o.h += 0.0006 * Math.sin((Math.PI * (r - EYELET_HOLE)) / (EYELET_RING - EYELET_HOLE));
      o.k += 0.1;
    }
    return o;
  },
};
// A hood's eyelets (FINISHES.drawstring): metres along its face edge from the front end, and the hole's and the ring's
// radius.
const EYELET_ALONG = 0.055;
const EYELET_HOLE = 0.0022;
const EYELET_RING = 0.0042;
// A zip's teeth (FINISHES.zip): metres wide from the edge, and from one tooth to the next along it.
const ZIP_TEETH = 0.004;
const ZIP_PITCH = 0.0032;

for (const name of Object.keys(GARMENTS.finishes))
  if (!FINISHES[name]) throw new Error(`realistic-finish: the spec names a finish "${name}" that isn't drawn here`);

// Where each edge runs: the sides of the cut garment's triangles both of whose ends are on it (their hem within
// ON_EDGE of it), in cells EDGE_CELL wide. A finish is drawn by each pixel's distance from that line in the garment
// as cut, and how far along it the nearest point is: measured from the triangles' corners and blended across each
// triangle, a row of stitches a few millimetres in from the edge bent at every triangle's side (a centimetre or so
// apart) and ran crooked.
const ON_EDGE = 0.0006;
const EDGE_CELL = 0.025;
const EDGE_PAST = 0.008; // metres past a finish's width its pixels are drawn (its seam's groove)

/** Each edge's line: a Map of `edge|cell` to its segments there, [ax, ay, az, bx, by, bz, along at a, along at b]. */
function edgeLines(meshes) {
  const cells = new Map();
  for (const { geometry } of meshes) {
    const position = geometry.attributes.position?.array;
    const hem = geometry.attributes.hem?.array;
    if (!position || !hem) continue;
    const index = geometry.index.array;
    for (let t = 0; t < index.length; t += 3)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [index[t + k], index[t + ((k + 1) % 3)]];
        if (hem[a * 3] > ON_EDGE || hem[b * 3] > ON_EDGE || hem[a * 3 + 2] !== hem[b * 3 + 2]) continue;
        const segment = [
          ...position.slice(a * 3, a * 3 + 3),
          ...position.slice(b * 3, b * 3 + 3),
          hem[a * 3 + 1],
          hem[b * 3 + 1],
        ];
        const key = `${hem[a * 3 + 2]}|${[0, 1, 2].map((c) => Math.floor((segment[c] + segment[c + 3]) / 2 / EDGE_CELL)).join(",")}`;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(segment);
      }
  }
  return cells;
}

/** The segments of `edge`'s line that may be within `reach` of a triangle (its corners `corners`, [x, y, z] each). */
function segmentsNear(lines, edge, corners, reach) {
  const low = [0, 1, 2].map((c) => Math.floor((Math.min(...corners.map((p) => p[c])) - reach) / EDGE_CELL) - 1);
  const high = [0, 1, 2].map((c) => Math.floor((Math.max(...corners.map((p) => p[c])) + reach) / EDGE_CELL) + 1);
  const out = [];
  for (let x = low[0]; x <= high[0]; x++)
    for (let y = low[1]; y <= high[1]; y++)
      for (let z = low[2]; z <= high[2]; z++) out.push(...(lines.get(`${edge}|${x},${y},${z}`) ?? []));
  return out;
}

/** The nearest point of `segments` to (x, y, z): [distance, along, its x, y, z], or null for none. */
function nearestOf(segments, x, y, z) {
  let best = null;
  for (const [ax, ay, az, bx, by, bz, from, to] of segments) {
    const [ux, uy, uz] = [bx - ax, by - ay, bz - az];
    const t = Math.min(
      1,
      Math.max(0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz || 1)),
    );
    const d = Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t);
    if (!best || d < best[0]) best = [d, from + (to - from) * t, ax + ux * t, ay + uy * t, az + uz * t];
  }
  return best;
}

// What shows through a snug garment of the gripping edges of one worn under it (a pair of panties' elastic under
// leggings, a waistband under a fitted top): a ridge LINE_HEIGHT high along each, LINE_WIDE either side, with a
// little shadow beside it; drawn where the garment lies within LINE_REACH of the edge (the two are made a few
// millimetres apart). Drawn in the picture: the garment's points lie a centimetre and more apart, and a ridge as
// narrow as an elastic's, pushed out point by point, came out a broad swell no one could see.
const LINE_HEIGHT = 0.0009;
const LINE_WIDE = 0.0035;
const LINE_SHADE = 0.14;
const LINE_REACH = 0.025;
const LINE_DEEP = 0.02; // metres under the garment an edge may be and still show through it, out from its surface

/**
 * The gripping edges of the garments worn under one (`under`: [{ meshes, finishes }], each as finishedPicture
 * takes): the sides of their triangles both of whose ends are on an edge whose finish `hugs`, in cells EDGE_CELL
 * wide under the key `u`.
 */
function gripLines(under) {
  const cells = new Map();
  for (const { meshes, finishes, strength = 1 } of under)
    for (const { geometry } of meshes) {
      const position = geometry.attributes.position?.array;
      const hem = geometry.attributes.hem?.array;
      if (!position || !hem) continue;
      const index = geometry.index.array;
      for (let t = 0; t < index.length; t += 3)
        for (let k = 0; k < 3; k++) {
          const [a, b] = [index[t + k], index[t + ((k + 1) % 3)]];
          if (hem[a * 3] > ON_EDGE || hem[b * 3] > ON_EDGE || hem[a * 3 + 2] !== hem[b * 3 + 2]) continue;
          if (!GARMENTS.finishes[finishes[hem[a * 3 + 2]]]?.hugs) continue;
          // (Its garment's strength where `along` is: nearestOf gives it for the nearest.)
          const segment = [
            ...position.slice(a * 3, a * 3 + 3),
            ...position.slice(b * 3, b * 3 + 3),
            strength,
            strength,
          ];
          const key = `u|${[0, 1, 2].map((c) => Math.floor((segment[c] + segment[c + 3]) / 2 / EDGE_CELL)).join(",")}`;
          if (!cells.has(key)) cells.set(key, []);
          cells.get(key).push(segment);
        }
    }
  return cells;
}

// A tear (a look's tears, realistic-cut.js TEAR_SPOTS): a hole as far as its reach either way, its edge ragged by
// up to TEAR_RAGGED of it, pale weft threads across it every TEAR_ROWS metres (some broken), and a fringe of loose
// threads TEAR_FRINGE of its reach round it.
const TEAR_RAGGED = 0.22;
const TEAR_ROWS = 0.0028;
const TEAR_FRINGE = 0.25;
const WORN_GAPS = 0.2; // of a worn-thin tear between its threads, gaps the skin shows through…
const WORN_THREAD = 0.18; // …its threads that pale (a made()'s `a`: realistic-clothes.js draws 1 - this alpha paler)…
const WORN_FADED = 0.05; // …and the cloth between them faded this much

/**
 * What a tear (`tear`, a variant's: its reach `half` and its `kind`; `number`, its number) does at `round`, `up` from
 * its middle: made()'s. Threads across, a hole with weft threads across it; open, a hole; worn thin, weft threads
 * with small gaps between them where the skin shows, paler round it.
 */
function torn(tear, number, round, up) {
  const o = made();
  const [wide, high] = tear.half;
  const ragged =
    TEAR_RAGGED *
    (0.5 * Math.sin(round * 420 + number) +
      0.3 * Math.sin(round * 910 + up * 300 + 2 * number) +
      0.2 * Math.sin(up * 700 + round * 150));
  const r = Math.hypot(round / wide, up / high) + ragged;
  if (r < 1 && tear.kind === "worn") {
    // (Worn thin: its weft threads all there, gaps of a millimetre or so between some of them.)
    const row = Math.floor(up / TEAR_ROWS);
    const onRow = Math.abs(up / TEAR_ROWS - row - 0.5) < 0.22;
    const gap = !onRow && hash(row * 5.3 + Math.floor(round / 0.0012) * 1.7 + number) < WORN_GAPS;
    // (Its threads pale, the cloth between them faded, and a few gaps.)
    o.a = onRow ? WORN_THREAD : gap ? 1 : WORN_FADED;
    o.h += onRow ? 0.0002 : 0;
  } else if (r < 1) {
    const row = Math.floor(up / TEAR_ROWS);
    const onRow =
      tear.kind !== "open" && Math.abs(up / TEAR_ROWS - row - 0.5) < 0.17 && hash(row * 7.1 + number) > 0.25;
    o.a = onRow ? FRAY : 1;
    if (onRow) o.h += 0.0002;
  } else if (r < 1 + TEAR_FRINGE) {
    const strand = Math.floor(round / 0.0013);
    if (hash(strand * 3.3 + number) > 0.45 && r - 1 < TEAR_FRINGE * hash(strand + 0.7)) o.a = FRAY;
    o.h -= 0.0003 * gauss(r - 1, 0.1);
  }
  return o;
}

// A pressed crease (realistic-cut.js creasesOf): a sharp fold CREASE_HEIGHT high on its line, falling away over
// CREASE_WIDE either side, a little lighter on its ridge and shaded CREASE_SHADE beside it.
const CREASE_HEIGHT = 0.0013;
const CREASE_WIDE = 0.007;
const CREASE_SHADE = 0.14;

// A top's knot's gathers (realistic-cut.js placeKnot): folds fanning out from it, GATHER_FOLDS over the half round
// above it, standing GATHER_HEIGHT where they begin GATHER_FROM out from the knot and fading out by GATHER_TO, those
// above it longer than those to the sides; the hollows between them shaded GATHER_SHADE.
const GATHER_FOLDS = 7;
const GATHER_HEIGHT = 0.0014;
const GATHER_FROM = 0.014;
const GATHER_TO = 0.085;
const GATHER_SHADE = 0.16;

/** What a knot's gathers do `across` and `up` from it, as much of them as `strength` (0…1): made()'s. */
function gathered(across, up, strength) {
  const o = made();
  const r = Math.hypot(across, up);
  const round = Math.atan2(up, across);
  // (Unevenly: each fold a little off where an even fan would have it, and straight out from the knot.)
  const wave = Math.cos(round * GATHER_FOLDS + 0.9 * Math.sin(round * 2.3 + 1));
  const reach = GATHER_TO * (0.55 + 0.45 * Math.max(0, Math.sin(round)));
  const fade = smooth(GATHER_FROM * 0.7, GATHER_FROM * 1.6, r) * (1 - smooth(reach * 0.3, reach, r)) * strength;
  o.h += GATHER_HEIGHT * fade * (Math.max(0, wave) ** 2 - 0.3);
  o.k += GATHER_SHADE * fade * Math.max(0, -wave) ** 2;
  return o;
}
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/**
 * Each pixel of a triangle (its corners `a`, `b`, `c`) in a picture PICTURE across, by its texture coordinates
 * `uv` (and a pixel's width past its sides): visit(at (the pixel's first byte), wa, wb, wc (how much of each
 * corner is there)).
 */
function eachPixel(uv, a, b, c, visit) {
  const [ax, ay, bx, by, cx, cy] = [a, a, b, b, c, c].map((v, i) => uv[v * 2 + (i % 2)] * PICTURE);
  const [x0, x1] = [Math.floor(Math.min(ax, bx, cx)) - 1, Math.ceil(Math.max(ax, bx, cx)) + 1];
  const [y0, y1] = [Math.floor(Math.min(ay, by, cy)) - 1, Math.ceil(Math.max(ay, by, cy)) + 1];
  const den = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(den) < 1e-9) return;
  const slack = 1.5 / Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), 1e-6);
  for (let y = Math.max(0, y0); y <= Math.min(PICTURE - 1, y1); y++)
    for (let x = Math.max(0, x0); x <= Math.min(PICTURE - 1, x1); x++) {
      const [qx, qy] = [x + 0.5 - ax, y + 0.5 - ay];
      const wb = (qx * (cy - ay) - (cx - ax) * qy) / den;
      const wc = ((bx - ax) * qy - qx * (by - ay)) / den;
      const wa = 1 - wb - wc;
      if (wa >= -slack && wb >= -slack && wc >= -slack) visit((y * PICTURE + x) * 4, wa, wb, wc);
    }
}

/** What a crease does `s` metres to one side of its line, as much of it as `strength` (0…1): made()'s. */
function creased(s, strength) {
  const o = made();
  const fall = Math.max(0, 1 - Math.abs(s) / CREASE_WIDE);
  o.h += CREASE_HEIGHT * strength * fall * fall;
  o.k += CREASE_SHADE * strength * gauss(Math.abs(s) - CREASE_WIDE * 0.7, CREASE_WIDE * 0.35);
  return o;
}

/** A made()'s light and height added to the picture's pixel at `at` (its first byte). */
function draw(px, at, o) {
  px[at] = Math.max(0, px[at] * (1 - Math.min(1, o.k)));
  px[at + 1] = Math.max(0, Math.min(255, px[at + 1] + (o.h / (2 * DEPTH)) * 255));
}

const pictures = new Map(); // a variant's key → its detail picture (a CanvasTexture), the last few kept
const KEPT = 8;

/**
 * A cut garment's detail picture: its style picture (`name`, the kit's .webp) with the finishes of its edges drawn
 * on (`meshes`: realistic-cut.js cutMeshes', each point's `hem` and second texture coordinates; `finishes`: each
 * edge's finish, by the edges' numbers there; `hemWidth`, how much wider than the finish says), kept by `key`.
 * The style picture alone where there's no browser to draw in.
 */
export function finishedPicture(key, name, meshes, finishes = [], hemWidth = 1, under = [], tears = []) {
  if (!pictures.has(key)) {
    pictures.set(key, drawn(key, name, meshes, finishes, hemWidth, under, tears));
    // (The oldest let go; a figure still showing it has it drawn again from its canvas.)
    if (pictures.size > KEPT) {
      const [oldest, old] = pictures.entries().next().value;
      pictures.delete(oldest);
      old.then((picture) => picture.userData.shared || picture.dispose());
    }
  }
  return pictures.get(key);
}

async function drawn(key, name, meshes, finishes, hemWidth, under, tears) {
  const bitmap = typeof document === "undefined" ? null : await bitmapOf(name).catch(() => null);
  if (!bitmap) return texture(name, null, true);
  const canvas = document.createElement("canvas");
  canvas.width = PICTURE;
  canvas.height = PICTURE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0, PICTURE, PICTURE);
  const image = context.getImageData(0, 0, PICTURE, PICTURE);
  const px = image.data;
  const widths = finishes.map((finish) => GARMENTS.finishes[finish].width * hemWidth);
  const lines = edgeLines(meshes);
  for (const { geometry } of meshes) {
    const uv = geometry.attributes.uv1?.array;
    const hem = geometry.attributes.hem?.array;
    const position = geometry.attributes.position?.array;
    if (!uv || !hem) continue;
    const index = geometry.index.array;
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
      const edge = hem[a * 3 + 2];
      const w = widths[edge];
      // (Only triangles near an edge: the finish and the seam under its band, a little past its width.)
      if (Math.min(hem[a * 3], hem[b * 3], hem[c * 3]) > w + 0.006) continue;
      const draw = FINISHES[finishes[edge]];
      // (Its corners where the garment is cut, and the edge's line near it: each pixel's distance from that.)
      const corners = position ? [a, b, c].map((v) => [0, 1, 2].map((k) => position[v * 3 + k])) : null;
      const near = corners ? segmentsNear(lines, edge, corners, w + EDGE_PAST) : [];
      const [ax, ay, bx, by, cx, cy] = [a, a, b, b, c, c].map((v, i) => uv[v * 2 + (i % 2)] * PICTURE);
      const [x0, x1] = [Math.floor(Math.min(ax, bx, cx)) - 1, Math.ceil(Math.max(ax, bx, cx)) + 1];
      const [y0, y1] = [Math.floor(Math.min(ay, by, cy)) - 1, Math.ceil(Math.max(ay, by, cy)) + 1];
      const den = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(den) < 1e-9) continue;
      // (A pixel a little outside counts too, so a piece's edge has no seam of undrawn pixels.)
      const slack = 1.5 / Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), 1e-6);
      for (let y = Math.max(0, y0); y <= Math.min(PICTURE - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(PICTURE - 1, x1); x++) {
          const [qx, qy] = [x + 0.5 - ax, y + 0.5 - ay];
          const wb = (qx * (cy - ay) - (cx - ax) * qy) / den;
          const wc = ((bx - ax) * qy - qx * (by - ay)) / den;
          const wa = 1 - wb - wc;
          if (wa < -slack || wb < -slack || wc < -slack) continue;
          let d = wa * hem[a * 3] + wb * hem[b * 3] + wc * hem[c * 3];
          let along = wa * hem[a * 3 + 1] + wb * hem[b * 3 + 1] + wc * hem[c * 3 + 1];
          // (Measured from the edge's line where it's near: a point of the same edge across a gap, the other leg or
          // the other pocket, is further than the blend says, and isn't taken.)
          const exact = near.length
            ? nearestOf(near, ...[0, 1, 2].map((k) => wa * corners[0][k] + wb * corners[1][k] + wc * corners[2][k]))
            : null;
          if (exact && exact[0] < d + 0.01) [d, along] = exact;
          const o = draw(d, along, w);
          const at = (y * PICTURE + x) * 4;
          px[at] = Math.max(0, Math.min(255, px[at] * (1 - Math.min(1, o.k))));
          px[at + 1] = Math.max(0, Math.min(255, px[at + 1] + (o.h / (2 * DEPTH)) * 255));
          px[at + 2] = Math.max(px[at + 2], Math.min(255, o.t * 255));
          px[at + 3] = Math.min(px[at + 3], Math.round((1 - o.a) * 255));
        }
    }
  }
  // (And its tears, where its points say they are on one: realistic-cut.js tearsOf.)
  for (const { geometry } of meshes) {
    const uv = geometry.attributes.uv1?.array;
    const tear = geometry.attributes.tear?.array;
    if (!uv || !tear) continue;
    const index = geometry.index.array;
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
      const number = tear[a * 3 + 2];
      if (!number || tear[b * 3 + 2] !== number || tear[c * 3 + 2] !== number) continue;
      const tearHere = tears[number - 1];
      if (!tearHere) continue;
      const [ax, ay, bx, by, cx, cy] = [a, a, b, b, c, c].map((v, i) => uv[v * 2 + (i % 2)] * PICTURE);
      const [x0, x1] = [Math.floor(Math.min(ax, bx, cx)) - 1, Math.ceil(Math.max(ax, bx, cx)) + 1];
      const [y0, y1] = [Math.floor(Math.min(ay, by, cy)) - 1, Math.ceil(Math.max(ay, by, cy)) + 1];
      const den = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(den) < 1e-9) continue;
      const slack = 1.5 / Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), 1e-6);
      for (let y = Math.max(0, y0); y <= Math.min(PICTURE - 1, y1); y++)
        for (let x = Math.max(0, x0); x <= Math.min(PICTURE - 1, x1); x++) {
          const [qx, qy] = [x + 0.5 - ax, y + 0.5 - ay];
          const wb = (qx * (cy - ay) - (cx - ax) * qy) / den;
          const wc = ((bx - ax) * qy - qx * (by - ay)) / den;
          const wa = 1 - wb - wc;
          if (wa < -slack || wb < -slack || wc < -slack) continue;
          const [round, up] = [0, 1].map((k) => wa * tear[a * 3 + k] + wb * tear[b * 3 + k] + wc * tear[c * 3 + k]);
          const o = torn(tearHere, number, round, up);
          const at = (y * PICTURE + x) * 4;
          px[at + 1] = Math.max(0, Math.min(255, px[at + 1] + (o.h / (2 * DEPTH)) * 255));
          px[at + 3] = Math.min(px[at + 3], Math.round((1 - o.a) * 255));
        }
    }
  }
  // (And its creases, where its points say they're near one: realistic-cut.js creasesOf.)
  for (const { geometry } of meshes) {
    const uv = geometry.attributes.uv1?.array;
    const crease = geometry.attributes.crease?.array;
    if (!uv || !crease) continue;
    const index = geometry.index.array;
    for (let t = 0; t < index.length; t += 3) {
      const corners = [index[t], index[t + 1], index[t + 2]];
      // (Each of the two creases whose line may cross the triangle or come within its reach of it.)
      const lines = [0, 2].filter((k) => {
        const s = corners.map((v) => crease[v * 4 + k]);
        return (
          corners.some((v) => crease[v * 4 + k + 1] > 0) &&
          (Math.min(...s.map(Math.abs)) < CREASE_WIDE || Math.min(...s) * Math.max(...s) < 0)
        );
      });
      if (!lines.length) continue;
      const [a, b, c] = corners;
      eachPixel(uv, a, b, c, (at, wa, wb, wc) => {
        for (const k of lines) {
          const [s, strength] = [k, k + 1].map(
            (i) => wa * crease[a * 4 + i] + wb * crease[b * 4 + i] + wc * crease[c * 4 + i],
          );
          if (strength <= 0 || Math.abs(s) >= CREASE_WIDE * 1.5) continue;
          draw(px, at, creased(s, Math.min(1, strength)));
        }
      });
    }
  }
  // (And a top's knot's gathers, round it: realistic-cut.js placeKnot.)
  for (const { geometry } of meshes) {
    const uv = geometry.attributes.uv1?.array;
    const gather = geometry.attributes.gather?.array;
    if (!uv || !gather) continue;
    const index = geometry.index.array;
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
      if (gather[a * 3 + 2] <= 0 && gather[b * 3 + 2] <= 0 && gather[c * 3 + 2] <= 0) continue;
      eachPixel(uv, a, b, c, (at, wa, wb, wc) => {
        const [across, up, strength] = [0, 1, 2].map(
          (i) => wa * gather[a * 3 + i] + wb * gather[b * 3 + i] + wc * gather[c * 3 + i],
        );
        if (strength > 0) draw(px, at, gathered(across, up, Math.min(1, strength)));
      });
    }
  }
  // (And the gripping edges of what's worn under it, showing through: gripLines.)
  const grips = under.length ? gripLines(under) : null;

  if (grips?.size)
    for (const { geometry } of meshes) {
      const uv = geometry.attributes.uv1?.array;
      const position = geometry.attributes.position?.array;
      if (!uv || !position) continue;
      const index = geometry.index.array;
      for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
        const corners = [a, b, c].map((v) => [0, 1, 2].map((k) => position[v * 3 + k]));
        const near = segmentsNear(grips, "u", corners, LINE_REACH);
        const normals = [a, b, c].map((v) => [0, 1, 2].map((k) => geometry.attributes.normal.array[v * 3 + k]));
        if (!near.length) continue;
        const [ax, ay, bx, by, cx, cy] = [a, a, b, b, c, c].map((v, i) => uv[v * 2 + (i % 2)] * PICTURE);
        const [x0, x1] = [Math.floor(Math.min(ax, bx, cx)) - 1, Math.ceil(Math.max(ax, bx, cx)) + 1];
        const [y0, y1] = [Math.floor(Math.min(ay, by, cy)) - 1, Math.ceil(Math.max(ay, by, cy)) + 1];
        const den = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
        if (Math.abs(den) < 1e-9) continue;
        const slack = 1.5 / Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), 1e-6);
        for (let y = Math.max(0, y0); y <= Math.min(PICTURE - 1, y1); y++)
          for (let x = Math.max(0, x0); x <= Math.min(PICTURE - 1, x1); x++) {
            const [qx, qy] = [x + 0.5 - ax, y + 0.5 - ay];
            const wb = (qx * (cy - ay) - (cx - ax) * qy) / den;
            const wc = ((bx - ax) * qy - qx * (by - ay)) / den;
            const wa = 1 - wb - wc;
            if (wa < -slack || wb < -slack || wc < -slack) continue;
            const at3 = [0, 1, 2].map((k) => wa * corners[0][k] + wb * corners[1][k] + wc * corners[2][k]);
            const nearest = nearestOf(near, ...at3);
            if (!nearest || nearest[0] > LINE_REACH) continue;
            // (Its distance from the edge along the cloth, how far under the cloth the edge is taken out: measured
            // straight, that gap, changing from one of the cloth's facets to the next, drew the line in a zigzag.)
            const normal = [0, 1, 2].map((k) => wa * normals[0][k] + wb * normals[1][k] + wc * normals[2][k]);
            const length = Math.hypot(...normal) || 1;
            const to = [0, 1, 2].map((k) => nearest[2 + k] - at3[k]);
            const deep = to.reduce((sum, value, k) => sum + (value * normal[k]) / length, 0);
            if (Math.abs(deep) > LINE_DEEP) continue;
            const across = Math.hypot(...to.map((value, k) => value - (deep * normal[k]) / length));
            const ridge = gauss(across, LINE_WIDE);
            const strength = nearest[1];
            const at = (y * PICTURE + x) * 4;
            px[at] = Math.max(0, px[at] * (1 - strength * LINE_SHADE * gauss(across - LINE_WIDE * 1.6, LINE_WIDE)));
            px[at + 1] = Math.max(
              0,
              Math.min(255, px[at + 1] + ((strength * LINE_HEIGHT * ridge) / (2 * DEPTH)) * 255),
            );
          }
      }
    }
  context.putImageData(image, 0, 0);
  const picture = new CanvasTexture(canvas);
  picture.flipY = false; // (glTF texture coordinates, as the kit's pictures)
  picture.colorSpace = NoColorSpace;
  picture.name = `${name}:${key}`;
  return picture;
}
