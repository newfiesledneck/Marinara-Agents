#!/usr/bin/env node
// 3D Avatar Maker's kit packer: packs the Realistic body (packages/3d-avatar-maker/assets/models/realistic-*, as
// Blender exports them from assets/scripts/make_realistic.py, and assets/textures/realistic) into
// packages/3d-avatar-maker/kit/avatar, as the maker loads them. It reads and writes only under
// packages/3d-avatar-maker.
//
//   node scripts/build-3d-avatar-maker-kit.mjs
//
// ffmpeg must be on PATH, or set FFMPEG. (It began as a copy of Wanderworld's people packer; the MakeHuman
// bodies' packing, retired in 0.1.38, is in the git history, up to commit bfae62064.)
//
// Each part keeps its own joints' inverse bind matrices, and every part binds to one shared skeleton.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { MESH_KINDS, writePacked } from "./3d-avatar-maker-packed.mjs";
// (The eye pictures' order is the maker's: realistic-eyes.webp is made in it.)
import { EYE_PICTURES } from "../packages/3d-avatar-maker/src/looks.js";
import { GARMENT_FILE, MAKER_FILES } from "../packages/3d-avatar-maker/src/wardrobe.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
await MeshoptSimplifier.ready;
/**
 * A distant version of a mesh: about `share` of its triangles, chosen by meshoptimizer's simplifier
 * from the same vertices (`positions`: x, y, z each), so nothing else about the model changes; null when
 * it wouldn't save a tenth. `Type` is the full index's array type, which it's given back in.
 */
function distantIndex(index, positions, share, Type = Uint32Array) {
  if (!(share < 0.9) || index.length < 300) return null;
  const target = Math.max(3, Math.floor((index.length * share) / 3) * 3);
  const simplify = (flags) =>
    MeshoptSimplifier.simplify(Uint32Array.from(index), Float32Array.from(positions), 3, target, 1, flags)[0];
  // (A model shaded flat, or cut into many texture islands, is all seams, which the simplifier keeps;
  // past them it can still go, as only far-off copies are drawn this way.)
  let far = simplify([]);
  if (far.length > target * 1.5) far = simplify(["Permissive"]);
  return far.length && far.length < index.length * 0.9 ? Type.from(far) : null;
}
const KIT = join(ROOT, "packages/3d-avatar-maker/kit");
// The clothing pack's garments (src/wardrobe.js): every garment file but the maker's own few goes there, not into
// the kit; scripts/build-3d-avatar-maker-clothes-pack.mjs packs it.
const CLOTHES_PACK_GARMENTS = join(ROOT, "packages/3d-avatar-maker-wardrobe-clothes/garments");
/** Where kit file `name` goes: the kit (`out`), or the clothing pack's garments; it's taken out of the other. */
function placeOf(name, out) {
  const pack = GARMENT_FILE.test(name) && !MAKER_FILES.has(name);
  mkdirSync(CLOTHES_PACK_GARMENTS, { recursive: true });
  rmSync(join(pack ? out : CLOTHES_PACK_GARMENTS, name), { force: true });
  return join(pack ? CLOTHES_PACK_GARMENTS : out, name);
}
const FFMPEG = process.env.FFMPEG || "ffmpeg";

// ── A small glTF reader: accessors, skins and images, nothing else ──

