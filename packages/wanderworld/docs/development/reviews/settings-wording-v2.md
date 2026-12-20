# Settings window: proposed wording, version two

This replaces the first pass (`settings-wording.md` and `.json`). It keeps that pass's corrections of fact and your wording picks, and cuts every line of the window to what a player needs. Nothing in the game has changed. `settings-wording-v2.json` maps each key to its proposed text and is the full record; it includes the first pass's changes that survive, rewritten to this bar.

## Numbers

- **Lines reviewed:** all 949 lines in `src/locales/en/settings.json` (the file has grown since the first pass counted 790).
- **Lines changed:** 358. 338 get shorter and 20 get longer. The longer ones are mostly labels that now say what they are ("Ground" to "Ground detail", "Combat" to "How fights are played").
- **Characters, whole window:** 77,878 now, 32,387 after (58% fewer). The 358 changed lines go from 68,906 to about 23,400.

| Tab | Lines | Changed | Characters before | After | Change |
|---|---|---|---|---|---|
| Display | 109 | 29 | 4,565 | 2,494 | −45% |
| Controls | 46 | 16 | 1,510 | 1,009 | −33% |
| World | 161 | 62 | 12,270 | 5,532 | −55% |
| People | 104 | 47 | 10,195 | 4,310 | −58% |
| Quests | 29 | 17 | 3,411 | 1,325 | −61% |
| Inventory | 166 | 110 | 29,468 | 8,278 | −72% |
| Creatures | 106 | 20 | 5,355 | 2,710 | −49% |
| AI | 103 | 36 | 5,899 | 3,242 | −45% |
| Token use | 12 | 8 | 1,183 | 624 | −47% |
| AI assistant | 4 | 3 | 740 | 233 | −69% |
| Debug | 94 | 9 | 2,681 | 2,031 | −24% |
| Help | 7 | 0 | 558 | 558 | 0% |
| Credits and shared readouts | 8 | 1 | 43 | 41 | −5% |

Lines over their budget, as the check script measures them (a `{{name}}` counts as two characters):

| Line type | Budget | Over now | Over after |
|---|---|---|---|
| Tab and sub-tab titles | 18 | 0 | 0 |
| Group and small headings | 28 | 6 | 0 |
| Labels | 32 | 57 | 0 |
| Options | 24 | 5 | 0 |
| Section and sub-tab intros | one sentence, 110 | 24 | 0 |
| Toggle, slider and number explanations, group notes | 110, or 110 plus one short sentence (55) | 124 | 0 |
| Choice explanations | lead 80, then up to 60 a clause | 30 | 0 |
| Hand-built rows and readouts | 32 for buttons, 60 for tooltips and placeholders, 110 for notes | 24 | 2 |
| **All** | | **270** | **2** |

## Twenty before-and-after pairs

Long "before" lines are cut short here; the character count is for the whole line.

