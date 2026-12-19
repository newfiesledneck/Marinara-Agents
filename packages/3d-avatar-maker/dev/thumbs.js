// The pictures page for the maker's item grids: draws each picture sheet src/thumbs.js lists (SHEETS) from the
// avatar itself, a tile for each item in the list's order, on a clear background. Open /thumbs on the test
// server; each sheet is kept in dev/out/ as realistic-thumbs-<kind>.webp (with a .png beside it, on grey, to
// look over). Copy the .webp files to assets/textures/realistic/ and run node scripts/build-3d-avatar-maker-kit.mjs.
//
//   /thumbs                 every sheet
//   /thumbs?kinds=hair,beards   only the sheets named
//   /thumbs?kinds=clothes&only=bra,trainers   a trial sheet of only those (kept as trial-<kind>.png)
//
// For development only; not part of the package.
import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { createAvatar } from "../src/avatar.js";
import { relaxedPose } from "../src/figure.js";
import { setKitBase, texturesReady, urlOf } from "../src/kitfiles.js";
import {
  BUILT_IN_PRESETS,
  checkLook,
  garmentPreset,
  kindOf,
  makeupPreset,
  NEUTRAL_LOOK,
  racePatch,
  REALISTIC_CLOTHES,
} from "../src/looks.js";
import { SHEET_ACROSS, SHEETS, TILE } from "../src/thumbs.js";

setKitBase("/kit/");
const said = document.getElementById("said");
const asked = new URLSearchParams(location.search);
const kinds = asked.get("kinds")?.split(",") ?? Object.keys(SHEETS);
const only = asked.get("only")?.split(",");

// (Each tile is drawn at twice its size and halved, for smooth edges.)
const DRAWN = TILE * 2;
const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputColorSpace = SRGBColorSpace;
renderer.setPixelRatio(1);
renderer.setSize(DRAWN, DRAWN, false);
renderer.setClearColor(0x000000, 0);
const scene = new Scene();
// (As the maker's stage lights a figure: stage.js.)
scene.add(new HemisphereLight(0xeaf2ff, 0x70604e, 1.6));
const key = new DirectionalLight(0xfff2dc, 1.9);
key.position.set(2, 3.2, 4);
const fill = new DirectionalLight(0xcfe0ff, 0.5);
fill.position.set(-3, 1.5, -2);
scene.add(key, fill);
const FOV = 24;
const camera = new PerspectiveCamera(FOV, 1, 0.01, 50);

/** Where humanoid bone `name` of `figure` is, in the world. */
const boneAt = (figure, name) => figure.humanoid[name].getWorldPosition(new Vector3());

/**
 * The camera on the span from `low` to `high` (heights in metres), its middle at `x`, `z`, turned `turn`
 * radians toward the avatar's right, far enough back that the span fills the tile with a margin.
 */
function aim({ low, high, x = 0, z = 0, turn = 0.4, margin = 1.12 }) {
  const middle = (low + high) / 2;
  const back = ((high - low) / 2 / Math.tan((FOV * Math.PI) / 360)) * margin;
  camera.position.set(x + Math.sin(turn) * back, middle + 0.01, z + Math.cos(turn) * back);
  camera.lookAt(x, middle, z);
}

/** A look laid over a new avatar's (a female build), `drop` naming fields to leave out. */
function lookOf(over, drop = []) {
  const look = { ...NEUTRAL_LOOK, realShape: { gender: 1 }, ...over };
  for (const field of drop) delete look[field];
  return checkLook(look);
}

/**
 * The figure for `look`, posed and with its pictures loaded; `frame(figure)` aims the camera; the drawn tile. With
 * `alone`, only what's worn is drawn: the body, its hair and face hidden, as a garment is shown in a shop.
 */
