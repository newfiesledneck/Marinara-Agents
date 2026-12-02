# Garments on the Realistic body

How the Realistic body's clothes are made. It's one system, so that adding a garment, or a new kind of garment,
reuses what is already here. Read it before adding or changing a garment. `AGENTS.md` has the commands, and
`docs/PLAN.md` what's built.

## The parts

- **Family:** a garment built once, at its fullest. Pants, for example, are built high-waisted and down to the
  ankles; tops with a high round neck, sleeves to the wrists and a hem just under the hips. A family names its
  **edges** (pants: `top`, `leg`; tops: `neck`, `arm`, `hem`), and each edge is a line on the body where the
  garment can be cut.
- **Options:** the choices a family offers, each with a few **values**. Pants have rise, waistband shape, length, leg shape, style and a split;
  tops have edges, sleeves, neckline and length; skirts have waist, length, cut and style; dresses have edges,
  sleeves, neckline, length and cut.
  A value sets an edge's line, how an edge is finished, which style picture is used, or which base it's cut from.
- **Bases:** a family whose options change its shape, not only where it's cut, is built once for each shape. A
  skirt's cut (straight, A-line, pleated) is one: each is its own base, `realistic-cloth-skirt-<base>`, and every
  length and waist is cut from it. Pants' leg shape is another: skinny, straight, bootcut, flared and wide, each
  `realistic-cloth-pants-<base>`, built as skin-tight pants and then each leg pushed out under the crotch to a round
  tube at least the base's radii at the ankle, the knee and the thigh (`make_realistic.py` `leg_shaped`: the
  spec's `bases`, metres), easing in over the top 10 cm of the legs and kept 4 mm off the middle, where the legs
  meet. Every fit is made from each.
- **Preset:** a named item in the Clothes list: a family, values for its options, and a default fabric and
  colour. Leggings, dolphin shorts, bike shorts, skinny jeans and leather pants are all presets of pants. After
  picking a preset, any option can still be changed. Old item names stay as presets, so saved avatars open as
  they were.
- **Kind:** what the Outfit tab lists in each place (the spec's `kinds`: a name, a label, what it is, and its
  presets, its **styles**). Picking a kind wears its first style; its styles are a small picture grid above its
  options, and picking one starts the garment afresh with that preset's options, fabric and colour. Every preset
  is one kind's style, in that kind's place. A kind needn't be a family: Leggings and Pants are both presets of
  pants (leggings and shorts; jeans, leather pants and denim shorts), and the downloaded T-shirt is a kind of its
  own beside the Top family's. A saved look still names its preset (`item`), so the kinds changed nothing saved.
- **Style picture:** baked once a family is built (`assets/scripts/detail.py`, a recipe in `make_realistic.py`
  `_details`). It holds what's sewn in one place on the garment however it's cut: seams, pockets, a yoke, a
  fly, rivets, a scrunch seam, knit zones. A style picture may depend on another option, as jeans' pockets
  depend on the rise.
- **Finish:** how a cut edge is sewn, drawn by the maker along wherever the edge falls (`src/realistic-finish.js`
  `FINISHES`; the spec's `finishes` give each one's width and what it is). Examples: a coverstitched hem, a
  sewn-on waistband, a ribbed band, a gathered elastic casing, a contrast binding, a bonded edge, a jeans
  waistband. A finish has a width: that much of the garment, in from the edge, is its trim (the band), which can
  take its own colour. A finish that `hugs` (an elastic or a waistband) draws its band onto the skin, easing out
  over 3 cm past it, where the garment as built bridges a hollow (under the buttocks, which a cheeky leg crosses).
  It's drawn by each pixel's distance from the edge's line in the garment as cut, and how far along it the nearest
  point is (`edgeLines`, `nearestOf`), so its rows of stitches run parallel to the edge; blended across each
  triangle from its corners, they bent at every triangle's side and ran crooked.
- **Colours:**
  - a garment's colour;
  - optionally a second colour, with a blend: solid, or a gradient from the top to the bottom;
  - optionally a colour for each edge's band (`trims`, `{ "leg": "#f4f4f2" }`); an edge not named has the
    cloth's colour, a little darker.

  All are vertex colours, so a saved file keeps them. A saved file also keeps the style picture's shading (as
  its occlusion picture); its relief and thread colour are the maker's own.

- **Fabric:** a weave, how big one picture is on the cloth (`tile`, metres), whether it shines, how **sheer** it
  is, whether it's **cut** out where its picture is clear (lace, fishnet, mesh), and its stitching's `thread`
  (`"gold"` on denim). A sheer or cut-out garment hides none of the skin under it: the skin and underwear show
  through. Its band is the cloth doubled, and solid.

  Each fabric is one picture, `kit/avatar/realistic-fabric-<name>.webp`: its weave in grey (about white, for the
  colour chosen to lie over; how solid it is in its alpha), its relief and its roughness side by side. A package
  lists at most 256 asset files, so three files a fabric would not fit. `make_realistic.py -- fabrics` writes
  them from the sources in `from` (`[source, its own name]`: Poly Haven, ambientCG, 3dtextures.me, TextureCan,
  cgbookcase, all CC0), finding each map by its file name; `"normal": "directx"` turns a DirectX normal map's
  green over. Check which a new source uses: correlating the map's green with its height or opacity says.
  `contrast` keeps that share of the weave's own light and dark (1 unless it says): the cotton twill is Poly Haven's
  dark denim weave at 0.45, so its white and indigo yarns read as one colour, as a chino's do.

## Where the files are

The maker keeps a few garments of its own for each build, the spec's `maker.presets`, and the kit files they're made
from at their own choices and fabric (`src/wardrobe.js` `MAKER_FILES`). Every other garment file (its cloth, its
style pictures and its fabrics) is the clothing pack's, `3d-avatar-maker-wardrobe-clothes`: the kit build puts each
file in one or the other, and `scripts/build-3d-avatar-maker-clothes-pack.mjs` packs the pack. The spec and all the
code stay in the maker; the pack is storage.

- With the pack installed, the maker lends its files to the kit (`packs.js` `readGarments`, `kitfiles.js`
  `lendKit`) and offers every garment.
- Without it, the Outfit tab offers the maker's own garments, and of their choices and fabrics only those whose
  files it has. A look wearing one of the pack's garments keeps it, and it isn't worn until the pack is installed;
  one of the maker's own in a fabric or a choice of the pack's is worn in its own (`realistic-clothes.js` `wornOf`).
- A new garment is the pack's unless it's added to `maker.presets`. Rebuild the kit, then the pack.

## One spec file

`src/realistic-garments.json` holds the fabrics, the families (edges, options, finishes, style pictures) and
the presets. Two programs read it: `make_realistic.py`, which builds each family's base and style pictures, and
the maker, which cuts, finishes, colours and lists them. Nothing about a garment's options lives anywhere else.
The regression test cuts every family in every combination of its options, so a value that doesn't work fails
the build.

### Edges

Each edge is a primitive with parameters. It's measured on the body's base shape, in metres, from the body's
**landmarks**. Blender's axes: x across (the figure's left is +x), y towards the back, z up.

- The landmarks are measured by `make_realistic.py` `Figure` and written to
  `assets/models/realistic-landmarks.json`, which is packed into the body's file.
- Heights: floor (the lowest point of the feet), ankle, knee, crotch, hips, navel, waist, bust, armpit, shoulder.
- The left foot's toes' tip and its heel's back (`foot`), on the floor: a shoe's top line is measured along it.
- Tables: the trunk's middle front to back by height (`middle`), each leg's middle by height (`legs`, evened out
  over 7 cm where it's read: measured row by row it's a few millimetres off), the ridge of the shoulders
  (`ridge`), the trunk's half width by height (`sides`) and the arm's line, shoulder to elbow to wrist (`arm`).
- Where the arm begins: under the armpit, the trunk's side at that height; above it, straight up from the
  armpit's and over the shoulder, as a sleeve is set in. (The trunk's own outline narrows to the neck over the
  shoulders, and would count their tops as arm.) A point 1.2 cm past that, and within 15 cm of the arm's line,
  is on the arm.

