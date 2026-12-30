// Kits (0.5.0, issue #3159): saved sets of items and outfits, kept in
// Quartermaster's own data. A kit can be linked to personas and characters;
// the dock offers a played card's linked kits when it opens. Importing shows
// the kit and a preview of what changes first. See KIT_KIND in server.mjs.

const qmChatPath = (chatId) => `/inventory/${encodeURIComponent(chatId)}/${encodeURIComponent(QM_OWNER_ID)}`;
const qmJsonBody = (method, body) => ({ method, body: JSON.stringify(body ?? {}) });

QM.kits = {
  list: () => qmRequest("/kits", { method: "GET" }),
  cards: () => qmRequest("/kits/cards", { method: "GET" }),
  update: (kitId, patch) => qmRequest(`/kits/${encodeURIComponent(kitId)}`, qmJsonBody("PATCH", patch)),
  remove: (kitId) => qmRequest(`/kits/${encodeURIComponent(kitId)}`, { method: "DELETE" }),
  // body: { name, links } for a new kit or { kitId }, with itemIds/outfitIds.
  save: (chatId, body) => qmRequest(`${qmChatPath(chatId)}/kits/save`, qmJsonBody("POST", body)),
  preview: (chatId, kitId) =>
    qmRequest(`${qmChatPath(chatId)}/kits/${encodeURIComponent(kitId)}/preview`, { method: "GET" }),
  apply: (chatId, kitId, choices) =>
    qmRequest(`${qmChatPath(chatId)}/kits/${encodeURIComponent(kitId)}/apply`, qmJsonBody("POST", choices)),
  offer: (chatId) => qmRequest(`${qmChatPath(chatId)}/kits/offer`, { method: "GET" }),
  dismiss: (chatId, kitIds) => qmRequest(`${qmChatPath(chatId)}/kits/offer/dismiss`, qmJsonBody("POST", { kitIds })),
};

function qmKitLine(text, { bold = false, muted = true } = {}) {
  const line = document.createElement("div");
  line.textContent = text;
  Object.assign(line.style, {
    fontSize: "12px",
    ...(muted && { color: "var(--muted-foreground, currentcolor)" }),
    ...(bold && { fontWeight: "600", color: "inherit" }),
  });
  return line;
}

function qmKitRow(...children) {
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" });
  row.append(...children);
  return row;
}

function qmKitBox() {
  const box = document.createElement("div");
  Object.assign(box.style, {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    padding: "6px",
    border: "1px solid var(--border, rgba(128,128,128,0.3))",
    borderRadius: "var(--radius, 4px)",
  });
  return box;
}

function qmKitSelect(options, value, onChange, label) {
  const select = document.createElement("select");
  for (const [optionValue, text] of options) {
    const option = document.createElement("option");
    option.value = optionValue;
    option.textContent = text;
    select.appendChild(option);
  }
  select.value = value;
  select.addEventListener("change", () => onChange(select.value));
  return QM.hostControl(select, label);
}

const qmKitLocationText = (location) =>
  location.startsWith("equipped:") ? `Worn: ${QM_SLOT_LABELS[location.slice("equipped:".length)] ?? location}` : "Bag";
const qmKitLocations = () => [
  ["bag", "Bag"],
  ...QM_EQUIP_SLOTS.map((slot) => [`equipped:${slot}`, `Worn: ${QM_SLOT_LABELS[slot] ?? slot}`]),
];
const qmKitError = (error) => qmShowToast(error?.message || String(error), QM_COLOR_DANGER);

