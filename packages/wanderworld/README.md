# Wanderworld

A walkable, low-poly 3D world on its own Home tab in Marinara Engine: a world built from your characters,
persona and lorebooks that you explore, talk in, and start scenes from. It is an alpha, offered to Marinara Engine
`staging` testers only, and still changing quickly. The plan and milestones are in
[docs/CONCEPT.md](docs/CONCEPT.md).

## Using it

1. **Install** Wanderworld from **Agents → Download Agents** on a Marinara Engine `staging` build (2.4.6 or newer),
   and restart Marinara when asked. The restart starts its server part; without it the world
   still works, with set lines instead of AI.
2. Open **Home → Wanderworld**, choose **New world**, pick your persona and the characters who live there,
   and play. Under "Setting the world up" the AI can do the rest (who lives where, who knows whom). To
   walk in your persona's own model, set one up for that persona in 3D Avatars first; anyone without a
   model gets a dressed townsperson.
3. For AI, open **Menu → Settings → AI → Connections** and choose the connections: one for conversations and
   moments, one for scenes, one for trackers (the inventory, your sheet and shop shelves), one for pictures
   and one for designing looks. Conversations and pictures can stay on Marinara's default; scenes, trackers
   and looks can follow the conversations' choice.
4. From another device, enter Marinara's Admin Secret in Marinara's **Settings → Advanced → Admin Access** on
   that device, as for other packages with their own routes.

The game's own text follows Marinara's language setting. English is the only language written so far, so
another language shows English. The game loads on Safari 16.0 and later.

What it asks for on install, and why: `routes` and `storage` (its own `/api/wanderworld` routes, your
saved worlds, scene contexts and recaps, and the picture gallery), `scenes` (starting Marinara scenes from the world and getting
their recaps back), `ui` (its tab on Home) and `network` (calls to your own Marinara on this machine for the connection list, image
generation and scene creation; nothing else leaves the machine except through your Marinara connections).

Worlds are saved by Marinara, one save per world, in the package's own storage there: they're the same
from any browser or device that opens your Marinara, and a world can be as big as it grows. The game's and
the AI's settings (the living world, animals, memories, connections, narrators, what calls the AI, keys
included) are kept by Marinara too; graphics, sound, what's shown on screen and most of Controls stay each
device's own. If
the server part isn't running, the menu says so: restart Marinara. Delete a world from **Load world**
on the main menu.

While you play, **Menu → Save world** saves at once, sends it to Marinara at once and says if Marinara
didn't take it (the game also saves by itself, as you play and when you leave the tab, and what changed
reaches Marinara within about 15 seconds), and **Menu → Load world**
opens another of your worlds; the one you're in is saved first. A browser left open reads Marinara's
saves again when you come back to it, and a world that was played somewhere else since is loaded from
there, so a phone and a computer stay in step. Each browser writes only the worlds it plays, so a world
made on one never drops out of another's list. If one world is played in two browsers at the same moment,
the browser that saved it first keeps it and the other one loads that save, so don't do that.

## What it does now (0.20.0)

### The world

- **A settlement of its own kind:** a hamlet round a green, a village with a stall market, a town with a
  fountain square, or a city; laid out round its market, along the road, round a green, planned with straight
  avenues and squares, or as farms and houses spread along lanes. It stands on the land as it lies, on level
  ground or a hillside, by a river or over it, in one of many forms: a lane that goes no further, houses round one
  yard, a high street with back streets, a bend with a green in its crook. Streets cross streams by fords,
  footbridges and culverts, and climb by steps where they're steep. The
  market in the middle or off to one side; hedges, a palisade or a stone wall round it, with towers or without, and
  as many gates as the wall is long enough for (cities always have a stone one); and cobbled streets
  with sidewalks or dirt paths (New world, or left to the seed). In a town: a town hall, a temple, a tavern
  and shops round the square with market stalls and benches; homes with their gardens and yards, and a smithy, along cobbled
  streets with kerbed sidewalks, flowers and clutter by the doors, ivy, wagons and meadows on empty lots.
  Shops have striped awnings and hanging signs on painted boards; iron lamp posts light the streets at night,
  windows glow, and smoke rises from chimneys.
- **The land:** hills, crags and mountain ranges you can walk up by their paths, a river that runs downhill
  through a valley, a gorge or gravel bars, with falls, fords and plank bridges, lakes with streams running out
  of them, and
  places out in the country: hamlets of a few houses round a green (town2, town3…), farms with a barn and
  fenced fields, wayside inns and cottages at the end of their own dirt roads (never in the river), landmarks
  (ruins, a watchtower, standing stones, a graveyard, a watermill on the bank, a pond to swim in), and caves
  up on the hillsides with no road to them. Roads join neighbouring hamlets, and inns stand by the road to a
  hamlet or farm. Each world chooses its own in New world, or leaves it to the seed (`src/land.js`,
  `src/caves.js`).
- **What grows:** a map of cover made from the seed: open meadow with lone trees, groves (more often on a
  rise), woods with clearings, heath with heather and scrub on high ground, reeds and birches along the
  water, and fields round the settlement and its farms, with soft edges between them. New world's **How
  wooded** (open country to deep forest) and **Open ground** (meadow, heath or both) set the mix, or leave
  it to the seed. Trees and rocks keep off steep ground, water, roads, the streets, doorways and cave mouths
  (`src/cover.js`, the setting pack's `cover`). Deer and stags graze the open land, wolves keep to the woods,
  and a wood counts as forest for the monsters that live in one.
- **Regions:** at the edge of the world, "Travel to <region>" takes you and your party into the next
  region, with its own land, settlement and people made from the world's seed. Each region keeps its own
  place names, lore, groups, homes and shops; characters who didn't come along wait at home. Each trip
  saves a travel scene request with the world. Journal → Map also takes you by road or by coach to a
  region you know (see Regions and travel).
- **Built to its lore:** with places linked by their keywords, a world is built with at least every numbered place
  its lorebooks mention (smithy3 makes three smithies; town2 brings a hamlet; farm2 two farms; a cave
  brings mountains for it). Past that, random.
- **Painted ground and water:** grass, dirt, forest floor, rock, snow, riverbed pebbles, cobbles, setts and
  slabs blended in one ground material, and rippling water (`world.js`).
- **Real buildings, props and nature** from Quaternius's free kits (Medieval Village, Fantasy Props,
  Stylized Nature); simple stand-ins show until they load, or if Settings turns them off.

### People

