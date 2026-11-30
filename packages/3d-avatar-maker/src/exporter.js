// Saving an avatar as a file, and reading one back.
//
// A plain .glb (binary glTF) with everything inside it: the skeleton under its own bone names (the Unreal
// mannequin's, which the Engine's 3D Avatars agent recognises), each mesh with only the vertices it draws,
// standard materials, and the pictures. The look the avatar was made from is stored in the file too
// (`extras.avatarMaker`), so the maker can open the file again and carry on editing.
//
// three's GLTFExporter does the writing. Before it runs, each mesh is given a slimmed copy of its geometry
// and standard materials; afterwards the figure is put back as it was.
//
// A .vrm (VRM 1.0) is the same file with three changes: the figure rests in a T-pose, as VRM asks, with that
// pose made the meshes' own (their points moved there and the bones bound there, so a tool that reads the
// bind pose sees a T-pose too); a `VRMC_vrm` block names the humanoid bones and holds the author's terms;
// and the hair's locks and a tail, when worn, swing on spring bones (`VRMC_springBone`, springs.js). A part with
// its Look on (look.js) is drawn in toon shading, which a VRM saves with its material (`VRMC_materials_mtoon`);
// a GLB has no place for it and is saved with the part's realistic material.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  FrontSide,
  Matrix4,
  MeshStandardMaterial,
  SRGBColorSpace,
  Uint16BufferAttribute,
  Uint32BufferAttribute,
  Vector3,
} from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { FACE_MOVES } from "./face.js";
import { restPose, tPose } from "./figure.js";
import { HUMANOID_BONES, texturesReady } from "./kitfiles.js";
import { accessoryCredits } from "./packs.js";

export const FILE_FORMAT = 1;
export const GENERATOR = "3D Avatar Maker (Marinara Engine)";
/** What travels with every exported file: everything in it is CC0, so it asks nothing of whoever gets it. */
export const LICENCE_NOTE =
  "Body, hair and skin: Vitruvian for CharMorph by Sean Buckley, on Antonia Polygon by Olaf Delgado-Friedrichs (CC0 1.0), adapted in Blender by ThatOneCan (CC0 1.0). Clothes, horns, tusks and tail made in Blender by ThatOneCan (CC0 1.0), the clothes' fabrics from Poly Haven, ambientCG, 3dtextures.me, TextureCan and cgbookcase (CC0 1.0). Eye pictures: MakeHuman (CC0 1.0). No credit required.";
/** The file's licence note for a look: LICENCE_NOTE, and the credits its accessories from the packs ask for. */
export function licenceNote(look) {
  const credits = accessoryCredits(look);
  return credits.length
    ? `${LICENCE_NOTE.replace(" No credit required.", "")} Accessories (credit required): ${credits.join("; ")}`
    : LICENCE_NOTE;
}

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

/** A .glb's two parts: { json (parsed), bin (Uint8Array, or null) }. Throws on anything that isn't a GLB 2.0. */
export function readGlb(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < 20 || data.getUint32(0, true) !== GLB_MAGIC || data.getUint32(4, true) !== 2)
    throw new Error("This isn't a .glb file.");
  let json = null;
  let bin = null;
  for (let at = 12; at + 8 <= bytes.byteLength;) {
    const length = data.getUint32(at, true);
    const type = data.getUint32(at + 4, true);
    const chunk = bytes.subarray(at + 8, at + 8 + length);
    if (type === CHUNK_JSON && !json) json = JSON.parse(new TextDecoder().decode(chunk));
    else if (type === CHUNK_BIN && !bin) bin = chunk;
    at += 8 + length;
  }
  if (!json) throw new Error("This .glb file has no description in it.");
  return { json, bin };
}

/** A .glb from its two parts (each padded to four bytes, as the format asks). */
export function writeGlb(json, bin = null) {
  const pad = (bytes, fill) => {
    const padded = new Uint8Array(Math.ceil(bytes.byteLength / 4) * 4).fill(fill);
    padded.set(bytes);
    return padded;
  };
  const jsonBytes = pad(new TextEncoder().encode(JSON.stringify(json)), 0x20);
  const binBytes = bin ? pad(bin, 0) : null;
  const total = 12 + 8 + jsonBytes.byteLength + (binBytes ? 8 + binBytes.byteLength : 0);
  const out = new Uint8Array(total);
  const data = new DataView(out.buffer);
  data.setUint32(0, GLB_MAGIC, true);
  data.setUint32(4, 2, true);
  data.setUint32(8, total, true);
  data.setUint32(12, jsonBytes.byteLength, true);
  data.setUint32(16, CHUNK_JSON, true);
  out.set(jsonBytes, 20);
  if (binBytes) {
    const at = 20 + jsonBytes.byteLength;
    data.setUint32(at, binBytes.byteLength, true);
    data.setUint32(at + 4, CHUNK_BIN, true);
    out.set(binBytes, at + 8);
  }
  return out;
}

