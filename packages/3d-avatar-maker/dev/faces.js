// The faces page: looks drawn close up, each from the front and three-quarter view, on one sheet, under the
// maker's own lights (src/stage.js), to judge faces side by side. Open /faces on the test server; the sheet is
// kept in dev/out/ as a PNG.
//
//   /faces                          the Realistic body's ready-made looks (looks.js BUILT_IN_PRESETS)
//   /faces?looks=[{...},{...}]      looks of one's own (JSON), each over a new Realistic avatar
//   /faces?from=sweep               the same, read from dev/out/sweep.json
//   &views=front,three,side  &w=360&h=440  &name=sheet  &face=still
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
import * as THREE from "three";
import { createAvatar } from "../src/avatar.js";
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
// (As the maker's stage lights a figure: stage.js.)
scene.add(new HemisphereLight(0xeaf2ff, 0x70604e, 1.6));
const key = new DirectionalLight(0xfff2dc, 1.9);
key.position.set(2, 3.2, 4);
const fill = new DirectionalLight(0xcfe0ff, 0.5);
fill.position.set(-3, 1.5, -2);
scene.add(key, fill);
const camera = new PerspectiveCamera(22, 1, 0.01, 50);
const at = new Vector3();

/** The camera on the face: from the front, three-quarters (the avatar's right, toward the key light) or the side. */
function aim(figure, view) {
  figure.humanoid.head.getWorldPosition(at).y += 0.06;
  const distance = number("distance", 0.95);
  const turn = { front: 0, three: 0.62, side: 1.45, left: -0.62 }[view] ?? 0;
  camera.position.set(at.x + Math.sin(turn) * distance, at.y + 0.01, at.z + Math.cos(turn) * distance);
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
  const [width, height] = [number("w", 360), number("h", 440)];
  // (`columns=8`: pictures wrap after that many across, to set many looks side by side.)
  const columns = number("columns", views.length);
  const cells = looks.length * views.length;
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
    views.forEach((view, column) => {
      aim(figure, view);
      renderer.render(scene, camera);
      const cell = row * views.length + column;
      const [x, y] = [(cell % columns) * width, Math.floor(cell / columns) * (height + 18)];
      context.drawImage(renderer.domElement, x, y + 18);
      context.fillStyle = "#e8eaf0";
      context.fillText(column ? view : views.length > 1 ? `${name}: ${view}` : name, x + 4, y + 13);
    });
    // (`keep=1`: the last look stays, to try things on from the console: window.shot(name, views).)
    if (asked.get("keep") === "1" && row === looks.length - 1) {
      Object.assign(window, { figure, THREE, scene, renderer, camera });
      window.shot = async (file, shotViews = views) => {
        const canvas = document.createElement("canvas");
        canvas.width = shotViews.length * width;
        canvas.height = height;
        shotViews.forEach((view, column) => {
          aim(figure, view);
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