export function readGltf(path) {
  let json;
  let buffers;
  if (path.toLowerCase().endsWith(".glb")) {
    // A binary glTF: its JSON, then its one buffer, its images inside that (each read out by `imageOf`).
    const file = readFileSync(path);
    const jsonLength = file.readUInt32LE(12);
    json = JSON.parse(file.subarray(20, 20 + jsonLength).toString("utf8"));
    buffers = [file.subarray(20 + jsonLength + 8)];
  } else {
    json = JSON.parse(readFileSync(path, "utf8"));
    // (A buffer is a file beside it, or the data itself, written into the .gltf as base64.)
    buffers = json.buffers.map((buffer) =>
      buffer.uri.startsWith("data:")
        ? Buffer.from(buffer.uri.slice(buffer.uri.indexOf(",") + 1), "base64")
        : readFileSync(join(dirname(path), decodeURIComponent(buffer.uri))),
    );
  }
  const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const TYPES = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array,
  };
  function accessor(index) {
    const info = json.accessors[index];
    const view = json.bufferViews[info.bufferView ?? info.sparse?.values.bufferView];
    const Type = TYPES[info.componentType];
    const size = COMPONENTS[info.type];
    const buffer = buffers[view.buffer];
    const start = buffer.byteOffset + (view.byteOffset ?? 0) + (info.byteOffset ?? 0);
    const stride = view.byteStride ?? size * Type.BYTES_PER_ELEMENT;
    const out = new Float64Array(info.count * size);
    const data = new DataView(buffer.buffer);
    const read = {
      5120: (o) => data.getInt8(o),
      5121: (o) => data.getUint8(o),
      5122: (o) => data.getInt16(o, true),
      5123: (o) => data.getUint16(o, true),
      5125: (o) => data.getUint32(o, true),
      5126: (o) => data.getFloat32(o, true),
    }[info.componentType];
    const scale = info.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[info.componentType] : 1;
    // (A sparse accessor, as a shape key comes, may have no buffer view: all zero, then its few values.)
    if (info.bufferView !== undefined) {
      for (let i = 0; i < info.count; i++) {
        for (let c = 0; c < size; c++)
          out[i * size + c] = read(start + i * stride + c * Type.BYTES_PER_ELEMENT) / scale;
      }
    }
    if (info.sparse) {
      const { count, indices, values } = info.sparse;
      const at = (part) =>
        buffer.byteOffset + (json.bufferViews[part.bufferView].byteOffset ?? 0) + (part.byteOffset ?? 0);
      const readIndex = {
        5121: (o) => data.getUint8(o),
        5123: (o) => data.getUint16(o, true),
        5125: (o) => data.getUint32(o, true),
      }[indices.componentType];
      const indexSize = { 5121: 1, 5123: 2, 5125: 4 }[indices.componentType];
      for (let i = 0; i < count; i++) {
        const v = readIndex(at(indices) + i * indexSize);
        for (let c = 0; c < size; c++)
          out[v * size + c] = read(at(values) + (i * size + c) * Type.BYTES_PER_ELEMENT) / scale;
      }
    }
    return { values: out, size, count: info.count };
  }
  const textureOf = (materialIndex) => {
    const material = json.materials?.[materialIndex];
    const texture = material?.pbrMetallicRoughness?.baseColorTexture;
    if (!texture) return null;
    const source = json.textures[texture.index].source;
    return json.images[source].uri ?? `image:${source}`;
  };
  /** The bytes of a .glb's own image (named "image:<n>" by `textureOf`). */
  const imageOf = (name) => {
    const view = json.bufferViews[json.images[Number(name.slice("image:".length))].bufferView];
    return buffers[0].subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  };
  return { json, accessor, textureOf, imageOf };
}