A height is written `{"at": "navel", "by": -0.022}` (the navel's height, 2.2 cm lower), or
`{"between": ["knee", "ankle"], "share": 0.45}` (45 % of the way from the knee down to the ankle).

| Primitive  | Keeps                                                               | Parameters                                                                                                                                                                                                                                                                                                                                                                    |
| ---------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `level`    | below it (a top edge); with `keep: "above"`, above it (a top's hem) | its height; `dip` (metres lower at the middle in front, easing out over `dipWide`)                                                                                                                                                                                                                                                                                            |
| `leg`      | above it (round each leg)                                           | its height; `front` and `back` (a cheeky cut: metres higher towards the hip in front and behind, rising from the crotch, so no cloth hangs under the buttocks); `side` and `sideWide` (a dolphin short's split: a rounded arch that high up the outside of each leg, `sideWide` metres round the leg either side of its top)                                                  |
| `neckline` | below it                                                            | `shape`: `round`, a curve on the body unrolled over the shoulders (`front` and `back`: how far down from the ridge of the shoulders its middle is, in front and behind; `width`: how far out it meets the ridge; `square`: its power, 1 a V, 2 an oval, higher a squarer U); or `level`, level round the body and the upper arms at its height (strapless, off the shoulders) |
| `topline`  | below it (round each foot)                                          | its height at the sides; `heel` (metres higher at the back of the heel, rising over its last 7 cm); `throat` (metres back from the toes' tip: in front of it the shoe closes over the foot, a flat's vamp or a trainer's tongue; none, level all round, a boot's) and `front` (metres higher where the opening ends in front) |
| `sleeve`   | the body's side                                                     | `sleeve`: metres along the arm from the shoulder joint where a sleeve is cut straight across it; 0 for bare arms, with an armhole from the ridge of the shoulders, `strap` metres out past the neckline's width (the strap left over the shoulder), round the arm to `drop` under the armpit                                                                                  |
| `front`    | the sides                                                           | `open`: metres either side of the middle in front its two edges are (a zip's or buttons' 0.8 mm, which the maker closes up as a seam; more, hanging open); none with `open` 0 (a pullover). Measured across, and on round behind the trunk's middle; taken in metres as it is (`metres`): it has no slope on the middle line itself                                           |

A `hood` edge (a hood's face edge) has no parameters: its field is each point's own, measured as the hood is made
(Outerwear, The hood).

A cut is a field: for every point of the garment, how far it is inside the edge (under 0, outside), worked out
from the primitive and divided by how steeply it changes along the cloth. Edges that run at a slant are
measured in true metres too (with the normals of a seam's two sides made one, so a band runs on across it). The
garment is split along where the field is 0, and again where it equals the finish's width (the trim's inner
line). Where two edges meet, the nearer one counts. The cut runs straight across each of the base's triangles,
so keep edges to curves wider than a couple of centimetres: splitting the triangles finer was tried, and the
finer points, each tied to its own skin, jittered once the body was posed.

### Options

```json
"rise": {
  "label": "Rise",
  "says": "Where the waistband sits.",
  "values": [["high", "High rise", { "top": { "at": "waist", "by": 0 } }], ...]
}
```

A value's patch is merged into the family's edges: `top` and `leg` set an edge's parameters. Two other keys
apply to the whole garment:

- `finish`: `{ "top": "band", "leg": "hem" }`, the finish for each edge;
- `picture`: the style picture's name, which may name another option, as in `"jeans-{rise}"`;
- `base`: which of the family's `bases` it's cut from (the family's own `base` unless a value says);
- `pieces`: what's sewn on (below, "What pants have sewn on");
- `crease`: `true` for a pressed crease down the legs (pants);
- `metal`: the colour of the garment's metal (`realistic-metal.js` `METAL_FINISHES`);
- `knot`: `true` for a top's hem tied in a knot in front.
- `fasten`: what closes a front opening (outerwear): `zip` (its pull at the top), `zip_low` (at the foot, unzipped),
  `button` or `flat` (buttons down it, metal or horn).
- `hood`: which of the garment's hoods is kept, `up` or `down` (outerwear: Outerwear, The hood).

Patches are merged in the options' order, so a later option can override an earlier one. An option with `onlyWith`
(`{ "style": ["jeans", "cargo"] }`) is shown only when those options have one of those values; with any other, the
panel hides it and the garment is cut with its first value, whatever the look says.

### Presets

```json
{ "name": "bike_shorts", "label": "Bike shorts", "family": "pants",
  "options": { "rise": "high", "length": "bike", "style": "plain", "sides": "closed" },
  "fabric": "stretch", "colour": "#1d1d22", "says": "High-waisted shorts to mid-thigh." }
```

A preset may also say its `fit` (`"relaxed"`), for a family with fits: it's worn so unless the look says another.

## Adding a garment

1. **A new preset of an existing family:** add it to `presets`. That's all.
2. **A new option value:** add it to the family's option, with its patch. If it needs a new finish, add it to
   the spec's `finishes` and draw it in `FINISHES` (`src/realistic-finish.js`). If it needs a new style picture, add a recipe to `_details`
   and rebuild the clothes.
3. **A new family:**
   - Write its base recipe in `make_realistic.py`: the fullest cut, as a field like the others, with its seams
     (`_seams`) and no hems. The maker finishes the edges.
   - Add the family to the spec, with its edges, options, finishes, style pictures and at least one preset.
   - A new kind of edge (a neckline, an armhole) needs a primitive in `src/realistic-cut.js` `EDGES`, measured
     the way `make_realistic.py` draws it (`_unrolled` for necklines and armholes).
   - Build: `-- clothes`, then pack with `node scripts/build-3d-avatar-maker-kit.mjs realistic`. Then run the
     regression test, which cuts every combination, and look it over on the motions page with `look=`, from the
     front, side and back.

Always draw from how real garments are made. The reference notes, `clothes-references.md` in the shared notes
folder, give where each edge sits, how wide each band is, and where the seams and stitches go.

**A new fabric:** download its maps into its source's folder (`_planning/Wanderworld asset packs/Fabrics/<source>`,
with a note of its licence), add it to the spec's `fabrics`, write it (`FABRICS_ONLY=<name>` with `-- fabrics`),
pack, and credit it in `kit/CREDITS.md` and the README.

## Tops

One family, `top`, cut from the trunk and the arms (`make_realistic.py` `top`). It's sewn at the sides and over the
shoulders, its sleeves set in round the armholes and sewn along their undersides (`_seams` `arms`). Each of those
seams runs on 2 cm past the armhole's (`SEAMS_MEET`), so they cross: a seam only cuts the triangles wholly where it
runs, and two that end at one line leave the panels joined there, which the layout then folds over itself.

- **Neckline:** crew, scoop, V, deep V, square, boat; strapless and off the shoulders are level lines.
  Strapless also takes the sleeves off, as its line is under the armpits.
- **Sleeves:** thin straps, straps, wide straps; cap, short, elbow, three-quarter and long sleeves.
- **Length:** under the bust, above the navel, to the waist, to the hips, over the hips. The hem can go no
  lower than the hips: below them the cloth wraps under the crotch.
- **Edges:** knit bands, ribbed bands, a binding in the trim colour, or cut clean and bonded.
- **Knot** (with the lengths to the waist and shorter): the hem tied in a knot at the middle in front. The hem rises
  4 cm to it there (`dip` -0.04 over `dipWide` 0.07: a waistband's dip turned upwards), and the knot is set on the
  hem's edge at the middle (`realistic-cut.js` `placeKnot`: an `anchor` "knot", as the metal is placed). It's
  modelled (`realistic-metal.js` `knotOf`): a lump 4 cm across twisted in folds, its two ends hanging 6 cm under it,
  one mesh in the cloth's fabric and colour (`cloth-<garment>-knot`), weighted as its point of the hem. Round it
  the cloth is gathered: seven folds fanning out from it, longest straight up, drawn in the detail picture from
  each point's place from the knot (`gather`; `realistic-finish.js` `gathered`). What's worn over the top hides it
  as it hides the metal, and it isn't one of the shapes a garment over it keeps clear of: its ends hang over a
  waistband.

The neckline's depths are measured from the ridge of the shoulders, which at its inner end lies some 9 cm behind
the front of the body. So in front a depth is far from the drop under the neck: the foot of the neck is at 0.134,
a crew 0.16, a scoop 0.19, a V 0.23 and a deep V 0.28. Behind, the cloth's own top edge is at 0.033.

The tank top and the crop top are presets of it now (their old item names), and so are the cami, the tube top,
the fitted and V-neck T-shirts, the long-sleeved top, the square-neck top, the off-shoulder top and the knotted
top (a cropped V-neck T-shirt knotted in front).

## Skirts

One family, `skirt`, with a base for each cut (`bases` in the spec), each built from just over the waist to the
ankles (`make_realistic.py`, `tailor.ring_skirt`). A skirt is rings round the trunk's outline: following the body
above the hips, then never narrower than the hips, so it hangs from them and spans between the legs. It's sewn at
the sides and down the middle behind.

- **Cut:** straight down from the hips; an A-line, flaring 20 cm for each metre under the hips, so a short one and
  a long one have the same slope; pleated, the A-line in 32 knife pleats 11 mm deep, stitched flat above the hips
  and wholly open 6 cm under them. Each pleat's face runs out evenly and turns back in one step at its edge.
- **Waist:** high (at the waist), mid (just under the navel) or low on the hips.
- **Length:** micro, mini, above the knee, to the knee, midi (halfway down the calf) or maxi (to the ankles).
- **Style:** tailored (a sewn-on waistband 3.2 cm wide and a deep blind hem), jeans (the jeans waistband and hem,
  and the fly, pockets, yoke, belt loops and rivets placed for each waist), or an elastic waist with a hem hanging
  free.

Every skirt hangs on chains from the hips and swings (`hangs`). The miniskirt is a preset of it now (its old item
name), and so are the micro skirt, the pleated miniskirt, the pencil skirt, the A-line skirt, the pleated midi skirt
and the maxi skirt.

## Dresses

One family, `dress`: a top's bodice down to just under the waist, with a skirt sewn on over its hem, a base for
each of the skirts' cuts. The bodice is built as the top is, at its fullest (a high round neck and sleeves to the
wrists), and seamed as a top is; the skirt is a skirt's ring, 1.5 cm over the bodice's hem and a little out from
it, seamed as a skirt is. Each is seamed before they're put together: an A-line skirt is as far out as the arms
hanging beside it, and the sleeves' seams would run down it. The bodice is cut from the skin's own points, not
split finer, so the whole dress needs no lightening after and the skirt keeps every ring.

- **Neckline and sleeves:** the tops' (strapless and off the shoulders too).
- **Length and cut:** the skirts'.
- **Edges:** knit bands at the neck and arms with a hem hanging free, a binding all round in the trim colour, or
  clean-cut edges with a deep blind hem.

A point counts as arm when it's out past where the arm begins and within 15 cm of the arm's line (sleeve cloth
lies within 7 cm of it, a flared skirt 32 cm or more). The minidress is a preset under its old name, and so are
the slip dress, T-shirt dress, sundress, maxi dress, long-sleeved dress, pleated midi dress, strapless dress and
off-shoulder dress.

## One-pieces

One family, `onepiece`, worn as the top: a top's high round neck and sleeves to the wrists, and on down over the
hips and round each leg to the ankles, spanning the crotch as pants do (`make_realistic.py` `onepiece`). It lies on
the body, as a swimsuit does, and isn't tented from the bust as a top is. It's seamed as a top is above and as pants
are below, with a seam down the middle behind, and built once for each leg shape (its `bases`, fitted and wide, as
pants' are made: `leg_shaped`).

- **Edges:** bonded (a swimsuit's), elastic (a bodysuit's), knit bands and turned hems (a romper's), or a binding.
- **Sleeves and neckline:** the tops'.
- **Legs:** its `legs` edge changes kind with the choice. High-cut, cheeky and brief are the panties' `opening`
  (their cuts' own settings); boy shorts, shorts, to the knee, three-quarter and full length are pants' `leg`. Each
  value sets every setting the kind reads (a `leg` edge reads `front`, `back` and `side` as rises), so none is left
  over from the other kind.
- **Leg shape** (legs to the shorts and longer): fitted or wide.

Seven presets in two kinds: Swimsuits and bodysuits (a swimsuit, a leotard, a bodysuit, a lace bodysuit) and Rompers
and jumpsuits (a romper, a jumpsuit, a boiler suit). The rompers and jumpsuits are relaxed as made: a preset may say
its `fit`, worn so unless the look says another.

## Socks

One family, `socks`, cut from the feet and legs (`make_realistic.py` `socks`), built up to the thigh and cut by the
maker at its one edge, `top` (a `level` edge, keeping what's below it). It's worn on the innermost layer, under
everything else.

- **Length:** low under the ankle bone (a no-show sock's opening over the instep), the ankle, mid-calf (crew),
  under the knee, over the knee, or up the thigh.
- **Style:** the style picture. Knitted: a toe seam across the toes and a denser knit at the heel and toe. Sheer:
  the toe and heel reinforced, the knit darker there. Seamed: as sheer, with a seam up the back of each leg from a
  Cuban heel, as fully fashioned stockings are knitted flat and sewn.
- **Top:** a ribbed cuff (`sock_cuff`), a stocking's welt (`stocking_welt`, the knit doubled and darker), or a
  deep band of lace (`lace_band`, a stay-up's).

Ten presets: no-show, ankle, crew, knee, over-the-knee and thigh-high socks, stockings, lace-top stockings, seamed
stockings and sheer knee-highs. Stockings are in `nylon`, a sheer fabric made from the fine knit's weave at a
smaller `tile`, its light and dark toned down.

What's made differently from the other families:

- **Two pieces:** a garment's cut keeps only its largest piece (`tailor.tidy`), so the family's garment entry says
  `apart` to keep a sock on each foot.
- **A toe box:** the skin's toes are each their own finger of skin, and cut from it a sock wrapped each toe as a
  glove's finger. `then` names a step run on the cloth after it's cut: `toe_box` cuts the sock across the foot
  `TOE_BOX` (8 cm) back from the toes' tip, behind where the toes part, and closes the opening with rings of points,
  each on the outline of the toes a slice further forward (the convex hull of the skin there, `TOE_STEP` apart), as
  many round as that outline is long, joined ring to ring (`_zipped`), to a point at the tip. Fitted onto the skin
  like the rest, those points went in between the toes and crumpled; so they're put back where they were made after
  fitting, out from the outline by the layer's gap, and evened a little over their neighbours (`toe_box_kept`).
- **Its layout:** a sock is knitted in the round, so it has no seams of its own but the toe's (drawn). For the fabric
  to lie flat it's laid out in pieces: the sole cut off `SOCK_SOLE` over the floor, and the rest opened up the back
  of the leg (`_seams` `socks`), along lines that aren't drawn.

## Shoes

One family, `shoes`, made as socks are (cut from the feet and legs, a toe box over the toes) up to a knee-high boot,
3 mm off the foot (`SHOE_CLEAR`) with its toe box 1.2 cm past the toes (`SHOE_TOE_ROOM`), and built once for each
sole (its `bases`: thin, 9 mm, and thick, 2.2 cm), each shaped as a shoe's last and put on its sole (`soled`):

- **The toe:** longer, narrower and lower towards its tip, easing in from 6 cm back (`TOE_SHAPED`). On the thin sole
  it's 1.2 cm longer, narrowed by 16% and its top lowered by 15%, an almond toe; on the thick one 4 mm longer and
  narrowed by 5%, a trainer's rounder toe.
- **The underside:** the cloth facing down near the floor (`SOLE_FLAT`: within 6 mm of it, or within 2.5 cm and
  1.2 cm in from the sole's line, under the arch), brought down flat to the sole's thickness under the floor and
  evened out seen from above. On the thick sole it rises from the ball of the foot (6.5 cm back from the toes' tip)
  to the toe by the base's `spring`, 12 mm. The thin one has none: in a heel its toes lie flat on the floor, and a
  spring under them stood one heeled foot 4 mm higher than the other.
- **The side:** the 4 mm of cloth up from it (`SOLE_WALL`) stands straight up on the sole's line (the cloth's
  outline near the floor seen from above, out by `out`, 1.5 or 4 mm; a thick sole flares 2.5 mm further out at its
  foot) to `wall` over the floor, 1 or 5 mm. Then a 1.5 mm ledge in to the upper (`SOLE_LEDGE`), where the upper is
  sewn on (a seam), and the upper eases from straight down onto the sole to as it was fitted over 2 cm. Each of those
  lines is a row of the cloth's own points, so the sole's corners stay sharp.

Shoes are worn over socks and under everything else, and the figure stands on their soles, as it's stood on the
lowest point of all it wears.

- **Cut** (its `top`, a `topline` edge): a flat open over the top of the foot to 7.5 cm from the toes' tip, a low
  shoe under the ankle bones with its tongue over the instep, a high-top over them, boots to over the ankle,
  mid-calf and under the knee, and a court shoe, open to 8 cm from the toes' tip, low at the sides and higher at the
  back of the heel. Where a shoe closes over the foot, its top line turns across it, the corners rounded
  (`TOPLINE_CORNER`).
- **Sole:** thin or thick, the base and the sole's band (its `sole` edge: a `level` edge kept above, its line just
  under the sole's underside, so it cuts nothing; measured in metres straight up (`metres`), its band is the whole
  sole and a millimetre over its seam, in the trim colour).
- **Style:** the style picture and the top's finish. A trainer: a toe cap, an eyelet facing either side of two rows
  of six eyelets up the instep, laces criss-crossed through them (raised, in the thread's colour, the tongue in
  shadow between), a heel counter, a heel tab and a padded collar. Plain: stitched round over the sole and up the
  back of the heel, its edge turned in. A boot: a toe cap and a seam up the back of the leg, its top turned in. On
  the thick sole a trainer's and a plain shoe's outsole has a line round its side, and a boot's heel is stacked in
  layers.

- **Heel:** none, low (5 cm) or high (9 cm); and its **shape** (shown with a heel): a block or a stiletto. A value's
  patch sets the variant's `heel` (`{ "height", "shape" }`), which moves no edge.

Twelve presets: trainers, canvas trainers, high-tops, ballet flats, loafers, and ankle, mid-calf and knee-high boots;
and in a kind of their own, Heels, pumps (court shoes on a high stiletto), block heels (court shoes on a low block
heel), heeled ankle boots (a low block heel) and heeled knee boots (a high stiletto), all on the thin sole.

### Heels

In a heel the foot stands on its toes: the ankle turned toes-down and the toes turned back up by as much, so they lie
flat on the floor, the sole curving between. `src/heels.js` (`wearHeels`, run once the figure stands, after a grip):

- **The pose.** Each ankle is turned about the axis across the foot, by halving, until the sole at the heel's back is
  the heel's height over the sole under the toes, both measured on the shoe as it's skinned (the low points of its
  cloth and trim at rest: under the heel within 7 cm of the sole's back, under the toes past the ball of the foot).
  About 0.32 radians for 5 cm and 0.6 for 9 cm on the base build. The toes' bone is turned back by as much in the
  world, so the toes keep their turn. The pose is made the figure's rest (`figure.rest`), as a grip is.
- **The shoe** is the one the family has without a heel, built flat. Its cloth is weighted as the skin under it, so
  the pose bends it with the foot: under the toes (the toes' bone) it stays flat on the floor, under the heel (the
  foot's) it lifts, and between, where its points are weighted to both, it curves.
- **The heel** is modelled once the foot is posed: rings from its top, on the sole's underside (the lowest of the
  sole's points within 8 mm across, 4 mm up into it) 3.1 cm forward of the sole's back, straight down to the floor
  under the toes. A block narrows a little and is nearly square; a stiletto is wide at the top and narrows fast to a
  point 1 cm across, a little forward (`HEEL_SHAPES`). It's in the sole's colour (its band's), weighted wholly to the
  foot's bone, its points carried back to where that bone puts them as built (its skinning undone), and named
  `cloth-<garment>-heel`. Then the figure is stood again on the lowest point of all it wears: the heels' tips and the
  soles under the toes.
- **Motions** start from the rest pose, so they keep it: `motions.js` measures where each foot rests (its ankle and
  the ball of its foot) at rest, and a recorded clip turns each bone from a T-pose taken from the rest pose, the feet
  as they rest. So the feet stay on the heels standing, walking and sitting, and the hips come down to them.
- **Saved files** rest in it too. A .glb's bones are written as they rest (its inverse bind matrices are the flat
  foot's, so a reader that poses nothing draws the feet on the heels); a .vrm's T-pose is made from the rest pose and
  baked into its points, feet and all. The Engine's 3D Avatars agent turns only the hips, spine, chest, neck, head and
  upper and lower arms, from the rest pose, so in a chat the feet stay on their heels; a VRM app that plays its own
  motions turns the feet from there.
- **No heel:** nothing of this is run, and the feet are as before.

Why the shoe isn't built for the posed foot: posed in Blender, the shoe would have to be carried back to the flat foot
for the maker to carry it over the sliders' shapes and weight it, and back again by skinning, which comes back the
same only for the weights it was carried back by; and a heel built there would stand on the floor only for the base
build. Modelled in the maker on the shoe as it's posed, the heel reaches the floor on every build, and one set of shoe
files serves with a heel and without, so heels add no file to the kit or the pack.

Rough edges: the cut edge of a court shoe's throat is a little wavy, over the toes' base where the toe box begins. In a
boot the bend at the ankle swells its back over the heel a little, as the skin's does. A clip that turns the foot (sitting
on the ground with the legs out) can take a heel's tip a little under the floor: the motions put the ankles and the
balls of the feet back on it, not the heels. A trainer's laces are drawn (raised, in the thread's colour), not
modelled, so on a pale leather they show only up close; a few triangles round a thick-soled shoe's toe cap lay their
fabric out a little stretched.

## Panties

One family, `panties`, built at its fullest as boxer briefs reaching over the navel (`make_realistic.py`
`panties_fit`), seamed as pants are (down the middle in front and behind, the sides and inside the legs). The maker
cuts the leg openings with their own kind of edge, `opening` (`realistic-cut.js`): from a narrow gusset between the
legs (`gusset` either side of the middle, `drop` over the crotch landmark: 4 cm, the crotch's own middle, so the
gusset doesn't line the fold between the thighs) up the crease of the leg to the hip (`side` over the hips, and as
much higher again as a waistband up on the hips rises there, so the side moves up whole and keeps its height) as a
curve, `front` and `back` its power (under 1 it climbs steeply from the gusset along the crease; over 1 it stays
low and covers the buttocks), `backGusset` the width of the strip behind where it starts. Wherever the waistband
runs, the line stays 1.5 cm under it (a waistband that dips behind takes it down there too). With `string` it runs
up to 4 mm under the waistband, so only the band is left, a string round the back too; with `down` it's a level
line round each thigh (boyshorts, boxer briefs).

The leg line starts at the top of the gap between the thighs (`drop` 4 cm over the crotch landmark), so no cloth
lines that gap; the crotch's underside dips under it, so a gusset strip runs under the crotch from front to back as
well, 80% of the gusset's width either side of the middle, from 2.8 cm over the landmark up (`GUSSET_STRIP`,
`GUSSET_FROM`). A pants leg cut that rises up the leg (cheeky) is no lower than the gap's top by the middle behind,
with the same strip (`GAP_TOP`, `GAP_STRIP`).

The cut goes along each edge in turn, not by whichever edge is nearer at each corner of a triangle: at the hips
the band between the waistband and a low pair's leg openings is narrower than the cloth's triangles, and cut by
the nearer edge it fell out in pieces.

- **Waist:** low, mid or high; **waistband shape** (pants and skirts have the same choice): straight, curved or
  high on the hips (a `level` edge's `hipRise` over each hip and `dip` and `backDip` at the middle). A level line
  reads as rising at the middle in front, where the belly curves away under it, so straight dips 1.5 cm there and
  curved 4.5 cm, spread wider.
- **Cut:** thong, tanga, Brazilian, cheeky, bikini, high-cut, hipster, brief, boyshorts, boxer briefs;
  **sides:** a band of the cloth or a string.
- **Edges:** elastic, a scalloped lace trim (the finish's `fabric`: the trim is drawn in lace, cut out where it's
  open, its scallops cut from the detail picture's alpha), bonded, or a binding.

The old cheeky panties are a preset under their old name; thirteen in all. The Censor tab's painted panties
(`make_realistic.py` `panties`) follow the cheeky cut's leg line, their gusset 1 cm lower, into the fold.

## The gap between the thighs

The thighs nearly touch under the crotch, leaving a gap about 7 cm deep, and fitted to the skin a garment lines it.
A garment whose legs end near the crotch (panties' leg openings, or a leg cut within 5 cm under it) has the cloth in
that gap lifted onto the gap's top before it's cut (`realistic-cut.js` `bridgeCrotch`): within 1.75 cm of the
middle, easing off out to 3.5 cm, everything from 8 cm under the crotch landmark up to 4.5 cm over it. There it
spans from one thigh to the other as a crotch seam does; cut where it lined the gap, it hung between the thighs as a
flap. A longer leg keeps lining the gap, as cloth sandwiched between the thighs does.

## Clean edges and hem widths

A cut runs straight across each of the cloth's triangles, about a centimetre wide, so a curved edge came out as a
zigzag. After the cut, each line it made (the garment's edges, and where its trim meets its cloth) is evened out
along itself (`realistic-cut.js` `smoothCuts`): each point on it moves halfway to the middle of its two neighbours
along the line, three times. Corners stay.

A look's `hemWidth` (looks.js `HEM_WIDTH`, 0.4 to 2; the Hem width slider) scales every finish's width for that
garment: its trim, the finish drawn on it, where it hugs and how far the skin under a lace band stays drawn. It's
part of the cut's key, so each width is a cut of its own.

Each point of a cut garment also carries `span`, how narrow the garment is there: its two nearest edges' fields
together. A cut-out band (lace) has no scallops where the garment is under 2 cm across (from both edges they cut
through a narrow side), and is drawn solid where it's under 1.1 cm, a string's side, easing back to open lace by
half as wide again (`withDetail`, `SCALLOPS_FROM`, `SOLID_SPAN`).

## Splits

Tops, skirts, dresses and pants can have a split up from the hem (`realistic-cut.js` `splitOf`):

- **Split:** none, a slit (a narrow V 7 mm either side of its line at its foot, the edges nearly meeting) or a
  rounded arch (a half ellipse 7 cm either side of its top, its foot eased into the hem).
- **Split at:** toggles for the front, the back, the left side and the right side, any of them at once
  (`SPLIT_ROUND`, `SPLIT_LEG`). On a trunk's hem (a `level` edge kept above) each is measured round the body from
  the middle in front; on pants (a `leg` edge) round each leg from its outside, the left and right on that leg only.
- **Split length**, a slider (a look's realWear `splitHeight`, 0 to 1; a preset's own, else half): how far of the way
  up to the edge above it the split rises, stopping 3.5 cm under that edge (`splitTop`, the edge's `splitTo`). Pants
  and skirts rise to their waistband; tops to the neckline in front and behind and the armhole at the sides; dresses
  to the waist, or with **Split and slope up to** the top, to the neckline and armhole as tops. A saved look's old Split height
  (a notch, short, halfway, up to the hip) opens as a length (`looks.js` `OLD_SPLIT_HEIGHTS`).
- **Split width**, a slider shown while there's a split (a look's realWear `splitWidth`, 0 to 1): how wide the
  split is where it meets the hem. At 0 it's the shape's own width above; it widens towards a quarter of the way
  round the body or the leg at 1, from a split at the sides as far as the middle in front and behind, so the hem
  rises from there to the split's height (a shirttail hem from two side arches, a wide V from a slit). It's part
  of the variant's key only when it isn't 0.

A toggles option (`many` in the spec) keeps its values joined with "+" in the option's order (`"front+left"`), and
sets one field of its edges to that (`sets`); one with `none` may have none (`""`), and the panel won't turn off the
last of one without (`realistic-cut.js` `optionValue`). A saved look's old pairs open as their two places
(`front_back`, `sides`: `looks.js` `OLD_SPLIT_PLACES`).

### Slopes

Tops, skirts, dresses and pants can slope their hem up towards one or more sides (`realistic-cut.js` `slopeOf`):

- **Sloped from:** toggles for the front, the back, the left and the right, none picked for a level hem. Each axis
  picked gives a share round the hem: one side runs from the top there to the hem at the other; both sides of an
  axis run from the top at each to the hem between them. Two axes are averaged, so the front and the left run from
  the front left down to the back right, and the front and the back meet the hem at the sides.
- **Slope height**, a slider (a look's realWear `slopeHeight`, 0 to 1, half by default): how far of the way up to
  the lowest of the picked sides' edges above (`splitTop`, as a split) the high end rises. A split on a sloped hem
  starts from the slope and stops at that edge too.
- On pants, across the two legs from the left to the right, and round each leg from the front to the back.

Pants' old Sides option is gone: a saved look with `sides: "split"` opens as a short rounded arch at the sides,
the dolphin shorts' (`looks.js`). The dolphin shorts' split is a fifth of the way to their waistband (their preset's
`splitHeight`).

## Bras

One family, `bra`, built at its fullest from a longline band's lower edge (18 cm under the bust's point) up over
the shoulders (`make_realistic.py` `bra_fit`), seamed down the middle, at the sides and over the shoulders, its full
detail kept (thinned, its straps fell apart in pieces). The landmarks carry the bust's point (`bust`). The maker
cuts it with two edges: `band`, level round the body (keeps what's over it), and `cups`
(`realistic-cut.js` `EDGES.cups`), the top of the cups and band and the straps as one edge:

- In front, from the gore between the cups (`gore` over the cups' lower edge, 6 cm under the bust's point) up over
  each cup to where its strap is sewn on (`strapOut` out from the bust's point, `apex` over it), as a curve (`rise`
  its power: under 1 a balconette's level top, over 1 a plunge's low gore), then down to the band at the side
  (`wing` over the band's lower edge); behind, from there to `back` at the hooks.
- A strap `strap` wide from where it's sewn on up over the shoulder 10 cm out from the middle and down behind to the
  band `strapBack` out (a racerback's 3 cm); none with `strap` 0.
- With `shape` "level", the top is level round the body (a bandeau).

Choices: **cups** (plunge, balconette, demi, full cup, triangle, bandeau, sports), **band** (regular, longline),
**straps** (regular, thin, wide, racerback, none) and **edges** (elastic, lace trim, bonded, binding). Ten presets;
the plunge bra keeps its name.

## Outerwear

One family, `outer`, worn in a place of its own (the `outer` slot, Outerwear) on layer 3, over everything else: a
top and what's worn below it, tucked in or not, and a dress. It lies 9 mm off the skin (`LAYER_CLEAR`), and is
pushed out over what's under it as every garment is.

It's built at its fullest (`make_realistic.py` `outer`): a collar standing up round the neck (a `level` line on the
neck, the `head` part's skin, 4.5 cm lower at the middle in front), sleeves to the wrists and closed down the front.
It's cut from the skin's own points, not split finer, and kept whole (`coarse`, `keep` 1): lightened, its rows were
thinned where they run flat and a top bulging over a waistband came through between them.

- **Down to the waist** it's cut from the skin, its front falling from the bust (`fall` 0.15) and its back from the
  shoulder blades (`back_fall` 0.12: the body tented front to back, `tailor.tented` on it turned round), so it
  spans the small of the back instead of following it.
- **Under the waist** it hangs (`tailor.carried_down`): its hem at the waist is carried on down to mid-thigh row by
  row, 1.2 cm apart, each point straight down, 9 mm off the trunk's outline (its convex hull: it spans between the
  legs and over the seat) and never further in than the row above, 6 cm further out for each metre down
  (`OUTER_FLARE`). One cloth with the rest, so no seam runs round the waist. It `hangs` from the hips on chains as a
  skirt does.
- **Seams:** at the sides from the hem up, over the shoulders, round the armholes, under the sleeves, and down the
  middle in front, where it opens. A pullover's front is one piece: its style pictures draw no seam there.

Its edges are `neck`, `arm`, `hem`, `front` and the hood's `face` (below), `front` a new kind of edge for the opening down the middle in front
(`realistic-cut.js` `EDGES.front`, `make_realistic.py` `_opening`). Zipped or buttoned, its two edges are 0.8 mm
either side of the middle, and the maker closes them up as a seam (realistic-clothes.js `SEAM_CLOSE`), so nothing
shows through between them; unzipped or open, they hang 8 or 9 cm apart.

- **Edges:** ribbed cuffs and hem with a narrow rib at the neck (a sweatshirt), a ribbed collar too 4.5 cm wide (a
  bomber), knitted bands (a cardigan: a button band down the front and round the neck), sewn-on bands topstitched
  (a denim jacket: a placket 3.2 cm wide, a waistband 4.2 cm, cuffs 5 cm), or deep hems turned under (a leather
  jacket).
- **Front:** zipped (a zip 1.2 cm wide, its teeth along the edge and its pull 1.2 cm under the top), unzipped (its
  pull 2 cm over the foot), metal buttons, horn buttons, open, or a pullover. Buttons are spaced about 9 cm apart from
  1.8 cm under the opening's top to 2.2 cm over its foot, on the figure's left edge, over the middle
  (`realistic-cut.js` `placeFasten`, the variant's `fasten`).
- **Neckline:** crew, V, deep V (a cardigan's, down to the bust), or the stand-up collar (the neck edge made a
  `level` one, its type changed by the value's patch).
- **Length:** cropped at the waist, short over the hip bones (a denim jacket, a bomber), to the hips, long over the
  seat, or to mid-thigh.
- **Sleeves:** long, three-quarter, short, or none (a vest), its armholes cut deep.
- **Seams and pockets:** plain; a kangaroo pocket across the front (placed for the hips' length, its foot on the
  ribbed hem; a zip cuts it in two); or a denim jacket's pointed yoke front and back, a flapped pocket on each breast
  and panel seams, topstitched in two rows (`trucker`).
- **Metal** (zipped, unzipped and metal buttons): the pants' metal colours.

Its ribbed bands that hug draw in to the skin only where nothing worn under it is near (`realistic-clothes.js`
`wear`): drawn onto the skin, a sweatshirt's hem went in under a top's hem standing off the belly, further in than
anything pushes it back out from. Over a top it hangs as made; at a bare wrist its cuff still draws in.

A round neckline keeps nothing more than 2 cm over the shoulders' ridge by the neck (`realistic-cut.js` `NECK_UP`):
unrolled, a point far enough up the back of the neck is as far from the ridge as one down the back, and the collar
as built kept a strip round the back of the neck over a crew neckline.

Eleven presets: a zip-up sweatshirt, a sweatshirt, an unzipped sweatshirt, a hoodie, a zip-up hoodie, a cardigan, a
long open cardigan, a denim jacket, a bomber jacket, a leather jacket and a denim vest, in three kinds (Sweatshirt,
Cardigan, Jacket).

### The hood

The **Hood** choice: none, down or up, shown with the crew neck and plain seams or a kangaroo pocket (its `onlyWith`).
A hood isn't cut from the skin. It lies off the body, and lying down the back over the cloth under it, an edge
measured from where a point is couldn't tell it from the back to cut it away. So both hoods are built as pieces of
the garment's own beside its cloth (`make_realistic.py` `with_hoods`), and the maker keeps the one chosen:

- **Pieces:** each hood is two side panels sewn down the middle, as a real hood is, its seam the crew neckline 1 cm
  further out (`HOOD_SEAM`), 4 mm over the garment's cloth (`HOOD_OFF`), so it covers the garment's own neckline, which
  the maker cuts at the crew and finishes with a band (the value's patch: `neckband`).
- **Each point says** which hood it's of (1 up, 2 down, 0 the rest of the garment), how far in from the hood's face
  edge it is and how far along it from the nearer front end (`_HOOD`, packed as the mesh's `hood`). The maker drops the
  other hood's triangles (`realistic-cut.js` `cutMeshes`, `HOODS`); a new kind of edge, `hood` (`EDGES.hood`), takes its
  field from those numbers instead of measuring it. No other edge cuts a hood, but a front opening cuts its front ends
  (in front of the neck, no higher than 3 cm over the shoulders: `HOOD_FRONT_TOP`), so unzipped they end at the zip.
- **The grid:** both are made on one grid for each panel, along its seam from the front's middle to the middle behind,
  and from its seam to its face edge.
- **Up** (`hood_up`): on a shell round the head, the convex hull of the head's skin 2.1 cm out (`HOOD_ROOM`) and of the
  seam, so it spans from the back of the head and the jaw down to the neckline as a hood hangs. The face edge runs
  from the front's middle up beside the cheeks and over the forehead (`HOOD_FACE`), and the grid between the seam,
  the face edge and the seam down the middle (from behind over the crown to the forehead) is a Coons patch on the
  directions round the left of the head. Its rows are evened out round the hood, and nothing is nearer the skin than
  its seam. Worn, it's weighted as the head under it, so it turns with the head, and the hair is left out under it,
  as under a hood from the accessory pack (`realistic.js`).
- **Down** (`hood_down`): as a hood flattened when it's let down. From each point of the seam it runs out over the
  shoulders and down the back on the garment's cloth, folds over at its crown, and comes back on top to its face edge,
  which rises a little off the layer under it (`HOOD_DOWN`, `HOOD_FOLD`). So it lies 25 cm down the middle of the back
  with its lining showing inside its face edge, a narrow roll round the front of the neck, nothing at the front's
  middle. It's drawn on the body unrolled round the shoulders (`_chart_of`).
- **Fits:** the garment is fitted without its hoods, and each hood point moves as the garment's nearest point.
- **Its face edge** is a drawstring channel, `drawstring` (`realistic-finish.js`): turned back, rounded over the cord,
  stitched along its inner side, an eyelet each side 5.5 cm up from the front. It's the garment's fabric and colour;
  its band can take a colour of its own (the edge `face`, Hood's edge, shown only with a hood).

The hoodie and the zip-up hoodie wear theirs down. Left out: the drawstring's cord, a hood's lining in a fabric of its
own, and folds in it.

## Overalls

One family, `overalls`, in the bottom slot on layer 1: a pair of pants with a bib and straps, cut from the trunk and
the legs (`make_realistic.py` `overalls`). It's built as pants are, to just under the ankles, with straight legs (its
one base, `straight`, a pants leg shape a little roomier), and its front falls from the bust as a top's does (`fall`
0.35), so a top under it lies just inside the bib.

Its top is one edge of a new kind, `bib` (`realistic-cut.js` `EDGES.bib`, `make_realistic.py` `_bib`, measured the
same way), built 8 mm past its lines (`built` `margin`) and cut by the maker:

- the waist's top 2 cm over the waist in front and 4.5 cm over it behind;
- a bib in front up to 3.5 cm over the bust, 23.6 cm across at its top (seen from in front) and 25.6 cm at
  the waist;
- two straps 3.6 cm wide from the bib's top corners up over the shoulders 10.5 cm out from the middle, and down the
  back to its waist 7.5 cm out from the middle, crossed between the shoulder blades or straight (`cross`; both are
  built, and the maker cuts one);
- an opening down each side seam from the waist's top to 13 cm under the waist, 6 mm either side of the seam, coming
  to a point over its last 4 cm.

Its seams are as real overalls are sewn (`_overall_seams`): down the middle in front under a front waistband 3.5 cm
deep (the bib and the band one piece over it, a line drawn across the bib's foot where it's sewn on), down the middle
behind, at the sides and inside the legs, and across each strap 3 cm over the bib and over the back, so the straps (or
crossed, the two together) are a piece of their own.

- **Length:** full, cropped above the ankle, to the knee, or shorts (shortalls) 8 cm under the crotch.
- **Straps:** crossed behind or straight down.
- **Style:** the style picture and the legs' finish. Denim: every seam topstitched in two rows, a patch pocket on the
  bib with a pencil slot stitched down it, scoop pockets in front of the hips, ending in front of the side openings, a
  patch pocket on each buttock, a jeans hem. Plain: one row of topstitching, the same pockets but slant ones in front,
  a deep blind hem.
- **Edges:** the bib, the straps, the waist and the side openings `faced` (turned in and topstitched in two rows, 1 cm).
- **Metal:** the pants' colours, for each strap's fastening as real dungarees have it (a button on the bib's top
  corner with a clasp hooked onto it, `buckle`, the strap looped round the clasp's top bar; and a slider on the strap
  7.5 cm over the bib, which sets its length, `slider`: `realistic-metal.js`), a button on the front edge of each side
  opening, and with denim a rivet at each end of each front pocket's opening
  (`realistic-cut.js` `placeBib`, a variant's `rivets`; `OVERALL_RIVETS` in both files).

Worn over a top (the family's `overTop`, `realistic-clothes.js` `wornOf`): a tee or a tank top goes under the bib and
the straps, tucked in or not, and its hem isn't cut: it hangs inside the overalls, which are pushed out over it. A
dress hangs, and is still worn over them.

Three presets, in the clothing pack: denim overalls, shortalls and black overalls (cotton twill). Left out: other
leg shapes, a hammer loop and a fly.

## Worn over and under

- **Order:** garments are worn inner to outer by layer, then bra, panties, what's worn below, the top, outerwear. A top and
  what's worn below it follow Tucked in: untucked, the top is worn over it, a skirt too (which is on a layer further
  out); tucked in, under it (`realistic-clothes.js` `wornOf`). Overalls are worn over a top either way, its hem as it
  is.
- **Tucked in** (a look's realWear `top.tucked`, a top whose hem the maker cuts): the top's hem edge becomes the
  waistband of what's worn below, 1.5 cm under its top (`realistic-cut.js` `variantOf` `tuck`, `TUCK_UNDER`), so
  the band covers the cut and nothing goes on under it. With nothing worn below it hangs as it is.
- **Over what's under:** a garment is pushed out to lie over each garment worn under it within 4 cm
  (`UNDER_REACH`: a skirt's rings bridge the hollow of the back, and a top worn over it was left inside it there),
  by 2.2 mm, or 3.5 mm for a skin-tight or fitted one (`OVER_SNUG`), the push evened over the cloth round it as
  its fit has it (`FIT_EVEN`: once for skin-tight, twice for fitted, six times for relaxed and hanging, ten for
  baggy). What's under gives its gripping bands (an elastic, a waistband, a casing) 1.5 mm more (`GRIP_SHOWS`).
- **Lines of what's under:** a snug garment (skin-tight or fitted, not hanging) has the gripping edges of what's
  worn under it drawn into its detail picture (`realistic-finish.js` `gripLines`): a ridge 0.9 mm high and 3.5 mm
  either side along each edge, with a little shadow beside it, where the edge lies within 2 cm under its surface,
  measured along the cloth on both garments as they're fitted. Thicker cloth than 0.7 mm shows less of it
  (`LINE_CLOTH`). So a pair of panties shows under leggings, a waistband under a fitted top, a bra under a tank
  top. Drawn, as the garment's points lie a centimetre and more apart and an elastic's narrow ridge built from them
  came out a broad swell. A tucked-in top's hem shows nothing, and a bra's edges show half as strongly as made
  (`UNDER_SLOT`: cups, band and straps are many lines). A garment's **Show what's under it** slider (a look's realWear
  `underShows`, 0 to 2, `looks.js` `UNDER_SHOWS`; 1 as made) sets how strongly; at none there are no lines and it
  drapes over what's under it as a relaxed one does.
- Every garment faces out, away from the body. Skirts and dresses' skirts were built facing in (`tailor.py`
  `ring_skirt`), so their thickness lay on their inside and what was worn over one wasn't kept outside it: a top
  over a skirt came through it in patches.

## Thickness and hems

Every garment has a thickness (`realistic-clothes.js` wear). Its cloth's inside lies where it's fitted, and its
outside stands out from that by the fabric's `thickness` (satin 0.3 mm, jersey 0.6 mm, denim about 1.1 mm, chunky
knit 4 mm) times the look's `thickness` (half to four times, `CLOTH_THICKNESS`). A hem stands out further, as many
layers as its finish has (`layers`: 2 turned under, 3 for a jeans hem, 2.5 for a binding or elastic, 1.3 bonded),
the extra layers times the look's `hemThickness`. All of it is 8 mm at most.

Along each opening (an edge 15 cm and more round, as the skin hiding counts them) a rim joins the outside to the
inside (`rimmed`), so an edge shows its thickness and never stands off the skin:

- **Turned under or bound** (a finish of 1.5 layers or more, and every garment as built): a half round, the fold
  of the cloth standing out past the edge by half its thickness.
- **Bonded or cut out** (lace): flat across.

The rim's weave runs on from the cloth's, as far round as the rim goes. Where another garment covers it, a rim is
hidden with the cloth it's on.

A gathered band (a finish's `gathers`: elastic 1.2 mm, a narrow rib 2 mm, a rib 3 mm, a casing 4 mm) makes the cloth
just past it stand out that far, easing off over 4.5 cm, as cloth gathered in puffs out over an elastic waist or
cuff. The gathers themselves are drawn in the finish's picture (`realistic-finish.js`).

## Fits

Tops, pants and dresses (a family's `fits`) can be worn four ways, a look's `fit` (looks.js `REALISTIC_FITS`):

- **Skin-tight:** each point of the cloth moved in along its own normal onto the skin under it (the skin smoothed
  for cloth), its layer's gap off it: in under the bust and between the breasts where the garment was made to span
  them (`make_realistic.py` `tight_moves`). Not sideways, or a sleeve's underside would be drawn to the chest.
- **Fitted:** as it's made.
- **Relaxed** and **baggy:** the cloth made 6% and 14% bigger (Blender's shrinking, run backwards) and left to
  settle on the body by Blender's cloth simulation, colliding with itself (`settled_moves`). It's held within 3 cm
  of its top (a top's or a dress's shoulders, a waistband), a dress at its waist seam too, and its openings (cuffs,
  the hem) a little: what it has more of in length stacks above them instead of sliding down. It falls from the
  bust instead of tucking under it and hangs and folds where it can. Let out evenly along its normals instead, it
  stood an even distance off the body all round, and a pair of shorts' legs passed through each other.

Each fit's moves are evened out over the cloth twice (`FIT_SMOOTH`), so no jitter of the simulation shows at its hems,
and kept in the garment's file as `_FIT_TIGHT`, `_FIT_RELAXED` and `_FIT_BAGGY`. The maker moves each point by its
fit's move before carrying it over the skin the sliders shape, so a fit holds on any build. An edge whose finish
hugs (an elastic, a rib) is still drawn in to the skin, so a baggy top with ribbed cuffs gathers at the wrist.

Each fit is worked out on the garment as one cloth: its panels' points along a seam are sewn together, and a piece
still apart after that (a dress's skirt, sewn on over the bodice's hem) is sewn to the nearest points of the rest
within 3 cm, by Blender's sewing springs, so the bodice and skirt let out together. The cloth is let out along
normals turned away from the body: a skirt's rings face in, and let out along them it went in under the bodice.
Skin-tight draws in only cloth standing more than 2.5 mm further off the skin than its gap, so a dress's skirt stays
out over its bodice where it's sewn on.

## What pants have sewn on

Pants in the jeans, trousers and cargo styles, and skirts in the jeans style (each style's `pieces` in the spec), have their pockets, fly, belt
loops and metal built on as they're cut (`realistic-cut.js` `sewOn`), not painted, so they follow every rise,
waistband shape, length, leg shape and fit.

- **Jeans:** scoop pockets in front, patch pockets behind, rivets, a metal button.
- **Trousers:** slant pockets in front (a straight opening from the band 11 cm out from the middle down to the side
  seam), welt pockets behind (a welt 2 cm tall across each opening's foot, its seams sunk either side), a flat
  button, no rivets; their picture is the plain seams (`plain`), their waistband `skirt_band`, their hem
  `blind_hem`.
- **Cargo:** slant pockets in front, patch pockets behind with a pointed flap and a snap, and a bellows pocket on
  the outside of each thigh, 16 cm round the leg and 20 cm deep from 3 cm under the crotch, filled out 1 cm at its
  middle (`puff`, easing in over 3.5 cm from its edges), with a flap over its top and a snap. A flap lies over its
  pocket, one layer more and as filled out (`over`). The jeans' topstitched picture and finishes.

What the jeans have: Their style picture, `denim-{rise}`, has only the seams, their
topstitching and the back yoke (`make_realistic.py` `_jeans(built=True)`, its yoke a little shallower).

- **Front pockets:** (a slant's is straight) a scoop from the band's lower edge 9.5 cm out from the middle, curving down and out as a quarter
  ellipse to the side seam about 7.5 cm under the band (`scoopKinds`: two fields measured along the cloth). The cloth
  inside it is the pocket's facing, cut free of the front along the curve and lying 0.8 mm under it, with a strip
  1.4 cm wide running on under the front so nothing shows through. The front's edge along the curve is finished
  (`pocket_edge`, two rows of topstitching) and stands 1.8 mm off the facing, easing off over 2.5 cm (`lip`). The
  opening's ends are tacked shut over 1.2 cm.
- **Back pockets, the fly and belt loops:** copies of the cloth under them, lifted onto its outside when worn over
  as many layers as are under them (`raise`), each with its own edge (`patch_pocket`, `fly`, `belt_loop`). The back
  pockets are pentagons, their top 4.7 cm under the band's lower edge behind at every rise, so they sit as far
  from the waistline on high-, mid- and low-rise pants alike, 12.5 cm deep, shorter only where their point would
  reach more than 2.5 cm under the crotch's landmark, into the fold under the buttocks. The fly is a J 3.6 cm
  wide on the left front, 13 cm long, shorter where the crotch is near the band. Five loops: at the middle behind, either side behind, either
  side in front. A loop's top is sewn to the band's top edge.
- **Metal** (`realistic-metal.js`): a modelled button on the band at the middle in front, a rivet at each end of
  each front pocket's opening and a zip's pull under the band beside the fly, each set on its point of the cloth
  (`anchor`), weighted as that point, as one mesh (`cloth-<garment>-metal`, no outline in a toon look). It's hidden
  where a garment over it covers its point, as the cloth under it is, and a saved file keeps its shine. Its colour
  is the Metal option's (`metal`, jeans, trousers and cargo pants and jeans skirts): brass and copper as made,
  silver, gold, antique brass, copper, gunmetal or black. A trousers' flat button is horn in each.
- Pieces may overlap (a flap over its pocket): each triangle has a bit for each piece it's in (`member`).
- The new points carry `raise`, `lip`, `puff` and `anchor` (button, rivet, zip, snap or flat button); their edges are numbered after the variant's own
  (`PIECE_EDGES`), and `variant.finishes` lists every edge's finish in that order.

## Pockets, ragged hems and tears

- **Pockets** (an option shown only with the styles it changes, its `onlyWith`): front and back, front only, back
  only, or none. Its values change the style's `pieces` (`variantOf` merges them), and a style left with none has
  nothing sewn on.
- **A pressed crease** (the Crease option, pants in the panelled, jeans, trousers and cargo styles): down the
  middle of each leg, in front from 11 cm over the crotch's landmark (fading in over 5 cm) to the hem, behind from
  6 cm under it. Each point carries how far round its leg it is from the line straight in front of and behind the
  leg's middle (the legs' table), and how much of each crease there is there (`crease`; `creasesOf`); the picture
  draws a sharp fold 1.3 mm high on the line. It falls away over 7 mm either side and is shaded beside it
  (`creased`). The tailored and plaid trousers are pressed.
- **Ragged hems** (a look's realWear `bottom.ragged`): the legs' or a skirt's hem cut 3 mm up and down from its
  line in uneven waves (`realistic-cut.js` `RAGGED`, `raggedWave`), finished `frayed`: loose pale threads 2 to 7 mm
  long hanging from it, gaps between them (`realistic-finish.js`). Its band is the cloth's own colour, not darker.
- **Tears** (a look's realWear `bottom.tears`, pants only: `TEAR_SPOTS`): each knee, the front, side and back of
  each thigh, and low on each buttock under the back pocket. Each point near one carries where it is on it (`tear`:
  round and up from its middle, which one; `tearsOf`), and the picture draws a hole with a ragged edge, pale weft
  threads across it every 2.8 mm (some broken) and a fringe of loose threads round it (`torn`). Under a tear's
  middle the skin stays drawn, and what's worn under (`kit.torn`, `shown`; not filled in as a patch the garment
  covers all round). Each tear can be changed on its own (a tears entry `{ spot, kind, wide, high, up, across }`;
  its place's name alone is one as made: `tearOf`): its kind (`TEAR_KINDS`: threads across, open, worn thin, its
  weft threads all there with small gaps the skin shows through), its width and length (half to twice its place's)
  and where in its place it is, up to 4 cm up or down and across (out from the legs' middle in front, behind and over
  a buttock; back at a side).
- **Frayed drawing** (`realistic-clothes.js` `withDetail` `frayed`): a pixel of the picture clearer than half isn't
  drawn, one between that and 0.9 is a loose thread, pale as denim's weft. It's read from the picture itself
  (`textureLod`), not its smaller copies, which from a little way off blended a worn patch's threads, gaps and
  faded cloth into one in-between clearness, all of it drawn as thread.
- **Saved** (`exporter.js` `frayedPicture`): a frayed garment's look is baked into one picture on its second
  texture coordinates, 1024 pixels across (its fabric, its colours, its stitching's shade and thread, its loose
  threads pale, its holes clear; its cloth and trim into the one picture), and its material uses it with glTF's
  alpha mask, so a .glb and a .vrm show its tears and frayed hems. A VRM with the toon look gets it in the part's one
  colour but for its threads, pale, the material white so nothing tints them and its shade colour a share of that
  colour (MToon's shade is it times the picture), on its first texture coordinates (made the picture's layout, its weave
  left off): MToon reads its colour picture by those only, and read by the fabric's repeating ones, the picture's
  holes fell all over the legs. About a megabyte a frayed garment. Checked by saving a .glb, a .vrm and a toon .vrm
  on the motions page (`save=1`, `save=vrm`) and opening each on the check page.

## Garments that aren't families yet

The bra, T-shirt and joggers are each one fixed garment, built with their own hems. They're listed in
the spec as families with no edges and no options. Converting one means rebuilding it at its fullest without hems
and giving it edges and options. The T-shirt and joggers (the character's own) stay as they are.
