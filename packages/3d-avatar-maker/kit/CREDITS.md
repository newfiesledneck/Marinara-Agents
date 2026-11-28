# The kit

The files the maker loads to build an avatar, served by the Engine as package assets
(`contributions.assets.paths`). Everything here is public domain (CC0 1.0 Universal,
https://creativecommons.org/publicdomain/zero/1.0/): no credit is required, and an avatar made from these
files may be used and shared freely. This note is a courtesy.

The kit began as a copy of Wanderworld's (`packages/wanderworld/kit`, version 0.7.62) and is this package's
own from there. A `.pack.png` is a packed kit file, not a picture: `src/packed.js` says what's in one.

## The Realistic body: from Vitruvian (CC0), adapted in Blender by ThatOneCan

Vitruvian for CharMorph (https://github.com/Upliner/CharMorph-Vitruvian) is public domain (CC0 1.0): by Sean
Buckley (shape, morphs, face shapes, UVs, textures, rigging), on Antonia Polygon by Olaf Delgado-Friedrichs
(the original figure and its topology, released by its author as CC0), with SirMaxim (skin look-up table),
Upliner (the original Antonia rigging), AgentA1CR (node help, eyebrow conversion), Benjamin McDonnell
(feedback) and Mindfront (the original eyebrow geometry). Its files are read as data by
`assets/scripts/make_realistic.py`; CharMorph itself is neither run nor copied.

- `avatar/realistic-body.pack.png`: the body on the maker's bones (the character's own game-rig weights,
  gathered onto them, with the hips and thighs weighted as the Vitruvian Project has them), its face's moves
  (mixes of the character's face shapes chosen by ThatOneCan), its shape sliders (the character's morphs), and
  the Vitruvian Project's eyelashes (`make_realistic.py` `project_parts`). The Vitruvian Project
  (https://withinamnesia.itch.io/vitruvian-project-cc0) is the same character rigged and groomed for Blender,
  public domain (CC0 1.0); its file is read as data.
- `avatar/realistic-brows-01.pack.png` to `-14`: the character's fourteen brow styles (Mindfront's), each hair
  turned into a narrow ribbon.
- `avatar/realistic-skin-<part>-light.webp`, `-dark.webp`, `-normal.webp`, `-rough.webp`,
  `realistic-eye.webp`, `realistic-mouth.webp`: the character's textures at a
  browser's size; the normal maps made from its height maps.
- `avatar/realistic-eyes.webp`: 25 irises in one picture. The first 24 are the middles of the eye pictures in
  `avatar/avatar-eyes.webp` (MakeHuman's nine and the community's, credited below); the last is the
  character's own iris with its colour taken out, which the maker lays a colour on. The torso and legs also come with
  underwear painted on by ThatOneCan (`-female`: cheeky panties and a strapless bra; `-male`: boxer briefs).
- `avatar/realistic-paint-<what>.webp`: where makeup, lipstick, stubble and nail colour go on the skin, made by
  ThatOneCan (`make_realistic.py` `write_paints`; CC0) from the character's own marks: its lips, where its
  beard grows, how its lids move in a blink, and its nails' own patches of the skin's picture.
- `avatar/realistic-hair-buzz.pack.png`, `-crop`, `-pixie`, `-side_part`, `-undercut`, `-mohawk`, `-afro`,
  `-curly`, `-lob`, `-fringe`, `-wavy`, `-ponytail`, `-low_ponytail`, `-braid`, `-bun`, `-twin_tails`, and each
  one's `-scalp.webp`: strand hair styles grown on the character's scalp by ThatOneCan (`assets/scripts/groom.py`,
  the recipes in `make_realistic.py` `GROOMED`; CC0). None of the character's own hair is in them.
- `avatar/realistic-beard-short.pack.png`, `-full`, `-long`, `-goatee`, `-moustache`, `-walrus`, `-chin_curtain`,
  `-mutton_chops`, and each one's `-skin.webp`: strand beards grown on the character's beard mask by ThatOneCan
  (`assets/scripts/groom.py`, the recipes in `make_realistic.py` `GROOMED_BEARDS`; CC0).
- `avatar/realistic-hair-bob.pack.png`, `-slicked`, `-back`, `-eve`: four of the character's strand hair
  styles, each strand turned into a narrow ribbon; and `avatar/realistic-hair-<style>-scalp.webp`, where the
  scalp lies under each, which the maker paints in the hair's colour.
- `avatar/realistic-cloth-bra.pack.png`, `-panties`, `-tank_top`, `-crop_top`, `-minidress`, `-pants`,
  `-miniskirt`: clothes cut and fitted on the character's shape by ThatOneCan (`assets/scripts/tailor.py`, the
  recipes in `make_realistic.py` `GARMENTS`; CC0; the pants built at their fullest, for the maker to cut), and
  their detail pictures, `avatar/realistic-cloth-<name>-detail.webp` and `-<name>-<style>-detail.webp`: seams,
  stitching, pockets, yokes and rivets drawn by ThatOneCan (`assets/scripts/detail.py`; CC0).