async function tileOf(look, frame, alone = false) {
  const figure = await createAvatar(look);
  if (alone) figure.object.traverse((part) => part.isMesh && !part.name.startsWith("cloth-") && (part.visible = false));
  scene.add(figure.object);
  await texturesReady();
  await new Promise((resolve) => setTimeout(resolve, 400));
  relaxedPose(figure, 0);
  figure.object.updateMatrixWorld(true);
  frame(figure);
  renderer.render(scene, camera);
  const tile = document.createElement("canvas");
  tile.width = tile.height = TILE;
  const context = tile.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(renderer.domElement, 0, 0, TILE, TILE);
  scene.remove(figure.object);
  figure.dispose();
  return tile;
}

const HEAD = (figure) => boneAt(figure, "head");
const TAILS = new Set(["ponytail", "low_ponytail", "braid", "bun", "twin_tails"]);
// (Every face's figure in a plain T-shirt, and a whole figure in leggings too: no tile shows it bare.)
const SHIRT = { top: { item: "fitted_tee", colour: 0xe4e1da } };
const DRESSED = { ...SHIRT, bottom: { item: "leggings", colour: 0x2b2b31 } };
const [first, bearded] = [
  { ...BUILT_IN_PRESETS[0].look, realWear: SHIRT },
  { ...BUILT_IN_PRESETS[7].look, realWear: SHIRT },
];
/**
 * Each kind's frame (or else its family's) on its garments shown alone, heights from the figure's bones: the same
 * for every garment of a kind, so its tiles are one size: [low, high]. Dresses and skirts to the calf, so a
 * minidress isn't lost in a maxi's frame.
 */
const FRAMES = {
  top: (b) => [b.hips - 0.2, b.shoulder + 0.09],
  tshirt: (b) => [b.hips - 0.2, b.shoulder + 0.09],
  outer: (b) => [b.hips - 0.2, b.shoulder + 0.09],
  dress: (b) => [b.knee - 0.16, b.shoulder + 0.09],
  onepiece: (b) => [b.hips - 0.2, b.shoulder + 0.09],
  jumpsuit: (b) => [0.02, b.shoulder + 0.09],
  overalls: (b) => [0.02, b.shoulder + 0.09],
  skirt: (b) => [b.knee - 0.16, b.hips + 0.2],
  pants: (b) => [0.02, b.hips + 0.2],
  joggers: (b) => [0.02, b.hips + 0.2],
  bra: (b) => [b.shoulder - 0.3, b.shoulder + 0.06],
  panties: (b) => [b.hips - 0.2, b.hips + 0.16],
  // (Socks and shoes by how high they come: each group the same size, the short ones not lost in a tall frame.)
  socks: (b, { length }) =>
    ["no_show", "ankle", "crew"].includes(length)
      ? [0, 0.3]
      : length === "knee"
        ? [0, b.knee + 0.12]
        : [0, b.hips - 0.04],
  shoes: (b, { cut }) =>
    cut === "knee"
      ? [0, b.knee + 0.1]
      : cut === "mid_calf"
        ? [0, 0.42]
        : ["ankle_boot", "high_top"].includes(cut)
          ? [0, 0.26]
          : [0, 0.18],
};

