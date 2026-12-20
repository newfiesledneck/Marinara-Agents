# Help: proposed wording

`help-wording.json` holds the proposed Help. For each section it changes, it has the title (where the title changes) and the whole list of paragraphs under `help.<section>.body`, for the applier to number. It changes no single-line key: the keyword guide, the chat-command help, the keyword checker's messages and the credits are left as they are (see "Left alone" below). Nothing in the game has changed.

## Numbers

Characters count the section titles and paragraphs, as the check script measures them.

| Section | Paragraphs before → after | Characters before → after |
|---|---|---|
| Getting about | 22 → 9 | 10,044 → 1,260 |
| The bar, the Menu and your worlds | 7 → 4 | 1,893 → 659 |
| Inventory (with the Quartermaster package) | 5 → 5 | 1,185 → 804 |
| Talking, moments and scenes | 6 → 4 | 1,275 → 699 |
| Strangers, and people you know | 3 → 3 | 380 → 346 |
| People (now "People, relationships and your home") | 3 → 7 | 661 → 1,346 |
| Your party (now "Your party and your animals") | 4 → 6 | 1,776 → 1,066 |
| Your look: the built-in body | 14 → 10 | 6,655 → 1,689 |
| Making a world (now "Making a world, time and seasons") | 7 → 11 | 1,564 → 1,742 |
| Settings, and where things are | 6 → 6 | 2,577 → 1,114 |
| The AI assistant | 11 → 6 | 4,057 → 1,097 |
| AI, and what it costs | 12 → 9 | 4,178 → 1,550 |
| Your sheet, items and money | 7 → 10 | 2,117 → 1,662 |
| Abilities (now "Spells, classes and abilities") | 3 → 11 | 1,472 → 1,893 |
| Gathering, crafting and shops | 9 → 9 | 3,881 → 1,765 |
| Fighting | 33 → 12 | 20,200 → 2,166 |
| Holds (now "Creatures in a fight, conditions and holds") | 4 → 8 | 2,481 → 1,422 |
| Fight display and defeat | 4 → 7 | 2,831 → 1,079 |
| Factions and regions | 5 → 4 | 2,260 → 962 |
| Travel (now "Out in the country: creatures and regions") | 4 → 8 | 2,137 → 1,252 |
| The chat window and places | 3 → 4 | 816 → 458 |
| What people remember and know | 5 → 6 | 1,990 → 834 |
| Caves, and going down | 6 → 5 | 1,968 → 430 |
| Dungeons and strongholds | 3 → 2 | 1,007 → 233 |
| Quests | 7 → 7 | 2,611 → 858 |
| Lorebook keywords (title only) | 0 → 0 | 17 → 17 |
| A prompt for writing your keywords | 1 → 1 | 200 → 194 |
| **All sections** | **194 → 174** | **82,233 → 28,597 (35%)** |

- All of `help.json`, with the keyword guide (5,849), credits (5,600) and command help (588) left as they are: 94,253 → 40,617 characters.
- What the AI assistant is given as all of Help (`helpFor` with no limit, which adds the keyword list from `keywords.js`): 90,584 → 36,928 characters, about **9,200 tokens** after (about 22,600 before). The proposed Assistant section says "about 9,000". `settings.assistantHelp.explain` in `settings.json` says 23,000 and needs the same change when this is applied.

Some sections grew because they took in topics from elsewhere: People took relationships and the home from Getting about; Your party took the dog and horse; Making a world took time, weather and seasons; Spells, classes and abilities took spells, classes and rests from Fighting; Creatures in a fight took creature rules and conditions from Fighting; Out in the country took the animals and monsters from Getting about.

## Three sections before and after

### Caves, and going down

Before (6 paragraphs, 1947 characters):

> Most caves out in the country lead down into the rock. Stand in a cave's mouth and use "Go in": you go down to the first level, a small cave of winding passages and a chamber or two. Your party comes with you, apart from anyone you've told to wait. Your dog and horse wait outside.
>
> Further in there may be a dark hole in the floor, or in a dungeon a breach in the wall or a trapdoor: "Go further down" takes you to the next level. That can be a cavern (one big open space with rock pillars, a pool or a stream, fallen rocks and glowing crystals, and sometimes a ruined tower, a camp or a shrine standing in it), a dungeon, a stronghold or another cave. It goes down four levels at most. Where you came in, "Go back up" takes you up a level, and on the first level "Leave" takes you back out to the cave's mouth.
>
> It's dark down there. You carry a light, crystals glow, and the first level has a little daylight where you came in. Whatever stands between the camera and you, rock, roof or wall, isn't drawn, so you can always see where you are.
>
> Creatures live there, the kinds that suit the place: rats, spiders, snakes, bats, slimes and wolves in caves; goblins, kobolds, lizardfolk and gnolls in caverns; skeletons and ghouls in dungeons; bandits in strongholds. Something bigger can wait at the bottom. They're picked to suit your level, and the deeper you go the tougher they are. Fights work as they do outside, in real time or by turns, by Settings → Inventory → Combat. What you beat stays beaten for as many days as you've set.
>
> The same cave always leads to the same places. Only one level is loaded at a time. If you close the game or load the world while you're down there, you come back at the cave's mouth.
>
> Settings → World → Places → Caves and dungeons: whether caves lead down at all, how many of a world's caves do (a few, half, most or all; the rest show their card for starting a scene, as before), and whether creatures live down there.

After (5 paragraphs, 409 characters):

> Most caves lead down. Stand in the mouth and use "Go in"; your party comes, your dog and horse wait outside.
>
> "Go further down" goes deeper, four levels at most; "Go back up" climbs and "Leave" goes out.
>
> Creatures down there suit your level and get tougher deeper down.
>
> Close or load the game while below and you come back at the mouth.
>
> Settings → World → Places → Caves and dungeons sets how many caves lead down.

### Gathering, crafting and shops

Before (9 paragraphs, 3852 characters):

