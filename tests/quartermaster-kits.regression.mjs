// Kits (0.5.0, issue #3159): saving a chat's inventory as a kit, the import
// preview, the merge rules, undo, and the offer for a linked persona.
import assert from "node:assert/strict";
import { test } from "node:test";
import { withQuartermaster } from "./fixtures/quartermaster-server.mjs";

const item = (id, name, location = "bag", extra = {}) => ({
  id,
  name,
  description: `${name} description`,
  quantity: 1,
  location,
  favorite: false,
  ...extra,
});
const chats = {
  a: { id: "a", personaId: "privateer", metadata: {} },
  b: { id: "b", personaId: "privateer", metadata: {} },
};
const PRIVATEER = [
  item("coat", "Signature Coat", "equipped:outerwear_torso"),
  item("boots", "Boots", "equipped:feet"),
  item("sword", "Sword", "equipped:weapon_right_hand"),
  item("rum", "Rum", "bag", { quantity: 3 }),
];
const ok = async (response) => {
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
};
const sheet = (qm, chatId) => qm.documents.get(`${chatId}:persona`)?.data;
const byName = (qm, chatId, name) => sheet(qm, chatId).items.filter((entry) => entry.name === name);
const inChat = (chatId, path) => `/inventory/:chatId/:ownerId${path}`;
const call = (qm, method, chatId, path, params = {}, body) =>
  qm.call(method, inChat(chatId, path), { chatId, ownerId: "persona", ...params }, body);

async function saveKit(qm, links = []) {
  const { kit } = await ok(await call(qm, "POST", "a", "/kits/save", {}, { name: "Privateer", links }));
  return kit;
}

test("a chat's inventory saved as a kit imports into an empty chat, once, and undoes", async () => {
  await withQuartermaster({ chats, inventory: { "a:persona": { items: PRIVATEER, outfits: [] } } }, async (qm) => {
    const kit = await saveKit(qm);
    assert.equal(kit.items.length, 4);
    assert.deepEqual(
      (await ok(await qm.call("GET", "/kits", {}))).kits.map((entry) => entry.name),
      ["Privateer"],
    );

    const preview = await ok(await call(qm, "GET", "b", "/kits/:kitId/preview", { kitId: kit.id }));
    assert.deepEqual(new Set(preview.plan.items.map((entry) => entry.status)), new Set(["new"]));

    const applied = await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, {}));
    assert.equal(applied.report.added, 4);
    assert.equal(byName(qm, "b", "Sword")[0].location, "equipped:weapon_right_hand");
    assert.equal(byName(qm, "b", "Rum")[0].quantity, 3);

    // Applying the same kit again changes nothing: no duplicates, no added quantities.
    const again = await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, {}));
    assert.deepEqual(again.report, { added: 0, changed: 0, removed: 0, unequipped: 0, outfitsAdded: 0 });
    assert.equal(sheet(qm, "b").items.length, 4);
    assert.equal(byName(qm, "b", "Rum")[0].quantity, 3);

    // Undo kit import is Restore inventory: back to before the last import.
    await ok(await call(qm, "POST", "b", "/restore"));
    assert.equal(sheet(qm, "b").items.length, 4, "restore goes back one import, to after the first");
  });
});