Object.assign(QM.dock, {
  kitsBackdrop: null,
  kitWindowBackdrop: null,
  _kitOfferChecked: null,

  _closeKits() {
    this.kitsBackdrop?.remove();
    this.kitsBackdrop = null;
    this.kitWindowBackdrop?.remove();
    this.kitWindowBackdrop = null;
  },

  _closeKitWindow() {
    this.kitWindowBackdrop?.remove();
    this.kitWindowBackdrop = null;
  },

  // A second window over the Kits list (editor, import, save items).
  _openKitWindow(title, children, width = "360px") {
    this._closeKitWindow();
    this.kitWindowBackdrop = this._openDialog({
      title,
      width: "max-w-md",
      panelWidth: width,
      onClose: () => this._closeKitWindow(),
      children,
    });
    return this.kitWindowBackdrop;
  },

  // The Kits list: Import, Edit, Delete on each, and saving the chat's
  // items into a kit.
  async _openKits() {
    this._closeKits();
    const container = document.createElement("div");
    Object.assign(container.style, { display: "flex", flexDirection: "column", gap: "6px" });
    container.appendChild(qmKitLine("Loading kits…"));
    this.kitsBackdrop = this._openDialog({
      title: "Kits",
      width: "max-w-sm",
      panelWidth: "340px",
      onClose: () => this._closeKits(),
      children: [container],
    });
    const backdrop = this.kitsBackdrop;
    let kits;
    try {
      kits = (await QM.kits.list()).kits;
    } catch (error) {
      container.replaceChildren(qmKitLine(error?.message || String(error)));
      return;
    }
    if (this.kitsBackdrop !== backdrop) return;
    const rows = kits.map((kit) => {
      const box = qmKitBox();
      const counts = `${kit.items.length} item${kit.items.length === 1 ? "" : "s"}, ${kit.outfits.length} outfit${kit.outfits.length === 1 ? "" : "s"}`;
      const linked = kit.links.length > 0 ? `, for ${kit.links.length}` : "";
      const importButton = QM.button("Import", { bg: QM_COLOR_SUCCESS, fg: QM_COLOR_SUCCESS_FG });
      importButton.addEventListener("click", () => this._openKitImport(kit));
      const editButton = QM.button("Edit", { border: true });
      editButton.addEventListener("click", () => this._openKitEditor(kit));
      const deleteButton = QM.button("Delete", { bg: QM_COLOR_DANGER, fg: QM_COLOR_DANGER_FG });
      deleteButton.addEventListener("click", async () => {
        if (deleteButton.dataset.armed !== "1") {
          deleteButton.dataset.armed = "1";
          deleteButton.textContent = "Delete for good?";
          return;
        }
        try {
          await QM.kits.remove(kit.id);
          this._openKits();
        } catch (error) {
          qmKitError(error);
        }
      });
      box.append(
        qmKitLine(kit.name, { bold: true }),
        qmKitLine(counts + linked),
        qmKitRow(importButton, editButton, deleteButton),
      );
      return box;
    });
    const saveButton = QM.button("Save items to a kit…", { border: true });
    saveButton.addEventListener("click", () => this._openKitSave(kits));
    container.replaceChildren(
      ...(rows.length > 0 ? rows : [qmKitLine("No kits yet. Save this chat's items as one to start.")]),
      saveButton,
    );
  },

  // Saves ticked chat items and outfits into a new kit or an existing one.
  _openKitSave(kits) {
    const items = QM.state.items ?? [];
    const outfits = QM.state.outfits ?? [];
    const picked = new Set([...items.map((item) => item.id), ...outfits.map((outfit) => outfit.id)]);
    const tick = (id, text) => {
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = true;
      box.addEventListener("change", () => (box.checked ? picked.add(id) : picked.delete(id)));
      const label = document.createElement("label");
      Object.assign(label.style, { display: "flex", gap: "6px", alignItems: "center", fontSize: "12px" });
      label.append(box, document.createTextNode(text));
      return label;
    };
    let target = "new";
    const nameInput = QM.smallInput("input");
    nameInput.type = "text";
    nameInput.placeholder = "Kit name";
    const targetSelect = qmKitSelect(
      [["new", "A new kit"], ...kits.map((kit) => [kit.id, kit.name])],
      "new",
      (value) => {
        target = value;
        nameInput.style.display = value === "new" ? "" : "none";
      },
      "Kit",
    );
    const list = document.createElement("div");
    Object.assign(list.style, {
      display: "flex",
      flexDirection: "column",
      gap: "2px",
      maxHeight: "40vh",
      overflowY: "auto",
    });
    for (const item of items)
      list.appendChild(tick(item.id, `${item.name}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`));
    for (const outfit of outfits) list.appendChild(tick(outfit.id, `Outfit: ${outfit.name}`));
    const save = QM.button("Save", { bg: QM_COLOR_SUCCESS, fg: QM_COLOR_SUCCESS_FG });
    save.addEventListener("click", async () => {
      const body = {
        itemIds: items.filter((item) => picked.has(item.id)).map((item) => item.id),
        outfitIds: outfits.filter((outfit) => picked.has(outfit.id)).map((outfit) => outfit.id),
        ...(target === "new" ? { name: nameInput.value.trim() } : { kitId: target }),
      };
      if (target === "new" && !body.name) return qmShowToast("Give the kit a name.", QM_COLOR_WARNING);
      save.disabled = true;
      try {
        await QM.kits.save(QM.state.chatId, body);
        this._closeKitWindow();
        this._openKits();
      } catch (error) {
        save.disabled = false;
        qmKitError(error);
      }
    });
    this._openKitWindow("Save items to a kit", [
      targetSelect,
      nameInput,
      qmKitLine("An item or outfit the kit already has, by name, is replaced by this chat's."),
      list,
      save,
    ]);
  },

  // Name, linked personas and characters, items and outfits.
  async _openKitEditor(kit) {
    const draft = {
      name: kit.name,
      links: kit.links.map((link) => ({ ...link })),
      items: kit.items.map((item) => ({ ...item })),
      outfits: kit.outfits.map((outfit) => ({ ...outfit })),
    };
    const body = document.createElement("div");
    Object.assign(body.style, { display: "flex", flexDirection: "column", gap: "8px" });
    const backdrop = this._openKitWindow(`Edit kit: ${kit.name}`, [body], "380px");
    let cards = { personas: [], characters: [] };
    try {
      cards = await QM.kits.cards();
    } catch (error) {
      qmKitError(error);
    }
    if (this.kitWindowBackdrop !== backdrop) return;
    const linked = (card) => draft.links.some((link) => link.id === card.id && link.library === card.library);
    const render = () => {
      const nameInput = QM.smallInput("input");
      nameInput.type = "text";
      nameInput.value = draft.name;
      nameInput.addEventListener("input", () => (draft.name = nameInput.value));

      const cardList = document.createElement("div");
      Object.assign(cardList.style, {
        display: "flex",
        flexDirection: "column",
        gap: "2px",
        maxHeight: "28vh",
        overflowY: "auto",
      });
      for (const [heading, list] of [
        ["Personas", cards.personas],
        ["Characters", cards.characters],
      ]) {
        if (list.length === 0) continue;
        cardList.appendChild(qmKitLine(heading, { bold: true }));
        for (const card of list) {
          const label = document.createElement("label");
          Object.assign(label.style, {
            display: "flex",
            gap: "6px",
            alignItems: "center",
            fontSize: "12px",
            cursor: "pointer",
          });
          const box = document.createElement("input");
          box.type = "checkbox";
          box.checked = linked(card);
          box.addEventListener("change", () => {
            draft.links = draft.links.filter((link) => !(link.id === card.id && link.library === card.library));
            if (box.checked) draft.links.push({ id: card.id, library: card.library });
          });
          const avatar = document.createElement("img");
          avatar.alt = "";
          Object.assign(avatar.style, {
            width: "24px",
            height: "24px",
            borderRadius: "50%",
            objectFit: "cover",
            background: "var(--muted, rgba(128,128,128,0.15))",
          });
          if (card.avatar) avatar.src = card.avatar;
          else avatar.style.visibility = "hidden";
          label.append(box, avatar, document.createTextNode(card.name));
          cardList.appendChild(label);
        }
      }

      const itemRows = draft.items.map((item, index) => {
        const box = qmKitBox();
        const name = QM.smallInput("input");
        name.type = "text";
        name.value = item.name;
        name.style.flex = "1";
        name.addEventListener("input", () => (item.name = name.value));
        const quantity = QM.smallInput("input");
        quantity.type = "number";
        quantity.min = "0";
        quantity.value = String(item.quantity);
        quantity.style.width = "64px";
        quantity.addEventListener("input", () => (item.quantity = Number(quantity.value)));
        const remove = QM.button("×", { bg: QM_COLOR_DANGER, fg: QM_COLOR_DANGER_FG });
        remove.title = "Remove from the kit";
        remove.addEventListener("click", () => {
          draft.items.splice(index, 1);
          render();
        });
        const description = QM.smallInput("input");
        description.type = "text";
        description.placeholder = "Description";
        description.value = item.description ?? "";
        description.addEventListener("input", () => (item.description = description.value));
        box.append(
          qmKitRow(name, quantity, remove),
          description,
          qmKitSelect(qmKitLocations(), item.location, (value) => (item.location = value), "Where"),
        );
        return box;
      });
      const addItem = QM.button("Add item", { border: true });
      addItem.addEventListener("click", () => {
        draft.items.push({ name: "", description: "", quantity: 1, location: "bag", favorite: false });
        render();
      });
      const outfitRows = draft.outfits.map((outfit, index) => {
        const remove = QM.button("×", { bg: QM_COLOR_DANGER, fg: QM_COLOR_DANGER_FG });
        remove.title = "Remove from the kit";
        remove.addEventListener("click", () => {
          draft.outfits.splice(index, 1);
          render();
        });
        const name = QM.smallInput("input");
        name.type = "text";
        name.value = outfit.name;
        name.style.flex = "1";
        name.addEventListener("input", () => (outfit.name = name.value));
        return qmKitRow(name, remove);
      });
      const save = QM.button("Save", { bg: QM_COLOR_SUCCESS, fg: QM_COLOR_SUCCESS_FG });
      save.addEventListener("click", async () => {
        if (!draft.name.trim()) return qmShowToast("Give the kit a name.", QM_COLOR_WARNING);
        if (draft.items.some((item) => !item.name.trim()))
          return qmShowToast("Every item needs a name.", QM_COLOR_WARNING);
        save.disabled = true;
        try {
          await QM.kits.update(kit.id, draft);
          this._closeKitWindow();
          this._openKits();
        } catch (error) {
          save.disabled = false;
          qmKitError(error);
        }
      });
      body.replaceChildren(
        qmKitLine("Name", { bold: true }),
        nameInput,
        qmKitLine("Offered for", { bold: true }),
        qmKitLine("The dock offers this kit when you play one of these."),
        cardList,
        qmKitLine("Items", { bold: true }),
        ...itemRows,
        addItem,
        ...(outfitRows.length > 0 ? [qmKitLine("Outfits", { bold: true }), ...outfitRows] : []),
        save,
      );
    };
    render();
  },

  // The kit's contents and a preview of the import, with the choices.
  // `onDone` runs after an import or Cancel (the offer's next kit).
  async _openKitImport(kit, onDone = null) {
    const chatId = QM.state.chatId;
    const body = document.createElement("div");
    Object.assign(body.style, { display: "flex", flexDirection: "column", gap: "8px" });
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onDone?.();
    };
    this._closeKitWindow();
    this.kitWindowBackdrop = this._openDialog({
      title: `Import kit: ${kit.name}`,
      width: "max-w-md",
      panelWidth: "400px",
      onClose: () => {
        this._closeKitWindow();
        finish();
      },
      children: [body],
    });
    const dialog = this.kitWindowBackdrop;
    body.appendChild(qmKitLine("Reading the kit…"));
    let preview;
    try {
      preview = await QM.kits.preview(chatId, kit.id);
    } catch (error) {
      body.replaceChildren(qmKitLine(error?.message || String(error)));
      return;
    }
    if (this.kitWindowBackdrop !== dialog || QM.state.chatId !== chatId) return;
    const { plan } = preview;
    const kitItem = (id) => preview.kit.items.find((item) => item.id === id);
    const chatItem = (id) => (QM.state.items ?? []).find((item) => item.id === id);
    const choices = { items: {}, slots: {}, remove: [], outfits: {} };
    const remove = new Set();
    let replaceArmed = false;

    const section = (title, nodes) => (nodes.length > 0 ? [qmKitLine(title, { bold: true }), ...nodes] : []);
    const itemText = (item) =>
      `${item.name}${item.quantity !== 1 ? ` ×${item.quantity}` : ""} (${qmKitLocationText(item.location)})`;
    const newItems = plan.items
      .filter((entry) => entry.status === "new")
      .map((entry) => qmKitLine(itemText(kitItem(entry.kitItemId))));
    const sameItems = plan.items
      .filter((entry) => entry.status === "same")
      .map((entry) => qmKitLine(itemText(kitItem(entry.kitItemId))));
    const conflicts = plan.items
      .filter((entry) => entry.status === "conflict")
      .map((entry) => {
        const box = qmKitBox();
        const kitEntry = kitItem(entry.kitItemId);
        const current = chatItem(entry.itemId);
        box.append(
          qmKitLine(kitEntry.name, { bold: true }),
          qmKitLine(
            `This chat: ${current ? itemText(current) : "?"}${current?.description ? `. ${current.description}` : ""}`,
          ),
          qmKitLine(`Kit: ${itemText(kitEntry)}${kitEntry.description ? `. ${kitEntry.description}` : ""}`),
          qmKitSelect(
            [
              ["current", "Keep this chat's"],
              ["kit", "Use the kit's"],
              ["both", "Keep both"],
            ],
            "current",
            (value) => (choices.items[entry.kitItemId] = value),
            "Choice",
          ),
        );
        return box;
      });
    const slotRows = plan.slots.map((entry) => {
      const label = QM_SLOT_LABELS[entry.slot] ?? entry.slot;
      return qmKitRow(
        qmKitLine(`${label}: ${chatItem(entry.itemId)?.name ?? "?"} or ${kitItem(entry.kitItemId)?.name ?? "?"}`),
        qmKitSelect(
          [
            ["current", "Keep what's worn"],
            ["kit", "Wear the kit's"],
          ],
          "current",
          (value) => (choices.slots[entry.slot] = value),
          "Slot",
        ),
      );
    });
    const chatOnlyRows = plan.chatOnly.map((id) => {
      const item = chatItem(id);
      const label = document.createElement("label");
      Object.assign(label.style, { display: "flex", gap: "6px", alignItems: "center", fontSize: "12px" });
      const box = document.createElement("input");
      box.type = "checkbox";
      box.addEventListener("change", () => {
        if (box.checked) remove.add(id);
        else remove.delete(id);
        renderSummary();
      });
      label.append(box, document.createTextNode(`Remove ${item ? itemText(item) : id}`));
      return label;
    });
    const removeAll = QM.button("Remove all of these", { border: true });
    removeAll.addEventListener("click", () => {
      for (const node of chatOnlyRows) {
        const box = node.querySelector("input");
        box.checked = true;
        remove.add(plan.chatOnly[chatOnlyRows.indexOf(node)]);
      }
      renderSummary();
    });
    const outfitRows = plan.outfits.map((entry) => {
      const outfit = preview.kit.outfits.find((candidate) => candidate.id === entry.kitOutfitId);
      if (entry.status !== "conflict")
        return qmKitLine(`${outfit.name}${entry.status === "same" ? " (already here)" : ""}`);
      return qmKitRow(
        qmKitLine(`${outfit.name}: differs from this chat's`),
        qmKitSelect(
          [
            ["current", "Keep this chat's"],
            ["kit", "Use the kit's"],
            ["both", "Keep both"],
          ],
          "current",
          (value) => (choices.outfits[entry.kitOutfitId] = value),
          "Outfit",
        ),
      );
    });

    const summary = qmKitLine("");
    const renderSummary = () => {
      const names = [...remove].map((id) => chatItem(id)?.name ?? id);
      summary.textContent =
        names.length > 0 ? `Removes from this chat: ${names.join(", ")}.` : "Nothing is removed from this chat.";
    };
    renderSummary();

    const run = async (mode) => {
      const outcome = await QM.state._mutate(QM.kits.apply(chatId, kit.id, { ...choices, mode, remove: [...remove] }));
      if (!outcome?.ok || this.kitWindowBackdrop !== dialog) return;
      const { added, changed, removed, outfitsAdded } = outcome.result.report;
      const undo = QM.button("Undo kit import", { border: true });
      undo.addEventListener("click", async () => {
        undo.disabled = true;
        const restored = await QM.state.restoreInventory();
        if (restored?.ok) body.replaceChildren(qmKitLine("The kit import was undone."), close);
      });
      const close = QM.button("Close", { bg: QM_COLOR_SUCCESS, fg: QM_COLOR_SUCCESS_FG });
      close.addEventListener("click", () => {
        this._closeKitWindow();
        finish();
      });
      body.replaceChildren(
        qmKitLine(`Imported: ${added} added, ${changed} changed, ${removed} removed, ${outfitsAdded} outfits added.`, {
          muted: false,
        }),
        qmKitLine("Undo works until the inventory changes again."),
        qmKitRow(undo, close),
      );
    };
    const merge = QM.button("Merge and keep existing items", { bg: QM_COLOR_SUCCESS, fg: QM_COLOR_SUCCESS_FG });
    merge.addEventListener("click", () => run("merge"));
    const replace = QM.button("Replace entire inventory", { bg: QM_COLOR_DANGER, fg: QM_COLOR_DANGER_FG });
    replace.addEventListener("click", () => {
      if (!replaceArmed) {
        replaceArmed = true;
        replace.textContent = `Replace: removes all ${(QM.state.items ?? []).length} items and ${(QM.state.outfits ?? []).length} outfits. Press again.`;
        return;
      }
      run("replace");
    });
    const cancel = QM.button("Cancel", { border: true });
    cancel.addEventListener("click", () => {
      this._closeKitWindow();
      finish();
    });
    const empty = plan.items.length === 0 && plan.outfits.length === 0;
    body.replaceChildren(
      ...(empty ? [qmKitLine("This kit is empty.")] : []),
      ...section("New", newItems),
      ...section("Already here", sameItems),
      ...section("Different here", conflicts),
      ...section("Both want a slot", slotRows),
      ...section(
        "Only in this chat (kept unless ticked)",
        chatOnlyRows.length > 1 ? [...chatOnlyRows, removeAll] : chatOnlyRows,
      ),
      ...section("Outfits", outfitRows),
      summary,
      qmKitRow(merge, replace, cancel),
    );
  },

  // When the dock opens: the played card's linked kits this chat hasn't
  // handled yet, one after another.
  async _maybeOfferKits() {
    const chatId = QM.state.chatId;
    if (!chatId || this._kitOfferChecked === chatId) return;
    this._kitOfferChecked = chatId;
    let offer;
    try {
      offer = await QM.kits.offer(chatId);
    } catch {
      return;
    }
    if (QM.state.chatId !== chatId || !this.isOpenFlag || offer.kits.length === 0) return;
    const kits = (await QM.kits.list().catch(() => ({ kits: [] }))).kits.filter((kit) =>
      offer.kits.some((entry) => entry.id === kit.id),
    );
    const next = () => {
      const kit = kits.shift();
      if (!kit || QM.state.chatId !== chatId) return;
      this._openKitImport(kit, next);
    };
    const names = kits.map((kit) => kit.name).join(", ");
    const importButton = QM.button(kits.length > 1 ? "Import them" : "Import", {
      bg: QM_COLOR_SUCCESS,
      fg: QM_COLOR_SUCCESS_FG,
    });
    const notNow = QM.button("Not now", { border: true });
    const body = [
      qmKitLine(`${offer.empty ? "This chat has no items yet. " : ""}Kits for who you play: ${names}.`, {
        muted: false,
      }),
      qmKitRow(importButton, notNow),
    ];
    this._openKitWindow("Kits", body, "320px");
    importButton.addEventListener("click", () => {
      QM.kits
        .dismiss(
          chatId,
          kits.map((kit) => kit.id),
        )
        .catch(() => {});
      next();
    });
    notNow.addEventListener("click", () => {
      QM.kits
        .dismiss(
          chatId,
          kits.map((kit) => kit.id),
        )
        .catch(qmKitError);
      this._closeKitWindow();
    });
  },
});
