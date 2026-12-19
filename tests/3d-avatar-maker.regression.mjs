// 3D Avatar Maker (packages/3d-avatar-maker): avatars of its one body, the Realistic body (realistic.js), built
// in Node from the kit files on disk (pictures stubbed), and saved as .glb and .vrm files that are then read
// back. Checks that a look is checked as it should be (an old one too), that a built figure stands on the floor
// on a full humanoid skeleton, that a saved file holds only what is drawn, names its bones as Marinara Engine's
// 3D Avatars agent reads them, needs no glTF extension the Engine refuses, and gives back the look it was made
// from; and the face, the motions, the Generate tab, the parts that move on springs and the Look tab's toon
// shading, saved in a VRM as MToon.
// Run: node tests/3d-avatar-maker.regression.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Box3, Color, Matrix4, Quaternion, Vector3 } from "three";

const kitRoot = join(dirname(fileURLToPath(import.meta.url)), "../packages/3d-avatar-maker/kit");
const packagesRoot = join(dirname(fileURLToPath(import.meta.url)), "../packages");
// (The accessory and clothing packs, as the Engine would list and serve them installed: packs.js.)
const PACK_ID = "3d-avatar-maker-wardrobe-accessories";
const CLOTHES_ID = "3d-avatar-maker-wardrobe-clothes";
const packManifest = async (id = PACK_ID) =>
  JSON.parse(await readFile(join(packagesRoot, id, "manifest.json"), "utf8"));
globalThis.fetch = async (url) => {
  const path = String(url).split("?")[0];
  if (path === "/api/capability-packages/installed")
    return new Response(
      JSON.stringify(
        await Promise.all(
          [PACK_ID, CLOTHES_ID].map(async (id) => ({
            id,
            version: "test",
            status: "active",
            manifest: await packManifest(id),
          })),
        ),
      ),
    );
  const asset = /^\/api\/capability-packages\/([a-z0-9-]+)\/assets\/(.+)$/u.exec(path);
  if (asset) {
    try {
      return new Response(await readFile(join(packagesRoot, asset[1], asset[2])), { status: 200 });
    } catch {
      return new Response("missing", { status: 404 });
    }
  }
  const name = String(url).split("/kit/")[1]?.split("?")[0];
  try {
    return new Response(await readFile(join(kitRoot, name)), { status: 200 });
  } catch {
    return new Response("missing", { status: 404 });
  }
};
// A picture that "loads" at once, two pixels square: nothing here draws one.
const image = () => ({
  width: 2,
  height: 2,
  complete: true,
  style: {},
  setAttribute() {},
  removeEventListener() {},
  addEventListener(type, heard) {
    if (type === "load") queueMicrotask(() => heard.call(this));
  },
});
globalThis.document = { createElementNS: image, createElement: image };
// three's exporter reads its finished file through a FileReader, which Node doesn't have.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
};

const { avatarChoices, createAvatar } = await import("../packages/3d-avatar-maker/src/avatar.js");
const { exportGlb, lookInGlb, readGlb, slimGeometry, writeGlb } =
  await import("../packages/3d-avatar-maker/src/exporter.js");
const { relaxedPose, restPose, tPose } = await import("../packages/3d-avatar-maker/src/figure.js");
const { HUMANOID_BONES, setKitBase } = await import("../packages/3d-avatar-maker/src/kitfiles.js");
const looks = await import("../packages/3d-avatar-maker/src/looks.js");
const { checkLook, HAIR_COLOURS, NEUTRAL_LOOK, REALISTIC } = looks;
setKitBase("http://kit.test/kit/");

// ── The maker's own clothes and the clothing pack's (wardrobe.js): before the packs are read ──
{
  const wardrobe = await import("../packages/3d-avatar-maker/src/wardrobe.js");
  const { wornOf } = await import("../packages/3d-avatar-maker/src/realistic-clothes.js");
  const { readdirSync } = await import("node:fs");
  const kitGarments = readdirSync(join(kitRoot, "avatar")).filter((name) => wardrobe.GARMENT_FILE.test(name));
  const packGarments = readdirSync(join(packagesRoot, CLOTHES_ID, "garments"));
  assert.deepEqual(
    kitGarments.sort(),
    [...wardrobe.MAKER_FILES].sort(),
    "the kit has the maker's own garment files, no more",
  );
  assert.ok(
    packGarments.every((name) => !wardrobe.MAKER_FILES.has(name)),
    "the clothing pack holds none of the maker's own garment files",
  );
  const all = new Set([...kitGarments, ...packGarments]);
  for (const preset of looks.REALISTIC_GARMENTS.presets) {
    const files = wardrobe.garmentFiles(preset.family, looks.wornOptions(preset), preset.fabric);
    assert.ok(
      files.every((name) => all.has(name)),
      `${preset.name}: its files are in the maker or the pack (${files.filter((name) => !all.has(name))})`,
    );
  }
  // (Without the pack: only the maker's own, each in its own fabric and choices where the pack's are asked for.)
  const slotsOf = (look) => wornOf(checkLook(look)).map(({ slot, name }) => `${slot}:${name}`);
  assert.deepEqual(
    slotsOf({ realWear: { top: { item: "fitted_tee" }, bottom: { item: "pleated_midi_skirt" } } }),
    ["top:fitted_tee"],
    "without the clothing pack, its skirt isn't worn",
  );
  const [tee] = wornOf(checkLook({ realWear: { top: { item: "fitted_tee", fabric: "lace" } } }));
  assert.equal(tee.fabric[0], "jersey", "without the pack, a fabric of its is worn as the garment's own");
  const [jeans] = wornOf(checkLook({ realWear: { bottom: { item: "skinny_jeans", options: { legs: "bootcut" } } } }));
  assert.equal(jeans.variant.file, "pants-skinny", "without the pack, a leg shape of its is worn as the garment's own");
  assert.ok(!wardrobe.presetOffered("pleated_midi_skirt") && wardrobe.presetOffered("leggings"));
  // (With it: every garment, its files lent from the pack.)
  const { loadPacks } = await import("../packages/3d-avatar-maker/src/packs.js");
  await loadPacks();
  const { urlOf } = await import("../packages/3d-avatar-maker/src/kitfiles.js");
  assert.ok(wardrobe.presetOffered("pleated_midi_skirt"), "with the clothing pack, its garments are offered");
  assert.equal(
    urlOf("realistic-cloth-skirt-pleated.pack.png").split("?")[0],
    `/api/capability-packages/${CLOTHES_ID}/assets/garments/realistic-cloth-skirt-pleated.pack.png`,
    "a pack garment's file is loaded from the pack",
  );
  assert.deepEqual(
    slotsOf({ realWear: { top: { item: "fitted_tee" }, bottom: { item: "pleated_midi_skirt" } } }).sort(),
    ["bottom:pleated_midi_skirt", "top:fitted_tee"],
    "with the clothing pack, its skirt is worn",
  );
}

// The bones the Engine's avatar poses turn; it refuses a model without the first seven
// (Marinara Engine, packages/shared/src/utils/avatar-humanoid-bones.ts, AVATAR_REQUIRED_HUMANOID_BONES).
const ENGINE_REQUIRED = ["hips", "spine", "head", "leftUpperArm", "leftLowerArm", "rightUpperArm", "rightLowerArm"];
const VRM_REQUIRED = [
  ...ENGINE_REQUIRED,
  ...[
    "leftHand",
    "rightHand",
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ],
];

// ── A look saved for the MakeHuman bodies the maker had before opens on the Realistic body ──
{
  const old = checkLook({ body: "male", hairColour: 6, height: 1.1 });
  assert.equal(old.body, REALISTIC, "an old male look opens on the Realistic body");
  assert.equal(old.realShape.gender, -1, "as a male build");
  assert.equal(old.hairTint, HAIR_COLOURS[6][0], "its hair colour from the old list kept as a colour");
  assert.equal(old.height, 1.1, "and its height");
  assert.equal(checkLook({ body: "female" }).realShape.gender, 1, "an old female look opens as a female build");
  assert.deepEqual(
    checkLook({ body: "female", realShape: { gender: -0.5, fat: 0.4 } }).realShape,
    { gender: -0.5, fat: 0.4 },
    "a look with its own sliders keeps them",
  );
  const dropped = checkLook({ body: "female", shape: { jaw: 1 }, clothes: ["boots"], hair: "long", race: "elf" });
  for (const field of ["shape", "clothes", "hair", "race"])
    assert.equal(dropped[field], undefined, `an old look's ${field} is left out`);
  assert.equal(checkLook({}).body, REALISTIC, "every look is the Realistic body's");
}

// ── Races: a start made of the sliders and colours, each put back by the next race picked ──
{
  const { RACES, RACE_SHAPES, racePatch, SKIN_TINT_USUAL } = looks;
  const man = { realShape: { gender: -1 } };
  for (const [value, , , sets] of RACES) {
    const patch = racePatch(value, man);
    const look = checkLook({ ...man, ...patch, realShape: { ...man.realShape, ...patch.realShape } });
    for (const [key, at] of Object.entries(sets.shape ?? {}))
      assert.equal(look.realShape[key], at, `${value}: its ${key} is within the slider's range`);
    assert.equal(look.height ?? 1, sets.height ?? 1, `${value}: its height`);
    assert.equal(look.colours?.skin, sets.skin, `${value}: its skin's colour`);
    assert.equal(look.realRace, value === "human" ? undefined : value, `${value}: kept as the race picked`);
  }
  assert.equal(racePatch("dwarf", man).realBeard, "long", "a dwarf man is given a beard");
  assert.equal(racePatch("dwarf", { ...man, realBeard: "goatee" }).realBeard, undefined, "but keeps his own");
  assert.equal(racePatch("dwarf", { realShape: { gender: 1 } }).realBeard, undefined, "and a dwarf woman has none");
  const human = racePatch("human", man);
  for (const key of RACE_SHAPES) assert.equal(human.realShape[key], undefined, `Human puts ${key} back`);
  assert.deepEqual([human.height, human.colours.skin], [1, undefined], "and the height and skin's colour");
  assert.equal(racePatch("martian"), null, "no such race");
  assert.equal(checkLook({ realRace: "martian" }).realRace, undefined, "an unknown race is left out");
  const tinted = checkLook({ colours: { skin: 0x9e2a24 }, realSkinTint: 3 });
  assert.deepEqual([tinted.colours.skin, tinted.realSkinTint], [0x9e2a24, 1], "a skin colour, as much as 1 at most");
  // (The colour is over the skin, not the painted underwear; the blood under it shows that much less.)
  const { paintsOf } = await import("../packages/3d-avatar-maker/src/realistic.js");
  const red = { realShape: { gender: 1 }, colours: { skin: 0x9e2a24 } };
  const masks = (look) => paintsOf("torso", look, new Color()).map((paint) => paint.mask);
  assert.ok(masks(red).includes("made-bare-torso-female"), "the skin's colour misses the underwear");
  assert.ok(masks({ ...red, realBare: true }).includes("made-all"), "and is everywhere with none");
  const warmth = (look) => paintsOf("arms", look, new Color()).find((paint) => paint.colour !== "#9e2a24")?.strength;
  assert.ok(warmth(red) < warmth({}) * (1 - SKIN_TINT_USUAL) + 1e-6, "the flush shows less under it");
}

// ── Stubble in a look ──
{
  const { STUBBLE, STUBBLE_DENSITY } = looks;
  // Stubble: none unless chosen, one of its shapes, its density within 0 and 1 (missing: the usual), a colour
  // of its own or none.
  assert.equal(checkLook({ realShape: { gender: -1 } }).stubble, undefined, "no stubble unless chosen");
  assert.deepEqual(checkLook({ stubble: { shape: "light" } }).stubble, { shape: "light", density: STUBBLE_DENSITY });
  assert.deepEqual(checkLook({ stubble: { shape: "heavy", density: 3, colour: 0x111111 } }).stubble, {
    shape: "heavy",
    density: 1,
    colour: 0x111111,
  });
  assert.equal(checkLook({ stubble: { shape: "short", density: -2 } }).stubble.density, 0, "density at least 0");
  assert.equal(checkLook({ stubble: { shape: "goatee", density: 0.12345 } }).stubble.density, 0.123, "rounded");
  for (const bad of [{ shape: "beard" }, { density: 0.5 }, "light", { shape: "light", colour: "red" }])
    assert.ok(
      !checkLook({ stubble: bad }).stubble || checkLook({ stubble: bad }).stubble.colour === undefined,
      `refused: ${JSON.stringify(bad)}`,
    );
  assert.equal(STUBBLE.length, 5, "light and heavy stubble, moustache and goatee shadows, a short beard");
}

// ── The hair's colouring and length in a look: checked and bounded ──
{
  const { HAIR_DYES, HAIR_LENGTHS, REALISTIC_HAIR, hairLengthShare } = looks;
  assert.equal(checkLook({ realHair: "eve" }).hairDye, undefined, "one colour unless chosen");
  assert.equal(checkLook({ hairDye: { style: "solid", colour: 0x123456 } }).hairDye, undefined, "one colour is none");
  assert.deepEqual(checkLook({ hairDye: { style: "ombre" } }).hairDye, { style: "ombre" }, "a style alone");
  assert.deepEqual(
    checkLook({ hairDye: { style: "highlights", colour: 0xffeeaa, colour3: 0x221100, amount: 3 } }).hairDye,
    { style: "highlights", colour: 0xffeeaa, colour3: 0x221100, amount: 1 },
    "its colours and its amount, at most 1",
  );
  assert.equal(checkLook({ hairDye: { style: "tips", amount: -1 } }).hairDye.amount, 0, "amount at least 0");
  assert.equal(
    checkLook({ hairDye: { style: "half", colour3: 0x112233 } }).hairDye.colour3,
    undefined,
    "a third colour only where it has one",
  );
  for (const bad of [{ style: "rainbow" }, "ombre", { colour: 0x112233 }, { style: "tips", colour: "pink" }])
    assert.ok(
      !checkLook({ hairDye: bad }).hairDye || checkLook({ hairDye: bad }).hairDye.colour === undefined,
      `refused: ${JSON.stringify(bad)}`,
    );
  for (const [style, , says, how] of HAIR_DYES) {
    assert.ok(says && (style === "solid" || Number.isInteger(how.colour)), `${style}: says what it is, has a colour`);
    if (how.amount)
      assert.ok(how.amount.says && how.amount.ends.length === 2, `${style}: its slider says what it does`);
  }
  // Its length: -1 to 1 on its style's own range, 0 as made and left out.
  assert.equal(checkLook({ hairLength: 4 }).hairLength, 1, "length at most 1");
  assert.equal(checkLook({ hairLength: -4 }).hairLength, -1, "length at least -1");
  assert.equal(checkLook({ hairLength: 0 }).hairLength, undefined, "as made is left out");
  assert.equal(checkLook({ hairLength: "long" }).hairLength, undefined, "a length is a number");
  for (const [style] of REALISTIC_HAIR) {
    const range = HAIR_LENGTHS[style];
    if (!range) {
      assert.equal(hairLengthShare(style, 1), 1, `${style}: one length`);
      continue;
    }
    assert.ok(range[0] < 1 && range[1] > 1 && ["root", "hang"].includes(range[2]), `${style}: a range about as made`);
    assert.ok(Math.abs(hairLengthShare(style, -1) - range[0]) < 1e-9, `${style}: shortest at -1`);
    assert.ok(Math.abs(hairLengthShare(style, 1) - range[1]) < 1e-9, `${style}: longest at 1`);
    assert.equal(hairLengthShare(style, 0), 1, `${style}: as made at 0`);
  }
  assert.ok(
    HAIR_LENGTHS.pixie[1] < 2 && HAIR_LENGTHS.eve[0] < 0.6,
    "a pixie stays short, long hair cuts to the shoulders",
  );
}

// ── Makeup in a look: checked, bounded, and its presets ──
{
  const { MAKEUP_LAYERS, MAKEUP_MOST, MAKEUP_PRESETS, makeupPreset, readRealisticDesign } = looks;
  assert.equal(checkLook({ realShape: { gender: 1 } }).makeup, undefined, "no makeup unless chosen");
  const checked = checkLook({
    makeup: {
      eyeshadow: { colour: 0x4577bc, amount: 2.7 }, // too strong: the strongest there is
      eyeliner: { colour: 0x050505, amount: 0.12345 }, // rounded
      blush: { colour: 0xe584b2, amount: -0.3 }, // below none: none
      lipstick: { amount: 1.6 }, // stronger than it's usually worn
      glitter: { colour: 0xffffff, amount: 1 }, // not a layer
    },
  });
  assert.deepEqual(checked.makeup, {
    eyeshadow: { colour: 0x4577bc, amount: MAKEUP_MOST },
    eyeliner: { colour: 0x050505, amount: 0.123 },
    lipstick: { amount: 1.6 },
  });
  for (const bad of [
    { eyeshadow: { colour: "blue", amount: 0.5 } },
    { eyeshadow: { colour: 0x1000000, amount: 0.5 } },
    { eyeshadow: { colour: 0x4577bc } },
    { eyeshadow: { colour: 0x4577bc, amount: "0.5" } },
    { eyeshadow: { colour: 0x4577bc, amount: 0 } },
    { eyeshadow: [0x4577bc, 0.5] },
    { lipstick: { amount: Number.NaN } },
  ])
    assert.equal(checkLook({ makeup: bad }).makeup, undefined, `refused: ${JSON.stringify(bad)}`);
  // The AI's design writes colours as "#rrggbb".
  assert.deepEqual(readRealisticDesign({ makeup: { blush: { colour: "#e584b2", amount: 0.5 } } }).makeup, {
    blush: { colour: 0xe584b2, amount: 0.5 },
  });
  // Every preset is in range, and a look keeps it as it is.
  assert.ok(MAKEUP_PRESETS.length >= 7, `ready-made makeup to choose from (${MAKEUP_PRESETS.length})`);
  const layerNames = MAKEUP_LAYERS.map(([layer]) => layer);
  for (const [value, label, layers] of MAKEUP_PRESETS) {
    assert.ok(label && Object.keys(layers).length, `${value}: has a label and makeup`);
    for (const [layer, entry] of Object.entries(layers)) {
      if (layer === "lips") {
        assert.ok(Number.isInteger(entry) && entry >= 0 && entry <= 0xffffff, `${value}: its lips are a colour`);
        continue;
      }
      assert.ok(layerNames.includes(layer), `${value}: ${layer} is a layer`);
      const [colour, amount] = entry;
      assert.ok(Number.isInteger(colour) && colour >= 0 && colour <= 0xffffff, `${value}: its ${layer} is a colour`);
      assert.ok(amount > 0 && amount <= 1, `${value}: its ${layer} strength is in range (${amount})`);
    }
    const { makeup, lips } = makeupPreset(value);
    assert.deepEqual(checkLook({ makeup }).makeup, makeup, `${value}: kept as it is`);
    assert.equal(lips, layers.lips);
  }
}

// ── The sliders' ranges (realistic-reach.json), and a model's answer read strictly ──
{
  const { REALISTIC_SHAPES, SHAPE_RANGE, SHAPE_REACH_MM, readRealisticDesign } = looks;
  const reach = JSON.parse(
    await readFile(
      join(dirname(fileURLToPath(import.meta.url)), "../packages/3d-avatar-maker/src/realistic-reach.json"),
      "utf8",
    ),
  );
  // Every slider has its reach, from 1 (its key's own end) to 3; the face's weak ones run further, the body's keep
  // theirs but for the bust; and the reach measured matches the body's keys now (dev/reach.mjs, after a rebuild).
  const kitfiles = await import("../packages/3d-avatar-maker/src/kitfiles.js");
  const body = await kitfiles.load("realistic-body.pack.png");
  for (const [key, , tab, , , both, group] of REALISTIC_SHAPES) {
    const { reach: times, mm } = reach[key] ?? {};
    assert.ok(times >= 1 && times <= 3, `${key}: its track runs 1 to 3 times its key (${times})`);
    assert.deepEqual(SHAPE_RANGE[key], [both ? -times : 0, times], `${key}: its range`);
    // (And the head's size, made by the maker, not in the body's file: its track twice its key, 0.6 to 1.4 times.)
    if (key === "head_size") {
      assert.deepEqual([times, mm], [2, 100], "head_size: as dev/reach.mjs makes it");
      continue;
    }
    if (tab === "body" && key !== "breasts") assert.equal(times, 1, `${key}: a body slider keeps its key's end`);
    if (group === "Features" || group === "Fantasy") assert.equal(times, 1, `${key}: keeps its key's end`);
    let furthest = 0;
    for (const mesh of body.meshes) {
      const packed = mesh.morphs?.[key];
      if (!packed) continue;
      const delta = kitfiles.view(Int16Array, packed.delta);
      for (let i = 0; i < delta.length; i += 3) {
        const d = [0, 1, 2].map((c) => (delta[i + c] / (packed.q ?? 32767)) * packed.d[c]);
        furthest = Math.max(furthest, Math.hypot(...d));
      }
    }
    assert.ok(Math.abs(furthest * times * 1000 - mm) < 0.2, `${key}: its reach is measured on the body as it is`);
    assert.equal(SHAPE_REACH_MM[key], mm);
    // (Bar the eye's tilt and inner corners, held to about 4 mm by hand in dev/reach.mjs: further, the lids come
    // away from the eyeball.)
    if (tab === "face" && times > 1 && !["eye_tilt", "inner_corners"].includes(key))
      assert.ok(mm >= 5.9 || times === 3, `${key}: its end shows (${mm} mm)`);
  }
  assert.equal(SHAPE_RANGE.breasts[1], 2, "the bust can be larger than its key's end");
  // A value within its range is kept as it is (a look made before reads the same); past it, held at its end.
  assert.deepEqual(checkLook({ realShape: { nose_width: 2.2, breasts: 1.5, jaw: -0.4 } }).realShape, {
    nose_width: 2.2,
    breasts: 1.5,
    jaw: -0.4,
  });
  assert.deepEqual(checkLook({ realShape: { nose_width: 9, breasts: -1, gender: 3 } }).realShape, {
    nose_width: 2.5,
    gender: 1,
  });
  // A model's answer, however wrong, gives only a look's own fields with valid values: random answers of every
  // kind of value, in the fields it should fill and others.
  let seed = 7;
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const junk = (depth = 0) => {
    const pick = Math.floor(random() * (depth > 2 ? 7 : 9));
    return [
      () => random() * 20 - 10,
      () => Math.floor(random() * 1e7),
      () => ["", "bob", "#zzzzzz", "#ff00aa", "tank_top", "none", "1", "nose_width"][Math.floor(random() * 8)],
      () => null,
      () => random() < 0.5,
      () => Number.NaN,
      () => -Infinity,
      () => Array.from({ length: 3 }, () => junk(depth + 1)),
      () => Object.fromEntries(Array.from({ length: 4 }, (_, i) => [`k${i}`, junk(depth + 1)])),
    ][pick]();
  };
  const fields = [...looks.REALISTIC_FIELDS, "body", "hair", "shape", "species", "constructor"];
  const valid = looks.REALISTIC_FIELDS;
  for (let round = 0; round < 400; round++) {
    const answer = {};
    for (const field of fields) if (random() < 0.5) answer[field] = junk();
    if (random() < 0.5)
      answer.realShape = Object.fromEntries(
        [...REALISTIC_SHAPES.slice(0, 20).map(([key]) => key), "nose_size"].map((key) => [key, junk(2)]),
      );
    if (random() < 0.5)
      answer.realWear = { top: { item: "fitted_tee", options: { neck: junk(2), sleeves: "long" }, colour: junk(2) } };
    const look = readRealisticDesign(answer);
    for (const field of Object.keys(look))
      assert.ok(valid.includes(field), `round ${round}: ${field} is a look's field`);
    assert.deepEqual(checkLook(look), { body: REALISTIC, ...look }, `round ${round}: every value it gives is valid`);
    for (const [key, value] of Object.entries(look.realShape ?? {})) {
      const [least, most] = SHAPE_RANGE[key];
      assert.ok(value >= least && value <= most && value !== 0, `round ${round}: ${key} within its range`);
    }
  }
}

// ── The maker's tabs, and the pictures on its grids (thumbs.js): every item has its tile on a sheet ──
{
  const { TABS } = await import("../packages/3d-avatar-maker/src/panel.js");
  assert.deepEqual(
    TABS.map(([tab]) => tab),
    ["presets", "face", "hair", "body", "outfit", "look", "generate", "save"],
    "the tabs across the top, in order",
  );
  const { SHEET_ACROSS, SHEETS, TILE, thumbStyle } = await import("../packages/3d-avatar-maker/src/thumbs.js");
  const values = (list) => list.map(([value]) => value);
  assert.deepEqual(
    SHEETS.presets,
    looks.BUILT_IN_PRESETS.map((_, at) => String(at)),
    "a tile for every preset",
  );
  assert.deepEqual(SHEETS.hair, values(looks.REALISTIC_HAIR), "a tile for every hair style");
  assert.deepEqual(SHEETS.beards, values(looks.REALISTIC_BEARDS), "a tile for every beard");
  assert.equal(SHEETS.brows.length, looks.REALISTIC_BROWS, "a tile for every brow style");
  assert.deepEqual(SHEETS.makeup, ["none", ...values(looks.MAKEUP_PRESETS)], "a tile for every makeup preset");
  assert.deepEqual(SHEETS.clothes, values(looks.REALISTIC_CLOTHES), "a tile for every garment");
  // The Outfit tab lists kinds of garment: every garment is one kind's style, once, in that kind's place.
  const styles = looks.REALISTIC_KINDS.flatMap(([, , , of]) => of);
  assert.deepEqual(
    [...styles].sort(),
    values(looks.REALISTIC_CLOTHES).sort(),
    "every garment is one kind's style, once",
  );
  for (const [kind, , slot, of] of looks.REALISTIC_KINDS)
    for (const style of of) {
      assert.equal(looks.REALISTIC_CLOTHES.find(([name]) => name === style)[2], slot, `${style}: in its kind's place`);
      assert.equal(looks.kindOf(style)[0], kind, `${style}: a style of ${kind}`);
    }
  assert.deepEqual(SHEETS.fabrics, values(looks.REALISTIC_FABRICS), "a tile for every fabric");
  /** A WebP picture's width and height, from its header (lossy, lossless or extended). */
  const webpSize = (bytes) => {
    const chunk = bytes.toString("ascii", 12, 16);
    if (chunk === "VP8X") return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (chunk === "VP8L") {
      const bits = bytes.readUInt32LE(21);
      return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
    }
    return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  };
  for (const [kind, list] of Object.entries(SHEETS)) {
    for (const value of list)
      assert.match(thumbStyle(kind, value), /realistic-thumbs-.+background-position/u, `${kind}: ${value} has a tile`);
    assert.equal(thumbStyle(kind, "no-such-item"), "", `${kind}: an unknown item has no tile`);
    const size = webpSize(await readFile(join(kitRoot, "avatar", `realistic-thumbs-${kind}.webp`)));
    assert.deepEqual(
      size,
      [SHEET_ACROSS * TILE, Math.ceil(list.length / SHEET_ACROSS) * TILE],
      `${kind}: the sheet in the kit is laid out as the list is`,
    );
  }
  for (const [eye] of [[looks.TINT], ...looks.EYE_PICTURES])
    assert.match(thumbStyle("eyes", eye), /realistic-eyes\.webp/u, `the eyes' ${eye} has a tile`);
  assert.match(thumbStyle("eyes", looks.TINT), /background-position:100% 100%/u, "the own iris is the last tile");
}

// ── A figure stands on the floor, on a full humanoid skeleton, in each pose ──
/** A new look of a female or a male build, with `over` laid on it. */
const startOf = (build, over = {}) =>
  checkLook({ ...NEUTRAL_LOOK, realShape: { gender: build === "male" ? -1 : 1 }, ...over });
/** The figure with no pictures on its materials (Node draws none, and a saved file is checked without them). */
const unpainted = (figure) => {
  for (const mesh of figure.meshes)
    for (const material of [mesh.material].flat())
      for (const [key, value] of Object.entries(material)) if (value?.isTexture) material[key] = null;
  return figure;
};
const made = {
  plain: await createAvatar(startOf("female"), "Test", "auto"),
  short: await createAvatar(startOf("male", { height: 0.6 }), "Test", "auto"),
  tall: await createAvatar(startOf("female", { height: 1.12, realHair: "eve" }), "Test", "auto"),
};
for (const [name, figure] of Object.entries(made)) {
  for (const bone of VRM_REQUIRED) assert.ok(figure.humanoid[bone], `${name}: has its ${bone} bone`);
  assert.ok(figure.meshes.length >= 1 && figure.meshes.every((mesh) => mesh.isSkinnedMesh), `${name}: skinned meshes`);
  const box = new Box3().setFromObject(figure.object);
  assert.ok(Math.abs(box.min.y) < 0.01, `${name}: stands on the floor (lowest point ${box.min.y.toFixed(3)})`);
  const head = figure.humanoid.head.getWorldPosition(box.min.clone()).y;
  assert.ok(head > 0.6 && head < 2.2, `${name}: its head is at a person's height (${head.toFixed(2)} m)`);
  // The T-pose has the arms level; the relaxed pose has the hands below the shoulders; rest puts it back.
  const armDrop = () => {
    const shoulder = figure.humanoid.leftUpperArm.getWorldPosition(box.min.clone());
    const hand = figure.humanoid.leftHand.getWorldPosition(box.max.clone());
    return shoulder.y - hand.y;
  };
  restPose(figure);
  const atRest = armDrop();
  tPose(figure);
  assert.ok(Math.abs(armDrop()) < 0.01, `${name}: arms level in the T-pose (${armDrop().toFixed(3)})`);
  relaxedPose(figure, 0);
  assert.ok(armDrop() > atRest, `${name}: arms lower in the relaxed pose than at rest`);
  restPose(figure);
  assert.ok(Math.abs(armDrop() - atRest) < 1e-6, `${name}: rest puts the arms back`);
}
{
  const headOf = (figure) => figure.humanoid.head.getWorldPosition(new Box3().min).y;
  assert.ok(
    headOf(made.short) < headOf(made.plain) && headOf(made.tall) > headOf(made.plain),
    "a short look is shorter, a tall one taller",
  );
}
// In shoes the figure stands on their soles: its feet as much higher as a sole is thick, its lowest point the floor.
{
  const shod = await createAvatar(startOf("female", { realWear: { shoes: { item: "trainers" } } }), "Test", "auto");
  const footOf = (figure) => figure.humanoid.leftFoot.getWorldPosition(new Box3().min).y;
  const lift = footOf(shod) - footOf(made.plain);
  assert.ok(lift > 0.015 && lift < 0.03, `in trainers the feet stand on their soles (${lift.toFixed(3)} m higher)`);
  assert.ok(Math.abs(new Box3().setFromObject(shod.object).min.y) < 0.01, "in trainers: stands on the floor");
}
// In heels (heels.js) the feet stand on their toes, made the rest, and the figure on each heel's tip and the sole under
// its toes; with no heel the feet are as they were; a saved file keeps the feet as they rest.
{
  const { motionPose } = await import("../packages/3d-avatar-maker/src/motions.js");
  const { exportVrm } = await import("../packages/3d-avatar-maker/src/exporter.js");
  const pumps = (options = {}) =>
    createAvatar(startOf("female", { realWear: { shoes: { item: "pumps", options } } }), "Test", "auto");
  const [heeled, low, flat] = [
    await pumps(),
    await pumps({ heel: "low", heelShape: "block" }),
    await pumps({ heel: "none" }),
  ];
  const turnOf = (figure, bone) => figure.humanoid[bone].getWorldQuaternion(new Quaternion());
  // (No heel: no heel modelled, and every bone of the feet as bare feet have them.)
  assert.equal(flat.heeled, undefined, "court shoes with no heel: the feet aren't posed");
  assert.ok(!flat.meshes.some((mesh) => mesh.name.endsWith("-heel")), "court shoes with no heel: no heel modelled");
  for (const bone of ["leftFoot", "leftToes", "rightFoot", "rightToes"])
    assert.ok(turnOf(flat, bone).angleTo(turnOf(made.plain, bone)) < 1e-3, `no heel: the ${bone} as bare feet have it`);
  // (A heel: the ankle turned toes-down, the toes back up to lie flat, higher the higher the heel.)
  for (const side of ["left", "right"]) {
    const turn = heeled.heeled.turn[side];
    assert.ok(turn > 0.35 && turn < 0.9, `9 cm heels: the ${side} ankle turned (${turn.toFixed(2)} rad)`);
    assert.ok(low.heeled.turn[side] > 0.15 && low.heeled.turn[side] < turn, `5 cm heels: turned less`);
    const foot = turnOf(heeled, `${side}Foot`).angleTo(turnOf(flat, `${side}Foot`));
    const toes = turnOf(heeled, `${side}Toes`).angleTo(turnOf(flat, `${side}Toes`));
    assert.ok(Math.abs(foot - turn) < 0.02 && toes < 0.02, `heels: the ${side} toes flat as the foot turns`);
  }
  for (const [bone, rest] of heeled.rest)
    assert.ok(heeled.bones.get(bone).quaternion.equals(rest), "heels: the pose is the figure's rest");
  /** The lowest (or with `most` Math.max, the highest) of the points of `meshes` that `keep` keeps, as posed. */
  const lowest = (meshes, keep = () => true, most = Math.min) => {
    const at = new Vector3();
    let low = most === Math.min ? Infinity : -Infinity;
    for (const mesh of meshes)
      for (let v = 0; v < mesh.geometry.attributes.position.count; v++) {
        mesh.getVertexPosition(v, at).applyMatrix4(mesh.matrixWorld);
        if (keep(at)) low = most(low, at.y);
      }
    return low;
  };
  /** The lowest of the heels' tips, and of the sole under each foot's toes (ahead of its ball), as the figure stands. */
  const standing = (figure) => {
    const heels = figure.meshes.filter((mesh) => mesh.name.endsWith("-heel"));
    const shoes = figure.meshes.filter((mesh) => /^cloth-pumps(-trim)?$/u.test(mesh.name));
    const toes = ["left", "right"].map((side) => {
      const ball = figure.humanoid[`${side}Toes`].getWorldPosition(new Vector3());
      const ahead = ball.clone().sub(figure.humanoid[`${side}Foot`].getWorldPosition(new Vector3())).setY(0);
      return lowest(
        shoes,
        (point) => Math.sign(point.x) === Math.sign(ball.x) && point.clone().sub(ball).dot(ahead) > 0,
      );
    });
    return { heels: heels.map((mesh) => lowest([mesh])), toes };
  };
  const still = standing(heeled);
  assert.equal(still.heels.length, 2, "heels: a heel under each shoe");
  for (const y of [...still.heels, ...still.toes])
    assert.ok(Math.abs(y) < 0.004, `heels: stands on each heel's tip and the sole under its toes (${y.toFixed(4)} m)`);
  const heelTop = lowest(
    heeled.meshes.filter((mesh) => mesh.name.endsWith("-heel")),
    () => true,
    Math.max,
  );
  assert.ok(heelTop > 0.08 && heelTop < 0.12, `9 cm heels: the heel reaches up to the sole (${heelTop.toFixed(3)} m)`);
  const raised =
    heeled.humanoid.hips.getWorldPosition(new Vector3()).y - flat.humanoid.hips.getWorldPosition(new Vector3()).y;
  assert.ok(raised > 0.04 && raised < 0.1, `9 cm heels: the figure stands taller (${raised.toFixed(3)} m)`);
  // (The preview's stand and a chat's: still on the heels' tips and the toes. Standing at ease, its lower foot down.)
  motionPose(heeled, "chat-idle", 1);
  const chat = standing(heeled);
  for (const y of [...chat.heels, ...chat.toes])
    assert.ok(Math.abs(y) < 0.006, `heels, in a chat: on the heels and toes (${y.toFixed(4)} m)`);
  motionPose(heeled, "idle", 1);
  const idle = standing(heeled);
  assert.ok(Math.abs(Math.min(...idle.heels, ...idle.toes)) < 0.01, "heels, standing at ease: on the floor");
  restPose(heeled);
  // (Saved: a .glb's foot bones rest turned, and a .vrm, its points baked as it rests, has each heel's tip on its floor.)
  const footIn = async (figure) => {
    const { json } = readGlb((await exportGlb(unpainted(figure), { look: {} })).bytes);
    // (three's exporter writes each node's place and turn as one matrix.)
    const { matrix } = json.nodes.find((node) => node.name === HUMANOID_BONES.leftFoot);
    const turn = new Quaternion();
    if (matrix) new Matrix4().fromArray(matrix).decompose(new Vector3(), turn, new Vector3());
    return turn;
  };
  const savedTurn = (await footIn(heeled)).angleTo(await footIn(flat));
  assert.ok(
    Math.abs(savedTurn - heeled.heeled.turn.left) < 0.02,
    `a saved .glb rests on its heels (${savedTurn.toFixed(2)})`,
  );
  const { json: vrm } = readGlb((await exportVrm(heeled, { look: {}, terms: { author: "Tester" } })).bytes);
  const lowOf = (mesh) =>
    Math.min(...mesh.primitives.map((primitive) => vrm.accessors[primitive.attributes.POSITION].min[1]));
  const floor = Math.min(...vrm.meshes.map(lowOf));
  const vrmHeels = vrm.nodes.filter((node) => node.name?.endsWith("-heel")).map((node) => vrm.meshes[node.mesh]);
  assert.equal(vrmHeels.length, 2, "a saved .vrm has both heels");
  for (const mesh of vrmHeels)
    assert.ok(
      lowOf(mesh) - floor < 0.004,
      `a saved .vrm: each heel's tip on its floor (${(lowOf(mesh) - floor).toFixed(4)})`,
    );
  for (const figure of [heeled, low, flat]) figure.dispose();
}
// ── The head's size: the head, its eyes and its hair larger round the Head joint, the body as it was ──
{
  const at = (figure, name) => figure.bones.get(name).getWorldPosition(new Vector3());
  const crown = (figure) => new Box3().setFromObject(figure.meshes.find((mesh) => mesh.name === "skin_head")).max.y;
  const big = await createAvatar(startOf("female", { realShape: { gender: 1, head_size: 1 } }), "Test", "auto");
  const small = await createAvatar(startOf("female", { realShape: { gender: 1, head_size: -1 } }), "Test", "auto");
  const eyes = (figure) => at(figure, "eye_l").distanceTo(at(figure, "eye_r"));
  assert.ok(Math.abs(eyes(big) / eyes(made.plain) - 1.2) < 0.01, "a larger head's eyes a fifth further apart");
  assert.ok(Math.abs(eyes(small) / eyes(made.plain) - 0.8) < 0.01, "a smaller one's a fifth nearer");
  assert.ok(at(big, "Head").distanceTo(at(made.plain, "Head")) < 1e-4, "the Head joint where it was");
  const above = (figure) => crown(figure) - at(figure, "Head").y;
  assert.ok(Math.abs(above(big) / above(made.plain) - 1.2) < 0.02, "the crown a fifth higher above it");
  assert.ok(at(big, "spine_02").distanceTo(at(made.plain, "spine_02")) < 1e-4, "the body as it was");
  big.dispose();
  small.dispose();
}