/** Every skinned mesh primitive in a file: geometry, its material's texture, and its skin's joints. */
export function skinnedPrimitives(gltf) {
  const out = [];
  gltf.json.nodes.forEach((node) => {
    if (node.mesh === undefined || node.skin === undefined) return;
    const skin = gltf.json.skins[node.skin];
    const jointNames = skin.joints.map((j) => gltf.json.nodes[j].name);
    const ibm = gltf.accessor(skin.inverseBindMatrices).values;
    const mesh = gltf.json.meshes[node.mesh];
    for (const primitive of mesh.primitives) {
      out.push({
        name: mesh.name,
        nodeName: node.name,
        extras: { ...mesh.extras, ...node.extras },
        // (Shape keys: Blender's exporter names them in the mesh's extras. A mesh's default weights are
        // left unread: the mesh is packed at rest, and the look drives every key.)
        targets: primitive.targets?.map((target) => ({
          position: gltf.accessor(target.POSITION),
          normal: target.NORMAL === undefined ? null : gltf.accessor(target.NORMAL),
        })),
        keyNames: mesh.extras?.targetNames ?? [],
        texture: gltf.textureOf(primitive.material),
        material: gltf.json.materials?.[primitive.material] ?? null,
        position: gltf.accessor(primitive.attributes.POSITION),
        normal: gltf.accessor(primitive.attributes.NORMAL),
        // (A mesh coloured by its material alone may have no texture coordinates: all zero, then.)
        uv:
          primitive.attributes.TEXCOORD_0 === undefined
            ? { values: new Float64Array(gltf.json.accessors[primitive.attributes.POSITION].count * 2) }
            : gltf.accessor(primitive.attributes.TEXCOORD_0),
        uv1: primitive.attributes.TEXCOORD_1 === undefined ? null : gltf.accessor(primitive.attributes.TEXCOORD_1),
        // (A garment's moves for each of its fits, make_realistic.py tight_moves and settled_moves: Blender's
        // axes, as its exporter writes a mesh's own attributes.)
        fits: Object.fromEntries(
          FITS.filter((fit) => primitive.attributes[`_FIT_${fit.toUpperCase()}`] !== undefined).map((fit) => [
            fit,
            gltf.accessor(primitive.attributes[`_FIT_${fit.toUpperCase()}`]),
          ]),
        ),
        // (Outerwear's hoods, make_realistic.py with_hoods: each point's hood, how far in from its face edge and along
        // it.)
        hood: primitive.attributes._HOOD === undefined ? null : gltf.accessor(primitive.attributes._HOOD),
        joints: gltf.accessor(primitive.attributes.JOINTS_0),
        weights: gltf.accessor(primitive.attributes.WEIGHTS_0),
        index: gltf.accessor(primitive.indices),
        jointNames,
        ibm,
      });
    }
  });
  return out;
}

// ── Packing: quantized arrays as base64 ──

const b64 = (typed) => Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString("base64");
// A shape key's moves in fewer steps than int16 holds (packMesh), which packs smaller and is still far
// finer than can be seen (src/avatar.js morphsOf reads `q`). (Its normals keep int8's: fewer turned the
// shading by a degree or two in places.)
const MORPH_STEPS = 511;
/** A garment's fits besides as made (make_realistic.py `_FIT_<FIT>`; src/looks.js REALISTIC_FITS). */
const FITS = ["tight", "relaxed", "baggy"];
/** Steps a metre of a hood's distances is packed in (src/kitfiles.js geometryOf reads them back). */
const HOOD_STEPS = 10000;

/** One mesh, quantized: positions int16 within its box, normals int8, uvs uint16 (0…1, wrapped), joint
 *  indices uint8 into the part's joint list, weights uint8. `keep(triangle)` can drop triangles. With
 *  `share`, a distant version too (`far`, distantIndex). A merged outfit piece (mergePrimitives) also
 *  says each vertex's colour part (`partOf`, uint8 into its `parts`). A shape key keeps the vertices it
 *  moves more than `still` metres. */
