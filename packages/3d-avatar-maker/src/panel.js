// The maker's controls: tabs of sliders, lists and colours, built from the look as filled in (looks.js
// checkLook) and what the kit has for the body (avatar.js avatarChoices). Every control says what it
// changes, and each change goes out through `onChange(patch, { rebuild })`: a patch of the look (a part of
// `shape`, `colours` and the like is merged, not replaced; `undefined` clears a choice).
import {
  BARE,
  BUILT_IN_PRESETS,
  CLOTH_COLOURS,
  CLOTH_THICKNESS,
  HEM_WIDTH,
  UNDER_SHOWS,
  REALISTIC_FITS,
  EYE_COLOURS,
  EYE_PICTURES,
  HAIR_COLOURS,
  HAIR_DYES,
  HAIR_LENGTHS,
  REALISTIC,
  REALISTIC_BEARDS,
  REALISTIC_BLENDS,
  REALISTIC_CLOTHES,
  REALISTIC_FABRICS,
  REALISTIC_KINDS,
  REALISTIC_GARMENTS,
  REALISTIC_SLOTS,
  garmentPreset,
  optionsOf,
  wornOptions,
  kindOf,
  REALISTIC_BROWS,
  REALISTIC_FLUSH_USUAL,
  REALISTIC_HAIR,
  SKIN_COLOURS,
  SKIN_TINT_USUAL,
  ACCESSORY_SLOTS,
  MANY_SLOTS,
  RACES,
  racePatch,
  REALISTIC_HORNS,
  REALISTIC_TUSKS,
  HORN_COLOURS,
  REALISTIC_SHAPES,
  SHAPE_RANGE,
  HEIGHTS,
  LOOK_PARTS,
  LOOK_PRESETS,
  LOOK_SETTINGS,
  lookPart,
  lookPreset,
  MAKEUP_LAYERS,
  MAKEUP_MOST,
  MAKEUP_PRESETS,
  makeupPreset,
  NAIL_COLOURS,
  STUBBLE,
  STUBBLE_DENSITY,
  TINT,
} from "./looks.js";
import { PHYSICS_AMOUNT, PHYSICS_PARTS, physicsOf } from "./physics.js";
import {
  SLOPE_USUAL,
  SPLIT_USUAL,
  TEAR_KINDS,
  TEAR_SHIFT,
  TEAR_SIZE,
  TEAR_SPOTS,
  tearOf,
  variantOf,
} from "./realistic-cut.js";
import { lookIsOn } from "./look.js";
import { thumbStyle } from "./thumbs.js";
import { accessoriesIn } from "./packs.js";
import { fabricHere, filesHere, presetOffered } from "./wardrobe.js";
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