// ── A slimmed geometry keeps only what's drawn ──────────────────────────────
{
  // (The torso's skin under a tank top isn't drawn, so its index leaves some of its points out.)
  const dressed = await createAvatar(startOf("female", { realWear: { top: { item: "tank_top" } } }), "Test", "auto");
  const body = dressed.meshes.find((mesh) => mesh.name === "skin_torso");
  const half = Math.floor(body.geometry.index.count / 6) * 3;
  const ranges = [
    { start: 0, count: half, materialIndex: 0 },
    { start: half, count: 0, materialIndex: 1 },
    { start: half, count: body.geometry.index.count - half, materialIndex: 2 },
  ];
  const slim = slimGeometry(body.geometry, ranges);
  assert.ok(slim.vertices < body.geometry.attributes.position.count, "fewer vertices than the body part's whole skin");
  assert.equal(slim.geometry.attributes.position.count, slim.vertices);
  assert.equal(slim.geometry.index.count, slim.triangles * 3);
  let highest = 0;
  for (const vertex of slim.geometry.index.array) highest = Math.max(highest, vertex);
  assert.equal(highest, slim.vertices - 1, "every vertex kept is drawn");
  for (const name of Object.keys(body.geometry.attributes))
    assert.equal(slim.geometry.attributes[name].count, slim.vertices, `${name} was slimmed with the positions`);
  assert.equal(
    slim.geometry.groups.length,
    ranges.filter((range) => range.count).length,
    "a group for each material drawn",
  );
  dressed.dispose();
}

// ── A saved file: what the Engine's importer reads, and the look back out ────
for (const [name, figure] of Object.entries(made)) {
  unpainted(figure);
  const before = figure.meshes.map((mesh) => mesh.geometry);
  const look = startOf("female", { realHair: "bob", hairTint: 0x123456 });
  const saved = await exportGlb(figure, { look, name: `Saved ${name}` });
  assert.deepEqual(
    figure.meshes.map((mesh) => mesh.geometry),
    before,
    `${name}: the figure is as it was after saving`,
  );
  const { json, bin } = readGlb(saved.bytes);
  assert.ok(bin?.byteLength > 1000, `${name}: the file has its data`);
  // Refused by the Engine: Draco, required meshopt, required KTX2, and files outside the file.
  const refused = [
    "KHR_draco_mesh_compression",
    "EXT_meshopt_compression",
    "KHR_meshopt_compression",
    "KHR_texture_basisu",
  ];
  for (const extension of [...(json.extensionsUsed ?? []), ...(json.extensionsRequired ?? [])])
    assert.ok(!refused.includes(extension), `${name}: doesn't use ${extension}`);
  assert.ok(!json.extensions?.VRM && !json.extensions?.VRMC_vrm, `${name}: a plain GLB, not a VRM`);
  for (const buffer of json.buffers) assert.equal(buffer.uri, undefined, `${name}: nothing outside the file`);
  assert.ok(json.scenes?.[json.scene ?? 0], `${name}: has a scene`);
  // The Engine reads a skinned model's bones from its skins' joints, by name.
  const joints = new Set(json.skins.flatMap((skin) => skin.joints).map((index) => json.nodes[index].name));
  for (const bone of VRM_REQUIRED)
    assert.ok(joints.has(HUMANOID_BONES[bone]), `${name}: the file has the ${bone} bone`);
  assert.equal(json.meshes.length, figure.meshes.length, `${name}: every mesh is in the file`);
  for (const mesh of json.meshes)
    for (const primitive of mesh.primitives) {
      for (const attribute of ["POSITION", "NORMAL", "JOINTS_0", "WEIGHTS_0"])
        assert.ok(attribute in primitive.attributes, `${name}: ${mesh.name ?? "a mesh"} has ${attribute}`);
      assert.ok(json.accessors[primitive.indices].count > 0, `${name}: a drawn primitive`);
    }
  assert.equal(json.asset.generator, "3D Avatar Maker (Marinara Engine)");
  assert.match(json.asset.copyright, /CC0/u, `${name}: the file says its parts are CC0`);
  assert.deepEqual(lookInGlb(saved.bytes), { name: `Saved ${name}`, look }, `${name}: the look comes back out`);
  assert.ok(saved.vertices > 1000 && saved.triangles > 1000, `${name}: counts its points and triangles`);
  // Written again from its two parts, it reads the same.
  assert.deepEqual(readGlb(writeGlb(json, bin)).json, json, `${name}: a file written again reads the same`);
}
assert.equal(lookInGlb(new Uint8Array([1, 2, 3])), null, "a file that isn't a GLB has no look");
assert.equal(lookInGlb(writeGlb({ asset: { version: "2.0" } })), null, "a GLB from elsewhere has no look");
assert.throws(() => readGlb(new Uint8Array(30)), /isn't a \.glb/u);

// ── A saved VRM: what three-vrm (and so the Engine's VRM model) reads, resting in a T-pose ──
{
  const { exportVrm, VRM_LICENSE_URL, vrmMeta, vrmTerms } = await import("../packages/3d-avatar-maker/src/exporter.js");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { VRMLoaderPlugin } = await import("@pixiv/three-vrm");
  const { Object3D } = await import("three");
  const { FACE_MOVES } = await import("../packages/3d-avatar-maker/src/face.js");
  const longHair = unpainted(await createAvatar(startOf("female", { realHair: "eve" }), "Test", "auto"));
  const dressed = unpainted(
    await createAvatar(
      startOf("female", { realHair: "none", realWear: { top: { item: "tank_top" }, bottom: { item: "miniskirt" } } }),
      "Test",
      "auto",
    ),
  );
  for (const [name, figure] of Object.entries({ plain: made.plain, short: made.short, longHair, dressed })) {
    const look = startOf("female", { realHair: "bob" });
    const geometries = figure.meshes.map((mesh) => mesh.geometry);
    const inverses = figure.meshes.map((mesh) => mesh.skeleton.boneInverses.map((inverse) => inverse.clone()));
    const saved = await exportVrm(figure, { look, name: `Saved ${name}`, terms: { author: "Tester" } });
    assert.deepEqual(
      figure.meshes.map((mesh) => mesh.geometry),
      geometries,
      `${name}: the figure keeps its geometry`,
    );
    figure.meshes.forEach((mesh, i) =>
      mesh.skeleton.boneInverses.forEach((inverse, b) =>
        assert.ok(inverse.equals(inverses[i][b]), `${name}: its bones are bound as before`),
      ),
    );
    for (const [bone, turn] of figure.rest)
      assert.ok(figure.bones.get(bone).quaternion.equals(turn), `${name}: at rest`);
    const { json } = readGlb(saved.bytes);
    const block = json.extensions?.VRMC_vrm;
    assert.equal(block?.specVersion, "1.0", `${name}: a VRM 1.0`);
    assert.ok(json.extensionsUsed.includes("VRMC_vrm"));
    for (const bone of VRM_REQUIRED)
      assert.equal(
        json.nodes[block.humanoid.humanBones[bone]?.node]?.name,
        HUMANOID_BONES[bone],
        `${name}: names its ${bone} bone`,
      );
    assert.deepEqual(block.meta.authors, ["Tester"]);
    assert.equal(block.meta.licenseUrl, VRM_LICENSE_URL);
    assert.equal(block.meta.name, `Saved ${name}`);
    assert.equal(
      Boolean(json.extensions.VRMC_springBone),
      figure.springs.length > 0,
      `${name}: springs only where something moves on them`,
    );
    if (name === "longHair" || name === "dressed")
      assert.equal(
        name === "longHair",
        figure.springs.some((spring) => spring.name.startsWith("Hair")),
        `${name}: long hair swings, and no hair nothing`,
      );
    if (name === "dressed")
      assert.ok(
        json.extensions.VRMC_springBone.springs.filter((spring) => spring.name.startsWith("Miniskirt")).length >= 3,
        "the miniskirt hangs on springs",
      );
    if (name !== "short") {
      // (Her bust on springs, each breast's ball, as big as the figure's, meeting capsules on both arms and hands.)
      const { springs, colliders, colliderGroups } = json.extensions.VRMC_springBone;
      assert.ok(
        ["Bust (left)", "Bust (right)"].every((bust) => springs.some((spring) => spring.name === bust)),
        `${name}: her bust on springs`,
      );
      // (Each breast's ball, as big as the figure's, meets capsules on both arms and hands.)
      for (const name of ["Bust (left)", "Bust (right)"]) {
        const spring = springs.find((one) => one.name === name);
        const own = figure.springs.find((one) => one.name === name);
        assert.equal(spring.joints[0].hitRadius, own.joint.hitRadius, `${name}: its ball's size in the VRM`);
        const met = (spring.colliderGroups ?? []).flatMap((group) => colliderGroups[group].colliders);
        const bones = met.map((at) => json.nodes[colliders[at].node].name);
        for (const bone of ["upperarm_l", "lowerarm_l", "hand_l", "upperarm_r", "lowerarm_r", "hand_r"])
          assert.ok(bones.includes(bone), `${name} meets ${bone}'s collider in the VRM`);
        assert.ok(
          met.every((at) => colliders[at].shape.capsule),
          `${name}'s colliders are capsules`,
        );
      }
    }
    assert.deepEqual(lookInGlb(saved.bytes), { name: `Saved ${name}`, look }, `${name}: the look comes back out`);

    // Loaded with three-vrm as the Engine loads a VRM model.
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    const bytes = saved.bytes;
    const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
    const vrm = gltf.userData.vrm;
    assert.ok(vrm?.humanoid, `${name}: three-vrm reads it as a VRM`);
    assert.equal(vrm.meta.metaVersion, "1");
    vrm.scene.updateMatrixWorld(true);
    const at = (bone) => vrm.humanoid.getRawBoneNode(bone).getWorldPosition(new Vector3());
    assert.ok(Math.abs(at("leftUpperArm").y - at("leftHand").y) < 0.01, `${name}: rests with its arms level`);
    // (Half a metre on a usual height, a little under a third of a metre on the short one.)
    assert.ok(at("leftHand").x > at("leftUpperArm").x + 0.25, `${name}: its left arm out to +X`);
    assert.ok(at("leftToes").z > at("leftFoot").z, `${name}: it faces +Z, as VRM 1.0 asks`);
    // Bound in that pose: every point drawn where the file lists it.
    let furthest = 0;
    const point = new Vector3();
    vrm.scene.traverse((object) => {
      if (!object.isSkinnedMesh) return;
      const position = object.geometry.attributes.position;
      for (let i = 0; i < position.count; i += 97) {
        const listed = point.fromBufferAttribute(position, i).clone().applyMatrix4(object.matrixWorld);
        object.applyBoneTransform(i, point.fromBufferAttribute(position, i));
        furthest = Math.max(furthest, point.applyMatrix4(object.matrixWorld).distanceTo(listed));
      }
    });
    assert.ok(furthest < 0.001, `${name}: its bind pose is its rest pose (off by ${furthest.toFixed(5)})`);
    // Each spring's joints swing in three-vrm, and keep their shape at rest: no collider pushes them.
    const joints = [...(vrm.springBoneManager?.joints ?? [])];
    assert.equal(
      joints.length,
      figure.springs.reduce((total, spring) => total + spring.bones.length - 1, 0),
      `${name}: every segment of its springs swings`,
    );
    if (joints.length) {
      const ends = figure.springs.map((spring) => gltf.scene.getObjectByName(spring.bones.at(-1).name));
      const start = ends.map((end) => end.getWorldPosition(new Vector3()));
      for (let i = 0; i < 120; i++) vrm.update(1 / 60);
      const moved = Math.max(...ends.map((end, i) => end.getWorldPosition(new Vector3()).distanceTo(start[i])));
      assert.ok(moved < 0.03, `${name}: its springs keep their shape at rest (${moved.toFixed(3)} m)`);
      // (The bust, its balls clear of the arms' capsules in the T-pose, stays exactly where it rests.)
      figure.springs.forEach((spring, i) => {
        if (!spring.name.startsWith("Bust (")) return;
        const off = ends[i].getWorldPosition(new Vector3()).distanceTo(start[i]);
        assert.ok(off < 0.0005, `${name}: three-vrm holds ${spring.name} at rest (${(off * 1000).toFixed(2)} mm)`);
      });
    }
    // The face: VRM's expressions bound to its keys, and the eyes on their bones, turned to look.
    for (const key of FACE_MOVES)
      assert.ok(
        vrm.expressionManager.getExpression(key)?.binds.length,
        `${name}: the ${key} expression moves the face`,
      );
    assert.equal(block.lookAt?.type, "bone", `${name}: looks with its eye bones`);
    const eye = vrm.humanoid.getRawBoneNode("leftEye");
    assert.equal(eye?.name, "eye_l", `${name}: names its left eye`);
    const ahead = eye.quaternion.clone();
    const target = new Object3D();
    target.position.set(1, at("head").y, 1);
    vrm.scene.add(target);
    vrm.lookAt.target = target;
    vrm.lookAt.autoUpdate = true;
    vrm.update(1 / 60);
    const turned = eye.quaternion.angleTo(ahead);
    assert.ok(turned > 0.05 && turned < 0.5, `${name}: its eyes turn to look aside (${turned.toFixed(2)} rad)`);
  }
  longHair.dispose();
  dressed.dispose();

  // ── Face movement in the maker: the keys live on the head, the eyes on bones of their own (face.js) ──
  {
    const { animateFace, blinkAt, lookTowards, setFace, talkingAt } =
      await import("../packages/3d-avatar-maker/src/face.js");
    const figure = unpainted(await createAvatar(startOf("female"), "Test", "auto"));
    const body = figure.meshes.find((mesh) => mesh.name === "skin_head");
    for (const key of FACE_MOVES) assert.ok(key in (body?.morphTargetDictionary ?? {}), `the head has the ${key} key`);
    // Each key moves the face alone: nothing below the chin, and the blink near the eyes, the mouth below them.
    const headAt = figure.humanoid.head.getWorldPosition(new Vector3()).y;
    const eyeAt = figure.bones.get("eye_l").getWorldPosition(new Vector3()).y;
    const drawn = new Set(body.geometry.index.array);
    const reach = (key) => {
      const moves = body.geometry.morphAttributes.position[body.morphTargetDictionary[key]].array;
      const position = body.geometry.attributes.position.array;
      let [most, low, high] = [0, Infinity, -Infinity];
      for (let v = 0; v < moves.length; v += 3) {
        if (!drawn.has(v / 3)) continue;
        const size = Math.hypot(moves[v], moves[v + 1], moves[v + 2]);
        if (size < 0.0005) continue;
        most = Math.max(most, size);
        [low, high] = [Math.min(low, position[v + 1]), Math.max(high, position[v + 1])];
      }
      return { most, low: low + figure.root.position.y, high: high + figure.root.position.y };
    };
    const blink = reach("blink");
    const aa = reach("aa");
    assert.ok(
      blink.most > 0.005 && blink.low > eyeAt - 0.03 && blink.high < eyeAt + 0.03,
      `the blink moves the lids (${JSON.stringify(blink)}, eyes at ${eyeAt})`,
    );
    assert.ok(
      aa.most > 0.01 && aa.high < eyeAt && aa.low > headAt - 0.15,
      `the mouth opens below the eyes (${JSON.stringify(aa)}, head at ${headAt})`,
    );
    setFace(figure, { happy: 1 });
    assert.equal(body.morphTargetInfluences[body.morphTargetDictionary.happy], 1);
    assert.equal(body.morphTargetInfluences[body.morphTargetDictionary.aa], 0);
    // The eyes turn towards a point, no further than VRM apps turn them, and back.
    const eye = figure.bones.get("eye_l");
    const rest = eye.quaternion.clone();
    lookTowards(figure, new Vector3(2, eyeAt, 1));
    const turned = eye.quaternion.angleTo(rest);
    assert.ok(turned > 0.2 && turned < 0.4, `the eyes look aside (${turned.toFixed(2)} rad)`);
    lookTowards(figure, null);
    assert.ok(eye.quaternion.equals(rest), "and back ahead");
    animateFace(figure, "talking", 0.3, new Vector3(0, eyeAt, 2));
    assert.ok(blinkAt(0.1) > 0.5 && blinkAt(1) === 0, "a blink comes at the start and is over");
    assert.ok(
      Object.values(talkingAt(0.3)).some((weight) => weight > 0),
      "talking opens the mouth",
    );
    // A saved file has the keys at rest, named as the 3D Avatars agent and VRM apps look for them.
    setFace(figure, { happy: 1 });
    const { json } = readGlb((await exportGlb(figure, { look: {} })).bytes);
    const saved = json.meshes.find((mesh) => mesh.extras?.targetNames?.includes("blink"));
    assert.deepEqual(
      FACE_MOVES.filter((key) => saved?.extras.targetNames.includes(key)),
      FACE_MOVES,
      "a GLB carries every face key",
    );
    assert.ok(
      saved.weights.every((weight) => weight === 0),
      "at rest",
    );
    assert.equal(body.morphTargetInfluences[body.morphTargetDictionary.happy], 1, "the preview's face comes back");
    // The eye bones move with the sliders that move the eyes.
    const eyeOf = async (realShape) => {
      const one = await createAvatar(startOf("female", { realShape }), "Test", "auto");
      const at = one.bones.get("eye_l").getWorldPosition(new Vector3());
      const head = one.humanoid.head.getWorldPosition(new Vector3());
      one.dispose();
      return at.sub(head);
    };
    const usual = await eyeOf({ gender: 1 });
    assert.ok(
      (await eyeOf({ gender: 1, eye_height: 1 })).y > usual.y + 0.001,
      "a higher eye slider lifts the eye bone",
    );
    figure.dispose();
  }

  // Let go, an avatar lets go of what it alone holds on the graphics card: each mesh's skeleton (its bones'
  // texture).
  {
    const figure = await createAvatar(startOf("female", { realWear: { top: { item: "tank_top" } } }), "Test", "auto");
    let freed = 0;
    for (const mesh of figure.meshes) mesh.skeleton.dispose = () => freed++;
    figure.dispose();
    assert.equal(freed, figure.meshes.length, "every mesh's skeleton is let go");
  }

  // The author's terms: VRM's careful defaults, only known values, and the sharing choice split in two.
  assert.deepEqual(vrmTerms({ avatarPermission: "nobody", allowExcessivelySexualUsage: "yes" }), {
    avatarPermission: "onlyAuthor",
    commercialUsage: "personalNonProfit",
    sharing: "none",
    creditNotation: "required",
    allowExcessivelyViolentUsage: false,
    allowExcessivelySexualUsage: false,
    allowPoliticalOrReligiousUsage: false,
    allowAntisocialOrHateUsage: false,
    author: "",
  });
  const open = vrmMeta(
    " ",
    {},
    { sharing: "changeAndShare", creditNotation: "unnecessary", avatarPermission: "everyone" },
  );
  assert.equal(open.name, "Avatar");
  assert.deepEqual(open.authors, ["Unknown"], "a VRM needs an author");
  assert.equal(open.allowRedistribution, true);
  assert.equal(open.modification, "allowModificationRedistribution");
  assert.equal(open.creditNotation, "unnecessary", "a CC0 avatar may ask for no credit");
  assert.equal(vrmMeta("a", {}, { sharing: "change" }).allowRedistribution, false);
  // Every part is CC0, so every file carries the same note, and a VRM asks for credit only if its author does.
  const { LICENCE_NOTE, licenceNote } = await import("../packages/3d-avatar-maker/src/exporter.js");
  assert.equal(licenceNote(startOf("female", { realWear: { top: { item: "tank_top" } } })), LICENCE_NOTE);
  assert.equal(open.thirdPartyLicenses, LICENCE_NOTE, "and the VRM's licence note is it");
}

for (const figure of Object.values(made)) figure.dispose();

// ── Animations in the preview (motions.js): every motion on short and tall figures, the feet on the floor,
// no joint past what a body does, back to rest when stopped, and nothing of it in a saved file ──
{
  const { Quaternion, Vector3 } = await import("three");
  const { MOTIONS, createMotionPlayer, motionPose } = await import("../packages/3d-avatar-maker/src/motions.js");
  const { createSprings } = await import("../packages/3d-avatar-maker/src/springs.js");
  const { exportVrm } = await import("../packages/3d-avatar-maker/src/exporter.js");
  assert.ok(MOTIONS.length >= 10, "walking, dancing, talking, waving and more");
  for (const [, label, about] of MOTIONS) assert.ok(label && about, `${label}: says what it does`);
  const bodies = {
    woman: await createAvatar(startOf("female", { realHair: "eve" }), "Test", "auto"),
    short: await createAvatar(startOf("male", { height: 0.6, realHair: "crop" }), "Test", "auto"),
    tall: await createAvatar(
      startOf("female", { height: 1.12, realShape: { gender: 1, proportions: 1 } }),
      "Test",
      "auto",
    ),
  };
  // What a chat shows, as Marinara Engine stands an avatar: each upper arm 1.2 radians down from level. And a
  // clip is measured from straight fingers: where it holds the hand open (talking), the fingers are straight,
  // not curled further by the soft curl they rest in.
  {
    const figure = bodies.woman;
    const n = figure.humanoid;
    const place = (bone) => bone.getWorldPosition(new Vector3());
    for (const id of ["chat-idle", "chat-talking", "chat-thinking", "chat-listening"])
      assert.ok(
        MOTIONS.some(([offered]) => offered === id),
        `${id}: offered`,
      );
    assert.ok(motionPose(figure, "chat-idle", 0));
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ]) {
      const arm = place(n[`${side}LowerArm`])
        .sub(place(n[`${side}UpperArm`]))
        .normalize();
      const down = Math.atan2(-arm.y, sign * arm.x);
      assert.ok(Math.abs(down - 1.2) < 0.03, `in a chat the ${side} arm hangs 1.2 radians below level (${down})`);
    }
    motionPose(figure, "talk", 1);
    const [a, b, c] = ["Proximal", "Intermediate", "Distal"].map((joint) => place(n[`leftIndex${joint}`]));
    const bend = b.clone().sub(a).angleTo(c.clone().sub(b));
    assert.ok(bend < 0.2, `an open hand in a clip is open (${bend.toFixed(2)} radians at the index finger)`);
    restPose(figure);
  }
  // How far each bone may turn from rest (radians): past these a body looks broken.
  const LIMITS = [
    [/^(lowerarm|calf)_/u, 2.8],
    [/^upperarm_/u, 2.8],
    [/^thigh_/u, 2.7],
    [/^(foot|ball)_/u, 1.6],
    [/^hand_/u, 2.0],
    [/^clavicle_/u, 0.8],
    [/^(spine_0|neck_01$|Head$)/u, 1.1],
  ];
  const at = (bone) => bone.getWorldPosition(new Vector3());
  const up = new Vector3(0, 1, 0);
  for (const [name, figure] of Object.entries(bodies)) {
    unpainted(figure);
    const n = figure.humanoid;
    restPose(figure);
    const feet = ["left", "right"].map((side) =>
      [n[`${side}Foot`], n[`${side}Toes`]].map((bone) => [bone, at(bone).y]),
    );
    const hipsUp = up.clone().applyQuaternion(n.hips.getWorldQuaternion(new Quaternion()));
    const hipsRest = n.hips.getWorldQuaternion(new Quaternion()).invert();
    const shins = ["left", "right"].map((side) => {
      const thigh = n[`${side}UpperLeg`];
      return [thigh, new Vector3(0, 0, 1).applyQuaternion(thigh.getWorldQuaternion(new Quaternion()).invert())];
    });
    const fronts = ["left", "right"].map((side) => {
      const upper = n[`${side}UpperArm`];
      return [upper, new Vector3(0, 0, 1).applyQuaternion(upper.getWorldQuaternion(new Quaternion()).invert())];
    });
    const restGlb = (await exportGlb(figure, { look: {} })).bytes;
    // The hips at rest, at their widest (round the hip joints): how far out and how deep the skin goes. A hand
    // whose joints come inside that, at that height, has gone into the hips.
    const hipY = at(n.leftUpperLeg).y;
    const band = { wide: 0, front: -Infinity, back: Infinity };
    for (const body of figure.meshes.filter((mesh) => mesh.name === "skin_torso" || mesh.name === "skin_legs")) {
      const { position, skinIndex, skinWeight } = body.geometry.attributes;
      const point = new Vector3();
      for (let i = 0; i < position.count; i++) {
        // (The skin the hips and thighs move most: not the hands, which hang at that height at rest.)
        let most = 0;
        for (let c = 1; c < 4; c++) if (skinWeight.getComponent(i, c) > skinWeight.getComponent(i, most)) most = c;
        if (!/^(pelvis|thigh_|spine_01)/u.test(body.skeleton.bones[skinIndex.getComponent(i, most)].name)) continue;
        point.fromBufferAttribute(position, i).applyMatrix4(body.matrixWorld);
        if (Math.abs(point.y - hipY) > 0.05) continue;
        band.wide = Math.max(band.wide, Math.abs(point.x));
        band.front = Math.max(band.front, point.z);
        band.back = Math.min(band.back, point.z);
      }
    }
    const hipsAtRest = n.hips.matrixWorld.clone();
    const handJoints = ["leftHand", "rightHand", "leftMiddleProximal", "rightMiddleProximal"].map((key) => n[key]);
    for (const [id] of MOTIONS) {
      const label = `${name} ${id}`;
      relaxedPose(figure, 0);
      const springs = createSprings(figure);
      const player = createMotionPlayer();
      player.play(figure, id);
      let worstFloor = 0;
      let lowest = 0;
      let bent = 0;
      const handMade = id === "wave" || id === "stretch";
      let inHips = 0;
      for (let f = 1; f <= 12 * 20; f++) {
        assert.ok(
          player.step(figure, 1 / 20, () => relaxedPose(figure, 0)),
          `${label}: plays`,
        );
        springs.step(1 / 20);
        // The hands stay out of the hips (measured as the hips stand now, back where they rest).
        const back = hipsAtRest.clone().multiply(n.hips.matrixWorld.clone().invert());
        for (const joint of handJoints) {
          const p = at(joint).applyMatrix4(back);
          if (p.y < hipY - 0.15 || p.y > hipY + 0.08) continue;
          const middle = (band.front + band.back) / 2;
          const inside = (p.x / band.wide) ** 2 + ((p.z - middle) / ((band.front - band.back) / 2)) ** 2;
          if (inside < 1) inHips = Math.max(inHips, 1 - inside);
        }
        for (const bone of figure.bones.values())
          assert.ok(bone.matrixWorld.elements.every(Number.isFinite), `${label}: ${bone.name} has no NaN`);
        // A foot on the floor: the lower of the two stands where a foot rests, and neither goes through it.
        const heights = feet.map((joints) => Math.min(...joints.map(([bone, rest]) => at(bone).y - rest)));
        lowest = Math.min(lowest, ...heights);
        if (f > 10) worstFloor = Math.max(worstFloor, Math.abs(Math.min(...heights)));
        for (const [bone, rest] of [...figure.bones].map(([key, bone]) => [bone, figure.rest.get(key)])) {
          const limit = LIMITS.find(([pattern]) => pattern.test(bone.name))?.[1];
          if (!limit) continue;
          const turned = 2 * Math.acos(Math.min(1, Math.abs(bone.quaternion.dot(rest))));
          assert.ok(turned <= limit, `${label}: ${bone.name} turns ${turned.toFixed(2)} at most ${limit}`);
        }
        const tipped = up.clone().applyQuaternion(n.hips.getWorldQuaternion(new Quaternion())).angleTo(hipsUp);
        assert.ok(tipped < 1.3, `${label}: the hips tip ${tipped.toFixed(2)}`);
        // Knees bend forward and elbows the way an elbow bends.
        const forward = new Vector3(0, 0, 1).applyQuaternion(
          n.hips.getWorldQuaternion(new Quaternion()).multiply(hipsRest),
        );
        for (const [thigh, front] of shins) {
          const calf = thigh.children.find((child) => /^calf_/u.test(child.name));
          const foot = calf.children.find((child) => /^foot_/u.test(child.name));
          const leg = at(calf).sub(at(thigh)).normalize();
          const shin = at(foot).sub(at(calf)).normalize();
          if (leg.angleTo(shin) < 0.3) continue;
          const ahead = front.clone().applyQuaternion(thigh.getWorldQuaternion(new Quaternion()));
          assert.ok(
            ahead.dot(shin.projectOnPlane(leg).normalize()) < 0.3,
            `${label}: ${thigh.name}'s knee bends the way a knee bends`,
          );
        }
        for (const [upper, front] of fronts) {
          const lower = upper.children.find((child) => child.isBone);
          const hand = lower.children.find((child) => /^hand_/u.test(child.name));
          const arm = at(lower).sub(at(upper)).normalize();
          const fore = at(hand).sub(at(lower)).normalize();
          // (The hand-made motions' elbows; a recorded clip's are as its animator made them.)
          if (arm.angleTo(fore) < 0.4 || !handMade) continue;
          bent++;
          const facing = front.clone().applyQuaternion(upper.getWorldQuaternion(new Quaternion()));
          assert.ok(
            facing.dot(fore.projectOnPlane(arm).normalize()) > 0.2,
            `${label}: ${upper.name}'s elbow bends the way an elbow bends`,
          );
        }
      }
      assert.ok(lowest > -0.01, `${label}: no foot goes through the floor (${(lowest * 100).toFixed(1)} cm)`);
      assert.ok(worstFloor < 0.01, `${label}: a foot stays on the floor (${(worstFloor * 100).toFixed(1)} cm off)`);
      if (id === "wave") assert.ok(bent > 0, `${label}: the elbow bends`);
      assert.equal(inHips, 0, `${label}: the hands stay out of the hips (${inHips.toFixed(2)} in)`);
      // Saved mid-motion, the file is the same as one saved at rest.
      const saved = (await exportGlb(figure, { look: {} })).bytes;
      // (Compared as bytes: a diff of two whole files would be too big to print.)
      assert.ok(Buffer.compare(saved, restGlb) === 0, `${label}: a file saved mid-motion rests as one saved at rest`);
      // Stopped, it eases back to the pose it was in: here the rest pose, every bone as built.
      motionPose(figure, id, 2.3);
      player.stop(figure);
      for (let f = 0; f < 30; f++) player.step(figure, 1 / 30, () => restPose(figure));
      assert.equal(player.active, false, `${label}: has stopped`);
      assert.equal(
        player.step(figure, 1 / 30, () => {}),
        false,
        `${label}: and leaves the figure to the stage`,
      );
      for (const [key, bone] of figure.bones) {
        const off = bone.quaternion.toArray().map((value, i) => Math.abs(value - figure.rest.get(key).toArray()[i]));
        assert.ok(Math.max(...off) < 1e-9, `${label}: ${key} back at rest`);
        assert.ok(bone.position.distanceTo(figure.restAt.get(key)) < 1e-9, `${label}: ${key} back in place`);
      }
    }
    // Walking keeps the hips near their height standing, and lifts each foot in turn.
    {
      restPose(figure);
      const standing = at(n.hips).y;
      let lifted = [0, 0];
      for (let f = 0; f < 60; f++) {
        motionPose(figure, "walk", f / 30);
        assert.ok(Math.abs(at(n.hips).y - standing) < 0.1, `${name}: walking, the hips near their height standing`);
        lifted = lifted.map((most, i) => Math.max(most, at(feet[i][0][0]).y - feet[i][0][1]));
      }
      assert.ok(Math.min(...lifted) > 0.03, `${name}: walking lifts each foot (${lifted.map((y) => y.toFixed(2))})`);
      // A turn turns the figure, not the camera: by a quarter after a quarter of the turn.
      motionPose(figure, "turn", 2.5);
      const facing = new Vector3(0, 0, 1).applyQuaternion(
        n.hips.getWorldQuaternion(new Quaternion()).multiply(hipsRest),
      );
      assert.ok(facing.x > 0.9, `${name}: turned to its left (${facing.toArray().map((v) => v.toFixed(2))})`);
    }
  }
  // A saved VRM mid-motion is the same as one saved at rest.
  {
    const figure = bodies.woman;
    restPose(figure);
    const rest = (await exportVrm(figure, { look: {}, terms: { author: "Tester" } })).bytes;
    motionPose(figure, "crouch", 2.5);
    const crouched = (await exportVrm(figure, { look: {}, terms: { author: "Tester" } })).bytes;
    assert.ok(Buffer.compare(crouched, rest) === 0, "a VRM saved mid-crouch rests in its T-pose as one saved at rest");
  }
  // The face: a motion's own face only while the Face list is on Lively; the user's other choices win.
  {
    const player = createMotionPlayer();
    player.play(bodies.woman, "talk");
    player.step(bodies.woman, 0.1, () => {});
    assert.deepEqual(player.face("lively", 9), ["talking", 0.1], "talking talks while the face is lively");
    assert.deepEqual(player.face("angry", 9), ["angry", 9], "and keeps an expression the user chose");
    player.pause(true);
    assert.deepEqual(player.face("lively", 9), ["lively", 9], "paused, the face is the user's again");
    // A new look while it plays goes on with the motion at once, with nothing to ease from.
    assert.equal(player.adopt(bodies.tall), true, "a new figure is posed in the motion playing");
    assert.equal(player.active, true);
    player.stop(bodies.tall);
    assert.equal(createMotionPlayer().adopt(bodies.tall), false, "with nothing playing, the stage poses it");
  }
  for (const figure of Object.values(bodies)) figure.dispose();
}