> Gathering: where there's something to gather, buttons appear in the chat window under Jump and Sit, each only in its own place. Fish beside water. Chop wood standing at a tree: each stroke may give a piece of wood, and the fourth brings the tree down, where it stays down for a week (a setting). Forage in the woods: what you find follows the season, and in winter it's only sticks, flint and fibre. Mine at a boulder or a cave. Harvest on a farm in summer and autumn. Each try rolls a d20 plus one of your attributes: under 8 finds nothing, 18 or more finds two. What you find goes into your inventory, and food says what eating it gives. A patch gives nothing more of that kind until the next day (Menu → Settings → Inventory sets how long).
>
> At a tree, a boulder or the water's edge, a prompt at its foot names what you can do there (Chop wood, Mine, Fish): press E, or tap the prompt on a touch screen. Your character turns to face it. Foraging and harvesting prompt when you stand still away from those. The same are buttons in the chat window. A felled tree leaves a stump, and a mined boulder is smaller until it has had its days.
>
> A better tool gathers better: one whose description says "+2 gathering" adds 2 to the roll, so it finds something, and two of it, more often. The smith's iron tools have it.
>
> Tools: chopping needs an axe, mining a pickaxe and fishing a rod, carried in your inventory. Anything named for one counts, so a tool you were given or made yourself works. An axe or a pickaxe can also be swung as a weapon, and says so in its description; a fishing rod can't. Menu → Settings → Inventory → "Gathering needs tools" turns the need off.
>
> Crafting: Inventory → Craft lists what you can make, with what each needs and how many of it you have. The first tools (a stone axe, a stone pickaxe, a fishing rod) are made from a fallen branch, flint and plant fibre, all found by foraging. You can also cook fish, twist cord and make a torch, and more recipes come as you level up. "Make something new" at the bottom lets you put things together, name and describe what it makes, and save that as your own recipe, which then needs those same things each time.
>
> Shops: at the door of a vendor, or inside it, a Shop button appears in the chat window with the shop's name. The smithy sells tools, weapons and armour; a town's shops are a mix of general stores, apothecaries and tailors (the button says which); a tavern or an inn sells food and drink. A building named for a trade sells that. Buy with what's in your purse. Sell lists what you carry with what this shop pays: half a thing's worth for what it deals in, and a quarter for anything else. Shelves are restocked every three days (a setting), with different things. A shop that's shut for the night doesn't trade.
>
> Market stalls trade too, by day: stand at one and the Shop button appears. Haggle, in a shop's window, rolls a Charisma check once a day at each vendor: it may take a tenth or a fifth off the prices for the rest of the day, leave them, or put them up. While a shop's window is open, Quartermaster's tracker doesn't run, so talk of buying something doesn't put it in your bag before you've paid.
>
> A shop's sign shows its name once you give it one, and its trade otherwise ("Apothecary", "Smith & Tailor"). In Menu → Settings → World → Shops you can name a shop, write what it in particular should stock (for the AI), rewrite a trade's guidance, and make trades of your own with a name, guidance and a list of goods.
>
> Menu → Settings → World → Shops lists every shop in the world. Tick the trades a shop has (one shop can have several), or open "Empty houses" and make a shop of one, if your world came without a trade you want. With "The AI stocks shop shelves" on (Settings → Inventory → Shops, and under AI), the AI writes each shop's stock to fit your world when it restocks.

After (9 paragraphs, 1736 characters):

> Where you can gather, a prompt and a chat button appear: Fish by water, Chop wood at a tree, Mine at a boulder or cave, Forage in the woods, Harvest on a farm in summer and autumn. At a cave, its way in comes first.
>
> Each try rolls a d20 plus an attribute: under 8 finds nothing, 18 or more finds two (chopping only with a tool that adds to the roll). A "+2 gathering" tool adds 2; the smith's iron tools have it.
>
> Chopping needs an axe, mining a pickaxe and fishing a rod; anything named for one counts, and "Gathering needs tools" turns that off. The fourth stroke fells a tree, which regrows in 7 days; a spot gives again the next day. In winter, foraging finds only branches, flint and fibre.
>
> Inventory → Craft makes things. Start with a stone axe, a stone pickaxe and a fishing rod, from branches, flint and fibre found by foraging. More recipes come as you level, and "Make something new" saves your own.
>
> At a shop's door, a Shop button appears in the chat window; market stalls trade by day. A shop pays half for what it deals in and a quarter for anything else, and restocks every three days. A shop with closing hours is shut outside them.
>
> Haggle rolls Charisma once a day per shop: 15 or more takes a tenth off the prices, and the shop pays a tenth more, for the day; 20 or more a fifth; 5 or less puts prices up a tenth.
>
> While a shop's window is open, Quartermaster's tracker doesn't run, so talk of buying fills your bag only when you pay.
>
> Settings → World → Shops names shops, sets their trades, makes shops of empty houses and adds trades of your own.
>
> "The AI stocks shop shelves" (off at first) is one AI call when you open a shop that's due a restock, on the "Trackers use" connection. If it fails, the game's own stock stands in.

### Fighting

Before (33 paragraphs, 20192 characters):

