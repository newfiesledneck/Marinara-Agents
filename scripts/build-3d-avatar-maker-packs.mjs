#!/usr/bin/env node
// Builds 3D Avatar Maker's accessory pack, packages/3d-avatar-maker-wardrobe-accessories: an asset-only package of
// community accessories the maker's Outfit tab offers beside its own clothes, fitted to its Realistic body.
//
//   node scripts/build-3d-avatar-maker-packs.mjs
//
// It packs each fitted piece (packages/3d-avatar-maker/assets/models/accessories/realistic-acc-<id>.glb, written by
// assets/scripts/make_accessories.py) into a bundle for its slot (realistic/<slot>.pack.png, the maker's own packed
// format, its pictures inside), writes the pack's index avatar-pack.json from each piece's label, author, licence and
// credit (assets/accessories.json), stamps the manifest, the inert agent stub and the English locale, writes a
// reproducible artifact zip, and updates the catalog family. A pack has no client and no server. ffmpeg must be on
// PATH, or set FFMPEG. What the maker accepts from a pack: packages/3d-avatar-maker/src/packs.js.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ACCESSORY_SLOTS } from "../packages/3d-avatar-maker/src/looks.js";
import { BODY } from "../packages/3d-avatar-maker/src/packs.js";
import { MESH_KINDS, writePacked } from "./3d-avatar-maker-packed.mjs";
import { packPart, readGltf, skinnedPrimitives } from "./build-3d-avatar-maker-kit.mjs";
import { catalogArtworkUrl } from "./catalog-artwork.mjs";
import { readCatalogFamily, writeCatalogFamily } from "./catalog-lanes.mjs";
import { withPackageActivationGuidance } from "./catalog-package-guidance.mjs";
import { createDeterministicZip, zipSizeCheck } from "./deterministic-zip.mjs";
import { writeEnglishPackageLocale } from "./package-locales.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const makerRoot = join(repoRoot, "packages/3d-avatar-maker");
const artifactsDir = join(repoRoot, "artifacts");
const MODELS = join(makerRoot, "assets/models/accessories");
const FFMPEG = process.env.FFMPEG || "ffmpeg";

const ID = "3d-avatar-maker-wardrobe-accessories";
// The pack's version: +0.0.01 for every committed rebuild, with a CHANGELOG.md entry, as the maker's.
const VERSION = "0.3.04";
const NAME = "Accessories";
// The first maker that reads this pack's format (src/packs.js format 2).
const MAKER_VERSION = "0.1.75";
// The maker's own Capability API, Engine provenance and range: a pack is only of use beside it.
const ENGINE_MIN = "2.4.6";
const MAX_ENGINE_EXCLUSIVE = "4.0.0";
const boundary = JSON.parse(await readFile(join(makerRoot, "engine-boundary.json"), "utf8"));
const LICENCES = new Set(["CC0-1.0", "CC-BY-3.0", "CC-BY-4.0"]);
// A picture's longest side at most, in pixels; and its quality as a .webp.
const PICTURE_MOST = 1024;
const PICTURE_QUALITY = 85;
// How a part named "metal" in its source is drawn (the source files' materials say neither).
const METAL = { metal: 0.85, rough: 0.3 };

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const packageRoot = join(repoRoot, "packages", ID);
const { pieces: specs } = JSON.parse(await readFile(join(makerRoot, "assets/accessories.json"), "utf8"));
const slots = ACCESSORY_SLOTS.map(([slot]) => slot);

