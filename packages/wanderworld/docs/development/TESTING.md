# Testing Wanderworld without the Engine

The test page runs the game in a browser by itself. It bundles `src/` when the page loads, serves the
kit, answers the Engine's endpoints that the game calls, and runs the package's own `server.mjs` against a
stand-in for the Engine's `api` and a model that gives fixed answers. A source edit shows after a reload:
there is no package build and no version bump. Everything is in `packages/wanderworld/dev/`. The folder is
committed but not shipped, because `scripts/build-wanderworld-package.mjs` packs only the files it names.

## Start the page

```bash
node packages/wanderworld/dev/serve.mjs [port]
```

The port is the first argument, else the `PORT` variable, else 5231. Open `http://127.0.0.1:5231/`. The
project's launch entry `wanderworld-harness` starts the same server.

Saved worlds and the pictures a world keeps go to `packages/wanderworld/dev/.data/documents/`, one JSON file
for each document. The folder is ignored by git. Delete it to start from nothing. The `WANDERWORLD_DEV_DATA`
variable names another folder.

## The bar

This is the game's own test bar (`src/testbar.js`, **Settings → Debug → Test bar**), which the page turns on each
time it loads. The **Test bar** button in the row at the top opens and shuts its panel.

- The counter shows frames per second, draw calls, thousands of triangles and the picture's height. The draw
  calls and triangles are three's `renderer.info.render` for the last frame.
- **Hour** sets the time of day and holds the clock there. **Run clock** gives the clock back. The time settings
  are not touched, and opening a world lets the clock go.
- **Weather** and **Season** are the same settings as Menu → Settings → World, and are saved like them.
- **Jump to** moves the player to open ground by a place from the world's list, and **Or x, z** by coordinates.
  **Read here** fills the coordinates from where the player stands. Jumping does not work inside a building or a
  cave, or while down.