- **Play as** one of your personas, in its 3D Avatars model (VRM, GLB, FBX or MMD) or the built-in body.
- **Up to thirty characters live in each world,** in their own 3D models or the built-in body (or
  Quaternius's dressed townsfolk, with **Settings → People → Around you → Townsfolk use the base avatar** off), each looking
  as their name and lore have them; a body picker sets Auto, Male or Female, per world.
- **The built-in body** (`src/avatar.js`, docs/AVATAR.md): Wanderworld's own person, male or female, made
  in Blender from MakeHuman's CC0 base mesh and shapes, with 14 hair styles and 78 pieces of clothing. The
  Look card shapes it (**Look** beside your persona in **Inventory → Sheet**; for anyone else **Look** in **Settings →
  People → Around you → Who lives here…**, or in a conversation **Look at them → Change how they look**), a section at a time, each folding away, with a
  small turning picture of them at the top:
  - **Presets:** start from one of your own or a ready-made one (a few for each body), save the look
    under a name, delete one, or export it as a small JSON file and import one back. Your presets are
    kept with your settings, so they're in every world and every browser.
  - **Body:** gender (how they're spoken of), the body (as their gender unless chosen): human, anthro
    wolf or anthro dragon, male or female; and for a human the age: young adult, middle-aged (about 50)
    or old (about 72), which shapes the face and build a little and picks the skin picture of that age.
  - **Designed from their cards** (**Settings → People → Around you → AI designs looks from cards**, off at
    first; New world asks too): the AI designs each character's and the persona's built-in body from
    their card (body, race, build, face, skin, hair, eyes, clothes), chosen from the game's own options
    and checked against them, one call each, once a world. With **…and from their card's picture** on, the
    card's picture goes along to a connection that can see pictures (**Settings → AI → Connections →
    Designing looks uses**); one that can't is asked again with the words alone. The Look card keeps your own choices
    over the design and can design it again. A card's own 3D model always wins.
  - **Races** (a human body's): dwarf, halfling, gnome, elf, half-elf, half-orc or tiefling. Each is its
    own shape, not a human made smaller: a dwarf is broad, short-legged and big-handed, a halfling small
    with a paunch and big feet, a gnome small with a big head and long fingers, an elf slim, a half-orc
    heavy with a strong brow. With it come Tusks, Horns and Tail (Body) and Facial hair (Hair): a
    moustache, a goatee, and short, full, long and braided beards. Anyone may have any of them; unless
    chosen, a dwarf man has a beard, a half-orc tusks and grey-green skin, a tiefling horns, a tail and
    red, blue or purple skin. Clothes, underwear and long hair follow a race's build. Townsfolk are a
    race by their Look card or lore (`ww:looks:dwarf`); you are your build's race until you choose
    another.
  - **Anthro bodies** (a wolf and a dragon, male and female, built on the human body): a muzzle, a tail
    that sways, legs that stand on the toes, and the dragon's horns and folded wings (Wings: shown or
    hidden). Build and Face show their own sliders: muzzle, ears (wolf) or horns (dragon), tail length
    and tail thickness, and a neck that goes slimmer as well as thicker. Colours show their own parts: a
    wolf's fur, lighter fur, nose, eyes and claws, in natural coats; a dragon's scales, underside, horns
    and eyes, the scales in the colours of the ten draconic ancestries; or a colour of your own. They
    wear the same clothes and armour, bound to their own skeleton, so trousers bend with the legs. Hats,
    hoods, helms, circlets and footwear are made for a human head and foot and aren't offered, a
    cloak's hood stays down, and they have no hair styles. A tail comes out through whatever covers it, and
    a dragon's wings through a cloak or coat: hide them to wear one. Ready-made presets: a grey, white and black wolf; a
    red, gold, blue and silver dragon. Townsfolk are human unless their Look card or lore
    (`ww:looks:wolfkin`, `ww:looks:wolf-folk`, `ww:looks:dragonborn`) says otherwise; you have the
    dragon body if your build's race is Dragonborn and you haven't chosen a body.
  - **Build:** height, weight, muscle, chest (her bust), hips, waist, belly, shoulders, neck, arm length,
    leg length and head size. **Face:** jaw, cheekbones, nose, eyes and pointed ears, and a brow style
    (of 12) and a lash style (of 4), MakeHuman's, blended softly. Dragged, the picture follows, and let
    go it's set.
  - **Every slider works the same way:** its middle is the model's own shape, to the right is bigger,
    longer, wider or more, and to the left smaller, shorter, narrower or less. Each says what it changes
    and what its two ends are (Weight: Thin to Heavy; Waist: Narrow to Wide; Tail length: Short to Long).
    A pair of shape keys is one slider (thin and heavy, a short and a long muzzle or tail, small and tall
    ears, small and large horns, a slim and a thick neck). Pointed ears and tail thickness go one way,
    from the left end. Your own sliders start at the model's shape; townsfolk start a little off it,
    from their name, and the card shows where each of theirs is. Reset forgets the look's choices and
    puts every slider back at the model's shape.
  - **Colours:** the skin is one of MakeHuman's skin pictures (Caucasian, African or Asian, each at
    their age) or the plain skin in a colour of your own; the eyes one of nine real eye pictures or the
    plain grey eye in a colour of your own; lips, nails and brows from a list or any colour (over a skin
    picture, lips and nails are the picture's own unless coloured). **Underwear:** a top and a
    bottom of the styles that body has (or none), and its colour; an outfit covering it hides it.
    **Hair:** one of the styles the kit has for that body (shaved close, cropped, short, mohawk, slicked
    back, short with a fringe, side-parted, curly, bob, angled bob, two buns, long, ponytail, braid, or
    none), and its colour. A hood or helm that covers the head hides it.
  - **Clothes** and **Armour:** one piece a slot (head, brow, neck, cloak or coat, whole outfit, shirt,
    over the shirt, legs, feet, hands, belt, apron; body armour, breastplate, shoulders, forearms, thigh
    plates, shins), from the pieces made for that body, MakeHuman's modern clothes listed apart. Each
    piece's parts (cloth, trim, leather, metal…) take a dye from the list or a colour of your own, and the
    cloak's hood is up or down. A ready-made outfit puts on a whole set: peasant, townsperson, ranger,
    mage, knight, barbarian, beach or modern casual. A piece hides the skin and underwear it covers.
    Unless chosen, they wear everyday clothes for their work, from their name: a townsperson's shirt and
    vest or dress, a farmer's tunic, a smith's apron, a guard's gambeson or brigandine, a noble's gown or
    long coat, a priest's robe, each in a dye of its own.
  - For townsfolk, anything left unset comes from their name, within an everyday range, and from their lore's
    `ww:looks:` keywords (tall, stocky, red hair, elf, old, middle-aged…): most townsfolk are young
    adults, some middle-aged and a few old, each with a skin picture of their age and brows and lashes
    of their own.
- **Choose clothes for the older townsfolk** (Look card → Older kit's clothes, for Quaternius's people): an outfit (townsfolk, or the ranger), or each piece of one from either (top,
  sleeves, legs, boots) or None for any of them (the body shows there, in dark underclothes: bare arms,
  a bare chest, bare feet), the ranger's hood and pauldrons on or off (on anyone), each outfit's cloth, a
  colour of your own for any piece (the square beside it), and a beard (hair, skin and height are the
  built-in body's, above). The colour picker has its own Use this colour, No colour and
  Cancel buttons. Changes show at once and are kept with the world; Reset forgets them. About one in
  four people is dressed as a ranger unless you choose.
- **A living town:** townsfolk visit shops and the tavern, sit on benches, find their way along the streets,
  go to work by day if they have a job (indoors, or out at the forge, a market stall or the fields: see
  Playing), rest in gardens, by ponds and in meadows, head home at night, and cross the river by a bridge
  or by swimming. In the evening about a quarter of the town is on the square; the rest are at the tavern, out for
  a walk or at home. Friends meet up and talk; name tags are tinted by how each person sees you (red enemies, green
  friends, pink romance…).
- **Street talk, with no AI:** now and then you hear what people near you say to each other or to themselves. It's
  about what is so in your world: the weather, the hour, the season, a market day or festival, where they work, and
  places that are there. Most talk is only gestures. **Settings → People → Around you → How often people talk near
  you** is Never, Quiet, Normal or Lively. Normal is about one bubble a minute wherever you are, and never more
  than five. The same line doesn't come back for a day of the world (two on Quiet, half a day on Lively), even after a
  reload. Nobody speaks over a conversation, a fight or an open window. Your own characters only greet people and say
  what anyone can see (it's raining, the market's tomorrow), since their voice is yours.
- **Talking:** walk up and press E. They greet you by how they feel about you; pick from a few things to
  say, or type your own. With AI on they answer in character; without it, from set lines. Someone travelling
  with you knows it, and doesn't greet you as if you'd just met.
- **Built-in talk** (Settings → People → Around you) turns the game's own lines off: street talk, greetings, sellers'
  calls and set answers. People then wave and gesture. With **AI conversations** on, the AI still answers when you talk to
  someone, and if a call fails you can try again. With both off, a conversation has what you can do together, work and
  quests, and no chat.
- **Relationships** (**Journal → People → Relationships**): how each person sees the others and you (friend, family,
  partner, rival, enemy and more, each with levels), and each one's temperament (passive to aggressive)
  and manner (shy to outgoing). Friends come over to say hello, someone who dislikes you keeps away, a
  sworn enemy comes to have words. Settings decide how often people come up to you, how many at once, and
  where confrontations may happen.
- **A party:** ask someone along in a conversation, or bring everyone standing round you (Journal → Party).
  They follow you (close, normal or loose), run to keep up, sit and lie down with you, move about a fight
  by how they fight, wait where you ask, and cross water the way you did (see "Your party" below).

### Lore and the world's setup

- **Journal → Places** shows the world as a tree: the whole world, its characters, the town, its streets
  and the buildings on them, the wilds, and groups of places (which can sit inside each other). A
  lorebook entry can be tied at any level: active where you are and everywhere above it, everywhere for
  the world, or while you talk to or travel with that character. The **Lore** button shows what's in.
- **You pick the lorebooks a world uses.** Only those are used in full: tick them in New world, or later in **Journal → World →
  Lore**. A global lorebook isn't used either until you pick it. With none picked, only the cards of your persona and characters
  are used, and the entries you tied. A tie can take an entry from any lorebook you have, picked or not: it's pulled in as
  `{{include::...}}` would pull it, with its macros run. `ww:` keywords are read only in lorebooks used for the world, so each
  world can have its own. The AI assistant reads the same: the lorebooks used here, the entries tied here, and the ones you tick
  for a keyword draft.
- **Stop using a lorebook** in Journal → World → Lore, and what its `ww:` keywords brought goes at once: quests you haven't taken,
  creatures, its rules about animals, factions, groups of places, places waiting to be built, plans for regions you haven't
  visited, and the ties they made. What another lorebook here says too stays. The game says what went. A quest you've taken goes
  on to its end. A tie you made, or that the AI's set-up made, stays, and so do the people, homes, names and opening
  hours that came of the lorebook.
- **A lorebook linked to somebody in Marinara** is shown beside them, in New world when you choose your persona and characters and
  later in **Journal → World → Lore**, with three choices:
  - **Not used**, until you say otherwise.
  - **On for the world:** used like one you pick for the world.
  - **Only for** that person: its always-on and keyword entries are told to them alone, in their conversations and in a moment
    when they're there. For your persona it is your own lore: in every conversation, and in a moment for those who know you. Its
    `ww:` keywords don't count. When the AI sets up your characters, it reads this lorebook in a call of its own, with only that
    person's card, and asks about them alone: other people it tells of give them nothing, and nothing of it goes to anybody else. Several people can each have the same lorebook this way: each gets
    it, and a call of their own.
- **A picked lorebook works as in a chat.** People and the narrator are told what a Marinara chat would tell them, by Marinara's
  own code:
  - An entry that's **constant** and on is always in. One with **keywords** comes in when they turn up in what was said or done
    lately. Its scan depth, chance, groups, filters and recursion count too, and so do cooldowns and delays, which go by turns in
    the world, whoever you speak to.
  - One that's **switched off** (the entry, its folder or its lorebook) stays out, unless you tied it to something. **A tie always
    wins:** the entry is in wherever its tie applies, even when it's off, its limited uses are up, or its lorebook's own budget is
    full. So you can switch entries off in Marinara and have them show up only at their place.
  - A tie only adds. In a lorebook used for the world, an entry that a chat would have in is told to everyone there, tied to one of them or not. One that's in only
    by its tie to a person is told to that person.
  - One that Marinara keeps to certain chats is used here once you pick it for the world.
  - **Macros run**: names, random picks, dice, conditions, variables, and `{{include::...}}`, which can pull in entries that are
    off, and from any lorebook when it names one (`{{include::Lorebook::Entry}}`), as in Marinara. What variables count is kept with the world. They move once each time the game answers you: a reply, a moment, or a
    place told as you arrive. They're kept once the answer has come: a reply that failed doesn't count, and one you regenerate counts once.
  - An entry you change in Marinara is read again within half a minute, and so is one that another lorebook's entry includes.
  - **A lorebook can't hold the game up.** All of this runs apart from the page, and is stopped when it takes too long: half a second
    at one keyword's pattern or one entry's macros, three seconds for all of those in a turn. What held it up is left out from then on, and the game names
    it once. So is an entry whose includes alone would bring in more than ten million characters. It's tried again when you change
    the entry in Marinara, or which lorebooks this world uses.
    - A keyword that's too slow counts as not said, as in Marinara. The entry's other keywords still work. A pattern over 50 ms is
      skipped for that turn, and left out only when it has been that slow three turns running.
    - When a turn runs out of time with no single entry to blame, the entries that took longest are named and left out, so the next
      turn has time for the rest. An entry that took a few milliseconds is never one of them. That one turn has
      only entries that are always on, tied or named by a plain keyword, without those that have macros or conditions of their own.
    - Looking for plain keywords isn't held to that: it has up to twenty seconds, and nothing is left out from then on for it.
    - When the lore makes a reply more than two seconds later, the game says so once, and what it comes from: the lorebooks with
      the most keywords to look for, or many entries with macros.
    - When the entries together pass ten million characters, those there's no room for are left out for as long as that's so.
    - A world remembers its last 2,000 slow entries. Older ones are tried again.
- **The Lore window says how each entry is used:** always on, by keyword, tied here, off in Marinara and tied
  here, pulled in by another entry, or not used and why (its lorebook isn't picked, it's off, it has no keyword, it's too slow). The review of a new world lists the same.
- **Lorebooks can set it all up** (each part opt-in in New world or Journal → World), with keywords
  that start with `ww:` so ordinary trigger words never set anything: which place, group, character or
  the whole world an entry belongs to; place names and what sits inside what; a character's body, home,
  work, day, how they see you and how they stand toward others; people made from entries with no card;
  and your own entry (`ww:you`), whose lore is always active and can give you a home (you start at
  your front door). The full list is under [Lorebook keywords](#lorebook-keywords).
- **Regenerate this world** (**Settings → World → Places → Regenerate this world…**) rebuilds the land from
  the world's setup and the lorebooks' current needs, keeping its people, relationships, lore, groups and homes. It
  asks what New world asks about the land (hills, mountains, river, settlement, layout, walls, market,
  streets, world size, more settlements, farms, landmarks, places out in the country), each starting as
  it is, so a world can be made bigger or given more places; a map shows the result before you agree.
  The five sizes are Small (320 m across), Normal (640 m), Large (960 m), Huge (1,280 m) and Massive
  (1,600 m). Optionally a new town layout too. Every name and link moves to the same kind of place.
- **How many shops:** New world and Regenerate take an "at least" and an "at most" for each trade.
  Shops are built to reach the least; any over the most sell something else, or shut.

### AI (the server part)

Wanderworld has a server part (`server.mjs`): code Marinara loads into its own server when it starts. It
isn't a second server. Because Marinara only loads it at startup, Marinara needs a restart after
installing or updating Wanderworld; until then the game says it "isn't fully loaded".
When Marinara runs on the phone itself, in the phone apps, the server part runs from its phone build
(`phone-server.js`).
With it running:

- **Conversations in character:** people answer in their own words, written by your model from their card,
  your persona, where you are, the time and weather, how they feel about you and the lore that's in there.
  If a call fails, set lines stand in. On any setting, of your lorebooks they're told only what's in where you are; one line of a quest they asked of you; and what they saw you do in one.
- **Moments, in the "Around you" chat window:** say something out loud and whoever hears may answer,
  with a line of narration. Plain text is said to everyone nearby, `/s` shouts (heard across a square),
  `/w` whispers (only someone right beside you), `/p` talks to your party, and `/a` does something
  instead (open a chest, cast a spell), and `/use <ability>` uses one of your own abilities by name (see
  Abilities of your own). Reading the noticeboard, sitting down by people and choosing things on a card are
  moments too. Along the bottom of the window are **Moves**, **Commands**, **People here** and
  **Clear chat**: each of the first three opens its section over the buttons and closes it again, one at a time, and the window is
  as you left it next time. Moves is there while it has something in it. The window moves and resizes. Pressing E on someone is
  a direct conversation.
- **A reply that may be a refusal:** some models answer with a stock refusal ("I can't continue this
  conversation.") in place of somebody's words. It is shown, as it might be what they say, with "(Possibly an
  LLM refusal. Regenerate?)" beside it. **Regenerate?** asks for that one message again (one call), with
  everything as it was, and puts the new one in its place. Nothing in the first counts: no plan, no name, no
  change to your sheet. The note stays with the line for as long as it's in the chat. After the page is loaded again it stands
  without **Regenerate?**, since what the line was asked with isn't kept.
- **Schedules:** everyone follows a day (home, work, meals, visits, a seat somewhere), a usual one from
  their home and work until you change it in **Journal → People → Edit people** (a person's **Day** tab), or the AI plans one. What
  people agree to in moments ("meet me at noon by the fountain") becomes a plan.
- **Plans:** **Journal → Quests → Plans** lists who will be where, once, and when. A plan lies over that person's day
  for its hours, and is gone when it's over. A sure one, where somebody agreed to a time or a place that was said, goes
  ahead at once; **Cancel** takes it back. The AI also writes plans that nobody clearly agreed to: those wait for you to
  **Accept** or **Reject**, and nobody goes anywhere till you do. A yes that takes itself back or names another
  time or place waits too. One that waits stays on the list until its hours are over. **Edit**
  changes the hours and the place. A short notice tells you of a plan with you; plans of other people are only on the
  list. **Settings → AI → Writing → Plans people make** can ask about every plan, add them all, or be off: then
  nobody makes plans. Agreeing is only
  recognised in English, so plans made in another language wait for you. A dot on Journal (and ☰), on the Quests tab and on the
  heading marks a plan or a quest you haven't seen yet.
- **Inventory (with Quartermaster):** the **Inventory** button on the top bar shows whenever the character
  sheet is on, and opens a window in tabs: **Items**, **Sheet**, **Craft**, **Hotkeys** and **Quartermaster**.
  The Sheet and Hotkeys tabs work without the Quartermaster package. Items, crafting, shops and gathering
  need it installed, with **Settings → Inventory → Items → Inventory (Quartermaster)** on: it keeps one
  sheet of what is worn and carried for each persona in each world, titled with the persona's name and in
  the colours of Wanderworld's theme. What the sheet says is worn is told to the AI with what's happening
  (conversations, moments, scene plans and scene notes, Illustrate), with no macro to place. After a moment
  (or, if you choose, after each reply in a conversation too) one more model call, on the **Trackers use**
  connection, runs Quartermaster's tracker on what was told, the sheet takes the changes by Quartermaster's
  own rules, and the chat says what changed ("added and put on Hat, took off Scarf"); nothing is said when no
  item changed. **Settings → Inventory → Limit what the AI can give** says how far its answers are held to anything
  (`src/fair.js`; the sheet and shop shelves go by it too). **Off**: whatever the story gives, you get. **Broken answers
  only** (at first): a legendary sword or a chest of gold is yours, and an item's description is kept as it was written. Only numbers
  the game can't use are left out: a count below zero, or a level or score below 1; a level of 25 or a Strength of 34 is yours. **By the rules**: rarity, coin and
  scores go by your level, and of an item's stats only the part that's too much is left out, but not for what you write yourself as happening ("/a finds a silver sword", or between
  asterisks). On any of them, something you carry keeps its stats until the story changes it. A scene started from the world can share the same sheet, so its chat shows and changes the
  one inventory; for the AI to update it there, turn on the Quartermaster agent in that chat (the limits aren't kept there). Deleting a
  world deletes its sheets. **Settings → Inventory → Items** has a switch for each: the inventory itself,
  the worn text, stats for new items, when the tracker runs (**The AI updates the inventory**: Off, After
  moments, After replies too), scenes sharing the sheet, the theme's colours and keeping the window open.
- **Illustrate:** a window that paints the current moment (where, when, the weather, who's with you and
  what they're doing, their looks from their cards) from a prompt template you can edit, with the world's
  gallery. It moves, resizes and stays open while you play. The picture fills the window; the gallery, the
  template (with every placeholder explained), the size and the rest are a scroll down, folded. Pick the
  picture's size (a few usual ones, or your own width and height). **Improve the prompt with AI** has a model
  rewrite the filled-in template first (the tick is **Have the AI rewrite the prompt before painting**), on a connection of its own if you like (apart from the one
  conversations use), to an instruction you can edit (sentences or tags), and can show you the result to
  change or approve before it's painted. The usual instruction asks for one full paragraph of prose (about 200
  to 300 words): each character's name once and then their looks and what they wear, what they're doing,
  the place, the light and a camera angle, with nothing of the chat copied in. The rewrite is also given the last lines of the chat (without the lines that
  describe other places, unless you switch that off), so the
  picture shows what you're doing now (kneeling by the pond), not only where you stand. A sentence of the
  template whose placeholders all come out empty is left out. `{world_look}` says what the world looks like
  wherever you are (yours to set in Journal → World), so pictures match it. Until you set it, it's medieval fantasy,
  or empty when the world has a Setting of its own; `{setting}` is only what you
  wrote in the world's Setting box. `{style}` is the picture style you chose, in its own words (a
  template that leaves it out has it added at the end), and what that style keeps out is sent with the
  prompt. `{place_kind}` says what sort of place it is (a market square, the bank of
  a pond, the mouth of a cave) and whether you're indoors. Appearances are used whole, however long.
- **The AI assistant** (**Menu → Settings → AI assistant**): a chat about the world you're in, which can also
  change it. Ask about its people, places and lore, or why a lore entry is or isn't active where you stand.
  Ask for a change ("make Jake and Sarah a married couple who live together", "rewrite Jason's lore to make
  him a sorcerer who prays at the shrine", "add a blacksmith's apprentice who lives with Oswin") and it
  proposes one: every change is shown in full, rewritten lore beside what it says now, and nothing happens
  until you press **Confirm**. Before you confirm you can rewrite the text it wrote (or press **Write it
  again**), change its choices (a relationship's kind and strength, a home, work, body, voice, stance) and
  untick any change to leave it out. **Undo these changes** takes back that set, and only that: what you
  changed yourself since stays, and an older set can still be undone after a newer one.
  Not sure what to ask? Buttons under the chat are ready-made requests: **Fill in the gaps**, **Check for
  problems**, **What's happened lately?**, and **More things to ask**, a list that says what each does (noticeboard notes,
  lore for a place or a faction, people for the region you're in, a scene to play, a scene's recap turned
  into changes, why lore isn't active, clearing the board). **Draft ww: keywords** lets you pick a lorebook
  and any of its entries and gives you their keys as text to copy; only those entries are sent.
  **Start over** forgets the chat.
  Only the parts of the world a message needs go to the model, and each answer says which went. For how-to
  questions it also reads the matching parts of Help, up to **Help it reads (tokens)** (10,000 at first,
  about all of Help, and less for a model with a small context window). The chat is kept with the world.
  It can set relationships, homes and work, days, body, voice, temperament, how someone acts toward you and
  who knows whose name; add people and remove ones the world invented; write this world's own lore about a
  person, a place or the whole world, keeping the detail that's there; rename places and set closing hours;
  make groups of places and factions and write a faction's lore; change the setting, picture look and
  ages; pin notes, take them down, give you an errand or drop it; and start a scene it suggested. It changes only that world: never your cards, personas or lorebooks in Marinara, the
  settings, the map or the buildings. An answer whose changes can't be read changes nothing and says so.
- **Told where you really are:** the AI is given how you stand to a place, not only its name: on the bank
  beside the pond (not in the water), wading or swimming when you are, inside or outside a building, at
  the mouth of a cave, on a street, among the ruins. What you and the people near you sit on is named for
  what it is: a log by the campfire, a bench, a chair, a stool.
- **Recent lines, with when and where:** in a moment, each of the last lines the AI is given says when and
  where it happened ("09:10, the market square", "yesterday 21:40, the pond"), so a minute ago here isn't
  mistaken for this morning across town.
- **Ordered for prompt caching:** some providers charge less for the start of a prompt they've just seen.
  Wanderworld sends what never changes first and what changes last. In a moment: the world, your
  narrator's card, the whole world's lore, your party's cards, the lore of the place, whoever else is
  near, and what to write; then, on the newest message, the time, what you have on, what each is doing and
  what was just said. In a conversation the changing part (the time, who's near, memories, what you have on)
  goes on the newest message too, after what was said, and the lines sent back start from the same place for several turns. The AI assistant's
  chat is ordered the same way, with the world as it is now on your newest message. **Settings → AI →
  Writing → Order prompts for caching** turns that off. Whether anything is cached is up to the provider and the
  Marinara's connection.
- **Scenes:** "Play it as a scene" on a door's or a thing's card opens the moment as a roleplay scene in
  Marinara with everyone there (one of your characters at least), your persona and the world's lorebooks.
  Wanderworld plans it itself (point of view, tense and prompt preset from **Menu → Settings → AI → Scenes**, and the
  world's scene instructions from **Journal → World**), so Marinara's scene dialog doesn't come up. When it ends,
  its recap comes back to Journal → Here.
- **Pictures:** Journal → Here → "Picture this place" paints where you are through your image connection.
- **Menu → Settings → AI** has four tabs. **Writing**: **AI conversations** and **AI moments**, with a switch
  for each thing that can start a moment, a separate call for each speaker, the narrator for moments, how
  people talk, reply length, **Order prompts for caching** and creativity. **Scenes**: the narrator for
  scenes, the point of view, the tense and the prompt preset. **Pictures**: the picture style (Marinara's
  built-in style profiles, or your default one) and the two Illustrate switches. **Connections**: which of
  your connections writes conversations and moments, plays scenes, runs the trackers, paints pictures and
  designs looks (each can be Marinara's default, or follow the conversations'), and whether Wanderworld's
  server part is loaded.

Every AI call uses a connection of yours, so it costs what that connection costs. **Menu → Settings → AI →
Writing** has a switch for each thing that can make one (arriving somewhere, using things, the noticeboard,
sitting down, joining someone); arrivals are off at first. A conversation reply, a moment, a day's schedule,
a scene plan, a picture, a picture's prompt rewritten and a message to the AI assistant are one call each,
and setting a world up is one call for the cast, one for every 40 lorebook entries or so (fewer to a call when they're long), one or more for each
person with a lorebook only for them, and one each for written lore and new people. A model with a small context window is given less at a time (all of it goes when the size isn't known), so the cast, the lorebooks,
new people and keyword drafts take more calls each, and new people take one more when fewer come than you
asked for. Nothing calls a model while you only walk about. **Menu → Settings → Token use** lists every
setting that changes what the AI costs.

### Playing

- **Main menu and saves,** with painted art and a loading screen: Continue, New world (name, seed, your
  persona, the characters who live there from your Marinara folders, the land, the settlement, walls, any
  more hamlets, farms and landmarks, the world's size from Small to Massive, the setting and lorebooks,
  with a map of the world it makes and Reroll), Load world (thumbnails, Rename, Delete), Settings, Help, and Credits and Thanks. Each
  world keeps everything in its own save, kept by Marinara: where you were, the time, the
  cast, bodies, relationships, lore, groups, homes, schedules, notes, scenes and the last of the chat.
- **The Menu while you play**, a list under its button: Settings, **This world** (its name, its id,
  its Quartermaster sheet, the map seed, the land, the region you're in, who lives there, who's travelling
  with you, your animals, its lorebooks and setting, with Copy buttons for the ids), **Save world**,
  **Load world** (your worlds as Marinara has them), full screen and the main menu. On a narrow screen its
  lines are in the ☰ list with the rest. Who you play, and their Look, are at the top of **Inventory → Sheet**.
- **Windows you can move and size:** the Map, the Journal, the Inventory, Lore, shops, Settings, Look cards, the
  noticeboard, conversations and the rest all have the same frame. Drag one by its title, size it by its corner
  (or its edges, with a mouse), close it with its × or Esc. Each opens where you last left it on that device, apart
  for a phone upright and on its side, and in view. On a computer three open clear of each other, the
  chat and you, and under a fight's bar. On a phone there is one at a time, besides the chat.
  - **Pin** (beside the ×) leaves the Map, the Journal's quests, the Inventory or Lore open while you play: small,
    as see-through as **Transparency** says, and without taking your keys. A pinned window is never on the walking
    stick or the hotbar, and one you haven't moved yourself never opens on another pinned one. On a small phone the chat
    folds to a line to make room, and is whole again when there is room beside it. With none even so, it says so.
  - A person's page (**Edit people**) with changes in it asks before it closes: Save, Discard or Keep editing. Opening
    another window doesn't close it, leaving the page brings up the browser's own question, and a noticeboard note you've half written is there when you come back.
    If the game is closed with changes unsaved, by going to another part of Marinara for one, that person's page offers
    them back the next time in the same browser: Restore or Discard.
  - With a keyboard, Tab goes through a window, the arrow keys on its title move it and Shift with them sizes it,
    and closing it goes back to the button that opened it.
  - **Settings → Display → On screen → Put all windows back** undoes every move and size.
- **A world set up for you:** in New world, "let the AI set them up" reads your characters' cards and
  persona, and any lorebooks you choose, and makes the world ready to play: who's a man or a woman, how
  people know each other and you, where everyone lives and works, which lore belongs to which place,
  names for the places the lore names, and the places that takes built in. The loading screen says what
  it's doing, then the setup is shown for a look before the land is built: build it, ask again, or go
  back and change the settings. A call that fails is tried again; when two in a row still get no answer,
  the rest of that step is left. What came through is kept and only
  the missing part is asked for again. The same can be spelled out with keywords on lorebook entries
  (`ww:tavern1`, `ww:lives in:home3`, `ww:sister of:Mira`), or set by hand in the Journal.
- **A world written for you:** with no lorebook, or none of your characters, the AI can still make a
  whole world. "World lore" has it write the world's premise and named places with their own lore, kept
  in that world and active where you stand; "new people" has it invent up to 12 people around those
  places and your cast, each with a description, personality, looks, home, work and relationships. Family
  and close ones your persona's and characters' cards speak of (a father, a brother, an old friend) are made
  first. **Ages of the people the AI makes** sets their usual ages (21 and up unless you change it, any age
  from 1; your lore, setting and cards always win), in New world or later in Journal → World. The first map
  on New world is an idea; the review shows the map the world gets, and says when fewer new people came than you asked for, and "Reroll the map" there changes only
  the land. The review marks a new person who is written as family of you or of one of your characters
  ("daughter of Garrick Vane"); it can't tell whether that came from a card or was made up. All that was written
  of each new person is there to read: who they are, their personality and looks, where they live and work, and
  what they are to you and to others. Each person the AI invented has three buttons. **Edit** changes any of
  that yourself, with no AI call. A new name that is written elsewhere brings up a list of each place, with the
  words round it and what it becomes: choose **Yes** or **No** for each, then **Confirm** changes them in one go.
  Relationships always follow, and doubtful ones (a first name alone, or a name that is a word too) start at No. Home, work and
  relationships are written one a line ("lives in home4", "sister of Mira"). **Regenerate** has the AI write
  someone else in their place (usually one call), with everyone else kept. **Remove** takes them out, with no AI
  call. While a form is open, Save or Cancel it before building the world. Anyone you turn down isn't
  brought back, unless you ask for the whole setup again. Once you have changed anyone by hand, you're asked before that, or another
  setting, replaces the review. The land, the shops and another name for the world leave it as it is (a name that's in what was written has to be asked for again). When someone else's text still names a person you
  removed, their line says so. What was written of somebody and does nothing in the game (a home or work the world
  won't have, a tie to nobody) stands apart under their facts as "No effect in the game". New people
  aren't Marinara characters: they live, talk and keep their days in that world only. A lorebook entry
  about someone with no card can become one of them too. Every entry is read, whole; one that only keeps count, or is off
  and there for others to include, isn't taken for a place or a person. The steps feed each other in order: your
  lorebooks, the world and its places, new people, then your own characters fitted in among them.
- **More to do, with or without AI:** market stalls, wagons, barrels and crates, and out in the country
  the farm, graveyard, standing stones, mill, pond, watchtower and ruins each open a card of things to do
  (browse, haggle, read the stones, skip a stone…). With AI on, each is a moment the model narrates and
  people nearby answer; with it off, the world answers with lines of its own. **Lines about where you are**
  (**Settings → World → Places**, on at first) adds a line on coming to a place (its lore, when it has some;
  quiet or busy by who's about; not for streets or places told lately) and now and then about who's near;
  with the chat window closed it shows as a caption. For the AI to write the arrival line, turn on
  **…when you arrive somewhere** in **Settings → AI → Writing** (off at first). The noticeboard offers
  an errand to someone in the world: take it, it's marked on your map, and reaching them (out of doors,
  at their door when they're in, or in the room with them) finishes it.
- **People remember what mattered:** beside their everyday memories (the newest fourteen by default), each
  person keeps lasting ones (eight by default) that small talk never pushes out: a scene you played together, a night
  at your campfire, joining or leaving your party, moving house, an errand done, falling out or growing
  closer. How many of each is a setting, with
  numbers of their own for anyone (family who remember more). In **Journal → People → Edit people** a memory can be
  reworded, deleted, or pinned: a pinned one is locked and never pushed out, and you can write one too.
- **How much memory the AI is sent is yours to set:** apart from how many memories are kept, two settings
  say how many everyday and lasting ones are sent, as a count shared between whoever the AI is speaking
  for (20 between three people is 7 each, rounded up; someone with fewer than their share leaves the rest
  to the others). Each slider goes to a hundred and then **All**: keep everything until you delete it,
  send everything they keep, however much that is. Anyone can have a number of their own, or All, in **Journal →
  People → Edit people**, and a switch says whether that comes out of the shared count (5, 5 and 10) or not (7, 7 and
  10). More sent costs more tokens on every reply, so the cheap way is a low shared number and a higher
  one for the few people who matter.
- **The AI assistant looks things up:** it is sent only what a request seems to need, with the titles of
  your lore, and asks for more when it needs it: a lore entry by title or by words (this world's own lore
  and the lorebooks chosen for it), everything about a person, what someone remembers, or a part of the
  world that was left out. Up to three look-ups before it answers, each one more AI call, and the line
  under the answer says what was sent and what it looked up.
- **The AI assistant looks after memories:** five ready-made requests (check them against the lore, clear
  out what doesn't matter, find repeats, sum up old ones into one lasting memory, suggest what to pin).
  Each asks whose memories to send first, a tick for each person or everyone's, with a rough token count.
  Every rewording, deletion, pin or new memory is proposed for you to change, leave out, confirm, and undo.
  **Sum up old memories** also has a button where memories are set: in **Settings → People → Memory**, and in
  each person's window in **Journal → People → Edit people** (for that person alone).
- **Settings that explain themselves:** **Menu → Settings** has a tab for each part of the game: **Display**
  (Graphics, On screen, Sound), **Controls**, **World** (Time and weather, Places, Factions, Regions and
  travel, Shops), **People** (Around you, Your party, Relationships, Memory, Genders), **Quests**,
  **Inventory** (Items, Sheet, Gathering, Shops, Combat, 5e rules, Fight display), **Creatures** (How many,
  Kinds, Behaviour), **AI** (Writing, Scenes, Pictures, Connections), **Token use** (How often, How much,
  Tips), **AI assistant**, **Debug** (Overview, Calls), **Help** and **Credits**. Each tab opens with a line
  on what it is for, and each setting has an (i): tap it to read what the setting does, or turn on
  **Settings → Display → On screen → Show explanations** to see them all. A setting indented under another
  works only while that one is on. Each setting has one home; **Token use** lists the ones that spend
  tokens again. Someone's window in **Journal → People → Edit people** is in tabs too (About, Day, You,
  Others, Memory), and **Journal → World** is in headed parts (the setting, how the world looks in pictures,
  creatures, scene instructions, lorebooks, season, keywords). **New world** is a walkthrough in four steps
  with Next and Back: you and your people, the land, the AI (its connections and main switches, so they're
  set before a world is made), lore and setup. Each step says what to know before you start: what the game
  is, that the AI is optional and spends tokens, what a moment and a scene are, how memory works, where
  worlds are saved.
- **One of everything:** a Massive world can be given at least one of every kind of place out in the
  country (inn, cottage, cave, hamlet, farm, ruins, watchtower, standing stones, graveyard, mill, pond).
  Whatever the other choices leave out is added on top, with hills for the cave and a river for the mill,
  and two places of one kind are kept well apart. A new town laid out round a pond has a bigger pond, its
  market inside by the water and a fuller green.
- **Genders, by your numbers, per world:** each world keeps its own shares and custom gender name, set on
  New world's first step and changed in Journal → World; **Settings → People → Genders** is what a new world
  starts from. There is a slider each for male, female and a custom
  gender you name (Non-binary, say). They are weights for the people the game or the AI makes up:
  townsfolk whose body is left on Auto, and people the AI invents or fills in. Lore comes first: a gender
  from a lorebook, a card, or set by you in Edit people is never changed. The custom gender can be chosen
  for anyone wherever a body is chosen, and its name is what is shown and what the AI is told.
- **Nothing is cut:** character cards, personas, narrator cards and lore entries are sent to the AI whole,
  up to 200,000 characters each (some 50,000 tokens; the game says so if one is longer), and as many lore entries as are in. When lore makes a prompt too long for your model, the game says so once and
  sends it all the same; Marinara then cuts what doesn't fit. A token budget or entry limit that you changed on a lorebook is kept
  to, as in a chat (Marinara's own 2,048 tokens and 100 entries count as not set). Lore the assistant
  rewrites, and lore or people written for a world, are kept whole too. Long cards cost more tokens on
  every call they go with.
- **Token use in one place:** **Settings → Token use** lists every setting that changes how many tokens are
  spent. **How often** has the things that call the AI (conversations, moments, arrivals, things, the
  noticeboard, sitting, joining, a call for each speaker, looks designed from cards, quests, shop shelves,
  the trackers, fight talk and the rest); **How much** has how long replies are, how many memories are sent
  and what else goes with each call. Each is listed there and also has its home elsewhere, in AI, People →
  Memory and so on, so a change in one place shows in the other. **Tips** says what else adds up (a long
  narrator card, lore tied to the whole world) and that **Settings → Debug** shows exactly what was sent.
- **Relationships are told as they are:** the AI is given what each person is to you (brother, employer,
  good friend, bitter rival) and what people in earshot are to each other. How someone speaks is left to
  their card and lore.
- **Narrators, and scenes from anywhere:** pick one of your character cards as the narrator of the world
  as you walk it and one as the narrator of scenes (**Narrator for moments** in **Settings → AI → Writing** and **Narrator for scenes** in **Settings → AI →
  Scenes**; the same card or two: a short voice for the world, a roleplay narrator for scenes). Each person knows only what they
  saw, heard or were told: the AI is given every listener's knowledge as their own block (memories with
  when and how they came by them, the chat they alone heard, lore about themselves), so nobody speaks of
  what you said to someone else elsewhere. People in sight also remember what you do, and with
  **People tell each other about you** on (off at first) those who spend time together pass it on as hearsay. For the strictest
  separation, **Settings → AI → Writing → A separate call for each speaker** (off at first) writes each reply in
  a call of its own that holds only that person's knowledge. The chat window's **Scene** button, or
  `/scene …`, starts a scene right where you stand: with whoever's near and your party, with the narrator
  as well, or with the narrator alone when nobody else is there. What you do is narrated even with
  nobody about. `/camp` lights a campfire for you and your party (glowing logs in a ring of stones, its light
  on everyone round it); put out, it hisses and burns down to embers. Talking to someone offers joining
  what they're doing.
- **Strangers and people you know:** someone you haven't met is a Stranger, over their head and in what's
  written, until you learn their name: they say it, a note names them, they join you, or you say you know
  them while talking. Anyone you have a relationship with is known from the start. "Look at them" in a
  conversation and "People here" in the chat window show what the people near you look like. Edit
  people can set how someone acts toward you apart from how they feel: rude, aggressive, attacks on
  sight, afraid, or avoids you. It goes both ways: someone who doesn't know your name won't use it until
  you say it, and the "i" at the top of a conversation explains and switches both. When someone comes at
  you, a card says so and offers **Talk to them**, **Say something** (a moment), **Play it as a scene** or
  **Stop aggressive approaches**, which you can turn back on in **Settings → People → Around you**. Nothing
  happens unless you act: they don't strike first.
- **Use things** with E, or a double click or tap: sit on benches, read and pin to the noticeboard, swim, and open a
  door, a cave or the fountain for a card of things to do (go in, knock, toss a coin…) plus your own line
  and who comes along. With AI on, what you choose plays out as a moment, or as a full scene with "Play it
  as a scene" (**Settings → World → Places → Walk into buildings** goes into furnished rooms, which are unfinished).
- **The Journal** (J): **Here**; **Quests**; **Days** (what changed each day, week and month: see Days, weeks and
  months); **People** (a roster by faction, what everyone's doing right
  now, an overview of every relationship, and Edit people: a window per person with everything Wanderworld
  keeps about them — body, voice, temperament, home and work, their day, and relationships both ways — to
  change and Save or Cancel); **Party**; **Home**; **Places** (the setup tree); **Factions**; **Map** (the
  region from above, with names and where each edge leads; it zooms and pans, a closer look names the
  buildings, a click sets a waypoint, and your home is marked); and **World** (setting, how the world looks
  in pictures, the ages of people the AI makes, scene instructions, lorebooks, lore linking, the season,
  the lore written for the world, and a check of your `ww:` keywords that lists any it didn't
  understand).
- **Swimming:** wade into the river and swim where it's deep (Shift swims faster).
- **Buildings each their own:** every building is dressed from where it stands: tiles in terracotta, old
  dark tile, brown, slate or moss; plaster whitewashed, cream, ochre, rose, pale blue or sage; the gable
  to the street or along it; round or square windows; dormers; a lean-to over the door; more ivy or less.
  A smithy's forge stands open to the street under its roof, framed by arches (hearth, anvil, workbench,
  weapon rack), and most taverns have a porch along the front with benches under it. None of it moves a
  door or a wall (a smithy's door stands at one end of its front).
- **People at work and at rest:** the smith hammers at the anvil or works at the bench, someone from a
  shop minds a market stall while others look over the goods, a farm's people hoe, sow and water its
  fields, and anyone with time kneels at a garden's beds, sits by a pond or lies in a meadow's grass.
  Most shifts are spent out where you can see them when the work has such a place; the rest indoors. They say a word now and then, and the Journal, the AI and pictures are told what they're at.
  The smith holds a hammer, and anyone drinking a mug.
- **Friends out together:** after a chat, friends make an outing of it, two to four of them: a drink at
  the tavern (most often in the evening), round the fire at a campsite outside the settlement, or back
  to one of their houses. When a moment picks one of them, the rest of
  the group in earshot comes with them in the same call.
- **Animals:** cattle (now and then a bull or an alpaca), a donkey and a horse at each farm; a dog or
  two about the market; a horse by each tavern and inn; and out in the country deer in twos and threes
  with a stag, foxes, and wolves, alone or in packs that grow with your party, well away from the houses. They wander, graze and look about, keep out
  of the river (a horse you ride swims it, and your own animals swim after you), and the peaceful wild ones (deer and foxes) bolt when you come close, while wolves are hostile. Horses come in seven coats and dogs in six,
  so a world's horses are a mix. A world's animals, and their coats, come from its seed.
- **Avatar:** when a persona's or a character's card has a 3D model, their Look card has Avatar at the
  top: the card's own model (the default), another kind the card has (VRM, GLB / FBX, MMD), or the
  built-in body, shaped by the rest of the card. Kept with the world.
- **Animals of your own:** the Look card (**Inventory → Sheet**, Look beside your persona) has Dog and Horse: the kind,
  the coat, the size, a name of its own, and whether each is with you or at home. With you, it follows, swims after you, and turns up beside you if left
  far behind or kept from you by something for a few seconds; at home it keeps by your door (or the tavern's, with no home of your own), and a horse got
  down from walks back there. Someone in town whose lore mentions their dog or their horse has it at their heel (the horse is theirs,
  not yours to ride); their Look card can change it or take it away. Kept with the world. The chat window has Call dog and Call horse
  while they're with you (it turns up beside you, wherever it had got to; `/call` does the same, and brings
  one from home), and Send dog home and Send horse home (each asks once more first), and the Journal's Party tab lists
  your animals, and the dog of anyone travelling with you, with Send home and Call along.
- **A world that goes on without you** (by rules alone: no AI call, and only while Wanderworld is open).
  People who spend time together grow a little closer, slowly: a step for every 2 hours together, 6 a day at
  most, a tier in about 4 days. Two short-tempered people sometimes have words instead, and friends who
  never meet drift apart. Each relationship has a Lock (it never moves by itself) and an Attraction
  level with its own lock, in **Journal → People → Edit people**; one set by hand moves on from there.
  **Journal → People → Relationships** ends with **Lately**, the record of it, and coming back to the town or the country after
  a few hours away says what happened there. **Settings → People → Relationships** has a switch for each part.
- **Out in the country, more to find:** a gallows, a pillory and sometimes a cage beside a watchtower,
  crystals pushing up among the standing stones, a signpost off the corner of an inn or a cottage.
- **Market days and festivals:** every 3 days it's market day, every 12 an evening festival;
  for those hours a good share of the town gathers in the market square, and a line says so
  (`src/events.js`; rules only, with a switch, **Market days and festivals**, in **Settings → World → Places**).
- **Your household (Journal → Home):** move into any house that stands empty, with whichever of the
  people you live with you choose (the rest stay); ask someone to move in, or a housemate to leave;
  have someone round for a few hours. Inside your home, the same tab furnishes it: eighteen kinds of
  piece, put down in front of you and taken away again, kept with the world. Rules only
  (`src/household.js`): no AI call.
- **Hostile people:** bandits (hooded, sword in hand), witches and wizards (pointed hat, staff), out
  in the country with the monsters and counted with them. Built from the people's own bodies and
  outfits; nobody's character, so not talked to, and no AI is used for them.
- **Monsters:** slimes, skeletons, giant spiders, giant rats, snakes, bats, giant wasps, giant frogs,
  imps and puglins (pig-goblins), goblins, hobgoblins, bugbears, orcs, gnolls, kobolds, lizardfolk,
  ghouls, and now and then an ogre, a troll, a minotaur or a dragon high overhead (everything on two
  legs walks with the people's animations), out in the
  country, alone or in twos and threes; skeletons, ghouls and bats only at night. The Monsters slider says how
  many, each kind has its switch, and they act as **When you're near** says. A lorebook can place them:
  `ww:monster:slime:large:pack3` on a place's entry. Wolves and monsters out in the country, and what waits on the road, come in groups
  sized to you and your companions, by the same 5e budget as in caves: one wolf for a level 1 hero, alone or with a companion, and the strongest kinds
  only once you've grown. How many come together goes by how hard that kind is in a group, not by the budget alone: four wolves or six goblins for two of you at level 5, never more than six
  for two, one more for each companion after (`src/difficulty.js groupOf`). Kinds you've outgrown turn up less. The numbers in **How many** still say how many groups there are. When you gain a level or somebody joins, groups you can't see
  from where you are change to suit. What your lore or a quest asks for, a faction's guards and a stronghold's bandits come as they're asked for. With fights on and **When you're near** set to **Come
  for you**, they attack (see Fighting).
- **People remember, each their own:** what you said to them or in their hearing, and who they spent
  time with (`src/memory.js`; rules only). The AI is given the memories of whoever it's speaking for
  and nobody else's, so it can't know what someone across town was told. Someone you said something
  to may come over within a few days to bring it up. Their window in **Journal → People → Edit people** shows and
  clears it; **Settings → People → Memory → People remember things** switches it off.
- **How many animals:** **Settings → Creatures → How many** has a slider for each sort (stray dogs, farm
  animals, peaceful wild animals, hostile ones, monsters), 0 for none. Wild animals, hostile ones and monsters are for a Normal world: a
  bigger one has more and a smaller one fewer, by how much country can be walked, so you meet about as many on
  a walk in any size. Farm animals are for each farm, and stray dogs go by how big the settlement is. What a
  lorebook asks for and anyone's own dog or horse are still there at 0, unless **Even when their sort is at
  0** is turned off. Each kind also has a switch under **Kinds**: off, there are none of it anywhere,
  whatever else says. **Most in the settlement** keeps the town from filling up (stray dogs and horses share
  it; the rest are put just outside). **When you're near** (**Settings → Creatures → Behaviour**) says what a
  hostile creature does about you where confrontations are allowed: **Keep their distance**, **Square up to
  you** or **Come for you**. Squaring up keeps you back and can't be fought; coming for you attacks, and a
  fight starts if fights are on (see Fighting). **Journal → World** has one world's own numbers. A dog has
  five sizes, small to massive (as tall as a horse); a huge or a massive one can be ridden.
- **Bigger monsters:** now and then a monster is big (a quarter to two-fifths bigger), and once in a while
  the first of a group is huge (three-fifths to four-fifths bigger), named so in the story ("a huge
  troll"). Size makes it tougher (`combat.js foeOf`: more HP, harder blows, more XP). **Settings → Creatures →
  How many → How often monsters are bigger**: Off, Now and then (at first: about 1 in 8 big, 1 in 50 huge) or
  Often (1 in 4 big, 1 in 15 huge) (`herd.js MONSTER_SIZES`); changing it counts a world's monsters out
  again. Bats, wasps, dragons and people keep their size. The goblins, hobgoblins, bugbears, orcs, gnolls,
  kobolds, lizardfolk, ghouls, ogres, trolls and minotaurs each have their own switch under Kinds.
- **Where monsters live:** with **Settings → Creatures → How many → Only where they'd be found** on (at
  first), each kind turns up only where it would be (`animals.js HABITATS`: open ground, hills, mountains, by
  water, among ruins, by caves; `herd.js habitatsAt` reads a spot from its height, the water nearby and
  the landmarks and cave mouths around it). Off, anything that's on can be anywhere out in the country; if
  no kind that's on can live in the world, they turn up anywhere too. The Monsters number holds either way.
  Below ground, `deep.js DWELLERS` says who lives in each kind of
  place.
- **New monsters:** the Monsters slider is how many there are whichever kinds are on (only trolls on at
  100: 100 trolls); a rare kind is half as likely as a common one (`herd.js RARE_SHARE`). Every so often
  (**Settings → Creatures → How many → New monsters every (minutes)**, 10 real minutes at first, 0 never) the monsters out of
  sight are counted out again (`herd.js respawn`), kinds not about yet twice as likely, so every kind
  that's on turns up in time. Kept: anything within sight, in a fight or after someone, what a lorebook
  placed, and anyone's own.
- **Tools in hand at work:** a sickle, a seed basket and a watering can on the farm, each for its
  part of the work; a trowel in the garden; the smith's hammer and a drinker's mug.
- **A saddle** on any horse that's someone's own (yours, or a character's). Farm and tavern horses
  go bare.
- **Riding:** walk up to a horse or a donkey and use it. The same keys or stick move it (a brisk walk,
  Shift or the stick right out to gallop, Space or the Jump button to jump, which carries it over fences
  and benches). It turns less sharply than you do, wades, and swims where the water is deep, so a river
  with no bridge can be crossed. E, Esc or Get down gets you off beside it (not in deep water). Its saddle
  and its rider go up and down with its back. It stays where you leave it, and your party runs to keep up.
- **Campsites:** a campsite or two outside each settlement: a fire that flickers, lights the ground as
  it gets dark and smokes, two logs to sit on, and a tent. The tent's card has Lie down, Sleep and Not
  now. Lie down lies you down awake, to rest and talk as on a bench, with the time going on as usual.
  Sleep: choose how long (an hour to eight, or until morning or evening), the screen dims and the clock
  jumps on. The party and anyone close by stay as they are; everyone else is where that hour has them
  (home, work, or out at their door). With **Settings → World → Time and weather → Time** on **Always day** or **Always night**, you rest but the hour stays. Townsfolk
  nap in the tent too.
- **Jump, sit, lie down:** Space jumps. C sits you down on the ground where you stand, C again lies you
  down, and moving (or E) gets you up; the party sits or lies down with you. The chat window has Jump and Sit buttons
  (Sit becomes Lie down, then Get up), and on a touch screen they're by your thumb as well. **Settings →
  Controls** has a switch for each: **Sit and lie down key**, **Jump button (touch screens)**, **Sit button
  (touch screens)**, **Run button (touch screens)** and **Jump and Sit in the chat window**. You reach out a
  hand to what you use, pick something up or take a drink when that's what you chose, sitting by your
  campfire sits you on the ground, and a home's bed is somewhere to lie down (with **Walk into buildings**
  on).
- **Animation:** recorded clips from Quaternius's Universal Animation Library and Universal Animation
  Library 2 (idle, walk, jog, sprint, sitting, talking, swimming, a jump and its landing, working, farm
  work, kneeling, folded arms, lying down, reaching and picking up), or the hand-made motion (**Settings →
  Display → Graphics → Animation**: **Recorded (Quaternius)** or **Built-in**), which has none of the
  recorded ones: there people sit for what's low and stand for the rest. The library's idle and walk are one
  stance, feet wide, arms out and elbows bent, as if ready for a fight, hands in loose fists; **Standing and
  walking** (the row below **Animation**) eases it: **Relaxed for all** hangs the arms by the sides, opens
  the hands and stands the feet nearer together, **Graceful for all** a little more with a narrower walk,
  **By their body** (at first) is Graceful for a female body and Relaxed for a male one and for 3D models, and
  **As recorded** leaves the clips alone. Running, work and fighting are as recorded either way.
- **Controls.** Computer: WASD walks, Shift runs (Ctrl on its own turns running on or off), Space jumps, C
  sits or lies down, drag (left or middle mouse button) or the arrow keys look around, the wheel or + / −
  zoom, a double click on the ground walks there, E uses. Esc closes the window in front first (an info card, a
  Look card, a panel, the noticeboard, whichever is on top), then ends a conversation, stands you up or gets
  you off a horse. **Settings → Controls → Keys** gives any action another key; the arrow keys, + and −,
  the number keys, Esc, Enter and Tab can't be changed. Touch screen: the stick walks (all the way out
  runs), dragging elsewhere looks around, pinching zooms, Use or a double tap uses, and Jump and Sit are by your
  thumb. A notice fades after 4 to 14 seconds, by its length, unless it reports a failure or asks you to act.
- **Settings:** the rows under **Display → Graphics** are resolution, smooth edges, draw distance (Tiny to
  Max; what costs the most is measured in [docs/PERFORMANCE.md](docs/PERFORMANCE.md)), the creature detail
  distance (past it creatures and people are drawn in a lighter distant version: Near 20 m, Normal 35 m, Far
  60 m, or always full detail), trees and plants (this device's share of what the world grows), rocks and
  boulders, grass and flowers (tufts near you), shadows under people, shadows from the
  sun and moon (the patch under people fades where these show), a frame rate limit (and
  slower drawing while a picture is painted), detail on or off for the ground, trees, furniture, buildings
  and people, and the animation. Under **Display → On screen** are text size, the clock, where you are, the
  controls hint (on a phone it goes by itself after a minute of play; **Settings → Help → Show the controls hint**
  brings it back), a frame rate counter, **Show explanations** and **Put all windows back**. **Controls** has walk and run speed, camera
  speed and direction and the touch buttons. Time of day and time speed are under **World → Time and
  weather**; how often places are described is under **World → Places**; sound is under **Display →
  Sound**; who may confront you and how often people come up to you are under **People → Around you**.
  Each setting has an (i) that explains it, and Regenerate this world is under **World → Places**.
- **Quality:** the choice at the top of **Settings → Display → Graphics**. **Low**, **Medium** and **High**
  each set the rows that trade looks for speed: resolution, ground detail, draw distance, creature detail
  distance, trees and plants, rocks and boulders, grass and flowers, detailed trees out to, both kinds of
  shadow, detailed trees,
  rocks and plants, furniture and props, buildings, and people without a 3D model. Low is 720p with near draw
  distance, sparse trees and rocks, simple ground and people, and no shadows, grass and flowers, or detailed
  trees, props or buildings;
  Medium is the starting set (1080p, Medium draw distance); High is 1440p with a Far draw distance and 2×
  trees and rocks. It shows **Custom** when your settings match none of the three. Smooth edges and the
  frame rate limit are not part of it.
- **Theme:** **Settings → Display → Theme** shows a sample of each of eleven looks. Pick one and every window,
  button and the hotbar change at once, with no reload. Which theme you chose is kept on each device.
  - **Marinara**, the one you start with, takes its colours, the roundness of its corners and its font from
    your Marinara Engine theme: dark or light, a custom theme, and your accent colour. It follows them as you
    change them. The Engine's danger colour is not used, since in the stock theme it is nearly the accent.
  - **Paper and wood** is the look Wanderworld began with. Its hotbar is parchment now, like its windows.
  - **Dark glass** is the hotbar's old look on every window.
  - **Modern**, **Sci-fi**, **Rustic**, **Fantasy**, **Medieval**, **Steampunk** and **Gothic** each have their
    own colours, corners, edges, shadows, buttons and headings, drawn without pictures.
  - **High contrast** is white on black with at least 7 to 1 for every word you can act on, thick edges, a bright
    ring round whatever has the keyboard, and an underline on what is chosen or switched on. In every theme, a
    button or a name that is dimmed because it can't be used now is not held to this.
  - The themes use fonts your device already has. Each names a font to use where it is installed (Exo 2,
    Zilla Slab, Alegreya, Cinzel, Atkinson Hyperlegible) and falls back to one every device has. Marinara Engine
    ships one font, Share Tech Mono, for its tracker panel: once you have opened that panel, Sci-fi uses it for
    headings and Sci-fi and Steampunk for numbers.
  - In every theme the game works out the contrast of each pair of words and background and moves any that
    falls under 4.5 to 1 (7 to 1 in High contrast). Where no words could be read on a colour, the background is
    moved too. **Some colours adjusted so text can be read.** under the samples says when it has, which only
    happens with the Marinara theme or one you've customised. Red still means danger and green
    still means good in every theme: a theme may shift those colours a little, never to another hue.
  - **Customise this theme**, under the samples, changes the theme you're using: the colours of windows, text, buttons,
    the hotbar and chips; the accent; fonts; corners, borders and the frame; and the background. A change shows at once.
    Each theme keeps its own changes, in every browser you play in. A theme you've changed has a pencil on its
    sample. What you've changed is marked, with a Reset of its
    own, and **Reset** at the bottom puts the whole theme back (press it again to have your changes back).
    - Under Marinara the rest goes on following your Marinara theme.
    - Text stays readable. A colour it couldn't be read on is adjusted, or a pattern left out, and a line says which.
    - The fonts are the ones the themes use, from your device. Nothing is downloaded.
    - **Copy or paste a theme** gives it as a line of text to save or share. What you paste is only read as values, and
      anything a theme can't have is left out.
  - Health bars, mana, and whose line is whose in the chat keep the game's own colours. So does what belongs to
    the world or to a painting: a place's name over the world, the loading picture, the main menu's backdrop
    and title, notes on the noticeboard, shop signs, nameplates and names over heads, speech bubbles, damage
    numbers, the map's inks, the signs on hotbar buttons, and the walking stick on a touch screen.
  - With **Settings → Inventory → Items → Themed inventory window** on, Quartermaster's window wears the
    theme's colours and font from the next time it opens. Under Marinara it keeps the Engine's own.
- **Transparency:** **Settings → Display → Theme → Transparency** sets how much of the world shows through what
  stays open while you play: **None**, **Low**, **Medium** (at first) or **High**. It covers the chat, the
  hotbar, the clock and the other chips at the top, what is running and selected, the fight display, the
  buttons by your thumb, the prompt over a thing, the controls hint, captions, notices and any window you have
  pinned. Windows you open to read, such as Settings, the Journal and the Inventory, stay solid, and so do menus
  and lists. In a dark theme at night every level looks much the same: there is little light behind it to let through.
  - On a device set to reduce transparency it is **None** until you choose a level here. On one set to reduce motion
    the interface has no fades or slides.
  - Only the background lets the world through; words, icons and edges never fade. Every word keeps 4.5 to 1
    (7 to 1 in High contrast) with pure white or pure black behind it. Where the background is too thin for
    that, words in the chat and on the hotbar get a plate of the same colour behind them. The chips and buttons
    stay more solid than the level says, and in some themes hardly change from one level to the next.
  - The chat and the hotbar turn nearly solid under the pointer or with the keyboard in them, and the chat
    while you type. After 20 seconds with nothing said, a little more of the world shows through the chat.
  - **Blur behind the interface** (off at first) also blurs the world behind the chat, the hotbar, pinned windows, the
    fight display, notices and what is asked while a spell is aimed.
    It costs some speed on every frame, more on a phone.
- **On a phone:** **Settings → Controls → Walking stick (touch screens)** puts the stick at the left or the
  right. The buttons for your thumb, the tab that brings the hotbar back, what is asked while you aim, and a
  column or block hotbar you haven't moved take the other side or follow the stick. The interface keeps clear
  of the camera and the rounded corners. Nothing in play is ever over the stick: in a fight on a small phone the
  fighters are chips in one line, and the chat is a line that opens at a tap, as it always is on a phone on its side
  (with the hotbar joined to it, it stays whole). Notices
  and the names of places come up where they cover nothing; with no such place, as in a fight on a small phone, a
  notice is solid and goes over something else.
- **Cheats and test tools:** **Settings → Debug** has these, all off at first. **Undefeatable** keeps HP, mana
  and every other resource full; fights are still rolled. The rest are for you alone, never your companions or a
  creature: **Spells cost nothing** (no mana, no spell slot), **Abilities don't run out**, **Free actions** and
  **Unlimited movement** (turn-based fights, whatever the numbers for each turn say, and no free strikes at you for leaving; what holds you or stops you
  acting still does), **Always hit** (and nobody saves against your spells), **One-hit defeats**,
  **No cooldowns** (real time) and **Creatures ignore you** (a turn-based fight you start goes on as usual).
  **Test bar** puts a button at the top of the screen that opens a window: hold the clock at an hour (**Run
  clock** lets it go), set the weather and season (the same settings as in **Settings → World**), jump to a
  place or to x, z, and move a free camera, with the land, buildings and creatures drawn round it. Jumping works
  outdoors, on your feet. Turning the bar off gives back the clock and the camera; the weather and season stay as
  you set them. **Respawn** and the tracked quest's buttons are there too.
- **Measure:** **Settings → Debug → Measure** samples about ten seconds of play in the world you have open
  (it asks for one first), then gives a result to copy and send. The result is a few lines: the version, the
  frames a second on average and over the slowest 1% of frames, draw calls and triangles a frame, the canvas
  size and pixel ratio, the graphics renderer (and whether it draws in software), the screen size, the
  Quality choice with the values of the rows it covers, whether shadows from the sun and moon were drawn and
  how big their map was, the world's size and settlement, and the platform. It
  holds nothing about the world's people or lore.
- A place you're beside counts with the one you're in (**Settings → World → Places → Places you're beside count too**): on a river's bank,
  by a pond's shore, at the foot of the mountains, at a cave's mouth, beside a road or near a place out
  in the country, its lore is active too and prompts say so ("in Whisperwood, near the bank of the
  Silverrun"). These are no zones of their own: `bordersAt` in `src/zones.js` finds them from where you
  stand, 4 to 20 metres past a place's edge by kind.
- The land wears the season: the world's (**Journal → World → Season**), unless **Settings → World → Time
  and weather → Season** holds another one. With **Settings → Display → Graphics → Seasonal colours and
  snow** off, only winter's snowy ground shows. It is a tint in each material's shader (`seasonOn` in
  `src/world.js`), so the trees are the same trees all year. Snowy highlands are always under snow.
  - Winter: snow on the ground, the evergreens, the bushes, the tops of bark and stones and the tiled roofs,
    and in patches on roads, paths, streets, bridges and the square. Broadleaf trees stand bare but for a few leaves.
    Grass, ferns, flowers, clover and mushrooms aren't drawn, drifts lie under the trees, and ponds and lakes
    freeze out from their edges (the ice is only to look at: you still wade or swim there).
  - Autumn: each broadleaf tree and bush turns yellow, orange or red, then drops its leaves on the woods'
    floor. The grass is dry, and the flowers and clover are gone. Pines stay green.
  - Spring: the cherry trees are in blossom (they're green the rest of the year), the other broadleaf
    trees and the grass are a fresher green, and the rivers run brown from the thaw.
  - The far country wears it too, and the daylight and the haze lean with it: warm and close in autumn,
    cold in winter, clearest in summer.
  - With **Seasons change** on, nothing turns overnight: over the last quarter of a season and the first
    quarter of the next, the two run into each other (`yearAt` in `src/weather.js`).
  - The birches are orange in autumn, their leaves' own colour, and green otherwise.
- A character sheet for each persona in each world (`src/sheet.js`; stage 2 of the plan): level,
  experience, HP, mana, AC, six attributes and whatever the player adds, each switchable. The ticked
  lines go to the model in conversations and moments as "Their stats now: …". It also holds the dice
  (`rollDice`, `attackRoll`) and reads bonuses out of item descriptions ("+2 AC", "+10 HP"). Nothing
  outside that module touches a sheet's shape. The sheet is on at first (**Settings → Inventory → Sheet →
  Character sheet**). With **The AI updates your sheet** (**Settings → Inventory → Sheet**, off at first) on, `/sheet-track` has the model answer with targeted changes
  (`{ changes: [{ stat, by | to, reason }], xp }`), checked on the server and again against the sheet
  before they're applied, as far as **Limit what the AI can give** says: **By the rules**, never the level, any other score by two at
  most, and 50 XP at a time. `/roll` and `/check` in the chat roll the dice.
- **Levels, taken by hand** (`src/levels.js`; **Settings → Inventory → 5e rules → Choose each level's gains**, on at
  first). A level earned or typed in waits on the sheet, with a dot on Inventory and Sheet, until you press **Level up**.
  One level at a time, the lowest first, it shows what the level gives and asks what is a choice: hit points (the
  average or a roll), ability scores at your class's levels for them, a fighting style, a bard's skills, expertise, and
  new spells, which can wait. Everything is added to the numbers on the sheet, whoever set them. Until a level is
  taken you don't have what it gives: proficiency, spell slots, features and the creatures picked for your level all go
  by the levels you've taken. A lower level typed in lowers those, and leaves the HP and scores you gained. Off, the
  game takes each level at once with average hit points and scores raised in what your class uses most. What each level
  gives is the ruleset's; the 2 mana a level is Wanderworld's own.
- **Scores to start with.** Picking a class with no scores of your own set gives the standard array (15, 14, 13, 12, 10
  and 8), the best in what the class goes by. Under the attributes the sheet says what you cast with, your spell attack
  and your spell save DC.
  Max HP starts at the class's hit die plus the Constitution modifier, until you set your own (20 with no class).
- **Reset stats**, under the attributes, asks first, then puts scores, max HP and mana back to what the class starts with
  and lets you take every level from 2 up again. Level, XP, class, race, the first fighting style, items and the numbers
  with a Reset of their own stay, and spells past a level 1 character's number are unticked. Numbers that came from a
  card's 5e sheet go back to the card's. It is refused in a fight.
- The Inventory button, shown whenever the character sheet is on, opens Wanderworld's own window in tabs:
  Items (Quartermaster's items, changed through its routes, so both stay in step), Craft, Sheet, Hotkeys
  and Quartermaster (its dock). The Sheet and Hotkeys need no Quartermaster; Items, Craft, shops and
  gathering do.
- Gathering (`src/gather.js`; stage 3 of the plan): fish, chop wood, forage, mine and harvest where the
  land allows it, by a roll of a d20 with one of the sheet's attributes: under 8 finds nothing, 18 or more
  finds two (chopping only with a tool that adds to the roll). What's found is added to Quartermaster's
  sheet through its own routes, so there is one inventory, and gathering needs Quartermaster. A patch takes
  3 hours to give again (**Hours until a spot gives again**), and a felled tree a day to regrow. What each kind
  yields, and the lines said, are the setting pack's (`pack.js` `gather`). Where a cave's way in and a
  gathering prompt are both in reach, the way in wins.
- Tools and crafting (`src/craft.js`): chopping, mining and fishing each need their tool carried, told
  by an item's name (**Gathering needs tools**). **Inventory → Craft** makes things from what is carried: the
  setting's recipes (`pack.js` `recipes`, each with the level it comes at) and the player's own, saved from
  what they put together. The first axe, pickaxe and fishing rod are made of what foraging finds (a branch,
  flint and plant fibre; the rod needs no flint). Making takes from and adds to Quartermaster's sheet. A
  tool is in the hand while it is used.
- Shops (`src/vendor.js`; stage 4 of the plan): a smithy, a shop, a tavern and an inn trade, each as
  one or more kinds of shop from the setting pack (`pack.js` `vendors`: what a kind stocks, wants and
  is named). Shelves are picked per shop and restocking period (every 12 hours at first, **Hours between a
  shop's restocking**) and kept with the world. Buying and selling move things and the purse on
  Quartermaster's sheet; a shop pays half the price for what it deals in and a quarter for anything else.
  **Settings → World → Shops** sets a building's trades by hand and makes shops of empty houses. With **The AI
  stocks shop shelves** on (**Settings → Inventory → Shops**, off at first), `/vendor-stock` has the model
  write a shop's shelves when it restocks, on the **Trackers use** connection. **Limit what the AI can give** goes for its
  goods too: at first they are sold as the AI wrote them, and **By the rules** keeps effects, prices and counts near what
  the game's shops have. If the call fails, or too little of it will do, the game's own stock stands in. A trade carries a line of guidance for that prompt, which
  the player can rewrite, and they can make trades of their own (name, guidance, goods typed one to a line),
  kept with the world as `trades`. A shop can have guidance and a name of its own. Market stalls are shops
  by day. A sign says the shop's name, else its trade. A shop is shut outside its hours only when lore
  (`ww:closed`) or the AI assistant gave it some. **Haggling** is a Charisma check once a day at each shop:
  15 or more takes a tenth off the day's prices and the shop pays a tenth more, 20 or more a fifth, and 5 or
  less puts prices up a tenth. While a shop's window is open the inventory tracker is held back, so nothing
  is added before it is bought.
- Money is an item: the one named for the world's currency (the pack's word until the player renames it
  in Inventory → Items) is the purse.
- The year can turn (**Settings → World → Time and weather → Seasons change**, on at first): each
  season lasts a number of the world's days that you type in (**A season lasts (days)**), then the next
  begins and the chat says so. The order is spring, summer, autumn, winter, and a world with no season
  counts as summer. A world starts in the season its lore names. A season set in the Journal, or there when
  the setting is switched on, counts as half way through, so the land doesn't jump. **Season** set to anything but **As this world has it** holds that season whatever the world
  says. This is stage 1 of the plan in `docs/CONCEPT.md` ("The RPG plan").
- `/wait 3`, `/wait morning`, `/wait until 7` or **Wait** on the hotbar lets hours go by where you are, with no danger near
  (**Settings → World → Time and weather → Waiting**). A wait on your feet of under 4 hours restores nothing; a longer one, or any
  sitting or lying down, rests you as long. Spells and torches burn down by 6 minutes an hour, as they do when you walk. Your spell slots and prepared spells still need a sleep.
- An hour lasts 6 minutes at normal speed and a day 2 hours 24 minutes, with dawn, dusk and lamps lit at night. **Time** set to **Always
  day** or **Always night** (**Settings → World → Time and weather**) holds the sun still; seasons, restocks,
  regrowth and new quests then move on only as you sleep, wait or travel. **Weather** (same tab, off at first): mist, fog, rain and
  snow, the last three light, medium or heavy, and thunderstorms with lightning and thunder. **Changing**
  turns about every 12 minutes of play; any other choice keeps that weather all the time. Each kind has its
  own visibility in metres, the same at every draw distance; the draw distance only cuts it shorter. With
  changing weather some clear mornings start in mist, a winter world gets snow for rain, and **Weather by
  season** (on at first) gives each season its own odds: showers and mist in spring, clear days and storms in
  summer, rain, mist and fog in autumn, snow and clear cold spells in winter. The sky
  fades from the horizon to a deeper colour overhead; the sun rises in the east and sets in the west, the
  moon changes shape from night to night, stars come out on clear nights, and clouds drift over and
  thicken with the weather until a storm covers the sky. The light follows the sun: warm and long at dawn
  and dusk, white at noon, and at night a blue moonlight that is brighter the fuller the moon is. Buildings,
  trees and people cast shadows that soften as the sun sinks and fade under cloud. **Clouds**, **Stars** and
  **Shadows from the sun and moon** (**Settings → Display → Graphics**) turn those off.
- **Effects:** a spell gathers light at your hands, flies or falls or spreads in its own way (a bolt, a fan,
  a line, a volley, light from above, a wave round you, a missile that bursts over its area, a charm drawn
  in round its target), and lands in the look of its kind of damage: flame and smoke for fire, ice shards
  and frost for cold, jagged arcs for lightning, rings and dust for thunder, and so on for all thirteen
  kinds, with a mark left on the ground and a flash of light. A spell is drawn as big as it is: a Fireball fills its 6
  metres, a cone or a line runs to its end, and a Fire Bolt is a small hit. Over an area it is one shape in its kind's look: a
  ball of fire that breaks up into smoke and leaves a scorch, a burst of frost, branching lightning, a ring of pressed air, a
  column of light, or one sheet swept out from the hands for a cone. Higher levels and higher slots are brighter,
  thicker and longer, and a critical hit or a killing blow is a little larger. Mending rises in green motes; a spell that
  holds, slows or frightens stays on its target while it lasts, and one with a single target that
  misses or is saved against fizzles. A swing leaves an arc by the weapon's kind, a hit a flash and sparks, chips or a puff by what was
  struck, a critical hit a gold burst, a miss a whiff, and a creature beaten goes over onto its side in a
  cloud of dust. Numbers rise over whoever is hit (red when it's you), and the camera shakes for a hard
  blow. Fires burn with layered flames, embers and smoke: your campfire, the town's campsites, a room's
  hearth, forge and candles, a smithy's coals, and the torches and camp fires below ground. Fireflies come out near trees
  and water at night, dust hangs in a room's light, caves drip, a chest still to be opened glints, and a
  way down shimmers. **Settings → Display → Effects** sets the **Amount** (Off, Low, Normal, High; Low
  keeps a fight's effects in a cheap form and draws no fires or life in the air), and switches **Damage
  numbers**, **Camera shake**, **Bright flashes** and **Life in the air**. Shake is off at first on a
  touch screen, and shake and flashes are off when your system asks for less motion, unless you turn
  them on. The quality presets set the Amount: Low, Normal and High.

It reads your personas, characters, character folders, lorebooks, connections, prompt presets and 3D
Avatars models from Marinara, and changes none of them. The server part keeps your saved worlds, scene
contexts (until Marinara's planner reads them), scene recaps (until the world takes them) and each
world's newest 60 pictures.

### Fighting

**Difficulty** (**Settings → Inventory → Combat**) is Easy, By 5e Rules (at first) or Hard. It sets five settings, and shows Custom when they're a mix of your own:

|                          | Easy                                                    | By 5e Rules   | Hard               |
| ------------------------ | ------------------------------------------------------- | ------------- | ------------------ |
| How strong groups are    | half the 5e budget                                      | the 5e budget | half as much again |
| Creatures' hit points    | halfway from the average to the least of their hit dice | the average   | the most           |
| How clever creatures are | Simple                                                  | By their kind | Sharp              |
| Turn-based: surprise     | only creatures can be surprised                         | both ways     | both ways          |
| Creatures flee           | Sometimes                                               | Rarely        | Never              |

No attack roll, damage die or number of yours changes on any of them. **How clever creatures are** stays as it is if you've set it by hand.

Fights are turn-based at first. **Settings → Inventory → Combat → How fights are played** picks **Off**, **Real
time**, **Turn-based**, **A narrated moment** or **A scene**, and needs the character sheet. Hostile creatures
come for you while **Settings → Creatures → Behaviour → When you're near** is **Come for you**, as it is at
first; on **Square up to you** they keep you back and can't be fought. Towns, inns and cottages are safe at first (**Where people may confront you**,
**Settings → People → Around you**). Combat can be played four ways.

- **Real time.** F swings wherever you face, standing or on the move, and whatever is in front of
  you and in reach when the blow lands takes it. Q blocks for about a second: an attack on you
  meanwhile is rolled twice and the worse roll counts. R dodges: a roll of a few steps, and nothing
  lands on you mid-roll. X draws your weapon or puts it away; drawn, the view stays behind you and
  you step sideways and back without turning. Z casts the spell that's ready. On a touch screen a
  Combat button swaps Run, Sit and Jump for Attack, Block, Dodge and Cast. Creatures hold off for 10
  seconds after a world loads, and for 4 after you arrive in a level below ground.
- **Turn-based combat.** Only the fighter whose turn it is moves. Companions wait for their turn, and
  townsfolk and animals stay where they are till the fight is over. Everyone in it rolls initiative and acts in that
  order. It begins when a creature starts coming for you, or you strike first. Whoever is surprised has no first turn, by the
  SRD's rules: only what's hidden surprises anybody, each one's Stealth check against each watcher's own passive Perception, and only somebody
  who noticed none of them. A creature is hidden when it's in the dark (below ground, or outdoors on a dark night, with no light by it, further off than the watcher's
  darkvision), behind a house, a hill or the rock, or lying in wait. A wolf that runs at you across a field by day is seen, and by moonlight too: a night is dark when
  the moon is new or a thin crescent (three nights in eight), or when rain, fog or steady snow covers the sky (`src/unlit.js`). With **How dark it is** at Normal the dark hides nobody. It goes both ways: hide, or come out of
  the dark, and you can surprise them. The chat says who was hidden, by what, and who noticed (**Turn-based: surprise** has it both ways, only for creatures, or off).
  Mimics, shrubs, ropers, slimes and gelatinous cubes stay still till you're right up to them, and nobody can tell the first four from a thing; ghouls, bugbears, gricks,
  ghosts and stone giants wait till you're a turn's walk away. One nobody noticed strikes first with advantage, if it hasn't left its place. On your turn a shape on
  the ground shows where you can get to: nine metres from where the turn began, counted the way you'd walk
  (round a wall, through a doorway), with difficult ground counted double. Go anywhere inside it, and back.
  A ledge you'd fall from is not part of it; if you go over one, it's worked out again from where you land. You have one action (Attack, Cast, Dash, Disengage, Dodge, or something by its hotkey)
  and one bonus action, then end your turn (T). On a computer the bar along the top has Attack for your
  turn, and Cast when you have spells to show (a touch screen has them by the thumb). Leaving a creature's reach gives it an opportunity
  attack unless you Disengaged. So it does for everyone: a creature that walks out of your reach takes a blow from what's in your
  hand, made by itself, once a round, and one from each companion it leaves, and companions risk the same. Whom a creature goes for is its own to choose (**How clever creatures are**): by what the ruleset says of its kind, wolves
  and other packs join in on one, goblins and imps pick on the frail and the lone, flyers go for whoever is behind, casters for whoever has cast, and
  the cruel, the hungry and wolves finish off the badly hurt. Zombies and skeletons take the nearest. They go by what they can see, never by your numbers: how hurt somebody looks, who
  has cast. Nobody but a spider goes through a web for a target as good on this side, and a spider makes for whoever is caught in one. **Simple** has them
  all go for the nearest, **Sharp** has them all choose as well as they can: all on one, and on whoever has hurt them the most so far.
  Where to stand and what to do there are chosen together, once a turn: a pack hunter that would get to you alone holds off a turn for the rest, a goblin strikes and
  is off again with what it has left to walk (never further than you can follow), archers and casters keep the distance they like, and a spell that takes an area is saved for two or more. If you Hide, by turns, they can't go for you: with nobody else in sight they
  search where you were, a Perception check against your Stealth. They weigh free strikes too: they circle within reach, stay by whoever has them there unless it costs little, and a frail archer may Disengage. Goblins
  slip away free (Nimble Escape), a companion rogue from level 2 too, and what flies goes over people's heads: only those beside it as it takes off can strike at it. **Turn-based: free strikes at everyone** off leaves only you at risk. Creatures with bows or spells use them. Each creature moves as far as its SRD speed takes
  it (a bat flies 18 metres, a zombie walks 6; **Turn-based: creatures' own speeds** off gives them all nine), and one that
  can't reach anyone throws or shoots what it carries, or takes the Dash action. Up close
  they keep moving, never out of reach of whom they're at: to the far side from their friends, clear of what would harm
  them. Pack Tactics counts against companions as it does against you. An optional class of your
  own adds Second Wind, Action Surge, Cunning Action, Rage and Extra Attack by level, and the
  numbers a turn gives can be set by hand. Companions and creatures
  take turns by the same rules, and a bar along the top shows the order. With **Spells use slots** on, a spell takes a spell slot of its level or higher, by your class's own table in the SRD, and mana
  is left alone; a sleep gives the slots back.
- **A narrated moment.** When a creature gets to you, or you press Attack with one in reach, the
  game rolls one exchange of blows at once and the AI tells it as rolled.
- **A scene.** The same meeting opens a scene chat with your stats, and the creatures let you be.

The rules are the same in all four, and the game rolls them (`src/combat.js`). An attack is a d20
plus a bonus against the target's AC: under it misses, at or over it hits, a 20 on the die is a
critical hit that rolls the damage dice twice, and a 1 always misses. Your bonus is your Strength
modifier (Dexterity for a bow, the better of the two for a finesse weapon), your proficiency bonus and what
your weapon and anything worn add. A weapon is any item whose description gives
its damage ("Weapon: 1d8 damage, +1 to attack"): the one equipped, else the best carried, else
your fists. A creature's HP, AC, attack and damage are in `src/pack.js` (`foes`). The chat tells
every roll, and no AI call is made in a real-time fight unless **The AI writes fight talk** is on.

- **Spells** come from the 5e SRD and from you. **Inventory → Sheet** lists the
  SRD's spells, cantrips to ninth level (103 in `src/srd.js`), in a fold for each level with how many are prepared. Tick
  one to prepare it, which puts it on the hotbar, and untick it to free its place; it stays in the list. The line under a
  name (what of a turn it takes, how far it reaches, whether it needs concentration) opens its description, which is its rule: "Cantrip. 1d10 fire damage.
  Range 24." or "Level 1. 2 mana. 3d6 fire damage. Dexterity save for half. Range 5." You can
  rewrite it, and write your own the same way. A cantrip costs no mana; a spell costs its level in
  mana, the level of the spell slot it would take. A spell is a spell attack (a d20 plus your proficiency bonus and the modifier of your casting ability,
  your class's, else Intelligence) against AC, a saving throw against 8 plus the same, or needs no roll. Being stunned, paralyzed, restrained or incapacitated holds a target
  where it stands; being frightened sends it running. A healing spell mends you.
- **Casting outside a fight** (**Settings → Inventory → Combat → Cast outside fights**, on at first). Choose a
  spell, then a spot, or someone or something (tapped twice, or **Cast**), or "On me". It costs what it always does: mana, or spell slots with
  **Spells use slots** on. With fights on Real time or
  Turn-based, spells for one target strike the creature ahead and can start a fight, and a person only if you selected them; otherwise they harm and anger no one. Outside a fight a minute's spell
  lasts 5 minutes of play, ten minutes' lasts 20, an hour's lasts an hour, and longer ones last until you sleep. In a
  fight, and while a spell has someone in it to harm, a minute is 10 rounds of six seconds. What's running shows at the top left with its time, and can be ended there.
- **Placing spells.** A spell with an area is drawn on the ground at its true size before it's cast, with a ring round
  everyone it would catch. Tap where it goes, or which way for a cone or a line, then tap there again or press Cast; with
  a mouse one click casts. A wall takes two points, where it starts and where it ends, at least 1.5 metres apart, and Ring makes some of them round.
  Meteor Swarm takes four places, one after another. Fire Storm's ten cubes lie in one row or two, from the first point toward
  the second. These spells reach as far as the SRD says, up to 60 metres, and the camera moves back while you place one wider
  than the view.
  It turns red when it's too far off or something is in the way. Cancel, Esc or the spell's own button again
  stops, and costs nothing. By turns it takes the action.
  In a spell you write yourself, Area 6 (cone) is a cone 6 metres long, (cube) a side, (line) a length, and a plain Area 6 a
  radius.
- **Spells that stay.** Walls, webs, vines, clouds, Moonbeam, Spirit Guardians and the rest stay for as long as the spell
  lasts, drawn at every Effects setting. Each does what the SRD says to whoever walks into it or is in it as a turn starts
  or ends. That happens once a turn for each spell: where two of the same spell overlap, only the stronger acts. Outside
  turn-based fights a turn is six seconds. Forbiddance, Guardian of Faith, Spirit Guardians and Prismatic Wall spare
  whoever cast them and their side. All the others catch you and your companions as well.
  They slow, hide or block the way as the SRD has it. You can see through a wall of
  ice, wind or blades. Thick clouds, thorns, a prismatic wall and a wall of fire stop sight, for you, companions and
  creatures: nobody aims into or through them except at arm's reach, and somebody behind one can surprise you. A Wall of Ice stops walkers, arrows and spells in both directions, although you see through it. Each 3 metres of it has AC 12 and 30 HP,
  fire does it double damage, and creatures that find no way round attack it, as you can. A broken part leaves a gap, with
  cold air that hurts whoever comes through. Creatures walk round one that would hurt them when the way round is
  at most 14 metres longer, unless whoever they are after stands in it; mindless ones walk through. With a longer way they come through it, and with
  no way at all, a river at both ends say, they wait outside. Companions walk out of
  one that would hurt them and wait outside it. The line at the top left ends a spell, moves Moonbeam and Flaming
  Sphere, and turns Gust of Wind. Call Lightning and Sunbeam can be aimed again while they last, from that line or with the
  same button: by turns for an action, otherwise once every six seconds, and for no mana or slot. Anyone concentrating on a
  spell, a companion or a creature too, can lose it when hurt. Entangle holds those it springs up under and only slows who comes later, as the SRD has it. A place keeps up to
  eight spells; one more ends the oldest. With fights off they harm no one.
- **What some of them also do.** Fire sets a web alight: it hurts whoever is in it and is gone in a round. A strong wind
  blows Stinking Cloud away, and Gust of Wind slows only those who walk against it. A Wind Wall turns arrows and
  bolts aside, but not a giant's rock, and small flying creatures can't pass it. Sleet Storm and Earthquake can break the
  concentration of anyone in them. From its fifth round a Storm of Vengeance is slow going, hides everyone in it and
  stops bows. A Prismatic Wall has seven layers, each with its own damage or effect, and can blind whoever comes within 6 metres. Cold
  damage of 25 or more ends its red layer, a strong wind the orange one, and force damage of 60 or more the yellow one.
- **Getting free.** An action breaks you out of a web, vines or tentacles, on an Athletics check against the spell's DC
  (tentacles allow Acrobatics too). Press Break free; outside turn-based fights you can try every six seconds. Hold
  Person, Slow, blindness and similar spells allow a saving throw at the end of each turn. Hideous Laughter also allows one
  each time its target is hurt. Weird and Phantasmal Killer do their damage at each failed save, and end at one that succeeds. Fear allows one only out of its caster's sight. Companions
  and creatures do the same.
- **Whom a spell takes.** Sleep and Color Spray roll the hit points they take in and start with whoever has the fewest,
  your own side included. Slow takes the six creatures nearest its middle and spares its caster's side. Thunderwave and Gust of
  Wind push you and your companions as they push creatures, as far as there is room. Stinking Cloud takes an action from
  whoever fails the save, but they can still walk. Several spells can be on a creature at once, and
  one that ends leaves the others. Being hurt wakes a sleeper and frees whoever a Hypnotic Pattern holds; a creature
  that's charmed or calmed leaves the fight until it's struck. Knocked down in a turn-based fight, anyone stays down until
  their own turn, and getting up takes half their movement.
- **Long casts.** Glyph of Warding, Symbol, Forbiddance, Prayer of Healing, Regenerate and Dream take minutes or longer in
  the SRD, so they can't be cast in a fight. Outside one you stand still for four seconds while a bar fills. Moving,
  being hurt or a fight starting stops the cast, and it costs nothing.
- **What's missing from these spells.** Nobody is deafened, turned to stone or sent to another plane. After three failed
  saves in a Prismatic Wall you stay held for the rest of a minute instead. Earthquake asks for its save as each creature's own turn ends,
  which is how the ruleset package has it. Divine Word strikes one creature and blinds it if it has 40
  hit points or fewer: it stuns, slays and banishes nobody. Nobody can shake a sleeper awake. Prismatic Spray does fire damage to everyone in it, not a ray rolled for each. A web burns all at once rather than a piece at a time. Prismatic Wall's
  green layer needs Passwall, which isn't in the game, so the layers from there on can't be ended.
- **Selecting** One tap or click selects a person, a
  creature, a thing or a spot on the ground, and does nothing else; V selects the next creature or person near. A ring
  and a line at the top left show what is selected, and spells go there without being aimed; one that can't says so. Two
  quick taps, a finger held, a right-click or the button on that line (Talk, Enter, Leave, Sit, Ride, Use, Go) do the thing or
  walk there, and the selection ends once that's done. Tap it again, or its name, to let go. In a fight one tap aims, uses or walks, and
  your attacks and spells go to the creature you aim at until you tap it again, tap another or it's beaten.
  A swing that can't reach it hits another enemy in front of you that it can.
- **Spells by class** (**Settings → Inventory → 5e rules**, on at first): with a class chosen, the Sheet offers that
  class's spells only, up to the highest level it can cast, and as many as the ruleset's tables allow. Cantrips have a
  count of their own; the ruleset counts all other levels together, so their headings show both the level's and the
  whole. A wizard's book is counted apart: a spell can be in it without being prepared.
  What's prepared can be changed from a sleep until you cast one of them. Spells from before stay, marked "other class"
  or "over", and can be cast. Off, or with no class, every spell is listed and there's no limit.
- **The hotbar** has buttons for spells, cantrips, items and actions on tabs. **Inventory → Sheet → Hotbar buttons**
  chooses and orders them. It can be a row, a column or a block, scroll or take more rows, be moved and sized, be
  joined to the chat window, or be hidden (B). Hidden, the chat window has Jump, Sit, Run, the torch and the spell to cast under **Moves**. It fits a phone at its first size, Small.
  With turn-based fights, **A** on a button means it takes your action and **B** your bonus action; no letter means
  neither. A marked button dims once you've used that up, and on others' turns. **Settings → Controls → Action marks on
  the hotbar** turns this off.
- **Your own numbers.** **Inventory → Sheet** has what each of your turns gives and your spell slots, and you can change
  them. **Reset** appears beside either once you have, and puts them back to what your class and level give. Slots
  you've used stay used.
- **Lights.** A torch, lantern or candle lights the way when used, and can be put out, put down and picked up, with the **Torch** button under Actions as well. Everyone
  starts with two torches. One hand holds one flame. Light, Dancing Lights, Daylight, Continual Flame and Produce Flame are lights too, and fire, lightning and glowing spells and weapons light the place while they last. A spell you concentrate on takes its glow with it when your concentration ends. Dancing Lights have a **Spread** slider: press them in the list of what's running. It goes from all four together as one glowing form to about 3.3 m from the middle, as far as the rules let them be from each other, and they stay as you set them the next time you cast. In a fight by turns it costs a bonus action, like moving them. **Settings
  → World → Time and weather → How dark it is** sets nights and caves to Very dark, Dark, Dim or Normal. **Torches and
  lanterns** there switches carried lights off, and **Settings → Display → On screen → What's running** hides the list.
- **Resting.** Mana and HP come back slowly while you sit or lie down, and fully when you sleep.
- **Your companions fight too.** Each has a class from the SRD (**Inventory → Sheet → Your
  companions**), which gives them a weapon, spells and an AC: their class's starting armour and shield by the SRD, with their Dexterity,
  or their card's own (a cleric 17, a fighter 18, a wizard 11 at first). They strike what comes within reach, cast at
  what doesn't. They help each other: a healer mends whoever is worst hurt below half their HP, once in two
  rounds, the rest see to the fallen, and all go for what you're fighting where they can get at it. By turns those who fight up close
  stand before somebody who's badly hurt, or in robes, the hardier casters (a cleric, a druid, a bard, a warlock) fight at your side rather than behind you, wizards, sorcerers and archers keep back, and a
  spell that takes an area is saved for two or more
  (**Companions fight as a team** off: each goes for the nearest, and a healer mends only you). They move about the fight by how
  they fight (see "Your party" below), creatures go for them as well as for you, and they fight in real
  time and on their own turn in turn-based combat. One at 0 HP is out of the fight for about 45 seconds (three rounds,
  by turns) and gets up with half its HP, or rolls death saving throws if those are on. Nobody dies.
- **First aid.** Anyone can see to somebody who's down, a companion or one of the town: E beside them, or **First aid** under
  Moves and on the hotbar. It takes the action by turns, else once every six seconds, and a Wisdom (Medicine) check against
  DC 10, the SRD's; a healer's kit (an apothecary sells them) does it without a roll, ten times. One who was dying is stable: no
  more death saves, and round again with 1 HP in 30 seconds or five rounds. Anyone else is back up at once. A healing spell
  has either up straight away. Companions with no healing to give do the same for each other and for you, unless creatures stand over whoever is
  down. **First aid for the fallen** switches it off. The times, and that nobody dies, are Wanderworld's own.
- **Running from a fight.** Few creatures do: a beast or an outlaw that is badly hurt and the last of its group. The blow
  that first leaves it a quarter of its HP or less (half, for a coward) has it make a Wisdom saving throw against DC 10,
  twice, and it runs if both fail. The chat says why. It limps, slower than you run, so it can be caught, and it keeps
  running when hit. One by its den, dragons, giants and monsters fight on; undead, oozes, constructs, elementals,
  plants, the mindless and anything that can't be frightened never run. **Settings → Inventory → Combat → Creatures
  flee** can be **Never**, or **Sometimes**: any that is badly hurt, with one saving throw. By turns it stays in the order
  and spends its turns on the Dash action until it is 24 metres from you. If two
  turns of running get it nowhere, it turns and fights. After a minute it has its nerve back and may
  come for you again. The saving throw and the condition immunities are the SRD's; the rest is Wanderworld's own.
- **What spells leave**: a spell's rule says what it does besides damage, taken from the SRD:
  held (paralyzed, restrained, incapacitated, asleep, prone), frightened, slowed, blinded or
  hindered (its attacks rolled twice, the worse counting), marked (attacks on it rolled twice,
  the better counting; Guiding Bolt's mark is used up by one), charmed or calmed (it stops fighting until hurt), pushed back (Thunderwave),
  an area that catches everyone in it (Fireball), and healing the caster for half
  (Vampiric Touch). With spell slots on, the sheet and
  the spell buttons show slots where mana was.
- **Aimed for you**: a spell or a bow with nothing in front of you turns you to the nearest enemy
  in range first. Bandits, witches and wizards swing and cast with their own animations; animals
  and monsters lunge when they strike.
- **Bows and crossbows**: one you carry is shot with the attack key when nothing is in reach of a
  swing, by Dexterity; the smith sells a shortbow and a light crossbow. Fighters, rangers and
  rogues among your companions shoot too, as do people fighting back. Creatures the SRD gives a
  bow or spells use them from a distance (a setting): a bandit's light crossbow, a wizard's Fire
  Bolt and Magic Missile.
- **Weapons and armour by the SRD**: a thing's description is its stats, or (a setting) its name
  is: anything called a sword, a knife, an axe or a bow is that SRD weapon, and armour likewise.
  Armour sets your AC and limits Dexterity, attacks add a proficiency bonus, and creatures resist
  or can't bear some kinds of damage. The smith sells SRD weapons and armour.
- **Special attacks and conditions**: creatures use what the SRD gives them (a wolf's knock-down and
  Pack Tactics, venom, a frog's hold, a dragon's breath), and conditions land on you (prone, poisoned,
  grappled, blinded and the rest), each shown with its seconds and wearing off.
- **Dying, concentration and cover**: death saving throws at 0 HP (a setting), spells that need
  concentration and can be broken by a blow, and half cover from trees and boulders (+2 AC, and +2
  to Dexterity saves). Creatures keep or lose their nerve as the ruleset says, and pick whom to go for.
- **Advantage and disadvantage**: your blows, shots and spells, your companions' and creatures' all go
  by the ruleset's conditions (`src/odds.js`). Attacks have advantage on a target that's restrained,
  blinded, stunned, paralyzed, asleep or marked, or prone beside the attacker, and out of hiding. They're
  at a disadvantage from an attacker who's blinded, restrained, poisoned, prone or frightened, at range
  with an enemy beside them, and at someone prone further off. With both it's one roll. The roll's line
  says why and shows both dice: "with advantage, rolled 4 and 15: target restrained".
- **Darkness changes attacks** (a setting, off at first): in the dark below ground, attacks on someone
  unseen are at a disadvantage and attacks from someone unseen have advantage. A light or darkvision
  lets you see. "How dark it is" only changes how things look.
- **Spells with several shots or targets**: Scorching Ray's three rays, Magic Missile's three darts and
  Eldritch Blast's beams are each rolled and told on their own; Acid Splash, Bane and Mass Healing Word
  take in others near by.
- **Spells to the ninth level**: the SRD's 99, growing with your level or the slot they're cast
  from, each kind with a look of its own (cone, beam, volley, light from above, touch).
- **A build from the SRD**: race, class, fighting style, background and skills, with what each class
  has by level (Sneak Attack, Ki, Rage, Lay on Hands, Divine Smite and more), usable in real time
  and in turn-based combat, and short and long rests with hit dice.
- **5e sheets from cards**: a persona's or a character's card with a sheet for Marinara's 5e
  ruleset sets their class, level, abilities, HP and spells here (a setting).
- **Magic items and loot**: worn magic from the SRD works by its name, potions heal by their dice,
  and beaten creatures that carry money have the ruleset's pocket treasure.
- **More moves**: Shove, Grapple, Help and Hide; Shield and Counterspell as
  reactions that cast themselves; the Grappler feat.
- **Aiming and a row of things to do**: tap a creature or a companion to aim at them (out of range
  is said, not spent), and Abilities, Moves and Spells each open from one button in a fight.
- **Companions by the rules**: class features, level, conditions and death saving throws for the
  people who fight beside you.
- **Wild Shape, mounted fighting and Ready**: a druid takes a beast's shape, blows and spells work
  from the saddle, and a readied attack goes off by itself. Animals and monsters have attack
  animations of their own.
- **Item stats in brackets**: a description sets stats only inside `[square brackets]`; without
  them the name decides. The tracker knows the format, and added items get their equip slot.
- **Smarter fights**: each bandit, puglin or skeleton has a way of fighting of its own; archers and
  casters keep their distance and take cover; casters pick their spell. Companions fight by class.
  Things are said in a fight, and the AI can write them and choose creatures' moves in turn-based combat.
- **Monsters of its own**: goblins, hobgoblins, bugbears, orcs, gnolls, kobolds, lizardfolk, ghouls,
  ogres, trolls and minotaurs of its own, modelled in Blender by ThatOneCan (`assets/scripts/`). Each carries its SRD weapon (and a shield, armour or rags) as part of its body, moves with
  the people's animations and fights by the SRD's numbers; the ogre, troll and minotaur are met one at
  a time, now and then, and ghouls only at night.
- **Monsters with shapes of their own**: a mimic passing for a chest, an awakened shrub, a shambling
  mound, a grick, an otyugh and a roper passing for a stalagmite, modelled in Blender by ThatOneCan with
  skeletons and movements of their own (`src/rigged.js`, played by three's AnimationMixer from
  `kit/creatures/rigged-<family>.pack.png`). The mimic, the shrub and the roper lie in wait as what they
  pretend to be until they move or strike. The shambling mound, the otyugh and the roper are rare. Each
  fights by its SRD stat block.
- **Caves**: "Go in" at a cave's mouth takes you and your party into the rock, and every mouth leads somewhere.
  Every new world has at least one, in a hillside you can walk to, unless **Out in the country** is set to Nothing.
  A mouth opens on one of three sizes of natural place, each one place from its mouth to its far end, with no
  holes to another level: deeper is further in. A small cave is a handful of spaces with a hall among them; a
  cavern is great halls joined by wide throats; a cave system is many spaces in zones, minutes to walk from the
  mouth to its far end. Each grows from its mouth by one of the setting pack's forms (going down, climbing,
  around one vast hall, a long rift, a maze of loops) and is dressed as one of its characters (limestone,
  crystal, fungus, broken rock). Floors slope, step into terraces and drop; great halls open out of low
  squeezes, with shelves raised along their walls (some you come in on, looking down into the hall), pits with
  a scree way back out (where one has none, keep pushing at its side and you climb out), columns and buttresses, stalactites and stalagmites, boulders and hanging rock. Where a hall has the
  room, something has been built in it and lived in since: a ruined keep, a stockade, a shrine on its steps, the head
  of a mine; each with whoever keeps it and a chest. Bandits, goblins, kobolds, hobgoblins or orcs hold a stockade or a
  keep. A chasm may have a bridge of planks. What you come in to differs:
  a ledge over a hall, a scramble down, the shore of a pool, a wide overhang, a ladder down a shaft. Passages
  pinch and swell, and some climb as stairs of flowstone. A branch goes down deep and another often climbs high,
  now and then to where daylight comes through the roof. You can't walk up a rise too steep and you can fall
  off an edge: a fall of 3 m or more costs 1d6 for every 3 m (**Falling hurts**). Now and then an old door or a
  barred gate in the far part leads into a dungeon or a stronghold; its prompt says what it is. New world's
  **Caves** (a mix of sizes, or mostly one), **Cave passages** (straight, winding, twisting), **How deep**
  (shallow, deep, very deep) and **What caves are like** (a mix, or mostly limestone, crystal, fungus or broken
  rock) choose what a world's mouths open on, and `ww:caves`, `ww:passages`, `ww:depth` and `ww:rock` on the
  world's lore entry do the same. It's dark,
  and the only light is from what gives it: a torch, lantern or candle you've lit, a light you've cast or a spell that
  burns, fires (a camp's, the lair's, torches by
  a door), a faint glow from crystals and glowing fungus, and daylight at the mouth and where a roof opens to the
  sky. A great hall shows by its lights in the dark, crystals high in its roof among them, and its drips echo. The first time you stand in the dark with nothing
  lit, a line says so ("It's dark. Light a torch."), once in each place you go into. With **Torches and lanterns** off
  it points to the setting instead. **Settings → World → Time and weather → How
  dark it is** sets how much can be made out past the reach of a light: **Very dark** (next to nothing), **Dark**
  (the floor and the walls right by you, the default), **Dim** (enough to walk and fight by) or **Normal** (you can see
  where you're going without a light, and no line says it's dark). Dungeons and
  strongholds are as dark, lit by the torches and fires in them. The light at a mouth is the sky's: bright by day,
  low and warm at dawn and dusk, dimmer in rain, the moon's at night and none at a new moon. The
  camera stops short of rock and walls, and rises over a rise, to keep you in sight; a creature, a giant mushroom or an
  arch that covers you from it is drawn thin there, so you show through (Display → **See yourself through things**). The screen stays dark on the
  way in, or says **Loading…** over a picture of the mouth, until the place is ready to be seen. What's in the air there (flames and smoke,
  drips, mist over a pool, spores, dust in the daylight) goes by Display's **Effects**. Creatures that suit the place live there, tougher the further in
  and the deeper you go, more of them and more kinds the bigger the place, with the strongest in its lair at
  the far end, ringed by fallen rock, strewn with bones and lit red, and none near where you arrive. They're in groups
  with empty stretches between, each no stronger than the ruleset's budget for your level and the companions who fight
  beside you, as you are when you first go in. Nothing is added while you're in the place or by its mouth, saved and loaded
  too: what you beat stays gone until you've been away 3 game days, and then the whole place fills again. They come
  for you by the ways there are, round pits and up a shelf's ramp, hold where there's none (one you've hurt follows you further, up to 22 m, till it hasn't seen you for some
  seconds), and one that
  shoots needs to see you: rock is in the way of arrows and spells (a spell can't be aimed through it, and a burst goes round none), and a
  column or a boulder is cover. A blow reaches about 1.6 m up or down, or further across a steep
  slope, with a long weapon or where one of the two stands tall; if it can't, you're told whether they're too far above
  or below. These two rules hold for everyone, in real time and by turns, above ground too, and a dungeon's walls stop
  arrows and spells as rock does. So does a door there till someone comes up to it and it opens; a grate that's down is
  half cover. Otherwise fights work as they do outside. The same cave is always the same place. If you close the game or load the world
  while below, you come back at the cave's mouth. **Settings → World → Places → Caves and dungeons** has
  **Caves you can go into** (off, and a cave's mouth shows a card for a scene), **Creatures in caves and
  dungeons**, **How many creatures** (Few, Normal or Many groups; how strong each is goes by **How strong groups are**) and **Falling hurts**. Beside a cave's mouth, **Go in** comes before any gathering prompt. A
  stronghold's gate and a ruin over a dungeon lead straight into the stronghold or the dungeon.
- **Bridges and old camps below ground.** A wooden bridge over a pit spans it: cross it, or go down into the pit and walk
  under it. An old camp's fire can be lit with a torch, lantern or candle in hand, a tinderbox or a spell that does fire
  damage, and put out again. Lit, it gives light like any other fire there, and it burns till you put it out, saved with
  the world. On the camp's bedroll you can lie down, or sleep as in a tent (the same card, and what a sleep brings back),
  but not with an enemy in sight or in the same space, nor within 25 m of a captive's living captors. **Settings → World
  → Places → Use old camps below ground** switches both off.
- **Clearing fallen rock.** The rock over a hidden chamber can be got through in more ways than the day's one search
  (`src/barriers.js`). Trying it lists what you can do with what you have: clear it by hand, break it with a pickaxe, or
  cast a spell that does thunder or force damage or pushes (read from the spell's own numbers, so any such spell counts).
  By hand it's a Strength (Athletics) check against the way's DC, rolled twice with a companion near, as often as you
  like; a miss still does some of the work. Clearing it slowly needs no check and always works. Tries take 5 to 20
  minutes of the game's clock, the work done is saved, and hostile creatures within 35 m may hear it and come. No level
  needs any of it to be finished. **Settings → World → Places → Clear fallen rock** switches it off.
- **Spider webs.** Webs hang where spiders live below ground, across the ways into their space and in its corners, and
  nowhere else (`src/webs.js`). Walking through one goes at half pace and leaves you webbed: your attacks have
  disadvantage for 18 seconds, three rounds. Your companions and other creatures are caught the same way, and go round
  where they can. Spiders pass freely, and feel whoever is caught and come. A flame in hand, any fire spell or a blade
  clears a web, and it stays gone until the place fills again.
- **Locked chests.** One chest in four below ground is locked, never one behind fallen rock. Open it with a key some
  remains on the level may have, with thieves' tools (Dexterity, DC 15; general stores sell them), by force (Strength
  (Athletics), DC 15), or with a spell that does thunder or force damage or opens locks. A miss never shuts you out, and
  heaving at the lid always opens it in the end. Force and spells are loud and may break something inside. Nothing a
  quest or a level needs is in one. Both have a switch in **Settings → World → Places**.
- **Things to find below ground**: chests to open, veins of ore and crystal to mine, mushrooms to gather,
  and old camps, carts and the remains of someone who came before to search. The best chests are the
  lair's, beside its strongest, and the hidden chambers'; a cave with no door at its far end keeps a hoard in
  its lair, its best chest heaped round with coin and holding several rolls of its tier's treasure; every dead end has something,
  and one at a dead end holds a little more. A chest holds coin and things by the SRD's treasure tables for
  how far in it is and the game's own goods, worth more further in; the best chests' top tier, with rare magic
  things, comes only to a party of level 5 or more (the creatures below suit the party, so any party can
  reach them). A chest that's been opened stays empty and is drawn darker, and so is a camp, a cart or
  remains that's been searched. Mining and gathering work as they do above ground (a pickaxe to mine, the
  same roll, a spot giving again after its hours); a crystal vein mostly gives stone, and now and then a
  gem. Some walls hide a small chamber with a chest in it, behind fallen rock given away by a draught, a
  glow through a crack or loose stones. A character whose passive Wisdom (Perception) or Intelligence
  (Investigation), 10 and the skill's modifier, makes its DC notices it on coming near, and so does one who
  reads a note pointing at it: it's marked on the map and opens with no roll. Not noticed, it's only
  rubble, searched from close by with that check by the 5e rules; a failed search can be tried again the
  next game day (leaving the level or loading the game gives no new roll). Some remains leave a note, and a
  few of those point at the hidden chamber, the lair or a door. Below ground, the Journal's map is the
  cave's own, filled in as you explore: the spaces you've walked into, shaded lighter the higher they are, with
  each shelf's edge and each pit drawn, the passages you've walked along, the way out, each door you've seen,
  the lair, and what you've noticed and not yet taken; a hidden chamber and its way only once they're open. Each cave, and each dungeon or stronghold
  behind a door, keeps its own map and its own state, so coming back shows what you saw there. A dungeon or a stronghold has chests (its old chests
  open now) and remains; hidden chambers, veins and growth are in natural caves only. New world's **Things
  to find below** (a few, some, plenty; `ww:finds:few`, `ww:finds:some` or `ww:finds:many` on the world's
  lore entry) says how much. **Settings → World → Places → Caves and dungeons** has **Map of the level
  you're in** and **Hidden ways need a check** (off: anyone opens any hidden way). Chests aren't locked or
  trapped: the game has no rules for locks and traps yet.
- **Creatures by the SRD**: a creature's HP, AC, attack and damage are the 5e SRD's where it has
  the creature (a wolf is its wolf, a stag its elk, the dragon its red dragon wyrmling), a setting
  that's on to begin with. Off, and for cattle, the alpaca and the shiba, they're the game's own.
- **Anything can be struck**: hostile creatures fight back, peaceful ones run, and people only if
  you turn on **Blows can land on people**. Someone struck remembers it for good and becomes your
  enemy, whoever saw it remembers, and at 0 HP they lie out cold for two minutes. Nobody dies.
  In real-time combat someone you attack fights back (**People you attack fight back**, on at first): they swing
  their class's weapon or cast its spells at you, rolled against your AC or your saving throw,
  until they're down to a third of their HP or you leave them alone.
- **The beaten** lie where they fell for 20 minutes, longer while a fight is on. An animal can be harvested (hide, meat),
  an outlaw searched (coins, what they carried), and either carried and put down. What you beat
  stays gone for 6 hours, and below ground until the place fills again.
- **Defeat.** At 0 HP you go down, and nobody dies for good. **When your HP runs out** then decides:
  **Come to where you fell** (up with 1 HP), **Wake at home** (at your door with half your HP, in the
  square with no home, and out of a cave or a dungeon too, with your party) or **Stay down until Respawn** (lie there
  until you press it, then wake at home). For ten seconds after you get up nothing starts a fight with you. Closing the
  game while you're down changes none of it: you get up when you open the world.
  **What a defeat costs** is **Nothing** at first; it can be **A quarter of your money** (rounded up) or
  **Experience to next level**, taken when you get up, never a level or an item. Staying down, what
  beat you can stay over you (see "Fight display and defeat" below).
- **Keys.** With a keyboard, **Settings → Controls → Keys** gives any action another key (not the arrow keys,
  - and −, the number keys, Esc, Enter or Tab).
- **Hotkeys.** The number keys 1 to 0 each do what you set in Inventory → Hotkeys: cast one spell,
  use up something you carry, or put on and take off something that has a slot in Quartermaster.
  The ones you've set are buttons on the hotbar too.

Every number of hours, minutes and cost above is a setting under **Settings → Inventory**.

### Holds and throws

Creatures can catch hold of you or a companion, and big ones can throw you (`src/grapple.js`). It works in
real time, by turns and in a narrated moment. Each part has its own switch in **Settings → Inventory → 5e
rules**, under **Creatures' special attacks**, and all three start on. With fights off, or **Creatures'
special attacks** off, nothing grabs or throws.

- **Holds (the 5e SRD's).** Where a creature's SRD attack grapples, a hit holds the target: a roper's
  tendril from up to 15 metres off, which then reels them in 7.5 metres at a time; an otyugh's tentacle
  (Medium or smaller); a giant frog's bite; a mimic's pseudopod; and a shambling mound that lands both its
  slams engulfs them (blinded and restrained, a DC 14 Constitution save every round or 2d8 + 4). The
  escape DCs are the SRD's, built into `src/srd.js` with the rest of each creature's numbers
  (`scripts/build-wanderworld-srd.mjs`), so any creature whose SRD attack grapples holds in the same way. The held can't walk away and stay
  where they're held. A bar at the top says what holds you and its DC, with a Break free button; pushing
  hard on the move keys tries too. Each try is the better of Strength (Athletics) and Dexterity
  (Acrobatics) against the DC; by turns it's the player's action. The hold ends when the creature is
  beaten, knocked back, stunned, runs, or lets go after a minute. Switch: **Creatures grab and hold**.
  Off, a frog's or a mimic's grab is the plain Grappled condition, shaken off by itself.
- **Vines (Wanderworld's own rule).** An awakened shrub's blow, and a shambling mound's slam that doesn't
  engulf, can catch someone's legs: restrained for about eight seconds (a turn by turns), escape DC 10.
  Switch: **Vines catch your legs**.
- **Throws (Wanderworld's own rule).** Anything Large or bigger with a Strength of 18 or more and no hold
  of its own (an ogre, a troll, a minotaur, the giants) sometimes grabs someone Medium or
  smaller and throws them: 3 metres at Strength 18, further for a stronger or bigger one. A Strength or
  Dexterity save against 8 + its proficiency + its Strength modifier avoids it. They fly in an arc, land
  prone, take 1d6 falling damage for every full 3 metres (at least 1d6) and get up. A throw never goes
  through a wall, a tree or a rock, or into deep water, and doesn't happen where fights are kept out.
  Switch: **Giants grab and throw**.

By turns, "grapple" and "throw" are among the moves the AI can choose for a creature that has them. In a
narrated moment, who is held or thrown is in the lines the AI tells, so it hears of it only when AI
narration is on.

### Fight display and defeat

What a fight shows, and what happens when you're beaten and stay down (`src/fighthud.js` for the data,
`src/plates.js` for the nameplates, `src/fightbar.js` for the bar and the cards). None of the display
changes how a fight goes. It's in **Settings → Inventory → Fight display**, except the last switch, which is
under Combat.

- **Nameplates.** Each creature in a fight has its name, an HP bar coloured by how hurt it is (green,
  yellow, orange, red) and a mark for each condition on it (↓ prone, ☠ poisoned, ! frightened, ✋ held,
  # restrained, ✶ stunned, ≈ slowed, ✕ down). Companions and people fighting you have the bar over their
  name tag. A bigger creature's plate floats higher (its body is measured once). Plates fade with distance,
  fade out close to the camera, and ten at most are up at once; each is one canvas sprite, drawn again only
  when what it shows changes, and disposed as soon as it's not wanted. **Name and HP over heads**: **Always in
  fights**, **Sometimes** (only one that's hurt, has a condition, is aimed at, or whose turn it is) or **Off**.
  **Plates over hostile creatures** shows them before a fight begins.
- **The turn order.** By turns, the bar at the top shows a card for each fighter in initiative order: name,
  HP bar and numbers, conditions, and a gold edge for whose turn it is. Under it, the last thing that
  happened in a few words ("The wolf bites at Zoey: a hit, 4 damage · 14 vs AC 12"); Before opens the
  lines before it, and the chat keeps every roll whole. With more fighters than fit in one row, and on a
  phone, the cards are small chips in one row: name and HP bar, with the numbers of whoever's turn it is and
  whoever you aim at (blue edge). Drag the row along, or turn the mouse wheel over it, for the rest ("+4"). It
  never takes more than a third of the screen's height, a quarter on a computer, and on a phone the chat is a
  line while you fight a pack.
- **In real time** a smaller list at the top shows you, your companions and what you're fighting, the same
  way (**Real time: fight list at top**).
- **Creatures' numbers.** With **Show creatures' exact HP** off, a creature's HP is a word (Unhurt, Scratched, Wounded,
  Badly wounded, Near death) and its bar moves in quarters.
- **Info cards.** Tap or click a name on a card, or a plate, for that one's card. A creature's comes from the
  5e SRD (`srd.js`, built by `scripts/build-wanderworld-srd.mjs`): size, type and alignment, AC, HP,
  speed, senses, challenge, ability scores, damage resistances, immunities and vulnerabilities, the
  conditions it can't be put in, and its traits and actions shortened to a line each. A companion's or a
  person's shows their class, level, HP, AC and conditions. **What you know of a creature**: **Everything**, or
  **Only what you've learned** (at first): its attacks once you've seen it attack, its AC once you've
  fought it, and how each kind of damage you've dealt it went. The first time you open a kind's card you
  roll Intelligence (Arcana for dragons, elementals and monstrosities, Nature for beasts, giants, oozes and
  plants, Religion for the undead and fiends, History for people) against DC 10 plus its challenge rating;
  pass and you know all of it. It's rolled once a kind and kept with the world.
- **After a defeat.** With **When your HP runs out** at **Stay down until Respawn** and **Those who
  beat you stay over you** on (Combat, on at first), what beat you stays near you and isn't counted away
  by **New monsters every (minutes)** (it's in `herd.js respawn`'s keep set). An outlaw stands over you and, if a defeat
  costs money, takes it there and then (not again when you get up); a beast circles you; a monster stands
  guard. A line in the chat says who stands over you, and a card offers Plead (Charisma (Persuasion), or
  Wisdom (Animal Handling) with beasts alone, against DC 10 plus the strongest one's challenge rating, 2 more
  each try; the mindless can't be pleaded with), Wait (they may lose interest and go) and Struggle
  (Constitution against DC 10: up with 1 HP, and the fight is on again). With AI moments on, the narrator is
  told in one short line who stands over you, and the plea is told too, so you can play it out in the chat.
  Respawn gets you up at home at any time. Overridden by Undefeatable (you never go down), being indoors,
  and places where **Where people may confront you** keeps fights out (there they let you be).

### Your party

How the people travelling with you follow you, sit and lie down with you, and move in a fight. It's all
rules, with no AI call unless you turn on the AI's words for asking. **Settings → People → Your party** has
a switch for each part, each explained.

- **Following, closely or loosely.** **How closely they follow**: **Close** is the tight line just behind you;
  **Normal** (at first) is a little further back and out to the sides; **Loose** further still. In Normal
  and Loose, when you stand still a few seconds each wanders a step or two about their place and looks
  round. They come back when you move off, and run when they fall behind (`npcs.js FOLLOW_SPREAD`).
- **Sitting and lying down with you.** When you sit or lie down (a bench, a log by a campfire, a bed, a
  tent, or the ground with C), each takes a free seat near you, or a free bed when you lie down on one.
  With none free they sit on the ground beside you, with the people's sit-on-the-ground pose, and they
  get up when you do. **They sit and lie down with you** off: they stand by.
- **Sharing your seat.** On a log, a bench, a bed or a tent's bedroll, those on the ground can share it.
  **With no seat for them**: **They ask to share yours** (at first) has the first of them ask in the chat,
  with Yes and No to answer (or type yes or no; getting up is a no); **They squeeze in** has them just do
  it; **They sit on the ground** never shares. Up to four of you fit on one, packed closer the more there are (0.62 m apart for two,
  0.52 for three, 0.44 for four, closer than two bodies' width), sitting or lying side by side. The chat
  says how tight it is, and the AI is told (a companion is "sitting on a log by the campfire, squeezed
  together with" you; you are "squeezed together with" them). **The AI words their asking** (off at first)
  has the AI write the line they ask with, in one short call (`/combat-line` with `calm`); off, it's
  a plain line of the game's own.
- **Lying down in a tent.** A campsite's tent has Lie down as well as Sleep: you lie down awake on its
  bedroll to rest and talk, as on a bench, and the time goes on as usual. Your party may lie down beside
  you.
- **Moving about a fight.** **They move about in a fight** (on at first): in real time and in
  turn-based combat each companion goes where their role has them (`tactics.js allySpot`), instead of
  keeping their place behind you. One who strikes (a barbarian, fighter, monk, paladin or rogue) closes
  in on the nearest creature and works round it; an archer (a ranger) keeps a good distance, moving round
  to where nothing is in the way of a shot; a caster stays back behind you, never so far that their
  spells fall short. With **Creatures use tactics and cover** on, archers and casters take cover behind a
  tree or a rock first, as creatures do. They walk and run with the same collisions as everyone else. In
  turn-based combat they move on their own turn, as far as a turn allows, and stay there until their
  next one; when the fight ends they come back to follow you. Off: they keep their place behind you,
  and in turn-based combat one who strikes still closes in.

### Abilities of your own

**Inventory → Sheet → Add your own ability** puts something you can do on your sheet, like the other lines
you add: a name, a few words on what it does, and if you like:

- **Uses** and when they come back: per short rest (the Sheet's Short rest button), per long rest (a
  sleep, which brings back the per-day ones too), or per day (each new day of the world). Left empty,
  it's at will. Uses left show as a number you can change by hand.
- **Dice** for what it does: damage, or healing. Damage goes at what's in front of you, played as a spell
  (an attack roll, or with a save, a saving throw for half); healing heals you.
- **A saving throw**: a DC and the ability it's made with (Dexterity, Wisdom…).

Use it with its Use button, from Abilities on the fight bar (in turn-based combat it takes your action),
a number key (Inventory → Hotkeys), or by typing `/use <ability>` in the chat. Each use is counted off,
and the chat says which come back after a rest. One with damage dice needs combat on; one with no dice
is told in the chat as done. Edit writes it afresh; untick it and Delete takes it away. The AI is told
your abilities with your sheet ("Fire Breath (2d6 damage, DC 13 Dexterity save; 1 of 2 left, per short
rest): a gout of flame"), and they're kept in the world's save (`sheet.js checkAbility`).

Companions can have abilities too (**Inventory → Sheet → Your companions → Add an ability for…**), kept on
a sheet of their own in the save. In a fight they use theirs now and then while they have uses: damage
at the creature they're after, healing on you when you're hurt, or on themselves. Their uses come back
with your rests, and the AI is told of them with your sheet.

### Factions and regions

Factions come from lore: `ww:faction:Thieves Guild` on an entry makes it the faction's lore,
`ww:member of:Thieves Guild` puts someone in it, and `ww:enemy of:The Crown` on a faction's entry makes
the two enemies. All of this runs on the game's own rules. The only thing the AI gets is one sentence,
and that can be switched off.

- **Standing.** Journal → Factions shows how each faction regards you, from −100 to 100, in words:
  Hated, Hostile, Wary, Neutral, Liked, Trusted, Honoured. It moves a little with what you do. An
  errand for one of its people, creatures beaten on its land and trading at its shops (once a day)
  raise it. A blow at one of its guards lowers it, and beating one lowers it more. It moves at most 20
  a day, and helping a faction lowers your standing with its enemies by a third as much. The slider
  sets it by hand, and Lock keeps it where it is. It's saved with the world.
- **What it changes**, each with its own switch in **Settings → World → Factions**:
  - **Standing sets their prices**: prices at the faction's shops (in its land, or where one of its people
    works) go up to a fifth more when you're Hated and a fifth less when you're Honoured, on top of haggling.
  - **Hostile: their people won't talk**: while you're Hostile or Hated, its people won't talk to you.
  - **Hostile: their guards attack**: its guards come for you, as hostile creatures do; in their own town
    only with **Hostile: their land isn't safe** on. With it off, guards fight back only when struck.
  - **Hostile: their land isn't safe**: nowhere in its land counts as a safe place, not even its town. Without
    this, its guards keep to the rule for towns in **Where people may confront you**.
  - **Tell the AI their standing**: with AI conversations on, one short sentence tells the AI how a speaker's
    faction regards you.
- **Regions with a purpose.** Travelling off the map's edge makes a new region, and it can be made for
  a purpose:
  - a faction's walled town, with banners in its colour and guards on its square and its watchtower;
  - a bandit stronghold, whose gate is a cave mouth in a hillside;
  - a few outposts with watchtowers;
  - a smaller town, or several hamlets;
  - a ruin over a dungeon, or a hillside of caves.

  `ww:region:east` on a faction's entry makes the region east of home its land. On any entry,
  `ww:region:north-east:stronghold` or `ww:region:far north:ruin` give a region a purpose.
  Journal → Factions can give the next region one way a purpose by hand, and quests do the same.
  Otherwise the world's seed decides, the same for the same world, giving a faction's land only to a
  faction that has none yet. Once a region has a purpose it keeps it. Off (**Settings → World → Factions
  → New regions can have a purpose**), every new region is countryside and hamlets.

- **Entrances.** A stronghold's gate and the mouths of ruins and caves are cave mouths. Each one names
  the deep place it leads to (`deep`: cave, cavern, dungeon or stronghold). What's inside comes with
  the deep places.
- **The map.** On a faction's land the region map has a border in its colour. Under it, Journal → Map
  shows the regions round you that you've been to, plus any your lore or a quest told of (paler). Each
  faction's land is in its colour, and a letter marks the other purposes.

A faction's town has the region's own people (see Regions and travel), its guards, and any of its
people your lore puts there; the region's own people aren't members of the faction. The guards wear the bandits' clothes, and with bandits switched off
in **Settings → Creatures → Kinds** there are none.

### Quests

Work to take on, from the noticeboard, from asking someone "Any work going?" in a conversation, or from
a lorebook entry keyed `ww:quest:<title>`. The game makes its own quests from what your world has, with
no AI; the AI can put them in words of its own, or write whole ones (**Settings → Quests → What the AI writes**, Nothing at first).

- **Offered.** A card shows who's asking, what they want, the first step and the reward, with Accept and
  Decline. There are four ways to one:
  - **The noticeboard** holds up to three quest notes, no two alike, each saying roughly how long it is. A new one goes up a
    while after you take one down (**Settings → Quests → How often work is offered**), and an old one comes down in the end.
    Errands from the noticeboard are one-stage quests.
  - **Somebody with something to ask**, one person at a time: (!) by their name, and a line when you're near. Talk to them and
    they say so. Turn them down and they won't ask again.
  - **What you hear.** Ask "What's new in town?" or "Heard any rumours?", or stand near two people talking, and it can lead to a
    quest: it goes in Journal → Quests → Heard, up to three at a time, for three days. Go and ask the one it's about. **Settings
    → Quests → People bring you work** turns this and the one above off.
  - **"Any work going?"** as before.
- **Stages.** Each stage is one thing the game can see happen: talk to someone, go somewhere, find so many
  of something, bring it to someone, beat so many creatures near a place, go down into a cave, free a
  captive held there, travel to another region, or choose an answer. A choice comes up on a card; put it
  off and it waits in Journal → Quests. Every stage is checked against the
  world before a quest is offered, so a quest you can see can always be finished.
- **The game's own.** Hunts near a place out in the country, things to find and bring, someone to ask and
  somewhere to look, a theft to get to the bottom of, a cave to go down into, a captive to free and a
  region to scout.
  The quests you've had lately are remembered, so the next one is of a different sort.
- **Stories.** Some of the game's own are played out on cards, with several ways through and more than one ending:
  - **Taken below**: a rescue, with a carter who knows another way into the cave, if you ask.
  - **Who took it?**: four people it could have been, and three things to go on: what whoever asked says, what a witness saw,
    and what you find by searching. Any two of them leave one name. Name the wrong one and you've somebody to face; with all
    three you can face the one who did it, and keep it to yourself.
  - **What goes by night**: watch a place after dark, and settle it with whoever comes out. Then decide what to say about it.
  - **The one who left**: someone grown has gone to the next region. Find them, hear them out, and decide what to carry back.
  - **The boundary stone**: two neighbours, a stone that's moved, and you to say where it goes. The ground may say more.
  - **Bad blood**: carry an insult from one person to another, or don't. How the two see each other changes with what you say.
    They're people who really can't abide each other, if there are any here, and never your own characters.
  - **What's owed**: collect a debt from someone who hasn't got it.
  - **A remedy**: find what's missing for it, take it to whoever's sick, and look at them first.
  - **A letter never sent**: find out who it was for, and whether to read it before you hand it over.
  - **Didn't come back**: find someone lying hurt out in the country, and get them home, or don't.
  - **Bones in the wrong place** (needs the deep places): bring them up, find whose they are, and bury them.
  - **Half a map** (needs the deep places): find one half below ground, get the other from whoever has it, and dig.
  - **Something at the sheep** (at night): sit up by the fold, see what comes, and decide what to do about it.
  - **Crates by night** (at night): watch who brings them in, and choose who hears of it.
  - **Don't look inside**: carry a sealed box to the next region. Somebody on the way wants it too.
  - **The wager** (at night): stay out from dark till first light, or say you did.
  - **A light among the graves** (at night, needs a graveyard): find out what it is, and what to say.
  - **The horse that won't get up**: get it on its feet, and find out what made it ill.
  - **Two buyers**: find an old book that two people want, and choose who has it.
  - **A quiet word**: bring round three people who have a say in the next reeve.
- **The card** comes up when you talk to them with something new to tell or choose. Put off, a line in the conversation,
  "(Quest: …)", brings it up again. Whoever asked you knows you from then on.
- **On a card**, each line says what it takes: a check with the number to make and your bonus, or a price. A search you miss
  still finds it, but costs an hour, so nothing can be searched in a turn-based fight. Journal → Quests lists what's worth doing first (◦) and what you know so far, and the
  waypoint leads to it.
- **Stealing.** With anyone near who can see you, a theft takes the worse of two rolls, and the card names them. Miss it and
  they think less of you. Companions who see it say so, think a little less of you, and stay.
- **People a quest brings.** When a story needs someone your town hasn't got, they come for it, and are about like anyone else
  until the day after it's over. The thief, whoever's in trouble, and whoever insults or is insulted, is always one of them or someone made for the
  world, never one of your own characters. They've business of their own, and don't join your party, but for someone you've found hurt:
  they walk back with you, and catch up if they're left behind.
- **The AI's words.** With **What the AI writes** on **The words**, one call has what people say in a quest, and what's told, said
  in the way of your world. The game still picks the story, the people, the places, the twist and every ending. Anything you have
  to go by stays in the game's own words: clues, claims, directions, terms, what you're given, what you're to do and what a choice says it is. It's
  asked for before you want it, and nothing waits for it: a quest you take first goes on as it is. Each line is checked by itself,
  and one that lost a name, got too long, or speaks of a number, coin, a thing or somebody the game didn't put there keeps the
  game's words; so does one that says "not" where the game doesn't. What a conversation or the chat keeps of it, that the AI may be
  told later, is the game's own line: only the screen has the other. The small jobs (a hunt, something to fetch) and quests from your lore keep their own words.
- **Whole quests by the AI.** With it on **Whole quests**, one call writes a quest, all its stages at once, from short lists of the
  people, places, creatures, items, caves and regions here, and the lore entry's text for a `ww:quest`. Anything it names that the
  world hasn't got is matched to something close (the mill by its kind), and if that can't be done the quest is turned down and the
  game's own is offered. A conversation waits 20 seconds at most.
- **AI quests a day** (3 at first, by the game's days) is the most calls for either, and **The AI mends quests gone wrong** counts
  with them.
- **Other regions.** A stage in another region puts your waypoint at the edge that way, and the map of
  regions marks it with "!". A region a quest sends you to is given its purpose (a bandit stronghold,
  outposts, a ruin, a hillside of caves) when you accept, and keeps it.
- **What a quest owns.** A hunt's creatures are put in the world at its spot and stay through the
  monsters' respawns until it's done. A captive is held on the first level below the quest's cave, and that cave always
  leads down while the quest needs it.
- **What comes out later.** A lie that's believed can still come out, through somebody who saw what you did, or was part of
  it, or was told by one of those; or through what's there to be found: a letter, a dog's collar. Each has one chance in twelve
  a day, for twenty days, and only while they and whoever you lied to are about. With nobody who knows and nothing to find, it
  never does. Your own characters never tell on you, and nor do people who are fond of you. Journal → Quests → Not forgotten
  says who knows. Till then you can own up, or ask whoever knows to keep quiet, or pay them to. Once it's out they think less
  of you and want a word: own up, put it right, deny it or walk away. (Your own characters only hear of it, and accuse nobody.)
  **Settings → Quests → Lies and thefts can come out** turns this off.
- **A theft** that somebody saw comes out the same way, to whoever it was taken from. And a captive's captors know what you did to
  them, for as long as one of them is left: beat them all and they tell nobody.
- **Somebody you let go** (a captive, a thief, someone in hiding) may be back within the fortnight, whatever you said of them:
  in want of work, with something to share, with a warning, or not alone.
- **What's left in the town.** A headstone by the graveyard (or the temple) for a captive you said was dead, or for bones you
  brought home; it's taken down if they turn out to be alive. A new reeve's banner on the square for 28 days. And things people
  talk of, when you ask what's new. **Settings → Quests → Quests leave their mark** turns these off.
- **Grudges and favours.** Walk away from that and it's held against you for a while: prices are a quarter higher at their shop.
  It fades. A few quests end with something that lasts: a fifth off at one shop for 28 days, a tenth off all over town with a new reeve you helped, or the use of a horse for a week
  if you haven't one.
- **What a quest leaves for you.** Something to take has a gold marker over it, below ground or out in the country, always
  where you can walk to it and never in a chest. It stays through sleep, travel and loading the game, and Regenerate moves it
  with its place. Once taken it's kept with the quest, not in your inventory, so it can't be sold or lost. Someone hurt lies
  where they fell till you see to them.
- **Captives** (`captives.js`). The quest says which cave, who has them and what you can do. They're held in a stockade's
  cage, a gaol's cell, a ruined keep or a corner well in, with two or three bandits, goblins, kobolds, hobgoblins or orcs
  right by them (your settings and level decide which). The level's map marks them once you're near. The captors talk
  first. Go up to them or to the captive for a card with every way out, what it takes and what happens if it fails:
  - **Fight**: all of those few, and whatever else is near enough to join in. With them down, cut the captive loose.
  - **Persuade, lie or threaten**: a Persuasion, Deception or Intimidation check. Fail, and the price goes up; caught
    lying, they won't deal with you that day, unless there are fewer of them; a bad threat is a fight.
  - **Pay**: the price goes by your level and by who's held, and it's on the button. The reward covers the
    first price asked, not a dearer one after words that failed, or at a higher level later.
  - **Cut the ropes unseen**: Stealth against what they notice. Fail, and they attack (with fights off, the price goes up,
    as it does for a bad threat).
  - **Spells on the captors**: with every one of them asleep, stunned or held fast, the ropes are cut with no check. In a
    turn-based fight that takes your action. Charmed captors don't fight until they're struck, and with all of them
    charmed your talk checks have advantage.

  The captive then comes with you as one of your party. They're no fighter: they keep back, can be hurt, and come round
  after the fight if they fall, as a companion does. Bring them to whoever asked for the whole reward, or talk to them
  and send them home alone for half. Parting any other way (**Send home** in your party list, or travelling on while they wait) sends them
  home too. All of it works without AI; with AI conversations on they answer in their own words, and the model is told
  only what they lived through: not your card, your sheet, the world's lore or your other quests. That goes for a line
  the AI writes for them in a fight too. **Settings → Quests →
  Freed captives come with you** off: once freed they go home by themselves, and you tell whoever asked, for the
  whole reward.

- **A captive who isn't brought home.** About one in three of them doesn't want to go home, for a reason of their own:
  the road, somebody far away, or a debt. Ask whoever sent you, or anyone who lives there, "What can you tell me about
  Wat?" before you go, and you may hear a sign of it. Once they're out they say so. Bring them back anyway for the whole
  reward, or let them go.
  - **Leave them** where they're held, from the captors' card. Until you've told whoever asked, you can still go back.
  - **Kill them**, held or on the way back. It's asked twice, takes your action in a turn-based fight, and is only offered
    with fights on and **Settings → Quests → You can kill a captive** on (it is at first). It's
    only ever someone a quest made. Captors who are awake go for you.
  - **Tell whoever asked.** Talking to them brings up a card: the truth, part of it, or a lie (that they were dead when you
    got there, or weren't there). The game judges which it is by what really happened, not by the words. A lie takes your
    Deception against 12, or more for someone whose class is trained in Wisdom saves. News of a death, or of someone who
    isn't coming home, pays half; a lie that isn't believed, half of that, and they think less of you. Own up to a
    killing and they're your enemy. Experience goes by what you did: all of it for someone freed, half for someone
    killed, none for someone left.
  - **Who saw** is kept with the quest: people near enough with nothing in the way, and captors who were awake. You're
    told who, or that nobody did. Companions who saw say what they think, think less of you, and stay. Someone who asked
    and saw it for themselves needs no telling, and can't be lied to.
- **When things go wrong.** If someone a quest needs is gone from the world, a place has changed, or
  time ran out, the quest repairs itself where it can (the nearest place of the same kind), takes a turn when it
  has one (someone else saw it too, their kin hears the news, you make it right with the one you wrongly
  named), or ends, and the Journal says why. A setting that stands in its way (fights, the deep places, the
  inventory or other regions' people switched off) only has it wait, with any time limit standing still: the Journal and the
  line on screen say what for, and it goes on once that's back on. With the AI's quests on, one more call can write a new stage
  for a quest with no plan for what happened. Failure branches and time limits each have a switch.
- **Names.** You know who asked you for something by name, and whoever a quest sends you to.
- **In a conversation**, a quest's own lines come first, edged in gold.
- **Journal → Quests** has what you've heard, then open quests, with their stages so far, what's worth doing first, what you
  know, what there's reason to suspect and what you did, then the finished ones and how they ended. Track
  puts one on the line at the top of the screen and on the map (**Quest line on screen**); Give up keeps it,
  given up. **Settings → Debug** has **Finish this stage**, **Fail this stage** and **Show this quest's
  state**.

The game sets the rewards, not the AI: coins by the quest's length and your level, put in your inventory
when Quartermaster keeps it, and experience on your sheet (an eighth of a level for each stage, half a level
at most). Whoever gave you the work thinks better of you for it, and work for one of
a faction's people raises your standing with that faction.

### Days, weeks and months

**Journal → Days** keeps a summary of each day: how things stood in the morning and how they stood when the day
ended. What went up and came back down in between isn't listed. The game works it out by its own rules, and
none of it is sent to the AI or kept as anyone's memory.

- **Today** shows the day so far. **Days**, **Weeks** and **Months** list what's over, newest first. A row is
  one line until you tap it, and quiet days in a row share a line ("Days 4 to 6: quiet.").
  Spells cast don't make a day, a week or a month eventful: with nothing else in it, it is quiet, and its line
  ends with the spells ("Day 4: quiet. Cast: Light").
- **What it follows:** your level, quests, the people you've met and how they see you, your party, your home,
  faction standing, regions reached and the first time down a cave, fights, close calls, finds (chests, remains,
  hidden ways, what you gathered and made), spells learned and prepared, the spells you cast and how many times,
  scenes played, the season and storms, captives you freed, townsfolk who fell out or grew closer, and money.
  Money needs Quartermaster.
- **Fights** tell how it went for each creature: beaten, charmed or calmed, put to sleep, or run from you, whether
  it lost its nerve, chose to go, or was driven off by Fear or Turn Undead. A creature is in one of those only,
  the last that happened to it that day. Creatures held, people you knocked out and times you were beaten are
  told too. What your companions do counts with yours, except for the spells cast, which are yours alone.
- **Close calls:** you went down and pulled through, you were held and broke free (once a fight, however many
  tries it took), or a companion went down.
- **When a day ends:** at 4 in the morning, or when you go to sleep for the night. That is a sleep of 4 hours
  or more that begins after 20:00, or any sleep that runs past 4:00. The day ends as you lie down, so what
  the sleep restores belongs to the new day. A nap ends nothing, and neither does a second sleep the same
  night. Hours waited or travelled across 4:00 end the day too. What a journey brings, such as a new region,
  counts for the day you set out. With **Settings → World → Time and weather** set to always day or always
  night there is no 4:00, so a day ends when the hours you sleep, wait and travel add up to 24. A day that is
  open when you make that change stays open until then. Nothing passes while the game is closed.
- **Weeks and months:** seven days make a week and four weeks a month, whatever a season's length is set to.
  A week or a month keeps what changed across it and the events that last that long: a chest opened is told
  for its day, being beaten and close calls for their week, creatures beaten or calmed and spells cast for the
  month. The last 28 days, 26 weeks and 60
  months are kept.
- **The card on waking:** after a sleep, a wait or a journey that ended a day, a card at the top of the screen
  shows up to four lines of the day and a button to the Journal. These come first, in this order:
  1. You were beaten, or went down and pulled through.
  2. Someone was lost or freed: a companion fell or left, a tie ended, someone moved out, a captive was freed.
  3. A new region.
  4. A quest done or failed.
  5. A new level.

  Room left over goes to the first other line of each kind of thing, in the Journal's order. A row in the Journal
  that is shut shows its first two lines by the same rule.

- **Closing the card:** it closes by itself, or by a tap anywhere on it, **Close** or Esc. It doesn't show during a
  fight. While you aim or place a spell, hold a long cast, are held, talk, or have a window or a choice open, it
  waits until you're free. On a phone it takes no control's place: the chat window moves down for as long as the
  card is up, or the card stands beside it on a phone held sideways. A quiet day has no card,
  and spells cast alone leave it quiet.
- **Copy as text** under a day, a week or a month copies it as plain text, and **Copy everything as text**
  copies all that's kept, oldest first. That is the way to put it in a lorebook for now.
- **Settings → World → Days** switches the summary off, switches the card off, and has a switch for each kind
  of thing. Switching the summary off drops today so far and keeps the days before; switched on again, today
  starts from that moment. A kind switched off is still kept, so it's back when you switch it on. **Delete the history**, at
  the foot of the tab, asks once more first.

A world made before the summary existed starts its history on the day you next open it.

### Regions and travel

Every region beyond home is made the first time you go there, from the world's seed and where it lies
on the map of regions, so the same world always makes the same regions. All of it runs on the game's
own rules. The AI is only called to describe a region when you arrive, and only if you switch that on.

- **Lands.** Each region is farmland, forest, hills, marsh, snowy highlands, rocky badlands or a
  lakeside. The far north is cold, and two slow patterns (how wet, how high) decide the rest, so
  neighbouring regions tend to be alike. A land has its own:
  - hills, mountain ranges, river and places out in the country (farms and a mill in farmland,
    cottages in the forest, ponds in a marsh, a lake about 50 m across at a lakeside, caves in the hills
    and badlands);
  - trees, rocks and ground (pines under snow in the highlands, dead trees and mud in a marsh, bare
    dirt and boulders in the badlands), and how wooded it is from the world's own How wooded (a forest is
    deeper wood, farmland and hills more open, hills and badlands heath), easing back to the world's own
    near its edges so no line shows in the trees where two regions meet; a region with no land of its own
    leans its own seed's way;
  - weather: a marsh is often misty, the badlands seldom see rain, and the highlands are always in
    winter;
  - monsters, with **Settings → Creatures → How many → Only where they'd be found** on: forest, marsh, snow and
    badlands kinds turn up three times as often in their own land.

  Home keeps its own land. A region's name and its settlement's name come from its
  land: the Reed Fens and Reedwick, Frostmark and Rimestead.

- **People.** Each region's settlement has an inn and a shop, and people of its own: someone at each
  inn, shop, smithy, temple, hall and farm (a few of each at most), and the rest in its houses with the
  land's work (woodcutters, eel-catchers, trappers, miners). Each has a name, a job, a home, a temper
  and a usual day (`schedules.js usualDay`). A hamlet has six people, a village nine, a town twelve, a
  city fourteen. They're made the first time the region is built and kept with it, so they're the
  same people when you come back, and what they think of you and remember is kept with the world.
  Only the people of the region you're in are about. Someone who joins your party comes with you to
  other regions and is about wherever you are.
- **Travel.** Walking off the edge takes you to the next region. **Journal → Map** lists every region you know (the
  ones you've been to, and the ones your lore or a quest told you of), nearest first, with its land,
  its purpose and whether a quest has something there. The map of regions above the list shows each
  land in its colour, the roads between neighbouring regions you know, and a ! where a quest has
  something for you.
  - **Walk there** goes by road through regions you know. Each region takes five hours on foot
    (Settings: two to eight), and a journey takes 20 hours at most. You arrive at the edge you came in
    by.
  - **Coach**, at an inn or a tavern, goes to any region you've been to in half the time, for a fare
    for each region on the way (Settings: free to 40 coins), taken from your coins. You arrive at the
    inn there.
  - The hours pass on the way (with **Settings → World → Time and weather → Time** on **Always day** or **Always night**
    the sun stays where it is), and everyone is where that hour has them. Your party and their animals come along.
  - Sometimes two or three hostile creatures of the land you arrive in are waiting on the road ahead
    (Settings: off, rare or often; half as often by coach; only kinds that are on in Settings →
    Creatures).
- **Settings → World → Regions and travel** has a switch for each part: lands, the regions' own people,
  the AI describing a region you arrive in (off at first; it needs **AI conversations**, **AI moments** and
  **…when you use things**), travel by road and coaches. It also sets the coach fare, the hours a region takes on foot and how often something meets
  you on the road. With lands off, a new region is plain countryside; regions already made
  keep their land, and a region's purpose (Factions) is given either way.

### Lorebook keywords

Wanderworld acts only on lorebook keys written `ww:<what>:<value>`, so an entry's ordinary trigger words
never set anything by accident, and an entry's title alone links nothing. `ww` marks the key as
Wanderworld's, `<what>` says what it's for, `<value>` is what's given. Put them in an entry's keys, next
to its usual ones.

- Spaces round the colons and capitals don't matter: `ww : owned by : Mira` is `ww:owned by:Mira`.
- A key with no `<what>` names what the entry is about: `ww:tavern1`, `ww:Mira`, `ww:world`.
- `you`, `me`, `I`, `player` and `persona` all mean you; `them`, `they`, `him`, `her`, `char` and
  `character` all mean the person the entry is about. `ww:i know:char` is `ww:you know:them`.
- Keys are separated by commas in Marinara's lorebook editor, so a key can't hold one; `-` and `:` in
  a value are fine (`ww:work:10:15-18:45`). Each key says one thing: repeat it for more.

Menu → Settings → Help in the game has this list too, and a prompt to give an assistant (Professor Mari,
or any) along with a lorebook so it adds or corrects the keys. Journal → World → Check ww: keywords
lists any it didn't understand, and why.

**What an entry is about**

| Keyword                            | On        | What it does                                                                                                                                                                                                                                                 |
| ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ww:tavern1, ww:home6, ww:forest1` | any entry | The entry is that place's lore. Places are numbered by kind (Journal → Places shows each one's). A number the world doesn't have yet is built: ww:smithy3 makes three smithies.                                                                              |
| `ww:tavern, ww:forest`             | any entry | Lore for every place of that kind.                                                                                                                                                                                                                           |
| `ww:world`                         | any entry | Lore that's active everywhere.                                                                                                                                                                                                                               |
| `ww:Mira, ww:you`                  | any entry | The entry is about that character (by their name), or about you.                                                                                                                                                                                             |
| `ww:character:Mira Saxton`         | any entry | The entry is that person (with no name after it, the entry's title is the name). A card you chose for the world with exactly that name is who it means; otherwise a person is made for that world from the entry, and one model call fills in their details. |
| `ww:faction:Thieves Guild`         | any entry | The entry is that faction's lore, active for each of its members.                                                                                                                                                                                            |

**Places**

| Keyword                   | On                 | What it does                                                           |
| ------------------------- | ------------------ | ---------------------------------------------------------------------- |
| `ww:name:The Gilded Stag` | a place's entry    | Names the place.                                                       |
| `ww:located in:town2`     | a place's entry    | Puts the place inside another place or group.                          |
| `ww:group of:home`        | any entry          | Makes a group of every place of that kind, with the entry as its lore. |
| `ww:closed:22-6`          | a place's entry    | When it's closed: its door says so and the AI is told.                 |
| `ww:owned by:Mira`        | a building's entry | Mira owns it. If nobody in the world is called that, a person is made. |

**People**

| Keyword                                                                                | On                  | What it does                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ww:body:woman (or man)`                                                               | a character's entry | Their body, when they have no 3D model.                                                                                                                                                                                                                                                                                                                                        |
| `ww:looks:tall, ww:looks:red hair, ww:looks:elf`                                       | a character's entry | How their built-in body looks: height (tall, short), build (slim, stocky, muscular, heavy…), a race with its own build (dwarf, halfling, gnome, elf, half-elf, half-orc, tiefling), an anthro body (wolfkin, wolf-folk, dragonborn), hair (bald, long hair, red hair, blond…), skin (pale, tanned, dark skin), eyes (blue eyes…). One word a key; their Look card comes first. |
| `ww:lives in:home6, ww:works at:smithy1, ww:owner of:tavern1`                          | a character's entry | Home and work.                                                                                                                                                                                                                                                                                                                                                                 |
| `ww:work:10:15-18:45, ww:home:22-7:15, ww:eat:12-13 at tavern1`                        | a character's entry | Their day (home, work, eat, visit, sit, walk), in quarter hours, over midnight if need be.                                                                                                                                                                                                                                                                                     |
| `ww:temperament:aggressive (passive, gentle, calm, grumpy, fierce, aggressive)`        | a character's entry | What they're like with anyone they're against: how readily they square up.                                                                                                                                                                                                                                                                                                     |
| `ww:manner:shy (shy, quiet, friendly, outgoing)`                                       | a character's entry | How readily they come over and greet people.                                                                                                                                                                                                                                                                                                                                   |
| `ww:voice:gruff (natural, cosy, dramatic, witty, terse, gruff, formal, cheerful, sly)` | a character's entry | How they talk, instead of the setting's way.                                                                                                                                                                                                                                                                                                                                   |
| `ww:member of:Thieves Guild`                                                           | a character's entry | Puts them in that faction.                                                                                                                                                                                                                                                                                                                                                     |

**People and you**

| Keyword                                                    | On                  | What it does                                                                                                           |
| ---------------------------------------------------------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `ww:enemy of:you, ww:friend of:you, ww:sister of:you`      | a character's entry | What they are to you. Any relationship (friend, rival, enemy, mentor, family…) or role (sister, father, wife…).        |
| `ww:sister of:Tam, ww:rival of:Fen, ww:friends with:Mira`  | a character's entry | What they are to someone else (one way; the other's entry says theirs).                                                |
| `ww:acts:rude (rude, aggressive, attacks, afraid, avoids)` | a character's entry | What they do when they see you, whatever they are to you: won't greet you, comes at you, attacks on sight, keeps away. |
| `ww:i know:them`                                           | a character's entry | You know their name from the start (a Stranger otherwise).                                                             |
| `ww:knows:you`                                             | a character's entry | They know your name from the start (they won't use it otherwise).                                                      |

**The world**

| Keyword                                                                                               | On                       | What it does                                                                                                 |
| ----------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `ww:settlement:city (hamlet, village, town, city)`                                                    | the entry keyed ww:world | The main settlement's size, where New world left it on Surprise me. (ww:town3 adds two hamlets.)             |
| `ww:walls, ww:size:large, ww:season:winter`                                                           | the entry keyed ww:world | Walls, the world's size (small, normal, large, huge, massive), and the season (winter lies under snow).      |
| `ww:caves:systems (mix, small, caverns, systems), ww:passages:twisting (straight, winding, twisting)` | the entry keyed ww:world | Which caves lie below the mouths and how much their passages bend, where New world left them on Surprise me. |
| `ww:wooded:deep (open, light, mixed, heavy, deep), ww:ground:heath (mixed, meadow, heath)`            | the entry keyed ww:world | How wooded the land is and what its open ground is, where New world left them on Surprise me.                |
| `ww:hills:rugged (flat, gentle, rolling, rugged), ww:peaks:towering (low, high, towering)`            | the entry keyed ww:world | How hilly the land is and how high its mountains stand, where New world left them on Surprise me.            |
| `ww:river:gorge (yes, valley, gorge, braided, no), ww:lakes:many (none, few, many)`                   | the entry keyed ww:world | What river the land has and how many lakes, where New world left them on Surprise me.                        |
| `ww:depth:deeper (shallow, deep, deeper), ww:rock:crystal (mix, limestone, crystal, fungal, broken)`  | the entry keyed ww:world | How deep the world's caves go, and what most of them are like, where New world left it on Surprise me.       |

**Factions and regions**

| Keyword                                                                           | On                | What it does                                                                                                                                                                                  |
| --------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ww:region:east, ww:region:far north, ww:region:north-east:stronghold`            | a faction's entry | That region is the faction's land (or, with a purpose after it, its stronghold or its outposts). `east` is the region east of home; `far north` or `north 2` is two away.                     |
| `ww:region:west:ruin (faction, stronghold, outposts, town, hamlets, ruin, caves)` | any entry         | What that region is made for, when you first travel there: a bandit stronghold, a few outposts, a smaller town, several hamlets, a ruin over a dungeon, a hillside of caves. Kept once given. |
| `ww:enemy of:The Crown`                                                           | a faction's entry | The two factions are enemies: helping one lowers your standing with the other a little.                                                                                                       |

**Quests**

| Keyword                                                                         | On              | What it does                                                                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ww:quest:The miller's missing son`                                             | any entry       | The entry is a quest, and its text is what it's about. With What the AI writes on Whole quests, one AI call turns it into stages; without, it's a short quest from the keys below. Asking the giver "Any work going?" offers it, or the noticeboard when it has no giver. |
| `ww:quest giver:Mira, ww:quest place:the mill, ww:quest reward:a sack of flour` | a quest's entry | Who gives it (someone in this world, by name), where it takes you (a place, by name or kind), and what's said of the reward when it's done.                                                                                                                               |

**Creatures**

| Keyword                                                                                           | On                                                       | What it does                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ww:monster:Goblin, ww:creature:Deer, ww:hostile`                                                 | any entry                                                | Marks the entry as a creature (a monster, or a hostile creature, attacks). One the game has a body for (wolf, deer, stag, fox, dog, horse, donkey, cow, bull, alpaca) is put in the world where its entry says it's found; the rest are kept for later.                                                                                                                                                            |
| `ww:found in:forest1, ww:active:night, ww:pack:4, ww:size:large, ww:danger:2, ww:drops:wolf pelt` | a creature's entry                                       | Where and when it's met, how many together (1 to 10), how big (tiny, small, normal, big, large, huge, massive), how dangerous (1 to 10), and what it might leave. One thing each: repeat ww:drops:… for more.                                                                                                                                                                                                      |
| `ww:monster:wolf, ww:creature:deer:small:pack4, ww:monster:wolf:large:pack5`                      | a place's entry (`ww:forest1`, `ww:world`)               | That creature lives there. After its kind, in any order: a size, how many together (`pack5`, or just `5`), `tame` or `hostile`, `night` or `day` (when it's about). With none of them, however many and whatever size. A doubled colon reads the same: `ww::monster::wolf::large::pack5`.                                                                                                                          |
| `ww:tame, ww:hostile`                                                                             | a creature's entry                                       | What every one of that kind is like in this world: `ww:creature:Wolf` with `ww:tame` makes its wolves no danger; `ww:creature:Deer` with `ww:hostile` makes its deer one. `ww:active:night` (or `day`) on the same entry says when they're about.                                                                                                                                                                  |
| `ww:animals:none`                                                                                 | a place's entry (`ww:garden1`, `ww:forest1`, `ww:world`) | None of the world's own animals there: a place with a spot keeps them off it, `ww:forest1` keeps the country's away, `ww:world` has none anywhere. Animals the lore itself puts somewhere, and anyone's own, still are.                                                                                                                                                                                            |
| `ww:pet:horse:large:brown:Shadowmere, ww:pet:dog:small:Brutus, ww:pet:dog:great dane`             | a character's entry, or the one keyed `ww:you`           | Their own horse or dog. After the kind, in any order: a size (a dog's: small, medium, large, huge, massive), a colour (a horse's: bay, white, black, grey, chestnut, palomino, brown; a dog's: grey, brown, black, red, white, cream), its name (written with a capital), and anything else is its breed. One of each. What's chosen in their Look card comes first; without either, their lore's wording decides. |

Choose "link lorebook entries by their ww: keywords" (places) and "set up from ww: keywords"
(characters) in New world or Journal → World. With the AI setting things up instead, `ww:` keywords
still count, and come first.

### Known limits

- A scene needs at least one of your character cards: someone there, or the narrator card. Marinara
  casts its own characters only, so people a world invented can't be in scenes.
- Only Marinara's built-in picture style profiles are listed; your own default profile is "Marinara default".
  The built-in styles' words are a copy of Marinara's, and a profile of your own is read from this
  browser's saved Marinara settings, so on a device that has never opened Marinara's settings a custom
  default adds nothing.
- A region's own people are made by rules, with a name, a job, a home, a usual day and a line of
  description; they have no lore of their own until you give them some. People you or the assistant add
  in a region still count toward the world's thirty people. Marinara characters all live in the home region.
- A journey of more than one region is told in a line and takes its hours at once; nothing happens in
  the regions on the way, and it takes 20 hours at most. A coach needs the Quartermaster inventory for
  its fare, and it goes only to regions you've been to.
- A deep place's entrance asked for by a quest is only added to a region that isn't made yet; a region's
  land is made once and kept.
- Walk-in rooms are unfinished and off by default (**Settings → World → Places → Walk into buildings**). Furnishing your home
  needs them on. The room's own furniture can't be moved or taken away, only what you add; a piece is
  put down in front of you and can't be dragged about.
- Your household is by rules: anyone who knows you and doesn't dislike you says yes to moving in or
  coming round. There's no buying or rent, and a visit isn't a scene: someone who comes round is simply
  there. Visits aren't kept if you close Wanderworld in the middle of one.
- Market days and festivals bring people to the square and say so; there are no stalls, music or
  dancing of the event's own. Days are counted only while Wanderworld is open.
- Nobody but you rides, and the AI isn't told about animals or monsters (it is told you're riding). A
  rider sits astride with hands forward; a horse that's someone's own has a saddle but no reins, and the
  pose is the same at a walk and a gallop (the rider rises and falls with its back). Where a farm or wild animal was isn't remembered after you
  leave the world: it's back where the seed has it. A hostile one keeps its distance, squares up to you or attacks, as **When you're near** says.
- Bandits, witches and wizards are monsters in all but looks: they can't be talked to, no two loads
  dress them quite alike, and a dragon overhead does what any hostile flyer does.
- A look can be chosen once someone lives in the world, and there are two outfits to mix. The hood
  goes over whatever hair they have. A piece given a colour of its own is that colour all over (its
  leather and trim too), and sleeves take the hands' gloves with them. The bare body is the pack's
  broader build, so where a bare piece meets a clothed one the join can show a little. Someone with a 3D model shows
  the model; their look is kept for when it isn't there.
- Tools in hand are simple shapes made in code (hammer, mug, sickle, seed basket, watering can, trowel,
  staff, sword), and the smith's swing is a wood-chopper's. The forge's hearth doesn't glow at night. A seller and a buyer
  at a stall don't talk to each other.
- Sleeping is in a campsite's tent only (not a bed, nor your own "/camp" fire), and nothing happens
  while you sleep but the clock: no events, no dreams, no AI call.
- Your party shares only the seat you're on, never one beside it, and squeezed in they can overlap a
  little, or the end of a bench. They don't follow you into a building's room, so a bed indoors is
  shared only with whoever is in there with you. Asking is for the first sit or lie-down; those who
  arrive later sit on the ground.
- A group out together is brought into a moment as one; a conversation (E on one of them) is still with
  that one person.
- Hamlets and inns have no stalls, so a shop's people there work indoors. The player can't work a spot.
- With **Settings → Display → Graphics → Animation** on **Built-in**, none of the recorded animations play: people sit for what's low to
  the ground and stand for the rest, and a jump only lifts you.
- A smithy's door stands at one end of its front.
- Of what lorebooks do in a chat, three things are missing here: entries matched by meaning (vectors) or by a decision model, an
  entry's place in the prompt (before or after the character, at a depth, in an outlet: here it's all told together as lore), and
  a chat's own lorebook budget. A keyword's pattern (regex) that takes over 50 ms doesn't match, as in Marinara. A scene is a Marinara chat with the world's lorebooks on, where ties don't count, its
  variables start afresh, and Marinara adds your global lorebooks and those linked to who's in it.
- The items are Quartermaster's: without that package there are none (the Sheet and Hotkeys still work). Only the persona you play has a
  sheet (not your party or the townsfolk), items change only by what's narrated or by your own hand in the
  sheet, and the item and outfit editors Quartermaster opens keep Marinara's look. In a scene's chat the
  sheet is updated only if the Quartermaster agent is on in that chat.
- The AI assistant's Undo buttons last until you leave the world or press Start over (the chat's words
  are kept; its proposals aren't). Undo takes back only what the assistant changed; if you've since
  changed the very same thing yourself, yours stays. Something the assistant added (a person, a lore
  entry) goes even if you've edited it since. A scene it started isn't undone.
- What goes with a message to the assistant is chosen from its words; when that falls short the model
  asks for the missing part and is asked again, which costs a second call.
- Debug Mode (Marinara's, **Settings → Advanced**) writes every model and picture request Wanderworld
  makes, with the answer, to Marinara's console. It is read from Marinara's saved settings in the
  browser, since a Home tab isn't told it.
- **Settings → Debug** shows every model and picture call in the game, with Debug Mode on or off: totals
  (requests, answers, failures, tokens sent, received, cached and reasoning) and the newest 50 calls,
  each with what was sent and what came back. It is kept in the server part's memory and is gone when
  Marinara restarts. The cost is an estimate from the connection's model list (`GET /api/connections/:id/models`, read at
  most once an hour for each model): Marinara gives a package the token counts but not what the
  provider charged. Only Wanderworld's own calls are in it: the call that plans a scene is listed, but a scene's own replies
  are not, because they come from Marinara.
  Anything shaped like a key in a provider's error message is hidden before it is shown.
- On steep or wet ground a settlement may have fewer homes than its size asks for: none is built where nobody could get to it.
- Paralyzed, stunned or asleep, you, a companion or a creature fails Strength and Dexterity saves
  without a roll, as the SRD has it. A hit on someone paralyzed or asleep (the SRD's unconscious) from
  within 1.5 m is a critical hit. Simpler than the SRD on purpose: a blow that lands always deals at
  least 1 damage.
- Two browsers playing the same world at the same moment take turns: the save that reaches Marinara
  first wins whole, the other browser loads it, and nothing is merged. From the moment Marinara
  refuses its save, the other browser saves nothing of that world until it has loaded it again: at
  once, or when the menu closes if it's open.
- Prompt caching is the provider's to do; Wanderworld only orders its prompts so that it can. Scene plans
  and Illustrate aren't reordered.
- A bridge is built only where a road crosses the river; a place with no road to it (a cave) has none.
  Swim, or ride across.

## How it works

- `src/main.js` mounts as the package's Home tab (`home-browser-tab` slot, `view="browser"`): the canvas,
  HUD and touch stick live in one element, and the WebGL renderer is reused when the tab reopens. It ties
  the world, the townsfolk, saves, the Journal and lore together.
- `src/world.js` lays out the town and builds the scene: the ground, roads, water and bridges, buildings
  (simple ones, then the kit's), props, nature (drawn out to the draw distance) and collision (circles and
  boxes in a 2D grid, not a physics engine). `src/land.js` makes the land (hills, mountains, the river,
  places out in the country and their roads); `src/caves.js` carves cave mouths; `src/fixtures.js` builds
  lamp posts, the fountain, lit windows, chimney smoke and awnings.
- A seed makes the same land in every browser. `src/exact.js` has the sines, powers and shuffles that whatever
  shapes a world uses: `Math.sin` and its like may differ in the last digit from one browser to another, and a
  planner turns that into another road (`tests/wanderworld-same-land.regression.mjs` keeps it so).
- `src/buildings.js` is the parts kit (a building is a spec chosen from fixed menus) and `src/houses.js`
  assembles a building from the village kit on its 2 m grid; both versions share a footprint and door.
  `styleFor` dresses each building from where it stands (tints, ridge, windows, dormers, porch, ivy)
  without spending the town's own random numbers, so nothing moves; `forgeBay` opens a smithy's forge.
  A plaster ground floor stands on a stone course all round; upstairs has none.
- `src/zones.js` names the places of a world, finds the place at a point, says where someone is in words,
  and holds the setup logic: groups, numbered names, keeping the setup through a regenerate, and reading
  lorebook keywords (`matchLore`, `structureFromLore`, `needsFromLore`).
- `src/npcs.js` runs the townsfolk: each follows their day's schedule (`src/schedules.js`) and, between
  its entries, a small plan (walk, sit, go in, chat, wait); routes along the streets in town and straight
  across country (by a bridge over the river, by the gates of a walled town), swims, follows the party,
  and acts on relationships and temperament. The world marks spots to work and rest at (`world.spots`:
  the forge, stalls, fields, gardens, pond shores, meadows); someone takes one, is "busy" there doing its
  act, and leaves the way they came in. The whole of a long way round is worked out a little each frame
  (`searchWay` in `src/terrain.js`) while they stand and wait.
- `src/towntalk.js` decides who speaks unasked, and how often: `src/npcs.js` asks it before anyone says a word. The
  lines and what must be true for each are in `src/talklines.js`, their words in `src/locales/en/town-talk.json`, and
  `townFacts` in `src/main.js` says what's true now. `src/dialogue.js` has the set answers to the player.
  `tests/wanderworld-town-talk.regression.mjs` makes every condition false in turn.
- `src/animals.js` is the animals' bodies (a second kind beside the humanoid: each kind's own skeleton
  and clips from `kit/creatures/`, a file a group, made by `scripts/build-wanderworld-animals.mjs`; a
  horse's or a dog's coat is the same body in other colours, `COATS`), and `src/herd.js`
  which animals a world has, where they go, and handing one to a rider (`main.js ride`, `dismount`).
  Monsters are animals of the `monsters` group. Those on two legs (`folk`: the imp and the puglin from
  `kit/fantasy/folk/`, and the bandit, witch and wizard, who are default people dressed for it) are
  built by `people.js` and moved by the people's clips, with an animal's handles on them. Eleven
  (`built`: the goblin, hobgoblin, bugbear, orc, gnoll, kobold, lizardfolk, ghoul, ogre, troll and
  minotaur) are Wanderworld's own, modelled in Blender (`assets/scripts/make_*.py`, packed into
  `kit/fantasy/folk/folk-built-<family>.pack.png` by `scripts/build-wanderworld-people.mjs --bestiary`; how, in
  `AGENTS.md`), and load like the imp and the puglin. `src/bestiary.js` still builds each in code from
  shapes bound to the built-in person's skeleton (`figure.js figureFrom`), as the fallback when the kit
  has no model for it.
- `src/social.js` moves relationships on with time spent together and keeps the record of it;
  `src/memory.js` is each person's own memories; `src/household.js` the rules for the player's home
  (empty houses, moving, who's asked in and out, visits, furniture); `src/events.js` market days and
  festivals; `src/selecting.js` what the player has selected; `src/glows.js` the lights that are the maintainer's own
  and not the SRD's. All are plain rules with no model call, each with its own regression suite. `dev/play-check.mjs` plays a sleep, a journey and a fight
  on the test page.
- `src/relationships.js` holds relationship kinds, tiers and warmth, temperaments, and reading
  relationships from lore keywords; `src/dialogue.js` the set conversations; `src/interactions.js` the
  things you can do with doors and things, and the scene requests they make.
- `src/lore.js` is the player's lorebooks at work, the page's side: reading them, whose turn it is, and what a prompt gets. What's
  in is worked out in a Worker (`src/loreworker.js`, `src/lorework.js`), which the page stops when a lorebook takes too long;
  `src/lorerules.js` is what both go by. The Worker runs Marinara's own code, `src/engine/lorebooks.js`, generated from a Marinara
  checkout by `scripts/build-wanderworld-lorebooks.mjs`: run the script again for a newer Marinara, never edit the file. With
  `--check` it makes the file again from the Marinara commit that it names and compares, byte for byte.
- `src/character.js` applies motion to any humanoid and reads Marinara's personas, characters and
  character folders; `src/clips.js` plays the recorded clips (`src/clips/ual.json`, made by
  `scripts/build-wanderworld-clips.mjs`): walking and running by speed, and what's done on the spot
  (`ACTS`: work, rest, sitting or lying on the ground), a jump and one-off gestures; `src/motion.js` is the hand-made motion; `src/models.js` loads
  3D Avatars models (VRM, GLB, FBX, MMD) into three-vrm humanoids; `src/people.js` and `src/figure.js`
  build the default people (`people.js` also the monsters on two legs); `src/avatar.js` builds the built-in
  body (docs/AVATAR.md) and `src/preview.js` the Look card's turning picture of it; `src/looks.js` is what a
  look can be, with presets.
- `server.mjs` is the server part (hand-written, syntax-checked by the build): routes under
  `/api/wanderworld` for status, the connection and preset lists, conversation replies, moments, day
  plans, world setup from cards and lorebooks, pictures and the gallery, the AI assistant, scene plans, scene creation, and scene contexts and recaps, plus a
  scene origin for Marinara. Every request body is checked there, and so is what a model answers: the
  assistant's changes are read field by field (`readAssistant`) before the client ever sees them.
  The connection list and pictures come from Marinara's own API at 127.0.0.1. When Marinara serves HTTPS,
  that call names Marinara as each request reached it and checks its certificate against that name (Node's
  `https`, read as the file loads), on a connection of its own. On an Android app install the call carries
  the app's local secret (`MARINARA_ANDROID_SECRET`), which goes only to Marinara's own address and never
  follows a redirect. `phone-server.js` is the phone apps' build of the same file, made by Marinara's own
  tool with `WANDERWORLD_PHONE_BUILD` defined: there the call is a plain `fetch`, which the app answers
  itself, and the file never reads Node's modules.
  `src/assistant.js` is the assistant's chat (`src/assistant-context.js` chooses what goes with a message,
  `src/assistant-edits.js` what you may change in a proposal, `src/undo.js` takes a set of changes back); `main.js` (`applyAssistantEdits`) checks each change against
  the world, shows it, and makes it through the same setters the Journal uses. `src/ai.js` is the client's side of
  it, `src/map.js` draws the maps, `src/weather.js` the weather, `src/pack.js` the setting pack (the things to use, what's said about them
  and places when no AI answers, and the errands: every word of the setting, so another setting is
  another pack), `src/setup.js` sums the AI's setup up for the review and takes a new person out of it, and `src/illustrate.js` and
  `src/floating.js` the Illustrate window and the floating windows. `src/inventory.js` is everything
  Wanderworld asks of Quartermaster.
- `src/saves.js` keeps the saved worlds (every field checked on the way in) and `src/store.js` holds
  them as Marinara has them (read once, written through, read again when the tab is shown); `src/menu.js` is the main
  menu, `src/journal.js` the Journal, `src/hud.js` the bar, panels and cards, `src/talk.js` conversations
  and speech bubbles, `src/signs.js` signs and the noticeboard, `src/ui.js` the shared looks of a window, a button and a text
  field, `src/themes.js` the themes as data (what a theme fills, the eleven built in, the font stacks),
  `src/theme.js` what turns a theme into the values the interface reads (and reads Marinara Engine's theme
  for the Marinara one), `src/themepicker.js` the samples in Settings,
  `src/sound.js` Web Audio sounds, `src/settings.js` the settings, `src/kit.js` the kit's models,
  `src/input.js` the keyboard and the touch stick, `src/person.js` the Edit people window, `src/keywords.js`
  the `ww:` keywords and their list, and `src/help.js` the in-game Help and Credits.
- `src/interiors.js` builds the (unfinished) room behind a door, off by default, with whatever the
  player has put in it (`household.js` FURNITURE).
- three.js 0.186.1, `@pixiv/three-vrm` 3.5.5 and `mmd-parser` 1.1.4 (the versions Marinara uses) are
  bundled into `client.js`, because Marinara does not hand its copies to packages.

Performance targets: about 30 fps on a mid-range phone and 60 on a desktop. The picture is drawn at
1080p unless Settings says otherwise, nature and real lights follow the player, and fog hides the far
edge. Readings by draw distance and tree density are in [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

### Caves and caverns, and the levels below a cave's mouth

`src/deep.js` runs the deep places (docs/QUESTS.md section 8). Its header describes the level plan, the
plain data every kind of level is made from. One level is loaded at a time, in a scene of its own, as a
house's room is.

- `deepPlan(seed, depth, kind)` gives a level's plan: a cave or a cavern from `src/deepcave.js`, a
  dungeon or a stronghold from `src/dungeon.js`. The seed comes from the world's seed, the cave, the
  depth and which way down was taken on each level above (`deepSeed`), so the same entrance and route
  always lead to the same place. Every mouth leads into one natural place, whole (`wayDown`); only a door in it leads
  on, to a built one.
- `deepcave.js` grows a cave, a cavern or a cave system from its mouth by one of the pack's forms: spaces with heights,
  floors and roofs of their own, joined by passages (`layout`), the sort of place the mouth opens on (`ARRIVALS`), and
  what stands in them. `hollow.js` answers how high the floor and the roof are anywhere in it; `openAt` how far into
  the open a point is. `deepbuilt.js` has what's built in the halls (the pack's `built` says which and how often),
  each set on ground made level for it (a room's `pads`, which also cut the rock back round a door). `footing.js` is
  what can be walked up and what's a fall, and `underfoot.js` the player's steps, rolls and falls by it.
- `createDeep(plan)` builds the level: a natural one's rock in tiles, those near the player first, each vertex with the
  light the level's fires throw there and how much daylight reaches it (`setSky`); a built one by `dungeon.js
buildDungeon`, its masonry lit by a picture of its torches' light (`lightField`). Nothing is cut away: the camera
  keeps to where the player's in sight (`cameraSpot`). The lights nearest the player are real lamps, a few at a time,
  and anything may add one (`addLight`).
- Creatures down there are a herd of their own (`herd.js`, given the level as its world), from
  `creaturesFor(plan, level, allowed, { party, many, strength })`: kinds by the kind of place, in groups at some of the plan's
  spawn spots, each within the ruleset's budget for the party (`difficulty.js marksFor`, from `srd.js SRD_ENCOUNTERS`; `herd.js herdFor` and `travel.js encounterFor` go by it too) and `GROUPS_APART` from the next.
  `passing.js fill` keeps them, and who was beaten, in the save's `below` until the place fills again. While the player is below, `main.js` keeps the world's own herd aside
  (`core.outdoors`) and the party moves into the level (`npcs.js moveParty`).
- `tests/wanderworld-deep.regression.mjs` checks every kind's plans: the same each time, every room
  reachable, passages wide enough, the way in, the way down and every spawn on the floor, and nobody
  walking about getting into the rock.

### Dungeons and strongholds

`src/dungeon.js` makes the dungeon and stronghold levels of the deep places (docs/QUESTS.md section 8).
`dungeonPlan(seed, depth, kind)` returns one level as plain data, in the level plan the deep places
share with the caves and caverns: rooms, corridors, doorways, the kit pieces to place, colliders, torch
lights, the way in, sometimes a way further down, and spawn spots tagged guard, boss, captive or wander.
The same seed, depth and kind always give the same level.

- A dungeon is a crypt (tombs and a pillared hall), a ruin (rubble, crates, sometimes a camp) or a vault
  (guardrooms and a treasure room behind a door). Its end is the room farthest from the way in, where the
  boss waits. Half the time a far wall has given way into natural rock, and that leads down to a cave.
- A stronghold is a keep: a gatehouse, the hall, barracks, a store room, a gaol with two or three barred
  cells, the leader's room behind a door, and a cellar whose trapdoor sometimes leads down to a cave.
- Rooms and corridors are laid on a 4 m grid. Each room hangs off an earlier one by a straight corridor
  one to four cells long, with an arch at each end. Walls, arches and the columns where walls meet come
  from that grid, and furniture stands against the walls, clear of the doorways.
- `buildDungeon(plan)` lays a plan out in a three.js Group: one InstancedMesh per model part, a few dozen
  draw calls a level, with doors and bars as meshes of their own so they can be opened. It returns the
  colliders as boxes for `world.js createCollider`. Lights are left to the caller.
- The pieces are Quaternius's Updated Modular Dungeon, in `kit/fantasy/dungeon/` (one `models.pack.png`,
  about 0.1 MB, flat colours and no textures). Its 2 m floor, wall and stairs are drawn at twice their
  size. Barrels, crates, beds and tables come from the props kit, and the rock where a wall has given way
  from the nature kit.
- A level stays under 650 pieces and 600,000 triangles (about 400 pieces and 500,000 triangles at most
  so far), so a phone can draw it. `tests/wanderworld-dungeon.regression.mjs` checks this, and also that
  every room, spawn and the way down can be walked to at the player's size, that doorways meet their
  corridors and nothing stands in them, and that no two pieces stand in each other.

### Quests

`src/quests.js` is the rules, as plain data in and out (docs/QUESTS.md sections 1 to 4); `src/questplay.js`
connects them to the running game, and main.js calls it from a few places marked "Quests".

- A quest is saved in `save.quests`: its stages, the one it's at, its state (offered, active, done,
  failed, given up), what it owns (a captive), its reward and its log. Each stage has one goal, a verb
  naming what it needs by id: `talk` (a person), `go` (a place), `bring` and `gather` (an item and how
  many), `defeat` (a kind of creature, how many and the spot), `deep` and `rescue` (a cave), `region` (a
  region's key), `search`, `take` and `dig` (a place, or a cave to do it in), `choose` (options, each with its own next stage) and `tell` (a person, and the captive they're to hear of). A stage's `fails` say which branch
  a failure goes to: someone `gone`, or `late`.
- `builtInQuest(key, world, { giver, recent })` makes one from the world's facts (`questplay.js facts`:
  who's here and where, named places, country places, the creatures that can be met, what can be
  gathered, caves, the regions ahead), the same for the same key. `checkQuest` checks every stage
  against the world and that every stage leads to an end; `questCheck` does it again on load, on each
  change of region and every ten seconds, repairing a stage, having it wait for a setting (`quest.waits`) or failing it to its branch.
- The game's own are written as stories: `src/story.js` `STORIES`, whose header describes the shape, and `src/stories.js` for
  those played on cards (their words are in `locales/en/stories.json`). A story names roles,
  never ids. `fillRoles` finds someone or something here for each and `castStory` makes the quest's stages of it; the quest
  keeps the story's name (`quest.story`), and `stands(quest)` is how things stand. `openWays` says what else can be done at a
  stage, `takeWay` what comes of it, and `endOf` and `paid` how it ends. A story of the AI's would be the same thing with
  plain words in place of locale keys; nothing writes one yet.
- What's done somewhere (`search`, `take`, `dig`, a stage's or an extra's) is `questplay.js` `doings`: out of doors on open
  ground by the quest's spot (`travel.js openSpot`), below ground where `captives.js` `spotBelow` puts it on the cave's first
  level, the same each time. Nothing of it is saved but the quest. Someone brought can have a `state`: `lies` (hurt,
  somewhere), `with` (along with the player) or `gone`; an animal of a quest's `lies`, then is `gone` (on its feet).
- `src/deeds.js` is what comes out later: `secretOf` (from a quest that's over: who knows, by `quest.saw` and the story's
  `leaks`), `daysPass` (its chances, from the quest and the day), `confront` (the story `known`), `comesBack` (the story `back`) and `sayHow`, the one place its
  words are made. A way marked `deed` is one that whoever's in sight could tell of. `save.deeds` keeps the last eighteen,
  `save.favours` what's owed and `save.marks` what the town's left with (`showMarks` stands them up); `questplay.js` `comeOut` and `favoursEnd` go through them every ten seconds.
- A `wait` is for the night, or for the `hour` its goal has (`story.js` `HOURS`). A way that `steals` asks `onlookers` who's near.
- A stage with ways of its own has a card (`questplay.js askCard`); what's chosen on it, an extra done or a search made is
  `takeUp`, which rolls, takes the coin and tells the quest (`took`). `quests.js questFolk` has the people quests brought.
- What there is to be had is `save.questOffers`, by how it came (`board`, `asks`, `heard`): `src/offers.js` posts it, keeps to
  the limits and drops what's stale, and `questplay.js` puts it to the player.
- `checkStory(story, on)` goes through every state a story can be in, with the settings `on`, and turns it down when one of
  them has no sure way on: only coin, a single roll, a setting that's off, harm, or leaving it undone. It also names the ends
  nothing leads to. The tests run it on every story of the game's under every mix of settings.
- `questEvent(quest, event)` is the only way a stage moves on. The events come from the game: a
  conversation begun (`talk`), the zone check once a second (`at`, `have`), a creature beaten (`beat`),
  a level entered (`deep`), a captive freed (`free`) or sent home alone (`part`), a choice on its card or in the Journal (`choose`),
  a captive killed, let go or left (`way`), something said of them (`tell`). What can be said, whether it's true and what
  it's worth are `captives.js` `SAYINGS`, `honesty` and, once it's an end, `story.js` `TOLD`; who saw is `quest.saw`, and what was said `quest.told`.
- `src/storyai.js` is the AI's words: `free` (which lines of a story may be written: nothing learned, nothing only a twist
  brings, nothing that names a suspect, nothing the story has as `fixed`), `linesOf` (those of a quest, sixteen at most), `checkLine`
  (why one can't be used, and what a list of words can't catch) and `takeLines`. `questplay.js` `wordOne` asks for them (server.mjs `/quest-words`: about 750 tokens in and 420 out,
  900 at most), once a quest, and `mayAsk` counts the call in `save.questCalls` and has the Engine keep that before it goes. They're
  kept in `quest.words.lines` by the game's own keys, which `story.js` `say` reads, and go when the quest is over. `knows` is the one
  line a conversation with whoever asked has of it, in the game's own words (`askedIn`).
- `questFromWords` checks what the AI wrote (server.mjs `/quest-write`, one call, 700 tokens at most),
  matching each name to an id by whole words or by a place's kind. `adaptQuest` puts in the stage the
  `/quest-adapt` call wrote. Both calls show in Settings → Debug like any other.
- What a quest puts in the world: `questSpawns` gives a hunt's creatures to `herd.js setSpawns` (as the
  lore's are), and `spawnKeep` their ids for `respawn`'s `keep`. `captivesAt` says who is on
  a cave's first level (`captives.js` `heldAt` where, and by whom), and `needsCave` makes that cave lead down.
- Regions: `questplay.js questRegion` gives the region a quest targets its purpose on Accept, through
  the same rule as `factions.js purposeAhead`, and the regions it can target come from `aheadOf`. Those
  two are where richer travel between regions connects.
- `simulateQuest` plays a quest to its end by the events that finish each stage, failing the ones asked
  for. `tests/wanderworld-quests.regression.mjs` plays every built-in kind through, fails each stage
  in turn, feeds in AI-shaped quests with names the world hasn't got, round-trips the save, and checks
  that a quest's region keeps its purpose and its creatures stay through a respawn.
  `tests/wanderworld-stories.regression.mjs` plays the ones on cards at random until every ending of each has been reached.

### Days, weeks and months

`src/daybook.js` is the model, as plain data in and out. It names no feature. `src/daykinds.js` registers the
kinds of thing the game follows today, `src/dayplay.js` runs it in the game (it is `core.days`), and
`src/dayview.js` draws the Journal's tab, the card and the switches in Settings. main.js calls it from a few
places marked "Days".

- In the morning `look` asks every category how things stand. When the day ends it asks again, `net` keeps
  what differs, and the same answers become the next morning, so no change falls between two days. A record
  holds ids, names and numbers. `told` makes the words from `src/locales/en/days.json` when it's shown.
- `save.daybook` is `{ open, days, weeks, months }`. `open` is today: its number, the world's count of days as
  last seen with the clock running, the morning's values and the events so far. A day is `{ from, to, v, e }`: `v` the changes (`{ c, s, n, a, b }`: category, subject,
  name, value then, value now) and `e` the events (`{ c, w, n, q, k }`: category, what, name, how many, and
  how long it lasts: day, week or month). A quiet day is `{ from, to }`. `checkDaybook` checks the shape
  only and knows no category.
- `rolled` makes a week from its days and a month from its weeks: each value from where it first stood to
  where it last did, dropped if those are the same; counts added up; events kept by how long they last.
  `tidied` makes every span that is over, however many at once, and then drops what is past 28 days, 26
  weeks and 60 months. A day is never dropped before its week is made.
- **To follow something new**, call `addCategory` from the feature's own file with an id, an order, a title
  key, `values(core, api)` and `say({ changes, events, span })`, and put its lines in the catalog. Note what
  happens with `core.days?.note(id, { what, name, keep, count })`. A line that should lead the card is returned as
  `[line, LEAD.…]` (`firstOf` picks the card's lines). `note` with an `id` can be taken back by a later one
  (`instead`), or kept to once a day (`once`); `fight` keeps it to once a fight. The save's checker, the Journal and
  Settings need no change: the switch in Settings is made from the registry. The comment on `addCategory`
  has every field.
- `dayplay.js` says at its top when a day ends and how each case is settled. passing.js calls it before and
  after hours go by at once, so a sleep's day closes with the values from before the sleep.
- Nothing of it is told in the chat, because the chat's lines are what prompts are made from.
  `tests/wanderworld-days.regression.mjs` checks that, each category, every way a day ends, the roll-ups,
  the limits, the save, a category added from outside, and what's drawn and copied.

### Regions beyond home and the quest hook

`src/regions.js` holds the rules for regions beyond home, and `src/travel.js` the rules for journeys
between them. Both take plain data and give plain data back. `main.js` ("Regions and travel") builds the
region, moves the party, passes the time and takes the fare.

- `landAt(worldSeed, key)` gives a region's land from the seed and its place on the map: smooth value
  noise for wetness and height, plus coldness that grows to the north. `landOf(save, key)` gives the land
  a region was made with, else one a quest planned, else the seed's. `LANDS` describes each land's
  landscape, weather, monster habitat word and work. `world.js LAND_LOOK` sets its trees, rocks, plants
  and ground, and `landscape.land` carries the land into `createWorld` and onto `world.layout.land`.
- `makeRegion(worldSeed, key, { land, purpose, arrive, deep, number, name })` gives a new region's
  record. It starts from the seed's landscape (`landscapeWith`), then applies `landscapeForLand` and
  `factions.js landscapeForPurpose`, and adds the cave a quest asked for. It also sets `needs: { tavern:
1, shop: 1 }`, which `world.js` builds as extras, so every settlement has an inn and a shop. A lake is
  a pond outpost with `lake: true` (`land.js LAKE_RADIUS`, 24 m).
- `regionFolk(worldSeed, key, zones, { land, settlement, town })` makes the people from the region's
  zones. It returns `{ folk, housing }`. Their ids are `local:folk.<x>.<z>.<n>`: "local:" so the server
  takes their card from the client, with no comma, so the server's id check passes. `main.js settleRegion`
  runs once, the first time the region is built, and keeps them in `save.regions[key].folk`. Their homes
  and work go into the region's setup (`housing`), and from then on they're `peopleOf`'s like any local.
  `folkHere(save)` gives the people of the region you're in and any party members from other regions.
  They're added to the cast while you're in their region and left out of `save.cast`.
- `routeTo(save, from, to)` finds the shortest way through known regions (`knownKeys`: home, the regions
  made, purposes lore or a quest gave, and `travel.heard`). `journeyTo(save, to, how, settings, atInn)`
  gives `{ path, hours, fare }` or `{ problem }`. `chargeFare(items, currency, fare)` says what to do to
  the purse. `encounterFor(land, odds, steps, how, allowed, seed, party, strength)` gives what waits on the road, if
  anything. `regionSpawns()` puts it in the herd as lore spawns until you leave the region.

**The quest hook** (`main.js`, at the end of "Regions and travel"). The functions are also on
`core.travelHook` for the console, with "wanderworld-debug" on.

- `questRegion({ side, distance, land, purpose, faction, quest, from })`: Finds or plans a region `distance` regions (1–6, default 1) `side` of `from` (default: where the player is; no side: one the quest's id picks) that fits `land` (a `LAND_KINDS` name) and `purpose` (a `factions.js PURPOSES` kind; `faction` for a faction's land). A region already made fits only if it already is what's asked; one not made yet is planned (its land in `save.travel.planned`, its purpose in `save.purposes` with `from: "quest"`) and goes on the map as heard of. It walks on up to five regions further to find one that fits. Returns `{ key, name, made }` or null.
- `questTarget({ id, quest, region, kind, name, what, near })`: Puts a target in a region. `kind` is "person" (made one of the region's people, with `what` as their description), "item" (a gold marker to pick up into the inventory), "creature" (`what` is the kind: one hostile spawn) or "deep" (a cave mouth leading to `what`: cave, cavern, dungeon or stronghold; only in a region not made yet). `near` is a kind of place to put it by ("inn", "ruins", "cave"…). The target gets its spot when its region is built, is marked ★ on the region map and ! on the map of regions, and is kept in `save.travel.targets`. Returns the target or null.
- `questTargets(quest)`: Lists the targets with `here` (it's in the player's region), `at` (its spot), `person` (the region person's id) and `beaten` (a creature target beaten: `save.beaten["<region>|lore:quest|<id>:0"]`).
- `finishTarget(id)`: Marks a target done: it leaves the map and the world. Picking up an item does this by itself.
- `journey(key, how)`: Sets off by road (`"walk"`) or coach (`"coach"`), as Journal → Map does. Returns "" or a reason it can't.

**What a save keeps** (`saves.js`, each part checked; older saves load with the defaults):

- `regions[key].landscape.land`: the land (none in regions made before lands).
- `regions[key].needs`: `{ tavern, shop }`.
- `regions[key].folk`: the people, as `[{ id, name, body, job, temper, of, about?, quest? }]`, about 100
  bytes each. Regions made before have none until their next visit.
- `regions[key].vendors` and `homeSetup.vendors`: each region's shops, swapped in and out with the rest of
  its setup. A region made before this kept home's, and home gets its own back.
- `travel`: `{ planned: { [key]: { land?, quest?, deep? } }, heard: [keys], targets: [...] }`.

A region person's relationships and memories are kept by id in `relationships` and `memories`, as
everyone's are.

## Building and testing

```bash
node scripts/build-wanderworld-package.mjs
```

Edit `src/` or `server.mjs` and rebuild; never edit `client.js`, `manifest.json` or the artifact by hand.
Bump `VERSION` in the build script and add a `CHANGELOG.md` entry first. The regression suites are
`tests/wanderworld*.regression.mjs`, each run with `node`. No interface file names a colour or a font: each
reads a theme's value (`var(--ww-…)`, listed in `src/theme.js`), and `tests/wanderworld-theme.regression.mjs`
counts the ones left and fails when a file gains one. The kit's files are made from the downloaded
packs by `scripts/build-wanderworld-kit.mjs`, `build-wanderworld-people.mjs` (also `--folk`), `build-wanderworld-animals.mjs` and `build-wanderworld-srd.mjs` (the SRD's spells and classes, from the `ruleset-5e-2014` package); [kit/CREDITS.md](kit/CREDITS.md) says which pack each needs.

## Credits

Spells, classes, class weapons and creatures' numbers include material from the System Reference Document 5.1 by Wizards
of the Coast LLC (https://dnd.wizards.com/resources/systems-reference-document), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode), in the machine-readable form of
the [Open5e API](https://github.com/open5e/open5e-api) project, taken from this repository's
`ruleset-5e-2014` package by `scripts/build-wanderworld-srd.mjs`. It has been adapted: only names,
levels, classes, dice, damage types, saving throws and ranges are kept (and for creatures their ability
scores, speeds, senses, what they resist, and their traits and actions shortened to a line each), and what a spell costs in
mana is Wanderworld's own. How strong a group below ground may be goes by the XP Budget per Character table of the System
Reference Document 5.2.1 by Wizards of the Coast LLC (https://www.dndbeyond.com/srd), under the same license. Not affiliated with or endorsed by Wizards of the Coast.

The buildings, props, nature, townsfolk and recorded animations are converted from free packs by
[Quaternius](https://quaternius.com), released under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/): Medieval Village MegaKit,
Fantasy Props MegaKit, Stylized Nature MegaKit, Universal Base Characters, Modular Character Outfits -
Fantasy, Ultimate Animated Animals, Monster Pack Animated, Easy Animated Enemy Pack, Farm Buildings, Updated Modular Dungeon (the dungeons and strongholds), Ultimate Modular Men, Ultimate Modular Women, and the Universal Animation Library and Universal Animation Library 2.

The gallows, pillory, cage, signposts and crystals are by iPoly3D (Medieval Torture Devices, Signs pack
and Crystal Pack on Poly Pizza), also CC0 1.0. Thank you, iPoly3D.

The imp and the puglin are from Quaternius's Bestiary - Dungeon Monsters Kit, which is under the Quaternius Asset License (QAL) v1.0 (https://quaternius.com/license.html) and not CC0: free to use in a game, not to pass on as assets.

Base mesh and shapes: MakeHuman (CC0), adapted in Blender by ThatOneCan: the built-in body
(`assets/scripts/make_avatar.py`, read by our own code from MakeHuman's hm08 mesh and morph targets),
and the giants' base body made from it (`assets/models/giant-base.glb`).

Made in Blender by ThatOneCan for the built-in body (`assets/scripts/make_avatar.py`): the races' shapes
(dwarf, halfling, gnome, elf, half-orc, tiefling), tusks, horns, the tiefling's tail, the beards and the
moustache.

MakeHuman system assets (skins, eyes, eyebrows, eyelashes): CC0, read as data by `make_avatar.py`.

Made in Blender by ThatOneCan, built on MakeHuman's CC0 base mesh (`assets/scripts/make_anthro_wolf.py`,
`make_anthro_dragon.py`): the anthro wolf and anthro dragon bodies, male and female. Each is the built-in
body with a head, legs, tail and colours of its own (and the dragon's wings), on the same skeleton.

Hair styles and clothing from MakeHuman's system assets (CC0), fitted in Blender by ThatOneCan
(`assets/scripts/make_mh_hair.py`, `make_mh_clothes.py`): the short, slicked, crop, fringe, curly, bob,
bob angled, long, ponytail and braid hair styles, and the modern clothes: the tee, long tee, longsleeve
tee, denim shirt, plaid shirt, jacket, suit jacket, suit trousers, jeans, jeans dark, overalls, workwear,
female tee, female loose tee, female sport top, female blazer, female jeans, female leggings, female
shorts, female skirt, fedora, fedora cocked, shoes black, shoes brown, boots black, trainers white,
trainers blue and trainers worn.

Made in Blender by ThatOneCan for the built-in body (`assets/scripts/make_hair.py`, `make_outfit.py`,
`make_outfit2.py`): the parted, buns, shaved and mohawk hair styles, and the clothing and armour: the
shirt, t shirt, tank top, crop top, blouse, bikini top, tunic, vest, corset, gambeson, dress, gown, robe,
one piece swimsuit, cloak, long coat, trousers, leggings, shorts, skirt, short skirt, pleated skirt,
loincloth, swim trunks, bikini bottom, boots, tall boots, shoes, sandals, gloves, hood, scarf, circlet,
apron, belt pouches, chainmail, scale mail, brigandine, leather armour, bikini armour, barbarian harness,
plate cuirass, pauldrons, bracers, gauntlets, tassets, greaves, sabatons, helm and full helm.

Made in Blender by ThatOneCan (`assets/scripts/make_*.py`), on the people's skeleton
(`kit/fantasy/folk`): the goblin, hobgoblin, bugbear, orc, gnoll, kobold, lizardfolk, ghoul, ogre,
troll, minotaur, skeleton, zombie, ghost, specter, earth elemental, hill giant, stone giant, frost giant
and fire giant. The giants start from one base body, `assets/models/giant-base.glb`, a copy of the
built-in body.

Made in Blender by ThatOneCan, each with a skeleton of its own (`kit/creatures`): the mimic, awakened
shrub, shambling mound, grick, otyugh, roper, gelatinous cube, basilisk, air elemental, fire elemental
and water elemental.

Credit required (CC-BY 3.0): Saddle by Poly by Google (https://poly.pizza/m/dSMm_V4sKNr), CC-BY 3.0
(https://creativecommons.org/licenses/by/3.0/), modified: converted, resized and its texture shrunk. Its
maker has not endorsed Wanderworld.

Thank you, Quaternius. The full list, with which folder comes from which pack and how to rebuild or
remove each, is in [kit/CREDITS.md](kit/CREDITS.md) and [src/clips/CREDITS.md](src/clips/CREDITS.md).

The menu art, logo, loading screen, store banner and ground, water and wood textures were made for
Wanderworld by its author with ComfyUI. three.js, `@pixiv/three-vrm` and `mmd-parser` are
bundled under their MIT licences, with their notices kept in `client.js`.