/** A glTF image's bytes as a .webp, at most PICTURE_MOST across. */
function webpOf(bytes, mime) {
  const folder = mkdtempSync(join(tmpdir(), "avatar-pack-"));
  try {
    const source = join(folder, mime === "image/png" ? "in.png" : "in.jpg");
    writeFileSync(source, bytes);
    const out = join(folder, "out.webp");
    execFileSync(FFMPEG, [
      ...["-v", "error", "-y", "-i", source],
      ...["-vf", `scale='min(${PICTURE_MOST},iw)':-2`, "-quality", String(PICTURE_QUALITY), out],
    ]);
    return readFileSync(out);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

// ── The pieces, by slot ──
const files = (await readdir(MODELS)).filter((name) => /^realistic-acc-[a-z0-9_]+\.glb$/u.test(name)).sort();
const bySlot = new Map();
for (const file of files) {
  const id = file.slice("realistic-acc-".length, -".glb".length);
  const spec = specs[id];
  if (!spec) throw new Error(`${file}: no piece "${id}" in packages/3d-avatar-maker/assets/accessories.json`);
  const gltf = readGltf(join(MODELS, file));
  const primitives = skinnedPrimitives(gltf);
  const extras = primitives[0]?.extras ?? {};
  if (extras.id !== id || !slots.includes(extras.slot) || !["rigid", "hug"].includes(extras.kind))
    throw new Error(`${file}: its extras say id ${extras.id}, slot ${extras.slot}, kind ${extras.kind}`);
  if (!Array.isArray(extras.roots) || !extras.roots.length) throw new Error(`${file}: it has no roots`);
  if (!bySlot.has(extras.slot)) bySlot.set(extras.slot, []);
  bySlot.get(extras.slot).push({ id, spec, gltf, primitives, extras });
}

// ── The bundles: realistic/<slot>.pack.png, every picture named for the pack and piece (the maker caches them by name) ──
await rm(join(packageRoot, "wardrobe"), { recursive: true, force: true });
await rm(join(packageRoot, "hair"), { recursive: true, force: true });
await rm(join(packageRoot, "realistic"), { recursive: true, force: true });
await mkdir(join(packageRoot, "realistic"), { recursive: true });
const pieces = {};
const bundlePaths = [];
for (const slot of slots) {
  const found = bySlot.get(slot);
  if (!found?.length) continue;
  const bundle = `realistic/${slot}.pack.png`;
  const all = found.flatMap(({ primitives }) => primitives);
  const pictures = new Map(); // a picture's name → its .webp bytes
  const nameOf = new Map(); // a primitive → its picture's name
  for (const { id, gltf, primitives } of found)
    primitives.forEach((primitive, at) => {
      if (!primitive.texture) return;
      const name = `${ID}-${id}-${at}`;
      const image = gltf.json.images[Number(primitive.texture.slice("image:".length))];
      pictures.set(name, webpOf(gltf.imageOf(primitive.texture), image?.mimeType));
      nameOf.set(primitive, name);
    });
  const packed = packPart(all, { texture: (primitive) => nameOf.get(primitive) ?? null });
  // (Each mesh says its piece, how it's carried and where its roots are, and its material: src/realistic-accessories.js.)
  let at = 0;
  for (const { id, primitives, extras } of found)
    for (const primitive of primitives) {
      const mesh = packed.meshes[at++];
      const material = primitive.material ?? {};
      const pbr = material.pbrMetallicRoughness ?? {};
      const [r, g, b, a] = pbr.baseColorFactor ?? [1, 1, 1, 1];
      const srgb = (c) => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
      const metal = material.extras?.part === "metal";
      Object.assign(mesh, {
        piece: id,
        kind: extras.kind,
        roots: extras.roots,
        // (A tail's middle line, for the maker's swinging chain; a held thing's grip line.)
        ...(Array.isArray(extras.centreline) ? { centreline: extras.centreline } : {}),
        ...(Array.isArray(extras.grip) ? { grip: extras.grip } : {}),
        colour: (srgb(r) << 16) | (srgb(g) << 8) | srgb(b),
        rough: metal ? METAL.rough : (pbr.roughnessFactor ?? 0.6),
        metal: metal ? METAL.metal : (pbr.metallicFactor ?? 0),
        ...(material.alphaMode === "MASK" ? { alpha: "mask" } : {}),
        ...(material.alphaMode === "BLEND" ? { alpha: "blend", opacity: a } : {}),
      });
    }
  writePacked(
    join(packageRoot, bundle),
    {
      source: `Accessories: MakeHuman community (CC0 and CC BY, as each piece says), fitted in Blender to 3D Avatar Maker's Realistic body by ThatOneCan (packages/3d-avatar-maker/assets/scripts/make_accessories.py)`,
      ...packed,
      pictures: [...pictures].map(([name, bytes]) => ({ name, webp: bytes.toString("base64") })),
    },
    MESH_KINDS,
  );
  bundlePaths.push(bundle);
  for (const { id, spec, extras } of found) {
    // (A piece made for one side, every root on it, says which: the maker can wear it on the other, or both.)
    const SIDED = 0.005;
    const sided = extras.roots.every(([x]) => x > SIDED)
      ? "left"
      : extras.roots.every(([x]) => x < -SIDED)
        ? "right"
        : null;
    const licence = spec.licence;
    if (!LICENCES.has(licence) || (licence !== "CC0-1.0") !== Boolean(spec.credit))
      throw new Error(`${id}: licence ${licence} with credit ${spec.credit} (CC BY needs a credit, CC0 none)`);
    if (!spec.label || spec.label.length > 60 || !spec.author || spec.author.length > 80)
      throw new Error(`${id}: a label of at most 60 characters and an author of at most 80`);
    pieces[id] = {
      label: spec.label,
      slot,
      licence,
      author: spec.author,
      source: spec.source,
      credit: spec.credit,
      bundle,
      ...(spec.hides?.length ? { hides: spec.hides } : {}),
      ...(sided ? { sided } : {}),
    };
  }
}

// ── avatar-pack.json: what the maker reads first (src/packs.js readPack) ──
const index = { format: 2, for: "3d-avatar-maker", body: BODY, maker: MAKER_VERSION, name: NAME, pieces };
const indexBuffer = Buffer.from(`${JSON.stringify(index, null, 1)}\n`);
await writeFile(join(packageRoot, "avatar-pack.json"), indexBuffer);
const assets = [{ path: "avatar-pack.json", buffer: indexBuffer }];
for (const path of bundlePaths) assets.push({ path, buffer: await readFile(join(packageRoot, path)) });

// ── Agent definition stub: satisfies the catalog loader; runtime-inert (the maker's own) ──
const name = `3D Avatar Maker: ${NAME}`;
const count = Object.keys(pieces).length;
const description = withPackageActivationGuidance(
  ID,
  `${count} accessories for 3D Avatar Maker's Outfit tab, fitted to its body: hats, hoods and helmets, glasses, masks, earrings, circlets, antlers and horns, from the MakeHuman community and free to share, some with credit to their makers (CC BY; a saved avatar carries the credits). Needs 3D Avatar Maker ${MAKER_VERSION} or later.`,
);
const agentDefinition = {
  id: ID,
  name,
  description,
  author: "ThatOneCan",
  phase: "pre_generation",
  enabledByDefault: false,
  category: "misc",
  runtimeDisabled: true,
  libraryHidden: true,
  modeAllowlist: ["conversation", "roleplay", "game"],
  defaultTools: [],
  defaultSettings: {},
  defaultPromptTemplate: "",
  execution: "feature",
};
const agentsBuffer = Buffer.from(`${JSON.stringify([agentDefinition], null, 2)}\n`);
const manifest = {
  schemaVersion: 2,
  capabilityApi: boundary.capabilityApi,
  builtAgainst: boundary.builtAgainst,
  id: ID,
  name,
  version: VERSION,
  description,
  engine: { min: ENGINE_MIN, maxExclusive: MAX_ENGINE_EXCLUSIVE },
  kind: ["agent"],
  entrypoints: { agents: "agents.json" },
  // Served at /api/capability-packages/<id>/assets/<path>; the maker finds a pack by its id and avatar-pack.json.
  contributions: { assets: { paths: assets.map((asset) => asset.path) } },
  files: [
    { path: "agents.json", sha256: sha256(agentsBuffer), bytes: agentsBuffer.byteLength },
    ...assets.map((asset) => ({ path: asset.path, sha256: sha256(asset.buffer), bytes: asset.buffer.byteLength })),
  ],
  // None: data files only, no client and no server. The maker reads them through the Engine's asset route.
  permissions: [],
  restartRequired: false,
};
const manifestBuffer = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);

// ── Reproducible artifact ──
const entries = [
  { name: "manifest.json", data: manifestBuffer },
  { name: "agents.json", data: agentsBuffer },
  ...assets.map((asset) => ({ name: asset.path, data: asset.buffer })),
];
const archive = createDeterministicZip(entries);
const MIB = 1024 * 1024;
const size = zipSizeCheck(entries, archive.byteLength, { warn: 50 * MIB, refuse: 90 * MIB });
if (size?.refuse) {
  console.error(`${ID} ${VERSION} wasn't built: its zip is ${size.message}`);
  process.exit(1);
}
if (size) console.warn(`warning: ${ID} ${VERSION}'s zip is ${size.message}`);
await writeFile(join(packageRoot, "agents.json"), agentsBuffer);
await writeFile(join(packageRoot, "manifest.json"), manifestBuffer);
await writeEnglishPackageLocale(packageRoot, manifest, [agentDefinition]);
await mkdir(artifactsDir, { recursive: true });
const artifactName = `${ID}-${VERSION}.zip`;
await writeFile(join(artifactsDir, artifactName), archive);

const { catalog } = await readCatalogFamily(repoRoot);
catalog.packages = catalog.packages.filter((entry) => entry.manifest.id !== ID);
catalog.packages.push({
  manifest,
  category: "misc",
  iconUrl: catalogArtworkUrl(ID),
  artifact: {
    url: `https://raw.githubusercontent.com/Pasta-Devs/Marinara-Agents/main/artifacts/${artifactName}`,
    sha256: sha256(archive),
    bytes: archive.byteLength,
  },
  documentationUrl: `https://github.com/Pasta-Devs/Marinara-Agents/blob/main/packages/${ID}/README.md`,
});
catalog.packages.sort((left, right) => left.manifest.name.localeCompare(right.manifest.name));
await writeCatalogFamily(repoRoot, catalog);
console.log(
  `built ${ID} ${VERSION}: ${count} pieces in ${bundlePaths.join(", ")}, artifact ${archive.byteLength} bytes`,
);
