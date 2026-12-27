# Wanderworld performance readings

Readings of what each setting costs, so the README can tell players which settings matter most. Add new
readings at the end of each table with the version and date; keep the old ones for comparison.

The last readings are from 0.5.86. They come before the Blender-made monsters, the built-in bodies, the
regions and the creatures' distant versions, so they say nothing about a crowd of monsters: take new ones
before relying on them for that.

## How they're taken

- The Wanderworld harness in Claude's built-in browser (desktop Chromium on the maintainer's PC; the
  display caps the frame rate at 120 fps, so **triangles drawn** is the better measure, and fps only
  shows once it drops below 120).
- Noon, the camera high over the edge of town looking across it (player at (0, 70), zoom 40, pitch 0.5),
  everything else on its defaults: Resolution Auto, Shadows on, detailed trees, props and buildings on.
- Each reading is the HUD's stats line about 2.5 s after changing the setting.

## 0.4.48+ (Phase A work in progress), 2026-11-09

Detailed nature now has its own reach: small plants 70 m, rocks 160 m, detailed trees 180 m; past
that, simple trees stand in out to the draw distance.

### Massive world (960 m), no characters in town

| Draw distance    | Trees and rocks 1×                | 4×      | 10×                  |
| ---------------- | --------------------------------- | ------- | -------------------- |
| Tiny (60 m)      | 120 fps · 140 draws · 1.35 M tris | 2.75 M  | 5.54 M               |
| Near (90 m)      | 120 fps · 246 draws · 2.00 M tris | 5.11 M  | 11.26 M              |
| Medium (140 m)   | 120 fps · 286 draws · 3.62 M tris | 11.54 M | 26.63 M              |
| Far (200 m)      | 120 fps · 288 draws · 5.58 M tris | 19.23 M | **88 fps** · 45.80 M |
| Very far (300 m) | 120 fps · 304 draws · 5.64 M tris | 19.43 M | **87 fps** · 46.29 M |
| Max (450 m)      | 120 fps · 326 draws · 5.75 M tris | 19.84 M | **85 fps** · 47.31 M |

Before the nature reach limits, the same Massive world at Max with 1× drew **119 M triangles at 38 fps**.

### Normal world (320 m), four characters in town ("World 3")

| Draw distance    | Trees and rocks 1×                | 4×      | 10×                  |
| ---------------- | --------------------------------- | ------- | -------------------- |
| Tiny (60 m)      | 120 fps · 192 draws · 1.85 M tris | 3.66 M  | 6.85 M               |
| Near (90 m)      | 120 fps · 315 draws · 2.59 M tris | 6.10 M  | 12.69 M              |
| Medium (140 m)   | 120 fps · 414 draws · 3.95 M tris | 11.40 M | 25.78 M              |
| Far (200 m)      | 120 fps · 418 draws · 4.88 M tris | 15.37 M | **96 fps** · 35.86 M |
| Very far (300 m) | 120 fps · 418 draws · 4.88 M tris | 15.39 M | **96 fps** · 35.89 M |
| Max (450 m)      | 120 fps · 418 draws · 4.88 M tris | 15.39 M | **96 fps** · 35.89 M |

## What they show so far

- **Trees and rocks is the biggest cost by far.** 4× draws about three to four times the triangles of 1×,
  and 10× about seven to nine times; 10× is the only setting that dropped below 120 fps here.
- **Draw distance matters up to Far (200 m) and very little past it**, because detailed nature stops at
  180 m and the simple trees beyond are cheap. In a Normal world, Very far and Max change nothing (the
  whole world is already in view).
- **World size costs almost nothing at the same draw distance**: a Massive world draws about what a
  Normal one does from the same spot. It costs memory and build time (about 0.35 s against 0.2 s), not
  frame rate.
- **Draw calls** rise with draw distance up to Medium (more kinds of nature in view) and with characters
  and buildings in view, not with trees and rocks.

Still to measure: Resolution, Shadows, the detailed trees / props / buildings toggles, a full town of
thirty characters, a phone or a laptop's integrated graphics, and inside the town looking along a street.

## 0.5.84, 2026-11-13: only what the camera sees

Before this, detailed nature was drawn all round the player, behind the camera too, and it is nearly all
of the triangles: a Normal world at Medium draw distance and 1× drew about 4.6 M triangles a frame, 4.3 M
of them detailed trees (a trunk is 2,000 to 7,000 triangles). People, the player and the animals' rigs are
about 0.2 M and the buildings and ground about 0.1 M. The game's own work is under 1 ms a frame, so on a
machine drawing without a graphics card it is the triangle count that decides the frame rate, not the
resolution.

- Detailed nature is drawn only inside the camera's view sideways (plus a margin, and everything within
  30 m), and again when the camera has turned about 10°.
- Someone off screen isn't drawn (a skinned figure can't be culled by its bounds, so the game does it).
- "Detailed trees out to" (30, 70 or 180 m) and a Sparse density (0.5×) lower it further.

Readings with these are in the next table when they're taken.

## 0.5.85, 2026-11-13: readings without a graphics card

The maintainer's PC with Chrome's hardware acceleration off (drawing on the processor), a 4K screen, out
in the hills of a Normal world on 0.5.84:

| Settings                                            | Triangles | Draws | fps |
| --------------------------------------------------- | --------- | ----- | --- |
| Everything on, Max draw distance, trees Far (180 m) | 3.51 M    | 579   | 11  |
| The same, detailed trees Near (30 m)                | 1.67 M    | 488   | 14  |
| Detailed trees off                                  | 1.66 M    | 487   | 18  |
| and detailed props off                              | 1.51 M    | 451   | 18  |
| and detailed buildings off                          | 0.87 M    | 266   | 19  |
| and draw distance Tiny                              | 0.58 M    | 47    | 25  |
| and trees Sparse                                    | 0.41 M    | 47    | 27  |
| and resolution 50% (1080p)                          | 0.41 M    | 47    | 41  |

So on a big screen the pixels cost as much as the triangles: the ground was 19 texture look-ups for every
pixel of it, whatever was there. 0.5.85 looks up only the layers that are at a spot, has a Simple ground,
names the resolutions, and stops drawing the whole world's simple trees when detailed trees are off (170 k
to 340 k of the triangles above).

## 0.5.86, 2026-11-13: readings on 0.5.85, and what followed

The same PC and screen, drawing on the processor, on 0.5.85. Detailed trees Near (30 m), draw distance
Max, everything else on, unless the row says otherwise. Full is 1838 pixels high in that window.

