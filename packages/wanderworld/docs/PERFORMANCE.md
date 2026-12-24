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
were added. Defaults throughout, which is what the Medium preset sets, so the numbers are for Medium. The
world is `tour-seed-1` (a town with a grid layout, walls, a river and two mountains), and the tour sets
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
- Or open the test page and read the counter at the bottom left (frames, draw calls, triangles and canvas
  size). Use **Free camera** and **Jump to** in the test bar to stand in the same place.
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

Turned on by hand under Low's draw distance, it uses Medium's map. The counts below are from the picture
tour (`tour.json`) at 1280 by 720 and at the phone size (390 by 844), Medium, shadows off
(`--set sunShadows=false`) and on. Shadows off draws exactly what the game drew before this release in every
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