/** How each kind's tiles are made: value → a canvas `TILE` square. */
const MAKERS = {
  // (Head and shoulders, three-quarters.)
  presets: (value) =>
    tileOf(lookOf({ ...BUILT_IN_PRESETS[Number(value)].look, realWear: SHIRT }), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y - 0.2, high: head.y + 0.24, x: head.x, z: head.z, turn: 0.4 });
    }),
  // (The first preset's face with each style, every style in one frame, turned further for those tied behind.)
  hair: (value) =>
    tileOf(lookOf({ ...first, realHair: value }), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y - 0.3, high: head.y + 0.24, x: head.x, z: head.z, turn: TAILS.has(value) ? 0.95 : 0.55 });
    }),
  // (The bearded preset with each beard, close on the jaw; no stubble, so "None" is a bare chin.)
  beards: (value) =>
    tileOf(lookOf({ ...bearded, realBeard: value === "none" ? undefined : value }, ["stubble"]), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y - 0.2, high: head.y + 0.16, x: head.x, z: head.z, turn: 0.5 });
    }),
  // (The first preset as each race, the whole figure, turned so a tail shows; every race in the same frame, so
  // the heights show.)
  races: (value) => {
    const patch = racePatch(value, first);
    const look = {
      ...first,
      ...patch,
      realShape: { ...first.realShape, ...patch.realShape },
      colours: { ...first.colours, ...patch.colours },
      realHair: "bun",
      realWear: DRESSED,
    };
    return tileOf(lookOf(look), (figure) => {
      const head = HEAD(figure);
      aim({ low: 0, high: 1.85, x: head.x, z: head.z, turn: 0.75, margin: 1.02 });
    });
  },
  // (The first preset with each horns, the hair tied back, from the side a little behind, so a curl shows.)
  horns: (value) =>
    tileOf(lookOf({ ...first, realHair: "bun", realHorns: value }), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y - 0.1, high: head.y + 0.46, x: head.x, z: head.z, turn: 0.9 });
    }),
  // (Close on the mouth, three-quarters.)
  tusks: (value) =>
    tileOf(lookOf({ ...first, realHair: "bun", realTusks: value }), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y - 0.02, high: head.y + 0.15, x: head.x, z: head.z, turn: 0.15 });
    }),
  // (A close view at the brows' height, the hair tied back so it doesn't fall over them.)
  brows: (value) =>
    tileOf(lookOf({ ...first, realHair: "bun", realBrows: Number(value) }), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y + 0.075, high: head.y + 0.195, x: head.x, z: head.z, turn: 0.2, margin: 1 });
    }),
  // (The first preset's face with each preset's makeup, the hair tied back.)
  makeup: (value) => {
    const { makeup, lips } = makeupPreset(value);
    const colours = { ...first.colours, lips };
    if (lips === undefined) delete colours.lips;
    return tileOf(lookOf({ ...first, realHair: "bun", makeup, colours }), (figure) => {
      const head = HEAD(figure);
      aim({ low: head.y + 0.02, high: head.y + 0.2, x: head.x, z: head.z, turn: 0.25 });
    });
  },
  // (Each garment alone, the body hidden, in its family's frame: every garment of a family the same size.)
  clothes: (value) => {
    const [, , slot] = REALISTIC_CLOTHES.find(([name]) => name === value);
    const family = garmentPreset(value)?.family;
    return tileOf(
      lookOf({ realHair: "bun", realWear: { [slot]: { item: value } } }),
      (figure) => {
        const hips = boneAt(figure, "hips");
        const bones = {
          hips: hips.y,
          shoulder: boneAt(figure, "leftUpperArm").y,
          knee: boneAt(figure, "leftLowerLeg").y,
        };
        const [low, high] = (FRAMES[kindOf(value)?.[0]] ?? FRAMES[family] ?? FRAMES.top)(
          bones,
          garmentPreset(value)?.options ?? {},
        );
        // (Shoes and socks: both feet across, a little of each side from the front.)
        const feet = slot === "shoes" || slot === "socks";
        const turn = feet ? 0.5 : 0.35;
        // (The frame's size is its kind's, so a kind's garments are drawn to one scale, but it's centred on the
        // garment itself, and grown to fit one bigger than the frame.)
        const box = new Box3();
        figure.object.traverse(
          (part) => part.isMesh && part.visible && part.name.startsWith("cloth-") && box.expandByObject(part, true),
        );
        const centre = box.getCenter(new Vector3());
        const size = box.getSize(new Vector3());
        const across = Math.abs(size.x * Math.cos(turn)) + Math.abs(size.z * Math.sin(turn));
        const span = Math.max(high - low, size.y, across, feet ? 0.4 : 0);
        aim({
          low: centre.y - span / 2,
          high: centre.y + span / 2,
          x: centre.x,
          z: centre.z,
          turn,
          margin: 1.06,
        });
      },
      true,
    );
  },
  // (A quarter of the fabric's strip enlarged so the weave shows: its colour third, its grey stretched to show the
  // weave, in one cloth colour, lit by its relief third from the upper left; mid grey shows through the holes of
  // lace, fishnet and mesh.)
  fabrics: async (value) => {
    const picture = new Image();
    picture.src = urlOf(`realistic-fabric-${value}.webp`);
    await picture.decode();
    const third = picture.width / 3;
    const side = Math.min(third, picture.height) / 2;
    const pixelsOf = (x) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = TILE;
      const context = canvas.getContext("2d");
      context.drawImage(picture, x + (third - side) / 2, (picture.height - side) / 2, side, side, 0, 0, TILE, TILE);
      return context.getImageData(0, 0, TILE, TILE);
    };
    const colour = pixelsOf(0);
    const relief = pixelsOf(third).data;
    const greys = [];
    for (let at = 0; at < colour.data.length; at += 4) greys.push(colour.data[at + 1]);
    const sorted = [...greys].sort((a, b) => a - b);
    const [dark, light] = [sorted[Math.floor(sorted.length * 0.02)], sorted[Math.floor(sorted.length * 0.98)]];
    const CLOTH = [0x6f, 0x86, 0xb0];
    const sun = [-0.45, 0.5, 0.74];
    for (let at = 0, i = 0; at < colour.data.length; at += 4, i++) {
      const weave = light > dark ? 0.55 + (0.45 * (greys[i] - dark)) / (light - dark) : 1;
      const normal = [0, 1, 2].map((c) => relief[at + c] / 127.5 - 1);
      const lit = Math.max(0.35, normal[0] * sun[0] + normal[1] * sun[1] + normal[2] * sun[2]) * 1.15;
      for (let c = 0; c < 3; c++) colour.data[at + c] = Math.min(255, CLOTH[c] * weave * lit);
    }
    const cloth = document.createElement("canvas");
    cloth.width = cloth.height = TILE;
    cloth.getContext("2d").putImageData(colour, 0, 0);
    const tile = document.createElement("canvas");
    tile.width = tile.height = TILE;
    const back = tile.getContext("2d");
    back.fillStyle = "#808080";
    back.fillRect(0, 0, TILE, TILE);
    back.drawImage(cloth, 0, 0);
    return tile;
  },
};

