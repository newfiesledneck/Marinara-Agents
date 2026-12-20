# Playtest 2

Run on the test page (`packages/wanderworld/dev/serve.mjs`, port 5231) in the browser pane, with the AI stood in by
`dev/stand-in-ai.mjs`. Screenshots are in
`C:\Users\Green\AppData\Local\Temp\claude\s\854846721746\scratchpad\playtest2\`.

## What I played

One session of roughly two hours of wall clock, in the pane at 1280 by 800 (the "desktop" size) and then at 390 by 844.
The pane drew at 0 to 14 frames a second and often ran as a hidden page, so most waits were long and the game clock
moved slowly. Two worlds were made from **New world**:

| World | Seed | Choices |
| --- | --- | --- |
| Playtest Two | `pt2-main` | Rolling hills, mountains on one side, a river, a village, **Small**, one farm, a few landmarks, several places in the country. No characters (nobody from the list). Three caves. Used only to check caves. |
| Playtest Folk | `pt2-folk` | Same land choices, plus the six Hollowbrook folk (the folder ticked), persona Alder Finch. 240 m, no caves. Most of the play was here. |

What I stood in for, and how a player could not do it:

- **Inventory.** I replaced `core.inventory` with an in-memory object holding `check`, `ready` (true), `refresh`, `worn`,
  `items`, `add`, `change`, `toggle`, `link`, `close`, `track` and `forget`, with five items: **Coins** x200 (first
  called Gold, renamed because the purse reads the item **Coins**), **Iron Sword**, **Short Bow**, **Arrow** x20 and
  **Wooden Shield**. This worked for a purchase, haggling, the Sell list and the Inventory window's **Items** tab. It
  was lost on every reload and on a world load (I put it back each time). I never stood in a crafting or gathering
  path beyond the Items tab, so they are in "could not reach".
- **Walking.** I used the bar's jump (`#go-place`) and direct writes to `core.player.position` for nearly every
  move. A player cannot. Keys (`press`) were dispatched as keyboard events on the window (a 400 ms press; a 120 ms
  press was sometimes lost at the pane's frame rate, which I take as the pane, not the game).
- **Settings.** Where a setting had to be set I used the Settings screen (so its side effects ran). Where I wrote
  `core.settings.<name>` directly, the setting changed in memory but its side effect did not run (`hostileAnimals`
  needs `settingsChanged` to reach the creatures), so wolves ignored it. I note this because it cost time, not
  because it is a fault.
- **HP.** I wrote the persona's HP on `core.save.sheets['persona-alder']` twice to get a defeat quickly.
- Time of day: I wrote `core.hour` once (to 11:00) to get a market stall open.

Not reached, and why:

- A coach from an inn: I stood in an inventory and money, but the Journal's Map showed **Walk there (5 h)** only,
  because I was not at an inn when I looked; I never walked back to one.
- An encounter on the road: none came (`travelEncounters` was **Rare** and the journey was one hop).
- Crafting, gathering into an inventory (only the prompts **[E] Forage**, **[E] Chop wood** and **[E] Harvest** were
  seen, not used), **Quartermaster** tab.
- Freeing a quest captive and finishing a quest: no quest was offered in either world (the stand-in's "Any work
  going?" answer did not offer one and the board had no errand), so the captive, the quest notice and the Journal's
  Quests list with content were not reached.
- A reload beside a hostile creature (the ten seconds of no fight after a load): see the round-one table.
- A companion fighting with me, a conversation-started party, **Come with me**: I did not ask anyone to come.
- A real-time block, dodge, a spell and a bow: the persona has no spell and I did not get a clean real-time hit
  sequence in this pane. A bow was used automatically in turn-based (see below).
- Being defeated with **Here** and **Stay**: only **Home** was run.
- A condition landing on me: **Prone** did (in a turn-based fight).
- The Look card's **Save as preset** (it did not give me a visible name field) and its other tabs beyond **Body**.
- The Measure result (see the last section): it never finished in this pane.
- The caves' **Mine** prompt with a rock beside the mouth: the one cave I entered had no rock beside it.

## The round-one fixes

| Round-one item | Result | What I saw |
| --- | --- | --- |
| Phone: Settings during a fight | Fixed | At 390 by 844, with a turn-based fight on, **Menu → Settings** opened over the fight bar with the tab row and the close **x** visible and tappable. Closing it returned the fight bar (screenshot `08-phone-settings-over-fight-ok.jpg`). |
| A notice fades, a failure stays | Fixed at the mechanism; not through an errand | No errand was on offer. With `hud.setNotice('Errand taken...')` and `stepNotice`, it was gone after 8 game seconds; a notice set with `{stay:true}` was still up after 120. The Help line says the same. It counts game time, so in this pane (1 to 14 fps, dt clamped) a notice stayed on screen for minutes of wall clock. |
| Turn-based fight on a desktop screen has **Attack** and **Cast** buttons | Fixed for Attack; Cast not seen | The row now starts with **Attack**, then **Dash (A)**, **Disengage (A)**, **Dodge (A)**, **Shove (A)**, **Grapple (A)**, **Help (A)**, **Ready (A)**, **Hide (A)**, **End turn**, **Leave the fight**. Clicking **Attack** then F hit ("swings the iron sword at the wolf: a hit, 5 damage"). There is no **Cast** because the persona has no spell. |
| Free a quest captive and finish the quest | Not reached | No quest was offered. |
| Reload beside a hostile creature: no fight for about ten seconds | Not tested | The page's settings carry over a reload and I did not set up a creature beside the player before a reload. `core.truceUntil` was 10 after a load. After "Leave the fight" and after travel there was no such pause (see finding 3). |
| Cave with creatures set to attack: no fight on arrival | Fixed | Entered the Echoing Cave with **Come for you** and real time: 12 seconds in, no fight. |
| "Go in" at a cave mouth with a rock beside it | Partly | **Go in** showed from 2 m, 1.2 m and 0.8 m and there was no **Mine** prompt there. No rock was beside this mouth, so the old case was not set up. |
| A person next to a bench wins the prompt; sitting with a companion following | Partly | A person beside a door: from the side away from the door the prompt was **Talk to Stranger**; from 1.2 m on the door's side it was **Go in**. A bench beside a person and a companion following were not set up. C sat and lay down fine with nobody about. |
| Conversation frames the speaker and the whole bubble | Not fixed in full | The speaker and I are both in frame, but the speaker's bubble was clipped at the top of the screen in one shot and my own was clipped in another (finding 8). |
| Escape closes the window in front, front to back, and leaves a text field first | Fixed | A single Esc closed the noticeboard, Settings and a conversation, in that order, one each, when held for 400 ms. With the board and Settings both open it closed the board first (the one opened last), though Settings was drawn over it (finding 9). A 120 ms synthetic press was sometimes lost; I put that down to the pane's frame rate. |
| The noticeboard reads from every side | Fixed | **[E] Read the noticeboard** showed 1.5 m away on all four sides and not at 3 m. |
| A nameplate shows a name once you know it | Not tested | The stand-in's reply to "What's your name?" never gave a name, so the plate stayed **Stranger** (correct for that). |
| The place line below ground names the level | Fixed | **Stonemere · the Echoing Cave: Cave, level 2** after **Go further down**. |

## Findings

Severity: **blocks play**, **wrong behaviour**, **rough edge**. Nothing blocked play. 22 findings.

### 1. The camera sits inside the scenery and hides the player

Severity: wrong behaviour.

Seen in four places, three of them while the player was doing something important:

- Start of `pt2-main` (round one's finding 3 is not fixed): the first frame is inside a market stall's awning
  (`02-start-camera-in-market-stall.jpg`).
- `pt2-folk`, walking at the forest: the whole screen is tree leaves, the player is a sliver (`01-camera-inside-tree-canopy.jpg`).
- `pt2-folk`, in a turn-based fight at **Ashford · the High Crags**: the camera is against a hillside and a tree
  trunk; the player is not visible for the whole fight (`05-turn-fight-camera-in-hill.jpg`).
- After **Rebuild as a new generator**, the camera is a metre behind the player's back (`14-rebuild-notice.jpg`).

Steps: `pt2-folk`, use the bar's jump to (-36, -96) region or fight a wolf near (105, 46). Should: the camera pulls in or
the nearby leaves and rock go clear, as a room's walls do.

### 2. Hostile creatures do not come for you when the setting is changed by the Settings screen, until a fight is already running

Severity: rough edge (found while testing, I could not tell whether it is the page).

Steps: `pt2-folk`, Settings → Inventory → Combat → real time, Settings → Creatures → Behaviour → **Come for you**, jump
5 m from a wolf. The fight display lists three wolves and the line **The wolf With a snarl, the wolf closes in.**
(see 4), but all three wolves stay `idle` at 1.5 to 5 m for 45 seconds and do not bite. Moving to 1 m changed nothing.
The persona was struck and defeated later, only after pressing X and then F a few times. I could not reproduce it a
second time, and turn-based fights with the same setting started within seconds. Treat as unproven: a real-time
fight where the creatures stand off for most of a minute. Screenshot `06-realtime-fight-garbled-line.jpg`.

### 3. No grace after a journey: a goblin shot me on arrival

Severity: rough edge.

Steps: `pt2-folk`, real time, **Come for you**, start a fight with the goblin at (-110, 13), walk to the west edge
(x = -116) and press **[E] Travel to Heronmarsh** while it is still on the fight display. The fight display travels with
you (the **Leave the fight** is not offered in real time). Coming back by **Walk there (5 h)** the player is put at
(-110, 0) and the same goblin shot from 13 m within seconds ("shoots its shortbow at Alder Finch: a hit, 8 damage").
Should: leaving by a road clears the fight, or arriving gives the few seconds' grace that a cave and a load do.
Screenshot `07-goblin-shoots-on-arrival.jpg`.

### 4. The fight display shows a garbled line

Severity: rough edge.

The real-time fight display reads **The wolf With a snarl, the wolf closes in.** (a name pasted in front of a
sentence that already has the name). Screenshot `06-realtime-fight-garbled-line.jpg`.

### 5. The Around you panel keeps stale lines, including another world's fights

Severity: rough edge (round one's 13, still true).

- In `pt2-folk` on **Chapel Row**, mid-conversation, the panel says **Nobody in the square. Your steps sound larger
  than they are.**
- After **Load world** from `pt2-main` to `pt2-folk` the panel still held the goblin and wolf fight lines from the
  other session ("Alder Finch has 3 of 20 HP") and, inside the player's own house, **A breeze moves through the
  square.**
- The **Commands** list in the panel's default size is squeezed into two narrow columns, the description column about
  35 px wide with its own scroll bar (`11-chat-commands-squeezed.jpg`).

### 6. A failure notice from the main menu follows you into the world

Severity: rough edge.

Steps: from a world, **Main menu**, **Settings → Debug → Overview → Measure** (answer: **Measure needs a world in
play. Open one first.**), close Settings, **Continue**. The same notice, which stays by design, is on screen in the
world with its **Close**, with the ☰ menu still open on a phone. Screenshot `10-phone-stale-measure-notice.jpg`.

### 7. **Measure** never finishes on a slow device and says nothing

Severity: rough edge.

Steps: in a world, **Settings → Debug → Overview → Measure**. It counts frames less than one second apart. In this
pane (frames mostly more than a second apart) **Measuring: 10 s left** stayed at 10 for 30 seconds and at 7 s after
three minutes, at both 1280 by 800 and 390 by 844. There is no "this device is too slow to measure" and no way to stop it
except leaving Settings and loading again. It also kept going while I changed **Quality**. Should: after a few seconds
without usable frames, stop and say so.

### 8. Conversation bubbles clip at the top of the screen

Severity: rough edge.

Steps: `pt2-folk`, talk to Rhosyn Dray beside her door, choose **I don't think we've met. What's your name?**. One
shot shows the speaker's bubble cut off at the screen top (`04-conversation-bubble-clipped.jpg`), another my own.
Should: both bubbles fully on screen (round one's 12).

### 9. A window opened later can sit under Settings

Severity: rough edge.

Steps: open Settings, then read the noticeboard. The board's **Close** button is partly under the Settings panel.
Esc closes the board first (correct order), but the board is drawn behind.

### 10. At home, **[E] Lie down** on the bed sits you at the foot of it, and there is no way to sleep there

Severity: wrong behaviour.

Steps: with **Walk into buildings** on, **Journal → Home → Move here**, go in, stand at the bed (0.1, -1.3 in the room).
The prompt is **[E] Lie down**, but E seats the player upright at the foot of the bed (**[E] Stand up**); only C then lies
down. Lying on the bed offers no **Sleep**; only the campsite's tent has **Sleep** (`Help → Getting about` says the same).
Should: E lies on the bed, or the prompt says Sit, and a bed offers the tent's **Sleep** (README said "sleep ... at
home" in the task text; the Help does not).

### 11. A tent's sleep gives no morning in the world

Severity: rough edge.

Steps: tent at (53, -16), **[E] Lie down or sleep in the tent**, **Sleep**, eight hours. The clock went 11:20 to 19:20 and
the line **8 hours later you crawl out of the tent. It's 19:20.** appears in the chat only; the player stayed lying until
I pressed E (**[E] Stand up**). Eight hours slept from 11:20 ended at nightfall with no hint that you can choose when.

### 12. **Browse** at a market stall opens a scene, not the shop; the shop is in the chat panel

Severity: wrong behaviour.

Steps: at a market stall in market hours, **[E] Look over the stall** offers **Browse**, **Haggle**, **Ask what's new**,
**Just my line**, **Play it as a scene**. **Browse** answers **The scene is set: ... looks over what the stall has
laid out.** The shop with **Buy** and **Sell** is behind **Chat → Shop: Greengrocer**. **Haggle** in the stall's window
also gives a scene line, not a haggle. A new player cannot find the shop from the stall. Should: **Browse** opens the shop.

### 13. A shop's **Sell** list shows **Sell one · 0** for what it will not buy

Severity: rough edge.

Greengrocer, Sell tab: **Arrow x20**, **Iron Sword**, **Short Bow** each say **No use for it here.** and have a
disabled **Sell one · 0**. Fine as a button, odd as a price. Screenshot `12-shop-sell-zero.jpg`.

### 14. The fight bar's **Cast** is absent and nothing says why

Severity: rough edge.

A persona with no spell gets no **Cast**, and Help says Z casts the ready spell with no mention of where spells come
from. Not a fault of the code, but the new player sees only the missing button.

### 15. Bare **/use** says **No ability called "" on your sheet**

Severity: rough edge.

`/use` with nothing after it should show usage or list the sheet's abilities. **/use Nonsense** reads fine.

### 16. **Help → Caves** names a setting that does not exist

Severity: rough edge.

Help says **Settings → World → Places → Caves and dungeons** sets how many caves lead down. The rows are **Caves lead
down**, **How many caves lead down** and **Creatures in caves and dungeons**.

### 17. A duplicated name in **Settings → World → Shops**

Severity: rough edge.

A row header reads **the Weary Wanderer, the Weary Wanderer** (also **the tavern, Orchard Way**). Screenshot
`03-settings-shops-duplicate-name.jpg`.

### 18. Region name and town name disagree

Severity: rough edge.

The prompt at the edge was **[E] Travel to Heronmarsh**. On arrival the place line read **Sedgestead · Whisperwood**
and the text **Sedgestead, a village of wet fens and reedbeds.** Nothing says that Heronmarsh is the region and
Sedgestead its village. In the home region, the Map's **the Silverwood** is the place the zone line calls **Ashford**.

### 19. The people counts disagree

Severity: rough edge.

In Heronmarsh, **Journal → World** says **People 9**; **Journal → People** says **Everyone (15)**.

### 20. Phone: ☰ menu covers the fight cards

Severity: rough edge.

At 390 by 844 the ☰ list (Map, Inventory, Journal, Lore, Chat, Illustrate, Menu) draws over the right half of the fight
bar, hiding **wolf 2**. Screenshot `09-phone-menu-over-fight-bar.jpg`. The fight bar itself fills the top 40% of the
screen.

### 21. Phone: the test bar covers the bottom row of action buttons (test page)

Severity: rough edge (page, not game). **Combat** and **Run** are half behind it. Screenshot
`13-phone-testbar-over-buttons.jpg`.

### 22. A fight can be started from a conversation's neighbour while travelling

Severity: rough edge.

With a fight on the screen **[E] Travel** was still offered, and the journey set off. If this is wanted (fleeing), the
fight should end with the journey (see 3).

## Works but feels thin

Fights

- With the default settings and **Fight mode** on, a wolf walks to about 4 m, shows **A wolf stands a few paces off,
  head low, watching you.**, backs away when pressed and cannot be hit (F does nothing and says nothing). This took
  about 15 seconds to meet. The Help's **Fighting** section does say what to change (**Come for you**); the line in
  the world does not. A new player has to guess the Help or open Settings → Creatures → Behaviour, which is a row
  called **When you're near**, a label that does not say fights.
- Turn-based: **Moved 0.0 of 0 m** while prone; the wolf's turn took 15 to 20 seconds of wall clock here.
- A bow was used by F in a turn-based fight without being drawn, and shot at point-blank range ("shoots the short bow
  at the wolf: a miss"), so the player cannot tell which weapon F will use.
- Defeat on **Home** wakes the player **by the market** (no home yet). Reasonable; the line is right.

World

- A village with no characters picked has no people at all in the town, not even background folk.
- The region map's thumbnail has an unlabeled light square for the home region.
- The cave (level 1 and 2) is a plain rock tube with one way on.

Home

- Furniture: **Put it here** refuses with **Not there: it would block the way in.** near the door (clear), places at a
  step in front elsewhere, keeps the piece when you leave and return, and **Take away** works.
- **Ask someone to move in** and **Have someone round** both read **Nobody here knows you well enough yet.**, so
  they could not be tried.

## Phone-sized screen

All at 390 by 844 (the canvas drawn at 780 by 1688).

- Settings over a fight: fixed (see the table).
- The ☰ menu over the fight bar (20).
- The test bar over **Combat** and **Run** (21, page).
- A world loads, the stick shows, **Combat**, **Run**, **Sit**, **Jump** and a use button (**Forage**, **Your home**) are
  at the bottom. The use prompt is shown twice (a label over the world and the button), which reads as two prompts.
- Journal opens as a single panel with a close; its tabs wrap in two rows and fit. It showed a blank strip for about a
  second while it built.
- **Measure** from the main menu refuses with a clear line (**Measure needs a world in play. Open one first.**) and
  that line follows into the world (6). In a world it never finished (7).
- **Rebuild as a new generator** put a long notice at the top of the phone screen that fits and has **Close**.
- Tap sizes (about 37 px high for the bottom buttons) were not re-measured; the card in round one holds.

## The Measure result

None. **Measuring: 10 s left** was still 7 s after three minutes at both sizes (see 7). The result text was never
produced, so there is nothing to paste.

## Console errors and warnings

None from the game. The console tool reported no entries at the start and I did not see any after the page's
reloads, the two world builds, a rebuild, travel, caves, a shop, the Look card, fights or the phone pass (the tool
reports only what it caught since attaching, and a reload clears it).

## The test page

- The browser's own storage and the page's `dev/.data` carried settings over from round one (**Come for you**, quality
  **Low**, **Walk into buildings** off), so a new world started on those. I wrote nothing to `dev/.data`.
- Anything done in the page console (the stand-in inventory, helper functions) is lost on a reload and on a world load.
- The pane is a hidden page most of the time; frames dropped under one second apart, which made **Measure**
  impossible and slowed every fight and notice.
- A 45 second script limit ended three of my loops; the page kept running them afterwards.
- `wanderworldTest.jump` sets x and z only and left the player in the river once.
- Settings written straight to `core.settings` do not run their side effects (see 2).