/**
 * A geometry with only the vertices its drawn triangles use. `ranges` are the parts of the index that are
 * drawn: [{ start, count, materialIndex }]. Returns { geometry, vertices, triangles }.
 */
export function slimGeometry(geometry, ranges) {
  const index = geometry.index.array;
  const remap = new Int32Array(geometry.attributes.position.count).fill(-1);
  const drawn = [];
  const groups = [];
  let next = 0;
  for (const range of ranges) {
    const start = drawn.length;
    for (let i = range.start; i < range.start + range.count; i++) {
      const vertex = index[i];
      if (remap[vertex] < 0) remap[vertex] = next++;
      drawn.push(remap[vertex]);
    }
    if (drawn.length > start) groups.push({ start, count: drawn.length - start, materialIndex: range.materialIndex });
  }
  const slimmed = (attribute) => {
    const size = attribute.itemSize;
    const array = new attribute.array.constructor(next * size);
    for (let vertex = 0; vertex < remap.length; vertex++) {
      const to = remap[vertex];
      if (to < 0) continue;
      for (let c = 0; c < size; c++) array[to * size + c] = attribute.array[vertex * size + c];
    }
    const out = new BufferAttribute(array, size, attribute.normalized);
    out.name = attribute.name;
    return out;
  };
  const slim = new BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const out = slimmed(attribute);
    // (glTF wants normals of length one; the kit's come back from single bytes a little off it.)
    if (name === "normal")
      for (let at = 0; at < out.array.length; at += 3) {
        const length = Math.hypot(out.array[at], out.array[at + 1], out.array[at + 2]) || 1;
        out.array[at] /= length;
        out.array[at + 1] /= length;
        out.array[at + 2] /= length;
      }
    slim.setAttribute(name, out);
  }
  // (The face's moves, slimmed the same way: face.js.)
  for (const [name, list] of Object.entries(geometry.morphAttributes)) slim.morphAttributes[name] = list.map(slimmed);
  slim.morphTargetsRelative = geometry.morphTargetsRelative;
  slim.setIndex(next > 65535 ? new Uint32BufferAttribute(drawn, 1) : new Uint16BufferAttribute(drawn, 1));
  for (const group of groups) slim.addGroup(group.start, group.count, group.materialIndex);
  return { geometry: slim, vertices: next, triangles: drawn.length / 3 };
}

// A frayed garment saved (ragged hems, tears: realistic-clothes.js): its look baked into one picture on its second
// texture coordinates, FRAYED_SIZE pixels across: its fabric, its colours, its stitching's shade and thread, its
// loose threads pale and its holes clear, cut out where they're clear (glTF's alpha mask, VRM's too). A saved file
// has no place for the maker's own drawing, which cut them out as it drew the garment.
const FRAYED_SIZE = 1024;
const FRAYED_SHADE = 0.6; // of the detail picture's shading kept in the baked picture
const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** A picture's pixels (`image`: a canvas, an image or an ImageBitmap) at `size` across, or null where none can be read. */
function pixelsOf(image, size) {
  if (!image || typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  // (Not where nothing can be drawn: the regression test's page, a stand-in.)
  if (typeof canvas.getContext !== "function") return null;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, size, size);
  return context.getImageData(0, 0, size, size).data;
}

/**
 * A frayed garment's look as one picture on its second texture coordinates (`geometry`: its points' colours and
 * both sets of coordinates; `material`: the maker's, its `userData.frayed`), or null where there's nothing to draw
 * with (no browser, no pictures yet). `plain`: a part drawn in one colour (a VRM's toon look), that colour (a linear
 * Color): the picture's the colour all over but for its loose threads, pale, and the material white, so nothing
 * tints them. `shared`: the pictures made so far, by detail picture: a garment's
 * cloth and its trim lie on the one layout, and are drawn into one picture.
 */
