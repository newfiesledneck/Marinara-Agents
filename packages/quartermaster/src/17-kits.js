// Kits (0.5.0, issue #3159): saved sets of items and outfits, kept in
// Quartermaster's own data. A kit can be linked to personas and characters;
// the dock offers a played card's linked kits when it opens. Importing shows
// what changes first. See KIT_KIND in server.mjs.

const qmChatPath = (chatId) => `/inventory/${encodeURIComponent(chatId)}/${encodeURIComponent(QM_OWNER_ID)}`;
const qmJsonBody = (method, body) => ({ method, body: JSON.stringify(body ?? {}) });

QM.kits = {
  list: () => qmRequest("/kits", { method: "GET" }),
  cards: () => qmRequest("/kits/cards", { method: "GET" }),
  update: (kitId, patch) => qmRequest(`/kits/${encodeURIComponent(kitId)}`, qmJsonBody("PATCH", patch)),
  remove: (kitId) => qmRequest(`/kits/${encodeURIComponent(kitId)}`, { method: "DELETE" }),
  exportFile: (kitId) => qmRequest(`/kits/${encodeURIComponent(kitId)}/export`, { method: "GET" }),
  importFile: (file) => qmRequest("/kits/import", qmJsonBody("POST", file)),
  // body: { name, links } for a new kit or { kitId }, with itemIds, outfitIds and choices.
  save: (chatId, body) => qmRequest(`${qmChatPath(chatId)}/kits/save`, qmJsonBody("POST", body)),
  preview: (chatId, kitId) =>
    qmRequest(`${qmChatPath(chatId)}/kits/${encodeURIComponent(kitId)}/preview`, { method: "GET" }),
  apply: (chatId, kitId, choices) =>
    qmRequest(`${qmChatPath(chatId)}/kits/${encodeURIComponent(kitId)}/apply`, qmJsonBody("POST", choices)),
  undoStatus: (chatId) => qmRequest(`${qmChatPath(chatId)}/kits/undo`, { method: "GET" }),
  undo: (chatId) => qmRequest(`${qmChatPath(chatId)}/kits/undo`, qmJsonBody("POST")),
  reset: (chatId) => qmRequest(`${qmChatPath(chatId)}/reset`, qmJsonBody("POST")),
  offer: (chatId) => qmRequest(`${qmChatPath(chatId)}/kits/offer`, { method: "GET" }),
  dismiss: (chatId, kitIds) => qmRequest(`${qmChatPath(chatId)}/kits/offer/dismiss`, qmJsonBody("POST", { kitIds })),
};

// Small building blocks, in the dock's own style.
function qmKitText(text, { bold = false, muted = false, size = "12px" } = {}) {
  const line = document.createElement("div");
  line.textContent = text;
  Object.assign(line.style, {
    fontSize: size,
    lineHeight: "1.35",
    ...(muted && { color: "var(--muted-foreground, currentcolor)" }),
    ...(bold && { fontWeight: "600" }),
  });
  return line;
}

