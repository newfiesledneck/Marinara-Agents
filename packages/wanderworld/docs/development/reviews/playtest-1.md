# Playtest 1

Run on the test page (`packages/wanderworld/dev/serve.mjs`, port 5231), in the browser pane, with the AI stood in
by `dev/stand-in-ai.mjs`. Screenshots are in
`C:\Users\Green\AppData\Local\Temp\claude\s\854846721746\scratchpad\playtest1\`.

## What I played

One long session (under a day of game clock, much of it scripted walking) over five worlds, all made from **New world**.

| World | Seed | Choices |
| --- | --- | --- |
| My first world | `pt1-default` | All defaults, nobody from the character list. One cave. |
| Gran Tierra | `pt1-city` | Rugged hills, mountains on two sides, a river, a city, walls and gates, **Large**, two more hamlets, two farms, several landmarks, several places in the country. 480 m, 12 outposts, one cave. |
| Tiny | `pt1-hamlet` | A hamlet, **Small**, several places in the country. 240 m, four caves. |
| Questland | `pt1-quest` | A village, the six Hollowbrook folk, several places in the country. 320 m, three caves. |
| Pocket | `pt1-phone` | **Small**, several places in the country, made at 390 by 844. One cave. |

(An earlier world, "World 2", was only opened to look at the land step.) Everything below ran with **Caves lead
down** set to **All of them** and, for the fights, **Settings → Inventory → Combat** set to real time and then
turn-based.

Ways I moved that a player cannot, so you know where the test was not a walk:

- The debug bar's jump (`wanderworldTest.jump`) to get near a cave, a person, the noticeboard or a creature.
- Walking by sending W key events with the camera turned to a target (so real collision applied) through each
  cave and dungeon level I describe as "walked".
- In levels I only dived through, I set the player's position beside the way down (or the way up) and pressed
  **E**. That skipped the walk, so those levels' size, contents and stuck-points were read from the level plan
  (`core.interior.room.plan`), not seen.
- I set **How many caves lead down**, **Fight mode** and **Hostile animals** from the page, a few by writing the
  game's settings object. Where a setting came back after a reload it is because the Settings screen saved it.
- Quest offers: **How often work is offered** to often. I did not use the Debug buttons to finish or fail a stage;
  all three quests I finished were finished by play.

Not reached, and why:

- Travel between regions, the region map, coming back (area 5): not started. Time.
- Everyday play (area 6): I only did the noticeboard, one talk and a look at the Journal's Here, Quests and Places
  tabs and the Inventory window. Not tried: a shop, haggling, gathering, crafting, sleeping, sitting, riding,
  moving into a house, the Look card.
- A stronghold: none of the 11 caves I saw led to one (the chains were cave, dungeon, cave, dungeon and cave,
  cavern, dungeon). The plan code only makes one from a region purpose or by chance from a cave, so I could not
  ask for one.
- Companions underground: I never had a party, so I could not check that they follow.
- A failed quest stage, and a quest the wrong answer fails (the mystery's **Garrick Vane** and **Brindle Oakhand**
  choices): I took the right answer.
- Block, dodge, a spell and a bow: I did attack, turn end, leave the fight and defeat only.
- The other two ways defeat can go: I saw only the default (waking at the market).
- Hunt quests and the AI's quests (off by default).

## Findings

Severity: **blocks play**, **wrong behaviour**, **rough edge**. I found nothing that blocks play on a desktop
screen. The two nearest are 1 and 2.

### 1. Phone: the fight panel sits on top of Settings and hides its tab row and close button

Severity: wrong behaviour (on a phone you can only leave Settings by leaving the fight).

Steps: world `pt1-quest`, 390 by 844, fights on turn-based, be in a fight (walk near a wolf at about -45, 142 with
**Hostile animals** on attack), open **Menu → Settings**.

Happened: the fight bar and its action rows draw over the top of the Settings panel, covering **Display**,
**Controls**, **World** and the close **×**. Nothing in Settings above **Graphics** could be tapped until I
pressed **Leave the fight**. Should: the panel being opened is above the fight bar, or the fight bar steps aside.

Screenshot: `18-phone-fight-panel-over-settings.jpg`.

### 2. A cave mouth can leave the camera inside the rock, with the player hidden

Severity: wrong behaviour (also seen after waking in a stall; see 3).

Steps: `pt1-city`, go into the cave at the north of the world (23, -192), go down and come back up. After the exit
the whole screen is a rock face and the player is nowhere. It stayed so until I moved. Same on the phone at the
mouth of the cave in `pt1-phone` (106, 10): standing where **Go in** shows, the camera is inside the hill and the
player is a few pixels at the bottom. In `pt1-default` (115, 23) the mouth looked fine, so it depends on the hill.

Should: the camera backs out or the rock near it is hidden, as it is for a room's walls.

Screenshots: `06-cave-exit-camera-in-rock.jpg`, `20-phone-cave-camera-in-rock.jpg`.

### 3. After a defeat, or in a market, the camera sits in a stall and the nameplates are cut

Severity: rough edge.

Steps: `pt1-quest`, real-time fight with the awakened shrub near (102, 30), let it beat you. You wake at the market
(**Alder Finch wakes by the market, sore, with no memory of the way back.**). The camera is a metre behind the
player's back, inside a stall's pole, and two nameplates ("Yso", "hand") are half hidden.

Screenshot: `16-defeated-camera-in-stall.jpg`.

### 4. The "Errand taken" toast never goes away and covers the fight display and the log

Severity: wrong behaviour.

Steps: `pt1-quest`, open the noticeboard and press **Take it** on the glove note. A dark bar reading **Errand
taken: it's marked on your map.** with **Close** appears. It stayed for the rest of the session (several game
hours, through a quest, a fight, a defeat and a turn-based fight; only a page reload cleared it), and it draws
over the fight display and the roll text.

Should: fade out after a few seconds like the other notices.

Screenshots: `15-fight-toast-overlap.jpg`, `17-turn-based-no-attack-button.jpg`.

### 5. Turn-based fights have no Attack button on a desktop screen

Severity: wrong behaviour (it is only discoverable from the hint line at the bottom).

Steps: Combat to **Turn-based**, get into a fight (real-time and turn-based both start next to a hostile with
**Hostile animals** on attack), when it is your turn tap the wolf.

Happened: the row offers **Dash (A)**, **Disengage (A)**, **Dodge (A)**, **Shove (A)**, **Grapple (A)**, **Help
(A)**, **Ready (A)**, **Hide (A)**, **End turn**, **Leave the fight**, and "Target: wolf · 1.9 m". There is no
attack, no cast. **F** does the attack (**Alder Finch strikes at the wolf: a hit, 1 damage**). The README says
Attack is one of the actions. On the phone the **Attack**, **Block** and **Dodge** buttons appear at the bottom
(under **Combat**), so the buttons exist but the desktop fight bar does not offer them.

Screenshot: `17-turn-based-no-attack-button.jpg`.

### 6. Hostile animals that only "threaten" cannot be fought at all

Severity: rough edge (it is the documented default, but a player who turns fights on gets nothing).

Steps: Fight mode on real time, **Hostile animals** left at its default. Approach the awakened shrub at about
(102, 30) in `pt1-quest`, or a wolf. It stays exactly 4.5 m away however far you walk, follows you into the
mountains, and says **A awakened shrub stands a few paces off, head low, watching you.** F at that range hits
nothing. The fight only starts when **Hostile animals** is changed to attack. Nothing in the fight-mode setting or
the hint says that.

Should: say it by the **Fight mode** setting ("hostile animals only fight when Settings → Creatures says so").

Also: "A awakened shrub" should read "An awakened shrub" (the line is `pack.js` 474).

### 7. Entering a cave with hostile animals set to attack starts a fight in the entry chamber

Severity: rough edge.

Steps: `pt1-phone`, turn-based, hostile animals on attack, enter the cave at (106, 10). The first thing on screen is
the fight panel (**snake's turn**, **A slime joins the fight.**) with three creatures. On a 390 wide screen the
fight bar then covers the top quarter of the view. You cannot look around first. (With the default setting the
creatures just stand and watch.)

Screenshot: `21-phone-cave-ambush.jpg`.

### 8. The freed captive disappears, and the quest then talks about them as if present

Severity: wrong behaviour.

Steps: `pt1-quest`, ask Pip Thistlewick **Any work going?** (the offer: **Pip Thistlewick's sister**, rescue), accept,
go to the cave at (14, -117), walk to the den (about 32, -9, the farthest spawn from the entry), **E** on **Free
Piers**.

Happened: "Piers" sits crouched in the den (looks like the skeleton-ish pose, not a person: `12-captive-in-den.jpg`).
Freeing removes the figure at once. The quest says **Bring Piers home to Pip Thistlewick.** but Piers does not
follow you and is not in the world. The stage finishes the moment you talk to Pip (any conversation will do), and
the line then reads "Pip Thistlewick holds on to Piers and won't let go." with nobody there.

Should: Piers walks out with you, or the stage is "Tell Pip", and the text does not claim someone is present.

### 9. Chests, coin piles, pedestals and weapon stands in dungeons cannot be used

Severity: wrong behaviour (it looks like loot).

Steps: any dungeon level (`pt1-default`, depth 2 and 4). The end vault has **chest-wood** x2, **coin-pile**,
**pedestal**; guard rooms have **weaponstand**. Stand against each: no prompt, no target. They are only pieces.
See also "thin".

### 10. Cave: "Go in" reach is about half a metre, and a rock's **Mine** prompt wins first

Severity: rough edge.

Steps: any cave mouth, walk up from outside. At 1 m away the prompt is **[E] Mine** (the hill's rock), and a **Mine**
button sits in the chat panel. **Go in** shows only within about half a metre of the mouth. A player taps **Mine**
by reflex and nothing explains where the cave is.

Screenshots: `01-cave-mouth-go-in.jpg` (right at the mouth), `20-phone-cave-camera-in-rock.jpg` (**Mine** shown).

### 11. A seat beats the person next to you for the E prompt

Severity: rough edge.

Steps: `pt1-quest`, stand beside Pip Thistlewick when she is by the bench at the market (about -7, -1). Moving to each
side of her, the prompt stays **[E] Sit**. Clicking her works. A player pressing **E** sits down.

Screenshot: `13-seat-prompt-beats-person.jpg`.

### 12. Conversation: the person is hidden and the speech bubble is cut off

Severity: rough edge.

Steps: `pt1-quest`, press **E** on Tamsin Quill at the market. The dialog panel and a stall hide the person, and the
bubble ("Stranger: *smiles* Good to see you...") is clipped by the top of the screen.

Screenshot: `11-talk-person-hidden-bubble-clipped.jpg`.

### 13. The "Around you" panel keeps stale lines

Severity: rough edge.

- It shows "Nobody in the square. Your steps sound larger than they are." while standing in a wood or in a cave.
- It gains one "Hackles up, a X holds its ground..." line for every creature in a level on entering, 20 lines at a
  time, and keeps them after you leave.
- The **Mine** button stays in the panel with no rock near.

Screenshots: `01-cave-mouth-go-in.jpg`, `03-cave-chamber-creatures.jpg`.

### 14. Place names under ground

Severity: rough edge.

The name at the top keeps the cave's name in a dungeon and in a cavern (**Stonemere · Hollow Cave** in a dungeon
three levels down), and after leaving to the main menu the caption **Hollow Cave** sits under the menu. A level has
no name of its own.

### 15. The Journal's Quests tab keeps a given-up errand under Open

Severity: rough edge.

Steps: take the glove errand (see 4), **Journal → Quests**, **Give up**. The quest line at the top vanishes and
`save.errand` is null, but the tab still shows the errand, with **Give up**, until you switch to **People** and back.

### 16. Escape does not close Settings

Severity: rough edge. The hint line says **Esc to leave**. In Settings, **Esc** does nothing; **×** works.

### 17. The Settings tabs each start with an empty (i) row

Severity: rough edge.

**World → Time and weather**, **World → Places**, **Display → Graphics** and the New world pages each have a row at the top
that is an (i) with no label. It opens nothing I could see. Also the red **Regenerate this world** button at the
bottom of **World → Places** is under the hint line at 889 by 656.

Screenshots: `07-settings-stray-info-row.jpg`, `08-settings-places-hint-over-button.jpg`.

### 18. New world: the preview map is at the very bottom of the land step

Severity: rough edge. After the choices, the vendor table (six rows) is between them and the map, so changing
Walls or Mountains shows nothing on screen. You scroll past the vendors to see it. The map itself matched the
choices (walls and a grid, the river, grey mountain edges on the two sides).

Screenshot: `22-new-world-preview-map-below-vendors.jpg`.

### 19. The noticeboard can only be read from one side

Severity: rough edge. The board at (-14.6, -28.5) in `pt1-hamlet` offered **Read the noticeboard** only from the -z side
(its front). From the other sides, and from 1.5 m away on the back, there is no prompt, though the board is
drawn from behind as a board.

### 20. A note on the board says "Found one." with no meaning

Severity: rough edge. The glove errand reads **Brindle Oakhand has been asking after a lost glove. Found one. Bring
word to the market.** (the quest line then cuts it at "Found one..."). It does not say who at the market, or what
you found. It has no stage you can see to do. I did not finish it.

### 21. Nameplates stay "Stranger"

Severity: rough edge. After a conversation (and a finished quest with them) a person's plate still says **Stranger**
while the dialog title says **Talking with Pip Thistlewick** and the quest card names her. It is the same for all
six. If the name is only learned by asking, the dialog should not use it first.

### 22. A fight starts again after a reload

Severity: rough edge. In a turn-based fight, reload the page and **Continue**: the world loads in a new fight
("Round 1 · Your turn", HP 4/20, the same wolf) with no message, HP not restored. You can **Leave the fight**.

### 23. Phone: the custom gender box runs off the card, and the buttons are small

Severity: rough edge.

- On **New world** step 1 at 390 wide, the **Name of the custom gender** text box extends past the right edge of
  the parchment (`19-phone-new-world-overflow.jpg`).
- The bottom action buttons (**Combat**, **Run**, **Sit**, **Jump**, the use button) are 37 px high and as
  narrow as 39 px (**Sit**): under the 44 px a thumb wants.
- The **☰** menu opens over the fight bar and its items are plain text without a button shape.

### 24. Phone: the fight bar and the place hint overlap

Severity: rough edge. At the start of a fight the hint "Stick to walk: push it all the way..." is half behind the
fight panel (`24-phone-turn-based-hud.jpg`).

## Works but feels thin

Caves and dungeons

- Cave (levels 1 and 3): two or three chambers joined by passages, one den, nothing to pick up, no water, no light
  but the player's in most (`lights: 0` at depth 2 in `pt1-city`). A player walks a tube to a hole and takes it.
- Dungeon: eight or nine rooms in a line along passages, all "guardroom", furnished with the same torch, column,
  barrel, crate and weapon stand. The end room has chests and a coin pile you cannot open. A dead end: no reward,
  no boss reaction, nothing says it is the end. Expect a locked door, a lever, a trap, a chest with something,
  a note or book, a way that loops back.
- Cavern: one big space with rock and crystals and some creatures (goblins, lizardfolk, a slime, a spider). I saw
  no pool or stream in either cavern (`plan.water` is empty in all 8 levels I read).
- No difference between levels deeper down besides more guards. Nothing marks the depth (no name, no colour).
- No stronghold reached by chance in 11 caves (see above).
- All the creatures stand still and watch unless the setting is attack, so a level is a still life. A zombie
  stands 2 m from the dungeon's arrival point and says nothing until you read the log.
- Quest content underground: the captive is the only thing to do (see 8).

Quests

- A quest I accepted was never visible as a place on the map for the cave stage until I read the Journal. (I did
  not check the map for a marker.)
- Rewards are "their thanks and good will" in every quest I took (no Quartermaster, so no coins). With no reward
  line to read, finishing feels like nothing: the toast was the line in the log.
- Pip's quest and Rhosyn's "Go down into the cave and tell me what's there" use the same cave and finish on
  the first step, so a player who takes both gets nothing extra from the second.
- The mystery quest: a choose stage in the Journal (three buttons under the quest) is easy to miss; the quest line at
  the top says "Name who took the strongbox." and nothing points to the Journal.

Fights

- Real time: the shrub's first blow was a critical for 6 of 20 HP while I was restrained (**Vines hold your legs
  (escape DC 10)**, **Break free**). I could not tell how to hit back: F with fists did nothing for 10 tries. The
  restrained state and the missing weapon are not explained.
- Defeat sends you to the market and nothing is lost I could see; HP stays low.

World and places

- Names repeat across worlds with different seeds (**Elderglen**, **Hollow Cave** each appeared in two worlds).

## Phone-sized screen

All at 390 by 844 (the browser pane scaled it to 304 by 657, so tap sizes here are the real ones).

- Fight panel over Settings (1).
- Custom gender field overflows the card (23).
- Action buttons 37 px high (23).
- Camera inside a hill at a cave mouth (2).
- Cave entry starts a fight with three creatures and the bar takes the top quarter (7).
- Hint text behind the fight bar (24).
- The main menu, **Continue**, **New world**, **Load world**, the land step selects, **Create and play** and the
  walk stick worked. The ☰ menu, **Journal** and **Map** buttons reach their windows. A full world builds in
  about ten seconds in this browser.
- The stick and **Combat** buttons: **Combat** swaps the row to **Attack**, **Block**, **Dodge** (and **Moves ›**)
  as the README says.
- I did not play a quest on the phone.

## Console

At the start the console held 94 old entries from earlier loads of the page by someone else (the server was down for
them): `Failed to load resource: net::ERR_CONNECTION_REFUSED` and `[wanderworld] a save didn't reach the Engine:
it's tried again TypeError: Failed to fetch` at `client.js` `request`/`put`/`run`. I did not cause them. In my own
session I saw no errors or warnings from the game, in six worlds, ten cave levels, three quests, two fight modes and
the phone pass. (The console tool reports only what it has caught since attaching; reloads clear it, so a
message shown only during a load could have been missed.)

## The test page

- The Browser pane's size changed on its own twice (889 by 656 to 1778 by 657 and back), which moved panels
  between runs. A pane that is hidden runs slowly: my first world build timed out the 45 second script limit.
- `javascript_tool` stops after 45 seconds; a long walk has to be split.
- A reload drops anything the page's console set up; **Continue** after a reload is the way back.
- The test bar covers the bottom left of a phone-sized screen and half of the first action button.
- There is no way to ask for a cave kind or a stronghold from the page, and `core.interior.room.plan` is the best
  window I had on a level.
- `wanderworldTest.jump` does not work inside a cave, as the page says; I used `core.player.position.set`.
