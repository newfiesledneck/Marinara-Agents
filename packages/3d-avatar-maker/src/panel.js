// The maker's controls: tabs of sliders, lists and colours, built from the look as filled in (looks.js
// checkLook) and what the kit has for the body (avatar.js avatarChoices). Every control says what it
// changes, and each change goes out through `onChange(patch, { rebuild })`: a patch of the look (a part of
// `shape`, `colours` and the like is merged, not replaced; `undefined` clears a choice).
import {
  BARE,
  BUILT_IN_PRESETS,
  CLOTH_COLOURS,
  EYE_COLOURS,
  EYE_PICTURES,
  HAIR_COLOURS,
  REALISTIC,
  REALISTIC_BEARDS,
  REALISTIC_BLENDS,
  REALISTIC_CLOTHES,
  REALISTIC_FABRICS,
  REALISTIC_GARMENTS,
  REALISTIC_SLOTS,
  garmentPreset,
  optionsOf,
  wornOptions,
  REALISTIC_BROWS,
  REALISTIC_FLUSH_USUAL,
  REALISTIC_HAIR,
  REALISTIC_SHAPES,
  HEIGHTS,
  MAKEUP_LAYERS,
  MAKEUP_PRESETS,
  makeupPreset,
  NAIL_COLOURS,
  STUBBLE,
  STUBBLE_DENSITY,
  TINT,
} from "./looks.js";
import { PHYSICS_AMOUNT, PHYSICS_PARTS, physicsOf } from "./physics.js";
import { hexNumber, hexText } from "./util.js";

/** The terms a VRM file carries (exporter.js vrmTerms), in the words Marinara Engine's 3D Avatars agent shows. */
const TERM_LISTS = {
  avatarPermission: [
    ["onlyAuthor", "Only the author"],
    ["onlySeparatelyLicensedPerson", "Only people the author allows"],
    ["everyone", "Anyone"],
  ],
  commercialUsage: [
    ["personalNonProfit", "Personal use, not for money"],
    ["personalProfit", "Personal use, including for money"],
    ["corporation", "Any use, including by companies"],
  ],
  sharing: [
    ["none", "Don't share it or change it"],
    ["share", "May share it as it is"],
    ["change", "May change it, but not share the changed one"],
    ["changeAndShare", "May change it and share the changed one"],
  ],
  creditNotation: [
    ["required", "Required"],
    ["unnecessary", "Not needed"],
  ],
};
const TERM_FLAGS = [
  ["allowExcessivelyViolentUsage", "excessively violent use"],
  ["allowExcessivelySexualUsage", "excessively sexual use"],
  ["allowPoliticalOrReligiousUsage", "political or religious use"],
  ["allowAntisocialOrHateUsage", "hateful or antisocial use"],
];

export const TABS = [
  ["start", "Start"],
  ["generate", "Generate"],
  ["body", "Body"],
  ["face", "Face"],
  ["skin", "Skin and eyes"],
  ["hair", "Hair"],
  ["clothes", "Clothes"],
  ["save", "Save"],
];

/** A DOM element: h("div", { class: "row", onclick }, child, "text", …). */
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) element.addEventListener(key.slice(2), value);
    else if (key === "class") element.className = value;
    else if (key in element && key !== "list") element[key] = value;
    else element.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat())
    if (child !== null && child !== undefined && child !== false) element.append(child);
  return element;
}

let ids = 0;
const nextId = () => `am-${++ids}`;

/** A labelled row: the name on the left, the control (and a line under it) on the right. */
function row(name, control, says = "") {
  const id = control.id || (control.id = nextId());
  return h(
    "div",
    { class: "row" },
    h("label", { class: "name", htmlFor: id, title: says || undefined }, name),
    h("div", {}, control, says ? h("div", { class: "ends" }, h("span", {}, says)) : null),
  );
}

function select(options, value, onPick, label) {
  const control = h("select", { "aria-label": label, onchange: () => onPick(control.value) });
  for (const [key, text] of options) control.append(new Option(text, key, false, key === value));
  return control;
}