export function frayedPicture(geometry, material, plain = null, shared = new Map()) {
  const how = material.userData.frayed;
  const { uv, uv1, color } = geometry.attributes;
  const fabric = material.map?.image;
  const detailPixels = pixelsOf(how?.detail?.image, FRAYED_SIZE);
  const fabricSize = fabric ? Math.min(512, fabric.width) : 0;
  const fabricPixels = pixelsOf(fabric, fabricSize);
  if (!detailPixels || !fabricPixels || !uv || !uv1) return null;
  const repeat = material.map.repeat;
  const thread = how.thread === null ? null : new Color().setHex(how.thread, SRGBColorSpace);
  const key = `${how.detail.uuid}${plain ? `:${plain.getHexString()}` : ""}`;
  if (!shared.has(key)) {
    const canvas = document.createElement("canvas");
    canvas.width = FRAYED_SIZE;
    canvas.height = FRAYED_SIZE;
    const context = canvas.getContext("2d");
    const picture = new CanvasTexture(canvas);
    picture.flipY = false;
    picture.colorSpace = SRGBColorSpace;
    // (On the second texture coordinates; a plain one on the first, as a toon part's are made its layout: MToon
    // reads its colour picture by the first only.)
    picture.channel = plain ? 0 : 1;
    picture.name = `${material.name}-frayed`;
    shared.set(key, { context, image: context.createImageData(FRAYED_SIZE, FRAYED_SIZE), picture });
  }
  const { context, image, picture } = shared.get(key);
  const px = image.data;
  const index = geometry.index.array;
  const [u1, u0, colours] = [uv1.array, uv.array, color?.array];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const [ax, ay, bx, by, cx, cy] = [a, a, b, b, c, c].map((v, i) => u1[v * 2 + (i % 2)] * FRAYED_SIZE);
    const den = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(den) < 1e-9) continue;
    const slack = 1.5 / Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), 1e-6);
    const [x0, x1] = [Math.floor(Math.min(ax, bx, cx)) - 1, Math.ceil(Math.max(ax, bx, cx)) + 1];
    const [y0, y1] = [Math.floor(Math.min(ay, by, cy)) - 1, Math.ceil(Math.max(ay, by, cy)) + 1];
    for (let y = Math.max(0, y0); y <= Math.min(FRAYED_SIZE - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(FRAYED_SIZE - 1, x1); x++) {
        const [qx, qy] = [x + 0.5 - ax, y + 0.5 - ay];
        const wb = (qx * (cy - ay) - (cx - ax) * qy) / den;
        const wc = ((bx - ax) * qy - qx * (by - ay)) / den;
        const wa = 1 - wb - wc;
        if (wa < -slack || wb < -slack || wc < -slack) continue;
        // (The fabric where this point of the garment is, its picture repeating as the material repeats it.)
        const [fu, fv] = [0, 1].map((k) => {
          const value = (wa * u0[a * 2 + k] + wb * u0[b * 2 + k] + wc * u0[c * 2 + k]) * (k ? repeat.y : repeat.x);
          return value - Math.floor(value);
        });
        const f =
          (Math.min(fabricSize - 1, Math.floor(fv * fabricSize)) * fabricSize +
            Math.min(fabricSize - 1, Math.floor(fu * fabricSize))) *
          4;
        const d = (y * FRAYED_SIZE + x) * 4;
        const [shade, , onThread, clear] = [0, 1, 2, 3].map((k) => detailPixels[d + k] / 255);
        const out = [0, 1, 2].map((k) => {
          const own = colours ? wa * colours[a * 3 + k] + wb * colours[b * 3 + k] + wc * colours[c * 3 + k] : 1;
          let value = plain
            ? [plain.r, plain.g, plain.b][k]
            : srgbToLinear(fabricPixels[f + k] / 255) * own * (1 - FRAYED_SHADE * (1 - shade));
          // (Its stitching: gold thread on denim, else the cloth a little darker.)
          const threadValue = thread ? [thread.r, thread.g, thread.b][k] : value * how.threadOwn;
          if (!plain) value += (threadValue - value) * onThread;
          // (A loose thread, pale.)
          const pale = (1 - Math.min(1, Math.max(0, (clear - how.solid) / (1 - how.solid)))) * how.pale;
          if (clear >= how.cut) value += (how.colour[k] - value) * pale;
          return Math.round(linearToSrgb(Math.min(1, Math.max(0, value))) * 255);
        });
        px.set([...out, clear < how.cut ? 0 : 255], d);
      }
  }
  context.putImageData(image, 0, 0);
  picture.needsUpdate = true;
  return picture;
}

