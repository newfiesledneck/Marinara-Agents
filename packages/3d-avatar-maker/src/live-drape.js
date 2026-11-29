// The Realistic body's strand hair laid over the body as it is now, frame by frame: the maker's preview only.
//
// Hair draped once, as the avatar is built (drape.js), keeps the body's shape in it: swung forward off a
// shoulder, it still bends round where the shoulder was, and with the arms raised it bulges where they had been.
// Real hair bends over a shoulder only while the shoulder is under it. So in the preview the hair is drawn in
// its own style and draped again each frame the body or the hair has moved, over the skin as it is now: it lies
// on what's under it and falls back to its style where that has moved away.
//
// Draping every strand takes longer than a frame has, so a few hundred guide strands are draped (GUIDES), as hair
// in games is: each other strand follows the two guides nearest it, by how far it is from each, point for point
// along its length. The skin is a cloud of points (drape.js skinCloud) round the shoulders, chest, back, neck and
// arms, a centimetre apart, posed by its bones each frame; the guides are posed by the hair's own bones, the
// springs' chains among them. What each strand is pushed by is added after the hair is skinned (the material's
// `drapeOffset`). A saved file can't do this (another app has only the springs), so it keeps the hair draped as the
// body rests (the mesh's `position`; the style's own shape is its `styled`, which the exporter leaves out).
import { Matrix3, Matrix4, Vector3 } from "three";
import { drape, keepClear, skinCloud } from "./drape.js";

const GUIDES = 700; // strands draped each frame; the others follow them
const SKIN_EVERY = 0.01; // metres: of the skin's points, one is kept for each cube this wide
const STILL = 1e-7; // how little the bones may move for the hair not to be draped again

const point = new Vector3();
const mat = new Matrix4();

/**
 * A mesh's points posed by its bones, in the world: `out` gets each of `ids` (its points, by number) where its
 * bones put it now, from `bind` (its points as bound), and `normals` (if given) each's normal the same way.
 */
function posed(mesh, bind, ids, out, normals = null, bindNormals = null) {
  const { skeleton } = mesh;
  const index = mesh.geometry.attributes.skinIndex.array;
  const weight = mesh.geometry.attributes.skinWeight.array;
  // (Each bone's whole move, bound point to the world: world · bind⁻¹ · bone world · bone inverse · bind.)
  const moves = skeleton.bones.map(
    (bone, b) =>
      new Matrix4()
        .multiplyMatrices(mesh.matrixWorld, mesh.bindMatrixInverse)
        .multiply(bone.matrixWorld)
        .multiply(skeleton.boneInverses[b])
        .multiply(mesh.bindMatrix).elements,
  );
  ids.forEach((v, k) => {
    let [x, y, z, nx, ny, nz] = [0, 0, 0, 0, 0, 0];
    const [px, py, pz] = [bind[v * 3], bind[v * 3 + 1], bind[v * 3 + 2]];
    for (let c = 0; c < 4; c++) {
      const w = weight[v * 4 + c];
      if (!w) continue;
      const e = moves[index[v * 4 + c]];
      x += w * (e[0] * px + e[4] * py + e[8] * pz + e[12]);
      y += w * (e[1] * px + e[5] * py + e[9] * pz + e[13]);
      z += w * (e[2] * px + e[6] * py + e[10] * pz + e[14]);
      if (normals) {
        const [qx, qy, qz] = [bindNormals[v * 3], bindNormals[v * 3 + 1], bindNormals[v * 3 + 2]];
        nx += w * (e[0] * qx + e[4] * qy + e[8] * qz);
        ny += w * (e[1] * qx + e[5] * qy + e[9] * qz);
        nz += w * (e[2] * qx + e[6] * qy + e[10] * qz);
      }
    }
    out[k * 3] = x;
    out[k * 3 + 1] = y;
    out[k * 3 + 2] = z;
    if (normals) {
      const length = Math.hypot(nx, ny, nz) || 1;
      normals[k * 3] = nx / length;
      normals[k * 3 + 1] = ny / length;
      normals[k * 3 + 2] = nz / length;
    }
  });
}

