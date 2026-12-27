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

- Three personas and six characters, one folder holding the characters, and one lorebook with two entries.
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

This measures the hotbar on the test page at the sizes of three phones and a tablet, upright and on their side, in
every shape and size, while a spell is aimed and with a weapon drawn, and then the chips of what's running, the bar's
menu, the Wait card and the bar's page on the sheet. It fails when the bar is out of view, over the stick, the
buttons or the chat, or has a button that can't be pressed. Run it after a change to `src/hotbar.js`,
`src/casthud.js`, or where `src/hud.js` puts things. It is not part of the pull request workflow.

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
