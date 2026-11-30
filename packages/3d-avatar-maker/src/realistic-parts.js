// The Realistic body's fantasy parts: horns, tusks and a tail (kit/avatar/realistic-parts, made in Blender by
// ThatOneCan, CC0: assets/scripts/make_realistic.py make_parts), worn as a look says (looks.js realHorns,
// realTusks, realTail). Each is made for the body as it is built: here it's carried by the skin under its roots
// as the sliders move it, the horns and tusks on the Head joint, the tail on the hips, swinging on a chain of its
// own when its Movement is on (realistic-physics.js wearTail).
import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial, SRGBColorSpace } from "three";
import { CARRY_NEAREST, nearestOf } from "./carry.js";
import { geometryOf, load, texture } from "./kitfiles.js";

const PARTS_FILE = "realistic-parts.pack.png";
const PARTS_PICTURE = "realistic-parts"; // (the horns' and tusks' grain and rings, grey, laid under their colour)
/** Their colours unless the look gives the horns one (looks.js HORN_COLOURS). */
export const HORN_USUAL = 0x958878;
const TUSK_COLOUR = 0xe7dcc2;
const ROUGHNESS = { horns: 0.45, tusks: 0.35, tail: 0.55 };

let file = null;
/** The parts' file, read once. */
const partsFile = () => (file ??= load(PARTS_FILE));

/**
 * The parts a look wears, each { piece (the mesh's name in the file), kind (horns, tusks or tail) }: its horns'
 * style (`horns-<style>`), its tusks' (`tusks-<style>`) and a tail.
 */
export function partsWorn(look) {
  const worn = [];
  if (look.realHorns && look.realHorns !== "none") worn.push({ piece: `horns-${look.realHorns}`, kind: "horns" });
  if (look.realTusks && look.realTusks !== "none") worn.push({ piece: `tusks-${look.realTusks}`, kind: "tusks" });
  if (look.realTail) worn.push({ piece: "tail", kind: "tail" });
  return worn;
}

/**
 * The parts `look` wears, made for this body: [{ kind, geometry, material, centreline (the tail's, as moved),
 * joints (the file's), roots (as built), side (which root each point goes with) }]. `skins`: the skin a part is carried by, as built and as shaped ({ head, torso }: each
 * { base, shaped }, positions). `grow`: how much larger the head is made (realistic.js addHeadSize: 1 its own),
 * which the horns and tusks grow by too, round their roots. `skin`: the skin's colour, which the tail is.
 */
export async function partsFor(look, skins, grow, skin) {
  const worn = partsWorn(look);
  if (!worn.length) return [];
  const packed = await partsFile();
  const made = [];
  for (const { piece, kind } of worn) {
    const mesh = packed.meshes.find((each) => (each.piece ?? each.part) === piece);
    if (!mesh) continue;
    const geometry = geometryOf(mesh);
    const position = geometry.attributes.position.array.slice();
    const { base, shaped } = kind === "tail" ? skins.torso : skins.head;
    const roots = mesh.roots ?? [];
    const side = byRoots(position, roots, base, shaped, kind === "tail" ? 1 : grow);
    const rootMoves = roots.map((root) => moveAt(root, base, shaped));
    const own = new BufferGeometry();
    own.setAttribute("position", new BufferAttribute(position, 3));
    for (const name of ["normal", "uv", "skinIndex", "skinWeight"])
      if (geometry.attributes[name]) own.setAttribute(name, geometry.attributes[name]);
    own.setIndex(geometry.index);
    const colour =
      kind === "tail"
        ? skin
        : new Color().setHex(kind === "horns" ? (look.colours?.horns ?? HORN_USUAL) : TUSK_COLOUR, SRGBColorSpace);
    const material = new MeshStandardMaterial({
      name: piece,
      color: colour,
      map: kind === "tail" || !geometry.attributes.uv ? null : texture(PARTS_PICTURE),
      roughness: ROUGHNESS[kind],
      metalness: 0,
    });
    const centreline =
      kind === "tail" && mesh.centreline
        ? mesh.centreline.map((point) => point.map((value, c) => value + (rootMoves[0]?.[c] ?? 0)))
        : null;
    made.push({ piece, kind, geometry: own, material, centreline, joints: packed.joints, roots, side });
  }
  return made;
}

/**
 * Moves `position` (a part's points, x, y, z each, as built) with the skin under `roots` ([x, y, z] each, as built):
 * each point goes with the root nearest it, grown round it `scale` times, and moved as the skin there is (`base`,
 * `shaped`: the skin's points as built and as the sliders shape it). So a pair's two sides move apart as the head
 * widens. Gives which root each point went with.
 */
export function byRoots(position, roots, base, shaped, scale = 1) {
  const side = new Uint8Array(position.length / 3);
  if (!roots.length) return side;
  const moves = roots.map((root) => moveAt(root, base, shaped));
  for (let v = 0; v < position.length / 3; v++) {
    let nearest = Infinity;
    roots.forEach((root, r) => {
      const d = Math.hypot(position[v * 3] - root[0], position[v * 3 + 1] - root[1], position[v * 3 + 2] - root[2]);
      if (d < nearest) [side[v], nearest] = [r, d];
    });
    const root = roots[side[v]];
    for (let c = 0; c < 3; c++)
      position[v * 3 + c] = root[c] + (position[v * 3 + c] - root[c]) * scale + moves[side[v]][c];
  }
  return side;
}

/** How far the sliders moved the skin at `point` ([x, y, z]), as carry.js shares it: [x, y, z]. */
export const skinMoveAt = (point, base, shaped) => moveAt(point, base, shaped);

/** How far the sliders moved the skin at `point` ([x, y, z]): its nearest vertices' moves, shared as carry.js shares them. */
function moveAt(point, base, shaped) {
  const { ids, shares } = nearestOf(Float32Array.from(point), base);
  const move = [0, 0, 0];
  for (let k = 0; k < CARRY_NEAREST; k++)
    for (let c = 0; c < 3; c++) move[c] += (shaped[ids[k] * 3 + c] - base[ids[k] * 3 + c]) * shares[k];
  return move;
}
