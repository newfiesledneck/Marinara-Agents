// Accessory packs: separate packages (`3d-avatar-maker-wardrobe-<theme>`) whose accessories the Outfit tab offers
// beside the maker's own clothes. A pack is found by convention, as the Engine has no package dependencies: an
// installed, active package whose id starts with "3d-avatar-maker-" and that declares `avatar-pack.json` among its
// assets. That index says which pieces it has and which of its bundles (packed as the kit's own files are) each is
// in. Everything a pack says is read as untrusted data: an entry that names anything this maker doesn't know is
// left out, and a pack that can't be read is simply not there.
//
// The index (format 2, for the Realistic body; format 1's packs were fitted to the retired MakeHuman bodies):
//   { format: 2, for: "3d-avatar-maker", body: BODY, name,
//     pieces: { id: { label, slot, licence, author, source, credit, bundle, hides?, sided? } } }
// `slot` is one of looks.js ACCESSORY_SLOTS. A CC BY piece's `credit` goes into every file it's saved in. `hides`:
// what's left out under it (HIDES: "hair", the hair under a hood or helmet that covers it). `sided`: the side a piece
// made for one side is on, "left" or "right" (the avatar's), so it can be worn on the other or both (looks.js SIDES).
// Its bundle holds { joints, inverseBind, meshes: [{ piece, kind, roots, … }], pictures } (realistic-accessories.js).
//
// The clothing pack (wardrobe.js CLOTHES_PACK) is storage for the maker's own garments: its index's `garments` names
// kit files (wardrobe.js GARMENT_FILE), each an asset at `garments/<name>`, which the maker loads from it in place
// of its own kit (kitfiles.js lendKit). What those garments are stays the maker's spec.
import { lendKit, PACKAGE_ID } from "./kitfiles.js";
import { ACCESSORY_SLOTS, PIECE_ID, wornAccessories } from "./looks.js";
import { getJson } from "./util.js";
import { CLOTHES_PACK, GARMENT_FILE, noteClothesPack } from "./wardrobe.js";

/** The body the packs are fitted to: the Realistic body as made in 0.1.38. A pack for another is skipped. */
export const BODY = "realistic-1";
const INDEX = "avatar-pack.json";
const BUNDLE = /^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.pack\.png$/u;
const LICENCES = /^(?:CC0-1\.0|CC-BY-[34]\.0)$/u;
const MOST_PIECES = 500;
const MOST_GARMENTS = 400;
/** What a piece may leave out under it: the hair (its strands and its painted scalp), under a hood or a helmet. */
const HIDES = ["hair"];

const text = (value, most) => (typeof value === "string" && value.trim() && value.length <= most ? value.trim() : null);

/** Where an installed package's asset `path` is served, as its installed version (so a new one isn't cached). */
const assetUrl = (installed, path) => {
  const version = text(installed.version, 40);
  return `/api/capability-packages/${installed.id}/assets/${path}${version ? `?v=${encodeURIComponent(version)}` : ""}`;
};

/** Whether an installed package (a row of /api/capability-packages/installed) is a pack to read. */
export function isPack(installed) {
  const id = installed?.id;
  return (
    typeof id === "string" &&
    /^[a-z0-9-]{1,100}$/u.test(id) &&
    id.startsWith(`${PACKAGE_ID}-`) &&
    installed.status === "active" &&
    Array.isArray(installed.manifest?.contributions?.assets?.paths) &&
    installed.manifest.contributions.assets.paths.includes(INDEX)
  );
}

/**
 * The pieces a pack's index (`avatar-pack.json`, parsed) adds, checked against this maker's own lists:
 * [{ id, label, slot, url, pack, packName, licence, author, source, credit }]. A piece is left out when anything in
 * it is unknown or malformed, when its bundle isn't one of the pack's declared assets, when it's CC BY without its
 * credit, or when its id is taken already (by an earlier piece or pack: `taken`).
 */
