# The setting pack

A setting pack is everything about a setting that is data rather than code: the kinds of place a
world can have and what lore calls them, the places below ground and who lives in them, the trades,
the words the game says, and later the model kits, the colours and what can move in which ways. The
game is fantasy-only today and has one pack, the fantasy village in `src/pack.js`. The pack is there
so that a modern, science-fiction or wasteland setting can later be a second pack of the same shape,
with the generators left as they are (WORLD.md rule 5, "The setting is data").

`src/setting.js` is the contract in code. It exports the active pack as `SETTING`, the lists the
rest of the game reads from it (`numberedKinds`, `loreKinds`, `zoneKeyOf`), and `checkPack(pack)`,
which returns a list of problems in plain sentences, or an empty list for a pack that keeps the
contract. `tests/wanderworld-setting.regression.mjs` checks that the fantasy pack passes and that
packs broken in each way below fail with the right problem.

`checkPack` takes `{ bodies }` as a second argument: the creatures the game has a body for
(`animals.js` `ANIMALS`). With it, every creature named below ground must have a body. It's an
argument because `setting.js` is imported by `land.js`, and importing `animals.js` from there would
make a loop through `world.js`. The game runs `checkPack` on the built-in pack once when `deep.js` loads
(it imports both the pack and `animals.js`, and `main.js` imports it at start-up), with the bodies, and
reports the problems in one `console.error` line; the game goes on.

Each section below says what it holds, its shape with a short example from the fantasy pack, who
reads it, and whether it exists today or is planned.

## Id and name

- Holds: which pack this is.
- Shape: `id`, a string of 2 to 16 lowercase letters: `id: "fantasy"`. `look`, a string, is how the
  setting looks in a picture's prompt: `look: "medieval fantasy"`.
- Read by: `look` by the picture prompts (`{world_look}`, in `main.js`). Nothing reads `id` yet.
- Checked: `look` is text that isn't empty.
- Status: `id` and `look` exist. A `name` for New world to show is planned for when a world can choose
  its pack; until then there is nothing to show it in, so the field isn't there.

## Kinds of place

- Holds: every kind of place lore can name and the AI can be told about, in one list (`places`). It
  replaces `NEEDED_KINDS` and `KIND_WORDS`, which were written out in `zones.js`, and is the source of
  the list in Help's keyword prompt and of the server's list.
- Shape: an array of objects.
  - `id`: 2 to 16 lowercase letters, the numbered name lore uses (`tavern` for `tavern1`).
  - `as`: `"building"` (a town building, its zone keyed `building:<id>`), `"outpost"` (a place out
    in the country, keyed `outpost:<id>`) or `"area"` (a zone of its own kind).
  - `zone` (areas only, optional): the zone's kind when it isn't the id (`square` is a `plaza`).
  - `words`: lowercase words and phrases lore may use for one (`"the smithy"` answers to
    `"blacksmith"`).
  - `also` (optional): other numbered names for the same kind (`wilds1` is the forest).
  - `most` (optional): how many a world can build, from 1 to 60. Only kinds with `most` are offered
    to the AI, in the order of the list.
  - `numbered` (optional): `false` for a kind lore never asks for by number (a hamlet is a town:
    `town2`).
  - Example: `{ id: "smithy", as: "building", words: ["smithy", "blacksmith", "forge"], most: 3 }`,
    `{ id: "forest", as: "area", words: ["forest", "woods"], also: ["wilds"], most: 1 }`.
- Read by: `zones.js` (the words by zone, `NEEDED_KINDS`, and the other names in `needsFromLore`),
  `keywords.js` through `NEEDED_KINDS` (places that keep animals out, and the Journal's check for
  unknown names), `help.js` (the kinds named in the keyword prompt, via `loreKinds`), and `ai.js`,
  which sends `loreKinds()` to the server with `/lore-setup` and `/world-write`.
- Checked: ids are unique across ids and `also`; each kind has words; `as`, `most` and `numbered`
  have the right types and values; no two kinds share a zone key.
