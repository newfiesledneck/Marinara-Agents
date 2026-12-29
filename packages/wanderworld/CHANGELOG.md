# Wanderworld release notes

## 0.20.0 — 2026-12-29

- New: lorebooks work as they do in a Marinara chat, with always-on entries, keywords, macros and timing. Only the lorebooks you pick for a world are used. A character's linked lorebook can be Not used, On for the world, or Only for them. An entry tied to a place or person shows there even when it is switched off. The game no longer cuts lore.
- New: plans people make are listed in Journal → Quests. Doubtful ones wait for your yes, and a dot marks what you have not seen. "Plans people make" sets it and has Off.
- New: the chat's Moves, Commands and People here fold into buttons beside Clear chat.
- New: renaming an invented person lists each place the name would change, with Yes or No for each.
- An answer is dropped as a refusal only when it has several refusal phrases. One that may be a refusal is shown with "Regenerate?".
- A slow or broken lorebook cannot freeze the game. What took too long is left out and named.

## 0.19.1 — 2026-12-28

- Groups of creatures are sized by how each kind fights together, six at most for a party of two. Wolf packs from level 5 were far too hard.
- With many fighters the fight bar is one row of chips, so the fight stays in view.
- Fixed: on a phone on its side a tap on a running spell was lost, and the chat with the hotbar joined left the screen in a fight. The day-over card covered the chat's text box. Dancing Lights' buttons hid behind the fight bar. Spell chips stayed on the main menu.

## 0.19.0 — 2026-12-28

- New: themes. The interface follows your Marinara theme at first, with ten more to pick, each one editable. Windows can be moved, sized and pinned, several at once. Chat and hotbar can be see-through.
- New: the AI's set-up of a new world shows each invented person in full, with Edit, Regenerate and Remove, and marks family of your own characters.
- Fights fit the party's level: one wolf at level 1, packs from level 5. A dark night hides creatures, a moonlit one does not.
- Small models are read more often: broken JSON, plain-text lines, and place names and clothes written their own way. Prompts carry no samples to copy and use your world's word for money. Set-up fits the model's context window.
- Fixed: a failed journey left you stuck. The camera lost you over a cliff edge. You could walk off a bridge's side. Rain fell inside cave mouths. The chat folded away under a phone keyboard.

## 0.18.0 — 2026-12-27

- New: Difficulty for fights (Settings → Inventory → Combat): Easy, By 5e Rules or Hard. Groups in the open, on roads and in caves fit the party's level.
- New: "Limit what the AI can give" (Settings → Inventory): Off, Broken answers only, or By the rules.
- New: townsfolk talk less often, and what they say is true of the town. "Built-in talk" and "How often people talk near you" set it.
- Wall of Fire looks like fire and blocks sight by the rules. Seasons change at first.
- An AI conversation gets only the lore asked for. A plan to meet at an hour is kept, a failed quest can be mended, and an answer with stray quotation marks can be read. One that was cut short is refused.
- Fixed: a headstone broke quests in its region. The noticeboard never asked the AI for quests. A roper let go each round. Charms took any creature. Name tags were stretched and too big up close. The game did not load on Safari 16.0 to 16.3.

## 0.17.0 — 2026-12-27

- New: fights are on and turn-based at first, and only whoever's turn it is moves. Creatures and companions choose targets and places by their kind. Surprise follows the rules.
- New: Level up on the sheet, spells by level with a prepared limit, first aid for the downed, and A or B marks on the hotbar.
- New: spider webs, locked chests, campfires and bedrolls you can use, and fallen rock you can clear. Cave groups fit your level and do not come back while you are inside.
- New: 27 kinds of quest. Lies and thefts can come out later. The AI can reword a quest's lines (Settings → Quests, off at first).
- New: Settings → Debug has cheats and a test bar, all off at first.
- Towns have solid steps, walls and fences that follow the ground, and fewer garden plots. Creature numbers scale with world size.
- An AI conversation gets only the lore for where you stand.
- Fixed: a cave quest no longer fails on the way back.

## 0.16.0 — 2026-12-26

- New: the land. Mountains, valleys, gorges, rivers with fords and bridges, and lakes, in five sizes from 320 m to 1,600 m across. New world shows a preview before you start.
- New: towns planned to fit their ground. Streets bend, squares take many shapes, walls have gates sized to them, and no two towns share a layout.
- New: caves, dungeons and strongholds are places you walk into and stay in. Every world has a cave. They are dark unless lit, so carry a torch or cast Light. A quest can send you to free a captive and walk them home.
- New: Journal → Days keeps a summary of each day, week and month. It needs no AI.
- Aimed spells and shots stop at houses, town walls and hills. Placed spells work below ground.
- An older world is rebuilt once on the new land. Names, your home and your party stay. Felled trees, gathered spots and what was done in natural caves start again.

## 0.15.0 — 2026-12-25

- New: spells you place. An area goes where you tap, a wall takes two points, a cone or line takes a direction. A marker shows what it covers; tap there again or press Cast.
- New: spells that stay. Walls, clouds, Web, Entangle, Moonbeam and the like last as long as the spell and act on whoever is in them or passes through. Creatures and companions go round or walk out.
- New: a held creature or player saves again each turn, or uses Break free. A spell that takes minutes to cast needs four seconds standing still, and can't be cast in a fight.
- Each effect has its own look, sized to the spell. Fireball is one blast, Wall of Fire a sheet you can see through.
- In turn-based fights, holds and zones count by the round. Many spells now last what the ruleset gives: Sleep and Faerie Fire a minute, not 12 seconds.
- Saved worlds are unchanged. A spell already on a sheet keeps its old length until added again. Going back to 0.14.1 ends placed spells.

## 0.14.1 — 2026-12-25

- Fixed: closing a conversation the moment it opened could stop the game. Opening another at once could bring two greetings.
- Fixed: a creature that had given up the chase still counted as a fight, so taps went on aiming where they should select.
- Fixed: tapping again on what was selected could leave it selected after you reached it. Something selected and then used with E is let go of.
- Fixed: falling in a turn-based fight left the turn bar on screen.
- Saved worlds are unchanged.

## 0.14.0 — 2026-12-25

- New: cast spells anywhere, not only in a fight. Tap or click to select a person, a thing or a spot; tap twice, hold or right-click to talk, use it or walk there. A spell goes to what is selected.
- New: a hotbar for spells, items and actions, in tabs. Move it, size it, join it to the chat or hide it with B.
- New: light. Light, Dancing Lights, Continual Flame and Daylight, and torches, lanterns and candles to carry. "How dark it is" sets the nights.
- The clock is slower: a game hour takes 6 minutes. Wait (/wait 3) skips hours. Regrow, restock and return times are in hours now.
- "Spells by class" is on. Spells you already had stay, marked.
- Creatures flee rarely. Bodies stay 20 minutes. Markets come every 3 days, festivals every 12.
- When updating: a time speed above 1x becomes 8x. Nights are darker, and Dim is nearest to before. Going back to 0.13.0 loses the hotbar layout and running spells.

## 0.13.0 — 2026-12-24

- New: effects for magic and combat. Each spell flies and lands in its own look, by its form and damage type. Blows flash by what they strike, with damage numbers and a bigger critical hit. A beaten creature goes over instead of dropping at once.
- New: fires. The campfire has flames, embers, smoke and a flickering light, and burns down to embers when put out. Torches, hearths, the forge and candles follow.
- New: life in the air. Fireflies, dust in the light, drips in caves, glints on things to find.
- Settings → Display → Effects sets the amount, and turns damage numbers, camera shake, bright flashes and life in the air on or off.
- The server part now runs in the phone apps and signs in on Android installs. Its secure connection to the Engine is checked on every call.
- A few spells land a moment later than before. Saved worlds are unchanged.

## 0.12.0 — 2026-12-24

- New: things to find below ground. Chests to open, veins of ore and crystal to mine, mushrooms to gather, and old camps, carts and remains to search. The best chests are in the lair and in hidden chambers, and their richest treasure waits until the party is level 5.
- New: hidden chambers behind fallen rock. A character who notices one, or reads a note that points at it, opens it with no roll. Otherwise, search it from close by with a Perception or Investigation check, once a game day. Hidden ways need a check in Settings turns the checks off.
- New: the Journal's map shows the level you're in below ground, filled in as you explore. Map of the level you're in in Settings turns it off.
- New world has Things to find below: a few, some or plenty.
- Fixed: gathering while the inventory was slow to answer could lose another change saved at that moment.
- Saved worlds are unchanged. A world taken back to 0.11.0 forgets its opened chests and maps.

## 0.11.0 — 2026-12-20

- New: light that follows the sun. It is gold at dawn and dusk and white at midday. At night the moon lights the land, more the fuller it is, so a moonless night is darker than a full-moon one.
- New: real shadows. Buildings, trees and people cast them; they are long at low sun and fade under cloud. Shadows from the sun and moon in Settings → Display → Graphics turns them off, and Low quality leaves them off. They cost extra drawing: on a slow device, try them off.
- The soft patch under a figure fades where a real shadow falls.
- Bright things such as snow and pale walls in full sun keep their detail.
- Saved worlds are unchanged.

## 0.10.0 — 2026-12-20

- New: caves of three sizes. A mouth opens on a small cave of a few chambers, a cavern of great halls with pillars and pools, or a cave system of fifteen to twenty-six chambers with branches, loops, dead ends, squeezes and two or three ways down, each to a place of its own.
- Creatures are spread through a place, more as it grows, with the strongest in the lair, the chamber furthest in. The lair is ringed with fallen rock and lit red. Each way down glows in the colour of where it leads, and its prompt names it.
- New world has two new choices, Caves and Cave passages, and lore can set them with ww:caves and ww:passages.
- Saved worlds: the caves under each are rebuilt once, and a notice says so. Land, town, people, quests and belongings are kept, and you stay where you were. Creatures beaten below ground are back, and a quest's captive waits in the new lair.

## 0.9.0 — 2026-12-20

- New: a sky. It fades from the horizon to a deeper colour overhead, the sun rises in the east and sets in the west, and sunlight comes from where the sun is. At night there's a moon that changes shape over eight days, and stars on clear nights.
- Clouds drift over, with more on some days than others. They turn gold and pink at sunrise and sunset, and thicken and darken with the weather until a storm covers the sky. Lightning lights them. Thick fog hides the sky.
- Rainy and stormy nights are darker than clear ones. Before, they were brighter.
- Two new switches in Settings → Display → Graphics: Clouds and Stars, both on. Low quality turns clouds off.
- Saved worlds are unchanged.

## 0.8.0 — 2026-12-20

- Your build, what you've learned of creatures and spell slots set by hand are kept when a world reloads. They were being lost. A worn "+N Max" bonus may have been added more than once before this, so check Max HP once in each world.
- New: Quality (Low, Medium, High) at the top of Settings → Display → Graphics, and Measure in Settings → Debug, which samples ten seconds of play and gives a result to copy.
- You can sleep in your own bed. A market stall opens its shop from its prompt. Settings rows fade when what they need is off, and Token use lists every setting that spends tokens.
- Help is a third of its length and corrected.
- Fixed: the game loads on iPhones and iPads with Safari older than 16.4. A new world no longer starts inside a market awning. A fight no longer follows you to another region.
- Worlds now record what they need to survive later changes to the land. Open each world, and walk into each of its regions, once in this version.

## 0.7.66 — 2026-12-20

- Settings read shorter: the text is less than half as long, each setting says what it does in a sentence, and some have clearer names (Help uses the new names). Explanations that were wrong are corrected: what a defeat can cost, what stops while it's always day or night, and how many AI calls the debug list keeps.
- From a playtest: on a phone, Settings opens above the fight display. Notices fade, except a failed save, a lost item or an AI error. Turn-based fights have Attack and Cast buttons on a desktop. A rescue ends by telling the person who asked. A fight no longer restarts when you reload, or begins the moment you enter a cave. Esc closes the window in front. A cave's way in wins over a rock beside it. The noticeboard reads from any side, and a nameplate shows a name once you know it.
- The season Fall is shown as Autumn. Saved worlds are unchanged.
- The game's text follows Marinara's language setting. Only English is included so far.

## 0.7.65 — 2026-12-18

- No change to the game: it's rebuilt on the current packages repository, and its code is now checked by the repository's newer lint rules.

## 0.7.64 — 2026-11-28

- No change to the game: two lines of the server part are wrapped to the repository's code style, so its format check passes again.

## 0.7.63 — 2026-11-20

- A cave that doesn't lead down says so: its mouth reads "Look into the shallow cave" in place of "Go in", and its card says it's shallow. Before, "Go in" only opened a scene card, with nothing to say why. Settings → World → Places → Which caves lead down sets how many do.
- A stronghold's gate and a ruin over a dungeon always lead down, straight into the stronghold or the dungeon. Before, one in four led nowhere and the rest opened on a small cave.

## 0.7.62 — 2026-11-20

- The anthro wolf's head is a size bigger, in proportion to its shoulders; Head size in the Look card still sets it either way.

## 0.7.61 — 2026-11-20

- Clothes are lighter: each piece keeps about two thirds of its triangles, chosen so it looks the same in the game, which makes the package about 3 MB smaller and quicker to download.

## 0.7.60 — 2026-11-20

- Clothes refitted (second batch): tops, dresses, robes, coats and the cloak now fit closer and are built over what's worn under them, so a shirt no longer shows through a vest and layered outfits stay clean as bodies change.
- Trousers, skirts, leggings, boots and shoes sit closer to the body; the hood follows the head, with no dent at the ears, and the scarf moves with the neck.
- The breastplate's hem is one clean rolled edge with the faulds lapping under it, and gauntlet fingers are curved plates.

## 0.7.59 — 2026-11-20

- Looks designed from cards (Settings → People → Design looks from their cards, off to begin with; New world asks too): the AI designs the built-in body of each character and your persona from their card, choosing their body, race, build, face, skin, hair, eyes and clothes from the game's own options. With …and from their card's picture, the picture goes along to a connection that can see pictures. Your own Look card choices stay over it, and a card's 3D model still shows.
- Anyone's look can be changed: every character in Who lives here has Look, and talking to someone, Look at them has Change how they look.

## 0.7.58 — 2026-11-20