| # | Key | Before | After | Characters |
|---|---|---|---|---|
| 1 | `paintSlow.label` | Draw slower while a picture is painted | Slow down while making a picture | 38 → 32 |
| 2 | `factionTalk.label` | Their people won't talk when Hostile | Hostile: their people won't talk | 36 → 32 |
| 3 | `turnBonus.label` | Turn-based: bonus actions each turn (0: by the rules) | Turn-based: bonus actions | 53 → 25 |
| 4 | `defeatCost.option.xp` | Your experience towards the next level | Experience to next level | 38 → 24 |
| 5 | `animalSizes.option.off` | Never (all the usual size) | Off | 26 → 3 |
| 6 | `section.people.genders.intro` | How many of the people the game or the AI makes up are men, women, or a third gender you name. Lore comes first: a gender set by a … | Defaults for new worlds: how many made-up people are male, female or your own gender. | 465 → 85 |
| 7 | `section.world.regions.intro` | The regions beyond home: what land each one is, who lives there, and how you get between them. By the game's own rules; only "The AI … | The land, people and travel of the regions beyond home. | 285 → 55 |
| 8 | `section.people.memory.intro` | Each person remembers what they saw, heard or were told. The game keeps these itself, so remembering costs nothing. Sending memories to the … | Keeping memories is free; sending them to the AI costs tokens. | 306 → 62 |
| 9 | `interiors.explain` | On: you can walk into furnished rooms (still unfinished). Off: a door shows who's inside. | Go into furnished rooms. Off: a door shows who's inside. | 89 → 56 |
| 10 | `regionFolk.explain` | On: each region beyond home has its own people, made the first time you arrive: someone at its inn, shops, smithy, temple, hall and farms, … | Made when you first arrive and kept with the world. Off hides them without deleting them. | 482 → 89 |
| 11 | `designLooks.explain` | On: the AI designs the built-in body of each character and your persona from their card: body, race, build, face, skin, hair, eyes and … | Body, face, hair and clothes for each character and your persona. One AI call each, once a world. | 502 → 97 |
| 12 | `memoryTold.explain` (slider) | One total, split evenly between the people the AI is speaking for. Now {{count}}: one person gets {{count}}, two get {{half}} each, three … | Now {{count}}, shared: one person gets {{count}}, two {{half}} each, three {{third}} each. Each memory adds 30 to 60 tokens a reply. | 282 → 132 |
| 13 | `monsterRespawn.explain` (slider) | Real minutes of play. At 0 the monsters a world starts with are all it has until it's counted out again (a change in the sliders above does that too). | Real minutes of play. At 0, a world keeps the monsters it started with. | 150 → 71 |
| 14 | `fights.explain` | How fights are played. Off: nothing can be hurt, and hostile creatures only see you off. Real time: F swings, Q blocks, R dodges, and X … | Off: nobody is hurt, and hostile creatures only see you off. Real time: F attacks, Q blocks, R dodges. Turn-based: the clock stops and everyone acts in turn. A narrated moment: the game rolls one exchange and tells it. A scene: the meeting opens a scene chat. | 1,960 → 259 |
| 15 | `defeat.explain` | What happens at 0 HP. Come to where you fell: you get up there with 1 HP, and whatever beat you has backed off. Wake at home: you wake at … | Nobody dies for good. Come to where you fell: up with 1 HP. Wake at home: at your door with half your HP. Stay down until Respawn: lie there until you press it. | 418 → 160 |
| 16 | `nameplates.explain` | Over each creature and person in a fight: their name, an HP bar that goes from green to yellow, orange and red as they're hurt, and a mark … | Name, HP bar and conditions over each fighter. Tap one for its card. Sometimes: only when hurt, aimed at or taking a turn. | 761 → 122 |
| 17 | `questsAi.explainNoBuiltIn` (variant) | On: one AI call writes each quest, all its stages at once, from the people, places, creatures and items here, so it fits your world and … | Fits each quest to your world and lore, with at most {{max}} open. One AI call each, and no quest if it fails. | 473 → 110 |
| 18 | `memories.explainAllAll` (variant) | On: each person remembers what was said near them and who they spent time with (every one), and separately what mattered, like a scene … | Each person remembers everyday things and what mattered, all of it. | 243 → 67 |
| 19 | `group.deep.note` | A cave's mouth can lead down into the rock: winding passages and chambers, a cavern with pillars and a pool, and further down dungeons and … | Caves can lead down to caverns, dungeons and strongholds. You leave the way you came in. | 310 → 88 |
| 20 | `victorsStay.explain` | Only with "When your HP runs out" set to Stay down until you choose. On: what beat you stays near you instead of drawing off, and isn't … | With "Stay down until Respawn", they stay by you, and a card offers Plead, Wait or Struggle. | 1,194 → 92 |

How the cuts were made, in the order you gave:

1. Explanations no longer repeat the label, the option names or the layout. "On:" leads are gone, and no row that hangs under its parent says "Needs X on". A "Needs" stays only where the row does not hang under what it needs (**Creatures grab and hold** and **Vines catch your legs** need **Conditions can land on you**; **AI describes regions you enter** needs **AI moments**).
2. Rules detail, numbers and examples that Help already has were dropped. What Help lacks is listed below under "Moved to Help".
3. "Off:" stays only where Off does something a player would not guess (the snowy ground stays, quests pause in the Journal, people are hidden but kept).
4. Paths to other Settings tabs are gone. A setting in another tab is named by its label where the player must act on it. Paths stay for other windows (**Journal → Map**, **Journal → Edit people**) and in two places where the player has to go and change something: the Shops intro (**Settings → World → Shops**) and the last token tip (**Settings → Debug**).
5. Costs are stated once, at the end, in one form: "One AI call each", "A few words a call", "Each memory adds 30 to 60 tokens a reply".

## Still over budget

| Key | Why it stays long |
|---|---|
| `settings.row.regenerate.warning` | It confirms a change that cannot be undone. It has to say what is rebuilt, what is kept (people, relationships, party, notes, lore), that you start at the square, and that it cannot be undone. Three short sentences, 120 characters. |
| `settings.row.help.keywords` | Left as it is. It opens the keyword list in the Help tab, which is Help's own long-form reference, and it defines the words a lorebook key may use. |

## Moved to Help

Detail cut from a setting that Help does not have yet. Each item names the setting it came from, so a later step can add it to the right Help section.

