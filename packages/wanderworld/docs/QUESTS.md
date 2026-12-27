# Wanderworld quest plan

Status: a plan, written 2026-11-20; section 8 (deep places) is partly built, as it says there, and the
first three stages of quests (section 15) are built, as "What's built of quests" below says. It covers quests, deep places and regions
with a purpose. It collects what was agreed in conversation on
2026-11-19 and 2026-11-20, and follows the design principles in [CONCEPT.md](CONCEPT.md): it works with
or without AI, every part can be switched off and is explained where it's switched, lore comes first,
changes come gradually, and anything set by hand can be locked.

What we want:

- Quests the AI can write, and built-in ones that need no AI.
- A quest can always be started, each stage always moves on, and every quest ends: done, failed or
  given up, never stuck.
- Enough variety that two quests in a row don't read the same.
- Quests that change when a stage fails or someone dies who shouldn't have.
- Places to go into for them: small caves, large caverns, dungeons and strongholds, which can lead
  deeper into each other.
- Regions with a purpose: a faction's land, a bandit stronghold, a cluster of hamlets.
- A planner for everyday life: plans made in conversation ("we should hang out later", "come and
  train with me in the morning") and a to-do list, beside errands and quests (section 17).

---

## Existing systems quests build on

| Piece                      | Where                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| Errands (one person, done) | `pack.js errandFor`, `main.js boardErrand`, `save.errand`, `save.errandsDone`             |
| A waypoint on the map      | `save.waypoint` (`{ region, x, z }`)                                                      |
| The noticeboard            | `save.notices`; the assistant can pin and take down notes                                 |
| Scenes and their recaps    | `startScene`, `pullRecaps` into `save.events`; whoever was in a scene remembers it        |
| Regions and travel         | `save.regions`, `travel(side)` at the map's edge, hamlets out in the country              |
| Factions and relationships | lore keywords: `ww:faction:`, `ww:enemy of:`, `ww:rival of:` and the rest (`keywords.js`) |
| People from lore           | `spawnsFromLore`; the party follows through `crowd.setFollowing`                          |
| Fights                     | SRD creatures with CR, loot and tactics; real-time or turn-based                          |
| Caves                      | a mouth in a hillside (`caves.js`), and levels below it (`deep.js`, `deepcave.js`)        |
| Building interiors         | one furnished room per door (`interiors.js`), behind the `interiors` setting              |
| Changes the AI proposes    | the assistant's propose, confirm and undo                                                 |
| The inventory              | Wanderworld's own, or Quartermaster's sheet when it's installed                           |

In a house's room there are no creatures and no fights: `main.js` checks `inHouse()`. Below ground (deep
places) there are both.

---

## 1. The rule: every quest can be finished

A quest the player can see must be finishable, or must end by itself with a line saying why. To keep
that true:

- **A quest is data the code checks, not prose the model judges.** Each stage has a goal of a fixed kind
  (the goal verbs in section 2), naming things by id: a person, a place, a region, an item, a kind of
  creature and how many. The model writes the words and picks from what exists. This is the same rule
  as the rest of the game: the model decides what exists, the code decides where it goes and when it's
  done.
- **Every id is checked before a quest is offered.** A person, place or item the world doesn't have is
  either swapped for a close match the code can find (the nearest smithy for "the forge"), or the quest
  is turned down and written again (or a built-in one is used).
- **A quest owns what it adds.** A named foe, a captive, a lost ring or a camp that the world doesn't
  already have is made by the quest and kept in it. The code puts it in the world when the player is in
  its region, and the clean-up that removes far-off creatures and passers-by skips it while a stage
  needs it.
- **Stages are checked when something happens and when a world loads.** Something happening means a
  conversation, an item gained or lost, a kill, an arrival somewhere, or the end of a scene. On load,
  and on every change of region, each open stage is checked again: is what it needs still there, and can
  the player reach it? If not, the code repairs it (puts a quest-owned thing back, or moves it somewhere
  reachable). When that can't work, for example when a character the quest needs was deleted in the
  Engine, the quest changes (section 4) or ends, and the Journal says why.
- **No stage without a way out.** Each stage says what finishes it and what fails it. Time limits are
  optional and off unless the quest asks for one.
- The Debug menu gets "Finish this stage", "Fail this stage" and "Show this quest's state", next to the
  failsafe respawn.