function packMesh(primitive, texture, jointIndex, keep = () => true, share = 1, still = 1e-5) {
  const triangles = [];
  for (let i = 0; i < primitive.index.count; i += 3) {
    const tri = [primitive.index.values[i], primitive.index.values[i + 1], primitive.index.values[i + 2]];
    if (keep(tri)) triangles.push(tri);
  }
  // Only the vertices the kept triangles use, renumbered.
  const remap = new Map();
  for (const tri of triangles) for (const v of tri) if (!remap.has(v)) remap.set(v, remap.size);
  const count = remap.size;
  const p = primitive.position.values;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const v of remap.keys()) {
    for (let c = 0; c < 3; c++) {
      min[c] = Math.min(min[c], p[v * 3 + c]);
      max[c] = Math.max(max[c], p[v * 3 + c]);
    }
  }
  const position = new Int16Array(count * 3);
  const normal = new Int8Array(count * 3);
  const uv = new Uint16Array(count * 2);
  const uv1 = primitive.uv1 ? new Uint16Array(count * 2) : null;
  const joints = new Uint8Array(count * 4);
  const weights = new Uint8Array(count * 4);
  for (const [v, n] of remap) {
    for (let c = 0; c < 3; c++) {
      const span = max[c] - min[c] || 1;
      position[n * 3 + c] = Math.round(((p[v * 3 + c] - min[c]) / span) * 65535 - 32768);
      normal[n * 3 + c] = Math.round(primitive.normal.values[v * 3 + c] * 127);
    }
    for (let c = 0; c < 2; c++) {
      const value = primitive.uv.values[v * 2 + c];
      uv[n * 2 + c] = Math.round((value - Math.floor(value === 1 ? 0 : value)) * 65535);
      // (A second set, a garment's detail picture's, laid out in the unit square: kept as it is.)
      if (uv1) uv1[n * 2 + c] = Math.round(Math.min(1, Math.max(0, primitive.uv1.values[v * 2 + c])) * 65535);
    }
    let total = 0;
    for (let c = 0; c < 4; c++) total += primitive.weights.values[v * 4 + c];
    for (let c = 0; c < 4; c++) {
      joints[n * 4 + c] = jointIndex(primitive.jointNames[primitive.joints.values[v * 4 + c]]);
      weights[n * 4 + c] = Math.round((primitive.weights.values[v * 4 + c] / (total || 1)) * 255);
    }
  }
  const partOf = primitive.partOf ? new Uint8Array(count) : null;
  if (partOf) for (const [v, n] of remap) partOf[n] = primitive.partOf[v];
  // (A garment's hoods, make_realistic.py with_hoods: each point's hood (0 none), and how far in from the hood's face
  // edge and along it, int16 in tenths of a millimetre.)
  const hood = primitive.hood ? new Int16Array(count * 3) : null;
  if (hood)
    for (const [v, n] of remap)
      for (let c = 0; c < 3; c++) {
        const value = primitive.hood.values[v * 3 + c];
        hood[n * 3 + c] = Math.max(-32767, Math.min(32767, Math.round(c ? value * HOOD_STEPS : value)));
      }
  // (A garment's moves for each of its fits, in glTF's axes (x, up, forward from Blender's x, back, up), int16
  // in steps of its largest each way, `scale`.)
  const fits = {};
  for (const [fit, accessor] of Object.entries(primitive.fits ?? {})) {
    const scale = [0, 0, 0];
    const moveOf = (v) => {
      const [x, y, z] = [0, 1, 2].map((c) => accessor.values[v * 3 + c]);
      return [x, z, -y];
    };
    for (const v of remap.keys()) moveOf(v).forEach((value, c) => (scale[c] = Math.max(scale[c], Math.abs(value))));
    const moves = new Int16Array(count * 3);
    for (const [v, n] of remap)
      moveOf(v).forEach((value, c) => (moves[n * 3 + c] = Math.round((value / (scale[c] || 1)) * 32767)));
    fits[fit] = { moves: b64(moves), scale: scale.map((value) => Number(value.toPrecision(6))) };
  }

  const index = count > 65535 ? new Uint32Array(triangles.length * 3) : new Uint16Array(triangles.length * 3);
  triangles.forEach((tri, i) => tri.forEach((v, c) => (index[i * 3 + c] = remap.get(v))));
  const places = new Float32Array(count * 3);
  for (const [v, n] of remap) for (let c = 0; c < 3; c++) places[n * 3 + c] = p[v * 3 + c];
  const far = distantIndex(index, places, share, index.constructor);
  // Shape keys (glTF morph targets), each only where it moves anything: the vertices (uint16 or uint32),
  // their moves (int16 in ±MORPH_STEPS steps of `d`, a scale per axis, saying its steps in `q`: within
  // 0.06 mm for a key moving 6 cm) and normals' changes (int8 within ±`n`).
  const morphs = {};
  (primitive.targets ?? []).forEach((target, k) => {
    const moved = [];
    for (const [v, n] of remap) {
      let size = 0;
      for (let c = 0; c < 3; c++) size = Math.max(size, Math.abs(target.position.values[v * 3 + c]));
      if (size > still) moved.push([v, n]);
    }
    if (!moved.length) return;
    const d = [0, 0, 0];
    const ns = [0, 0, 0];
    for (const [v] of moved)
      for (let c = 0; c < 3; c++) {
        d[c] = Math.max(d[c], Math.abs(target.position.values[v * 3 + c]));
        ns[c] = Math.max(ns[c], Math.abs(target.normal?.values[v * 3 + c] ?? 0));
      }
    const ids = count > 65535 ? new Uint32Array(moved.length) : new Uint16Array(moved.length);
    const delta = new Int16Array(moved.length * 3);
    const normalDelta = new Int8Array(moved.length * 3);
    moved.forEach(([v, n], i) => {
      ids[i] = n;
      for (let c = 0; c < 3; c++) {
        delta[i * 3 + c] = Math.round((target.position.values[v * 3 + c] / (d[c] || 1)) * MORPH_STEPS);
        normalDelta[i * 3 + c] = Math.round(((target.normal?.values[v * 3 + c] ?? 0) / (ns[c] || 1)) * 127);
      }
    });
    morphs[primitive.keyNames[k]] = {
      ids: b64(ids),
      d: d.map((value) => Number(value.toPrecision(6))),
      delta: b64(delta),
      n: ns.map((value) => Number(value.toPrecision(6))),
      normal: b64(normalDelta),
      q: MORPH_STEPS,
    };
  });
  return {
    ...(Object.keys(morphs).length ? { morphs } : {}),
    texture,
    count,
    box: [...min, ...max].map((value) => Math.round(value * 1e5) / 1e5),
    position: b64(position),
    normal: b64(normal),
    uv: b64(uv),
    ...(uv1 ? { uv1: b64(uv1) } : {}),
    joints: b64(joints),
    weights: b64(weights),
    index: b64(index),
    ...(far ? { far: b64(far) } : {}),
    ...(partOf ? { partOf: b64(partOf) } : {}),
    ...(hood ? { hood: b64(hood) } : {}),
    ...(Object.keys(fits).length ? { fits } : {}),
    wide: index instanceof Uint32Array,
  };
}

