#!/usr/bin/env node
// Builds 3D Avatar Maker's clothing pack, packages/3d-avatar-maker-wardrobe-clothes: an asset-only package holding the
// maker's garments beyond its own few (the spec's `maker.presets`, src/wardrobe.js), so the maker's own package
// stays small. Each garment's files are what the maker's kit has for the others: its cloth (realistic-cloth-*.pack.png),
// its style pictures and its fabrics, put in the pack's garments/ folder by scripts/build-3d-avatar-maker-kit.mjs.
//
//   node scripts/build-3d-avatar-maker-kit.mjs && node scripts/build-3d-avatar-maker-clothes-pack.mjs
//
// It writes the pack's index avatar-pack.json (`garments`: the files' names, which the maker lends to its kit:
// src/packs.js readGarments), stamps the manifest, the inert agent stub and the English locale, writes a
// reproducible artifact zip, and updates the catalog family. A pack has no client and no server.
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BODY } from "../packages/3d-avatar-maker/src/packs.js";
import { CLOTHES_PACK, GARMENT_FILE, MAKER_FILES } from "../packages/3d-avatar-maker/src/wardrobe.js";
import { catalogArtworkUrl } from "./catalog-artwork.mjs";
import { readCatalogFamily, writeCatalogFamily } from "./catalog-lanes.mjs";
import { withPackageActivationGuidance } from "./catalog-package-guidance.mjs";
import { createDeterministicZip, zipSizeCheck } from "./deterministic-zip.mjs";
import { writeEnglishPackageLocale } from "./package-locales.mjs";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const makerRoot = join(repoRoot, "packages/3d-avatar-maker");
const artifactsDir = join(repoRoot, "artifacts");

const ID = CLOTHES_PACK;
// The pack's version: +0.0.01 for every committed rebuild, with a CHANGELOG.md entry, as the maker's.
const VERSION = "0.2.04";
const NAME = "Clothes";
// The first maker that reads this pack's format (src/packs.js readGarments).
const MAKER_VERSION = "0.1.86";
// The maker's own Capability API, Engine provenance and range: a pack is only of use beside it.
const ENGINE_MIN = "2.4.6";
const MAX_ENGINE_EXCLUSIVE = "4.0.0";
const MOST_ASSETS = 256;
const boundary = JSON.parse(await readFile(join(makerRoot, "engine-boundary.json"), "utf8"));

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const packageRoot = join(repoRoot, "packages", ID);
const garmentsDir = join(packageRoot, "garments");

// ── The garments: every garment file the kit build put here, none of the maker's own ──
const garments = (await readdir(garmentsDir)).filter((name) => !name.startsWith(".")).sort();
for (const name of garments) {
  if (!GARMENT_FILE.test(name)) throw new Error(`${ID}: garments/${name} isn't a garment file's name`);
  if (MAKER_FILES.has(name))
    throw new Error(`${ID}: garments/${name} is the maker's own (src/wardrobe.js MAKER_FILES)`);
}
if (!garments.length) throw new Error(`${ID}: no garments; run scripts/build-3d-avatar-maker-kit.mjs first`);
if (garments.length + 1 > MOST_ASSETS) throw new Error(`${ID}: ${garments.length} garment files, over the asset limit`);

const index = { format: 2, for: "3d-avatar-maker", body: BODY, maker: MAKER_VERSION, name: NAME, garments };
const indexBuffer = Buffer.from(`${JSON.stringify(index, null, 1)}\n`);
await writeFile(join(packageRoot, "avatar-pack.json"), indexBuffer);
const assets = [{ path: "avatar-pack.json", buffer: indexBuffer }];
for (const name of garments) assets.push({ path: `garments/${name}`, buffer: await readFile(join(garmentsDir, name)) });

const name = `3D Avatar Maker: ${NAME}`;
const description = withPackageActivationGuidance(
  ID,
  `The rest of 3D Avatar Maker's clothes, beside the few it has itself: more tops, dresses, skirts, leggings, jeans, trousers and shorts, socks and stockings, shoes and boots, outerwear, and more fabrics, all made for its body (CC0, free to share). Needs 3D Avatar Maker ${MAKER_VERSION} or later.`,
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
  contributions: { assets: { paths: assets.map((asset) => asset.path) } },
  files: [
    { path: "agents.json", sha256: sha256(agentsBuffer), bytes: agentsBuffer.byteLength },
    ...assets.map((asset) => ({ path: asset.path, sha256: sha256(asset.buffer), bytes: asset.buffer.byteLength })),
  ],
  permissions: [],
  restartRequired: false,
};
const manifestBuffer = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);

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
console.log(`built ${ID} ${VERSION}: ${garments.length} garment files, artifact ${archive.byteLength} bytes`);
