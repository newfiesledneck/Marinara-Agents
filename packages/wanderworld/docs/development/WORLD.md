# Wanderworld world and gameplay plan

Status: agreed in outline on 2026-12-19, with the maintainer's answers folded in. A reviewer that
didn't write it checked it against the code the same day, and its findings are folded in too. Stage 0
is under way; "Progress" below says how far.

## Progress

As of 2026-12-20, at version 0.8.0 on the dev catalog:

- **Stage 0 is done** apart from the setting pack contract: the test page and picture tour; the
  translation catalog with the Settings window, the menus, New world, the HUD, Help, the Journal and
  the fight display read from it; the Settings text and Help rewritten short and corrected against
  the code; the Settings tidy, with labels and menu paths that follow renames; the quality preset
  and the Measure button; the generator version, place record and one-time rebuild that let a world
  survive a change to the land; and two playtest rounds with their fixes.
- **Found and fixed on the way:** six things a save was losing on every reload (the build, the
  bestiary, hand-set spell slots and three marks), and the game not loading on Safari before 16.4.
- **Before the first release that changes the land:** every world has to be opened once, and each of
  its regions entered, under 0.8.0 or later, so that its place record exists.
- **Still to move into the catalog:** the text of talking, illustrating and the assistant, the
  messages in `main.js`, the look tables, and all game text (see "Narration as data" below).
- **Still owed:** a second check against the code of the Settings, Help and README statements that
  the first checks compared with the old wording only; a third playtest for what the first two did
  not reach (block, dodge, spells, bows, companions in fights, crafting, gathering, a coach).
- **Next:** the setting pack contract, then "Sky" in the world lane and "Caves of every size" in the
  play lane.

## The aim

Wanderworld should become a real RPG that's fun to explore: a world each player builds to their own
taste and lore, on a design that serves today's fantasy setting and later a modern, science-fiction
or wasteland one. The model is the open-world RPG as a genre: a land with many places worth walking
to, each with something to find. The difference is that no world here is fixed. A world is put
together from features (landforms, climate, kinds of settlement, kinds of place, who lives there and
what threatens them), so two worlds differ in ways a player notices, and a world made from a player's
lore matches that lore.

Every place a player can explore is held to the same bar, whether it's a cave, a dungeon, a ruin or
something added later. Some are small, some are great halls, and some are long systems with
branches, and each has something in it that rewards going to the end.

The screenshots the maintainer sent are used for ideas only: a town on a plateau above the sea, a
waterfall off a cliff, a canyon with a ramp up its side, open meadow with clumps of trees, a square
with a fountain and market stalls, warm low sunlight, gliding off a height. The plan builds those
ideas with Wanderworld's own models and look. It doesn't copy that game's art, names or places.

## Decisions made (2026-12-19)

- **Order:** the look first, then the land, then towns, with gameplay and the underground alongside.
- **Heavy visual options** such as real shadows are built, each with a switch, and start switched
  on. A default is revisited only if testing shows it's too heavy.
- **Buildings:** keep the current building kit. Use what's already downloaded and unused, extend the
  structures we have, and design new ones from the kit's pieces.
- **Ways to move:** wanted, in several forms. Climbing, ladders, falling, gliding, floating and
  flying, with feather fall and winged characters, and room for parachutes and gliders in other
  settings.
- **Translations:** start a translation catalog now, as a first step, and move the text players see
  into it so the language they've chosen is read from there.
- **Pace:** carry on from one release to the next without waiting, and report what's done after each
  so it can be reviewed as the work goes.
- **Old worlds:** no "Classic" generators kept for them. The maintainer has the only installed copy,
  so a world from an older version gets a one-time regenerate.
- **Places:** the bar set for caves applies to dungeons and to every other kind of place that's
  added. Worlds are generated from features so each one feels different and true to its lore.

## Where the game stands

Short findings from the code that shape the plan.

**The land** (`src/land.js`, `src/world.js`)

- (Since the land work) Ground height is a stored grid with a point every 2 m (`src/terrain.js`): noise
  shaped into hills, ranges, valleys, crags and plateaus, worn by water, with level ground for the town
  and each place. `src/ways.js` holds the rules for walking on it.
- The player can't climb ground steeper than 0.84 m for each metre along, and slides off anything much
  steeper. Animals keep to the same slopes. Townsfolk and companions follow the ground's height and
  don't ask about slope yet.
- Roads and paths are found over the land, round what's too steep, and graded so they can be walked both
  ways. A road comes onto a place's ground by its open front, not through its houses and fences.
  Townsfolk and animals still walk straight or hop between waypoints.