/**
 * A slider on a track from `least` to `most`, with what its ends are under it. `onInput` hears every move
 * (the figure follows the thumb), with the value the look keeps.
 */
function slider({ name, says, ends, least, most, step = 0.01, at, onInput }) {
  const id = nextId();
  const control = h("input", {
    id,
    type: "range",
    min: least,
    max: most,
    step,
    value: at,
    "aria-describedby": `${id}-says`,
    oninput: () => onInput(Number(control.value)),
  });
  return h(
    "div",
    { class: "row" },
    h("label", { class: "name", htmlFor: id, title: says }, name),
    h(
      "div",
      {},
      control,
      h("div", { class: "ends", id: `${id}-says` }, h("span", {}, ends?.[0] ?? ""), h("span", {}, ends?.[1] ?? "")),
    ),
  );
}

/** Round swatches to pick a colour from `list` ([hex, label]), and a colour of one's own beside them. */
function colours(name, list, current, onPick, says = "") {
  const box = h("div", { class: "swatches", role: "group", "aria-label": name });
  for (const [hex, label] of list)
    box.append(
      h("button", {
        class: "swatch",
        type: "button",
        title: label,
        "aria-label": `${name}: ${label}`,
        "aria-pressed": String(hex === current),
        style: `background:${hexText(hex)}`,
        onclick: () => onPick(hex, true),
      }),
    );
  const own = h("input", {
    type: "color",
    value: hexText(current ?? list[0]?.[0] ?? 0x808080),
    title: `${name}: a colour of your own`,
    "aria-label": `${name}: a colour of your own`,
    oninput: () => onPick(hexNumber(own.value), false),
  });
  box.append(own);
  return h(
    "div",
    { class: "row" },
    h("span", { class: "name", title: says || undefined }, name),
    h("div", {}, box, says ? h("div", { class: "ends" }, h("span", {}, says)) : null),
  );
}

const group = (title, says, ...children) =>
  h("section", { class: "group" }, h("h2", {}, title), says ? h("p", { class: "says" }, says) : null, ...children);

/**
 * The panel: { element, render(info), setStatus(text, bad) }. `info` is { look (as chosen), filled (every
 * field filled in), choices (what the kit has for this body), tab, exported (the last export's numbers) }.
 * `actions` are the Save tab's and the header's doings: { onChange, onTab, onNew, onOpen, onSaveLook,
 * onExport }.
 */