| Settings                                  | Triangles | Draws | fps |
| ----------------------------------------- | --------- | ----- | --- |
| Full resolution, trees 1×                 | 1.33 M    | 210   | 21  |
| 1440p                                     | 1.33 M    | 210   | 26  |
| 1080p                                     | 1.33 M    | 210   | 33  |
| 720p                                      | 1.33 M    | 210   | 41  |
| 540p                                      | 1.33 M    | 210   | 45  |
| Full, draw distance Tiny                  | 1.22 M    | 162   | 23  |
| Full, trees 10×                           | 4.13 M    | 201   | 9   |
| Full, trees 0.5×                          | 1.13 M    | 193   | 30  |
| and Ground detail Simple                  | 1.13 M    | 193   | 32  |
| Full, trees 0.5×, detailed trees Far      | 2.14 M    | 211   | 24  |
| Full, trees 0.5×, props and buildings off | 0.39 M    | 115   | 32  |
| Everything at its lowest, 540p            | 0.28 M    | 42    | 57  |

- At full 4K the pixels set a ceiling of about 30 fps here: going from 1.13 M triangles to 0.39 M gained
  2 fps, while 1080p gained 12.
- Simple ground is worth about 2 fps: after 0.5.85 the ground is no longer what the pixels cost.
- A low resolution is fast but jagged, since nothing smoothed the edges on a high-density screen. 0.5.86
  adds "Smooth edges" for that. Its cost on the processor has not been measured.

The densities were renamed in 0.5.86: 0.5× above is Normal now, 1× is 2×, 10× is 20×, and Sparse is 0.25×.

## Baseline at 0.7.66, 2026-12-20

Counts per view from the picture tour, taken before the Display quality presets and the Measure button
were added. The views above ground draw less since the cover map: see "Meadows and groves" below.
Defaults throughout, which is what the Medium preset sets, so the numbers are for Medium. The world is `tour-seed-1` (a town with a grid layout, walls, a river and two mountains), and the tour sets
every animal count to 0, so a world with animals draws somewhat more. The canvas was 1280 by 720.

| View                  | Draw calls | Triangles |
| --------------------- | ---------- | --------- |
| Town square, noon     | 292        | 1,908,898 |
| Street, dusk          | 239        | 1,870,001 |
| Town from outside     | 348        | 1,639,902 |
| Open country, noon    | 191        | 1,546,591 |
| River                 | 190        | 1,549,016 |
| Mountain side         | 182        | 1,333,076 |
| Town square, night    | 290        | 1,879,287 |
| Rain                  | 291        | 1,879,287 |
| Snow                  | 271        | 1,875,970 |
| Spell in the air      | 315        | 1,883,487 |
| Journal map           | 290        | 1,879,287 |
| Cave mouth            | 104        | 600,514   |
| Inside a cave         | 28         | 116,576   |

- Above ground the game drew 182 to 348 calls and 1.3 to 1.9 M triangles. The target is under 150 calls
  and 200 k triangles (CONCEPT.md, Performance budget), so both are over it by a wide margin on desktop.
  Only the cave views are near it.
- Rain and snow add no draw calls to speak of (291 and 271 against 290 at the same spot). The Journal map
  count is the 3D scene behind the map window, the same as the town at night.

Machine: Windows 11, AMD Ryzen 7 9700X, 94 GB of memory. Browser: Playwright's headless Chromium (the
`chromium-headless-shell` build the tour uses, revision 1248). Headless Chromium draws WebGL in software
(SwiftShader), so its frame rate says nothing about a real device. Only the draw call and triangle counts
here mean anything, because they come from the scene and not from the machine.

To take the same measurement again:

- Run the picture tour, `node packages/wanderworld/dev/tour.mjs --out <folder>`, and read `counts` in
  `<folder>/tour.json` (docs/development/TESTING.md).