/**
 * A part file: its joints (names and inverse bind matrices) and meshes; a body also carries the skeleton.
 * `distant`: the share of its triangles each mesh keeps in its distant version (packMesh).
 */
export function packPart(primitives, { texture, keep, skeleton, distant = 1, still } = {}) {
  const names = [];
  const ibms = [];
  const jointIndex = (name) => names.indexOf(name);
  for (const primitive of primitives) {
    primitive.jointNames.forEach((name, i) => {
      if (names.includes(name)) return;
      names.push(name);
      if (!primitive.ibm) return;
      ibms.push(...Array.from(primitive.ibm.slice(i * 16, i * 16 + 16)).map((value) => Math.round(value * 1e6) / 1e6));
    });
  }
  const meshes = primitives.map((primitive) =>
    packMesh(primitive, texture(primitive), jointIndex, keep?.(primitive), distant, still),
  );
  // (A mesh hung on a bone rather than skinned has no inverse bind matrices of its own: the game binds it
  // with the body's, avatar.js.)
  const bound = primitives.every((primitive) => primitive.ibm);
  return { joints: names, inverseBind: bound ? ibms : null, meshes, ...(skeleton ? { skeleton } : {}) };
}

/** The skeleton from an outfit file: each joint's name and parent (by index), in bind pose. */
function skeletonOf(gltf) {
  const skin = gltf.json.skins[0];
  const names = skin.joints.map((j) => gltf.json.nodes[j].name);
  const parents = names.map(() => -1);
  skin.joints.forEach((j, i) => {
    for (const child of gltf.json.nodes[j].children ?? []) {
      const at = skin.joints.indexOf(child);
      if (at >= 0) parents[at] = i;
    }
  });
  return { names, parents };
}