test("merge keeps the chat's items, and conflicts follow the choices", async () => {
  const daggers = item("daggers", "Dagger", "bag", { quantity: 2 });
  const oldSword = item("cutlass", "Sword", "bag", { description: "A chipped blade" });
  await withQuartermaster(
    {
      chats,
      inventory: {
        "a:persona": { items: PRIVATEER, outfits: [] },
        "b:persona": { items: [daggers, oldSword], outfits: [] },
      },
    },
    async (qm) => {
      const kit = await saveKit(qm);
      const { plan } = await ok(await call(qm, "GET", "b", "/kits/:kitId/preview", { kitId: kit.id }));
      const swordEntry = plan.items.find((entry) => entry.itemId === "cutlass");
      assert.equal(swordEntry.status, "conflict");
      assert.deepEqual(swordEntry.differs, ["description", "location"]);
      assert.deepEqual(plan.chatOnly, ["daggers"]);

      // The default merge: the kit's new items come in, the daggers and the chat's sword stay as they are.
      await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, {}));
      assert.equal(byName(qm, "b", "Dagger")[0].quantity, 2);
      assert.equal(byName(qm, "b", "Sword")[0].description, "A chipped blade");
      assert.equal(sheet(qm, "b").items.length, 5);

      // Use the kit's sword; keep both for another try; remove the daggers.
      const choices = { items: { [swordEntry.kitItemId]: "kit" }, remove: ["daggers"] };
      await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, choices));
      assert.equal(byName(qm, "b", "Sword")[0].description, "Sword description");
      assert.equal(byName(qm, "b", "Sword")[0].location, "equipped:weapon_right_hand");
      assert.equal(byName(qm, "b", "Dagger").length, 0);
      await ok(await call(qm, "POST", "b", "/restore"));
      await ok(
        await call(
          qm,
          "POST",
          "b",
          "/kits/:kitId/apply",
          { kitId: kit.id },
          { items: { [swordEntry.kitItemId]: "both" } },
        ),
      );
      assert.deepEqual(
        sheet(qm, "b")
          .items.filter((entry) => entry.name.startsWith("Sword"))
          .map((entry) => entry.name)
          .sort(),
        ["Sword", "Sword (2)"],
      );

      // Replace: only the kit's items.
      await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, { mode: "replace" }));
      assert.deepEqual(
        sheet(qm, "b")
          .items.map((entry) => entry.name)
          .sort(),
        ["Boots", "Rum", "Signature Coat", "Sword"],
      );
    },
  );
});

test("a slot another item fills keeps what's worn unless the kit's is chosen", async () => {
  const pistol = item("pistol", "Pistol", "equipped:weapon_right_hand");
  await withQuartermaster(
    {
      chats,
      inventory: { "a:persona": { items: PRIVATEER, outfits: [] }, "b:persona": { items: [pistol], outfits: [] } },
    },
    async (qm) => {
      const kit = await saveKit(qm);
      const { plan } = await ok(await call(qm, "GET", "b", "/kits/:kitId/preview", { kitId: kit.id }));
      assert.deepEqual(
        plan.slots.map((entry) => [entry.slot, entry.itemId]),
        [["weapon_right_hand", "pistol"]],
      );
      await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, {}));
      assert.equal(byName(qm, "b", "Pistol")[0].location, "equipped:weapon_right_hand");
      assert.equal(byName(qm, "b", "Sword")[0].location, "bag");
      await ok(await call(qm, "POST", "b", "/restore"));
      await ok(
        await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, { slots: { weapon_right_hand: "kit" } }),
      );
      assert.equal(byName(qm, "b", "Pistol")[0].location, "bag");
      assert.equal(byName(qm, "b", "Sword")[0].location, "equipped:weapon_right_hand");
    },
  );
});

test("a linked kit is offered for its persona until handled, and again when the persona changes", async () => {
  await withQuartermaster({ chats, inventory: { "a:persona": { items: PRIVATEER, outfits: [] } } }, async (qm) => {
    const kit = await saveKit(qm, [{ id: "privateer", library: "persona" }]);
    const offer = await ok(await call(qm, "GET", "b", "/kits/offer"));
    assert.deepEqual(
      offer.kits.map((entry) => entry.id),
      [kit.id],
    );
    assert.equal(offer.empty, true);
    await ok(await call(qm, "POST", "b", "/kits/offer/dismiss", {}, { kitIds: [kit.id] }));
    assert.deepEqual((await ok(await call(qm, "GET", "b", "/kits/offer"))).kits, []);
    // Another persona: nothing linked. Back to the privateer: offered again.
    chats.b.personaId = "merchant";
    assert.deepEqual((await ok(await call(qm, "GET", "b", "/kits/offer"))).kits, []);
    await ok(await call(qm, "POST", "b", "/kits/offer/dismiss", {}, { kitIds: [] }));
    chats.b.personaId = "privateer";
    assert.deepEqual(
      (await ok(await call(qm, "GET", "b", "/kits/offer"))).kits.map((entry) => entry.id),
      [kit.id],
    );
    // An unlinked kit is never offered.
    await ok(await qm.call("PATCH", "/kits/:kitId", { kitId: kit.id }, { links: [] }));
    assert.deepEqual((await ok(await call(qm, "GET", "b", "/kits/offer"))).kits, []);
  });
});

