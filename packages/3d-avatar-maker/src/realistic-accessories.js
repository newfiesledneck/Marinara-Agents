// Accessories from the packs (packs.js) on the Realistic body: glasses, masks, earrings, circlets, antlers… each
// fitted in Blender to the body as it's built (assets/scripts/make_accessories.py) and worn as a look says
// (looks.js realAccessories). Here each is carried as the sliders move the skin, as the race's horns are
// (realistic-parts.js): a rigid piece (`kind` "rigid") moves whole with the skin under each of its roots, so a pair
// of earrings moves apart as the head widens and glasses stay on the nose; one that lies on the skin ("hug", a
// mask) is carried point by point by the skin nearest it, the face's moves too, so a mask opens with the mouth.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  FrontSide,
  MeshStandardMaterial,
  SRGBColorSpace,
} from "three";
import { carry, nearestOf } from "./carry.js";
import { FACE_MOVES } from "./face.js";
import { geometryOf, loadUrl, texture } from "./kitfiles.js";
import { ACCESSORIES } from "./packs.js";
import { byRoots } from "./realistic-parts.js";

/**
 * The accessories `look` wears that an installed pack has, made for this body: [{ id, geometry, material, joints,
 * moves (the face's moves, as morph attributes: a hugging piece's) }]. `skin`: the head's skin as built and as
 * shaped ({ base, shaped }); `grow`: how much larger the head is made (a rigid piece grows round its roots by it);
 * `faceMove(key)`: the head's skin's move for one of the face's moves (FACE_MOVES), every vertex.
 */
export async function accessoriesFor(look, skin, grow, faceMove) {
  const made = [];
  for (const id of Object.values(look.realAccessories ?? {})) {
    const entry = ACCESSORIES.get(id);
    if (!entry) continue;
    let file;
    try {
      file = await loadUrl(entry.url);
    } catch {
      continue; // (A pack's bundle that can't be read: the piece isn't drawn, as if its pack weren't there.)
    }
    for (const mesh of file.meshes.filter((each) => each.piece === id)) {
      const geometry = geometryOf(mesh);
      const position = geometry.attributes.position.array.slice();
      let moves = [];
      if (mesh.kind === "hug") {
        // (Every point carried by the skin nearest it, as the clothes are: the sliders' moves, then the face's.)
        const tied = nearestOf(position, skin.base);
        const moved = new Float32Array(skin.base.length);
        for (let i = 0; i < moved.length; i++) moved[i] = skin.shaped[i] - skin.base[i];
        carry(position, tied, moved, 1);
        moves = FACE_MOVES.map((key) => {
          const own = new Float32Array(position.length);
          carry(own, tied, faceMove(key), 1);
          const attribute = new BufferAttribute(own, 3);
          attribute.name = key;
          return attribute;
        });
      } else byRoots(position, mesh.roots ?? [], skin.base, skin.shaped, grow);
      const own = new BufferGeometry();
      own.setAttribute("position", new BufferAttribute(position, 3));
      for (const name of ["normal", "uv", "skinIndex", "skinWeight"])
        if (geometry.attributes[name]) own.setAttribute(name, geometry.attributes[name]);
      own.setIndex(geometry.index);
      made.push({ id, geometry: own, material: materialOf(mesh, file, id), joints: file.joints, moves });
    }
  }
  return made;
}

/**
 * A piece's material as its bundle says (scripts/build-3d-avatar-maker-packs.mjs): its picture (`texture`, in the
 * bundle's `pictures`) or its colour, how rough and how metal it is, and its clear parts: `alpha` "mask" (cut out:
 * a lens's frame) or "blend" (see-through: a lens).
 */
function materialOf(mesh, file, id) {
  const colour = Number.isInteger(mesh.colour) ? mesh.colour : 0xffffff;
  return new MeshStandardMaterial({
    name: `acc-${id}`,
    color: new Color().setHex(colour, SRGBColorSpace),
    map: mesh.texture ? texture(mesh.texture, file.pictures) : null,
    roughness: Number.isFinite(mesh.rough) ? mesh.rough : 0.6,
    metalness: Number.isFinite(mesh.metal) ? mesh.metal : 0,
    opacity: Number.isFinite(mesh.opacity) ? mesh.opacity : 1,
    transparent: mesh.alpha === "blend",
    depthWrite: mesh.alpha !== "blend",
    alphaTest: mesh.alpha === "mask" ? 0.5 : 0,
    side: mesh.alpha ? DoubleSide : FrontSide,
  });
}