/** The maker's material as a standard one (what glTF holds), named for its part. */
function standardMaterial(material, name) {
  const cutOut = material.alphaTest >= 0.5;
  return new MeshStandardMaterial({
    name,
    map: material.map ?? null,
    color: material.color,
    vertexColors: material.vertexColors,
    // (A part with shading of its own, the Realistic body's, keeps it: how smooth it is, its relief, how solid.
    // glTF holds roughness and metalness in one picture, green and blue: the roughness map's blue is 0, no metal.
    // A garment's metal, with no picture, keeps its own.)
    roughness: material.isMeshStandardMaterial ? material.roughness : 0.9,
    metalness: material.roughnessMap ? 1 : material.isMeshStandardMaterial ? material.metalness : 0,
    roughnessMap: material.roughnessMap ?? null,
    metalnessMap: material.roughnessMap ?? null,
    normalMap: material.normalMap ?? null,
    ...(material.normalMap ? { normalScale: material.normalScale.clone() } : {}),
    // (A garment's seams, bands and pockets, shaded in its detail picture's red on the second texture coordinates:
    // glTF's occlusion picture. Its relief and thread colour are the maker's own shading, and stay behind.)
    aoMap: material.aoMap ?? null,
    aoMapIntensity: material.aoMapIntensity ?? 1,
    opacity: material.opacity,
    side: material.side === DoubleSide ? DoubleSide : FrontSide,
    // glTF has two kinds of see-through: cut out by the picture's alpha (MASK), or blended (BLEND).
    alphaTest: cutOut ? material.alphaTest : 0,
    transparent: !cutOut && material.transparent,
    depthWrite: cutOut || !material.transparent,
  });
}

/**
 * `geometry` (a slimmed copy of `mesh`'s) moved, in world space, to where three draws it in the pose its
 * bones are in now: each point by its bones' blend of (mesh world · bind⁻¹ · bone world · bone inverse ·
 * bind). Normals and the face's moves (morph targets) turn with it.
 */
function bakePose(geometry, mesh) {
  const { bones, boneInverses } = mesh.skeleton;
  const placed = mesh.matrixWorld.clone().multiply(mesh.bindMatrixInverse);
  const moves = bones.map((bone, i) =>
    new Matrix4().multiplyMatrices(bone.matrixWorld, boneInverses[i]).premultiply(placed).multiply(mesh.bindMatrix),
  );
  const { position, normal, skinIndex, skinWeight } = geometry.attributes;
  const points = new Float32Array(position.count * 3);
  const normals = normal ? new Float32Array(normal.count * 3) : null;
  const blend = new Float32Array(16);
  const targets = geometry.morphAttributes.position ?? [];
  const turned = targets.map((target) => new Float32Array(target.array.length));
  for (let v = 0; v < position.count; v++) {
    blend.fill(0);
    for (let k = 0; k < 4; k++) {
      const weight = skinWeight.getComponent(v, k);
      if (!weight) continue;
      const bone = skinIndex.getComponent(v, k);
      const e = moves[bone].elements;
      for (let c = 0; c < 16; c++) blend[c] += weight * e[c];
    }
    const [x, y, z] = [position.getX(v), position.getY(v), position.getZ(v)];
    points[v * 3] = blend[0] * x + blend[4] * y + blend[8] * z + blend[12];
    points[v * 3 + 1] = blend[1] * x + blend[5] * y + blend[9] * z + blend[13];
    points[v * 3 + 2] = blend[2] * x + blend[6] * y + blend[10] * z + blend[14];
    targets.forEach((target, t) => {
      const [dx, dy, dz] = [target.getX(v), target.getY(v), target.getZ(v)];
      turned[t][v * 3] = blend[0] * dx + blend[4] * dy + blend[8] * dz;
      turned[t][v * 3 + 1] = blend[1] * dx + blend[5] * dy + blend[9] * dz;
      turned[t][v * 3 + 2] = blend[2] * dx + blend[6] * dy + blend[10] * dz;
    });
    if (!normals) continue;
    const [a, b, c] = [normal.getX(v), normal.getY(v), normal.getZ(v)];
    const nx = blend[0] * a + blend[4] * b + blend[8] * c;
    const ny = blend[1] * a + blend[5] * b + blend[9] * c;
    const nz = blend[2] * a + blend[6] * b + blend[10] * c;
    const length = Math.hypot(nx, ny, nz) || 1;
    normals.set([nx / length, ny / length, nz / length], v * 3);
  }
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  if (normals) geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  if (targets.length)
    geometry.morphAttributes.position = targets.map((target, t) => {
      const out = new BufferAttribute(turned[t], 3);
      out.name = target.name;
      return out;
    });
}