test("editing and deleting a kit", async () => {
  await withQuartermaster({ chats, inventory: { "a:persona": { items: PRIVATEER, outfits: [] } } }, async (qm) => {
    const kit = await saveKit(qm);
    const items = kit.items
      .filter((entry) => entry.name !== "Rum")
      .map((entry) => (entry.name === "Boots" ? { ...entry, quantity: 2 } : entry));
    const { kit: edited } = await ok(
      await qm.call("PATCH", "/kits/:kitId", { kitId: kit.id }, { name: "Sea kit", items }),
    );
    assert.equal(edited.name, "Sea kit");
    assert.equal(edited.items.length, 3);
    assert.equal(edited.items.find((entry) => entry.name === "Boots").quantity, 2);
    // A picture can't be set from an edit, only kept.
    const forged = edited.items.map((entry) => ({ ...entry, imageFile: "x.png" }));
    const { kit: kept } = await ok(await qm.call("PATCH", "/kits/:kitId", { kitId: kit.id }, { items: forged }));
    assert.ok(kept.items.every((entry) => entry.imageFile === undefined));
    await ok(await qm.call("DELETE", "/kits/:kitId", { kitId: kit.id }));
    assert.deepEqual((await ok(await qm.call("GET", "/kits", {}))).kits, []);
  });
});

test("a kit keeps its own copy of an outfit portrait and gives each import a copy", async () => {
  const png =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const outfit = { id: "garb", name: "Captain's garb", description: "", slots: {}, portraitFile: null };
  await withQuartermaster(
    { chats, inventory: { "a:persona": { items: PRIVATEER, outfits: [outfit] } } },
    async (qm) => {
      await ok(await call(qm, "POST", "a", "/outfits/:outfitId/portrait", { outfitId: "garb" }, { imageDataUrl: png }));
      const kit = await saveKit(qm);
      assert.ok(kit.outfits[0].portraitFile, "the kit has its own portrait file");
      // Deleting the chat's portrait doesn't touch the kit's copy.
      await ok(await call(qm, "DELETE", "a", "/outfits/:outfitId/portrait", { outfitId: "garb" }));
      await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, {}));
      const imported = sheet(qm, "b").outfits[0];
      assert.ok(imported.portraitFile);
      const portrait = await call(qm, "GET", "b", "/outfits/:outfitId/portrait", { outfitId: imported.id });
      assert.equal(portrait.status, 200);
    },
  );
});

test("Add to kit keeps the kit's, replaces it, or keeps both", async () => {
  const sword = item("sword-2", "Sword", "bag", { description: "A new blade" });
  await withQuartermaster(
    {
      chats,
      inventory: { "a:persona": { items: PRIVATEER, outfits: [] }, "b:persona": { items: [sword], outfits: [] } },
    },
    async (qm) => {
      const kit = await saveKit(qm);
      const add = (choice) =>
        call(
          qm,
          "POST",
          "b",
          "/kits/save",
          {},
          { kitId: kit.id, itemIds: ["sword-2"], choices: { "sword-2": choice } },
        );
      let saved = (await ok(await add("kit"))).kit;
      assert.equal(saved.items.find((entry) => entry.name === "Sword").description, "Sword description");
      saved = (await ok(await add("both"))).kit;
      assert.deepEqual(
        saved.items
          .filter((entry) => entry.name.startsWith("Sword"))
          .map((entry) => entry.name)
          .sort(),
        ["Sword", "Sword (2)"],
      );
      saved = (await ok(await add("chat"))).kit;
      assert.equal(saved.items.find((entry) => entry.name === "Sword").description, "A new blade");
    },
  );
});

