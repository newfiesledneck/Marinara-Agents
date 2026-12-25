# Wanderworld — concept and prototype plan

A walkable, low-poly 3D world on its own Home tab in Marinara Engine, generated from your characters,
persona and lorebooks. A fantasy survival setting gets a fantasy world; a modern daily-life setting gets
a modern town. Buildings can be entered, and their interiors are generated the first time you go in.

Status: **0.14.0, 2026-11-14: an alpha offered to Engine `staging` testers. A seeded settlement and
countryside with named places, saved worlds and a Journal; up to thirty of your characters (and people a
world invents) living their days in it; AI conversations, moments, schedules, scenes, pictures, a world
set up or written by the AI from cards and lorebooks, an AI assistant that changes a world on request, and the
Quartermaster package's sheet as the inventory when it's installed.**
Package id `wanderworld`, branch `feat/wanderworld`. No issue or PR yet: both are drafted and wait on one
last check, a world made on a real Engine with a real model. In `STAGING_ONLY_PACKAGE_IDS`, so only the
staging catalog's preview lane lists it; tested through a dev catalog.

As built: a hamlet, village, town or city in one of seven layouts, with hills, mountains, a river, and
farms, hamlets, inns and landmarks out in the country; the player and the townsfolk walk in their own 3D
Avatars model (VRM, GLB, FBX or MMD) or a dressed townsperson from Quaternius's CC0 packs. 2.4 MB
`client.js` (three.js, loaders, three-vrm, mmd-parser), a 23 MB artifact with 106 kit files, and a
hand-written `server.mjs`. Readings by draw distance are in [PERFORMANCE.md](PERFORMANCE.md). Not yet
measured on a real phone. The store banner is the author's own art.

### Why a Home game, not a Game Mode Experience

0.1.0 was a Game Mode Experience (`game-surface` slot), and the Engine refused to install it: since
capability API 1.373 (Engine 2.5.x, 2026-10-22) a catalog Experience must be a data-only
`.experience.json` file with no code. Game Mode is also still changing, so features an Experience leans
on could move under it. A Home tab (`home-browser-tab` slot), like Modern Life Sim, Otome Hearth,
Saucelings and Gacha Forge, installs normally and depends on far less of the Engine.

What that costs: there is no chat on a Home tab, so no Game Mode narrator and no World Maps location
to read or move. Wanderworld runs its own world and saves, and picks its own sources in its own setup.

---

## Prototype rules

1. **Change no other package and no Engine code.** The prototype is one new package. It reads and
   writes only through routes and host APIs that already exist.
2. **Smooth before pretty.** Low-poly, flat-shaded, small textures. A user with a whole city in
   their lore should still get a smooth frame rate on a mid-range phone.
3. **The model decides what exists; the code decides where it goes** (Pixelforge's rule). The model
   never runs a frame, a collision or a number at play time.
4. **Depend on little.** Use the Home tab, the package's own server routes and storage, and the host
   APIs other Home games already use. Degrade quietly when something is missing: never a nag, never a
   retry loop.

---

## What the platform gives a Home game (checked against Engine 2.5.2, 2026-11-07)

| Need                                      | What exists                                                                                                                                                        | Where to look                                                                                     |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| A tab of its own                          | `contributions.slots: ["home-browser-tab"]` + `homeBrowserTab { label, ariaLabel, iconPaths }`; needs a client entrypoint; the icon must be hash-pinned in `files` | Engine `HomeBrowserHub.tsx`, `capability-package.schema.ts`                                       |
| Mounting                                  | The package's element is mounted once with `view="browser"`; props include `browserFullscreen { active, setActive, enterLabel, exitLabel }` (1.376) and `onClose`  | `HomeBrowserHub.tsx`                                                                              |
| Saves, model calls, characters, lorebooks | A server part (`server.mjs`) with package routes and storage, as every other Home game has                                                                         | `packages/otome-forge`, `packages/saucelings`, `packages/gacha-forge`, `packages/modern-life-sim` |
| Store logo                                | Apps use their Home tab icon as the store logo (`scripts/build-store.mjs`); no `store/icons/src/<id>.svg`                                                          | `CONTRIBUTING.md` "Store data"                                                                    |

Pixelforge (`packages/pixelforge`) is still the best reference for the world itself: seeded world
compilation, the brief schema, stable ids, and "a loading gate, not a background swap" (the world doesn't
run until generation finishes; a failure is a retry screen, never a default world saved for the player).

---

## The world from persona, characters and lore

The player picks the sources in Wanderworld's own setup screen, the way Otome Hearth builds its cast
from your character cards.

| Source                         | What it gives                                                    |
| ------------------------------ | ---------------------------------------------------------------- |
| Setting / genre (setup screen) | The **kit**: fantasy, modern town, sci-fi colony, survival wilds |
| Lorebook entries               | Landmarks, factions, named places, history, rules                |
| Character cards                | Who lives and works where, households, routines                  |
| Persona                        | Starting point, home, role                                       |

One structured call writes a **world brief** (what exists). A deterministic **compiler** turns it
into terrain, streets, lots and buildings from the kit. Same seed + same brief = same world.

### Generate as you go

1. **New world:** region terrain and the settlement layout (streets, districts, lots, building
   footprints and kinds).
2. **Approaching a building:** its exterior, from kit templates.
3. **Opening a door:** a short loading moment. One call writes what's inside (purpose, who's there,
   a few notable objects); the code lays out rooms and furniture from room templates.
4. **Saved once, then stable.** Only story-relevant buildings (homes and workplaces of cast,
   lore-named places) get written interiors. The rest are locked or generic.
5. **Hide the wait:** pre-generate the interior of a building the player is walking toward.

### Places as zones

A **zone** is a volume in the world (a district, a building, a room) with its own name and
description. Entering one shows its name. Later, zones are where conversations and scenes happen. If
World Maps ever offers a non-chat way to share places, zones are what would map onto it.

---

## Performance budget (the city case)

Targets for a mid-range phone:

- **~30 fps** on a phone, 60 on desktop; cap `devicePixelRatio` at about 1.5.
- **Draw calls under ~150**, **visible triangles under ~200k**.

Measured at 0.7.66, the game draws 182 to 348 calls and 1.3 to 1.9 M triangles above ground on desktop, above the 150-call target (PERFORMANCE.md, Baseline at 0.7.66); Settings → Debug → Measure is how to get phone numbers.

How:

- **Low-poly, flat or vertex-colored**, one small shared texture atlas per kit. No real-time
  shadows: baked vertex ambient occlusion and a simple sun gradient.
- **Instancing** for repeated props (trees, lamps, fences, windows) and **merged static geometry**
  per chunk.
- **Chunks + fog:** the settlement is split into chunks, streamed in and out by distance; fog hides
  the cut-off. An InstancedMesh is culled as one unit, so each chunk owns its own instanced meshes.
- **LOD:** far buildings become simple boxes or flat cards.
- **One interior loaded at a time.** Entering a building unloads (or hides) the exterior's detail.
- **Simple collision:** capsule against a 2D grid or footprints, not a physics engine.
- **Characters start simple:** capsules or camera-facing billboard cards. A parametric character
  builder (model reads Appearance → body, hair, colors, outfit parts) comes after the prototype.