/** The licence VRM 1.0 files point to; the author's terms are the fields beside it. */
export const VRM_LICENSE_URL = "https://vrm.dev/licenses/1.0/";
/** The choices the Save tab offers for a VRM's terms (the VRM 1.0 meta fields), the first of each the usual. */
export const VRM_TERM_CHOICES = {
  avatarPermission: ["onlyAuthor", "onlySeparatelyLicensedPerson", "everyone"],
  commercialUsage: ["personalNonProfit", "personalProfit", "corporation"],
  // (One choice in the maker for two fields: allowRedistribution and modification.)
  sharing: ["none", "share", "change", "changeAndShare"],
  creditNotation: ["required", "unnecessary"],
};
const ALLOW_FLAGS = [
  "allowExcessivelyViolentUsage",
  "allowExcessivelySexualUsage",
  "allowPoliticalOrReligiousUsage",
  "allowAntisocialOrHateUsage",
];
/** Terms as the maker keeps them, every field known and valid: VRM's own defaults, the most careful, unless chosen. */
export function vrmTerms(terms = {}) {
  const checked = {};
  for (const [field, choices] of Object.entries(VRM_TERM_CHOICES))
    checked[field] = choices.includes(terms?.[field]) ? terms[field] : choices[0];
  for (const flag of ALLOW_FLAGS) checked[flag] = terms?.[flag] === true;
  checked.author = typeof terms?.author === "string" ? terms.author.trim().slice(0, 120) : "";
  return checked;
}

/** The VRM 1.0 `meta` for an avatar: its name, author and terms, and the licence note of what it's made of. */
export function vrmMeta(name, look, terms) {
  const chosen = vrmTerms(terms);
  return {
    name: String(name ?? "").trim() || "Avatar",
    version: "1",
    authors: [chosen.author || "Unknown"],
    licenseUrl: VRM_LICENSE_URL,
    avatarPermission: chosen.avatarPermission,
    commercialUsage: chosen.commercialUsage,
    allowRedistribution: chosen.sharing === "share" || chosen.sharing === "changeAndShare",
    modification:
      { change: "allowModification", changeAndShare: "allowModificationRedistribution" }[chosen.sharing] ??
      "prohibited",
    // (With a CC BY accessory worn, whoever uses it must give its credit: licenceNote.)
    creditNotation: accessoryCredits(look).length ? "required" : chosen.creditNotation,
    ...Object.fromEntries(ALLOW_FLAGS.map((flag) => [flag, chosen[flag]])),
    thirdPartyLicenses: licenceNote(look),
  };
}

const FEELINGS = new Set(["happy", "angry", "sad", "relaxed", "surprised"]);
/** How far a VRM's eyes turn (degrees): as far as the maker's preview turns them (face.js). */
const LOOK_RANGE = { sideways: 20, up: 11, down: 14 };