- Hollows: a walker slides along a face too steep to stand on, so they can come down into ground that
  a grid of steps says nobody reaches. `hollowsOf` in `src/ways.js` follows the walker's own rule from
  the town outward and finds what has no way back. A patch of gentle ground counts as one place, so
  only its edges and the steep ground are gone over metre by metre. `openHollows` in `src/land.js` cuts
  a way out of each one of 4 m² or more, then looks again only where the ground moved. A way out has to
  work on ground 5% steeper than it is, so none depends on the exact spot. A few worlds keep a small
  hollow: the way into those is a long scramble along a cliff that works from one spot and not the next.
- Whoever changes the ground or a bridge after `createLand` (a settlement being laid out) calls
  `land.groundSettled(mine)` once, after the last change and before anything is read off the land. It
  opens any hollow that made and works out again what can be reached. `mine(x, z)` says which ground is
  the settlement's own, which it leaves alone. Roads keep their number and their start.
- A place with no way to it gets a path. If that fails it's moved and the land made again. If it's
  still cut off after that and nobody asked for it (the seed added it: `spare` in the landscape), it's
  left out. A mill whose ground didn't come out level counts as cut off.
- Every body of water has its own level: a river that runs downhill in reaches, rapids and falls, lakes,
  tarns and ponds in the land's hollows, and streams that run out of the lakes (`src/water.js`). There's
  no sea.
- Trees and rocks are dropped at random over the whole region, which is why it reads as one even
  forest. Nothing clumps. Rivers, ponds and roads are kept clear, but steep ground isn't. Small
  plants (grass, flowers, ferns) grow only round the town and at the foot of some trees; the open
  country has a ground texture and nothing more.
- Past a region's edge there's only a belt of simple trees fading into the fog: no far hills and no
  sea. A region ends at a "Travel to…" prompt, and the next region's land
  doesn't match the edge you left.

**Towns** (`src/world.js`, `src/buildings.js`, `src/houses.js`)

- Every town is a square lattice of 18 m blocks with 6 m streets. The seven layouts choose which
  blocks are built; the three newer ones add ponds and gardens but keep the lattice.
- Buildings are rectangles on a 2 m grid, face one of four directions, and stand on flat ground at
  height zero.
- There's one wall: a square stone wall with towers, on or off.
- The map, zones, street names, waypoints, lamps and kerbs all read the lattice.

**Below ground** (`src/deepcave.js`, `src/dungeon.js`, `src/deep.js`)

- A typical cave is three or four chambers in a single chain with one side den: about 55 m of
  passage, and about 37 m from the way in to the way down. Nothing branches or loops.
- It holds three spots for creatures and a few rocks and crystals. There's no loot: chests and coin
  piles are decoration, ore can't be mined inside, and there's nothing to read, unlock or avoid.
- The floor is flat, a cave's roof is low (a cavern's rises to 15 m), pools are solid, and nothing goes up or down except the one
  way to the next level.
- Nothing is remembered. There's no map of the inside, and each visit builds the same level again
  with the same creatures, minus any beaten in the last few days.
- Sizes can't be chosen. Unless a region's purpose or a quest names a kind, the first level below a
  mouth is the small cave, and the only settings are on or off and how many mouths lead down.
- The creature lists, kit pieces and colours are written into the code for a fantasy setting.
- What helps: one piece of code carves any plan into rock, walls and collision, so a bigger or
  branching plan needs no new drawing code. Fights and companions already work below ground.

**Light, weather and effects** (`src/world.js`, `src/weather.js`, `src/spellfx.js`)

- The sky is one flat colour that changes with the hour. There's no sun or moon to see, no stars
  and no clouds.
- There are no real shadows, only a dark blob under each figure, and no tone mapping.
- Weather has twelve kinds with rain and snow particles. There's no wind, and rain leaves no mark
  on the world. Weather isn't a New world choice.
- Spell effects are small glowing spheres and rings: a bolt with a trail, a burst, a ring. Each is
  made new and thrown away, with no cap on how many. There are no hit flashes, damage numbers or
  splashes.

**Maps** (`src/map.js`)

- The Journal map is a drawn picture of the land with roads, blocks and places. There's no minimap
  on screen, no unexplored state, and arriving somewhere is a line of text.

**Making a world** (`src/menu.js`, `src/land.js`)

- New world has thirteen land pickers (hills, mountains, river, settlement, layout, walls, market,
  streets, size, more settlements, farms, landmarks, out in the country), each with "Surprise me".
- Season, weather, how wooded the land is and anything about caves aren't offered there.
- Lore can set the settlement, walls, size and season by keyword, and numbered place keywords can
  add mountains, a river and caves. It can't choose a layout, a climate or a land style.
- The kinds of place a world can build are listed by hand in three spots: the keyword reader, and two
  of the server's instructions to the AI. A new kind has to be added to each.

**Text and languages**