- Status: exists. Planned, from WORLD.md "Places out in the country": what the land requires for a
  kind (level ground, a river for a mill, a height for a watchtower; today `land.js` `flatOf`,
  `landscapeNeeds` and `createLand`), the model kit it is built from (today `world.js`,
  `buildings.js` and `fixtures.js`), whether it leads below ground (today a cave's mouth always can,
  `deep.js` `wayDown`), who is there and what's to find. Those fields come with that release, along
  with the outpost lists in `land.js` (`OUTPOST_KINDS`, `LANDMARK_KINDS`), which are still in code.
- Known gap, kept as found: a cave's words are keyed by the zone kind `cave`, but a cave is made as
  an outpost (`outpostKind: "cave"`), so its key is `outpost:cave` and the word "cave" never reaches
  `placeTargets`. `cave1` and `placesOfKind("cave")` work. Fixing it changes which lore links to
  caves, so it belongs in a release that says so.

## Below ground

- Holds: the kinds of place below ground (`deep.kinds`), the sizes of natural place and what lore calls
  them, what a cave's mouth opens on (`deep.mouths`, else `deep.first`), what each kind's way further down
  leads to, and how many creatures stand at each kind of spot (`deep.counts`). What there is to find there
  (`deep.finds`) has a section of its own, below.
