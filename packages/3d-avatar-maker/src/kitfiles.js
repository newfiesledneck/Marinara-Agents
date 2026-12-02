// The kit's files (kit/avatar): the body, its hair, skins, clothes and pictures, served by the Engine as this
// package's assets. Each is fetched once and shared. A `.pack.png` is a packed kit file
// (packed.js), not a picture.
//
// Began as a copy of Wanderworld's src/people.js (the parts the base avatar uses); this package keeps its
// own copy of the kit, so nothing here reads Wanderworld's.
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Group,
  Matrix4,
  NoColorSpace,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Uint16BufferAttribute,
} from "three";
import { arrayOf, fetchKit, pictureTexture } from "./packed.js";

export const PACKAGE_ID = "3d-avatar-maker";

let base = `/api/capability-packages/${PACKAGE_ID}/assets/kit/`;
let version = "";
/** Where the kit is served from: the Engine's asset route for this package, or a folder (the test page's). */
export function setKitBase(url, packageVersion = "") {
  base = url.endsWith("/") ? url : `${url}/`;
  version = packageVersion;
}
const lent = new Map();
/** A kit file another package holds (the clothing pack's garments: packs.js, wardrobe.js), served from `url`. */
export const lendKit = (name, url) => lent.set(name, url);
/** Whether a kit file is another package's (lendKit). */
export const isLent = (name) => lent.has(name);
export const urlOf = (name) =>
  lent.get(name) ?? `${base}avatar/${name}${version ? `?v=${encodeURIComponent(version)}` : ""}`;

const files = new Map();
const textures = new Map();
const loader = new TextureLoader();

/** A kit file (packed, or JSON), fetched once and shared; a failed fetch is tried again next time. */
export const load = (name) => loadUrl(urlOf(name), name);

/** A packed or JSON file at `url` (a kit file, or a pack's bundle: packs.js), fetched once and shared. */
export function loadUrl(url, what = url) {
  if (!files.has(url)) {
    const made = fetchKit(url, what);
    made.catch(() => files.delete(url));
    files.set(url, made);
  }
  return files.get(url);
}

/**
 * A kit picture's pixels, to draw on (a garment's detail picture, realistic-finish.js): an ImageBitmap of the .webp
 * of that name, or null where there's no browser to decode it (the regression test).
 */
export async function bitmapOf(name) {
  if (typeof createImageBitmap !== "function" || typeof fetch !== "function") return null;
  const answer = await fetch(urlOf(`${name}.webp`));
  if (!answer.ok) return null;
  return createImageBitmap(await answer.blob());
}

/**
 * A kit texture, loaded once and shared: the .webp of that name, or the picture of that name in `pictures`
 * (a bundle's, packed.js). `asData`: a picture of numbers (a normal or roughness map), not colours.
 */
export function texture(name, pictures = null, asData = false) {
  if (!textures.has(name)) {
    const packed = pictures?.find((picture) => picture.name === name)?.webp;
    const map = packed ? pictureTexture(packed) : loader.load(urlOf(`${name}.webp`));
    map.flipY = false; // glTF texture coordinates
    // (A normal or roughness map is numbers, not colours.)
    map.colorSpace = asData ? NoColorSpace : SRGBColorSpace;
    map.name = name;
    map.userData.shared = true;
    textures.set(name, map);
  }
  return textures.get(name);
}

const strips = new Map();
/**
 * One of `parts` pictures side by side in the kit's .webp `name` (a fabric's colour, relief and roughness, in one
 * file to spare the package's asset paths), as a texture of its own, loaded once and shared: picture `part` (from
 * 0, left to right). `asData` as for `texture`. Without a browser to take the file apart, a texture with no picture.
 */