- A regression suite plays every built-in quest to its end in a pretend world, through each
  failure branch too, and feeds in AI-shaped quests with bad ids to check they are repaired or turned down.

---

## 2. Quest data and goal verbs

A sketch of the saved shape (`save.quests`):

```js
{
  id: "quest-…",
  title: "The miller's missing son",
  source: "board" | "person" | "lore" | "ai" | "chain",
  giver: "<person id>" | null,
  region: "<region key>",
  parts: { archetype, motive, complication, place, reward }, // what it was made from (section 3)
  reward: { coin: 40, items: ["…"], standing: { faction: "Millers' Guild", by: 10 } },
  stages: [
    {
      id: "s1",
      text: "Ask at the mill who saw him last.",
      goal: { verb: "talk", person: "<id>" },
      mode: "play" | "scene" | "either",
      next: "s2",
      fails: [{ when: { dies: "<id>" }, then: "s1b" }],
    },
    // …
  ],
  at: "s1",
  state: "offered" | "active" | "done" | "failed" | "given up",
  owned: [/* what the quest put in the world */],
  log: [/* what happened, in words, for the Journal */],
}
```

**Goal verbs.** Every stage is one of these, so the code always knows what finishes it:

| Verb            | Finished when                                                       |
| --------------- | ------------------------------------------------------------------- |
| go to           | the player reaches a place, a region or a spot                      |
| talk to         | the player talks with a person (in a conversation or a scene)       |
| bring           | an item is given to a person                                        |
| gather or craft | the player has so many of an item                                   |
| defeat near     | so many of a kind of creature are beaten near a place               |
| defeat a named  | a quest-owned foe is beaten (or, by choice, spared)                 |
| escort          | a person reaches a place alive and with the player                  |
| rescue          | a captive is freed, then walked back to whoever asked               |
| find            | a clue is learned from the right person, or a spot is searched      |
| choose          | the player picks one of two or more endings, each with its own next |
| come back later | a set time has passed (optional; "come back tomorrow")              |

---

## 3. Variety

A quest is put together from parts, and the game remembers the parts of the last several quests so it
doesn't repeat them: **archetype × motive × complication × place × reward.** Lore and relationships feed
the motives: someone's rival, a faction's enemy, a sister who went missing.

**Six archetypes:**

1. **Bounties and hunts**, mostly from the noticeboard: beat creatures near a place, or a named foe.
2. **Faction work**: deliver, defend, sabotage or pick a side, which changes the player's standing.
3. **Investigation.** Find out who or what. Clues are put into what particular townsfolk know, so
   asking the right person, in a conversation or a scene, turns them up. It ends with a choose stage:
   the player names the answer.
4. **Supply and trade.** Gather, craft or bring: a shortage at the smithy, a cure the apothecary needs.
5. **Escort and rescue.** A captive held in a camp, a cave or a stronghold: freed, then the player tells whoever
   asked. Seeing someone safely home (escort) is not built yet.
6. **Chains.** One quest's ending starts the next: a spared bandit comes back, a faction remembers what
   you did, a rescued captive has a favour to ask.

**Complications** the parts can add: the giver lied; a rival party wants the same thing; the target is
someone's kin; the weather or the hour matters; the item is a fake; the foe begs to be spared.

---

## 4. Failure branches

A stage can fail, and some failures shouldn't end the quest. They give it a new turn instead:

- A stage fails when someone the quest needs dies (the person being escorted, the captive, the giver, a
  witness); a time limit runs out; the player makes a choice; a quest item is lost or sold.
- **Built-in quests carry their own branches.** The escorted person dies: a new stage to bring word to
  their family. The giver dies: the reward comes from their kin, or not at all. The witness dies: a
  second clue turns up somewhere else.
- **With AI, an unplanned failure gets one call to adapt.** When something happens that the quest has no
  branch for, the model is given the quest, what happened and what exists, and returns either a new
  stage (checked like any other) or a line ending the quest. Without AI, or if the call fails, the quest
  ends as failed, and the Journal keeps it with what happened.
- Whether people a quest needs can die at all is a setting (section 14), since fights can reach allies.

---

## 5. Scene review

After a scene's recap comes back, an optional review (one AI call) can decide how the scene went for
the quest:

- It runs only when the scene was a quest stage and the setting is on. One call gets the stage's goal,
  the outcomes the stage allows (done, partly done, failed, and each branch, by id) and the recap. It
  picks one outcome and writes a line for the Journal, and the code applies it.
