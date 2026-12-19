// The faces page: looks drawn close up, each from the front and three-quarter view, on one sheet, under the
// maker's own lights (src/stage.js), to judge faces side by side. Open /faces on the test server; the sheet is
// kept in dev/out/ as a PNG.
//
//   /faces                          the Realistic body's ready-made looks (looks.js BUILT_IN_PRESETS)
//   /faces?looks=[{...},{...}]      looks of one's own (JSON), each over a new Realistic avatar
//   /faces?from=sweep               the same, read from dev/out/sweep.json
//   &views=front,three,side,back,under,underback  &w=360&h=440  &name=sheet  &face=still
//   &distance=4&drop=0.7  the camera further off and lower, on the body (metres)
//   &saved=1      beside each, the avatar saved as a GLB (exporter.js) and read back with three's GLTFLoader,
//                 to see that the file looks as the maker shows it; &saved=vrm, saved as a VRM and read back with
//                 three-vrm's loader, as the Engine's VRM model reads it (the Look tab's toon shading with it)
//   &at=hand_r    the camera on that bone of the figure (with &distance), not the face
//   &lights=engine  the Engine's 3D Avatars lighting (dev/viewer.js) in place of the maker's
//
// For development only; not part of the package.
import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createAvatar } from "../src/avatar.js";
import { VRMLoaderPlugin } from "@pixiv/three-vrm";
import { exportGlb, exportVrm } from "../src/exporter.js";
import { animateFace } from "../src/face.js";
import { relaxedPose } from "../src/figure.js";
import { setKitBase, texturesReady } from "../src/kitfiles.js";
import { BUILT_IN_PRESETS, checkLook, NEUTRAL_LOOK, REALISTIC } from "../src/looks.js";

setKitBase("/kit/");
const said = document.getElementById("said");
const asked = new URLSearchParams(location.search);
const number = (name, fallback) =>
  asked.get(name) && Number.isFinite(Number(asked.get(name))) ? Number(asked.get(name)) : fallback;

const renderer = new WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.outputColorSpace = SRGBColorSpace;
renderer.setPixelRatio(1);
renderer.setClearColor(0x30343c, 1);
const scene = new Scene();
if (asked.get("lights") === "engine") {
  // (As the Engine's 3D Avatars agent lights one: dev/viewer.js.)
  const light = new DirectionalLight(0xffffff, Math.PI);
  light.position.set(1, 1, 1).normalize();
  scene.add(light, new AmbientLight(0xffffff, 0.4));
} else {
  // (As the maker's stage lights a figure: stage.js.)
  scene.add(new HemisphereLight(0xeaf2ff, 0x70604e, 1.6));
  const key = new DirectionalLight(0xfff2dc, 1.9);
  key.position.set(2, 3.2, 4);
  const fill = new DirectionalLight(0xcfe0ff, 0.5);
  fill.position.set(-3, 1.5, -2);
  scene.add(key, fill);
}
const camera = new PerspectiveCamera(22, 1, 0.01, 50);
const at = new Vector3();

/** The bone named `name` in the skeleton `bone` is in (searched from its topmost parent). */
function findBone(bone, name) {
  let top = bone;
  while (top.parent) top = top.parent;
  return top.getObjectByName(name);
}

/** The camera on the face: from the front, three-quarters (the avatar's right, toward the key light) or the side. */
function aim(head, view) {
  // (`at=<bone>`: aimed at that bone of the figure instead, e.g. hand_r: head.parent is the skeleton's root.)
  const bone = asked.get("at") ? findBone(head, asked.get("at")) : null;
  if (bone) bone.getWorldPosition(at).y -= number("drop", 0);
  else head.getWorldPosition(at).y += 0.06 - number("drop", 0);
  const distance = number("distance", 0.95);
  const turn =
    { front: 0, three: 0.62, side: 1.45, left: -0.62, back: Math.PI, under: 0.35, underback: 2.8 }[view] ?? 0;
  // (`under` and `underback`: from low down, looking up between the legs, in front and behind.)
  const low = view.startsWith("under") ? 0.8 : 0;
  const along = Math.sqrt(1 - low * low) * distance;
  camera.position.set(at.x + Math.sin(turn) * along, at.y + 0.01 - low * distance, at.z + Math.cos(turn) * along);
  camera.lookAt(at);
}