- Shape:
  - `first`: a kind below ground, what a mouth opens on when the pack has no `mouths`: `first: "cave"`.
  - `mouths` (optional): `mix`, the share of each natural kind a world's mouths open on by default, and
    `mostly`, the share of the one kind a world chose in New world or by lore (the others share the rest
    as in the mix): `mouths: { mix: { cave: 0.45, cavern: 0.25, system: 0.3 }, mostly: 0.7 }`.
  - `kinds`: an object by kind id (2 to 16 lowercase letters). Each has `dwellers` (see "Who lives
    where") and, optionally, `down`: `[kind, below]` pairs tried in order against one roll from 0 to
    1. The shares must rise and the last must be 1, so every roll leads somewhere. Example:
    `cave: { down: [["cavern", 0.5], ["dungeon", 0.78], ["stronghold", 0.9], ["cave", 1]], … }`.
  - A natural kind (one carved from the rock: the small cave, the cavern, the cave system) also has a
    `size` and `words`. `size` holds `rooms` (chambers, the way in among them; a cavern's great halls),
    `loops` (passages that make a way round), `downs` (ways further down) and `kinds` (how many kinds of
    common creature live there), each `[least, most]`; `deeper`, rooms more for each level below the
    first; and `most`, the most creatures on one level. `words` are what lore calls the size
    (`ww:caves:systems`). Example:
    `system: { words: ["systems", "cave systems", "system"], size: { rooms: [15, 20], deeper: 2, loops: [1, 3], downs: [2, 3], kinds: [4, 6], most: 30 }, … }`.
  - `counts`: least and most by spot tag: `counts: { den: [2, 4], guard: [1, 2], … }`.
- Read by: `land.js` (`DEEP_KINDS` is the kinds' ids in order, `CAVE_SIZES` those with a size, which New
  world's Caves choice offers; `factions.js` and `regions.js`, for what a quest's deep place may be, use
  them through `land.js`), `keywords.js` (`words`, for
  `ww:caves`), `deepcave.js` (`size`, and `downKind` reads the `down` table of each natural kind), and
  `deep.js` (`mouthKind` uses `mouths` or `first`; `NATURAL` is the kinds with a size; `creaturesFor` uses
  `dwellers`, `counts`, and a size's `kinds` and `most`).
- Checked: `first` is a kind; every kind `down` names exists; the shares rise and end at 1; counts
  are whole numbers with the least no more than the most, and there is a count for each spot tag the
  generators place (`den`, `guard`, `captive`, `boss`, `wander`). The kinds `cave`, `cavern` and
  `system` must exist and have a `down` and a `size`: `deepcave.js` and `dungeon.js` still name them in
  code. A size's ranges are whole numbers, least no more than most, rooms from 2, ways down from 1 and
  kinds from 1; `deeper` is a whole number from 0; `most` is from 1 to 40, no more creatures on one level
  than a world's own herd outside by default. A sized kind has words, and no word (nor `mix`) names two
  sizes. `mouths`, when given, opens only on sized kinds, by number shares that add up to 1, and its
  `mostly` is a share above 0 and up to 1.
- Status: exists. The kind names `cave`, `cavern` and `system` are still fixed in code, so a pack can't
  rename or drop them. A kind's name at a way down ("Go down to the cavern") is the interface catalog's
  `hud.prompt.downTo.<kind>`, so a new kind needs that line too. Still in code: which generator builds each
  kind (`deep.js` `deepPlan`), the chambers' shapes and how a passage bends (`deepcave.js` `CHAMBERS`,
  `TWISTS`), the fewest creatures' spots on a level and how far apart they stand (`FEWEST`, `NEAREST`), the
  roof heights and
  fog (`deep.js` `ROOF`, `FOG_RANGE`), and the way down from a dungeon or a stronghold, which
  `dungeon.js` always makes into a cave, by its own chances.

## Things to find

- Holds: what there is to find below ground (`deep.finds`): how much of each kind of find a level has, what a
  chest, a camp or remains holds, what mining and gathering give there, and what gives a hidden chamber away and
  how hard it is to find.
- Shape:
  - `amounts`: New world's choice, by id, as a share the counts are scaled by:
    `amounts: { few: 0.5, some: 1, many: 1.6 }`. `deeper`: how much more again for each level below the first
    (`0.2`).
  - `places`: by kind below ground, `counts` of `chest`, `vein`, `growth`, `remains` and `hidden`, each
    `[least, most]` at a share of 1, and the sorts of `remains` it has:
    `system: { counts: { chest: [3, 5], vein: [3, 5], growth: [3, 5], remains: [2, 3], hidden: [1, 2] }, remains: ["camp", "fallen", "cart"] }`.
    Besides these, the lair (a built place's boss room) always has a chest, and so does each hidden chamber. A
    built place has no veins, growth or hidden chambers, since its walls are kit pieces.
  - `chests`: one entry for each depth from 1, the last for any deeper: the ruleset's treasure tier for its
    coin and what comes with it (`srd.js` `SRD_LOOT`, rolled by `combat.js` `lootOf`), the tier of the best
    chests (`best`: the lair's and a hidden chamber's), and how many `goods` beside:
    `{ tier: "treasure_low", best: "treasure_mid", goods: [1, 2] }`. The SRD itself has no treasure tables;
    these are the ruleset package's, the same ones a beaten creature's pockets use.
  - `tierFrom`: the party level a treasure tier is given from, by tier: `{ treasure_high: 5 }`. A chest or
    remains with a tier its party is below gives the tier below it instead (in `SRD_LOOT`'s order), so a
    party under level 5 never finds rare magic things in a chest, however deep: the creatures below ground
    are scaled to the party, so any party can reach the deepest chest. The same chest gives the same for the
    same party level.
  - `goods`: `[name, depth]` pairs, each an item the game has and the depth it's found from:
    `["Chain shirt", 4]`.
  - `remains`: by sort (a cold `camp`, someone `fallen`, a miner's `cart`), its `goods`, how many it holds
    (`take`), a treasure tier for its coin or `null`, and the share that leave a `note` to read.
  - `veins`: by kind, what mining gives (`gives`, the commoner first, as `gatherRoll` reads a list: of two,
    the second comes about a third of the time; the surface's five-long `mine` list gives its last, the gem,
    about an eighth of the time), the ore's `colour`, and `crystal: true` with `from` (a depth) for one that
    grows as crystals: `crystal: { gives: ["Stone", "Rough gem"], crystal: true, from: 2 }`. `growth`: what
    gathering gives.
  - `hidden`: `signs`, what gives a hidden way away and the SRD skill that finds it
    (`{ draught: "perception", glow: "perception", stones: "investigation" }`), and `dc`, the check's DC at
    each depth. The player notices a way when their passive score in that skill (10 and its modifier) makes
    the DC as they come near, or when they read a note pointing at it: a noticed way is marked on the map and
    opens with no roll. One not noticed is searched from close by with the skill's check; a failed search
    gets the same d20 for the rest of that game day (`findplay.js`), so it's tried again the next day.
- Read by: `finds.js` (how many, what's held, notes, the checks), `deepcave.js` (`naturalFinds`, `findLook`:
  veins' kinds and colours, the signs), `dungeon.js` (`builtFinds`), and `land.js` (`FIND_AMOUNTS`, the
  amounts' ids in order of their shares, for New world and `ww:finds`).
- Checked: there are amounts, each a lowercase id with a share from 0 to 4, and `deeper` from 0; every kind
  below ground is counted, only with kinds of find, each a range from 0, and has remains the pack describes;
  chests have at least one depth, each with the ruleset's tiers and goods as a range; every good, remains'
  good, vein's and growth's yield is an item the game has (a shop's stock, what gathering finds or what's
  made) with a price (`vendor.js` `worth`; `setting.js` `itemNamed` and `knownItem`); a remains' note share is
  from 0 to 1; there's a vein of ore that isn't crystal; there are signs, each found by one of the SRD's
  skills; every DC is a whole number from 5 to 30; and `tierFrom` is there, each of its tiers the
  ruleset's and each level a whole number from 1 to 20.
- Status: exists. The words are the interface catalog's (`locales/en/finds.json`): a new amount needs
  `land.finds.<id>`, a new sort of remains `finds.prompt.<sort>` and `finds.remains.<sort>.searched`, and a
  new sign `finds.prompt.<sign>` (offered once it's noticed) and `finds.hidden.noticed`, `found` and
  `missed.<sign>`; rubble not yet noticed is offered as `finds.prompt.search`. Still in code: how
  each find looks (`deepcave.js` `findLook`, from the kit and simple shapes), how far apart things stand, and
  the share of notes that point at a hidden chamber, the lair or a way down (`finds.js`). Chests aren't locked
  or trapped, since the game has no rules for locks and traps yet.

## Who lives where

- Holds: which creatures live in each kind of place.
- Shape, below ground: each deep kind's `dwellers`, `{ common: [ids], boss: [ids] }`, creature ids
  as `animals.js` `ANIMALS` has them:
  `stronghold: { dwellers: { common: ["bandit", "bandit", "hobgoblin", "orc"], boss: ["bugbear", "witch", "wizard", "ogre"] } }`.
  A name may repeat to make it likelier. Depth works through toughness: `creaturesFor` allows common
  creatures up to a quarter, and bosses up to half, of the player's level plus the depth less one,
  by the SRD's challenge rating. In a natural kind, a level has only some of its common creatures, as
  many kinds as its `size.kinds` says, one kind to a room, and no more creatures in all than
  `size.most`.
- Read by: `deep.js` `creaturesFor`.
- Checked: each kind has a non-empty `common` list and a `boss` list, and with `bodies` given, every
  name has a body.
- Status: below ground exists. Surface habitats are planned: they are `animals.js` `HABITATS`
  (creature → `["water", "caves", "ruins", …]`) today, and move with the next release that reworks
  the creatures out in the country.

## Trades

- Holds: the trades a vendor can follow and what each looks like.
- Shape: `vendors.kinds`, by trade id, each with `label` and `guidance` (its words), `named` (a
  pattern for building names that mark one), `stock` (`[{ name, description, price }]`) and `wants`
  (a pattern for what it buys); `vendors.looks`, by trade, the kit models for its stall and sign:
  `smith: { stall: "stall-blacksmith", sign: "sign-blacksmith" }`; and `vendors.values`, prices by
  item name.
- Read by: `vendor.js`, `main.js` (stalls and signs), and the server's stock instructions, which get
  the trade's words from the client.
- Checked: each trade has a label, guidance and a stock list, and every look is for a trade the pack
  has.
- Status: exists, in `pack.js`.

## The words

- Holds: what the game says in this setting: `things` (things to use and their choices), `arrivals`,
  `sights`, `errands`, `joining`, `camp`, `acts`, `animals`, `coats`, `dogLore`, `horseLore`,
  `sleep`, `sleepBed`, `beasts`, `outlaws`, `combatTalk`, `foes`, `spoils`, `fight`, `recipes`,
  `gather` and `currency`.
- Shape: as each is documented in `pack.js`.
- Read by: `main.js`, `interactions.js`, `npcs.js`, `combat.js`, `craft.js`, `gather.js` and others,
  through `PACK` and the helpers in `pack.js`.
- Status: exists, as English in `pack.js`. These become catalog files per pack later
  (TRANSLATING.md); until then `checkPack` doesn't check them.

## Model kits

- Holds: which models a setting's places are built from.
- Status: planned. Today the cave and dungeon pieces are `KIT` in `deepcave.js` and `PROPS` in
  `dungeon.js`, the town's buildings and props are in `world.js`, `buildings.js` and `fixtures.js`,
  and the models are in `kit/fantasy`. They move with "Built places worth exploring" and "Places out
  in the country".

## Colours and light

- Holds: the sky's palette, the light below ground and other colours that belong to the setting.
- Status: planned. Today the sky's colours are in `world.js` and `sky.js`; the player's torch below
  ground (`0xffb36a`), the rock and floor colours and the fog are in `deep.js`; the crystals', fires',
  daylight's and the lair's lights and each way down's glow by where it leads (`LAIR_LIGHT`, `DOWN_GLOW`)
  are in `deepcave.js`; and the dungeon torches' light is `TORCH_LIGHT` in
  `dungeon.js`.

## Effects

- Holds: how spells, blows, fires and the little things in the air look (`effects`, `EFFECTS` in
  `pack.js`). The code (`fx.js`, `fxlooks.js`, `fxworld.js`, `spellfx.js`) knows the sprites, the shapes
  and the fields and decides when and where; every look is here, so another setting restyles all of it
  without code.
- Status: in use. `checkPack` checks all of it (`fxlooks.js checkEffects`). A pack with no effects, or with any part
  missing or wrong, still runs: the game reads it through `fullEffects`, which gives every missing table as empty, so
  it simply draws less (and a campfire is still the game's logs, plain flame and light).

`kinds` has a look for each of the lights people carry and leave (`light`, `dancing`, `daylight`, `flame`) beside
those for conditions: its `colour` is what the real light shines in (`lights.js`). `start.goods` is what a new
character has with them (`[{ name, description, quantity }]`, a torch here); `checkPack` checks each.

`recipes` are the emitters, by name. Each is a burst of `count` particles, or `rate` a second while it
runs (a projectile's head and trail, a fire, something held on a creature), of one `sprite`:

| Field | What |
| --- | --- |
| `sprite` | `glow`, `spark`, `flame`, `smoke`, `ring`, `star`, `shard`, `wisp`, `rune`, `drop`, `leaf`, `dust`, `scorch`, `frost`, `slash`, `mote`, `splat` (drawn in code: there are no texture files) |
| `blend` | `add` (light added to the picture: fire, magic, sparks) or `alpha` (laid over it: smoke, dust, a scorch) |
| `count`, `rate` | how many at once (0 to 200), how many a second (0 to 400); one of them above 0 |
| `life` | a least and most, in seconds (0.02 to 30) |
| `shape`, `radius` | where they start and which way they go: `point`, `sphere`, `shell` (a negative speed draws them in), `disc` and `ring` (flat), `cone`, `line` |
| `speed`, `rise`, `gravity`, `drag`, `wander`, `drift` | how they move: m/s, m/s upward, m/s² down, a share a second, a random push, a wind along x and z |
| `size`, `colour`, `alpha` | one to three values over the life (start, middle, end); sizes in metres, colours as numbers |
| `spin`, `upright` | turning (rad/s), and standing upright (flames) in place of a random turn |
| `face`, `stretch` | `camera`, `stretch` (along the way it moves, by `stretch` seconds of it), `ground` (flat, a mark) |
| `lit` | takes the light of where it is (smoke, dust) in place of glowing |
| `light` | a light it borrows for a moment: `colour`, `strength`, `range`, `seconds` |
| `flash` | a bright flash, left out when the player's system asks for less motion |
| `from` | the least Display → Effects → Amount it's drawn at: `low` (what a fight needs), `normal`, `high` |
| `reach` | metres from the camera past which it isn't made |

The rest name recipes:

- `flight`: drawn along a spell in flight, the first untinted (its core), the rest in the spell's colour; `impact`:
  thrown out where a spell lands on one target, in its colour.
- The code also draws a few recipes by name, which `checkEffects` requires: `lightning-arc`, `lightning-glow`,
  `hold-rune`, `area-glow`, `gather`, `gather-glow`, `douse-steam`, `hex-head` and `radiant-trail`
  (`fxlooks.js NEEDED_RECIPES`).

- `damage`: a look for each of the SRD's kinds of damage (all thirteen; checked against combat.js
  `DAMAGE_TYPES`): `colour`, `gather` (at the hands while casting), `head` and `trail` (what flies),
  `burst`, `mark` (left on the ground), and optionally `fall` (light from above) and `shake`. `plain` is
  the kind whose look a spell takes when its damage has none. `blast` is how it looks over a whole area, as one shape
  (`blasts.js`): `style` (`fire`, `frost`, `lightning`, `pressure`, `light`, `implode`, `splash`), `colours` (three, hot to
  cool) and `pieces` (recipes: the few sparks or flakes thrown out of it). Without one, an area is filled with `burst`.
- `areas`: spells seen by their own look over an area (most do no harm), by their id in the ruleset: `style` (`drift`, `weave`, `hush`, `glimmer`,
  `slow`, `dread`, `hues`) and `colours` (three, light to dark). One that isn't here has its `kinds` look over its area.
- `kinds`: what a spell does besides harm (held, running, slowed, hindered, marked, calmed, mending, a
  shove, the two reactions, and one that comes to nothing): `colour`, `burst`, `held` (while it lasts).
- `blows`: a swing's arc and a hit by the weapon's kind of damage (and `unarmed`), what a hit throws off
  by what it struck (`struck`, with `kin` naming one for each SRD kin, `ghosts`, and `armoured`, the AC
  from which armour sparks), `crit`, `miss`, `block`, `fall`, `fallSpirit`, an arrow's `head` and
  `trail`, the `number` recipe and the numbers' colours, and how hard the camera shakes.
- `fires`: each kind of fire's `emitters` (a recipe with a `rate` and where above the fire it starts),
  how far it's drawn in full and at all (`near`, `far`) and its `light`. The game lights `campfire`,
  `embers` (one put out) and `campsite`; `deepFires` names the pieces below ground that burn and the
  light colours of camps with no fire piece; `roomFires` maps a room's glows (`hearth`, `forge`,
  `candle`) to fires.
- `ambient`: `fireflies` (with their `hours`), `motes`, `drips` (and their `splash`), `mist`, `glint`
  (every so many seconds) and `shimmer`, each a recipe and how many at most.
- `work`: what a stroke at a vein or a tree, a chest opened, rubble cleared and a level gained throw off.

## Ways to move

- Holds: what can climb, glide, fly or float, and what lets it (a winged body, a spell, later a
  glider or a parachute from another pack).
- Status: planned, with WORLD.md "Ways to move". Nothing moves off the ground yet, so there is no
  field.

## Still fantasy in code

A later contributor can work down this list. Each item names where the fantasy table is today.

- The outposts and landmarks out in the country, and what the land needs for each: `land.js`
  `OUTPOST_KINDS`, `LANDMARK_KINDS`, `PLACE_KINDS`, `flatOf`, `landscapeNeeds`.
- Names for places and people: `zones.js` `TOWN_NAMES`, `INN_NAMES`, `COTTAGE_NAMES`,
  `CAVE_NAMES`, `FARM_NAMES`, `LANDMARK_NAMES`, and what's said of being near each (`besideWords`).
- Town building kinds and their models: `world.js`, `buildings.js`, `houses.js`, `fixtures.js`.
- The generators for each kind below ground, their roofs and fog, how their chambers are shaped and
  their passages bend, and a dungeon's or stronghold's way down: `deep.js` `deepPlan`, `ROOF`,
  `FOG_RANGE`; `deepcave.js` `CHAMBERS`, `TWISTS`; `dungeon.js` (variants crypt, ruin, vault and keep).
- Cave and dungeon pieces: `deepcave.js` `KIT`, `dungeon.js` `PROPS`.
- Surface habitats: `animals.js` `HABITATS`.
- Colours and light: see "Colours and light".
- The server's own words: `server.mjs` `LORE_KINDS` (its fallback list), the sentence after the list
  ("Square, fountain, taverns, shops, smithies, temples, halls and homes stand in town1"), the
  `"tavern1" is the first tavern` example and the JSON examples, and `wilds` as the forest's other
  name in `loreSlot`.
- Help and the New world screen: the keyword examples in `keywords.js` `KEYWORD_GUIDE`
  (`ww:tavern1, ww:home6, ww:forest1` and the rest), the keyword lines in `locales/en/help.json`,
  and the list of places in `locales/en/new-world.json` (`newWorld.land.everythingAbout`).
- Places that count as landmarks for quests: `questplay.js` (ruins, stones, graveyard, watchtower).
- The set conversations (`dialogue.js`), the default bodies and outfits (`people.js`), and the
  prompts' own wording ("a small town").

## How to add a kind of place

With this contract, a new kind of place is one entry in `places`. That entry alone reaches:

1. the keyword reader: `zones.js` reads its words and numbered names (`placeTargets`,
   `placesOfKind`, `needsFromLore`), and `keywords.js` reads them through `NEEDED_KINDS`;
2. Help's keyword prompt, which names every kind with `most` (`help.js`);
3. the server's instructions, which list the kinds the client sends, and the checks on the AI's
   answers, which keep only numbered names of those kinds up to `most`.

Still by hand:

- the generator that builds it (`land.js`, `zones.js` `buildZones`, `world.js`), and its names,
  arrival lines and things to use (`zones.js`, `pack.js`);
- the server's fallback `LORE_KINDS` and the sentence after the list, if the kind belongs in the
  fantasy pack;
- an example in `KEYWORD_GUIDE` or Help's keyword lines, only if the kind needs its own;
- the New world text that lists the places out in the country, if it is one.

Run `node tests/wanderworld-setting.regression.mjs` after adding it: `checkPack` must still pass.

## Security notes

This section is the validation note for the change that sends the pack's kinds of place to the server.

What is sent: the client sends `loreKinds()` as `kinds` with `/lore-setup` and `/world-write`
(`ai.js`), and the server puts them into the instructions it gives the AI. `server.mjs`
`loreKindsFrom` checks them.

Accepted: an array of 1 to 40 entries, each an object with exactly two own fields, `id`, a string
matching `^[a-z]{2,16}$`, and `most`, a whole number from 1 to 60, with no id given twice. The result
is an object with no prototype, so an id such as `constructor` is an ordinary kind. Each entry's
fields are read once, so what was checked is what is used.

Rejected, whole: anything else. If one entry is bad, the whole list is dropped and the built-in
`LORE_KINDS` is used, so nothing sent is ever partly used. The caller is not told: the response has
no sign that its list was replaced. The words for each kind aren't sent: the server's instructions
name only ids and counts, and leaving the words out keeps free text out of the prompt.

Where it goes:

- The instructions: only into the list the built-in one occupies ("…counting from 1 ("tavern1" is the
  first tavern): <list>. town1 is the main settlement…"), written by `loreKindList` as
  `id (up to most)`.
- The answer filter: the same kinds decide which numbered names in the AI's answer are kept
  (`loreSlot`, through `checkKeys`, `checkLoreSetup` and `checkWorldWrite`).
- The request side: the same kinds also filter the `placed` names the client sends, in `/lore-setup` and
  `/world-write`, and the `places` it sends in `/world-write`, before they go into the prompt
  (`loreSlot(item.slot, kinds)` in each route; an item whose slot isn't a kind of the list is dropped).

Who can call: the routes are registered with `api.registerPrivilegedRoutes` under
`/api/wanderworld`, and the package's manifest asks for the `routes` permission. `ai.js` notes that
such routes sit behind the Engine's privileged gate, that a session on another device needs the
Engine's admin secret and that loopback is exempt, and it sends the secret when it has one. That is
what this repository records. The gate itself is the Engine's, and this package's code and tests don't
cover it, so who else can reach the routes is not established here. The tests call the handlers
directly.

Narrower than what the caller already controls: anyone who can call the routes already supplies much
more free text for the same prompts: `setting`, `worldName`, `persona`, `characters`, `entries` (titles,
keys and content), `placed` names and titles, and in `/world-write` also `premise`, `people` and
`places` lore. `kinds` can carry only 40 ids of lowercase letters and numbers up to 60, and anything
else in it is dropped whole, so it is a narrower channel than any of those.

Cost: no extra AI call, and no change to the token limit of any call. The list in the instruction is
at most about 1,200 characters (40 kinds of up to 16 letters and "(up to 60)"). The set of numbered
names kept from an answer can grow from about 105 (the built-in list's total) to at most 2,400 (40
kinds at 60 each); in practice the answer's token limit (4,000 for `/lore-setup`, 6,000 for
`/world-write`) bounds it far lower.

Unchanged by default: with nothing sent, or anything refused, the instruction is byte-identical to the
one before this change, and so is the one made from the fantasy pack's own list. This was checked against
the previous `server.mjs`: 21 prompts, covering every combination of places and people in the lore
setup and every step of world writing, each sent with no kinds, the fantasy list and a refused list.

Tested in `tests/wanderworld-server.regression.mjs`.

- Accepted: a good list is used and listed as sent; the fantasy pack's list gives the built-in text
  word for word; 40 entries; ids that are property names or prompt words (`constructor`, `length`,
  `prototype`, `ignore`, `system`, `assistant`) are listed as sent and, in the filters, keep numbered
  names up to their counts and nothing else; a getter on an entry is read once.
- Rejected, each with the built-in text in its place: not a list, an empty list, 41 entries, an id of
  17 letters or of one, capitals, digits, a space, a quote, a closing bracket, a comma, a newline
  (trailing, or followed by instruction-like text), a carriage return, a NUL (trailing or leading), a
  line separator, an id of `__proto__`, an own `__proto__` key (beside the two fields, instead of the
  id, or as the list), a hole in the list, a list of holes, an array-like, an entry that is an array,
  `null` or text, an id that isn't a string (a number or a String object), look-alike letters from
  other scripts (Cyrillic, Greek, full-width, a dotless i, a Kelvin sign, a combining mark, a
  zero-width space), a count that is text, `"04"`, `NaN`, an infinity, negative, zero, a fraction,
  past 60 or a boxed number, an id given twice, an extra field in an entry, and one bad entry among
  good ones.
- Through the routes: the kinds sent reach the instructions and limit the AI's answer in both
  `/lore-setup` and `/world-write`, they filter `placed` in both and `places` in `/world-write`, and a
  refused list leaves no trace of its text.