/**
 * The hair `hair` (a SkinnedMesh of a strand style, its `position` as draped at rest) drawn in its style `styled`
 * (its points as bound, undraped) and draped over `skins` frame by frame. `order` is its strandOrder (drape.js);
 * `skins` the body's skin meshes ([{ mesh, keep(x, y, z) }]: which of its points, as bound, count); `head` the
 * head's bone; `over` metres over the head's joint from which hair is draped, `clear` metres it's kept off the
 * skin. Gives { update(): drapes it again if anything has moved (call it after the springs each frame) }.
 */
export function liveDrape({ hair, styled, order, skins, head, over, clear }) {
  const { geometry, material } = hair;
  const count = styled.length / 3;
  const offset = new Float32Array(count * 3);
  geometry.setAttribute("styled", new geometry.attributes.position.constructor(styled, 3));
  geometry.setAttribute("drapeOffset", new geometry.attributes.position.constructor(offset, 3));
  geometry.userData.previewOnly = ["styled", "drapeOffset"];
  // (Every material the hair is drawn with: with its Look on, a toon one and its outline, look.js. Their own
  // shader set-up, MToon's, runs first.)
  for (const each of [material].flat()) {
    const own = each.onBeforeCompile;
    const ownKey = each.customProgramCacheKey;
    each.onBeforeCompile = (shader, renderer) => {
      own?.call(each, shader, renderer);
      shader.vertexShader = `attribute vec3 styled;\nattribute vec3 drapeOffset;\n${shader.vertexShader}`
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = styled;")
        .replace("#include <skinning_vertex>", "#include <skinning_vertex>\ntransformed += drapeOffset;");
    };
    each.customProgramCacheKey = () => `${ownKey?.call(each) ?? ""}|live-drape`;
    each.needsUpdate = true;
  }

  // The guides: every so many strands, each with its points' middles (the vertex each is posed by: a point's
  // vertices share their weights) and how far along its strand each is.
  const { points, strands } = order;
  const strandCount = strands.length - 1;
  const every = Math.max(1, Math.round(strandCount / GUIDES));
  const guides = [];
  for (let s = 0; s < strandCount; s += every) guides.push(s);
  const middleOf = (k, into) => {
    into.set(0, 0, 0);
    const n = points[k + 1] - points[k];
    for (let i = points[k]; i < points[k + 1]; i++) {
      const v = order.order[i];
      into.x += styled[v * 3] / n;
      into.y += styled[v * 3 + 1] / n;
      into.z += styled[v * 3 + 2] / n;
    }
    return into;
  };
  // (A strand's root, middle and tip, as styled: which guides it follows, and by how much.)
  const marks = (s) => {
    const [first, last] = [strands[s], strands[s + 1] - 1];
    return [first, Math.round((first + last) / 2), last].map((k) => middleOf(k, new Vector3()));
  };
  const guideMarks = guides.map(marks);
  const follows = new Array(strandCount); // strand → [[guide, share], [guide, share]]
  for (let s = 0; s < strandCount; s++) {
    const own = marks(s);
    const near = guideMarks
      .map((at, g) => [g, at.reduce((sum, mark, i) => sum + mark.distanceTo(own[i]), 0)])
      .sort((a, b) => a[1] - b[1])
      .slice(0, 2);
    if (near[0][1] < 1e-6) {
      follows[s] = [[near[0][0], 1]];
      continue;
    }
    const [a, b] = near.map(([, far]) => 1 / far);
    follows[s] =
      near.length > 1
        ? [
            [near[0][0], a / (a + b)],
            [near[1][0], b / (a + b)],
          ]
        : [[near[0][0], 1]];
  }
  // The guides' points laid end to end, as drape.js reads strands: one vertex a point, each strand from its root.
  const guideStart = [];
  let total = 0;
  for (const s of guides) {
    guideStart.push(total);
    total += strands[s + 1] - strands[s];
  }
  const guideOrder = {
    order: Uint32Array.from({ length: total }, (_, i) => i),
    points: Uint32Array.from({ length: total + 1 }, (_, i) => i),
    strands: Uint32Array.from([...guideStart, total]),
  };
  const guideVertex = new Uint32Array(total); // (each guide point's first vertex: it is posed by its weights)
  const guideBind = new Float32Array(total * 3); // (each guide point's middle, as styled)
  guides.forEach((s, g) => {
    for (let k = strands[s]; k < strands[s + 1]; k++) {
      const at = guideStart[g] + (k - strands[s]);
      guideVertex[at] = order.order[points[k]];
      middleOf(k, point).toArray(guideBind, at * 3);
    }
  });
  const guidePosed = new Float32Array(total * 3);
  const guideDraped = new Float32Array(total * 3);
  // (Each guide point's middle posed: its first vertex's weights moving its middle.)
  const guideIds = Array.from({ length: total }, (_, i) => i);
  const asVertex = {
    geometry: {
      attributes: {
        skinIndex: { array: new Uint16Array(total * 4) },
        skinWeight: { array: new Float32Array(total * 4) },
      },
    },
  };
  for (let i = 0; i < total; i++)
    for (let c = 0; c < 4; c++) {
      asVertex.geometry.attributes.skinIndex.array[i * 4 + c] =
        geometry.attributes.skinIndex.array[guideVertex[i] * 4 + c];
      asVertex.geometry.attributes.skinWeight.array[i * 4 + c] =
        geometry.attributes.skinWeight.array[guideVertex[i] * 4 + c];
    }

  // The skin: its points round the shoulders, chest, back, neck and arms, as bound, one a SKIN_EVERY cube.
  const skinSets = skins.map(({ mesh, keep }) => {
    const bind = mesh.geometry.attributes.position.array;
    const taken = new Set();
    const ids = [];
    for (let v = 0; v < bind.length / 3; v++) {
      const [x, y, z] = [bind[v * 3], bind[v * 3 + 1], bind[v * 3 + 2]];
      if (!keep(x, y, z)) continue;
      const cube = `${Math.floor(x / SKIN_EVERY)},${Math.floor(y / SKIN_EVERY)},${Math.floor(z / SKIN_EVERY)}`;
      if (taken.has(cube)) continue;
      taken.add(cube);
      ids.push(v);
    }
    return {
      mesh,
      ids,
      bind,
      bindNormals: mesh.geometry.attributes.normal.array,
      position: new Float32Array(ids.length * 3),
      normal: new Float32Array(ids.length * 3),
    };
  });

  // What's moved since it was last draped: every bone of the hair and the skin, summed.
  const bones = [...new Set([hair, ...skins.map(({ mesh }) => mesh)].flatMap((mesh) => mesh.skeleton.bones))];
  let last = null;
  const toLocal = new Matrix3();
  const off = new Vector3();

  function update() {
    let sum = 0;
    for (const bone of bones) {
      const e = bone.matrixWorld.elements;
      sum += e[0] * 1.3 + e[5] * 1.7 + e[10] * 1.9 + e[12] * 3.1 + e[13] * 3.7 + e[14] * 4.3 + e[1] + e[6] + e[8];
    }
    if (last !== null && Math.abs(sum - last) < STILL) return;
    last = sum;
    for (const set of skinSets) posed(set.mesh, set.bind, set.ids, set.position, set.normal, set.bindNormals);
    const cloud = skinCloud(
      skinSets.map(({ position, normal }) => ({ position, normal, keep: () => true })),
      0,
    );
    asVertex.skeleton = hair.skeleton;
    asVertex.matrixWorld = hair.matrixWorld;
    asVertex.bindMatrix = hair.bindMatrix;
    asVertex.bindMatrixInverse = hair.bindMatrixInverse;
    posed(asVertex, guideBind, guideIds, guidePosed);
    guideDraped.set(guidePosed);
    if (cloud) {
      const top = head.getWorldPosition(point).y + over;
      drape(guideDraped, guideOrder, cloud, { top, clear });
    }
    // Each strand pushed as its guides were, point for point along it, into the hair's own space (its offsets
    // are added after it is skinned, before it's placed in the world).
    toLocal.setFromMatrix4(mat.copy(hair.matrixWorld).invert());
    for (let s = 0; s < strandCount; s++) {
      const first = strands[s];
      const n = strands[s + 1] - first;
      for (let k = first; k < strands[s + 1]; k++) {
        const along = n > 1 ? (k - first) / (n - 1) : 0;
        off.set(0, 0, 0);
        for (const [g, share] of follows[s]) {
          const length = guideOrder.strands[g + 1] - guideStart[g];
          const at = (guideStart[g] + Math.round(along * (length - 1))) * 3;
          off.x += (guideDraped[at] - guidePosed[at]) * share;
          off.y += (guideDraped[at + 1] - guidePosed[at + 1]) * share;
          off.z += (guideDraped[at + 2] - guidePosed[at + 2]) * share;
        }
        off.applyMatrix3(toLocal);
        for (let i = points[k]; i < points[k + 1]; i++) off.toArray(offset, order.order[i] * 3);
      }
    }
    geometry.attributes.drapeOffset.needsUpdate = true;
  }
  return { update };
}

