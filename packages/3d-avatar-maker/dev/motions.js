// The motions page: one avatar drawn through the preview's animations (or its faces), frame by frame, on one
// sheet, to look over every animation for hands, clothes and faces that go wrong. Open /motions on the test
// server; the sheet is kept in dev/out/ as a PNG.
//
//   /motions?motions=idle,walk&frames=8&step=0.6&view=body&name=sheet
//
// `view`: body (the default), back, side, hand, feet, feet-side, feet-back, foot, foot-top, legs, hips, hips-side,
// hips-back, face, bust, bust-side, bust-back, eyes,
// eyes-side, head-side, head-back, head-top, mouth, mouth-side or mouth-below. `w` and `h` size a picture (pixels),
// and `zoom=3` brings the camera three times as close (a seam, a hem, the lashes). `faces=1` draws each
// face of the Face list in place of the animations, and `keys=aa,oh:0.5` the face's own keys, each alone.
// `hairs=bob,eve` draws the Realistic body's hair styles instead, one a row, from each of `views`.
// `look` is a look as JSON, over a new avatar's (a female build). `save=1` also saves the figure as the maker
// would, as a .glb of the sheet's name, to open on the check page (/viewer?file=/dev/out/<name>.glb).
// (`body=realistic`, which older notes give, is the only body there is.)
//
// For development only; not part of the package.
import {
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { createAvatar } from "../src/avatar.js";
import { exportGlb, exportVrm } from "../src/exporter.js";
import { animateFace, FACE_MODES, setFace } from "../src/face.js";
import { relaxedPose } from "../src/figure.js";
import { setKitBase, texturesReady } from "../src/kitfiles.js";
import { checkLook, NEUTRAL_LOOK } from "../src/looks.js";
import { motionPose, MOTIONS } from "../src/motions.js";
import { createSprings } from "../src/springs.js";

setKitBase("/kit/");
const said = document.getElementById("said");
const asked = new URLSearchParams(location.search);
const number = (name, fallback) =>
  Number.isFinite(Number(asked.get(name))) && asked.get(name) ? Number(asked.get(name)) : fallback;

const renderer = new WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = SRGBColorSpace;
renderer.setPixelRatio(1);
renderer.setClearColor(0x30343c, 1);
const scene = new Scene();
scene.add(new HemisphereLight(0xeaf2ff, 0x70604e, 1.6));
const key = new DirectionalLight(0xfff2dc, 1.9);
key.position.set(2, 3.2, 4);
scene.add(key);
const camera = new PerspectiveCamera(30, 1, 0.01, 50);
const at = new Vector3();

/** The camera on the part `view` names, as the figure stands now. */
function aim(figure, view) {
  const n = figure.humanoid;
  if (view === "hand") {
    (n.leftMiddleProximal ?? n.leftHand).getWorldPosition(at);
    camera.position.set(at.x + 0.14, at.y + 0.08, at.z + 0.4);
  } else if (view === "face") {
    n.head.getWorldPosition(at).y += 0.05;
    camera.position.set(at.x, at.y + 0.01, at.z + 0.7);
  } else if (view === "eyes" || view === "eyes-side") {
    // (The eyes close up, from the front or from the avatar's left: lashes, brows, irises, eye makeup.)
    (figure.bones.get("eye_l") ?? n.head).getWorldPosition(at);
    at.set(view === "eyes" ? 0 : at.x, at.y + 0.008, at.z);
    if (view === "eyes") camera.position.set(at.x, at.y, at.z + 0.3);
    else camera.position.set(at.x + 0.2, at.y + 0.01, at.z + 0.14);
  } else if (view === "head-side" || view === "head-back" || view === "head-top") {
    // (The head from its left front, from behind, or from above: where hair shows what's under it.)
    n.head.getWorldPosition(at).y += 0.07;
    if (view === "head-side") camera.position.set(at.x + 0.55, at.y + 0.08, at.z + 0.42);
    else if (view === "head-back") camera.position.set(at.x - 0.3, at.y + 0.12, at.z - 0.6);
    else camera.position.set(at.x + 0.12, at.y + 0.62, at.z + 0.22);
  } else if (view === "mouth" || view === "mouth-side" || view === "mouth-below") {
    // (The mouth, close: about six centimetres under the eyes. From the front, the side, or a little below.)
    (figure.bones.get("eye_l") ?? n.head).getWorldPosition(at);
    at.set(0, at.y - 0.065, at.z);
    if (view === "mouth-side") camera.position.set(at.x + 0.26, at.y, at.z + 0.12);
    else camera.position.set(at.x, at.y - (view === "mouth-below" ? 0.07 : 0), at.z + 0.28);
  } else if (view === "chin" || view === "chin-side") {
    // (The mouth, jaw and chin, close: where a beard is. From the front a little to the left, or the left side.)
    (figure.bones.get("eye_l") ?? n.head).getWorldPosition(at);
    at.set(0, at.y - 0.075, at.z);
    if (view === "chin") camera.position.set(at.x + 0.12, at.y + 0.02, at.z + 0.5);
    else camera.position.set(at.x + 0.5, at.y + 0.02, at.z + 0.08);
  } else if (view === "bust" || view === "bust-side" || view === "bust-back") {
    // (The head, shoulders and chest: where long hair lies on the body. From the front, the avatar's left, or behind.)
    n.head.getWorldPosition(at).y -= 0.12;
    if (view === "bust") camera.position.set(at.x + 0.25, at.y + 0.1, at.z + 1.35);
    else if (view === "bust-side") camera.position.set(at.x + 1.35, at.y + 0.1, at.z + 0.2);
    else camera.position.set(at.x - 0.25, at.y + 0.15, at.z - 1.35);
  } else if (view === "hips" || view === "hips-side" || view === "hips-back") {
    // (The hips and thighs, close: where a skirt or shorts move with the legs. From the front, the left, or behind.)
    n.hips.getWorldPosition(at).y -= 0.08;
    if (view === "hips") camera.position.set(at.x + 0.2, at.y + 0.1, at.z + 1.5);
    else if (view === "hips-side") camera.position.set(at.x + 1.5, at.y + 0.1, at.z + 0.2);
    else camera.position.set(at.x - 0.2, at.y + 0.1, at.z - 1.5);
  } else if (view === "feet") {
    // (The ankles and feet, close: a trouser or legging hem.)
    (n.leftFoot ?? n.hips).getWorldPosition(at);
    at.x *= 0.5;
    at.y += 0.06;
    camera.position.set(at.x + 0.25, at.y + 0.12, at.z + 1.1);
  } else if (view === "feet-side") {
    // (The left foot from its left, level with the floor: a heel and the sole on the floor.)
    (n.leftFoot ?? n.hips).getWorldPosition(at);
    at.set(at.x, 0.07, at.z + 0.04);
    camera.position.set(at.x + 0.9, 0.08, at.z);
  } else if (view === "feet-back" || view === "foot") {
    // (The feet from behind, low: heel counters and soles; or the left foot close from its front left, a little
    // above: a shoe's toe box, laces and sole edge.)
    (n.leftFoot ?? n.hips).getWorldPosition(at);
    if (view === "feet-back") {
      at.set(at.x * 0.5, 0.07, at.z);
      camera.position.set(at.x - 0.15, 0.2, at.z - 1.1);
    } else {
      at.set(at.x, 0.05, at.z + 0.07);
      camera.position.set(at.x + 0.45, 0.32, at.z + 0.6);
    }
  } else if (view === "foot-top") {
    // (The left foot from above and a little in front: a trainer's laces.)
    (n.leftFoot ?? n.hips).getWorldPosition(at);
    at.set(at.x, 0.04, at.z + 0.06);
    camera.position.set(at.x + 0.05, 0.75, at.z + 0.35);
  } else if (view === "legs") {
    n.hips.getWorldPosition(at).y *= 0.55;
    camera.position.set(at.x + 0.5, at.y + 0.2, at.z + 2.3);
  } else if (view === "side") {
    // (The whole figure from its left: how a skirt's hem trails and swings.)
    at.set(0, 0.92, 0);
    camera.position.set(4.3, 1.15, 0.3);
  } else {
    at.set(0, 0.92, 0);
    camera.position.set(0.9, 1.15, view === "back" ? -4.3 : 4.3);
  }
  camera.lookAt(at);
}

async function main() {
  const body = "realistic";
  const look = checkLook({ ...NEUTRAL_LOOK, realShape: { gender: 1 }, ...JSON.parse(asked.get("look") ?? "{}") });
  if (asked.get("hairs") || asked.get("beards")) return hairSheet(look, body);
  const figure = await createAvatar(look, "Sheet", "auto");
  scene.add(figure.object);
  globalThis.sheetFigure = figure; // (to look at from the browser's console)
  // (`detail=0`: the Realistic body's clothes without their detail pictures, to tell what they draw from the cloth's shape.)
  if (asked.get("detail") === "0")
    for (const mesh of figure.meshes)
      if (mesh.name.startsWith("cloth-")) {
        mesh.material.bumpMap = null;
        mesh.material.aoMap = null;
        mesh.material.onBeforeCompile = () => {};
        mesh.material.customProgramCacheKey = () => "plain";
        mesh.material.needsUpdate = true;
      }
  relaxedPose(figure, 0);
  const springs = createSprings(figure); // (hair, hanging cloth, the bust and a tail, as in the preview)
  await texturesReady();
  await new Promise((resolve) => setTimeout(resolve, 500));

  // (`keys`: the face's own keys, each alone, as "aa,oh:0.5": a mouth shape a talking avatar passes through.)
  const keys =
    asked
      .get("keys")
      ?.split(",")
      .map((entry) => entry.split(":")) ?? null;
  const faces = asked.get("faces") === "1" || !!keys;
  const view = asked.get("view") ?? (faces ? "face" : "body");
  const frames = faces ? 1 : number("frames", 8);
  const step = number("step", 0.6);
  const from = number("from", 0.3);
  const rows = keys
    ? keys.map(([key, weight = "1"]) => [{ [key]: Number(weight) }, `${key} ${weight}`])
    : faces
      ? FACE_MODES.filter(([mode]) => mode !== "lively" && mode !== "talking")
      : MOTIONS.filter(([id]) => !asked.get("motions") || asked.get("motions").split(",").includes(id));
  const [width, height] = [
    number("w", view === "body" || view === "back" ? 200 : 260),
    number("h", view === "face" ? 260 : 320),
  ];
  // (Faces go across; animations go down, their frames across.)
  const across = faces ? rows.length : frames;
  const down = faces ? 1 : rows.length;
  const sheet = document.createElement("canvas");
  sheet.width = across * width;
  sheet.height = down * (height + 18);
  const context = sheet.getContext("2d");
  context.fillStyle = "#14161a";
  context.fillRect(0, 0, sheet.width, sheet.height);
  context.font = "12px system-ui, sans-serif";
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = 30 / number("zoom", 1);
  camera.updateProjectionMatrix();
  rows.forEach(([id, label], row) => {
    let played = 0;
    if (!faces) {
      motionPose(figure, id, 0);
      springs?.reset();
    }
    for (let frame = 0; frame < frames; frame++) {
      const seconds = from + frame * step;
      if (faces) {
        relaxedPose(figure, 0);
        if (keys) setFace(figure, id);
        else animateFace(figure, id, 0, null, true);
      } else {
        // (Played through at 30 frames a second, so the springs are where the preview would have them.)
        for (; played < seconds; played += 1 / 30) {
          motionPose(figure, id, played);
          springs?.step(1 / 30);
        }
        motionPose(figure, id, seconds);
        springs?.step(1 / 30);
        animateFace(figure, "still", 0, null, true);
      }
      figure.liveDrape?.(); // (the hair over the body as it is now, as the preview has it)
      aim(figure, view);
      renderer.render(scene, camera);
      const [x, y] = faces ? [row * width, 0] : [frame * width, row * (height + 18)];
      context.drawImage(renderer.domElement, x, y + 18);
      context.fillStyle = "#e8eaf0";
      context.fillText(
        faces ? label : frame ? `${seconds.toFixed(1)} s` : `${id}: ${label}`.slice(0, 34),
        x + 4,
        y + 13,
      );
    }
  });
  const name = `${asked.get("name") ?? `motions-${body}-${view}`}.png`;
  const blob = await new Promise((resolve) => sheet.toBlob(resolve, "image/png"));
  await fetch(`/dev/out/${name}`, { method: "POST", body: blob });
  said.textContent = `Kept ${name} in dev/out/.`;
  document.body.append(sheet);
  window.sheetFigure = figure; // (to look into from the console)
  // (`save=1`: the figure as last drawn saved as the maker saves it, beside the sheet, for the check page; `save=vrm`
  // as a VRM.)
  if (asked.get("save")) {
    const vrm = asked.get("save") === "vrm";
    const { bytes } = vrm ? await exportVrm(figure, { look }) : await exportGlb(figure, { look });
    await fetch(`/dev/out/${name.replace(/\.png$/u, vrm ? ".vrm" : ".glb")}`, { method: "POST", body: bytes });
  }
  window.sheetDone = name;
}

/**
 * `hairs=bob,eve`: the Realistic body's hair styles side by side, one a row, from each of `views` (bust,
 * bust-side and bust-back unless said), standing relaxed with the springs settled. `beards=full,goatee`: its
 * beards the same way (chin, chin-side and face unless said), and `keys=aa` with them: that face as well.
 */
async function hairSheet(look, body) {
  const beards = !!asked.get("beards");
  const field = beards ? "realBeard" : "realHair";
  const styles = asked.get(beards ? "beards" : "hairs").split(",");
  const views = (asked.get("views") ?? (beards ? "chin,chin-side,face" : "bust,bust-side,bust-back")).split(",");
  const face = asked.get("keys")?.split(":");
  const [width, height] = [number("w", 300), number("h", 320)];
  const sheet = document.createElement("canvas");
  sheet.width = views.length * width;
  sheet.height = styles.length * (height + 18);
  const context = sheet.getContext("2d");
  context.fillStyle = "#14161a";
  context.fillRect(0, 0, sheet.width, sheet.height);
  context.font = "12px system-ui, sans-serif";
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  for (const [row, style] of styles.entries()) {
    const figure = await createAvatar(checkLook({ ...look, [field]: style }), "Sheet", "auto");
    scene.add(figure.object);
    relaxedPose(figure, 0);
    const springs = createSprings(figure);
    await texturesReady();
    await new Promise((resolve) => setTimeout(resolve, 300));
    for (let frame = 0; frame < 60; frame++) springs?.step(1 / 30);
    figure.liveDrape?.();
    animateFace(figure, "still", 0, null, true);
    if (face) setFace(figure, { [face[0]]: Number(face[1] ?? 1) });
    for (const [column, view] of views.entries()) {
      aim(figure, view);
      renderer.render(scene, camera);
      context.drawImage(renderer.domElement, column * width, row * (height + 18) + 18);
    }
    context.fillStyle = "#e8eaf0";
    context.fillText(style, 4, row * (height + 18) + 13);
    scene.remove(figure.object);
    figure.dispose();
  }
  const name = `${asked.get("name") ?? `hairs-${body}`}.png`;
  const blob = await new Promise((resolve) => sheet.toBlob(resolve, "image/png"));
  await fetch(`/dev/out/${name}`, { method: "POST", body: blob });
  said.textContent = `Kept ${name} in dev/out/.`;
  document.body.append(sheet);
  window.sheetDone = name;
}

main().catch((error) => {
  said.textContent = `Couldn't make the sheet: ${error?.message ?? error}`;
  window.sheetDone = `failed: ${error?.message ?? error}`;
});