export function readPack(installed, index, taken = new Set()) {
  if (!isPack(installed) || index?.format !== 2 || index.for !== PACKAGE_ID || index.body !== BODY) return [];
  const packName = text(index.name, 80) ?? text(installed.manifest.name, 80) ?? installed.id;
  const slots = ACCESSORY_SLOTS.map(([slot]) => slot);
  const declared = installed.manifest.contributions.assets.paths;
  const found = [];
  const entries = index.pieces && typeof index.pieces === "object" ? Object.entries(index.pieces) : [];
  for (const [id, entry] of entries.slice(0, MOST_PIECES)) {
    if (!PIECE_ID.test(id) || id in Object.prototype || taken.has(id) || !entry || typeof entry !== "object") continue;
    const label = text(entry.label, 60);
    const author = text(entry.author, 80);
    const licence = text(entry.licence, 20);
    const source = entry.source === undefined || entry.source === null ? null : text(entry.source, 300);
    const credit = entry.credit === undefined || entry.credit === null ? null : text(entry.credit, 400);
    const ok =
      label &&
      author &&
      slots.includes(entry.slot) &&
      LICENCES.test(licence ?? "") &&
      // (A CC BY piece is only worn with its credit, which goes into every file it's saved in.)
      (licence === "CC0-1.0" || credit) &&
      (entry.credit === undefined || entry.credit === null || credit) &&
      (entry.hides === undefined ||
        (Array.isArray(entry.hides) &&
          entry.hides.length <= HIDES.length &&
          entry.hides.every((word) => HIDES.includes(word)))) &&
      (entry.sided === undefined || entry.sided === "left" || entry.sided === "right") &&
      typeof entry.bundle === "string" &&
      BUNDLE.test(entry.bundle) &&
      declared.includes(entry.bundle);
    if (!ok) continue;
    taken.add(id);
    found.push({
      id,
      label,
      slot: entry.slot,
      url: assetUrl(installed, entry.bundle),
      pack: installed.id,
      packName,
      licence,
      author,
      source,
      credit,
      hides: [...new Set(entry.hides ?? [])],
      sided: entry.sided ?? null,
    });
  }
  return found;
}

/**
 * The garment files the clothing pack holds: [[name, url]], each its index's `garments` that is a garment file's
 * name and one of the pack's declared assets (`garments/<name>`). Nothing from any other pack.
 */
export function readGarments(installed, index) {
  if (installed?.id !== CLOTHES_PACK || !isPack(installed) || !Array.isArray(index?.garments)) return [];
  if (index.format !== 2 || index.for !== PACKAGE_ID || index.body !== BODY) return [];
  const declared = installed.manifest.contributions.assets.paths;
  return index.garments
    .slice(0, MOST_GARMENTS)
    .filter((name) => typeof name === "string" && GARMENT_FILE.test(name) && declared.includes(`garments/${name}`))
    .map((name) => [name, assetUrl(installed, `garments/${name}`)]);
}

/** The pieces found in the installed packs, by id; filled by loadPacks. */
export const ACCESSORIES = new Map();

let found = null;
/**
 * Finds the installed packs and adds their pieces to ACCESSORIES (and lends the clothing pack's garments), once a page; resolves with the pieces added. Never
 * fails: with no Engine to ask (an older Engine, a failed fetch), there are no packs.
 */
export function loadPacks() {
  found ??= (async () => {
    try {
      const installed = await getJson("/api/capability-packages/installed", 10_000);
      const packs = (Array.isArray(installed) ? installed : []).filter(isPack).sort((a, b) => a.id.localeCompare(b.id));
      const indexes = await Promise.all(packs.map((pack) => getJson(assetUrl(pack, INDEX), 10_000).catch(() => null)));
      // (One pack at a time, so an id an earlier pack took is left out of a later one.)
      const taken = new Set();
      const added = packs.flatMap((pack, at) => readPack(pack, indexes[at], taken));
      for (const piece of added) ACCESSORIES.set(piece.id, piece);
      // (The clothing pack's garments, lent to the kit: wardrobe.js then offers every garment.)
      const garments = packs.flatMap((pack, at) => readGarments(pack, indexes[at]));
      for (const [name, url] of garments) lendKit(name, url);
      if (garments.length) noteClothesPack();
      return added;
    } catch (error) {
      if (typeof console !== "undefined") console.warn(`[${PACKAGE_ID}] the accessory packs couldn't be read`, error);
      return [];
    }
  })();
  return found;
}

/** Whether a look wears an accessory that leaves its hair out (`hides` "hair"). */
export const hidesHair = (look) => wornAccessories(look).some(({ id }) => ACCESSORIES.get(id)?.hides.includes("hair"));

/** The pieces in `slot` (ACCESSORY_SLOTS) the installed packs have, in their packs' order. */
export const accessoriesIn = (slot) => [...ACCESSORIES.values()].filter((piece) => piece.slot === slot);

/**
 * The credits a look's worn accessories ask for (CC BY pieces: each its `credit`), once each; what a saved file
 * carries (exporter.js licenceNote).
 */
export const accessoryCredits = (look) => [
  ...new Set(
    wornAccessories(look)
      .map(({ id }) => ACCESSORIES.get(id)?.credit)
      .filter(Boolean),
  ),
];