- **It picks from fixed outcomes.** It can't make up a stage; that's the adapt call's job (section 4).
- With review off, a scene that ends counts as the stage done; a scene that's dropped changes nothing,
  and the stage stays open.
- The player sees what it decided and can change it: Journal → Quests → the stage → "That's not how it
  went" picks another outcome. This works like the assistant's undo.

---

## 6. Scenes as a way to play a stage

A stage can be played in the 3D world (`mode: "play"`), as an Engine scene (`"scene"`), or either way.
A scene stage starts a scene with the stage's words as its prompt, and the people and place it names.
The recap comes back as it does now (`pullRecaps`), and the stage moves on by the review (section 5) or,
with review off, by the scene ending.

---

## 7. Quests from lore

A lorebook entry with `ww:quest:<title>` is a quest, and its text is the premise. It can also have
`ww:quest giver:<name>`, `ww:quest place:<place>`, `ww:quest reward:<words>`. With AI, the model turns
it into stages. Without AI, it becomes a short quest from the keys: talk to the giver, then go to the
place. The keys go in Help's lorebook keyword list with the others.

---

## 8. Deep places

A setting of its own, separate from house interiors: **"Caves and dungeons"**. It needs
creatures and fights indoors first.

**Kinds**, each generated from the world's seed, so the same entrance always leads to the same place:

- **Small cave.** A few winding passages and one or two chambers: a wolves' den, a spider nest, a
  smugglers' hideout. Narrow, but never narrower than the player, a companion and the camera need.
- **Large cavern.** One big open space with height: rock pillars, an underground pool or stream, rubble,
  and sometimes structures standing in it, such as a ruined tower, a camp, a shrine, or a few houses of a
  lost village built from the same kit as the town.
- **Dungeon.** Rooms and corridors from the Modular Dungeon packs (walls, floors, doors, stairs,
  torches): a crypt, a ruin, a sealed vault. Traps, locks and keys come later.
- **Stronghold.** A bandit or faction keep: a hall, barracks, store rooms, cells for captives, the
  leader's room.

**Connected depths.** A place can have a way further down, to another place of a different kind:

- a small cave narrows, then opens into a cavern or breaks into a dungeon;
- a stronghold's cellars lead down into a cave below it;
- a dungeon's far wall has given way into natural rock.

Each level is generated the first time it's entered, as rooms are now, and only one is loaded at a time.

**How they're built:**

- A seeded layout first: chambers or rooms, and the passages between them.
- Then the shapes. Caves and caverns are carved from the same noisy rock as `caves.js`; dungeons and
  strongholds are laid on a grid of kit pieces; a cavern's structures are placed on its floor the way
  buildings are placed in town.
- Colliders come from the layout, and the roof is hidden over the player the way room walls are now, so
  the camera can always see in.
- It's dark: the player's light (a torch, a light spell) and glowing crystals (iPoly3D's CC0 crystals,
  already in the kit).
- What lives there depends on the kind of place and the party's level: undead in crypts, oozes and
  spiders in caves, bandits in strongholds. Only SRD creatures with models.
- A phone budget: one level at a time, merged geometry, the same draw-distance settings.

Quests use them: a stage's target can be "in the cave above the mill, two levels down", and the quest
owns what it puts there.