function qmKitRow(...children) {
  const row = document.createElement("div");
  Object.assign(row.style, { display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" });
  row.append(...children.filter(Boolean));
  return row;
}

function qmKitCard(...children) {
  const box = document.createElement("div");
  Object.assign(box.style, {
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    padding: "8px",
    border: "1px solid var(--border, rgba(128,128,128,0.3))",
    borderRadius: "var(--radius, 6px)",
    background: "var(--card, transparent)",
  });
  box.append(...children.filter(Boolean));
  return box;
}

// A heading with its count: "New · 3".
function qmKitHeading(text, count) {
  const heading = qmKitText(count === undefined ? text : `${text} · ${count}`, { bold: true });
  heading.style.marginTop = "4px";
  return heading;
}

function qmKitList(maxHeight = "34vh") {
  const list = document.createElement("div");
  Object.assign(list.style, { display: "flex", flexDirection: "column", gap: "4px", maxHeight, overflowY: "auto" });
  return list;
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

function qmKitCheck(text, checked, onChange, detail = "") {
  const label = document.createElement("label");
  Object.assign(label.style, {
    display: "flex",
    gap: "6px",
    alignItems: "flex-start",
    fontSize: "12px",
    cursor: "pointer",
  });
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = checked;
  box.style.marginTop = "2px";
  box.addEventListener("change", () => onChange(box.checked));
  const words = document.createElement("span");
  words.append(qmKitText(text));
  if (detail) words.append(qmKitText(detail, { muted: true, size: "11px" }));
  label.append(box, words);
  return label;
}

const qmKitPrimary = (text) => QM.button(text, { bg: QM_COLOR_SUCCESS, fg: QM_COLOR_SUCCESS_FG });
const qmKitSecondary = (text) =>
  QM.button(text, { bg: "var(--secondary, transparent)", fg: "var(--secondary-foreground, inherit)", border: true });
const qmKitDanger = (text) => QM.button(text, { bg: QM_COLOR_DANGER, fg: QM_COLOR_DANGER_FG });
const qmKitKey = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .trim();
const qmKitPlace = (location) =>
  location?.startsWith("equipped:")
    ? `worn: ${QM_SLOT_LABELS[location.slice("equipped:".length)] ?? location}`
    : "in the Bag";
const qmKitItemText = (item) => `${item.name}${item.quantity !== 1 ? ` ×${item.quantity}` : ""}`;
const qmKitLocations = () => [
  ["bag", "Bag"],
  ...QM_EQUIP_SLOTS.map((slot) => [`equipped:${slot}`, `Worn: ${QM_SLOT_LABELS[slot] ?? slot}`]),
];
const qmKitError = (error) => qmShowToast(error?.message || String(error), QM_COLOR_DANGER);
const qmKitPieces = (outfit) =>
  Object.values(outfit.slots ?? {})
    .map((snapshot) => snapshot?.name)
    .filter(Boolean);
const qmKitCount = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const qmKitChoices = [
  ["current", "Keep this chat's"],
  ["kit", "Use the kit's"],
  ["both", "Keep both"],
];

// A kit's contents: its counts, opening to the items and outfits.
function qmKitContents(kit) {
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = `${qmKitCount(kit.items.length, "item")}, ${qmKitCount(kit.outfits.length, "outfit")}`;
  Object.assign(summary.style, { fontSize: "12px", cursor: "pointer", color: "var(--muted-foreground, currentcolor)" });
  details.appendChild(summary);
  const list = qmKitList("30vh");
  list.style.padding = "4px 0 0 14px";
  const worn = kit.items.filter((item) => kit.equip && item.location?.startsWith("equipped:"));
  const bag = kit.items.filter((item) => !worn.includes(item));
  if (worn.length > 0)
    list.append(
      qmKitText("Equipped", { muted: true, size: "11px" }),
      ...worn.map((item) => qmKitText(`${qmKitItemText(item)}, ${qmKitPlace(item.location)}`)),
    );
  if (bag.length > 0)
    list.append(qmKitText("Bag", { muted: true, size: "11px" }), ...bag.map((item) => qmKitText(qmKitItemText(item))));
  if (kit.outfits.length > 0) {
    list.append(qmKitText("Outfits", { muted: true, size: "11px" }));
    for (const outfit of kit.outfits) {
      const pieces = qmKitPieces(outfit);
      list.append(qmKitText(pieces.length > 0 ? `${outfit.name}: ${pieces.join(", ")}` : outfit.name));
    }
  }
  if (!kit.equip)
    list.append(qmKitText("Importing adds everything to the Bag, unequipped.", { muted: true, size: "11px" }));
  details.appendChild(list);
  return details;
}

Object.assign(QM.dock, {
  kitsBackdrop: null,
  kitWindowBackdrop: null,
  _kitOfferChecked: null,

  _closeKits() {
    this.kitsBackdrop?.remove();
    this.kitsBackdrop = null;
    this._closeKitWindow();
  },

  _closeKitWindow() {
    this.kitWindowBackdrop?.remove();
    this.kitWindowBackdrop = null;
  },

  // A second window over the Kits list (save, editor, import, offer).
  _openKitWindow(title, children, width = "380px", onClose = null) {
    this._closeKitWindow();
    this.kitWindowBackdrop = this._openDialog({
      title,
      width: "max-w-md",
      panelWidth: width,
      onClose: () => {
        this._closeKitWindow();
        onClose?.();
      },
      children,
    });
    return this.kitWindowBackdrop;
  },

  // The Kits list, the last import's undo, and new kits.
  async _openKits() {
    this._closeKits();
    const container = document.createElement("div");
    Object.assign(container.style, { display: "flex", flexDirection: "column", gap: "8px" });
    container.appendChild(qmKitText("Loading kits…", { muted: true }));
    this.kitsBackdrop = this._openDialog({
      title: "Kits",
      width: "max-w-sm",
      panelWidth: "360px",
      onClose: () => this._closeKits(),
      children: [container],
    });
    const backdrop = this.kitsBackdrop;
    const chatId = QM.state.chatId;
    let kits;
    let undo = null;
    try {
      [{ kits }, { undo }] = await Promise.all([
        QM.kits.list(),
        QM.kits.undoStatus(chatId).catch(() => ({ undo: null })),
      ]);
    } catch (error) {
      container.replaceChildren(qmKitText(error?.message || String(error), { muted: true }));
      return;
    }
    if (this.kitsBackdrop !== backdrop) return;
    const children = [];
    if (undo) {
      const undoButton = qmKitSecondary("Undo kit import");
      undoButton.addEventListener("click", async () => {
        const message = `Put this chat back as it was before you imported ${undo.kitName}? Changes made since then are lost.`;
        if (!(await hostConfirm({ message, tone: "destructive" }))) return;
        const outcome = await QM.state._mutate(QM.kits.undo(chatId));
        if (outcome?.ok) this._openKits();
      });
      children.push(
        qmKitCard(
          qmKitText(`Last import: ${undo.kitName}`, { bold: true }),
          qmKitText("Undo puts this chat back as it was before that import.", { muted: true }),
          qmKitRow(undoButton),
        ),
      );
    }
    children.push(qmKitHeading("Your kits", kits.length));
    if (kits.length === 0) children.push(qmKitText("No kits yet. Make one from this chat's items.", { muted: true }));
    for (const kit of kits) {
      const importButton = qmKitPrimary("Import");
      importButton.addEventListener("click", () => this._openKitImport(kit));
      const editButton = qmKitSecondary("Edit");
      editButton.addEventListener("click", () => this._openKitEditor(kit));
      const exportButton = qmKitSecondary("Export");
      exportButton.addEventListener("click", async () => {
        try {
          const file = await QM.kits.exportFile(kit.id);
          const link = document.createElement("a");
          link.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: "application/json" }));
          link.download = `${kit.name.replace(/[^\w -]+/gu, "").trim() || "kit"}.qmkit.json`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        } catch (error) {
          qmKitError(error);
        }
      });
      const deleteButton = qmKitDanger("Delete");
      deleteButton.addEventListener("click", async () => {
        const message = `Delete the kit ${kit.name}? Chats you imported it into keep their items.`;
        if (!(await hostConfirm({ message, tone: "destructive" }))) return;
        try {
          await QM.kits.remove(kit.id);
          this._openKits();
        } catch (error) {
          qmKitError(error);
        }
      });
      children.push(
        qmKitCard(
          qmKitText(kit.name, { bold: true, size: "13px" }),
          qmKitContents(kit),
          qmKitRow(importButton, editButton, exportButton, deleteButton),
        ),
      );
    }
    const newButton = qmKitPrimary("New kit from this chat…");
    newButton.addEventListener("click", () => this._openKitPicker({ kits }));
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "application/json,.json";
    fileInput.style.display = "none";
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      fileInput.value = "";
      if (!file) return;
      try {
        const { kit } = await QM.kits.importFile(JSON.parse(await file.text()));
        this._openKits();
        qmShowToast(`Kit ${kit.name} added.`, QM_COLOR_SUCCESS);
      } catch (error) {
        qmKitError(error instanceof SyntaxError ? new Error("That file isn't a kit.") : error);
      }
    });
    const importFileButton = qmKitSecondary("Import kit file…");
    importFileButton.addEventListener("click", () => fileInput.click());
    children.push(qmKitRow(newButton, importFileButton), fileInput);
    container.replaceChildren(...children);
  },

  // Picks chat items and outfits for a new kit or an existing one. Nothing is
  // ticked unless `itemIds`/`outfitIds` say so (Add to kit…).
  _openKitPicker({ kits, itemIds = [], outfitIds = [], kitId = "new" }) {
    const items = QM.state.items ?? [];
    const outfits = QM.state.outfits ?? [];
    const picked = new Set([...itemIds, ...outfitIds]);
    const withItems = new Set(outfits.map((outfit) => outfit.id));
    let target = kitId;
    const nameInput = QM.smallInput("input");
    nameInput.type = "text";
    nameInput.placeholder = "Name for the new kit";
    Object.assign(nameInput.style, { width: "100%", boxSizing: "border-box", display: target === "new" ? "" : "none" });
    const targetSelect = qmKitSelect(
      [["new", "A new kit"], ...kits.map((kit) => [kit.id, `Add to ${kit.name}`])],
      target,
      (value) => {
        target = value;
        nameInput.style.display = value === "new" ? "" : "none";
      },
      "Kit",
    );
    const list = qmKitList();
    const all = [...items.map((item) => item.id), ...outfits.map((outfit) => outfit.id)];
    const toggleAll = qmKitSecondary("Select all");
    const render = () => {
      toggleAll.textContent = all.length > 0 && all.every((id) => picked.has(id)) ? "Deselect all" : "Select all";
      const tick = (id, text, detail) =>
        qmKitCheck(
          text,
          picked.has(id),
          (on) => {
            if (on) picked.add(id);
            else picked.delete(id);
            render();
          },
          detail,
        );
      const worn = items.filter((item) => item.location?.startsWith("equipped:"));
      const bag = items.filter((item) => !item.location?.startsWith("equipped:"));
      const nodes = [];
      if (worn.length > 0) {
        nodes.push(
          qmKitHeading("Equipped", worn.length),
          ...worn.map((item) => tick(item.id, qmKitItemText(item), qmKitPlace(item.location))),
        );
      }
      if (bag.length > 0)
        nodes.push(qmKitHeading("Bag", bag.length), ...bag.map((item) => tick(item.id, qmKitItemText(item))));
      if (outfits.length > 0) {
        nodes.push(qmKitHeading("Outfits", outfits.length));
        for (const outfit of outfits) {
          const pieces = qmKitPieces(outfit);
          nodes.push(tick(outfit.id, outfit.name, pieces.length > 0 ? pieces.join(", ") : "No items"));
          if (picked.has(outfit.id) && pieces.length > 0) {
            const choice = qmKitSelect(
              [
                ["with", "With its items"],
                ["without", "The outfit only"],
              ],
              withItems.has(outfit.id) ? "with" : "without",
              (value) => (value === "with" ? withItems.add(outfit.id) : withItems.delete(outfit.id)),
              "Items",
            );
            choice.style.marginLeft = "22px";
            nodes.push(choice);
          }
        }
      }
      if (nodes.length === 0) nodes.push(qmKitText("This chat has no items or outfits yet.", { muted: true }));
      list.replaceChildren(...nodes);
    };
    toggleAll.addEventListener("click", () => {
      const select = !all.every((id) => picked.has(id));
      for (const id of all) {
        if (select) picked.add(id);
        else picked.delete(id);
      }
      render();
    });
    render();
    const save = qmKitPrimary("Save");
    save.addEventListener("click", async () => {
      const chosenItems = new Set(items.filter((item) => picked.has(item.id)).map((item) => item.id));
      const chosenOutfits = outfits.filter((outfit) => picked.has(outfit.id));
      // An outfit saved with its items brings the chat items it holds.
      for (const outfit of chosenOutfits) {
        if (!withItems.has(outfit.id)) continue;
        for (const snapshot of Object.values(outfit.slots ?? {})) {
          const match =
            items.find((item) => item.id === snapshot?.itemId) ??
            items.find((item) => qmKitKey(item.name) === qmKitKey(snapshot?.name));
          if (match) chosenItems.add(match.id);
        }
      }
      if (chosenItems.size === 0 && chosenOutfits.length === 0)
        return qmShowToast("Tick something to save.", QM_COLOR_WARNING);
      const body = { itemIds: [...chosenItems], outfitIds: chosenOutfits.map((outfit) => outfit.id) };
      if (target === "new") {
        body.name = nameInput.value.trim();
        if (!body.name) return qmShowToast("Give the kit a name.", QM_COLOR_WARNING);
        return this._saveKitItems(body, true);
      }
      body.kitId = target;
      this._resolveKitAdd(
        kits.find((candidate) => candidate.id === target),
        body,
        items,
        outfits,
      );
    });
    this._openKitWindow(target === "new" && itemIds.length + outfitIds.length === 0 ? "New kit" : "Add to kit", [
      targetSelect,
      nameInput,
      qmKitRow(toggleAll),
      list,
      save,
    ]);
  },

  // Adding to a kit that already has some of these by name: what to keep.
  // Exact matches need no choice.
  _resolveKitAdd(kit, body, items, outfits) {
    const choices = {};
    const rows = [];
    for (const id of body.itemIds) {
      const item = items.find((candidate) => candidate.id === id);
      const existing = kit.items.find((candidate) => qmKitKey(candidate.name) === qmKitKey(item.name));
      if (!existing) continue;
      const same =
        existing.description === (item.description ?? "") &&
        existing.quantity === item.quantity &&
        (!kit.equip || existing.location === item.location);
      if (same) {
        choices[id] = "kit";
        continue;
      }
      choices[id] = "chat";
      rows.push(
        qmKitCard(
          qmKitText(item.name, { bold: true }),
          qmKitText(
            `In the kit: ${qmKitItemText(existing)}, ${qmKitPlace(existing.location)}${existing.description ? `. ${existing.description}` : ""}`,
            {
              muted: true,
            },
          ),
          qmKitText(
            `In this chat: ${qmKitItemText(item)}, ${qmKitPlace(item.location)}${item.description ? `. ${item.description}` : ""}`,
            {
              muted: true,
            },
          ),
          qmKitSelect(
            [
              ["chat", "Use this chat's"],
              ["kit", "Keep the kit's"],
              ["both", "Keep both"],
            ],
            "chat",
            (value) => (choices[id] = value),
            "Choice",
          ),
        ),
      );
    }
    for (const id of body.outfitIds) {
      const outfit = outfits.find((candidate) => candidate.id === id);
      if (!kit.outfits.some((candidate) => qmKitKey(candidate.name) === qmKitKey(outfit.name))) continue;
      choices[id] = "chat";
      rows.push(
        qmKitCard(
          qmKitText(`Outfit: ${outfit.name}`, { bold: true }),
          qmKitText("The kit has an outfit with this name.", { muted: true }),
          qmKitSelect(
            [
              ["chat", "Use this chat's"],
              ["kit", "Keep the kit's"],
              ["both", "Keep both"],
            ],
            "chat",
            (value) => (choices[id] = value),
            "Choice",
          ),
        ),
      );
    }
    body.choices = choices;
    if (rows.length === 0) return this._saveKitItems(body, false);
    const save = qmKitPrimary("Save to kit");
    save.addEventListener("click", () => this._saveKitItems(body, false));
    const cancel = qmKitSecondary("Cancel");
    cancel.addEventListener("click", () => this._closeKitWindow());
    this._openKitWindow(`Add to ${kit.name}`, [
      qmKitText(
        `${kit.name} already has ${rows.length === 1 ? "this item" : `${rows.length} of these`}, with different details. Choose what to keep.`,
      ),
      ...rows,
      qmKitRow(save, cancel),
    ]);
  },

  async _saveKitItems(body, openEditor) {
    try {
      const { kit } = await QM.kits.save(QM.state.chatId, body);
      this._closeKitWindow();
      if (openEditor) return this._openKitEditor(kit);
      qmShowToast(`Saved to ${kit.name}.`, QM_COLOR_SUCCESS);
      if (this.kitsBackdrop) this._openKits();
    } catch (error) {
      qmKitError(error);
    }
  },

  // Add to kit… from an item's or outfit's ⋯ menu.
  async _openAddToKit(ids) {
    let kits;
    try {
      kits = (await QM.kits.list()).kits;
    } catch (error) {
      return qmKitError(error);
    }
    this._openKitPicker({ kits, ...ids, kitId: kits[0]?.id ?? "new" });
  },

  // Name, the equip setting, who it's for, items and outfits.
  async _openKitEditor(kit) {
    const draft = {
      name: kit.name,
      equip: kit.equip !== false,
      links: kit.links.map((link) => ({ ...link })),
      items: kit.items.map((item) => ({ ...item })),
      outfits: kit.outfits.map((outfit) => ({ ...outfit })),
    };
    const body = document.createElement("div");
    Object.assign(body.style, { display: "flex", flexDirection: "column", gap: "8px" });
    body.appendChild(qmKitText("Loading…", { muted: true }));
    const backdrop = this._openKitWindow(`Edit ${kit.name}`, [body], "400px");
    let cards = { personas: [], characters: [] };
    try {
      cards = await QM.kits.cards();
    } catch (error) {
      qmKitError(error);
    }
    if (this.kitWindowBackdrop !== backdrop) return;
    let filter = "";
    const render = () => {
      const nameInput = QM.smallInput("input");
      nameInput.type = "text";
      nameInput.value = draft.name;
      Object.assign(nameInput.style, { width: "100%", boxSizing: "border-box" });
      nameInput.addEventListener("input", () => (draft.name = nameInput.value));

      const equip = qmKitSelect(
        [
          ["equip", "Importing equips items as saved"],
          ["bag", "Importing adds items to the Bag, unequipped"],
        ],
        draft.equip ? "equip" : "bag",
        (value) => (draft.equip = value === "equip"),
        "Importing",
      );

      const search = QM.smallInput("input");
      search.type = "text";
      search.placeholder = "Search…";
      search.value = filter;
      Object.assign(search.style, { width: "100%", boxSizing: "border-box" });
      const cardList = qmKitList("26vh");
      const linked = (card) => draft.links.some((link) => link.id === card.id && link.library === card.library);
      const paintCards = () => {
        const nodes = [];
        for (const [heading, list] of [
          ["Personas", cards.personas],
          ["Characters", cards.characters],
        ]) {
          const shown = list.filter((card) => !filter || card.name.toLowerCase().includes(filter.toLowerCase()));
          if (shown.length === 0) continue;
          nodes.push(qmKitText(heading, { muted: true, size: "11px" }));
          for (const card of shown) {
            const label = document.createElement("label");
            Object.assign(label.style, {
              display: "flex",
              gap: "8px",
              alignItems: "center",
              fontSize: "12px",
              cursor: "pointer",
              padding: "2px 0",
            });
            const box = document.createElement("input");
            box.type = "checkbox";
            box.checked = linked(card);
            box.addEventListener("change", () => {
              draft.links = draft.links.filter((link) => !(link.id === card.id && link.library === card.library));
              if (box.checked) draft.links.push({ id: card.id, library: card.library });
            });
            const avatar = document.createElement(card.avatar ? "img" : "span");
            Object.assign(avatar.style, {
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              objectFit: "cover",
              flexShrink: "0",
              background: "var(--muted, rgba(128,128,128,0.2))",
            });
            if (card.avatar) {
              avatar.alt = "";
              avatar.src = card.avatar;
            }
            label.append(box, avatar, document.createTextNode(card.name));
            nodes.push(label);
          }
        }
        cardList.replaceChildren(...(nodes.length > 0 ? nodes : [qmKitText("No one found.", { muted: true })]));
      };
      search.addEventListener("input", () => {
        filter = search.value;
        paintCards();
      });
      paintCards();

      const itemCard = (item) => {
        const name = QM.smallInput("input");
        name.type = "text";
        name.value = item.name;
        name.placeholder = "Name";
        name.style.flex = "1";
        name.addEventListener("input", () => (item.name = name.value));
        const quantity = QM.smallInput("input");
        quantity.type = "number";
        quantity.min = "0";
        quantity.value = String(item.quantity ?? 1);
        quantity.title = "Quantity";
        quantity.style.width = "60px";
        quantity.addEventListener("input", () => (item.quantity = Number(quantity.value)));
        const remove = qmKitDanger("×");
        remove.title = "Remove from the kit";
        remove.addEventListener("click", () => {
          draft.items.splice(draft.items.indexOf(item), 1);
          render();
        });
        const description = QM.smallInput("input");
        description.type = "text";
        description.placeholder = "Description";
        description.value = item.description ?? "";
        description.addEventListener("input", () => (item.description = description.value));
        return qmKitCard(
          qmKitRow(name, quantity, remove),
          description,
          qmKitSelect(qmKitLocations(), item.location ?? "bag", (value) => (item.location = value), "Where"),
        );
      };
      const worn = draft.items.filter((item) => item.location?.startsWith("equipped:"));
      const bag = draft.items.filter((item) => !item.location?.startsWith("equipped:"));
      const addItem = qmKitSecondary("Add item");
      addItem.addEventListener("click", () => {
        draft.items.push({ name: "", description: "", quantity: 1, location: "bag", favorite: false });
        render();
      });
      const outfitCards = draft.outfits.map((outfit) => {
        const remove = qmKitDanger("×");
        remove.title = "Remove from the kit";
        remove.addEventListener("click", () => {
          draft.outfits.splice(draft.outfits.indexOf(outfit), 1);
          render();
        });
        const name = QM.smallInput("input");
        name.type = "text";
        name.value = outfit.name;
        name.style.flex = "1";
        name.addEventListener("input", () => (outfit.name = name.value));
        const pieces = qmKitPieces(outfit);
        return qmKitCard(
          qmKitRow(name, remove),
          qmKitText(pieces.length > 0 ? pieces.join(", ") : "No items", { muted: true, size: "11px" }),
        );
      });
      const save = qmKitPrimary("Save kit");
      save.addEventListener("click", async () => {
        if (!draft.name.trim()) return qmShowToast("Give the kit a name.", QM_COLOR_WARNING);
        if (draft.items.some((item) => !item.name.trim()))
          return qmShowToast("Every item needs a name.", QM_COLOR_WARNING);
        save.disabled = true;
        try {
          await QM.kits.update(kit.id, draft);
          this._closeKitWindow();
          if (this.kitsBackdrop) this._openKits();
          else qmShowToast(`Kit ${draft.name} saved.`, QM_COLOR_SUCCESS);
        } catch (error) {
          save.disabled = false;
          qmKitError(error);
        }
      });
      body.replaceChildren(
        qmKitHeading("Name"),
        nameInput,
        equip,
        qmKitHeading("Offer this kit to", draft.links.length),
        qmKitText("When you play one of them, the dock offers this kit.", { muted: true, size: "11px" }),
        search,
        cardList,
        ...(worn.length > 0 ? [qmKitHeading("Equipped", worn.length), ...worn.map(itemCard)] : []),
        qmKitHeading("Bag", bag.length),
        ...bag.map(itemCard),
        addItem,
        ...(outfitCards.length > 0 ? [qmKitHeading("Outfits", outfitCards.length), ...outfitCards] : []),
        save,
      );
    };
    render();
  },

  // The kit and what an import changes, with the choices. `onDone` runs
  // after an import or Cancel (the offer's next kit).
  async _openKitImport(kit, onDone = null) {
    const chatId = QM.state.chatId;
    const body = document.createElement("div");
    Object.assign(body.style, { display: "flex", flexDirection: "column", gap: "6px" });
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      onDone?.();
    };
    const dialog = this._openKitWindow(`Import ${kit.name}`, [body], "420px", finish);
    body.appendChild(qmKitText("Reading the kit…", { muted: true }));
    let preview;
    try {
      preview = await QM.kits.preview(chatId, kit.id);
    } catch (error) {
      body.replaceChildren(qmKitText(error?.message || String(error), { muted: true }));
      return;
    }
    if (this.kitWindowBackdrop !== dialog || QM.state.chatId !== chatId) return;
    const { plan } = preview;
    const kitItem = (id) => preview.kit.items.find((item) => item.id === id);
    const chatItems = QM.state.items ?? [];
    const chatItem = (id) => chatItems.find((item) => item.id === id);
    const empty = chatItems.length === 0 && (QM.state.outfits ?? []).length === 0;
    const choices = { items: {}, slots: {}, outfits: {} };
    const remove = new Set();
    const place = (item) => (preview.kit.equip ? `, ${qmKitPlace(item.location)}` : "");
    const details = (item) => `${qmKitItemText(item)}${place(item)}${item.description ? `. ${item.description}` : ""}`;
    const nodes = [];
    const newItems = plan.items.filter((entry) => entry.status === "new").map((entry) => kitItem(entry.kitItemId));
    const sameCount = plan.items.filter((entry) => entry.status === "same").length;
    const conflicts = plan.items.filter((entry) => entry.status === "conflict");
    if (!preview.kit.equip)
      nodes.push(qmKitText("This kit adds its items to the Bag, unequipped.", { muted: true, size: "11px" }));
    if (newItems.length > 0) {
      nodes.push(qmKitHeading(empty ? "Items" : "New", newItems.length));
      const list = qmKitList("22vh");
      list.append(...newItems.map((item) => qmKitText(`${qmKitItemText(item)}${place(item)}`)));
      nodes.push(list);
    }
    if (sameCount > 0) {
      nodes.push(
        qmKitText(
          sameCount === 1
            ? "1 item is already here, the same, and stays as it is."
            : `${sameCount} items are already here, the same, and stay as they are.`,
          {
            muted: true,
            size: "11px",
          },
        ),
      );
    }
    if (conflicts.length > 0) {
      nodes.push(qmKitHeading("Different here", conflicts.length));
      for (const entry of conflicts) {
        const fromKit = kitItem(entry.kitItemId);
        const current = chatItem(entry.itemId);
        nodes.push(
          qmKitCard(
            qmKitText(fromKit.name, { bold: true }),
            qmKitText(`This chat: ${current ? details(current) : "?"}`, { muted: true }),
            qmKitText(`Kit: ${details(fromKit)}`, { muted: true }),
            qmKitSelect(qmKitChoices, "current", (value) => (choices.items[entry.kitItemId] = value), "Choice"),
          ),
        );
      }
    }
    if (plan.slots.length > 0) {
      nodes.push(qmKitHeading("Slot clashes", plan.slots.length));
      for (const entry of plan.slots) {
        nodes.push(
          qmKitCard(
            qmKitText(
              `${QM_SLOT_LABELS[entry.slot] ?? entry.slot}: ${chatItem(entry.itemId)?.name ?? "?"} or ${kitItem(entry.kitItemId)?.name ?? "?"}`,
            ),
            qmKitSelect(
              [
                ["current", "Keep what's worn"],
                ["kit", "Wear the kit's"],
              ],
              "current",
              (value) => (choices.slots[entry.slot] = value),
              "Slot",
            ),
          ),
        );
      }
    }
    const summary = qmKitText("", { muted: true, size: "11px" });
    const renderSummary = () => {
      const names = [...remove].map((id) => chatItem(id)?.name ?? id);
      summary.textContent = names.length > 0 ? `Removes from this chat: ${names.join(", ")}.` : "";
    };
    if (plan.chatOnly.length > 0 && !empty) {
      nodes.push(
        qmKitHeading("Only in this chat", plan.chatOnly.length),
        qmKitText("These stay. Tick any you want removed.", { muted: true, size: "11px" }),
      );
      const list = qmKitList("22vh");
      const boxes = plan.chatOnly.map((id) => {
        const item = chatItem(id);
        const check = qmKitCheck(item ? `${qmKitItemText(item)}, ${qmKitPlace(item.location)}` : id, false, (on) => {
          if (on) remove.add(id);
          else remove.delete(id);
          renderSummary();
        });
        list.appendChild(check);
        return check.querySelector("input");
      });
      nodes.push(list);
      if (boxes.length > 1) {
        const toggle = qmKitSecondary("Select all");
        toggle.addEventListener("click", () => {
          const select = remove.size < boxes.length;
          plan.chatOnly.forEach((id, index) => {
            boxes[index].checked = select;
            if (select) remove.add(id);
            else remove.delete(id);
          });
          toggle.textContent = select ? "Deselect all" : "Select all";
          renderSummary();
        });
        nodes.push(qmKitRow(toggle));
      }
    }
    const outfitEntries = plan.outfits.filter((entry) => entry.status !== "same");
    if (outfitEntries.length > 0) {
      nodes.push(qmKitHeading("Outfits", outfitEntries.length));
      for (const entry of outfitEntries) {
        const outfit = preview.kit.outfits.find((candidate) => candidate.id === entry.kitOutfitId);
        const pieces = qmKitPieces(outfit);
        const detail = qmKitText(pieces.length > 0 ? pieces.join(", ") : "No items", { muted: true, size: "11px" });
        if (entry.status === "new") nodes.push(qmKitCard(qmKitText(outfit.name), detail));
        else {
          nodes.push(
            qmKitCard(
              qmKitText(`${outfit.name}: this chat's is different`),
              detail,
              qmKitSelect(qmKitChoices, "current", (value) => (choices.outfits[entry.kitOutfitId] = value), "Outfit"),
            ),
          );
        }
      }
    }
    if (newItems.length === 0 && conflicts.length === 0 && outfitEntries.length === 0 && plan.chatOnly.length === 0) {
      nodes.push(
        qmKitText(sameCount > 0 ? "Everything in this kit is already here." : "This kit is empty.", { muted: true }),
      );
    }
    const run = async (mode) => {
      const outcome = await QM.state._mutate(QM.kits.apply(chatId, kit.id, { ...choices, mode, remove: [...remove] }));
      if (!outcome?.ok || this.kitWindowBackdrop !== dialog) return;
      const { added, changed, removed, outfitsAdded } = outcome.result.report;
      const parts = [
        added && `${qmKitCount(added, "item")} added`,
        changed && `${changed} changed`,
        removed && `${removed} removed`,
        outfitsAdded && `${qmKitCount(outfitsAdded, "outfit")} added`,
      ].filter(Boolean);
      const undo = qmKitSecondary("Undo kit import");
      const close = qmKitPrimary("Close");
      close.addEventListener("click", () => {
        this._closeKitWindow();
        finish();
      });
      undo.addEventListener("click", async () => {
        undo.disabled = true;
        const restored = await QM.state._mutate(QM.kits.undo(chatId));
        if (restored?.ok) body.replaceChildren(qmKitText("The import was undone."), qmKitRow(close));
      });
      body.replaceChildren(
        qmKitText(parts.length > 0 ? `Imported: ${parts.join(", ")}.` : "Nothing needed changing.", { bold: true }),
        qmKitText("You can still undo this from Kits… until your next kit import.", { muted: true, size: "11px" }),
        qmKitRow(close, undo),
      );
    };
    const cancel = qmKitSecondary("Cancel");
    cancel.addEventListener("click", () => {
      this._closeKitWindow();
      finish();
    });
    let buttons;
    if (empty) {
      const importButton = qmKitPrimary("Import");
      importButton.addEventListener("click", () => run("merge"));
      buttons = qmKitRow(importButton, cancel);
    } else {
      const merge = qmKitPrimary("Merge and keep existing items");
      merge.addEventListener("click", async () => {
        if (
          remove.size > 0 &&
          !(await hostConfirm({ message: `${summary.textContent} Import ${kit.name}?`, tone: "destructive" }))
        )
          return;
        run("merge");
      });
      const replace = qmKitDanger("Replace entire inventory");
      replace.addEventListener("click", async () => {
        const message = `Replace removes all ${qmKitCount(chatItems.length, "item")} and ${qmKitCount((QM.state.outfits ?? []).length, "outfit")} in this chat, then adds ${kit.name}. Undo kit import can bring them back.`;
        if (await hostConfirm({ message, tone: "destructive" })) run("replace");
      });
      buttons = qmKitRow(merge, replace, cancel);
    }
    body.replaceChildren(...nodes, summary, buttons);
  },

  // When the dock opens in a chat: offers the played card's linked kits, one
  // line each, and asks once when who you play changed in a chat with items.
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
    if (QM.state.chatId !== chatId || !this.isOpenFlag) return;
    if (offer.kits.length === 0 && !offer.playerChanged) {
      if (offer.unrecorded) QM.kits.dismiss(chatId, []).catch(() => {});
      return;
    }
    const kits = (await QM.kits.list().catch(() => ({ kits: [] }))).kits.filter((kit) =>
      offer.kits.some((entry) => entry.id === kit.id),
    );
    const body = document.createElement("div");
    Object.assign(body.style, { display: "flex", flexDirection: "column", gap: "8px" });
    const reopen = () => {
      if (kits.length === 0 || QM.state.chatId !== chatId) return;
      this._openKitWindow("Kits", [body], "360px");
      paint(false);
    };
    const paint = (playerChanged) => {
      const nodes = [];
      if (playerChanged) {
        const keep = qmKitSecondary("Keep them");
        keep.addEventListener("click", () => {
          QM.kits.dismiss(chatId, []).catch(qmKitError);
          if (kits.length === 0) this._closeKitWindow();
          else paint(false);
        });
        const reset = qmKitDanger("Reset inventory");
        reset.addEventListener("click", async () => {
          const message =
            "Remove every item and outfit from this chat? Restore inventory in Settings can bring them back.";
          if (!(await hostConfirm({ message, tone: "destructive" }))) return;
          await QM.state._mutate(QM.kits.reset(chatId));
          QM.kits.dismiss(chatId, []).catch(() => {});
          if (kits.length === 0) this._closeKitWindow();
          else paint(false);
        });
        nodes.push(
          qmKitCard(
            qmKitText("You're playing someone else now", { bold: true }),
            qmKitText("This chat still has the items and outfits from before. Keep them, or start fresh?", {
              muted: true,
            }),
            qmKitRow(keep, reset),
          ),
        );
      }
      if (kits.length > 0) {
        nodes.push(qmKitHeading("Kits for who you're playing", kits.length));
        if (offer.empty && !playerChanged)
          nodes.push(qmKitText("This chat has no items yet.", { muted: true, size: "11px" }));
        for (const kit of [...kits]) {
          const importButton = qmKitPrimary("Import");
          importButton.addEventListener("click", () => {
            QM.kits.dismiss(chatId, [kit.id]).catch(() => {});
            kits.splice(kits.indexOf(kit), 1);
            this._openKitImport(kit, reopen);
          });
          const notNow = qmKitSecondary("Not now");
          notNow.addEventListener("click", () => {
            QM.kits.dismiss(chatId, [kit.id]).catch(qmKitError);
            kits.splice(kits.indexOf(kit), 1);
            if (kits.length === 0) this._closeKitWindow();
            else paint(false);
          });
          nodes.push(
            qmKitCard(qmKitText(kit.name, { bold: true }), qmKitContents(kit), qmKitRow(importButton, notNow)),
          );
        }
      }
      body.replaceChildren(...nodes);
    };
    this._openKitWindow("Kits", [body], "360px");
    paint(offer.playerChanged);
  },

  // Settings → Data: Reset inventory, as in a new chat.
  _buildResetInventoryRow() {
    const row = document.createElement("div");
    Object.assign(row.style, { display: "flex", alignItems: "center", gap: "10px" });
    const description = document.createElement("span");
    description.textContent = "Remove every item and outfit, as in a new chat. Settings stay.";
    Object.assign(description.style, { fontSize: "11px", color: "var(--muted-foreground, inherit)", flex: "1" });
    const button = qmKitDanger("Reset inventory");
    button.addEventListener("click", async () => {
      const message = "Remove every item and outfit from this chat? Restore inventory can bring them back.";
      if (!(await hostConfirm({ message, tone: "destructive" }))) return;
      await QM.state._mutate(QM.kits.reset(QM.state.chatId));
    });
    row.append(description, button);
    return row;
  },
});