- All the text is English written into the code: roughly 3,000 to 4,000 strings in about 30 files,
  of which about 2,000 are interface text (settings, pickers, the HUD, the Journal, Help) and the
  rest is game text (the setting's words in `src/pack.js`, set conversations, quest text, names).
- Marinara already hands the game the player's language, and the game ignores it.
- Sentences are often assembled in code, with English plurals, "a" or "an", and lists joined with
  "and". Some text is drawn onto signs, nameplates and the map, where length matters.
- Other packages in this repository (Beholder, Memory Nag) show the pattern to follow: an English
  catalog file beside the source, bundled into the client, with a small lookup helper.

**Tools and limits**

- The local test page used to play the game and look at models was in a temporary folder that has
  been cleaned out. It has to be rebuilt before anything can be checked by eye.
- Performance has only been measured on the maintainer's desktop. The budget in `docs/CONCEPT.md`
  is 30 frames a second on a mid-range phone, and no phone has been measured. The same budget asks
  for about 150 draw calls, and the desktop readings are already 210 to 418, so the budget is
  restated from real numbers in Stage 0.
- The zip is 79 MiB of the 100 MiB allowed, and our own build stops at 90. New terrain, sky and
  effects are made in code, so they add very little. New models add more.

## Rules for all of this work

1. **Worlds move forward; nothing is kept for old worlds' sake.** Worlds are rebuilt from their seed
   each time they open, so a changed generator moves the land under an existing town. The game has
   one installed copy today, the maintainer's, so the plan doesn't keep old generators alive. Each
   world's save records which generator version made it. When a world from an older version is
   opened, the game regenerates it once: new land and town from the same seed and choices, with its
   people, relationships, memories, quests, belongings and lore kept, and names, homes and lore tied
   to a place moved to the nearest place of the same kind. It says what it did. One version number
   covers the land, plants, town, underground and regions together, and a region made later for an
   old world uses the current version. State saved by position or order (felled trees, gathered
   spots, beaten creatures, a quest's captive) is cleared or re-checked by the regenerate, since
   those keys stop meaning what they did. An old layout stays
   only where it's still wanted as a choice on its merits (a planned grid city, say), and it's free
   to change. This rule gets another look before the package has other players.
2. **Everything new is a choice when a world is made.** Each has a New world picker, a "Surprise me"
   that picks sensibly, a place in Regenerate, a lorebook keyword, and works with the AI off.
3. **Every visual effect has a Display switch** with an explanation. Effects start switched on,
   heavy ones included, and each can be turned off.
4. **Nothing unreachable.** Any plateau, canyon floor, island or cave chamber the generator makes
   has a way to it that a player can take, checked by the generator the way quests check that they
   can be finished.
5. **The setting is data.** A generator never names a goblin, a crypt or a thatched roof in its
   code. The kinds of place, the model kits, who lives where, the colours and the words all come
   from the setting pack, so a bunker, a subway or a derelict ship can later be the same kind of
   place as a dungeon with a different pack. New code follows this from the start; the fantasy
   tables already in the code move into the pack as each area is reworked.
6. **Text goes in the catalog.** After the first step below, no new text a player sees is written
   into the code.
7. **The package's own rules still hold:** SRD-only rules content, credits for anything made in
   Blender, Help and the README updated with each release, a release note for each version, and
   the zip under the size gate.
8. **New code goes in new modules** (`terrain`, `town`, `sky`, `fx`, `i18n`) where it can.
   `world.js` and `main.js` are very large already, and one file has one writer at a time.
9. **A world's choices describe the world; Display settings say how much of it a device draws.**
   "How wooded" belongs to the world, and Display's "Trees and plants" stays as this device's share
   of it. Where a global setting describes the world today (the weather, the season, how many cave
   mouths lead down), it moves into the world's choices, and the one-time regenerate carries its
   current value over. A new switch never reuses an old key with a new meaning: `shadows` means the
   blob under a figure today and keeps that meaning.
10. **Lore and the AI learn each new thing in the release that adds it.** A new kind of place or a
    new choice reaches the keyword reader, the keyword guide and the server's instructions to the AI
    together, from one list in the setting pack.

## Stages of work

Each line below is one release unless it says otherwise. A feature release is a minor version (the
first is 0.8.0) and a fix is a patch. Numbers are given out in the order releases finish, so the
tables use names. Size is rough: S is one agent and one sitting, L is several rounds.

Two lanes run at once on different files. The **world lane** takes the look, the land and towns in
order. The **play lane** takes translations, the underground, discovery, the livelier town and
quests.

Some files belong to both lanes: the settings list and its screen (`settings.js`, `hud.js`), Help,
the keyword guide, the catalog, `main.js`, the README and the release notes. Builders don't write
those in parallel. A builder delivers its feature in modules of its own, with a short list of the
settings, text and hooks it needs, and the overseeing session wires those into the shared files one
release at a time. The interface text is moved into the catalog before the first world-lane release
adds a setting.

### Stage 0: foundations

This stage changes little a player sees: the fixes from the playtest, and text that reads the same
as before from its new home.

| Step | Lane | What | Size |
|---|---|---|---|
| Test page | world | Rebuild the local test page inside the package (`dev/`, not shipped in the zip): the real game with a stand-in for Marinara and for the AI, the model viewer, and debug controls to jump to a place, set the hour and weather, and fly the camera. Add a "picture tour": a script that takes the same set of views every time, so before and after can be compared by an agent or by the maintainer. | M |
| Measurements | world | A counter for frames, draw calls and triangles on the test page, a baseline written into `docs/PERFORMANCE.md` with the budget restated from it, a Settings → Debug "Measure" button for trying a phone, and a Display quality preset (Low, Medium, High, Custom) over the individual switches. | M |
| Worlds move forward | world | A generator version kept in each world's save, the one-time regenerate for a world made by an older version (built on the Regenerate the game already has, which matches places by kind and order), a test that a regenerated world keeps its people, relationships, memories, quests and lore, and the two save lists that drop unknown choices extended so new choices are kept. | M |
| Translation catalog | play | The mechanism: an English catalog beside the source (`src/locales/en.json`), a lookup helper with named values and plural forms, the language taken from Marinara, lists and plurals through the browser's own language rules in place of hand-made English ones, and a test of the package's own that every key used exists (the repository's shared locale check is extended when the pull request is prepared). The pattern to copy is Otome Forge, the other Home tab game. Text direction is read along with the language. Then the interface text moved into it, a group of files at a time, with a test that renders each screen and compares what a player reads before and after: settings and their explanations, the New world pickers, the menu, the HUD, the Journal, the Inventory, Help and the keyword guide's prose. Server error messages become codes the client looks up, which is a server change and gets a security review. Text drawn on signs, nameplates and the map is checked for length and for scripts the font lacks. | L |
| Setting pack contract | play | What a setting pack is, written down and checked by a test: kinds of place, model kits, who lives where, colours, words, and what can climb, glide or fly. Today's `pack.js` and the fantasy tables in other files are described against it, and tables move behind it as each area is reworked. The hand-kept lists of place kinds are the first to move. | M |
| Playtest, round 1 | play | An agent plays the newest systems on the test page: caves, dungeons and strongholds, each kind of quest from offer to reward, travel between regions, a fight by turns, a shop. It reports what's broken with pictures; fixes ship as patches. | M |

The catalog is also where text is reviewed, reworded, added and removed, so it's built for that:

- **One file per area.** Settings, New world, the menus, the HUD, the Journal and Help each get a
  catalog file of their own, and so does each kind of game text in a setting pack (conversations,
  quest wording, items, places). A reviewer reads one area at a time.
- **Rewording never touches code.** Keys name what a line is for, not what it says, so a line can be
  rewritten, shortened or split into simpler sentences in the catalog alone. A test checks that a
  reworded line still has the named values the code fills in.
- **A text report.** A script writes a readable sheet for each area: every line, where it shows, and
  any limit on its length. It flags lines nothing uses, lines the code asks for that are missing,
  and lines too long for a sign, a nameplate or the map.
- **Review passes.** Once an area is in the catalog, a reviewer that didn't write it goes through
  it with the interface-writing guides (or the game-prose guide for story text) and returns a sheet
  of current line, proposed line and reason. The maintainer sees the sheet before lines change.
  Settings explanations go first, since they're the longest and the most in need of simplifying.
- **A setting is declared once.** One entry gives its name, its control, its section and what it
  depends on, and its label, options and explanation are catalog lines found by its name. The
  Settings screen, Token use and Help's list of settings are built from those entries, so adding or
  removing a setting is one entry and its lines. A test fails for a setting with no label or
  explanation, and for lines whose setting is gone.
- **Pools of lines.** Where the game picks one of several lines (greetings, remarks, quest wording),
  the lines sit under one key as a numbered set. Adding or removing a line is a catalog edit with no
  code change.

Translation of the **game text** (the setting's words, set conversations, quest text) follows in the
play lane as each area is reworked, as a catalog per setting pack. Four kinds of text stay English
for now, each for a reason:

- instructions sent to the AI, which are behaviour and are never translated;
- lorebook keywords and slash commands, which players type and the code parses;
- lines that are both shown to the player and sent to the AI or matched by the code afterwards,
  until each has been given an id to match on;
- names of people, places, creatures and SRD terms, which need their own decision.

**Narration as data.** Moving the fight display showed that most of what combat, crafting, shops
and the sheet write can't move as it stands. A line such as "You hit the wolf for 4" is narrated
into the chat, kept in the log the AI is later given, and read back by the fight log, which picks
the numbers out of the English. An item's "+2 AC" and a spell's rule are saved as descriptions that
the game parses. So this text gets a step of its own in the play lane: an event is recorded as data
(who, what, how much), the chat line is written from the record in the player's language, and the
game reads the record, never its own sentence. Item and spell rules keep a data form beside their
wording. Until then those lines stay English.

No language other than English ships until someone who reads it has checked it. That's the
repository's rule, and a missing line falls back to English.

### Stage 1: the look (world lane)

These don't depend on new terrain, so they come first and a difference shows early.

| Release | What | Size |
|---|---|---|
| Sky | A sky that fades from horizon to overhead, a sun and a moon you can see, stars, drifting clouds that thicken with the weather, and haze that takes the horizon's colour (which means the same change in each of the game's patched materials: ground, water, rock and the season tint). Display switches for clouds and stars. | M |
| Light and shadows | Warmer light at dawn and dusk, moonlight at night, and tone mapping so bright scenes don't wash out, with every material's colours re-tuned to suit since none was made for it. Real shadows from the sun that follow the player, under a new Display switch beside the blob shadow's. The extra drawing shadows cost is measured and written down. | L |
| Meadows and groves | A land that isn't forest everywhere: open meadow, groves and woods with clearings, heath on high ground, reeds and willows by water. Trees and rocks stop growing on steep ground and in water. Tufts of grass and patches of flowers near the camera. New world gets "How wooded" and "Ground cover" (rule 9 says how they sit with Display's density). Fewer trees also helps speed, since trees are the largest cost today. | M |
| Effects | One shared, capped pool of soft particles in place of throwaway spheres. Spells get trails, a burst where they land, a mark on the ground and a flash of light. Blows get a hit flash and, as a setting, damage numbers. Splashes when wading and swimming, sparks from fires, dust from a gallop. Camera shake is a setting. | M |
| Weather and wind | Wind that gusts: it leans the rain, sways trees and grass, and moves the clouds. Wet ground while it rains and for a while after, a lightning bolt in the sky to go with the flash there is now, and a rainbow now and then after rain. A world gets a climate (mild, wet, dry, cold) as a New world choice with a keyword, taking over from the global weather setting. | M |
| Glow and light shafts | Bloom on fires, spells and windows, and shafts of light through trees and cloud at low sun, as two Display switches. | S |
| On-screen map and arrivals | A small map in a corner, as a setting, sized for phones. A title card when you enter a region or a named place, as a setting, beside the arrival line there is now. | S |

### Stage 2: the land (world lane)

The largest stage, and the one with the most risk.

| Release | What | Size |
|---|---|---|
| Ground you can't just walk up | Slopes matter: past a set steepness a walker stops or slides, for the player, townsfolk and animals alike. Falling from a height, with falling damage as a setting. The camera stops at terrain so a ridge can't hide you. Townsfolk and animals find their way with a coarse grid of walkable ground, so they go round a cliff instead of into it. | L |
| Landforms | A new land generator in place of today's formula, built from layered noise and shaped features: rolling downs, foothills rising to mountains, plateaus and mesas with cliff faces, terraces. Cliff faces get their own rock surface (the game already has a rock material that suits them). Every raised area gets a ramp or a switchback path. New world gets "Land style" and how high and steep it gets. Roads climb by the gentlest way. Places stand at their own height: a town, a farm or a tower sits on level ground cut at the height of the land round it, on a plateau as well as in a valley (today every building stands at height zero). | L, in two parts |
| Canyons, lakes and waterfalls | Water at more than one level: lakes in the hills, a river that runs downhill and drops in steps, a waterfall where it goes over a cliff with mist and sound, and a canyon or gorge with the river in the bottom and a way down. Better water: the sky's colour on it, ripples, foam at the shore, a simple version for slow devices. | L |
| Coast and far country | A sea on a side you choose: beach or sea cliffs, water to the horizon, and swimming that stops being safe far out. Distant mountains and coast drawn past the fog, so a region looks like part of a larger land. A region's edge matches its neighbour's kind. | M |
| Ways to move | One system for moving off the ground, with several forms. Climbing: ladders and ropes placed by the world, and rock faces marked as climbable, by a Strength (Athletics) check where it's hard. Falling and landing, softened by feather fall. Gliding from a height for anything that can: a winged character, a spell, and later a glider or parachute from another setting's pack. Flying and floating for winged characters and the SRD's fly and levitate, with a height limit and a way down when the spell ends. Each form is a setting, and the pack says what can do which. | L |

### Stage 3: towns (world lane)

| Release | What | Size |
|---|---|---|
| Turned buildings and street plans | Groundwork with little new to see. Collision for buildings and walls at any angle (today a turned building would block its whole bounding square). Zones of any shape. One street plan that the map, street names, lamps, waypoints, gates and country roads all read, with today's layouts expressed in it; about twenty files read the lattice directly now. | L |
| Winding towns | A new town generator that becomes the usual one: streets grown from the roads through a market square, curving and branching, with lanes and yards between. Buildings turn to face their street at any angle and sit back from it unevenly. The square gets the fountain, market stalls and bunting from the kit. Street names, zones, lamps, waypoints and the Journal map are fed from the new street plan. Offered as layouts in New world ("Winding", "Along the river", "Round a green"). | L |
| Walls and gates | A wall that follows the town's real outline, in kinds: none, hedge and fence, palisade, stone, stone with towers. Gates where roads leave. No wall on a side that's a cliff, a river or the sea. Gates have posts for guards, which the livelier-town release fills. | L |
| More to build with | New structures from pieces we already have: the downloaded packs not yet in the kit (see Assets) and new arrangements of the kit's own walls and roofs, such as a keep, a gatehouse, a tall town house, a covered market, a dock and a lighthouse. | M |
| Hill towns and cities | Towns on sloping ground: terraced plots, sloped streets, steps, a keep or temple on the highest point. Districts in a city (market, craft, homes, a keep). A measured check that a city stays inside the speed budget. | L |

### The underground (play lane)

Starts after playtest round 1, since it touches its own files (`deepcave.js`, `dungeon.js`,
`deep.js`) and little of the land.

| Release | What | Size |
|---|---|---|
| Caves of every size | Three sizes of natural place, chosen per mouth from the world's seed and settable in New world and by lore: a small cave (a few chambers), a cavern (great halls with pillars, pools and a high roof), and a cave system (many chambers joined as a web with branches, loops, dead ends and more than one way down). Size, how winding, and how many of each become choices. More creatures and kinds of creature as a place grows, spread through it with a lair at the far end. A long system is built in parts as the player nears them, so its size doesn't cost a long wait. The lists of who lives where move into the setting pack. | L |
| Things to find | Chests that open, ore and crystals to mine, mushrooms and other things to gather below ground, hidden side chambers, old camps and remains with something to read or take. What's opened, mined and cleared is saved for each level. A map of the inside that fills in as you explore, in the Journal and on the on-screen map. | L |
| Depth | Floors that slope and step, ledges, pits and shafts, with ladders, ropes and climbs between them (from Ways to move once it's in; simple ladders before). The carving code assumes a flat floor under a roof today, so this is new drawing and collision work. A way back out at the far end of a long system, opening elsewhere on the surface. | L |
| Water below ground | Pools and underground streams you can wade and swim, and some passages flooded. | M |
| Places out in the country | One system for every place a player can walk to, replacing the fixed list of outposts. A kind of place is data: what it's built from, where the land allows it (a watchtower on a height, a wreck on a shore, a mine in a hillside, a shrine by a waterfall, a bandit camp off the road), who's there, what's to find, and the story it suggests. Some are a few props and some lead below ground. How many, which kinds and how dangerous are New world choices, and lore can name and place its own. Each region gets a character from the features it draws, so the next region over differs. | L |
| Built places worth exploring | Dungeons and strongholds with loops and side wings in place of one chain of rooms. Doors that lock, keys, levers, and traps that a Perception check can spot. The mimic, already among the creatures, waiting as a chest. Rooms with a purpose that shows (an armoury, a shrine, a flooded cellar). Kinds of built place, their pieces and their rooms described as data, so another setting's pack can add a bunker or a derelict ship. | L |

#### Who lives below ground, and when they come back

A place below ground is for exploring, with fights in it. The rule (`deep.js creaturesFor`):

- They stand in groups, 44 m or more apart in a cave system (`GROUPS_APART`), 36 m in a cavern, 29 m in a small cave and
  23 m in a dungeon or a stronghold (`CLOSER`), so a fight with one doesn't bring the next. A bigger place has more
  groups, no closer together, and there are empty rooms between. Settings' **How many creatures** (Few, Normal, Many)
  changes that distance alone.
- No group is worth more than the ruleset's budget for the party: the experience points its creatures count for by
  challenge rating, against the members' budgets added together, with nothing more for numbers (`SRD_ENCOUNTERS`, from
  the `ruleset-5e-2014` package). Low by the mouth and for one that wanders the passages, Moderate further in, High for
  what keeps the lair or a branch's end, which stands alone.
- At most four to a group for a lone player, one more with the first companion and with every two after.
- The party is the player and the companions who fight beside them, as they are when the level is first gone into. Who's
  there is kept with the world (the save's `below`), so a level gained inside or a companion let go changes nobody.

Coming back (`passing.js fill`): nothing is added to a place while the player is on any level of it or within 45 m of its
mouth, however long that is and saved and loaded or not. Three days of the world after they were last there, the whole
place may fill again, and it does when they next go in, by the party they have then. Above ground the beaten come back by
**Hours until the beaten return** and new monsters by **New monsters every**; neither counts below. A quest's captors
are the quest's: they're placed beside the captive on top of these groups, and the group that would stand there gives way.

### Discovery, the livelier town and quests (play lane)

| Release | What | Size |
|---|---|---|
| The new map | The Journal map redrawn for the new land: cliffs, heights, water at its levels, winding streets. Comes after Landforms, and again after Winding towns. | S |
| Discovery | The map dark until explored, with names hidden, as two switches. Chests and things to find out in the country, filled from built-in lists or by the AI. "Things that happen to you" (a mimic, grasping vines) in a card with Narrate, Start a scene and Skip. Lookouts on high ground that reveal the land around, once Landforms is in. | M |
| A livelier town | Closing hours people keep, and a door that says no. People who come to you start a moment of their own. A waypoint marker out in the world. Guards who walk a round of the streets, and stand at the gates once Walls is in. Townsfolk who head indoors or under cover in heavy rain, as a setting, once Weather and wind is in. (The look for spring and fall is partly in already and gets checked here.) | M |
| Deeper quests, 1 | The missing goals: defeat a named foe, escort someone, search a spot, come back later. Quest items that Wanderworld's own shops won't buy (the inventory itself belongs to Quartermaster, another package, and isn't changed here). | M |
| Deeper quests, 2 | Quest chains, and quests a faction offers by your standing with it. Quests that send you to the new places once those exist (a lookout, a waterfall cave, the far end of a cave system). | M |
| Playtest, later rounds | After each stage, the same played check as round 1, on what that stage changed. | S each |

### Not in this plan

- A whole new building style. A white spired city like the one in the pictures needs models the kit
  doesn't have. "More to build with" goes as far as our pieces allow; a new style can follow once
  Blender work restarts or a pack is chosen.
- A second setting. Rule 5 keeps the door open, and each reworked area moves its fantasy tables into
  the pack, but building a modern or wasteland pack is its own project.
- Avatar and clothing work, which is parked while 3D Avatar Maker carries on.
- The pull-request work listed in the shared process notes (host routes, the controls question).

## New world choices

New world has thirteen land pickers today, and this plan adds about fifteen. To keep it from becoming
a wall of pickers:

- **A world is a recipe of features.** Land style, water, climate, how wooded, the settlement and its
  layout and wall, which kinds of place and how many, what lives in the wilds and below ground, and
  how dangerous it all is. Each feature is one choice, and the generator's job is to make any
  combination work.
- **Lore can write the recipe.** With the AI on, the lore setup reads the chosen lorebooks and
  proposes the features as well as the places and people it proposes today, shown for the player to
  change before the world is made. With the AI off, `ww:` keywords do the same job.
- **Presets first.** A row of named starting points (Quiet village, Rolling farmland, Highlands,
  Canyon country, Coast, Surprise me) that fill in the pickers. The player then changes any of them.
- **Groups.** The pickers sit under Land, Water, Climate, Settlement, Country, Below ground and
  People. Each group folds shut and shows a one-line summary of what's chosen.
- **The preview map** that New world already draws shows the new landforms, water and town outline,
  so a choice can be seen before the world is made.
- **Every picker keeps "Surprise me",** which only ever picks combinations that work (no waterfall
  without high ground, no harbour without a coast).
- **Lore.** Each choice gets a `ww:` keyword, listed in Help's keyword guide, so lore can set it.
  A choice made by hand still wins over lore, as it does now.
- **Regenerate** offers the same pickers and lists what will move before the player confirms. A
  world from an older version is regenerated once when it's opened (rule 1).

The interface and wording of this screen get their own review before they ship (see Reviews).

## Assets

An inventory of the downloaded packs was taken on 2026-12-19 from file names alone. Each model is
checked by eye, and its licence on the pack's own page, before it goes into the kit.

**Already downloaded and not yet used**

- Medieval Village MegaKit: about 125 of its 176 pieces, among them outside stairs in many shapes
  and metal fences. This is the main source for new structures.
- Fantasy Props MegaKit Pro: bunting and banners, a ladder, benches, crates and barrels, a wagon, a
  fire pit, a chest.
- Chests, spike and bear traps, bars, columns whole and broken, a horse statue, bones and rubble,
  from the dungeon, RPG items and survival packs.
- 23 of the 26 crystals in the Crystal Pack.
- Plants: grass tufts, flowers and flower clumps, bushes, mushrooms, pines, willows, maples, palms,
  dead trees and stumps, lily pads, and crops (wheat, corn, pumpkins and more).
- Country pieces: more barns, a silo, a coop, a water tower, a well, hay, a tent, a raft.
- For other settings later: Downtown City MegaKit, Modular SciFi MegaKit, Sci-Fi Essentials Kit,
  Urban Clutter, house interiors and furniture, cars, the survival pack and the gun pack.

**Not in any pack, so made in code or assembled from kit pieces**

Cliff faces, mountains and rock arches; waterfalls; reeds; bridges beyond the one the game draws,
docks, piers and lighthouses; town gates, palisades and castle pieces; fountains beyond the one the
game draws; awnings; graveyard pieces; tunnels, stalactites, mine supports, rails and minecarts.

**Conversion**

About half the packs are FBX or OBJ only. The kit builder already reads FBX for some sets; anything
that needs Blender waits, since that work is parked.

**To check**

The inventory noticed that the licence files inside the Bestiary and Fantasy Races packs ask for
attribution, while `kit/CREDITS.md` reads as if none were needed. The Bestiary models in use are
credited already; the wording gets checked against the licence before any release that adds more
from those packs.

## Agents, models and reviews

**Roles**

- The overseeing session writes each brief, checks the result itself, bumps the version, builds,
  runs validation, ships to the dev catalog, and brings questions to the maintainer. It doesn't do
  the bulk coding.
- Builder agents change source and tests only. They never bump the version, build the package, or
  touch generated files.
- No more than two builders run at a time, one in each lane, and a file has one writer at a time.
- Each brief pins the numbers this plan leaves open: the slope a walker can climb, how far shadows
  reach and how big their map is, which random stream a choice draws from, the table of combinations
  "Surprise me" may pick, and what matches across a region's edge.

**Which model does what**

| Work | Model |
|---|---|
| Searches, listing files, running test suites and summarising, taking the picture tour, mechanical edits that follow a pattern (a settings row, a Help line, a save list) | Haiku |
| Well-specified features in one or two modules (the on-screen map, title cards, wall kinds, wind, quest goals, closing hours), moving text into the catalog, tests, doc drafts, most reviews | Sonnet |
| The hard parts: slope-aware movement and pathfinding, the land generator, water at several levels, the winding-town generator, cave systems, shader work, and the code review of those | Opus |
| Planning, briefs, integration, judgement calls | The overseeing session |

**Reviews, by agents that didn't do the work**

Each reviewer is new, gets the code or text and the rules, never the builder's own account, and
reports findings with evidence. Each finding is checked against the code before anyone acts on it.

| Review | When |
|---|---|
| Plan | This document, before the first build |
| Code | Every release |
| Pictures | Every release that changes what's seen: the picture tour before and after, on a desktop and a phone-sized screen, against a short checklist |
| Settings and interface | Any release that adds a setting, a picker or a screen, using the Engine repository's interface guides |
| Interface text | Any new label, explanation or message |
| Translation | Any release that adds text: it's in the catalog, nothing new is written into the code, and the locale checks pass |
| Docs and release notes | The README, Help and the release note, with the plain-prose pass and its lint |
| Game prose | Any new text a player reads in the story (quest text, event cards, things found below ground) |
| Security | Whenever `server.mjs` changes: the translation step's error codes, and each time a place kind or choice is added to the AI's instructions |

**Done means**

A release ships when all of these hold:

- its own regression test exists and was shown to fail on the code before the change;
- `npm run check`, the four catalog validation scripts and every Wanderworld test pass;
- a world from the previous version opens, regenerates once and keeps what the test says it keeps;
- the measured numbers are written down, with the effect's switch on and off;
- the New world picker, "Surprise me", Regenerate, keyword, the AI's world setup, Settings
  explanation, Help, README and release note are all in, and their text is in the catalog;
- the reviews above are done and their real findings fixed;
- it's on the dev catalog, with a note to the maintainer on what to look at.

**What comes back to the maintainer**

A short report after each release, questions that are theirs to decide, and anything a review found
that the overseeing session disagrees with. Shipping test builds to the dev catalog continues as
before. Nothing is pushed to the upstream repository and no issue or pull request is opened.

## Risks

- **Phones.** Nothing has been measured on one. Effects start switched on by the maintainer's
  choice, so the Measure button and the switches matter: a phone that struggles needs a clear way to
  turn things off, and the defaults get another look after the first phone test.
- **The land stage is deep.** Slopes, pathfinding and water levels reach into the player, townsfolk,
  animals, the camera, roads, outposts and quests. It's split into releases so each can be played
  before the next starts.
- **Draw calls.** Desktop readings are already above the written budget, and shadows add a pass.
  Fewer trees, the quality preset and the switches are the levers.
- **Long caves.** Carving time grows with a level's area and its number of chambers, so cave systems
  are built in parts.
- **The translation step is wide.** It touches most files that show text, and sentences built from
  pieces have to be rewritten as whole lines. The test that English reads the same as before is what
  keeps it safe, and it goes first so later work doesn't add to the pile.
- **`world.js` and `main.js`.** Much of this lands in or next to two very large files. New modules
  and one writer per file are how the plan avoids agents overwriting each other.
- **The gap to the pictures.** Layout, light and landforms will get much closer. The buildings and
  the painted rock won't match without new art.

## Open questions

None block the first stage. These come up later and will be asked when they do:

- Whether lines shown to the player and also sent to the AI should follow the player's language once
  they can be translated. The recommendation is yes: the AI and the player read the same narration,
  and only the instructions to the AI stay English. It's needed before "Narration as data" is built.
- Whether creatures set to "Square up to you" should be fightable. Today they keep out of reach, and
  the setting says so.
- Whether names of people and places are translated, left alone, or made per language.
- Which new building style to pursue once "More to build with" has used up the kit.
- Right-to-left languages: the game will read the direction, but a mirrored HUD is later work.