/** The `VRMC_vrm` (and, with hair that hangs or a tail, `VRMC_springBone`) blocks added to an exported file's description. */
function addVrm(json, figure, meta) {
  const nodeOf = new Map();
  for (const skin of json.skins ?? [])
    for (const index of skin.joints) if (!nodeOf.has(json.nodes[index].name)) nodeOf.set(json.nodes[index].name, index);
  const humanBones = {};
  for (const [bone, joint] of Object.entries(HUMANOID_BONES))
    if (nodeOf.has(joint)) humanBones[bone] = { node: nodeOf.get(joint) };
  const block = { specVersion: "1.0", meta, humanoid: { humanBones } };
  // The face (face.js): each of VRM's expressions bound to the morph target of its name on every mesh that has
  // one. A feeling eases a blink off while it's shown, as its own eyes are already narrowed or wide.
  const preset = {};
  json.nodes.forEach((node, index) => {
    const names = node.mesh === undefined ? null : json.meshes[node.mesh].extras?.targetNames;
    names?.forEach((name, at) => {
      if (!FACE_MOVES.includes(name)) return;
      preset[name] ??= {
        morphTargetBinds: [],
        isBinary: false,
        ...(FEELINGS.has(name) ? { overrideBlink: "blend" } : {}),
      };
      preset[name].morphTargetBinds.push({ node: index, index: at, weight: 1 });
    });
  });
  if (Object.keys(preset).length) block.expressions = { preset };
  // The eyes turn on their bones to look (as far as LOOK_RANGE), from between them.
  const [left, right] = [figure.bones.get("eye_l"), figure.bones.get("eye_r")];
  if (humanBones.leftEye && humanBones.rightEye && left && right && figure.humanoid.head) {
    const between = left.getWorldPosition(new Vector3()).add(right.getWorldPosition(new Vector3())).multiplyScalar(0.5);
    const offset = figure.humanoid.head.worldToLocal(between);
    const range = (degrees) => ({ inputMaxValue: 90, outputScale: degrees });
    block.lookAt = {
      type: "bone",
      offsetFromHeadBone: offset.toArray().map((value) => Math.round(value * 1e5) / 1e5),
      rangeMapHorizontalInner: range(LOOK_RANGE.sideways),
      rangeMapHorizontalOuter: range(LOOK_RANGE.sideways),
      rangeMapVerticalDown: range(LOOK_RANGE.down),
      rangeMapVerticalUp: range(LOOK_RANGE.up),
    };
  }
  json.extensions = { ...json.extensions, VRMC_vrm: block };
  const extensions = new Set(json.extensionsUsed ?? []).add("VRMC_vrm");
  // The springs (springs.js): the hair's and clothes' chains, the bust and a tail, each with the colliders it
  // meets, as fitted (the bust's are the arms').
  const springs = (figure.springs ?? [])
    .map((spring) => ({ ...spring, bones: spring.bones.filter((bone) => nodeOf.has(bone.name)) }))
    .filter((spring) => spring.bones.length > 1);
  if (springs.length) {
    const round = (value) => Math.round(value * 1e5) / 1e5;
    const shapes = [...new Set(springs.flatMap((spring) => spring.colliders))].filter((collider) =>
      nodeOf.has(collider.bone.name),
    );
    const colliders = shapes.map(({ bone, radius, offset, tail }) => {
      const shape = { offset: offset.toArray().map(round), radius: round(radius) };
      return {
        node: nodeOf.get(bone.name),
        shape: tail ? { capsule: { ...shape, tail: tail.toArray().map(round) } } : { sphere: shape },
      };
    });
    // (A group for each set of colliders a spring meets.)
    const colliderGroups = [];
    const groupOf = new Map();
    const springList = springs.map(({ name, bones, joint, colliders: met }) => {
      const members = met.map((collider) => shapes.indexOf(collider)).filter((at) => at >= 0);
      const key = members.join();
      if (members.length && !groupOf.has(key)) {
        groupOf.set(key, colliderGroups.length);
        colliderGroups.push({ name: `Colliders for ${name}`, colliders: members });
      }
      return {
        name,
        joints: bones.map((bone) => ({ node: nodeOf.get(bone.name), ...joint })),
        ...(members.length ? { colliderGroups: [groupOf.get(key)] } : {}),
      };
    });
    json.extensions.VRMC_springBone = { specVersion: "1.0", colliders, colliderGroups, springs: springList };
    extensions.add("VRMC_springBone");
  }
  json.extensionsUsed = [...extensions];
}

/**
 * Each written material that has toon values (`toons`: its name → look.js mtoonValues) given them as
 * `VRMC_materials_mtoon`, its shade drawn over its own base colour picture, as the preview draws it.
 */
function addToons(json, toons) {
  if (!toons.size) return;
  for (const material of json.materials ?? []) {
    const values = toons.get(material.name);
    if (!values) continue;
    const picture = material.pbrMetallicRoughness?.baseColorTexture;
    material.extensions = {
      ...material.extensions,
      VRMC_materials_mtoon: { ...values, ...(picture ? { shadeMultiplyTexture: structuredClone(picture) } : {}) },
    };
  }
  json.extensionsUsed = [...new Set([...(json.extensionsUsed ?? []), "VRMC_materials_mtoon"])];
}

/**
 * The figure as a .glb: { bytes (Uint8Array), vertices, triangles }. `look` and `name` are stored in the
 * file so it can be opened again. `maxTextureSize` shrinks the pictures (2048 keeps them as they are).
 */