export function textureOf(name, part, parts, asData = false) {
  const key = `${name}#${part}`;
  if (!textures.has(key)) {
    const map = new Texture();
    map.flipY = false; // (glTF texture coordinates; an ImageBitmap is never turned over anyway)
    map.colorSpace = asData ? NoColorSpace : SRGBColorSpace;
    map.name = `${name}-${part}`;
    map.userData.shared = true;
    textures.set(key, map);
    // (Its load, settled when the picture is in or has failed: texturesReady waits for it. With nothing to load
    // it, it's settled now: polled, a picture that can't come held every save up to its limit.)
    map.userData.ready = Promise.resolve();
    if (typeof createImageBitmap === "function" && typeof fetch === "function") {
      if (!strips.has(name)) {
        // (Each picture cut from the file as it is: no colour management, alpha not multiplied in.)
        const raw = { premultiplyAlpha: "none", colorSpaceConversion: "none" };
        const made = fetch(urlOf(`${name}.webp`))
          .then((answer) =>
            answer.ok ? answer.blob() : Promise.reject(new Error(`GET ${name}.webp → ${answer.status}`)),
          )
          .then((blob) => createImageBitmap(blob, raw))
          .then(async (whole) => {
            const wide = whole.width / parts;
            const cut = await Promise.all(
              Array.from({ length: parts }, (_, k) => createImageBitmap(whole, k * wide, 0, wide, whole.height, raw)),
            );
            whole.close();
            return cut;
          });
        made.catch(() => strips.delete(name));
        strips.set(name, made);
      }
      map.userData.ready = strips
        .get(name)
        .then((cut) => {
          map.image = cut[part];
          map.needsUpdate = true;
        })
        .catch((error) => console.warn(`3D Avatar Maker: ${error.message}`));
    }
  }
  return textures.get(key);
}

const READY_TRIES = 200; // times a texture's picture is looked for, READY_EVERY ms apart, before a save goes on without it
const READY_EVERY = 50;
/**
 * Resolves when every kit texture asked for so far has its picture, or has failed to (the exporter draws them): a
 * picture cut from a strip (textureOf) when its load settles, any other when it's there; each waited for
 * READY_TRIES × READY_EVERY ms at most.
 */