test("Undo kit import stays offered after the import, and Reset inventory empties the chat", async () => {
  const daggers = item("daggers", "Dagger", "bag", { quantity: 2 });
  await withQuartermaster(
    {
      chats,
      inventory: { "a:persona": { items: PRIVATEER, outfits: [] }, "b:persona": { items: [daggers], outfits: [] } },
    },
    async (qm) => {
      const kit = await saveKit(qm);
      assert.equal((await ok(await call(qm, "GET", "b", "/kits/undo"))).undo, null);
      await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, {}));
      assert.equal((await ok(await call(qm, "GET", "b", "/kits/undo"))).undo.kitName, "Privateer");
      await ok(await call(qm, "POST", "b", "/kits/undo"));
      assert.deepEqual(
        sheet(qm, "b").items.map((entry) => entry.name),
        ["Dagger"],
      );
      assert.equal((await ok(await call(qm, "GET", "b", "/kits/undo"))).undo, null);
      assert.equal((await call(qm, "POST", "b", "/kits/undo")).status, 409);

      await ok(await call(qm, "POST", "b", "/reset"));
      assert.deepEqual(sheet(qm, "b").items, []);
      await ok(await call(qm, "POST", "b", "/restore"));
      assert.deepEqual(
        sheet(qm, "b").items.map((entry) => entry.name),
        ["Dagger"],
      );
    },
  );
});

test("switching who you play in a chat with items is reported once", async () => {
  const local = { c: { id: "c", personaId: "privateer", metadata: {} } };
  await withQuartermaster(
    { chats: local, inventory: { "c:persona": { items: PRIVATEER, outfits: [] } } },
    async (qm) => {
      let offer = await ok(await call(qm, "GET", "c", "/kits/offer"));
      assert.equal(offer.playerChanged, false);
      assert.equal(offer.unrecorded, true);
      await ok(await call(qm, "POST", "c", "/kits/offer/dismiss", {}, { kitIds: [] }));
      local.c.personaId = "merchant";
      offer = await ok(await call(qm, "GET", "c", "/kits/offer"));
      assert.equal(offer.playerChanged, true);
      await ok(await call(qm, "POST", "c", "/kits/offer/dismiss", {}, { kitIds: [] }));
      assert.equal((await ok(await call(qm, "GET", "c", "/kits/offer"))).playerChanged, false);
    },
  );
});

test("a kit exported as a file imports as a new kit with its pictures", async () => {
  const png =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const outfit = { id: "garb", name: "Captain's garb", description: "", slots: {}, portraitFile: null };
  await withQuartermaster(
    { chats, inventory: { "a:persona": { items: PRIVATEER, outfits: [outfit] } } },
    async (qm) => {
      await ok(await call(qm, "POST", "a", "/outfits/:outfitId/portrait", { outfitId: "garb" }, { imageDataUrl: png }));
      const kit = await saveKit(qm, [{ id: "privateer", library: "persona" }]);
      const file = await ok(await qm.call("GET", "/kits/:kitId/export", { kitId: kit.id }));
      assert.equal(file.items.length, 4);
      assert.match(file.outfits[0].portrait, /^data:image\/png;base64,/u);
      const { kit: copy } = await ok(await qm.call("POST", "/kits/import", {}, file));
      assert.notEqual(copy.id, kit.id);
      assert.deepEqual(copy.links, []);
      assert.ok(copy.outfits[0].portraitFile);
      assert.equal((await qm.call("POST", "/kits/import", {}, { items: [] })).status, 400);
    },
  );
});