> Fighting is off to begin with (Menu → Settings → Inventory → Combat). Set it to Real time and F swings, Q blocks, R dodges, and X draws your weapon or puts it away. With it drawn, the camera stays behind you: turning the camera turns you, and you step sideways and backwards without turning away, as in an action game, animated as that. You can swing without drawing. On a touch screen, a Combat button by your thumb swaps Run, Sit and Jump for Attack, Block and Dodge, and back; the chat window has those three as well.
>
> A block lasts about a second, and an attack on you during it is rolled twice with the worse roll counting. A dodge rolls you a few steps (onward if you're moving, back if you're standing), and nothing lands on you mid-roll. You swing wherever you face, and can keep walking or running while you do. Nothing is aimed at: whatever animal is in front of you and in reach when the blow lands takes it, and a swing at nothing is just a swing.
>
> Each blow is an attack roll: a d20 plus your Strength modifier and your weapon's bonus, against the creature's AC. Under it misses, at or over it hits, and a 20 on the die is a critical hit that rolls the damage dice twice. A weapon is anything whose description gives its damage in square brackets ([1d8 damage, +1 to attack]): the one you have equipped, else the best you carry, else your fists. A hostile creature you strike fights back, its attacks rolled against your AC the same way. One badly hurt may run: the blow that first leaves it a quarter of its HP or less (half, for a coward) has it make a Wisdom save against DC 10, and undead, oozes, constructs and the mindless never run. You can chase one that runs and strike it; by turns it stays in the fight, running on its turns, until it is 24 metres away. After a minute it may come for you again. A peaceful animal (a deer, a cow) runs when struck. Your own animals can't be struck. Beating a creature earns experience. The chat tells every roll.
>
> A bow, a crossbow or a sling you carry is shot with the same key when nothing is in reach of a swing: at whatever is ahead of you within its range (24 metres unless its description says Range and a number), by a d20 plus your Dexterity modifier. The smith sells a shortbow and a light crossbow. Arrows aren't counted. While swimming, a swing is at a disadvantage unless it's with a dagger, a javelin, a shortsword, a spear or a trident. You can swing, shoot and cast from the saddle, and in turn-based combat the mount's speed is how far you go: 18 metres on a horse, 12 on a donkey.
>
> Z casts the spell that's ready; if nothing is in front of you, you first turn to the nearest enemy it can reach (a bow does the same). Spells come from the 5e SRD and from you, and nowhere else: Inventory → Sheet has a list of the SRD's spells of level 0 to 9 to add from, and you can write your own. A spell is a line of your sheet whose description says what it does by rule, so one you add can be rewritten. A cantrip costs no mana; other spells cost their level in mana (1 for a first-level spell, 2 for a second, up to 9 for a ninth). Each spell has a button in the chat window, and casting one makes it the ready one. A healing spell mends you.
>
> A spell flies at the nearest creature ahead of you within its range (and at a person, where blows can land on people). A spell attack is a d20 + 2 + your Intelligence modifier against AC; a saving throw is the target's roll against 10 + your Intelligence modifier; some spells need no roll. What a spell leaves on its target is written in its rule. Stunned, paralyzed, restrained, incapacitated, asleep and prone hold a target where it stands; frightened sends it running; slowed halves its pace; blinded or hindered, its attacks are rolled twice with the worse counting; marked, your blows on it are rolled twice with the better counting; charmed or calmed, it stops fighting until it's hurt.
>
> Pushed 3 m shoves it back (Thunderwave, on a failed save). Area 6 catches everything within that many metres of the target, each rolling for itself (Fireball). Heals the caster for half gives you back half of what it dealt (Vampiric Touch). A cantrip whose rule says Grows with level rolls its dice again at levels 5, 11 and 17. A rule that says Higher: +1d6 a level adds that for each level of spell slot above the spell's own, where spells are cast with slots. Area 2.5 (cone), (line), (cube) or (burst) is the area's shape, which is also how the spell looks as it's cast. Your own spells can use the same words. Where turn-based combat uses spell slots, your sheet and the spell buttons show slots instead of mana.
>
> The number keys 1 to 0 are hotkeys, and you set what each does in Inventory → Hotkeys: cast one particular spell, use up something you carry (a potion), or put something on and take it off again (a weapon, armour, clothing; only what has a slot in Quartermaster can be put on). The ones you've set are buttons in the chat window too. Mana and HP come back slowly while you sit or lie down, and fully when you sleep (Settings → Inventory → Combat).
>
> The people travelling with you fight too, in real-time combat. Each has a class from the 5e SRD (Inventory → Sheet → Your companions; one of their own until you choose), which gives them a weapon and spells. They strike what comes within reach, cast at what doesn't, and one who can heal mends you when you're below half your HP. They move with the fight: one who strikes closes with a creature and works round it, and one who casts keeps a few paces off. Creatures go for them as well as for you. Each has HP from their class; at 0 they're out of the fight for a while, then get up, and they're whole again once a fight is well over. Settings → Inventory → Combat turns this off.
>
> Your companions fight by the same rules where they can: their attack bonus and HP go by their level (their card's 5e sheet, else yours), a rogue adds a Sneak Attack when someone is beside the creature, a paladin a Divine Smite once a fight, a barbarian rages, a fighter takes a Second Wind below half HP, and those with Extra Attack strike twice from level 5. A creature's venom and conditions land on them as on you. With death saving throws on, one at 0 HP falls, dying, and rolls every few seconds; a healer among them, or a healing spell of yours aimed at them, gets them up, and nobody dies. Companions fight by class: barbarians, fighters, monks, paladins and rogues close in; rangers and casters keep off and take cover. A companion who is a fighter, a ranger or a rogue shoots a crossbow or a bow when a creature is out of reach, and so does someone fighting back.
>
> Creatures' numbers (HP, AC, attack, damage) are the 5e SRD's where it has the creature, with "Creatures use 5e SRD numbers" on (it is to begin with); off, they're the game's own. Weapons and armour go by the 5e SRD (Settings → Inventory → 5e rules). While "Item descriptions set stats" is on, a thing does what its description says ("[1d8 slashing damage, +1 to attack]", "[+2 AC]"), and only one that states nothing goes by its name. Off, the name decides: anything with sword, knife, dagger, axe, hammer, mace, spear, staff, bow or crossbow in its name is that SRD weapon, and leather armor, a chain shirt, scale mail, chain mail, plate and a shield are that armour. Armour you wear sets your AC in place of 10 and limits how much of your Dexterity counts; with none, your AC is 10 plus your Dexterity modifier. Attacks and spells add a proficiency bonus that grows with your level.
>
> Some creatures resist a kind of damage, shrug it off or can't bear it: a skeleton takes a blunt blow twice over. Creatures' special attacks (a switch in the same place): a wolf's bite can knock you prone on a failed Strength save, a pack attacks with advantage, venom does more on a failed Constitution save, a frog holds you, and a dragon breathes fire and then has to wait for it to come back. Creatures shoot and cast too (Settings → Inventory → Combat, with the SRD's numbers on): a bandit has a light crossbow, a puglin and a skeleton a shortbow, a wizard Fire Bolt and Magic Missile, a witch Sacred Flame.
>
> Conditions that land on you show at the top left with their seconds. Prone, restrained or blinded: your attacks are rolled twice with the worse counting, and attacks on you with the better. Poisoned or frightened: your attacks are rolled twice with the worse counting. Grappled or restrained: you can't move (grappled, you try to break free every few seconds, or at the start of your turn). Paralyzed, stunned or asleep: you can't move or act, your Strength and Dexterity saves fail without a roll, and attacks on you have advantage. Slowed: you move at half pace. In turn-based combat, getting up from prone takes half your movement.
>
> As the SRD has it, an attack that hits someone paralyzed or asleep (the SRD's unconscious) from within 1.5 m is a critical hit, and their Strength and Dexterity saves fail. That goes for you, your companions and creatures alike. Where the game is simpler than the SRD on purpose: a blow that lands always deals at least 1 damage.
>
> With Death saving throws on, at 0 HP you fall, dying, and roll a d20 every few seconds: 10 or more is a success, less a failure, a 1 two failures, and a 20 gets you up with 1 HP. Three successes and you come round with 1 HP; three failures and you're beaten. A spell whose rule says Concentration ends when you're hurt and fail a Constitution save (DC 10, or half the damage), or when you cast another such spell. A tree or a boulder between a shot or a spell attack and its target is half cover: +2 AC.
>
> Inventory → Sheet has your build, all of it optional: a race (it adds to your abilities, and a dwarf, a gnome or a halfling goes 7.5 metres a turn), a class, a fighting style where the class has one (Archery, Defense, Dueling, Great Weapon Fighting), a background, and the skills you're proficient in, which add your proficiency bonus (Perception to noticing what comes for you, Athletics or Acrobatics to breaking a hold). A class adds its proficiency to two saving throws and gains more as you level up: a rogue's Sneak Attack (more dice once a turn with a finesse or ranged weapon, when you have advantage or a companion is beside the target), a monk's bare hands and Ki, a barbarian's Rage, a paladin's Lay on Hands and Divine Smite, a bard's Inspiration, a cleric's Turn Undead. What a class can call on is a row of buttons in the Sheet tab, can go on a number key in the Hotkeys tab, and is on the bar in turn-based combat.
>
> A druid has Wild Shape from level 2 (Abilities): you take the shape of a beast picked in Inventory → Sheet, a wolf to begin with, and fight with its HP, AC and attack instead of yours. You can't cast while in it, and you return to your own shape when its HP run out (what's left of the blow is yours to take) or when you choose Own shape.
>
> Short rest (the Sheet tab) spends hit dice to heal, a die plus your Constitution modifier each, and brings back what a short rest restores; a sleep is a long rest. If your persona's card has a sheet for the Engine's 5e ruleset, it's taken into each world once: class, level, race, background, abilities, max HP, skills and the spells Wanderworld can play. Change anything afterwards as you like; the Sheet tab has a button to take it from the card again. A companion with such a sheet on their character card fights by it (class, max HP, spells) unless you choose a class for them. Settings → Inventory → 5e rules turns this off.
>
> Worn magic from the SRD is known by its name, like weapons and armour: a Ring of Protection (+1 AC and saving throws), Bracers of Defense (+2 AC with no armour or shield), an Amulet of Health (Constitution 19), Gauntlets of Ogre Power (Strength 19) and others. A potion heals by its dice: a Potion of Healing is 2d4+2, and any description with dice and HP in it (+2d4+2 HP) is rolled when it's used. A beaten creature that carries money (a bandit, a goblin or hobgoblin, an orc, a puglin, a skeleton, a ghoul, a witch, a wizard, an imp, a troll, a minotaur, a dragon, and others like them) has pocket treasure on it when you search it: coin, sometimes a potion, rarely a magic item.
>
> More to do in a fight (Settings → Inventory → 5e rules), on the bar in turn-based combat, as buttons in the Sheet tab, and on number keys: Shove (your Athletics against the creature's; it's pushed back and knocked down), Grapple (the same contest; it's held where it is for a while), Help (a companion's next attack has advantage), Hide (your Stealth against what the creatures near you notice; hidden, nothing comes for you and your next attack has advantage, until you attack or cast) and, with two light weapons equipped, an Off-hand attack as a bonus action. Ready (Moves) holds your attack: it goes off by itself at the first creature that comes within reach in the next six seconds, or before your next turn. Shield and Counterspell, added to your sheet from the SRD's list, cast themselves when they'd help, once every six seconds.
>
> Aiming: in turn-based combat, or with your weapon drawn in real time, tap or click a creature or a companion to aim at them. A ring marks them: red for a creature in reach of what you fight with, grey for one out of range, green for a companion. Your attacks and spells then go for that creature whichever way you face, a healing spell mends that companion instead of you, and anything too far away says Out of range and costs nothing. Tap them again, or yourself, to stop aiming.
>
> In a fight there's also a row of buttons, Abilities, Moves and (on a touch screen) Spells: each opens to what it holds, with a Back button, and a kind with nothing in it isn't shown. Where combat is turn-based, a button's letter says what it takes of your turn: (A) an action, (B) a bonus action; a number beside it is the spell slot's level or how many uses are left.
>
> Item stats are written in square brackets in a description, and only what's inside them is read: A notched blade with a pale blue glow. [1d8 slashing damage, +1 to attack]. A weapon's block can say its dice and kind of damage, +N to attack, Range N, finesse and light; something worn, +N AC or +N of any stat on your sheet; something used up, +N HP, +N Mana or dice of HP; a tool, +N gathering. A weapon's block can also say two-handed, versatile and its dice in both hands (versatile 1d10), reach (a swing lands a pace and a half further off), thrown and a number of metres (it's thrown at what's out of reach of a swing, by Strength) and heavy (halflings and gnomes swing it at a disadvantage). An item with no block goes by its name. The Inventory window has the whole list behind the (i) at its top, and the Lore window has the same for lorebook keywords.
>
> +5 Max HP raises a stat's maximum: while the item is worn, or for good when it's used up. A used-up item changes any number on your sheet for good: +15 HP mends, +1 Souls adds to a stat of your own that has no maximum, +1 Strength raises it. The six abilities answer to str, dex, con, int, wis and cha wherever a stat is named.
>
> What you carried before this was converted once: its loose stats were moved into a block. Things the game adds to your bag are given the slot they're worn or held in. Quartermaster's tracker is told the format, so a new item from the story can have stats, while one that has a block is left alone (Settings → Inventory → Items).
>
> Creatures use tactics and cover (Settings → Inventory → 5e rules): of the bandits, some close in, some shoot and some cast, and goblins, hobgoblins, gnolls, kobolds, puglins and skeletons are fighters or archers, each always the same one. One that shoots or casts keeps its distance, backs off when you crowd it, and puts a tree or a boulder between you where there is one. A caster chooses its spell: an area spell when you stand together, a hold now and then, sometimes its strongest, and it heals itself when badly hurt; its greater spells run out for the fight. Taunts and cries in fights (Settings → Inventory → 5e rules) has creatures and companions say things now and then, and the AI can write those lines. In turn-based combat, the AI can choose each creature's move from the moves it really has; it waits a few seconds for an answer, then the creature does what its sort does.
>
> People can't be struck unless you turn on "Blows can land on people" (Settings → Inventory → Combat). Then a blow on someone is rolled like any other, they remember it for good and become your enemy, whoever saw it remembers, and at 0 HP they lie out cold for a couple of minutes before getting up. Nobody dies. In real-time combat they fight back ("People you attack fight back", on to begin with): they swing their class's weapon or cast its spells at you until they're down to a third of their HP, you go down or get well away, or you've left them alone for most of a minute.
>
> At 0 HP you go down. Then, as Settings → Inventory → Combat says, you come to where you fell with 1 HP, wake at home with half, or stay down: lying where you fell while the chat and the narration carry on, until you press Respawn at the top of the screen. If you're ever stuck, down or otherwise, Menu → Settings → Debug has a Respawn button that puts you at your door on your feet. Nothing is lost, unless you set a defeat to cost a quarter of your money or your experience towards the next level. Undefeatable, on the same page, keeps your HP, mana and other resources at their maximum.
>
> A creature you beat lies where it fell for a few minutes (a setting; 0 keeps it). Stand at it and the prompt says Harvest for an animal (hide, meat and the like go into your inventory, and the body goes) or Search for an outlaw (what they carried). You can also carry something beaten: stand at it and the chat window has a Carry button; you walk slowly under it, and the prompt puts it down again. Settings → Inventory → Combat has a button that clears everything lying about. What you beat stays gone for some days (a setting).
>
> Combat can also be turn-based: a fight stops the clock for those in it, everyone rolls initiative, and they act in that order. A fight begins the moment a creature starts coming for you, before it can land anything. Its Stealth is rolled against your passive Perception (10 plus your Wisdom modifier), and if you don't notice it you're surprised: you and your companions lose your first turn.
>
> On your turn, a circle on the ground shows how far you can go: anywhere inside it, and back again, as often as you like, but not past it (nine metres from where the turn began). You have one action (Attack, Cast a spell, Dash, Disengage, Dodge, or use something you carry by its hotkey) and one bonus action (a spell cast as one, such as Healing Word); then end your turn with T or the bar's button. Dash doubles the circle for the turn. Dodge has every attack on you rolled twice until your next turn. Walk out of a creature's reach and it gets one strike at you as you go, an opportunity attack, unless you took Disengage. Creatures with a bow or spells use them from where they stand.
>
> Inventory → Sheet → Your class is optional: a fighter has Second Wind and, from level 2, Action Surge, and more attacks for one action from level 5; a rogue from level 2 can Dash or Disengage as a bonus action; a barbarian can Rage. How many actions, bonus actions, attacks and metres a turn gives are numbers in Settings → Inventory → Combat: 0 leaves each to the rules, anything else is yours. Companions and creatures take their turns by the same rules, and a bar along the top shows the order, whose turn it is and what you have left. Leave the fight breaks it off. With "Turn-based: spells use slots" on (Settings → Inventory → Combat), a spell is cast with a spell slot of its level or higher, as the 5e SRD has it (a full caster's slots for your level, back after a sleep), and mana is left alone.
>
> No AI call is made in a real-time fight. Combat can also be set to A narrated moment (when a creature reaches you, or you press Attack with one in reach, the game rolls one exchange of blows at once and the AI tells it as rolled; then the creature holds off a few seconds) or to A scene (the meeting opens a scene chat, with your stats, and the creatures leave you alone meanwhile).

After (12 paragraphs, 2158 characters):

> Fights are off at first. Set Settings → Inventory → Combat → "How fights are played", then Settings → Creatures → Behaviour → "When you're near" to "Come for you": hostile creatures attack only then. Towns, inns and cottages are safe at first ("Where people may confront you").
>
> In real time, F attacks, Q blocks, R dodges, X draws your weapon and Z casts the ready spell. On a touch screen, the Combat button swaps the bottom buttons for Attack, Block and Dodge.
>
> A block makes attacks on you roll twice, the worse counting, for about a second. Nothing lands on you mid-dodge. Your blow lands on whatever is in front of you and in reach.
>
> A blow is a d20 plus your Strength modifier, proficiency and weapon bonus, against AC; a 20 rolls the damage dice twice. A bow, crossbow or sling shoots when nothing is in reach: 24 metres unless its description says Range.
>
> In turn-based fights, or with a weapon drawn, tap a creature to aim at it. The number keys 1 to 0 are hotkeys, set in Inventory → Hotkeys.
>
> Turn-based: the clock stops and everyone acts in initiative order. If a creature's Stealth beats your passive Perception, you and your companions lose the first turn.
>
> Your turn has a circle to move in (9 metres; 18 on a horse), an action and a bonus action. End it with T or the bar's button. On a desktop the bar has Attack and Cast; "Leave the fight" ends it.
>
> Dash doubles the circle; Dodge makes attacks on you roll twice until your next turn. Leaving a creature's reach gives it one strike a round, unless you Disengage.
>
> Companions fight in real time by their 5e class (Inventory → Sheet → Your companions). At 0 HP they're back up within a minute. Nobody dies.
>
> People can be struck only with "Blows can land on people" on. They hold it against you for good and, in real time, fight back.
>
> A real-time fight calls no AI unless "The AI writes fight talk" is on: one short call a line. "Turn-based: AI chooses moves" is one call a creature's turn. If a call fails, the game's own stands in.
>
> "A narrated moment" rolls one exchange and the AI tells it. "A scene" opens a scene chat. Creatures hold off 10 seconds after a world loads, and 4 after you arrive below ground.

## Where the 52 "Moved to Help" details went

Placed: 38. Placed in part (the main point kept, a detail dropped): 9. Already in Help: 0. Left out: 5.

| # | Detail (setting) | Where | Note |
|---|---|---|---|
| 1 | Frame rate limit: No limit still stops at the refresh rate | Settings, para 5 | placed |
| 2 | Resolution: 4K and 1080p | Settings, para 5 | in part: "a lower Resolution helps most"; the 4K arithmetic left out |
| 3 | Detailed trees out to: costliest row | Settings, para 5 | in part: "helps most"; "never past the draw distance" left out |
| 4 | Weather: fixed choices stay; view distance | Making a world, para 8 | in part: the view-distance remark left out |
| 5 | Seasonal colours and snow: what each season looks like | Making a world, para 10 | placed, shortened |
| 6 | Season: a fixed choice holds | Making a world, para 9 | placed |
| 7 | Seasons change: order, no season is summer | Making a world, para 9 | in part: "Off: stays as Journal → World sets it" left out |
| 8 | A season lasts: 1 to 999; a day is 20 minutes | Making a world, paras 7 and 9 | in part: the 1 to 999 range left out (the slider shows it) |
| 9 | Places you're beside: 4 to 20 metres | The chat window and places, para 4 | placed |
| 10 | New regions can have a purpose: off | Factions and regions, para 4 | in part: "a waiting purpose is dropped" left out |
| 11 | New regions get their own land: quests, home | Out in the country, para 6 | placed |
| 12 | Standing sets their prices: selling the other way | Factions and regions, para 3 | placed |
| 13 | Hostile: their guards attack: off | Factions and regions, para 3 | placed |
| 14 | Travel by road: party and animals come | Out in the country, para 7 | placed |
| 15 | Coaches: half the trouble, drop at the inn | Out in the country, para 7 | placed |
| 16 | Townsfolk use the base avatar: you either way; Look card overrides | Your look, paras 3 and 10 | placed |
| 17 | The AI words their asking: its connection | Your party, para 3 | placed |
| 18 | They move about in a fight: off | Your party, para 4 | placed |
| 19 | Personal limits use up the total: worked example | What people remember, para 4 | placed |
| 20 | Genders intro: who it applies to, per world | Making a world, para 4 | placed |
| 21 | The AI writes quests: when calls happen, slow calls | Quests, para 5 | placed |
| 22 | How often work is offered: same answer the same day | Quests, para 6 | placed |
| 23 | Tell the AI what you're wearing: Feed setting, where it goes | Inventory, para 2 | placed |
| 24 | The AI stocks shop shelves: when, connection, fallback | Gathering, crafting and shops, para 9 | placed |
| 25 | Haggling: thresholds | Gathering, crafting and shops, para 6 | in part: "narrated with AI moments" left out |
| 26 | When your HP runs out: no home | Fight display and defeat, para 4 | placed, corrected: you wake in the square, not "by the market" (the code's comment says market; the line it shows names the square, `main.js` 13937-13990) |
| 27 | Those who beat you stay over you: needs Real time or Turn-based; Undefeatable overrides | Fight display and defeat, para 6 | placed; Undefeatable is implied (it tops the sheet up, `main.js` 9550-9554, so you never reach 0 HP) |
| 28 | What a defeat costs: rounded up | Fight display and defeat, para 5 | placed |
| 29 | Spells use slots: the slot table | Spells, classes and abilities, para 6 | in part: the first two levels, then "and so on" |
| 30 | Attacks per action: by class and level | left out | the setting's own line already says "one, or more from level 5"; the class list is reference, not something a player acts on |
| 31 | Metres you can move: barbarian and monk | left out | same reason as 30 |
| 32 | Opportunity attacks: once a round | Fighting, para 8 | placed |
| 33 | Creatures use 5e SRD numbers: the matches | Creatures in a fight, para 1 | in part: the exceptions (cattle, alpaca, shiba) kept, the list of matches left out |
| 34 | Creatures shoot and cast: who uses what | left out | a list of a dozen creatures and weapons; one example kept in para 2 |
| 35 | 5e proficiency and armour: +2 to +6, shield, finesse | Your sheet, para 10 | placed, corrected (finesse list) |
| 36 | Item descriptions set stats: +1 in a name | Your sheet, para 9 | placed |
| 37 | Kinds of damage matter: examples | Creatures in a fight, para 2 | placed, one example |
| 38 | The AI writes fight talk: fallback | Fighting, para 11 | placed |
| 39 | AI chooses moves: shared call, fallback | Fighting, para 11 | placed (fallback); "shares the fight-talk call" left out |
| 40 | Creatures' special attacks: examples; off stops holds | Creatures in a fight, paras 2 and 8 | placed, one example |
| 41 | Shield and Counterspell react: when | Spells, classes and abilities, para 11 | placed, with the level 3 limit added |
| 42 | Name and HP over heads: ten at most; fades near the camera | Fight display and defeat, para 1 | placed (ten); the fading left out |
| 43 | Bigger monsters: sizes; changing recounts | Out in the country, para 5 | placed; the size fractions left out |
| 44 | A separate call for each speaker: off | AI, and what it costs, para 4 | placed |
| 45 | Picture style: `{style}` in the template | left out | it belongs to the Illustrate window's own template editor, which explains its fields |
| 46 | Illustrate: this place only: off gives eight lines | AI, and what it costs, para 7 | placed |
| 47 | Illustrate: describe it first: AI line, not indoors | AI, and what it costs, para 7 | placed (indoors); "written by the AI when arrivals use it" left out |
| 48 | Token use intro: what each call sends | AI, and what it costs, para 3 | placed |
| 49 | Help it reads: four characters a token; world questions send no Help | left out | the second half is false (see below); the first is a conversion no player needs |
| 50 | Debug intro: no key; scenes not listed | AI, and what it costs, para 9 | placed, corrected: the scene-planning call is listed, only a scene's own replies aren't |
| 51 | Keys: which can't be changed | Getting about, para 6 | placed, with the number keys added |
| 52 | AI status, not loaded: set lines until restart | Making a world, para 11 | placed |

## Statements corrected

Each was checked in `packages/wanderworld/src/` unless another path is given.

1. **All of Help is "about 13,000 tokens"** (`help.json` assistant body 7). It was about 22,600; after this rewrite it is about 9,200 (measured by the check script through `help.js` `helpFor`). `settings.json` 846 still says 23,000.
2. **Quartermaster "0.1.35 or later" and "0.1.37 or later".** No version is checked anywhere; `manifest.json` names no Quartermaster version. The code tests for features in Quartermaster's status (`inventory.js` 12, 104) and needs the Inventory setting on (112). The numbers are gone.
3. **"Without Quartermaster there's no button."** The Inventory button shows with the character sheet on too (`hud.js` 4680-4682; `main.js` 453, 681), and the sheet is on at first (`settings.js` 168). Help now says only Items and Quartermaster need the package.
4. **"Each setting has an (i)… point at it to read".** Pointing gives only the browser's tooltip; tapping opens the line and keeps it (`ui.js` 150-161; `hud.js` 1497-1527). Help says "tap".
5. **Fights start once you pick Real time.** Hostile creatures fight only when "When you're near" is "Come for you", and it starts as "Square up to you" (`settings.json` 519; `settings.js` 345). Help now names both settings as the way to start fighting.
6. **Spell attack "d20 + 2 + your Intelligence modifier", save "10 + your Intelligence modifier".** The code uses proficiency plus the class's casting ability, and a DC of 8 + proficiency + that modifier (`combat.js` 942, 689, 916; `main.js` 9737, 11238). The comments at `combat.js` 679 and 895 are stale too.
7. **A rescued captive is escorted.** Help's "Free them, then tell the person who asked" was right; the captive says they'll find their own way home (`questplay.js` 556-565; `quests.json` 5; `quests.js` 375). Kept as written.
8. **Wolves "run from you"** (Getting about 5). Wolves are hostile; deer and foxes run (`animals.js` 47-51; `herd.js` 387).
9. **"A shop that's shut for the night doesn't trade."** Shops close only when they have hours, from lore (`ww:closed`) or the assistant (`main.js` 7277-7279, 14622).
10. **Finesse weapons "dagger, rapier and shortsword"** (Settings' moved detail). The SRD list is dagger, dart, rapier, scimitar, shortsword and whip (`srd.js` 2697-2761).
11. **"Graphics, controls, sound and what's shown on screen belong to each device."** Keys and walk and run speed are shared with your worlds (`settings.js` 72-73, 195, 481-523). Help says "most of Controls" and "keys included" go with your worlds.
12. **"Clear chat… (it asks twice)."** It asks once more: the first tap shows "Clear it all? Tap again" (`hud.js` 4300-4311). Help says "tap twice".
13. **Companions at 0 HP are "out of the fight for a while".** Without death saves they are out for 45 seconds and get up with half their HP (`main.js` 13132-13143). Help says "back up within a minute".
14. **Plead "against DC 10 plus the strongest one's challenge rating".** Each plea adds 2, Animal Handling is used only when none of them can talk, and the mindless can't be pleaded with (`main.js` 14251-14371). Help names Plead, Wait and Struggle and leaves the roll to the card.
15. **"Questions about your world send no Help"** (Settings' moved detail). A question worded "how do", "can I", "what is" and the like sends Help whatever it is about (`assistant-context.js` 49-51). Help says "for how-to questions".
16. **"Scenes aren't listed" in Debug** (Settings' moved detail). The call that plans a scene is listed (`server.mjs` 3524); a scene's own replies come from Marinara and aren't logged.
17. **Escape** was described only as "leaves". It closes the window in front first (info card, Look card, panel, noticeboard, whichever is on top), then ends a talk, stands you up or dismounts (`hud.js` 5026-5047; `main.js` 15392-15396).
18. **Notices** had no description. They fade after 4 to 14 seconds by length, unless sent as advice you must act on, which is mostly failures (`hud.js` 5476-5489).
19. **Turn-based Attack and Cast on a desktop** were missing. The bar shows them when the screen isn't a touch screen; Cast only with spells to show (`hud.js` 5286-5294).
20. **Creatures holding off** after a load or arriving below ground were missing: 10 seconds and 4 seconds (`main.js` 1106-1109, 1177, 8063).
21. **A cave's way in over gathering beside it** was missing: the cave hides the gathering prompts in its reach (`interactions.js` 218, 223).
22. **Quality and Measure** were missing (`settings-screen.js` 79; `quality.js` 6-52; `measure.js` 11, 57-60).
23. **The fishing rod needs flint** (Gathering 5 lists branch, flint and fibre for all three first tools). The rod is branch and fibre only (`pack.js` 941-966). Help now lists the three materials for the three tools together, without saying each needs all three.
24. **Each chop "may give a piece of wood", two on a good roll.** Two pieces only with a tool that adds to the roll (`gather.js` 101).
25. **"Doors and bars don't lock yet"** and other "yet", "now" and "as before" phrasing: removed.

The five that matter most: 5 (how a fight starts), 3 (the sheet without Quartermaster), 6 (spell numbers), 1 (the Help token figure), 9 (shops at night).

## Kept but not verified in code

About 95 statements were checked in code (three read-only passes over `combat.js`, `conditions.js`, `grapple.js`, `sheet.js`, `srd.js`, `input.js`, `hud.js`, `main.js` and the rest, plus my own checks). These were kept from the old text, or from setting explanations, without a check of their own:

- People who know you and don't dislike you say yes to moving in or coming round; family and partners don't drift apart.
- Someone from another region who joins you comes wherever you go.
- Anthro bodies have no hats, helms, footwear or hair styles; tusks, horns, tails and beards can go on anyone.
- The smith's iron tools have "+2 gathering".
- SRD magic items and a Potion of Healing work by their names (stated in `hud.json` 239, the Inventory (i) text, not traced in code).
- What winter, autumn and spring look like, and that snowy highlands are always under snow (from the Settings text).
- Load world saves the current world first; Save world reports a save Marinara rejected.
- More things to ask "says roughly what it costs" before each memory request.
- "Narrator for scenes lets a scene start with nobody else there" (from `settings.json` 779).
- "Give up" drops a quest (the old text: "keeps it in the Journal, given up").
- Bandits, witches and wizards use no AI (the old text; `people.js` 413 shows they are nobody's character).
- The Commands list in the chat window lists the commands (`hud.js` 4152 draws it from `interactions.js` 166-177, which leaves out `/use`).

## Structural recommendations (need a code change)

Applied in the JSON only as far as the sections allow: six titles change ("People, relationships and your home", "Your party and your animals", "Making a world, time and seasons", "Spells, classes and abilities", "Creatures in a fight, conditions and holds", "Out in the country: creatures and regions"), and topics move between existing sections.

1. **Give Graphics its own section.** The speed tips now sit in "Settings, and where things are", which `helpFor` always sends first to the assistant. A "Graphics and speed" section would keep that first section short.
2. **Give "Time, weather and seasons" and "Creatures" their own sections.** They now ride in Making a world and Out in the country because no better section exists.
3. **Merge Strangers into People, Dungeons into Caves, and The chat window and places into Talking.** Each is two to four short paragraphs on the same topic as its neighbour.
4. **Split Shops out of Gathering, crafting and shops**, and move it next to Your sheet, items and money.
5. **Reorder:** Settings first in the window too (it is 10th; the assistant already gets it first); then Getting about, Talking, People, Your party, Your look; the fighting group together as Fighting, Creatures in a fight, Fight display, Spells; Gathering after it.
6. **Rename the section ids** to match the new titles (`people`, `party`, `makeWorld`, `abilities`, `holds`, `travel`), so a translator sees what each holds. That changes catalog keys.
7. **Add `help.commands.use`** in `interactions.js` so the chat window's Commands lists `/use`.
8. **Catalogue the labels that are written in code**, so Help can be checked against them and translated: "Undo these changes", "Draft ww: keywords", "Not in use", "Go in", "Go further down", "Go back up", "Leave", "Any work going?", "Change how they look" (in `main.js` and `hud.js`) and the whole Illustrate window ("Have the AI rewrite the prompt before painting", `illustrate.js` 319).
9. **Update `settings.assistantHelp.explain`** to "about 9,000 tokens" when this is applied.

## Missing from Help

I couldn't write these from the code with confidence:

- A first-steps paragraph: what to have in Marinara before New world (a persona, at least one character card, a connection), and what the game does with none of them.
- How to open Help itself, and the Credits, from the game.
- What experience is for beyond levels, and how a new character first gets money.
- What happens on a phone when the bar is folded behind ☰ and the chat window is closed: where Scene, Shop and the gathering buttons go.
- Which features a world with no AI connection loses, in one place.

## Left alone

- `help.keywords.*` (the keyword guide's explanations, group titles, the "on" lines and the checker's messages): already short and read as reference; none was found wrong. `help.keywords.creatures.monster.does` lists the creatures with bodies (wolf to alpaca); I didn't check that list against the code.
- `help.commands.*`: one line each, already plain.
- `help.credits.*`: licence wording; no change.
- `help.keywordPrompt.body.1`: reordered only ("give it, with your lorebook, to Professor Mari or any assistant").

## Writing guides used

- **ux-writing:** one term for each thing throughout (shop, creature, Marinara, Off, "at first" for defaults); "If the heading explains it, the intro is redundant", which cut every opening that restated a section's title.
- **clarify:** answer the question the reader has at that moment ("how do I start a fight?", "what does it cost?"), and say what to do, not only what happens. It's why each section now opens with the action.
- **distill:** "Cut every sentence in half, then do it again", with its limit, never remove what a user needs to decide. Costs, defaults, what needs Quartermaster and what can't be undone were kept wherever they were cut around. Its progressive disclosure is why lists the screen shows (every option, every creature) were dropped.
- **docs-writing:** common task first, then options; say each fact once, in the section that owns it; UI labels exactly as the app shows them; its ban list (just, simply, "allows you to") and its accuracy table, which is why every kept claim was traced to code or listed above as unverified.
- **declauding (principles only, per `AGENTS.md`):** no staged reveals, no em-dash asides, no forced lists of three, actor as subject. Its linter was not run on locale text; I did run it on this file.

## The check script

`check.mjs` in the session's scratch folder confirmed: every key in the JSON is a real key or a real section's body; every `ww:` keyword and every `/command` in today's Help is still in the proposed Help (none missing); no single-line key changed, so no `{{name}}` was at risk; every quoted label and every part of a written path (Settings → …, Journal → …) is in a catalog, except ten that exist only as text in the code (listed in recommendation 8). It also found no em or en dashes and none of "simply", "just", "Engine", "vendor", "now", "since". It wrote the whole proposed Help as one text file, which I read top to bottom and fixed (the Look card's "Look beside them in the Menu" was wrong for anyone but you; "Commands lists every command" was false; Undefeatable read as HP only).