// ── Generate avatar (generate.js): what a card says, what the model is told, and how its answer is read ──
{
  const gen = await import("../packages/3d-avatar-maker/src/generate.js");
  const { checkLook, NEUTRAL_LOOK } = looks;
  // A character's V2 card kept as text, and a persona's flat row; only an Engine picture path is a portrait.
  const character = gen.cardOf({
    avatarPath: "/api/avatars/file/mira.png?v=2",
    data: JSON.stringify({ data: { name: "Mira", description: "A baker.", extensions: { appearance: "Red hair." } } }),
  });
  assert.equal(character.words, "Appearance: Red hair.\nDescription: A baker.");
  assert.equal(character.picture, "/api/avatars/file/mira.png?v=2");
  const persona = gen.cardOf({
    name: "Ash",
    appearance: "Tall.",
    personality: "Calm.",
    avatarPath: "https://x.test/a.png",
  });
  assert.deepEqual(
    persona,
    { words: "Appearance: Tall.\nPersonality: Calm.", picture: null },
    "no picture from elsewhere",
  );
  assert.equal(gen.cardOf({ avatarPath: "/api/avatars/file/../secret.png" }).picture, null);
  assert.ok(gen.cardOf({ description: "word ".repeat(2000) }).words.length <= gen.MOST_WORDS + 1, "long cards are cut");
  // Only chat connections, nothing but their names and models.
  assert.deepEqual(
    gen.textConnections([
      { id: "c1", name: "Main", provider: "openai", model: "m", isDefault: "true", apiKey: "secret" },
      { id: "c2", name: "Pictures", provider: "image_generation" },
      { name: "no id" },
    ]),
    [{ id: "c1", name: "Main", model: "m", isDefault: true }],
  );
  // The menu names what the body has: its sliders, hair, beards, makeup, stubble and clothes by slot.
  const menu = await gen.designMenu();
  for (const word of ["realShape:", "  eye_tilt:", "realHair:", "realBeard:", "makeup", "stubble:", "realWear:"])
    assert.ok(menu.includes(word), `the menu has ${word}`);
  assert.ok(!/species|\bwolf\b|scales/u.test(menu), "humans only");
  assert.ok(!/^body: /mu.test(menu), "the menu offers no choice of body");
  assert.ok(menu.length < 60000, `the menu stays a size a model reads (${menu.length} characters)`);
  // Each slider is offered with its own range and how far its end moves the face or body, so a model knows a
  // nose's width is a few millimetres and sets it far enough to show.
  for (const [key] of looks.REALISTIC_SHAPES) {
    const [least, most] = looks.SHAPE_RANGE[key];
    assert.ok(
      menu.includes(`  ${key}: ${least} to ${most} (`) && menu.includes(`${looks.SHAPE_REACH_MM[key]} mm at the end`),
      `the menu gives ${key} its range and reach`,
    );
  }
  for (const mode of ["generate", "revise"])
    assert.match(
      gen.designMessages({ mode, name: "A", words: "", menu: "M", current: {} })[0].content,
      /A likeness is mostly the face/u,
      `${mode}: the model is told which sliders make a likeness`,
    );
  // The messages: a portrait, and to revise, the look now and its pictures after it.
  const made = gen.designMessages({
    name: "Mira",
    words: "Red hair.",
    menu: "MENU",
    picture: "data:image/jpeg;base64,AA",
  });
  assert.equal(made[1].images.length, 1);
  assert.ok(!made[1].content.includes("settings now"), "a new design isn't shown a look");
  const revise = gen.designMessages({
    mode: "revise",
    name: "Mira",
    words: "",
    menu: "MENU",
    current: {
      body: REALISTIC,
      colours: { lips: 0x112233 },
      realShape: { jaw: 0, nose_width: 0.5 },
      makeup: { lipstick: { amount: 1 } },
    },
    views: ["data:b", "data:f"],
    note: "older",
  });
  assert.deepEqual(revise[1].images, ["data:b", "data:f"]);
  assert.match(revise[1].content, /"lips":"#112233"/u);
  assert.match(revise[1].content, /"realShape":\{"nose_width":0\.5\}/u, "a slider as made isn't listed");
  assert.match(revise[1].content, /"lipstick":\{"amount":1\}/u, "an amount stays a number");
  assert.match(revise[1].content, /What the user wants changed: older/u);
  assert.equal(gen.designMessages({ name: "A", words: "", menu: "M" })[1].images, undefined, "no pictures, no images");
  // What's said to the model: its clothes are a record, one garment a slot, never a list.
  for (const mode of ["generate", "revise"]) {
    const said = gen.designMessages({ mode, name: "A", words: "", menu: "M", current: {} })[0].content;
    assert.ok(!/whole list/u.test(said), `${mode}: the model isn't told its clothes are a list`);
  }
  assert.match(
    gen.designMessages({ mode: "revise", name: "A", words: "", menu: "M", current: {} })[0].content,
    /realWear/u,
    "its clothes change slot by slot",
  );
  const shown = gen.lookForModel(
    checkLook({ body: "male", realShape: { fat: 1 }, realTone: 0.5, realHair: "bob", hair: "bob" }),
  );
  assert.deepEqual(
    Object.keys(shown).sort(),
    ["realHair", "realShape", "realTone"],
    "a look is shown in the menu's own fields, without its body or what an old body's look had",
  );
  // The answer: JSON past thinking and prose, read as a look of the maker's options only.
  assert.deepEqual(gen.readJson('<think>{"no":1}</think>Here: {"hair": "bob"} done'), { hair: "bob" });
  assert.equal(gen.readJson("no look"), null);
  const base = startOf("female", { realHair: "none" });
  const { look, design } = gen.designedLook(base, {
    race: "dwarf",
    shape: { nose: 0.4 },
    realShape: { nose_width: 0.4, nonsense: 3 },
    colours: { eyes: "#3366aa" },
    stubble: { shape: "light", colour: "#221100" },
    clothes: ["not_a_piece"],
    avatar: "vrm",
  });
  assert.equal(design.avatar, undefined, "never the avatar a card shows");
  for (const field of ["race", "shape", "clothes"])
    assert.equal(look[field], undefined, `no ${field} of an old body's`);
  assert.deepEqual(look.realShape, { gender: 1, nose_width: 0.4 }, "only its own sliders, over the build there was");
  assert.equal(look.colours.eyes, 0x3366aa);
  assert.equal(look.stubble.colour, 0x221100, "stubble's colour read from #rrggbb");
  const other = gen.designedLook(base, { body: "male", realBeard: "full", physics: { hair: { on: false } } });
  assert.equal(other.look.body, REALISTIC, "a design doesn't change the body");
  assert.deepEqual(Object.keys(other.design), ["realBeard"], "or which parts move on springs");
  const kept = gen.designedLook(base, { colours: { lips: "#aa2233" } }).look;
  assert.deepEqual(
    [kept.realHair, kept.realShape, kept.colours.lips],
    ["none", { gender: 1 }, 0xaa2233],
    "a revision keeps the rest",
  );
}
// ── The Realistic body (realistic.js), the maker's one body ──
{
  const { REALISTIC_HAIR, REALISTIC_SHAPES } = looks;
  const { FACE_MOVES } = await import("../packages/3d-avatar-maker/src/face.js");
  const { exportVrm } = await import("../packages/3d-avatar-maker/src/exporter.js");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { VRMLoaderPlugin } = await import("@pixiv/three-vrm");
  const { Vector3 } = await import("three");

  // Its file has every slider and face move the lists name, each going as far as the list says.
  const choices = await avatarChoices();
  const ranges = new Map(choices.sliders.map(([key, least, most]) => [key, [least, most]]));
  for (const [key, label, tab, , ends, both] of REALISTIC_SHAPES) {
    assert.ok(choices.keys.includes(key), `the Realistic body has the ${label} slider's key`);
    assert.deepEqual(
      ranges.get(key),
      [both ? -1 : 0, 1],
      `${label} goes ${both ? "both ways" : "one way"} in its file`,
    );
    assert.ok(["body", "face"].includes(tab) && ends.length === 2, `${label} has a tab and two ends`);
  }
  for (const key of FACE_MOVES) assert.ok(choices.keys.includes(key), `the Realistic body's face has ${key}`);
  assert.deepEqual(choices.clothes, [], "no list of pieces: its clothes are its own, by slot (REALISTIC_CLOTHES)");

  // A look keeps its own fields, held within what they can be.
  const kept = checkLook({
    body: REALISTIC,
    realShape: { gender: 5, fat: -1, waist: -0.4, made_up: 1 },
    realTone: 2,
    realHair: "made up",
  });
  assert.equal(kept.body, REALISTIC);
  assert.equal(kept.realShape.gender, 1, "a slider is held to its range");
  assert.ok(!(kept.realShape.fat < 0), "a one-way slider doesn't go backwards");
  assert.equal(kept.realShape.waist, -0.4, "a two-way slider goes both ways");
  assert.ok(!("made_up" in kept.realShape), "a slider it doesn't have isn't kept");
  assert.equal(kept.realTone, 1, "the skin's tone is held to 0…1");
  assert.equal(kept.realHair, undefined, "a hair style it doesn't have isn't kept");

  const start = (over = {}) => checkLook({ ...NEUTRAL_LOOK, body: REALISTIC, realShape: { gender: 1 }, ...over });
  const figure = await createAvatar(start(), "Test", "auto");
  assert.equal(figure.avatar.body, REALISTIC);
  for (const bone of [...VRM_REQUIRED, "leftEye", "rightEye", "leftIndexProximal", "rightThumbDistal"])
    assert.ok(figure.humanoid[bone], `realistic: has its ${bone} bone`);
  const names = figure.meshes.map((mesh) => mesh.name);
  for (const part of [
    ...["skin_head", "skin_torso", "skin_arms", "skin_legs"],
    ...["mouth", "iris", "eye_white", "cornea", "brows", "lashes", "hair"],
  ])
    assert.ok(names.includes(part), `realistic: has its ${part}`);
  assert.ok(
    figure.meshes.every((mesh) => mesh.isSkinnedMesh),
    "realistic: skinned meshes",
  );
  const box = new Box3().setFromObject(figure.object);
  assert.ok(Math.abs(box.min.y) < 0.01, `realistic: stands on the floor (lowest point ${box.min.y.toFixed(3)})`);
  assert.ok(box.max.y > 1.5 && box.max.y < 2, `realistic: a person's height (${box.max.y.toFixed(2)} m)`);
  const drop = (of) =>
    of.humanoid.leftUpperArm.getWorldPosition(new Vector3()).y - of.humanoid.leftHand.getWorldPosition(new Vector3()).y;
  restPose(figure);
  const atRest = drop(figure);
  tPose(figure);
  assert.ok(Math.abs(drop(figure)) < 0.01, `realistic: arms level in the T-pose (${drop(figure).toFixed(3)})`);
  relaxedPose(figure, 0);
  assert.ok(drop(figure) > atRest, "realistic: arms lower in the relaxed pose than at rest");
  restPose(figure);

  // The face's moves are live on the head, and on the brows that lie on it; each eye turns on its own bone,
  // which sits inside the eyeball.
  const mesh = (of, name) => of.meshes.find((each) => each.name === name);
  for (const key of FACE_MOVES)
    assert.ok(key in mesh(figure, "skin_head").morphTargetDictionary, `realistic: its head has the ${key} move`);
  assert.ok("surprised" in mesh(figure, "brows").morphTargetDictionary, "realistic: its brows rise with the face");
  // (From the points alone: a geometry's own box also takes in how far its face moves reach.)
  const boxOf = (of, name) => new Box3().setFromBufferAttribute(mesh(of, name).geometry.attributes.position);
  const eye = figure.bones.get("eye_l").getWorldPosition(new Vector3());
  const whites = boxOf(figure, "eye_white");
  assert.ok(
    eye.x > 0 && eye.y > whites.min.y && eye.y < whites.max.y,
    "realistic: the left eye's bone is in its eyeball",
  );

  // Sliders: a male build is broader in the shoulders; longer legs lengthen the bones; the height is a size.
  const shoulders = (of) =>
    of.humanoid.leftUpperArm.getWorldPosition(new Vector3()).x -
    of.humanoid.rightUpperArm.getWorldPosition(new Vector3()).x;
  const legs = (of) =>
    of.humanoid.leftUpperLeg.getWorldPosition(new Vector3()).y - of.humanoid.leftFoot.getWorldPosition(new Vector3()).y;
  const male = await createAvatar(start({ realShape: { gender: -1 } }), "Test", "auto");
  assert.ok(shoulders(male) > shoulders(figure) + 0.01, "realistic: a male build has wider shoulders, bones and all");
  const leggy = await createAvatar(start({ realShape: { gender: 1, proportions: 1 } }), "Test", "auto");
  assert.ok(legs(leggy) > legs(figure) + 0.01, "realistic: longer legs move the leg's joints");
  assert.ok(
    Math.abs(new Box3().setFromObject(leggy.object).min.y) < 0.01,
    "realistic: and it still stands on the floor",
  );
  const tall = await createAvatar(start({ height: 1.1 }), "Test", "auto");
  assert.ok(
    Math.abs(new Box3().setFromObject(tall.object).max.y / box.max.y - 1.1) < 0.01,
    "realistic: the height slider sizes the whole figure",
  );
  // The hair stays on the head whatever the sliders make of it: its top within a centimetre or so of the scalp's.
  for (const [name, shape] of [
    ["female", { gender: 1 }],
    ["male", { gender: -1 }],
    ["old and heavy", { gender: 1, old: 1, fat: 1 }],
    ["other features", { gender: -1, features_african: 1, proportions: -1 }],
  ]) {
    const made = await createAvatar(start({ realShape: shape }), "Test", "auto");
    const gap = boxOf(made, "hair").max.y - boxOf(made, "skin_head").max.y;
    assert.ok(
      gap > -0.002 && gap < 0.02,
      `realistic, ${name}: the hair sits on the head (${(gap * 1000).toFixed(1)} mm over it)`,
    );
    made.dispose();
  }
  // Every hair style loads; none is none.
  for (const [style] of REALISTIC_HAIR) {
    const made = await createAvatar(start({ realHair: style }), "Test", "auto");
    const hair = mesh(made, "hair");
    if (style === "none") assert.ok(!hair, "realistic: no hair is no hair");
    else {
      assert.ok(hair.geometry.index.count / 3 > 20000, `realistic: the ${style} style has its strands`);
      // (The scalp under it is painted in the hair's colour, from a picture of where it lies.)
      const scalp = await readFile(join(kitRoot, "avatar", `realistic-hair-${style}-scalp.webp`));
      assert.ok(scalp.length > 1000, `realistic: the kit has the ${style} style's scalp picture`);
    }
    made.dispose();
  }

  // The hair cut or grown along its strands, within each style's range (realistic-hair.js cutHair): a short style
  // along the whole strand, a long one only below the head; the points the same points.
  {
    const hairs = await import("../packages/3d-avatar-maker/src/realistic-hair.js");
    const { HAIR_LENGTHS } = looks;
    const { load, geometryOf } = await import("../packages/3d-avatar-maker/src/kitfiles.js");
    const { hairLine } = await import("../packages/3d-avatar-maker/src/realistic-physics.js");
    const line = hairLine({ file: await load("realistic-body.pack.png") }).line;
    const lengths = (position, strands) => {
      const out = [];
      for (let s = 0; s < strands.count; s++) {
        let [length, before] = [0, null];
        for (let k = strands.levels[s]; k < strands.levels[s + 1]; k++) {
          const middle = [0, 0, 0];
          const [a, b] = [strands.at[k], strands.at[k + 1]];
          for (let p = a; p < b; p++)
            for (let c = 0; c < 3; c++) middle[c] += position[strands.order[p] * 3 + c] / (b - a);
          if (before) length += Math.hypot(...middle.map((value, c) => value - before[c]));
          before = middle;
        }
        out.push(length);
      }
      return out;
    };
    for (const style of ["pixie", "crop", "bob", "eve", "ponytail"]) {
      const geometry = geometryOf((await load(`realistic-hair-${style}.pack.png`)).meshes[0]);
      const strands = hairs.strandsOf(geometry);
      const position = geometry.attributes.position.array;
      assert.ok(strands.count > 3000, `${style}: its strands found (${strands.count})`);
      const made = lengths(position, strands);
      const [shortest, longest, from] = HAIR_LENGTHS[style];
      for (const share of [shortest, longest]) {
        const [cut, normal] = [position.slice(), geometry.attributes.normal.array.slice()];
        assert.ok(hairs.cutHair(cut, normal, strands, share, { from, line }), `${style} at ${share}: it changes`);
        const now = lengths(cut, strands);
        const ratio = now.reduce((sum, value) => sum + value, 0) / made.reduce((sum, value) => sum + value, 0);
        if (from === "root")
          assert.ok(
            Math.abs(ratio - share) < 0.03,
            `${style} at ${share}: every strand that share (${ratio.toFixed(3)})`,
          );
        else
          assert.ok(
            share < 1 ? ratio < 0.97 && ratio > share - 0.02 : ratio > 1.03 && ratio < share + 0.02,
            `${style} at ${share}: what hangs is that share, the rest as made (${ratio.toFixed(3)})`,
          );
        // (The roots stay where they grow.)
        for (let s = 0; s < strands.count; s += 97) {
          const p = strands.order[strands.at[strands.levels[s]]] * 3;
          assert.ok(Math.abs(cut[p + 1] - position[p + 1]) < 1e-6, `${style} at ${share}: strand ${s}'s root stays`);
        }
      }
    }
    // Built: long hair cut to its shortest ends higher, grown to its longest lower, its chains still swinging.
    const lowest = (of) => boxOf(of, "hair").min.y;
    const swings = (of) => of.springs.filter((spring) => /^hair/iu.test(spring.name)).length;
    const asMade = await createAvatar(start({ realHair: "eve" }), "Test", "auto");
    const short = await createAvatar(start({ realHair: "eve", hairLength: -1 }), "Test", "auto");
    const long = await createAvatar(start({ realHair: "eve", hairLength: 1 }), "Test", "auto");
    assert.ok(lowest(short) > lowest(asMade) + 0.15, "realistic: long hair cut short ends well higher");
    assert.ok(lowest(long) < lowest(asMade) - 0.1, "realistic: grown longer it ends lower");
    assert.equal(swings(short), swings(asMade), "realistic: cut short, its chains are all there");
    assert.equal(swings(long), swings(asMade), "realistic: grown long, its chains are all there");
    assert.equal(boxOf(short, "skin_head").max.y, boxOf(asMade, "skin_head").max.y, "realistic: the head is as it was");
    for (const figure of [asMade, short, long]) figure.dispose();
  }

  // The hair coloured beyond its own colour (realistic-hair.js): drawn with a picture of its own whose bands hold
  // the colours, each strand moved onto one; the beard and brows in the hair's own colour; a saved file keeps it.
  {
    const { HAIR_DYES } = looks;
    const { paintsOf } = await import("../packages/3d-avatar-maker/src/realistic.js");
    const own = 0x2b1d14;
    const second = 0x30c0ff;
    const bandsOf = (figure) => {
      const uv = mesh(figure, "hair").geometry.attributes.uv.array;
      const count = [0, 0, 0, 0];
      for (let i = 0; i < uv.length; i += 2) count[Math.min(3, Math.floor(uv[i] * 4))]++;
      return count.map((each) => each / (uv.length / 2));
    };
    const plain = await createAvatar(start({ realHair: "eve", hairTint: own }), "Test", "auto");
    const plainBrows = mesh(plain, "brows").material.color.getHex();
    for (const [style] of HAIR_DYES.slice(1)) {
      const look = start({
        realHair: "eve",
        hairTint: own,
        realBeard: "full",
        hairDye: { style, colour: second, colour3: 0xff3060 },
      });
      const figure = await createAvatar(look, "Test", "auto");
      const hair = mesh(figure, "hair");
      const { map } = hair.material;
      assert.equal(hair.material.color.getHex(), 0xffffff, `${style}: the hair's material is white`);
      assert.equal(map.name, `realistic-hair-${style}`, `${style}: drawn with its own picture`);
      assert.equal(
        mesh(figure, "brows").material.color.getHex(),
        plainBrows,
        `${style}: the brows keep the hair's colour`,
      );
      // (The second colour is in the picture: bright blue, where the hair's own is dark brown.)
      const { data, width, height } = map.image;
      let blue = 0;
      for (let i = 0; i < width * height * 4; i += 4) if (data[i + 2] > 120 && data[i + 2] > data[i] + 60) blue++;
      assert.ok(blue > width * height * 0.03, `${style}: its picture has the second colour (${blue} pixels)`);
      const bands = bandsOf(figure);
      if (["ombre", "roots", "tips"].includes(style)) assert.equal(bands[0], 1, `${style}: every strand on one band`);
      else
        assert.ok(
          bands[1] > 0.005 && bands[0] > 0.3,
          `${style}: some strands coloured, more not (${bands.map((b) => b.toFixed(2))})`,
        );
      if (style === "half") assert.ok(Math.abs(bands[1] - 0.5) < 0.05, "half and half: half the strands");
      if (style === "highlights" || style === "streaks")
        assert.ok(bands[2] > 0, `${style}: the third colour has its strands`);
      // Saved: the hair's texture coordinates, with the strands on their bands, and the look.
      if (style === "streaks") {
        for (const each of figure.meshes)
          for (const material of [each.material].flat())
            Object.assign(material, { map: null, normalMap: null, roughnessMap: null }); // (no pictures in Node)
        const glb = await exportGlb(figure, { look, name: "Dyed" });
        const { json, bin } = readGlb(glb.bytes);
        const saved = json.meshes[json.nodes.find((node) => node.name === "hair").mesh];
        const accessor = json.accessors[saved.primitives[0].attributes.TEXCOORD_0];
        const view = json.bufferViews[accessor.bufferView];
        const at = bin.byteOffset + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
        const uv = new Float32Array(bin.buffer.slice(at, at + accessor.count * 8));
        const onBand = [1, 2].map(
          (band) => uv.filter((value, i) => i % 2 === 0 && Math.floor(value * 4) === band).length,
        );
        assert.ok(
          onBand.every((count) => count > 100),
          `a saved file keeps the streaks' strands on their bands (${onBand})`,
        );
        assert.deepEqual(
          lookInGlb(glb.bytes).look.hairDye,
          look.hairDye,
          "a saved file keeps the colouring in its look",
        );
      }
      figure.dispose();
    }
    // Dark roots paint the scalp under the hair in the roots' colour.
    const scalp = (look) =>
      paintsOf("head", { realFlush: 0, ...look }, new Color(own)).find((paint) => paint.mask.includes("scalp")).colour;
    assert.notEqual(
      scalp({ realHair: "eve", hairDye: { style: "roots", colour: 0xeeeeee } }),
      scalp({ realHair: "eve" }),
      "dark roots: the scalp in the roots' colour",
    );
    plain.dispose();
  }

  // Saved as a GLB and as a VRM, with its face and eyes, and its look back out.
  for (const each of figure.meshes)
    for (const material of [each.material].flat())
      Object.assign(material, { map: null, normalMap: null, roughnessMap: null }); // (no pictures in Node)
  const look = start({ realHair: "bob", realTone: 0.25 });
  const glb = await exportGlb(figure, { look, name: "Realistic" });
  const file = readGlb(glb.bytes).json;
  assert.equal(file.meshes.length, figure.meshes.length, "realistic: every mesh is in the saved file");
  assert.deepEqual(lookInGlb(glb.bytes), { name: "Realistic", look }, "realistic: the look comes back out");
  const cornea = file.materials.find((material) => material.name.startsWith("cornea"));
  assert.equal(cornea.alphaMode, "BLEND", "realistic: the eye's clear front is saved see-through");
  const vrmFile = await exportVrm(figure, { look, name: "Realistic", terms: { author: "Tester" } });
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const bytes = vrmFile.bytes;
  const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
  const vrm = gltf.userData.vrm;
  assert.ok(vrm?.humanoid, "realistic: three-vrm reads it as a VRM");
  vrm.scene.updateMatrixWorld(true);
  const at = (bone) => vrm.humanoid.getRawBoneNode(bone).getWorldPosition(new Vector3());
  assert.ok(Math.abs(at("leftUpperArm").y - at("leftHand").y) < 0.01, "realistic: its VRM rests with its arms level");
  assert.ok(at("leftToes").z > at("leftFoot").z, "realistic: its VRM faces +Z");
  for (const key of FACE_MOVES)
    assert.ok(vrm.expressionManager.getExpression(key), `realistic: its VRM has the ${key} expression`);
  assert.ok(vrm.lookAt, "realistic: its VRM's eyes can look");
  // Underwear is painted on the skin unless the look goes bare: panties and a bra on the female side of the
  // first slider, boxer briefs on the male side. Each is a picture of its own in the kit.
  {
    const pictures = (of) =>
      Object.fromEntries(
        ["head", "torso", "arms", "legs"].map((part) => {
          const { map, normalMap, roughnessMap } = mesh(of, `skin_${part}`).material;
          return [part, [map.name, normalMap.name, roughnessMap.name]];
        }),
      );
    const dressed = await createAvatar(start(), "Test", "auto");
    const boxers = await createAvatar(start({ realShape: { gender: -1 } }), "Test", "auto");
    const bare = await createAvatar(start({ realBare: true }), "Test", "auto");
    assert.equal(checkLook({ body: REALISTIC, realBare: "yes" }).realBare, undefined, "going bare takes a plain true");
    assert.deepEqual(pictures(dressed).torso, [
      "realistic-skin-torso-light-female",
      "realistic-skin-torso-normal-female",
      "realistic-skin-torso-rough-female",
    ]);
    assert.equal(pictures(dressed).legs[0], "realistic-skin-legs-light-female", "the panties' edge runs onto the legs");
    assert.equal(pictures(boxers).torso[0], "realistic-skin-torso-light-male", "a male build has boxer briefs");
    assert.equal(pictures(boxers).legs[2], "realistic-skin-legs-rough-male", "whose legs are on the legs' pictures");
    assert.equal(pictures(bare).torso[0], "realistic-skin-torso-light", "bare, the skin is as the model has it");
    assert.equal(pictures(bare).legs[1], "realistic-skin-legs-normal");
    for (const made of [dressed, boxers, bare]) {
      assert.equal(pictures(made).head[0], "realistic-skin-head-light", "nothing is painted on the head");
      assert.equal(pictures(made).arms[2], "realistic-skin-arms-rough", "or on the arms");
      for (const names of Object.values(pictures(made)))
        for (const name of names)
          assert.ok((await readFile(join(kitRoot, "avatar", `${name}.webp`))).length > 500, `the kit has ${name}`);
      made.dispose();
    }
  }
  // Eyes: an eye picture, or the model's own iris in a colour. Each is a tile of one picture, and the iris's
  // texture coordinates are moved into the look's tile, the iris's middle in the tile's middle.
  {
    const { EYE_PICTURES, TINT } = looks;
    const tileOf = (of) => {
      const uv = mesh(of, "iris").geometry.attributes.uv;
      const box = new Box3();
      for (let i = 0; i < uv.count; i++) box.expandByPoint(new Vector3(uv.getX(i), uv.getY(i), 0));
      const middle = box.getCenter(new Vector3());
      assert.ok(box.max.x - box.min.x < 0.2 && box.max.y - box.min.y < 0.2, "the iris stays inside one tile");
      return [
        Math.floor(middle.x * 5),
        Math.floor(middle.y * 5),
        +((middle.x * 5) % 1).toFixed(2),
        +((middle.y * 5) % 1).toFixed(2),
      ];
    };
    const tinted = await createAvatar(start({ colours: { eyes: 0x3f6f8a } }), "Test", "auto");
    assert.equal(tinted.avatar.eyePicture, TINT, "the eyes start as a colour of one's own");
    assert.deepEqual(tileOf(tinted), [4, 4, 0.5, 0.5], "a colour is laid on the grey iris, the last tile");
    const blue = mesh(tinted, "iris").material.color;
    assert.ok(blue.b > blue.r, "and the iris's material carries the colour");
    const at = EYE_PICTURES.findIndex(([picture]) => picture === "cat-green");
    const cat = await createAvatar(start({ eyePicture: "cat-green" }), "Test", "auto");
    assert.deepEqual(tileOf(cat), [at % 5, Math.floor(at / 5), 0.5, 0.5], "an eye picture is its own tile");
    assert.equal(mesh(cat, "iris").material.color.getHex(), 0xffffff, "shown as it is");
    assert.equal(mesh(cat, "iris").material.map.name, "realistic-eyes");
    assert.ok(
      (await readFile(join(kitRoot, "avatar", "realistic-eyes.webp"))).length > 50000,
      "the kit has the irises' picture",
    );
    assert.equal(EYE_PICTURES.length, 24, "24 eye pictures and the grey iris fill the picture's 25 tiles");
    for (const made of [tinted, cat]) made.dispose();
  }
  // Brows and lashes: strands tied to the skin under their roots. The lashes shut with the lid, the brows come
  // in fourteen styles of their own files, in the hair's colour unless given their own.
  {
    const { REALISTIC_BROWS, REALISTIC_BROWS_USUAL } = looks;
    const furthest = (of, name, key) => {
      const made = mesh(of, name);
      const moves = made.geometry.morphAttributes.position[made.morphTargetDictionary[key]];
      let most = 0;
      for (let i = 0; i < moves.count; i++) most = Math.max(most, -moves.getY(i));
      return most;
    };
    const lid = furthest(figure, "skin_head", "blink");
    const lash = furthest(figure, "lashes", "blink");
    assert.ok(lid > 0.006, `realistic: a blink brings the lid down (${(lid * 1000).toFixed(1)} mm)`);
    assert.ok(
      lash > lid * 0.85 && lash <= lid + 1e-6,
      `realistic: the upper lashes come down with it (${(lash * 1000).toFixed(1)} mm)`,
    );
    const lashes = mesh(figure, "lashes").geometry;
    assert.ok(lashes.index.count / 3 > 2000, "realistic: both eyes have their lashes");
    const lashBox = boxOf(figure, "lashes");
    const eyeBox = boxOf(figure, "eye_white");
    assert.ok(
      lashBox.min.y > eyeBox.min.y - 0.006 && lashBox.max.y < eyeBox.max.y + 0.006 && lashBox.max.z > eyeBox.max.z,
      "realistic: the lashes are on the lids, in front of the eyes",
    );
    assert.equal(figure.avatar.realBrows, REALISTIC_BROWS_USUAL, "the brows start as the model's usual style");
    assert.equal(checkLook({ body: REALISTIC, realBrows: REALISTIC_BROWS + 1 }).realBrows, undefined);
    assert.equal(checkLook({ body: REALISTIC, realBrows: 2.5 }).realBrows, undefined, "a brow style is a whole number");
    assert.equal(checkLook({ body: REALISTIC, realBrows: 3 }).realBrows, 3);
    const sizes = new Set();
    for (let style = 1; style <= REALISTIC_BROWS; style++) {
      const made = await createAvatar(start({ realBrows: style }), "Test", "auto");
      const brows = mesh(made, "brows");
      assert.ok(brows.geometry.index.count / 3 > 1000, `realistic: brow style ${style} has its hairs`);
      const gap = boxOf(made, "brows").getCenter(new Vector3()).y - boxOf(made, "eye_white").getCenter(new Vector3()).y;
      assert.ok(
        gap > 0.008 && gap < 0.035,
        `realistic: brow style ${style} is over the eyes (${(gap * 1000).toFixed(1)} mm up)`,
      );
      sizes.add(brows.geometry.attributes.position.count);
      made.dispose();
    }
    assert.ok(sizes.size > REALISTIC_BROWS / 2, "the brow styles are different brows");
    const red = await createAvatar(start({ colours: { brows: 0xaa2211 } }), "Test", "auto");
    const browColour = mesh(red, "brows").material.color;
    const lashColour = mesh(red, "lashes").material.color;
    assert.ok(browColour.r > browColour.b * 2, "the brows take a colour of their own");
    assert.ok(lashColour.r < browColour.r * 0.5, "and the lashes are that colour, darker");
    red.dispose();
  }
  // Paint on the skin: makeup, lips, stubble and nail colour, each laid through a picture of where in the kit.
  {
    const { paintsOf } = await import("../packages/3d-avatar-maker/src/realistic.js");
    const { Color } = await import("three");
    const hair = new Color(0x402010);
    // (These looks leave out the skin's own colour, realFlush, to see the rest alone; it is checked below.)
    const masks = (part, look) =>
      paintsOf(part, { realFlush: 0, ...look }, hair).map((paint) => paint.mask.replace("realistic-", ""));
    const plain = { realHair: "bob" };
    assert.deepEqual(masks("head", plain), ["hair-bob-scalp"], "a plain look paints only the scalp under its hair");
    assert.deepEqual(masks("head", { realHair: "none" }), [], "and nothing with no hair");
    for (const part of ["torso", "arms", "legs"]) assert.deepEqual(masks(part, plain), [], `nothing on the ${part}`);
    const made = {
      realHair: "none",
      realFlush: 0,
      stubble: { shape: "goatee", density: 0.5 },
      makeup: {
        eyeshadow: { colour: 0x6a4fa0, amount: 0.8 },
        eyeliner: { colour: 0x111111, amount: 1 },
        blush: { colour: 0xd9838b, amount: 0.5 },
        lipstick: { amount: 0.5 },
      },
      colours: { lips: 0xaa2233, nails: 0xb91c3c },
    };
    assert.deepEqual(
      masks("head", made),
      ["paint-goatee", "paint-blush", "paint-eyeshadow", "paint-eyeliner", "paint-lips"],
      "stubble first, then the makeup, the lips last",
    );
    const lips = paintsOf("head", made, hair).at(-1);
    const full = paintsOf("head", { ...made, makeup: {} }, hair).at(-1);
    assert.equal(lips.colour, "#aa2233");
    assert.ok(
      lips.strength > 0 && Math.abs(lips.strength * 2 - full.strength) < 1e-9,
      "a lipstick at half is half as strong",
    );
    assert.ok(lips.body > 0 && lips.body < 1, "makeup is a tint: the skin's own light and dark stay under it");
    const stubble = (look) => paintsOf("head", { realHair: "none", realFlush: 0, stubble: look }, hair)[0];
    assert.ok(
      stubble({ shape: "heavy", density: 1 }).strength > stubble({ shape: "light", density: 1 }).strength,
      "heavy stubble is stronger than light",
    );
    assert.ok(
      stubble({ shape: "heavy", density: 1 }).strength > stubble({ shape: "heavy", density: 0.2 }).strength,
      "and denser is stronger",
    );
    assert.notEqual(
      stubble({ shape: "heavy", density: 1, colour: 0xaa5522 }).colour,
      stubble({ shape: "heavy", density: 1 }).colour,
      "stubble takes a colour of its own, else the hair's",
    );
    assert.deepEqual(masks("arms", made), ["paint-nails"], "the nails' colour is on the arms' picture");
    assert.deepEqual(masks("legs", made), ["paint-toenails"], "and the toenails' on the legs'");
    assert.deepEqual(masks("legs", { ...made, toenails: false }), [], "unless the toenails are left out");
    for (const style of looks.STUBBLE.map(([shape]) => shape))
      assert.equal(
        masks("head", { realHair: "none", stubble: { shape: style } }).length,
        1,
        `${style} stubble is painted`,
      );
    for (const name of [
      ...["lips", "eyeshadow", "eyeliner", "blush", "stubble", "moustache", "goatee", "nails", "toenails"],
    ])
      assert.ok(
        (await readFile(join(kitRoot, "avatar", `realistic-paint-${name}.webp`))).length > 1000,
        `the kit has the picture of where the ${name} go`,
      );
    // (A built avatar keeps these fields, so they are saved with it.)
    const painted = await createAvatar(start(made), "Test", "auto");
    assert.deepEqual(painted.avatar.makeup.blush, made.makeup.blush);
    assert.equal(painted.avatar.colours.nails, 0xb91c3c);
    painted.dispose();
    // The skin's own colour: a flush under everything else unless it is turned off, and freckles if asked;
    // each held to 0…1, and a little less of the flush on a darker skin.
    const own = (look) => paintsOf("head", { realHair: "none", ...look }, hair);
    assert.deepEqual(
      own({}).map((paint) => paint.mask),
      ["made-all", "made-flush", "realistic-paint-lips"],
      "a plain look has its skin a little warmer, and the flush on its cheeks and its lips",
    );
    assert.deepEqual(
      paintsOf("legs", {}, hair).map((paint) => paint.mask),
      ["made-all"],
      "the rest of the skin is as warm, so the parts meet in one colour",
    );
    assert.deepEqual(own({ realFlush: 0 }), [], "and none when it is turned off");
    assert.deepEqual(
      own({ realFlush: 0, realFreckles: 0.5, stubble: { shape: "light" } }).map((paint) => paint.mask),
      ["made-freckles", "realistic-paint-stubble"],
      "freckles go on under the rest",
    );
    assert.ok(own({ realTone: 1 })[1].strength < own({ realTone: 0 })[1].strength, "the flush shows less on dark skin");
    assert.ok(own({ realFlush: 1 })[1].strength > own({ realFlush: 0.3 })[1].strength, "more flush is stronger");
    const held = checkLook({ body: REALISTIC, realFlush: 3, realFreckles: -1 });
    assert.equal(held.realFlush, 1, "the flush is held to 0…1");
    assert.equal(held.realFreckles, 0, "and so are freckles");
    assert.equal(checkLook({ body: REALISTIC, realFreckles: "many" }).realFreckles, undefined, "a number, or nothing");
  }
  // Ready-made faces (looks.js BUILT_IN_PRESETS): each is a checked look, keeps its face as made, and builds
  // with the sliders, hair, brows and eyes it names.
  {
    const faces = looks.BUILT_IN_PRESETS;
    assert.ok(faces.length >= 6, `the Realistic body has ready-made faces (${faces.length})`);
    for (const { name, look } of faces) {
      assert.equal(look.body, REALISTIC, `${name}: a Realistic look`);
      assert.ok(!name.startsWith("Realistic"), `${name}: named for the face alone`);
    }
    assert.ok(
      faces.some((face) => face.look.realShape.gender > 0) && faces.some((face) => face.look.realShape.gender < 0),
      "women and men",
    );
    for (const { name, look } of faces) {
      assert.deepEqual(checkLook(look), look, `${name}: its look is already a checked one`);
      assert.ok(Object.keys(look.realShape).length > 8, `${name}: its face is shaped`);
      const made = await createAvatar(start(look), "Test", "auto");
      assert.equal(made.avatar.realHair, look.realHair, `${name}: wears its hair`);
      assert.equal(made.avatar.realBrows, look.realBrows ?? looks.REALISTIC_BROWS_USUAL, `${name}: and its brows`);
      assert.ok(mesh(made, "skin_head").geometry.attributes.position, `${name}: builds`);
      made.dispose();
    }
  }
  // Sliders: every one is in a group of its tab, and moves the body. With the lids opened wider by a slider,
  // a blink still brings the upper lid's edge down to the lower lid's, as it does on the body as made.
  {
    assert.ok(REALISTIC_SHAPES.length > 140, `the Realistic body has its sliders (${REALISTIC_SHAPES.length})`);
    const groups = new Map();
    for (const [key, , tab, , , , group] of REALISTIC_SHAPES) {
      assert.ok(typeof group === "string" && group, `${key} is in a group`);
      assert.equal(groups.get(group) ?? tab, tab, `the ${group} group is on one tab`);
      groups.set(group, tab);
    }
    assert.ok(groups.size >= 14 && groups.size <= 20, `the sliders are in a handful of groups (${groups.size})`);
    const points = (of) =>
      ["skin_head", "skin_torso", "skin_arms", "skin_legs", "mouth", "iris"].flatMap((part) => [
        ...mesh(of, part).geometry.attributes.position.array,
      ]);
    const plain = points(figure);
    for (const key of ["asymmetry", "head_width", "pointed_ears", "cat_eyes", "fangs", "nail_length", "feet_size"]) {
      const made = await createAvatar(start({ realShape: { gender: 1, [key]: 1 } }), "Test", "auto");
      const moved = points(made);
      let most = 0;
      for (let i = 0; i < plain.length; i++) most = Math.max(most, Math.abs(moved[i] - plain[i]));
      assert.ok(most > 0.0005, `the ${key} slider moves the body (${(most * 1000).toFixed(1)} mm)`);
      made.dispose();
    }
    const shut = (of) => {
      // (The height of the lid's edge, the skin a blink moves furthest, with the eye shut.)
      const head = mesh(of, "skin_head");
      const blink = head.geometry.morphAttributes.position[head.morphTargetDictionary.blink];
      const at = head.geometry.attributes.position;
      let [most, height] = [0, 0];
      for (let i = 0; i < at.count; i++)
        if (at.getX(i) > 0 && -blink.getY(i) > most) [most, height] = [-blink.getY(i), at.getY(i) + blink.getY(i)];
      return height;
    };
    const wide = await createAvatar(start({ realShape: { gender: 1, upper_lids: 1, lower_lids: 1 } }), "Test", "auto");
    assert.ok(
      Math.abs(shut(wide) - shut(figure)) < 0.0003,
      `lids opened wider still shut in a blink (${((shut(wide) - shut(figure)) * 1000).toFixed(2)} mm off)`,
    );
    const lashDrop = (of) => {
      const made = mesh(of, "lashes");
      const blink = made.geometry.morphAttributes.position[made.morphTargetDictionary.blink];
      let most = 0;
      for (let i = 0; i < blink.count; i++) most = Math.max(most, -blink.getY(i));
      return most;
    };
    assert.ok(lashDrop(wide) > lashDrop(figure) + 0.0005, "and the lashes come down the further with them");
    wide.dispose();
  }
  // Hair draped over the body (drape.js): a strand walked from its root, each piece set down as it was made
  // and pushed out along the skin where it would lie under it, keeping its length.
  {
    const { drape, skinCloud, strandOrder } = await import("../packages/3d-avatar-maker/src/drape.js");
    // A ball of skin, and one strand hanging straight down through it, as a ribbon of two points a step.
    const ball = { position: [], normal: [], keep: () => true };
    for (let i = 0; i < 4000; i++) {
      const [up, round] = [Math.acos(1 - (2 * (i + 0.5)) / 4000), Math.PI * (1 + Math.sqrt(5)) * i];
      const out = [Math.sin(up) * Math.cos(round), Math.cos(up), Math.sin(up) * Math.sin(round)];
      ball.position.push(...out.map((c) => c * 0.1));
      ball.normal.push(...out);
    }
    const steps = 16;
    const made = new Float32Array(steps * 6);
    const uv = new Float32Array(steps * 4);
    for (let k = 0; k < steps; k++)
      for (const [side, x] of [-0.001, 0.001].entries()) {
        made.set([0.03 + x, 0.2 - k * 0.025, 0.01], (k * 2 + side) * 3);
        uv.set([0.5, 1 - k / (steps - 1)], (k * 2 + side) * 2);
      }
    const order = strandOrder({ attributes: { uv: { array: uv } } });
    assert.deepEqual([order.strands.length - 1, order.points.length - 1], [1, steps], "one strand of sixteen points");
    const laid = made.slice();
    const moved = drape(laid, order, skinCloud([ball]), { top: 1, clear: 0.004 });
    assert.ok(moved > 8, `the strand is moved where it met the ball (${moved} points)`);
    const middle = (from, k) => [0, 1, 2].map((c) => (from[k * 6 + c] + from[k * 6 + 3 + c]) / 2);
    for (let k = 0; k < steps; k++) {
      const at = middle(laid, k);
      assert.ok(
        Math.hypot(...at) > 0.1 + 0.002,
        `point ${k} lies outside the ball (${Math.hypot(...at).toFixed(3)} m out)`,
      );
      if (!k) continue;
      const [length, was] = [laid, made].map((from) =>
        Math.hypot(...middle(from, k).map((c, i) => c - middle(from, k - 1)[i])),
      );
      assert.ok(Math.abs(length - was) < was * 0.35, `piece ${k} keeps its length (${(length * 1000).toFixed(1)} mm)`);
    }
    assert.ok(middle(laid, steps - 1)[1] < -0.05, "and it hangs on down past the ball");
    assert.deepEqual([...laid.slice(0, 12)], [...made.slice(0, 12)], "above the ball it is as made");

    // On the body: no point of long hair lies under the skin of a heavy build or a broad one, where it did
    // by centimetres before; the built body's hair is all but as made.
    const under = (of, part = "hair") => {
      const hair = mesh(of, part).geometry.attributes.position.array;
      const cell = 0.03;
      const grid = new Map();
      const skin = [];
      for (const part of ["skin_torso", "skin_arms", "skin_head"]) {
        const { position, normal } = mesh(of, part).geometry.attributes;
        for (let v = 0; v < position.count; v++) {
          const [x, y, z] = [position.getX(v), position.getY(v), position.getZ(v)];
          if (y > 1.56 || y < 1 || Math.abs(x) > 0.3) continue;
          const key = `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
          grid.set(key, [...(grid.get(key) ?? []), skin.length]);
          skin.push([x, y, z, normal.getX(v), normal.getY(v), normal.getZ(v)]);
        }
      }
      let [count, deepest] = [0, 0];
      for (let v = 0; v < hair.length; v += 3) {
        if (hair[v + 1] > 1.53) continue;
        const at = [0, 1, 2].map((c) => Math.floor(hair[v + c] / cell));
        let [best, nearest] = [null, 0.06 ** 2];
        for (let dx = -1; dx <= 1; dx++)
          for (let dy = -1; dy <= 1; dy++)
            for (let dz = -1; dz <= 1; dz++)
              for (const i of grid.get(`${at[0] + dx},${at[1] + dy},${at[2] + dz}`) ?? []) {
                const gap = [0, 1, 2].reduce((sum, c) => sum + (skin[i][c] - hair[v + c]) ** 2, 0);
                if (gap < nearest) [best, nearest] = [skin[i], gap];
              }
        if (!best) continue;
        const over = [0, 1, 2].reduce((sum, c) => sum + (hair[v + c] - best[c]) * best[3 + c], 0);
        if (over < -0.001) count++;
        deepest = Math.min(deepest, over);
      }
      return { count, deepest };
    };
    const asMade = await createAvatar(start({ realHair: "eve" }), "Test", "auto");
    for (const [name, shape] of [
      ["heavy", { gender: 1, fat: 1, breasts: 1 }],
      ["broad", { gender: -1, shoulders: 1, muscular: 1, trapezius: 1 }],
    ]) {
      const build = await createAvatar(start({ realHair: "eve", realShape: shape }), "Test", "auto");
      const { count, deepest } = under(build);
      assert.equal(
        count,
        0,
        `realistic, ${name}: no hair under the skin (${(-deepest * 1000).toFixed(1)} mm at the deepest)`,
      );
      // (And where it rests on the shoulders and chest, it still meets them when it swings.)
      const met = new Set(
        build.springs
          .filter((spring) => /^hair/iu.test(spring.name))
          .flatMap((spring) => spring.colliders.map((each) => each.bone.name)),
      );
      for (const bone of ["Head", "spine_03"])
        assert.ok(met.has(bone), `realistic, ${name}: its hair meets the ${bone}`);
      assert.ok(met.has("clavicle_l") || met.has("clavicle_r"), `realistic, ${name}: its hair meets a shoulder`);
      build.dispose();
    }
    asMade.dispose();
    // The styles grown for this package (assets/scripts/groom.py) are worn the same way: the long ones swing
    // and lie on a heavy build's shoulders and chest, the short ones stay as they are.
    const hairSprings = (of) => of.springs.filter((spring) => /^hair/iu.test(spring.name));
    assert.ok(REALISTIC_HAIR.length >= 21, `the Realistic body has its hair styles (${REALISTIC_HAIR.length})`);
    for (const style of ["wavy", "braid", "twin_tails", "ponytail"]) {
      const build = await createAvatar(
        start({ realHair: style, realShape: { gender: 1, fat: 1, breasts: 1 } }),
        "Test",
        "auto",
      );
      const { count, deepest } = under(build);
      // (A point or two of a waved or curled strand may sit a millimetre under: before draping it was
      // tens of thousands of points, centimetres deep.)
      assert.ok(
        count <= 20 && deepest > -0.003,
        `realistic, ${style}: no hair under a heavy build's skin (${count} points, ${(-deepest * 1000).toFixed(1)} mm)`,
      );
      assert.ok(hairSprings(build).length > 0, `realistic, ${style}: it swings`);
      build.dispose();
    }
    for (const style of ["buzz", "crop"]) {
      const build = await createAvatar(start({ realHair: style }), "Test", "auto");
      assert.equal(hairSprings(build).length, 0, `realistic, ${style}: short hair has nothing to swing`);
      const top = boxOf(build, "hair").max.y - boxOf(build, "skin_head").max.y;
      assert.ok(
        top > 0 && top < 0.06,
        `realistic, ${style}: it stands a little off the head (${(top * 1000).toFixed(0)} mm)`,
      );
      build.dispose();
    }

    // Beards (make_realistic.py GROOMED_BEARDS): strands on the beard's ground, which move with the face as the
    // brows do, lie over a heavy build's chest as the hair does, and have the skin under them painted.
    const { REALISTIC_BEARDS } = looks;
    const { paintsOf } = await import("../packages/3d-avatar-maker/src/realistic.js");
    const { Color } = await import("three");
    const man = (over = {}) => start({ realHair: "crop", realShape: { gender: -1 }, ...over });
    const plain = await createAvatar(man(), "Test", "auto");
    assert.equal(plain.avatar.realBeard, "none", "realistic: no beard unless one is chosen");
    assert.ok(!mesh(plain, "beard"), "realistic: and none is drawn");
    plain.dispose();
    assert.equal(
      checkLook({ body: REALISTIC, realBeard: "made_up" }).realBeard,
      undefined,
      "a beard it doesn't have isn't kept",
    );
    assert.deepEqual(
      checkLook({ body: REALISTIC, realBeard: "goatee", colours: { beard: 0x884422 } }),
      { body: REALISTIC, realBeard: "goatee", colours: { beard: 0x884422 } },
      "a beard and its own colour are kept",
    );
    for (const [style, label] of REALISTIC_BEARDS.slice(1)) {
      const build = await createAvatar(man({ realBeard: style }), "Test", "auto");
      const beard = mesh(build, "beard");
      assert.ok(beard?.geometry.index.count / 3 > 4000, `realistic: the ${label} has its strands`);
      // (Its bottom stays on the face and neck, near the chin: no beard starts on the cheekbones or the chest.)
      const [box, head] = [boxOf(build, "beard"), boxOf(build, "skin_head")];
      assert.ok(box.max.y < head.max.y - 0.1, `realistic: the ${label} is on the lower face`);
      const moves = beard.geometry.morphAttributes.position[beard.morphTargetDictionary.aa];
      let drop = 0;
      for (let i = 0; i < moves.count; i++) drop = Math.max(drop, -moves.getY(i));
      const opens = !/moustache|walrus|mutton/u.test(style);
      assert.ok(
        opens ? drop > 0.005 : drop < 0.02,
        `realistic: the ${label} ${opens ? "comes down with the jaw" : "stays with the lip and cheeks"} as the mouth opens (${(drop * 1000).toFixed(1)} mm)`,
      );
      assert.ok(
        (await readFile(join(kitRoot, "avatar", `realistic-beard-${style}-skin.webp`))).length > 500,
        `the kit has the picture of where the ${label} grows`,
      );
      build.dispose();
    }
    const heavy = await createAvatar(
      man({ realBeard: "long", realShape: { gender: -1, fat: 1, muscular: 1 } }),
      "Test",
      "auto",
    );
    // (Counted by casting rays at the skin's own triangles, an odd number of crossings being inside: a beard
    // lies close in the grooves of a heavy chest and under the jaw, where judging by the nearest skin point's
    // plane misleads. A strand's root, which grows from the skin, isn't counted.)
    {
      const { BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster } = await import("three");
      const shell = heavy.meshes
        .filter((each) => /^skin_|^mouth$|^eye_white$|^cornea$|^iris$/u.test(each.name))
        .map((each) => {
          const geometry = new BufferGeometry();
          geometry.setAttribute("position", each.geometry.attributes.position);
          geometry.setIndex(each.geometry.index);
          return new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
        });
      const ways = [new Vector3(1, 0.13, 0.21), new Vector3(-0.3, 0.05, 1), new Vector3(0.1, -0.2, -1)].map((way) =>
        way.normalize(),
      );
      const { position, uv } = mesh(heavy, "beard").geometry.attributes;
      const caster = new Raycaster();
      const at = new Vector3();
      let [inside, counted] = [0, 0];
      for (let v = 0; v < position.count; v += 5) {
        if (uv.getY(v) > 0.9) continue;
        at.fromBufferAttribute(position, v);
        counted++;
        let votes = 0;
        for (const way of ways) {
          caster.set(at, way);
          if (caster.intersectObjects(shell, false).length % 2) votes++;
        }
        if (votes >= 2) inside++;
      }
      assert.ok(
        inside < counted * 0.005,
        `realistic: a long beard lies over a heavy build's chest (${inside} of ${counted} points inside)`,
      );
    }
    heavy.dispose();
    const hair = new Color(0x402010);
    const ground = (look) =>
      paintsOf("head", { realHair: "none", realFlush: 0, ...look }, hair).map((paint) => paint.mask);
    assert.deepEqual(ground({ realBeard: "full" }), ["realistic-beard-full-skin"], "the skin under a beard is painted");
    assert.deepEqual(ground({ realBeard: "none" }), [], "and nothing with none");
    const [own, left] = [
      paintsOf("head", { realHair: "none", realFlush: 0, realBeard: "full", colours: { beard: 0xaa4411 } }, hair)[0]
        .colour,
      paintsOf("head", { realHair: "none", realFlush: 0, realBeard: "full" }, hair)[0].colour,
    ];
    assert.notEqual(own, left, "in the beard's own colour, else the hair's");
  }
  // Clothes on this body: each garment worn and weighted, the skin under it not drawn, and over a heavy build
  // still outside the skin.
  // A wide leg's hem hangs round, as made: its band isn't drawn in to the skin (realistic-clothes.js HUG_MADE). Drawn
  // in from further than the skin cloud surely reaches, some of it was and some wasn't, a flap at each side seam.
  {
    const figure = await createAvatar(
      start({
        realHair: "none",
        realWear: { bottom: { item: "leggings", options: { legs: "wide", length: "bike" } } },
      }),
      "Test",
      "auto",
    );
    const { position } = mesh(figure, "cloth-leggings").geometry.attributes;
    let hem = Infinity;
    for (let i = 0; i < position.count; i++) hem = Math.min(hem, position.getY(i));
    const ring = [];
    for (let i = 0; i < position.count; i++)
      if (position.getX(i) > 0.03 && position.getY(i) < hem + 0.012) ring.push([position.getX(i), position.getZ(i)]);
    const [cx, cz] = [0, 1].map((c) => ring.reduce((sum, point) => sum + point[c], 0) / ring.length);
    // (How far each point stands out past the cloth round it, within 15° either side: a flap is a spike.)
    const round = ring.map(([x, z]) => [Math.atan2(z - cz, x - cx), Math.hypot(x - cx, z - cz)]);
    let spike = 0;
    for (const [angle, reach] of round) {
      const beside = round
        .filter(([other]) => Math.abs(Math.atan2(Math.sin(other - angle), Math.cos(other - angle))) < 0.26)
        .map(([, other]) => other)
        .sort((a, b) => a - b);
      spike = Math.max(spike, reach - beside[Math.floor(beside.length / 2)]);
    }
    assert.ok(
      spike < 0.006,
      `a wide leg's hem hangs round, no flap at its seams (${(spike * 1000).toFixed(1)} mm out past the cloth beside it)`,
    );
    figure.dispose?.();
  }
  {
    const { BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, SRGBColorSpace } =
      await import("three");
    const dressed = (realWear, shape = { gender: 1 }) =>
      start({ realHair: "none", realBare: true, realShape: shape, realWear });
    const drawnTriangles = (of, name) => mesh(of, name).geometry.index.count / 3;
    const bare = await createAvatar(dressed(undefined), "Test", "auto");
    const { variantOf } = await import("../packages/3d-avatar-maker/src/realistic-cut.js");
    for (const [name, label, slot, layer] of looks.REALISTIC_CLOTHES) {
      // (Its family's file, or for a family built once for each cut, its cut's.)
      const preset = looks.garmentPreset(name);
      const file = variantOf(preset.family, preset.options)?.file ?? preset.family;
      // (In the maker's kit, or the clothing pack's: wardrobe.js.)
      const kit = await readFile(join(kitRoot, "avatar", `realistic-cloth-${file}.pack.png`)).catch(() =>
        readFile(join(packagesRoot, CLOTHES_ID, "garments", `realistic-cloth-${file}.pack.png`)),
      );
      assert.ok(kit.length > 1000, `the kit or the clothing pack has the ${label}`);
      const figure = await createAvatar(dressed({ [slot]: { item: name } }), "Test", "auto");
      const cloth = mesh(figure, `cloth-${name}`);
      assert.ok(cloth, `realistic: the ${label} is worn`);
      const { position, skinWeight } = cloth.geometry.attributes;
      let bad = 0;
      for (let i = 0; i < position.count; i++) {
        const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i);
        if (!Number.isFinite(position.getX(i) + position.getY(i) + position.getZ(i)) || Math.abs(sum - 1) > 1e-3) bad++;
      }
      assert.equal(bad, 0, `realistic: every point of the ${label} is placed and weighted whole`);
      const hidden = ["skin_torso", "skin_legs"].reduce(
        (sum, part) => sum + drawnTriangles(bare, part) - drawnTriangles(figure, part),
        0,
      );
      // (Fitted clothes lie close and hide the skin under them; looser ones, over them, hang clear of it. Not one of
      // a sheer or cut-out fabric, lace, which shows the skin through it.)
      const [, , , , sheer, cutOut] = looks.REALISTIC_FABRICS.find(([fabric]) => fabric === preset.fabric);
      if (layer < 2 && !(sheer > 0) && !cutOut)
        assert.ok(hidden > 50, `realistic: the skin under the ${label} isn't drawn (${hidden} triangles fewer)`);
      else assert.ok(hidden >= 0, `realistic: the ${label} hides no more skin than is there`);
      figure.dispose();
    }
    const outfit = await createAvatar(
      dressed({ top: { item: "tank_top", colour: 0x334455, fabric: "satin" }, bottom: { item: "miniskirt" } }),
      "Test",
      "auto",
    );
    const tank = mesh(outfit, "cloth-tank_top");
    // (Its colour is the cloth's own, point by point: a second colour can fade into it, and a band have its own.)
    const want = new Color().setHex(0x334455, SRGBColorSpace);
    const tint = tank.geometry.attributes.color;
    assert.ok(
      tank.material.vertexColors &&
        Math.abs(tint.getX(0) - want.r) + Math.abs(tint.getY(0) - want.g) + Math.abs(tint.getZ(0) - want.b) < 1e-3,
      "in its own colour",
    );
    assert.match(tank.material.map.name, /realistic-fabric-satin-0/u, "and its own fabric");
    assert.ok(
      mesh(outfit, "cloth-miniskirt").material.map.name.includes("denim"),
      "a garment's own fabric unless chosen",
    );
    // (Every bone a garment is bound to is one of the figure's, or a spring's the body is bound to.)
    for (const each of outfit.meshes.filter((one) => one.name.startsWith("cloth-")))
      assert.ok(
        each.skeleton.bones.every((bone) => bone.parent),
        `${each.name}: bound to the body's own bones`,
      );
    // A skirt hangs on chains from the hips (physics.js `skirt`) that swing towards where the skin would carry its
    // cloth (springs.js `follows`), and rest where it's fitted: with the body still, nothing moves. A tank top
    // doesn't hang; with the switch off, a skirt doesn't either.
    const skirtSprings = outfit.springs.filter((spring) => spring.name.startsWith("Miniskirt"));
    assert.ok(skirtSprings.length >= 8, `the miniskirt swings on ${skirtSprings.length} chains`);
    assert.ok(
      skirtSprings.every(
        (spring) =>
          spring.meets === "cloth" && spring.bones[0].parent.name === "pelvis" && spring.follows.some(Boolean),
      ),
      "each hangs from the hips and follows the skin",
    );
    assert.ok(!outfit.springs.some((spring) => spring.name.startsWith("Tank")), "a tank top doesn't hang");
    {
      const { createSprings } = await import("../packages/3d-avatar-maker/src/springs.js");
      const tips = () =>
        skirtSprings.flatMap((spring) => spring.bones.map((bone) => bone.getWorldPosition(new Vector3())));
      const before = tips();
      const swinging = createSprings(outfit);
      for (let frame = 0; frame < 30; frame++) swinging.step(1 / 30);
      const most = Math.max(...tips().map((tip, i) => tip.distanceTo(before[i])));
      assert.ok(most < 0.002, `a still skirt rests as fitted (moved ${(most * 1000).toFixed(1)} mm)`);
    }
    const unswung = await createAvatar(
      { ...dressed({ bottom: { item: "miniskirt" } }), physics: { skirt: { on: false } } },
      "Test",
      "auto",
    );
    assert.ok(!unswung.springs.some((spring) => spring.meets === "cloth"), "with skirts off, nothing hangs");
    unswung.dispose();
    // Skin is hidden only under a garment: the bare midriff between a crop top and leggings is drawn, though clothes
    // lie above and below it; the navel under a tank top isn't (realistic-clothes.js coveredSkin).
    const skinBetween = async (realWear, low, high) => {
      const figure = await createAvatar(dressed(realWear), "Test", "auto");
      const torso = mesh(figure, "skin_torso");
      const [p, index] = [torso.geometry.attributes.position.array, torso.geometry.index.array];
      let drawn = 0;
      for (let t = 0; t < index.length; t += 3) {
        const v = index[t];
        if (Math.abs(p[v * 3]) < 0.03 && p[v * 3 + 1] > low && p[v * 3 + 1] < high && p[v * 3 + 2] > 0) drawn++;
      }
      figure.dispose();
      return drawn;
    };
    assert.ok(
      (await skinBetween({ top: { item: "crop_top" }, bottom: { item: "leggings" } }, 1.1, 1.14)) > 10,
      "the midriff between a crop top and leggings is drawn",
    );
    assert.equal(
      await skinBetween({ top: { item: "tank_top" } }, 1.06, 1.09),
      0,
      "the navel under a tank top isn't drawn",
    );
    // (Panties under shorts hide no less of the skin than the shorts alone: the skin along the panties' leg line,
    // kept drawn for the panties' own hem, was drawn under the shorts too and showed through them as the legs moved.)
    const drawnSkin = async (realWear) => {
      const figure = await createAvatar(dressed(realWear, { gender: 1, glutes: 1 }), "Test", "auto");
      const count = drawnTriangles(figure, "skin_torso") + drawnTriangles(figure, "skin_legs");
      figure.dispose();
      return count;
    };
    const shorts = { bottom: { item: "leather_pants", options: { length: "micro" } } };
    const [alone, over] = [await drawnSkin(shorts), await drawnSkin({ ...shorts, panties: { item: "panties" } })];
    assert.ok(over <= alone, `panties under shorts leave no skin drawn under the shorts (${over} of ${alone})`);
    // (Front pockets hide no more of the skin than none: a slant pocket's opening ends under a belt loop, and the
    // band's top, joined to it there, was taken for part of the pocket and not an edge, so the skin was hidden up to
    // it and the cloth behind showed over the band in spikes.)
    for (const item of ["cargo_pants", "tailored_trousers"]) {
      const pocketed = (pockets) => drawnSkin({ bottom: { item, options: { pockets } } });
      const [both, back] = [await pocketed("both"), await pocketed("back")];
      assert.ok(both >= back - 10, `${item}: front pockets hide no more skin than none (${both}, ${back} drawn)`);
    }
    // A garment's thickness: a look keeps it within CLOTH_THICKNESS; the cloth stands out from where it lies by its
    // fabric's thickness as chosen, and a rim along its openings joins the two (realistic-clothes.js rimmed).
    assert.equal(
      checkLook({ realWear: { top: { item: "fitted_tee", thickness: 9, hemThickness: 0.1 } } }).realWear.top.thickness,
      looks.CLOTH_THICKNESS[1],
      "a garment's thickness is kept within its range",
    );
    {
      const teeOf = async (top) => {
        const figure = await createAvatar(dressed({ top }), "Test", "auto");
        const { geometry } = mesh(figure, "cloth-fitted_tee");
        const made = geometry.attributes.position.count - (geometry.userData.rimOf?.length ?? 0);
        const out = {
          made,
          rims: geometry.userData.rimOf?.length ?? 0,
          at: geometry.attributes.position.array.slice(),
        };
        figure.dispose();
        return out;
      };
      const [usual, thick] = [await teeOf({ item: "fitted_tee" }), await teeOf({ item: "fitted_tee", thickness: 4 })];
      assert.ok(usual.rims > 0 && thick.made === usual.made, "a garment has a rim along its openings");
      let moved = 0;
      for (let p = 0; p < usual.made; p++)
        moved += Math.hypot(...[0, 1, 2].map((c) => thick.at[p * 3 + c] - usual.at[p * 3 + c]));
      const jersey = looks.REALISTIC_FABRICS.find(([name]) => name === "jersey")[7];
      assert.ok(
        moved / usual.made > jersey * 2.5,
        `a thicker garment stands further out (${((moved / usual.made) * 1000).toFixed(2)} mm)`,
      );
      // (Its fit, a family's that has fits: kept only if it's one of REALISTIC_FITS; relaxed and baggy each stand
      // further out than the one before, as Blender's cloth simulation let them settle.)
      assert.equal(
        checkLook({ realWear: { top: { item: "fitted_tee", fit: "huge" } } }).realWear.top.fit,
        undefined,
        "a garment's fit is one of its fits",
      );
      const [relaxed, baggy] = [
        await teeOf({ item: "fitted_tee", fit: "relaxed" }),
        await teeOf({ item: "fitted_tee", fit: "baggy" }),
      ];
      const outFrom = (a, b) => {
        let sum = 0;
        for (let p = 0; p < a.made; p++) sum += Math.hypot(...[0, 1, 2].map((c) => a.at[p * 3 + c] - b.at[p * 3 + c]));
        return sum / a.made;
      };
      // (A dress too: its skirt, a piece of its own, is sewn to its bodice as they settle.)
      const dressOf = async (fit) => {
        const figure = await createAvatar(dressed({ top: { item: "tshirt_dress", fit } }), "Test", "auto");
        const { geometry } = mesh(figure, "cloth-tshirt_dress");
        const made = geometry.attributes.position.count - (geometry.userData.rimOf?.length ?? 0);
        const out = { made, at: geometry.attributes.position.array.slice() };
        figure.dispose();
        return out;
      };
      const dressOut = outFrom(await dressOf("baggy"), await dressOf(undefined));
      assert.ok(dressOut > 0.008, `a baggy dress hangs further out (${(dressOut * 1000).toFixed(1)} mm)`);
      assert.ok(
        outFrom(relaxed, usual) > 0.004 && outFrom(baggy, usual) > outFrom(relaxed, usual) * 1.5,
        `a relaxed and a baggy fit hang further out (${(outFrom(relaxed, usual) * 1000).toFixed(1)} and ${(outFrom(baggy, usual) * 1000).toFixed(1)} mm)`,
      );
    }
    outfit.dispose();
    // Long hair draped again as the body moves (live-drape.js, the preview's): drawn in its style and pushed out
    // over the body as it is, so with the shoulders shrugged it lies differently; a saved file has the hair as
    // draped at rest.
    {
      const figure = await createAvatar(start({ realHair: "eve" }), "Test", "auto");
      relaxedPose(figure, 0); // (the arms down, under the hair, as the preview stands)
      figure.root.updateMatrixWorld(true);
      const hair = mesh(figure, "hair");
      assert.ok(
        figure.liveDrape && hair.geometry.attributes.styled,
        "realistic: long hair is draped live in the preview",
      );
      figure.liveDrape();
      const atRest = hair.geometry.attributes.drapeOffset.array.slice();
      assert.ok(
        atRest.some((value) => Math.abs(value) > 0.005),
        "realistic: live-draped hair lies over the body at rest",
      );
      // (The shoulders shrugged up under it.)
      for (const side of ["l", "r"]) figure.bones.get(`clavicle_${side}`).rotateZ(side === "r" ? -0.4 : 0.4);
      figure.root.updateMatrixWorld(true);
      figure.liveDrape();
      const raised = hair.geometry.attributes.drapeOffset.array;
      const most = raised.reduce((worst, value, i) => Math.max(worst, Math.abs(value - atRest[i])), 0);
      assert.ok(
        most > 0.01,
        `realistic: with the shoulders shrugged it lies differently (${(most * 1000).toFixed(0)} mm)`,
      );
      for (const each of figure.meshes)
        for (const material of [each.material].flat())
          Object.assign(material, { map: null, normalMap: null, roughnessMap: null }); // (no pictures in Node)
      const { json } = readGlb((await exportGlb(figure, { look: {} })).bytes);
      const names = json.meshes.flatMap((each) =>
        each.primitives.flatMap((primitive) => Object.keys(primitive.attributes)),
      );
      assert.ok(
        !names.some((name) => /styled|drape/iu.test(name)),
        "realistic: a saved file leaves the live drape out",
      );
      figure.dispose();
    }
    // A skirt kept out of the legs as they move (live-drape.js liveCloth, the preview's): at rest it lies as worn;
    // mid-stride, the knee coming forward under a straight skirt to the knee pushes the cloth out in front of it.
    {
      const { Vector3 } = await import("three");
      const { motionPose } = await import("../packages/3d-avatar-maker/src/motions.js");
      const figure = await createAvatar(
        start({ realHair: "none", realWear: { bottom: { item: "pencil_skirt" } } }),
        "Test",
        "auto",
      );
      relaxedPose(figure, 0);
      figure.root.updateMatrixWorld(true);
      const skirt = mesh(figure, "cloth-pencil_skirt");
      assert.ok(
        figure.liveDrape && skirt.geometry.attributes.drapeOffset,
        "realistic: a skirt is kept out of the legs live",
      );
      figure.liveDrape();
      const offsets = () => skirt.geometry.attributes.drapeOffset.array;
      const most = (array) => array.reduce((worst, value) => Math.max(worst, Math.abs(value)), 0);
      assert.ok(
        most(offsets()) < 0.003,
        `realistic: at rest the skirt lies as worn (${(most(offsets()) * 1000).toFixed(1)} mm)`,
      );
      // (Each point where its bones put it, and with its push; how many are nearer the lifted knee than its skin. At
      // the moment in the stride the knee is deepest in the skirt.)
      const knee = new Vector3();
      const at = new Vector3();
      const near = (pushed) => {
        let count = 0;
        for (let i = 0; i < skirt.geometry.attributes.position.count; i++) {
          at.fromBufferAttribute(skirt.geometry.attributes.position, i);
          skirt.applyBoneTransform(i, at);
          if (pushed) at.add(new Vector3().fromArray(offsets(), i * 3));
          if (at.applyMatrix4(skirt.matrixWorld).distanceTo(knee) < 0.045) count++;
        }
        return count;
      };
      // (Within 4.5 cm of the joint is inside the kneecap in front, and about the skin's own depth behind it; at the
      // side of a knee bent its most the skin itself is nearer than that, so a few points pushed out to it still count.)
      const stride = (time) => {
        motionPose(figure, "walk", time);
        figure.root.updateMatrixWorld(true);
        figure.bones.get("calf_r").getWorldPosition(knee);
        return near(false);
      };
      const deepest = Array.from({ length: 20 }, (_, i) => i * 0.05).reduce((best, time) =>
        stride(time) > stride(best) ? time : best,
      );
      stride(deepest);
      figure.liveDrape();
      const [before, after] = [near(false), near(true)];
      assert.ok(
        before > 10 && after <= before / 5,
        `realistic: mid-stride the knee pushes the skirt out (${before} points in the knee, ${after} once pushed)`,
      );
      figure.dispose();
    }
    // A loose skirt and a dress's skirt hang from the hips as the legs move under them (springs.js `follows`,
    // realistic-clothes.js followOf): walking, with the springs and the live drape run as the preview runs them, the
    // hem in front between the legs isn't carried with each thigh. Points of it a few centimetres either side of the
    // middle move forward and back together; carried by the thigh beside them, each side went with its own leg and
    // they parted by a third of the gap between the knees.
    {
      const { Vector3 } = await import("three");
      const { motionPose } = await import("../packages/3d-avatar-maker/src/motions.js");
      const { createSprings } = await import("../packages/3d-avatar-maker/src/springs.js");
      for (const [slot, item] of [
        ["bottom", "maxi_skirt"],
        ["top", "sundress"],
      ]) {
        const figure = await createAvatar(start({ realHair: "none", realWear: { [slot]: { item } } }), "Test", "auto");
        relaxedPose(figure, 0);
        figure.root.updateMatrixWorld(true);
        const skirt = mesh(figure, `cloth-${item}`);
        const place = skirt.geometry.attributes.position;
        // (The hem's front at rest: within 4 cm of its lowest, in front, 1.2 to 6 cm either side of the middle.)
        let low = Infinity;
        for (let i = 0; i < place.count; i++) low = Math.min(low, place.getY(i));
        const sides = [[], []];
        for (let i = 0; i < place.count; i++) {
          const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)];
          if (y < low + 0.04 && z > 0.02 && Math.abs(x) > 0.012 && Math.abs(x) < 0.06) sides[x > 0 ? 0 : 1].push(i);
        }
        const at = new Vector3();
        const pushed = new Vector3();
        const forward = (ids) =>
          ids.reduce((sum, i) => {
            at.fromBufferAttribute(place, i);
            skirt.applyBoneTransform(i, at);
            at.add(pushed.fromBufferAttribute(skirt.geometry.attributes.drapeOffset, i));
            return sum + at.applyMatrix4(skirt.matrixWorld).z;
          }, 0) / ids.length;
        const springs = createSprings(figure);
        figure.liveDrape();
        const rest = sides.map(forward);
        const knee = (side) => figure.bones.get(`calf_${side}`).getWorldPosition(at).z;
        let [ratio, strides] = [0, 0];
        for (let frame = 0; frame <= 90; frame++) {
          motionPose(figure, "walk", frame / 30);
          springs.step(1 / 30);
          figure.liveDrape();
          figure.root.updateMatrixWorld(true);
          const gap = knee("l") - knee("r");
          if (frame < 30 || Math.abs(gap) < 0.12) continue;
          const [left, right] = sides.map((ids, s) => forward(ids) - rest[s]);
          ratio += (left - right) / gap;
          strides++;
        }
        ratio /= strides || 1;
        assert.ok(
          sides.every((ids) => ids.length > 10) && strides > 20 && ratio < 0.15,
          `realistic: mid-stride the ${item}'s hem between the legs isn't carried with one thigh (parts by ${ratio.toFixed(2)} of the knees' gap)`,
        );
        figure.dispose();
      }
    }
    // Every cut of the pants family (realistic-cut.js, docs/GARMENTS.md): each choice of rise, length, style and
    // sides gives cloth and a trim, its waistband at its rise and its legs ending no lower than their length (at
    // it, for a length with no rise). A cheeky cut leaves no cloth hanging under the buttocks between the thighs,
    // and a dolphin short's split rises up the outside of each leg.
    {
      const { cutMeshes, heightOf, variantOf } = await import("../packages/3d-avatar-maker/src/realistic-cut.js");
      const { geometryOf, load } = await import("../packages/3d-avatar-maker/src/kitfiles.js");
      const marks = (await load("realistic-body.pack.png")).landmarks;
      assert.ok(marks?.heights?.crotch > 0, "the Realistic body's file has its landmarks");
      // (The skinny legs' base, which every other choice is cut from; the leg shapes are checked on their own, below.)
      const pantsOf = async (base) =>
        (await load(`realistic-cloth-pants-${base}.pack.png`)).meshes.map((each) => ({
          part: each.part,
          geometry: geometryOf(each),
        }));
      const parts = await pantsOf("skinny");
      const { options } = looks.REALISTIC_GARMENTS.families.pants;
      // (A family's style finishes its edges but doesn't move them: every combination of the other options with
      // its first style, and each other style once.)
      // (Every value of each option but the edges' style, then each style once; the splits are checked on their own,
      // below, as each of them over every other choice made the cuts too many.)
      const combinations = (family) => {
        // (Nor a crease, the metal or a knot: drawn on or modelled, they move no edge but the knot's own rise,
        // checked below.)
        const { style, split, splitAt, slope, splitHeight, legs, pockets, crease, metal, knot, ...shaping } = family;
        const all = Object.entries(shaping).reduce(
          (list, [option, { values }]) =>
            list.flatMap((chosen) => values.map(([value]) => ({ ...chosen, [option]: value }))),
          [{}],
        );
        const styles = style?.values.map(([value]) => value) ?? [undefined];
        return [
          ...all.map((chosen) => ({ ...chosen, style: styles[0] })),
          ...styles.slice(1).map((value) => ({ ...all[all.length - 1], style: value })),
        ];
      };
      const every = combinations(options);
      // (A cut's points in Blender's axes, as the landmarks are: x across, y towards the back, z up.)
      const pointsOf = (cut) =>
        cut.flatMap(({ geometry }) => {
          const { position } = geometry.attributes;
          return Array.from({ length: position.count }, (_, i) => [
            position.getX(i),
            -position.getZ(i),
            position.getY(i),
          ]);
        });
      for (const chosen of every) {
        const variant = variantOf("pants", chosen);
        const cut = cutMeshes(parts, variant, marks);
        const named = Object.values(chosen).join(", ");
        assert.deepEqual(
          cut.map(({ part }) => part),
          ["cloth", "trim"],
          `pants (${named}): cut into cloth and its trim`,
        );
        const zs = pointsOf(cut).map(([, , z]) => z);
        const [top, low] = [Math.max(...zs), Math.min(...zs)];
        const rise = heightOf(marks, variant.edges.top);
        const length = heightOf(marks, variant.edges.leg);
        // (Its top at its rise, or that much higher over the hips with a waistband that rises over them.)
        assert.ok(
          top > rise - 0.004 && top < rise + (variant.edges.top.hipRise ?? 0) + 0.004,
          `pants (${named}): its waistband at its rise (${top.toFixed(3)} m)`,
        );
        const { side = 0, front = 0, back = 0 } = variant.edges.leg;
        assert.ok(low > length - 0.002, `pants (${named}): its legs end no lower than their length`);
        if (!side && !front && !back)
          assert.ok(low < length + 0.003, `pants (${named}): its legs end at their length (${low.toFixed(3)} m)`);
      }
      const middleY = (z) => {
        const { z: rows, y } = marks.middle;
        let best = 0;
        for (let i = 1; i < rows.length; i++) if (Math.abs(rows[i] - z) < Math.abs(rows[best] - z)) best = i;
        return y[best];
      };
      const { crotch } = marks.heights;
      const cheeky = pointsOf(
        cutMeshes(
          parts,
          variantOf("pants", { rise: "regular", length: "cheeky", style: "plain", sides: "closed" }),
          marks,
        ),
      );
      const hanging = cheeky.filter(([x, y, z]) => Math.abs(x) > 0.03 && y - middleY(z) > 0.03 && z < crotch + 0.02);
      assert.equal(hanging.length, 0, "booty shorts: no cloth under the buttocks between the thighs");
      const front = cheeky.filter(([x, y, z]) => Math.abs(x) > 0.12 && y - middleY(z) < -0.03);
      assert.ok(
        Math.min(...front.map(([, , z]) => z)) > crotch + 0.05,
        "booty shorts: cut up towards the hip in front as well",
      );
      const legs = (split) =>
        pointsOf(
          cutMeshes(
            parts,
            variantOf(
              "pants",
              { rise: "high", length: "micro", style: "sport", split, splitAt: "left+right" },
              { splitHeight: 0.2 },
            ),
            marks,
          ),
        );
      const outside = (points) =>
        Math.min(
          ...points.filter(([x, y, z]) => Math.abs(x) > 0.15 && Math.abs(y - middleY(z)) < 0.03).map(([, , z]) => z),
        );
      assert.ok(
        outside(legs("arch")) - outside(legs("none")) > 0.04,
        "dolphin shorts: split up the outside of each leg",
      );
      // (Sloped from the left, the left leg's hem is higher than the right's, which is at its length.)
      {
        const legHem = (slope, side) =>
          Math.min(
            ...pointsOf(cutMeshes(parts, variantOf("pants", { length: "full", slope }, { slopeHeight: 0.5 }), marks))
              .filter(([x]) => Math.sign(x) === side)
              .map(([, , z]) => z),
          );
        const [level, left, right] = [legHem("", 1), legHem("left", 1), legHem("left", -1)];
        assert.ok(
          left > level + 0.1 && Math.abs(right - level) < 0.02,
          `pants: sloped from the left, the left leg's hem higher (${[level, left, right].map((z) => z.toFixed(3)).join(", ")} m)`,
        );
      }

      // Jeans (the jeans style's `pieces`, realistic-cut.js sewOn): at every rise and length, each front pocket's
      // opening stands off its facing, the back pockets, the fly and the belt loops are sewn on over the cloth, and
      // the metal has its places: a button on the band at the middle in front, two rivets on each front pocket, the
      // zip's pull. Leggings have none of it.
      for (const rise of ["high", "regular", "low"])
        for (const length of ["full", "shorts"]) {
          const named = `jeans (${rise}, ${length})`;
          const cut = cutMeshes(parts, variantOf("pants", { style: "jeans", rise, length }), marks);
          const count = (name, keep) =>
            cut.reduce((sum, { geometry }) => sum + geometry.attributes[name].array.filter(keep).length, 0);
          assert.ok(count("raise", (value) => value > 0) > 300, `${named}: pockets, a fly and loops sewn on`);
          assert.ok(count("lip", (value) => value > 0.5) > 40, `${named}: the front pockets' openings stand off`);
          const metal = [1, 2, 3].map((kind) => count("anchor", (value) => value === kind));
          assert.deepEqual(metal, [1, 4, 1], `${named}: a button, four rivets and a zip`);
          const button = cut.find(({ geometry }) => geometry.attributes.anchor.array.includes(1));
          assert.equal(button.part, "trim", `${named}: the button is on the band`);
        }
      // Leg shapes (the pants' bases, make_realistic.py leg_shaped): each leg round its middle, at the knee and just
      // over the hem. Straight is wider than skinny at the hem, bootcut and flared open out from the knee (flared
      // most), and wide is loose at the knee too.
      {
        const widths = {};
        for (const legs of options.legs.values.map(([value]) => value)) {
          const variant = variantOf("pants", { legs });
          assert.equal(variant.file, `pants-${legs}`, `${legs} legs: cut from their own base`);
          const leg = pointsOf(cutMeshes(await pantsOf(legs), variant, marks)).filter(([x]) => x > 0.02);
          const roundAt = (z) => {
            const ring = leg.filter((point) => Math.abs(point[2] - z) < 0.01);
            const [mx, my] = [0, 1].map(
              (c) => (Math.min(...ring.map((p) => p[c])) + Math.max(...ring.map((p) => p[c]))) / 2,
            );
            return Math.max(...ring.map(([x, y]) => Math.hypot(x - mx, y - my)));
          };
          widths[legs] = { knee: roundAt(marks.heights.knee), hem: roundAt(marks.heights.ankle + 0.07) };
        }
        const shown = JSON.stringify(widths, (_, value) =>
          typeof value === "number" ? Number(value.toFixed(3)) : value,
        );
        assert.ok(
          widths.straight.hem > widths.skinny.hem + 0.015,
          `straight legs are wider at the hem than skinny (${shown})`,
        );
        assert.ok(widths.bootcut.hem > widths.bootcut.knee - 0.005, `bootcut legs open from the knee (${shown})`);
        assert.ok(widths.flare.hem > widths.flare.knee + 0.03, `flared legs flare from the knee (${shown})`);
        assert.ok(widths.wide.knee > widths.skinny.knee + 0.03, `wide legs are loose at the knee (${shown})`);
      }
      // Trousers: slant pockets open, welts behind, a flat button and a zip, no rivets. Cargo pants: bellows pockets
      // filled out on the thighs, flaps over them and over the back pockets, each with a snap; a button and a zip.
      for (const [style, legs, length] of [
        ["trousers", "straight", "full"],
        ["cargo", "straight", "full"],
        ["cargo", "wide", "knee"],
      ]) {
        const named = `${style} (${legs}, ${length})`;
        const cut = cutMeshes(await pantsOf(legs), variantOf("pants", { style, legs, length }), marks);
        const count = (name, keep) =>
          cut.reduce((sum, { geometry }) => sum + (geometry.attributes[name]?.array.filter(keep).length ?? 0), 0);
        assert.ok(count("lip", (value) => value > 0.5) > 40, `${named}: the front pockets' openings stand off`);
        const metal = [1, 2, 3, 4, 5].map((kind) => count("anchor", (value) => value === kind));
        if (style === "trousers") {
          assert.deepEqual(metal, [0, 0, 1, 0, 1], `${named}: a flat button and a zip, no rivets`);
          assert.ok(count("raise", (value) => value > 0) > 100, `${named}: welts, a fly and loops sewn on`);
        } else {
          assert.deepEqual(metal, [1, 0, 1, 4, 0], `${named}: a button, a zip and a snap on each flap`);
          assert.ok(count("puff", (value) => value > 0.008) > 100, `${named}: the cargo pockets are filled out`);
        }
      }
      // A pressed crease (realistic-cut.js creasesOf): each leg's points near the line straight in front of and
      // behind its middle carry how far round from it they are, the creases there from under the waistband in front
      // and under the seat behind to the hem; trousers are pressed as made, and a seamless knit (whose Crease choice
      // is hidden) has none whatever the look says. The Metal choice colours the metal (realistic-metal.js), brass
      // where it's hidden.
      {
        const pressed = variantOf("pants", { style: "trousers", legs: "straight", crease: "pressed" });
        assert.ok(pressed.crease, "trousers: a crease when pressed");
        assert.equal(variantOf("pants", { style: "seamless", crease: "pressed" }).crease, false, "seamless: no crease");
        const preset = looks.garmentPreset("tailored_trousers");
        assert.equal(preset.options.crease, "pressed", "the tailored trousers are pressed");
        const cut = cutMeshes(await pantsOf("straight"), pressed, marks);
        const onCrease = { front: [0, 0], back: [0, 0] };
        for (const { geometry } of cut) {
          const crease = geometry.attributes.crease.array;
          const position = geometry.attributes.position.array;
          for (let v = 0; v < crease.length / 4; v++) {
            const z = position[v * 3 + 1];
            if (crease[v * 4 + 1] > 0.9 && Math.abs(crease[v * 4]) < 0.01)
              onCrease.front[z > marks.heights.knee ? 0 : 1]++;
            if (crease[v * 4 + 3] > 0.9 && Math.abs(crease[v * 4 + 2]) < 0.01)
              onCrease.back[z > marks.heights.knee ? 0 : 1]++;
            if (z > marks.heights.crotch + 0.12)
              assert.ok(crease[v * 4 + 1] === 0, "the front crease stops under the band");
          }
        }
        assert.ok(
          Object.values(onCrease).every(([above, below]) => above > 10 && below > 10),
          `trousers: creases down the front and back of each leg, over and under the knee (${JSON.stringify(onCrease)})`,
        );
        assert.equal(variantOf("pants", { style: "jeans", metal: "gold" }).metal, "gold", "jeans: gold metal");
        assert.equal(variantOf("pants", { style: "plain", metal: "gold" }).metal, "brass", "leggings: no metal choice");
        const { metalOf, METAL_FINISHES } = await import("../packages/3d-avatar-maker/src/realistic-metal.js");
        for (const [finish, colours] of Object.entries(METAL_FINISHES)) {
          const made = metalOf([[0, 1]], [0, 1, 0], [0, 0, 1], finish).geometry.attributes.color.array;
          const want = new Color().setHex(colours.button, "srgb");
          assert.ok(
            Math.abs(made[0] - want.r) < 1e-5 && Math.abs(made[2] - want.b) < 1e-5,
            `${finish}: its button's colour`,
          );
        }
      }
      // Socks (the socks family): a sock on each foot, cut at each length to its cuff and reaching the floor; each a
      // closed toe box, so the cuff is its only opening (its panels welded where they meet); worn under what's below.
      {
        const socks = (await load("realistic-cloth-socks.pack.png")).meshes.map((each) => ({
          part: each.part,
          geometry: geometryOf(each),
        }));
        for (const [length] of looks.REALISTIC_GARMENTS.families.socks.options.length.values) {
          const variant = variantOf("socks", { length });
          const points = pointsOf(cutMeshes(socks, variant, marks));
          const zs = points.map(([, , z]) => z);
          const cuff = heightOf(marks, variant.edges.top);
          assert.ok(Math.abs(Math.max(...zs) - cuff) < 0.004, `${length} socks: cut at their cuff`);
          assert.ok(Math.min(...zs) < 0.01, `${length} socks: down to the floor`);
          assert.ok(
            points.some(([x]) => x > 0.05) && points.some(([x]) => x < -0.05),
            `${length} socks: one on each foot`,
          );
        }
        // (Open edges at the toes, over the sole's seam: none, the toe box closed. The panels' seams elsewhere are
        // lightened each on its own side, so their points don't meet.)
        const welded = new Map();
        const keyOf = (geometry, i) => {
          const { position } = geometry.attributes;
          const key = [position.getX(i), position.getY(i), position.getZ(i)].map((v) => Math.round(v * 2e3)).join();
          if (!welded.has(key)) welded.set(key, [position.getX(i), -position.getZ(i), position.getY(i)]);
          return key;
        };
        const edges = new Map();
        for (const { geometry } of cutMeshes(socks, variantOf("socks", { length: "crew" }), marks)) {
          const index = geometry.index.array;
          for (let t = 0; t < index.length; t += 3)
            for (const [a, b] of [
              [index[t], index[t + 1]],
              [index[t + 1], index[t + 2]],
              [index[t + 2], index[t]],
            ]) {
              const [ka, kb] = [keyOf(geometry, a), keyOf(geometry, b)];
              if (ka === kb) continue;
              const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
              edges.set(key, (edges.get(key) ?? 0) + 1);
            }
        }
        const tip = Math.min(...[...welded.values()].map(([, y]) => y));
        const atToes = [...edges]
          .filter(([, n]) => n === 1)
          .filter(([key]) => key.split("|").every((k) => welded.get(k)[1] < tip + 0.06 && welded.get(k)[2] > 0.02));
        assert.equal(atToes.length, 0, `socks: closed over the toes (${atToes.length} open edges there)`);
        // One-pieces (the onepiece family): each choice of legs, a leg opening cut high over the hips (a swimsuit's)
        // or legs ending at their length (a romper's, a jumpsuit's), and the wide legs from their own base; a preset
        // may say its fit, worn so unless the look says otherwise.
        {
          const piecesOf = async (base) =>
            (await load(`realistic-cloth-onepiece-${base}.pack.png`)).meshes.map((each) => ({
              part: each.part,
              geometry: geometryOf(each),
            }));
          const [fitted, wide] = [await piecesOf("fitted"), await piecesOf("wide")];
          for (const [legs, , patch] of looks.REALISTIC_GARMENTS.families.onepiece.options.legs.values) {
            const variant = variantOf("onepiece", { legs });
            const zs = pointsOf(cutMeshes(fitted, variant, marks)).map(([, , z]) => z);
            const low = Math.min(...zs);
            if (patch.legs.type === "leg") {
              const length = heightOf(marks, variant.edges.legs);
              assert.ok(
                Math.abs(low - length) < 0.006,
                `${legs} one-piece: its legs end at their length (${low.toFixed(3)} m)`,
              );
            } else assert.ok(low > marks.heights.crotch - 0.01, `${legs} one-piece: no leg under the crotch`);
            assert.ok(Math.max(...zs) > marks.heights.armpit, `${legs} one-piece: up over the chest`);
          }
          const variant = variantOf("onepiece", { legs: "full", legShape: "wide" });
          assert.equal(variant.file, "onepiece-wide", "a wide-legged one-piece is cut from its wide base");
          const ankleRound = (cut) => {
            const near = pointsOf(cut).filter(([, , z]) => Math.abs(z - (marks.heights.ankle + 0.06)) < 0.01);
            return Math.max(...near.map(([x]) => Math.abs(x))) - Math.min(...near.map(([x]) => Math.abs(x)));
          };
          assert.ok(
            ankleRound(cutMeshes(wide, variant, marks)) >
              ankleRound(cutMeshes(fitted, variantOf("onepiece", { legs: "full" }), marks)) + 0.02,
            "a wide-legged one-piece is wider at the ankle",
          );
          const { wornOf } = await import("../packages/3d-avatar-maker/src/realistic-clothes.js");
          assert.equal(
            wornOf(checkLook({ realWear: { top: { item: "romper" } } }))[0].fit,
            "relaxed",
            "a romper is relaxed",
          );
          assert.equal(
            wornOf(checkLook({ realWear: { top: { item: "romper", fit: "tight" } } }))[0].fit,
            "tight",
            "a romper worn skin-tight",
          );
        }
        // Shoes (the shoes family): each cut's top line, highest at the heel or the tongue (a boot's level all round); a
        // flat open over the top of the foot where a low shoe's tongue covers it; a sole band in its own colour.
        const shoes = (await load("realistic-cloth-shoes-thick.pack.png")).meshes.map((each) => ({
          part: each.part,
          geometry: geometryOf(each),
        }));
        const { tip: toesTip, heel: heelBack } = marks.foot;
        const footLong = Math.hypot(toesTip[0] - heelBack[0], toesTip[1] - heelBack[1]);
        const footAhead = [(toesTip[0] - heelBack[0]) / footLong, (toesTip[1] - heelBack[1]) / footLong];
        const backOf = ([x, y]) => (toesTip[0] - Math.abs(x)) * footAhead[0] + (toesTip[1] - y) * footAhead[1];
        const shoeOf = (options) => {
          const variant = variantOf("shoes", options);
          return { variant, cut: cutMeshes(shoes, variant, marks) };
        };
        for (const [cut] of looks.REALISTIC_GARMENTS.families.shoes.options.cut.values) {
          const { variant, cut: made } = shoeOf({ cut });
          const top = Math.max(...pointsOf(made).map(([, , z]) => z));
          const side = heightOf(marks, variant.edges.top);
          const highest = side + Math.max(0, variant.edges.top.heel ?? 0, variant.edges.top.front ?? 0);
          assert.ok(top > side - 0.005 && top < highest + 0.006, `${cut} shoes: their top line (${top.toFixed(3)} m)`);
        }
        const overInstep = (cut) =>
          pointsOf(shoeOf({ cut }).cut).filter(
            (point) => backOf(point) > 0.09 && backOf(point) < 0.12 && point[2] > marks.heights.floor + 0.05,
          ).length;
        assert.equal(overInstep("flat"), 0, "a flat is open over the top of the foot");
        assert.ok(overInstep("low") > 20, "a low shoe's tongue covers the top of the foot");
        const sole = shoeOf({ cut: "low", sole: "thick" }).cut.find(({ part }) => part === "trim");
        assert.ok(
          sole && pointsOf([sole]).some(([, , z]) => z < marks.heights.floor - 0.015),
          "thick shoes: the sole is a band of its own, down under the floor the foot stands on",
        );
        // (The sole made as a sole (make_realistic.py soled): flat underneath, rising at the toe, and all of it in the
        // band's colour, the upper's cloth starting over it.)
        const soleBase = looks.REALISTIC_GARMENTS.families.shoes.bases.thick;
        const solePoints = pointsOf([sole]);
        const underside = Math.min(...solePoints.map(([, , z]) => z));
        assert.ok(
          Math.abs(underside - (marks.heights.floor - soleBase.sole)) < 0.002,
          `thick shoes: the sole as thick as its base says (${(marks.heights.floor - underside).toFixed(4)} m)`,
        );
        assert.ok(
          solePoints.filter(([x, y, z]) => backOf([x, y]) > 0.08 && z < underside + 0.0015).length > 30,
          "thick shoes: the sole's underside flat under the ball and heel",
        );
        const toeLow = Math.min(...solePoints.filter(([x, y]) => backOf([x, y]) < 0).map(([, , z]) => z));
        assert.ok(toeLow > underside + soleBase.spring / 2, "thick shoes: the sole's underside rises at the toe");
        const upperLow = Math.min(
          ...pointsOf(shoeOf({ cut: "low", sole: "thick" }).cut.filter(({ part }) => part !== "trim")).map(
            ([, , z]) => z,
          ),
        );
        assert.ok(
          upperLow > marks.heights.floor,
          `thick shoes: the upper's cloth starts over the sole (${upperLow.toFixed(4)} m)`,
        );
        const { wornOf } = await import("../packages/3d-avatar-maker/src/realistic-clothes.js");
        assert.deepEqual(
          wornOf(
            checkLook({
              realWear: {
                bottom: { item: "skinny_jeans" },
                shoes: { item: "trainers" },
                socks: { item: "crew_socks" },
              },
            }),
          ).map(({ slot }) => slot),
          ["socks", "shoes", "bottom"],
          "shoes are worn over socks and under jeans",
        );
        assert.deepEqual(
          wornOf(checkLook({ realWear: { bottom: { item: "skinny_jeans" }, socks: { item: "crew_socks" } } })).map(
            ({ slot }) => slot,
          ),
          ["socks", "bottom"],
          "socks are worn under jeans",
        );
      }
      // Skirts face out, away from the body, as every garment does (built facing in, what was worn over one wasn't
      // kept outside it). A top tucked in is cut along the waistband of what's worn below, under its top, and worn
      // under it; untucked, it's worn over it, a skirt too.
      {
        const skirtMeshes = (await load("realistic-cloth-skirt-aline.pack.png")).meshes.map(geometryOf);
        let [out, inward] = [0, 0];
        for (const geometry of skirtMeshes) {
          const [p, n] = [geometry.attributes.position.array, geometry.attributes.normal.array];
          for (let v = 0; v < p.length / 3; v++)
            if (p[v * 3] * n[v * 3] + p[v * 3 + 2] * n[v * 3 + 2] > 0) out++;
            else inward++;
        }
        assert.ok(out > inward * 20, `a skirt faces out (${out} points out, ${inward} in)`);
        const { wornOf } = await import("../packages/3d-avatar-maker/src/realistic-clothes.js");
        const slotsOf = (look) => wornOf(checkLook(look)).map(({ slot }) => slot);
        const tee = { item: "fitted_tee" };
        for (const bottom of ["skinny_jeans", "miniskirt"]) {
          const worn = (tucked) => checkLook({ realWear: { top: { ...tee, tucked }, bottom: { item: bottom } } });
          assert.deepEqual(slotsOf(worn(false)), ["bottom", "top"], `a tee untucked: worn over the ${bottom}`);
          assert.deepEqual(slotsOf(worn(true)), ["top", "bottom"], `a tee tucked in: worn under the ${bottom}`);
          const [top, under] = wornOf(worn(true));
          assert.ok(top.tucked, `a tee tucked into the ${bottom}`);
          const waistband = under.variant.edges.top;
          assert.equal(top.variant.edges.hem.at, waistband.at, `a tucked tee's hem follows the ${bottom}'s waistband`);
          assert.ok(
            Math.abs(heightOf(marks, top.variant.edges.hem) - (heightOf(marks, waistband) - 0.015)) < 1e-9,
            `a tucked tee is cut 1.5 cm under the ${bottom}'s waistband`,
          );
          assert.notEqual(top.variant.key, wornOf(worn(false))[1].variant.key, "tucked and untucked are cut apart");
        }
        assert.equal(
          wornOf(checkLook({ realWear: { top: { ...tee, tucked: true } } }))[0].tucked,
          false,
          "a tee tucked into nothing hangs as it is",
        );
        // (Show what's under it: as made unless a look says, kept within its ends.)
        assert.equal(wornOf(checkLook({ realWear: { bottom: { item: "leggings" } } }))[0].underShows, 1);
        const hidden = checkLook({ realWear: { bottom: { item: "leggings", underShows: 0 } } });
        assert.equal(hidden.realWear.bottom.underShows, 0, "a look keeps what's under a garment not showing");
        assert.equal(wornOf(hidden)[0].underShows, 0, "what's under leggings set not to show doesn't");
        assert.equal(
          checkLook({ realWear: { bottom: { item: "leggings", underShows: 5 } } }).realWear.bottom.underShows,
          2,
          "how much shows is kept within its ends",
        );
      }
      // The Pockets choice: front only leaves the back pockets off, back only the front ones, none both; leggings
      // have none to leave off. Ragged hems are cut uneven and frayed; tears are marked where they are on the cloth,
      // and the skin under one stays drawn.
      {
        const count = (cut, name, keep) =>
          cut.reduce((sum, { geometry }) => sum + (geometry.attributes[name]?.array.filter(keep).length ?? 0), 0);
        const jeansOf = (options, extra) =>
          cutMeshes(parts, variantOf("pants", { style: "jeans", ...options }, extra), marks);
        const edgesOf = (cut) =>
          new Set(
            cut.flatMap(({ geometry }) => Array.from(geometry.attributes.hem.array.filter((_, i) => i % 3 === 2))),
          );
        const [pocketEdge, backEdge] = ["pocket_edge", "patch_pocket"].map((name) =>
          variantOf("pants", { style: "jeans" }).finishes.indexOf(name),
        );
        const front = edgesOf(jeansOf({ pockets: "front" }));
        assert.ok(front.has(pocketEdge) && !front.has(backEdge), "jeans, front pockets only: no back pockets");
        const back = edgesOf(jeansOf({ pockets: "back" }));
        assert.ok(!back.has(pocketEdge) && back.has(backEdge), "jeans, back pockets only: no front pockets");
        assert.equal(
          count(jeansOf({ pockets: "none" }), "lip", (value) => value > 0.5),
          0,
          "jeans, no pockets: no openings",
        );
        assert.equal(
          variantOf("pants", { style: "plain", pockets: "front" }).pieces,
          null,
          "leggings: no pockets to leave off",
        );
        const ragged = variantOf("pants", { style: "jeans" }, { ragged: true });
        assert.equal(ragged.finish.leg, "frayed", "ragged hems are frayed");
        assert.notEqual(ragged.key, variantOf("pants", { style: "jeans" }).key, "ragged hems are cut apart");
        assert.ok(cutMeshes(parts, ragged, marks).length === 2, "ragged jeans cut into cloth and trim");
        const tears = ["knee_left", "buttock_right"];
        const torn = jeansOf({}, { tears: [...tears, "nowhere"] });
        // (Numbered in the order the garment has them, 1 the first.)
        const order = variantOf("pants", { style: "jeans" }, { tears }).tears.map(({ spot }) => spot);
        for (const name of tears) {
          const number = order.indexOf(name) + 1;
          assert.ok(count(torn, "tear", (value, i) => i % 3 === 2 && value === number) > 10, `jeans torn at ${name}`);
        }
        assert.equal(
          variantOf("skirt", { style: "jeans" }, { tears }).tears.length,
          0,
          "a skirt isn't torn at the legs",
        );
        const skinOf = (figure) =>
          figure.meshes
            .filter((mesh) => mesh.name.startsWith("skin_"))
            .reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0);
        const whole = await createAvatar(
          startOf("female", { realWear: { bottom: { item: "skinny_jeans" } } }),
          "Test",
          "auto",
        );
        const ripped = await createAvatar(
          startOf("female", { realWear: { bottom: { item: "skinny_jeans", tears, ragged: true } } }),
          "Test",
          "auto",
        );
        assert.ok(
          skinOf(ripped) > skinOf(whole) + 20,
          `the skin under tears is drawn (${skinOf(whole)}, ${skinOf(ripped)})`,
        );
        const kept = checkLook({
          realWear: { bottom: { item: "skinny_jeans", tears: ["knee_left", "elbow"], ragged: true } },
        });
        assert.deepEqual(kept.realWear.bottom.tears, ["knee_left"], "a look keeps only the tears there are");
        assert.equal(kept.realWear.bottom.ragged, true, "a look keeps ragged hems");
        // (Each tear's kind, size and place within its spot: kept within their ends, the rest as made; a changed one
        // cut apart from one as made, moved where it says.)
        const sized = checkLook({
          realWear: {
            bottom: {
              item: "skinny_jeans",
              tears: [{ spot: "knee_left", kind: "worn", wide: 9, up: 0.01, across: -1 }, "thigh_front_right"],
            },
          },
        }).realWear.bottom.tears;
        assert.deepEqual(
          sized,
          [{ spot: "knee_left", kind: "worn", wide: 2, up: 0.01, across: -0.04 }, "thigh_front_right"],
          "a look keeps each tear's changes, within their ends",
        );
        const knee = (tear) => variantOf("pants", { style: "jeans" }, { tears: [tear] });
        assert.notEqual(knee("knee_left").key, knee({ spot: "knee_left", up: 0.02 }).key, "a moved tear is cut apart");
        const middleOf = (tear) => {
          const cut = cutMeshes(parts, knee(tear), marks);
          const heights = cut.flatMap(({ geometry }) => {
            const [p, t] = [geometry.attributes.position.array, geometry.attributes.tear.array];
            return Array.from({ length: p.length / 3 }, (_, v) => v)
              .filter((v) => t[v * 3 + 2] && Math.abs(t[v * 3 + 1]) < 0.004)
              .map((v) => p[v * 3 + 1]);
          });
          return heights.reduce((sum, z) => sum + z, 0) / heights.length;
        };
        assert.ok(
          Math.abs(middleOf({ spot: "knee_left", up: 0.03 }) - middleOf("knee_left") - 0.03) < 0.006,
          "a tear moved up 3 cm is 3 cm higher",
        );
        // (Saved, a torn garment's look is baked into a picture where there's a browser to draw it; here, without one,
        // it's saved as the others are.)
        assert.ok((await exportGlb(unpainted(ripped), { look: {} })).bytes.length > 0, "torn jeans save");
        whole.dispose();
        ripped.dispose();
      }
      const leggings = cutMeshes(parts, variantOf("pants", { style: "plain" }), marks);
      assert.ok(
        leggings.every(({ geometry }) => !geometry.attributes.raise),
        "leggings: nothing sewn on",
      );
      {
        const metalOf = (figure) => figure.meshes.find((mesh) => mesh.name === "cloth-skinny_jeans-metal");
        const jeans = await createAvatar(
          startOf("female", { realWear: { bottom: { item: "skinny_jeans" } } }),
          "Test",
          "auto",
        );
        const drawn = metalOf(jeans);
        assert.ok(drawn?.geometry.index.count > 0, "jeans worn: their metal is drawn");
        const { json } = readGlb((await exportGlb(unpainted(jeans), { look: {} })).bytes);
        assert.ok(
          json.materials.some(
            (material) => /metal/u.test(material.name ?? "") && material.pbrMetallicRoughness?.metallicFactor > 0,
          ),
          "jeans saved: their metal is in the file, shiny",
        );
        const covered = await createAvatar(
          startOf("female", { realWear: { bottom: { item: "skinny_jeans" }, top: { item: "fitted_tee" } } }),
          "Test",
          "auto",
        );
        assert.ok(
          metalOf(covered).geometry.index.count < drawn.geometry.index.count,
          "jeans under a tee: the metal under it isn't drawn",
        );
        jeans.dispose();
        covered.dispose();
      }

      // Every cut of the tops family: each choice of edges, sleeves, neckline and length gives cloth and a trim, its
      // hem at its length. Straps leave the arms bare; a longer sleeve reaches further down the arm; a deeper
      // neckline starts lower in front; strapless leaves nothing over its line.
      const top = (await load("realistic-cloth-top.pack.png")).meshes.map((each) => ({
        part: each.part,
        geometry: geometryOf(each),
      }));
      const topOptions = looks.REALISTIC_GARMENTS.families.top.options;
      const everyTop = combinations(topOptions);
      const sideAt = (z) => {
        const { z: rows, x } = marks.sides;
        let best = 0;
        for (let i = 1; i < rows.length; i++) if (Math.abs(rows[i] - z) < Math.abs(rows[best] - z)) best = i;
        return x[best];
      };
      const { armpit } = marks.heights;
      const onArm = ([x, , z]) => Math.abs(x) > sideAt(Math.min(z, armpit)) + 0.02;
      for (const chosen of everyTop) {
        const variant = variantOf("top", chosen);
        const cut = cutMeshes(top, variant, marks);
        const named = Object.values(chosen).join(", ");
        assert.deepEqual(
          cut.map(({ part }) => part),
          ["cloth", "trim"],
          `top (${named}): cut into cloth and its trim`,
        );
        const points = pointsOf(cut);
        const trunk = points.filter((point) => !onArm(point) && Math.abs(point[0]) < 0.12);
        const hem = heightOf(marks, variant.edges.hem);
        const lowest = Math.min(...trunk.map(([, , z]) => z));
        assert.ok(Math.abs(lowest - hem) < 0.006, `top (${named}): its hem at its length (${lowest.toFixed(3)} m)`);
        if (!variant.edges.arm.sleeve)
          assert.ok(
            !points.some((point) => onArm(point) && point[2] < armpit - 0.03),
            `top (${named}): straps leave the arms bare`,
          );
        if (variant.edges.neck.shape === "level")
          assert.ok(
            Math.max(...points.map(([, , z]) => z)) < heightOf(marks, variant.edges.neck) + 0.006,
            `top (${named}): nothing over its neckline`,
          );
      }
      const topOf = (options) => pointsOf(cutMeshes(top, variantOf("top", options), marks));
      const plain = { style: "jersey", length: "hip" };
      const lowestOnArm = (sleeves) =>
        Math.min(
          ...topOf({ ...plain, neck: "crew", sleeves })
            .filter(onArm)
            .map(([, , z]) => z),
        );
      const sleeves = ["cap", "short", "elbow", "three_quarter", "long"].map(lowestOnArm);
      assert.ok(
        sleeves.every((z, i) => i === 0 || z < sleeves[i - 1] - 0.03),
        `tops: each longer sleeve reaches further down the arm (${sleeves.map((z) => z.toFixed(2)).join(", ")})`,
      );
      // (The highest cloth at the middle in front: where the neckline's lowest point is.)
      const neckFront = (neck) =>
        Math.max(
          ...topOf({ ...plain, neck, sleeves: "short" })
            .filter(([x, y, z]) => Math.abs(x) < 0.01 && y - middleY(z) < -0.03 && z > marks.heights.waist)
            .map(([, , z]) => z),
        );
      const [crew, scoop, deep] = ["crew", "scoop", "deep_v"].map(neckFront);
      // A knotted top (realistic-cut.js placeKnot): its hem drawn up at the middle in front, one knot set on the
      // hem's edge there, its cloth round it marked for the gathers; none on a top to the hips (its Knot choice is
      // hidden there). The knot itself (realistic-metal.js knotOf) is a lump with two ends hanging under it.
      {
        const knotted = { ...plain, length: "midriff", neck: "v", sleeves: "short" };
        const hemFront = (options) =>
          Math.min(
            ...topOf(options)
              .filter(([x, y, z]) => Math.abs(x) < 0.01 && y - middleY(z) < -0.03)
              .map(([, , z]) => z),
          );
        const rise = hemFront({ ...knotted, knot: "front" }) - hemFront(knotted);
        assert.ok(rise > 0.025 && rise < 0.05, `knotted top: its hem drawn up to the knot (${rise.toFixed(3)} m)`);
        assert.equal(variantOf("top", { ...plain, knot: "front" }).knot, false, "a top to the hips has no knot");
        const cut = cutMeshes(top, variantOf("top", { ...knotted, knot: "front" }), marks);
        const { METAL } = await import("../packages/3d-avatar-maker/src/realistic-cut.js");
        const { knotOf } = await import("../packages/3d-avatar-maker/src/realistic-metal.js");
        const anchors = cut.flatMap(({ geometry }) =>
          Array.from(geometry.attributes.anchor?.array ?? [])
            .map((kind, v) => [v, kind, geometry])
            .filter(([, kind]) => kind === METAL.indexOf("knot") + 1),
        );
        assert.equal(anchors.length, 1, "knotted top: one knot");
        const [v, , geometry] = anchors[0];
        const at = Array.from(geometry.attributes.position.array.slice(v * 3, v * 3 + 3));
        assert.ok(
          Math.abs(at[0]) < 0.01 && at[2] > 0,
          `knotted top: the knot at the middle in front (${at.map((c) => c.toFixed(3))})`,
        );
        const gathered = cut.reduce(
          (sum, { geometry: each }) =>
            sum + (each.attributes.gather?.array.filter((value, i) => i % 3 === 2 && value > 0.5).length ?? 0),
          0,
        );
        assert.ok(gathered > 50, `knotted top: its cloth gathered round the knot (${gathered} points)`);
        const knot = knotOf(
          [[v, METAL.indexOf("knot") + 1]],
          geometry.attributes.position.array,
          geometry.attributes.normal.array,
        );
        const box = new Box3().setFromBufferAttribute(knot.geometry.attributes.position);
        assert.ok(
          box.max.y - box.min.y > 0.06 && box.max.y - box.min.y < 0.1 && box.max.x - box.min.x < 0.08,
          "knotted top: the knot and its ends hang 6 to 10 cm, under 8 cm across",
        );
        assert.ok(knot.geometry.attributes.uv, "knotted top: the knot has the cloth's texture coordinates");
      }
      assert.ok(
        crew > scoop + 0.02 && scoop > deep + 0.02,
        `tops: a deeper neckline starts lower in front (${[crew, scoop, deep].map((z) => z.toFixed(3)).join(", ")})`,
      );

      // Every cut of the outerwear family: each front, neckline and length (with long sleeves), and each sleeve,
      // gives cloth and a trim, its hem at its length, hanging straight on under the hips. An open front leaves
      // nothing within its opening of the middle in front, a pullover's front is whole, and what closes it is placed
      // on its edge: a zip's pull at its top (zipped) or foot (unzipped), or buttons down it.
      {
        const { EDGES, METAL } = await import("../packages/3d-avatar-maker/src/realistic-cut.js");
        const outer = (await load("realistic-cloth-outer.pack.png")).meshes.map((each) => ({
          part: each.part,
          geometry: geometryOf(each),
        }));
        const { options } = looks.REALISTIC_GARMENTS.families.outer;
        const valuesOf = (option) => options[option].values.map(([value]) => value);
        const every = [
          ...valuesOf("front").flatMap((front) =>
            valuesOf("neck").flatMap((neck) => valuesOf("length").map((length) => ({ front, neck, length }))),
          ),
          ...valuesOf("sleeves").map((sleeves) => ({ front: "zip", neck: "crew", length: "hip", sleeves })),
        ];
        for (const chosen of every) {
          const variant = variantOf("outer", chosen);
          const cut = cutMeshes(outer, variant, marks);
          const named = Object.values(chosen).join(", ");
          assert.deepEqual(
            cut.map(({ part }) => part),
            ["cloth", "trim"],
            `outerwear (${named}): cut into cloth and its trim`,
          );
          const points = pointsOf(cut);
          const trunk = points.filter((point) => !onArm(point) && Math.abs(point[0]) < 0.15);
          const hem = heightOf(marks, variant.edges.hem);
          const lowest = Math.min(...trunk.map(([, , z]) => z));
          assert.ok(
            Math.abs(lowest - hem) < 0.008,
            `outerwear (${named}): its hem at its length (${lowest.toFixed(3)} m)`,
          );
          const open = variant.edges.front.open;
          const inFront = points.filter(([x, y, z]) => y - middleY(z) < -0.03 && z > hem + 0.05 && z < 1.3);
          if (open > 0)
            assert.ok(
              !inFront.some(([x]) => Math.abs(x) < open - 0.0007),
              `outerwear (${named}): nothing within its opening`,
            );
          else
            assert.ok(
              inFront.some(([x]) => Math.abs(x) < 0.002),
              `outerwear (${named}): a pullover's front is whole`,
            );
          const anchors = cut.flatMap(({ geometry }) =>
            Array.from(geometry.attributes.anchor?.array ?? [])
              .map((kind, v) => [kind, geometry.attributes.position.array[v * 3 + 1]])
              .filter(([kind]) => kind > 0),
          );
          const kinds = new Set(anchors.map(([kind]) => METAL[kind - 1]));
          const fasten = { zip: "zip", unzipped: "zip", buttons: "button", flat_buttons: "flat" }[chosen.front];
          assert.deepEqual(
            [...kinds],
            fasten ? [fasten] : [],
            `outerwear (${named}): closed by its ${fasten ?? "nothing"}`,
          );
          if (fasten === "zip") {
            const z = anchors[0][1];
            const near = chosen.front === "zip" ? Math.max(...inFront.map((p) => p[2])) : hem;
            assert.ok(anchors.length === 1 && Math.abs(z - near) < 0.25, `outerwear (${named}): one zip pull`);
          } else if (fasten) assert.ok(anchors.length >= 2, `outerwear (${named}): ${anchors.length} buttons down it`);
        }
        // (Zipped, its pull is up at the collar; unzipped, down by the hem.)
        const pullAt = (front) =>
          cutMeshes(outer, variantOf("outer", { front, length: "hip" }), marks)
            .flatMap(({ geometry }) =>
              Array.from(geometry.attributes.anchor?.array ?? []).flatMap((kind, v) =>
                kind ? [geometry.attributes.position.array[v * 3 + 1]] : [],
              ),
            )
            .at(0);
        assert.ok(
          pullAt("zip") > marks.heights.bust && pullAt("unzipped") < marks.heights.navel,
          "a zip's pull up or down",
        );
        // (Under the hips it hangs: at mid-thigh its hem spans between the legs.)
        const thigh = pointsOf(cutMeshes(outer, variantOf("outer", { front: "zip", length: "thigh" }), marks));
        assert.ok(
          thigh.some(([x, y, z]) => Math.abs(x) < 0.01 && y - middleY(z) < 0 && z < marks.heights.crotch - 0.1),
          "outerwear to mid-thigh: its front hangs across between the legs",
        );
        // The front opening's edge (EDGES.front): its field is the distance across from the opening, going on
        // smoothly round the sides behind; none for a pullover.
        const front = EDGES.front(marks, { open: 0.03 });
        const y = middleY(1.2);
        assert.ok(Math.abs(front.inside(0, y - 0.1, 1.2) + 0.03) < 1e-9, "a front opening: inside it at the middle");
        assert.ok(Math.abs(front.inside(0.05, y - 0.1, 1.2) - 0.02) < 1e-9, "a front opening: 2 cm past its edge");
        assert.ok(front.inside(0.01, y + 0.05, 1.2) > 0, "a front opening: none behind");
        assert.ok(EDGES.front(marks, { open: 0 }).inside(0, y - 0.1, 1.2) > 0, "no opening: a pullover");
        assert.equal(variantOf("outer", { front: "pullover" }).fasten, null, "a pullover has nothing to close");
        assert.equal(variantOf("outer", { front: "open" }).fasten, null, "an open front has nothing to close");
        // A hood (the Hood choice; make_realistic.py with_hoods): pieces of the garment's own, kept only when chosen,
        // its face edge a drawstring channel and the neckline a band under its seam; up round the head, down on the
        // back. Only with the crew neck and plain seams or a kangaroo pocket. A front opening cuts its front ends,
        // nothing within the opening; zipped or pulled over, they meet at the middle in front.
        const { HOODS } = await import("../packages/3d-avatar-maker/src/realistic-cut.js");
        const hoodPoints = (cut) =>
          cut.flatMap(({ part, geometry }) => {
            const { position, hood, hem } = geometry.attributes;
            return Array.from({ length: position.count }, (_, i) => ({
              at: [position.getX(i), -position.getZ(i), position.getY(i)],
              hood: Math.round(hood.getX(i)),
              band: part === "trim" && hem.getZ(i) === 4,
            })).filter((point) => point.hood > 0);
          });
        const hooded = { front: "pullover", neck: "crew", length: "hip", pockets: "pouch" };
        assert.equal(hoodPoints(cutMeshes(outer, variantOf("outer", hooded), marks)).length, 0, "no hood: none of it");
        const { shoulder } = marks.heights;
        for (const hood of HOODS) {
          const variant = variantOf("outer", { ...hooded, hood });
          assert.equal(variant.hood, hood, `a hood ${hood}`);
          assert.deepEqual(
            [variant.finish.face, variant.finish.neck],
            ["drawstring", "neckband"],
            `a hood ${hood}'s finishes`,
          );
          const points = hoodPoints(cutMeshes(outer, variant, marks));
          assert.ok(points.length > 1000, `a hood ${hood}: ${points.length} points of it`);
          assert.ok(
            points.every((point) => point.hood === HOODS.indexOf(hood) + 1),
            `a hood ${hood}: only that one`,
          );
          assert.ok(points.filter((point) => point.band).length > 100, `a hood ${hood}: its face edge's channel`);
          const zs = points.map(({ at }) => at[2]);
          if (hood === "up")
            assert.ok(Math.max(...zs) > shoulder + 0.25, `a hood up: over the head (${Math.max(...zs).toFixed(3)} m)`);
          else {
            const low = points.find(({ at }) => at[2] === Math.min(...zs)).at;
            assert.ok(
              Math.max(...zs) < shoulder + 0.05 && low[2] < shoulder - 0.15 && low[1] > middleY(low[2]),
              `a hood down: lying on the back (${low.map((c) => c.toFixed(3))})`,
            );
          }
          const front = (chosen) =>
            hoodPoints(cutMeshes(outer, variantOf("outer", { ...hooded, front: chosen, hood }), marks))
              .map(({ at }) => at)
              .filter(([, y, z]) => z < shoulder && y < middleY(z));
          const open = variantOf("outer", { front: "unzipped" }).edges.front.open;
          assert.ok(
            !front("unzipped").some(([x]) => Math.abs(x) < open - 0.0007),
            `a hood ${hood}: nothing within the opening unzipped`,
          );
          for (const closed of ["zip", "pullover"])
            assert.ok(
              front(closed).some(([x]) => Math.abs(x) < 0.003),
              `a hood ${hood}: its front ends meet at the middle, ${closed}`,
            );
        }
        for (const [other, why] of [
          [{ neck: "v" }, "a V neck"],
          [{ neck: "stand" }, "a stand-up collar"],
          [{ pockets: "trucker" }, "a denim jacket's yoke"],
        ])
          assert.equal(variantOf("outer", { ...hooded, ...other, hood: "up" }).hood, null, `no hood with ${why}`);
      }
      // Outerwear is worn on a layer of its own, over everything else (realistic-clothes.js wornOf): over a top and
      // what's worn below it, tucked in or not, and over a dress; further off the skin than any.
      {
        const { LAYER_CLEAR, wornOf } = await import("../packages/3d-avatar-maker/src/realistic-clothes.js");
        const slotsOf = (realWear) => wornOf(checkLook({ realWear })).map(({ slot }) => slot);
        const jacket = { item: "denim_jacket" };
        assert.deepEqual(
          slotsOf({ outer: jacket, top: { item: "fitted_tee" }, bottom: { item: "skinny_jeans" } }),
          ["bottom", "top", "outer"],
          "a jacket over a tee over jeans",
        );
        assert.deepEqual(
          slotsOf({ outer: jacket, top: { item: "fitted_tee", tucked: true }, bottom: { item: "miniskirt" } }),
          ["top", "bottom", "outer"],
          "a jacket over a skirt with a tee tucked in",
        );
        assert.deepEqual(
          slotsOf({ outer: jacket, top: { item: "minidress" } }),
          ["top", "outer"],
          "a jacket over a dress",
        );
        assert.deepEqual(slotsOf({ outer: jacket }), ["outer"], "a jacket over nothing");
        const layer = looks.REALISTIC_GARMENTS.families.outer.layer;
        assert.ok(
          Object.values(looks.REALISTIC_GARMENTS.families).every(
            (family) => family === looks.REALISTIC_GARMENTS.families.outer || family.layer < layer,
          ),
          "outerwear's layer is outside every other",
        );
        assert.ok(
          LAYER_CLEAR[layer] > Math.max(...LAYER_CLEAR.slice(0, layer)),
          "outerwear lies furthest off the skin",
        );
      }
      // Overalls (the overalls family, docs/GARMENTS.md): worn over a top, tucked in or not, the top's hem left as it is;
      // a dress still over them. Every length, straps and style gives cloth and a trim, its legs ending at their length,
      // a bib up to its top over the middle of the chest and nothing beside it, straps over the shoulders, crossed
      // between the shoulder blades or running straight down, open down each side seam, and its metal in place: a
      // button on each of the bib's corners and each side opening, and a denim pair's rivets.
      {
        const { METAL } = await import("../packages/3d-avatar-maker/src/realistic-cut.js");
        const { wornOf } = await import("../packages/3d-avatar-maker/src/realistic-clothes.js");
        const slotsOf = (realWear) => wornOf(checkLook({ realWear })).map(({ slot }) => slot);
        const overalls = { item: "denim_overalls" };
        assert.deepEqual(
          slotsOf({ top: { item: "fitted_tee" }, bottom: overalls }),
          ["top", "bottom"],
          "a tee under overalls",
        );
        assert.deepEqual(
          slotsOf({ top: { item: "tank_top" }, bottom: overalls }),
          ["top", "bottom"],
          "a tank under overalls",
        );
        const [tucked] = wornOf(
          checkLook({ realWear: { top: { item: "fitted_tee", tucked: true }, bottom: overalls } }),
        );
        const [untucked] = wornOf(checkLook({ realWear: { top: { item: "fitted_tee" }, bottom: overalls } }));
        assert.equal(tucked.tucked, false, "a tee tucked into overalls isn't cut along their waist");
        assert.equal(tucked.variant.key, untucked.variant.key, "a tee under overalls keeps its hem as it is");
        assert.equal(
          tucked.variant.key,
          wornOf(checkLook({ realWear: { top: { item: "fitted_tee" } } }))[0].variant.key,
          "a tee's hem under overalls is the one it has on its own",
        );
        assert.deepEqual(
          slotsOf({ top: { item: "minidress" }, bottom: overalls }),
          ["bottom", "top"],
          "a dress over overalls",
        );
        const cloth = (await load("realistic-cloth-overalls-straight.pack.png")).meshes.map((each) => ({
          part: each.part,
          geometry: geometryOf(each),
        }));
        const { options } = looks.REALISTIC_GARMENTS.families.overalls;
        const valuesOf = (option) => options[option].values.map(([value]) => value);
        const { shoulder } = marks.heights;
        for (const length of valuesOf("length"))
          for (const straps of valuesOf("straps"))
            for (const style of valuesOf("style")) {
              const named = `overalls (${length}, ${straps}, ${style})`;
              const variant = variantOf("overalls", { length, straps, style });
              assert.equal(variant.file, "overalls-straight", `${named}: cut from the straight base`);
              const cut = cutMeshes(cloth, variant, marks);
              assert.deepEqual(
                cut.map(({ part }) => part),
                ["cloth", "trim"],
                `${named}: cut into cloth and its trim`,
              );
              const points = pointsOf(cut);
              const hem = heightOf(marks, variant.edges.leg);
              const low = Math.min(...points.map(([, , z]) => z));
              assert.ok(
                low > hem - 0.002 && low < hem + 0.003,
                `${named}: its legs end at their length (${low.toFixed(3)} m)`,
              );
              const edge = variant.edges.top;
              const [bibTop, waistTop] = [heightOf(marks, edge.bib), heightOf(marks, edge.waistFront)];
              const front = points.filter(([, y, z]) => y - middleY(z) < -0.03);
              const bib = front.filter(([x, , z]) => Math.abs(x) < 0.05 && z > waistTop + 0.02);
              const bibHigh = Math.max(...bib.map(([, , z]) => z));
              assert.ok(Math.abs(bibHigh - bibTop) < 0.006, `${named}: a bib up to its top (${bibHigh.toFixed(3)} m)`);
              assert.ok(
                bib.some(([, , z]) => Math.abs(z - (waistTop + bibTop) / 2) < 0.01),
                `${named}: the bib covers the middle of the chest`,
              );
              assert.ok(
                !front.some(([x, , z]) => Math.abs(x) > 0.15 && z > waistTop + 0.03 && z < marks.heights.armpit - 0.02),
                `${named}: nothing beside the bib`,
              );
              // (Over each shoulder; behind, at the height the crossed straps cross, cloth at the middle only if crossed.)
              for (const side of [1, -1])
                assert.ok(
                  points.some(([x, , z]) => side * x > 0.09 && side * x < 0.12 && z > shoulder - 0.02),
                  `${named}: a strap over each shoulder`,
                );
              const back = points.filter(([, y, z]) => y - middleY(z) > 0.03 && Math.abs(z - 1.29) < 0.01);
              const middle = back.some(([x]) => Math.abs(x) < 0.01);
              assert.equal(middle, straps === "crossed", `${named}: its straps ${straps} behind`);
              assert.ok(
                back.some(([x]) => Math.abs(x) > 0.02),
                `${named}: straps down the back`,
              );
              // (Open down each side seam, under the waist's top.)
              const sideOpen = points.filter(
                ([x, y, z]) =>
                  Math.abs(x) > 0.1 &&
                  Math.abs(y - middleY(z)) < 0.002 &&
                  z > heightOf(marks, edge.slit) + 0.05 &&
                  z < waistTop - 0.01,
              );
              assert.equal(
                sideOpen.length,
                0,
                `${named}: open down each side (${sideOpen.length} points in the openings)`,
              );
              const anchors = cut.flatMap(({ geometry }) =>
                Array.from(geometry.attributes.anchor?.array ?? [])
                  .filter((kind) => kind > 0)
                  .map((kind) => METAL[kind - 1]),
              );
              const count = (kind) => anchors.filter((each) => each === kind).length;
              assert.deepEqual(
                [count("buckle"), count("slider"), count("button"), count("rivet")],
                [2, 2, 2, style === "denim" ? 4 : 0],
                `${named}: a clasp on each of the bib's buttons, a slider on each strap, buttons on the side openings${style === "denim" ? ", and rivets" : ""}`,
              );
            }
        assert.equal(variantOf("overalls", { metal: "black" }).metal, "black", "overalls: their metal's colour");
      }

      // Every cut of the skirts family, each from its cut's own base: cloth and a trim, its waistband at its waist
      // and its hem at its length. An A-line is wider at the hem than a straight skirt, and a pleated one is pleated
      // there (its radius rises and falls round it).
      const skirtFamily = looks.REALISTIC_GARMENTS.families.skirt;
      const skirtBases = Object.fromEntries(
        await Promise.all(
          Object.keys(skirtFamily.bases).map(async (base) => [
            base,
            (await load(`realistic-cloth-skirt-${base}.pack.png`)).meshes.map((each) => ({
              part: each.part,
              geometry: geometryOf(each),
            })),
          ]),
        ),
      );
      const skirtOf = (chosen, extra = {}) => {
        const variant = variantOf("skirt", chosen, extra);
        return { variant, cut: cutMeshes(skirtBases[variant.file.slice("skirt-".length)], variant, marks) };
      };
      for (const chosen of combinations(skirtFamily.options)) {
        const { variant, cut } = skirtOf(chosen);
        const named = Object.values(chosen).join(", ");
        assert.deepEqual(
          cut.map(({ part }) => part),
          ["cloth", "trim"],
          `skirt (${named}): cut into cloth and its trim`,
        );
        const zs = pointsOf(cut).map(([, , z]) => z);
        const [top, low] = [Math.max(...zs), Math.min(...zs)];
        const [waist, hem] = [heightOf(marks, variant.edges.top), heightOf(marks, variant.edges.hem)];
        assert.ok(
          top > waist - 0.004 && top < waist + (variant.edges.top.hipRise ?? 0) + 0.004,
          `skirt (${named}): its waistband at its waist (${top.toFixed(3)} m)`,
        );
        assert.ok(Math.abs(low - hem) < 0.004, `skirt (${named}): its hem at its length (${low.toFixed(3)} m)`);
      }
      // (Round the hem, 2 cm over it: each point's distance from the skirt's middle there.)
      const roundHem = (cut) => {
        const zs = pointsOf(cut).map(([, , z]) => z);
        const near = pointsOf(cut).filter(([, , z]) => Math.abs(z - (Math.min(...zs) + 0.02)) < 0.006);
        const [cx, cy] = [0, 1].map((c) => near.reduce((sum, p) => sum + p[c], 0) / near.length);
        return near
          .map(([x, y]) => [Math.atan2(y - cy, x - cx), Math.hypot(x - cx, y - cy)])
          .sort((a, b) => a[0] - b[0]);
      };
      const meanRound = (ring) => ring.reduce((sum, [, r]) => sum + r, 0) / ring.length;
      const knee = (cut) => roundHem(skirtOf({ rise: "high", length: "knee", cut, style: "tailored" }).cut);
      const [straight, aline, pleated] = ["straight", "aline", "pleated"].map(knee);
      assert.ok(
        meanRound(aline) > meanRound(straight) + 0.03,
        `skirts: an A-line flares out at the hem (${meanRound(straight).toFixed(3)} m, ${meanRound(aline).toFixed(3)} m)`,
      );
      // (Its radius against the A-line's at the same angle round: knife pleats stand out by up to their depth.)
      const alineAt = (angle) =>
        aline.reduce((best, p) => (Math.abs(p[0] - angle) < Math.abs(best[0] - angle) ? p : best))[1];
      const standOut = pleated.map(([angle, r]) => r - alineAt(angle));
      assert.ok(
        Math.max(...standOut) - Math.min(...standOut) > skirtFamily.bases.pleated.depth * 0.6,
        "skirts: a pleated one is pleated round its hem",
      );

      // Splits: a slit up the back of a skirt to mid height rises there, closed elsewhere; a rounded arch up a skirt's
      // sides to the hip reaches the hips; pants' old split sides open as a short arch.
      {
        const lowestAt = (cut, keep) =>
          Math.min(
            ...pointsOf(cut)
              .filter(keep)
              .map(([, , z]) => z),
          );
        const plain = skirtOf({}).cut;
        const slit = skirtOf({ split: "slit", splitAt: "back" }).cut;
        const behind = ([x, y, z]) => Math.abs(x) < 0.004 && y - middleY(z) > 0.02;
        const beside = ([x, y, z]) => Math.abs(x) > 0.1 && Math.abs(y - middleY(z)) < 0.03;
        assert.ok(
          lowestAt(slit, behind) > lowestAt(plain, behind) + 0.05 &&
            Math.abs(lowestAt(slit, beside) - lowestAt(plain, beside)) < 0.01,
          "splits: a back slit rises behind, the hem elsewhere as it was",
        );
        // (Its length a share of the way from the hem up to just under the waistband, rising evenly.)
        const shares = [0.25, 0.5, 0.75, 1].map(
          (splitHeight) =>
            lowestAt(skirtOf({ split: "slit", splitAt: "back" }, { splitHeight }).cut, behind) -
            lowestAt(plain, behind),
        );
        const step = shares[3] / 4;
        assert.ok(
          shares.every((rise, k) => Math.abs(rise - step * (k + 1)) < 0.03),
          `splits: a quarter, half, three quarters and all the way (${shares.map((rise) => rise.toFixed(3)).join(", ")} m)`,
        );
        // (At the left or the right only, or in front and behind: on the side's line, as a slit is narrow.)
        const leftSide = ([x, y, z]) => x > 0.1 && Math.abs(y - middleY(z)) < 0.004;
        const rightSide = ([x, y, z]) => x < -0.1 && Math.abs(y - middleY(z)) < 0.004;
        const left = skirtOf({ split: "slit", splitAt: "left" }).cut;
        assert.ok(
          lowestAt(left, leftSide) > lowestAt(plain, leftSide) + 0.05 &&
            Math.abs(lowestAt(left, rightSide) - lowestAt(plain, rightSide)) < 0.01,
          "splits: a left split rises on the left, the right as it was",
        );
        const inFront = ([x, y, z]) => Math.abs(x) < 0.004 && middleY(z) - y > 0.02;
        const both = skirtOf({ split: "slit", splitAt: "front+back" }).cut;
        assert.ok(
          lowestAt(both, inFront) > lowestAt(plain, inFront) + 0.05 &&
            lowestAt(both, behind) > lowestAt(plain, behind) + 0.05,
          "splits: a split in front and behind rises at both",
        );
        const longest = skirtOf({ split: "arch", splitAt: "left+right" }, { splitHeight: 1 });
        const band = heightOf(marks, longest.variant.edges.top) - 0.035;
        assert.ok(
          Math.abs(lowestAt(longest.cut, beside) - band) < 0.03,
          `splits: an arch up a skirt's sides all the way reaches just under the waistband (${lowestAt(longest.cut, beside).toFixed(3)} m)`,
        );
        assert.deepEqual(
          ["waist", "top"].map((splitTop) => variantOf("dress", { split: "slit", splitTop }).edges.hem.splitTo),
          ["waist", "top"],
          "splits: a dress's split up to the waist or the top",
        );
        assert.equal(
          checkLook({ realWear: { bottom: { item: "miniskirt", options: { split: "slit", splitHeight: "mid" } } } })
            .realWear.bottom.splitHeight,
          0.45,
          "splits: an old look's split height opens as a length",
        );
        // (Widened all the way, a side arch lifts the hem halfway round to the front too, where the usual one's foot
        // barely does.)
        const halfway = ([x, y, z]) => {
          const dy = middleY(z) - y;
          return dy > 0.03 && Math.abs(Math.abs(x) - dy) < 0.01;
        };
        const sides = { split: "arch", splitAt: "left+right" };
        const usual = skirtOf(sides).cut;
        const wide = cutMeshes(
          skirtBases[skirtOf(sides).variant.file.slice("skirt-".length)],
          variantOf("skirt", sides, { splitWidth: 1 }),
          marks,
        );
        assert.ok(
          Math.abs(lowestAt(usual, halfway) - lowestAt(plain, halfway)) < 0.02 &&
            lowestAt(wide, halfway) > lowestAt(plain, halfway) + 0.04,
          `splits: a side arch widened all the way rises halfway to the front (${lowestAt(plain, halfway).toFixed(3)}, ${lowestAt(usual, halfway).toFixed(3)}, ${lowestAt(wide, halfway).toFixed(3)} m)`,
        );
        assert.equal(
          checkLook({ realWear: { bottom: { item: "dolphin_shorts", splitWidth: 3 } } }).realWear.bottom.splitWidth,
          1,
          "splits: a look's split width is kept within 0 to 1",
        );
        // (A jeans skirt has the jeans' pieces: pockets, a fly, loops, a button, four rivets and a zip.)
        for (const cut of ["straight", "aline", "pleated"]) {
          const jeansSkirt = skirtOf({ style: "jeans", cut }).cut;
          const count = (name, keep) =>
            jeansSkirt.reduce(
              (sum, { geometry }) => sum + (geometry.attributes[name]?.array.filter(keep).length ?? 0),
              0,
            );
          assert.ok(
            count("raise", (value) => value > 0) > 300,
            `a ${cut} jeans skirt: pockets, a fly and loops sewn on`,
          );
          assert.deepEqual(
            [1, 2, 3].map((kind) => count("anchor", (value) => value === kind)),
            [1, 4, 1],
            `a ${cut} jeans skirt: a button, four rivets and a zip`,
          );
        }
        const migrated = checkLook({ realWear: { bottom: { item: "dolphin_shorts", options: { sides: "split" } } } });
        assert.equal(migrated.realWear.bottom.options.split, "arch", "splits: pants' old split sides open as an arch");
        // (Split at is toggles: any of the four places, kept in order; an old pair opens as its two.)
        const placed = (splitAt) =>
          checkLook({ realWear: { bottom: { item: "miniskirt", options: { split: "slit", splitAt } } } }).realWear
            .bottom.options.splitAt;
        assert.deepEqual(
          [placed("right+front+nowhere"), placed("sides"), placed("front_back"), placed("nowhere")],
          ["front+right", "left+right", "front+back", undefined],
          "splits: Split at keeps any of its places, in order, and opens an old pair as its two",
        );
        assert.equal(migrated.realWear.bottom.options.splitAt, "left+right", "splits: the old split sides at both");

        // Slopes: a hem sloped from the front runs from just under the waistband in front, at its height all the way
        // up, down to the hem behind, halfway at the sides; from the front and the back it meets the hem at the sides;
        // from the left it's high on the left; from the front and the left, highest at the front left.
        {
          const at = (cut, angle) =>
            Math.min(
              ...pointsOf(cut)
                .filter(([x, y, z]) => {
                  const a = Math.atan2(x, middleY(z) - y);
                  return Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))) < 0.12;
                })
                .map(([, , z]) => z),
            );
          const knee = { length: "knee" };
          const hem = at(skirtOf(knee).cut, 0);
          const sloped = (slope, slopeHeight = 1) => skirtOf({ ...knee, slope }, { slopeHeight });
          const front = sloped("front");
          const top = heightOf(marks, front.variant.edges.top) - 0.035;
          // (At the side the lowest point within the window is a little behind it, so a few centimetres under halfway.)
          const [F, L, B] = [0, Math.PI / 2, Math.PI].map((angle) => at(front.cut, angle));
          assert.ok(
            Math.abs(F - top) < 0.02 && Math.abs(B - hem) < 0.02 && Math.abs(L - (top + hem) / 2) < 0.05,
            `slopes: from the front, under the waistband in front, the hem behind (${[F, L, B].map((z) => z.toFixed(3)).join(", ")} m)`,
          );
          const half = at(sloped("front", 0.5).cut, 0);
          assert.ok(
            Math.abs(half - (hem + (top - hem) / 2)) < 0.02,
            `slopes: half height, halfway up in front (${half.toFixed(3)} m)`,
          );
          const both = sloped("front+back").cut;
          assert.ok(
            at(both, 0) > top - 0.02 && at(both, Math.PI) > top - 0.02 && Math.abs(at(both, Math.PI / 2) - hem) < 0.02,
            "slopes: from the front and the back, meeting the hem at the sides",
          );
          const left = sloped("left").cut;
          assert.ok(
            at(left, Math.PI / 2) > top - 0.02 && Math.abs(at(left, -Math.PI / 2) - hem) < 0.02,
            "slopes: from the left, high on the left and the hem on the right",
          );
          const corner = sloped("front+left").cut;
          assert.ok(
            at(corner, Math.PI / 4) > at(corner, 0) + 0.05 &&
              at(corner, Math.PI / 4) > at(corner, Math.PI / 2) + 0.05 &&
              Math.abs(at(corner, (-3 * Math.PI) / 4) - hem) < 0.02,
            "slopes: from the front and the left, highest at the front left, the hem at the back right",
          );
          assert.equal(
            checkLook({ realWear: { bottom: { item: "miniskirt", slopeHeight: 2 } } }).realWear.bottom.slopeHeight,
            1,
            "slopes: a look's slope height is kept within 0 to 1",
          );
        }
      }

      // Panties: every waist, waistband shape, cut and sides, and each edge style, gives cloth and a trim, its
      // waistband at its waist (higher over the hips when it sits up on them). The leg openings follow the crease of
      // the leg: 5 cm out from the middle in front, a bikini's edge is 3 cm and more over the crotch, not running down
      // the inner thigh; a thong leaves the buttocks bare 6 cm out; boxer briefs reach down the thigh.
      const panties = (await load("realistic-cloth-panties.pack.png")).meshes.map((each) => ({
        part: each.part,
        geometry: geometryOf(each),
      }));
      const pantiesOf = (options) => pointsOf(cutMeshes(panties, variantOf("panties", options), marks));
      for (const chosen of combinations(looks.REALISTIC_GARMENTS.families.panties.options)) {
        const variant = variantOf("panties", chosen);
        const cut = cutMeshes(panties, variant, marks);
        const named = Object.values(chosen).join(", ");
        assert.deepEqual(
          cut.map(({ part }) => part),
          ["cloth", "trim"],
          `panties (${named}): cut into cloth and its trim`,
        );
        const top = Math.max(...pointsOf(cut).map(([, , z]) => z));
        const waist = heightOf(marks, variant.edges.top);
        assert.ok(
          top > waist - 0.004 && top < waist + (variant.edges.top.hipRise ?? 0) + 0.004,
          `panties (${named}): its waistband at its waist (${top.toFixed(3)} m)`,
        );
      }
      const base = { style: "elastic", rise: "low", waistband: "straight", sides: "band" };
      const lowestAt = (points, x, behind) =>
        Math.min(
          ...points
            .filter(
              ([px, py, pz]) =>
                Math.abs(Math.abs(px) - x) < 0.004 && (behind ? py - middleY(pz) > 0.03 : py - middleY(pz) < -0.02),
            )
            .map(([, , z]) => z),
        );
      assert.ok(
        lowestAt(pantiesOf({ ...base, cut: "bikini" }), 0.05, false) > crotch + 0.03,
        "panties: a bikini's leg line follows the crease, not the inner thigh",
      );
      assert.ok(
        lowestAt(pantiesOf({ ...base, cut: "thong" }), 0.06, true) > crotch + 0.07,
        "panties: a thong leaves the buttocks bare",
      );
      assert.ok(
        Math.min(...pantiesOf({ ...base, cut: "boxer" }).map(([, , z]) => z)) < crotch - 0.08,
        "panties: boxer briefs reach down the thigh",
      );
      // (A narrower hem width makes its trim narrower; each point says how narrow the garment is there, so a string's
      // lace is drawn whole: realistic-clothes.js withDetail.)
      {
        const lace = { ...base, style: "lace", cut: "cheeky", sides: "string" };
        const trimOf = (hemWidth) => {
          const out = cutMeshes(panties, variantOf("panties", lace, { hemWidth }), marks);
          return out.find(({ part }) => part === "trim").geometry;
        };
        const [usualTrim, narrowTrim] = [trimOf(1), trimOf(0.5)];
        const areaOf = (geometry) => {
          const [p, index] = [geometry.attributes.position.array, geometry.index.array];
          let sum = 0;
          for (let t = 0; t < index.length; t += 3) {
            const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((d) => p[index[t + k] * 3 + d]));
            const [u, v] = [b, c].map((q) => q.map((value, d) => value - a[d]));
            sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
          }
          return sum;
        };
        assert.ok(
          areaOf(narrowTrim) < areaOf(usualTrim) * 0.8,
          `panties: a narrower hem width gives a narrower trim (${(areaOf(narrowTrim) * 1e4).toFixed(0)} of ${(areaOf(usualTrim) * 1e4).toFixed(0)} cm²)`,
        );
        const spans = Array.from(usualTrim.attributes.span.array);
        assert.ok(Math.min(...spans) < 0.012, "panties: a string's side is measured as narrow");
        assert.notEqual(
          variantOf("panties", lace, { hemWidth: 0.5 }).key,
          variantOf("panties", lace).key,
          "panties: a hem width is a cut of its own",
        );
      }
      // (The gusset at the crotch's own middle, not lining the fold between the thighs; a G-string's string all the
      // way round the back, under a waistband that dips there; and the band at a low pair's hips whole, its cloth
      // cut along each edge in turn: cut by the nearer edge at each corner, triangles wider than the band fell out,
      // under 2 cm² left in 2 cm of it.)
      assert.ok(
        lowestAt(pantiesOf({ ...base, cut: "cheeky" }), 0.025, false) > crotch + 0.03,
        "panties: the gusset doesn't run down the inside of the thigh",
      );
      assert.ok(
        pantiesOf({ ...base, waistband: "hips", cut: "thong", sides: "string" }).some(
          ([x, y, z]) => Math.abs(Math.abs(x) - 0.08) < 0.005 && y - middleY(z) > 0.03,
        ),
        "panties: a G-string's string goes round the back",
      );
      const band = {};
      for (const { geometry } of cutMeshes(panties, variantOf("panties", { ...base, cut: "cheeky" }), marks)) {
        const corner = (i) => [0, 1, 2].map((k) => geometry.attributes.position.getComponent(i, k));
        const index = geometry.index.array;
        for (let t = 0; t < index.length; t += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => corner(index[t + k]));
          if ((a[0] + b[0] + c[0]) / 3 < 0.14) continue;
          const [u, v] = [b, c].map((p) => p.map((value, k) => value - a[k]));
          const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
          const along = Math.round((-(a[2] + b[2] + c[2]) / 3) * 50);
          band[along] = (band[along] ?? 0) + area;
        }
      }
      const thinnest = Math.min(...[0, 1, 2, 3, 4, 5].map((along) => band[along] ?? 0));
      assert.ok(thinnest > 0.0003, `panties: the band at the hips is whole (${(thinnest * 1e4).toFixed(1)} cm²)`);

      // Bras: every cup, band, straps and edge gives cloth and a trim, its band's lower edge at its height; a
      // strapless one has nothing over its cups, a strapped one reaches over the shoulders, a plunge is low
      // between the cups and a full cup high there.
      const bras = (await load("realistic-cloth-bra.pack.png")).meshes.map((each) => ({
        part: each.part,
        geometry: geometryOf(each),
      }));
      for (const chosen of combinations(looks.REALISTIC_GARMENTS.families.bra.options)) {
        const variant = variantOf("bra", chosen);
        const cut = cutMeshes(bras, variant, marks);
        const named = Object.values(chosen).join(", ");
        assert.deepEqual(
          cut.map(({ part }) => part),
          ["cloth", "trim"],
          `bra (${named}): cut into cloth and its trim`,
        );
        const zs = pointsOf(cut).map(([, , z]) => z);
        const band = heightOf(marks, variant.edges.band);
        assert.ok(Math.abs(Math.min(...zs) - band) < 0.006, `bra (${named}): its band at its height`);
        const top = Math.max(...zs);
        if (chosen.straps === "none")
          assert.ok(
            top < marks.bust[2] + (variant.edges.cups.apex ?? 0.045) + 0.015,
            `bra (${named}): strapless, nothing over its cups (${top.toFixed(3)} m)`,
          );
        else assert.ok(top > marks.heights.shoulder - 0.02, `bra (${named}): its straps reach over the shoulders`);
      }
      const goreTop = (cup) =>
        Math.max(
          ...pointsOf(cutMeshes(bras, variantOf("bra", { cup, straps: "none" }), marks))
            .filter(([x, y]) => Math.abs(x) < 0.006 && y - middleY(marks.bust[2]) < -0.02)
            .map(([, , z]) => z),
        );
      assert.ok(goreTop("full") > goreTop("plunge") + 0.02, "bra: a full cup is higher between the cups than a plunge");

      // Dresses: a top's bodice with a skirt sewn on at the waist, a base for each cut. The neckline and sleeves
      // are a long way from the hem, so every neckline and sleeve is cut at one length and cut, and every length and
      // cut with one neckline and sleeve; then each edge style. Each gives cloth and a trim, its hem at its length,
      // straps leave the arms bare and strapless leaves nothing over its line.
      const dressFamily = looks.REALISTIC_GARMENTS.families.dress;
      const dressBases = Object.fromEntries(
        await Promise.all(
          Object.keys(dressFamily.bases).map(async (base) => [
            base,
            (await load(`realistic-cloth-dress-${base}.pack.png`)).meshes.map((each) => ({
              part: each.part,
              geometry: geometryOf(each),
            })),
          ]),
        ),
      );
      const valuesOf = (option) => dressFamily.options[option].values.map(([value]) => value);
      const dresses = [
        ...valuesOf("neck").flatMap((neck) =>
          valuesOf("sleeves").map((sleeves) => ({ style: "jersey", sleeves, neck, length: "knee", cut: "aline" })),
        ),
        ...valuesOf("length").flatMap((length) =>
          valuesOf("cut").map((cut) => ({ style: "jersey", sleeves: "short", neck: "scoop", length, cut })),
        ),
        ...valuesOf("style").map((style) => ({ style, sleeves: "straps", neck: "v", length: "mini", cut: "pleated" })),
      ];
      for (const chosen of dresses) {
        const variant = variantOf("dress", chosen);
        const cut = cutMeshes(dressBases[variant.file.slice("dress-".length)], variant, marks);
        const named = Object.values(chosen).join(", ");
        assert.deepEqual(
          cut.map(({ part }) => part),
          ["cloth", "trim"],
          `dress (${named}): cut into cloth and its trim`,
        );
        const points = pointsOf(cut);
        const hem = heightOf(marks, variant.edges.hem);
        const lowest = Math.min(...points.map(([, , z]) => z));
        assert.ok(Math.abs(lowest - hem) < 0.004, `dress (${named}): its hem at its length (${lowest.toFixed(3)} m)`);
        if (!variant.edges.arm.sleeve)
          assert.ok(
            !points.some((point) => onArm(point) && point[2] < armpit - 0.03 && point[2] > marks.heights.waist),
            `dress (${named}): straps leave the arms bare`,
          );
        if (variant.edges.neck.shape === "level")
          assert.ok(
            Math.max(...points.map(([, , z]) => z)) < heightOf(marks, variant.edges.neck) + 0.006,
            `dress (${named}): nothing over its neckline`,
          );
      }
    }
    // Over a heavy, muscular build, inner to outer, every garment stays outside the skin: counted by rays cast at
    // the skin's own triangles, all of them, from a figure of the same shape with nothing worn.
    const heavyShape = { gender: 1, fat: 1, muscular: 1, breasts: 1 };
    const skin = await createAvatar(dressed(undefined, heavyShape), "Test", "auto");
    const shell = skin.meshes
      .filter((each) => /^skin_/u.test(each.name))
      .map((each) => {
        const geometry = new BufferGeometry();
        geometry.setAttribute("position", each.geometry.attributes.position);
        geometry.setIndex(each.geometry.index);
        return new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
      });
    const ways = [new Vector3(1, 0.13, 0.21), new Vector3(-0.3, 0.05, 1), new Vector3(0.1, -0.2, -1)].map((way) =>
      way.normalize(),
    );
    const caster = new Raycaster();
    const at = new Vector3();
    for (const realWear of [
      { bra: { item: "bra" }, panties: { item: "panties" }, top: { item: "tank_top" }, bottom: { item: "leggings" } },
      { top: { item: "crop_top" }, bottom: { item: "dolphin_shorts" } },
      { top: { item: "minidress" } },
      { top: { item: "crop_top" }, bottom: { item: "pencil_skirt" } },
    ]) {
      const figure = await createAvatar(dressed(realWear, heavyShape), "Test", "auto");
      // (A point counts as under the skin when it is still inside 2.5 mm out along the cloth's normal, and not
      // still inside a centimetre out: deeper is the heavy body's own overlap, a thigh in the other thigh or an
      // arm in the side, under which nothing shows. Under skin a garment hides it may sink 2 mm: realistic-clothes.js
      // SINK. Panties lie over the parts between the legs smoothed for cloth, a few millimetres in, unseen.)
      const insideAt = (point) => {
        let votes = 0;
        for (const way of ways) {
          caster.set(point, way);
          if (caster.intersectObjects(shell, false).length % 2) votes++;
        }
        return votes >= 2;
      };
      for (const cloth of figure.meshes.filter((one) => one.name.startsWith("cloth-"))) {
        const { position, normal } = cloth.geometry.attributes;
        const along = new Vector3();
        let [inside, counted] = [0, 0];
        for (let v = 0; v < position.count; v += 4) {
          along.fromBufferAttribute(normal, v).normalize();
          at.fromBufferAttribute(position, v);
          counted++;
          if (insideAt(at.clone().addScaledVector(along, 0.0025)) && !insideAt(at.clone().addScaledVector(along, 0.01)))
            inside++;
        }
        // (Panties: about one in eight points, the parts between the legs; 28 of 235 at 0.1.35, 29 with 0.1.36's
        // leggings over them, which change what skin is hidden and so where the panties are kept off it.)
        const most = cloth.name.startsWith("cloth-panties") ? 0.13 : 0.04;
        assert.ok(
          inside <= counted * most,
          `realistic: the ${cloth.name} lies over a heavy build (${inside} of ${counted} points under the skin)`,
        );
      }
      figure.dispose();
    }
    skin.dispose();
    bare.dispose();
    // A look's clothes are checked: only a slot's own garments, colours as numbers, fabrics from the list.
    assert.deepEqual(
      checkLook({
        body: REALISTIC,
        realWear: {
          top: { item: "leggings" },
          bottom: { item: "leggings", colour: 0x112233, fabric: "denim" },
          bra: { item: "bra", colour: "red", fabric: "wool" },
          hat: { item: "bra" },
        },
      }).realWear,
      { bottom: { item: "leggings", colour: 0x112233, fabric: "denim" }, bra: { item: "bra" } },
    );
  }
  // Generate on this body: a menu of its own fields, and a design read as those fields alone, on this body.
  {
    const gen = await import("../packages/3d-avatar-maker/src/generate.js");
    const menu = await gen.designMenu();
    for (const [key] of REALISTIC_SHAPES) assert.ok(menu.includes(`  ${key}: `), `its menu lists the ${key} slider`);
    for (const [style] of REALISTIC_HAIR) assert.ok(menu.includes(`${style} (`), `its menu lists the ${style} hair`);
    for (const [style] of looks.REALISTIC_BEARDS)
      assert.ok(menu.includes(`${style} (`), `its menu lists the ${style} beard`);
    const bearded = gen.designedLook(start(), { realBeard: "goatee", colours: { beard: "#884422" } }).look;
    assert.deepEqual(
      [bearded.realBeard, bearded.colours.beard],
      ["goatee", 0x884422],
      "a design's beard and its colour are read",
    );
    assert.ok(
      !menu.includes("clothes: a list") && !/^body: /mu.test(menu),
      "its menu has no list of clothes and no choice of body",
    );
    for (const [name] of looks.REALISTIC_CLOTHES) assert.ok(menu.includes(`${name} (`), `its menu offers the ${name}`);
    const wearing = gen.designedLook(start({ realWear: { bra: { item: "bra" } } }), {
      realWear: { top: { item: "crop_top", colour: "#aa2233", fabric: "stretch" }, bottom: { item: "boots" } },
    }).look.realWear;
    assert.deepEqual(
      wearing,
      { bra: { item: "bra" }, top: { item: "crop_top", colour: 0xaa2233, fabric: "stretch" } },
      "a design's clothes are read, slot by slot, over what's worn",
    );
    for (const field of ["makeup (only for someone who wears it)", "stubble: { shape: light", "lips, nails"])
      assert.ok(menu.includes(field), `its menu offers ${field.split(/[ :(]/u)[0]}`);
    const madeUp = gen.designedLook(start({ makeup: { blush: { colour: 0xd9838b, amount: 0.4 } } }), {
      makeup: { eyeshadow: { colour: "#6a4fa0", amount: 0.7 }, lipstick: { amount: 0.6 } },
      colours: { lips: "#aa2233", nails: "#b91c3c", skin: "#9e2a24", teeth: "#ffffff" },
      stubble: { shape: "light", colour: "#553311" },
      toenails: false,
    }).look;
    assert.deepEqual(madeUp.makeup.eyeshadow, { colour: 0x6a4fa0, amount: 0.7 }, "a design's makeup is read");
    assert.deepEqual(madeUp.makeup.blush, { colour: 0xd9838b, amount: 0.4 }, "over the makeup there was");
    assert.equal(madeUp.makeup.lipstick.amount, 0.6);
    assert.deepEqual(
      [madeUp.colours.lips, madeUp.colours.nails, madeUp.colours.skin, madeUp.colours.teeth],
      [0xaa2233, 0xb91c3c, 0x9e2a24, undefined],
      "its lips, nails and a fantasy skin are this body's colours; a colour it doesn't have isn't kept",
    );
    assert.equal(madeUp.stubble.colour, 0x553311);
    assert.equal(madeUp.toenails, false);
    assert.equal(gen.lookForModel(madeUp).makeup.eyeshadow.colour, "#6a4fa0", "the model is shown colours as text");
    const base = start({ realHair: "bob", realTone: 0.3 });
    const { look: designed, design } = gen.designedLook(base, {
      body: "male",
      clothes: ["boots"],
      hair: "long",
      realShape: { gender: -1, fat: 0.5, made_up: 3 },
      realHair: "eve",
      hairTint: "#aa5522",
      height: 1.05,
    });
    assert.equal(designed.body, REALISTIC, "a design leaves the Realistic body the Realistic body");
    assert.deepEqual(designed.realShape, { gender: -1, fat: 0.5 }, "its sliders are set, and only its own");
    assert.deepEqual(
      [designed.realHair, designed.hairTint, designed.height, designed.realTone],
      ["eve", 0xaa5522, 1.05, 0.3],
    );
    assert.deepEqual(designed.clothes ?? [], base.clothes ?? [], "a list of clothes, as an old body's, isn't worn");
    assert.deepEqual(Object.keys(design).sort(), ["hairTint", "height", "realHair", "realShape"]);
    assert.deepEqual(
      gen.designedLook(base, { realShape: { waist: -0.2 } }).look.realShape,
      { gender: 1, waist: -0.2 },
      "a revision keeps the other sliders",
    );
    assert.deepEqual(gen.lookForModel(designed), {
      height: 1.05,
      realShape: { gender: -1, fat: 0.5 },
      realTone: 0.3,
      realHair: "eve",
      hairTint: "#aa5522",
    });
  }
  for (const made of [figure, male, leggy, tall]) made.dispose();
}
// ── The Look tab (look.js): a part's toon shading, rim light and outline, drawn in the preview with MToon and saved
// in a VRM as VRMC_materials_mtoon, which three-vrm (and so the Engine's VRM model) reads back as the preview draws it ──
{
  const { exportVrm } = await import("../packages/3d-avatar-maker/src/exporter.js");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { MToonMaterial, VRMLoaderPlugin } = await import("@pixiv/three-vrm");
  const { lookIsOn, lookPartOf, MTOON_RENDER_ORDER } = await import("../packages/3d-avatar-maker/src/look.js");
  // A look's Look settings are checked: only the parts there are, each setting within its range.
  const checked = checkLook({
    realLook: { skin: { on: true, toony: 5, outline: -2, shade: 0x123456, rim: "red" }, nose: { on: true } },
  });
  assert.deepEqual(Object.keys(checked.realLook), ["skin"], "only the Look's parts are kept");
  assert.equal(checked.realLook.skin.toony, 1, "a setting is kept within its range");
  assert.equal(checked.realLook.skin.outline, 0, "an outline is never less than none");
  assert.equal(checked.realLook.skin.shade, 0x123456, "a shade colour of one's own is kept");
  assert.equal(checked.realLook.skin.rim, 0xffffff, "a rim colour that isn't one is the usual");
  assert.equal(
    checkLook({ realLook: { skin: { toony: 0.5 } } }).realLook.skin.on,
    false,
    "a part is off unless it says",
  );
  assert.equal(looks.lookPreset("realistic"), undefined, "the Realistic preset turns every part off");
  assert.ok(
    looks.LOOK_PARTS.every(([part]) => looks.lookPreset("cel")[part].on),
    "a toon preset turns every part on",
  );
  assert.equal(lookIsOn(startOf("female")), false, "a new avatar has its Look off");

  // Off by default: a new avatar is drawn in its realistic materials.
  const plain = await createAvatar(startOf("female"));
  assert.ok(
    plain.meshes.every((mesh) => !(mesh.material instanceof MToonMaterial) && !mesh.userData.look),
    "with every part's Look off, nothing is drawn in toon shading",
  );
  plain.dispose();

  const lookOn = startOf("female", {
    realHair: "bob",
    realWear: { top: { item: "tank_top", colour: 0x2a6a4a } },
    realLook: {
      ...looks.lookPreset("cel"),
      skin: { ...looks.lookPreset("cel").skin, shade: 0x8a5a5a, outlineColour: 0x202040 },
      eyes: { on: false },
    },
  });
  const figure = await createAvatar(lookOn);
  const partOf = (mesh) => lookPartOf(mesh.name);
  const drawn = new Map();
  for (const mesh of figure.meshes) {
    const part = partOf(mesh);
    const on = part && lookOn.realLook[part]?.on;
    const [surface, outline] = [mesh.material].flat();
    assert.equal(surface instanceof MToonMaterial, Boolean(on), `${mesh.name}: in toon shading only with its Look on`);
    if (!on) continue;
    drawn.set(mesh.name, { surface, outline });
    assert.equal(mesh.renderOrder, MTOON_RENDER_ORDER, `${mesh.name}: drawn in the order a VRM app draws it`);
    const outlined = /^skin_|^hair$|^beard$|^cloth-(?!.*-trim$)/u.test(mesh.name) && lookOn.realLook[part].outline > 0;
    assert.equal(Boolean(outline?.isOutline), outlined, `${mesh.name}: an outline where the part may have one`);
  }
  assert.ok(drawn.has("skin_head") && drawn.has("hair") && drawn.has("cloth-tank_top"), "the parts turned on");
  assert.ok(!drawn.get("hair").outline, "the presets leave the hair's strands without an outline");
  assert.ok(!drawn.has("iris"), "a part left off keeps its realistic material");
  const close = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-4, `${what}: ${a}, ${b} drawn`);
  const sameColour = (a, b, what) => ["r", "g", "b"].forEach((c) => close(a[c], b[c], `${what} (${c})`));
  const skin = drawn.get("skin_head").surface;
  assert.ok(Math.abs(skin.shadingToonyFactor - 1) < 1e-6, "the preview draws the part's settings");
  sameColour(skin.shadeColorFactor, new Color().setHex(0x8a5a5a), "the preview draws its shade colour");
  assert.ok(Math.abs(drawn.get("skin_head").outline.outlineWidthFactor - 0.0016) < 1e-6, "and its outline, in metres");
  // (A garment in toon shading is drawn in its colour as its base colour, its points' colours left aside.)
  sameColour(drawn.get("cloth-tank_top").surface.color, new Color().setHex(0x2a6a4a), "a toon garment's colour");

  // Node has no pictures to write: the realistic materials kept for the file lose theirs too (unpainted).
  unpainted(figure);
  for (const mesh of figure.meshes)
    for (const [key, value] of Object.entries(mesh.userData.look?.plain ?? {}))
      if (value?.isTexture) mesh.userData.look.plain[key] = null;

  // A GLB is saved in the realistic materials, one for each part: no toon shading, no outline.
  const glb = readGlb((await exportGlb(figure, { look: lookOn })).bytes).json;
  assert.ok(!glb.extensionsUsed?.includes("VRMC_materials_mtoon"), "a GLB is saved without the Look");
  assert.equal(glb.materials.length, figure.meshes.length, "a GLB has one material for each part, and no outline");

  // A VRM keeps it: each toon part's material carries MToon, with the values the preview draws.
  const saved = await exportVrm(figure, { look: lookOn, terms: { author: "Tester" } });
  const json = readGlb(saved.bytes).json;
  assert.ok(json.extensionsUsed.includes("VRMC_materials_mtoon"), "a VRM with the Look on says it uses MToon");
  assert.equal(
    json.materials.filter((material) => material.extensions?.VRMC_materials_mtoon).length,
    drawn.size,
    "a VRM has an MToon material for each toon part, and no outline material of its own",
  );
  const tank = json.materials.find((material) => material.name.startsWith("cloth-tank_top-"));
  assert.ok(
    !json.meshes.some((mesh) =>
      mesh.primitives.some(
        (primitive) =>
          primitive.material === json.materials.indexOf(tank) && primitive.attributes.COLOR_0 !== undefined,
      ),
    ),
    "a toon garment is saved without its points' colours, as it's drawn",
  );
  assert.equal(tank.occlusionTexture, undefined, "and without its detail picture");
  const loader = new GLTFLoader();
  loader.register((parser) => new VRMLoaderPlugin(parser));
  const bytes = saved.bytes;
  const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
  const read = new Map();
  gltf.scene.traverse((node) => node.isMesh && read.set(node.name, node));
  for (const [name, { surface, outline }] of drawn) {
    const node = read.get(name);
    assert.ok(node, `${name}: in the VRM`);
    const [loaded, loadedOutline] = [node.material].flat();
    assert.ok(loaded instanceof MToonMaterial, `${name}: three-vrm reads it as MToon`);
    for (const key of [
      "shadingToonyFactor",
      "shadingShiftFactor",
      "giEqualizationFactor",
      "rimLightingMixFactor",
      "parametricRimFresnelPowerFactor",
      "parametricRimLiftFactor",
      "outlineWidthFactor",
      "outlineLightingMixFactor",
    ])
      close(loaded[key], surface[key], `${name}: ${key}`);
    for (const key of ["color", "shadeColorFactor", "parametricRimColorFactor", "outlineColorFactor"])
      sameColour(loaded[key], surface[key], `${name}: ${key}`);
    assert.equal(loaded.outlineWidthMode, surface.outlineWidthMode, `${name}: its outline's mode`);
    assert.equal(loaded.side, surface.side, `${name}: drawn from the same side`);
    assert.equal(Boolean(loadedOutline?.isOutline), Boolean(outline), `${name}: outlined as the preview is`);
    assert.equal(node.renderOrder, MTOON_RENDER_ORDER, `${name}: in the preview's order`);
  }
  assert.ok(!(read.get("iris").material instanceof MToonMaterial), "a part left off is read back realistic");
  figure.dispose();
}