test("import takes only what's picked, unequips and deletes on request, and equips the kit's outfit", async () => {
  const pistol = item("pistol", "Pistol", "equipped:weapon_left_hand");
  const hat = item("hat", "Hat", "equipped:head");
  const old = { id: "old", name: "Old rags", description: "", slots: {}, portraitFile: null };
  const garb = {
    id: "garb",
    name: "Captain's garb",
    description: "",
    portraitFile: null,
    slots: { outerwear_torso: { itemId: "coat", name: "Signature Coat" }, feet: { itemId: "boots", name: "Boots" } },
  };
  await withQuartermaster(
    {
      chats,
      inventory: {
        "a:persona": { items: PRIVATEER, outfits: [garb], wornOutfitId: "garb" },
        "b:persona": { items: [pistol, hat], outfits: [old] },
      },
    },
    async (qm) => {
      const kit = await saveKit(qm);
      const garbInKit = kit.outfits.find((outfit) => outfit.name === "Captain's garb");
      assert.equal(garbInKit.equip, true, "the outfit worn when it was saved goes on");
      const rum = kit.items.find((entry) => entry.name === "Rum");
      const only = {
        items: kit.items.filter((entry) => entry !== rum).map((entry) => entry.id),
        outfits: [garbInKit.id],
      };
      const body = { only, unequip: ["hat"], removeOutfits: ["old"] };
      const { report } = await ok(await call(qm, "POST", "b", "/kits/:kitId/apply", { kitId: kit.id }, body));
      assert.equal(byName(qm, "b", "Rum").length, 0, "an unticked item isn't imported");
      assert.equal(report.unequipped, 1);
      assert.deepEqual(
        sheet(qm, "b").outfits.map((outfit) => outfit.name),
        ["Captain's garb"],
      );
      // Equipping the outfit puts its pieces on, as Equip does.
      assert.equal(byName(qm, "b", "Signature Coat")[0].location, "equipped:outerwear_torso");
      assert.equal(byName(qm, "b", "Boots")[0].location, "equipped:feet");
      assert.equal(byName(qm, "b", "Hat")[0].location, "bag");

      const { undo } = await ok(await call(qm, "GET", "b", "/kits/undo"));
      assert.deepEqual(undo.items.map((entry) => entry.name).sort(), ["Hat", "Pistol"]);
      assert.deepEqual(
        undo.outfits.map((entry) => entry.name),
        ["Old rags"],
      );
    },
  );
});

test("a linked kit isn't offered in an ongoing chat, only an empty one or after a switch", async () => {
  const local = {
    a: { id: "a", personaId: "privateer", metadata: {} },
    c: { id: "c", personaId: "privateer", metadata: {} },
  };
  await withQuartermaster(
    {
      chats: local,
      inventory: {
        "a:persona": { items: PRIVATEER, outfits: [] },
        "c:persona": { items: [item("x", "Map")], outfits: [] },
      },
    },
    async (qm) => {
      const kit = await saveKit(qm, [{ id: "privateer", library: "persona" }]);
      assert.deepEqual(
        (await ok(await call(qm, "GET", "c", "/kits/offer"))).kits,
        [],
        "a chat with items, never switched",
      );
      await ok(await call(qm, "POST", "c", "/kits/offer/dismiss", {}, { kitIds: [] }));
      local.c.personaId = "merchant";
      await ok(await call(qm, "POST", "c", "/kits/offer/dismiss", {}, { kitIds: [] }));
      local.c.personaId = "privateer";
      const after = await ok(await call(qm, "GET", "c", "/kits/offer"));
      assert.equal(after.playerChanged, true);
      assert.deepEqual(
        after.kits.map((entry) => entry.id),
        [kit.id],
        "offered after switching back",
      );
    },
  );
});