/** The maker's tabs, across the top: [tab, label]. Generate and Save have no categories of their own. */
export const TABS = [
  ["presets", "Presets"],
  ["face", "Face"],
  ["hair", "Hair"],
  ["body", "Body"],
  ["outfit", "Outfit"],
  ["look", "Look"],
  ["generate", "Generate"],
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
 * A slider on a track from `least` to `most`, with what its ends are under it and a number box beside it.
 * `onInput` hears the value the look keeps once the thumb is let go (the box follows it as it's dragged): built
 * on every move, the avatar was rebuilt again and again under the thumb, and dragging lagged. The box shows the
 * track's place as `toBox` gives it (a hundredth of the track each, so −100 to 100 or 0 to 100); a number typed
 * in it is read back by `fromBox`, kept to the track's ends and applied as a drag would be. `onReset` puts this
 * slider back where it starts (its own button beside the box).
 */
function slider({
  name,
  says,
  ends,
  least,
  most,
  step = 0.01,
  at,
  onInput,
  toBox = (value) => Math.round(value * 100),
  fromBox = (typed) => typed / 100,
  boxStep = 1,
  onReset,
}) {
  const id = nextId();
  const control = h("input", {
    id,
    type: "range",
    min: least,
    max: most,
    step,
    value: at,
    "aria-describedby": `${id}-says`,
    oninput: () => {
      box.value = toBox(Number(control.value));
    },
    onchange: () => onInput(Number(control.value)),
  });
  const box = h("input", {
    type: "number",
    class: "value",
    min: toBox(least),
    max: toBox(most),
    step: boxStep,
    value: toBox(at),
    "aria-label": `${name}: value`,
    title: `${name}: type a value from ${toBox(least)} to ${toBox(most)}`,
    onchange: () => {
      const typed = Number(box.value);
      if (box.value.trim() === "" || !Number.isFinite(typed)) {
        box.value = toBox(Number(control.value));
        return;
      }
      const value = Math.min(most, Math.max(least, fromBox(typed)));
      control.value = value;
      box.value = toBox(value);
      onInput(value);
    },
  });
  return h(
    "div",
    { class: "row" },
    h("label", { class: "name", htmlFor: id, title: says }, name),
    h(
      "div",
      {},
      h(
        "div",
        { class: "slide" },
        control,
        box,
        onReset
          ? h(
              "button",
              {
                type: "button",
                class: "reset-one",
                title: `Reset ${name}`,
                "aria-label": `Reset ${name}`,
                onclick: onReset,
              },
              "↺",
            )
          : null,
      ),
      h("div", { class: "ends", id: `${id}-says` }, h("span", {}, ends?.[0] ?? ""), h("span", {}, ends?.[1] ?? "")),
    ),
  );
}

/**
 * A grid of pictures to pick from: `items` are [value, label, what it is], each tile showing tile `value` of
 * `kind` (thumbs.js) with its label under it; the one at `current` is shown picked.
 */
function grid(kind, items, current, onPick, label, small = false) {
  return h(
    "div",
    { class: `grid${small ? " small" : ""}`, role: "group", "aria-label": label },
    ...items.map(([value, text, says]) =>
      h(
        "button",
        {
          type: "button",
          class: "tile",
          title: says ? `${text}: ${says}` : text,
          "aria-pressed": String(Array.isArray(current) ? current.includes(value) : value === current),
          onclick: () => onPick(value),
        },
        h("span", { class: "pic", style: thumbStyle(kind, value) || undefined, "aria-hidden": "true" }),
        h("span", { class: "label" }, text),
      ),
    ),
  );
}

/**
 * Buttons to turn each of `values` ([value, label]) on or off, for a garment option whose values are joined with
 * "+" (realistic-cut.js optionValue): `current` the ones on. The last one can't be turned off unless `none` may be.
 */
function toggles(values, current, none, onPick, label) {
  const on = String(current ?? "").split("+");
  return h(
    "div",
    { class: "swatches", role: "group", "aria-label": label },
    ...values.map(([value, text]) =>
      h(
        "button",
        {
          type: "button",
          "aria-pressed": String(on.includes(value)),
          onclick: () => {
            const next = values
              .map(([each]) => each)
              .filter((each) => (each === value ? !on.includes(each) : on.includes(each)));
            if (next.length || none) onPick(next.join("+"));
          },
        },
        text,
      ),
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
    // (Once the colour is picked, not as it's dragged round the picker: each colour rebuilt the avatar.)
    onchange: () => onPick(hexNumber(own.value), false),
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
  h("section", { class: "group" }, h("h3", {}, title), says ? h("p", { class: "says" }, says) : null, ...children);

/** What every slider category says first: how its sliders read. */
const SLIDERS_SAY =
  "A slider with two ends starts in the middle and goes either way; the others start at the left. Each slider has its own reset (↺) beside its value, and the section has one under them. Sliders can be mixed freely.";

/** The body's slider groups on `tab` ("face" or "body"), in REALISTIC_SHAPES' order: [[title, entries], …]. */
function shapeGroups(tab) {
  const groups = new Map();
  for (const entry of REALISTIC_SHAPES.filter((each) => each[2] === tab))
    groups.set(entry[6], [...(groups.get(entry[6]) ?? []), entry]);
  return [...groups];
}

/** What the Look tab's every page says first: where its settings are kept. */
const LOOK_SAYS =
  "The Look is saved in a VRM, and any VRM app draws it, the 3D Avatars agent's too. A GLB is saved without it, in the realistic materials.";
/** Colours to pick for a Look's shade, rim and outline: [hex, label]. */
const LOOK_SWATCHES = [
  [0x1a1414, "Near black"],
  [0x3a2a3a, "Dark plum"],
  [0x2a3550, "Dark blue"],
  [0x5a3a3a, "Dark rose"],
  [0x8a6a78, "Mauve"],
  [0xb88a7a, "Warm shade"],
  [0xffffff, "White"],
  [0xffe8c8, "Warm white"],
  [0xc8e0ff, "Cool white"],
  [0xffb0d0, "Pink"],
];

/** The order the outfit's places are listed in: the outer garments first. */
const OUTFIT_ORDER = ["outer", "top", "bottom", "shoes", "socks", "bra", "panties"];

/**
 * The panel: { tabs, side, element, render(info), setStatus(text, bad) }: the tab bar, the left column (the
 * tab's categories and the chosen one's pictures) and the right one (its controls), for main.js to lay out
 * round the stage. `info` is { look (as chosen), filled (every field filled in), choices (what the kit has
 * for this body), tab, exported (the last export's numbers) }. `actions` are the Save tab's and the header's
 * doings: { onChange, onTab, onNew, onOpen, onSaveLook, onExport }.
 */
export function createPanel(actions) {
  const tabs = h("nav", { class: "tabs", role: "tablist", "aria-label": "Avatar sections" });
  const side = h("section", { class: "side", "aria-label": "Categories and choices" });
  const element = h("section", { class: "panel", role: "tabpanel", tabIndex: 0, "aria-label": "Avatar controls" });
  let status = { text: "", bad: false };
  let statusLine = null;
  // (The category chosen on each tab, kept while the maker is open, and what was drawn last.)
  const picked = new Map();
  let shown = null;
  let lastInfo = null;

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
        onReset: () => change({ stubble: { ...now, density: undefined } }),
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

  /** The makeup's controls (looks.js MAKEUP_LAYERS): each layer's colour and strength (the presets are a grid). */
  const makeupRows = (look, filled) => [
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
              makeup: { lipstick: strength && strength !== 1 ? { amount: strength } : undefined },
            }
          : { makeup: { [layer]: strength ? { colour: hex, amount: strength } : undefined } };
      // (The colour and strength as they are now: a slider being dragged doesn't redraw the panel.)
      let now = { hex: colour ?? list[0][0], strength: amount };
      const strength = slider({
        name: `${label} strength`,
        says: `How strongly the ${label.toLowerCase()} shows: none at the left, 100 as it's usually worn, and up to ${MAKEUP_MOST * 100} for a bold look.`,
        ends: ["None", "Bold"],
        least: 0,
        most: MAKEUP_MOST,
        at: amount,
        onInput: (value) => {
          now = { ...now, strength: value };
          change(set(now.hex, value), false);
        },
        onReset: () => change(set(now.hex, 0)),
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
      "Remove all makeup",
    ),
  ];

  /** The nails' colour, and back to the skin's own: the rows every body's Nails group ends with. */
  const nailColourRows = (filled) => [
    colours(
      "Nails",
      NAIL_COLOURS,
      filled.colours.nails,
      (hex, redraw) => change({ colours: { nails: hex } }, redraw),
      "Finger and toe nails.",
    ),
    h("button", { type: "button", onclick: () => change({ colours: { nails: undefined } }) }, "Remove nail colour"),
  ];

  /**
   * A tab's slider groups of the Realistic body as categories (looks.js REALISTIC_SHAPES), each able to go
   * back to the body's own shape. `more` adds to a group by title: { first: [controls], reset: patch, grid }.
   */
  const shapeCategories = (tab, filled, more = {}) =>
    shapeGroups(tab).map(([title, entries]) => ({
      id: title,
      label: title,
      build: () => ({
        says: SLIDERS_SAY,
        grid: more[title]?.grid?.() ?? null,
        controls: [...(more[title]?.first?.() ?? []), ...entries.map((entry) => realSlider(entry, filled))],
        reset: {
          ...more[title]?.reset,
          realShape: Object.fromEntries(entries.map(([key]) => [key, undefined])),
        },
      }),
    }));

  /**
   * One of the Realistic body's sliders (looks.js REALISTIC_SHAPES), on its track (SHAPE_RANGE: a weak key's runs
   * further). Its box shows its place on the track, -100 to 100 (or 0 to 100), whatever the track's length.
   */
  const realSlider = ([key, label, , says, ends], filled) => {
    const [least, most] = SHAPE_RANGE[key];
    return slider({
      name: label,
      says,
      ends,
      least,
      most,
      at: filled.realShape?.[key] ?? 0,
      onInput: (at) => change({ realShape: { [key]: at } }, false),
      onReset: () => change({ realShape: { [key]: undefined } }),
      toBox: (value) => Math.round((value / most) * 100),
      fromBox: (typed) => (typed / 100) * most,
    });
  };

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
          ` ${name}: ${says}`,
        ),
        now.on
          ? slider({
              name: `${name} strength`,
              says: "How freely it moves, in a saved VRM too.",
              ends: ["Stiff", "Loose"],
              least: PHYSICS_AMOUNT[0],
              most: PHYSICS_AMOUNT[1],
              at: now.amount,
              onInput: (amount) => set({ amount }, false),
              onReset: () => set({ amount: 1 }, true),
            })
          : null,
      ];
    });

  /** The item picked on a grid, by name, with what it is: the first line of its controls. */
  const pickedLine = (label, says) =>
    label ? h("p", { class: "picked" }, h("strong", {}, label), says ? ` ${says}` : "") : null;

  /**
   * One place of the outfit (looks.js REALISTIC_SLOTS): its kinds of garment as pictures (REALISTIC_KINDS, each
   * its first style's), and the one worn's controls, its styles first.
   */
  const garment = (slot, label, filled) => {
    const worn = filled.realWear?.[slot];
    const item = REALISTIC_CLOTHES.find(([name]) => name === worn?.item);
    const kind = item ? kindOf(item[0]) : null;
    const put = (entry, redraw = true) => change({ realWear: { [slot]: entry } }, redraw);
    const preset = item ? garmentPreset(item[0]) : null;
    const family = preset ? REALISTIC_GARMENTS.families[preset.family] : null;
    const chosen = preset ? wornOptions(preset, worn.options) : {};
    // (What can be worn: the maker's own garments, or with the clothing pack every one; its files at hand.)
    const offered = (name) => {
      const each = garmentPreset(name);
      return presetOffered(name) && filesHere(each.family, wornOptions(each), each.fabric);
    };
    const stylesOf = (styles) => styles.filter(offered);
    const fabric = worn?.fabric && fabricHere(worn.fabric) ? worn.fabric : preset?.fabric;
    const first = kind ? (stylesOf(kind[3])[0] ?? "") : "";
    return {
      says: "Made for this body and fitted to its shape: each follows the sliders and moves with the body, and the skin under it isn't drawn, so it can't show through. One garment in each place: pick a kind of garment here, then its style and its choices (rise, length, edges) beside the avatar. Each has its own colour and fabric.",
      grid: {
        element: grid(
          "clothes",
          [
            ["", "None", `Nothing worn as the ${label.toLowerCase()}.`],
            // (A kind's tile is its first style's, and picks that style; the kind worn keeps its style. A kind
            // with none to offer isn't listed.)
            ...REALISTIC_KINDS.filter(([, , of]) => of === slot).flatMap(([, text, , styles, says]) => {
              const here = stylesOf(styles);
              return here.length ? [[here[0], text, says]] : [];
            }),
          ],
          first,
          (value) => {
            if (value && value === first) return;
            put(value ? { item: value } : undefined);
          },
          label,
        ),
      },
      controls:
        item && !presetOffered(item[0])
          ? [
              pickedLine(item[1], item[6]),
              h(
                "p",
                { class: "says" },
                "This garment is in the 3D Avatar Maker: Clothes pack, which isn't installed, so it isn't worn. Install the pack beside the maker to wear it; the look keeps it until then. Or pick another garment.",
              ),
            ]
          : item
            ? [
                pickedLine(item[1], item[6]),
                // (Its kind's styles, each a preset: picked, it starts afresh with that one's choices, fabric and colour.)
                stylesOf(kind[3]).length > 1
                  ? group(
                      `${kind[1]} style`,
                      "Ready-made styles of this garment. Picking one starts it afresh with that style's choices, fabric and colour; the choices below change it from there.",
                      grid(
                        "clothes",
                        stylesOf(kind[3]).map((name) => {
                          const [, text, , , , , says] = REALISTIC_CLOTHES.find(([value]) => value === name);
                          return [name, text, says];
                        }),
                        item[0],
                        (value) => put({ item: value }),
                        `${kind[1]} style`,
                        true,
                      ),
                    )
                  : null,
                // (Its family's choices, each a list: realistic-garments.json, docs/GARMENTS.md.)
                ...optionsOf(preset.family)
                  .filter(([, { onlyWith }]) =>
                    Object.entries(onlyWith ?? {}).every(([other, list]) => list.includes(chosen[other])),
                  )
                  .map(([option, { label: name, says, values, many, none }]) =>
                    row(
                      name,
                      many
                        ? toggles(
                            values,
                            chosen[option],
                            none,
                            (value) => put({ ...worn, options: { ...worn.options, [option]: value } }),
                            `${label}: ${name}`,
                          )
                        : select(
                            // (Each choice whose files are at hand: without the clothing pack, the maker's own garments'.)
                            values
                              .filter(
                                ([value]) =>
                                  value === chosen[option] ||
                                  filesHere(preset.family, { ...chosen, [option]: value }, fabric),
                              )
                              .map(([value, text]) => [value, text]),
                            chosen[option],
                            (value) => put({ ...worn, options: { ...worn.options, [option]: value } }),
                            `${label}: ${name}`,
                          ),
                      says,
                    ),
                  ),
                // (How high a slope is, when it has one: realistic-cut.js slopeOf.)
                chosen.slope
                  ? slider({
                      name: `${label}: slope height`,
                      says:
                        slot === "bottom"
                          ? "How high the hem rises where it's sloped from, from the hem to just under the waistband."
                          : "How high the hem rises where it's sloped from, from the hem to just under the edge above it: the neckline in front and behind and the armhole at the sides (on a dress, the waist unless Split and slope up to says the top).",
                      ends: ["Low", "To the top"],
                      least: 0,
                      most: 1,
                      at: worn.slopeHeight ?? preset.slopeHeight ?? SLOPE_USUAL,
                      onInput: (value) => put({ ...worn, slopeHeight: Math.round(value * 100) / 100 }, false),
                      onReset: () => put({ ...worn, slopeHeight: undefined }),
                    })
                  : null,
                // (How long a split is, and how wide at its foot, when it has one: realistic-cut.js splitOf.)
                chosen.split && chosen.split !== "none"
                  ? slider({
                      name: `${label}: split length`,
                      says:
                        slot === "bottom"
                          ? "How far up the split goes, from the hem to just under the waistband."
                          : "How far up the split goes, from the hem to just under the edge above it: the neckline in front and behind and the armhole at the sides (on a dress, the waist unless Split and slope up to says the top).",
                      ends: ["Short", "To the top"],
                      least: 0,
                      most: 1,
                      at: worn.splitHeight ?? preset.splitHeight ?? SPLIT_USUAL,
                      onInput: (value) => put({ ...worn, splitHeight: Math.round(value * 100) / 100 }, false),
                      onReset: () => put({ ...worn, splitHeight: undefined }),
                    })
                  : null,
                chosen.split && chosen.split !== "none"
                  ? slider({
                      name: `${label}: split width`,
                      says: "How wide the split is where it meets the hem. 0 is the split's own: a slit's edges nearly meeting, an arch as on dolphin shorts. 100 reaches a quarter of the way round, from a split at the sides to the middle in front and behind, so the hem rises from there to the split's height.",
                      ends: ["Narrower", "Wider"],
                      least: 0,
                      most: 1,
                      at: worn.splitWidth ?? 0,
                      onInput: (value) =>
                        put({ ...worn, splitWidth: Math.round(value * 100) / 100 || undefined }, false),
                      onReset: () => put({ ...worn, splitWidth: undefined }),
                    })
                  : null,
                colours(`${label} colour`, CLOTH_COLOURS, worn.colour ?? item[5], (hex, redraw) =>
                  put({ ...worn, colour: hex }, redraw),
                ),
                row(
                  `${label} colour blend`,
                  select(
                    REALISTIC_BLENDS,
                    worn.blend ?? "solid",
                    (value) => put({ ...worn, blend: value === "solid" ? undefined : value }),
                    `${label} colour blend`,
                  ),
                  "One colour, or fading from it at the top to a second colour at the bottom.",
                ),
                worn.blend === "gradient"
                  ? colours(`${label} second colour`, CLOTH_COLOURS, worn.colour2 ?? item[5], (hex, redraw) =>
                      put({ ...worn, colour2: hex }, redraw),
                    )
                  : null,
                // (Each edge's band its own colour, or the cloth's a little darker: a contrast waistband or binding.)
                ...Object.entries(family?.edges ?? {}).flatMap(([edge, { label: band, type }]) => {
                  // (A hood's edge only with a hood: realistic-cut.js variantOf `hood`.)
                  if (type === "hood" && !variantOf(preset.family, chosen)?.hood) return [];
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
                group(
                  `${label} fabric`,
                  "What it's made of: its weave, how much it shines, and for a sheer one how much shows through it (the skin and underwear under a sheer garment are drawn).",
                  grid(
                    "fabrics",
                    REALISTIC_FABRICS.filter(([name]) => fabricHere(name)).map(([name, text]) => [name, text]),
                    fabric,
                    (value) => put({ ...worn, fabric: value }),
                    `${label} fabric`,
                    true,
                  ),
                ),
                // (How thick its cloth is, and apart from it its hems, each a share of its fabric's own, shown as a
                // percentage; the slider runs in powers of two, so as made is near its middle.)
                ...[
                  [
                    "thickness",
                    "Thickness",
                    "How thick its cloth is: thicker stands further out from the skin, its edges as thick.",
                  ],
                  [
                    "hemThickness",
                    "Hem thickness",
                    "How thick its hems and bands are, where the cloth is turned under or doubled, beside the rest of it.",
                  ],
                ].map(([field, name, says]) =>
                  slider({
                    name: `${label}: ${name.toLowerCase()}`,
                    says: `${says} 100 is as its fabric is.`,
                    ends: ["Thinner", "Thicker"],
                    least: Math.log2(CLOTH_THICKNESS[0]),
                    most: Math.log2(CLOTH_THICKNESS[1]),
                    at: Math.log2(worn[field] ?? 1),
                    toBox: (value) => Math.round(2 ** value * 100),
                    fromBox: (typed) => Math.log2(Math.max(1, typed) / 100),
                    onInput: (value) => put({ ...worn, [field]: Math.round(2 ** value * 100) / 100 }, false),
                    onReset: () => put({ ...worn, [field]: undefined }),
                  }),
                ),
                // (How wide its hems and bands are, a cut garment's: realistic-cut.js variantOf `hemWidth`.)
                family?.edges
                  ? slider({
                      name: `${label}: hem width`,
                      says: "How wide its hems, bands and trims are, from the edge in. 100 is as its edges are made; narrower keeps them out of small parts, a string's side.",
                      ends: ["Narrower", "Wider"],
                      least: HEM_WIDTH[0],
                      most: HEM_WIDTH[1],
                      at: worn.hemWidth ?? 1,
                      onInput: (value) => put({ ...worn, hemWidth: Math.round(value * 100) / 100 }, false),
                      onReset: () => put({ ...worn, hemWidth: undefined }),
                    })
                  : null,
                // (Tucked in, a top with a hem the maker cuts: realistic-clothes.js wornOf.)
                slot === "top" && family?.edges?.hem?.type === "level"
                  ? h(
                      "label",
                      { class: "check" },
                      h("input", {
                        type: "checkbox",
                        checked: Boolean(worn.tucked),
                        onchange: (event) => put({ ...worn, tucked: event.target.checked || undefined }),
                      }),
                      " Tucked in: cut along the waistband of the pants or skirt worn with it and worn under it (with nothing worn below, or under overalls, it hangs as it is)",
                    )
                  : null,
                // (Distressed, what's worn below: ragged hems, and tears at the places picked. realistic-cut.js.)
                slot === "bottom" && family?.edges
                  ? h(
                      "label",
                      { class: "check" },
                      h("input", {
                        type: "checkbox",
                        checked: Boolean(worn.ragged),
                        onchange: (event) => put({ ...worn, ragged: event.target.checked || undefined }),
                      }),
                      " Ragged hems: the legs' or the skirt's hem cut raw and uneven, frayed, loose threads hanging",
                    )
                  : null,
                slot === "bottom" && Object.values(family?.edges ?? {}).some((edge) => edge.type === "leg")
                  ? group(
                      `${label}: tears`,
                      "Distressed tears at the places picked: holes with pale threads across them and frayed edges, the skin, or what's worn under, showing through.",
                      ...TEAR_SPOTS.flatMap(([spot, name, where]) => {
                        // (This place's tear, if it's torn there: its kind, size and where in its place.)
                        const tears = (worn.tears ?? []).map(tearOf).filter(Boolean);
                        const tear = tears.find((each) => each.spot === spot);
                        const others = (worn.tears ?? []).filter((each) => tearOf(each)?.spot !== spot);
                        const set = (changes, redraw = true) =>
                          put({ ...worn, tears: [...others, { ...tear, ...changes }] }, redraw);
                        const shiftSlider = (field, title, ends) =>
                          slider({
                            name: `${name}: ${title.toLowerCase()}`,
                            says: `Where in its place the tear is, in millimetres, ${Math.round(TEAR_SHIFT * 1000)} either way at most.`,
                            ends,
                            least: -TEAR_SHIFT,
                            most: TEAR_SHIFT,
                            step: 0.001,
                            at: tear[field],
                            toBox: (value) => Math.round(value * 1000),
                            fromBox: (typed) => typed / 1000,
                            onInput: (value) => set({ [field]: value }, false),
                            onReset: () => set({ [field]: 0 }),
                          });
                        const sizeSlider = (field, title, ends) =>
                          slider({
                            name: `${name}: ${title.toLowerCase()}`,
                            says: "100 is as made for this place.",
                            ends,
                            least: TEAR_SIZE[0],
                            most: TEAR_SIZE[1],
                            at: tear[field],
                            onInput: (value) => set({ [field]: Math.round(value * 100) / 100 }, false),
                            onReset: () => set({ [field]: 1 }),
                          });
                        return [
                          h(
                            "label",
                            { class: "check" },
                            h("input", {
                              type: "checkbox",
                              checked: Boolean(tear),
                              onchange: (event) => {
                                const kept = event.target.checked ? [...others, spot] : others;
                                put({ ...worn, tears: kept.length ? kept : undefined });
                              },
                            }),
                            ` ${name}`,
                          ),
                          ...(tear
                            ? [
                                row(
                                  `${name}: kind`,
                                  select(
                                    TEAR_KINDS.map(([value, text]) => [value, text]),
                                    tear.kind,
                                    (value) => set({ kind: value }),
                                    `${name}: kind`,
                                  ),
                                  TEAR_KINDS.map(([, text, says]) => `${text}: ${says}`).join(" "),
                                ),
                                sizeSlider("wide", "Width", ["Narrower", "Wider"]),
                                sizeSlider("high", "Length", ["Shorter", "Longer"]),
                                shiftSlider("up", "Up or down", ["Down", "Up"]),
                                shiftSlider(
                                  "across",
                                  "Across",
                                  where.leg === "side" ? ["Forward", "Back"] : ["Inward", "Outward"],
                                ),
                              ]
                            : []),
                        ];
                      }),
                    )
                  : null,
                // (How much the edges of what's worn under it show through it, a snug cut garment: realistic-finish.js.)
                family?.edges && !family.hangs
                  ? slider({
                      name: `${label}: show what's under it`,
                      says: "When it's skin-tight or fitted, how strongly the edges of what's worn under it show through as lines: a pair of panties under leggings, a waistband under a fitted top, a bra under a tank top (a bra's at half). 100 is as made; at none it drapes over what's under it.",
                      ends: ["None", "More"],
                      least: UNDER_SHOWS[0],
                      most: UNDER_SHOWS[1],
                      at: worn.underShows ?? 1,
                      onInput: (value) => put({ ...worn, underShows: Math.round(value * 100) / 100 }, false),
                      onReset: () => put({ ...worn, underShows: undefined }),
                    })
                  : null,
                // (How it fits, a family's that has fits: make_realistic.py tight_moves, settled_moves.)
                family?.fits
                  ? row(
                      `${label} fit`,
                      select(
                        REALISTIC_FITS.map(([value, text]) => [value, text]),
                        worn.fit ?? preset.fit ?? "fitted",
                        (value) => put({ ...worn, fit: value === (preset.fit ?? "fitted") ? undefined : value }),
                        `${label} fit`,
                      ),
                      REALISTIC_FITS.map(([, text, says]) => `${text}: ${says}`).join(" "),
                    )
                  : null,
              ]
            : [
                h(
                  "p",
                  { class: "says" },
                  `Nothing is worn as the ${label.toLowerCase()}. Pick a garment from the pictures.`,
                ),
              ],
    };
  };

  /** One part's Look (looks.js LOOK_PARTS): its switch, then its shading, rim light and outline. */
  const lookCategory = ([part, label, covers, outlineAllowed], filled) => ({
    id: part,
    label,
    build: () => {
      const settings = lookPart(filled.realLook?.[part]);
      // (The part's settings as they are now: a slider being dragged doesn't redraw the panel.)
      let now = settings;
      const set = (patch, redraw = true) => {
        now = { ...now, ...patch };
        change({ realLook: { [part]: now } }, redraw);
      };
      const lookSlider = (setting, name, says, ends, box = {}) => {
        const [, least, most] = LOOK_SETTINGS.find(([each]) => each === setting);
        return slider({
          name,
          says,
          ends,
          least,
          most,
          at: now[setting],
          onInput: (value) => set({ [setting]: value }, false),
          onReset: () => set({ [setting]: lookPart({})[setting] }),
          ...box,
        });
      };
      // (Millimetres and the rim's tightness are shown as they are, to a tenth.)
      const tenths = {
        step: 0.1,
        boxStep: 0.1,
        toBox: (value) => Math.round(value * 10) / 10,
        fromBox: (typed) => typed,
      };
      return {
        says: `${covers} ${LOOK_SAYS}`,
        // (Every setting of this part back to its usual, the part left on or off as it is.)
        reset: { realLook: { [part]: { on: now.on } } },
        controls: [
          h(
            "label",
            { class: "check" },
            h("input", {
              type: "checkbox",
              checked: settings.on,
              onchange: (event) => set({ on: event.target.checked }),
            }),
            ` Toon look on for the ${label.toLowerCase()}. Off, it keeps its realistic material and the settings below wait.`,
          ),
          group(
            "Shading",
            "How the side away from the light is drawn.",
            colours(
              "Shade colour",
              LOOK_SWATCHES,
              settings.shade,
              (hex, redraw) => set({ shade: hex }, redraw),
              "The colour of the shaded side, laid over the part's picture. Left alone, a darker shade of the part's colour.",
            ),
            settings.shade !== undefined
              ? h(
                  "button",
                  {
                    type: "button",
                    onclick: () => {
                      const { shade: _shade, ...rest } = now;
                      now = rest;
                      change({ realLook: { [part]: rest } });
                    },
                  },
                  "Shade in a darker shade of the part's colour",
                )
              : null,
            lookSlider(
              "toony",
              "Shading edge",
              "How sharp the edge between light and shade is: a smooth fade, or two flat tones.",
              ["Soft", "Hard"],
            ),
            lookSlider(
              "shift",
              "Shade area",
              "Where the edge falls: more of the part in shade, or more of it lit. The middle is the usual setting.",
              ["More shade", "More light"],
            ),
          ),
          group(
            "Rim light",
            "A glow along the part's edges as seen from the camera, as if lit from behind.",
            colours(
              "Rim colour",
              LOOK_SWATCHES,
              settings.rim,
              (hex, redraw) => set({ rim: hex }, redraw),
              "The colour of the rim of light.",
            ),
            lookSlider("rimStrength", "Rim strength", "How bright the rim is. At none, there's no rim.", [
              "None",
              "Strong",
            ]),
            lookSlider(
              "rimPower",
              "Rim width",
              "How far in from the edge the rim reaches: wide and soft, or a thin line at the very edge.",
              ["Wide", "Thin"],
              tenths,
            ),
            lookSlider("rimLift", "Rim spread", "Spreads the rim inward over more of the part.", [
              "At the edge",
              "Spread",
            ]),
          ),
          outlineAllowed
            ? group(
                "Outline",
                part === "hair"
                  ? "A line drawn round the hair and beard, in millimetres: the same width up close and far away."
                  : "A line drawn round the part, in millimetres: the same width up close and far away.",
                lookSlider(
                  "outline",
                  "Outline width",
                  "How wide the outline is, in millimetres. At 0, none.",
                  ["None", "10 mm"],
                  tenths,
                ),
                colours(
                  "Outline colour",
                  LOOK_SWATCHES,
                  settings.outlineColour,
                  (hex, redraw) => set({ outlineColour: hex }, redraw),
                  "The outline's colour.",
                ),
                lookSlider(
                  "outlineMix",
                  "Outline lighting",
                  "Whether the outline keeps its colour everywhere, or is darker on the shaded side, as the part is.",
                  ["Same everywhere", "Lit as the part"],
                ),
              )
            : null,
          part === "clothes"
            ? h(
                "p",
                { class: "says" },
                "With its Look on, a garment is drawn in one colour (a fading one in a colour between its two), without its seams and stitching: toon shading has no place for them, in the preview or a saved VRM.",
              )
            : null,
        ],
      };
    },
  });

  /** The Look tab: its presets, then a category for each part. */
  const lookCategories = ({ filled }) => [
    {
      id: "presets",
      label: "Presets",
      build: () => ({
        title: "Look presets",
        says: `Ready-made toon looks, each for the skin, hair, eyes and clothes at once. Every setting stays adjustable on each part's page. ${LOOK_SAYS}`,
        controls: LOOK_PRESETS.map(([value, label, says]) =>
          h(
            "div",
            { class: "preset" },
            h(
              "button",
              { type: "button", title: says, onclick: () => change({ realLook: { $set: lookPreset(value) ?? {} } }) },
              label,
            ),
            h("span", { class: "says" }, says),
          ),
        ),
      }),
    },
    ...LOOK_PARTS.map((part) => lookCategory(part, filled)),
  ];

  /**
   * Each tab's categories, as [{ id, label, build }]. `build()` gives what the chosen one shows: { title (its
   * label unless given), says, grid (pictures to pick from, for the left column: { says, element }), controls
   * (the right column's), reset (a patch that puts its sliders back, for its "Reset these" button) }. Generate
   * and Save have none: their `sections` fill the right column.
   */
  const CATEGORIES = {
    presets: () => [
      {
        id: "presets",
        label: "Ready-made looks",
        build: () => ({
          title: "Start from a ready-made look",
          says: "A preset sets the body, its face and shape, its skin, eyes, brows, hair and a little makeup. Everything can be changed afterwards.",
          grid: {
            says: "Pick one to start a new avatar from it.",
            element: grid(
              "presets",
              BUILT_IN_PRESETS.map((preset, at) => [String(at), preset.name]),
              null,
              (value) => actions.onNew(BUILT_IN_PRESETS[Number(value)].look),
              "Start from a preset",
            ),
          },
          controls: [
            h(
              "div",
              { class: "swatches" },
              h(
                "button",
                {
                  type: "button",
                  title: "Starts again from the body as it was made",
                  onclick: () => actions.onNew({ body: REALISTIC }),
                },
                "New avatar",
              ),
            ),
            group(
              "Where this avatar is",
              "Your work is kept in this browser as you go. Use the Save tab to keep it as a file.",
            ),
          ],
        }),
      },
    ],

    face: ({ look, filled }) => [
      ...shapeCategories("face", filled, {
        Eyes: {
          grid: () => ({
            says: "An eye picture, or the standard iris in any colour.",
            element: grid(
              "eyes",
              [[TINT, "A colour of your own"], ...EYE_PICTURES],
              filled.eyePicture,
              (value) => change({ eyePicture: value }),
              "Eyes",
            ),
          }),
          first: () =>
            filled.eyePicture === TINT
              ? [
                  colours(
                    "Eye colour",
                    EYE_COLOURS,
                    filled.colours?.eyes ?? EYE_COLOURS[1][0],
                    (hex, redraw) => change({ colours: { eyes: hex } }, redraw),
                    "The colour of the standard iris.",
                  ),
                ]
              : [],
        },
      }),
      {
        id: "brows",
        label: "Brows",
        build: () => ({
          title: "Brows and lashes",
          says: "The brows are separate hairs too, in fourteen styles. The lashes take the brows' colour, darker.",
          grid: {
            element: grid(
              "brows",
              Array.from({ length: REALISTIC_BROWS }, (_, i) => [String(i + 1), `Style ${i + 1}`]),
              String(filled.realBrows),
              (value) => change({ realBrows: Number(value) }),
              "Brow style",
            ),
          },
          controls: [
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
          ],
        }),
      },
      {
        id: "makeup",
        label: "Makeup",
        build: () => ({
          says: "On any skin. Each layer is a colour and a strength; at none, the skin is as it is.",
          grid: {
            says: "Ready-made makeup. It sets every layer's colour and strength, which stay adjustable.",
            element: grid(
              "makeup",
              [["none", "No makeup"], ...MAKEUP_PRESETS.map(([value, label]) => [value, label])],
              null,
              (value) => {
                const { makeup, lips } = makeupPreset(value);
                change({ makeup: { $set: makeup }, colours: { lips } });
              },
              "Makeup preset",
            ),
          },
          controls: makeupRows(look, filled),
        }),
      },
    ],

    hair: ({ filled }) => [
      {
        id: "hairstyle",
        label: "Hairstyle",
        build: () => ({
          says: "Each style is made of thousands of separate strands.",
          grid: {
            element: grid(
              "hair",
              REALISTIC_HAIR,
              filled.realHair,
              (value) => change({ realHair: value }),
              "Hair style",
            ),
          },
          controls: [
            colours(
              "Hair colour",
              HAIR_COLOURS,
              filled.hairTint ?? HAIR_COLOURS[filled.hairColour ?? 0]?.[0],
              (hex, redraw) => change({ hairTint: hex, hairColour: undefined }, redraw),
              "The colour of the hair, and unless they have one of their own, of the brows, beard and stubble.",
            ),
            HAIR_LENGTHS[filled.realHair]
              ? slider({
                  name: "Length",
                  says: `How long the hair is, cut shorter or grown longer, from ${Math.round(HAIR_LENGTHS[filled.realHair][0] * 100)}% to ${Math.round(HAIR_LENGTHS[filled.realHair][1] * 100)}% of this style as made. ${HAIR_LENGTHS[filled.realHair][2] === "hang" ? "Only what hangs below the head changes: the top and any fringe stay as they are." : "The whole style is cut or grown."} In the middle it's as made.`,
                  ends: ["Shorter", "Longer"],
                  least: -1,
                  most: 1,
                  at: filled.hairLength ?? 0,
                  onReset: () => change({ hairLength: undefined }),
                  onInput: (value) => change({ hairLength: value || undefined }, false),
                })
              : filled.realHair && filled.realHair !== "none"
                ? pickedLine("Length", "This style has one length.")
                : null,
            group(
              "Movement",
              "Hair that hangs below the head swings: the long styles, the tails and the braid, and a bob a little at its ends. Short styles and the bun stay as they are. The roots stay on the scalp.",
              ...movement(filled, ["hair"]),
            ),
          ],
        }),
      },
      {
        id: "colouring",
        label: "Colouring",
        build: () => {
          // (The look's colouring, HAIR_DYES: its style, its colours and its amount, sent whole on every change.)
          const dye = filled.hairDye;
          const [style, label, says, how] = HAIR_DYES.find(([value]) => value === dye?.style) ?? HAIR_DYES[0];
          let now = dye;
          const set = (patch, redraw = true) => {
            now = { ...now, ...patch };
            change({ hairDye: now }, redraw);
          };
          return {
            says: "Colour the hair in more than one colour, beside its own (on the Hairstyle page). The brows, beard and stubble keep to the hair's own colour.",
            controls: [
              row(
                "Colouring",
                select(
                  HAIR_DYES.map(([value, text]) => [value, text]),
                  style,
                  (value) => change({ hairDye: value === "solid" ? undefined : { ...dye, style: value } }),
                  "Colouring",
                ),
                "How the hair is coloured: all one colour, or with a second colour in highlights, streaks, a split, a fade, the roots, the tips or an underlayer.",
              ),
              pickedLine(label, says),
              how.colour === undefined
                ? null
                : colours(
                    "Second colour",
                    HAIR_COLOURS,
                    dye?.colour ?? how.colour,
                    (hex, redraw) => set({ colour: hex }, redraw),
                    "The colour laid over the hair's own.",
                  ),
              how.third
                ? colours(
                    "Third colour",
                    HAIR_COLOURS,
                    dye?.colour3,
                    (hex, redraw) => set({ colour3: hex }, redraw),
                    `${how.third} Left alone, there's no third colour.`,
                  )
                : null,
              how.third && Number.isInteger(dye?.colour3)
                ? h("button", { type: "button", onclick: () => set({ colour3: undefined }) }, "No third colour")
                : null,
              how.amount
                ? slider({
                    name: how.amount.name,
                    says: how.amount.says,
                    ends: how.amount.ends,
                    least: 0,
                    most: 1,
                    at: dye?.amount ?? how.amount.usual,
                    onReset: () => set({ amount: undefined }),
                    onInput: (value) => set({ amount: value }, false),
                  })
                : null,
            ],
          };
        },
      },
      {
        id: "facial",
        label: "Facial hair",
        build: () => {
          const beard = REALISTIC_BEARDS.find(([value]) => value === (filled.realBeard ?? "none"));
          return {
            says: "A beard is separate hairs, as the hair is, and moves with the face. Stubble is painted on the skin, under a beard or alone.",
            grid: {
              element: grid(
                "beards",
                REALISTIC_BEARDS,
                beard?.[0] ?? "none",
                (value) => change({ realBeard: value === "none" ? undefined : value }),
                "Beard",
              ),
            },
            controls: [
              pickedLine(beard?.[1], beard?.[2]),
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
            ],
          };
        },
      },
    ],

    body: ({ filled }) => [
      {
        id: "race",
        label: "Race",
        build: () => ({
          says: "A race sets the height, build, head, face, ears, skin colour and eyes it's known for, all with the sliders and colours on these tabs, so everything stays adjustable afterwards. Picking another race puts back what the last one set; Human is the body as it was made. The face, hair, clothes and anything else you've chosen are kept.",
          grid: {
            says: "Pick a race.",
            element: grid(
              "races",
              RACES.map(([value, label, says]) => [value, label, says]),
              filled.realRace ?? "human",
              (value) => change(racePatch(value, filled)),
              "Race",
            ),
          },
          controls: RACES.filter(([value]) => value === (filled.realRace ?? "human")).map(([, label, says]) =>
            group(label, says),
          ),
        }),
      },
      {
        id: "parts",
        label: "Horns, tusks and tail",
        build: () => ({
          says: "Horns, tusks and a tail for any race. Each follows the head and body sliders, and the horns and tusks grow with the head's size. Made in Blender by ThatOneCan, free to share (CC0).",
          grid: {
            says: "Horns.",
            element: grid(
              "horns",
              REALISTIC_HORNS,
              filled.realHorns ?? BARE,
              (value) => change({ realHorns: value === BARE ? undefined : value }),
              "Horns",
            ),
          },
          controls: [
            filled.realHorns && filled.realHorns !== BARE
              ? colours(
                  "Horn colour",
                  HORN_COLOURS,
                  filled.colours?.horns ?? HORN_COLOURS[0][0],
                  (hex, redraw) => change({ colours: { horns: hex } }, redraw),
                  "The horns' colour: they are darker at the root and paler to the tip, with rings along them.",
                )
              : null,
            group(
              "Tusks",
              "Tusks from the lower jaw, rising over the upper lip, as a half-orc's do.",
              grid(
                "tusks",
                REALISTIC_TUSKS,
                filled.realTusks ?? BARE,
                (value) => change({ realTusks: value === BARE ? undefined : value }),
                "Tusks",
                true,
              ),
            ),
            group(
              "Tail",
              "A long, slim tail with a spade at its tip, in the skin's colour, from the base of the spine.",
              h(
                "label",
                { class: "check" },
                h("input", {
                  type: "checkbox",
                  checked: filled.realTail === true,
                  onchange: (event) => change({ realTail: event.target.checked || undefined }),
                }),
                " A tail",
              ),
              ...(filled.realTail ? movement(filled, ["tail"]) : []),
            ),
          ],
          reset: { realHorns: undefined, realTusks: undefined, realTail: undefined, colours: { horns: undefined } },
        }),
      },
      ...shapeCategories("body", filled, {
        Build: {
          first: () => [
            middleSlider({
              name: "Height",
              says: "The whole figure, taller or shorter.",
              ends: ["Short", "Tall"],
              least: HEIGHTS[0],
              most: HEIGHTS[1],
              at: filled.height,
              onInput: (value) => change({ height: value }, false),
              onReset: () => change({ height: 1 }),
            }),
          ],
          reset: { height: 1 },
        },
      }),
      {
        id: "skin",
        label: "Skin",
        build: () => ({
          says: "This body has a light skin and a dark one; the slider blends between them. More skins come later.",
          controls: [
            slider({
              name: "Skin tone",
              says: "From the light skin to the dark one.",
              ends: ["Light", "Dark"],
              least: 0,
              most: 1,
              at: filled.realTone ?? 0,
              onInput: (at) => change({ realTone: at }, false),
              onReset: () => change({ realTone: undefined }),
            }),
            slider({
              name: "Natural colour",
              says: "The blood under the skin: all of it a little warmer, rosy cheeks, a little colour on the nose, ears and chin, and a rosy colour on the lips. It shows less on a darker skin, as it does in life. It is part of the skin's picture, so a saved avatar looks the same. At the left end the skin is greyer, with no added colour.",
              ends: ["None", "Rosy"],
              least: 0,
              most: 1,
              at: filled.realFlush ?? REALISTIC_FLUSH_USUAL,
              onInput: (at) => change({ realFlush: at }, false),
              onReset: () => change({ realFlush: undefined }),
            }),
            slider({
              name: "Freckles",
              says: "Freckles across the nose and the upper cheeks: how many show, and how dark. Browner on a darker skin.",
              ends: ["None", "Many"],
              least: 0,
              most: 1,
              at: filled.realFreckles ?? 0,
              onInput: (at) => change({ realFreckles: at }, false),
              onReset: () => change({ realFreckles: undefined }),
            }),
            group(
              "Fantasy skin",
              "A colour no human skin has, for a tiefling, an orc or any fantasy race, over the skin above. The skin keeps its own light and dark, so the tone slider still makes it paler or deeper. It's part of the skin's picture, so a saved avatar has it too.",
              colours("Skin colour", SKIN_COLOURS, filled.colours?.skin, (hex, redraw) =>
                change({ colours: { skin: hex } }, redraw),
              ),
              Number.isInteger(filled.colours?.skin)
                ? slider({
                    name: "How much",
                    says: "How much of the colour is over the skin: at the left end the skin is its own colour.",
                    ends: ["None", "All"],
                    least: 0,
                    most: 1,
                    at: filled.realSkinTint ?? SKIN_TINT_USUAL,
                    onInput: (at) => change({ realSkinTint: at }, false),
                    onReset: () => change({ realSkinTint: undefined }),
                  })
                : null,
              Number.isInteger(filled.colours?.skin)
                ? h(
                    "button",
                    {
                      type: "button",
                      onclick: () => change({ colours: { skin: undefined }, realSkinTint: undefined }),
                    },
                    "Back to a human skin",
                  )
                : null,
            ),
          ],
          reset: {
            realTone: undefined,
            realFlush: undefined,
            realFreckles: undefined,
            realSkinTint: undefined,
            colours: { skin: undefined },
          },
        }),
      },
      {
        id: "nails",
        label: "Nails",
        build: () => ({
          says: "Nail colour is painted on the nails themselves. Left alone, they're unpainted.",
          controls: [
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
          ],
        }),
      },
      {
        id: "movement",
        label: "Movement",
        build: () => ({
          says: "The bust and the buttocks move a little as the body does, in the preview and in a saved VRM. A build has a bust to move once it stands out: a female build, or the Breast size slider on any build.",
          controls: movement(filled, ["bust", "butt"]),
        }),
      },
    ],

    look: (info) => lookCategories(info),

    outfit: ({ filled }) => [
      ...[...REALISTIC_SLOTS]
        .sort(([a], [b]) => (OUTFIT_ORDER.indexOf(a) + 1 || 99) - (OUTFIT_ORDER.indexOf(b) + 1 || 99))
        .map(([slot, label]) => ({ id: slot, label, build: () => garment(slot, label, filled) })),
      // (Accessories from the installed packs: one a slot, or several in a piercings slot (MANY_SLOTS), each on a side
      // of its own where it's made for one: packs.js, realistic-accessories.js.)
      ...ACCESSORY_SLOTS.map(([slot, label, says]) => ({
        id: `acc-${slot}`,
        label,
        build: () => {
          const pieces = accessoriesIn(slot);
          const many = MANY_SLOTS.has(slot);
          const worn = filled.realAccessories?.[slot] ?? [];
          const put = (list) => change({ realAccessories: { [slot]: list.length ? list : undefined } });
          // (On a piercings page a piece is added or taken off; elsewhere the one picked replaces what was worn.)
          const pick = (value) => {
            if (value === BARE) return put([]);
            if (!many) return put([{ id: value }]);
            put(
              worn.some((each) => each.id === value)
                ? worn.filter((each) => each.id !== value)
                : [...worn, { id: value }],
            );
          };
          const sideOf = (entry, side) =>
            put(worn.map((each) => (each.id === entry.id ? { id: each.id, side } : each)));
          const credit = (piece) =>
            piece.credit
              ? `By ${piece.author}, free to share with credit (${piece.licence.replace(/-/gu, " ")}). Every avatar file you save with it carries this credit, and asks whoever uses it to give it: ${piece.credit}`
              : `By ${piece.author}, free to share (CC0): no credit needed.`;
          const sides = (entry, piece) =>
            h(
              "div",
              { class: "swatches", role: "group", "aria-label": `${piece.label}: side` },
              ...[
                ["left", "Left"],
                ["right", "Right"],
                ["both", "Both"],
              ].map(([side, text]) =>
                h(
                  "button",
                  {
                    type: "button",
                    "aria-pressed": String((entry.side ?? piece.sided) === side),
                    title: `Wear it on the avatar's ${side === "both" ? "left and right" : side}`,
                    onclick: () => sideOf(entry, side),
                  },
                  text,
                ),
              ),
            );
          return {
            says: pieces.length
              ? `${says} From the accessory packs you have installed. Each is fitted to this body and follows it as the sliders change it.${many ? " Pick as many as you like: picking one again takes it off." : ""}`
              : `${says} None are installed: install 3D Avatar Maker: Accessories beside the maker, then reopen it.`,
            grid: pieces.length
              ? {
                  says: many ? "Pick any of these, or None." : "Pick one, or None.",
                  element: grid(
                    "accessories",
                    [[BARE, "None"], ...pieces.map((each) => [each.id, each.label, `by ${each.author}`])],
                    worn.length ? worn.map((each) => each.id) : BARE,
                    pick,
                    label,
                  ),
                }
              : undefined,
            controls: worn.map((entry) => {
              const piece = pieces.find((each) => each.id === entry.id);
              if (!piece)
                return group(
                  "Not installed",
                  `This avatar wears "${entry.id}" here, from a pack that isn't installed. It's kept, and drawn again once the pack is installed.`,
                  h(
                    "button",
                    { type: "button", onclick: () => put(worn.filter((each) => each !== entry)) },
                    "Take it off",
                  ),
                );
              return group(
                piece.label,
                piece.sided
                  ? `${credit(piece)} It's made for one side: wear it on the left, the right, or both.`
                  : credit(piece),
                piece.sided ? sides(entry, piece) : null,
                many ? h("button", { type: "button", onclick: () => pick(entry.id) }, "Take it off") : null,
              );
            }),
            reset: { realAccessories: { [slot]: undefined } },
          };
        },
      })),
      {
        id: "movement",
        label: "Movement",
        build: () => ({
          says: "Skirts, and dresses below the waist, hang from the hips and swing; the rest follow the skin.",
          controls: movement(filled, ["skirt"]),
        }),
      },
      {
        id: "painted",
        label: "Censor",
        build: () => ({
          says: "Dark underwear painted on the skin: cheeky panties and a strapless bra on a female build, boxer briefs on a male one. It is part of the skin's picture, so nothing can show through it, and it is saved with the avatar. Your choice here is remembered in this browser for the next new or generated avatar.",
          controls: [
            h(
              "label",
              { class: "check" },
              h("input", {
                type: "checkbox",
                checked: !filled.realBare,
                onchange: (event) => change({ realBare: event.target.checked ? undefined : true }),
              }),
              " Censor the body with painted underwear.",
            ),
          ],
        }),
      },
    ],
  };

  const sections = {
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
        lookIsOn(look)
          ? h(
              "p",
              { class: "says" },
              "A GLB is saved without the Look tab's toon shading, rim light and outlines, in the realistic materials. A VRM keeps them.",
            )
          : null,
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
  const opened = new Set(); // the Save tab's folding sections open now

  /**
   * A slider for a size whose usual is 1 (height, limb lengths, head size): its track has 1 in the middle
   * whatever its range each way, so a long reach down (a halfling's height) doesn't crowd the usual. Its
   * number box shows the size as a percentage of the usual.
   */
  function middleSlider({ least, most, at, onInput, ...rest }) {
    const toAt = (value) => (value < 1 ? -(1 - value) / (1 - least) : (value - 1) / (most - 1));
    const fromAt = (track) => Math.round((track < 0 ? 1 + track * (1 - least) : 1 + track * (most - 1)) * 1000) / 1000;
    return slider({
      ...rest,
      least: -1,
      most: 1,
      at: toAt(at),
      onInput: (track) => onInput(fromAt(track)),
      toBox: (track) => Math.round(fromAt(track) * 100),
      fromBox: (typed) => toAt(typed / 100),
    });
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

  /** A button for each of `list`'s categories, the one shown pressed; picking one draws the tab again. */
  /** The tab's categories, the one picked opened in place: its pictures (`open`) right under its name. */
  const categoryButtons = (tab, list, current, open) =>
    h(
      "div",
      { class: "cats", role: "group", "aria-label": "Categories" },
      ...list.flatMap((each) => [
        h(
          "button",
          {
            type: "button",
            class: "cat",
            "aria-pressed": String(each === current),
            "aria-expanded": open ? String(each === current) : undefined,
            onclick: () => {
              picked.set(tab, each.id);
              render(lastInfo);
            },
          },
          each.label,
        ),
        each === current ? open : null,
      ]),
    );

  function render(info) {
    lastInfo = info;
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
    element.setAttribute("aria-labelledby", `am-tab-${info.tab}`);
    statusLine = h(
      "p",
      { class: `status${status.bad ? " bad" : ""}`, role: "status", "aria-live": "polite" },
      status.text,
    );
    const ready = Boolean(info.filled && info.choices);
    const list = ready ? (CATEGORIES[info.tab]?.(info) ?? null) : null;
    const category = list ? (list.find((each) => each.id === picked.get(info.tab)) ?? list[0]) : null;
    // (Drawn again on the same category, the columns keep their scroll; on another, the controls start at the top and
    // the categories, on the same tab, stay where they were, the one picked opened in place.)
    const key = `${info.tab}/${category?.id ?? ""}`;
    const moved = key !== shown;
    const sameTab = (shown ?? "").split("/")[0] === info.tab;
    const [sideScroll, scroll] =
      key === shown ? [side.scrollTop, element.scrollTop] : [sameTab ? side.scrollTop : 0, 0];
    shown = key;
    side.hidden = !list;
    element.classList.toggle("wide", !list);
    if (!category) {
      side.replaceChildren();
      const section = ready ? sections[info.tab] : null;
      element.replaceChildren(statusLine, ...(section ? section(info) : []).filter(Boolean));
    } else {
      const made = category.build();
      const pick = made.grid
        ? h(
            "div",
            { class: "pick" },
            made.grid.says ? h("p", { class: "says" }, made.grid.says) : null,
            made.grid.element,
          )
        : null;
      side.replaceChildren(
        ...[list.length > 1 ? categoryButtons(info.tab, list, category, pick) : pick].filter(Boolean),
      );
      element.replaceChildren(
        ...[
          statusLine,
          h("h2", {}, made.title ?? category.label),
          made.says ? h("p", { class: "says" }, made.says) : null,
          ...made.controls,
          made.reset
            ? h(
                "button",
                {
                  type: "button",
                  class: "reset",
                  title: "Puts every slider in this section back where it starts",
                  onclick: () => change(made.reset),
                },
                "Reset this section",
              )
            : null,
        ].filter(Boolean),
      );
    }
    side.scrollTop = sideScroll;
    element.scrollTop = scroll;
    // (A category just picked: its name in view, its pictures opening under it.)
    if (moved && sameTab) side.querySelector('.cat[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" });
  }

  function setStatus(text, bad = false) {
    status = { text, bad };
    if (statusLine) {
      statusLine.textContent = text;
      statusLine.className = `status${bad ? " bad" : ""}`;
    }
  }

  return { tabs, side, element, render, setStatus };
}