async function main() {
  // (`from=sweep`: the looks from dev/out/sweep.json, for lists too long for the address.)
  const listed = asked.get("from")
    ? await (await fetch(`/dev/out/${asked.get("from")}.json`)).text()
    : asked.get("looks");
  const looks = listed
    ? JSON.parse(listed).map((look, i) => ({ name: look.name ?? `look ${i + 1}`, look }))
    : BUILT_IN_PRESETS.filter((preset) => preset.look.body === REALISTIC);
  const views = (asked.get("views") ?? "front,three").split(",");
  const saved = asked.get("saved") === "1" || asked.get("saved") === "vrm";
  const asVrm = asked.get("saved") === "vrm";
  const shown = saved ? views.flatMap((view) => [view, `${view}, saved file`]) : views;
  const [width, height] = [number("w", 360), number("h", 440)];
  // (`columns=8`: pictures wrap after that many across, to set many looks side by side.)
  const columns = number("columns", shown.length);
  const cells = looks.length * shown.length;
  const sheet = document.createElement("canvas");
  sheet.width = Math.min(columns, cells) * width;
  sheet.height = Math.ceil(cells / columns) * (height + 18);
  const context = sheet.getContext("2d");
  context.fillStyle = "#14161a";
  context.fillRect(0, 0, sheet.width, sheet.height);
  context.font = "13px system-ui, sans-serif";
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  for (const [row, { name, look }] of looks.entries()) {
    said.textContent = `Drawing ${name}…`;
    const figure = await createAvatar(
      checkLook({ ...NEUTRAL_LOOK, body: REALISTIC, realShape: { gender: 1 }, ...look }),
      "Sheet",
      "auto",
    );
    scene.add(figure.object);
    await texturesReady();
    await new Promise((resolve) => setTimeout(resolve, 300));
    relaxedPose(figure, 0);
    animateFace(figure, asked.get("face") ?? "still", 0, null, true);
    figure.object.updateMatrixWorld(true);
    // (The saved file: written as the Save tab writes it, read back as another app would, in the same place.)
    let file = null;
    if (saved) {
      const { bytes } = asVrm
        ? await exportVrm(figure, { look: figure.avatar, name, terms: {} })
        : await exportGlb(figure, { look: figure.avatar, name });
      const loader = new GLTFLoader();
      if (asVrm) loader.register((parser) => new VRMLoaderPlugin(parser));
      const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), "");
      file = gltf.userData.vrm?.scene ?? gltf.scene;
      // (A VRM rests in a T-pose with its arms level; the face is what's compared, and stands the same.)
      relaxedPose(figure, 0);
      animateFace(figure, asked.get("face") ?? "still", 0, null, true);
    }
    shown.forEach((view, column) => {
      const fromFile = view.endsWith("saved file");
      figure.object.visible = !fromFile;
      if (file) file.visible = fromFile;
      if (fromFile) scene.add(file);
      aim(fromFile ? file.getObjectByName("Head") : figure.humanoid.head, view.replace(", saved file", ""));
      renderer.render(scene, camera);
      if (fromFile) scene.remove(file);
      const cell = row * shown.length + column;
      const [x, y] = [(cell % columns) * width, Math.floor(cell / columns) * (height + 18)];
      context.drawImage(renderer.domElement, x, y + 18);
      context.fillStyle = "#e8eaf0";
      context.fillText(column ? view : shown.length > 1 ? `${name}: ${view}` : name, x + 4, y + 13);
    });
    figure.object.visible = true;
    file?.traverse((part) => {
      part.geometry?.dispose();
      for (const material of [part.material].flat().filter(Boolean)) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
    });
    // (`keep=1`: the last look stays, to try things on from the console: window.shot(name, views).)
    if (asked.get("keep") === "1" && row === looks.length - 1) {
      Object.assign(window, { figure, THREE, scene, renderer, camera, exportGlb, GLTFLoader });
      window.shot = async (file, shotViews = views) => {
        const canvas = document.createElement("canvas");
        canvas.width = shotViews.length * width;
        canvas.height = height;
        shotViews.forEach((view, column) => {
          aim(figure.humanoid.head, view);
          renderer.render(scene, camera);
          canvas.getContext("2d").drawImage(renderer.domElement, column * width, 0);
        });
        const shotBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        await fetch(`/dev/out/${file}.png`, { method: "POST", body: shotBlob });
        return file;
      };
      continue;
    }
    scene.remove(figure.object);
    figure.dispose();
  }
  const file = `${asked.get("name") ?? "faces"}.png`;
  const blob = await new Promise((resolve) => sheet.toBlob(resolve, "image/png"));
  await fetch(`/dev/out/${file}`, { method: "POST", body: blob });
  said.textContent = `Kept ${file} in dev/out/.`;
  document.body.append(sheet);
  window.sheetDone = file;
}

main().catch((error) => {
  said.textContent = `Failed: ${error.stack ?? error}`;
  window.sheetDone = "failed";
});
