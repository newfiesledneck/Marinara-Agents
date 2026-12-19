// How far each of the Realistic body's sliders reaches: measured from the body's own shape keys, written to
// src/realistic-reach.json, which the maker reads (looks.js shapeRange). Run it after the body is rebuilt:
//
//   node packages/3d-avatar-maker/dev/reach.mjs
//
// Many of the face's keys move it only a few millimetres at their far end (the nose's width 2.5 mm), so a slider
// set to its end barely shows and a model asked to copy a portrait can't make a face look like it. Each face
// slider whose far end moves less than REACH_FOR is given a longer track, so it reaches about that far, up to
// MOST_REACH times its key. A slider's value is still how much of its key is used, so a look made before reads the
// same; only the ends go further. Its ethnic features (each a blend towards an average face) and its fantasy
// shapes keep their own ends. A few have their track set by hand (FURTHER): the breasts, to twice their key, for
// larger chests; the eye's tilt and inner corners to one and a half, about 4 mm at the corner (further, the lids
// come away from the eyeball).
//
// For development only; not part of the package.
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(here, "..");
globalThis.fetch = async (url) =>
  new Response(await readFile(join(packageRoot, "kit", String(url).split("/kit/")[1].split("?")[0])));

const kit = await import("../src/kitfiles.js");
const { REALISTIC_SHAPES } = await import("../src/looks.js");
kit.setKitBase("http://kit.test/kit/");

/** Metres a face slider's far end should move the face at least (where its key allows: MOST_REACH). */
export const REACH_FOR = 0.006;
/** The most times its own key a slider's track may run to. */
export const MOST_REACH = 3;
const KEPT_GROUPS = new Set(["Features", "Fantasy"]);
/** Sliders whose track runs further by choice, not because their key is weak: the bust, for larger chests. */
const FURTHER = { breasts: 2, eye_tilt: 1.5, inner_corners: 1.5, head_size: 2 };
/** Sliders the maker makes itself, not in the body's file: how far a key's full weight moves the body, metres. */
const MADE = { head_size: 0.05 }; // (realistic.js addHeadSize: a fifth of the crown's 0.25 m from the Head joint)

const file = await kit.load("realistic-body.pack.png");
/** The furthest any point moves at a key's full weight, metres. */
function furthest(key) {
  let most = 0;
  for (const mesh of file.meshes) {
    const packed = mesh.morphs?.[key];
    if (!packed) continue;
    const q = packed.q ?? 32767;
    const delta = kit.view(Int16Array, packed.delta);
    for (let i = 0; i < delta.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map((c) => (delta[i + c] / q) * packed.d[c]);
      most = Math.max(most, Math.hypot(x, y, z));
    }
  }
  return most;
}

const out = {};
for (const [key, , tab, , , , group] of REALISTIC_SHAPES) {
  const most = MADE[key] ?? furthest(key);
  const longer = tab === "face" && !KEPT_GROUPS.has(group) && most > 0 && most < REACH_FOR;
  // (In halves, so the track's ends are plain numbers.)
  const reach = FURTHER[key] ?? (longer ? Math.min(MOST_REACH, Math.ceil((REACH_FOR / most) * 2) / 2) : 1);
  out[key] = { reach, mm: Math.round(most * reach * 10000) / 10 };
}
const path = join(packageRoot, "src", "realistic-reach.json");
await writeFile(path, `${JSON.stringify(out, null, 2)}\n`);
const longer = Object.entries(out).filter(([, { reach }]) => reach > 1);
console.log(
  `wrote ${path}: ${longer.length} sliders reach further (${longer.map(([k, v]) => `${k} ×${v.reach}`).join(", ")})`,
);