export function createPanel(actions) {
  const tabs = h("div", { class: "tabs", role: "tablist", "aria-label": "Avatar sections" });
  const body = h("div", { class: "body", role: "tabpanel", tabIndex: 0 });
  const element = h("section", { class: "panel", "aria-label": "Avatar controls" }, tabs, body);
  let status = { text: "", bad: false };
  let statusLine = null;

  // (`redraw` false: the control that changed stays as it is, so a slider being dragged keeps the pointer.)
  const change = (patch, redraw = true) => actions.onChange(patch, { redraw });

  /** The stubble painted on the skin (looks.js STUBBLE): its shape, and once there is one, its colour and density. */
  const stubbleRows = (filled) => {
    const stubble = filled.stubble;
    const rows = [
      row(
        "Stubble",
        select(
          [[BARE, "None"], ...STUBBLE.map(([value, label]) => [value, label])],
          stubble?.shape ?? BARE,
          (value) =>
            change({ stubble: value === BARE ? undefined : { density: STUBBLE_DENSITY, ...stubble, shape: value } }),
          "Stubble",
        ),
        "Short facial hair painted on the skin, alone or under a beard: light or heavy stubble, a moustache or goatee shadow, or a close-cropped beard.",
      ),
    ];
    if (!stubble) return rows;
    let now = stubble;
    rows.push(
      colours(
        "Stubble colour",
        HAIR_COLOURS,
        stubble.colour ?? filled.hairColour,
        (hex, redraw) => {
          now = { ...now, colour: hex };
          change({ stubble: now }, redraw);
        },
        "Its colour. Left alone, it's the hair's.",
      ),
      slider({
        name: "Stubble density",
        says: "How many hairs there are, from a few to many.",
        ends: ["Sparse", "Dense"],
        least: 0,
        most: 1,
        at: stubble.density,
        onInput: (value) => {
          now = { ...now, density: value };
          change({ stubble: now }, false);
        },
      }),
    );
    if (stubble.colour !== undefined) {
      const { colour: _colour, ...rest } = stubble;
      rows.push(
        h("button", { type: "button", onclick: () => change({ stubble: rest }) }, "Stubble in the hair's colour"),
      );
    }
    return rows;
  };

  /** The makeup's controls (looks.js MAKEUP_LAYERS): a preset, then each layer's colour and strength. */
  const makeupGroup = (look, filled) =>
    group(
      "Makeup",
      "On any skin. Each layer is a colour and a strength; at none, the skin is as it is.",
      row(
        "Preset",
        select(
          [["", "Choose one…"], ["none", "No makeup"], ...MAKEUP_PRESETS.map(([value, label]) => [value, label])],
          "",
          (value) => {
            if (!value) return;
            const { makeup, lips } = makeupPreset(value);
            change({ makeup: { $set: makeup }, colours: { lips } });
          },
          "Makeup preset",
        ),
        "Ready-made makeup. It sets every layer below, which stay adjustable.",
      ),
      ...MAKEUP_LAYERS.flatMap(([layer, label, says, list, usual]) => {
        // (The lipstick's colour is the lips' colour, colours.lips; its strength is makeup.lipstick.)
        const lipstick = layer === "lipstick";
        const colour = lipstick ? look.colours?.lips : filled.makeup[layer]?.colour;
        const amount =
          colour === undefined ? 0 : lipstick ? (filled.makeup.lipstick?.amount ?? 1) : filled.makeup[layer].amount;
        const set = (hex, strength) =>
          lipstick
            ? {
                colours: { lips: strength ? hex : undefined },
                makeup: { lipstick: strength && strength < 1 ? { amount: strength } : undefined },
              }
            : { makeup: { [layer]: strength ? { colour: hex, amount: strength } : undefined } };
        // (The colour and strength as they are now: a slider being dragged doesn't redraw the panel.)
        let now = { hex: colour ?? list[0][0], strength: amount };
        const strength = slider({
          name: `${label} strength`,
          says: `How strongly the ${label.toLowerCase()} shows, from none to full.`,
          ends: ["None", "Full"],
          least: 0,
          most: 1,
          at: amount,
          onInput: (value) => {
            now = { ...now, strength: value };
            change(set(now.hex, value), false);
          },
        });
        return [
          colours(
            label,
            list,
            colour,
            (hex, redraw) => {
              // (Picking a colour while there's none puts it on at its usual strength.)
              const was = now.strength;
              now = { hex, strength: was || usual };
              change(set(hex, now.strength), redraw || !was);
            },
            says,
          ),
          strength,
        ];
      }),
      h(
        "button",
        { type: "button", onclick: () => change({ makeup: undefined, colours: { lips: undefined } }) },
        "No makeup (the skin's own lips)",
      ),
    );

  /** The nails' colour, and back to the skin's own: the rows every body's Nails group ends with. */
  const nailColourRows = (filled) => [
    colours(
      "Nails",
      NAIL_COLOURS,
      filled.colours.nails,
      (hex, redraw) => change({ colours: { nails: hex } }, redraw),
      "Finger and toe nails.",
    ),
    h(
      "button",
      { type: "button", onclick: () => change({ colours: { nails: undefined } }) },
      "Back to the skin's own nails",
    ),
  ];

  /**
   * A tab's sliders of the Realistic body, a group for each group its list names (looks.js REALISTIC_SHAPES),
   * in the list's order. The first says how the sliders read.
   */
  const realGroups = (tab, filled) => {
    const groups = new Map();
    for (const entry of REALISTIC_SHAPES.filter((each) => each[2] === tab))
      groups.set(entry[6], [...(groups.get(entry[6]) ?? []), entry]);
    return [...groups].map(([title, entries], at) =>
      group(
        title,
        at
          ? ""
          : "A slider with two ends has the model's own shape in the middle; the others start at the left. Sliders can be mixed freely.",
        ...entries.map((entry) => realSlider(entry, filled)),
      ),
    );
  };

  /** One of the Realistic body's sliders (looks.js REALISTIC_SHAPES). */
  const realSlider = ([key, label, , says, ends, both], filled) =>
    slider({
      name: label,
      says,
      ends,
      least: both ? -1 : 0,
      most: 1,
      at: filled.realShape?.[key] ?? 0,
      onInput: (at) => change({ realShape: { [key]: at } }, false),
    });

  /**
   * The controls for the parts that move on springs (physics.js), for any body: for each of `parts` (the
   * look's fields: "hair", "bust", "butt", "skirt") a tick box that makes it move or leaves it still, and while it
   * moves a slider for how far, with the amount it's made with in the middle.
   */
  const movement = (filled, parts) =>
    parts.flatMap((part) => {
      const [, name, says] = PHYSICS_PARTS.find(([field]) => field === part);
      let now = (filled.physics ?? physicsOf(filled))[part];
      const set = (value, redraw) => {
        now = { ...now, ...value };
        change({ physics: { [part]: now } }, redraw);
      };
      return [
        h(
          "label",
          { class: "check" },
          h("input", {
            type: "checkbox",
            checked: now.on,
            onchange: (event) => set({ on: event.target.checked }, true),
          }),
          ` ${name} on springs. ${says} Unticked, nothing of this moves, and the spring bones for it are left out of the avatar and its saved file.`,
        ),
        now.on
          ? slider({
              name: `${name}: how far`,
              says: `How far it moves. The spring that holds it is that many times as soft, so at the right end it moves about twice as far and at the left end it is held still. In a saved VRM too.`,
              ends: ["Held still", "Twice as far"],
              least: PHYSICS_AMOUNT[0],
              most: PHYSICS_AMOUNT[1],
              at: now.amount,
              onInput: (amount) => set({ amount }, false),
            })
          : null,
      ];
    });

  /**
   * The Realistic body's tabs, in place of the other bodies' (the Start, Generate and Save tabs are shared):
   * its own sliders, its skin's tone and its hair. It has no clothes yet, and says so.
   */
  const realistic = {
    body: ({ look, filled }) => [
      group(
        "Body",
        "",
        middleSlider({
          name: "Height",
          says: "The whole figure, taller or shorter.",
          ends: ["Short", "Tall"],
          least: HEIGHTS[0],
          most: HEIGHTS[1],
          at: filled.height,
          onInput: (value) => change({ height: value }, false),
        }),
      ),
      ...realGroups("body", filled),
      group(
        "Movement",
        "The bust and the buttocks move a little as the body does, in the preview and in a saved VRM. A build has a bust to move once it stands out: a female build, or the Breast size slider on any build.",
        ...movement(filled, ["bust", "butt"]),
      ),
    ],
    face: ({ filled }) => [...realGroups("face", filled)],
    skin: ({ look, filled }) => [
      group(
        "Skin",
        "This body has a light skin and a dark one; the slider blends between them. More skins come later.",
        slider({
          name: "Skin tone",
          says: "From the light skin to the dark one.",
          ends: ["Light", "Dark"],
          least: 0,
          most: 1,
          at: filled.realTone ?? 0,
          onInput: (at) => change({ realTone: at }, false),
        }),
        slider({
          name: "Natural colour",
          says: "The blood under the skin: all of it a little warmer, rosy cheeks, a little colour on the nose, ears and chin, and the lips' own rose. It shows less on a darker skin, as it does in life. It is part of the skin's picture, so a saved avatar looks the same. At the left end the skin is its picture's own, greyer colour.",
          ends: ["None", "Rosy"],
          least: 0,
          most: 1,
          at: filled.realFlush ?? REALISTIC_FLUSH_USUAL,
          onInput: (at) => change({ realFlush: at }, false),
        }),
        slider({
          name: "Freckles",
          says: "Freckles across the nose and the upper cheeks: how many show, and how dark. Browner on a darker skin.",
          ends: ["None", "Many"],
          least: 0,
          most: 1,
          at: filled.realFreckles ?? 0,
          onInput: (at) => change({ realFreckles: at }, false),
        }),
      ),
      group(
        "Eyes",
        "",
        row(
          "Eyes",
          select(
            [[TINT, "A colour of your own"], ...EYE_PICTURES],
            filled.eyePicture,
            (value) => change({ eyePicture: value }),
            "Eyes",
          ),
          "An eye picture, or the model's own iris in any colour.",
        ),
        filled.eyePicture === TINT
          ? colours("Eye colour", EYE_COLOURS, filled.colours?.eyes ?? EYE_COLOURS[1][0], (hex, redraw) =>
              change({ colours: { eyes: hex } }, redraw),
            )
          : null,
      ),
      makeupGroup(look, filled),
      group(
        "Nails",
        "Nail colour is painted on the nails themselves. Left alone, they are the skin's own.",
        ...nailColourRows(filled),
        h(
          "label",
          { class: "check" },
          h("input", {
            type: "checkbox",
            checked: filled.toenails !== false,
            onchange: (event) => change({ toenails: event.target.checked ? undefined : false }),
          }),
          " Colour the toenails too",
        ),
      ),
    ],
    hair: ({ filled }) => [
      group(
        "Hair",
        "Each style is made of thousands of separate strands.",
        row(
          "Style",
          select(REALISTIC_HAIR, filled.realHair, (value) => change({ realHair: value }), "Hair style"),
          "",
        ),
        colours(
          "Hair colour",
          HAIR_COLOURS,
          filled.hairTint ?? HAIR_COLOURS[filled.hairColour ?? 0]?.[0],
          (hex, redraw) => change({ hairTint: hex, hairColour: undefined }, redraw),
        ),
      ),
      group(
        "Brows and lashes",
        "The brows are separate hairs too, in fourteen styles. The lashes take the brows' colour, darker.",
        row(
          "Brows",
          select(
            Array.from({ length: REALISTIC_BROWS }, (_, i) => [String(i + 1), `Style ${i + 1}`]),
            String(filled.realBrows),
            (value) => change({ realBrows: Number(value) }),
            "Brow style",
          ),
        ),
        colours(
          "Brow colour",
          HAIR_COLOURS,
          filled.colours?.brows,
          (hex, redraw) => change({ colours: { brows: hex } }, redraw),
          "Left alone, the brows are the hair's colour, a little darker.",
        ),
        Number.isInteger(filled.colours?.brows)
          ? h(
              "button",
              { type: "button", onclick: () => change({ colours: { brows: undefined } }) },
              "Brows in the hair's colour",
            )
          : null,
      ),
      group(
        "Facial hair",
        "A beard is separate hairs, as the hair is, and moves with the face. Stubble is painted on the skin, under a beard or alone.",
        row(
          "Beard",
          select(
            REALISTIC_BEARDS.map(([value, label]) => [value, label]),
            filled.realBeard ?? "none",
            (value) => change({ realBeard: value === "none" ? undefined : value }),
            "Beard",
          ),
          REALISTIC_BEARDS.find(([value]) => value === (filled.realBeard ?? "none"))?.[2] ?? "",
        ),
        filled.realBeard && filled.realBeard !== "none"
          ? colours(
              "Beard colour",
              HAIR_COLOURS,
              filled.colours?.beard,
              (hex, redraw) => change({ colours: { beard: hex } }, redraw),
              "Left alone, the beard is the hair's colour, a little darker.",
            )
          : null,
        Number.isInteger(filled.colours?.beard)
          ? h(
              "button",
              { type: "button", onclick: () => change({ colours: { beard: undefined } }) },
              "Beard in the hair's colour",
            )
          : null,
        ...stubbleRows(filled),
      ),
      group(
        "Movement",
        "Hair that hangs below the head swings: the long styles, the tails and the braid, and a bob a little at its ends. Short styles and the bun stay as they are. The roots stay on the scalp.",
        ...movement(filled, ["hair"]),
      ),
    ],
    clothes: ({ filled }) => [
      group(
        "Clothes",
        "Made for this body and fitted to its shape: each follows the sliders and moves with the body, and the skin under it isn't drawn, so it can't show through. One garment in each place; each has its own colour and fabric, and many have choices of their own (rise, length, style).",
        ...REALISTIC_SLOTS.flatMap(([slot, label]) => {
          const worn = filled.realWear?.[slot];
          const item = REALISTIC_CLOTHES.find(([name]) => name === worn?.item);
          const put = (entry, redraw = true) => change({ realWear: { [slot]: entry } }, redraw);
          const preset = item ? garmentPreset(item[0]) : null;
          const family = preset ? REALISTIC_GARMENTS.families[preset.family] : null;
          const chosen = preset ? wornOptions(preset, worn.options) : {};
          return [
            row(
              label,
              select(
                [
                  ["", "None"],
                  ...REALISTIC_CLOTHES.filter(([, , of]) => of === slot).map(([name, text]) => [name, text]),
                ],
                item?.[0] ?? "",
                (value) => put(value ? { item: value } : undefined),
                label,
              ),
              item?.[6] ?? "",
            ),
            // (Its family's choices, each a list: realistic-garments.json, docs/GARMENTS.md.)
            ...(preset
              ? optionsOf(preset.family).map(([option, { label: name, says, values }]) =>
                  row(
                    name,
                    select(
                      values.map(([value, text]) => [value, text]),
                      chosen[option],
                      (value) => put({ ...worn, options: { ...worn.options, [option]: value } }),
                      `${label}: ${name}`,
                    ),
                    says,
                  ),
                )
              : []),
            item
              ? colours(`${label} colour`, CLOTH_COLOURS, worn.colour ?? item[5], (hex, redraw) =>
                  put({ ...worn, colour: hex }, redraw),
                )
              : null,
            item
              ? row(
                  `${label} colour blend`,
                  select(
                    REALISTIC_BLENDS,
                    worn.blend ?? "solid",
                    (value) => put({ ...worn, blend: value === "solid" ? undefined : value }),
                    `${label} colour blend`,
                  ),
                  "One colour, or fading from it at the top to a second colour at the bottom.",
                )
              : null,
            item && worn.blend === "gradient"
              ? colours(`${label} second colour`, CLOTH_COLOURS, worn.colour2 ?? item[5], (hex, redraw) =>
                  put({ ...worn, colour2: hex }, redraw),
                )
              : null,
            // (Each edge's band its own colour, or the cloth's a little darker: a contrast waistband or binding.)
            ...Object.entries(family?.edges ?? {}).flatMap(([edge, { label: band }]) => {
              // (The garment's own band colours once any is set, else its preset's; unticking one leaves it out.)
              const trims =
                worn.trims ??
                Object.fromEntries(
                  Object.entries(preset.trims ?? {}).map(([e, hex]) => [e, Number.parseInt(hex.slice(1), 16)]),
                );
              const own = trims[edge] ?? null;
              const set = (hex, redraw = true) => {
                const next = { ...trims, [edge]: hex };
                if (hex === null) delete next[edge];
                put({ ...worn, trims: next }, redraw);
              };
              return [
                h(
                  "label",
                  { class: "check" },
                  h("input", {
                    type: "checkbox",
                    checked: own !== null,
                    onchange: (event) => set(event.target.checked ? (worn.colour ?? item[5]) : null),
                  }),
                  ` ${band} in a colour of its own (else the cloth's colour, a little darker)`,
                ),
                own !== null ? colours(`${label}: ${band} colour`, CLOTH_COLOURS, own, set) : null,
              ];
            }),
            item
              ? row(
                  `${label} fabric`,
                  select(
                    REALISTIC_FABRICS.map(([name, text]) => [name, text]),
                    worn.fabric ?? item[4],
                    (value) => put({ ...worn, fabric: value }),
                    `${label} fabric`,
                  ),
                  "What it's made of: its weave, how much it shines, and for a sheer one how much shows through it (the skin and underwear under a sheer garment are drawn).",
                )
              : null,
          ];
        }),
      ),
      group(
        "Movement",
        "The miniskirt, and the minidress below the waist, hang from the hips and swing; the rest follow the skin.",
        ...movement(filled, ["skirt"]),
      ),
      group(
        "Painted underwear",
        "Dark underwear painted on the skin: cheeky panties and a strapless bra on a female build, boxer briefs on a male one. It is part of the skin's picture, so nothing can show through it, and it is saved with the avatar. Your choice here is remembered in this browser for the next new or generated avatar.",
        h(
          "label",
          { class: "check" },
          h("input", {
            type: "checkbox",
            checked: !filled.realBare,
            onchange: (event) => change({ realBare: event.target.checked ? undefined : true }),
          }),
          " Painted underwear (untick for bare skin, as the model has it)",
        ),
      ),
    ],
  };

  const sections = {
    start: () => [
      group(
        "Start from a ready-made look",
        "A preset sets the body, its face and shape, its skin, eyes, brows, hair and a little makeup. Everything can be changed afterwards.",
        row(
          "Preset",
          select(
            [["", "Choose one…"], ...BUILT_IN_PRESETS.map((preset, i) => [String(i), preset.name])],
            "",
            (value) => {
              const preset = BUILT_IN_PRESETS[Number(value)];
              if (value !== "" && preset) actions.onNew(preset.look);
            },
            "Start from a preset",
          ),
        ),
        h(
          "div",
          { class: "swatches" },
          h("button", { type: "button", onclick: () => actions.onNew({ body: REALISTIC }) }, "New avatar"),
        ),
      ),
      group(
        "Where this avatar is",
        "Your work is kept in this browser as you go. Use the Save tab to keep it as a file.",
      ),
    ],

    // (Generate avatar, generate.js: its controls keep what's typed in them, so they're made once.)
    generate: ({ generator }) => (generator ? [generator.element()] : []),

    save: ({ exported, terms, look }) => [
      group(
        "Keep working on it later",
        "A small file with every choice you made. Open it here again to carry on.",
        h(
          "div",
          { class: "swatches" },
          h("button", { type: "button", onclick: actions.onSaveLook }, "Save the look (.json)"),
          h("button", { type: "button", onclick: actions.onOpen }, "Open a look or avatar…"),
        ),
      ),
      group(
        "Save as a 3D avatar",
        "A file with the body, hair, clothes and pictures in it, which also remembers your choices so it can be opened here again. A VRM stands in a T-pose, names its bones for any VRM app, carries the terms below, and swings long hair and a tail as the avatar moves. A GLB is a plain 3D model.",
        row(
          "Picture size",
          (pictureSize = select(
            [
              ["2048", "Full (sharpest, largest file)"],
              ["1024", "Half (smaller file, good for phones)"],
              ["512", "Quarter (smallest)"],
            ],
            pictureSize?.value ?? "2048",
            () => {},
            "Picture size",
          )),
          "How large the skin and clothing pictures are in the file.",
        ),
        h(
          "div",
          { class: "swatches" },
          h(
            "button",
            {
              class: "main",
              type: "button",
              onclick: () => actions.onExport({ format: "vrm", maxTextureSize: Number(pictureSize.value) }),
            },
            "Save as VRM",
          ),
          h(
            "button",
            {
              type: "button",
              onclick: () => actions.onExport({ format: "glb", maxTextureSize: Number(pictureSize.value) }),
            },
            "Save as GLB",
          ),
        ),
        exported
          ? h(
              "p",
              { class: "says" },
              `Saved ${exported.file}: ${(exported.bytes / 1048576).toFixed(1)} MB, ${exported.vertices.toLocaleString()} points, ${exported.triangles.toLocaleString()} triangles.`,
            )
          : null,
      ),
      // (A change here is kept without drawing the tab again, so the author box keeps its cursor.)
      foldable(
        "terms",
        "The VRM's terms",
        "What you allow others to do with the avatar, written into a VRM file under the VRM Public License 1.0 for the apps that open it. Kept in this browser for every avatar you save. A GLB carries none of this.",
        row(
          "Author",
          h("input", {
            type: "text",
            value: terms.author,
            maxLength: 120,
            placeholder: "Your name or handle",
            "aria-label": "Author",
            oninput: (event) => actions.onTerms({ author: event.target.value }),
          }),
          "Who made the avatar. Left empty, the file says Unknown.",
        ),
        ...[
          ["avatarPermission", "Who may use it", "Who may appear as this avatar."],
          ["commercialUsage", "Commercial use", "Whether it may be used to earn money, and by whom."],
          ["sharing", "Sharing", "Whether others may pass the file on, or change the avatar."],
          ["creditNotation", "Credit", "Whether whoever uses it must name you."],
        ].map(([field, name, says]) =>
          row(
            name,
            select(TERM_LISTS[field], terms[field], (value) => actions.onTerms({ [field]: value }), name),
            says,
          ),
        ),
        h("p", { class: "says" }, "Uses VRM forbids unless allowed:"),
        ...TERM_FLAGS.map(([flag, name]) =>
          h(
            "label",
            { class: "check" },
            h("input", {
              type: "checkbox",
              checked: terms[flag],
              onchange: (event) => actions.onTerms({ [flag]: event.target.checked }),
            }),
            ` Allow ${name}`,
          ),
        ),
      ),
      group(
        "Use it in a chat",
        "The 3D Avatars agent shows the file. It blinks, its mouth moves as it talks, and its face shows how the character feels. In a VRM the eyes move and long hair swings too.",
        h(
          "ol",
          { class: "steps" },
          h("li", {}, "Open Agents and install 3D Avatars from the Agent Organizer if you haven't."),
          h("li", {}, "Open 3D Avatars and pick the character or persona."),
          h(
            "li",
            {},
            "For a .vrm, under Avatar type choose VRM model, then Import VRM. For a .glb, choose GLB or FBX model, then Import GLB or FBX.",
          ),
          h(
            "li",
            {},
            "Turn on Show this avatar in chats, and add 3D Avatars to the chat under Chat Settings → Agents.",
          ),
        ),
      ),
    ],
  };
  let pictureSize = null;
  const opened = new Set(["eyes"]); // the face's folding sections open now

  /**
   * A slider for a size whose usual is 1 (height, limb lengths, head size): its track has 1 in the middle
   * whatever its range each way, so a long reach down (a halfling's height) doesn't crowd the usual.
   */
  function middleSlider({ least, most, at, onInput, ...rest }) {
    const toAt = (value) => (value < 1 ? -(1 - value) / (1 - least) : (value - 1) / (most - 1));
    const fromAt = (track) => Math.round((track < 0 ? 1 + track * (1 - least) : 1 + track * (most - 1)) * 1000) / 1000;
    return slider({ ...rest, least: -1, most: 1, at: toAt(at), onInput: (track) => onInput(fromAt(track)) });
  }

  /** A section that folds away, remembered open or shut while the maker is open. */
  function foldable(name, title, says, ...children) {
    const section = h(
      "details",
      {
        class: "group fold",
        open: opened.has(name),
        ontoggle: () => (section.open ? opened.add(name) : opened.delete(name)),
      },
      h("summary", {}, title),
      says ? h("p", { class: "says" }, says) : null,
      ...children,
    );
    return section;
  }

  function render(info) {
    tabs.replaceChildren(
      ...TABS.map(([tab, label]) =>
        h(
          "button",
          {
            type: "button",
            role: "tab",
            id: `am-tab-${tab}`,
            "aria-selected": String(tab === info.tab),
            onclick: () => actions.onTab(tab),
          },
          label,
        ),
      ),
    );
    body.setAttribute("aria-labelledby", `am-tab-${info.tab}`);
    const scroll = body.scrollTop;
    statusLine = h(
      "p",
      { class: `status${status.bad ? " bad" : ""}`, role: "status", "aria-live": "polite" },
      status.text,
    );
    const section = realistic[info.tab] || sections[info.tab];
    body.replaceChildren(statusLine, ...(info.filled && info.choices ? section(info) : []).filter(Boolean));
    body.scrollTop = scroll;
  }

  function setStatus(text, bad = false) {
    status = { text, bad };
    if (statusLine) {
      statusLine.textContent = text;
      statusLine.className = `status${bad ? " bad" : ""}`;
    }
  }

  return { element, render, setStatus };
}