// ── Parts that move on springs, each with a switch and an amount in the look (physics.js): the hair, the bust
// and the buttocks, on the Realistic body (realistic-physics.js) ──
{
  const { Vector3 } = await import("three");
  const { exportVrm } = await import("../packages/3d-avatar-maker/src/exporter.js");
  const { turnInWorld } = await import("../packages/3d-avatar-maker/src/figure.js");
  const { motionPose } = await import("../packages/3d-avatar-maker/src/motions.js");
  const { checkPhysics, jointAt, physicsOf } = await import("../packages/3d-avatar-maker/src/physics.js");
  const { BUST_JOINT, createSprings, HAIR_JOINT } = await import("../packages/3d-avatar-maker/src/springs.js");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { VRMLoaderPlugin } = await import("@pixiv/three-vrm");
  const mm = (metres) => (metres * 1000).toFixed(1);

  // The look's record: each part { on, amount }, only what differs from the usual (on, amount 1), held to 0…2.
  const usual = { on: true, amount: 1 };
  assert.deepEqual(
    physicsOf({}),
    { hair: usual, bust: usual, butt: usual, skirt: usual, tail: usual },
    "a look that says nothing has every part on",
  );
  assert.equal(checkLook({ realShape: { gender: 1 } }).physics, undefined, "and keeps no physics field");
  assert.equal(startOf("female").physics, undefined, "a new avatar's look has none either");
  assert.deepEqual(
    checkLook({
      physics: { hair: { on: false }, bust: { amount: 5 }, butt: { on: true, amount: 1 }, wings: { on: false } },
    }).physics,
    { hair: { on: false, amount: 1 }, bust: { on: true, amount: 2 } },
    "a part is kept where it differs, its amount held to 2, and only the parts there are",
  );
  assert.deepEqual(checkLook({ physics: { butt: { amount: -3 } } }).physics, { butt: { on: true, amount: 0 } });
  assert.equal(
    checkLook({ physics: { hair: { on: "no", amount: "lots" } } }).physics,
    undefined,
    "off takes a plain false",
  );
  assert.equal(checkLook({ physics: "all" }).physics, undefined);
  assert.equal(checkPhysics([{ on: false }]), undefined);
  assert.deepEqual(physicsOf({ physics: { bust: { on: false, amount: 0.4 } } }).bust, { on: false, amount: 0.4 });
  // The amount is the spring's settings: its pull back to rest divided by it, its weight too (so it hangs at
  // rest as it does at 1), its drag and size left alone; at 0 it is held all but still.
  assert.equal(jointAt(HAIR_JOINT, 1), HAIR_JOINT, "at 1 a spring is as made");
  const loose = jointAt(HAIR_JOINT, 2);
  assert.equal(loose.stiffness, HAIR_JOINT.stiffness / 2, "at 2 it is half as stiff");
  assert.equal(loose.gravityPower / loose.stiffness, HAIR_JOINT.gravityPower / HAIR_JOINT.stiffness);
  assert.deepEqual(
    [loose.dragForce, loose.hitRadius, loose.gravityDir],
    [HAIR_JOINT.dragForce, HAIR_JOINT.hitRadius, HAIR_JOINT.gravityDir],
  );
  assert.ok(jointAt(BUST_JOINT, 0).stiffness >= BUST_JOINT.stiffness * 20, "at 0 it is held still");
  assert.deepEqual(Object.keys(loose).sort(), Object.keys(HAIR_JOINT).sort(), "nothing a VRM's joint doesn't have");

  const PARTS = {
    // (`hangs`: metres it may rest from where it was bound, its springs run on a body standing still: the
    // hair's own weight draws it down a little; `sways`: the least it must move when shaken; `settles`: how
    // near to that rest it must be two seconds after.)
    hair: { spring: /^Hair \(/u, bone: /^hair_/u, hangs: 0.025, sways: 0.02, settles: 0.003 },
    bust: { spring: /^Bust \(/u, bone: /^breast_/u, hangs: 0.0005, sways: 0.002, settles: 0.0005 },
    butt: { spring: /^Buttock \(/u, bone: /^glute_/u, hangs: 0.0005, sways: 0.001, settles: 0.0005 },
  };
  // (A male build's flat chest has no bust: below.)
  const BUILDS = {
    female: { look: startOf("female", { realHair: "eve" }), parts: ["hair", "bust", "butt"] },
    male: { look: startOf("male", { realHair: "eve" }), parts: ["hair", "butt"] },
  };
  const build = (look, physics) => createAvatar(checkLook({ ...look, physics }), "Test", "auto");
  const springsOf = (figure, part) => figure.springs.filter((spring) => PARTS[part].spring.test(spring.name));
  /** The names of the part's bones the figure has, on its skeleton or in any mesh's. */
  const bonesOf = (figure, part) => [
    ...new Set(
      [...figure.bones.keys(), ...figure.meshes.flatMap((mesh) => mesh.skeleton.bones.map((bone) => bone.name))].filter(
        (name) => PARTS[part].bone.test(name),
      ),
    ),
  ];
  const point = new Vector3();
  /** Every `every`-th point of each of the figure's meshes, where its bones put it as it stands. */
  const drawnAt = (figure, every = 7) =>
    figure.meshes.map((mesh) => {
      const { position } = mesh.geometry.attributes;
      const out = [];
      for (let i = 0; i < position.count; i += every)
        out.push(
          mesh.applyBoneTransform(i, point.fromBufferAttribute(position, i)).clone().applyMatrix4(mesh.matrixWorld),
        );
      return out;
    });
  const furthest = (a, b) => a.reduce((most, at, i) => Math.max(most, at.distanceTo(b[i])), 0);
  const tipsOf = (springs) => springs.map((spring) => spring.bones.at(-1).getWorldPosition(new Vector3()));
  const UP = new Vector3(0, 1, 0);
  /**
   * The relaxed stand with the body moving, as sets a part swinging: for the hair the head turning slowly from
   * side to side; for the bust and the buttocks the hips bouncing and turning, the whole body with them.
   */
  const shaken = (figure, part, seconds) => {
    relaxedPose(figure, 0);
    const { hips, head } = figure.humanoid;
    if (part === "hair") {
      turnInWorld(hips, UP, 0.3 * Math.sin(seconds * 3));
      turnInWorld(head, UP, 0.3 * Math.sin(seconds * 2.5));
    } else {
      hips.position.y += 0.02 * Math.sin(seconds * 12);
      hips.position.x += 0.02 * Math.sin(seconds * 9);
      turnInWorld(hips, UP, 0.2 * Math.sin(seconds * 6));
    }
    figure.root.updateMatrixWorld(true);
  };
  /**
   * The part's springs on a body standing still, then shaken, then still again: { rests (metres its tips hang
   * from where they were bound, standing still: the hair's own weight draws it down a little), most (metres
   * they went from there as the body moved, measured on the body as it stood each frame), after (metres from
   * there two seconds after the body stops) }.
   */
  const swung = (figure, part) => {
    const springs = springsOf(figure, part);
    const own = springs.flatMap((spring) => spring.bones);
    /** How far each tip is from where its bones hold it at rest on the body as it stands, as a vector. */
    const drift = () => {
      const now = tipsOf(springs);
      const held = own.map((bone) => [bone.quaternion.clone(), bone.position.clone(), bone.scale.clone()]);
      for (const bone of own) {
        bone.quaternion.copy(figure.rest.get(bone.name));
        bone.position.copy(figure.restAt.get(bone.name));
        bone.scale.setScalar(1);
      }
      figure.root.updateMatrixWorld(true);
      const bound = tipsOf(springs);
      own.forEach((bone, i) => {
        bone.quaternion.copy(held[i][0]);
        bone.position.copy(held[i][1]);
        bone.scale.copy(held[i][2]);
      });
      figure.root.updateMatrixWorld(true);
      return now.map((at, i) => at.sub(bound[i]));
    };
    relaxedPose(figure, 0);
    const moving = createSprings(figure);
    const still = (frames) => {
      for (let f = 0; f < frames; f++) {
        relaxedPose(figure, 0);
        moving.step(1 / 60);
      }
      return drift();
    };
    const hung = still(90);
    let most = 0;
    for (let f = 1; f <= 150; f++) {
      shaken(figure, part, f / 60);
      moving.step(1 / 60);
      most = Math.max(most, furthest(drift(), hung));
    }
    const after = furthest(still(120), hung);
    restPose(figure);
    return { rests: Math.max(...hung.map((off) => off.length())), most, after };
  };
  const bare = (figure) => {
    for (const mesh of figure.meshes)
      for (const material of [mesh.material].flat())
        Object.assign(material, { map: null, normalMap: null, roughnessMap: null }); // (no pictures in Node)
    return figure;
  };
  const jointsIn = async (figure) => {
    const { json } = readGlb((await exportGlb(bare(figure), { look: {} })).bytes);
    return new Set(json.skins.flatMap((skin) => skin.joints.map((at) => json.nodes[at].name)));
  };

  for (const [body, { look, parts }] of Object.entries(BUILDS)) {
    const on = await build(look);
    assert.deepEqual(
      on.avatar.physics,
      physicsOf({}),
      `${body}: built from a look without the field, every part is on`,
    );
    const none = await build(look, Object.fromEntries(Object.keys(PARTS).map((part) => [part, { on: false }])));
    assert.equal(none.springs.length, 0, `${body}: with every part off it has no springs`);
    for (const part of Object.keys(PARTS))
      assert.deepEqual(bonesOf(none, part), [], `${body}: and no bones for its ${part}`);
    // At rest nothing has moved: every mesh's points are where they are with the parts off, as listed and as
    // their bones draw them, in the pose it was built in and in the relaxed one (the springs at rest in it).
    assert.equal(on.meshes.length, none.meshes.length);
    on.meshes.forEach((mesh, m) => {
      const [mine, plain] = [
        mesh.geometry.attributes.position.array,
        none.meshes[m].geometry.attributes.position.array,
      ];
      assert.equal(mine.length, plain.length, `${body}: its ${mesh.name} has the same points`);
      let off = 0;
      for (let i = 0; i < mine.length; i++) off = Math.max(off, Math.abs(mine[i] - plain[i]));
      assert.equal(off, 0, `${body}: its ${mesh.name}'s points are where they were`);
      const { skinWeight } = mesh.geometry.attributes;
      for (let i = 0; i < skinWeight.count; i += 3) {
        const sum = [0, 1, 2, 3].reduce((total, c) => total + skinWeight.getComponent(i, c), 0);
        assert.ok(Math.abs(sum - 1) < 1e-4, `${body}: every point of its ${mesh.name} has whole weights`);
      }
    });
    restPose(on);
    restPose(none);
    const apart = (one, other, every) =>
      Math.max(...drawnAt(one, every).map((points, m) => furthest(points, drawnAt(other, every)[m])));
    assert.ok(
      apart(on, none) < 1e-4,
      `${body}: drawn where it was with the parts off (off by ${mm(apart(on, none))} mm)`,
    );
    // The buttocks' bones hang from the bones their points were on, so with the springs at rest the body bends
    // as it did in any pose: mid-stride and seated, it is drawn where it is without them.
    {
      const still = { on: false };
      const seat = await build(look, { hair: still, bust: still });
      for (const [motion, seconds] of [
        ["walk", 0.4],
        ["sit", 2.5],
      ]) {
        for (const figure of [seat, none])
          assert.ok(motionPose(figure, motion, seconds), `the ${motion} motion poses it`);
        const off = apart(seat, none, 3);
        assert.ok(
          off < 1e-4,
          `${body}: its buttocks at rest, it bends as before in the ${motion} (off by ${(off * 1000).toFixed(2)} mm)`,
        );
      }
      restPose(none);
      seat.dispose();
    }
    const saved = await jointsIn(on);
    const savedNone = await jointsIn(none);
    for (const part of parts) {
      const label = `${body}'s ${part}`;
      const springs = springsOf(on, part);
      assert.ok(springs.length > 0, `${label}: on springs`);
      assert.ok(bonesOf(on, part).length >= springs.length * 2, `${label}: with bones of its own`);
      assert.ok(
        springs.every((spring) => spring.bones.every((bone) => saved.has(bone.name))),
        `${label}: a saved file has its bones`,
      );
      assert.ok(![...savedNone].some((name) => PARTS[part].bone.test(name)), `${label}: off, a saved file has none`);
      // Off: neither springs nor bones for it, and the other parts as they were.
      const off = await build(look, { [part]: { on: false } });
      assert.equal(springsOf(off, part).length, 0, `${label}: off, no springs`);
      assert.deepEqual(bonesOf(off, part), [], `${label}: off, no bones`);
      for (const other of parts.filter((one) => one !== part))
        assert.equal(
          springsOf(off, other).length,
          springsOf(on, other).length,
          `${label}: off, the ${other} still moves`,
        );
      off.dispose();
      // Shaken, it moves; still again, it comes back to rest. The amount says how far: more at 2, next to
      // nothing at 0, and at any amount it rests where it did.
      const moved = swung(on, part);
      assert.ok(
        moved.rests < PARTS[part].hangs,
        `${label}: on a body standing still it stays where it rests (${mm(moved.rests)} mm)`,
      );
      assert.ok(moved.most > PARTS[part].sways, `${label}: moves when the body does (${mm(moved.most)} mm)`);
      assert.ok(moved.after < PARTS[part].settles, `${label}: comes back to rest (${mm(moved.after)} mm off)`);
      const [still, more] = [
        await build(look, { [part]: { amount: 0 } }),
        await build(look, { [part]: { amount: 2 } }),
      ];
      for (const [name, figure] of [
        ["0", still],
        ["2", more],
      ]) {
        assert.equal(springsOf(figure, part).length, springs.length, `${label}: at amount ${name} it has its springs`);
        restPose(figure);
        const off0 = Math.max(...drawnAt(figure, 13).map((points, m) => furthest(points, drawnAt(none, 13)[m])));
        assert.ok(off0 < 1e-4, `${label}: at amount ${name} it rests where it did`);
      }
      const [least, most] = [swung(still, part), swung(more, part)];
      assert.ok(
        most.most > moved.most * 1.25,
        `${label}: moves further at amount 2 (${mm(most.most)} mm against ${mm(moved.most)})`,
      );
      assert.ok(
        least.most < moved.most * 0.35,
        `${label}: is held at amount 0 (${mm(least.most)} mm against ${mm(moved.most)})`,
      );
      assert.ok(
        most.after < PARTS[part].settles,
        `${label}: comes back to rest at amount 2 (${mm(most.after)} mm off)`,
      );
      still.dispose();
      more.dispose();
    }
    // No collider a spring meets holds one of its joints at rest, as built, in the T-pose or relaxed.
    for (const pose of [restPose, tPose, (one) => relaxedPose(one, 0)]) {
      pose(on);
      for (const spring of on.springs)
        for (const collider of spring.colliders) {
          if (pose !== restPose && pose !== tPose && !collider.relaxed) continue;
          for (const bone of spring.bones.slice(1)) {
            const at = bone.getWorldPosition(new Vector3());
            const start = collider.offset.clone().applyMatrix4(collider.bone.matrixWorld);
            const end = (collider.tail ?? collider.offset).clone().applyMatrix4(collider.bone.matrixWorld);
            const line = end.clone().sub(start);
            const t = line.lengthSq() ? Math.max(0, Math.min(1, at.clone().sub(start).dot(line) / line.lengthSq())) : 0;
            const gap = at.distanceTo(start.addScaledVector(line, t)) - collider.radius - spring.joint.hitRadius;
            assert.ok(gap > 0, `${body}: ${bone.name} rests clear of ${collider.bone.name}'s collider`);
          }
        }
    }
    restPose(on);
    on.dispose();
    none.dispose();
  }

  // A style that swings worn still, then swinging again: each is built as asked, whichever came first.
  {
    const long = startOf("female", { realHair: "eve" });
    for (const on of [false, true, false, true]) {
      const figure = await build(long, { hair: { on } });
      assert.equal(
        springsOf(figure, "hair").length > 0,
        on,
        `long hair ${on ? "swings" : "stays still"} as the look says`,
      );
      assert.equal(bonesOf(figure, "hair").length > 0, on);
      figure.dispose();
    }
  }

  // Each part's springs, style by style and build by build.
  {
    const real = (over = {}) => checkLook({ ...NEUTRAL_LOOK, body: REALISTIC, realShape: { gender: 1 }, ...over });
    const mesh = (of, name) => of.meshes.find((each) => each.name === name);
    // Hair: the short style has no chains, the bob short ones that barely move, the long styles long ones that
    // swing. Every strand's root stays on the head (none of its weight on a chain), and its tip is on a chain.
    const sways = {};
    for (const [style, chains, joints] of [
      ["slicked", 0, 0],
      ["bob", 5, 1],
      ["back", 3, 3],
      ["eve", 5, 4],
    ]) {
      const figure = await createAvatar(real({ realHair: style }), "Test", "auto");
      const springs = springsOf(figure, "hair");
      if (!chains) {
        assert.equal(springs.length, 0, `realistic ${style}: too short to swing, no chains`);
        assert.deepEqual(bonesOf(figure, "hair"), []);
        figure.dispose();
        continue;
      }
      assert.ok(
        springs.length >= chains && springs.length <= 8,
        `realistic ${style}: a few chains round the head (${springs.length})`,
      );
      assert.ok(
        springs.every((spring) => spring.bones[0].parent.name === "Head"),
        `realistic ${style}: each hanging from the head`,
      );
      const longest = Math.max(...springs.map((spring) => spring.bones.length - 1));
      assert.ok(joints > 1 ? longest >= joints : longest === 1, `realistic ${style}: chains of ${longest} bones`);
      const hair = mesh(figure, "hair");
      const isChain = hair.skeleton.bones.map((bone) => PARTS.hair.bone.test(bone.name));
      const { skinIndex, skinWeight, uv } = hair.geometry.attributes;
      const onChains = (v) =>
        [0, 1, 2, 3].reduce(
          (sum, c) => sum + (isChain[skinIndex.getComponent(v, c)] ? skinWeight.getComponent(v, c) : 0),
          0,
        );
      let [strands, loose, swinging] = [0, 0, 0];
      for (let start = 0; start < uv.count;) {
        let [end, root, tip] = [start, start, start];
        while (end < uv.count && Math.abs(uv.getX(end) - uv.getX(start)) < 1e-4) {
          if (uv.getY(end) > uv.getY(root)) root = end;
          if (uv.getY(end) < uv.getY(tip)) tip = end;
          end++;
        }
        strands++;
        if (onChains(root) > 0) loose++;
        if (onChains(tip) > 0.9) swinging++;
        start = end;
      }
      assert.equal(loose, 0, `realistic ${style}: every strand's root stays on the head (${strands} strands)`);
      assert.ok(
        swinging > strands * (joints > 1 ? 0.7 : 0.2),
        `realistic ${style}: strands' tips swing (${swinging} of ${strands})`,
      );
      // (Its hair springs meet the head, the shoulders and the upper body.)
      const met = new Set(springs.flatMap((spring) => spring.colliders.map((collider) => collider.bone.name)));
      for (const bone of ["Head", "clavicle_l", "clavicle_r", "spine_03"])
        assert.ok(met.has(bone), `realistic ${style}: its hair meets ${bone}'s collider`);
      sways[style] = swung(figure, "hair").most;
      // What depends on the style alone is worked out once: a second avatar's hair has the very same weights.
      const again = await createAvatar(real({ realHair: style, realShape: { gender: -1, fat: 0.5 } }), "Test", "auto");
      assert.equal(
        mesh(again, "hair").geometry.attributes.skinWeight,
        skinWeight,
        `realistic ${style}: its chains' weights are kept`,
      );
      assert.equal(springsOf(again, "hair").length, springs.length);
      again.dispose();
      figure.dispose();
    }
    assert.ok(sways.bob < 0.02, `the bob barely moves (${mm(sways.bob)} mm)`);
    assert.ok(
      sways.back > sways.bob * 3 && sways.eve > sways.bob * 3,
      `the long styles swing (${mm(sways.back)} and ${mm(sways.eve)} mm)`,
    );
    // The hair is carried by the scalp under each strand's root, so a long style goes with a head the sliders
    // move: its top stays on the scalp and its ends come down as far as the head does.
    {
      const boxOf = (of, name) => new Box3().setFromBufferAttribute(mesh(of, name).geometry.attributes.position);
      const [base, moved] = [
        await createAvatar(real({ realHair: "eve" }), "Test", "auto"),
        await createAvatar(
          real({ realHair: "eve", realShape: { gender: -1, proportions: -1, features_african: 1 } }),
          "Test",
          "auto",
        ),
      ];
      const gap = boxOf(moved, "hair").max.y - boxOf(moved, "skin_head").max.y;
      assert.ok(gap > -0.002 && gap < 0.02, `realistic: long hair sits on a moved head (${mm(gap)} mm over it)`);
      const [headDown, endsDown] = [
        boxOf(base, "skin_head").max.y - boxOf(moved, "skin_head").max.y,
        boxOf(base, "hair").min.y - boxOf(moved, "hair").min.y,
      ];
      assert.ok(
        headDown > 0.03 && Math.abs(endsDown - headDown) < 0.015,
        `and its ends go with it (${mm(endsDown)} of ${mm(headDown)} mm)`,
      );
      base.dispose();
      moved.dispose();
    }
    // A bust: a female build has one with the breasts slider at 0, a male build's flat chest none, nor a
    // muscular one's (its chest stands out, but not by the keys that make a bust); the slider gives any build one.
    for (const [shape, has] of [
      [{ gender: 1 }, true],
      [{ gender: 1, old: 1 }, true],
      [{}, false],
      [{ gender: -1 }, false],
      [{ gender: -1, muscular: 1 }, false],
      [{ gender: -1, fat: 1 }, false],
      [{ gender: 1, thin: 1 }, false],
      [{ gender: -1, breasts: 0.5 }, true],
      [{ gender: 1, breasts: 1 }, true],
    ]) {
      const figure = await createAvatar(real({ realHair: "none", realShape: shape }), "Test", "auto");
      const springs = springsOf(figure, "bust");
      assert.equal(springs.length, has ? 2 : 0, `realistic ${JSON.stringify(shape)}: ${has ? "a" : "no"} bust`);
      assert.equal(bonesOf(figure, "bust").length, has ? 4 : 0);
      assert.equal(springsOf(figure, "butt").length, 2, `realistic ${JSON.stringify(shape)}: buttocks on springs`);
      for (const spring of springs) {
        assert.equal(spring.bones[0].parent.name, "spine_02", `${spring.name} is under the middle chest`);
        assert.ok(
          spring.joint.hitRadius > 0.02 && spring.joint.hitRadius < 0.09,
          `${spring.name}'s ball fits the breast`,
        );
        const met = new Set(spring.colliders.map((collider) => collider.bone.name));
        for (const bone of ["upperarm", "lowerarm", "hand"].flatMap((name) => [`${name}_l`, `${name}_r`]))
          assert.ok(met.has(bone), `realistic: ${spring.name} meets ${bone}'s collider`);
      }
      // (Each buttock hangs from the hips, which share its weight with its thigh.)
      for (const spring of springsOf(figure, "butt"))
        assert.equal(spring.bones[0].parent.name, "pelvis", `${spring.name} hangs from the hips`);
      if (has) {
        // The breasts' points are on their bones, and nothing at the body's middle is: the two never pull one point.
        const torso = mesh(figure, "skin_torso");
        const isBust = torso.skeleton.bones.map((bone) => PARTS.bust.bone.test(bone.name));
        const { position, skinIndex, skinWeight } = torso.geometry.attributes;
        let [full, atMiddle] = [0, 0];
        for (let v = 0; v < position.count; v++) {
          const on = [0, 1, 2, 3].reduce(
            (sum, c) => sum + (isBust[skinIndex.getComponent(v, c)] ? skinWeight.getComponent(v, c) : 0),
            0,
          );
          if (on > 0.5) full++;
          if (on > 0 && Math.abs(position.getX(v)) < 0.001) atMiddle++;
        }
        assert.ok(
          full > 300 && atMiddle === 0,
          `realistic: its breasts are on their bones (${full} points), the middle on neither`,
        );
      }
      figure.dispose();
    }
    // A saved VRM of a Realistic figure with long hair carries its springs: the hair's chains with their
    // colliders, the bust with the arms', the buttocks; three-vrm swings every segment and holds them at rest.
    const look = real({ realHair: "eve" });
    const figure = bare(await createAvatar(look, "Test", "auto"));
    const saved = await exportVrm(figure, { look, name: "Long hair", terms: { author: "Tester" } });
    const { json } = readGlb(saved.bytes);
    const block = json.extensions.VRMC_springBone;
    assert.ok(
      block && json.extensionsUsed.includes("VRMC_springBone"),
      "realistic: a VRM with long hair has spring bones",
    );
    const realHair = (await import("../packages/3d-avatar-maker/src/realistic-physics.js")).SOFT.hair.joint;
    const hairSprings = block.springs.filter((spring) => spring.name.startsWith("Hair ("));
    assert.ok(hairSprings.length >= 3 && hairSprings.some((spring) => spring.joints.length >= 5), "its hair's chains");
    for (const spring of hairSprings) {
      assert.ok(spring.joints.every((joint) => /^hair_/u.test(json.nodes[joint.node].name)));
      // (This body's hair has a spring of its own, stiffer than the others': it lies on the body.)
      assert.equal(spring.joints[0].stiffness, realHair.stiffness);
      const met = spring.colliderGroups.flatMap((group) => block.colliderGroups[group].colliders);
      const bones = met.map((at) => json.nodes[block.colliders[at].node].name);
      assert.ok(
        bones.includes("Head") && bones.includes("spine_03"),
        `${spring.name} meets the head and upper body in the VRM`,
      );
    }
    for (const name of ["Bust (left)", "Bust (right)", "Buttock (left)", "Buttock (right)"])
      assert.ok(
        block.springs.some((spring) => spring.name === name),
        `realistic: its VRM has ${name}`,
      );
    // Horns, tusks and a tail (realistic-parts.js): worn as the look says, carried by the head as it's made larger,
    // and a tail on a chain of its own that meets the legs, in the preview and a saved VRM; with its Movement off,
    // no chain.
    {
      assert.deepEqual(
        [
          checkLook({ realHorns: "ram", realTusks: "small", realTail: true }),
          checkLook({ realHorns: "antlers", realTusks: "none", realTail: "yes" }),
        ].map(({ realHorns, realTusks, realTail }) => [realHorns, realTusks, realTail]),
        [
          ["ram", "small", true],
          [undefined, undefined, undefined],
        ],
        "realistic: horns, tusks and a tail are kept only as there are",
      );
      const horned = real({ realHorns: "ram", realTusks: "small", realTail: true });
      const worn = bare(await createAvatar(horned, "Test", "auto"));
      const part = (of, name) => of.meshes.find((each) => each.name === name);
      for (const name of ["horns-ram", "tusks-small", "tail"])
        assert.ok(part(worn, name), `realistic: wears its ${name}`);
      // (The tusks go down with the lower lip as the mouth opens, both alike.)
      const tusks = part(worn, "tusks-small");
      const open = tusks.geometry.morphAttributes.position[tusks.morphTargetDictionary.aa];
      const drops = Array.from({ length: open.count }, (_, p) => open.getY(p));
      assert.ok(
        Math.max(...drops) < -0.002 && Math.max(...drops) - Math.min(...drops) < 1e-6,
        `realistic: the tusks drop with the lower lip as the mouth opens (${(Math.min(...drops) * 1000).toFixed(1)} mm)`,
      );
      const width = (of) => new Box3().setFromObject(part(of, "horns-ram")).getSize(new Vector3()).x;
      const grown = bare(await createAvatar({ ...horned, realShape: { gender: 1, head_size: 1 } }, "Test", "auto"));
      assert.ok(
        Math.abs(width(grown) / width(worn) - 1.2) < 0.03,
        `realistic: the horns grow with the head (${(width(grown) / width(worn)).toFixed(2)} times as wide)`,
      );
      const tail = worn.springs.find((spring) => spring.name === "Tail");
      assert.ok(tail && tail.bones.length >= 8, "realistic: the tail swings on a chain along it");
      assert.ok(tail.colliders.length >= 2, "and meets the legs");
      const tailed = readGlb(
        (await exportVrm(worn, { look: horned, name: "Tail", terms: { author: "Tester" } })).bytes,
      ).json;
      const saved = tailed.extensions.VRMC_springBone.springs.find((spring) => spring.name === "Tail");
      assert.ok(
        saved?.joints.length === tail.bones.length && saved.colliderGroups.length,
        "realistic: a saved VRM swings the tail and keeps it out of the legs",
      );
      const still = bare(await createAvatar({ ...horned, physics: { tail: { on: false } } }, "Test", "auto"));
      assert.ok(
        part(still, "tail") && !still.springs.some((spring) => spring.name === "Tail"),
        "with its Movement off, no chain",
      );
      for (const made of [worn, grown, still]) made.dispose();
    }
    // Outerwear's hood up leaves the hair out, as a pack's hood does (realistic.js); down, the hair is there.
    {
      const hooded = (hood) => real({ realHair: "eve", realWear: { outer: { item: "hoodie", options: { hood } } } });
      const up = bare(await createAvatar(hooded("up"), "Test", "auto"));
      const down = bare(await createAvatar(hooded("down"), "Test", "auto"));
      assert.ok(mesh(up, "cloth-hoodie") && !mesh(up, "hair"), "realistic: no hair under a hoodie's hood up");
      assert.ok(mesh(down, "hair"), "realistic: the hair over a hoodie's hood down");
      for (const made of [up, down]) made.dispose();
    }
    // Accessories from a pack (packs.js, realistic-accessories.js): its index read as untrusted data, its pieces
    // worn on the head as the sliders shape it, a hood leaving the hair out, a mask opening with the mouth, and a
    // CC BY piece's credit in every saved file.
    {
      const { ACCESSORIES, accessoryCredits, loadPacks, readPack } =
        await import("../packages/3d-avatar-maker/src/packs.js");
      const installed = { id: PACK_ID, version: "test", status: "active", manifest: await packManifest() };
      const index = JSON.parse(await readFile(join(packagesRoot, PACK_ID, "avatar-pack.json"), "utf8"));
      const ids = Object.keys(index.pieces);
      assert.equal(readPack(installed, index).length, ids.length, "realistic: every piece of the pack is read");
      assert.equal(readPack(installed, { ...index, body: 1 }).length, 0, "and none of a pack for another body");
      assert.equal(readPack({ ...installed, id: "someone-else" }, index).length, 0, "or another package's");
      const one = (entry) =>
        readPack(installed, { ...index, pieces: { [ids[0]]: { ...index.pieces[ids[0]], ...entry } } });
      for (const [bad, why] of [
        [{ licence: "CC-BY-4.0", credit: null }, "a CC BY piece without its credit"],
        [{ slot: "wings" }, "a slot the maker hasn't"],
        [{ bundle: "elsewhere/x.pack.png" }, "a bundle the pack doesn't declare"],
        [{ hides: ["body"] }, "hiding what it can't"],
      ])
        assert.equal(one(bad).length, 0, `realistic: a piece with ${why} is left out`);
      await loadPacks();
      assert.equal(ACCESSORIES.size, ids.length, "realistic: the installed pack's pieces are offered");
      assert.deepEqual(
        checkLook({ realAccessories: { ears: "not_installed", wings: "bat_wings", face: "Bad Id" } }).realAccessories,
        { ears: [{ id: "not_installed" }] },
        "realistic: a piece whose pack isn't installed is kept, in a slot there is",
      );
      const worn = real({
        realHair: "eve",
        realAccessories: { ears: "elvs_double_hoops", face: "gredal_gas_mask", mouth: "elvs_covid_mask" },
      });
      const figure = bare(await createAvatar(worn, "Test", "auto"));
      for (const [{ id }] of Object.values(worn.realAccessories))
        assert.ok(mesh(figure, `acc-${id}`), `realistic: wears ${id}`);
      assert.ok(!mesh(figure, "hair"), "realistic: no hair under the gas mask's hood");
      const masked = mesh(figure, "acc-elvs_covid_mask");
      const open = masked.geometry.morphAttributes.position[masked.morphTargetDictionary.aa];
      assert.ok(
        Array.from({ length: open.count }, (_, p) => open.getY(p)).some((y) => y < -0.002),
        "realistic: a face mask opens with the mouth",
      );
      // (A pair of earrings moves apart as the ears do.)
      const apart = (of) => {
        const box = new Box3().setFromObject(mesh(of, "acc-elvs_double_hoops"));
        return box.max.x - box.min.x;
      };
      const wide = bare(
        await createAvatar({ ...worn, realShape: { gender: 1, head_width: 1, ears_out: 1 } }, "Test", "auto"),
      );
      assert.ok(apart(wide) > apart(figure) + 0.004, "realistic: earrings move apart as the head and ears widen");
      const credits = accessoryCredits(worn);
      assert.ok(
        credits.length === 3 && credits.every((credit) => credit.includes("Realistic body")),
        "three CC BY credits",
      );
      const { json } = readGlb(
        (await exportVrm(figure, { look: worn, name: "Masks", terms: { author: "Tester" } })).bytes,
      );
      const meta = json.extensions.VRMC_vrm.meta;
      assert.ok(
        credits.every((credit) => meta.thirdPartyLicenses.includes(credit)) && meta.creditNotation === "required",
        "realistic: a saved VRM carries their credits and asks for them",
      );
      for (const made of [figure, wide]) made.dispose();
      // Jewellery on the limbs turns with them, and a lip stud moves with the lips (rootFaceMoves).
      const decked = real({
        realAccessories: { wrists: "elvs_bracelet_pearls_l1", ankles: "elvs_braided_anklet1", lips: "pierce_labret" },
      });
      const jewelled = bare(await createAvatar(decked, "Test", "auto"));
      const boneOf = (name) => {
        const each = mesh(jewelled, name);
        return each.skeleton.bones[each.geometry.attributes.skinIndex.getComponent(0, 0)].name;
      };
      assert.deepEqual(
        [boneOf("acc-elvs_bracelet_pearls_l1"), boneOf("acc-elvs_braided_anklet1"), boneOf("acc-pierce_labret")],
        ["lowerarm_l", "calf_l", "Head"],
        "realistic: a bracelet turns with the forearm, an anklet with the leg, a lip stud with the head",
      );
      const stud = mesh(jewelled, "acc-pierce_labret");
      const drop = stud.geometry.morphAttributes.position[stud.morphTargetDictionary.aa].getY(0);
      assert.ok(
        drop < -0.002,
        `realistic: and the stud goes down with the lip as the mouth opens (${(drop * 1000).toFixed(1)} mm)`,
      );
      jewelled.dispose();
      // Several piercings in one place, and a piece made for one side worn on the other or on both (mirrorPiece).
      assert.deepEqual(
        checkLook({
          realAccessories: {
            lips: ["pierce_labret", { id: "pierce_lip_ring", side: "both" }, "pierce_labret"],
            face: ["spamrakuen_sagerfrogs_glasses_01", "spamrakuen_sagerfrogs_glasses_02"],
            nose: [{ id: "pierce_nostril_stud", side: "up" }],
          },
        }).realAccessories,
        {
          lips: [{ id: "pierce_labret" }, { id: "pierce_lip_ring", side: "both" }],
          face: [{ id: "spamrakuen_sagerfrogs_glasses_02" }],
          nose: [{ id: "pierce_nostril_stud" }],
        },
        "realistic: several piercings in a place, once each; one in any other; a side there is",
      );
      assert.equal(ACCESSORIES.get("pierce_eyebrow_bar").sided, "left", "realistic: a one-sided piece says its side");
      const sided = (side) =>
        createAvatar(
          real({
            realAccessories: {
              eyebrow: [{ id: "pierce_eyebrow_bar", side }],
              lips: ["pierce_labret", "pierce_medusa"],
            },
          }),
          "Test",
          "auto",
        ).then(bare);
      const middleX = (of, name) => new Box3().setFromObject(mesh(of, name)).getCenter(new Vector3()).x;
      const [left, right, both] = await Promise.all(["left", "right", "both"].map(sided));
      assert.ok(middleX(left, "acc-pierce_eyebrow_bar") > 0.02, "realistic: the eyebrow bar on the left");
      assert.ok(
        middleX(right, "acc-pierce_eyebrow_bar-other") < -0.02 && !mesh(right, "acc-pierce_eyebrow_bar"),
        "realistic: on the right, mirrored",
      );
      assert.ok(
        mesh(both, "acc-pierce_eyebrow_bar") && mesh(both, "acc-pierce_eyebrow_bar-other"),
        "realistic: and on both",
      );
      assert.ok(
        mesh(left, "acc-pierce_labret") && mesh(left, "acc-pierce_medusa"),
        "realistic: two lip piercings at once",
      );
      for (const made of [left, right, both]) made.dispose();
      // Something held: the hand closes round it, and it's put in the fist (figure.js gripHands, holdInFist); a tail from
      // the pack swings on a chain of its own.
      const holding = bare(
        await createAvatar(
          real({ realAccessories: { hand_right: "joepal_crude_sword", tail: "elvs_cat_tail_as_clothes_1" } }),
          "Test",
          "auto",
        ),
      );
      const empty = bare(await createAvatar(real(), "Test", "auto"));
      const bent = (of) =>
        of.humanoid.rightIndexProximal.quaternion.angleTo(
          of.rest.get("index_01_r") ?? of.humanoid.rightIndexProximal.quaternion,
        );
      const curled = holding.humanoid.rightIndexProximal.quaternion.angleTo(
        empty.humanoid.rightIndexProximal.quaternion,
      );
      assert.ok(
        curled > 0.8 && bent(holding) < 1e-6,
        `realistic: the hand closes on what it holds (${curled.toFixed(2)} rad), and rests so`,
      );
      assert.ok(
        empty.humanoid.leftIndexProximal.quaternion.angleTo(holding.humanoid.leftIndexProximal.quaternion) < 1e-3,
        "realistic: and the other hand stays open",
      );
      const sword = mesh(holding, "acc-joepal_crude_sword");
      const middle = new Box3().setFromObject(sword).getCenter(new Vector3());
      const fist = ["Index", "Little"]
        .flatMap((finger) =>
          ["Proximal", "Intermediate", "Distal"].map((joint) => holding.humanoid[`right${finger}${joint}`]),
        )
        .reduce((sum, bone) => sum.add(bone.getWorldPosition(new Vector3())), new Vector3())
        .divideScalar(6);
      assert.ok(
        sword.skeleton.bones.some((bone) => bone.name === "hand_r"),
        "realistic: the sword is bound to the right hand",
      );
      assert.ok(middle.distanceTo(fist) < 0.6, "realistic: and is near the fist");
      const tailSpring = holding.springs.find((spring) => spring.name === "Tail (accessory)");
      assert.ok(tailSpring && tailSpring.bones.length >= 8, "realistic: the pack's tail swings on a chain");
      for (const made of [holding, empty]) made.dispose();
      // A hat keeps its own size and the hair goes under it: every point of the hair lies inside the hat's inside
      // wherever the hat is, and the hair still falls below it.
      const { pressHair } = await import("../packages/3d-avatar-maker/src/realistic-accessories.js");
      const hatted = real({ realHair: "eve", realAccessories: { head: "elvs_slouchy_beanie1" } });
      const under = bare(await createAvatar(hatted, "Test", "auto"));
      assert.equal(under.ceilings.length, 1, "realistic: a hat's inside is mapped");
      const hair = mesh(under, "hair").geometry.attributes.position.array;
      const { strandOrder } = await import("../packages/3d-avatar-maker/src/drape.js");
      const again = hair.slice();
      pressHair(again, strandOrder(mesh(under, "hair").geometry), under.ceilings);
      const moved = again.reduce((most, value, i) => Math.max(most, Math.abs(value - hair[i])), 0);
      assert.ok(
        moved < 0.001,
        `realistic: the hair lies under the hat (pressing again moves it ${(moved * 1000).toFixed(2)} mm)`,
      );
      const bare_ = bare(await createAvatar(real({ realHair: "eve" }), "Test", "auto"));
      const lowest = (of) => new Box3().setFromObject(mesh(of, "hair")).min.y;
      assert.ok(Math.abs(lowest(under) - lowest(bare_)) < 0.03, "realistic: and still falls as long below it");
      const hat = new Box3().setFromObject(mesh(under, "acc-elvs_slouchy_beanie1")).getSize(new Vector3());
      const own = new Box3()
        .setFromObject(
          mesh(
            bare(
              await createAvatar(
                real({ realHair: "none", realAccessories: { head: "elvs_slouchy_beanie1" } }),
                "Test",
                "auto",
              ),
            ),
            "acc-elvs_slouchy_beanie1",
          ),
        )
        .getSize(new Vector3());
      assert.ok(hat.distanceTo(own) < 1e-4, "realistic: the hat is the same size over hair as on a bare head");
      for (const made of [under, bare_]) made.dispose();
    }
    assert.deepEqual(lookInGlb(saved.bytes).look, look, "and its look");
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));
    const bytes = saved.bytes;
    const gltf = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), "");
    const vrm = gltf.userData.vrm;
    const joints = [...(vrm.springBoneManager?.joints ?? [])];
    assert.equal(
      joints.length,
      figure.springs.reduce((total, spring) => total + spring.bones.length - 1, 0),
      "realistic: every segment of its springs swings in three-vrm",
    );
    vrm.scene.updateMatrixWorld(true);
    const ends = figure.springs.map((spring) => gltf.scene.getObjectByName(spring.bones.at(-1).name));
    const start = ends.map((end) => end.getWorldPosition(new Vector3()));
    for (let i = 0; i < 120; i++) vrm.update(1 / 60);
    figure.springs.forEach((spring, i) => {
      const off = ends[i].getWorldPosition(new Vector3()).distanceTo(start[i]);
      assert.ok(
        off < (spring.name.startsWith("Hair") ? 0.03 : 0.0005),
        `realistic: three-vrm holds ${spring.name} at rest (${mm(off)} mm)`,
      );
    });
    // With the amount changed the VRM's joints carry it; with every part off it has no spring bones at all.
    const softLook = real({
      realHair: "eve",
      physics: { hair: { amount: 2 }, bust: { on: false }, butt: { on: false } },
    });
    const soft = bare(await createAvatar(softLook, "Test", "auto"));
    const softBlock = readGlb((await exportVrm(soft, { look: softLook, terms: { author: "Tester" } })).bytes).json
      .extensions.VRMC_springBone;
    assert.ok(
      softBlock.springs.every((spring) => spring.name.startsWith("Hair (")),
      "only the hair's, with the others off",
    );
    assert.equal(softBlock.springs[0].joints[0].stiffness, realHair.stiffness / 2, "at the look's amount");
    const noneLook = real({
      realHair: "eve",
      physics: { hair: { on: false }, bust: { on: false }, butt: { on: false } },
    });
    const none = bare(await createAvatar(noneLook, "Test", "auto"));
    const noneFile = readGlb((await exportVrm(none, { look: noneLook, terms: { author: "Tester" } })).bytes).json;
    assert.equal(
      noneFile.extensions.VRMC_springBone,
      undefined,
      "realistic: with every part off, a VRM has no spring bones",
    );
    assert.deepEqual(
      lookInGlb((await exportGlb(none, { look: noneLook })).bytes).look,
      noneLook,
      "and the look keeps its switches",
    );
    for (const made of [figure, soft, none]) made.dispose();
  }
}
console.log("3d-avatar-maker.regression: ok");