async function keep(canvas, name, type, quality) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  await fetch(`/dev/out/${name}`, { method: "POST", body: blob });
}

async function main() {
  const kept = [];
  for (const kind of kinds) {
    const list = only ? SHEETS[kind]?.filter((value) => only.includes(value)) : SHEETS[kind];
    if (!list?.length) continue;
    const sheet = document.createElement("canvas");
    sheet.width = SHEET_ACROSS * TILE;
    sheet.height = Math.ceil(list.length / SHEET_ACROSS) * TILE;
    const context = sheet.getContext("2d");
    for (const [at, value] of list.entries()) {
      said.textContent = `Drawing ${kind}: ${value} (${at + 1} of ${list.length})…`;
      context.drawImage(await MAKERS[kind](value), (at % SHEET_ACROSS) * TILE, Math.floor(at / SHEET_ACROSS) * TILE);
    }
    if (!only) await keep(sheet, `realistic-thumbs-${kind}.webp`, "image/webp", 0.9);
    // (The same on grey with each tile's value, to look over.)
    const check = document.createElement("canvas");
    check.width = sheet.width;
    check.height = sheet.height;
    const look = check.getContext("2d");
    look.fillStyle = "#3a3f4b";
    look.fillRect(0, 0, check.width, check.height);
    look.drawImage(sheet, 0, 0);
    look.font = "11px system-ui, sans-serif";
    look.fillStyle = "#e8eaf0";
    list.forEach((value, at) =>
      look.fillText(value, (at % SHEET_ACROSS) * TILE + 3, Math.floor(at / SHEET_ACROSS) * TILE + 12),
    );
    await keep(check, only ? `trial-${kind}.png` : `thumbs-${kind}.png`, "image/png");
    document.body.append(check);
    kept.push(kind);
  }
  said.textContent = `Kept ${kept.map((kind) => `realistic-thumbs-${kind}.webp`).join(", ")} in dev/out/.`;
  window.thumbsDone = kept.join(",");
}

main().catch((error) => {
  said.textContent = `Couldn't draw the sheets: ${error?.stack ?? error}`;
  window.thumbsDone = "failed";
});