- `avatar/realistic-cloth-tshirt.pack.png`, `-joggers`: the character's own shirt and pants (its `assets/Shirt.blend`
  and `Pants.blend`, by Hope; CC0), made lighter and given texture coordinates in metres by ThatOneCan.

## Fabrics (CC0)

`avatar/realistic-fabric-<name>.webp`: each fabric's colour, normal and roughness maps side by side, made smaller,
the colour turned to its weave's grey (and, for the cut-out ones, how solid it is put in its alpha) by ThatOneCan
(`make_realistic.py` `write_fabrics`). From, by name (`src/realistic-garments.json` `fabrics`):

- [Poly Haven](https://polyhaven.com) (CC0: "Our assets are all licensed as CC0"): `jersey` cotton_jersey,
  `stretch` bi_stretch, `satin` crepe_satin, `denim` denim_fabric_03, `leather` leather_white, `fleece`
  jogging_melange, `scuba` scuba_suede, `georgette` crepe_georgette.
- [ambientCG](https://ambientcg.com) (CC0 1.0): `denim_raw` Fabric069, `denim_twill` Fabric077, `sport` Fabric070,
  `chunky_knit` Fabric068, `wool_loop` Fabric085, `check` Fabric087, `leather_smooth` Leather026,
  `leather_pebbled` Leather031.
- [3dtextures.me](https://3dtextures.me) (CC0): `lace` Lace_001, `fishnet` Fabric_Lace_007, `net_lace`
  Fabric_Lace_016, `lace_sheer` Fabric_Lace_036, `stretch_knit` Fabric_Knitted_004, `sport_mesh` Fabric_Mesh_002.
- [TextureCan](https://www.texturecan.com) (CC0 1.0): `fine_knit` fabric_0019, `sweater` fabric_0035.
- [cgbookcase](https://www.cgbookcase.com) (CC0): `denim_washed` Jeans 01, `tulle` Tulle 01 Small.

## From MakeHuman (CC0), fitted in Blender by ThatOneCan

MakeHuman's hm08 base mesh, morph targets and system assets are public domain (CC0 1.0). They are read as
data by this repository's own scripts; MakeHuman itself is neither run nor copied.

- `avatar/avatar-male.pack.png`, `avatar/avatar-female.pack.png` and their pictures (`avatar-<sex>.webp`,
  `avatar-<sex>-<n>.webp`): the bodies' base mesh and shapes, adapted with `assets/scripts/make_avatar.py`.
- `avatar/avatar-<sex>-skin-<age>-<ethnicity>.webp`, `avatar/avatar-eyes.webp`, and the brow and lash
  styles in the bodies: MakeHuman's skins, eyes, eyebrows and eyelashes.
- `avatar/avatar-female-skin-light.webp`: MakeHuman's second young light skin (young_caucasian_female2).
- In the bodies: the face's moves (blinks, mouth shapes and feelings), each a mix of MakeHuman's
  expression unit targets chosen by ThatOneCan; MakeHuman's teeth (teeth_base) and tongue (tongue01), and
  their pictures, shaded darker towards the back of the mouth, in the bodies' mouth picture.
- In `avatar/avatar-hair-short.pack.png` and `avatar-hair-long.pack.png`: the short, slicked, crop, fringe,
  curly, bob, bob angled, long, ponytail and braid hair styles (`make_mh_hair.py`).
- In `wardrobe/avatar-outfits-<group>.pack.png`: the modern clothes (`make_mh_clothes.py`): the tee, long
  tee, longsleeve tee, denim shirt, plaid shirt, jacket, suit jacket, suit trousers, jeans, jeans dark,
  overalls, workwear, female tee, female loose tee, female sport top, female blazer, female jeans, female
  leggings, female shorts, female skirt, fedora, fedora cocked, shoes black, shoes brown, boots black,
  trainers white, trainers blue and trainers worn.

## From MakeHuman community packs (CC0), used as data

Items from the MakeHuman community asset packs, each CC0 by its pack catalogue and its own files
(`docs/MAKEHUMAN-PACKS.md` lists each item checked). No credit is required; the authors are named as thanks.

- In the bodies' files, as one-way face and body sliders (`make_avatar.py` FACE_DETAIL, BODY_DETAIL): cheek, ear,
  nose, hand and arm shapes by Elvaerwyn, jujube, habanero, RehmanPolanski and Mindfront.
- `avatar/avatar-<sex>-skin-<name>.webp`: skins by skalldyrssuppe, onlytheghosts, toigo, flower-angel, ken1138
  and Mindfront (`make_avatar.py` COMMUNITY_SKINS names each).
- In `wardrobe/avatar-outfits-hands.pack.png` and `-feet.pack.png`: the short, medium and long fingernails and the
  toenails, Mindfront's (bodyparts04_cc0), fitted to the bodies in Blender by ThatOneCan (`make_mh_clothes.py`).
- In the bodies' files: brow styles 13–16 and lash styles 5–6, Mindfront's strand brows and lashes (eyebrows01_cc0,
  eyelashes01_cc0) baked in Blender by ThatOneCan onto MakeHuman's eyebrow009 and eyelashes02 cards (`bake_brows.py`).
- In `avatar/avatar-eyes.webp`, after MakeHuman's nine: eye pictures by bobby_03, Mindfront, Nyloseth, Hatshj and
  spamrakuen (`make_avatar.py` COMMUNITY_EYES).
- In `avatar/avatar-hair-bobs.pack.png`: the blunt, curled-under and inverted bobs, each with and without a
  fringe, MargaretToigo's (hair01_cc0: toigo_blunt_bob, toigo_curled_under_bob, toigo_inverted_bob and their
  `_with_bangs`), fitted to the bodies in Blender by ThatOneCan (`make_mh_hair.py`), the fringes tucked under at
  the crown.

## Made in Blender by ThatOneCan (CC0)

Released as CC0 1.0 by their maker.

- In the bodies' files (`make_avatar.py`): the races' shapes (dwarf, halfling, gnome, elf, half-orc,
  tiefling), the tusks, horns, the tiefling's tail, the eyeballs, the underwear styles, the finger bones
  and weights.
- The facial hair in the bodies' files (`make_avatar.py`, its strand picture by `wwavatar.py`): six beards
  (short and boxed, full, long, a dwarf's with braids, a goatee with a moustache, mutton chops) and the
  moustache, rebuilt as cards of strands fanned along the face, and the picture of locks they're cut from. The face
  and body sliders' shapes are MakeHuman's targets (CC0), chosen and paired by ThatOneCan.
- `avatar/avatar-<sex>-masks.png`: where the lips are in the skin picture, made from the bodies by
  `scripts/build-3d-avatar-maker-masks.mjs`.
- `avatar/avatar-<sex>-hair-masks-<n>.png`: where each facial hair style grows, where the kit's hair styles
  lie on the scalp, and stubble's full beard, in the skin picture, made by the same script from the bodies'
  beards and the kit's hair styles.
- `avatar/avatar-makeup-masks.png`: where the eyeshadow, eyeliner and blush go in the skin picture, made by
  the same script from where toigo's made-up skins (CC0) differ from the plain skins they were painted on.
- In the hair files (`make_hair.py`): the parted, buns, shaved and mohawk hair styles.
- In the wardrobe files (`make_outfit.py`, `make_outfit2.py`): the shirt, t shirt, tank top, crop top,
  blouse, bikini top, tunic, vest, corset, gambeson, dress, gown, robe, one piece swimsuit, cloak, long
  coat, trousers, leggings, shorts, skirt, short skirt, pleated skirt, loincloth, swim trunks, bikini
  bottom, boots, tall boots, shoes, sandals, gloves, hood, scarf, circlet, apron, belt pouches, chainmail,
  scale mail, brigandine, leather armour, bikini armour, barbarian harness, plate cuirass, pauldrons,
  bracers, gauntlets, tassets, greaves, sabatons, helm and full helm.

The models these are packed from are in `packages/3d-avatar-maker/assets/models/`.

## Animations from Quaternius (CC0)

The preview's recorded animations (`src/clips/ual.json`, made by `scripts/build-3d-avatar-maker-clips.mjs`) are
clips from Quaternius's Universal Animation Library and Universal Animation Library 2 (quaternius.com), each
CC0 1.0 by its library's own licence file. They're in the maker's code rather than the kit, and play in the
preview only: no saved file carries them. No credit is required; Quaternius is named as thanks.