**Built: dungeon and stronghold levels.** `src/dungeon.js` `dungeonPlan(seed, depth, kind)` makes a
dungeon (a crypt, a ruin or a vault, chosen by the seed) or a stronghold (gatehouse, hall, barracks,
store, a gaol with barred cells, the leader's room and a cellar) in the shared level plan. A room's
`x, z` is its middle and `w, d` its size in metres. Optional extras are `variant`, `doorways` (with a door
or bars standing in some), each collider's `what`, and each room's `grid` in cells. A dungeon's way down
is a far wall given way into rock, and a keep's is a trapdoor in its cellar. Both lead to a `"cave"`,
about half the time. `buildDungeon(plan)` lays a plan out from the kit: the structure from `kit/fantasy/dungeon/`
(Quaternius's Updated Modular Dungeon), furniture from the props kit and fallen rock from the nature kit. Still to come: locks and keys
(doors and bars stand closed but don't stop anyone yet), traps, a faction's own banners and colours in
its keep, and stairs between levels when a stronghold's next level is another stronghold.

**Built: going down, caves, caverns and cave systems.** `src/deep.js` enters a deep place from a cave's
mouth and loads one level at a time; `src/deepcave.js` makes the small cave, cavern and cave system plans.
What there is now:

- "Go in" at a cave that leads down (Settings → World → Places → Caves and dungeons: on or
  off, and a few, half, most or all of a world's caves) goes to the first level: a small cave, a cavern
  or a cave system, by the mouth and the world's Caves choice in New world. Other caves keep their scene
  card. "Go down to …" at each way down, naming where it leads (a cavern may have two, a cave system two
  or three, each to a place of its own: `deepSeed` takes the route), "Go back up" where you came in, which
  comes out at the hole you came down by, and "Leave" on the first level. Four levels at most. A natural place leads on to
  another, a dungeon or a stronghold (the pack's `down` tables); a dungeon or a keep to a cave.
- Natural places are one merged mesh each, carved from the plan's rooms and passages worn back by
  noise (never narrower than 3 m), with colliders from the same shape. Caverns have pillars, a pool or a
  stream, rubble, crystals and sometimes a camp or a shrine from the kit; cave systems
  have pillared high halls, long galleries, pool chambers, something at the end of every dead end and
  narrow squeezes. Each level's lair is ringed by fallen rock, with bones and a light of its own. Not yet: a lost
  village's houses in a cavern, and uneven floors (the plan's `floorAt` is left unused: the floor is flat).
- It's dark: the player's light, glowing crystals, a little daylight at the way out, and the four of a
  level's own lights nearest the player. The camera stops short of rock and walls, or rises over them, to keep
  the player in sight (deep.js `cameraSpot`).
- Creatures and fights below ground: the level's creatures are a herd of their own, of the kinds that
  suit the place, picked by the party's level and depth (Settings: creatures on or off). Real-time and
  turn-based fights, companions' fighting, searching the beaten and the beaten staying away all work
  there as outside. House interiors still have none.
- The party comes along; anyone told to wait, and the player's own dog and horse, stay outside. Saving
  while below ground saves the cave's mouth as where you are.

Still to come: escorts, light spells, and a stronghold on the surface with its cellars leading down.
Quest-owned spawns and captives at the plan's `captive` spots are built (see "What's built of quests").

---

## 9. Regions with a purpose

Travel at the map's edge already makes new regions of countryside and hamlets. Next, a region can be
made for a purpose:

- a faction's land: their town, their banners, their people;
- a bandit stronghold, or a few outposts;
- a smaller town, or several hamlets;
- a ruin over a dungeon, or a hillside of caves.

Purposes come from lore (a faction or place entry) or from a quest (a quest needs a stronghold, so the
next region that way gets one, and keeps it). The map can show each faction's regions in its colour, as
far as the player knows them.

**Built (`src/factions.js`).** `travel` gives a new region its purpose: lore's (`ww:region:east` on a
faction's entry, `ww:region:north-east:stronghold` on any), a quest's or one set by hand, else the
seed's (`seededPurpose`, the same for the same world; a faction's land only goes to a faction without
one). `landscapeForPurpose` makes the land for it. A faction gets a walled town and a watchtower, with
banners in its colour (`bannerMesh`) and guards (`purposeSpawns`) on its square and at its tower. A
stronghold is a hamlet with a gate in a hillside and bandits at it. Outposts are three watchtowers with
bandits. A town is a village, hamlets are a hamlet and two or three more, a ruin is ruins with a dungeon
mouth beside them, and caves are a rugged hillside with three cave mouths. Purposes are kept in
`save.purposes` (region key → `{ kind, faction, from }`), and a purpose once given is never replaced.

- **For quests:** `main.js purposeAhead(side, kind, faction)` gives the next region not yet made that
  way a purpose and returns its name. Journal → Factions does the same by hand.
- **For the deep places:** the gate and every cave mouth made this way is an ordinary `caves.js` mouth.
  It carries `deep` (a kind below ground, `land.js DEEP_KINDS`, or `land.js ANY_CAVE` for one that always
  leads down into whatever natural size the region's caves pick there, as a quest's plain "cave" asks:
  `regions.js plannedDeep`) on the
  landscape's outpost, on `world.layout.outposts[i]`, on `world.caves[i]` and on the cave's zone. The
  inside is for `src/deep.js`.
- **The map:** Journal → Map draws the regions known (`knownRegions`: the ones visited, plus any that
  lore, a quest or the player told of) under the region map, each faction's land in its colour. On a
  faction's land the region map has a border in that colour.
- **Not yet:** a faction's land has the region's own people (below), its guards and any lore members
  who live there, but its people aren't members of the faction. The guards are the `bandit` kind, named
  "<Faction> guard"; a guard body of its own would need a model and an SRD stat block.

**Built: lands, each region's people, and travel (`src/regions.js`, `src/travel.js`).** README "Regions
and travel" and "Regions beyond home and the quest hook" have the whole of it.

- A new region has a land (farmland, forest, hills, marsh, snowy highlands, rocky badlands, lakeside)
  from the world's seed and its place on the map, with its own landscape, trees, ground, weather and
  monsters (`animals.js HABITATS` has the words "forest", "marsh", "snow" and "badlands").
- Its settlement always has an inn and a shop, and people of its own, made once from its buildings and
  kept in `save.regions[key].folk` (ids `local:folk.<x>.<z>.<n>`). Only the region you're in has its
  people about.
- Journal → Map lists the regions known, with Walk there (by road through known regions; the hours
  pass; an encounter may wait) and Coach (from an inn, for a fare from the purse).
- **For quests:** `main.js questRegion({ side, distance, land, purpose, faction, quest })` finds or plans
  a region of a land and purpose (built on `purposeAhead`'s rule: never a purpose given before), and
  `questTarget({ id, quest, region, kind, name, what, near })` puts a person, an item, a creature or a
  deep place's entrance there. Each is kept in `save.travel`, marked on both maps, and given its spot
  when its region is built. `questTargets(quest)` reports where they are and whether a creature was
  beaten; `finishTarget(id)` takes one off the map.
- **Not yet:** quests themselves (phase 1) calling the hook; a deep entrance in a region already made;
  journeys with anything on the way but an encounter at the end; region people's lore.

---

## 10. Factions

- **Standing** with each faction, from −100 to 100, shown in words: Hated, Hostile, Wary, Neutral, Liked,
  Trusted, Honoured. Quests, fights and choices change it, and it can be set and locked by hand.
- Standing changes prices, who will talk to the player, whether a faction's guards fight on sight,
  which quests they offer, and whether their land is safe to cross.
- `ww:faction:` already exists in lore. Enmity between factions would be `ww:enemy of:<faction>`.

**Built (`src/factions.js`).** `save.standing` holds, for each faction id, `{ value, locked, day, moved,
once }`. `moveStanding` moves it by rule: at most `STANDING.DAY_CAP` (10) a day, a locked one never,
and helping a faction lowers each enemy's standing by a third as much (at least 1). `ww:enemy of:` on a
faction's entry sets `faction.enemies`, which counts both ways. The words are at −75, −40, −10, 10, 40 and 75. Hostile and below is `isHostile`.

- **One call for quests:** `main.js changeStanding(factionId, delta, why, { whole, once })`. `whole`
  counts a quest's reward in full, past the day's limit.
- **What moves it now:** an errand done for a member (+3), a hostile creature beaten on the faction's
  land (+1), buying or selling at its vendors (+1, once a day), a blow at its guard (−5) and a guard
  beaten (−10).
- **What it changes,** each switchable in Settings → World → Factions: prices (`priceFactor`, 1.2 at
  −100 to 0.8 at 100, multiplied into `haggleFactor`); members won't talk at Hostile; guards turn
  hostile at Hostile (`syncSpawns` again when it crosses); and at Hostile its land is no refuge
  (`aggressionAllowed`). With `factionTold`, `towardPlayer` adds one sentence
  (`standingSentence`) for a member who speaks.
- **Journal → Factions** shows each faction's standing with a slider and Lock, its people, land, enemies
  and what the standing does now.
- **Not yet:** which quests a faction offers (needs quests, phase 1).

---

## 11. Pacing and cost

- **Written in the background.** One AI call writes a quest when one is wanted (the board has no work,
  or someone is asked "any work?"), without making the player wait. Built-in quests fill in when AI is
  off or slow.
- Each quest costs one call to write it (all its stages at once), and at most one more for each unplanned
  failure (adapt) and each scene reviewed. Each of those can be switched off, and each shows in "What
  the AI is told".
- **Difficulty** comes from the party's level, through the SRD's challenge ratings.

---

## 12. Quest items and Quartermaster

- Quest items are marked so they can't be sold or dropped by accident until the quest is over.
- With Quartermaster as the inventory, that needs a flag Quartermaster respects. That's a request for
  the Quartermaster session. Until then, Wanderworld marks them in its own lists and warns before a sale.
- Rewards go into the inventory the same way bought and looted things do.

---

## 13. What the player sees

- Journal → Quests lists open, done and failed quests. Each shows its stages (finished ones ticked, the
  current one, later ones hidden until reached) and what happened, with an (i) for the details.
- **A line on screen** for the tracked quest's current stage, and its waypoint on the map.
- **The noticeboard** posts bounties and other work. **Asking someone "any work?"** in a conversation
  can offer their quest.
- **A quest card** when one is offered: who's asking, what they want, the reward, and Accept or Decline.
- Phones first: all of it works by tapping, and hover only adds tooltips.

---

## 14. Settings (a sketch)

Each one explained where it's set, as every setting is.

**Quests**

- Quests: on or off.
- Who writes them: built-in only, or the AI when it can.
- How many can be open at once.
- Review scenes for quests (one AI call per scene): off to begin with.
- Change a quest when something goes wrong (one AI call): on when AI is on.
- People a quest needs can die: on or off.
- Time limits: on or off.

**Places**

- Caves and dungeons: on or off (separate from house interiors).
- How many levels deep they go.

---

## 15. Build order

1. **The structure:** quests in the save, Journal → Quests, the on-screen line, and built-in quests made
   from goal verbs that work with what already exists (talk to, go to, bring, gather, defeat near), with
   the checks from section 1, the Debug buttons and the simulation tests. Errands become one-stage quests.
2. **AI-written quests:** one call per quest, checked before it's offered, plus quests from lore
   (`ww:quest`), the memory of recent parts, and "any work?" in conversation.
3. **Branching stages:** failure branches and the adapt call, clues placed in what townsfolk know,
   choices, scenes as stages, and scene review.
4. **Deep places:** creatures and fights indoors, then small caves, caverns, dungeons and strongholds
   with connected depths, and quest-owned spawns, captives and escorts.
5. **The wider world:** faction standing, regions with a purpose, faction maps, and quest chains.

### What's built of quests (2026-11-21)

`src/quests.js` holds the rules as plain data; `src/questplay.js` connects them to the game, called from
main.js at places marked "Quests". `tests/wanderworld-quests.regression.mjs` plays them in a pretend world.

**Stage 1, the structure: built.**

- `save.quests` holds every quest in the shape of section 2, with `owned` (captives), a `log`, and
  `reserve` (a region's purpose to keep). Beside it: `questParts` (the parts of the last eight quests),
  `questTracked`, `questBoard` (the noticeboard's posted quest), `questOffered` and `loreQuests`.
- Goal verbs built: talk, go, bring, gather, defeat near, deep (go down into a cave, to a depth, by any of
  its ways down), rescue
  (free a captive), escort (walk them back), region (reach another region) and choose. Not yet: defeat a named foe, find
  (searching a spot), come back later.
- Section 1's checks: `checkQuest` before a quest is offered (every id is here, the settings allow each
  verb: no gather or bring without an inventory, no deep or rescue with the deep places off, no defeat
  with fights off; every stage leads to an end), and `questCheck` on load, on each change of region and
  every ten seconds (a person deleted, a place or cave gone, a creature that can't be met any more, a
  time limit passed). A place or cave is swapped for the nearest of its kind; what can't be repaired
  fails to its branch or ends the quest, and the Journal says why.
- Journal → Quests (open first, then finished; stages done, the current one, how many to come; Track,
  Give up, a choice's answers, an (i) fold with the intro, the reward and the log). The line at the top
  of the screen shows the tracked quest's stage; a tap opens Journal → Quests. The waypoint follows the
  tracked stage, or the edge toward another region; the region map marks a target region with "!".
- A quest card on offer: who's asking, what they want, the first step, the reward, Accept or Decline.
- Built-in quests from seven archetypes: hunt (defeat near), supply (gather, then bring), word (ask a
  witness, look round a place, tell the giver), investigate (two witnesses with clues, then choose the
  thief), delve (go down into a cave), rescue (free a captive) and scout (reach a region with a purpose,
  go in at its way in). Motives and complications (in a hurry, more than they said, keep it quiet) vary
  by the recent parts.
- Errands are one-stage quests in the Journal and on the quest line. `save.errand` stays the record the
  assistant and its Undo work on; a finished or dropped errand is kept in `save.quests`.
- Quest-owned spawns: a defeat stage's creatures go to `herd.js setSpawns` with the lore's, and their ids
  into `respawn`'s `keep`. Captives sit at a level's `captive` spot (a stronghold's cell, or a natural
  cave's lair, the room furthest in on foot), else the spot furthest from the way in, on the first level
  below the quest's cave, which only one way reaches (the ways down from it lead to other places, none
  holding the captive, so whichever one the player tries first, the captive is still up there), and which
  always leads down while a
  quest needs it. `captives.js` has the ways to get them out, and the `escort` goal the walk back.
- Settings → Debug: "Finish this stage", "Fail this stage", "Show this quest's state", for the tracked one.
- Rewards: coins by length and level (into Quartermaster's inventory when it's there), the giver thinks
  better of you (+8), and a faction member's quest raises that faction's standing by 6, counted whole.

**Stage 2, AI-written quests: built.**

- What the AI writes can also be a quest's words alone (`/quest-words`, src/storyai.js; README, "The AI's words"). Whole quests are
  as below, and both have a limit a day.
- One call per quest (`/quest-write`, about 700 tokens out at most) with short lists of names (twelve
  people and places, eight creatures and items, four caves and regions) and the last four quests to
  avoid. `questFromWords` maps every name to an id or turns the quest down; a built-in one stands in.
- When: the noticeboard is read and it's time for a new note (written in the background, a notice says
  when it's up), or someone is asked "Any work going?" (the conversation waits 20 s at most).
- Quests from lore: `ww:quest:<title>`, `ww:quest giver:`, `ww:quest place:`, `ww:quest reward:`. With AI
  the entry's text is the premise of the call; without, `loreQuest` makes talk to the giver, go to the
  place, back to the giver. The giver offers it when asked for work; one with no giver goes on the board.
- Settings → Quests: on or off, built-in, the AI writes quests (off to begin with), the adapt call, how
  often work is offered (rarely, sometimes, often: the hours between board notes and how likely someone
  asked has work), how many open at once, failure branches, time limits, and the quest line (each
  device's own). Every one is explained under it. The two AI switches are in Token use too.

**Stage 3, branching: partly built.**

- Built: failure branches on the built-in quests (the witness gone: ask someone else; the giver gone:
  tell someone close to them; too late: tell the giver, and it ends failed; naming the wrong thief: make
  it right with them, and it ends failed), choices with their own next stages, clues learned in what a
  witness says (written to the log and the chat), time limits (off by default), and the adapt call
  (`/quest-adapt`) for a failure with no branch, checked like any stage.
- Not yet: scenes as stages and the scene review (sections 5 and 6), clues placed in what the AI is told
  for a townsperson, quest items marked so they can't be sold (section 12), chains (a quest's ending
  starting the next), and which quests a faction offers by its standing.

---

## 16. Creatures for the deep places

Only creatures with both a 3D model and an SRD stat block (`packages/ruleset-5e-2014`), or stats the user
writes. What's in the kit now: wolf, slime, skeleton, spider, rat, snake, bat, wasp, frog, dragon, imp,
puglin, and bandits, witches and wizards as people.

**Built in code (0.7.27):** the goblin, ogre, troll and minotaur are made by `src/bestiary.js` from
simple shapes bound to the built-in person's skeleton, so they walk, run and strike with the people's
clips and need no kit files. More two-legged SRD creatures can be built the same way: hobgoblin, bugbear,
gnoll, kobold, lizardfolk, ghoul, orc. Each is a recipe of proportions, a head and what it wears, checked
in a viewer and revised until it looks right.

**Already downloaded, not yet used** (`_planning/Wanderworld asset packs/Quaternius Assets`):

| Model                      | Pack (licence)                                              | SRD stat block                 |
| -------------------------- | ----------------------------------------------------------- | ------------------------------ |
| Zombie                     | Zombie by Quaternius (CC0, no licence file in the zip)      | Zombie                         |
| Orc (male, female)         | Characters - Fantasy Races Kit (QAL)                        | Orc                            |
| Tyrannosaurus, Triceratops | Dinosaur Animated Pack (CC0)                                | Tyrannosaurus Rex, Triceratops |
| Knight                     | Knight Character Animated (CC0, no licence file in the zip) | Knight                         |

The Bestiary kit's free tier has only the imp and the puglin, which are in. The zombie and knight zips
have no licence file; Quaternius released them as CC0, but check that before they ship.

**Downloaded 2026-11-20:** Quaternius's **Ultimate Monsters** pack, CC0 by its licence file: 50
animated monsters in glTF (16 big, 17 blobs, 17 flying), each with Idle, Walk, Run, Punch, Weapon,
HitReact, Death and a few more. Most are cartoon-cute, with big eyes, round shapes and bright colours,
so few suit Wanderworld as they are. Possible SRD fits:

- Ghost → Ghost, Specter or Wraith
- the blobs → Gray Ooze, Ochre Jelly or Black Pudding (recoloured)
- Demon, Blue Demon → a fiend (which one depends on the model)
- Orc → Orc (the Fantasy Races orc may suit people better)
- Yeti → no SRD stat block; it would need the user's own

---

## 17. Plans and to-dos: a planner for everyday life

Not everything worth keeping track of is a quest. A friend says "we should hang out later", a brother
suggests training together in the morning, you mean to buy bread. Four things, from smallest to largest,
kept in one place:

| Kind   | What it is                                                     | Ends                              |
| ------ | -------------------------------------------------------------- | --------------------------------- |
| To-do  | A note of the player's own, or one the game adds ("buy bread") | ticked off, or deleted            |
| Plan   | Meeting someone: who, what, when and where                     | kept, missed, or called off       |
| Errand | A small task for someone (what errands are now)                | done, a one-stage quest (phase 1) |
| Quest  | Stages, branches, rewards (sections 1 to 16)                   | done, failed or given up          |

**A plan** is `{ with: <person id>, activity, at: { day, hour }, place: <zone id>, from: "talk" | "lore"
| "player" | "them" }`. Activities are things the world can already show: hang out (sit and talk), eat or
drink together (the tavern, or someone's home), train or work out, go for a walk, help at their work,
go fishing, visit their home or yours.

**How plans are made:**

- **In conversation, with AI.** When a character suggests something or agrees to one, the conversation's
  answer can carry a plan in a fixed shape, as moments already carry schedule plans (`/moment`'s
  `plans`). The code checks it: the person exists, the time is ahead, the place is real (or their home
  or the tavern when none was said). A card shows it: "Mira: train together at the yard, tomorrow at
  7:00. Accept, or Not now."
- **Without AI.** People suggest plans by their relationship and their day: friends an evening at the
  tavern, family a meal at home, a training partner the morning at the yard. How often is a setting.
- **By the player.** "Make plans" in conversation, or on someone's Journal page: pick what, when and
  where; they say yes if they like you enough and are free.
- **From lore.** Standing arrangements, such as `ww:plan:tavern:evening` on a character's entry.

**What happens:**

- The person's schedule gets the plan as an entry for its hours (`schedules.js putEntry`), so they go
  there and wait, as a visit to your home already works.
- A reminder before it ("In an hour: meet Mira at the Golden Goose"), and the waypoint if asked.
- Kept: you're both there, so they do the activity with you (sitting, eating, training), and an
  optional moment or scene plays it out. Time spent together moves the relationship on, as it already
  does (`social.js`), and both remember it.
- Missed: they waited, then went. They remember that you didn't come, and the relationship takes a
  small step back, unless you called it off first or send word.
- Called off: either side can, in conversation or from the Journal. Someone who can't make it (away,
  deleted in the Engine, out cold) sends word, so a plan always ends one of the three ways.

**Where it's kept:** Journal → Plans: today, tomorrow and later, the to-do list under them, and errands
and quests on their own tab. Plans and to-dos work with no AI at all.

**Plans and quests share parts:** "meet at a place and time" is also a quest stage (meet the informant
at midnight), and both use the waypoint, reminders and the Journal.

**Settings:** Plans on or off; people suggest plans (how often); the AI turns conversation into plans;
reminders. Each explained where it's set.

**Build order:** plans and to-dos are simpler than quests and use what exists (schedules, visits,
moments, memory, relationships), so they can come with phase 1 or just after it.

---

## Open questions

- How long a quest should usually be: two or three stages, or up to six?
- Failure and time limits: on by default, or only when a quest asks?
- Can people a quest needs die by default?
- Is `ww:quest` the right shape for lore quests, or should a quest be a whole lorebook entry of its own?
- Should there be fast travel between regions a quest sends the player to?
- Creatures with models but no SRD stat block (the Yeti): leave them out, or let the user write stats?
- Plans: should a missed plan cost anything with family, or only with friends and partners?