Library: three.js 0.186.1 (the Engine's own version) bundled in the package; it is about 550 KB of
`client.js`. The Engine does not expose its renderer to packages.

---

## Prototype milestones

| #    | Milestone                    | Done when                                                                                                                                                                                                                                                                                                                           |
| ---- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0   | **Spike** ✅                 | A Home tab renders a three.js scene and walks a capsule with WASD and a touch stick, with an fps readout. Measure fps on a phone.                                                                                                                                                                                                   |
| M0.5 | **Persona and town** ✅      | The player is the chosen persona's 3D Avatars model (VRM walks, GLB shows) or a low-poly figure; a seeded town of houses, streets and a plaza; buildings block movement and the camera.                                                                                                                                             |
| M0.6 | **Parts kit** ✅             | Buildings from a spec chosen from fixed menus (kind, size, floors, roof, walls, colours, features) assembled from parts; plaza landmarks, shops, homes, smithy, gardens, stalls, benches and street clutter, still one merged mesh.                                                                                                 |
| M1   | **Walkable town, fixed kit** | The town in chunks, with named zones; entering one shows its name. Position, seed and persona saved. _Zones, where people are, who's near whom, the party and relationships are planned as W1–W4 (client, no restart)._                                                                                                             |
| M2   | **Town from lore**           | A setup screen picks persona, characters and lorebooks; the brief call builds the town; the world is saved by a server part.                                                                                                                                                                                                        |
| M2.5 | **Things to do** ✅          | Use system (E, click, tap; walk to what you clicked), benches and chairs, doors that open, a furnished room inside every building from templates by kind, the conversation screen with placeholder replies, townsfolk routines, day and night, sound, settings.                                                                     |
| M3   | **Enterable interiors**      | Doors load a generated interior (one call, saved); leaving restores the exterior. _0.4.4 has template rooms by building kind; 0.4.13 puts them behind a setting. For now a door shows who's inside: going in will start a role-play scene with them in the chat, with generated pictures, once the server part exists (see below)._ |
| M4   | **People**                   | Cast characters placed at their homes and workplaces, as billboards or simple figures. _0.4.0 has the picker, their own models, homes near the plaza and wandering; homes and workplaces from the brief come with M2._                                                                                                              |

**Out of scope for the prototype:** changes to other packages, Game Mode, VRM or 3D avatars, survival
or daily-life rules, combat, building, and the parametric character builder.

---

## Controls

One scheme for every screen, kept small so it stays learnable. E is "use" (sit, open, go in, talk) and
never moves the camera; Esc stands up or leaves a conversation.

|                        | Computer                                                     | Touch screen                                 |
| ---------------------- | ------------------------------------------------------------ | -------------------------------------------- |
| Walk                   | WASD (camera-relative)                                       | The stick, bottom left; a small push strolls |
| Run                    | Hold Shift                                                   | Push the stick all the way out               |
| Look around            | Drag with the left or middle mouse button, or the arrow keys | Drag anywhere off the stick                  |
| Zoom                   | Mouse wheel, or + / −                                        | Pinch                                        |
| Select                 | Click it, or V for the next one near                         | Tap it                                       |
| Use                    | E, or double-click or right-click it (you walk there first)  | The Use button, or tap it twice or hold it   |
| Walk to a spot         | Double-click or right-click the ground                       | Tap the ground twice, or hold it             |
| Stand up, stop talking | Esc, or move                                                 | Move, or the Leave button                    |

The camera orbits a point at head height: yaw all the way round, pitch from a little below head height
(looking up at towers) to nearly overhead, zoom 2.5–18 m. It never goes below the ground, and it slides
in when a building stands between it and the player. A press that moves under 5 px is a click, not a drag,
so clicking someone won't fight with looking around. In a fight one click or tap aims, uses or walks. In a conversation the camera moves
to a side-on two-shot of the pair, on whichever side isn't blocked by a building.

---

## Plan: world state in the client (no restart)

Everything the AI will later be told about the world starts as plain state in the client, shown on screen
and kept in the world's save (with the Engine: `src/store.js`, server.mjs `/saves`). Each piece is built
so a model call can read it as-is and later write to it.

### W1. Places and zones

_In 0.4.14: zones, the place line and names on entering, `describe`, renaming and zone lore in the
Journal, shop signs, all saved per world (`saves.js`). Still to do: a zone editor beyond renaming, and
signs that carry a picture by default._

- **Every spot has a place:** buildings by kind and name ("the tavern", "Mira's house"), the plaza and
  its fountain, each street, gardens, meadows, the edge of town, the forest. A zone is a shape (a box or
  a circle) with an id, a name, a kind, and optional tags; nested zones read from small to large ("by the
  fountain, in the plaza, in town").
- **On screen:** the zone's name shows briefly on entering it (the M1 goal), and a small place line sits
  by the clock.
- **Signs:** shops, the tavern, the smithy, the temple and the hall have a board over the door with the
  place's name, so a rename ("The Rusty Tankard", by hand now, by the AI from the world brief later)
  shows on it. A board can carry a picture beside the words: default carved pictures per kind, or one the
  AI generates for the place with the server part (packages can generate images there through the
  Engine's integrations).
- **Where each person is, in words:** `describe(person)` gives one line from their zone, what they're
  doing and what they're near: "Jake is sitting on a bench by the fountain in the plaza", "Sarah is inside
  the tavern". These lines are exactly what S3 and S4 send.
- **Zone lore:** a zone can name lorebook entries (from the brief in S2, or picked by hand in a zone
  editor). An on-screen list shows which entries are active where the player stands (walking into the
  forest shows "Wilderness"). Showing and choosing them works in the client (the lorebook list is read
  like the character list); sending them to the model is S4's prompt context.
- **The setup tree (0.4.30):** the whole world (`world`) → its places, each inside the one it sits in
  (town → street or square → building; the forest → mountains, river, outposts → their buildings) →
  groups, which can sit inside other groups; and characters (`character:<id>`). Lore can be tied at
  any level and is active where you are, in every place and group above it, everywhere for the world,
  and for whoever you're talking to or travelling with. The setup survives a regenerate, even with a
  new layout: each place keeps its identity by kind and order (the second home, the first inn) and its
  names, lore and group places move with it (`remapZones`, `carrySetup`). S2's brief writes this setup;
  the player views and changes it in Journal → Places.
- **Setup at New world (0.4.31):** `setting` (words), `lorebooks` (ids) and `loreLinking`: "keywords"
  links entries whose name or a keyword is exactly a place's name or kind word, a group's or a
  character's name, or "world" (`zones.js` `matchLore`), once at the first build and again on request;
  "ai" leaves it for S2, which links entries to places by meaning; "none" is by hand.
  `characterLinking` does the same for characters (0.4.33): their entries link by name, and keywords
  set what isn't set yet (`relationships.js` `setupFromWords`: "male"/"female" picks the body; a kind,
  label, tier or role such as "enemy", "sworn enemy", "mentor" or "sister" sets how they see the player).
  Keywords of the form "<relationship> of|with <Name>" ("brother of Sarah", "friends with Tam") set how
  they stand toward another character in town or the player (`linksFromWords`), one way only: the
  user's lorebook says each direction, nothing is inferred.
- **Structure from lore (0.4.37):** every place has a numbered name by kind and order (`slotsOf`:
  town1, forest1 (also wilds1), tavern1, home1…, inn1, cave1), the same identity a regenerate keeps.
  Entry keywords "group of <kind>" (a group of every place of that kind, the entry its lore), "located
  in <place>" (inside another place or group; one the world hasn't built there waits for the world
  builder in `waitingPlacements`), and on characters "lives in", "works at", "owner of" (`housing`: a
  lore home is reserved for those named; workers go to work by day) — `structureFromLore`.
- **Built to the lore (0.4.38):** `needsFromLore` reads the highest number used per kind in a world's
  lorebooks (also inside "lives in home6", "located in cave1"); the world is built with at least that
  many (`landscapeNeeds`: mountain sides, a river, inns, cottages and caves, a cave bringing mountains;
  `buildTown`: extra taverns, temples, halls, smithies and shops in place of houses), random past that.
  Saved as `needs`; regenerate reads them again. Second towns (town2) are the next step: a smaller
  village out in the country on its own road, with its own square and buildings.
- **The player's entry (0.4.39):** keyed "player <persona name>" / "persona <name>" (one persona) or
  "you" / "player" / "persona" (any), never the bare name, which a character may share (`PLAYER_ID`).
  Its lore is always active; gender words set the persona's body, "<relationship> of <Name>" how the
  player sees others, and "lives in" the player's home (`housing.player`: reserved, named for
  everyone in it, the start point of a new world, its door card the player's own).
- **Place groups (0.4.29):** places gathered under a name however they lie (every home in town; the
  forest, mountains, a shepherd's cottage and the river as "the wilds"). Lore on a group is active in
  every place in it, on top of each place's own and the places it sits in. A world's groups are plain
  data in its save, `groups: [{ id: "group:…", name, members: [zone ids] }]` (`zones.js`
  `checkGroups`, `defaultGroups`, `groupsAt`), edited in Journal → Places now and made or changed by the
  AI later (S2 can write them with the brief).

### W2. Who is near whom

- `nearby(person)`: everyone within talking distance or in the same room or zone, nearest first, with
  what they're doing ("Sarah is near Jake, by the stalls"). Updated a few times a second, and cheap with
  thirty people.
- It feeds behaviour now (greeting, avoiding, joining) and context later ("who can hear this").

### W3. Party and following

_In 0.4.15: asking along from a conversation, following in rows of two, running to catch up, waypoint
routing, sitting near a seated player, catching up when lost, wait here, part ways, saved per world, and
named on a door's card. Not yet: following into walk-in rooms (followers wait outside), and the party
going into a scene together (W5)._

- Invite someone from a conversation or the Use menu; they follow at a short distance in a loose line,
  walk when you walk, run when you run, find their way round buildings with the street waypoints, sit
  near you, and come through doors with you. Dismiss them, or tell them to wait here.
- A party panel lists who's with you. The party is part of the world state, so a scene knows who came in
  with you.

### W4. Relationships (built to grow)

_In 0.4.24 (`relationships.js`): one record per direction, `{ from, to, kind, level 0–100, role, notes,
history, updatedAt }`, with kinds acquaintance, friend, romance, partner, family, colleague, mentor,
rival, enemy and fear, each with four named tiers and a warmth that drives behaviour. Townsfolk with no
record know each other as acquaintances; toward the player, strangers. Each character also has traits,
aggression and sociability (0–100), which move where confronting and greeting start. Settings →
Confrontations and combat gates confronting by place (anywhere, outside towns, outside safe places, off).
Set by hand in the Journal's Relationships tab; the AI sets and changes them later._

The first version is small; the shape is meant to take a lot more later without a rewrite.

- **One record per direction**, from one person (character or persona) to another, because how Sarah
  sees Jake needn't match how Jake sees Sarah:
  `{ from, to, kinds: ["sister", "friend"], feeling: -100…100, trust: -100…100, tags: [], notes, history: [], updatedAt }`.
  `kinds` are open words from a suggested list (family, friend, partner, rival, enemy, employer …) so
  new ones never need a migration; numbers drive behaviour; `notes` and `history` are words for the
  model. A version number on the store lets later fields arrive with defaults.
- **Behaviour now:** high feeling walks over, waves and greets ("Hey, Sarah!" as a bubble); low feeling
  or an enemy kind keeps its distance or turns away; family and partners sit together. All through the
  existing plan steps, so S5's AI plans can use the same hooks.
- **Set by hand now** (a Relationships panel per character, and for the persona); **set by the AI
  later** from character cards and lore, and changed by what happens (conversations, scene recaps,
  world events), with `history` keeping why.

### W6. The land and the shape of the town

_In 0.4.16 (`land.js`): a world's `landscape` (hills, mountain sides, a river, outposts: inn, cottage,
cave) builds hills, ranges, the river with its banks and bridges, and dirt roads out to each outpost.
The seed fills it in, New world can choose each part, and the save keeps it._

- **The AI chooses the land:** the world brief (S2) writes the landscape like any other part of the
  world: whether there are mountains, a river, a lone tavern on a forest road, a cave in a hillside, and
  names for them. Every part is optional and checked, so worlds differ and a partial answer still works.
- **More outposts:** a mill, a farmstead, ruins, a shrine, a watchtower, a campsite; more cave kinds (a
  mine, a grotto by water); lakes and ponds; a coast.
- **Town shapes, not only the square grid** (now planned in W8): a single row of houses along a winding road through the
  map, a crossroads village, a scattered hamlet, a town on both banks of the river with bridges in it, a
  walled town with gates. The layout is a set of plots along roads, so zones, signs, waypoints and the
  townsfolk keep working whatever the shape. The brief picks the shape and the plots' kinds.
- **A world builder:** an editor mode with an item menu (buildings by kind, props, trees, rocks, roads,
  water, outposts) to place, move, turn and remove things, either from an empty map or on top of a
  generated world, then save it as a world to play. Because a world is a list of parts (landscape,
  plots, placed things), the editor and the AI write the same thing, and a built world can still be
  filled with people and lore by the AI.

### W7. Things to use, placed by the world

_In 0.4.21: a noticeboard on the square (`world.noticeboard`), its notes from the town's place names plus
the player's own (saved as `notices`)._

- The brief places usable things like any other part of the world: noticeboards (in squares, outside an
  inn, at a crossroads), and later wells, shrines, chests and signposts. Each is a kind with a spot.
- **Notes the AI writes:** quests ("the miller's cart lost a wheel on the road to the inn"), news and
  rumours, from the cast, lore and recent events, pinned with who posted them. Taking a quest note can
  start a scene or set a goal; the player's own notes go into context too.

### W8. World generation, the next version (planned 2026-11-09)

Goal: worlds that come out very different from each other, bigger worlds with room for more places, and
a structure ready for several settlements and for travelling between regions. Everything stays
seeded, saved with the world, settable in New world and Regenerate (each choice can be left on Auto),
and driven by the lorebook's numbered places (0.4.38) as a minimum.

**Phase A: world size and draw distance** — _done in 0.4.49: `WORLD_SIZES`, the ground in 80 m chunks
(8 m cells, 2 m near the player, skirted edges), nature reach per kind with simple trees far off, six
draw distances, size in New world and Regenerate; readings in docs/PERFORMANCE.md._

- **World size:** Small, Normal (today's world), Large, Huge, Massive (about 0.7×, 1×, 1.5×, 2× and
  3× the side). Chosen in New world and Regenerate, or Auto (from the settlements and the lore's needs).
- **Draw distance:** Tiny, Near, Medium, Far, Very far, Max (about 60, 90, 140, 200, 300 and 450 m).
  It sets how far buildings, people, props and nature are drawn, and the fog closes in just inside it
  so what isn't drawn is never seen as empty ground.
- **What bigger worlds need:** the ground in chunks with coarser detail far away (one mesh at 2 m cells
  doesn't scale to Massive); buildings, props and people culled by distance in chunks; nature already
  culls by distance (`refreshNature`). Collision and zones stay grid-based.

**Phase B: settlements** — _B1 done in 0.4.50: kinds (`SETTLEMENTS` in world.js; hamlet 2×2 blocks with
a green, village 3×3 with stalls, town 5×5 with the square, city 7×7), market style and position (`side`),
cobbled or dirt streets, all in `landscape.settlement` (`checkSettlement`; worlds without one stay the
old town), grown by the lore's homes. B2 done in 0.4.51: layouts as the blocks a settlement builds
(grid, crossroads, street, ring), with streets, street points, lamps and wagons only by built blocks.
Saved for later: riverside and hillside layouts (they need the settlement placed against the river or a
slope), crossroads arms as one central street instead of a street each side. B3 done in 0.4.52: more
settlements as hamlets out in the country (`kind: "hamlet"` outposts: five to eight houses round a green
on their own road, a `town:<i>` zone numbered town2, town3…, their houses among the homes), from New
world's "More settlements", now and then the seed, or the lore naming town2 and up. Saved for later: a
second village, town or city (the other settlement is a hamlet for now)._

- **Kinds by size:** hamlet (a handful of houses, maybe a well, no square), village (a green or a few
  market stalls, one or two trades), town (a square with a fountain, the usual landmarks), city (more
  streets, several squares or markets, more of every trade, later walls and gates). The kind decides
  how many buildings and which ones; the lore's needs come on top.
- **Layouts:** grid (today), crossroads, along the road (one long winding street), ring round a green,
  riverside (along the river, a bridge in town), hillside (terraced). The market isn't always a central
  square with a fountain: it can be stalls at a crossroads, a green, or a riverside quay, and can sit
  off to one side.
- **Roads:** cobbled streets (with kerbs and sidewalks, as now) or dirt paths (no sidewalks); later
  gravel. Chosen per settlement or Auto (hamlets dirt, cities cobbled).
- **More than one per world:** any mix (a hamlet and a city, two villages and a hamlet…), each its own
  zone (town1, town2…) with its streets and buildings under it; numbered names continue across them
  (home1… counts every settlement's houses). Lore and setup keep working by numbered name.

**Phase C: the country, placed where things fit**

_C1 done in 0.4.53: farms (`kind: "farm"` outposts: a farmhouse, a barn built from plain shapes, two
fenced fields of crop rows, 28 m of level ground; farm1, farm2… for lore; New world's "Farms"), and
hamlets and farms kept in front of mountain ranges. C2 done in 0.4.54: the road network (hamlets on
neighbouring sides joined round the town's corner as `road:<a>-<b>`, inns beside the hamlet or farm road
on their side, inn and cottage tracks branching off a main road when that's shorter). Saved for later:
cottages in forest clearings, a mill on the river, roads between opposite sides, cobbled country roads._

- Places go where they suit the land instead of a few fixed spots per side: inns where roads meet,
  cottages in clearings, caves on real slopes (as many as wanted, no roads), farms in open flat fields
  with large plots, fields and a barn nearby, a mill on the river.
- **A road network:** roads join the settlements to each other (and branch off to outposts), crossing
  the river by bridges; dirt or cobbles by what they join.

**Phase D: regions and travel**

_Done in 0.4.55: regions on a map of keys ("0,0" is home, region1), each `{ name, number, seed,
landscape }` in `save.regions`, made the first time you cross an edge (no mountains on the arrival edge).
The region you're in owns `names`, `lore`, `groups` and `housing`; the home region's wait in `homeSetup`.
Only the party travels; the rest of the cast stays home. Each trip saves a `travel` scene request.
Regenerate works in the home region only. Saved for later: lore naming regions (region2…), townsfolk of
their own in other regions, the AI writing a region from its name, encounters on the road._

- Each map is a region (region1, region2…); a world is a set of regions, each with its own seed, land,
  settlements and needs, saved with the world. The lorebook can name regions like any other place.
- At the edges of a region, "[E] Travel to <region's name>" takes you to the matching edge of the next
  region's wilderness, with the party. Travel can start a scene on the way (an encounter, a fight, a
  travel scene): for now the hook and a travel request (like a scene request), the AI part later.

**Phase E: seeing the world**

_Done in 0.4.56: `map.js` draws a world on a 2D canvas from `world.map` (the built world) or
`previewMap(seed, landscape, size)` (a world not built, leaving the one being played alone): land shaded by
height, the river, roads, the town's blocks, places by kind. New world and Regenerate preview with Reroll;
Journal → Map adds names, the player and the regions beyond each edge. Saved for later: lore needs in New
world's preview (they're read when the world is made), a zoomable map, marking places on it._

- A small top-down map in New world and Regenerate to preview the layout before playing, with Reroll.
- The same map in the Journal: where you are, named places, regions and travel points.

**Saved for later (not forgotten)**

- New kinds of place: ~~a mill, ruins, a watchtower, a graveyard, standing stones~~ (0.4.58, `LANDMARKS`
  in world.js, numbered ruins1, mill1…). ~~A pond~~ (0.4.66, swimmable). Still to come: a bigger lake,
  more cave kinds (a mine, a grotto), a coast, farms in fuller detail.
- Weather: ~~rain, snow and mist~~ (0.4.60, `weather.js`, Settings → Weather, off by default). Still to
  come, only if they look good: wet darker ground, snow lying on the ground, rain sounds, and seasons
  (autumn colours on the trees). Notes from before: the Engine's chat weather (`WeatherEffects.tsx`, with
  `weather-renderer`) is a 2D overlay; it's a guide to the look and the weather names, but here it
  would be rain and snow falling in the scene, fog density, the sky's tint, wet darker ground, snow on
  the ground through the snow layer, autumn colours on the trees.
- ~~City walls and gates~~ (0.4.59: `placeWalls`, `settlement.walls`, gate street points); second-town details; a world builder (W6); the AI writing the land, settlements
  and travel scenes (S2, S4); a performance pass once the bigger worlds are in.
- More animations (the earlier list's item 8): working at a forge or counter, carrying things,
  sweeping, drinking at the tavern, kneeling at the temple, waving and pointing, sleeping.
- ~~Homes and workplaces set by hand in the Journal~~ (0.4.57: Journal → People → Set homes and work).
- The in-game People panel in the Engine's character folders, like New world (0.4.41).
- The dark wood planks texture (`wood-planks-dark` in the art folder): shop fronts, awnings' frames, a
  dock by the river.
- ~~Swimming for townsfolk and followers~~ (0.4.47) and the small fixes (World clock, lore counts,
  group delete; 0.4.47).

### W5. Scene setup (the request, before there's anything to send it to)

- **Triggers:** using a door, a button for a scene anywhere, and later zone triggers (an ambush in the
  woods). Each opens a small setup sheet.
- **The door sheet:** Enter, or Enter with your own first message ("we sneak in through the back", "I
  kick the door in"); who from the party comes in; who is inside (W1); the place and time.
- **The request it builds:** `{ trigger, place, time, entering: { who, how, firstMessage }, present,
nearby, relationships between them, zone lore, recent events }`. The client can build it and show it
  in a debug view now; S4 sends it.

---

## Plan: the server part (later; needs an Engine restart)

Everything below needs a hand-written `server.mjs`, like Quartermaster's. It adds three things to the
package: an Engine restart on install and update (`restartRequired: true`), the `routes` and `storage`
permissions (plus `scenes` for S4), and model calls on the user's own connection. Client-only work (the
parts kit, interiors from templates, polish) carries on beside it.

Checked against Engine 2.5.2 (`11489b4`), 2026-11-07; scene and prompt-context contracts rechecked against
Engine `staging` (`27e363843f`), 2026-11-08.

### What the server gets (`activate({ api })`)

| Need                            | Host API                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Seen in                                                                       |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| HTTP routes for the client      | `api.registerPrivilegedRoutes((routes) => routes.get/post(...))`, served at `/api/wanderworld/...`; permission `routes`                                                                                                                                                                                                                                                                                                                                              | Quartermaster `server.mjs`, Otome Hearth                                      |
| Saves                           | `api.runtime.persistence.documents`; permission `storage`                                                                                                                                                                                                                                                                                                                                                                                                            | Quartermaster, Otome Hearth `store.ts`                                        |
| Personas, characters, lorebooks | `api.runtime.resources.listPersonas / listCharacters / listLorebooks / listEligibleLorebookEntries`                                                                                                                                                                                                                                                                                                                                                                  | Otome Hearth `setup/cast.ts`                                                  |
| Model calls                     | `api.runtime.languageModels.resolveForRequest({ connectionId })` → `chatComplete(messages, { temperature, maxTokens })`; `api.runtime.json.parseJsonish` for forgiving JSON                                                                                                                                                                                                                                                                                          | Quartermaster wardrobe, Otome Hearth `generation.ts`                          |
| Debug logging                   | `api.runtime.logger.debugOverride(debugMode, ...)` when Debug Agents is on                                                                                                                                                                                                                                                                                                                                                                                           | Quartermaster                                                                 |
| Full Engine scenes              | Client prop `startScene({ originId, prompt, plan, data, initiatorCharacterId })` → `{ chatId }`, plus `openChat` and `focusSceneOriginId`; server `api.registerSceneOrigin({ getContext, claim, release })`. `getContext` returns `{ characterIds, personaId, connectionId, transcript, notes, lorebookIds }`; `release` gets `{ kind: "concluded", summary, characterIds, ... }`. Permission `scenes`, capability API 1.66. The Engine casts Engine characters only | Slurp 2 `server.mjs` and `docs/SCENES.md`; Engine `shared/src/types/scene.ts` |
| Context in any chat turn        | `api.registerPromptContext((request) => text)`, called once per generation with `{ chatId, chatMeta, mode, targetCharacterIds, personaId, wrapFormat }`; returns text to append. Permission `prompt-context`. A scene started from Wanderworld carries `chatMeta.scenePackageOrigin`, so the contributor knows which world and place it belongs to                                                                                                                   | Slurp 2; Engine `capability-prompt-context.service.ts`                        |
| Voices                          | Client `__MARINARA_HOST__.services.tts` (the Engine's `lib/tts-service`: `ttsService`, `playWhenAvailable`). Never open the TTS audio cache directly; `validate-catalog.mjs` refuses that                                                                                                                                                                                                                                                                            | Engine `marinara-host-contract.ts`                                            |

How the Engine's own modes talk: Conversation, Roleplay and Game assemble their prompts inside the Engine
and don't expose them to packages. Packages that hold their own conversations (Otome Hearth's messages and
dates, Quartermaster's wardrobe) do it themselves: resolve the connection, build messages from the
character and persona records, fit the context, call `chatComplete`, and keep their own history.
Wanderworld follows that, and hands off to a real Engine scene (S4) when a moment deserves the full chat
treatment (image generation, backgrounds, agents, memory).

### Where it stands (0.4.68)

_Done: `server.mjs` with privileged routes (status, connections, talk, image, scene-origin,
scene-results), a scene origin (`getContext`, `release`), permissions `network`, `routes`, `scenes`,
`storage` and `ui`, `restartRequired: true`, capability API 1.66, Engine 2.4.6 or newer. S3's model call
is `POST /talk` (character card, persona, place, time, weather, relationship, zone lore, history). S4's
Engine scene is "Play it as a scene" on a scene card (the host's `startScene`, the Engine plans it from
our `getContext`); recaps become world `events`. Pictures go through the Engine's avatar-generation route
with a style profile id, as Quartermaster's do. Not yet: S1's world documents on the server (worlds stay
in the browser), S2's world brief, S5's daily plans, the prompt-context contributor for scene turns, TTS,
and a preset choice for scenes (the host's `startScene` takes none)._

_0.4.69: moments (`POST /moment`: narration, replies from listeners in earshot by voice, and plans
they agree to; the chat window's commands `/s /w /p /a`), S5's schedules (`schedules.js`, followed in
npcs.js, edited in Journal → People, `POST /plan` for the AI; moments put agreed plans in), and Illustrate
(`POST /illustrate` from an editable template, pictures kept per world as `picture` documents, at most 60).
Quartermaster as Wanderworld's character sheet needs a change in Quartermaster: it keys everything by chat
(its sheet element takes only a `chatId`), and a world isn't a chat. Scenes from Wanderworld are real
roleplay chats, so Quartermaster already works inside them._

_0.4.71: scenes are planned by Wanderworld (`POST /scene-plan`, `checkScenePlan`) and made through the
Engine's `/api/scene/create` over loopback (`POST /scene-start`) with the chosen prompt preset, because
the Home tab's `startScene` takes no preset and shows the Engine's dialog with choices remembered from
other chats. A failed plan falls back to `startScene`._

_0.4.72 to 0.5.0: offered to staging testers; the AI sets a world up from cards, persona and lorebooks
(`POST /lore-setup`, reviewed before the land is built, with retries), writes a world's own lore and
invents its people (`POST /world-write`: places, people, detail; family from the cards first); keywords
became `ww:<what>:<value>`; strangers and knowing, stances, the narrator card, scenes from anywhere,
campfires, errands, the world's voice; Illustrate's sizes, AI rewrite with review, `{world_look}`._

_0.5.1 to 0.7.63: buildings dressed each in their own style, the open forge, places to work and rest
out of doors and the clips for them (below: "A livelier town"); the chat goes with a picture's rewrite; open ground in a settlement is put to use and
streets are named only where laid; three more layouts (scattered, pond, quarters); an age range for the
people the AI makes; and the AI assistant (`POST /assistant`), below._

_0.5.87 to 0.5.99: a tidier phone screen; Quartermaster as the inventory (`src/inventory.js`,
`POST /inventory-track`: a sheet for each persona in each world, what's worn told to the AI, its tracker
run on what a moment told, scenes linked to the same sheet); horses that swim, and a saddle and rider
that move with the horse's back; Call for your own animals; Menu → This world, Save world and Load world;
the Engine's saves read again when a browser is come back to (`store.js pull`, `main.js syncSaves`); the
AI told how the player stands to a place (`placeTold`) and what they sit on; prompts ordered for prompt
caching (`talkMessages`, `momentMessages`); recent lines stamped with when and where; and a new
instruction for Illustrate's rewrite._

**The AI assistant (S6, built 0.5.3 to 0.5.10).** Settings → AI assistant is a chat with the model about
the open world. Each turn sends the last twelve turns and only the parts of the world the message needs
(`src/assistant-context.js`): everyone's name, home and work, the groups and the factions always go; the
rest (everyone in detail, relationships, places, days, where the player is, lore ties, the world's lore,
the noticeboard, the Help text, ages, the recent chat, scene recaps) goes when a ready-made request names
it (`PICKS`, each with its `needs`) or the typed words are about it (`TOPICS`; the message before rides
along). People the message names go in full. The model is told what was left out and may answer with
`{"need": [...]}`, once, to be asked again with it; the answer says what was sent. A keyword draft
(`task: "keywords"`, `keywordMessages`) sends the Help's keyword prompt, the names and places, and only
the lorebook entries the player ticked; nothing in its answer is read as an edit. The model answers in words and, when asked for a change, one fenced `wanderworld` block of
JSON edits. `readAssistant` (server) takes the block out of the words and checks every edit field by
field against fixed lists and lengths: anything else is dropped and counted; a block that isn't JSON, isn't
the format or was cut short changes nothing and says so. `applyAssistantEdits` (client) then resolves
names and numbered places against the world, once dry for the proposal the player reads and once for real
on Confirm, through the setters the Journal uses. The proposal is editable: each edit has a tick, and its
written parts (`src/assistant-edits.js`: lore text, a card's parts, a new person's name and card, a place's
name, the setting and look, a note, an errand; a relationship's kind from a list, and its roles) are boxes the player may rewrite; Confirm applies the edits
as they left them, cut to the server's limits, and never an edit the proposal didn't show. Confirm first copies every field the assistant can touch
(`ASSISTANT_FIELDS`) and copies them again after; a failure part-way puts the first copy back. Undo takes
back only the difference between the two copies (`src/undo.js`, a three-way merge with the world as it is
now, so what changed since by hand or through play stays), then brings the cast, homes, days, names and
signs back in line. Edits: relate, home, work, set (body, voice, temperament, manner, stance,
knowing), day, add_person, remove_person (invented people only), faction, lore, card (invented people
only), rename, hours, group, world (setting, look, ages), notice, unpin, errand (and dropping it), scene
(started through `sceneHere` once the rest is applied; not undone). A faction's lore is one entry of the
world's book tied to every member, kept in step as members join and leave, and never taken for a member's
own. Someone added while away lives in that region (`locals[].region`, `isHere`). The chat is kept in
the save (`assistantChat`); proposals and Undo last the session. Lore is rewritten whole and told
to keep its detail. It cannot reach Engine cards, personas, lorebooks, settings, the map or buildings.

**What every call sends, and seeing it (0.5.10).** Each route builds its prompt from what that call is
for: a conversation gets the two cards, the place, the relationship, the lore active there and the last
lines; a moment the listeners' cards cut short, the active lore and the last lines, and the list of
places only when something is said to someone (a plan can only come of that); a day plan one card and
the places; a scene plan the cast's cards cut short; a picture only the filled template. With the
Engine's Debug Mode on (the client reads it from the Engine's saved UI settings, as Quartermaster does,
and sends `debugMode` with each request; `isDebugAgentsEnabled` on the server also counts), `askModel`
and `paint` write every request and answer through `logger.debugOverride`: `[debug/wanderworld/<call>]`
with the model, temperature, token limit and the messages, and for a picture the connection, model, size,
style and prompt.

**Security notes (for the PR):** the assistant's context includes text from cards and lorebooks, which
someone else may have written, so a card could try to steer it. What limits that: its only power is the
edit list above, every edit is shown to the player and needs Confirm, edits reach one world's save and
nothing in the Engine, and its words are shown as plain text. Every route body is checked (ids by pattern, text by length, numbers
clamped, style profile ids from a fixed list); the connection list carries only id, name, provider,
model and default flag (the Engine already masks keys, and none are read); the loopback goes only to
127.0.0.1 on the Engine's own port, to two fixed paths; model calls use `languageModels.resolveForRequest`
with the user's chosen connection id; scene contexts must name at least one character and an origin id
of the form `world:<id>/…`; `release` is idempotent per scene chat; stale contexts are removed after
three days.

### S1. Foundation

- `server.mjs` with `activate`, built and hashed by `scripts/build-wanderworld-package.mjs` (syntax-checked
  like Quartermaster's), and `restartRequired: true`.
- A world document per world: seed, brief, cast, player state (position, persona), conversation logs and
  world events. The client's localStorage choices move here.
- Routes: list, read, create and delete worlds; save player state (throttled).
- **Scene requests (client side in 0.4.26, `interactions.js`):** using a door, a cave or the fountain
  builds `{ version, thing: { kind, name, chain }, action, verb, line, inside, party, persona, hour, at }`
  and its sentence (`describeScene`); the last 30 are kept in the world's `scenes`. The server part turns
  one into a role-play scene with everyone there in context. New kinds of things and actions are entries
  in `ACTIONS`.

### S2. World from lore

- **Setup screen:** persona, characters (who lives there), lorebooks, an optional setting line ("a cosy
  fishing village"), and optionally which connection writes it.
- **One structured call writes the world brief**, following Game Mode's worldgen (Engine
  `shared/src/features/world`: starter setting kits, brief, deterministic town compiler, interiors by
  building purpose):
  - `kit`: a setting family (fantasy village, modern town, sci-fi colony, survival wilds …) with palette
    and mood words.
  - `town`: name and size.
  - `places`: each has a name, a kind from a fixed list (home, tavern, inn, shop, smithy, temple, hall,
    market, school, café, clinic, workshop, farm, tower …), parts-kit choices from fixed lists (size,
    floors, roof, walls, accent colour, features), a short description, and lorebook entry ids.
  - `residents`: for each character, a home, a workplace and a daily routine word.
  - `playerHome`: the persona's home.
- **The compiler places it:** the landmark on the plaza, named places nearest it, then character homes and
  workplaces, then ordinary houses. Named places get signboards. Same seed + same brief = same town.
- **Validation:** unknown kinds or options fall back to defaults, never fail. A failed call shows a retry
  screen and never saves a default world for the player (Pixelforge's loading gate).

### S3. Conversations

_The client side is in 0.4.4: starting a conversation, the facing lock, the two-shot camera, the chat panel
and speech bubbles, and talking gestures. Replies are placeholder lines; this step swaps them for the model
call below._

- **Start:** walk up to a character (within about 2 m, facing them) and press **E**, click them, or tap
  **Talk**.
- **Interaction lock:** movement input pauses. The player and the character turn to face each other at
  conversation distance (about 1.2 m). The camera glides to a side-on two-shot, perpendicular to the line
  between them, close and at head height. Esc or **Leave** restores the walking camera.
- **Chat:** a chat panel at the bottom to type in, and speech bubbles over heads (with the panel as a log).
  Optional TTS through the host service, in the character's Engine voice.
- **Model call** (`POST /api/wanderworld/talk`), built server-side from:
  - the character's record (description, personality, scenario, example messages, appearance)
  - the persona's record (name, description, personality, appearance)
  - where they are (town, place, time of day)
  - lorebook entries matched to the recent lines (`listEligibleLorebookEntries`)
  - that character's conversation history in this world, with a short rolling summary once it grows

  The reply is the character's line only; the user's own words are never written for them.

- **Later:** small actions in replies (walk somewhere, give an item), relationship memory, and characters
  talking to each other.

### S4. Zones, scenes and world context

- **Zones** are areas in the brief or the compiler (a district, a building, a crossroads, a forest
  clearing) with triggers: `enter` (an ambush when you walk into the woods), `interact` (talking to a
  certain character or touching an object, or using a door), and conditions (time of day, once only,
  after a flag).
- **What a trigger plays** (keep it pluggable):
  - **In-world beat:** one call writes a short exchange that plays as speech bubbles (and optional TTS)
    where it happens. Cheapest, and stays in the 3D world.
  - **Engine scene:** `startScene` opens a real roleplay scene chat with image generation, backgrounds,
    agents and memory. `release` brings back the recap, which becomes a world event (flags, relationship
    history, who was there) so the world remembers.
- **Starting a scene from W5's request:**
  - `originId` is the world and place (`world:<id>/place:<id>`); `getContext` returns the people
    present and entering (Engine characters only), the persona, the connection, the zone's lorebooks
    (`lorebookIds`), and `notes`: where everyone is, who came in with whom and how, relationships between
    them, time of day, recent events.
  - The plan's `firstMessage` is the scene's opening, written for the trigger ("Sarah walks into the
    tavern casually, Jake with her"), or the player's own first message when they wrote one.
  - `data` (up to 4,000 characters, handed back to `claim` and `release`) carries the trigger and party,
    so the recap lands in the right place.
- **World context in every turn:** a prompt-context contributor (`api.registerPromptContext`, permission
  `prompt-context`) adds the live world lines to each generation in a Wanderworld scene (found by
  `chatMeta.scenePackageOrigin`): place, who's present and nearby, relationships, active zone lore. The
  same builder serves S3's conversation calls, so a chat in town and a scene see the same world.
- **Zone lore:** entries a zone names go in as `lorebookIds` when a scene starts there, and as text from
  the contributor while the player is in that zone.
- **Presets and agents (open):** an Engine scene chat deliberately doesn't copy a preset from where it
  started, and the scene-origin context has no preset or agent field. Using the player's chosen preset or
  agents for Wanderworld scenes needs either an Engine change (a preset and agents field on
  `SceneOriginContext` or `startScene`) or setting them on the new chat afterwards, if the Engine allows a
  package that. Ask the maintainer before building around it.
- Needs the `scenes` and `prompt-context` permissions and capability API 1.66.

### S5. Lives of their own (the AI decides what townsfolk do)

Today townsfolk follow simple rules (wander, sit, visit a building, go home at night) with cool-downs so
they don't bob up and down. That reads as busy, not as people with reasons. With the server part, the AI
plans their days from who they are:

- **A daily plan per character**, written once per in-game day by one structured call per character (or
  one batched call for the cast): a list of activities with times and places, each from a fixed menu the
  client can act out: `work` at a building, `visit` a place or person, `sit` somewhere, `eat` at the
  tavern, `walk` to a place, `talk` with another character, `stay home`. The inputs are the character
  card (personality, occupation, scenario), their home and workplace from the world brief (S2), the
  time of day, and recent world events (S4) and conversations (S3).
- **Grounded in the world:** the plan names real places by id (the bakery, the north bench, Mira's
  house), so the client only walks people to places that exist. Unknown places or activities fall back
  to the rules, never fail.
- **Characters together:** two characters whose plans meet (lunch at the tavern) walk there and sit
  together, with an occasional in-world beat (S4's speech bubbles) written for them.
- **Reacting:** a conversation can change someone's plan ("meet me at the fountain at noon"), and the
  server rewrites the rest of their day.
- **Cost:** plans are made ahead (the next few hours) and cached in the world document, so walking around
  never waits on a call; with no connection or a failed call, the rules carry on.
- **Client side now:** the rules already run on plans (lists of steps like walk, sit, enter, wait), and
  townsfolk can enter buildings, sit, and find their way along the streets, so an AI plan becomes the
  same steps.

### Decisions for later

- Relationships for characters who aren't in the cast, and for the persona when the player switches
  personas: one store per world, or shared across worlds?
- How much of W1–W4 goes into each call (all present people, or only those in the scene and their
  relationships)?

- Connection: the Engine default, a Wanderworld setting, or per job (world writing vs conversation)?
- Token budget: how much lore, history and world detail per call, and what gives way first.
- Should scene chats show in the user's chat list (they do by default), or be tucked away?
- TTS: the character's Engine voice, auto-play or on tap.
- Content rating for scenes and conversations.

## Outstanding (as of 0.14.0, 2026-11-14)

What's built but unproven, half-built, or agreed and not started. Newest decisions first.

**A livelier town (0.5.11).** How it's built, for whoever takes it further:

- _Style._ `buildings.js styleFor(spec, random)` dresses a building beyond its spec (roof and plaster
  tint, which way the ridge runs, round or square windows, dormers, a porch, which chimney, how much ivy)
  from numbers seeded by where it stands, so the town's own random stream, and with it every building's
  place, kind and door number, is untouched. `houses.js` reads `spec.style`; the tints are per-instance
  colours on the kit's tile and plaster parts only (`kit.js` gives each part its texture's name). The
  world brief can choose a style from the same menus later.
- _The forge._ `forgeBay` splits a smithy's footprint into its room (walled, with the door at that end)
  and the forge (open, arches on the street side). What blocks the way is the room, the back wall, the
  hearth and the things standing about; its place on the map is still the whole footprint.
- _Spots._ `world.spots` (`placeSpot`): { x, z, angle, approach, act, role, door | kind, taken }. Work
  spots belong to a building's door (the forge, a farm's fields) or to a kind of building (a market stall
  to anyone who works at a shop); rest and browse spots are anyone's. `npcs.js` takes one (`takeSpot`),
  walks to its way in, then straight to it, is "busy" there, and leaves by the way in. A snapshot's
  `doing` is the act, and `pack.js` has the words for it and what's said aloud.
- _Clips._ `clips.js ACTS` maps an act to the clips it loops through; "ground" is the sitting clip with
  the legs folded by hand, "lie" the getting-up clip played backwards and held. `step` also takes `air`
  (the jump) and `gesture` (once). The hand-made motion has none of these.
- _Walls._ The kit's windowed plaster walls come with a stone course at the foot and its plain ones
  without, so `houses.js` gives a plaster ground floor the course all round (`wall-plaster-straight-base`)
  and takes it off upstairs. A piece can leave one of its parts out (`skip`, a texture's name): the
  course of an upstairs round-windowed wall (filled flush by the timbering piece's plaster strip), and
  that strip where timbering lies over a course (they share a plane and flickered).
- _The player._ Space jumps (`core.air`); C or the buttons sit, then lie (`rest()`: a seat with `ground`);
  a bed is a seat with `pose: "lie"` and a `lift`; using a thing makes a gesture. Settings → Moving:
  `restKey`, `jumpButton` and `restButton` (touch), `chatMoves` (the chat window's).
- _Held things and outings (0.5.15)._ `character.js` puts a hammer or a mug in a hand by the act (plain
  shapes on the normalized hand bone, so any rig holds them the same way). `world.js placeCamp` makes
  campsites past the settlement's edge (spots with role "camp"). `npcs.js outing` sends the two who
  chatted and up to two more friends to the tavern, a campsite or a house; each has the others as
  `company` (in the snapshot) until their next plan, and `momentListeners` brings a picked person's
  company in earshot along.
- _Campfires and sleep (0.5.16)._ `placeCamp` records each campsite (`world.camps`); `createWorld`
  gives each a flame that flickers, a point light that comes up with the dark, and smoke (`createSmoke`).
  Its logs are ordinary seats. The tent is a "lie" spot for townsfolk and, for the player, a thing to
  use: `hud.openSleep` asks how long, `main.js sleepIn` lies them down, dims the screen, moves `core.hour`
  on and calls `npcs.js resettle(hour, near, radius)`, which puts everyone but the party and those
  close by where that hour has them.
- _Planned, in the order they're cheapest (asked for 2026-11; only what can be built here, so nothing
  that needs a pack converted in Blender first):_
  1. _Looks (in, 0.5.17 to 0.5.20;_ a piece can be "none": the base body cut into the same pieces by
     the bone that holds each triangle, `<sex>-none-<piece>`, in the underclothes painted on its skin;_ a colour of one's own goes on the kit's plain, grey copy of the
     texture, times the colour over the piece's tone, `index.tones`, so it shows as picked_):_ `looks.js` holds the menus and `checkLook`; the kit's people are
     packed as pieces (`scripts/build-wanderworld-people.mjs`: a skeleton file and top, arms, legs, feet,
     hood and pauldrons per outfit and body, each piece's cloth marked with its outfit);
     `people.js lookFor(name, index, body, chosen)` lays choices over what the name gives and lists the
     pieces to load; `save.looks` keeps them; `hud.js openLook` is the card. _Costumes (0.5.51 to 0.6.76):_ six whole characters from
     Ultimate Modular Men and Women could be worn in place of an outfit. Taken out in 0.6.77: they were
     blocky beside the rest, and new outfits wait for the maker's reworked bodies. _Next:_ a look by
     trade (smith, guard, sorcerer) once there are outfits for them (the paid tiers of Modular Character
     Outfits - Fantasy drop straight into the pieces), more accessories, and choosing a look in New world.
  2. _An OBJ reader for `scripts/build-wanderworld-kit.mjs`,_ so the flat-coloured packs that ship no glTF
     can be used without Blender: Farm Buildings (barn, silo, windmill, well, coop: the farm), the two
     dungeon packs (cave and cellar pieces), Medieval Weapons (a real hammer, tools in hand).
  3. _Things in hand for more acts._ In (0.5.47): a sickle, a seed basket and a watering can on the farm
     (each for its clip of the work: `clips.js` says which is playing), a trowel in the garden; a staff and
     a sword for those who carry one (`character.js` `carry`). All simple shapes made in code. _Next:_ a
     basket at a stall, a whetstone at the forge, real models from Medieval Weapons.
  4. _The forge at night:_ the hearth's glow and light, as the campfires have.
  5. _Animals (in, 0.5.21):_ `scripts/build-wanderworld-animals.mjs` turns each animal of the Ultimate
     Animated Animals pack into `kit/creatures/<group>.json` (0.5.26: a file a group, `farm` and `wild`, with monsters and
     other settings' creatures to be groups of their own; each animal is its mesh with its parts named so
     a horse or a dog can be given another coat, skeleton,
     and five clips sampled again: about 200 KB each, a tenth of the pack's file); `animals.js` is the
     body (a skinned mesh posed by its own small player, walk into gallop by speed); `herd.js` places a
     world's animals from its seed and moves them; `main.js` rides one (mode "ride": the player sits at
     its back's height and moves it with `herd.carry`; `clips.js` act "ride" is the seated body with
     the legs down either side and the hands forward). The outfits' pieces are bundled one file an
     outfit, since a package may list at most 256 asset files (`validate-catalog.mjs`); the kit had 190 at 0.7.43. _In since:_ jumping (0.5.2x), a saddle on a horse that's someone's own (0.5.46: `herd.js saddle`, the props kit's CC-BY model set on the horse's body). _Next:_ reins, a rider that moves with the gait, others riding, remembering where a mount was left, a
     hitching rail, telling the AI what's about, and monsters the same way (Ultimate Monsters, the
     Bestiary kit) once there's something for them to do. Ogres and goblins can be the humanoid body at
     another size with the clips there are.
  6. _Hand-made creatures_ (a spider, say) where no pack has one: a few jointed shapes moved by code, as
     the first townsfolk were (`figure.js`, `motion.js`); rougher than the packs, so only to fill gaps.
  7. _Stairs and towers:_ the ground is one height at each point and collision is flat, so a tower to
     climb needs a second walkable level (a height override inside a footprint, entered by its stair).
     A watchtower with stairs that are only seen is cheap and can come first.
  8. _Campfires people light for themselves,_ anywhere friends meet in the wilds, and tents at them.
  9. _A group in conversation:_ talking to one of a group (E) brings the others into the same call, as
     moments do now.
  10. _A world that goes on where the player isn't_ (asked for 2026-11-11; the rules are in, 0.5.40:
      `social.js`, relationships that move, locks, attraction, the record, the recap; the AI's batches
      are not). Only while Wanderworld is
      open: nothing is to happen while it's closed, and no time is made up for on coming back. Three
      parts, each one a switch of its own in Settings so a player can cut calls and tokens:
      - _Relationships that move._ People who spend time together (an outing, a shared table, the same
        workplace day after day) grow a little warmer; temperament and opposed factions now and then
        make them cooler. By rules alone: no call needed. Today a relationship changes only by hand, by
        lore, by the AI assistant, or after an errand for the player.
      - _A record of what happened._ A short log kept with the world (who went out with whom, who fell
        out, who was at the campfire), shown in the Journal and on coming back to a place as "while you
        were away from here". Characters and the narrator are given the recent lines, so they can speak
        of them. By rules alone for the plain facts.
      - _The AI filling it in, in batches._ Now and then, for a handful of characters at once and in one
        call, the model writes what each has been up to and how they stand with each other, from the
        log and their cards. Small and occasional: a batch every so often, never per person per minute.
        Off, the log stays plain and the rules still move relationships.
        Switches wanted: relationships changing by themselves; keeping the log; the AI's batches (and how
        often, and how many characters to a batch). Each defaults to what costs nothing.
- _What the downloaded packs can do (checked 2026-11-11)._ A creature here needs a skeleton and a
  walk; a static model can't be one without more code.
  - _Animated, and in (CC0):_ Monster Pack Animated (slime, skeleton, bat, 0.5.41; the dragon, 0.5.49:
    rare, alone, high overhead) and Easy Animated Enemy Pack (spider, rat, snake, wasp, 0.5.41; the
    frog, 0.5.49, whose jump is its walk). FBX, read by three's FBXLoader in node: no Blender. Farm
    Buildings' barn and windmill likewise (0.5.43).
  - _Animated, not in:_ Farm Animals Animated (cow, horse, zebra walk and run; pig, sheep, llama and
    pug only stand and jump, so they'd slide). Slime Enemy by Charlie (CC-BY, animated; the CC0 slime
    is used instead).
  - _Rigged, no animation, and in (0.5.48):_ Bestiary's Imp and Puglin, on the people's skeleton, moved
    by the people's clips (`people.js createFolk`, `kit/fantasy/folk/`). This pack is under the
    Quaternius Asset License, not CC0: free in a game, not to be passed on as assets (said in
    `kit/CREDITS.md`, Help and the README; parked for the maintainer's word). Not in: Wizardus Maximus
    and Dragon Rigged (CC-BY, other rigs).
  - _Static, no skeleton (all CC-BY unless said):_ Bear, Adventurer and the 24-piece Animal Kit by
    madtrollstudio; the 60-odd Animals by molochdadev; both Goblins; Giant Spider; Colossus; the two
    Horses by Poly by Google. No cat that walks is in any pack. Left out by the user's word (no rigid
    creatures, 2026-11-11): a body moved whole by code looked too toy-like.
  - _Hostile people (0.5.50):_ bandits, witches and wizards are default people dressed for it
    (`people.js OUTLAWS`: the ranger's hood and a sword; a pointed hat and a staff made in code),
    listed with the monsters and run by the herd, so they need no card and no AI.
  - _CC0 from Poly Pizza, and in (0.5.57):_ iPoly3D's Medieval Torture Devices, Signs pack and Crystal
    Pack: a gallows, a pillory and a cage by a watchtower, signposts at inns and cottages, crystals among
    standing stones (`world.js dressPlace`, from numbers of its own). Their other models (more signs
    and crystals, a guillotine, an iron maiden) are there for the taking. Every model of Fantasy Props
    MegaKit (Standard) is already in the kit, so beyond these, more props need more packs (or OBJ
    reading, item 2).
- _What brings people back (listed with the user, 2026-11-11)._ What each is, and where it stands. "In"
  is in the game now; "part" has its groundwork; the rest is wanted. Everything that calls the model
  gets a switch of its own.
  1. _"While you were away from here."_ A short recap of what's happened: who fell out, who visited
     whom, what was pinned to the noticeboard. Only for time spent with Wanderworld open (item 10
     above): nothing happens while it's closed. In: a line on coming back to the town or the country after
     a few hours away (Settings: Tell me what I missed), from the record `social.js` keeps. The
     noticeboard isn't part of it yet.
  2. _Characters who remember and seek you out:_ someone crossing the square to bring up what you said
     last time. In (0.5.45): each person's own memories (`memory.js`), told to the model for them alone,
     and someone you said something to comes over within a few days to bring it up. Since (0.5.58 to
     0.5.63): who heard each chat line is kept, and the model is given each listener's knowledge as a
     block of their own (memories with how and when they came by them, the chat they alone heard, lore
     about themselves); people in sight remember what the player does; gossip by rule (off by
     default) passes first-hand things on as hearsay, never a whisper; a call for each speaker (off by
     default) for the strictest separation; what people in earshot are to each other is told too (a written manner for each kind was tried in
     0.5.62 and taken out in 0.5.65: how someone speaks is their card's and lore's to say); and lasting memories (`kept`: scenes, campfires, the party, moves,
     errands, relationship changes) stay when everyday ones are pushed out; how many of each is a
     setting with a per-person override, and a memory can be reworded, deleted or pinned by hand
     (`pinned`: locked, never pushed out; 0.5.64). How many are sent is set apart from how many are
     kept (0.5.66): a count shared between the people spoken for, rounded up, with a per-person override
     that does or doesn't come out of it (`memory.js toldShares`). Since 0.5.67 a share someone can't
     fill goes to the others, the counts run to a hundred and then "All" (`MEMORY.ALL`), and the assistant
     has memory requests (check against lore, clear out, repeats, sum up, pin) that send only the
     memories of whoever is ticked and propose `memory` edits (reword, remove, pin, add), undoable. Since
     0.5.68 worlds are kept by the Engine (a document for each save key; read once on opening, written
     through a few seconds behind) and nowhere else since 0.5.70, so "All" keeps and sends everything;
     the settings that aren't a device's own are kept there too (`settings.js sharedSettings`, store key
     `wanderworld.shared`); Settings → Token use shows every token-spending setting in one place, each
     the same control as in its own section; Sum up old memories has a button wherever memories are set;
     and a setting's description that states a number follows the slider that sets it.
     _Next:_ scenes given their cast's lasting memories when they start; a world read from the Engine
     only when it's opened (all are read on opening the tab now).
  3. _A home that's yours:_ furnish it, keep your animals there, have people visit. Part: your home comes
     from your lore or from moving into an empty house (Journal → Home, 0.5.52), a horse and a dog sent
     home keep to its door, housemates can be asked in and out, and people come round when asked. Its
     room is furnished as any home's is, and you can add pieces of your own and take them away
     (0.5.53); moving or removing the room's own furniture is still wanted.
  4. _Small goals with an end:_ errands and noticeboard jobs that take ten minutes and change something
     you can see. Part: people ask errands of you and the noticeboard takes notes; no jobs with an end.
  5. _Seasons and events:_ a market day, a festival, first snow. Part: a world has a season (`ww:season`)
     and weather, and a market day each week and a festival every fourth (0.5.54: the town gathers in the
     square for its hours). Wanted: stalls and music of the event's own, first snow, events from lore.
  6. _Discovery:_ places and creatures out in the country that aren't on the map until found. Wanted.
  7. _Progression, for those who turn it on:_ skills, gear, a character sheet (as Quartermaster has).
     Wanted.
  8. _Keepsakes:_ a journal that writes itself, and pictures of moments to look back on and share. Part:
     Illustrate makes a picture of where you are; the Journal doesn't write itself.
  9. _Relationships that move_ by themselves. In (`social.js`, item 10 above): slowly, with time spent
     together, with a lock on any one of them and a switch for all.
  10. _A record of it:_ a log of what happened, kept with the world. In: Journal → Relationships, Lately
      (Settings: Keep a record of what happens). The AI's own telling of it is still wanted.
  11. _People remember only what they know,_ and only that goes to the model for them. In (0.5.45).
  12. _Only what's relevant goes to the model,_ never the whole lore or history. In: the lore sent is
      what's tied to where you are and who's there, and people are told in full only when named.
  13. _Buy, move, build, furnish._ Part (0.5.52, 0.5.53): moving into an empty house and furnishing your
      own with eighteen kinds of piece. No buying (there's no money yet) and no building.
  14. _A world built from your lore._ In: places, numbers of them, names, who lives and works where, and
      the world's size, season and walls come from lorebook keywords or the AI's reading of the lore.
  15. _Build your own map,_ or change the one you have. Wanted.
  16. _Own a business:_ fit it out, employ characters, have customers. Part: a character can own or work
      at a place by lore; the player can't.
  17. _Go to a friend's, have friends over; people can come into a moment or interrupt one._ Part: friends
      go out together and to each other's houses on their own, and people nearby join a moment. People
      come round to the player's when asked (0.5.52); nobody walks in on a scene.
  18. _Only people nearby are sent to the model,_ so it can't bring someone into a moment who isn't there.
      In: a moment's listeners are whoever is within earshot (shouts and whispers reach differently).
  19. _Up to thirty characters in one world_ (`MAX_PEOPLE`; more later), and scenes with any of them,
      without adding and removing cards and lorebooks from a chat or keeping several chats. In.
  20. _Factions that matter._ Part: a faction is made by lore (`ww:faction:Thieves Guild` on its entry,
      `ww:member of:…` on a member's) or by the AI assistant; its lore is active for each member, the
      Journal lists people by faction, and the model is told who's in which. It changes nothing people
      do. Wanted: how factions stand with each other (allied, rivals, at war) and with the player;
      members warmer to their own and cooler to rivals (item 10's relationships); greetings and
      confrontations that follow from it; a faction's own places; standing with a faction that the
      player earns or loses.
- _The RPG plan (agreed with the user, 2026-11-15)._ Six stages, each shipped in small versions, each
  with its own switches, each working with the AI off (built-in lists and rules stand in). Lore decides
  first; the AI may fill in; the player can override everything by hand.
  1. _The year._ Seasons advance by themselves: a switch (off holds the season), and "a season lasts N
     days" as a number the player types. A new world starts in the season its lore names
     (`ww:season:`), else with none, which counts as summer. Journal → World → Season sets it from
     today. Changing weather follows the season. Needs nothing else. _In (0.6.5):_ `weather.js
seasonOn`, `main.js turnSeason`; off to begin with, so a world whose lore fixes its season stays.
  2. _The sheet._ Level, experience, HP, mana, AC, the six attributes (Strength, Dexterity,
     Constitution, Intelligence, Wisdom, Charisma), skills and feats, and any number of the player's
     own: each a name, a short description for the model, a value and a kind (stat, attribute, skill,
     feat). Only what's switched on goes into a prompt.
     - _In (0.6.07), the first part:_ `sheet.js` (the sheet, changes by hand and by targeted lists,
       experience and levels, bonuses from descriptions, the sheet in words, the dice), the Inventory
       window's Sheet and Items tabs, and the sheet told to the model in conversations and moments.
       _In (0.6.61):_ the model changing stats by targeted lists (`/sheet-track`, a setting, off to
       begin with), `/roll` and `/check` in the chat, and "Not in use" at the foot of the sheet.
       _Not yet:_ 5e as an option, and anything a level, a feat or a spell does by rule.
     - _Kept apart, to be swapped later:_ the user plans to move stats into Quartermaster. So the
       sheet lives behind one module (`sheet.js`: read, change, list definitions) and nothing else
       touches its storage; the definitions are data, not code. Swapping means rewriting that module.
     - _Changes are targeted,_ as Quartermaster's tracker does it: the model answers with a short list
       ("HP -4: the wolf's bite"), checked against the definitions and applied; never a rewrite of the
       sheet. With the AI off, the game's rules make the same kind of change.
     - _One dice engine_ for combat, checks and narration: d20 + attribute + item bonus against AC,
       then a damage roll with its modifiers. The game rolls; the model narrates what was rolled.
     - _Item bonuses from descriptions:_ "+2 AC" on something worn counts while it's worn, "+10 HP" on
       something used applies once, "+2 to attack" joins the roll.
     - _5e as an option:_ the `ruleset-5e-2014` package is pure data (sheet definition, weapons,
       equipment, creatures, loot tables; SRD 5.1, with its own licence file). When it's installed,
       the sheet's definitions and creature numbers could come from it. Later than the first sheet.
  3. _Items and gathering._ Quartermaster stays the one store of items; Wanderworld gets its own
     Inventory window over it.
     - _Checked 2026-11-15:_ Quartermaster already has the routes: read a sheet, add an item, change
       one (quantity, description, location, which is how equipping is done), delete one, equip an
       outfit, and a `quartermaster:changed` event. So Wanderworld can add, use up, equip and drop
       directly, both stay in step, and nothing is needed from Quartermaster to start.
     - The top bar's present "Inventory" button (Quartermaster's window) is renamed, and "Inventory"
       becomes Wanderworld's: a list with Use, Equip, Drop, each said in the chat as a line
       ("You drink 1 health potion"), so the narration and Quartermaster's tracker agree with it.
     - _Currency is an item,_ not a stat: one Quartermaster item whose quantity is the purse, named
       whatever the player or the lore calls it (gold, coin, caps, gems). The tracker then handles
       "you pay 5 gold" in narration like any other item, and a linked scene sees it.
     - Gathering: fishing, chopping, farming, foraging, mining, by season, with things growing back
       after some days. Food heals.
     - _In (0.6.63), the first part:_ `gather.js` (where each kind can be done, the roll, spots that take
       days to give again), buttons in the chat window, yields from `pack.js`, food that heals through
       its description, a little experience, and the purse shown and named in Inventory → Items.
       _In (0.6.64):_ each kind only at its resource: wood from the tree stood against (four strokes,
       then `world.setFelled` takes it down until it has had its days), ore from a boulder or a cave.
       _In (0.6.65):_ gathering acted out, each kind a clip played once (chopping, mining, casting,
       picking, harvesting; three of them from Universal Animation Library 2's Source tier).
       _In (0.6.66):_ tools (`craft.js TOOLS`: an axe, a pickaxe and a rod are needed, told by name,
       shown in the hand while used; an axe or a pick says what it does as a weapon, a rod doesn't) and
       crafting (Inventory → Craft: the pack's recipes by level, the player's own saved from what they
       put together). That finishes stage 3 but for stations (a fire to cook at, a forge to smelt at:
       everything is made anywhere for now) and recipes learned from people or books.
  4. _Vendors._ A shop has one or more kinds (smith, apothecary, tailor, general store, tavern, and
     the player's own). Settings list every vendor in the world; the player can add kinds to one, or
     turn a vacant building into one. Stock is built once and restocked every few days: by the model
     to fit the world (a switch), else from built-in lists per kind (`pack.js`). Buy and sell. Crafting
     follows, once there are materials.
     - _In (0.6.68), the first part:_ `vendor.js` (which buildings trade and as what, shelves by shop and
       period, worth and offers), five kinds in the pack, a Shop button at a vendor's door or inside,
       a shop window with Buy and Sell, restocking every few days.
       _In (0.6.69):_ Settings → World → Shops (every shop, its trades to tick, empty houses to
       make shops of) and shelves written by the model (`/vendor-stock`, a setting, off to begin with).
       _In (0.6.70):_ a trade's guidance to rewrite and trades of the player's own (`vendor.js
tradeKinds`, the world's `trades`), a vendor's own guidance and name, market stalls as vendors
       by day, signs that say a vendor's name or else its trade, haggling (a Charisma check once a day
       at each vendor), and the inventory tracker held back while a shop's window is open.
       _In (0.6.71):_ the Props Pro pack's dressed stalls (smith, potions, vegetables) and painted
       hanging signs (anvil, potion, tankard, loaf), by trade (`pack.js vendors.looks`, the kit's
       `fantasy/market` set). That finishes stage 4. A stall is dressed when the world loads, so one
       whose trade is changed shows it after the world is opened again (at once, since 0.6.74:
       `world.clearProps` and `main.js redressStalls`).
  5. _Combat,_ chosen in settings: off, a scene, a narrated moment, or real time.
     - _Real time:_ a drawn weapon locks the camera behind the player and a drag turns both. Attack,
       block, dodge, cast. Enemies aren't on a timer: each picks what to do from how the fight is
       going (press, strike twice, back off and guard, circle, flee when hurt), with chance in it, and
       with moments narrated the recent chat may lean it.
     - _The rules of a hit (the user's, 2026-11-15):_ an attack roll decides it, against the target's
       AC: under the AC it misses, at or over it hits, and a 20 on the die is a critical hit. Some
       spells ask the target for a saving throw (a Wisdom save, say); on a save some deal half damage
       and some none. A spell may also leave an effect on its target. The rules themselves can come from
       the `ruleset-5e-2014` package: only what that package provides, since it was chosen so it can be
       used without copyright trouble (SRD 5.1), never 5e material from anywhere else. Players can add
       their own spells, effects and rules beside it.
     - _Defeat,_ each a setting: unconscious while the moment goes on, waking at home or at a healer,
       with or without a cost. No permanent death unless added.
     - _The defeated_ (people, monsters, farm and wild animals) can be searched, harvested (which
       removes the body), or carried and put down. Bodies go after a while; a setting keeps them, and
       a button clears them.
     - _In (0.6.78), the first part:_ real time only. `combat.js` (the rules: attack rolls, critical
       hits, saving throws, a weapon read from its description, a creature's nerve), creatures' numbers
       in `pack.js foes`, `herd.js foes / strike / calm` (HP, one struck fights back whatever the
       settings, a beaten one lies where it fell), an Attack prompt (`main.js attack`), their attacks
       rolled against the player's AC (`foeAttacks`), defeat and coming to (`defeated`), four clips
       (sword, punch, hit, fall), Settings → Inventory → Combat. No AI call.
       _In (0.6.79), as the user asked:_ no prompt and no aiming. F or the Attack button swings
       wherever the player faces, on the move too (`clips.js blendUpper`: the swing above the hips, the
       legs still walking; a swing can follow a swing), and when it lands the nearest animal in front
       and in reach takes the roll (`main.js swing / landBlow`). Any animal, peaceful ones too (they run).
       And the start of enemies choosing: after each attack one in a fight picks, by chance, to press,
       circle, come again at once or draw off (`herd.js hunt`, `stance`).
       _In (0.6.80):_ the beaten. An animal harvested (which takes the body), an outlaw searched
       (`pack.js spoils`, `combat.js spoilsOf`, `herd.js bodies / tend / clearBodies`, `main.js
tendBody`), minutes a body lies as a setting (0 keeps it), and a button that clears them.
       _In (0.6.81):_ block (Q: for the length of its clip, attacks on the player are rolled twice,
       the worse counting) and dodge (R: a roll a few steps, nothing landing meanwhile); a Combat button
       on a touch screen that swaps Run, Sit and Jump for Attack, Block and Dodge; Ctrl alone toggles
       running; a third defeat, staying down with a Respawn button (`main.js defeated / comeTo`);
       Undefeatable (`sheet.js toppedUp`); gathering prompts at the foot of the thing.
       _In (0.6.82):_ the other two ways to fight (`main.js fightMode / encounter`): a narrated moment
       (one exchange rolled at once, told as rolled, then narrated by the model through `runMoment`
       with source "fight", which the trackers don't read) and a scene (`sceneHere`, with a truce
       while it plays); a cost to defeat (`defeatCost`); the beaten staying gone for days
       (`save.beaten`, `herd.js setBeaten`, `showBeaten`).
       _In (0.6.83):_ a drawn weapon (X; the touch screen's Combat button; `main.js draw /
weaponDrawn`): the player keeps facing where the camera looks and steps sideways and back; the
       beaten carried and put down (`herd.js liftBody / holdBody / putDown`, `main.js carryBody`).
       _In (0.6.84):_ people as targets, a setting that's off to begin with (`main.js landOnPerson`,
       `npcs.js knockOut`): rolled against `pack.js foes.person`; a lasting memory for them, a memory
       for whoever saw, an enemy's relationship unless it's locked; out cold at 0 HP, then up again.
       _In (0.6.85):_ casting (`combat.js spellIn / spellStrike`, `main.js cast`): a spell is a line
       of the sheet whose description is its rule (mana, damage, a saving throw for half or none, an
       effect: stunned or frightened, healing); Z or a Cast button casts the ready one at the nearest
       creature ahead; five spells in `pack.js spells` to begin with, the player's own beside them.
       _In (0.6.86), as the user asked:_ spells only from the SRD and the player (`src/srd.js`,
       generated by `scripts/build-wanderworld-srd.mjs` from `packages/ruleset-5e-2014`: 40 spells of
       level 0 to 3, the twelve classes, a weapon each; CC BY 4.0, credited in Help); the five made
       up for 0.6.85 are gone. Cantrips cost no mana, a spell one more than its level (ours). Ranges,
       spells that need no roll, healing by dice, spells on people (`spellOnPerson`), resting
       restoring mana and HP (`restTick`), and spells seen (`spellfx.js`: a bolt with a trail, a
       burst, a ring round what's held, motes for mending).
       _In (0.6.87):_ the party fights (`main.js alliesTick / allyActs`): a class each (`classOf`,
       `save.classes`, chosen in Inventory → Sheet; the SRD's twelve), which gives a weapon and the
       class's cantrips and first-level spells; a strike in reach, a spell out of it, a healer's
       mending below half HP. A basic system until Quartermaster keeps characters: flat bonuses, no HP
       or mana of their own, and nothing attacks them.
       _In (0.6.88):_ the player's own keys (`input.js KEY_ACTIONS / checkKeys`, the `keys` setting,
       Settings → Controls → Keys on a device with a keyboard), and the README's Fighting section.
       _In (0.6.89):_ hotkeys 1 to 0 (`save.hotkeys`, the Inventory window's Hotkeys tab, `main.js
hotkey`): a spell, something to use up, something with a Quartermaster slot to put on and take
       off. Mana is the spell's level (so it agrees with spell slots, for turn-based fights to come).
       Stepping sideways and back with a weapon drawn has its own clips (`clips.js strafe`).
       _In (0.6.90):_ a fight that moves. Companions are sent about it (`npcs.js fightTo`, `main.js
allyMoves`): strikers close and work round, casters keep off. Creatures choose whom to go for,
       the player or a companion (`herd.js hunt`, `view.allies`); companions have HP by class
       (`allyHp`, `allyAttacked`) and are out of the fight for a while at 0.
       _In (0.6.91):_ fights by turns, a fourth way (`main.js battleStart / battleTick`, `combat.js
initiativeOrder`): initiative, nine metres and an action and a bonus action a turn, creatures
       held until their turn (`herd.js hold / march`), companions by the same rules, a bar along the
       top (`hud.js setBattle`). A switch has spells cast with the SRD's spell slots there
       (`srd.js SRD_SLOTS`, `combat.js slotsAt / slotFor`, `save.slotsUsed`), mana elsewhere.
       _In (0.6.95):_ people fight back (`main.js personAngry / angryTick / personActs`, the
       `fightBack` setting; real time only): their class's weapon in reach, its damaging spells out
       of it (`combat.js spellAtPlayer`: the player's saving throw, or a spell attack on their AC),
       until a third of their HP, the player's defeat, distance, or 45 seconds left alone.
       _In (0.6.96):_ creatures' numbers from the SRD (`srd.js SRD_CREATURES`, by the generator's
       `CREATURE_OF`; `main.js foeTable`, the `srdCreatures` setting): HP, AC, attack, damage and
       initiative; experience, and kinds the SRD has nothing close to, stay the pack's.
       _In (0.6.97):_ what spells leave, from the SRD's mechanics (the generator's `CONDITIONS`,
       `push`, `area`, `drain`; `combat.js EFFECTS`, `spellIn`): held, fled, slowed (`herd.js slow`),
       hindered and marked (`main.js foeFx`, `combat.js rolledTwice`), calmed (`herd.js soothe`),
       pushed (`herd.js push`), an area (`main.js spellLands`), a drain. 53 spells. Spell slots
       shown in mana's place (`main.js slotsShown`).
       _In (0.6.98):_ ranged fighting. The player's bow (`combat.js bowOf`, `main.js shoot`: by
       Dexterity, no ammunition counted); a class's bow for companions and people fighting back
       (`SRD_CLASSES.*.ranged`, `allyStrikes`); creatures' bows and spells from the SRD
       (`SRD_CREATURES.*.ranged / spells / wit`, `herd.js` "attack" with `ranged`, `main.js
foeShoots`, the `rangedFoes` setting; real time only). And each sort of animal counted out
       from numbers of its own (`herd.js herdFor`), some deer by the settlement's edge.
       _In (0.6.99):_ fights by turns, more by the SRD. They begin as a creature starts coming
       (`herd.js` "chase", `main.js spotted`: its Stealth against passive Perception, surprise);
       movement is a circle round where the turn began (`battle.from / reach`, `spellfx.js circle`);
       Dash, Disengage and opportunity attacks; a class of the player's own (`playerClass`,
       `battleActs`: Second Wind, Action Surge, Cunning Action, Rage); what a turn gives as numbers
       (`combat.js turnBudget`, Extra Attack by class and level, or the player's own); creatures'
       bows and spells on their turns.
       _In (0.7.00):_ attacks acted out (`herd.js actOut / act`, `animals.js act`: the swing and
       the cast for those on the people's skeleton, a lunge for the rest, whose kit has no attack
       clips yet) and spells and bows turned to the nearest enemy (`main.js faceEnemy`).
       _In (0.7.03):_ creatures' extras from the SRD (`srd.js` rider / inflict / multi / pack / breath, `main.js foeExtras /
foeBreathes`) and conditions on the player (`conditions.js`, `main.js conditionsTick / turnConditions`,
       `hud.js setConditions`).
       _In (0.7.04):_ death saving throws (`conditions.js deathSave`, `main.js startDying / dyingTick`), concentration
       (`main.js breakConcentration / concentrationHurt`, `herd.js clear`), half cover (`main.js coverBetween`),
       and nerve and targets by the ruleset (`combat.js foeNerve`, `main.js foeTarget`). Falling damage has no
       place yet: the ground is followed, so nothing falls far.
       _In (0.7.05):_ spells to level 9 with slots to match (`scripts/build-wanderworld-srd.mjs`), growing by slot and by
       level (`combat.js spellGrown`), and a look for each kind (`spellfx.js spellLook`, beam / cone / volley /
       column / touch / wave / swirl; `main.js castSeen`).
       _In (0.7.06):_ a build (`build.js`: race, style, background, skills, `passives`, `abilities`, `rested`; `main.js
strikeMods / useAbility / shortRest / buildInfo`), saving throws and skills with proficiency, and casting
       by the class's own ability.
       _In (0.7.07):_ 5e sheets from cards (`character.js rulesetSheet`, `build.js cardBuild`, `main.js applyCard / cardOf /
spellsOfPerson`): the Engine's `rulesetSheets["5e-2014"]` on a persona's `personaStats` and a card's
       `data.extensions`. Not yet run against a real Engine card.
       _In (0.7.08):_ worn magic, potions and pocket treasure from the SRD (`srd.js SRD_MAGIC / SRD_POTIONS / SRD_LOOT`,
       `combat.js accessoryIn / potionIn / lootOf`).
       _In (0.7.09):_ the smaller rules: shove, grapple, help, hide and off-hand attacks (`main.js MOVES / contest`,
       `combat.js offhandOf`, `herd.js root`), Shield and Counterspell as reactions (`main.js reactionSpell`), the
       Grappler feat, a hampered swing while swimming, and jump height by Strength (a setting). Not done:
       Ready (it needs triggers), mounted combat (nothing can be swung from the saddle yet).
       _In (0.7.10):_ polish: creatures' spells seen by their kind, a ring as a condition lands, potions of healing at the
       apothecary, a breath from range by turns.
       _In (0.7.11):_ aiming (`main.js aimAt / aimed / aimInRange / aimTick`, a tap in `tap`), the row of things to do in a
       fight (`hud.js setActions`, `main.js actionGroups`), an (i) for every explanation (`hud.js giveInfo`), and
       a phone pass on the fight's bar and the buttons along the bottom.
       _In (0.7.12):_ companions by more of the rules (`main.js allyKit / allyStrikes / allyExtras / allyDown /
alliesFxTick`): level, class features, kinds of damage, conditions and death saving throws.
       _In (0.7.13):_ attack clips for animals and monsters (`scripts/build-wanderworld-animals.mjs`, `animals.js act`), Wild
       Shape (`build.js wildForms`, `main.js shapeInto / shapeStrike / unshape`), blows and spells from the saddle
       (`main.js afoot`), Ready (`main.js readyTick`) and Great Weapon Fighting's reroll (`sheet.js attackRoll`).
       _In (0.7.14):_ item stats in a block (`sheet.js statBlock / bracketed`, read by `combat.js weaponIn / gearWorn /
potionIn` and `craft.js toolBonus`; `main.js addItem / bracketItems`), slots for what's added (`combat.js
slotOf`), the tracker told the format (`server.mjs ITEM_STATS`), and the two key references
       (`ui.js keysLine`).
       _In (0.7.15):_ more in a block: two-handed, versatile, reach, thrown, heavy (`combat.js weaponWritten`, `main.js
swingReach`); "+N Max" worn and used (`sheet.js bonusesIn / wornMax / useItem`, `main.js wornMaxSync`).
       _In (0.7.23):_ smarter fights: roles by creature (`tactics.js roleOf / roleStats`, `srd.js` `caster` from the SRD's
       acolyte), cover and standing off (`main.js coverSpot / tacticsTick`, `herd.js` `rangeOf / spotOf`), a
       spell for the moment (`tactics.js pickSpell / mendSpell`), companions by class (`main.js allyRole`), talk
       in fights (`pack.js COMBAT_TALK`, `main.js combatSay`, `server.mjs /combat-line`) and the AI's moves by
       turns (`main.js moveOptions / askMove`, `server.mjs /combat-move`).
       _In (0.7.27):_ monsters built in code (`bestiary.js`): the goblin, ogre, troll and minotaur, as parts bound to the built-in person's skeleton (`figure.js figureFrom`), so they use the people's clips and need no kit files.
       _In (0.7.28):_ seven more built monsters, each with its SRD weapon, shield and armour as parts of the same mesh (`bestiary.js` `WEAPONS`, `wield`, `shield`, `pauldron`, `tabard`, `tail`).
       _In (0.7.29):_ models made in Blender by scripts run headless (`assets/scripts/make_*.py`, `wwblend.py`): a metaball body skinned by Blender's automatic weights, hard parts each on one bone, one palette texture, the people's skeleton; `.glb` in `assets/models/`, packed into `kit/fantasy/folk/folk-built.json` (`build-wanderworld-people.mjs --bestiary`). The goblin first; `bestiary.js` stays the fallback.
       _In (0.7.30):_ models made in Blender bake a texture of their own (Cycles: the palette's colours, a mottle, dirt towards the ground and ambient occlusion; `Model.finish(bake=…)`), and a head can be meshed finer than the body (`Model.group`). Credited to ThatOneCan.
       _In (0.7.34):_ all eleven monsters modelled in Blender (one `make_<kind>.py` each, the other ten written by sub-agents from reference descriptions and checked with `assets/scripts/preview.py`), packed a file each into `kit/fantasy/folk/folk-built-<kind>.json`; `bestiary.js` is the fallback.
       _In (0.7.35):_ creature revisions from review: `digitigrade` (0-1) in `wwblend.py humanoid_joints/humanoid_body` raises the ankle and brings the knee forward on the people's skeleton; the ghoul and troll bend the rest pose's spine (`stooped()` in their scripts), which the people's clips keep since they play as turns from the rest pose.
       _In (0.7.36):_ bigger monsters: `herd.js MONSTER_SIZES`/`monsterScale` roll a size per spawned monster from its own seed (only a group's first may be huge; flying kinds and people keep theirs), `animalSizes` setting; size already scales a foe's HP, damage and XP in `combat.js foeOf`; `main.js creatureWord` names a big or huge one in the story.
       _In (0.7.37):_ monster counts and respawn: `herdFor` picks kinds by weight (`RARE_SHARE` for rare ones, twice for `favour`) and keeps trying until the Monsters number is placed; `createHerd().respawn(player, keep)` swaps the world's own monsters beyond `NEAR` for new ones out of sight, on the `monsterRespawn` timer in `main.js`.
       _In (0.7.38):_ creatures with skeletons of their own: `--bestiary` packs any model not on the people's skeleton into `kit/creatures/rigged-<name>.json` (the .glb without its image) and `.webp`; `src/rigged.js createRigged` plays its Idle/Walk/Run/Attack/Hidden with AnimationMixer; `ANIMALS[kind].rigged` and `hides`.
       _In (0.7.39):_ factions and regions (`src/factions.js`, `save.standing`, `save.purposes`, `changeStanding` for quests, `purposeAhead`); the dungeon and stronghold generator (`src/dungeon.js`, `kit/fantasy/dungeon`) is in but not yet entered.
       _In (0.7.40):_ deep places (`src/deep.js`, `src/deepcave.js`, `src/dungeon.js`), habitats (`animals.js HABITATS`, `herd.js habitatsAt`), holds and throws (`src/grapple.js`), per-mesh drawing for rigged creatures (`ANIMALS[kind].draw`).
       _In (0.7.41):_ twelve more Blender-made monsters (people's skeleton: the undead, the earth elemental and the giants; their own: fire, water and air elementals), see-through and glowing drawing for folk models (`createFolk(kind, scale, style)`, `ANIMALS[kind].draw.body`), quantized rigged creature files.
       _In (next):_ the fight display: `src/fighthud.js` (plain data: nameplates, turn cards, the short log line, the info card from `srd.js`'s new `scores / speed / senses / unmoved / alignment / traits / acts`, knowledge by `knowCheck / learned`, kept in `save.bestiary`, and the victors over a beaten player: `victorsOf / overRole / overSpots / pleaOf`), `src/plates.js` (a canvas sprite a plate), `src/fightbar.js` (the cards, the log, the info card and the over card on the page); `main.js fightersNow / fightHudTick / fighterInfo / overBegin / overTick / overChoice`, with `herd.js respawn`'s keep set holding the victors. `core.captive` is the hook for a quest that takes the player captive.
       _In (0.7.42):_ quests (`src/quests.js`, `src/questplay.js`), the base avatar (`src/avatar.js`, `src/preview.js`, `--avatar` packing), the fight display (`src/fighthud.js`, `plates.js`, `fightbar.js`), regions and travel (`src/regions.js`, `src/travel.js`), joined at `questRegion`.
       _In (0.7.43):_ the polished avatar bodies (`make_avatar.py`), underwear as `underwear-top-*` / `underwear-bottom-*` meshes with `underwear` and `underwear_trim` parts, packed with `--avatar`.
       _In (0.7.44):_ `underwearByDefault` (avatar.js setUnderwearByDefault); HAIRSTYLES widened, with the older kit wearing the nearest of its own.
       _In (0.7.45):_ skins, ages (`age_middle`, `age_old`), eye pictures (`avatar-eyes.webp` atlas), brows and lashes as pieces, in `avatar.js` and `looks.js`; credits for MakeHuman's system assets (CC0).
       _In (0.7.46):_ review fixes (change-driven saves, compare-and-set revisions, a world list from the records, picture and world cleanup routes, a size gate on the build, a distant low-detail index per model, one credits list) and the flee rework (`foeNerve`, `RALLY_SECONDS`, `GOT_AWAY`).
       _In (0.7.47):_ party movement in fights (ww:party-moves), sitting and lying together (ww:party-sits, seat sharing up to 4), tents' Lie down, and own abilities (ww:own-abilities, `allySheets`, `abilityDay`).
       _In (0.7.48):_ review follow-ups: `engineFetch` by certificate name (server.mjs, security-sensitive), `conditions.js` auto-fail and auto-crit, and `createSaves({ stale })`.
       _In (0.7.49):_ compressed kit files (`<name>.pack.png`, `src/packed.js`: filtered and deflated arrays in a grey PNG, read with DecompressionStream), creature family bundles with an index, and avatar shape keys in 511 steps.
       _In (0.7.50):_ avatar hair and outfits packed by slot into `.pack.png` bundles with an index (`avatar-outfits-<slot>`, `avatar-hair-short/long`); keys limited to where they move the body, face keys only on head pieces; clothes, clothColours and variants in the look.
       _In (0.7.51):_ hair polish: all 14 styles carry the body's 16 shape keys; hair near the skin takes the skin's weights; parted, buns, shaved and mohawk rebuilt from MakeHuman's cards (`make_hair.py` on `make_mh_hair.finish`).
       _In (0.7.52):_ anthro bodies (`species` beside `body`, `wings`; `--avatar anthro` packs them; human outfit pieces bound to the anthro skeleton with their own bind pose) and the slider rule (two-way tracks, direction checked by the avatar test).
       _In (0.7.53):_ races of the human body (`race` in the look, `looks.js RACES`: a shape key plus figure, leg, arm and head sizes; parts as pieces of the body file; the race's build carried at run time onto underwear, hair and clothes from the nearest skin, `avatar.js carried`) and the packer's outfit trim (`WW_OUTFIT_TRIM`, `--avatar outfits [folder]`), off until reviewed.
       _In (0.7.54):_ carriage (`clips.js CARRIAGES`, `setCarriage`, the `carriage` setting: the idle and walk poses eased in model space, arms in and straighter, legs in from the hip) and a race's build carried onto hair and hats too, the ears left out of the skin that's followed.
       _In (0.7.55):_ clothing rework batch A (outfit shells a few millimetres off the skin, cords lifted onto it, plates moving as one), the wolf's reworked head and the dragon's neck (`collar_fit` under a neck piece, its `claws` in the horns' colour).
       _In (0.7.56):_ finger bones on the avatar bodies (straightened for the clips, their joints moved by the look's keys: the kit's `jointMoves`, `avatar.js moveJoints`) and the carriage's open hands.
       _In (0.7.57):_ clothing rework batch B (armour a centimetre off the body, gore texture layout on lofted skirts) and gloves and gauntlets on the body's finger bones.
       _In (0.7.58):_ the dragon's throat unfolded (`make_anthro_dragon.py unflip`) and its texture islands padded.
       _In (0.7.59):_ looks designed from cards (server.mjs `/look-design`, the card's picture as the message's `images`; avatar.js designMenu, looks.js readDesign; the save's `designedLooks` under hand-chosen looks) and the Look card reachable from Who lives here and the talk window.
       _In (0.7.60):_ outfits built in layers (assets/scripts/wwoutfit.py `over=(...)`: an outer piece kept at least 3 mm outside the pieces it's worn over, under every body key), batch C and D refits, the two-shell cuirass and lofted gauntlet lames.
       _In (0.7.61):_ outfit pieces trimmed to two thirds of their triangles by default (scripts/build-wanderworld-people.mjs OUTFIT_TRIM 0.67, meshoptimizer's simplifier keeping normals and UVs).
       _In (0.7.62):_ anthro kinds' own sizes (looks.js SPECIES_SIZES, laid over a race's: the wolf's head 1.18).
       _In (0.7.63):_ the way down from a cave's mouth (deep.js wayDown: a share of caves, always a purpose-made one into its own kind, always a quest's), and shallow caves marked at the mouth.
       _Not yet:_ other reactions beyond Shield and Counterspell; difficult terrain; a companion's own slots;
       people fighting back by turns, companions joining in against them, creatures at range; more
       effects (poison, burning, slowed) and effects on the player; the 5e ruleset as a source of
       creatures' numbers and spells; fights indoors.
  6. _Discovery._ Two switches: the map dark until explored (names hidden with it), and names hidden
     alone. Chests and things to find, filled by the model or from built-in lists.
     - _Things that happen to you_ (a mimic, grasping vines): told in a pop-up with "Continue as a
       narrated moment", "Start a scene" and "Skip". No creature models needed. The same pop-up is the
       opening for events the model starts, later.
  - _Left out by the user for now:_ people asking for things (to come back with quests), and keepsakes.
  - _Packs bought for it (2026-11-15, all CC0 by their licence files), in the asset folder's
    `Paid Packs`:_ Stylized Nature MegaKit Pro (116 models), Fantasy Props MegaKit Pro (211),
    Universal Animation Library Source (120 animations; its Pro download holds the same 120, so one
    of the two is enough) and Universal Animation Library 2 Source (134). Outfits and Base Characters
    wait for their maker's rework of the bodies (announced 2026-11-11).
- _Asset packs (all by Quaternius, CC0; listed 2026-11)._ On hand: Medieval Village MegaKit, Fantasy
  Props MegaKit, Stylized Nature MegaKit, Universal Base Characters, Modular Character Outfits -
  Fantasy, Universal Animation Library 1 and 2 (all in use, free "Standard" tier), and Farm Buildings,
  Updated Modular Dungeon, Medieval Weapons, Downtown City MegaKit, Ultimate Nature, Textured Stylized
  Trees, Ultimate Gun Pack (not used yet). (Now downloaded, 2026-11-10: the Quaternius packs are in `_planning/Wanderworld asset packs/Quaternius Assets`, others beside that folder; KayKit was left out as too cartoonish. FBX reads without Blender: tried on Farm Buildings; an animated FBX is still to be tried.) To get, for the plan above: Ultimate Animated Animal Pack,
  Ultimate Modular Men, Ultimate Modular Women, Farm Animal Pack, Bestiary - Dungeon Monsters Kit,
  Ultimate Monsters, Ultimate Modular Ruins, Ultimate Crops, Ultimate Food, Ultimate RPG Pack. For other
  settings later (each a setting pack of its own: `pack.js`): Modular Sci-Fi MegaKit, Sci-Fi Essentials
  Kit, Ultimate Space Kit, Cyberpunk Game Kit, Zombie Apocalypse Kit, Pirate Kit. Only packs with a glTF
  folder can be converted here (or OBJ, once the kit builder reads it); FBX-only packs need Blender.
- _Other CC0 makers (searched 2026-11, licences to be confirmed on each pack's own page before use):_
  **KayKit** (Kay Lousberg, itch.io: Adventurers, Skeletons, Dungeon Remastered, Medieval Hexagon,
  Character Animations, the "Bits" packs; OBJ, FBX and glTF; free tiers CC0, with paid extras) and
  **Kenney** (kenney.nl: 270+ packs, GLB among the formats). Both are flat-coloured and chunkier than the
  textured Quaternius kits, so they suit props, tools and creatures better than buildings beside the
  kit's. Poly Pizza is mostly CC-BY (attribution), a CC0 subset only; Synty is paid, not CC0.
- _Downloads that need credit (CC-BY 3.0), and the rule for using them._ The maintainer has these from
  Poly Pizza (poly.pizza), kept with the other packs. Of the CC-BY ones only the Saddle is in the package
  (since 0.5.46), credited in all three places below. **CC0** (no credit needed): Crystal
  Pack, Signs pack and Medieval Torture Devices, all by iPoly3D. **CC-BY 3.0**
  (https://creativecommons.org/licenses/by/3.0/): Slime Enemy by Charlie; Urban Clutter by Superlink121;
  Animals by molochdadev; Animal Kit, Wizardus Maximus and Adventurer by madtrollstudio (a Bear by
  madtrollstudio is in the folder too: confirm its licence on its page); Goblin by joney_lol; Goblin by
  Eric Oudin; Dragon Rigged by na3ee1; Monster & Medieval Kits by Don Carson; Colossus pre Tilt Brush by
  Darwin Yamamoto; Giant Spider by Zane Brant; Saddle, and two different Horses, by Poly by Google.
  CC-BY lets us use, convert and change a model, commercially too, on these terms: name the work and
  its maker, link the licence, and say that it was changed (converting it to the kit's format, cutting
  its size or recolouring it all count). So the moment one of these goes into the package: (1) a line
  in `kit/CREDITS.md` of the form "Giant Spider by Zane Brant [CC-BY 3.0] via Poly Pizza, converted and
  resized", with the licence link at the foot of that file; (2) the same line on Help's credits page,
  with the link; (3) the README's Credits says some models are CC-BY and points to both. Whoever passes
  the package on has to keep those credits, which CC0 art never asks. Check each model's own page for
  its licence before using it (the list above is as downloaded), and ask the maintainer of the catalog
  before another one goes in.
- _Paid tiers that would help (the maintainer may buy them later; nothing here depends on them):_ the
  Pro and Source tiers of **Modular Character Outfits - Fantasy** (12 outfits against the free tier's
  two: the looks by trade in plan item 1), **Universal Base Characters** (six body builds and twenty
  hairstyles against two and six: more varied people), **Universal Animation Library 1 and 2** (the
  remaining third or so of each: more work, emotes and combat), and the MegaKits (Medieval Village,
  Fantasy Props, Stylized Nature: more wall, roof and prop variety). The tier pages say the free tier
  is 60 to 70 percent of a pack; which pieces are in which tier isn't listed there, so check before
  buying for one thing in particular.
- _Not done:_ the hearth doesn't glow at night or light the smith; nobody carries a tool (the hammer
  swing is a wood-chopper's, the watering has no can); a seller and a buyer don't talk to each other;
  hamlets and inns have no stalls; the player can't work a spot; Engine models with unusual proportions
  may sit a little into or above the ground; and none of it has been seen on a phone.

**Before the pull request**

- Everything the AI does has only run against a stand-in model in a test harness: conversations,
  moments, schedules, scene plans, pictures and their rewritten prompts, the world setup, the written lore,
  the invented people (family from the cards, ages), the details call and the AI assistant (whether a real
  model keeps to the edit format, and keeps a long lore's detail when asked for a small change). A world made on a real Engine with a real model is the one check still owed.
- Then the feature-request issue and a draft pull request to `staging`, from a clean branch (one commit,
  the latest artifact only: `feat/wanderworld` carries every development build).

**Half-built: stored or shown, with little or no effect yet**

- Creatures (`ww: monster`, `ww: creature`, `ww: hostile`, with found in, night or day, pack, danger,
  drops): the kinds the game has a body for are in the world where the lore puts them, by night or day,
  in their packs, and a hostile one keeps away, squares up or lunges by the Hostile animals setting. The
  rest are kept and listed. Danger and drops do nothing, and there is no fighting, health or harm.
- Closing hours (`ww: closed 22-6`) label the door card and are told to the AI. People still go in, and
  nobody's day changes for them.
- Seasons: winter lays snow. Spring, summer and fall are stored and look like the plain green land.
- A person's own voice is used when you talk to them directly. A moment with several listeners uses the
  Settings voice for all of them.
- The waypoint is on the Journal's map only: no marker in the world, nothing on the top bar.
- A region has one main settlement and hamlets. `ww: city` sets the main one's size and `ww: town3` adds
  two hamlets; several real towns or cities in one region isn't built.

**Other settings (modern, science fiction…): the direction, decided 2026-11-09**

Wanderworld is meant to grow past the fantasy village. What's done toward it: `src/pack.js` holds every
word of the setting (the things to use and their choices, what's said on arriving somewhere and about
who's near, the errands), and nothing outside it names a stall or a graveyard. Still fantasy-only, and
what another setting needs: the kit's models and textures (`kit/`, `world.js` building and prop
tables), the default bodies and outfits (`people.js`), the kinds of place and their words
(`zones.js` KIND_WORDS, `land.js` outposts), names for people and places, the set conversations
(`dialogue.js`), the noticeboard's standing notes, and the prompts' own wording ("a small town"). A
world would choose its pack when it's made; one pack is built in today.

**Agreed, not started**

- Guards: some people stand at the gates of a walled town or walk a round of its streets. It needs two
  new things to do in a day (stand guard at a place, patrol a round) in `npcs.js` and the schedules, a
  way to make someone a guard (Edit people, and a `ww: guard` keyword), and something for them to do
  about a hostile creature once those exist.

- People who come to you with something to say start a moment of their own (today they walk up and
  greet you).
- Things to use inside buildings (the anvil, the tavern's tables and bar): they wait on walk-in rooms.

- Creatures: a hostile one starting a moment or a scene, and danger and drops meaning something.
- A waypoint marker in the world (a beam, or an arrow on the bar).
- Closing hours that matter: people leave at closing, the door says no.
- A look for spring and fall (tree and grass tints).
- People made for a world: renaming one, and adding or removing one by hand (the AI assistant adds and
  removes them; the Journal can't yet).
- The AI assistant: checking a keyword draft against the world before showing it, Undo that survives
  leaving the world, and Engine characters who live in another region.
- A layout with real winding lanes (scattered houses have dirt ways in and no streets), and the three
  newer layouts among those "Surprise me" picks.
- An errand's marker that follows the person, instead of pointing at their house.

**Later (decided 2026-11-09: not now)**

- _Done in 0.5.90 and 0.5.91:_ Quartermaster as the character sheet and inventory in the world, through
  what it offers other packages (scopes, owners, the tracker in two steps, links, a title and a theme).
  Still to come: sheets for the party and the townsfolk, items picked up from things in the world, 3D
  outfits from what is equipped, and the paper texture (Quartermaster's theme takes no background image).

**Known limits (in the README too)**

- People a world made for itself can't be cast in Engine scenes: the Engine casts its own characters.
- The world setup reads the first 200 entries of the chosen lorebooks, 600 characters of each.
- Another region has only the people the assistant was asked for there; walk-in rooms are unfinished and
  off by default.
- The camera doesn't avoid trees, so foliage can fill the view.
- The inventory needs the Quartermaster package, and only the persona played has a sheet (see Later).
- Two browsers playing one world at the same moment take turns (the save that reaches the Engine first
  wins whole, and the other browser loads it).
- The AI assistant's Undo lasts the session and takes back only what the assistant changed (something it
  added goes even if edited since; a scene it started isn't undone). A world holds 60 lore entries of its own, each as long as it needs.
- An existing world on a crossroads, one-street or ring layout gains the pond, houses and gardens on its
  open ground when it's next opened (its other buildings keep their numbers), and loses the names of
  "streets" that ran across open ground, with any lore tied to them.

**Keywords: kept short on purpose**

A keyword says one short thing that sets a stat or a setting; nothing that is prose (descriptions,
looks, secrets): the AI reads the entry's own text for those. Considered and left out for now:
`ww: party`, `ww: start at …`, world weather, and a noticeboard keyword.

## Open questions

Answered (checked against Agents staging and Engine 2.5.2, 2026-11-07):

- ~~Name and package id.~~ **Wanderworld**, `wanderworld`.
- ~~Engine's 3D renderer or bundle three.js?~~ **Bundle.** The Engine runs three 0.186.1 for 3D Avatars,
  but its host (`MARINARA_HOST_MODULE_SPECIFIERS`) only hands packages React, zustand, zod and similar,
  and 3D Avatars ships no code of its own. Wanderworld pins three 0.186.1 and esbuild 0.28.2 in the root
  `package.json` and adds `three` to `BUNDLED_CLIENT_LIBRARIES` in `scripts/client-host-gates.mjs`. A
  second copy beside the Engine's only logs three's "multiple instances" console warning.
- ~~Package size limits.~~ No general catalog limit. The Engine installer accepts up to 100 MB zipped,
  250 MB unpacked, 8,192 files and a 1 MB manifest.
- ~~Game Mode or Home tab?~~ **Home tab** (see "Why a Home game"). Client-only for M0: capability API
  1.9 and `engine.min` 2.4.4 (Modern Life Sim's Home tab floor), built against 2.5.2; permission `ui`.
- ~~Store data.~~ A dev catalog build leaves out a package with no store entry, banner and icon:
  section `adventure`, the Home tab icon `wanderworld-icon.webp`, and a placeholder banner.

- ~~The player's body?~~ **The persona's own 3D Avatars model.** The Engine stores one per character or
  persona under `avatar-models/<ownerType>/<ownerId>/`. `GET /api/avatar-models/persona/:id` returns its
  config (`activeKind`, `kinds.vrm.file`, `kinds["glb-fbx"]`) or `null`, and
  `GET /api/avatar-models/persona/:id/files/:kind/:name` serves the file. Personas come from
  `GET /api/characters/personas/list`. VRM and GLB load; MMD, FBX and the Engine's own `.mavatar` mesh
  avatars fall back to the low-poly figure for now.
- ~~The other 3D formats?~~ **All four walk** (0.4.0). GLB and FBX follow the Engine's
  `glb-fbx-renderer.ts`: the bones 3D Avatars matched (`kinds["glb-fbx"].bones`) become a three-vrm
  `VRMHumanoid` after straightening the arms into a T-pose. MMD can't use the Engine's
  `@takahirox/three-mmd`: its materials are TSL node materials that import `three/webgpu` (megabytes,
  and a second renderer). Wanderworld reads the PMX with `mmd-parser` and builds a toon-shaded skinned
  mesh itself, mapping the standard Japanese bone names (センター, 上半身, 左腕, 左ひじ, 左足, 左ひざ …)
  to a humanoid. MMD textures come from `kinds.mmd.texturePaths`; sphere maps and toon ramps are skipped.
  `.mavatar` mesh avatars are 2D, so they stay on the figure.
- ~~How people without a model look?~~ **A built-in person, made in code from simple shapes** (0.4.3):
  face, hairstyle, build, height and clothes chosen from the name, on a humanoid skeleton so it moves like
  any 3D model. No outside art, because the repository has no written rule for third-party art, and
  package assets may only be images, JSON and audio (a model would have to ride inside a JSON file).

Still open:

- **Scenes instead of rooms, for now (0.4.13):** the kit rooms mixed detailed and blocky furniture and
  misplaced props, so a door now shows a card naming everyone inside (`crowd.inside(door)`). With the
  server part, Start scene opens a role-play scene in the chat with those characters (and image
  generation for the place). Walk-in rooms stay behind Settings → Walk into buildings for a later pass.
- **Detailed nature is everywhere (0.4.13):** every tree and rock is a kit model, drawn only within the draw
  distance of the player and up to the density; about 4 million triangles in view at Far. Lower-detail
  trees or impostors before phones.

- **Quaternius buildings are in, for testing (0.4.12):** the Medieval Village MegaKit's modular pieces (CC0) in
  `kit/fantasy/village/` (1.9 MB), assembled per building by `houses.js` from the same spec the parts kit uses.
  This answers the world-from-lore question for buildings: the LLM picks specs from fixed menus (kind,
  size, floors, walls, features), and the assembler builds them; no free-form geometry. Shop signs and
  awnings aren't in the kit yet, so shops read as houses from outside.
- **Quaternius props are in, for testing (0.4.11):** 46 props from the Fantasy Props and Medieval Village kits
  (CC0) in `kit/fantasy/props/` (2.1 MB). Town and rooms keep their simple furniture as the stand-in and record
  where each kit prop goes, so the layout and collisions are the same either way.
- **Quaternius nature is in, for testing (0.4.10):** the Stylized Nature MegaKit (CC0) in `kit/generic/nature/` (1.8 MB):
  detailed trees and rocks (everywhere since 0.4.13), undergrowth round the edge. Heavy: about 2 million more
  triangles in view. Before phones: fewer and simpler trees (lower-detail versions or impostors), and
  less undergrowth.
- **Quaternius people are in, for testing (0.4.8):** Universal Base Characters and Modular Character
  Outfits - Fantasy (both CC0) as package assets in `kit/generic/people/` and `kit/fantasy/outfits/` (3.3 MB, loaded per person). Costly: a
  dressed person is about 25–30k triangles and 7–10 draw calls, so with many on screen this needs merging
  and simpler versions before phones (Settings → People without a 3D model → Simple meanwhile).
- **Recorded animations are in, for testing (0.4.7):** Quaternius's Universal Animation Library (CC0,
  per the licence file in the download), converted to `src/clips/ual.json`. Before a PR, confirm with
  the maintainer that CC0 animation data is welcome in a package; `src/clips/CREDITS.md` says how to
  take it out again.
- May a package ship outside CC0 art, such as 3D people? Candidates if the maintainer agrees: Quaternius
  "Universal Base Characters" (six humanoid bodies, twenty hairstyles, glTF, CC0 per the pack page) or
  VRoid Studio's CC0 sample avatars (VRM 0.x, larger files).

- Which permission, if any, should disclose reading the persona list and avatar models. None of the
  Engine's permission names describes it; the manifest declares only `ui` and the builder says why.
- The camera still frames tight gaps between houses awkwardly; fading or hiding a wall in the way would
  read better than moving closer.
- **M2:** how a Home game's server part reads characters, persona and lorebooks and calls the model.
  Study Otome Hearth and Modern Life Sim before designing it.
- Asset source: CC0 low-poly kits (Kenney, Quaternius) bundled, or fully procedural meshes?
- Whether to share a world-brief format with Pixelforge (ask kolacheee).
- Real banner art before the package is proposed.
