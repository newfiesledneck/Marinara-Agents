# The kit

The files the maker loads to build an avatar, served by the Engine as package assets
(`contributions.assets.paths`). Everything here is public domain (CC0 1.0 Universal,
https://creativecommons.org/publicdomain/zero/1.0/): no credit is required, and an avatar made from these
files may be used and shared freely. This note is a courtesy.

The kit began as a copy of Wanderworld's (`packages/wanderworld/kit`, version 0.7.62) and is this package's
own from there. A `.pack.png` is a packed kit file, not a picture: `src/packed.js` says what's in one. The
MakeHuman bodies' files, and their clothes, were retired in 0.1.38 (the git history has them, with their
credits, up to commit `bfae62064`).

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
  `assets/textures/avatar` (MakeHuman's nine and the community's, credited below); the last is the character's
  own iris with its colour taken out, which the maker lays a colour on. The torso and legs also come with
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
- `avatar/realistic-cloth-bra.pack.png`, `-panties`, `-top`, `-pants`, `-skirt-straight`, `-skirt-aline`,
  `-skirt-pleated`, `-dress-straight`, `-dress-aline`, `-dress-pleated`, `-outer`: clothes cut and fitted on the character's
  shape by ThatOneCan (`assets/scripts/tailor.py`, the recipes in `make_realistic.py` `GARMENTS`; CC0; the tops,
  pants, skirts, dresses and outerwear built
  at their fullest, for the maker to cut; the outerwear's hoods, up and down, made beside it), and
  their detail pictures, `avatar/realistic-cloth-<name>-detail.webp` and `-<name>-<style>-detail.webp`: seams,
  stitching, pockets, yokes and rivets drawn by ThatOneCan (`assets/scripts/detail.py`; CC0).
- `avatar/realistic-cloth-tshirt.pack.png`, `-joggers`: the character's own shirt and pants (its `assets/Shirt.blend`
  and `Pants.blend`, by Hope; CC0), made lighter and given texture coordinates in metres by ThatOneCan.
- `avatar/realistic-parts.pack.png` and `avatar/realistic-parts.webp`: horns, tusks and a tail made in Blender for
  the character's head and hips by ThatOneCan (`make_realistic.py` `make_parts`; CC0), and their grain picture.

## Fabrics (CC0)

`avatar/realistic-fabric-<name>.webp`: each fabric's colour, normal and roughness maps side by side, made smaller,
the colour turned to its weave's grey (and, for the cut-out ones, how solid it is put in its alpha) by ThatOneCan
(`make_realistic.py` `write_fabrics`). From, by name (`src/realistic-garments.json` `fabrics`):

- [Poly Haven](https://polyhaven.com) (CC0: "Our assets are all licensed as CC0"): `jersey` cotton_jersey,
  `stretch` bi_stretch, `satin` crepe_satin, `denim` denim_fabric_03, `leather` leather_white, `fleece`
  jogging_melange, `scuba` scuba_suede, `georgette` crepe_georgette, `suiting` poly_wool_herringbone,
  `suiting_fine` terlenka, `twill` denim_fabric_05 (its weave's light and dark toned down).
- [ambientCG](https://ambientcg.com) (CC0 1.0): `denim_raw` Fabric069, `denim_twill` Fabric077, `sport` Fabric070,
  `chunky_knit` Fabric068, `wool_loop` Fabric085, `check` Fabric087, `leather_smooth` Leather026,
  `leather_pebbled` Leather031.
- [3dtextures.me](https://3dtextures.me) (CC0): `lace` Lace_001, `fishnet` Fabric_Lace_007, `net_lace`
  Fabric_Lace_016, `lace_sheer` Fabric_Lace_036, `stretch_knit` Fabric_Knitted_004, `sport_mesh` Fabric_Mesh_002.
- [TextureCan](https://www.texturecan.com) (CC0 1.0): `fine_knit` fabric_0019, `nylon` fabric_0019 (finer,
  its weave's light and dark toned down), `sweater` fabric_0035.
- [cgbookcase](https://www.cgbookcase.com) (CC0): `denim_washed` Jeans 01, `tulle` Tulle 01 Small.

## The eye pictures: from MakeHuman (CC0), used as data

MakeHuman's eye pictures, and those of its community asset packs, are public domain (CC0 1.0), each by its pack
catalogue and its own files (`docs/MAKEHUMAN-PACKS.md` lists each item checked). They are read as data;
MakeHuman itself is neither run nor copied. In `avatar/realistic-eyes.webp`: MakeHuman's nine, then eye pictures
by bobby_03, Mindfront, Nyloseth, Hatshj and spamrakuen. No credit is required; the authors are named as thanks.

## Animations from Quaternius (CC0)

The preview's recorded animations (`src/clips/ual.json`, made by `scripts/build-3d-avatar-maker-clips.mjs`) are
clips from Quaternius's Universal Animation Library and Universal Animation Library 2 (quaternius.com), each
CC0 1.0 by its library's own licence file. They're in the maker's code rather than the kit, and play in the
preview only: no saved file carries them. No credit is required; Quaternius is named as thanks.