/**
 * Shape keys' normal changes put right (in place): some turn a normal the other way round (a change of
 * nearly twice its length), which flips the shading wherever that key is used. Each key's normal is made
 * to face the same side as the normal at rest, at unit length, and its change is the difference.
 */
function keyNormals(primitive) {
  const normal = primitive.normal.values;
  for (const target of primitive.targets ?? []) {
    if (!target.normal) continue;
    const d = target.normal.values;
    for (let v = 0; v < primitive.position.count; v++) {
      const at = v * 3;
      let [x, y, z] = [normal[at] + d[at], normal[at + 1] + d[at + 1], normal[at + 2] + d[at + 2]];
      if (x * normal[at] + y * normal[at + 1] + z * normal[at + 2] < 0) [x, y, z] = [-x, -y, -z];
      const length = Math.hypot(x, y, z);
      if (length < 1e-6) [x, y, z] = [normal[at], normal[at + 1], normal[at + 2]];
      else [x, y, z] = [x / length, y / length, z / length];
      [d[at], d[at + 1], d[at + 2]] = [x - normal[at], y - normal[at + 1], z - normal[at + 2]];
    }
  }
}

/** A finger's joints: the hand's shape keys move these with the skin (jointMoves). */
const FINGER_JOINT = /^(?:thumb|index|middle|ring|pinky)_0[123]_[lr]$/u;
/** An eye's joint, at its eyeball's centre: the face's keys move it with the eyeball (jointMoves). */
const EYE_JOINT = /^eye_[lr]$/u;
/**
 * How far each finger joint moves under each shape key: { key: { joint: [x, y, z] } }, in metres. A key
 * that makes a hand bigger (a dwarf's) or moves it (broad shoulders, old age) leaves the game's joints where
 * the rest pose has them, and a finger turning about a pivot centimetres from its knuckle swings through the
 * hand. So each joint's move is recorded: the mean of the key's moves over the skin that bends there (the
 * body's vertices weighted to both the joint's bone and its parent), for the game to move the joint by
 * (src/avatar.js). An eye's joint is moved the same way, by the mean of its eyeball's moves (the vertices on
 * its bone alone), so a key that moves or widens the eyes leaves each turning about its own centre. Moves
 * under a fifth of a millimetre are left out.
 */
function jointMoves(primitives, skeleton) {
  const moves = {};
  skeleton.names.forEach((joint, at) => {
    const parent = skeleton.names[skeleton.parents[at]];
    const eye = EYE_JOINT.test(joint);
    if (!(FINGER_JOINT.test(joint) || eye) || !parent) return;
    for (const primitive of primitives) {
      const [own, above] = [primitive.jointNames.indexOf(joint), primitive.jointNames.indexOf(parent)];
      if (own < 0 || above < 0 || !primitive.targets) continue;
      const bent = [];
      for (let v = 0; v < primitive.position.count; v++) {
        let [onOwn, onAbove] = [0, 0];
        for (let c = 0; c < 4; c++) {
          const weight = primitive.weights.values[v * 4 + c];
          if (primitive.joints.values[v * 4 + c] === own) onOwn += weight;
          if (primitive.joints.values[v * 4 + c] === above) onAbove += weight;
        }
        if (eye ? onOwn > 0.99 : onOwn > 0.15 && onAbove > 0.15) bent.push(v);
      }
      if (!bent.length) continue;
      primitive.keyNames.forEach((key, k) => {
        const mean = [0, 0, 0];
        for (const v of bent)
          for (let c = 0; c < 3; c++) mean[c] += primitive.targets[k].position.values[v * 3 + c] / bent.length;
        if (Math.hypot(...mean) < 0.0002) return;
        (moves[key] ??= {})[joint] = mean.map((value) => Math.round(value * 1e5) / 1e5);
      });
      break; // (the skin: the first mesh that bends there)
    }
  });
  return moves;
}