- **Frame rate limit:** No limit still stops at the screen's own refresh rate.
- **Resolution:** on a 4K screen, 1080p is a quarter of the work; it never draws more pixels than the screen has.
- **Detailed trees out to:** detailed trees cost more to draw than anything else; never further than the draw distance.
- **Weather:** any choice other than Changing keeps that weather all the time; how far you can see in each kind is the same at every draw distance.
- **Seasonal colours and snow:** what each season looks like. Winter: snow on trees, bushes, stones, roads and streets, no grass or flowers, drifts under the trees. Autumn: yellow, orange and red leaves, orange birches, dry grass, no flowers, pines stay green. Spring: cherry trees in blossom, the rest fresh green. The Season setting and snowy-highland regions decide which season shows. (Help has no season section at all.)
- **Season:** any choice other than "As this world has it" holds that season whatever the world says.
- **Seasons change:** the order (spring, summer, autumn, winter); a world with no season set counts as summer; seasons count the world's days. Off: the season stays as set in Journal → World.
- **A season lasts (days):** from 1 to 999; at the usual speed a day is 20 minutes.
- **Places you're beside count too:** the reach is from about 4 metres (roads) to about 20 (mountains) past the edge.
- **New regions can have a purpose:** with this off, every new region is countryside and hamlets, and a purpose waiting for a region is dropped.
- **New regions get their own land:** a quest can ask for a land first; a region's purpose is given either way; home is unchanged.
- **Standing sets their prices:** selling goes the other way (they pay you a fifth less when Hated, a fifth more when Honoured).
- **Hostile: their guards attack:** with it off, guards keep the peace and fight back only when struck.
- **Travel by road from the map:** your party and animals come along.
- **Coaches from inns:** a coach meets trouble half as often and drops you at the inn there.
- **Townsfolk use the base avatar:** you use the base avatar either way; their Look card can change anything their name and lore gave them.
- **The AI words their asking:** it uses the "Conversations and moments use" connection.
- **They move about in a fight:** with it off, in turn-based combat one who strikes still closes in.
- **Personal limits use up the total:** the worked example (a total of 20, three people, one with their own 10: off gives 7, 7 and 10; on gives 5, 5 and 10).
- **Genders intro:** these shares decide only people nothing else gives a gender (townsfolk left on Auto, people the AI invents); lore, cards and your own choices come first; each world keeps its own shares, set in New world and changed in Journal → World.
- **The AI writes quests:** calls are made only when a quest is wanted (the noticeboard is read, or you ask for work); a slow call falls back like a failed one.
- **How often work is offered:** asking the same person again the same day gets the same answer.
- **Tell the AI what you're wearing:** it is written as Quartermaster's own Feed setting says (Quartermaster → Settings), or as names with descriptions while that is Off; it goes with conversations, moments, scene plans and pictures.
- **The AI stocks shop shelves:** the call is made when you open the shop, on the "Trackers use" connection; if it fails, the game's own lists stand in.
- **Haggling:** the thresholds (15 or more takes a tenth off for the day and the shop pays a tenth more, 20 or more a fifth, 5 or less puts prices up a tenth); with AI moments on, it is narrated.
- **When your HP runs out:** with no home of your own you wake by the market.
- **Those who beat you stay over you:** it also needs fights set to Real time or Turn-based, and Undefeatable overrides it.
- **What a defeat costs:** a quarter of your money is rounded up.
- **Turn-based: spells use slots:** the slot table (two first-level at level 1, three at level 2, four first-level and two second-level at level 3, up to third-level slots).
- **Turn-based: attacks per action:** two from level 5 for a barbarian, fighter, monk, paladin or ranger; a fighter three from level 11 and four at 20.
- **Turn-based: metres you can move:** 12 for a barbarian from level 5 or a monk from level 2.
- **Turn-based: opportunity attacks:** once a round for each creature.
- **Creatures use 5e SRD numbers:** the matches (a stag is the SRD's elk, a fox its jackal, a husky its mastiff, the slime its gray ooze, the dragon its red dragon wyrmling, a witch its cult fanatic, a wizard its mage); cattle, the alpaca and the shiba keep the game's own numbers; people fight by their class either way; experience for a win is always the game's own.
- **Creatures shoot and cast:** who uses what (a bandit a light crossbow; goblins, puglins and skeletons shortbows; hobgoblins and gnolls longbows; kobolds slings; ogres, orcs, bugbears and lizardfolk javelins; a wizard Fire Bolt and Magic Missile; a witch Sacred Flame and Spiritual Weapon); rolled against your AC or saving throw, or a companion's AC.
- **5e proficiency and armour:** the proficiency bonus runs +2, +3 from level 5, up to +6; a shield adds 2; finesse weapons are the dagger, rapier and shortsword.
- **Item descriptions set stats:** a +1 in an item's name adds 1.
- **Kinds of damage matter:** a slime resists fire, cold and acid; fire can't hurt a dragon or an imp; a skeleton takes no poison damage.
- **The AI writes fight talk:** if a call fails, the game's own line is used.
- **Turn-based: AI chooses moves:** with "The AI writes fight talk" on, the same call gives the creature's line; if the AI is slow or fails, the creature does what its sort does.
- **Creatures' special attacks:** a witch strikes twice; a snake's, spider's, wasp's and imp's venom does more damage (Constitution save for half); a slime's touch burns with acid and a dragon's bite with fire. With it off, nothing grabs, holds or throws, whatever those switches say.
- **Shield and Counterspell react:** Shield casts when +5 AC would turn a blow; Counterspell when a creature casts at you.
- **Name and HP over heads:** at most ten plates at once; a plate close to the camera fades out.
- **Bigger monsters:** big is a quarter to two-fifths bigger and huge three-fifths to four-fifths; changing this, or the sliders above **New monsters every**, counts a world's monsters out again.
- **A separate call for each speaker:** with it off, one call writes everyone's lines with each person's knowledge kept apart inside it.
- **Picture style:** the style's words go in at `{style}` in Illustrate's template, or at the end, and what the style keeps out is sent with it.
- **Illustrate: this place only:** with it off, Illustrate gets the last eight lines, whatever they are.
- **Illustrate: describe it first:** the AI writes that line when arrivals use the AI; not used indoors.
- **Token use intro:** each AI call sends the speaker's card, your persona, the lore active where you stand, the recent chat and their memories.
- **Help it reads (tokens):** about four characters a token; questions about your world send no Help.
- **Debug intro:** the log never holds a key; scenes aren't listed, as they are Marinara chats.
- **Keys:** the arrow keys, + and −, Esc, Enter and Tab can't be given another action.
- **AI status, not loaded:** until Marinara is restarted, people use set lines.

That is 52 items.

## Labels, titles and options renamed, and where the old wording is quoted

Change these together with the label. I searched `src/help.js`, `src/hud.js`, `src/main.js`, the other catalogs in `src/locales/en/`, `README.md` and `docs/` (not this folder). Renames with no quotes elsewhere are not listed; the JSON has them all.

| Old | New | Quoted in |
|---|---|---|
| Draw slower while a picture is painted | Slow down while making a picture | `help.js` 228 |
| Trees, plants and streets wear the season | Seasonal colours and snow | `README.md` 584 |
| Ground | Ground detail | `docs/PERFORMANCE.md` 116 ("Ground Simple") |
| People without a model | People without a 3D model | `docs/CONCEPT.md` 1371 |
| Vendors (World sub-tab) | Shops | `help.js` 202, 269, 270; `new-world.json` 41; `README.md` 615; `docs/CONCEPT.md` 965; comments in `hud.js` 2473, 2814 and `main.js` 14595 |
| Fall (season option) | Autumn | `journal.js` 1001 (the Journal's season picker); `main.js` 9443 (the chat line "it is fall"); `help.js` 262 ("summer and fall") |
| Wait between places told / Visits before a place is told again | Time between place descriptions / Visits before a place repeats | `main.js` 2198-2199 (comment) |
| Caves, dungeons and strongholds (group) | Caves and dungeons | `help.js` 99, 374; `README.md` 762; `docs/QUESTS.md` 204, 258, 419 |
| Which caves lead down | How many caves lead down | `help.js` 336 |
| Townsfolk use the new bodies | Townsfolk use the base avatar | `help.js` 180; `hud.json` 159 (`hud.look.olderNote`, shown to the player); `README.md` 81; `docs/AVATAR.md` 194; comment in `hud.js` 1096 |
| Design looks from their cards (AI) | AI designs looks from cards | `help.js` 167; `new-world.json` 65; `README.md` 94 |
| Default skins with underwear | Underwear by default | `help.js` 168 |
| They sit and lie down when you do | They sit and lie down with you | `README.md` 884 |
| Remember what you do, not only what you say | They remember what you do too | `help.js` 362 |
| Everyday / Lasting memories kept, per person | Everyday / Lasting memories kept | `help.js` 359 |
| After moments and replies (two options) | After replies too | `hud.json` 325 (`hud.sheet.trackAll`, the Sheet tab's own copy) |
| Combat (the fight mode setting) | How fights are played | Nothing quotes the label. The many "Settings → Inventory → Combat" paths name the sub-tab, which keeps its name. |
| Stay down until you choose (option) | Stay down until Respawn | `help.js` 326; `README.md` 858; `main.js` 13915 |
| Staying down: those who beat you stay over you | Those who beat you stay over you | `help.js` 326 |
| Turn-based combat uses spell slots | Turn-based: spells use slots | `help.js` 307; `hud.json` 387 |
| Creatures use the 5e SRD's numbers | Creatures use 5e SRD numbers | `help.js` 286 |
| An item's description is its stats | Item descriptions set stats | `help.js` 286 |
| Creatures use their special attacks | Creatures' special attacks | `help.js` 287, 317; `README.md` 794 |
| Creatures fight by their sort, and use cover | Creatures use tactics and cover | `help.js` 301; `README.md` 902 |
| Talk in fights: taunts, threats, cries | Taunts and cries in fights | `help.js` 301; comments in `main.js` 12390, 12416 |
| Shove, Grapple, Help, Hide and off-hand attacks | Shove, Grapple, Help and Hide | `README.md` 732 |
| Also over hostile creatures in sight | Plates over hostile creatures | `README.md` 838 |
| Real time: who's in the fight, at the top | Real time: fight list at top | `README.md` 845 |
| Show foes' exact HP | Show creatures' exact HP | `help.js` 324; `README.md` 846 |
| How often (bigger monsters) | How often monsters are bigger | none found (the hits for "How often" are other settings) |
| A separate call for each person who answers | A separate call for each speaker | `help.js` 234; `README.md` 416 |
| Engine default (three pickers) | Marinara default | `new-world.json` 54; `README.md` 1173; `docs/CONCEPT.md` 687 |

The three faction rules now read as one set: **Hostile: their people won't talk**, **Hostile: their guards attack**, **Hostile: their land isn't safe**. Nothing outside the catalog quotes the old names.

## What I took from each writing guide

- **ux-writing (Marinara Engine, impeccable):** "If the heading explains it, the intro is redundant. If the button is clear, don't explain it again." This drove the cut of every explanation that restated its label. Also one term per idea (Off, Shop, creature, Marinara), and naming the consequence on a destructive confirm (Regenerate). Set aside: error-message templates and empty-state onboarding, which this window barely has.
- **clarify:** help text must add value, not repeat the label, and answer the question a player has at that row ("What is this?", "What does it cost?"). Set aside: form-field advice.
- **distill:** "Cut every sentence in half, then do it again", say it once, and progressive disclosure: the rules live in Help, and the (i) line only orients. Its warning "never remove information users need to make decisions" kept costs, dependencies the layout doesn't show, and the irreversible warning. Set aside: the visual and layout advice.
- **cognitive-load:** at most about four items in a group. I cut the longest lists inside a line, such as the creature lists in **Creatures shoot and cast** and **Creatures' special attacks**, which named ten or more; a few lists of kinds (the seven lands, the kinds of built-in quest) stay, because the list is the explanation. Set aside: regrouping the tabs, which is layout, not wording (the first pass's "Beyond wording" still stands).
- **quieter:** nothing for text. It is about colour, weight and motion.
- **docs-writing (Marinara Engine):** its ban list (simply, just, "allows you to", hedges), "say each fact once" (Help owns the rules) and "UI labels exactly as the app shows them" (every quoted label matches its new text). Set aside: its Markdown, structure and screenshot rules, which are for guides.
- **declauding (this repository's copy, `register.md`, `exceptions.md`):** used only for principles that fit interface text: cut staging and significance words, no em-dash asides, no forced triads, put the actor in the subject. Per `AGENTS.md` I did not run its linter over the catalog or treat it as a gate. Its "Earned when" table justified the few contrasts I kept ("Off hides them without deleting them", where the player could fear data loss).

## Checks

A throwaway script (`check.mjs` in the session's scratch folder) confirmed for all 358 keys: each key exists in `settings.json`, the `{{name}}` values match the current line, every `ww:` keyword is kept, plural sets are rewritten whole, there are no em or en dashes, and no line uses "simply", "just" or "Engine". It then applied the JSON to a copy of the catalog and printed the window in screen order, which I read top to bottom and fixed for repeated phrasing (Graphics had "Fewer is faster" and "simple shapes" on four rows in a row; the touch-button rows all opened "Along the bottom").

What I checked in the code for lines whose meaning I changed: Auto smooth edges (`main.js` 574-577: on only at a pixel ratio of 1 or less without software rendering); **Detailed trees, rocks and plants** (`main.js` 791-803: the nature kit includes rocks); Always day or Always night stopping the clock (`main.js` 2062). Not verified, kept from the old text: that shadows off is faster, "up to four on one seat", the per-creature SRD matches, and the AI call counts.

Left as they were: the dead **ai** option under **Lines about where you are** (the first pass's "Beyond wording" item 5), and the Debug readouts, which are already short labels.