- Or open the test page, press **Test bar** at the top and read its counter (frames, draw calls, thousands of
  triangles and the picture's height). Use **Free camera** and **Jump to** in the test bar to stand in the same place.
- On a real device, Settings → Debug → **Measure** samples about ten seconds of play and gives a short
  text to copy: frames a second (average and slowest 1%), average draw calls and triangles, canvas size,
  the graphics card's name, the quality preset and each setting in it. That is the way to get phone
  numbers. The test page's counter and Measure give a frame rate only on a real graphics card.

## Shadows, 2026-12-20

The release after 0.9.0 adds shadows from the sun and the moon (**Settings → Display → Graphics → Shadows
from the sun and moon**). One shadow map is drawn each frame before the picture, round the player and a little
ahead of where the camera looks. Its size goes with the draw distance, so it follows the Quality preset:

| Preset | Shadows | Map                 | Reach                 |
| ------ | ------- | ------------------- | --------------------- |
| Low    | off     | none                | none                  |
| Medium | on      | 1024 by 1024 texels | 56 m across (5.5 cm a texel) |
| High   | on      | 2048 by 2048 texels | 80 m across (3.9 cm a texel) |

Turned on by hand under Low's draw distance, it uses Medium's map. (For the same views since the cover map,
with shadows off and on, see "Meadows and groves" below.) The counts below are from the picture tour
(`tour.json`) at 1280 by 720 and at the phone size (390 by 844), Medium, shadows off (`--set sunShadows=false`)
and on. Shadows off draws exactly what the game drew before this release in every
view above ground. The draw time is how long one picture took the software renderer (SwiftShader), the mean
of three: it only compares the two runs on this machine and says nothing of a real device.

| View                   | 1280 × 720 off       | 1280 × 720 on        | ×    | Phone off            | Phone on             | ×    |
| ---------------------- | -------------------- | -------------------- | ---- | -------------------- | -------------------- | ---- |
| Town square, noon      | 294, 1.91 M, 513 ms  | 436, 2.88 M, 634 ms  | 1.48 | 247, 1.57 M, 228 ms  | 389, 2.54 M, 306 ms  | 1.57 |
| Street, dusk           | 242, 1.87 M, 543 ms  | 242, 1.87 M, 556 ms  | 1.00 | 202, 1.64 M, 197 ms  | 202, 1.64 M, 204 ms  | 1.00 |
| Town from outside      | 350, 1.64 M, 456 ms  | 439, 2.53 M, 604 ms  | 1.25 | 327, 1.34 M, 166 ms  | 409, 2.12 M, 216 ms  | 1.25 |
| Open country, noon     | 193, 1.55 M, 419 ms  | 306, 2.51 M, 506 ms  | 1.59 | 112, 0.69 M, 176 ms  | 222, 1.62 M, 211 ms  | 1.98 |
| River                  | 192, 1.55 M, 337 ms  | 310, 2.54 M, 409 ms  | 1.61 | 168, 1.13 M, 176 ms  | 283, 2.07 M, 204 ms  | 1.68 |
| Mountain side          | 184, 1.33 M, 280 ms  | 310, 2.33 M, 346 ms  | 1.68 | 153, 1.05 M, 136 ms  | 274, 1.99 M, 170 ms  | 1.79 |
| Town square, night     | 293, 1.88 M, 510 ms  | 435, 2.85 M, 695 ms  | 1.48 | 250, 1.57 M, 229 ms  | 392, 2.54 M, 301 ms  | 1.57 |
| Rain                   | 293, 1.88 M, 513 ms  | 293, 1.88 M, 573 ms  | 1.00 | 250, 1.57 M, 225 ms  | 250, 1.57 M, 237 ms  | 1.00 |
| Snow                   | 273, 1.88 M, 701 ms  | 273, 1.88 M, 763 ms  | 1.00 | 230, 1.59 M, 291 ms  | 230, 1.59 M, 295 ms  | 1.00 |
| Spell in the air       | 317, 1.88 M, 522 ms  | 459, 2.85 M, 712 ms  | 1.45 | 274, 1.58 M, 242 ms  | 416, 2.55 M, 287 ms  | 1.52 |
| Journal map            | 292, 1.88 M, 613 ms  | 434, 2.85 M, 721 ms  | 1.49 | 249, 1.57 M, 233 ms  | 391, 2.54 M, 296 ms  | 1.57 |
| Open country, low sun  | 137, 1.16 M, 306 ms  | 227, 1.88 M, 595 ms  | 1.66 | 111, 0.89 M, 138 ms  | 185, 1.46 M, 204 ms  | 1.67 |
| Town, night sky        | 247, 2.09 M, 195 ms  | 386, 3.11 M, 291 ms  | 1.56 | 221, 1.60 M, 90 ms   | 360, 2.58 M, 161 ms  | 1.63 |
| Long shadows, 07:30    | 241, 1.88 M, 562 ms  | 381, 2.99 M, 1005 ms | 1.58 | 199, 1.63 M, 186 ms  | 333, 2.70 M, 394 ms  | 1.67 |
| Square from above      | 305, 1.96 M, 512 ms  | 440, 2.92 M, 667 ms  | 1.44 | 264, 1.53 M, 212 ms  | 399, 2.48 M, 294 ms  | 1.51 |
| Moonlit road           | 117, 0.62 M, 317 ms  | 218, 1.51 M, 415 ms  | 1.86 | 95, 0.38 M, 116 ms   | 189, 1.20 M, 164 ms  | 1.99 |
| Inside a house         | 56, 0.08 M, 12 ms    | 56, 0.08 M, 12 ms    | 1.00 | 28, 0.08 M, 8 ms     | 28, 0.08 M, 10 ms    | 1.00 |
| Cave mouth             | 106, 0.60 M, 328 ms  | 162, 0.96 M, 496 ms  | 1.53 | 87, 0.37 M, 123 ms   | 136, 0.64 M, 208 ms  | 1.56 |

Each cell is draw calls, triangles and draw time. Inside a cave, a cave system and a cavern there is no sun,
so nothing changes there. The three low-sun rows (Town from outside, Open country at low sun, Long shadows) were
measured again after the casting margin grew with a low sun (below); that run shared the machine with other
work, so its draw times are high and only its calls and triangles compare.

- **What it costs:** where shadows show, about 1.5 times the draw calls, a million more triangles and a fifth
  to a third more drawing time in software. No view reaches twice its calls. The phone's open country and
  moonlit road come closest (1.98 and 1.99), because its narrow picture draws few trees while the shadow map
  draws all those round the player.
- **Not drawn when there's nothing to see:** in rain, snow and heavy weather, under a new moon and while the
  sun is on the horizon the map is left as it was and not drawn again (Street at dusk, Rain and Snow above),
  so those views cost what they did before.
- **What casts:** buildings, walls, doors, props, awnings, lamp posts, trees, rocks, stumps, people and
  creatures. The ground, streets, paving and water take shadows and cast none; small plants, grass, the sky,
  clouds, weather, smoke, glows, spells and name tags have nothing to do with them. Trees take none either,
  since a shadow on their leaf cards shows as speckles. Leaves cast leaf-shaped shadows through their
  cut-outs at no extra cost: three's depth pass keeps a cut-out's shape.
- **Only what's near:** trees and rocks are drawn into the map only within about 62 m of its middle (they go
  first in each model's instances, so the map draws the first ones only); the rest, out to the detailed trees'
  180 m, are left out. A building, door or prop model whose copies are all more than about 55 m from the map's
  middle is skipped. That took the low-sun view from 2.07 times its calls to 1.34. With the sun low those
  margins grow, from 15 m past the map's reach to 30 m (light.js castMargin), so that long shadows from just
  outside it don't appear all at once when the map moves on: the low-sun views went from 1.34 to 1.66 times
  their calls, and the others did not change.
- **Instanced and merged scenery** already draws in few calls: each kit model is one call however many copies
  there are, and the simple town is one mesh each for buildings, props and the rest.
- **The map's camera** reaches from the tallest thing that can cast into the map (about 80 m back along the
  light with Medium's map) to its far corners (about 50 m past the player), 129 m in all, so its depth bias is
  about 2 cm and a figure's shadow meets its feet even under a low sun. Shadows fade out toward the far end, so
  the map's end never shows as a line.
- **The map holds still** between steps of a fifth of a degree as the sun or moon moves (about every two
  thirds of a second of the game's day), so shadow edges don't shimmer from frame to frame. Switching shadows
  off lets the map go.
- Inside a house or below ground there is no sun and no shadow pass.

## Meadows and groves, 2026-12-24

The release after 0.11.0 lays trees, rocks and plants by a cover map (open meadow, groves, woods with clearings,
heath, the wet margin by the water and fields round the settlement) in place of one even forest, and adds tufts of
grass, flowers, heather and reeds near the camera (**Settings → Display → Graphics → Grass and flowers**, on in
Medium and High, off in Low). The tour's world is `tour-seed-1` as before, now made with How wooded "Woods and
meadows" and Open ground "Meadow and heath", the middle choices; the seed itself picks other mixes. Each cell is
draw calls and triangles before → after, Medium, at 1280 by 720 and the phone size (390 by 844), with shadows from
the sun and moon off and on. The five views marked new are this release's, so they have only an after.

| View | 1280 × 720, shadows off | 1280 × 720, shadows on | Phone, shadows off | Phone, shadows on |
| ---- | ----------------------- | ---------------------- | ------------------ | ----------------- |
| Town square, noon | 294, 1.91 M → 270, 1.48 M | 436, 2.88 M → 403, 2.44 M | 247, 1.57 M → 223, 1.30 M | 389, 2.54 M → 356, 2.25 M |
| Street, dusk | 242, 1.87 M → 224, 1.41 M | 242, 1.87 M → 224, 1.41 M | 202, 1.64 M → 188, 1.27 M | 202, 1.64 M → 188, 1.27 M |
| Town from outside | 350, 1.64 M → 349, 1.44 M | 439, 2.53 M → 426, 2.20 M | 327, 1.34 M → 311, 1.24 M | 409, 2.12 M → 374, 1.95 M |
| Open country, noon | 193, 1.55 M → 181, 1.19 M | 306, 2.51 M → 282, 2.04 M | 112, 0.69 M → 87, 0.34 M | 222, 1.62 M → 186, 1.18 M |
| River | 192, 1.55 M → 177, 1.22 M | 310, 2.54 M → 270, 2.06 M | 168, 1.13 M → 144, 0.95 M | 283, 2.07 M → 233, 1.76 M |
| Mountain side | 184, 1.33 M → 175, 1.16 M | 310, 2.33 M → 283, 2.02 M | 153, 1.05 M → 140, 0.94 M | 274, 1.99 M → 242, 1.76 M |
| Town square, night | 293, 1.88 M → 271, 1.48 M | 435, 2.85 M → 404, 2.43 M | 250, 1.57 M → 228, 1.29 M | 392, 2.54 M → 361, 2.24 M |
| Rain | 293, 1.88 M → 271, 1.48 M | 293, 1.88 M → 271, 1.48 M | 250, 1.57 M → 228, 1.29 M | 250, 1.57 M → 228, 1.29 M |
| Snow | 273, 1.88 M → 257, 1.48 M | 273, 1.88 M → 257, 1.48 M | 230, 1.59 M → 214, 1.31 M | 230, 1.59 M → 214, 1.31 M |
| Spell in the air | 317, 1.88 M → 295, 1.48 M | 459, 2.85 M → 428, 2.44 M | 274, 1.58 M → 252, 1.30 M | 416, 2.55 M → 385, 2.25 M |
| Journal map | 292, 1.88 M → 270, 1.48 M | 434, 2.85 M → 403, 2.43 M | 249, 1.57 M → 227, 1.29 M | 391, 2.54 M → 360, 2.24 M |
| Open country, low sun | 137, 1.16 M → 123, 0.89 M | 227, 1.88 M → 180, 1.38 M | 111, 0.89 M → 95, 0.81 M | 185, 1.46 M → 146, 1.28 M |
| Town, night sky | 247, 2.09 M → 222, 1.59 M | 386, 3.11 M → 358, 2.59 M | 221, 1.60 M → 189, 1.23 M | 360, 2.58 M → 325, 2.19 M |
| Long shadows, 07:30 | 241, 1.88 M → 223, 1.41 M | 381, 2.99 M → 355, 2.43 M | 199, 1.63 M → 185, 1.25 M | 333, 2.70 M → 309, 2.25 M |
| Square from above | 305, 1.96 M → 281, 1.47 M | 440, 2.92 M → 414, 2.42 M | 264, 1.53 M → 239, 1.31 M | 399, 2.48 M → 372, 2.26 M |
| Moonlit road | 117, 0.62 M → 113, 0.55 M | 218, 1.51 M → 198, 1.32 M | 95, 0.38 M → 98, 0.37 M | 189, 1.20 M → 181, 1.10 M |
| Meadow and a wood's edge (new) | 100, 0.55 M | 183, 1.22 M | 87, 0.47 M | 167, 1.11 M |
| Grove on a rise (new) | 207, 1.28 M | 252, 1.52 M | 114, 0.80 M | 157, 1.04 M |
| River, reeds and birches (new) | 134, 0.95 M | 164, 1.12 M | 80, 0.36 M | 110, 0.53 M |
| Heath on high ground (new) | 190, 1.27 M | 279, 2.10 M | 139, 1.10 M | 228, 1.90 M |
| Ground cover close up (new) | 79, 0.28 M | 95, 0.37 M | 49, 0.21 M | 62, 0.30 M |
| Inside a house | 56, 0.08 M → 56, 0.08 M | 56, 0.08 M → 56, 0.08 M | 28, 0.08 M → 28, 0.08 M | 28, 0.08 M → 28, 0.08 M |
| Cave mouth | 106, 0.60 M → 91, 0.35 M | 162, 0.96 M → 112, 0.46 M | 87, 0.37 M → 59, 0.24 M | 136, 0.64 M → 76, 0.34 M |

Below ground (inside a cave, a cave system's branch, a cavern's hall, the chest, the vein and the level's map)
every count is the same before and after.

- **Fewer and better-placed trees cost less:** over the 16 views above ground that both runs have, draw calls went
  down 7 to 9% and triangles 14 to 21% (1280 × 720 with shadows: 5,589 → 5,156 calls, 39.4 M → 32.6 M triangles;
  the phone with shadows: 4,924 → 4,460 calls, 33.2 M → 28.6 M), tufts included. In town the saving is the
  forest no longer standing round it; out in the country it's the open land between the woods.
- **What a world's How wooded costs:** at Display's 2×, a Normal world has about 330 trees on "Open country",
  390 on "A few woods", 540 on "Woods and meadows", 720 on "Well wooded" and 915 on "Deep forest" (the mean
  over 12 seeds, tests/wanderworld-cover.regression.mjs), against about 900 in the even forest before. A deep
  forest is the one choice that draws as many trees as the old forest did, gathered into its woods.
- **Tufts on their own** (the same 1280 × 720 run with `--set groundCover=false`): 2 to 3 draw calls and 26 k to
  51 k triangles in each view out in the country, none in town (they don't grow in its streets) and none indoors
  or below ground. They're one instanced mesh for each sort of tuft, never more than 6,000 tufts, laid again
  only when the player has moved 2 m; they cast no shadow, so the shadow map doesn't draw them.
- **Low:** Grass and flowers are off, and nothing is made for them, so they cost nothing there. The tour with
  every Low setting but the resolution (`--set` with the preset's other values; the resolution changes only the
  picture's size): over the 16 views above ground, 633 → 629 draw calls and 2.4 M → 2.1 M
  triangles before and after. The same Low run with Grass and flowers switched on by hand draws 2 to 3 calls and
  15 k to 25 k triangles more in each view out in the country, and nothing more in town or below ground.

## The land work, 2026-12-24

Taken with a headless Chromium drawing on the maintainer's graphics card (1280 × 720, Direct3D 11), so the
milliseconds are that card's, not a phone's. One world of each size (rugged hills, two ranges, a river, a few
lakes). "Before" is the land as it was at the end of the water work.

| World, preset | Draws and triangles: square | Out in the country | By the river | Memory (JS heap) | Scene's shapes |
| --- | --- | --- | --- | --- | --- |
| Small, Low | 31, 0.24 M → 32, 0.27 M | 15, 0.04 M → 15, 0.06 M | 28, 0.24 M → 29, 0.27 M | 103 → 77 MB | 46 → 24 MB |
| Normal, Low | 33, 0.29 M → 32, 0.31 M | 24, 0.22 M → 25, 0.24 M | 30, 0.29 M → 31, 0.31 M | 148 → 167 MB | 74 → 28 MB |
| Normal, Medium | 428, 5.12 M → 442, 3.74 M | 232, 2.97 M → 173, 1.65 M | 299, 4.56 M → 327, 1.79 M | 304 → 254 MB | 105 → 57 MB |
| Normal, High | 459, 7.10 M → 470, 6.50 M | 267, 4.63 M → 210, 3.41 M | 345, 6.73 M → 359, 4.04 M | 364 → 254 MB | 105 → 57 MB |
| Massive, Low | 35, 0.56 M → 36, 0.55 M | 27, 0.50 M → 30, 0.49 M | 28, 0.50 M → 32, 0.49 M | 386 → 188 MB | 229 → 55 MB |
| Massive, High | 472, 8.62 M → 493, 7.95 M | 330, 9.47 M → 301, 6.94 M | 308, 7.57 M → 253, 6.42 M | 703 → 364 MB | 281 → 88 MB |

Running 105 m across country, a frame's work and drawing (median, slowest 5%, the slowest, how many of 420 took
over 50 ms). The slowest is the first, where the test sets the player down somewhere new:

| World, preset | Before | After |
| --- | --- | --- |
| Normal, Low | 4.4, 8.3, 86 ms, 1 | 1.6, 3.2, 24 ms, 0 |
| Normal, Medium | 8.1, 14.2, 271 ms, 4 | 8.7, 14.2, 121 ms, 1 |
| Normal, High | 8.8, 18.6, 221 ms, 5 | 9.1, 14.3, 113 ms, 1 |
| Massive, Low | 4.3, 8.2, 139 ms, 2 | 2.8, 5.0, 44 ms, 0 |
| Massive, High | 11.2, 44.3, 366 ms, 12 | 10.5, 35.1, 140 ms, 2 |

- **Buildings:** a house from the kit is a hundred and more pieces. Only those the camera may see within half of
  "Detailed trees out to" are drawn that way (90 m on Medium); further off each is four walls and a roof.
- **Trees and rocks:** a world is laid out with as many as Display asks for (at least 2×), not the most there can
  be. Asking for more than it was laid out with lays it out again once Settings is closed (indoors, in a cave or in a
  fight, once you're out of it).
- **The ground:** each chunk shares its points and holds them in small numbers (a tenth of the memory), and is
  built a few rows a frame while you walk.
- **The loading screen** stays up until the shaders are ready and the first frames run evenly.
- **Low has a horizon now:** the far country in its plain form, one draw of 33 k triangles at Small, 47 k at
  Normal and 112 k at Massive. Running across country again with it (2026-12-25, the same card, 420 frames,
  run twice): Normal took 0.9 to 1.8 ms a frame (median), 2.0 to 3.6 ms for the slowest 5% and 16 ms at worst;
  Massive 1.2 to 1.8, 2.5 to 4.1 and 21 ms. That leaves out the first frame, where the test sets the player down
  somewhere new (213 to 284 ms).
- **Making a world:** finding the hollows nobody gets out of (`hollowsOf`) makes it slower, more so the more steep
  ground there is. Processor seconds for ten worlds of each size, average and slowest, without the search and with it
  (three runs at once on a busy machine, so only the two columns compare):

  | World | Without | With |
  | --- | --- | --- |
  | Small | 1.0, 1.6 | 1.2, 1.8 |
  | Normal | 1.7, 2.2 | 2.4, 3.9 |
  | Large | 5.0, 24.2 | 4.2, 6.8 |
  | Huge | 4.5, 6.8 | 7.0, 15.1 |
  | Massive | 10.0, 26.5 | 13.1, 30.0 |

  (Without it, a place cut off had all the land made again, up to four times: that's Large's 24. Now it gets a path.)
  What's left is mostly the first look over the steep ground, step by step from every metre of it. While it's being
  made a Massive world takes 170 to 350 MB more at its peak than without; none of it is kept.

## Effects, 2026-12-24

The Effects release draws spells, blows, fires and what's in the air with one pool of particles (`src/fx.js`): at most
three draw calls, one for light added to the picture, one for smoke and dust laid over it (sorted far to near) and
one for numbers over everything, each only while it has something in it. A few lights are kept in each scene for
flashes to borrow (none at Low), so a flash never changes a scene's number of lights. The player's campfire keeps
its one light, as before.

A fire's flames are drawn out to its reach (70 m for a campsite) and fade into its plain flame over the last fifth of
that, so crossing the reach shows no step. Past it the fire is a point of light. At night the fog ends near 140 m and
the camera's far plane is 160 m, so at the default draw distance a fire is a point of light to about 120 m.

The most particles alive at once, by **Settings → Display → Effects → Amount** (fx.js `CAPS`):

| Amount | Light | Smoke and dust | Numbers | Flash lights | What's drawn |
| ------ | ----- | -------------- | ------- | ------------ | ------------ |
| Off    | 0     | 0              | 0       | 0            | nothing |
| Low    | 220   | 60             | 40      | 0            | a fight's effects, fewer of each (0.45×); no fires' flames, no life in the air |
| Normal | 900   | 260            | 80      | 2            | everything |
| High   | 1800  | 520            | 120     | 3            | everything, 1.35× as many |

Light particles are small and cheap to fill; smoke and dust are the big quads that cost a phone the most, so they
are kept to about a quarter of the light. The worst case below fills about 95% of Normal's smoke cap and 85% of
its light cap.

### The picture tour, before and after

Each cell is draw calls, triangles and the draw time in software (SwiftShader). Before is `a61399079` (0.12.0), after is
this release, both with each preset's settings (`--set` with the preset's values). Four tours ran at once on the same
machine, so the times compare only roughly: the calls and triangles are what to read. The five new views (spell
mid-flight, spell impact, melee hit, campfire at night, torch-lit dungeon) have no before.

- Where nothing is happening, the calls are the same as before at every preset, give or take one: at Normal and High,
  inside a house or a cave the motes in the air and a cave's drips are one call.
- **Low adds no draw call** in any view with nothing happening, and the spell view drops from 74 to 50 calls (68 to 44 on
  the phone): the old spell effects were a mesh each, the pool is one call.
- The "town, night sky" view drew its moonlight shadows before and doesn't now (386 to 248 calls at Medium). That view's
  shadow map depends on what the views before it did (the map is drawn again only when the light has moved), and the
  new views come before it. Taken on its own (`--only town-night-sky`, Medium), it draws 386 calls and 3.11 M triangles
  before and after.

#### 1280 × 720, Low

| View | Before | After |
| --- | --- | --- |
| town-square-noon | 49, 0.15 M, 207 ms | 49, 0.15 M, 212 ms |
| street-dusk | 34, 0.16 M, 197 ms | 34, 0.16 M, 185 ms |
| town-from-outside-dawn | 31, 0.15 M, 158 ms | 31, 0.15 M, 99 ms |
| open-country-noon | 32, 0.16 M, 191 ms | 32, 0.16 M, 245 ms |
| river | 29, 0.15 M, 160 ms | 29, 0.15 M, 139 ms |
| mountain-side | 24, 0.14 M, 97 ms | 24, 0.14 M, 100 ms |
| town-square-night | 50, 0.15 M, 186 ms | 50, 0.15 M, 189 ms |
| rain | 50, 0.15 M, 198 ms | 50, 0.15 M, 206 ms |
| snow | 51, 0.21 M, 359 ms | 51, 0.21 M, 346 ms |
| spell-in-the-air | 74, 0.16 M, 176 ms | 50, 0.15 M, 258 ms |
| spell-mid-flight | – | 51, 0.17 M, 196 ms |
| spell-impact | – | 52, 0.17 M, 198 ms |
| melee-hit | – | 55, 0.16 M, 212 ms |
| journal-map | 49, 0.15 M, 187 ms | 49, 0.16 M, 253 ms |
| open-country-dusk-sun | 16, 0.07 M, 144 ms | 16, 0.07 M, 122 ms |
| town-night-sky | 37, 0.16 M, 28 ms | 37, 0.16 M, 30 ms |
| town-long-shadows | 33, 0.16 M, 227 ms | 33, 0.16 M, 231 ms |
| square-noon-shadows | 49, 0.15 M, 200 ms | 49, 0.15 M, 294 ms |
| moonlit-road | 25, 0.15 M, 146 ms | 25, 0.15 M, 144 ms |
| campfire-at-night | – | 44, 0.10 M, 205 ms |
| inside-a-house | 6, 0.01 M, 5 ms | 6, 0.01 M, 6 ms |
| cave-mouth | 18, 0.08 M, 180 ms | 18, 0.08 M, 183 ms |
| inside-a-cave | 15, 0.03 M, 35 ms | 15, 0.03 M, 35 ms |
| cave-system-branch | 24, 0.12 M, 48 ms | 24, 0.12 M, 46 ms |
| cavern-hall | 28, 0.12 M, 32 ms | 28, 0.12 M, 32 ms |
| torch-lit-dungeon | – | 38, 0.28 M, 132 ms |
| chest-in-a-dead-end | 34, 0.19 M, 51 ms | 34, 0.19 M, 97 ms |
| mining-a-vein | 19, 0.10 M, 27 ms | 19, 0.10 M, 36 ms |
| journal-level-map | 28, 0.18 M, 40 ms | 28, 0.18 M, 34 ms |

#### 1280 × 720, Medium

| View | Before | After |
| --- | --- | --- |
| town-square-noon | 436, 2.88 M, 1265 ms | 434, 2.88 M, 733 ms |
| street-dusk | 242, 1.87 M, 1055 ms | 242, 1.87 M, 833 ms |
| town-from-outside-dawn | 439, 2.53 M, 904 ms | 436, 2.53 M, 592 ms |
| open-country-noon | 306, 2.51 M, 639 ms | 307, 2.51 M, 592 ms |
| river | 310, 2.54 M, 437 ms | 311, 2.54 M, 494 ms |
| mountain-side | 310, 2.33 M, 411 ms | 310, 2.33 M, 433 ms |
| town-square-night | 435, 2.85 M, 738 ms | 434, 2.85 M, 831 ms |
| rain | 293, 1.88 M, 723 ms | 291, 1.88 M, 947 ms |
| snow | 273, 1.88 M, 838 ms | 271, 1.88 M, 1191 ms |
| spell-in-the-air | 459, 2.85 M, 771 ms | 434, 2.85 M, 822 ms |
| spell-mid-flight | – | 482, 2.74 M, 767 ms |
| spell-impact | – | 482, 2.74 M, 759 ms |
| melee-hit | – | 423, 2.78 M, 1052 ms |
| journal-map | 434, 2.85 M, 699 ms | 432, 2.87 M, 1178 ms |
| open-country-dusk-sun | 227, 1.88 M, 443 ms | 228, 1.88 M, 458 ms |
| town-night-sky | 386, 3.11 M, 318 ms | 248, 2.09 M, 283 ms |
| town-long-shadows | 381, 2.99 M, 744 ms | 381, 2.99 M, 914 ms |
| square-noon-shadows | 440, 2.92 M, 788 ms | 438, 2.92 M, 739 ms |
| moonlit-road | 218, 1.51 M, 591 ms | 219, 1.51 M, 441 ms |
| campfire-at-night | – | 254, 1.76 M, 608 ms |
| inside-a-house | 56, 0.08 M, 72 ms | 57, 0.08 M, 18 ms |
| cave-mouth | 162, 0.96 M, 490 ms | 162, 0.96 M, 526 ms |
| inside-a-cave | 53, 0.11 M, 92 ms | 54, 0.11 M, 48 ms |
| cave-system-branch | 62, 0.23 M, 51 ms | 63, 0.23 M, 129 ms |
| cavern-hall | 56, 0.29 M, 57 ms | 57, 0.29 M, 60 ms |
| torch-lit-dungeon | – | 48, 0.34 M, 252 ms |
| chest-in-a-dead-end | 84, 0.29 M, 62 ms | 85, 0.29 M, 70 ms |
| mining-a-vein | 35, 0.20 M, 54 ms | 36, 0.20 M, 40 ms |
| journal-level-map | 55, 0.30 M, 59 ms | 56, 0.30 M, 86 ms |

#### 1280 × 720, High

| View | Before | After |
| --- | --- | --- |
| town-square-noon | 484, 4.67 M, 1558 ms | 482, 4.67 M, 1017 ms |
| street-dusk | 265, 3.30 M, 1421 ms | 265, 3.30 M, 1042 ms |
| town-from-outside-dawn | 514, 4.90 M, 1092 ms | 511, 4.90 M, 1508 ms |
| open-country-noon | 361, 4.29 M, 1059 ms | 362, 4.29 M, 1294 ms |
| river | 349, 3.84 M, 648 ms | 350, 3.84 M, 709 ms |
| mountain-side | 358, 3.28 M, 628 ms | 358, 3.28 M, 591 ms |
| town-square-night | 484, 4.60 M, 1144 ms | 483, 4.60 M, 979 ms |
| rain | 311, 3.38 M, 765 ms | 309, 3.38 M, 1051 ms |
| snow | 287, 3.36 M, 1039 ms | 285, 3.36 M, 1157 ms |
| spell-in-the-air | 508, 4.60 M, 889 ms | 483, 4.60 M, 909 ms |
| spell-mid-flight | – | 542, 4.99 M, 1250 ms |
| spell-impact | – | 542, 4.99 M, 1139 ms |
| melee-hit | – | 468, 4.42 M, 1379 ms |
| journal-map | 483, 4.60 M, 1064 ms | 481, 4.63 M, 1060 ms |
| open-country-dusk-sun | 297, 3.02 M, 816 ms | 298, 3.02 M, 876 ms |
| town-night-sky | 427, 4.94 M, 520 ms | 258, 3.65 M, 370 ms |
| town-long-shadows | 432, 4.79 M, 1469 ms | 432, 4.79 M, 1045 ms |
| square-noon-shadows | 489, 4.82 M, 1130 ms | 487, 4.82 M, 1123 ms |
| moonlit-road | 258, 2.41 M, 764 ms | 259, 2.41 M, 734 ms |
| campfire-at-night | – | 301, 3.18 M, 1142 ms |
| inside-a-house | 56, 0.08 M, 15 ms | 57, 0.08 M, 17 ms |
| cave-mouth | 188, 1.79 M, 729 ms | 188, 1.79 M, 740 ms |
| inside-a-cave | 53, 0.11 M, 37 ms | 55, 0.11 M, 51 ms |
| cave-system-branch | 62, 0.24 M, 58 ms | 64, 0.24 M, 68 ms |
| cavern-hall | 56, 0.29 M, 45 ms | 58, 0.29 M, 60 ms |
| torch-lit-dungeon | – | 49, 0.34 M, 207 ms |
| chest-in-a-dead-end | 84, 0.33 M, 64 ms | 86, 0.33 M, 86 ms |
| mining-a-vein | 35, 0.22 M, 36 ms | 37, 0.22 M, 43 ms |
| journal-level-map | 55, 0.30 M, 50 ms | 57, 0.30 M, 54 ms |

#### Phone (390 × 844), Low

| View | Before | After |
| --- | --- | --- |
| town-square-noon | 43, 0.15 M, 84 ms | 43, 0.15 M, 104 ms |
| street-dusk | 27, 0.15 M, 71 ms | 27, 0.15 M, 60 ms |
| town-from-outside-dawn | 26, 0.15 M, 40 ms | 26, 0.15 M, 33 ms |
| open-country-noon | 22, 0.10 M, 81 ms | 22, 0.10 M, 87 ms |
| river | 24, 0.15 M, 56 ms | 24, 0.15 M, 55 ms |
| mountain-side | 20, 0.14 M, 35 ms | 20, 0.14 M, 57 ms |
| town-square-night | 44, 0.15 M, 67 ms | 44, 0.15 M, 57 ms |
| rain | 44, 0.15 M, 89 ms | 44, 0.15 M, 67 ms |
| snow | 45, 0.21 M, 98 ms | 45, 0.21 M, 187 ms |
| spell-in-the-air | 68, 0.15 M, 124 ms | 44, 0.15 M, 67 ms |
| spell-mid-flight | – | 27, 0.15 M, 62 ms |
| spell-impact | – | 28, 0.15 M, 56 ms |
| melee-hit | – | 43, 0.15 M, 72 ms |
| journal-map | 43, 0.15 M, 67 ms | 43, 0.15 M, 66 ms |
| open-country-dusk-sun | 13, 0.06 M, 47 ms | 13, 0.06 M, 40 ms |
| town-night-sky | 29, 0.15 M, 26 ms | 29, 0.15 M, 16 ms |
| town-long-shadows | 26, 0.15 M, 67 ms | 26, 0.15 M, 121 ms |
| square-noon-shadows | 43, 0.15 M, 105 ms | 43, 0.15 M, 80 ms |
| moonlit-road | 18, 0.14 M, 59 ms | 18, 0.14 M, 69 ms |
| campfire-at-night | – | 38, 0.14 M, 85 ms |
| inside-a-house | 6, 0.01 M, 3 ms | 6, 0.01 M, 3 ms |
| cave-mouth | 16, 0.08 M, 76 ms | 16, 0.08 M, 79 ms |
| inside-a-cave | 14, 0.03 M, 29 ms | 14, 0.03 M, 27 ms |
| cave-system-branch | 16, 0.12 M, 25 ms | 16, 0.12 M, 23 ms |
| cavern-hall | 20, 0.12 M, 14 ms | 20, 0.12 M, 20 ms |
| torch-lit-dungeon | – | 26, 0.27 M, 76 ms |
| chest-in-a-dead-end | 19, 0.19 M, 30 ms | 19, 0.19 M, 47 ms |
| mining-a-vein | 16, 0.10 M, 13 ms | 16, 0.10 M, 16 ms |
| journal-level-map | 22, 0.17 M, 20 ms | 22, 0.17 M, 23 ms |

#### Phone (390 × 844), Medium

| View | Before | After |
| --- | --- | --- |
| town-square-noon | 389, 2.54 M, 343 ms | 389, 2.54 M, 354 ms |
| street-dusk | 202, 1.64 M, 236 ms | 202, 1.64 M, 390 ms |
| town-from-outside-dawn | 409, 2.12 M, 243 ms | 409, 2.12 M, 238 ms |
| open-country-noon | 222, 1.62 M, 253 ms | 223, 1.62 M, 241 ms |
| river | 283, 2.07 M, 240 ms | 284, 2.07 M, 238 ms |
| mountain-side | 274, 1.99 M, 285 ms | 274, 1.99 M, 218 ms |
| town-square-night | 392, 2.54 M, 436 ms | 393, 2.54 M, 482 ms |
| rain | 250, 1.57 M, 369 ms | 250, 1.57 M, 283 ms |
| snow | 230, 1.59 M, 432 ms | 230, 1.59 M, 341 ms |
| spell-in-the-air | 416, 2.55 M, 441 ms | 393, 2.54 M, 403 ms |
| spell-mid-flight | – | 329, 2.27 M, 278 ms |
| spell-impact | – | 329, 2.27 M, 281 ms |
| melee-hit | – | 370, 2.41 M, 496 ms |
| journal-map | 391, 2.54 M, 417 ms | 391, 2.54 M, 460 ms |
| open-country-dusk-sun | 185, 1.46 M, 223 ms | 186, 1.46 M, 203 ms |
| town-night-sky | 360, 2.58 M, 189 ms | 222, 1.60 M, 118 ms |
| town-long-shadows | 333, 2.70 M, 458 ms | 333, 2.70 M, 305 ms |
| square-noon-shadows | 399, 2.48 M, 463 ms | 399, 2.48 M, 324 ms |
| moonlit-road | 189, 1.20 M, 184 ms | 190, 1.20 M, 185 ms |
| campfire-at-night | – | 254, 1.57 M, 287 ms |
| inside-a-house | 28, 0.08 M, 12 ms | 29, 0.08 M, 11 ms |
| cave-mouth | 136, 0.64 M, 348 ms | 136, 0.64 M, 302 ms |
| inside-a-cave | 50, 0.11 M, 32 ms | 51, 0.11 M, 38 ms |
| cave-system-branch | 31, 0.21 M, 42 ms | 32, 0.21 M, 38 ms |
| cavern-hall | 29, 0.28 M, 32 ms | 30, 0.28 M, 28 ms |
| torch-lit-dungeon | – | 36, 0.33 M, 97 ms |
| chest-in-a-dead-end | 32, 0.25 M, 61 ms | 33, 0.25 M, 37 ms |
| mining-a-vein | 26, 0.19 M, 21 ms | 27, 0.19 M, 21 ms |
| journal-level-map | 37, 0.29 M, 28 ms | 38, 0.29 M, 31 ms |

#### Phone (390 × 844), High

| View | Before | After |
| --- | --- | --- |
| town-square-noon | 431, 3.53 M, 415 ms | 431, 3.53 M, 428 ms |
| street-dusk | 223, 2.47 M, 311 ms | 223, 2.47 M, 498 ms |
| town-from-outside-dawn | 482, 3.41 M, 450 ms | 482, 3.41 M, 694 ms |
| open-country-noon | 276, 2.84 M, 428 ms | 277, 2.84 M, 623 ms |
| river | 327, 2.73 M, 534 ms | 328, 2.73 M, 373 ms |
| mountain-side | 319, 2.35 M, 406 ms | 319, 2.35 M, 320 ms |
| town-square-night | 432, 3.54 M, 532 ms | 433, 3.54 M, 429 ms |
| rain | 259, 2.36 M, 348 ms | 259, 2.36 M, 341 ms |
| snow | 238, 2.36 M, 380 ms | 238, 2.36 M, 386 ms |
| spell-in-the-air | 456, 3.55 M, 426 ms | 433, 3.54 M, 770 ms |
| spell-mid-flight | – | 403, 3.70 M, 411 ms |
| spell-impact | – | 403, 3.70 M, 447 ms |
| melee-hit | – | 417, 3.47 M, 467 ms |
| journal-map | 431, 3.54 M, 631 ms | 431, 3.55 M, 421 ms |
| open-country-dusk-sun | 253, 2.09 M, 404 ms | 254, 2.09 M, 437 ms |
| town-night-sky | 401, 3.65 M, 323 ms | 235, 2.47 M, 155 ms |
| town-long-shadows | 382, 3.80 M, 871 ms | 382, 3.80 M, 492 ms |
| square-noon-shadows | 437, 3.77 M, 737 ms | 437, 3.77 M, 444 ms |
| moonlit-road | 236, 1.73 M, 414 ms | 237, 1.73 M, 332 ms |
| campfire-at-night | – | 300, 2.30 M, 489 ms |
| inside-a-house | 28, 0.08 M, 29 ms | 29, 0.08 M, 11 ms |
| cave-mouth | 165, 0.94 M, 439 ms | 165, 0.94 M, 340 ms |
| inside-a-cave | 50, 0.11 M, 70 ms | 52, 0.11 M, 33 ms |
| cave-system-branch | 31, 0.22 M, 35 ms | 33, 0.22 M, 36 ms |
| cavern-hall | 29, 0.28 M, 29 ms | 31, 0.28 M, 26 ms |
| torch-lit-dungeon | – | 37, 0.33 M, 115 ms |
| chest-in-a-dead-end | 32, 0.29 M, 40 ms | 34, 0.29 M, 44 ms |
| mining-a-vein | 26, 0.22 M, 22 ms | 28, 0.22 M, 25 ms |
| journal-level-map | 37, 0.29 M, 44 ms | 39, 0.29 M, 34 ms |

### A worst case: five casters by a campfire at night in heavy rain

Five spells at once each half second (fireballs, a lightning bolt, a cone of cold, a poison cloud, an eldritch
blast), a sword blow with a critical hit, the player struck, by the player's campfire at 23:00 in heavy rain. Mean of
five pictures, each 9 frames after a round of casting (`fxshots.mjs` in the release's scratch notes).

| Settings | Calls | Triangles | Draw time | Particles | Light / smoke |
| -------- | ----- | --------- | --------- | --------- | ------------- |
| 1280 × 720, effects off | 141 | 0.78 M | 811 ms | 0 | 0 / 0 |
| 1280 × 720, Low | 43 | 0.07 M | 275 ms | 243 | 191 / 53 |
| 1280 × 720, Medium | 143 | 0.78 M | 882 ms | 1010 | 776 / 249 |
| 1280 × 720, High | 160 | 1.79 M | 1171 ms | 1959 | 1526 / 483 |
| Phone, effects off | 110 | 0.54 M | 303 ms | 0 | 0 / 0 |
| Phone, Low | 21 | 0.06 M | 111 ms | 239 | 186 / 57 |
| Phone, Medium | 113 | 0.54 M | 254 ms | 1010 | 806 / 248 |
| Phone, High | 126 | 0.97 M | 472 ms | 1966 | 1521 / 494 |

- The effects cost 2 or 3 draw calls in a fight and a few thousand triangles (two for each particle); the rest of each
  row is the scene. The draw time of a full fight is within the noise of the same view with effects off on this
  machine; on a phone the cost to watch is the smoke's overdraw, which the smoke cap bounds.
- A frame of effects makes no objects of its own: `tests/wanderworld-effects.regression.mjs` measures what the code
  makes over 1,200 busy frames with V8's sampling heap profiler and holds it under 512 bytes a frame (numbers V8 boxes
  where it hasn't optimized the code; an object a particle would be thousands).
- Not measured: a real phone's frame rate. Settings → Debug → Measure on one, in a fight, is the next reading to take.

### Overdraw and shaders, after review

The caps count particles, not the screen they cover, and big soft quads on a narrow screen are what a phone pays
for. Each layer is now held to a share of the screen (fx.js `COVER`, in screens: the sum of its quads' areas), and
no single quad may fill more of the picture's height than a share (`TALLEST`: smoke and dust 0.3, light 0.45);
past it the layer's quads are shrunk, and a quad nearer the eye than about 1.6 m fades.

| Amount | Light | Smoke and dust |
| ------ | ----- | -------------- |
| Low    | 1     | 0.5            |
| Normal | 2.5   | 1.2            |
| High   | 4     | 2              |

The worst case on the phone (390 × 844), smoke and dust layer, measured from the game's own camera as the screen
area of the quads drawn (mean of eight pictures):

| Amount | Before | After |
| ------ | ------ | ----- |
| Low    | 0.83   | 0.37  |
| Normal | 4.9    | 0.82  |
| High   | 8.32   | 1.51  |

The layers' shaders are made when a place is come to (`renderer.compile` with the layers shown for it), not at the
first spell: in a fight after the world loads the renderer's number of programs stays the same from the first cast
on (108 before and through six rounds of casting on the test page).