/** A part: packPart, each mesh saying its material (`part`), colour (linear) and how its alpha is used. */
function part(primitives, texture, extra = {}) {
  const packed = packPart(primitives, { texture, ...extra });
  packed.meshes.forEach((mesh, i) => {
    const material = primitives[i].material;
    mesh.part = material?.name ?? "part";
    mesh.colour = (material?.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1])
      .slice(0, 3)
      .map((value) => Math.round(value * 1e4) / 1e4);
    if (material?.alphaMode && material.alphaMode !== "OPAQUE") mesh.alpha = material.alphaMode;
  });
  return packed;
}

/**
 * The Realistic body (assets/scripts/make_realistic.py, from the Vitruvian character, CC0), the maker's one body,
 * packed with `node scripts/build-3d-avatar-maker-kit.mjs` (the MakeHuman bodies it began with were retired in
 * 0.1.38: the git history has their packing, up to commit bfae62064).
 * - kit/avatar/realistic-body.pack.png: its skeleton and parts (each mesh saying its material as `part`, the
 *   brows as a `piece`), the face's moves and the shape sliders as keys, `sliders` ([key, least, most]) and
 *   `jointMoves` (how each slider moves every joint, from realistic-body.json: the character's own joints
 *   follow its shape).
 * - kit/avatar/realistic-hair-<style>.pack.png: a strand hair style each, as ribbons and a scalp cap; the
 *   same for its brows, beards and clothes (realistic-cloth-<name>: each garment's cloth and trim).
 * - kit/avatar/realistic-*.webp: its pictures, as the script wrote them; and realistic-eyes.webp, the eye
 *   pictures' irises and the model's own in grey, put together here.
 */