export function exportGlb(figure, options = {}) {
  return exportFile(figure, options, null);
}

/**
 * The figure as a VRM 1.0 .vrm, the same way: { bytes, vertices, triangles }. `terms` are the author's
 * (vrmTerms); the file rests in a T-pose.
 */
export function exportVrm(figure, { terms, ...options } = {}) {
  return exportFile(figure, options, terms ?? {});
}

async function exportFile(figure, { look = {}, name = "", maxTextureSize = 2048 } = {}, terms) {
  await texturesReady();
  const vrm = terms !== null;
  if (vrm) tPose(figure);
  else restPose(figure);
  const children = [...figure.root.children]; // (a VRM's meshes leave the root while it's written)
  // (The face at rest in the file, whatever the preview is playing: its keys' weights are written too.)
  const faces = figure.meshes.map((mesh) => mesh.morphTargetInfluences?.slice());
  for (const mesh of figure.meshes) mesh.morphTargetInfluences?.fill(0);
  const swapped = [];
  const made = [];
  const frayedPictures = new Map(); // (frayedPicture's: one for each frayed garment)
  const mimeTypes = new Map(); // a picture's type while exporting: JPEG unless something see-through uses it
  const inverses = new Map(); // (a VRM's skeletons as they were: they're bound in the T-pose while it's written)
  const toons = new Map(); // a VRM material's name → its MToon values (look.js), for a part with its Look on
  let vertices = 0;
  let triangles = 0;
  try {
    figure.meshes.forEach((mesh, at) => {
      // (A part with its Look on is written from its realistic material, once: its outline is the reader's to draw.)
      const looked = mesh.userData.look;
      const materials = looked ? [looked.plain] : Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const ranges =
        Array.isArray(mesh.material) && !looked
          ? mesh.geometry.groups.map(({ start, count, materialIndex }) => ({ start, count, materialIndex }))
          : [{ start: 0, count: mesh.geometry.index.count, materialIndex: 0 }];
      const slim = slimGeometry(mesh.geometry, ranges);
      // (What only the maker's preview draws by, as live-drape.js's hair in its style, stays behind.)
      for (const name of mesh.geometry.userData.previewOnly ?? []) slim.geometry.deleteAttribute(name);
      if (vrm) bakePose(slim.geometry, mesh);
      vertices += slim.vertices;
      triangles += slim.triangles;
      const standard = materials.map((material, i) => {
        const converted = standardMaterial(material, `${mesh.name || "part"}-${at}-${i}`);
        // (A frayed garment: its look baked into one picture, its holes cut out where it's clear: frayedPicture.)
        const frayed = material.userData.frayed
          ? frayedPicture(mesh.geometry, material, vrm && looked ? looked.colour : null, frayedPictures)
          : null;
        if (frayed) {
          converted.map = frayed;
          converted.vertexColors = false;
          converted.aoMap = null;
          converted.alphaTest = 0.5;
          converted.transparent = false;
          if (!made.includes(frayed)) made.push(frayed);
        }
        // (In a VRM, its toon values, and the colour it's drawn in as its base colour: toon shading has no place for
        // a garment's colours on its points or its detail picture, so the preview draws it without them too.)
        if (vrm && looked) {
          // (A frayed toon part: its first texture coordinates its picture's layout, which MToon reads its colour
          // picture by, and no weave of its own, which was on the old ones.)
          if (frayed) {
            slim.geometry.setAttribute("uv", slim.geometry.getAttribute("uv1").clone());
            converted.normalMap = null;
          }
          // (A frayed one's colour is in its picture, its loose threads pale: white, so nothing tints them.)
          if (frayed) converted.color.setRGB(1, 1, 1);
          else converted.color.copy(looked.colour);
          converted.vertexColors = false;
          converted.aoMap = null;
          // (Nor for how rough it is: a toon part has no shine to give.)
          converted.roughnessMap = null;
          converted.metalnessMap = null;
          converted.metalness = 0;
          // (Its shade is the shade colour times its picture: with its colour in its picture, the shade colour as a
          // share of that colour, else it's that colour twice over, too dark.)
          const own = [looked.colour.r, looked.colour.g, looked.colour.b];
          toons.set(
            converted.name,
            frayed
              ? {
                  ...looked.values,
                  shadeColorFactor: looked.values.shadeColorFactor.map((value, k) =>
                    own[k] > 1e-4 ? Math.round(Math.min(1, value / own[k]) * 1e5) / 1e5 : value,
                  ),
                }
              : looked.values,
          );
        }
        if (converted.map) {
          const clear = converted.transparent || converted.alphaTest > 0;
          mimeTypes.set(
            converted.map,
            clear || mimeTypes.get(converted.map) === "image/png" ? "image/png" : "image/jpeg",
          );
        }
        // (A relief or roughness picture has nothing see-through in it: a JPEG, a tenth of the PNG's size.)
        for (const map of [converted.normalMap, converted.roughnessMap, converted.aoMap])
          if (map && !mimeTypes.has(map)) mimeTypes.set(map, "image/jpeg");
        return converted;
      });
      // (A part coloured by its material alone has no use for the colours a shared geometry carries.)
      if (!standard.some((material) => material.vertexColors)) slim.geometry.deleteAttribute("color");
      swapped.push({ mesh, geometry: mesh.geometry, material: mesh.material });
      made.push(slim.geometry, ...standard);
      mesh.geometry = slim.geometry;
      mesh.material = Array.isArray(mesh.material) && !looked ? standard : standard[0];
    });
    // A VRM's points are in world space now, so its meshes go to the top of the file with no transform of
    // their own (three's loader moves a skinned mesh by its node's transform where glTF says not to, so with
    // one, three and other readers would draw it apart), bound where the bones stand: each inverse bind
    // matrix (bone inverse · bind) the bone's world inverted.
    if (vrm)
      for (const mesh of figure.meshes) {
        if (mesh.position.lengthSq() || mesh.scale.manhattanLength() !== 3 || mesh.quaternion.w !== 1)
          throw new Error("A part of the avatar is placed in a way the VRM writer doesn't expect.");
        figure.object.add(mesh);
        const { skeleton } = mesh;
        if (inverses.has(skeleton)) continue;
        inverses.set(
          skeleton,
          skeleton.boneInverses.map((inverse) => inverse.clone()),
        );
        // (The bind matrix itself inverted: the maker's parts can carry a bindMatrixInverse that isn't.)
        const unbind = mesh.bindMatrix.clone().invert();
        skeleton.bones.forEach((bone, i) => skeleton.boneInverses[i].copy(bone.matrixWorld).invert().multiply(unbind));
      }
    figure.object.updateMatrixWorld(true);
    const before = new Map([...mimeTypes.keys()].map((map) => [map, map.userData.mimeType]));
    for (const [map, type] of mimeTypes) map.userData.mimeType = type;
    let glb;
    try {
      glb = await new GLTFExporter().parseAsync(figure.object, { binary: true, maxTextureSize });
    } finally {
      for (const [map, type] of before) {
        if (type === undefined) delete map.userData.mimeType;
        else map.userData.mimeType = type;
      }
    }
    const { json, bin } = readGlb(glb);
    json.asset = { ...json.asset, generator: GENERATOR, copyright: licenceNote(look) };
    json.extras = { ...json.extras, avatarMaker: { format: FILE_FORMAT, name: String(name ?? ""), look } };
    if (vrm) {
      addToons(json, toons);
      addVrm(json, figure, vrmMeta(name, look, terms));
    }
    return { bytes: writeGlb(json, bin), vertices, triangles };
  } finally {
    for (const { mesh, geometry, material } of swapped) {
      mesh.geometry = geometry;
      mesh.material = material;
    }
    for (const item of made) item.dispose();
    figure.meshes.forEach(
      (mesh, at) => faces[at] && mesh.morphTargetInfluences.splice(0, faces[at].length, ...faces[at]),
    );
    for (const [skeleton, saved] of inverses) saved.forEach((inverse, i) => skeleton.boneInverses[i].copy(inverse));
    if (vrm) {
      for (const mesh of figure.meshes) if (mesh.parent !== figure.root) figure.root.add(mesh);
      figure.root.children.splice(0, figure.root.children.length, ...children); // (in their order, as drawn)
      restPose(figure);
    }
  }
}

/** The look stored in a .glb or .vrm the maker saved: { name, look }, or null for any other file. */
export function lookInGlb(buffer) {
  try {
    const stored = readGlb(buffer).json.extras?.avatarMaker;
    return stored && typeof stored.look === "object" && stored.look
      ? { name: String(stored.name ?? ""), look: stored.look }
      : null;
  } catch {
    return null;
  }
}