export function texturesReady() {
  // (A load waited for no longer than the limit; its timer let go once it settles.)
  const capped = (ready) =>
    new Promise((resolve) => {
      const timer = setTimeout(resolve, READY_TRIES * READY_EVERY);
      ready.then(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  return Promise.all(
    [...textures.values()].map((map) =>
      map.userData.ready
        ? capped(map.userData.ready)
        : new Promise((resolve) => {
            const wait = (tries) => {
              if (map.image?.complete !== false && (map.image?.width || tries <= 0)) resolve();
              else setTimeout(() => wait(tries - 1), READY_EVERY);
            };
            wait(READY_TRIES);
          }),
    ),
  );
}

/** A packed array as a typed array of `Type`. */
export const view = arrayOf;
/** Steps a metre of a hood's distances is packed in (scripts/build-3d-avatar-maker-kit.mjs HOOD_STEPS). */
const HOOD_STEPS = 10000;

/** One packed mesh as geometry (positions back from their int16 box, normals from int8, uvs from uint16). */
export function geometryOf(mesh) {
  const quantized = view(Int16Array, mesh.position);
  const position = new Float32Array(quantized.length);
  for (let i = 0; i < quantized.length; i++) {
    const axis = i % 3;
    const min = mesh.box[axis];
    const span = mesh.box[axis + 3] - min;
    position[i] = min + ((quantized[i] + 32768) / 65535) * span;
  }
  const normal = Float32Array.from(view(Int8Array, mesh.normal), (value) => value / 127);
  // (A mesh coloured by material alone has no texture coordinates.)
  const uv = mesh.uv ? Float32Array.from(view(Uint16Array, mesh.uv), (value) => value / 65535) : null;
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  if (uv) geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  // (A second set: a Realistic garment's detail picture's, make_realistic.py detail.py.)
  if (mesh.uv1)
    geometry.setAttribute(
      "uv1",
      new BufferAttribute(
        Float32Array.from(view(Uint16Array, mesh.uv1), (value) => value / 65535),
        2,
      ),
    );
  // (A Realistic garment's moves for each of its fits, `fit<Fit>`: make_realistic.py tight_moves and
  // settled_moves, each scaled by its `scale`.)
  for (const [fit, { moves, scale }] of Object.entries(mesh.fits ?? {}))
    geometry.setAttribute(
      `fit${fit[0].toUpperCase()}${fit.slice(1)}`,
      new BufferAttribute(
        Float32Array.from(view(Int16Array, moves), (value, i) => (value / 32767) * scale[i % 3]),
        3,
      ),
    );
  // (Outerwear's hoods, `hood`: each point's hood (0 none), how far in from its face edge and along it, metres:
  // make_realistic.py with_hoods, packed in HOOD_STEPS a metre.)
  if (mesh.hood)
    geometry.setAttribute(
      "hood",
      new BufferAttribute(
        Float32Array.from(view(Int16Array, mesh.hood), (value, i) => (i % 3 ? value / HOOD_STEPS : value)),
        3,
      ),
    );
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(Uint16Array.from(view(Uint8Array, mesh.joints)), 4));
  // Each vertex's four weights made to add up to one again: rounded to bytes they can be a few 255ths out.
  const weights = Float32Array.from(view(Uint8Array, mesh.weights));
  for (let at = 0; at < weights.length; at += 4) {
    const total = weights[at] + weights[at + 1] + weights[at + 2] + weights[at + 3] || 1;
    for (let c = 0; c < 4; c++) weights[at + c] /= total;
  }
  geometry.setAttribute("skinWeight", new BufferAttribute(weights, 4));
  const Index = mesh.wide ? Uint32Array : Uint16Array;
  // (The kit also holds a low-detail version of each mesh, `far`, for crowds; an avatar maker has no use for it.)
  geometry.setIndex(new BufferAttribute(view(Index, mesh.index), 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** A body's skeleton in bind pose (each joint's world matrix is its inverse bind matrix inverted): { root, bones }. */
export function rigOf(body) {
  const root = new Group();
  const bones = new Map();
  const worlds = body.skeleton.names.map((jointName) => {
    const at = body.joints.indexOf(jointName);
    return new Matrix4().fromArray(body.inverseBind, at * 16).invert();
  });
  body.skeleton.names.forEach((jointName, i) => {
    const bone = new Bone();
    bone.name = jointName;
    const parent = body.skeleton.parents[i];
    const local = parent >= 0 ? worlds[parent].clone().invert().multiply(worlds[i]) : worlds[i].clone();
    local.decompose(bone.position, bone.quaternion, bone.scale);
    bones.set(jointName, bone);
  });
  body.skeleton.names.forEach((jointName, i) => {
    const parent = body.skeleton.parents[i];
    (parent >= 0 ? bones.get(body.skeleton.names[parent]) : root).add(bones.get(jointName));
  });
  root.updateMatrixWorld(true);
  return { root, bones };
}

/** The body's bone for each humanoid bone, named as VRM names them (the Unreal mannequin's names in the kit). */
export const HUMANOID_BONES = {
  hips: "pelvis",
  spine: "spine_01",
  chest: "spine_02",
  upperChest: "spine_03",
  neck: "neck_01",
  head: "Head",
  leftShoulder: "clavicle_l",
  leftUpperArm: "upperarm_l",
  leftLowerArm: "lowerarm_l",
  leftHand: "hand_l",
  rightShoulder: "clavicle_r",
  rightUpperArm: "upperarm_r",
  rightLowerArm: "lowerarm_r",
  rightHand: "hand_r",
  leftUpperLeg: "thigh_l",
  leftLowerLeg: "calf_l",
  leftFoot: "foot_l",
  leftToes: "ball_l",
  rightUpperLeg: "thigh_r",
  rightLowerLeg: "calf_r",
  rightFoot: "foot_r",
  rightToes: "ball_r",
  // (Each eyeball turns on a bone of its own: a body built before them has none.)
  leftEye: "eye_l",
  rightEye: "eye_r",
};
for (const [side, s] of [
  ["left", "l"],
  ["right", "r"],
]) {
  for (const [finger, name] of [
    ["Index", "index"],
    ["Middle", "middle"],
    ["Ring", "ring"],
    ["Little", "pinky"],
  ]) {
    HUMANOID_BONES[`${side}${finger}Proximal`] = `${name}_01_${s}`;
    HUMANOID_BONES[`${side}${finger}Intermediate`] = `${name}_02_${s}`;
    HUMANOID_BONES[`${side}${finger}Distal`] = `${name}_03_${s}`;
  }
  HUMANOID_BONES[`${side}ThumbMetacarpal`] = `thumb_01_${s}`;
  HUMANOID_BONES[`${side}ThumbProximal`] = `thumb_02_${s}`;
  HUMANOID_BONES[`${side}ThumbDistal`] = `thumb_03_${s}`;
}