- Anthro dragon: the dark cracks on the throat plates are gone (the throat's skin had folded over itself when the neck was deepened), and the plates run cleanly up to the jaw.

## 0.7.57 — 2026-11-20

- Armour refitted: chainmail, scale mail and the gambeson follow the body instead of standing off it, the plate cuirass is shaped to the chest and waist (no more barrel), and bracers and greaves sit close. Their skirts' patterns no longer shear as they flare.
- Gloves and gauntlets follow the fingers: leather gloves bend with each finger, and gauntlets have a plate for each finger joint over a leather glove.

## 0.7.56 — 2026-11-20

- Hands: the built-in bodies have fingers that move. Standing and walking, hands hang open in a relaxed curl instead of flat and spread, and they close round a weapon or a tool. The animation library's idle holds loose fists; the relaxed stance (Settings → Display → Standing and walking) opens them, and As recorded keeps them. A dwarf's big hands and a gnome's long fingers bend at their own knuckles. Gloves and gauntlets hide the fingers and stay stiff until they're remade.

## 0.7.55 — 2026-11-20

- Clothes, the first batch refitted: leather armour and the brigandine are tailored to the body instead of hanging off it, the pauldrons, the leather armour's shoulder pads and the tassets are overlapping plates fixed in place, and the bikini's cords go all the way round with bows on the hips (they used to sink under the skin). Bikini armour and the barbarian harness sit on the body too.
- Faces and beards: elf and tiefling women lose the gaunt shelf under the eyes, halfling and gnome women have smooth human faces, the half-orc woman is a woman, and beards grow from the cheeks and chin and turn with the head.
- Anthro wolf: the head tapers into the muzzle from the front, without the puffy cheeks under the eyes. Anthro dragon: a much deeper neck, underwear that fits before any slider moves, and a neck that draws in under a collar.

## 0.7.54 — 2026-11-20

- Standing and walking, relaxed: the animation library's own stance has the feet wide, the arms held out and the elbows bent, as if ready for a fight. People now let their arms hang by their sides and stand with their feet nearer together, a female body a little more so, with a narrower walk. Menu → Settings → Display → Standing and walking: By their body, Relaxed or Graceful for all, or As recorded. Running, working and fighting are unchanged.
- Hair fits every race: the skin no longer shows through the hairline and temples of an elf, a halfling or a gnome.

## 0.7.53 — 2026-11-20

- Races for the built-in body: dwarf, halfling, gnome, elf, half-elf, half-orc and tiefling, each its own shape instead of a human made smaller (a dwarf broad and short-legged, a gnome with a big head and long fingers). The Look card has Race, Tusks, Horns, Tail and Facial hair (a moustache, a goatee and four beards); anyone may wear any. Clothes, underwear and long hair follow a race's build. Lore words (ww:looks:dwarf) and your build's race set it, and there's a ready-made preset for each.
- Anthro wolf: the tail sweeps back and away from the legs, the claws grow from the fingertips and toes, and the eyes follow the Eyes slider.

## 0.7.52 — 2026-11-20

- Anthro bodies in the Look card: a wolf and a dragon, male and female, with their own sliders (muzzle, ears or horns, tail length and thickness), fur or scale colours (the dragon's in the ten draconic ancestries), wings shown or hidden, and presets. They wear the human clothes, apart from hats, hair and footwear for now. A dragonborn gets the dragon body unless another is chosen.
- Every Look slider now starts at the body's own shape, with left smaller and right bigger and both ends labelled. Your own character's untouched sliders start neutral.

## 0.7.51 — 2026-11-20

- Hair, polished: long hair is fuller and layered, the fringe stays off the eye, the angled bob is lighter, curls read as curls, and the parted, buns, shaved and mohawk styles are remade to match the rest. Every style now follows the face, ear, neck and age sliders, and long hair no longer dips into the back when you strike or turn your head.

## 0.7.50 — 2026-11-20

- Hair and clothes for the built-in body: 14 hair styles (MakeHuman's and our own), and 78 pieces, from swimwear, crop tops, skirts and shorts to robes, gowns, chain, scale and plate, plus MakeHuman's modern clothes. Each follows the body's sliders.
- The Look card's Clothes: ready-made outfits (peasant, townsperson, ranger, mage, knight, barbarian, beach, modern casual), one piece per slot, a dye or colour of your own per part, and the cloak's hood up or down. Townsfolk dress for their work.

## 0.7.49 — 2026-11-20

- The package is less than half the size (86 MB to under 38 MB) with nothing lost: the kit's models are stored compressed and unpacked quickly in the browser, creatures are bundled by family, and the built-in bodies' shapes are stored more compactly. Kit files load several times faster on phones.

## 0.7.48 — 2026-11-20

- With the Engine on HTTPS, the server part calls it by the name on its certificate, so its AI and save calls work there too (certificate checks stay on, and calls never leave this machine).
- The SRD's paralyzed and unconscious rules are played in full: they fail Strength and Dexterity saves, and a hit from within 1.5 m is a critical hit.
- Nothing is saved over a world another browser has saved since: it's loaded again from the Engine's copy, with a line saying why.

## 0.7.47 — 2026-11-20

- Your party moves about a fight by how they fight (melee closes in, archers keep their distance, casters stay back), follows more loosely day to day (Settings → People → Your party: close, normal or loose), and wanders a little when you stand still.
- When you sit or lie down, companions take a seat nearby, sit on the ground, or ask to squeeze in beside you, up to four on a log, bench or bed. Tents and beds have Lie down as well as Sleep.
- Abilities of your own in the sheet: uses that come back by rest or day, dice, a save; used from the fight bar or /use. Companions can have them too.

## 0.7.46 — 2026-11-20

- Fights: creatures flee less (only when badly hurt, and undead, oozes and constructs never), a fleeing one can be chased and struck until it gets away, and one that comes back rejoins a turn-based fight once, with no more repeated "joins the fight".
- Saving reaches the Engine while you play, worlds made on another device no longer vanish from Load world, and outfits chosen by hand are kept. Rules fixes: heavy armour ignores Dexterity, a critical hit doubles only the dice, Multiattack uses each attack's own numbers.
- Settings → Display → Creature detail distance: creatures further off are drawn with fewer triangles from the same model.

## 0.7.45 — 2026-11-20

- The built-in body gets MakeHuman's CC0 skins: young, middle-aged and old, each Caucasian, African or Asian, with an Age choice that also ages the face and body (adults only). Or keep a skin colour of your own.
- Nine eye pictures besides the eye colour tint, and twelve eyebrow and four eyelash styles in the Look card. Townsfolk get varied ages, skins, brows and lashes, and lore words like "old" or "middle-aged" shape them.

## 0.7.44 — 2026-11-20

- Settings → People → Default skins with underwear (on to begin with): anyone with no underwear chosen wears the usual; off, the base skin shows unless underwear is chosen in the Look card.
- More hair style names for the new bodies (bob, braid, curly, afro, shaved, mohawk), offered when the kit has them.

## 0.7.43 — 2026-11-20

- The built-in bodies, polished: a smooth jawline, closed lips, eyes with depth and a wet line, relaxed hands, and fine skin detail (pores, creases) in the texture rather than the shape.
- Underwear as real garments with waistbands, hems and seams, in styles to choose top and bottom in the Look card: briefs, boxer-briefs and boxers for both; bikini, thong and boyshorts for the female body; a bra, a sports bra or a bralette; or none.

## 0.7.42 — 2026-11-20

- Quests: from the noticeboard, "Any work going?" or lore (ww:quest). The game's own always work; the AI can write them too (off by default). Stages can lead into caves and other regions, with failure branches. Journal → Quests and a quest line.
- A new built-in body, male and female from MakeHuman's CC0 base: sliders for build and face, colours, underwear styles and presets in the Look card. Townsfolk get varied looks.
- Fights: names and HP over heads, readable turn cards, tap a name for its SRD details; beaten, your foes stay over you to carry on the scene.
- Regions: lands of their own (forest, marsh, snowy highlands, badlands, lakeside), towns with lasting people, an inn and a shop; travel by road or coach from Journal → Map.

## 0.7.41 — 2026-11-20

- Twelve new monsters made in Blender: a skeleton of Wanderworld's own (in place of the old one), a zombie, a see-through ghost and a specter with glowing eyes (both at night), earth, fire, water and air elementals, and hill, stone, frost and fire giants. The elementals and giants are rare; the giants can grab and throw. Each has its own switch under Settings → Creatures → Kinds, lives where it would be found, and fights by its SRD stat block.
- The fire elemental and the fire giant's hair glow, and the water and air elementals are see-through.
- Creature files with skeletons of their own are about a third smaller.

## 0.7.40 — 2026-11-20

- Caves lead down: a cave's way in can open into caverns, dungeons and strongholds, one level at a time, dark but for your light, each with creatures that belong there (Settings → World → Places).
- Monsters only where they'd be found: lizardfolk by water, ogres and trolls in the hills, ghouls among ruins (Settings → Creatures; off: anywhere).
- Creatures grab and hold: a roper reels you in, an otyugh or a mimic holds you, a shambling mound or a gelatinous cube engulfs you, vines catch your legs, and ogres, trolls and minotaurs throw people. Break free with a roll. Each has its own switch.
- Two new monsters, the gelatinous cube (see-through, with what it swallowed inside) and the basilisk; the otyugh and roper remade to look like the real ones.

## 0.7.39 — 2026-11-20

- Faction standing: from Hated to Honoured (−100 to 100), moving a little at a time with errands for a faction's people, trading with it and fighting its guards, at most 10 a day. Helping one faction costs a little with its enemies (ww:enemy of:). Journal → Factions shows each, with a slider and a lock.
- Standing changes prices at a faction's vendors, and at Hostile its people won't talk, its guards fight and its land is no refuge. Each has its own switch under Settings → World → Factions, as has telling the AI the standing.
- Regions with a purpose: travel can find a faction's walled town with its banners and guards, a stronghold's gate in a hillside, outposts, a smaller town, hamlets, a ruin or a hillside of caves, from lore (ww:region:east) or the world's seed, and kept once found. Journal → Map shows the ones you know.

## 0.7.38 — 2026-11-20

- Six new monsters, modelled in Blender, each with a skeleton and movements of its own: a mimic that passes for a chest, an awakened shrub, a shambling mound, a grick, an otyugh and a roper that passes for a stalagmite. The mimic, the shrub and the roper lie in wait as what they pretend to be until they move or strike. The shambling mound, the otyugh and the roper are rare. Each fights by its SRD stat block, has its own switch under Settings → Creatures → Kinds and counts toward the Monsters slider.
- A plan for Wanderworld's own player and character bodies (docs/AVATAR.md): male and female bodies, wolf and dragon anthro bodies, sliders for build and face, colours, hair and presets.

## 0.7.37 — 2026-11-20

- The Monsters slider is how many there are, whichever kinds are on: with only trolls switched on and the slider at 100, there are 100 trolls. With other kinds on, a rare kind is only less likely.
- Ogres, trolls, minotaurs and dragons turn up more often: half as often as a common kind, instead of a fifth.
- New monsters: every 10 minutes of play (Settings → Creatures → New monsters every; 0 for never) the monsters out of sight go and others come, with kinds not about yet likelier, so in time you meet every kind that's on. Nothing in sight goes, nor anything in a fight, placed by a lorebook or owned.

## 0.7.36 — 2026-11-20

- Bigger monsters: now and then a monster is bigger than the rest of its kind, and once in a while the first of a group is huge. The story calls it a big or a huge troll, ogre or goblin. A bigger one has more HP, hits harder and is worth more XP. Settings → Creatures → Bigger monsters sets how often: never, now and then (the default) or often.
- The goblin, hobgoblin, bugbear, orc, gnoll, kobold, lizardfolk, ghoul, ogre, troll and minotaur each have a switch under Settings → Creatures → Kinds. They count toward the Monsters slider like the rest.

## 0.7.35 — 2026-11-20

- The kobold, lizardfolk and gnoll stand on their toes, with legs that bend back like a dog's, and still walk with the people's animations.
- Fuller bodies: the hobgoblin, orc, bugbear, gnoll, ogre and minotaur have deeper chests, broader backs and thicker waists. The hobgoblin is burlier, with a calmer face and its brow set back.
- The ghoul and troll stand hunched, with a bent back and a short neck instead of a pushed-out head. The troll's arms are shorter so its claws stay off the ground.
- The ogre's and minotaur's weapons no longer reach the ground, the ogre's warts and cuff rivets sit on it instead of floating, and the minotaur wears one smooth kilt in place of loose panels.

## 0.7.34 — 2026-11-20

- All ten other monsters are now models made in Blender, each modelled from reference descriptions: the hobgoblin, bugbear, orc, gnoll, kobold, lizardfolk, ghoul, ogre, troll and minotaur, each with its own baked texture, face, gear and weapon. They still move with the people's animations. The shapes built in code stay only as a fallback.
- The goblin, polished: its harness goes over its shoulders, its ears sweep back and up, its fingers join its palms, its toes are part of its feet, and its shins are wrapped.
- Each creature's model is a file of its own, so a world fetches only the ones it has. Credits name ThatOneCan as the maker of all eleven.

## 0.7.33 — 2026-11-20

- The goblin, polished: cupped ears with a raised rim and a pink hollow, a flatter lower lip instead of sausage-shaped lips, a waist that runs into its hips, smaller feet, and chest straps that ride over its muscles instead of through them.

## 0.7.32 — 2026-11-20

- The goblin is remade from a second set of references: stockier and muscled, with a bigger head, wide ears, a scowl over red eyes, a broad nose and an underbite with fangs. It wears straps crossed on its chest, leather shoulder pads, bracers, a tattered red loincloth and wrapped shins. It's lighter too, about 12,500 vertices instead of 16,000.

## 0.7.31 — 2026-11-20

- The goblin is reworked from reference pictures, so it looks less like a cartoon. It has a smaller, longer head with deep-set amber eyes, a bony hooked nose, a crooked grin and big ears swept back, and a wiry, stooped body with ribs and collarbones showing. Its fingers and toes are long and clawed. The tunic is gone: it wears a leather loincloth, a strap across its chest, bracers, wrapped feet and a necklace of teeth.

## 0.7.30 — 2026-11-20

- The goblin is more detailed. Blender now bakes it a texture of its own, with shading in its creases, mottled skin and dirt towards its feet. Its face is finer (heavy eyelids, lips, nostrils, crooked teeth, a wrinkled brow), its ears are leaf-shaped, one nicked and one with a brass ring, and its tunic is patched and tattered. It has a knotted rope belt, a necklace of teeth, wrapped shins and a chipped, rusty scimitar.
- Credits name ThatOneCan as the maker of the goblin model, in Help, the README and the kit's credits.

## 0.7.29 — 2026-11-20

- The goblin is now a model made in Blender: one smooth body instead of shapes stuck together, a face with its eyes set in sockets, a hooked nose and fangs, a ragged tunic and its scimitar, rigged to the people's skeleton so it still moves with their animations. The other monsters follow; until then they're built in code as before.
- For contributors: models are made by Blender scripts in packages/wanderworld/assets/scripts, run from the command line, and packed into the kit. AGENTS.md in the package says how.

## 0.7.28 — 2026-11-20

- Seven more monsters of Wanderworld's own: hobgoblins in mail with sword and shield, bugbears with morningstars, orcs with greataxes, gnolls with spears, kobolds with daggers, lizardfolk with clubs and spiked shields, and ghouls, who come out at night. Each has its own switch in Menu → Settings → Creatures and the SRD's numbers in a fight.
- The goblin, ogre and minotaur now carry their weapons: a scimitar, a spiked club and a double axe. A monster's weapon swings with its arm.
- An orc in your lore is now an orc rather than a puglin, and lizardmen are lizardfolk.

## 0.7.27 — 2026-11-20

- Four monsters of Wanderworld's own: goblins, and now and then an ogre, a troll or a minotaur, out in the country with the other monsters. They're built in code from simple shapes, so they need no download, and they walk, run and strike with the people's animations. Each has its own switch in Menu → Settings → Creatures, the SRD's numbers in a fight, and spoils of its own.
- A goblin in your lore is now a goblin rather than a puglin (ww:monster:goblin:pack4). An orc is still a puglin.

## 0.7.26 — 2026-11-17

- "Fights by turns" is called turn-based combat everywhere: the Combat choice, its settings, Help and the buttons.
- Inventory → Sheet: the turn's numbers read "Each turn, you get", with "Move [9] Metres".
- The (i): a tap or a click opens its explanation. Hovering shows it as a tooltip and no longer opens it, which made it open and shut over and over.
- The chat window no longer shows a spell or an ability twice: one that's on a number key is only its hotkey's button.

## 0.7.25 — 2026-11-17

- Inventory → Sheet: each thing your class can call on now has what it does written under its button, so it can be read on a phone. With explanations folded away, it's behind an (i).
- An (i) on a line of its own no longer has "About this" beside it.
- The AI assistant reads much more of Help for a how-to question: the parts that match your question first, then the rest, up to 10,000 tokens (it was about 2,000, which covered only the first section). Settings → AI assistant → "How much of Help it reads (tokens)" sets it, from 1,000 to 20,000; all of Help is about 13,000. Questions about your world don't send Help at all.

## 0.7.24 — 2026-11-17

- The text in Wanderworld's menus is rewritten to be shorter and plainer: setting labels and their (i) explanations, buttons, notes, notices and the item and keyword references. Explanations say what On does and what Off does.
- Help is reorganised. The long fighting section is in short parts, and new sections cover your sheet, items and money; gathering, crafting and shops; fighting; the chat window and places; and what people remember.
- Help now names settings and places as the menus show them.
- Fixed text that was out of date: a note said there was no fighting yet, and the SRD spell list was said to stop at level 3.

## 0.7.23 — 2026-11-17

- Creatures of one kind fight differently. About half the bandits close in with a blade, some stand off with a crossbow, some cast (an acolyte's spells). Puglins and skeletons are fighters or archers.
- One that shoots or casts keeps its distance, backs off when crowded and gets a tree or a boulder between you. Casters choose their spell: an area for a huddle, a hold now and then, mending when badly hurt.
- Companions fight by class: barbarians, fighters, monks, paladins and rogues close in; rangers and casters keep off and take cover.
- Talk in fights: threats, taunts, curses, a wolf's snarl, a companion's shout, now and then. The AI can write these (off to begin with).
- By turns, the AI can choose each creature's move from what it really has (off to begin with). The game still rolls everything.
- All four have switches in Settings → Inventory → 5e rules and Combat.

## 0.7.22 — 2026-11-17

- Illustrate → "What the AI is told" is no longer cut off at 4,000 characters. It now takes about 60,000, so a long instruction with conditions in it is sent whole. The picture template's limit went from 2,000 to 20,000.
- A world's instructions for scenes go from 1,000 characters to 20,000.

## 0.7.21 — 2026-11-17

- Fight messages show their working. An attack reads "(Attack roll: 4 + 2 = 6 against AC 16, half cover): a miss", with the die, what was added and the total. A natural 20 or 1 is said beside it.
- Damage shows its dice: "for 7 (Damage: 1d8 (5) + 2 = 7)", with anything that changed it after (doubled by a weakness, halved by a save, by Rage or by Uncanny Dodge).
- Saving throws show the same sum against the DC.
- A spell that can't miss says "(no roll: it can't miss)" in place of "it strikes home".

## 0.7.20 — 2026-11-17

- By turns, buttons say what they take of your turn: (A) an action, (B) a bonus action. It's on the spell buttons beside the slot level, on the Abilities, Moves and Spells rows, and on the bar's Dash, Disengage and Dodge. Something that takes neither has no letter.
- Inventory → Sheet shows what each of your turns gives (actions, bonus actions, attacks, metres) and your spell slots by level, each with a box to change it.

## 0.7.19 — 2026-11-17

- Fixed: in a fight by turns, casting a spell or attacking with nothing in range still used up your action (and the spell's mana or slot). Now it says "Out of range", tells you how far the nearest creature is, and costs nothing.
- By turns, an attack turns you to a creature that's in reach at your side or behind you, so it counts.

## 0.7.18 — 2026-11-17

- The Creatures sliders (stray dogs, farm animals, wild animals, wolves, monsters, the town's animals) each go up to 100 now. The counts are for the whole world, so a big map needs a high number to feel lived in.

## 0.7.17 — 2026-11-17

- Fixed: Settings showed a column of (i) buttons with nothing beside them. They belonged to the other sections' notes, which were hidden while their buttons were not. An (i) now goes and comes with what it explains.

## 0.7.16 — 2026-11-17

- Fixed: witches and wizards carried their staffs pointing up and back, as if held backwards. A staff now stands upright in the hand, its foot by the ground and its knob by the head.

## 0.7.15 — 2026-11-17

- An item's block can say more about a weapon: two-handed, versatile 1d10 (its damage in both hands), reach (a swing lands 1.5 m further off), thrown 6 (throw it that many metres at what's out of reach) and heavy.
- "+5 Max HP" in a block raises the most of a stat: while the item is worn, or for good when it's used up.
- A used-up item can change any number on your sheet, not only HP and mana: "+1 Souls" works on a stat of your own with no maximum.
- The (i) in the Inventory window lists all of it, grouped, and scrolls when it's long.

## 0.7.14 — 2026-11-17

- Item stats go in square brackets in a description, and only there: "A sword with a light blue glow. [1d8 slashing damage]". Words outside the brackets set nothing. An item with no block goes by its name.
- What you already carry is converted once in each world: loose stats are moved into a block, so nothing stops working.
- The inventory tracker is told the format. It may give a new item stats that fit it, and is told never to change a block an item already has. A setting turns this off.
- Anything the game adds to your bag (bought, made, found) gets the slot it's worn or held in.
- The Inventory and Lore windows each have one line with an (i) listing every key a description or a lorebook entry can use.
- The six abilities answer to their short names: /check str, [+2 Dex].

## 0.7.13 — 2026-11-17

- Animals and monsters have real attack animations now (a bite, a butt of the head, a slime's lunge, a dragon's breath) in place of the little hop forward.
- Wild Shape for druids from level 2: take a beast's shape (chosen in Inventory → Sheet), with its HP, AC and bite, until its HP run out or you change back. You're seen as the beast.
- You can swing, shoot and cast from the saddle. By turns, a horse carries you 18 metres a turn and a donkey 12.
- Ready: hold your attack, and it goes off at the first creature to come within reach.
- Great Weapon Fighting rerolls 1s and 2s on the weapon's dice, as the SRD has it.

## 0.7.12 — 2026-11-17

- Your companions fight by more of the rules. Their attack bonus and HP grow with their level (their card's, or yours). A rogue lands a Sneak Attack with someone beside the creature, a paladin a Divine Smite once a fight, a barbarian rages, a fighter takes a Second Wind below half HP, a monk strikes with bare hands, and those with Extra Attack strike twice from level 5.
- Kinds of damage count for their weapons too.
- Creatures' special attacks land on them: venom, and conditions such as prone, poisoned or grappled, with their effects.
- With death saving throws on, a companion at 0 HP falls, dying, and rolls as you do. A healer among them, or your own healing spell aimed at them, gets them up. Nobody dies.
- Their spells look like the spells they are.

## 0.7.11 — 2026-11-17

- Every explanation has its (i) now, not only the ones in Settings: the notes in the Inventory, the Journal and people's cards fold behind an (i) when "Show explanations" is off.
- Aiming. In a fight by turns, or with your weapon drawn, tap a creature or a companion to aim at them: a ring marks them, your attacks and spells go for that creature, and a healing spell mends that companion. If they're too far it says "Out of range" and nothing is spent. Tap them again, or yourself, to stop aiming.
- A row of things to do in a fight: Abilities, Moves and (on a phone) Spells each open to their own buttons, with a Back. It's in the chat window, and above the fighting buttons on a touch screen.
- Phone layout: the bar in a fight by turns is much shorter, and the buttons along the bottom wrap and no longer run off the screen.

## 0.7.10 — 2026-11-16

- Spells that creatures cast at you look like the spell they are (a beam, light from above, a volley), as yours do.
- A condition landing on you shows as a ring round you for a moment.
- The apothecary sells the SRD's Potion of Healing (2d4+2) and Potion of Greater Healing (4d4+4).
- By turns, a dragon with its breath ready uses it from as far as it reaches, and no longer has to close with you first.
- Help → Credits names everything now taken from the 5e SRD.

## 0.7.09 — 2026-11-16

- More to do in a fight, on the bar by turns, in Inventory → Sheet and on number keys: Shove (pushed back and knocked down), Grapple (held where it is), Help (a companion's next attack has advantage), Hide (your Stealth against what they notice) and an Off-hand attack with two light weapons.
- Shield and Counterspell can be added to your sheet. They cast themselves: Shield when +5 AC would turn a blow, Counterspell when a creature casts at you.
- The SRD's one feat, Grappler, is in the Sheet tab.
- Swimming, a swing is at a disadvantage unless it's a dagger, javelin, shortsword, spear or trident.
- A setting has jump height go by Strength (off to begin with).
- Each has a switch in Settings → Inventory → 5e rules.

## 0.7.08 — 2026-11-16

- Worn magic from the 5e SRD works by its name, like weapons and armour: a Ring or Cloak of Protection, Bracers of Defense, an Amulet of Health, Gauntlets of Ogre Power, a Headband of Intellect and the rest that change Armor Class, saving throws, an ability or spellcasting.
- Potions heal by their dice: a Potion of Healing is 2d4+2, and any item whose description says "+2d4+2 HP" rolls it.
- Beaten creatures that carry money have the ruleset's pocket treasure on them: coin, now and then a Potion of Healing, and seldom a magic thing. "Creatures carry pocket treasure" in Settings → Inventory → 5e rules turns it off.
- The same setting as for weapons decides whether a description or a name comes first.

## 0.7.07 — 2026-11-16

- A persona whose card has a sheet for the Engine's 5e ruleset brings it into Wanderworld. Once in each world, your class, level, race, background, abilities, most HP, skills and the spells Wanderworld can play are set from it. You can change any of it afterwards, and Inventory → Sheet has a button to take it from the card again.
- A companion whose character card has a 5e sheet fights as it says: their class, most HP and spells come from the card, unless you've chosen a class for them.
- Settings → Inventory → 5e rules → "Use a 5e sheet on a persona's or character's card" turns it off.

## 0.7.06 — 2026-11-16

- Inventory → Sheet has a build, from the 5e SRD: a race (its ability bonuses and speed), a fighting style, a background and the skills you're proficient in.
- Classes do more. Saving throws add proficiency where the class is trained. A rogue has Sneak Attack, Uncanny Dodge and Evasion; a monk Martial Arts, Ki and an unarmoured AC; a barbarian Rage by level and Reckless Attack; a paladin Lay on Hands and Divine Smite; a bard Bardic Inspiration; a cleric Turn Undead; a sorcerer Font of Magic. Casters cast with their class's ability.
- What a class can call on works in real time too: from the Sheet tab, a number key, or the bar in a fight by turns.
- Short rests spend hit dice to heal. A sleep is a long rest.

## 0.7.05 — 2026-11-16

- Spells go to the ninth level: 94 of the 5e SRD's can be added from Inventory → Sheet, up from 53. Spell slots go to the ninth level too.
- Spells grow as in the SRD. A cantrip rolls its dice again at levels 5, 11 and 17. Cast from a higher spell slot than its own, a spell is the greater for it (Fireball from a fifth-level slot is 10d6).
- Each kind of spell has its own look: a fan of flame for a cone, a beam for a line or for lightning, three darts for one that can't miss, light from above, a flash for a touch. A shove throws a shockwave over the ground, and motes circle whatever is under a spell.

## 0.7.04 — 2026-11-16

- Death saving throws (off to begin with): at 0 HP you fall, dying, and roll every few seconds. Three successes and you come round with 1 HP, three failures and you're beaten; a 20 gets you up at once, and so does a companion's healing.
- Concentration: Hold Person and spells like it end if you're hurt and fail a Constitution save, or when you cast another such spell.
- Cover: a tree or a boulder between a shot or a spell attack and its target gives +2 AC, for you and for creatures.
- Creatures have their nerve from the ruleset: skeletons and fanatics never run, cowards run sooner. By turns, wolves go for whoever is most hurt, puglins for the weakest, a dragon for casters.
- Each has a switch in Settings → Inventory → 5e rules.

## 0.7.03 — 2026-11-16

- Creatures use their special attacks from the 5e SRD. A wolf's bite can knock you prone, and wolves, jackals and rats attack with advantage when one of their own is beside you. Snakes, spiders, wasps and imps have venom (a Constitution save for half). A frog's bite holds you. A witch strikes twice. A dragon breathes fire, then has to wait for it to come back.
- Conditions can land on you: prone, poisoned, frightened, grappled, restrained, blinded, paralyzed, stunned, asleep, slowed. Each shows at the top left with its seconds and wears off. Spells cast at you leave theirs too.
- Both have switches in Settings → Inventory → 5e rules.

## 0.7.02 — 2026-11-16

- Weapons and armour by the 5e SRD. New setting, "An item's description is its stats": on, a thing does what its description says; off, its name decides (sword, knife, dagger, axe, hammer, bow and the rest link to that SRD weapon, and armour and shields likewise).
- Armour you wear sets your AC and limits how much Dexterity counts. With none, AC is 10 plus your Dexterity modifier.
- Attacks and spells add a proficiency bonus that grows with level. Finesse weapons use the better of Strength and Dexterity.
- Kinds of damage matter: a skeleton takes a blunt blow twice over, a slime resists fire, fire can't hurt a dragon.
- The smith sells SRD weapons and armour.
- All of it is in Settings → Inventory → 5e rules, each with its own switch.

## 0.7.01 — 2026-11-16

- Fixed: with "Stay down until you choose", the Respawn button could vanish and leave you lying there for good. It now stays up for as long as you're down, and works whatever else has happened meanwhile.
- Settings → Debug has a Respawn button of its own, for getting unstuck: it puts you at your door, on your feet. If you weren't beaten it costs nothing.

## 0.7.00 — 2026-11-16

- Creatures act out their attacks. Bandits swing their swords, and witches and wizards cast, with the same animations people use. Animals and monsters lunge at you when they strike (their models have no attack animations yet).
- Casting with nothing in front of you turns you to the nearest enemy the spell can reach, then casts. A bow does the same. Peaceful animals are never picked.

## 0.6.99 — 2026-11-16

- By turns: a fight starts when a creature begins coming for you, not when it hits. Its Stealth is rolled against your passive Perception; if you miss it, you lose your first turn.
- Movement is a circle on the ground: anywhere within nine metres of where your turn began, and back. Clicking to walk no longer goes past it.
- Dash, Disengage and Dodge buttons on the bar. Leaving a creature's reach gives it an opportunity attack unless you Disengaged.
- An optional class of your own (Inventory → Sheet): Second Wind, Action Surge, Cunning Action, Rage, Extra Attack.
- Actions, bonus actions, attacks and metres per turn can be set by hand in Settings → Inventory → Combat.
- Creatures shoot and cast on their turns.
- The bar no longer covers notices.

## 0.6.98 — 2026-11-16

- Bows and crossbows. One you carry is shot with the attack key when nothing is in reach of a swing, by Dexterity. The smith sells a shortbow and a light crossbow. Arrows aren't counted.
- Companions who are fighters, rangers or rogues shoot when a creature is out of reach, and so do people fighting back.
- Creatures shoot and cast from a distance: a bandit's light crossbow, a puglin's and a skeleton's shortbow, a wizard's Fire Bolt and Magic Missile, a witch's Sacred Flame. "Creatures shoot and cast from a distance" turns it off.
- Fixed: moving one Creatures slider moved every animal in the world. Each sort is now counted out by itself. Wild animals live out in the country, so some deer now graze within sight of the last houses.

## 0.6.97 — 2026-11-15

- Spells leave more than damage, as the 5e SRD has them. Thunderwave shoves back whatever fails its save. Fireball and other area spells catch everything near the target. Ray of Frost slows, Sleep and Grease drop a creature where it stands, Blindness and Vicious Mockery spoil its attacks, Guiding Bolt and Faerie Fire make your blows on it surer, Charm Person and Calm Emotions stop it fighting until it's hurt, and Vampiric Touch gives you back half of what it deals.
- 53 SRD spells can be added, up from 40. A spell already on your sheet keeps its old rule; add it again for the new one.
- Your own spells can use the same words ("Pushed 3 m", "Area 6", "Slowed 6 seconds").
- With "Fights by turns use spell slots" on, your sheet and the spell buttons show spell slots where mana was.

## 0.6.96 — 2026-11-15

- Creatures fight with the 5e SRD's numbers: HP, AC, what they add to an attack, their damage, and their initiative in fights by turns. A wolf is the SRD's wolf, a stag its elk, a fox its jackal, a husky its mastiff, the slime its gray ooze, the dragon its red dragon wyrmling, a witch its cult fanatic, a wizard its mage.
- Cattle, the alpaca and the shiba have nothing close in the SRD and keep the game's own numbers. People fight by their class. Experience for a win is unchanged.
- "Creatures use the 5e SRD's numbers" (Settings → Inventory → Combat) is on to begin with; off brings back the game's own numbers.

## 0.6.95 — 2026-11-15

- People fight back. In real-time combat, someone you strike or cast at turns on you: they close in and swing their class's weapon, or keep off and cast their class's spells. Each go is rolled against your AC or your saving throw and told in the chat. Block and Dodge work against them.
- They stop at a third of their HP, when you go down, when you get well away, or about 45 seconds after you last went for them.
- "People you attack fight back" is under "Blows can land on people" in Settings → Inventory → Combat, and is on to begin with.

## 0.6.94 — 2026-11-15

- Journal → World → Animals is now Creatures, to match Settings → Creatures.

## 0.6.93 — 2026-11-15

- Regenerate this world asks what New world asks about the land: hills, mountains, river, the settlement and its layout, walls, market, streets, world size, more settlements, farms, landmarks and places out in the country. Each starts as it is. Change any and the map shows the result, so a world can be made bigger or given more places.
- Vendors in New world and Regenerate: an "at least" and an "at most" for each trade. Shops are built to reach the least; any over the most sell something else, or shut. Trades set by hand are counted and left alone.
- Settings → Animals is now Settings → Creatures.
- The (i) sits before each setting's name, so the names line up. New world's explanations have an (i) each too.

## 0.6.92 — 2026-11-15

- Settings are shorter to read. Each setting has an (i) beside its name: point at it to see what the setting does, or tap it to keep the line open.
- Show explanations (Settings → Display → On screen) now starts off. Turn it on to have every line on show at once, as before, in Settings, the Journal and New world. It is turned off once on a device that already had it on.

## 0.6.91 — 2026-11-15

- A fourth way to fight: By turns (Settings → Inventory → Combat). A fight stops the clock for those in it, everyone rolls initiative, and they act in that order.
- On your turn you may move nine metres, take one action (Attack, Cast, Dodge, or use something by its hotkey) and one bonus action, then end your turn with T or the button. A bar along the top shows the order and what you have left.
- Companions and creatures take their turns by the same rules.
- "Fights by turns use spell slots": a spell takes a spell slot of its level or higher, as the 5e SRD has it, and mana is left alone. A sleep gives the slots back. Off, a spell costs its level in mana, as in real time.

## 0.6.90 — 2026-11-15

- Fights move. A companion who strikes closes with a creature and works round it; one who casts keeps a few paces off and moves along the edge.
- Creatures go for your companions as well as for you, choosing again every few seconds.
- Companions have HP from their class. At 0 one is out of the fight for a while, then gets up. They are whole again once a fight is well over.

## 0.6.89 — 2026-11-15

- Hotkeys. The number keys 1 to 0 each do what you set in Inventory → Hotkeys: cast one particular spell, use up something you carry, or put on and take off something that has a slot in Quartermaster (a weapon, armour, clothing). The ones you've set are buttons in the chat window too.
- A spell costs its level in mana: 1 for a first-level spell, 2 for a second, 3 for a third. Cantrips cost none. Spells already on your sheet keep the cost written in them; edit the number, or add the spell again.
- With a weapon drawn, stepping sideways and backwards has its own animations. Before, the forward walk played while you slid.

## 0.6.88 — 2026-11-15

- You can set your own keys. With a keyboard, Settings → Controls → Keys has a button for each action: press it, then the key you want. A key another action has is swapped with it. "Reset keys" puts them back.
- The controls hint names your keys as you have them.
- The README has a Fighting section, and its credits name the SRD 5.1.

## 0.6.87 — 2026-11-15

- Your companions fight beside you in real-time combat. Each has a class from the 5e SRD, which gives them a weapon and spells: they strike what comes within reach, cast at what doesn't, and a healer mends you when you're below half your HP.
- Inventory → Sheet → Your companions sets each one's class. Until you choose, each has one of their own.
- Their rolls are told in the chat like yours. Nothing attacks them yet, and they have no HP of their own.
- Settings → Inventory → Combat → "Your companions fight beside you" turns it off.

## 0.6.86 — 2026-11-15

- Spells come from the 5e SRD and from you, and nowhere else. Inventory → Sheet lists 40 SRD spells of level 0 to 3 to add from. The five spells made up for 0.6.85 are gone from the game; any on your sheet stay as your own.
- Cantrips cost no mana. A spell costs one more than its level.
- Spells have ranges, some need no roll, and healing rolls dice.
- A spell can be cast at a person, where blows can land on people.
- Sitting or lying down slowly restores mana and HP; a sleep restores both fully (Settings → Inventory → Sheet).
- Spells look like something: a bolt with a trail, a burst where it lands, a ring round what's held, motes for mending.
- Credits name the SRD 5.1 (CC BY 4.0).

## 0.6.85 — 2026-11-15

- Casting. A spell is a line of your sheet whose description is its rule, written like an item's: "2 mana. 1d10 fire damage." or "3 mana. 2d6 cold damage. Dexterity save for half." or "Wisdom save or stunned 6 seconds." or "+8 HP."
- Z casts the spell that's ready. Each spell has a button in the chat window, and a touch screen's Combat row has a Cast button.
- A spell flies at the nearest creature ahead of you. It is a spell attack against AC, or the creature makes a saving throw for half or none. Stunned stops it; frightened sends it running. A healing spell mends you.
- Inventory → Sheet has a button that adds five spells to begin with. You can rewrite them and add your own.

## 0.6.84 — 2026-11-15

- People can be struck, if you allow it: Settings → Inventory → Combat → "Blows can land on people", off to begin with.
- A blow on someone is rolled like any other. They remember it for good and become your enemy (unless you've locked how they see you), and anyone who saw it remembers.
- At 0 HP they lie out cold for two minutes, then get up. Nobody dies. People don't strike back yet.

## 0.6.83 — 2026-11-15

- X draws your weapon or puts it away (real-time combat). On a touch screen the Combat button does it. Drawn, the view stays behind you: turning the view turns you, and you step sideways and backwards without turning away. The weapon stays in your hand.
- A dodge goes the way you are moving, sideways and back too.
- What you beat can be carried. Stand at it and the chat window has a Carry button. You walk slowly under it, and the prompt puts it down.

## 0.6.82 — 2026-11-15

- Two more ways to fight, in Settings → Inventory → Combat. A narrated moment: when a creature gets to you, or you press Attack with one in reach, the game rolls one exchange of blows at once and the AI tells it as rolled. A scene: the meeting opens a scene chat, and the creatures let you be while you play it.
- A defeat can have a cost: a quarter of your money, or your experience toward the next level. Nothing, to begin with.
- What you beat stays gone for two days (a setting), then is back where it lives. Before, everything was back whenever the world was opened.

## 0.6.81 — 2026-11-15

- The prompts for Chop wood, Mine, Fish and the rest sit at ground level, at the thing itself.
- Keys: Ctrl by itself turns running on or off (Shift still runs while held). With combat on, F swings, Q blocks and R dodges. E stays for using and gathering.
- On a touch screen a Combat button swaps Run, Sit and Jump for Attack, Block and Dodge, and back.
- Block: for about a second, an attack on you is rolled twice and the worse roll counts. Dodge: a roll of a few steps, and nothing lands on you mid-roll.
- A third choice for defeat: stay down where you fell while the chat and narration go on, with a Respawn button at the top.
- Undefeatable (Settings → Inventory → Combat) holds HP, mana and your other resources at their most.

## 0.6.80 — 2026-11-15

- What you beat can be seen to. Stand at an animal and the prompt says Harvest: hide, meat and the like go into your inventory, and the body goes. At an outlaw it says Search: you take what they carried, coins among it.
- What a creature gives can be sold. The new things have a worth at shops.
- Settings → Inventory → Combat sets how many minutes the beaten lie where they fell (0 keeps them), and has a button that clears them all.

## 0.6.79 — 2026-11-15

- Fighting has no prompt now. F swings; on a touch screen there is an Attack button by your thumb, and the chat window has one too.
- You swing wherever you face, and can keep walking or running while you do: the swing plays over the walking legs.
- Nothing is aimed at. When the blow lands, the nearest animal in front of you and in reach takes the attack roll. A swing at nothing is just a swing.
- Any animal can be struck, not only hostile ones. Peaceful ones run. People and your own animals can't be struck yet.
- One swing can follow another a little before the last has finished.
- A creature in a fight no longer draws off six paces after every attack. It chooses each time: stay on you, circle, come again at once, or back away.

## 0.6.78 — 2026-11-15

- Combat, the first part: fighting in real time. Off to begin with: Settings → Inventory → Combat.
- Near a hostile creature a prompt says Attack (press E, or tap it). Each swing is a d20 plus your Strength modifier and your weapon's bonus against the creature's AC. A 20 on the die is a critical hit.
- A weapon is any item whose description gives its damage ("Weapon: 1d8 damage, +1 to attack"). Without one you use your fists.
- A creature you strike fights back, its attacks rolled against your AC. One badly hurt may run. Beating one earns experience.
- At 0 HP you go down, then come to where you fell with 1 HP or wake at home with half (a setting).
- No AI call is made in a fight. The chat tells every roll.

## 0.6.77 — 2026-11-15

- The six costumes are gone: the Look card no longer has "Dressed as" (king, farmer, the two adventurers, witch, hooded rogue). They were blockier than everything else in the world. Anyone you had dressed in one is back in their own clothes, with their outfit, pieces and hairstyle as they were before.
- The package is about 2.5 MB smaller.

## 0.6.76 — 2026-11-15

- The wait between gathering tries is the length of the swing or cast. A press is taken as soon as the last one has played out. Before, it was a fixed 1.5 seconds, which dropped presses made after a short swing had ended and allowed one in the middle of a long one.

## 0.6.75 — 2026-11-15

- The two trackers share one AI call. With the inventory tracker and "The AI updates your sheet" both on, one call after a moment reads for both. Before, each made its own. With only one of them on, that one still makes its own call.
- With a shop's window open the inventory tracker still waits, and the sheet's tracker reads on its own.

## 0.6.74 — 2026-11-15

- Gathering has a prompt at the thing itself: stand at a tree, a boulder or the water's edge and it names what you can do (Chop wood, Mine, Fish). Press E, or tap it on a touch screen. Foraging and harvesting prompt when you stand still. The chat window's buttons are still there.
- Your character turns to the tree, the rock or the water before swinging or casting.
- A felled tree leaves a stump until it grows back.
- A mined boulder is drawn smaller until it has had its days.
- A market stall whose trade you change is dressed for the new one at once. Before, it showed after reopening the world.

## 0.6.73 — 2026-11-15

- Settings has an Inventory section of its own, in four parts: Items, Sheet, Gathering and Shops. These settings were listed under People → Inventory, a tab that could not be opened, so until now they could only be reached where they were repeated elsewhere.
- A level gained does something: your most HP rises by 4 and your Constitution modifier, your most mana by 2, and your HP is restored. The chat says so.
- Settings → World → Time and weather has a Season choice, like the weather's: the world's own, or one you pick to hold.
- Better tools gather better. A tool whose description says "+2 gathering" adds 2 to the roll. The smith's iron axe and pickaxe have it, and the general store has a jointed fishing rod that does.
- Things you add to the sheet have a description you can edit. Your ticked stats are told to scenes as well.

## 0.6.72 — 2026-11-15

- A hanging sign on a building with an overhang no longer pokes through its roof. It hangs from one of the overhang's posts, just under the eave, a little smaller. This goes for the painted signs and the boards with a name.

## 0.6.71 — 2026-11-15

- Market stalls are dressed for their trade, with models from the Fantasy Props MegaKit's Pro tier: a smith's stall with tools and weapons, a potion seller's, and a greengrocer's with a cart of vegetables. Other trades keep the plain stall.
- Shops hang a painted sign by the door for their trade: an anvil for a smith, a potion for an apothecary, a tankard for a tavern, a loaf for a greengrocer. Trades without one keep the board with their name.
- A stall takes its look when the world loads. If you change a stall's trade, it shows after you open the world again.

## 0.6.70 — 2026-11-15

- Market stalls buy and sell by day. A greengrocer joins the trades.
- Haggle, in a shop's window: a Charisma check once a day at each vendor. It can take a tenth or a fifth off for the day, change nothing, or put prices up.
- Signs follow the trade. A plain shop's sign says what it sells, and a vendor you name says its name.
- Settings → World → Vendors: name a vendor, and write what it in particular should stock. "Trades" there lets you rewrite what the AI is told each trade stocks, and make trades of your own with a name, guidance and a list of goods.
- While a shop's window is open, Quartermaster's tracker is held back, so talk of buying doesn't add things you haven't paid for.

## 0.6.69 — 2026-11-15

- Settings → World → Vendors lists every vendor in your world. Tick the trades a shop has; one shop can be several at once.
- "Empty houses" in the same place turns a house nobody lives in into a shop of the trade you pick, for a world that came without one you want.
- "The AI stocks shop shelves" (People → Inventory, and under AI and Token use): when a shop restocks, the AI writes its stock to fit your world's setting and the shop's trade. Off to begin with. It is one AI call per shop per restocking, made when you open the shop, and the built-in lists stand in if it fails.
- "The AI updates your sheet" is now under AI and Token use as well.

## 0.6.68 — 2026-11-15

- Shops. At a vendor's door or inside it, a Shop button appears in the chat window. The smithy sells tools, weapons and armour, a shop is a general store, and a tavern or inn sells food and drink. A town's plain shops are a mix of general stores, apothecaries and tailors, and a building named for a trade sells that.
- Buy with what's in your purse. Sell what you carry: a shop pays half a thing's worth for what it deals in, and a quarter for anything else.
- Shelves hold a few things of each kind and are restocked every three days with different ones. Settings → People → Inventory has the switch and the days.
- A shop that is shut for the night doesn't trade.
- Not yet: managing vendors in Settings, stock written by the AI, and market stalls.

## 0.6.67 — 2026-11-15

- The axe and pickaxe in your hand are now the models from the Fantasy Props MegaKit's Pro tier, in place of the plain shapes. The fishing rod stays a plain shape: the pack has none.
- That pack's tools and weapons are converted and in the kit (two axes, two pickaxes, two swords, a dagger, a hammer, a shovel, a hoe and two shields). Only the axe and pickaxe are used so far; the rest are for shops and fights.

## 0.6.66 — 2026-11-15

- Tools. Chopping needs an axe, mining a pickaxe and fishing a rod, carried in your inventory. Anything named for one counts. The tool shows in your hand while you use it. Settings → People → Inventory → "Gathering needs tools" turns the need off.
- Crafting. Inventory → Craft lists what you can make and what each needs. The first axe, pickaxe and rod are made from a fallen branch, flint and plant fibre, which foraging now finds in every season.
- Also: cooked fish, cord, kindling and a torch, and at higher levels a poultice, a quarterstaff, iron ingots and iron tools.
- "Make something new" saves your own recipe: say what goes in, name and describe what comes of it.
- An axe or a pickaxe says what it does as a weapon. A fishing rod doesn't.

## 0.6.65 — 2026-11-15

- Gathering is acted out. Your character swings at the tree, works at the rock, casts a line, reaches to pick, or bends to harvest, where before they stood still.
- The fishing, mining and picking motions come from the paid tier of Universal Animation Library 2.
- With "Animation" set to Built-in in Graphics, there is no gathering motion.
- No axe, pick or rod shows in the hand yet.
- The tall thick conifers added in 0.6.6 were blue. They are dark green now.

## 0.6.64 — 2026-11-15

- Gathering is only offered at its resource. "Chop wood" appears when you stand against a tree, and "Mine" at a boulder or a cave. Before, they showed anywhere in the woods or near the mountains.
- A tree gives up to four pieces of wood, one stroke at a time, and the fourth stroke brings it down. A felled tree is gone, and no longer in your way, until it grows back after a week. Settings → People → Inventory sets the days, or 0 for never.
- Each boulder is its own spot: mine one and it is worked out until the next day, while the one beside it isn't.
- On the sheet, "Most (optional)" is now "Max (optional)".

## 0.6.63 — 2026-11-15

- Gathering. Where there's something to gather, buttons appear in the chat window: Fish beside water, Chop wood and Forage in the woods, Mine at the mountains or a cave, Harvest on a farm in summer and fall. A d20 plus one of your attributes decides what you find.
- What you find goes into your Quartermaster inventory. Food says what eating it gives, and Use in Inventory → Items applies it. Foraging follows the season, and there is none in winter.
- A patch gives nothing more of that kind until the next day. Settings → People → Inventory has the switch and the number of days.
- Your purse: Inventory → Items shows how much money you carry and lets you name it. It is the item of that name.
- No gathering animations or tools yet.

## 0.6.62 — 2026-11-15

- "Add your own" on the sheet has a "Most" box. Fill it in for a line that reads like 2/40 ("Collected cars 2/40"); leave it empty for a plain number ("Fame 15").
- The sheet itself now has the two AI switches at the top: "Tell the AI your stats" and "The AI updates your sheet". They are the same settings as in Settings → People → Inventory.
- Settings → AI → Connections has "Trackers use": a separate model for the inventory and sheet trackers, if you want one. It starts as "Same as conversations". It is in People → Inventory too.
- The chat's Commands list scrolls, so the whole list can be read as it grows.

## 0.6.61 — 2026-11-15

- The AI can keep your sheet. With Settings → People → Inventory → "The AI updates your sheet" on, it reads what was narrated and changes HP, mana and your other stats to match, and awards experience. A note in the chat says what changed. Off to begin with: it costs one more AI call each time.
- Dice in the chat: /roll or /roll 2d6+1, and /check strength for a d20 plus a line of your sheet. With words after it ("/check strength to lift the gate"), what you try is narrated with the result.
- Lines of the sheet you untick move to "Not in use" at the bottom. Tick one to bring it back; one you added yourself can be deleted there.
- This version is numbered 0.6.61 so that it sorts after 0.6.6.

## 0.6.07 — 2026-11-15

- A character sheet. Inventory → Sheet has your level, experience, HP, mana, AC and six attributes, each with a box to change it and a tick for whether the AI is told. Add your own stats, skills, feats and spells, each with a few words saying what it is.
- The Inventory button now opens Wanderworld's own window in tabs: Items, Sheet and Quartermaster. Items lists what Quartermaster holds, with Equip or Take off, Use and Drop. What you do there is done in Quartermaster too, and said in the chat.
- Using an item applies what its description gives: "+10 HP" heals 10. Worn items that say "+2 AC" are counted on the sheet.
- Not yet: the AI changing your stats, and dice rolled in play.
- Versions are now written with two digits at the end (0.6.07).

## 0.6.6 — 2026-11-15

- New trees from the Stylized Nature MegaKit's Pro tier: cherry trees, birches, giant drooping pines and tall thick conifers, three shapes of each.
- Cherry trees are in blossom in spring and green the rest of the year. Birches turn orange in fall. Spring no longer tints a third of the ordinary trees pink.
- Also new: three bushes, three more rocks (two of them big), a fern, three plants, three kinds of flower, a red-capped mushroom and two wide grasses.
- In a world you already have, trees and rocks stand where they stood, but many are now a different kind.
- The package is larger for it.

## 0.6.5 — 2026-11-15

- The seasons can now turn by themselves. Settings → World → Time and weather has "Seasons change" and "A season lasts (days)", where you type any number from 1 to 999. When a season has lasted its days the next begins, and the chat says so.
- It is off to begin with, so a world whose lore fixes its season stays as it is. A world with no season set counts as summer.
- Setting the season in Journal → World starts that season from today.
- Days are the world's own: with the time held at always day or always night, no season passes.

## 0.6.4 — 2026-11-15

- More kinds of tree. The woods now have all five shapes of each tree in the nature pack: five common trees and five pines (four of each before), five red-leaved twisted trees and five dead trees (one of each before).
- The undergrowth gains a second clover, a bracket mushroom and a short wispy grass.
- In a world you already have, trees stand where they stood, but many are a different tree.

## 0.6.3 — 2026-11-15

- The Map has a button of its own on the top bar and opens in its own window. It was a tab inside the Journal.
- The top bar is in a new order: Map, Inventory, Journal, Lore, Chat, Illustrate, Menu.

## 0.6.2 — 2026-11-15

- Rocks and boulders have a density of their own (Settings → Display → Graphics → "Rocks and boulders"), apart from "Trees and plants". With one setting for both, a forest at 20× was also a field of boulders.
- It starts at Normal on every device, whatever the trees are set to.
- The chat window has a "Clear chat" button at the bottom. It empties the window, and what's cleared is no longer sent to the AI or to Illustrate. It asks twice, since it can't be undone. What people remember isn't touched.

## 0.6.1 — 2026-11-15

- Winter's roads, paths, streets and the square lie under patchy snow, with the dirt or paving showing through where it's trodden.
- Fall: each broadleaf tree and bush turns yellow, orange or red, the grass is dry and yellowed, and the flowers and clover are gone. Pines stay green.
- Spring: about a third of the broadleaf trees are in blossom, and the rest, with the grass, are a fresher green.
- The season is the world's own (Journal → World → Season). The Graphics switch is now "Trees, plants and streets wear the season" and covers all three.

## 0.6.0 — 2026-11-15

- Winter looks like winter. In a winter world (Journal → World → Season) the trees' leaves and the bushes are white with snow, bark and stones carry it on top, and the far-off trees are pale. Grass, ferns, flowers, clover and mushrooms are gone, and drifts of snow lie under the trees. Settings → Display → Graphics has the switch.
- The inventory window stays open while you play. It closed at every click in the game; now it closes with its own close button or the Inventory button. Settings → People → Inventory has the switch.
- Versions now roll over at 99: this one follows 0.5.111 as 0.6.0.

## 0.5.111 — 2026-11-15

- A place you're beside now counts with the one you're in. Standing on a river's bank in the woods, the river's lore is active with the forest's, and the AI and Illustrate are told "in Whisperwood, near the bank of the Silverrun". Before, the bank a few steps from the water was only forest.
- It applies to rivers (12 m past the edge), ponds (10 m), the mountains (20 m), a cave's mouth (8 m), roads (4 m) and places out in the country such as ruins, standing stones, a mill or an inn (8 m). The two nearest count.
- The Lore window marks their entries "beside you". Settings → World → Places has the switch, on to begin with.

## 0.5.110 — 2026-11-15

- Weather looks the same at every draw distance. Each kind now has its own visibility in metres. Before, it was a share of the draw distance, so mist was a wall at Tiny and barely there at Max.
- New kinds: fog, rain and snow each come light, medium or heavy, and there are thunderstorms with lightning and thunder. Mist stays as the thinnest. Heavy fog lets you see about 20 metres.
- With changing weather, about one clear morning in three starts in mist, and a winter world gets snow where others get rain.
- Settings → World → Time and weather has all of them, with switches for misty mornings and lightning flashes.
- Prompts and pictures are told the weather by name ("heavy fog", "a thunderstorm").

## 0.5.109 — 2026-11-15

- Settings → Debug estimates what each AI call cost, and adds the estimates up. It multiplies the call's token counts by the prices in the connection's model list, the same prices the Engine's model picker shows, with cached tokens at the cache price. It isn't the provider's bill, and a connection without prices is said so.
- The mill's wheel is turned to stand along the stream, so the water pushes its paddles round, and an axle runs from its middle into the mill's wall. It stood across the stream before, joined to nothing.

## 0.5.108 — 2026-11-15

- Settings has a Debug section. Overview adds up every AI call since the Engine started: requests, answers, failures, answers cut off, tokens sent and received, tokens read from and written to a cache, reasoning tokens, time spent waiting, pictures, and a line for each kind of call.
- Calls lists the newest 50. Each opens to its model, settings, token counts, what was sent and what came back. It works with the Engine's Debug Mode on or off.
- It says when a connection reports no token counts. Cost isn't shown: the Engine doesn't pass it on to Agents.
- Reset empties it. The log is kept in memory only and holds no key. Anything shaped like one in a provider's error is hidden.

## 0.5.107 — 2026-11-15

- The AI assistant's chat is ordered for prompt caching, as conversations are. What never changes (its instructions, the world's name and setting, who you play) is sent first, then the chat, and the world as it is now goes on your newest message. The turns sent back start from the same place for several messages running. "Order prompts for caching" (Settings → AI) turns it off.
- The saddle sits on the horse's back. It was sunk into it, with the seat hidden inside the body and the flaps inside its sides; it is now a little higher and wider, and the rider sits that much higher with it.

## 0.5.106 — 2026-11-14

- Animals no longer stand or run inside one another. Two that are too close step apart, so a pack of wolves chases you side by side and stands round you, not all in one spot.
- People walking step round each other and round anyone standing or sitting, not through them.
- Settings → Animals → Behaviour has the switch, "People and animals keep out of one another", on to begin with.
- Not covered yet: an animal can still overlap a person or you, and a ridden or tied animal doesn't move aside (others move round it).

## 0.5.105 — 2026-11-14

- The chat window is no longer empty after you open another Engine screen (a character card, a lorebook, a preset) and come back. The chat, the assistant's chat and Illustrate come back as they were.
- Each world keeps the last 500 lines of its chat, up from 30, to scroll back through. What the AI is sent hasn't changed: each prompt takes only its own last few lines.
- When the chat has no line describing the place you're in, Illustrate has it told first, so the picture matches where you are. Settings → AI → Pictures has the switch. It needs "Lines about where you are" on, and doesn't apply indoors.

## 0.5.104 — 2026-11-14

- Illustrate now leaves out only the lines that describe another place (the line told when you arrived there), so a forest and a town don't end up in one picture. What was said and done is given wherever it happened. 0.5.103 left out every line from another place, which lost a conversation as soon as you stepped from the square into the street. Lines told before this update aren't marked, so they are all still given.

## 0.5.103 — 2026-11-14

- Settings → World → Places has two sliders. "Wait between places told" is 10 to 60 seconds (45 as before). "Visits before a place is told again" is 1 to 10, and 1 tells a place on every visit. It replaces the old rule, which skipped the last five places told; the default is 5 visits.
- A place is told during a conversation too. 0.5.102 held it until the conversation was over, which was often when you were about to leave.
- Illustrate is given only the chat from the place you're in, so a picture isn't of two places at once. Settings → AI → Pictures has the switch.

## 0.5.102 — 2026-11-14

- A place you reach less than 45 seconds after the last place was told is no longer skipped for good. If you are still there when the 45 seconds are over, it is told then. Places you only run through stay untold, and a place is still told once, not again each time the wait ends.
- A place is not told while you are in a conversation; it waits until the conversation is over.

## 0.5.101 — 2026-11-14

- Settings → Display → Graphics has a frame rate limit: 30, 60, 100 or no limit (as before, the default). A lower limit leaves more of the graphics card for other programs.
- "Draw slower while a picture is painted" (on to begin with) holds the game to 30 frames a second from when Illustrate or "Picture this place" asks for a picture until it arrives or fails. It is for pictures painted on the same computer, where the game and the image model share one graphics card.

## 0.5.100 — 2026-11-14

- The picture style you choose (Settings → AI → Pictures) now shapes the picture. Its own words go into the prompt, as `{style}` in Illustrate's template or at the end when the template leaves it out, and what the style keeps out is sent with it. Before, the Engine added no style to Wanderworld's prompts, so the choice did nothing.
- The default Illustrate template says "a detailed picture" instead of "a detailed illustration", which pushed other styles toward anime. A template still saved as the old default becomes the new one; one you edited is left alone.
- "Picture this place" in the Journal uses the style too.

## 0.5.99 — 2026-11-14

- The in-game Help and the README were checked against the game and brought up to date. Help has two new sections, "The bar, the Menu and your worlds" and "Inventory (with the Quartermaster package)", and says what the AI is told about where you are, the new Illustrate rewrite and prompt caching.
- Corrected: the arrow keys look around (they don't walk), dogs come in six coats, and the inventory works in the world, not only in scenes.
- The chat window's list of commands has `/call`.

## 0.5.98 — 2026-11-14

- In a moment, each of the recent lines the AI is given says when and where it happened ("09:10, the market square", "yesterday 21:40, the pond"), so the narrator can tell a minute ago here from this morning across town. Lines from before this update have no stamp.

## 0.5.97 — 2026-11-14

- Prompts are ordered for prompt caching, for providers that charge less for a prompt they've seen before. What doesn't change is sent first (who people are, the world, the lore of the place), and what changes with every line last (the time, who's near, memories, what you have on).
- In a conversation the changing part now comes after what was said, so the cards and the conversation so far can be reused. The lines sent back start from the same place for several turns. Settings → AI → Order prompts for caching turns this off.
- In a moment the order is: the world, your narrator's card, the whole world's lore, your party's cards, the lore of the place, whoever else is near; then the time, what each is doing and what was just said.

## 0.5.96 — 2026-11-14

- "Your inventory changed" shows only when an item was added, changed or removed, not when Quartermaster's tracker only gave its reasoning.

## 0.5.95 — 2026-11-14

- The AI is told how you stand to a place, not only its name: on the bank beside the pond (not in the water), wading or swimming when you are, inside or outside a building, at the mouth of a cave, on a street, among the ruins.
- What you sit on is told as what it is: a log by the campfire, a bench, a chair, a stool. The same for people sitting near you.
- Illustrate's {place_kind} has words for more places (a pond's bank, a cave mouth, a country road) and says when you're indoors.

## 0.5.94 — 2026-11-14

- Loading another world can't save the world you're leaving over it: nothing is saved from the moment the other world is picked until it is built. The world you leave is saved, under its own name, before that.

## 0.5.93 — 2026-11-14

- Menu → Save world saves now and sends it to the Engine now, and says if the Engine didn't take it.
- Menu → Load world lists your worlds as the Engine has them now and opens the one you pick. The world you're in is saved first.
- Switching between a phone and a computer: a browser left open reads the Engine's saves again when you come back to it, and a world played somewhere else since is loaded from there instead of being carried on with (and saved over) from the old copy. Leaving the tab or locking the phone saves and sends at once.

## 0.5.92 — 2026-11-14

- Someone travelling with you knows it: no greeting as if you'd just met.
- Horses wade and swim, so a river with no bridge can be crossed. Your own animals swim after you.
- A horse's saddle and its rider move with its back as it walks, gallops and jumps.
- Call dog and Call horse in the chat window (or `/call`): yours turns up beside you. One kept from you by something for a few seconds comes by itself.
- Menu → This world: its name, id, Quartermaster sheet, map, characters and lorebooks, with Copy buttons.
- The chat says what changed in your inventory (added, put on, took off, removed).
- Plants on a cave's rock sit on it instead of floating over it.
- Illustrate's AI rewrite has a new instruction: a full prose prompt with each character's name and looks, the place, pose and camera, and no chat pasted at the end.

## 0.5.91 — 2026-11-14

- A scene started from a world uses that world's inventory (Quartermaster 0.1.37 or later): the scene's chat shows and changes the same sheet, and its narrator is told what you carry. For the AI to update it during the scene, the Quartermaster agent has to be on in that chat.
- Quartermaster's window opens with your persona's name in its title and in Wanderworld's parchment colours. The editors it opens keep the Engine's look.
- Two new switches for these in Settings → People → Inventory.

## 0.5.90 — 2026-11-14

- With the Quartermaster package (0.1.35 or later) installed, the top bar has an Inventory button: Quartermaster's sheet of what your persona wears and carries, one for each persona in each world.
- What the sheet says you're wearing is told to the AI after your persona's appearance: in conversations, moments, scene plans and Illustrate. There is no macro to place.
- After a moment, one more AI call updates the sheet from what was told (picked up, put on, given away), by Quartermaster's own rules. It can also run after each reply in a conversation, or never.
- Settings → People → Inventory turns each of the three off. Without Quartermaster nothing changes. Deleting a world deletes its sheets.

## 0.5.89 — 2026-11-14

- Resolution no longer has Auto, which changed the picture's size as frames came and went and flickered on phones. The default is 1080p (never more than the screen has); a device that was on Auto is on 1080p now.
- On a phone, tapping a text box no longer zooms the page in and leaves it there.
- The narration that fades in over the world is at the top of the screen, not over the middle of it.

## 0.5.88 — 2026-11-14

- The Look card (yours from Menu, anyone's from People) has a Gender choice: Auto, Male, Female or the custom gender. It is the same choice as the small picker beside their name.
- Someone of the custom gender gets a Figure choice there too: the male or the female figure, or either by their name as before.
- Auto resolution no longer shows an empty frame each time it changes the picture's size, which could look like a flicker on a phone.

## 0.5.87 — 2026-11-13

- Phones: Run, Sit, Jump and Use are one row along the bottom with the stick above it. Run is new: tap it and you run, by the stick or to where you tap, until you tap it again.
- Windows can be resized by finger from their corner and no longer come back shrunk. Journal, Lore and Menu have an × to close; the ☰ list opens under its button, which closes it.
- An open window or panel is on top of the stick, the buttons and the Use prompt. The Wanderworld chip is gone and the frame rate is off unless you turn it on. The controls hint has an × and says more.
- Settings → Display → On screen: Text size, and toggles for the time and for where you are. Settings → Controls: a toggle for the Run button.

## 0.5.86 — 2026-11-13

- Settings → Display → Graphics, "Trees and rocks": a new Sparse with half as many again. What was Sparse is now Normal and the default; the old Normal, 4× and 10× are 2×, 8× and 20×. A device that had chosen one keeps the same amount under its new name.
- "Detailed trees out to" goes further: Very far (300 m) and Max (450 m), never past the draw distance.
- New "Smooth edges" setting, which softens the jagged edges of a low resolution. Auto turns it on when the picture is no sharper than the page and a graphics card draws it; a change shows after a reload.

## 0.5.85 — 2026-11-13

- Resolution is chosen by name: Auto, Full (your screen's), 1440p, 1080p, 720p, 540p. The stats line shows the picture's height. A saved 75% or 50% goes back to Auto.
- The ground costs less for every pixel: layers that aren't at a spot aren't looked up there. Settings → Display → Graphics → Ground: Simple makes it cheaper again, a little plainer.
- With detailed trees off, the simple ones are drawn only within the draw distance and where the camera looks, not across the whole world.

## 0.5.84 — 2026-11-13

- Faster, most of all without a graphics card. Detailed trees, rocks and plants are drawn only where the camera looks (about a third as many at once), and people who are off screen aren't drawn.
- Settings → Display → Graphics: "Detailed trees out to" (Near, Medium, Far) sets how far trees are drawn in full; past it simple ones stand in. "Trees and rocks" has a Sparse choice, half the usual.
- The notice shown when the browser draws without the graphics card names the fastest settings.

## 0.5.83 — 2026-11-13

- Gender shares are per world. The sliders and the custom gender's name on New world are kept with that world, and Journal → World changes them later. Settings → People → Genders is what a new world starts from, and what a world made before this follows until it's given its own in Journal → World.

## 0.5.82 — 2026-11-13

- New world, step 1: the three gender sliders and the custom gender's name are there too, under your characters, so they are set before a world's first people are made. They are the same settings as Settings → People → Genders.

## 0.5.81 — 2026-11-13

- Settings → People → Genders: a slider each for male, female and a custom gender you name. They are weights for people the game or the AI makes up (townsfolk left on Auto, people the AI invents or fills in). Lore comes first: a gender from a lorebook, a card or your own choice is never changed.
- The custom gender can be chosen for anyone wherever a body is chosen (Edit people, the Look card, the assistant's proposals), under the name you gave it, which is also what the AI is told. A lorebook can set it with ww:body:custom or ww:body:nonbinary.
- People written for a world are kept whole, like other cards.

## 0.5.80 — 2026-11-13

- One more cut removed: when the assistant rewrites the card of someone made for a world, the description, personality and appearance are kept whole (1,200 and 600 characters before).

## 0.5.79 — 2026-11-13

- Nothing is cut short any more: character cards, personas, narrator cards and lore entries are sent to the AI whole. Before, a listener's card stopped at 500 characters, a persona at 900, a narrator card and a lore entry at 1,500.
- Up to 60 lore entries go with a call, where 6 or 12 did.
- Lore the assistant rewrites, lore written for a world and the cards of people made for it are kept whole too (1,500 and 1,200 characters before).
- Longer cards and more lore cost more tokens on every call they go with: Settings, Token use, Tips says so.

## 0.5.78 — 2026-11-13

- A new town round a pond: its market's stalls are set down here and there over the whole plot, turned in toward the middle, with the noticeboard and benches among them. Its green has meadows and trees, and no fenced gardens.

## 0.5.77 — 2026-11-13

- New world, on the land step: a Massive world can have at least one of every kind of place (an inn, a cottage, a cave, a hamlet, a farm, ruins, a watchtower, standing stones, a graveyard, a mill and a pond). What the other choices leave out is added on top, with hills for the cave and a river for the mill, and two places of one kind are kept well apart.
- A new town laid out round a pond has a bigger pond, its market inside by the water (with the noticeboard) and a green with something on every plot. Worlds already made keep the town they have; Regenerate this world gives them the new one.

## 0.5.76 — 2026-11-12

- New world is a walkthrough: Next and Back take you through its four steps and the last one makes the world. What to know before you start is said in the step it belongs to, so the main menu's Before you start box is gone.
- Messages no longer speak of Wanderworld's "server part". When Wanderworld isn't fully loaded they say so, and that the Engine needs a restart (once, after installing or updating it).

## 0.5.75 — 2026-11-12

- New world has a step for the AI, before the one that sets a world up with it: whether the server part is running, which connection writes conversations and moments, which plays scenes, which makes pictures, and the AI conversations and AI moments switches. They are your settings for every world, the same ones as in Settings → AI.

## 0.5.74 — 2026-11-12

- New world is three steps with a tab each: you and your people, the land, lore and the AI. Each says what it is for, and the long explanations are cut down.
- Journal → World is in tabs: This world, Setting, Animals, Lore.
- Shorter explanations in the Journal (Edit people, picture look, ages, animals, lore linking, keywords).
- In Settings, a tab that says what it is for no longer shows the section's line above it as well.

## 0.5.73 — 2026-11-12

- The AI assistant can look things up before it answers, so a request in your own words no longer depends on the right keywords: a lore entry by title or by words (this world's own lore and the lorebooks chosen for it), everything about a person, what someone remembers, or a part of the world that was left out. Up to three look-ups an answer, each one more AI call.
- It is sent the titles of your lore with every request, so it knows what there is to look up.
- This takes the place of asking again with everything when it said it couldn't see something. The line under each answer now says what it looked up.

## 0.5.72 — 2026-11-12

- The AI assistant now sees where people really live and work. Before, it was shown only homes and work set by hand, so it could say someone had no home (and refuse them an errand) while the place list named their house.
- It is sent the lore from your own lorebooks that is tied to the world, its places and its people, marked read-only. Before, only lore written for this world went.
- A ready-made request typed in your own words sends what its button would.
- If it answers that it can't see something that was only left out, it is asked once more with everything.

## 0.5.71 — 2026-11-12

- Settings are laid out again. Sections: Display, Controls, World, People, Animals, AI, Token use. Bigger ones have tabs (People: Around you, Relationships, Memory; AI: Writing, Scenes, Pictures, Connections). Sound, name tags, market days and Regenerate this world moved to where they belong.
- Every section and tab starts with a line on what it is for, and every description is rewritten short: what On and Off do, an example where there are numbers. A setting that depends on another sits under it and goes faint while that one is off.
- Some settings are renamed in plain words, such as "Count personal limits against the total".
- Edit people is in tabs: About, Day, You, Others, Memory. A person's memory limits come before their memories.
- The main menu opens with Before you start, which can be hidden and reopened.

## 0.5.70 — 2026-11-12

- Saved worlds are the Engine's alone now. The browser fallback and the move from the browser are gone, with the older conversions (the single world from before saves, the one narrator card). If the server part doesn't answer, the menu says to restart the Engine, and nothing is written.
- All keeps every memory, with no ceiling anywhere.
- A setting's description that states a number now follows its slider: "People remember what they saw and heard" says how many everyday and lasting memories are kept as you have them set, and the two "sent to the AI" sliders say what one, two and three people get at the current setting.

## 0.5.69 — 2026-11-11

- The game's and the AI's settings are kept by the Engine now, the same in every browser: the living world, animals, memories, connections, narrators, what calls the AI. Graphics, controls, sound and what's shown on screen stay each device's own. The first browser to open this version gives the Engine its settings.
- Moving worlds from a browser to the Engine is checked: each is read back from the Engine before the browser lets go of it, a copy stays in the browser for now, and a notice says how many moved.

## 0.5.68 — 2026-11-11

- Worlds are saved by the Engine now, not in the browser: the same from any browser or device, and as big as they grow. Worlds saved in a browser move over the first time this version opens there. With no server part, they stay in the browser as before.
- All now keeps and sends every memory, with no ceiling (a thousand of each while a world is still in a browser).
- Settings → Token use: every setting that changes how many tokens are spent, in one place. Each is the same setting as in AI and Living world; a change in one shows in the other.
- Sum up old memories has a button in Settings → Living world, in Token use, and in each person's window in Edit people.

## 0.5.67 — 2026-11-11

- A share of the memories sent that someone can't fill goes to the others present (20 between three, one with 3: 3, 9 and 9).
- The memory sliders now run to 100 and then All, kept and sent, in Settings and for each person in Journal → Edit people. All keeps everything until you delete it (1000 of each for one person at most) and sends everything kept (the newest 120 of each). The settings say what that costs in tokens.
- The AI assistant has five memory requests under More things to ask: check against the lore, clear out what doesn't matter, find repeats, sum up old ones, suggest pins. Each asks whose memories to send (a tick each, or everyone's). Its rewordings, deletions, pins and new memories are proposed first and can be undone.
- Edit people shows older memories on asking.

## 0.5.66 — 2026-11-11

- How many memories the AI is sent is now set apart from how many are kept: Settings → Everyday memories sent to the AI (0 to 40, 12 to start) and Lasting memories sent to the AI (0 to 30, 8 to start). The number is shared between whoever the AI is speaking for, rounded up: 20 between three people is 7 each.
- Anyone can have numbers of their own in Journal → Edit people. A new switch says whether those come out of the shared count (5, 5 and 10) or leave the others' share alone (7, 7 and 10; off to start).
- The settings say what this costs in tokens and how to keep it down: a low shared number, and a higher one for the people who matter.

## 0.5.65 — 2026-11-11

- The written manner for each relationship (0.5.62) is taken out: it could contradict a character's card or lore. The AI is still told what each person is to you (brother, employer, good friend, bitter rival) and what people in earshot are to each other; how they speak is left to their card and lore.

## 0.5.64 — 2026-11-11

- How much people remember is yours to set: Settings → Everyday memories each (4 to 40) and Lasting memories each (0 to 30), and numbers of their own for anyone in Journal → Edit people.
- A memory can be reworded when it came out wrong, or deleted with ✕ (Journal → Edit people).
- Pinning locks a memory: nothing ever pushes it out, and only its age moves on. Thirty a person; one you write yourself is pinned from the start. Pinned ones don't count against the lasting number.
- Memories show how long ago they were.

## 0.5.63 — 2026-11-11

- Lasting memories. Each person keeps up to eight beside their everyday ones, and small talk never pushes them out: a scene you played together (its recap), a night at your campfire, joining or leaving your party, moving house, an errand done, meeting you, falling out or growing closer.
- The AI is told the newest four with how long ago they were.
- Journal → Edit people: tick any memory to keep it for good, or write one yourself.
- Conversations are told memories with their age too.

## 0.5.62 — 2026-11-11

- Relationships set the tone. Beside each person's name the AI is told what they are to you and what that means for how they speak: a manner written for every kind and strength (a rival needles but stays civil; a bitter rival is cold and cutting, without violence) and for a role (brother, employer, apprentice).
- People in earshot are told what they are to each other, so two brothers speak as brothers.
- A manner you set by hand (rude, afraid…) comes first; the role still sets the register.

## 0.5.61 — 2026-11-11

- A call for each person who answers, off by default (Settings → AI): one call tells the moment and picks who answers, with nobody's private knowledge in it; then each person who answers gets a call of their own holding only what they know.
- Later speakers hear what earlier ones said in the same moment.
- Up to four calls a moment instead of one, so it's slower and costs more. Off, nothing changes: one call, with each person's knowledge kept apart inside it.

## 0.5.60 — 2026-11-11

- Gossip, off by default (Settings → People pass on what they know): people who spend time together now and then tell each other something they saw or heard of you in the last few days.
- It arrives as hearsay ("was told by Corvin"), only a few such things are kept, and it isn't passed further.
- What you whisper is never passed on.
- By rules alone: no AI call.

## 0.5.59 — 2026-11-11

- What each person knows is their own. The AI is given every listener a block of their own: their memories with when and how they came by them (saw, heard), the chat they alone heard, and lore about themselves. What everyone present heard stays one conversation in order.
- Lore about a person goes only to that person; lore about you, only to those who know you.
- People in sight remember what you do (getting on a horse, going into a house), not only what you say: Settings → People notice what you do.
- Memories are kept with or without the AI.

## 0.5.58 — 2026-11-11

- Your persona's and the narrator's cards are no longer cut off mid-word in what the AI is sent: more of each goes (900 and 1500 characters), ending at a sentence, and `{{user}}` and `{{char}}` in them become the names.
- Two narrator cards (Settings → AI): one for the world as you walk it, one for scenes. Your earlier choice is carried over.
- People are told only what they were in earshot of: someone new doesn't know what you said to others elsewhere. With nobody near, the narrator gets only its own last lines.

## 0.5.57 — 2026-11-11

- More to find out in the country: a gallows, a pillory and sometimes a cage beside a watchtower; crystals among the standing stones; a signpost off the corner of an inn or a cottage.
- They're CC0 models by iPoly3D (Medieval Torture Devices, Signs pack, Crystal Pack), credited in Help, the README and `kit/CREDITS.md`.
- Nothing already in a world moves: they're placed from numbers of their own.

## 0.5.56 — 2026-11-11

- Journal → Home says that furnishing needs Settings → Walk into buildings switched on, when it's off.
- The README's known limits and how-it-works are brought up to date with 0.5.45 to 0.5.55.

## 0.5.55 — 2026-11-11

Fixes from reading back through the last ten versions.

- A tool no longer stays in hand after the work is over (someone who'd been watering could lie down still holding the can).
- Furniture isn't put down on top of what's already standing there.
- Journal → Home lists the empty houses nearest you also when you're indoors, and shows furnishing as soon as you step inside.
- A witch's or wizard's hat is made once and shared, so none is left behind when they go.

## 0.5.54 — 2026-11-11

- Market day once a week, and an evening festival once in four: for those hours a good share of the town gathers in the market square, and a line tells you.
- People in your party, anyone you've asked round, and anyone whose day you set by hand for those hours keep to that instead.
- Settings → Living world has the switch. Rules only, with no AI call.

## 0.5.53 — 2026-11-11

- Furnish your home: inside it, Journal → Home puts a piece down a step in front of you, and takes away any piece you added.
- Eighteen kinds of piece: chairs and stools (which can be sat on), tables, a bench, a bookcase, a cabinet, a chest, barrels and more.
- A piece is kept inside the walls and clear of the way in. Up to 40 a home, kept with the world.

## 0.5.52 — 2026-11-11

- Journal → Home: where you live and who with.
- Move into any house that stands empty, and choose which housemates come along; the rest stay where they are.
- Ask someone to move in, or a housemate to leave.
- Have someone round: they head for your home and stay about three hours.
- People who know you and don't dislike you say yes. Rules only, with no AI call.

## 0.5.51 — 2026-11-11

- Costumes: the Look card has "Dressed as", which swaps the built-in person's clothes for a whole ready-made character: king, farmer, adventurer (man or woman), witch or hooded rogue.
- A costume keeps the person's own skin, hair colour and height, and moves with the same animations. "Their own clothes" puts them back.

## 0.5.50 — 2026-11-11

- Hostile people out in the country: bandits, hooded with a sword; witches and wizards, in a pointed hat with a staff. They act as the Hostile animals setting says, and are told as people, not beasts.
- They're counted with the monsters, each kind has a switch in Settings → Animals, and lore can place them (`ww:monster:bandit:pack3`; brigand, robber, hag, mage and the like are read too).
- They're nobody's character: no AI is used for them.

## 0.5.49 — 2026-11-11

- Two more monsters: the giant frog, which hops, and the dragon, which is rare, alone and high overhead.
- Lore can ask for them (`ww:monster:frog`, `ww:monster:dragon`; toad, wyvern and drake are read too), and Settings → Animals has a switch for each.

## 0.5.48 — 2026-11-11

- Two more monsters: the imp and the puglin (a pig-goblin). They walk on two legs, moved by the people's own animations.
- Lore can ask for them by name (`ww:monster:imp`, `ww:monster:puglin`); goblin and orc are read as a puglin, demon and devil as an imp.
- Settings → Animals has a switch for each.

## 0.5.47 — 2026-11-11

- Tools in hand at work: on the farm a sickle while cutting, a seed basket while sowing and a watering can while watering; a trowel for whoever kneels in the garden.

## 0.5.46 — 2026-11-11

- A saddle on any horse that's someone's own: yours, or a character's. Farm and tavern horses go bare.
- The saddle is Saddle by Poly by Google (CC-BY 3.0), modified: converted, resized and its texture shrunk. Credited in Help, the README and `kit/CREDITS.md`.

## 0.5.45 — 2026-11-11

- People remember, each their own: what you said to them or in their hearing, and who they spent time with. Kept by rules, with no AI call.
- The AI is given the memories of whoever it's speaking for and nobody else's, so it can't know what someone else was told. Different people remember different things.
- Someone you said something to may come over within a few days to bring it up.
- Journal → Edit people shows what someone remembers and can clear it; Settings → Living world has the switch.

## 0.5.44 — 2026-11-11

- Fixed: in a conversation the AI could be told it was "Someone", with none of the character's card, when the Engine handed the card over as text. The card is now read in whatever shape it comes, and the character's own name is always given.
- Strangers: when you and a character don't know each other by name, the AI is told so. They are still themselves, and act as someone who hasn't met you.
- People nearby that you don't know are marked as strangers to you in what the AI is told.

## 0.5.43 — 2026-11-11

- Farms have a proper barn, and a windmill beside it, from Quaternius's Farm Buildings (CC0). The plain barn still shows while props load and with detailed props off.

## 0.5.42 — 2026-11-11

- Settings → Animals is laid out in groups: how many, lore and owned animals, how hostile ones behave, and which kinds there are. Each group says what it's for and what wins over what, and the kinds are small switches side by side under Farm and town, Wild, and Monsters.

## 0.5.41 — 2026-11-11

- Monsters: slimes, skeletons, giant spiders, giant rats, snakes, bats and giant wasps, out in the country, alone or in twos and threes. Skeletons and bats are about only at night.
- The Monsters slider (Settings → Animals) now does something, each kind has its switch, and they act as "Hostile animals" says: keep away, square up, or come for you.
- A lorebook can place them: `ww:monster:slime:large:pack3` on a place's entry.
- Models and animations from Quaternius's Monster Pack Animated and Easy Animated Enemy Pack (CC0).

## 0.5.40 — 2026-11-11

- Relationships change over time, slowly, by rules alone: people who spend time together grow a little closer (a step for an evening, a tier in a few weeks), two short-tempered people sometimes have words, and friends who never meet drift apart. Nothing happens while Wanderworld is closed.
- A Lock on each relationship, and an Attraction level with a lock of its own, in Journal → Edit people.
- Journal → Relationships ends with Lately, the world's record of what's happened; coming back somewhere after a few hours away says what you missed.
- Settings → Living world: a switch for each of these. None calls the AI.

## 0.5.39 — 2026-11-11

- Hostile animals (Settings → Animals): a wolf keeps its distance, squares up to you about six paces off, or comes for you and sends you back a step, where confrontations are allowed. Nothing is hurt yet.
- Lorebook keywords: `ww:tame` and `ww:hostile` on a creature's entry say what its kind is like in this world; `ww:active:night` or `day` when it's about; `ww:animals:none` on a place keeps the world's own animals out of it.
- "Most in the settlement" caps the stray dogs and horses inside the town; the rest are put just outside.
- Journal → World: one world's own numbers of animals.
- Dogs are bigger at the top: massive is now as tall as a horse, and the sizes between are spaced evenly again. Huge and massive are ridden.

## 0.5.38 — 2026-11-11

- Settings → Animals: a slider for how many of each sort a world has of its own (stray dogs, farm animals, peaceful wild animals, hostile ones, monsters), 0 for none. Animals a lorebook asks for and anyone's own are still there at 0, unless that's turned off.
- A switch for each kind: off, there are none of it anywhere, lore or not.
- Wolves come alone and in packs of two to five that keep together; a pack of three counts as three.
- A dog has five sizes, evenly spaced from small to massive (the size of a small horse), and is owned or not: the size decides its body. A huge or a massive dog can be ridden.
- Both dogs come in the same six coats.

## 0.5.37 — 2026-11-11

- Animals have a size. A dog's or a horse's is in the Look card (Small, Usual, Large, Huge), and a big horse's back is higher to sit on.
- Lorebook keyword `ww:pet:horse:large:brown:Shadowmere` on a character's entry (or `ww:you`) gives them that animal: the size, colour, name and breed in any order. The same for `ww:pet:dog:…`.
- Lorebook keyword `ww:monster:wolf:large:pack5` on a place's entry puts that pack there; `ww:monster:wolf` alone puts wolves there, however many. A creature's own entry with `ww:found in:…` does the same.
- Doubled colons read the same as single: `ww::pet::horse`.
- Without these keywords a world's animals are as before.

## 0.5.36 — 2026-11-11

- Getting down from a horse or a donkey is a movement of its own, like getting on: a leg back over, a lean, and down to the ground beside it. Before, the rider dropped to the ground and slid sideways.
- Characters can have a horse of their own: from their lore ("his grey mare", "rides a horse") or chosen in their Look card. It follows them and waits outside, the Party tab lists it, and it isn't offered to you to ride.

## 0.5.35 — 2026-11-11

- The asset files are regrouped by setting: what any world has (nature, people's bodies, the painted art), the medieval setting's buildings, props and outfits, and the creatures. Each set's models are one file now, so the package has 93 asset files where it had 228, with room for more settings and creatures. Nothing looks different in the game.

## 0.5.34 — 2026-11-11

- A campsite's tents, logs and fire stones sit on the ground as it lies. On a slope they were all set at the fire's height, so a tent uphill sank in and one downhill hung in the air.

## 0.5.33 — 2026-11-11

- Campsites are laid out unevenly, each its own way: tents stand a little further from the fire, at different distances and anywhere round it, and the logs sit wherever there's room between them, some turned a little. No log blocks a tent's mouth.

## 0.5.32 — 2026-11-11

- A campsite has one, two or three tents round its one fire. Each has a bedroll to rest on, and you can sleep in any of them.
- Three tents come with three logs to sit on; one or two tents with one or two logs.

## 0.5.31 — 2026-11-11

- Campsites keep at least 70 m apart. In a world where two sat side by side, the second has moved.
- Nothing wild grows in a campsite's clearing, or in or right against anything built or set down: no tree through a tent, no bush on the fire, no rock in a cottage wall or a ruin's stones. Every other tree and rock stays where it was.

## 0.5.30 — 2026-11-11

- Fixed: in a world with a smithy, every prop stayed a plain shape (boxes for wagons and crates, white picket fences) even with Detailed furniture and props on. The smithy's anvil, workbench and weapon stand weren't being loaded, which held all the others back.
- Name your dog and your horse in the Look card. The name is used in the Party tab, the Ride prompt, the chat's Send home button and what's narrated.
- Skin tones: twelve, from Pale to Ebony, each coming out as its own colour. Brown and the darker tones no longer look grey or washed out. People without a chosen tone get one from the wider list, so some will change.

## 0.5.29 — 2026-11-11

- The chat box's hint shows the action command as "/a(ction)", the rest of the word dimmer: /a and /action both work.
- The Journal's Party tab lists your dog and horse, with Send home and Call along, and the dog of anyone travelling with you.
- The chat window has Send dog home and Send horse home while they're with you. Each asks "Sure?" before it does it.

## 0.5.28 — 2026-11-11

- Avatar in the Look card: when a persona's or a character's card has a 3D model, choose between the card's own model (the default), another kind the card has (VRM, GLB / FBX, MMD), and the built-in person dressed by the rest of the card.

## 0.5.27 — 2026-11-11

- A dog and a horse of your own: the Look card has Dog and Horse, with the kind, the coat, and whether each is with you or at home. With you, it follows; at home it keeps by your door, or the tavern's if you have no home.
- Someone in town whose lore mentions their dog has one at their heel. Their Look card can change it or take it away.
- More wildlife: wolves in packs of three to five, more deer, more foxes.
- With detailed props off, a wagon is drawn as a wagon, not a plain box.

## 0.5.26 — 2026-11-11

- Horses come in seven coats (bay, white, black, grey, chestnut, palomino, brown) and each kind of dog in four. Which one an animal has comes from the world's seed, so a world with several horses has a mix. The Ride prompt names the coat.
- The animals' files are grouped: one for the farm's and the town's, one for the country's. The package has ten fewer files, with room for monsters as a group of their own.

## 0.5.25 — 2026-11-11

- Getting on a horse or a donkey is a movement of its own: a step to its side, up beside it, a leg over and down onto its back. Before, the rider pointed at it and floated above it standing.
- A jump carries the animal forward and over fences and benches. Houses, wagons, trees and rocks still stop it.

## 0.5.24 — 2026-11-11

- A ridden horse or donkey jumps: Space, or the Jump button on a touch screen and in the chat window. It leaps with the pack's own galloping jump and carries on the way it was going. A jump doesn't clear fences or walls yet.

## 0.5.23 — 2026-11-11

- Riding: the rider sits on top of the horse's or donkey's back. They sat too low before, with the hips inside the animal.

## 0.5.22 — 2026-11-11

- Riding pose: the hands are lower, angled down toward the mane, and the knees sit wider round the horse with the ankles kept in.

## 0.5.21 — 2026-11-11

- Animals: cattle, a donkey and a horse at farms, a dog or two about the market, a horse by each tavern and inn, and deer, stags, foxes and wolves out in the country. They wander, graze and look about; the wild ones run when you come close.
- Ride a horse or a donkey, sitting astride: walk up and use it. The same stick and keys move it, Shift gallops, and E, Esc or the Get down button gets you off. It stays where you leave it.
- Models and animations from Quaternius's Ultimate Animated Animals (CC0).

## 0.5.20 — 2026-11-11

- Look card: any piece (top, sleeves, legs, boots) can be set to None, which shows the body there: bare arms, a bare chest, bare feet. The body wears dark underclothes, so leaving everything off is still decent.

## 0.5.19 — 2026-11-11

- Look card: every piece (top, sleeves, legs, boots, hood, pauldrons) can have a colour of its own, and it comes out as the colour you pick instead of darkening the cloth. Skin can be any colour too.
- Its own colour picker, with "Use this colour", "No colour" and "Cancel" buttons, in place of the browser's.
- The button that forgets the choices is called Reset.
- Fixed: cropped hair cut through a woman's head. There is one Cropped style now, cut for each body.
- The two darkest townsfolk colours are lighter, and the colours are named for what they look like (Cream, Olive, Blue, Rose, Green, Plum, Grey).

## 0.5.18 — 2026-11-11

- More in the Look card: each piece of an outfit (top, sleeves, legs, boots) can come from either outfit, the ranger's hood and pauldrons go on or off (on anyone), a colour of your own can be laid over the clothes, and hair can be any colour you pick.
- Fixed: choosing a colour could switch the outfit back to townsfolk. Each outfit now keeps its own colour, and only the ones being worn are offered.
- Fixed: the ranger's extra colours were so dark they looked black. They're lighter, and there are two more (rust and moss).
- Changing your own look no longer flashes the plain stand-in figure while the new one loads.

## 0.5.17 — 2026-11-11

- A Look card for anyone without a 3D model, your persona included: the Look button beside the body choice (People, and Play as) sets outfit, colour, hair, hair colour, skin, beard and height. Changes show at once and are kept with the world.
- A second outfit, the ranger (hood and pauldrons) in five colours; about one in four townsfolk now wears it unless you choose otherwise. More hair colours, and a bare head.

## 0.5.16 — 2026-11-11

- Campfires burn: a flickering flame, a light that comes up as it gets dark, and smoke.
- A campsite's logs are seats, turned to face the fire and clear of the tent.
- Sleep in a campsite's tent: choose how long (an hour to eight, or until morning or evening), the screen dims, and the clock jumps on. Everyone not close by is where that hour has them: at home, at work, or out.
- Townsfolk nap in the tent too.

## 0.5.15 — 2026-11-11

- The smith holds a hammer at the anvil, and anyone drinking holds a mug.
- Campsites outside the settlement: a fire in a ring of stones, logs, and a tent with a bedroll.
- Friends make an outing of it after a chat: two to four of them go for a drink at the tavern (most often in the evening), sit round a campfire, or go back to one of their houses.
- Friends out together are heard as one: when a moment picks one of them, the rest of the group in earshot is included in the same call.

## 0.5.14 — 2026-11-11

- The chat window keeps its Jump and Sit buttons whatever the touch buttons are set to, with its own toggle: Settings → Moving → "Jump and Sit/lie down buttons in the chat window". The Jump button and the Sit and lie down button toggles now only hide the ones by the thumb on touch screens.
- The README, Help and plan are up to date with the last four versions.

## 0.5.13 — 2026-11-11

- Fixed: upstairs walls with round windows had a band under the window that stepped in, where the stone course had been taken off. It's filled flush with plaster now.
- Settings → Moving has a toggle each for the Jump button and the Sit and lie down button, in place of one for both. Each hides its button in the chat window and by the thumb on touch screens; Space still jumps, and C still sits unless that is turned off too.

## 0.5.12 — 2026-11-11

- Fixed: patches of grey stone under some windows, out of place on a plastered wall. A plaster ground floor now stands on a stone course all the way round, and upstairs walls have none.
- The chat window has Jump and Sit buttons (Sit becomes Lie down, then Get up), so they work with a click or a tap as well as Space and C.
- Settings → Moving: "C sits and lies down" turns the key off, and "Jump and Sit buttons (touch screens)" hides the thumb buttons; the chat window's stay.
- Using a thing shows: you pick something up or take a drink, and choosing to sit by your campfire sits you down on the ground. In a home (with Walk into buildings on) the bed is somewhere to lie down.

## 0.5.11 — 2026-11-11

- Buildings no longer all look alike: roofs in terracotta, dark tile, brown, slate or moss, plaster in six colours, gables to the street or along it, round or square windows, dormers, lean-to porches, more ivy or less.
- A smithy's forge is open to the street, framed by arches, with hearth, anvil and workbench. Most taverns have a porch with benches.
- People work and rest where you can see them: the smith at the anvil, sellers and buyers at market stalls, farmhands in the fields, others tending gardens, sitting by a pond or lying in the grass.
- You can jump (Space), sit on the ground and lie down (C; touch: Jump and Sit buttons), and you reach out to what you use.
- New animations from Universal Animation Library 1 and 2 (CC0). The download is about 0.35 MB larger.
- Fixed: sitting down and standing up ended on a flick back to their first pose.

## 0.5.10 — 2026-11-11

- The assistant has ready-made requests: a few buttons always in view and a list of more, each saying what it does (fill in the gaps, check for problems, noticeboard notes, lore for a place or faction, add people to this region, suggest a scene, turn a scene into changes, and more).
- It can draft ww: keywords for lorebook entries you pick; only those entries are sent.
- New for it: faction lore, taking notes down, dropping an errand, starting a scene, people who live in another region.
- In a proposal: dropdowns for home, work, body, voice and stance, a strength slider, and "Write it again". Its chat is kept with the world, and every confirmed set keeps its Undo.
- Only the parts of the world a message needs are sent, and it says which. Moments send the list of places only when a plan could come of it.
- With the Engine's Debug Mode on, every model and picture request and its answer is written to the Engine's console.

## 0.5.9 — 2026-11-11

- In the assistant's proposal, a relationship's kind is a dropdown (friend, partner, family, rival… or nothing, to end it), and its roles (husband, mentor…) can be rewritten, before you confirm.

## 0.5.8 — 2026-11-11

- The assistant's proposal can be edited before you confirm. Each change has a tick, so you can leave some out and keep the rest, and the text it wrote (lore, a new person's name and card, a place's name, the world's setting and look, a note, an errand) is in boxes you can rewrite. What you confirm is what you see.

## 0.5.7 — 2026-11-11

- The assistant's Undo now takes back only what the assistant changed. Anything you changed yourself after its Confirm (in the Journal, or through play) stays, and if you've since changed the very same thing, yours is kept. Something the assistant added, such as a person or a lore entry, still goes.

## 0.5.6 — 2026-11-11

- A review pass. Fixed: ending a group of places through the assistant left its lore ties behind; a conversation stayed open with someone the assistant had just removed (or an Undo took away); a street broken by open ground was named across the gap.
- The assistant has more room to answer, so a long list of changes isn't cut short.
- Help has a page on the AI assistant, and on layouts, ages and the first map. The README and the plan are up to date.

## 0.5.5 — 2026-11-11

- The AI assistant can do more, always as a proposal you confirm: add or remove people this world invented, set someone's day, body, voice, temperament, stance and who knows whom, rename places and set when they're closed, make groups of places and factions of people, change the world's setting, picture look and ages, pin a note to the noticeboard and give you an errand.
- Undo: after a Confirm, "Undo these changes" puts the world back as it was.
- It can say why a lore entry is or isn't active where you stand: it's sent what's active there and what every entry is tied to.

## 0.5.4 — 2026-11-10

- New layouts in New world: scattered houses with no streets (the tavern, temple and shops face the market, dirt ways lead in), round a pond (houses along the edge, the pond in the middle), and four quarters with a green between them.
- The AI assistant now proposes: you read each change (rewritten lore with what it says now) and press Confirm or Cancel. Nothing changes before that.
- It rewrites lore whole and keeps its detail: "make Jake a sorcerer" works that into what's there.
- Ages: set them for a world you have in Journal → World. Any age from 1, and they're only the usual range: your lore, setting and cards win (an elf can be a thousand).

## 0.5.3 — 2026-11-10

- New: Settings → AI assistant. Talk with the AI about the world you're in, or have it change the world: who's what to whom ("make Jake and Sarah a married couple who live together"), where people live and work, this world's own lore about a person, a place or the whole world ("rewrite Jason's lore to make him a sorcerer who prays at the shrine"), and the cards of people the world invented.
- Every change is listed after the answer, with what was left out and why. An answer whose changes can't be read changes nothing and says so.
- It only changes this world: never your character cards, personas or lorebooks in the Engine, nor the settings.

## 0.5.2 — 2026-11-10

- New world: "Ages of the people the AI makes", from 21 with no upper limit unless you change it (empty a box for no limit that way). It holds for everyone the AI invents or fills in, family from your cards included: someone outside the range isn't made. Ages your own lore or cards give are left alone. Kept with the world.

## 0.5.1 — 2026-11-10

- Illustrate: with the AI rewrite on, the last lines of the chat go with the prompt, so the picture shows what you're doing now (kneeling by the pond), not just "standing". New {recent_chat} placeholder.
- The Illustrate window is all picture; the gallery, prompt and settings are a scroll down.
- A crossroads, one-street or ring settlement no longer has bare fields inside it: a pond where there's room, houses off the streets, gardens, meadows and trees. Worlds you have get them too.
- Street names are only where a street is laid, not out across open ground.
- A pond's place reaches its shore and bench.
- Fixed: a noticeboard errand to someone at home (or in a room with you) never finished; it does now at their door or beside them indoors. Knocking where nobody is in no longer has someone answer.
- {persona_appearance} and {people_appearance} use the whole Appearance block.

## 0.5.0 — 2026-11-09

- New world: the first map is marked as a first idea. Lorebooks and the AI's setup add the places the lore needs, so the map you get can differ.
- The review before a world is built shows the map it will get, and "Reroll the map" gives another without asking the AI again: the people, places and lore stay, and every place they need is on the new map.
- When the AI invents people, it reads your persona's and your chosen characters' cards first. Family and close ones the cards speak of (a father, a brother, a wife, an old friend) who aren't among your characters are made before anyone is invented, your persona's own family first, with how they're related set.

## 0.4.101 — 2026-11-09

- Fixed: a prompt like "[E] Talk to Brenna" (or a caption) could stay on screen over the main menu. Going to the menu clears them.
- The usual {world_look} is just "medieval fantasy" now: an image model that doesn't reason could read "nothing modern" as "modern".

## 0.4.100 — 2026-11-09

- Illustrate: a sentence of the template whose placeholders all come out empty is left out of the prompt, so no more "With them:." when nobody's there.
- Journal → World → "How this world looks in pictures": the words {world_look} puts in every picture's prompt are yours to set per world. The usual ones are now about the era, not one place ("medieval fantasy, pre-industrial, nothing modern"), so the woods don't get houses painted into them.
- The chat is kept with the world: its last 30 lines are there again when you come back.

## 0.4.99 — 2026-11-09

- Illustrate: the picture takes the window now. The gallery, template, size and the rest fold away under it.
- Fixed: appearances were cut off mid-word in the prompt. Your persona's is sent whole (up to 1500 characters), other people's up to 600, ending on a whole word.
- New {world_look} in the template says what Wanderworld's world looks like (a medieval fantasy village), so pictures stop coming out modern. {setting} is still only what you wrote in the world's Setting box. An unchanged template picks it up by itself; add {world_look} to one you've edited.
- Every placeholder is explained, one to a row, in a list that scrolls; click one to put it in the template.
- "Improve the prompt with AI" can use a connection of its own, apart from the one conversations use, and has a tag-style instruction to start from.

## 0.4.98 — 2026-11-09

- Illustrate: choose the picture's size, from a few usual ones (landscape, wide, square, portrait) or your own width and height.
- Illustrate: "Improve the prompt with AI" has your model rewrite the template's prompt into a fuller one before it's painted (one more call, on the conversations connection). You can edit what the model is told, and tick "show me first" to read, change or drop the rewritten prompt before anything is painted.
- Townsfolk's chatter only shows over their heads when they're near you and in sight, not across town or through walls, and no more than three bubbles are up at once.

## 0.4.97 — 2026-11-09

- Fixed: Settings opened from the main menu didn't load your connections, so a connection you had chosen showed as "(not found)". They load there now, as they do in a world.

## 0.4.96 — 2026-11-09

- Credits: the thanks to Marinara and the Marinara Engine developers says more of how Wanderworld came to be, and the art line is shorter.

## 0.4.95 — 2026-11-09

- The brown buttons are wooden boards now (the kit's wood grain, still easy to read), and Credits and Thanks is a slab of stone.
- Credits: the art is credited as made with ComfyUI, and your 3D avatars to the 3D Avatars package, made by Marinara.

## 0.4.94 — 2026-11-09

- Prompts read "[E] Look over the stall" and can be clicked or tapped, not only used with E. On a touch screen they're bigger and drop the "[E]".
- The main menu has Help, and Credits and thanks. Settings opened from there shows one section at a time like in a world, and has a × to close it.
- Credits: Menu → Settings → Credits, and the main menu. Thanks to Marinara and the Marinara Engine developers, and to Quaternius, with the packs and the models and animations used from each.

## 0.4.93 — 2026-11-09

- Lorebook keywords are written ww:<what>:<value> now: ww:lives in:home3, ww:body:woman, ww:temperament:aggressive, ww:acts:rude, ww:enemy of:you, ww:owned by:Mira. "ww" marks it, <what> says what it's for, <value> is what's given. Spaces and capitals don't matter, and "you", "me" and "player" all mean you. A key with no <what> (ww:tavern1, ww:Mira) names what the entry is about. The older one-word forms no longer do anything; Journal → World → Check ww: keywords lists them and says how each is written now.
- Menu → Settings → Help: instructions for everything, a section at a time, with every keyword and a prompt to copy for Professor Mari (or any assistant) to add or fix a lorebook's keys.

## 0.4.92 — 2026-11-09

- Knowing goes both ways: someone who doesn't know your name won't use it. They learn it when you say it (or "I'm …"), you learn theirs when they say it. The small "i" beside a conversation's title explains both and has a switch for each.
- What you can say in a conversation depends on who it is: introductions for strangers, different things for friends, family, someone close and someone cold, and not the same handful for everyone.
- When someone comes at you or attacks, a card says so, explains there's no fighting yet, and offers talking, a moment, a scene, or turning aggressive approaches off.
- Speech bubbles say who's speaking in place of the name tag ("Stranger: Hi there!") and stack instead of overlapping. The wheel zooms a conversation's view in and out.
- New keywords: ww: rude, ww: confronts, ww: attacks, ww: afraid, ww: avoids, ww: known, ww: knows you.

## 0.4.91 — 2026-11-09

- Knowing people: someone you haven't met is a Stranger, over their head and in what's written, until you learn their name. You know anyone you have a relationship with or who travels with you; a name is learned when they say it, when a note names them, or when you say so while talking (the name button). Menu → Settings → Display: show all names, only people you know, or none.
- Looking at people: "Look at them" in a conversation, and "People here" in the chat window, show what each person near you looks like, from their card.
- How someone acts toward you can be set apart from how they feel (Edit people): rude, aggressive, attacks on sight, afraid, or avoids you. It changes what they do when you come near and what the AI is told.

## 0.4.90 — 2026-11-09

- Settings → AI has a switch for each thing that can call the model: AI moments as a whole, and arriving somewhere, using things, reading the noticeboard, sitting down and joining someone, each on its own. Arrivals are off to start with. With one off, the world answers with its written lines.
- Arriving somewhere is told with more sense: only once you've been there a few seconds, never for streets, not for any of the last five places told, and not straight after another. It's told each time you come back after being elsewhere, not only the first time.
- The telling knows who's about: an empty square isn't called busy.
- Lamp posts stand on the corners of the blocks, on the kerb, not out in the street.

## 0.4.89 — 2026-11-09

- A narrator card (Menu → Settings → AI): pick one of your characters to tell scenes, moments or both in its voice. With it, a scene can start with nobody else there.
- A scene from anywhere: the chat window's Scene button, or "/scene …", opens one right where you stand with whoever's near, your party, the narrator, or the narrator alone. A scene's card asks whether the narrator joins the people there.
- What you do is told even when nobody's near, and so is reading the noticeboard.
- "/camp" lights a campfire to sit by, tell a story at, and put out.
- Talking to someone offers joining what they're doing: lend a hand, eat with them, sit with them, keep them company.

## 0.4.88 — 2026-11-09

- More to do in the world: market stalls, wagons, barrels and crates, and out in the country the farm, graveyard, standing stones, mill, pond, watchtower and ruins each have a card of things to do. With AI on each is a moment; without it the world still answers with lines of its own.
- The world's voice (Settings → World): a line on first coming to a place (its lore, when it has some) and now and then about who's near. On without AI by default; arrivals can be written by AI.
- The noticeboard has an errand to someone in the world: take it and it's marked on your map; reach them and it's done, and they think better of you.
- The chat window tells narration, your lines and other people's apart. With it closed, narration shows as a caption over the world, and Chat shows a dot.

## 0.4.87 — 2026-11-09

- Journal → People → Relationships is back as an overview to read: how everyone sees each other and you, person by person. Changing one is done in Edit people.
- Hints in the game point to Menu → Settings now that Settings lives in the Menu.

## 0.4.86 — 2026-11-09

- The person window lets you pick a role for a relationship again (family: sister, parent, cousin…; colleague: employer, apprentice…; mentor: mentor or student), beside its kind and strength. A role a lorebook gave ("father", "wife") stays on offer.

## 0.4.85 — 2026-11-09

- Everything about a person is managed in one place: Journal → People → Edit people → Edit. Their day is edited there now (lines of hours, what they do and where, or planned by the AI), next to home and work and their relationships. The separate Schedules, Homes and work, and Relationships pages are gone from the Journal.
- The top bar is shorter: Journal, Lore, Illustrate, Chat and Menu. Menu holds who you play as, Settings, full screen and the way back to the main menu.

## 0.4.84 — 2026-11-09

- Journal → People → Edit people lists everyone with an Edit button. It opens a window with everything Wanderworld keeps about that person: body, voice, temperament and manner, home and work, their day, how they see you and you them, and how they and each other person see one another. Save or Cancel. A character with a card keeps who they are and their looks from the card; someone made for the world can have those changed too.
- Every button shows it was clicked: it dips while pressed and stays lit for a moment after.

## 0.4.83 — 2026-11-09

- A place with closing hours (ww: closed 22-6) says so on its door card while it's shut, and the AI is told too.
- Wording caught up with what the AI does now, in the door card, the Journal's lore picker and the relationships notes.

## 0.4.82 — 2026-11-09

- The Journal's map zooms and pans: scroll or use + and −, drag to move about. All the way out is the whole region; closer in names the buildings (the tavern, the smithy, then every house).
- Click the map to set a waypoint (a red flag); under the map it says how far it is and which way. Your home is marked with a little house.
- The regions to the east and west are written up the sides, like the ones along the top and bottom, so the middle of the map stays clear.

## 0.4.81 — 2026-11-09

- Journal → People is a roster you can read: everyone in the world by faction, with where they live and work and how they see you, and the creatures from the lore. It no longer shifts about. Buttons along the top open what they're doing right now, schedules, homes and work, relationships (no longer a tab of its own), and voices and details.
- Voices and details: pick how each person talks, and edit the people a world made for itself. Journal → World: edit the lore written for the world, set the season, and check your ww: keywords (it lists any it didn't understand).
- Settings come a section at a time (Graphics, Moving, World, AI, Display), and choosing who lives in the world moved from the top bar into Settings → World.
- Floating windows (chat, Illustrate) stay inside the view when the browser window is made smaller.

## 0.4.80 — 2026-11-09

- More "ww:" keywords, each one short thing: the world's shape on its "ww: world" entry (ww: city, ww: walls, ww: size large, ww: season winter); a place's hours and owner (ww: closed 22-6, ww: owner Mira); temperament and voice (ww: shy, ww: grumpy, ww: voice gruff); factions (ww: faction Thieves Guild, ww: member of Thieves Guild); and a creature's details, kept for later (ww: found in forest1, ww: night, ww: pack 4, ww: danger 2, ww: drops gold).
- Seasons: winter lays snow over the land.
- Four more ways to talk (gruff, formal, cheerful, sly), and a person can have their own.
- People made from lore get their details (who they are, manner, looks) from one model call, kept as their own card in the world. An owner a place names who isn't anyone yet becomes a new person.
- "ww: character Name" only ties to a card you chose for that world; cards you left out are never pulled in.

## 0.4.79 — 2026-11-09

- "ww: character Mira Saxton": the entry is that person. A card of exactly that name is who it means and joins the world; with no such card (a "Mira Little" beside the card "Mira Saxton") a new person is made for that world. With no name after it, the entry's title is the name.
- "ww: monster Goblin", "ww: creature" and "ww: hostile" mark an entry as a creature. Nothing uses them yet: they are kept with the world (Journal → World lists them) for when the wilds have creatures.

## 0.4.78 — 2026-11-09

- Lorebook keywords for Wanderworld now need the prefix "ww:" ("ww: tavern1", "ww:woman", "ww: lives in home3"), so a lorebook's ordinary trigger words ("town", "man", "enemy") never set anything by accident, and an entry's title alone links nothing. Lorebooks keyed the old way need the prefix added.
- New keywords: a day ("ww: work 10:15-18:45", "ww: home 22-7:15", "ww: eat 12-13 at tavern1"), a place's name ("ww: name The Gilded Stag" beside "ww: tavern1"), and "ww: character" to make a person of an entry with no card. Schedules keep quarter hours.

## 0.4.77 — 2026-11-09

- New world can be written by the AI from nothing: "World lore: let the AI write this world and its places" writes a premise and named places with their own lore, kept in the world and active where you stand.
- "New people for the AI to invent": up to 12 people built around those places and your cast, with a description, personality, looks, home, work and relationships. They live in that world only (not Engine characters), talk and keep their days like anyone, and can't be cast in scenes.
- A lorebook entry about someone with no card can become a person in the world.
- The steps feed each other in order: lorebooks, the world and its places, new people, then your own characters fitted in among them. All of it shows in the review before the land is built.

## 0.4.76 — 2026-11-09

- Dirt streets in a hamlet or village are paths now: their edges fade into the grass instead of ending in a hard line.
- A Large, Huge or Massive world left to the seed gets more places out in it (landmarks, and for Huge and Massive another farm and hamlet), so there is something to walk to. What you choose by hand stays as chosen.
- Fixed: your body picker in the bar didn't show the body the AI's setup gave your persona until the world was reopened.

## 0.4.75 — 2026-11-09

- The AI's world setup has more room to answer (for models that think first), and the Journal's lore choices are worded as New world's.

## 0.4.74 — 2026-11-09

- The AI's setup of a new world is shown before the land is built: everyone's body, home, work and relationships, the places the world will get, the names and the lore tied to them, with the map and world size. From there: build it, ask the AI again, or go back to the settings (the setup is kept).
- A model call that fails is tried once more; if it still fails, what did come through is kept, the review says what's missing, and "Ask the AI again" asks only for that. Building with a partial setup works, and Journal → World can finish it later.
- The loading screen now also waits for your own figure.

## 0.4.73 — 2026-11-09

- New world can be set up by the AI, ready to play: it reads your characters' cards and persona (no lorebook needed) and any lorebooks you choose, and sets who's a man or a woman, how people know each other and you, where everyone lives and works, which lore belongs to which place, names for the places the lore names, and builds the places that takes. The loading screen says what it's doing until the world is ready. Journal → World can run it again. Lorebook keywords and setting things by hand work as before.

## 0.4.72 — 2026-11-09

- Offered to Engine staging testers from Agents → Download Agents. The README has install steps, what each permission is for, known limits, and credits for the Quaternius CC0 packs the world is built from.

## 0.4.71 — 2026-11-09

- Scenes you start in the world are planned by Wanderworld, so the Engine's scene dialog (with choices remembered from other chats) no longer comes up. Settings → AI: scene point of view, tense, and a prompt preset picked for every scene; Journal → World: scene instructions for that world. If planning fails, the Engine's own planner takes over.

## 0.4.70 — 2026-11-09

- Up to five people hear what you say or do, and anyone you name ("/s Hey Ingrid!") is one of them if they're in earshot, with the nearest others.

## 0.4.69 — 2026-11-09

- Moments: the "Around you" chat window takes what you say or do: plain text to everyone nearby, /s shouts, /w whispers, /p talks to your party, /a does something (open a chest, cast a spell). The narrator answers and whoever heard may reply. Reading the noticeboard, sitting by people and card choices are moments too. Commands are listed under the box; the window moves and resizes.
- Schedules: everyone follows a day (home, work, meals, visits, a seat), editable in Journal → People → Schedules, planned by the AI on request, and changed by what people agree to in moments.
- Illustrate: a window that paints the current moment from a prompt template you can edit, with a scrolling gallery (the newest 60): click to show, × to delete.

## 0.4.68 — 2026-11-09

- A server part (needs an Engine restart after installing or updating): people answer in their own words, written by your model from their card, your persona, where you are, the time and weather, how they feel about you and the lore active there; set lines stand in if a call fails.
- Settings → AI: AI conversations on or off, the connections for conversations, scenes and pictures, how people talk, reply length, creativity, and the picture style (the Engine's style profiles).
- "Play it as a scene" on a scene card opens it as a roleplay scene in the Engine with everyone there; its recap comes back to Journal → Here.
- Journal → Here: "Picture this place" paints where you are through your image connection.

## 0.4.67 — 2026-11-09

- The sound of rain while it rains (softer indoors), and no birdsong in it.

## 0.4.66 — 2026-11-09

- Ponds: a landmark of its own, water in a hollow deep enough to swim in the middle and shallow at its sandy shore, ringed with reeds, ferns and mossy stones, with a bench looking over it. Comes with Landmarks in New world, or by the lore's pond1.

## 0.4.65 — 2026-11-09

- Fix: a mill far along the river no longer stands in the water; it always steps straight across onto the town's bank.
- Rock on slopes blends in smoothly instead of painting whole triangles (sharp grey patches where level ground met a bank), and looks the same near and far.

## 0.4.64 — 2026-11-09

- Chimney smoke darkens at night instead of glowing white against the dark sky; town walls are a darker, weathered stone.
- Every gate in a town's walls has a clear way out: a dirt track fading into the meadow where no road leaves, with no trees or bushes in the way.

## 0.4.63 — 2026-11-09

- Hamlets, farms and landmarks keep all their ground inside the world, off the river, and clear of each other even in a crowded world: when their own side is full they find the nearest free spot elsewhere.
- A hamlet or farm goes on another side when there's no room for it beyond the river.
- Country roads wear away into the grass where they arrive instead of stopping square.

## 0.4.62 — 2026-11-09

- Places out in the country keep clear of each other: a farm's fields no longer run into a hamlet, and two farms never overlap.
- A graveyard goes on a side of town the river doesn't cut off.
- Map names no longer overlap (each goes above or below its place, wherever there's room), and neighbouring regions have different names.

## 0.4.61 — 2026-11-09

- The land goes on past the world's edge into the fog, with woods thinning out and the river running on, instead of ending in a drop to the sky.

## 0.4.60 — 2026-11-09

- Weather (Settings → Weather, off by default): rain falling in streaks, drifting snow, or mist, each greying the sky, dimming the sun and drawing the fog in. "Changing" turns every few minutes, the same for a world each time and mostly clear; or pick one kind to keep.
- Fix: unlit windows and lamp glows no longer show as pale squares in fog and mist.

## 0.4.59 — 2026-11-09

- City walls and gates: a new city is ringed by a crenellated stone wall with round corner towers and a gatehouse wherever a road leaves town and in the middle of each side. New world's "Walls" choice gives any settlement walls or none. Townsfolk and your party find their way out and in by the gates. The map shows the wall.
- Cities made before keep their open edges.

## 0.4.58 — 2026-11-09

- Landmarks out in the country: old ruins, a timber watchtower, a ring of standing stones, a fenced graveyard just outside town, and a watermill on the river bank. Chosen in New world ("Landmarks") or now and then by the seed; a lorebook naming ruins1, watchtower1, stones1, graveyard1 or mill1 brings one. Someone can work at the mill.
- Roads to places keep their "the": the road to the Wayside Inn, the road to the quiet acre.
- Fix: a bridge over a deep valley no longer drags the river banks under the water.

## 0.4.57 — 2026-11-09

- Homes and work set by hand: Journal → People → "Set homes and work…" gives each character a home (or Auto) and a workplace, with whether they own it. Places show their numbered names (home6, smithy1) to match lorebooks.

## 0.4.56 — 2026-11-09

- Maps: New world shows a map of the world your choices make, redrawn as you change them, with Reroll for another. Regenerate shows the rebuilt world's map, with Reroll for another new layout.
- Journal → Map: the region you're in from above, with you, the town, hamlets, farms, inns, cottages and caves by name, and the regions beyond each edge.

## 0.4.55 — 2026-11-09

- Regions and travel: at the edge of the world, "Travel to <region>" takes you, with the party following you, into the next region, made from the world's seed the first time with its own land and settlement. You arrive at its facing edge, and can travel on in any direction or back home.
- Each region keeps its own place names, lore and groups. Characters who stayed behind wait at home.
- Every trip saves a travel scene request for the AI part, for encounters on the way later.

## 0.4.54 — 2026-11-09

- A road network out in the country: hamlets on neighbouring sides are joined by a road curving round the town, inns stand beside the road to a hamlet or farm where their own track meets it, and inns and cottages take a track off a nearby road instead of a long one from town.
- Worlds without hamlets or farms keep their roads as they were.

## 0.4.53 — 2026-11-09

- Farms out in the country: a farmhouse and a red barn round a yard at the end of their own road, with fenced fields of wheat or greens in rows behind, crates, barrels and a wagon. Chosen in New world ("Farms") or often one by the seed.
- A lorebook naming farm1 or farm2 brings that many; "farm", "barn" and "fields" lore links there.
- Hamlets and farms stand on open ground in front of a mountain range, not up it.

## 0.4.52 — 2026-11-09

- More settlements: hamlets out in the country, each five to eight houses round a green on its own road, chosen in New world ("More settlements") or now and then by the seed.
- A lorebook naming town2 or town3 brings a hamlet for each; their houses are numbered among the homes, and "hamlet" lore links there.
- Regenerating a world now keeps all its New world choices, its settlement and layout included.

## 0.4.51 — 2026-11-09

- Settlement layouts: a grid of streets, a crossroads, a row along one street, or a cluster round the market, chosen in New world or left to the seed. Streets are laid only beside the blocks that are built, and lamps stand where streets meet.

## 0.4.50 — 2026-11-09

- Settlements: a hamlet, village, town or city, chosen in New world or left to the seed. Each has its own size and buildings: a hamlet of houses round a green, a village with stalls, a tavern and a temple, a town with its fountain square, a city with more of everything.
- The market can sit off to one side instead of in the middle, and streets can be cobbled (with kerbs and sidewalks) or dirt paths.
- Cottages and inns out in the country are their own kinds, kept apart from the town's houses and taverns: "home" lore, home numbers and the Homes group stay in town.
- A lorebook naming more homes than a settlement holds makes it bigger. Worlds made before keep their town as it was.

## 0.4.49 — 2026-11-09

- World size: Small, Normal, Large, Huge or Massive (up to three times as wide), chosen in New world (or Auto) and when regenerating. Bigger worlds spread their places further out and are just as wooded.
- Draw distance: Tiny, Near, Medium, Far, Very far or Max, with fog hiding everything past it.
- Much lighter far views: small plants are drawn nearby only and detailed trees out to 180 m, with simple trees beyond; the ground is built in pieces, finer near you.

## 0.4.48 — 2026-11-09

- Swimming sits in the water instead of floating above it, and wading in or climbing out eases smoothly between walking and swimming (for you and for townsfolk).

## 0.4.47 — 2026-11-09

- Townsfolk and followers can swim. They still go round by a bridge when there's one on the way, and your party crosses the way you did: swimming after you, or by the bridge.
- Settings → Time speed: a day in 80, 40, 20, 10, 5 or 2½ minutes.
- The clock in Journal → World keeps ticking, a place's lore count updates as soon as you go back, and deleting a group asks first.

## 0.4.46 — 2026-11-09

- Body choices are kept per world: setting someone's body in one world (by hand or by lore) doesn't change another. Older worlds start from the choices made before.
- Inns and cottages never stand in the river: they move further out until they're on dry ground.
- Caves have no road leading to them: they're found up on the hillsides.
- Followers and townsfolk cross the wilds straight to where they're going, and cross the river by the nearest bridge instead of wading in.

## 0.4.45 — 2026-11-08

- New world starts with nobody living in it: characters from your other worlds no longer come along. Each world keeps its own cast, relationships, lore, homes and party in its own save.

## 0.4.44 — 2026-11-08

- New world: each character folder has its own checkbox that picks everyone in it (as many as fit) or clears them. It shows half-ticked when only some are chosen.

## 0.4.43 — 2026-11-08

- New world's character and lorebook lists show again: they had been squeezed to nothing inside the scrolling card.

## 0.4.42 — 2026-11-08

- The main menu's card scrolls when the window is short, so all of New world can be reached; the logo shrinks to fit.

## 0.4.41 — 2026-11-08

- New world chooses who you play and who lives there. Type your persona's name (an exact match picks it) or pick from the list. Characters show in their Engine folders: open one to tick who moves in, up to 30. It starts from the world you played last.

## 0.4.40 — 2026-11-08

- "lives in inn1", "owner of inn1" and the same for cottages now mean the building there, so an innkeeper or a hermit can live and work out in the country.

## 0.4.39 — 2026-11-08

- Your own lore entry: keyed "player <your persona's name>" (for one persona) or "you" / "player" (any persona), never your bare name, so a character can share it. Its lore is active everywhere, "male"/"female" sets your body, and "mother of Hank" or "friends with Mira" sets how you see them.
- "lives in home6" on it gives you a home. The house is named for everyone in it, a new world starts you at your front door, its prompt reads "Your home", and Journal → Here says when you're at home.
- A new world's loading screen stays up until its lore has linked and you're in place.

## 0.4.38 — 2026-11-08

- With places linked by name, a world is built with at least every numbered place its lorebooks mention: "smithy3" makes three smithies, "inn2" two inns, "cave1" a cave. A cave brings mountains with it, and "river1" a river. Past that it's random. Regenerate builds what changed lorebooks need.
- Journal → World lists what the world was built to have.
- The fountain's Use prompt only shows when you're beside it.

## 0.4.37 — 2026-11-08

- Every place has a numbered name for lorebooks (town1, forest1, tavern1, home6, inn1…), shown in Journal → Places.
- Lorebooks can build the world's structure: "group of home" makes a group of every house, and "located in town1" puts a place or group inside another.
- On a character's entry, "lives in home6", "works at smithy1" and "owner of tavern1" set where they live and work. A house given by lore is theirs alone, and they spend working hours at their work.
- Journal → People says where each person lives and works.

## 0.4.36 — 2026-11-08

- Linking lore to places and setting up characters from lore are off by default on New world: choose them to opt in.

## 0.4.35 — 2026-11-08

- Lorebooks can set how characters stand toward each other: a character's entry keyed "brother of Sarah", "son of Zoey", "enemy of Mira" or "friends with Tam" sets that one way. Nothing is assumed the other way round; the other character's own entry says how they see it. "you" or your persona's name means you.

## 0.4.34 — 2026-11-08

- Party tab: "Everyone near me comes along" brings everyone standing within a few steps of you into the party, and "Everyone parts ways" sends the whole party off again.

## 0.4.33 — 2026-11-08

- Characters can be set up from their lore: an entry named or keyed after a character in town, with keywords like "enemy", "sworn enemy", "mentor", "sister", "male" or "female", sets their body and how they see you (only what isn't set yet).
- New world and Journal → World choose linking separately for places and for characters.
- Explanations under every setting, at the top of each Journal tab and on New world; Settings → Show explanations hides them.

## 0.4.32 — 2026-11-08

- People lists who's living in town first, then everyone else, under headings. The order is set when you open the panel, so rows stay put while you tick.

## 0.4.31 — 2026-11-08

- New world asks for the world's setting, which lorebooks it uses, and how their entries are linked to places: by matching names (an entry named or keyed "tavern", "the woods" or the town's name goes there), by the AI once the AI update arrives, or by hand.
- Journal → World shows and changes that setup later, with a button to link lore by name again.
- Keyword links also reach groups, characters (by name) and the whole world ("world").

## 0.4.30 — 2026-11-08

- Journal → Places shows the world's setup as a tree: the whole world, its characters, then each place inside the one it sits in (town, street, building), then groups. Lore can be tied at every level.
- Lore for the whole world is active everywhere; a character's lore is active while you talk to them or while they're with you.
- Groups can sit inside other groups and pass their lore down.
- Regenerating with a new layout keeps the setup: names, lore and groups move to the same kind of place (the tavern stays the tavern).

## 0.4.29 — 2026-11-08

- Place groups: gather places under a name, like every home in town, or the forest, mountains, cottages and river as the wilds. Lore tied to a group is active anywhere in it, along with each place's own.
- Every world starts with two groups, The wilds and Homes. Add, rename, fill or remove groups in Journal → Places; later the AI can make them too.
- The Lore panel and Journal → Here show the groups you're in.
- The "Lorebooks shown" list stays open while you tick several, until you close it.

## 0.4.28 — 2026-11-08

- Settings → Regenerate this world: builds the world again from its setup with everything new, keeping your people, relationships, party, notes and lore. Optionally a new town layout too.
- Settings: how often people come up to you (or never), and at most how many at once, so you aren't surrounded.
- The river's banks always stand above the water, so it no longer floats with gaps over low ground in hilly worlds.

## 0.4.27 — 2026-11-08

- Townsfolk hold real little conversations with each other, taking turns, warmer between friends and family and short between enemies.
- Talking to someone: they greet you by how they feel about you, and you can pick what to say (how they are, news, about them, somewhere to eat, goodbye) or type your own.
- Lit windows at night, smoke rising from chimneys, striped awnings over shops, and signs hanging out over the street on painted boards.
- Settings: walk speed and run speed are separate sliders.
- Best friends look further for each other, so they meet up more often.

## 0.4.26 — 2026-11-08

- Doors, caves and the fountain open a card of things to do (go in, knock, toss a coin…), a box for your own line, and who comes along. Choosing sets up a scene for the AI part to play out; recent ones show in the Journal.
- Iron lamp posts with glass lanterns that glow at night, pool light on the cobbles and light the streets near you.
- A stone fountain with a tiered bowl and water falling into the basin.
- Name tags are tinted by how each person sees you: red for enemies, green for friends, pink for romance, grey to yellow as acquaintances get to know you, deeper the stronger it is.
- A Lore button shows the lore active where you are, with its text. In Places, choose which lorebooks to list, each folding open to its entries.

## 0.4.25 — 2026-11-08

- Swimming: walk into the river and you wade through the shallows, then swim where it's deep, treading water when you stop (Shift swims faster). Recorded swimming animations from the Universal Animation Library.
- The river is deeper in the middle, and its water reaches the banks everywhere instead of leaving dry gaps.

## 0.4.24 — 2026-11-08

- Relationships: set how each person sees everyone else, and you, in the Journal's new Relationships tab. Friend, family, partner, rival, enemy and more, each with levels: a low-level friend is just friendly, a high one a best friend; a low-level enemy dislikes you, a high one is a sworn enemy.
- Townsfolk act on them: friends seek each other out, chat, and sit or walk together; people keep away from someone they dislike or fear; someone fond of you comes over and says hello; a sworn enemy marches up to have words.
- Temperament and manner for each character, from passive to aggressive and from shy to outgoing: how readily they confront someone, or come over to greet you and seek company.
- Settings → Confrontations and combat: anywhere, outside towns, outside safe places (towns, inns and cottages), or off.
- Bridges have plank decks on beams and piers, and reach from bank to bank.
- Dirt roads fade out of the cobbles where they leave town instead of starting in a hard line.

## 0.4.23 — 2026-11-08

- Rocks and boulders have the same painted rock texture as the mountains.
- Walking in and out of a cave's mouth is smooth: the floor eases into the ground in front instead of stepping down.

## 0.4.22 — 2026-11-08

- Leaves and needles under thick stands of trees, and painted snow on the high peaks.
- Bridges cross over the water: the river and its bed run underneath, and the dirt road stops at each end.
- Sand and mud only along the river now, not in every hollow of the hills.

## 0.4.21 — 2026-11-08

- A noticeboard on the market square: read the town's notes, and pin up your own (they're saved with the world). Quests and news from the AI will go here later.
- Parchment for the menu, conversations, building cards, the noticeboard and the Journal, with wooden buttons.
- Painted water that ripples as it flows, sandy riverbeds, rock on the mountains, and cracked rock on cave faces.
- No more grass wedges at street corners.

## 0.4.20 — 2026-11-08

- A low stone kerb runs between the streets and the sidewalks, and round the market square.
- Sidewalks fade into the lawns instead of stopping in a hard line, and every block's corners are rounded.
- At the edge of town the cobbled streets fade into the meadow.

## 0.4.19 — 2026-11-08

- Painted ground: grass across the land, dirt on the country roads, round cobbles on the streets, stone setts on the sidewalks and sandstone slabs on the market square.
- The land blends grass into rock on steep slopes and high ground, snow on the peaks and pebbles in the riverbed, with no tiling showing.
- Shop signs are painted wooden boards.

## 0.4.18 — 2026-11-08

- New art: the main menu has a painted hilltop view of the village (a tall version on phones held upright) and a carved Wanderworld logo.
- Loading a world shows a lantern-lit street while it builds, and opens once its trees, buildings and props are in.
- A new store banner.

## 0.4.17 — 2026-11-08

- Caves are one weathered rock face set into the hillside, with the entrance carved into it: no loose boulders or gaps. Inside the passage goes dark, and ferns and grass grow along the foot and over the top.
- Dirt roads are one smooth strip that fades into the grass at its edges, with no gaps at bends and no ground poking through.
- The river is one smooth surface, deeper blue in the middle, with a soft sheen.

## 0.4.16 — 2026-11-08

- The land round town has shape: hills from gentle to rugged, mountain ranges along some edges with rock and snow, and a winding river with sandy banks.
- Places out in the country: a roadside inn, cottages and caves in hillsides, each at the end of its own dirt road, with a wooden bridge where a road crosses the river.
- Every world's land is its own. New world can choose hills, mountains, a river and how much is out in the country, or let the seed surprise you. The world keeps it.
- The river, roads, mountains, inns and caves have names, and a cave can be used like a door.

## 0.4.15 — 2026-11-08

- A party: in a conversation, ask someone to come with you. They follow in a loose line, run to catch up, find their way round buildings, sit near you when you sit, and catch up if they get lost.
- Journal → Party lists who's with you: tell someone to wait here or come along, or part ways.
- The party is saved with the world, and a door's card says who's coming in with you.

## 0.4.14 — 2026-11-08

- A main menu: Continue, New world, Load world and Settings. Each world saves where you were, the time, your persona and who lives there; the Load list shows a picture of each, with Rename and Delete. Your world from before comes over as "My first world".
- Places: every town gets a name, and so does every street; there's the market square, the fountain, gardens, meadows, the edge of town and the woods. A place's name shows as you walk in, and the bar says where you are.
- Shop signs: the tavern, shops, smithy, temple and hall have their name over the door.
- The Journal (J): where you are and who's nearby, where everyone is ("Mira is walking on Chapel Row"), every place to rename (a sign changes with it) or tie lorebook entries to, and the world's details.

## 0.4.13 — 2026-11-08

- A livelier town: cobbled streets, brick sidewalks round every block and a paved plaza; patchy grass; fenced gardens with a tree, flowers and a bench; flowers, barrels, sacks and buckets by doors; ivy on walls; wagons parked in the streets; meadows on empty lots.
- Detailed trees everywhere, not just near town, and Trees and rocks adds more of them.
- Doors are the village kit's own, hung in their frames.
- Default people wear everyday clothes in seven colours.
- Fruit, vegetables, books and bottles have their colours back.
- Going through a door shows who's inside, ready for starting a scene there later. Settings → Walk into buildings brings the unfinished rooms back.

## 0.4.12 — 2026-11-08

- Real buildings: every house, shop, the tavern, temple, hall and smithy is assembled from Quaternius's free Medieval Village MegaKit (public domain): brick or stone ground floors, plaster and timber-framed storeys, arched windows with shutters, arched doors, round-tile roofs with brick gables, chimneys, balconies and towers.
- Buildings now sit on the kit's 2 m grid, so a town's layout differs a little from before; porches are gone.
- Settings → Detailed buildings turns them off on slow devices.

## 0.4.11 — 2026-11-08

- Detailed furniture and props from Quaternius's free Fantasy Props and Medieval Village kits (public domain): market stalls with crates of apples and carrots, benches, barrels and crates in town; beds, tables, chairs, stools, bookcases, chests, an anvil and workbench, candle stands, banners, and mugs and plates on tables indoors.
- Settings → Detailed furniture and props turns them off on slow devices.

## 0.4.10 — 2026-11-08

- Detailed nature around town: leafy trees, pines, twisted and dead trees, rocks, bushes, ferns, flowers, grass and pebbles from Quaternius's free Stylized Nature MegaKit (public domain). Further out, the simple trees stay, where the haze hides the difference.
- Settings → Detailed trees and plants turns them off on slow devices.

## 0.4.9 — 2026-11-08

- Choose a body for each character in People, and for your persona next to Play as: Auto, Male or Female. It decides which default person they get when they have no 3D model, and is remembered. Later the AI will set it from the character card.

## 0.4.8 — 2026-11-08

- People without a 3D model are now dressed: a peasant or ranger outfit in one of two colourways, a hairstyle (and sometimes a beard), skin and hair tones and a height, all chosen from their name, from Quaternius's free character packs (public domain). They walk and sit with the recorded animations.
- Settings → People without a model switches back to the simple built-in look, which is lighter on slow devices.

## 0.4.7 — 2026-11-08

- Recorded animations: walking, running, standing, sitting down and up, and talking now play motion from Quaternius's free Universal Animation Library (public domain), on every model. Feet stay planted at any speed, and waving and looking at people still play on top. Settings → Animation switches back to the hand-made motion.
- Walking is now 1.4 m/s, a natural pace for the recorded walk; raise it in Settings if you like.

## 0.4.6 — 2026-11-08

- Smoother walking: the body rises and falls in a gentle wave (about 2 cm) instead of dropping and popping up with each step, the swinging leg bends at the knee as it comes through, and the arms swing more freely.

## 0.4.5 — 2026-11-08

- Up to 30 characters can live in town.
- Townsfolk are inside buildings: walk into a house, the tavern or a shop and whoever is there is in the room, sitting or standing about, and you can talk to them. They come and go through the door while you're inside.
- Townsfolk visit shops, the tavern, the temple, the hall and the smithy, find their way round buildings along the streets, and no longer hop up and down from benches or pop straight back indoors.
- A more natural walk: much less bounce (about half), no more marching kick, and the back foot rolls onto its toes. Walking is now 1.8 m/s; raise it in Settings if you like it faster.
- If your browser is drawing without the graphics card, Wanderworld says so and how to turn hardware acceleration on.

## 0.4.4 — 2026-11-08

- Use things with E, a click or a tap: sit on benches and chairs, open doors and go inside (each kind of building has a furnished room), and talk to people. Click further away to walk there.
- Talking is a preview: you face each other, the camera moves to the side, and a chat box and speech bubbles open. Replies are placeholders until the AI update.
- Townsfolk sit on benches, go in and out of their houses, head home at night, look at you and wave.
- Day and night (20 minutes a day), with lamps at night, and sound: footsteps, doors, wind, birds and crickets.
- Settings: resolution (Auto keeps 4K screens smooth), draw distance, shadows, walk speed, camera, time of day, sound and the HUD.
- Feet stay planted while walking and standing, and legs no longer sway walking towards the camera.
- Remembers where you were; a loading screen; a ☰ menu on phones.

## 0.4.3 — 2026-11-07

- A more natural walk: the heel lands first and the toes push off, knees fold as each foot swings through, hips turn and sway with the steps, shoulders turn against them, and arms swing a beat behind with relaxed elbows and fingers. The standing foot stays on the ground, so the body rises and falls with each step instead of bobbing on its own. At a run, people lean in and pump their arms.
- Standing still is no longer stiff: people breathe, shift their weight from foot to foot, glance around now and then, and VRM models blink.
- People without a 3D model look like people: a face, one of several hairstyles, different builds and heights, and shirts with trousers, shorts, skirts or dresses. They walk and stand the same way 3D models do.
- Fixed: a GLB or FBX model that faces away in its file raised its arms above its head instead of lowering them, and a VRM 0.x model would have too.

## 0.4.2 — 2026-11-07

- New controls, the same on every screen size. On a computer: WASD walks, Shift runs, drag with the left or middle mouse button (or use the arrow keys) to look around, and scroll or press + and − to zoom. On a touch screen: the stick walks (push it all the way to run), drag anywhere else to look around, and pinch to zoom.
- The camera tilts: look up at towers from street level, or tilt up to nearly overhead. It never goes below the ground.
- Q and E no longer turn the camera; E is kept for using things.

## 0.4.1 — 2026-11-07

- Buildings are much more detailed, assembled from a kit of parts: timber-framed, plastered, plank, stone and brick walls; gable, hipped and flat roofs; chimneys, porches, balconies, shutters, flower boxes, shop windows, awnings and hanging signs.
- The plaza now has a town hall, a temple with a spire, a tavern and a row of shops around it, with market stalls and benches. Barrels and crates sit by shop doors, a smithy stands at the edge of town, and empty lots are fenced gardens with bushes and a tree.

## 0.4.0 — 2026-11-07

- Choose characters under People to live in town, up to twelve. Each lives in a house near the plaza, wanders nearby, stops to face you when you walk up, and has its name over its head. You can't walk through them. Your choice is remembered.
- Every 3D model format 3D Avatars uses now walks, for you and for your characters: VRM, GLB, FBX and MMD (PMX). GLB and FBX models walk on the bones 3D Avatars matched for them, as VRM models do.

## 0.3.2 — 2026-11-07

- Walking is slower and more natural: an unhurried walk, and Shift runs at what used to be the walking pace. Strides lengthen with speed, so legs no longer spin quickly at a run.
- Zoom in close to your character or out for a wide view, with the mouse wheel, a two-finger pinch, or the + and − keys.

## 0.3.1 — 2026-11-07

- VRM and GLB models now show their colours and textures instead of plain white. Models load the way 3D Avatars loads them, and only with the pictures inside the model file.

## 0.3.0 — 2026-11-07

- Walk as one of your personas: pick one under Play as. A persona with a VRM model set up in 3D Avatars walks the world in that model, with a walking animation; a GLB model is shown as it is. A persona without one gets a simple low-poly figure that walks too.
- A seeded town now stands around a plaza with a fountain: streets, lamp posts, and houses and halls of different sizes, colours and roofs, with doors and windows. You can't walk through the buildings.
- Trees are much bigger and grow only outside town.
- The camera moves in closer when a building would hide you.

## 0.2.0 — 2026-11-07

- Wanderworld is now a game on its own Home tab instead of a Game Mode Experience, so it installs from the catalog. Open it from the Wanderworld tab on Home.
- A New world button walks a different seeded world, and a Fullscreen button fills the screen on Engines that offer it.
- It no longer reads World Maps, because a Home tab has no chat to read it from.

## 0.1.0 — 2026-11-07

- First prototype. Choose Wanderworld as the Experience in a Game Mode chat to walk a capsule around a low-poly landscape with WASD, the arrow keys or an on-screen stick on touch screens. Shift runs, and Q and E turn the camera.
- The top of the screen shows where World Maps says your party is, and updates after each turn.
- A performance readout shows frames per second, draw calls and triangles. Tap it to draw four or ten times as many trees and rocks, to see how your device copes.