- **Free camera** takes the camera away from the game for the next draw. W A S D or the stick move, Q and E go
  down and up, Shift is faster, and dragging or the arrow keys look around. What is drawn or built
  by distance (land, trees, buildings, grass, shadows, lamps, creatures, a cave's rock) goes by the camera while it is
  on. The player stands still meanwhile, and creatures far from the player are drawn but do not move.
- **Rebuild as a new generator** is on this page only: it builds the world again from another seed and moves
  the save over to it. The game offers it only when the page passes `debug`.

Add `?bar=0` to the address to load the page with the bar off.

## What the page stands in for

The page passes the game a `debug` property, and the game then hands its state (`debug.core`) and the test bar's
tools (`debug.tools`) to it. The check scripts use both. The Engine never passes it.

The Engine's endpoints, with made-up data and no real names:

- Three personas and six characters, one folder holding the characters, and one lorebook with six entries: three by
  keyword, one always on with macros in it, and two that are off (one of them pulled in by those macros).
- One text connection (**Stand-in model (test page)**), one image connection, one prompt preset, and the
  scene-creation call. The image connection returns a flat blue picture.
- Quartermaster and cards' 3D models are not stood in for. The game sees both as not installed.

The package's own routes under `/api/wanderworld` are the real ones from `server.mjs`. Their model calls go to
`dev/stand-in-ai.mjs`, which recognises each prompt and answers in the format that route reads: talk,
moments, plans, lore setup, world writing, the assistant, shop stock, quests, combat lines and moves, the
character sheet, and scene plans. The answers are the same every time. A prompt it does not recognise gets
an empty answer, which the routes report as an answer that could not be read. Quartermaster's tracker
(`/inventory-track`) is such a case, since Quartermaster is absent.

Not covered:

- Real model behaviour. The stand-in says that it is the stand-in, and never uses what it was given.
- Looks from a card's picture (`/look-design` answers with an empty look).
- Starting a scene in the Engine. `startScene` and `openChat` are stood in for by functions that log to the
  console, and the Engine's own `/api/scene/create` answer is fixed.
- The Engine's admin secret, the debug setting, and any real connection or persistence limits.

## What the check scripts draw with

The scripts below that open a browser draw with the graphics card, and with the faster one where a machine has
two. Set `WANDERWORLD_GPU=0` to draw in software (SwiftShader) instead, on a machine with no graphics card or to
compare pictures pixel for pixel across machines. That takes most of the processor for as long as the script runs.
Set `WANDERWORLD_GPU=low` to draw on the integrated chip and leave the card free: about three times faster than software,
but the chip can lose its drawing, and then pictures come out white.

## The cave check

```bash
node packages/wanderworld/dev/cave-check.mjs [--port number] [--only name,name]
```

Plays what `main.js` ties together below ground on the test page, in real time, and fails where one of them doesn't
hold: the screen stays up till a cave is ready (`arriving`), walking away while one is made (`leaving`), falls and their
harm (`falling`), a dodge roll at a face of rock (`rolling`), blows and spells over a ledge and through rock
(`reaching`), the same in a fight by turns (`turning`), a burst round a corner and a companion with rock in the way
(`bursting`), a blow that knocks the player off an edge (`knocking`), a companion at an edge (`following`), the player
seen through a creature in front of the camera (`seeing`), a captive got out each
way, walked back and sent home (`rescuing`), the same with their captors asleep (`sleeping`), a cave lit by a torch and a
Light spell and dark without (`lighting`), a Wall of Fire in a corridor and a Fireball by rock (`burning`), a fight by
turns with a hold and a spell on the ground running (`holding`), a spell put down by a chest, a door and a captive
(`placing`), the line for somebody in the dark with nothing lit (`unlit`), a day below as the summary has it (`summing`),
"How dark it is" changed while below (`darkening`), the light at the mouth by day and night
(`dawning`), one mouth gone into while another's cave is made (`changing`), and the picture on the loading screen and a lit
torch in the hand (`waiting`; `--shots <folder>` keeps the pictures, of these and of others). It takes some
minutes. The rules themselves are plain functions with tests of their own (`underfoot.js`).

## The same in every browser

```bash
node packages/wanderworld/dev/same-caves.mjs
```

Makes 164 levels below ground here and in Chromium and compares them to the last bit, then again with every one of
Math's own functions a last digit out. A few are pinned in `tests/wanderworld-same-caves.regression.mjs` (the places apart from who lives in them), which also
keeps those functions out of the files that shape a level (`src/exact.js` has ones that give the same everywhere). It
takes about two minutes.

## The picture tour

```bash
node packages/wanderworld/dev/tour.mjs --out <folder> [--mobile] [--only name,name] [--set name=value,...]
```

The tour starts the server on a free port with an empty data folder, opens the page in headless Chromium,
makes the world `tour-seed-1` from the New world screen with fixed choices, and saves a numbered PNG for
each name in `VIEWS` at the top of `tour.mjs`: 40 views, from the town square at noon to the inside of a
small cave, a chamber of a cave system with its branches and a cavern's hall. Four show the light and shadows:
long shadows in a street at 07:30, the square from above at noon, a road under a full moon and the inside of a
house in the evening. Five after the road show what grows (the world is made with "Woods and meadows" and
"Meadow and heath"): a meadow with a wood's edge beyond, a grove on a rise, the river's reeds and birches,
heath on high ground and the tufts close up. Each looks for the spot on a fixed sweep of the land that best
shows it, so the same world always gives the same view. Five show the effects, staged by the tour as the game
calls them: a fire bolt on its way, a fireball bursting, a critical sword blow on someone in the square, the
player's campfire at night, and a dungeon by torchlight. The views below ground come last: the four inside each
set the first cave's mouth to open on that kind, and after them come a chest at the end of a dead end, a vein being mined and the Journal's
map of a level part explored, then six of what a cave is made of: a cavern's biggest hall from its way in, the
view down from a hall's shelf, partway down a system's steepest passage, a pit's rim and its way out, the way into
the lair, and a door to a built place (where the cave has none, the view is from where you come in). The test page
has no inventory, so the vein's pick is swung by the tour.
`--mobile` uses a 390 by 844 window. `--set` starts the game with settings of your own as well as the
tour's, such as `--set sunShadows=false` to see what shadows cost. `tour.json` in the folder lists the
views, each one's draw calls, triangles and the time it took to draw (`frameMs`, three draws averaged), and
any console errors the page gave. The time is only for comparing two runs on the same machine.

The same command gives the same pictures on the same machine and browser: the page's frames are stepped by
hand at a fixed time step, `Math.random` is seeded, and each picture is drawn on frames that do not move
time. The frame rate of the tour says nothing about a real device.

With `WANDERWORLD_GPU=0` the pictures are the same to the eye, but a frame takes half a second where a graphics
card takes a few milliseconds, and `frameMs` says nothing about the card.

The tour uses the headless shell revision that the repository's Playwright expects. If that one is not
installed it uses the newest one in the browsers folder and says so, and its pictures may differ in small
ways from those of the expected one. It does not install anything.

## The cast tour

```bash
node packages/wanderworld/dev/cast-tour.mjs --out <file.json> [--only <text>] [--port <number>]
```

The cast tour casts every spell in the game on the test page and writes down what happened as data: what was
said and refused, what it cost, HP, conditions and concentration before and after, and which effects were asked
for. It covers near, far, behind and several creatures, companions, people, fights in real time and by turns, the
spells that answer something by themselves, creatures and companions who cast, and, with fights off, every kind of
target and each way of paying. Nothing is drawn, and the dice
are seeded again before each cast, so the same code gives the same file, byte for byte.

Run it before and after a change to casting (`src/casting.js`, and what it calls) that shouldn't change play, and
compare the two files. Compare a run with `--only` to another with the same text: a few of the numbers in the
record depend on what was cast earlier in the run.

`tests/fixtures/wanderworld-casts.json` holds some of this record's numbers for `tests/wanderworld-casting.regression.mjs`.

## The hotbar's layout

```bash
node packages/wanderworld/dev/hotbar-check.mjs [--port <number>]
```

This measures the hotbar on the test page at the sizes of four phones and a tablet, upright and on their side, with
the walking stick at the left and at the right (`--hands left` for one), in every shape and size, while a spell is aimed and with a weapon drawn, and then the chips of what's running with a fight over them, the bar's
menu, the Wait card and the bar's page on the sheet. It fails when the bar is out of view, over the stick, the
buttons or the chat, or has a button that can't be pressed or loses its click when the bar is drawn afresh under the finger. Run it after a change to `src/hotbar.js`,
`src/casthud.js`, or where `src/hud.js` puts things. It is not part of the pull request workflow.

## The interface in every theme

```bash
node packages/wanderworld/dev/ui-check.mjs [--out <folder>] [--themes a,b] [--sizes 1280x720,390x844]
     [--scenes a,b] [--levels none,low,medium,high] [--worlds] [--engine dark|light|custom] [--port <number>] [--plain]
     [--overrides '<json>']
```

This opens every window, panel and card on the test page in each of the eleven themes, at a desktop window, a
phone on its side and two phones upright, and measures two things in each. First, the contrast of every run of
words against what is behind it. It takes the world away for a flat white (and black as well, under what is
see-through), takes a picture, hides the letters and takes another. Where the two differ is a letter, and the
second picture is what is behind it. It fails for words under 4.5 to 1, or 7 to 1 in High contrast. Second,
anything shown in a colour that is not one of the theme's values, such as a paper panel in Dark glass. It fails too
for a control past the edge of the window and for a button in a font that is none of the theme's. Words on
a control that can't be used now are left out, and so is what is listed at `ACCEPTED` in the file, each with why.

What lies over the world is measured at each level of Transparency; the windows only at the first one named, since
they are solid at all of them. `--worlds` measures it over two pictures of the real world as well as over white and
black: a snowy noon and the darkest night.

`--out` keeps a picture of every scene, a folder a theme, and beside each a picture of the interface alone on
white (`.ui.png`), which is the one to compare before and after a change. `--engine` gives the page Marinara
Engine's own theme for the Marinara theme to follow: `dark` and `light` read the rules from the Engine's
stylesheet in `MARINARA_ENGINE_ROOT`, and `custom` is a made-up user theme with a lime accent. `--overrides` gives the themes a player's own changes, like `{"glass":{"text":"#101010"}}`. `--plain` takes
the pictures without choosing a theme or measuring, for a copy of the game from before themes.
`WANDERWORLD_GPU=1` works as it does for the picture tour. Run it after a change to `src/theme.js`,
`src/themes.js`, `src/seethrough.js` or `src/ui.js`, or to how any window is drawn. All of it takes over an hour
with a graphics card; `--themes`, `--sizes` and `--levels` narrow it. It is not part of the pull request workflow.

`tests/wanderworld-theme.regression.mjs` checks the same themes without a browser: that each fills every token,
that every pair of words and ground it works out passes, what the Marinara theme does with each of the Engine's
variables missing or hostile, and that no file in `src/` has gained a hard-coded colour or font.

`tests/wanderworld-overlays.regression.mjs` works out the contrast of every word on what is see-through, over white
and over black, in every theme at every level, from the values alone.

## The windows

```bash
node packages/wanderworld/dev/window-check.mjs [--out <folder>] [--themes a,b] [--sizes 1280x720,390x844] [--port <number>]
     [--only rules|windows]
```

This uses every window of the game on the test page, in three themes at a desktop window, a phone on its side and two
phones upright: by mouse on the first, by touch on the others. Each window is opened, dragged by its title, sized by
its corner, pinned and let go where it can be, closed by its × and opened again. The check fails for one that is out of
view, doesn't go where it was dragged, isn't remembered, or has no name for a screen reader. Then it opens two and
three together (clear of each other and the player on a desktop, one at a time on a phone), turns the phone with each
open, closes the lists each way, and on the desktop does it all again with the keyboard alone. About ten minutes with
`WANDERWORLD_GPU=1`. Run it after a change to `src/windows.js`, `src/floating.js` or `src/lists.js`, or to how a window
is opened. `--only windows` is that part.

`--only rules` is the other: what a player feels when it breaks. Pinned windows at three desktop sizes and five phones
with the stick at each side (off the stick and the hotbar, in view, there again when the phone is turned and when the
game is loaded again, and a word where there is no room, also with a notice up); a pinned list left where it was scrolled
to; the chat whole again after a fight; what Save keeps on the way to someone else's page still there; edits and half-written notes kept; the keys given back by a
list; a talk ended by its ×; Settings within two taps; a theme customised, copied, pasted and reset; no fades with Reduce motion; a long notice on none of the main menu's buttons. `--part pins|fight|lines|theme|typed|menu|keys|talk|quiet`
runs one of them.

`tests/wanderworld-frame.regression.mjs` checks the same rules without a browser.

### A new window, or a new tab

A window is one call in `hud.js`. Its contents are a plain node; the frame, the title, the ×, moving, remembering,
stacking and Esc come with it (`src/windows.js`, where every option is described at `add`):

```js
const mine = document.createElement("div");
mine.style.cssText = INSIDE;
windows.add("mine", { title: t("hud.window.mine"), body: mine, w: 380, onOpen: drawMine });
const mineButton = button(t("hud.menu.mine"), t("hud.menu.mineTitle"), () => togglePanel(mine));
```

Then add `"hud.window.mine"` (its title) to `locales/en/hud.json`, and the button where it belongs: beside the others
in `controls.append(…)` for the bar, or in `menuItems` for a line of the Menu.

- Don't give the node a place, a border, a background, a title or a close button, and don't append it anywhere.
- `mine.style.display` still says whether it is open, and setting it opens or closes the window.
- The options that are easy to miss:
  - `fit: true`: short on a phone, so it is as high as what's in it.
  - `pin: true` with `small: [w, h]`: worth leaving open in play. Pinned it needs a form of its own, small and without
    boxes to type in: draw it when `windows.pinned("mine")`, again in `onPin`, or hide parts in `WINDOW_SHEET`. Give
    `tall(w)` if its height isn't known until it is drawn. `onOpen` must fill it: after a reload nobody presses its button.
  - `keeps: true`: it holds work that isn't saved. Nothing but the player closes it, and it asks first (`person.js`).
  - `stays: true`: not closed when another opens on a phone, nor by the game (a conversation).
  - `own: true`: it takes the keyboard itself. `place(…)`: it opens somewhere of its own, not among the others.
- Don't stop Esc inside it (`event.stopPropagation()` on every key): that is what closes it.
- A window made outside `hud.js` goes through `hud.addWindow(name, element)`, which is shaped for the conversation
  (560 pixels, along the bottom, taking the keyboard itself). For any other, make the contents there and add them in
  `hud.js`.
- Something the game asks and waits for, or tells at the end of a day, is a card, not a window: see `offerQuest`. A card
  is solid, in the middle, over everything (`Z_OVER`), and has its own buttons. If it can be long, let it scroll.
- A tab in the Journal or the Inventory needs nothing from here: add it to that window's list of tabs.
- A menu under a button is `asList(node, …)` from `src/lists.js`.

Something that stays up in play without being a window (a bar while a spell is placed, a cave's name, a count) has to be
known to what is placed round it, or it ends up on the stick or under the chat. In `hud.js`:

- give it `data-ww-live` and `data-wanderworld-ui`, so that notices and the names of places keep clear of it;
- on a touch screen place it in `stackUp`, after the fight and before the chips, with `put`, which finds the highest
  place that is clear;
- add it to `inWay` in `placeLine` (the chat's line), to `pinsKeepOff` (pinned windows) and to the nodes the
  `ResizeObserver` beside `held` watches.
- While a spell is being placed, the fight's display is faded and tapped through (`setAiming`), so what else is up may lie on
  it (`seenThrough`), and on a phone the chat is its line. Its banner is the case to copy: `castHud.banner`, in `stackUp`,
  `inWay`, `pinsKeepOff` and the observer. A scene for a new one goes in `ui-check` and `phone-check`, and in `frame-check`
  if its words change by themselves; `ui-scenes.mjs` has what they are given.
- When only its words change, don't call `placeUnder`: the observer does when its size changes too (`fightChanged`).

Coming from a branch older than the frame:

- `panels.push(…)`, `panelClose` and `raise("panel")` are gone, and code that uses them stops the interface from starting.
  Use `windows.add`; `raise("mine")` takes the window's own id.
- `PANEL` is for cards only. `floatingFrame` is in `windows.js`, and `createInfoCard` takes a function for its title.
- `Z_OVER` is 60, where it was 20: windows stack from 10. Use the names, not numbers.
- `setInventory` says only whether Quartermaster is in use; the Inventory button is always there.

Last, add the window to the checks: `WINDOWS` in `window-check.mjs`, and a scene in `NEWER` in `ui-scenes.mjs`, which
`ui-check.mjs` and `phone-check.mjs` both open (their own `SCENES` are for what only one of them can).
What stays up in play goes in `PLAYING` in `phone-check.mjs` too, which looks for the stick under it.

Three rules for anything drawn over the world:

1. Add to a button's style with `addStyle(node, css)`, never `node.style.cssText +=`, which drops the theme's font.
2. No `env(safe-area-inset-…)` inside the interface: its layer is already within the safe area (`keepSafe`).
3. Something always on screen in play takes `data-ww-live` (and no ground of its own), so that it follows Transparency.

## What the interface costs each frame

```bash
node packages/wanderworld/dev/frame-check.mjs [--sizes 390x844,844x390,1280x720] [--port <number>] [--where]
```

Lets the game run by itself and counts how often a frame measures the page (each time can force a layout) and lays it
out: standing, walking, with a notice up, and in a fight both ways; and in a fight and walking again with the Map and the
Journal pinned; and with a spell being placed there. It fails above one measurement and one and a half layouts a frame, or above eight and two while somebody's
HP, or who the spell catches, changes five times a second; `--where` names the lines that measured. The game calls much of `hud.js` in every frame, so a method
there that is called each frame returns early when nothing has changed, and never reads a size or a place.

## The interface on a phone

```bash
node packages/wanderworld/dev/phone-check.mjs [--out <folder>] [--sizes 390x844,844x390] [--hands left,right]
     [--targets-only] [--keyboard-only] [--port <number>]
```

This opens what a player opens at five phone sizes, with the stick at the left and at the right, and measures how far
a finger reaches each control: what the browser finds under a point, not how big the control is drawn. It fails under
40 by 40 pixels. It also fails when a window goes past the side of the screen, when a notice, a place's name, the card
of someone who comes at you or what is asked while aiming is cut off or over something it shouldn't cover, when
something is on the wrong side for the stick, when any of the stick is covered in play (a fight with chips up and a
creature holding the player among it), when a phone turned round keeps clear of the wrong side, and when anything is under the camera or a rounded corner. For that last
one the browser is given a phone's insets twice, with the game at the screen's edges and in a page that keeps clear
of them itself, as Marinara Engine does. `--out` keeps a picture of each scene, and `targets.json` with every size.

It also makes the page less high under a box with the focus, as Android's keyboard does in Marinara Engine, for the chat, the
noticeboard, a pasted theme and somebody's card: the box keeps the focus and stays in view, and each window is back where
it was afterwards. `--keyboard-only` is that part. What tells a keyboard from a phone that was turned is in
`src/keyboard.js`: anything that goes by the shape of the screen asks there. iPhones keep the page's height, and only a real
phone shows what a real keyboard does.

`dev/fight-check.mjs` is for a fight's own display: with 4, 8 and 12 fighters, by turns and in real time, it says how high the
display is at 1280x720 and three phone sizes, and fails when it takes more of the screen than `src/fightbar.js` `fightLook`
allows, when whoever's turn it is is out of sight, or when a card or a button of it can't be pressed.

```
node packages/wanderworld/dev/fight-check.mjs [--sizes 1280x720,390x844] [--out <folder>] [--port <number>]
```

What makes a control easy to hit is in `src/touch.js`. A new button gets it by itself; one drawn small says so with
`data-ww-hit`. A new surface over the world says it is one with `data-ww-live` (`src/seethrough.js`).

## Checks that need no browser

`node tests/wanderworld-dev-page.regression.mjs` starts the server on a free port and checks the page, the
bundle, a kit file, an Engine endpoint, a package route and a save. It is not part of the pull request
workflow's list of tests yet.

`node tests/wanderworld-fights.regression.mjs` plays whole turn-based fights through the game's own `main.js` with no
page, using `dev/fights.mjs`: the turns, the creatures, their tactics and the rules are the real ones, and the models,
effects, screen and people's walking are stand-ins. Use it to see what creatures and companions do, or to compare two
copies of the source (`openFights(src)`). Its ground is flat, its player only walks up and swings, and its fights are
the same for the same seed.

`node tests/wanderworld-odds.regression.mjs` stages one attack at a time the same way and makes it thousands of times: how often
the player's blows, shots and spells, a companion's and a creature's land in each situation (`src/odds.js`), against what the
ruleset's own rule comes to, and whether each roll's line says why. It takes about half a minute.

## The land's tests

`tests/wanderworld-land.regression.mjs` and `tests/wanderworld-cover.regression.mjs` go through a sample of the
seeds they have. Set `WANDERWORLD_FULL=1` to go through them all, which takes several minutes, after a change to
the land and before a release.

`tests/wanderworld-same-land.regression.mjs` pins the worlds of a few seeds. If you meant to change the land, run
it with `WANDERWORLD_PRINT=1` and put what it prints in `PINNED`.