function realistic(dir, out) {
  if (!existsSync(join(dir, "realistic-body.glb"))) return;
  const source =
    "Vitruvian for CharMorph by Sean Buckley, on Antonia Polygon by Olaf Delgado-Friedrichs (CC0), adapted in Blender by ThatOneCan (packages/3d-avatar-maker/assets/scripts/make_realistic.py)";
  const gltf = readGltf(join(dir, "realistic-body.glb"));
  const primitives = skinnedPrimitives(gltf);
  primitives.forEach(keyNormals);
  const body = part(primitives, () => null, { skeleton: skeletonOf(gltf) });
  body.meshes.forEach((mesh, i) => {
    if (/lashes/u.test(primitives[i].nodeName ?? "")) mesh.piece = "lashes";
  });
  let top = 0;
  for (const primitive of primitives)
    for (let i = 1; i < primitive.position.values.length; i += 3) top = Math.max(top, primitive.position.values[i]);
  const beside = JSON.parse(readFileSync(join(dir, "realistic-body.json"), "utf8"));
  const keys = [...new Set(primitives.flatMap((primitive) => primitive.keyNames))];
  writePacked(
    join(out, "realistic-body.pack.png"),
    {
      source,
      height: Math.round(top * 100) / 100,
      keys,
      sliders: beside.sliders,
      jointMoves: beside.jointMoves,
      // (The base shape's landmarks, which the maker cuts garments by: make_realistic.py write_landmarks.)
      ...(existsSync(join(dir, "realistic-landmarks.json"))
        ? { landmarks: JSON.parse(readFileSync(join(dir, "realistic-landmarks.json"), "utf8")) }
        : {}),
      ...body,
    },
    MESH_KINDS,
  );
  const styles = [];
  for (const name of readdirSync(dir).filter((file) =>
    /^realistic-(?:hair-[a-z0-9_]+|beard-[a-z0-9_]+|cloth-[a-z0-9_-]+|brows-\d\d|parts)\.glb$/u.test(file),
  )) {
    const hair = readGltf(join(dir, name));
    const primitives = skinnedPrimitives(hair);
    const packed = part(primitives, () => null);
    // (The fantasy parts, make_realistic.py make_parts: horns, tusks and a tail, ThatOneCan's own. Each mesh is a
    // piece of its own, saying where it's rooted on the skin and, for the tail, the line its bones lie along.)
    const parts = name === "realistic-parts.glb";
    if (parts)
      packed.meshes.forEach((mesh, i) => {
        const { roots, centreline } = primitives[i].extras;
        Object.assign(mesh, { piece: primitives[i].nodeName, roots, ...(centreline ? { centreline } : {}) });
      });
    writePacked(
      placeOf(name.replace(/.glb$/u, ".pack.png"), out),
      {
        source: parts
          ? "Made in Blender by ThatOneCan (CC0) for the Vitruvian body (packages/3d-avatar-maker/assets/scripts/make_realistic.py)"
          : source,
        ...packed,
      },
      MESH_KINDS,
    );
    styles.push(name.slice("realistic-".length, -4));
  }
  const pictures = join(ROOT, "packages/3d-avatar-maker/assets/textures/realistic");
  const copied = existsSync(pictures)
    ? readdirSync(pictures).filter(
        (file) => /^realistic-[a-z0-9_-]+\.webp$/u.test(file) && !file.startsWith("realistic-iris"),
      )
    : [];
  for (const name of copied) writeFileSync(placeOf(name, out), readFileSync(join(pictures, name)));
  // The irises: realistic-eyes.webp, 5 × 5 tiles of 256 pixels. The 24 eye pictures' irises in the order of
  // looks.js EYE_PICTURES (each MakeHuman eye picture has its iris close up in its top left quarter, the
  // iris's edge just inside the quarter's), then the model's own iris in grey, for a colour of one's own.
  const eyeFiles = [
    ...EYE_PICTURES.map(([eye]) =>
      join(ROOT, "packages/3d-avatar-maker/assets/textures/avatar", `avatar-eyes-${eye}.webp`),
    ),
    join(pictures, "realistic-iris-grey.webp"),
  ];
  const across = 5;
  if (eyeFiles.length === across * across && eyeFiles.every((file) => existsSync(file))) {
    const last = eyeFiles.length - 1;
    const tiles = eyeFiles.map((_, i) => `[${i}]${i === last ? "" : "crop=iw/2:ih/2:0:0,"}scale=256:256[t${i}]`);
    const layout = eyeFiles.map((_, i) => `${(i % across) * 256}_${Math.floor(i / across) * 256}`);
    execFileSync(FFMPEG, [
      ...["-v", "error", "-y"],
      ...eyeFiles.flatMap((file) => ["-i", file]),
      "-filter_complex",
      `${tiles.join(";")};${eyeFiles.map((_, i) => `[t${i}]`).join("")}xstack=inputs=${eyeFiles.length}:layout=${layout.join("|")}`,
      ...["-frames:v", "1", "-quality", "90", join(out, "realistic-eyes.webp")],
    ]);
    copied.push("realistic-eyes.webp");
  }
  console.log(`wrote the Realistic body: ${keys.length} keys; ${styles.join(", ")}; ${copied.length} pictures`);
}

/** Packs the Realistic body into kit/avatar (`node scripts/build-3d-avatar-maker-kit.mjs`). */
function main() {
  const out = join(KIT, "avatar");
  mkdirSync(out, { recursive: true });
  realistic(join(ROOT, "packages/3d-avatar-maker/assets/models"), out);
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) main();