const CLOTH_REACH = 0.05; // metres: skin this far from a garment's point can push it out (a knee come through)
const CLOTH_SKIN_EVERY = 0.007; // metres: of the legs' and hands' skin, one point is kept for each cube this wide
const LEG_BINS = 10; // pieces along each leg bone over which its thickness is measured (liveCloth)
const LEG_SIDES = 16; // sides round each leg bone over which its thickness is measured (liveCloth)
// Metres: skin further than this from a leg's line isn't that leg's (the buttocks, the feet, the other leg), and
// the top of a thigh, LEG_FROM of the way down it, is left to the skin: the hips round it aren't round.
const LEG_MOST = 0.1;
const LEG_FROM = 0.3;

/**
 * The garments worn on the hips and legs kept out of the legs and the hands under the hips as they are
 * now, frame by frame: the maker's preview only, as the hair's drape is. A garment is carried by the skin and
 * weighted to the bones as the skin under it is, but evened out over its cloth, so posed, a knee lifted in a stride,
 * a seated thigh or a hand in the lap can come through it. So each frame the body has moved, every point of each of
 * `garments` ([{ meshes (its cloth and trim), clear (metres off the skin), loose }]) where the bones put it is pushed out to
 * `clear` off the drawn skin of `skins` ([{ mesh, keep(x, y, z), round }]: skin hidden under a garment can't show
 * through it), and what each was pushed by is added after it is skinned (`drapeOffset`). (A garment worn under
 * another isn't drawn where that covers it: realistic-clothes.js wear.) As much as a point is pushed with the body at rest is taken off (cloth made to sink a
 * little under hidden skin stays as made), so the avatar standing still looks as it was built. A saved file has
 * only the springs, and leaves this out. The skin is only looked for a few centimetres round a point, and the
 * nearest skin to a point inside a knee can be beside it, so cloth inside a leg is first pushed out from the line of
 * its bone (`legs`: [[bone, the next bone down]]) to the leg's thickness there and on that side, measured from the
 * skin of the sets marked `round`: only a `loose` garment's (a skirt's: a fitted one's cloth follows the skin, and
 * pushed to a leg's mean thickness, where the thigh meets the buttock, it stood out).
 */
export function liveCloth({ garments, skins, legs }) {
  const meshes = garments.flatMap((garment) => garment.meshes);
  const pieceOf = (mesh) => {
    const { geometry } = mesh;
    const bind = geometry.attributes.position.array;
    const count = bind.length / 3;
    geometry.setAttribute("drapeOffset", new geometry.attributes.position.constructor(new Float32Array(count * 3), 3));
    geometry.userData.previewOnly = ["drapeOffset"];
    for (const each of [mesh.material].flat()) {
      const own = each.onBeforeCompile;
      const ownKey = each.customProgramCacheKey;
      each.onBeforeCompile = (shader, renderer) => {
        own?.call(each, shader, renderer);
        shader.vertexShader = `attribute vec3 drapeOffset;\n${shader.vertexShader}`.replace(
          "#include <skinning_vertex>",
          "#include <skinning_vertex>\ntransformed += drapeOffset;",
        );
      };
      each.customProgramCacheKey = () => `${ownKey?.call(each) ?? ""}|live-cloth`;
      each.needsUpdate = true;
    }
    const ids = Array.from({ length: count }, (_, i) => i);
    return {
      mesh,
      bind,
      ids,
      bindNormals: geometry.attributes.normal.array,
      now: new Float32Array(count * 3),
      normal: new Float32Array(count * 3),
      pushed: new Float32Array(count * 3),
      atRest: null, // (how far each point is pushed with the body at rest: taken off what it's pushed posed)
    };
  };
  const worn = garments.map(({ meshes: own, clear, loose }) => ({ pieces: own.map(pieceOf), clear, loose }));
  const skinSets = skins.map(({ mesh, keep }) => {
    const bind = mesh.geometry.attributes.position.array;
    const drawn = new Uint8Array(bind.length / 3);
    for (const v of mesh.geometry.index.array) drawn[v] = 1;
    const taken = new Set();
    const ids = [];
    for (let v = 0; v < bind.length / 3; v++) {
      const [x, y, z] = [bind[v * 3], bind[v * 3 + 1], bind[v * 3 + 2]];
      if (!drawn[v] || !keep(x, y, z)) continue;
      const cube = `${Math.floor(x / CLOTH_SKIN_EVERY)},${Math.floor(y / CLOTH_SKIN_EVERY)},${Math.floor(z / CLOTH_SKIN_EVERY)}`;
      if (taken.has(cube)) continue;
      taken.add(cube);
      ids.push(v);
    }
    return {
      mesh,
      ids,
      bind,
      bindNormals: mesh.geometry.attributes.normal.array,
      position: new Float32Array(ids.length * 3),
      normal: new Float32Array(ids.length * 3),
    };
  });
  const bones = [...new Set([...meshes, ...skins.map(({ mesh }) => mesh)].flatMap((mesh) => mesh.skeleton.bones))];
  let last = null;
  const toLocal = new Matrix3();
  const off = new Vector3();
  const lines = legs.map(([from]) => ({
    thigh: from.name.startsWith("thigh"),
    a: new Vector3(),
    d: new Vector3(),
    u: new Vector3(), // (across the leg, and `w` across it the other way: which way round it a point is)
    w: new Vector3(),
    sum: new Float32Array(LEG_BINS * LEG_SIDES),
    n: new Uint32Array(LEG_BINS * LEG_SIDES),
  }));
  const rounds = skinSets.filter((_, k) => skins[k].round);

  /**
   * The leg line nearest (x, y, z) among `lines`: { line, t (the share along it), far (the distance from it), cell
   * (its piece along the leg and side round it) }. As a capsule: past either end, from the joint there, so the front
   * of a bent knee is the leg's too.
   */
  function nearestLine(x, y, z) {
    let best = null;
    for (const line of lines) {
      const { a, d } = line;
      const t = Math.max(0, Math.min(1, ((x - a.x) * d.x + (y - a.y) * d.y + (z - a.z) * d.z) / (d.lengthSq() || 1)));
      const [ox, oy, oz] = [x - a.x - d.x * t, y - a.y - d.y * t, z - a.z - d.z * t];
      const far = Math.hypot(ox, oy, oz);
      if (best && far >= best.far) continue;
      const round = Math.atan2(
        ox * line.w.x + oy * line.w.y + oz * line.w.z,
        ox * line.u.x + oy * line.u.y + oz * line.u.z,
      );
      const side = Math.min(LEG_SIDES - 1, Math.floor(((round + Math.PI) / (2 * Math.PI)) * LEG_SIDES));
      const bin = Math.min(LEG_BINS - 1, Math.floor(t * LEG_BINS));
      best = { line, t, far, ox, oy, oz, cell: bin * LEG_SIDES + side };
    }
    return best;
  }

  /**
   * Each leg's thickness, as posed now: the mean distance of its skin from its line, piece by piece along it and
   * side by side round it (a knee stands out in front, a thigh is wider than it is deep).
   */
  function measureLegs() {
    legs.forEach(([from, to], k) => {
      const line = lines[k];
      line.a.setFromMatrixPosition(from.matrixWorld);
      line.d.setFromMatrixPosition(to.matrixWorld).sub(line.a);
      const along = line.d.clone().normalize();
      line.u.setFromMatrixColumn(from.matrixWorld, 0);
      line.u.addScaledVector(along, -line.u.dot(along)).normalize();
      line.w.crossVectors(along, line.u);
      line.sum.fill(0);
      line.n.fill(0);
    });
    for (const { position } of rounds)
      for (let p = 0; p < position.length; p += 3) {
        const near = nearestLine(position[p], position[p + 1], position[p + 2]);
        if (!near || near.far > LEG_MOST) continue;
        near.line.sum[near.cell] += near.far;
        near.line.n[near.cell]++;
      }
  }

  /** Cloth inside a leg (nearer its line than its skin is there, on average) pushed out to it (`position`, in place). */
  function outOfLegs(position) {
    for (let p = 0; p < position.length; p += 3) {
      const near = nearestLine(position[p], position[p + 1], position[p + 2]);
      if (!near || near.far < 1e-6 || (near.line.thigh && near.t < LEG_FROM) || !near.line.n[near.cell]) continue;
      const radius = near.line.sum[near.cell] / near.line.n[near.cell];
      if (near.far >= radius) continue;
      const by = radius / near.far - 1;
      position[p] += near.ox * by;
      position[p + 1] += near.oy * by;
      position[p + 2] += near.oz * by;
    }
  }

  function update() {
    // (The bones where this frame's pose put them: their world matrices are otherwise brought up to date as it's
    // drawn, after this, and a leg moving fast would be pushed against where it was a frame ago.)
    let top = meshes[0];
    while (top.parent) top = top.parent;
    top.updateMatrixWorld(true);
    let sum = 0;
    for (const bone of bones) {
      const e = bone.matrixWorld.elements;
      sum += e[0] * 1.3 + e[5] * 1.7 + e[10] * 1.9 + e[12] * 3.1 + e[13] * 3.7 + e[14] * 4.3 + e[1] + e[6] + e[8];
    }
    if (last !== null && Math.abs(sum - last) < STILL) return;
    last = sum;
    for (const set of skinSets) posed(set.mesh, set.bind, set.ids, set.position, set.normal, set.bindNormals);
    measureLegs();
    const cloud = skinCloud(
      skinSets.map(({ position, normal }) => ({ position, normal, keep: () => true })),
      0,
    );
    for (const { pieces, clear, loose } of worn) {
      for (const piece of pieces) {
        const { mesh, bind, ids, now, normal, pushed, bindNormals } = piece;
        const offset = mesh.geometry.attributes.drapeOffset;
        posed(mesh, bind, ids, now, normal, bindNormals);
        pushed.set(now);
        if (cloud) {
          if (loose) outOfLegs(pushed);
          keepClear(pushed, cloud, clear, CLOTH_REACH);
        }
        // (Less what the point is pushed by at rest, the first time: the cloth as it was built.)
        piece.atRest ??= Float32Array.from({ length: now.length / 3 }, (_, p) =>
          Math.hypot(
            pushed[p * 3] - now[p * 3],
            pushed[p * 3 + 1] - now[p * 3 + 1],
            pushed[p * 3 + 2] - now[p * 3 + 2],
          ),
        );
        toLocal.setFromMatrix4(mat.copy(mesh.matrixWorld).invert());
        for (let p = 0; p < now.length; p += 3) {
          off.set(pushed[p] - now[p], pushed[p + 1] - now[p + 1], pushed[p + 2] - now[p + 2]);
          const length = off.length();
          off.multiplyScalar(length > 0 ? Math.max(0, length - piece.atRest[p / 3]) / length : 0);
          for (let c = 0; c < 3; c++) pushed[p + c] = now[p + c] + off.getComponent(c);
          off.applyMatrix3(toLocal).toArray(offset.array, p);
        }
        offset.needsUpdate = true;
      }
    }
  }
  update(); // (as built, at rest: what each point is pushed by here is taken off from now on)
  return { update };
}
