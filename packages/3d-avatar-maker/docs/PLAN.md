# 3D Avatar Maker: the plan

A Home tab app where a user builds a 3D avatar for a character or persona and uses it with the Engine's
3D Avatars agent, with no other software. Decided with ThatOneCan on 2026-11-22; the investigation behind
it is `avatar-maker-investigation.md` in the shared notes folder.

## Decisions

- A new package, `3d-avatar-maker`, named "3D Avatar Maker" for now, on its own Home tab.
- It began from Wanderworld's avatar and keeps its own copy of the code, models, Blender scripts and kit
  files. Nothing here changes Wanderworld, and Wanderworld keeps its copy until this project is proven.
- Humans only for now (male and female, the eight races). No anthro bodies yet.
- Styles: semi-real (what the kit is) and anime first.
- The user saves a file and imports it under 3D Avatars themselves. No direct upload for now.
- Two files to save: GLB and VRM.
- Parts made in Blender by ThatOneCan are released as CC0, like the MakeHuman base, so a saved avatar can
  be shared freely.
- It must work without AI. "Generate avatar" (from a description, or from a portrait with a model that can
  see pictures) is an extra the user turns on.
- Released like Wanderworld: `feat/3d-avatar-maker`, +0.0.01 a build with a two-digit last part, tested
  through the shared `quartermaster-dev-catalog`; no issue or pull request until asked.

## Built (0.1.00)

- The workspace: branch `feat/3d-avatar-maker` in its own worktree, cut from `feat/wanderworld` at 0.7.62.
- `src/`: the kit reader (`kitfiles.js`, `packed.js`), the builder (`avatar.js`, `looks.js`), poses
  (`figure.js`), the 3D view (`stage.js`), the controls (`panel.js`), saving and opening (`exporter.js`),
  and the tab itself (`main.js`).
- The maker's tabs: Start, Body, Face, Skin and eyes, Hair, Clothes, Save. Drafts kept per character or
  persona in the browser.
- GLB export with only what's drawn, standard materials, pictures inside, and the look stored in the file
  so it opens again. Opening a look file, a saved avatar, or a Wanderworld look.
- `dev/`: a test page, a check page that loads a saved file the way the Engine does, and the page that
  makes the icon, cover and banner.
- `tests/3d-avatar-maker.regression.mjs`.

Checked: a saved dwarf in plate armour (8.5 MB) loads on the check page with 22 of 22 body bones found and
poses with its arms lowered. Not yet checked in a real Engine.

## Built (0.1.01)

- Nails are shells of their own on every finger and toe (`make_avatar.py` `nail_plates`), placed on each
  digit's last segment from its joints, coloured as one part. The faces MakeHuman drew nails as are skin.
- 46 face sliders in eight foldable groups (eyes, brows, nose, mouth, jaw and chin, cheeks, ears, forehead
  and head) and 15 body sliders (arms, legs, torso and hips, her bust), each a pair of MakeHuman CC0 targets
  (`FACE_DETAIL`, `BODY_DETAIL`, `BREAST_DETAIL`; looks.js the same names), with ready-made shapes for each
  group (`FACE_PRESETS`).
- Races are presets on one body: six race sliders anyone can mix, a race choice that sets them with height,
  limbs and usual extras (`racePreset`), wider height and limb ranges. Horns, tusks, a tail and beards are
  accessories for anyone. Older looks naming a race open as before.
- An "Anime proportions" style preset on the same head (`STYLES`).
- The model carries the new keys on the skin and eyes only; the maker carries them onto brows, lashes,
  beards, underwear, hair and clothes from the skin. This kept the model files near 50 MB (they reached
  85 MB with every key on every piece).
- Lip colour is painted through a mask in the skin picture (`src/skin.js`), for a clean edge.

## Built (0.1.02)

- The MakeHuman community packs the user downloaded were checked item by item (`docs/MAKEHUMAN-PACKS.md`:
  what's used, what's left out and why, every item's licence and author). The packs are read from
  `_planning/Wanderworld asset packs/MakeHuman/extracted/<pack>` (`MAKEHUMAN_PACKS` to move it); a target
  from one is named `pack:<pack>/<region>/<name>` (`wwavatar.target`).
- 29 one-way face and body sliders from community targets (cheeks, ears, nose, arms, hands), each only a
  `.hi` key. The finer anatomy ones (`detail_…`) start partly on in a new avatar (`NEUTRAL_LOOK`); presets
  and styles leave them alone.
- 23 community skins, one picture each at its own age (`COMMUNITY_SKINS`, `skinsFor(sex)`, `skinPicture`); 21 since 0.1.05.
  A skin only one body has opens on the other as MakeHuman's light skin.
- 15 community eye pictures (realistic, cat's eyes, reptile, dragon, a trial anime one): the eye atlas is
  5 × 5 now (`EYE_GRID`). `make_avatar.py -- eyes` rebuilds the eye pictures alone.
- Nails are Mindfront's, fitted as pieces (`make_mh_clothes.py`, slots `nails` and `toenails`, `NAIL_SLOTS` in
  looks.js): short, medium, long or none, and toenails on or off, on the Skin tab; the nail colour dyes them;
  gloves hide the fingernails, shoes the toenails. They bend with the finger bones (`wwmhclo` now rigs them).
  The old nail shells are off (`NAIL_SHELLS`).
- Brow styles 13–16 and lash styles 5–6: Mindfront's strand brows and lashes baked onto MakeHuman's cards at
  build time (`bake_brows.py`, `HAIR_STYLES`); the hair texture grew to 4 × 6 squares.
- The plan for community clothes (themed asset packs the maker finds through
  `/api/capability-packages/installed`) is in the shared notes (`avatar-asset-packs-plan.md`); not built yet.

## Built (0.1.03)

- Wardrobe packs (`src/packs.js`): staging-only packages `3d-avatar-maker-wardrobe-<theme>` with an
  `avatar-pack.json` index and bundles in the kit's outfit format. The maker lists them through
  `/api/capability-packages/installed`, reads each index as untrusted data (`readPack`: only its own slots,
  parts and hide words, the body revision `BODY_REVISION`, declared bundles, CC-BY only with a credit), and
  adds the pieces to the Clothes tab (`addPieces`). Saved files carry CC-BY credits (`licenceNote`). The
  test page serves the repo's packs as if installed.
- The first two packs, all CC0: Everyday Women's Clothes (26 pieces, 8.9 MiB) and Everyday Men's Clothes and
  Suits (12 pieces, 4.2 MiB). One table (`assets/packs.json`) drives the fitting (`make_mh_packs.py`, reusing
  `make_mh_clothes.py`) and the build (`scripts/build-3d-avatar-maker-packs.mjs`, reusing the kit packer's
  `packOutfitPieces`). Left out: mindfront_kimono (fits badly), toigo_suit_with_jacket_and_bowtie (12.8k
  vertices).
- Next packs (from the plan note): accessories (needs face, ears, fingers and socks slots first),
  historical and fantasy, modern casual (both with CC-BY items, credited).

## Built (0.1.04)

- Five new slots (looks.js CLOTH_SLOTS): `face` (glasses, eye masks), `mouth` (a face mask), `ears`, `fingers`
  (rings) and `socks`. `COVERED_BY` says what a worn slot leaves off: gloves the fingernails and a ring, shoes
  and socks the toenails. A pack may hide the hair (`HIDE_WORDS`), as the kit's hats do.
- The Accessories pack, `3d-avatar-maker-wardrobe-accessories` 0.1.00, all CC0: six glasses, two eye masks, a
  medical mask, two earrings, two rings, three gloves, four socks, two hats (22 pieces, 5.0 MiB).
- Fitting options for small things (`make_mh_clothes.py`): `cut` keeps the pack's alpha as a cut-out (clear
  lenses, lace), `size` a smaller picture, `clearance` per piece (earrings and rings sit 0.5 mm off the skin;
  cloth's 2.5 mm squashed a pearl stud flat). Socks and gloves are fitted without lifting faces over the skin
  (`skin: false`): the body's separate toes and fingers threw a mitten-like sock's vertices into spikes.
- The packer keeps every triangle of glasses, earrings and rings (`WHOLE_SLOTS`), and the face's keys on what's
  worn on the face (`HEAD_SLOTS`).

## Built (0.1.05)

- A licence fix. The first review read only each item's `.mhclo` or `.mhmat`; reading every file of every
  item found 105 more with an AGPL-3 line, mostly in the `.obj` (`docs/MAKEHUMAN-PACKS.md`). Eight were in
  use and are out: the Mid-toned and Viking tattoos skins from the kit, and from the packs (each now 0.1.01)
  Cortu's cargo trousers, denim shorts and T-bar shoes, both culturalibre eye masks and the lightning
  earrings. A new pack item must pass the same every-file check.
- Two more packs, with no maker change: Historical and Fantasy Clothes (17 pieces, CC BY 4.0 and the CC0 monk's
  robe) and Modern Casual Clothes (34, CC BY 3.0 and 4.0). The pack builder writes each CC BY piece's credit
  (title, author, source, licence and the fitting) into `avatar-pack.json`, and the maker puts the credits of
  what's worn in a saved file. `wwmhclo.py` reads MakeClothes 2's `l_shear_*` lines where an item has no
  `x_scale` (six of Elvaerwyn's). Shoes the fitter wouldn't let hide the feet got `force: ["feet"]`, as the
  everyday ankle boots did.

## Built (0.1.06)

- VRM export (`exporter.js` `exportVrm`), VRM 1.0, beside the GLB on the Save tab. The writer is ours, on
  three's GLTFExporter:
  - **T-pose bind.** The figure goes into `figure.js tPose`, and that pose becomes the meshes' own: points
    moved where three draws them (`bakePose`), skeletons bound there. A tool that reads the bind pose
    (Blender, UniVRM) sees the T-pose too.
  - **Meshes at the top of the file, with no transform of their own.** three's loader moves a skinned mesh
    by its node's transform, which glTF says to ignore, so the root's offset and a dwarf's 0.87 scale would
    otherwise put three and other readers apart.
  - **`VRMC_vrm`.** It names every humanoid bone in `HUMANOID_BONES`, and its `meta` holds the author's terms
    (`vrmTerms`, `vrmMeta`: VRM's careful defaults, chosen under the Save tab's "The VRM's terms" and kept
    in the browser) plus the CC BY credits in `thirdPartyLicenses`. A CC BY piece forces
    `creditNotation: required`.
  - **`VRMC_springBone`.** A worn tail (bones `tail_01` to `tail_05`) swings on a spring with capsules on
    the thighs. Settings came from a sweep in three-vrm: a slight droop that settles in under half a second.
- There's no `lookAt` or `expressions` block yet. Both wait for the eye bones and the faces (items 2 and 3
  below); `addVrm` is where they go.
- The check page loads a `.vrm` the way the Engine's VRM renderer does (three-vrm's loader). The regression
  test loads each saved VRM with three-vrm and checks:
  - the bones are named, the arms rest level, and the model faces +Z;
  - every point sits where the file lists it, so the bind pose is the rest pose;
  - the tail springs;
  - the figure is unchanged afterwards.

## Built (0.1.07)

- **Face movement** (`make_avatar.py` FACE_MOVES): 13 shape keys named as VRM's expression presets, each a
  mix of MakeHuman's CC0 expression units.
  - The keys: `blink`, `blinkLeft`, `blinkRight`, the vowels `aa`, `ih`, `ou`, `ee`, `oh`, and `happy`,
    `angry`, `sad`, `relaxed`, `surprised`.
  - **Tuning.** The mixes were tuned from renders of each unit alone, then of the built model: textured,
    subdivided, sealed.
  - **Lips.** A key that parts the lips undoes `seal_lips` as far as OPENS says.
  - **Where the keys go.** Only the body and what's on the face carry them: brows, lashes, beards,
    moustaches and tusks. The underwear, horns and tail don't, which saved about 3 MB of model.
  - **Beards.** `keep_clear` pushes a face key only where the skin under the hair moves; a blink had jumped
    a dwarf beard's cheek hair a centimetre.
- **Teeth and tongue**, MakeHuman's own (CC0): fitted through their .mhclo to the base mesh's helpers, so
  `mouth-open` carries the lower teeth and the tongue down. They have a picture of their own (`mouth_texture`):
  MakeHuman's teeth and tongue pictures, three copies each from bright to dark. Each face takes the copy for
  how far back in the mouth it is, as nothing lights the inside of a mouth. The tusks keep `teeth`; the mouth
  is `mouth_teeth` and `tongue`.
- **Eye bones** `eye_l` and `eye_r` under the head, at each eyeball's centre, with the eyeballs on them.
  - **Sliders.** The packer's `jointMoves` moves them with the sliders that move the eyes.
  - **Head size.** The maker moves and grows them with the head (`avatar.js`).
  - **Saved file.** `HUMANOID_BONES` names them `leftEye` and `rightEye`.
- **The maker** (`src/face.js`):
  - **Keys.** The body keeps the face keys live as morph targets.
  - **Preview.** A Face list under the picture plays them: lively (blinks, and the eyes follow the camera
    with a glance aside now and then), talking, still, or one expression held. Reduced motion holds the face.
  - **Saving.** A saved file has them at rest.
- **The files.** A GLB carries the keys by name, which is what the 3D Avatars agent's GLB path reads. A VRM
  adds:
  - `expressions.preset` bound to them, the feelings easing a blink with `overrideBlink: blend`;
  - `lookAt` of type bone on the eye bones (20° sideways, 11° up, 14° down);
  - the eyes' humanoid bones.
- **Size.** The models are 69 MB (male) and 79 MB (female), from 54 and 65. The kit's body bundles each grew
  by about 1.5 MB.

## Built (0.1.08)

- **Hair movement** (`src/hair.js`), worked out in the maker from each style's mesh, so no model changed.
  - **Which styles.** `SWINGING_HAIR`: long, ponytail, braid, bob and angled bob. Short cuts stay rigid
    (their hair at the nape lies on the skin).
  - **The hang line.** Hair above it stays on the head: 3 cm under the eyes, 12 cm for the braid, which
    wraps round the head from the temple first.
  - **Sides and chains.** Below the line, each point is followed back up the mesh to the line. That gives
    how far along the hair it is and which of eight sides of the head it hangs from. A side with enough hair
    gets a chain of bones (`hair_<side>_0` to the tip) down the middle of its locks, each bone about 8 cm,
    five at most.
  - **Weights.** The points ease from their old weights onto the chains over 4 cm. They blend between
    neighbouring sides and along each chain.
  - **What a chain hangs from.** The bone the hanging hair followed most: the head for a bob or a ponytail,
    the upper chest for long hair and the braid. With nothing moving, it follows the body as before.
  - **Bigger or smaller heads.** Each point rests where its old weights put it: its place is moved for the
    new weights (`rigHair`), and the regression test checks this.
- **Springs** (`src/springs.js`), VRM 1.0's: the hair and a tail (whose spring moved here from the exporter).
  - **Settings.** Hair: stiffness 0.5, gravity 0.02, drag 0.3. Tuned in Node:
    - up to 5 cm of swing on long hair and 3.5 cm on a ponytail in the Moving pose;
    - about 1.5 cm of sag at rest;
    - settled within 1.5 s.
  - **Colliders.** Fitted to the body as shaped: a ball for the head, capsules along the neck, collarbones and
    upper arms, and capsules across the hips, waist, chest and back as deep as the body is there.
    `fitColliders` makes each a little smaller where a joint rests close. Where a lock rests on one anyway (on
    the shoulder), that spring leaves it out, so nothing is pushed while the avatar stands still, as built or
    in the T-pose.
  - **The file.** A VRM writes each spring with a collider group for what it meets. three-vrm reads them in
    the regression test and holds them at rest.
- **The maker** swings them with the same rules every frame, and a **Moving** pose (`figure.js movingPose`)
  turns the head now and then to show it. Reduced motion holds them at rest; changing the pose starts them
  from rest.

## Built (0.1.09)

- **Lip colour.** The lip faces reach 4 to 7 texels past the lips the skin pictures paint, and the mask was at
  full strength to their edge (and softened past it), so a picked colour spilled onto the skin round the
  mouth. The mask (`scripts/build-3d-avatar-maker-masks.mjs`) now fades the outer lips in from their edge,
  nothing for 1.5 texels and all of it from 6 in, and keeps the colour full where the lips meet.

## Built (0.1.10): bone-fixed accessories

The code for the community items still to come (objects, jewellery, horns, wings, tails and 29 hair styles).
No item is fitted yet; the packs that fill these slots come next.

- **Fixed to a bone.** A piece can move with one body bone alone: its `bone`, one of looks.js
  `PIECE_BONES` (the head, neck, spine, hips, collarbones and limbs; not the fingers, toes, eyes, tail or hair
  bones).
  - **At load** (`avatar.js` `fixedPart`), every point gets its whole weight on that bone, through the piece's
    own inverse bind matrix for it (the body's, if the piece has none). It rests exactly where it was fitted
    and never bends.
  - **Head size.** A bigger head grows it as it grows the hair and eyes, through the bone's stretch.
  - **Shape keys** move it as one, by the average of how they move its points (`rigid`). It follows a higher
    brow or a bigger hand and keeps its shape.
  - **Where it's said.** A kit piece takes `bone` from its model's extras, a pack piece from its index.
- **New slots** (looks.js `CLOTH_SLOTS`): horns or antlers, necklace, on the back (wings, a backpack, a slung
  guitar), wrists, belly, at the hip, tail, ankles, and the right and left hand.
  - **Slot bones** (`boneOf`): a hand's pieces are fixed to `hand_r` or `hand_l`, horns to `Head`, unless a
    piece names another bone.
  - **What covers what** (`COVERED_BY`): gloves and bracers hide the wrists, socks and greaves the ankles, a
    scarf the necklace, a one-piece outfit, a breastplate or an apron the belly, and anything on the head the
    horns.
  - **Tails.** The race tail on the Face tab is separate from this slot and keeps its spring bones.
- **Hair from packs.** A pack's index may list `hair` styles (`packs.js` `readHair`). Each has a label, its
  bodies, a bundle of its own in the kit's hair bundle format, an author, a licence and a credit. An optional
  `swing` (metres below the eyes where its locks leave the head, at most 0.3) gives it chains (`hair.js`
  `swingOf`). The Hair tab offers the styles beside the kit's and names each one's pack and maker. A CC BY
  style's credit goes into a saved file as a piece's does (`looks.js` `packCredits`).
- **The pack contract** is still `format: 1`. `bone` and `hair` are optional, so the packs built before read
  as they did. The builder writes `bone` from `assets/packs.json` (else the model's extras) and a pack's
  `hair` from its models `avatar-hair-<style>.glb`, a bundle `hair/<style>.pack.png` for each style. The
  kit's builder and the packs' share the hair packing (`packHairStyles`).
- **Looks outlast an uninstalled pack.**
  - **Kept.** `checkLook` keeps a well-formed piece id or hair style that no installed pack has, at most one
    for each slot, with its colours. `fromPacks` records each pack piece's and style's pack and label.
  - **Said.** Such a piece isn't worn. The preview, the Clothes tab and the Hair tab say what isn't shown and
    which pack to install again, and the Clothes tab can take it out of the look. Once the pack is installed
    again, it's worn.
  - **Saved.** Drafts and look files keep it. A saved GLB or VRM has only what's worn (`wornLook`), and an AI
    design keeps only what's there.
- **Checked** in the regression test, with a test pack made from the kit's own gloves, helm and long hair:
  - pieces fixed to the hand, head and upper back keep their shape to a ten-thousandth of a millimetre as the
    arm, fingers, back and head turn, while the same gloves unfixed bend by 25 cm;
  - a fixed piece rests where it was fitted and grows with a bigger head;
  - readPack and readHair take the new slots, bones and styles and refuse bad ones;
  - a look keeps its missing pieces and wears them once the pack is back;
  - a GLB and a VRM bind each fixed piece to its one bone, and three-vrm reads the VRM.

  The kit rebuilt byte for byte the same after the hair packing moved. A trial build of the Accessories pack
  with a `bone` and a hair style was read and worn by the maker (not committed).

## Wardrobe packs merged (packs only; the maker unchanged)

- Two packs instead of five: `3d-avatar-maker-wardrobe-clothes` 0.1.00 (178 garments, 62.3 MiB) and
  `3d-avatar-maker-wardrobe-accessories` 0.2.00 (45 pieces, 13.1 MiB). Every piece kept its id. The four
  merged-away packs left the catalog the way a package leaves it: their folders, store entries, guidance,
  covers and README rows are gone, `build-3d-avatar-maker-packs.mjs` drops a wardrobe pack's catalog entry once
  it isn't in `assets/packs.json`, and their old artifacts stay for installs that have them.
- 118 new pieces (103 garments, 15 accessories) after the remaining community clothes were tried, rendered and
  judged; `docs/MAKEHUMAN-PACKS.md` "The merge pass" lists each one kept and each one left out, and why.
- Later passes add hair styles, body parts and held objects to the Accessories pack.

## Built: skirts and dresses that hang and swing

Before this, a skirt or dress was skinned to the body, so each side followed its own leg. That left a crease
between the legs and bent the cloth with them. Now hanging cloth swings on chains of its own, as hair does,
worked out in the maker from each piece's mesh (`src/hair.js` `hangPlan`, shared with the hair). No model
changed.

- **Which pieces.** The kit's `HANGING_CLOTH`: the long, short and pleated skirts, the loincloth, the apron,
  the dress, the gown, the robe, the tunic's tails, the long coat and the cloak. A pack piece hangs if its
  index has `hang` (`packs.js` `readPack`, `-1` to `1.5`). The builder writes it from `assets/packs.json`,
  where 22 skirts, dresses, robes and a coat have one now. Trousers, leggings, shorts, overalls, shoes, the
  tight MakeHuman skirt and the denim skirt follow each leg as before.
- **The hang line.** `hang` is where the cloth leaves the body, as a share of the way from the hip joints
  down to the knees: 0 at the hips, 1 at the knees, below 0 above the hips. Skirts are at 0.1 to 0.25, a
  shift dress at 0.4, the monk's robe at 0.45 (it lies on the legs above that), and the cloak at -0.6, the
  middle of the back. Each value was read off how far the cloth stands from the skin at each height.
- **Sides and chains.** Below the line, each point is followed up the mesh to the line to find how far down
  the cloth it is. Its side is where it is round the hips, one of eight. (A skirt's rows of points are far
  apart, and paths across them drifted round, so following the side up the mesh gave lopsided chains.)
  Each side gets a chain of bones down its middle, about 12 cm a bone and six at most. They're named
  `cloth_<piece>_<side>_0` to the tip.
- **Weights.** Below the line, points ease from their two legs onto the chains over 8 cm. They blend
  between neighbouring sides and along each chain, so the front between the legs is one piece on the front
  chain. Cloth that moves mostly with the arms, a sleeve's cuff, stays as it was.
- **What a chain hangs from.** The hips, or the spine bone at the line (the cloak hangs from `spine_01`).
- **Longer legs.** Each point rests where its old weights put it, as the hair does on a bigger head.
- **Colliders** (`springs.js` `bodyColliders`, `cloth`). Each chain meets its own copies of the hips' and
  back's capsules and a capsule down each thigh and calf, fitted as the hair's are. A leg's capsule may
  shrink by half where cloth rests close to it, not a quarter, so a tight robe's sides stay out of the legs.
- **Settings** (`CLOTH_JOINT`). Stiffness 1, gravity 0.01, drag 0.35, hit radius 2 cm: stiffer than hair
  (0.5) and slowed more (0.3). A stiffer, slower trial (2 and 0.6) sagged no less for its weight and swung
  less as the hips turned.
- **The Moving pose** (`figure.js movingPose`) now turns the hips with the head and lifts each knee in turn
  in a small step, so the skirt swings. Its label says so. Reduced motion holds everything still.
- **The files.** A VRM writes each chain as a spring with its colliders, and three-vrm holds them at rest in
  the regression test. A GLB keeps the chains' bones and weights. The Engine's GLB path runs no springs, so
  there the cloth follows the hips and doesn't move out of the legs' way.

Measured in Node over ten seconds of the Moving pose, for every kit piece on both bodies and for each pack
piece given a `hang`:

- Rest is exact (0.002 mm), and every point's weights add up to one.
- No collider holds a joint at rest, as built or in the T-pose.
- Sag at rest is 0.1 to 0.7 cm.
- The swing is under 1.5 cm on the shortest mini skirts and his tunic's tails, 4 to 17 cm on most pieces,
  and up to 39 cm at a floor-length hem lifted by the knee.
- Everything settles within 0.8 s.
- No joint went deeper into a leg's capsule than at rest. The female monk's robe is the exception, at
  1.2 mm.

The regression test checks the same for every kit piece on both bodies. It also checks that trousers get
no chains, that a long-legged skirt rests where it was fitted, and that a VRM's dress springs meet the four
leg capsules. Renders of a skirt, the gown, the long coat, the cloak and the robe at moments of the Moving
pose are in the hand-over note.

## Built: a bust that moves

At the same time, and on the same springs: each breast has a spring bone, as VRoid models do, so the chest
sways a little as the body turns (`src/bust.js`), and since then the arms push it.

- **Who gets it.** Her body always. His only when his chest stands out in front of the breastbone as far as
  her bust does at its flattest (`BUST.least`, 1.6 cm). His chest is 0.8 cm as built and 1.3 cm at the
  fullest Chest slider. The half-orc slider with a full chest reaches 1.8 cm and gets one; no other slider
  mix tried did.
- **The bones.** `breast_l` and `breast_r` under the middle chest (`spine_02`), placed from the body as
  shaped. Each runs from 10 cm behind the middle of its breast's ball (below) to that middle, with a tip
  there. Each bone's own y axis points along it, so the preview can squash it along its own axes.
- **Weights.** Round each front, a share of a point's middle and upper chest weight (`spine_02` and
  `spine_03`) goes onto its side's bone: all of it within 3 cm, none past 8.5 cm, eased between, and eased
  out over the last 2 cm of the 7 cm behind the front. Before the arms could push it, only the upper chest's
  weight moved, which is a quarter of the breast's weight, so a pushed bone moved the skin a quarter as far.
  The middle chest is the bones' parent and carries most of the rest. With the bust at rest the body bends
  as before, except that the upper chest's share now turns with the middle chest when the two turn apart.
- **Room for the bone.** A point with four weights already gives up its smallest if that's under 0.05.
  Dropping more made a T-shirt sink 6 mm into the skin as the arms moved. If its smallest is larger, its two
  chest weights merge into one place and the bone takes the other. Before, such a point kept its weights.
  That was a third of the points in the middle of the share, and they tore from the rest once the bust was
  pushed a few centimetres.
- **Clothes follow.** Every piece but hair and bone-fixed pieces takes the share of the skin nearest it, so
  a top and the breast under it move together.
- **Settings** (`BUST_JOINT`). Stiffness 1.5, no gravity (it rests as shaped), drag 0.45. It sways about
  2 mm in the Moving pose (1.7 mm at Chest -0.5, 2.3 mm at Chest 1) and settles within a second, as before.

### The arms push it

Before, the bust met no colliders, so folded arms went into a large bust.

- **The ball** (`bust.js` `ballIn`). Each breast's spring tip has a hit radius: the ball the arms press on.
  It is fitted to the body as shaped. Of the balls round and behind the breast's front (a 1 cm grid, then a
  3 mm one about the best), each as big as reaches the nearest skin within 14 cm, it takes the one that
  leaves least room under the breast's own skin. The ball is under the skin everywhere, touching it at its
  nearest point: 3.3 cm at Chest -0.5, 3.7 cm as built and 5.4 cm at Chest 1. A first try with a larger
  ball, fitted as a dome over the chest, stood out of the skin below the breast. A forearm under it
  then turned the breast 50 degrees.
- **The colliders** (`springs.js` `bodyColliders`, `arms`). A capsule along each upper arm, forearm and hand
  (to the middle finger's second joint), as thick as half the skin is from the bone. They are fitted as the
  others are, and also in the relaxed pose, where the arms hang closest to the bust. None holds a ball at
  rest, as built, in the T-pose or relaxed.
- **What a VRM app does.** It runs the spring as written: the ball is pushed out of a capsule and the bone
  turns to follow it. So an arm under the bust pushes it up, and one at its side pushes it in towards the
  other. A press from the front, along the bone, slides the ball off sideways however far it must turn.
- **What the preview adds** (`springs.js` `squash`). An arm's push turns the breast only across its bone;
  the part of the push along the bone is left. The turn is held to 20 degrees (`TURN_MOST`). What still
  presses into the ball after that squashes the bone along its own axes: shorter by as much as it's pressed,
  from the side it's pressed on, and wider the other ways to keep its size (to half its length at most).
  So a hand on the chest flattens the breast under it, and it bulges round the palm. `figure.js` `restPose`
  puts the size back, so a file saved mid-animation is the same as one saved at rest.
- **Limits.** One ball can't fill the sides of a large breast. A hand tucked against its outer side (the
  arms-folded clip's) still goes 12 mm in as built and 24 to 29 mm at Chest 1, from 17 and 37 to 40 mm
  unpushed. The breast's sides move only as far as the ball does. Giving each breast more joints would need
  more weight places than the body's points have free.

Measured in Node over the arms-folded clip, from the arms' skin to the breasts' skin (points at least half
on the bust):

| Bust | Forearm in | Hand in | Ball pushed |
| --- | --- | --- | --- |
| As built | 0 mm (0 unpushed) | 12 mm (17) | 1.3 cm |
| Chest 1 | 4 mm | 24 mm (37) | 3.6 cm |
| Chest 1, high, pointed | 9 mm (26) | 29 mm (40) | 6.1 cm |

The regression test checks the same two busts as before:

- rest exact on the skin and the top, with whole weights;
- a few millimetres of sway, then settling;
- a T-shirt and a dress staying outside the skin as the bust sways;
- every breast meeting both arms' and hands' capsules, and none holding its ball at rest, in the T-pose or
  relaxed;
- in the arms-folded clip, on the same body bare: the bust pushed, the forearms within a centimetre of the
  breast's skin and at most half as deep as unpushed, and the hands less deep than unpushed;
- settled and unsquashed once the arms are lowered.

His chest has no bust as built or muscular, and one at the half-orc's full chest. A GLB keeps the bones. A
VRM writes each breast's hit radius and its group of arm capsules, and three-vrm holds the bust at rest
within 0.5 mm. Renders of arms folded under the bust, the arms-folded clip and a hand on the chest, before
and after, are in the hand-over note.

## Built: animations in the preview

- **The list.** An Animation list under the picture, beside the pose and Face lists, with Pause and Stop.
  - The 20 animations: standing at ease, looking around, talking with the hands, talking on a phone,
    walking on the spot (plain and smart), turning round, waving, dancing, celebrating, nodding yes,
    shaking the head no, arms folded, surprise, crying, drinking, sitting down and getting up, sitting on the
    ground, crouching and stretching.
  - Each option names what it does, and its tooltip says more.
  - Picking a pose stops the animation.
- **Recorded clips** (`src/clips/ual.json`, 486 KB, bundled into `client.js`). 24 clips from Quaternius's
  Universal Animation Library and Universal Animation Library 2, both CC0 (each library's License.txt says
  so).
  - **The build.** `scripts/build-3d-avatar-maker-clips.mjs` (begun as a copy of Wanderworld's) stores each
    humanoid bone's turn away from the library's T-pose, in model space, and the hips' movement in leg
    lengths. Each turn is three whole numbers, and most clips keep 12 frames a second.
  - **Our rig.** It is the same Unreal mannequin, so `recordedPose` turns each bone that far from where it
    stands in this body's own T-pose (the arms levelled from the A-pose), parent first, and moves the hips by
    the clip's offset times this body's leg.
  - **The legs.** This body's T-pose has its legs as built, the thighs angled out and the toes turned out; the
    library's point straight down, toes ahead. For the clips, the reference aims this body's thighs and shins
    along the library's (`legs` in the JSON) and turns its feet ahead, so the walk keeps its feet at hip width
    instead of twice that.
  - **The floor.** The lower foot is then put back on the floor, so any leg length stands on it.
  - **Standing at ease** (`STANDS`, `settle`). Every standing clip in both libraries shares one fighting stance:
    feet twice hip width, one well ahead, knees bent. For the idle and the motions that stand in it, each foot
    moves most of the way in under its hip and level with the other, the back foot turns nearer ahead, and the
    hips rise so the knees straighten. The idle's and the walk's elbows are straightened by half and two fifths
    (`ELBOWS`).
  - **Sequences.** A motion is a loop of clips (sit down, sit, talk, stand up, stand). A different clip eases
    in over 0.3 s; a loop repeated goes straight on. A quick drop (into the crouch and out of it) plays at
    0.6 speed, so long hair on its springs follows rather than flies up.
  - **Left out.** The backflip: it read well, but long hair on its soft springs flew straight up.
- **Hand-made where no clip fits** (waving and stretching, `POSES`), and for the turn:
  - Each hand-made motion is a function of time that returns where the hips, spine, head, arms and feet go.
  - `motionPose` puts it on the A-pose rig. Each arm is aimed and turned about itself so the elbow bends the
    right way. Each leg reaches its ankle with two-bone IK. The hips come down when a foot couldn't otherwise
    reach the floor.
  - The library's own turns go a quarter round and back, so "Turning round" is the walk mixed half with the
    idle, for small steps, while the whole figure turns once in 10 s on its hips. The camera stays put.
- **Starting and stopping** (`createMotionPlayer`).
  - Starting, changing or stopping eases over 0.45 s from the pose the figure was in. Each foot moves from
    where it stood to where it's going, so it doesn't slide into the floor.
  - The springs (hair, a tail, and the skirts and bust to come) run after the pose each frame, so they
    follow without a jump.
  - A new look while a motion plays goes on with it.
- **The face.** The Face list keeps working. While it's on Lively:
  - talking and the phone call move the mouth;
  - celebrating smiles;
  - surprise and crying show their feelings.
    Any other Face choice wins.
- **Views.** While an animation plays, the Face and Hand views follow the head or the left hand, easing
  after it. Whole body and Feet stay where they are.
- **Reduced motion.** Nothing moves on its own, as before. An animation plays only when the user picks one,
  and then plays whole with the hair swinging, as they asked for it.
- **Saving.**
  - `restPose` now puts each bone back in its place as well as its turn (the motions move the hips).
  - A file saved mid-motion is therefore the same, byte for byte, as one saved at rest.
  - `stage.js` and `main.js` got small hooks only.
  - `figure.js` exports `aimBone` and `turnInWorld`.
- **Checked** in the regression test. Three bodies: a woman, a short-legged dwarf with a big head, and a tall
  long-legged woman. Every motion runs 12 seconds on each, with the springs swinging:
  - no NaNs, and no bone past a limit;
  - a foot always on the floor, and none through it;
  - the knees bending the way knees bend, and the hand-made elbows the way elbows bend;
  - the hands never inside the hips at their widest;
  - back exactly at rest when stopped;
  - a GLB, and a VRM mid-crouch, the same as one saved at rest.
    Contact sheets of posed models rendered in Blender were looked over for broken joints, hands in the body
    and feet off the floor.

## Built: makeup of your own

The skin list had made-up copies of other skins: four on the female body (Light, natural make-up; Light,
make-up; Light, violet make-up; Bronzed, make-up) and three on the male (Light, eyeliner; Light, goth make-up;
Light, dark eye make-up), all MargaretToigo's (CC0). Their makeup couldn't be changed or worn on another skin.
Now makeup is painted on any skin, on either body.

- **Layers** (looks.js `MAKEUP_LAYERS`, the look's `makeup`): eyeshadow on the upper lids, eyeliner round both
  lids along the lashes, blush on the cheeks, each `{ colour, amount }` with amount 0 (none) to 1. The lipstick
  is the lip colour as before (`colours.lips`, multiplied over the lips through the 0.1.09 mask), with a
  strength of its own, `makeup.lipstick.amount` (missing: full), which mixes it with the lips it's on.
- **Masks** (`kit/avatar/avatar-makeup-masks.png`, one for both bodies; red eyeshadow, green eyeliner, blue
  blush), made by `scripts/build-3d-avatar-maker-masks.mjs` from the made-up skins themselves:
  - **Bases.** Toigo's made-up skins are MakeHuman's young light skins with their colours graded and makeup
    painted on: the women's on `young_caucasian_female2`, the men's on `young_caucasian_male`, the ginger one
    on Toigo's plain ginger. The script fits each grade (a 3 × 3 colour matrix and offset, by least squares,
    leaving out the most changed texels three times over), so the made-up skin differs from its graded base
    only where the makeup is.
  - **Regions.** The eyeliner skin's two biggest changes are the ovals round the eyes; on the mesh an oval is
    the rim of both lids. The women's skins add a crescent on the upper lid and one on each cheek. The
    dark-eyed men's smudge goes all round the eye, so the eyeshadow is the women's alone.
  - **Each mask** is the mean, over the skins that have it, of how far each texel went from its base towards
    the makeup's colour, so it's full where they agree. Specks are dropped and the edges softened (a 1-texel
    blur for the eyes, 5 for the blush, whose edge showed on the cheek at 2). The eyeshadow stays out of the oval's middle, the blush 6 texels or
    more from the eyes and 12 from the lips.
  - **Both bodies** share the skin layout, and renders of a test picture through the masks put the colours
    in the same places on each: the eyeliner round the lash line of both lids (a little wider on his lower
    lid, as Toigo's eyeliner skin has it), the eyeshadow on the upper lid, the blush on the cheekbones.
- **Painting** (`src/skin.js` `makeupTexel`): blush, then eyeshadow, then eyeliner, each painted over (the
  picture's colour moved towards the layer's by amount × mask). Fitted against the made-up skins, painting
  over matched them better than multiplying for every layer, and it lets a pale or bright colour show on any
  skin; the masks' soft edges and amounts below full let the skin's texture through. Only the 64-texel squares
  a mask touches are repainted. In Node there's no canvas, so the builder colours by vertex without makeup.
- **Presets** (`MAKEUP_PRESETS`): Natural, Classic, Violet, Bronzed, Eyeliner, Goth, Dark eyes. Each was
  fitted to its made-up skin: the colour and amount of each layer that bring the base plus the preset
  closest to it, the lips from the lips' core. The made-up skin's colour grade was taken out first, so a
  preset has the makeup's contrast with the skin and not Toigo's tone (fitted with the grade in, Natural's
  blush came out twice as strong as it looks). Bronzed was fitted as it is, as its base is a different
  painting. A layer that made it no closer is left off: the men's blush was only Toigo's grade.
- **The skins.** The seven made-up pictures left the kit, and MakeHuman's `young_caucasian_female2` came in
  as "Light, smooth" (female), the plain skin the women's were painted on (CC0; every file of it checked). It
  was made as `make_avatar.py` makes a 2048 skin, with the body's shading taken from the kit's other 2048
  female skins and their sources, as the bodies weren't rebuilt. `make_avatar.py` now lists it and not the
  made-up ones. The kit is 1.02 MB smaller (1.21 MB of pictures out; 141 KB of skin and 54 KB of mask in).
- **Old looks** (`MADE_UP_SKINS`): a made-up skin id opens as its plain skin ("light" for the three light
  women's, "bronze" for the bronzed one, "caucasian" for the men's) with its preset's makeup and lipstick,
  unless the look has makeup or a lip colour of its own. Drafts, look files, saved avatars and the AI's design
  (`readDesign`, colours as "#rrggbb") all carry `makeup`.
- **The Skin and eyes tab.** A Makeup group with a preset list and No makeup, then each layer's colours and
  strength (None to Full). Picking a colour while a layer is at none puts it on at its usual strength. The
  nail colour has a group of its own.
- **Checked.** Side-by-side EEVEE close-ups (eye, both eyes, cheek, mouth) of the built models with each
  made-up picture beside its base painted in Node with its preset through the masks, by skin.js's own texel
  code. The regression test checks the makeup fields and their bounds, the old ids, the mask's places (none on
  the lips, no blush on the eyes) and the presets' ranges.

## Underwear of its own (0.1.11)

The maker's code waits for its 0.1.11 release; the packs that use it are Clothes 0.1.01 and Accessories 0.2.01.

- **Pack underwear.** A pack piece in the slot `underwear_top` or `underwear_bottom` (looks.js
  `UNDERWEAR_SLOTS`) goes in the Underwear group's Top or Bottom list (`addPieces`), not on the Clothes tab,
  and the look's `underwear.top` or `.bottom` names it. It's worn as a piece of its own, the innermost layer,
  in place of the body's own underwear mesh. Where its index says `tint` (a grey picture under its parts'
  colours), the Underwear colour dyes it.
- **The contract** stays `format: 1`. New and optional: the two underwear slots, `tint`, and `noUnderwear`
  (below). An older maker leaves the underwear pieces out and ignores the flags, so the Clothes pack says it
  needs 0.1.11. The builder puts underwear in its own bundle (`wardrobe/underwear.pack.png`), at layer 0,
  without underwear hide words, and writes `tint` from packs.json's `tex`.
- **Looks.** `checkLook` keeps a pack's underwear while its pack is uninstalled, as it keeps pieces, and
  `fromPacks` names its pack. It isn't drawn meanwhile; the preview note and the Underwear group say so, and the
  group can take it out of the look. `wornLook` makes it none in a saved file, as it's drawn. A saved file
  credits CC BY underwear (`packCredits`).
- **Underwear under clothes.** `underwear.underClothes`, on unless a look says otherwise (avatar.js `UNDER_CLOTHES`; off until the refit and layering landed, in 0.1.13), the control "Show
  underwear under clothes":
  - On: the body's own underwear stays drawn under every region a piece hides, and the hide words
    `underwear`, `underwear-top` and `underwear-bottom` no longer hide it; a pack's underwear is worn under
    everything. The skin is still hidden under clothes as before.
  - Off: as before. Clothes hide the underwear they cover by those words and by the regions they hide (a pack's
    top under anything that hides the torso, its bottom under anything that hides the hips).
  - Worn on bare skin: a piece that says so (`noUnderwear` in a pack; looks.js `NO_UNDERWEAR` for the kit's
    swimsuit, bikini, swim trunks and bikini armour) leaves off the underwear its hide words name either way.
    Chosen for swimwear, bodysuits, shapewear and the teddy: worn without underwear, and tight enough that it
    would show through. A romper, a babydoll and dresses are worn over underwear.
- **Clipping.** Nothing is fitted around underwear yet, so it can show through tight clothes; the fitting rework
  (each layer clearing the ones under it, underwear as layer 0) is what fixes that. Where it clips today is in
  `docs/MAKEHUMAN-PACKS.md`, "The underwear pass".
- **Pieces.** The merge pass's 19 bras, bikini tops, briefs and bikini bottoms moved to the underwear slots
  without a refit. 10 more were fitted: 8 pieces of underwear and lingerie in Clothes, a lace choker and a feather
  headdress in Accessories (`docs/MAKEHUMAN-PACKS.md`).
- **Checked** in the regression test: pack underwear reads into the lists and not the clothes; bad flags, slots
  and ids are refused; a look with an uninstalled pack's underwear survives `checkLook`, says so, and saves
  without it; the body's briefs are drawn under a skirt with the control on and hidden with it off, a swimsuit
  leaves them off, a pack's briefs show under the skirt or not the same way, and the Underwear colour dyes a
  tintable pack bra.

## Community hair (the kit and the Accessories pack; the maker's version unchanged)

- **What was tried.** The 31 community hair styles whose files don't say AGPL-3, each fitted with
  `make_mh_hair.py` to the bodies it was made for and rendered front, side, back and close at the hairline and
  ears. `docs/MAKEHUMAN-PACKS.md` "The hair pass" lists each one and why it's in or out.
- **The kit (CC0): six bobs.** MargaretToigo's blunt, curled-under and inverted bobs, each with and without a
  fringe (looks.js HAIRSTYLES `bob_blunt` to `bob_inverted_bangs`), on both bodies. They swing as the kit's bob
  does (`SWINGING_HAIR`, 0.03). They're packed in a bundle of their own, `avatar-hair-bobs.pack.png`, so wearing
  the long or short styles doesn't fetch them.
- **The Accessories pack (CC BY 4.0): 14 styles by Elvaerwyn**, 0.2.01. Eleven are for the female body, two for
  both, one for the male. The ten that hang loose have `swing: 0.03`; the two updos, the braided bun and the
  short men's cut stay rigid.
- **Fitting.** `make_mh_hair.py` now fits a pack's styles from `assets/packs.json` (`-- packs`) into
  `assets/models/packs/<pack id>/`, each to its own bodies. It drops faces a vertex twice or repeated
  (`whole_faces`, which elvs_lady_hippy_hair needed), and tucks the bobs' fringe under the main sheet at the crown
  (`tucked_fringe`), where its back edge stood up as a ridge.
- **Left out after rendering (7):** faydaen_hair_1 (flat strips standing off the head), elvs_grump_hair (cards
  standing off), elvs_inverted_curly_bob (the neck shows through at the nape), elvs_micky_afro (faceted, with a
  speckled picture), elvs_reverse_french_braid_bun (smudgy picture, covers an eye), o4saken_chinesebob01 and
  o4saken_long01 (ragged cards at the crown). Four more were too heavy (16k to 123k vertices).
- **Checked** in the regression test: every style the Hair tab offers on a body loads there from its bundle,
  the kit's and the pack's; every kit style in `SWINGING_HAIR` and every pack style with a `swing` rests exactly
  where it was made, swings as the head turns and settles, and the rest have no springs.
- **Sizes.** The bobs' bundle is 4.6 MiB, its pictures 1,024 pixels like the kit's other hair. That puts the
  maker's zip at about 57 MiB when it's next built, from 52.5 MiB (0.1.10). The Accessories pack's zip went from
  13.1 MiB to 25.2 MiB.
- **Not built yet:** the maker itself. Its manifest still lists the 0.1.10 kit, so `validate-catalog.mjs` fails
  on `avatar-hair-index.json` until the next maker build. The pack's `maker` stays 0.1.04: an older maker
  shows its pieces and leaves out the hair.

## Accessories 0.2.03: jewellery, horns, wings and things to hold (packs; two lines of the maker's text)

- **50 new pieces** in `3d-avatar-maker-wardrobe-accessories` (95 in all, 37.7 MiB). They fill the slots 0.1.10
  added, so the pack now needs maker 0.1.10. `docs/MAKEHUMAN-PACKS.md` "Jewellery, body parts and objects" lists
  each item kept and each left out, and why.
  - **Jewellery:** four bracelets and five anklets fixed to the forearm or calf they were made on, four
    necklaces and a spiked collar that bend with the neck, three pairs of earrings, piercings in the left ear,
    piercings in the face (in the Brow slot), and four pieces for the belly.
  - **Body parts:** six horns and antlers, seven pairs of wings fixed to the upper back, two tails fixed to
    the hips.
  - **Things:** a sword, a microphone and a tennis racket in the right hand, a shopping bag in the left; a
    shoulder bag and a sling purse at the hip; an electric guitar on its strap in front, fixed to the middle of
    the back; a headset in the Earrings slot, a head mirror in Brow, a stethoscope in Necklace, and a tactical
    vest for each body in Body armour.
- **Thinning** (`make_mh_packs.py` `decimate`): a piece modelled far finer than needed is fitted whole and
  then thinned to a share of its faces. Each point left takes the shape keys and weights of the fitted point
  nearest it. The bangle went from 18.7k vertices to 3.9k, the ear piercings from 61k, and wings, the purse and
  the vests by half. A piece with no picture of its own can be `tex: plain` in its own `colour`.
- **The maker's text:** the Brow slot now says it takes a band or face piercings, and On the back says a guitar
  on its strap. Both wait for the maker's next release.
- **Left out:** the scuba rig (its `.mhclo` says CC BY-NC-SA), the Care Bears gemstone and the MakeHuman medal
  (named for a brand), the chunky heart chain (23k vertices even thinned), the scruffy beard (a beard belongs on
  the Face tab) and two sets of fingernails (the nails are the Skin tab's own).
- **Checked:** the regression test wears every piece of the pack on each body it's for, and checks that a fixed
  one is bound to its bone alone and that the others bend with the body. It also checks what covers what with
  real pieces: gloves and bracers hide a bracelet, socks an anklet, a scarf the collar, a dress a belly
  piercing, a hat the antlers. Every piece was rendered on both bodies and the fixed ones in the relaxed pose,
  the T-pose and with the head and hands turned. Worn under a vest, a T-shirt, jeans, a sweater and a cap, the
  belly pieces, anklet, necklace, bangle and headset showed no gap in `COVERED_BY`, so it is unchanged.

## Built: clothes that keep their shape

The community clothes looked worse fitted than in their own pictures: a strip torn out of a tiered skirt's
back, lumpy skirts with jagged hems, leggings and socks showing through what's worn over them. What was wrong,
found by rendering each piece as MakeHuman places it beside ours (Blender, EEVEE, front, side, back and close):

- **The helpers were guessed.** Most clothes hang on MakeHuman's helper meshes (the tights, the skirt), which
  our bodies don't have. They were rebuilt from the base mesh's nearest body points, so between the legs a
  skirt's helper followed one leg or the other: the torn strip, there at rest before any pose.
- **Every point was pushed on its own.** Wherever cloth sank into the skin, that point and whole faces were
  lifted, at rest and for each shape key, which left lumps and a crease.
- **Every piece was pushed off the skin by the same 2.5 mm**, so an inner and an outer layer met in the same
  place.

What it does now:

- **Fitted as MakeHuman fits it** (`wwmhclo.py` `Fitted.carried`). A piece is fitted to MakeHuman's own version
  of our body: the same targets on hm08, its helpers moved by them, so it sits exactly where MakeHuman puts it.
  Then it's carried onto our body (stood in the A-pose and smoothed) by how the body near each point moved.
- **Weights and keys from the body near it.** Near the skin, the skin under it; hanging off, a wide, even
  average of the body round it, so a skirt's hem moves as one piece and doesn't split between the legs.
  Cloth that isn't a sleeve or a glove takes nothing from the arms or hands, and a limb's cloth nothing from
  the other limb (but within 3 cm of the middle, where a skirt crosses between the legs, it takes both). The
  moves, weights and keys are then evened out over the cloth a little: between the thighs the body under a
  point switches legs within a centimetre, which had torn a zigzag crease down a pencil skirt's front.
  Vertices split at a texture seam count as one, so no lift opens the seam.
- **Lifted in one swell** (`push_out(smooth=True)`): where cloth still sinks in, the lift spreads and fades over
  about a dozen rings and is smoothed, at rest and for each key. Faces along the skin's normal (a thick
  band's rim) and skin on the hands and feet don't call for a lift: the first were pushed again every round
  and key into flat flaps (the galactic uniform's belt), the second threw a skinsuit's feet into lumps.
- **Layers tucked when worn** (`src/layers.js`, `avatar.js`). The maker wears pieces from the outermost in and
  moves each inner layer's points to 1.5 mm under every layer over it, along the skin's normal, fading the move
  over three edges past its edge. Underwear (the body's styles and any `underwear…` slot) is under everything;
  at the same layer socks are under trousers and a top is over them. Only what's under cloth moves, so a bra
  strap still shows at an off-shoulder neckline and briefs under a skirt.
- **Checked** in the regression test: inner pieces are left nowhere over the pieces worn over them (socks under
  leggings, leggings under a crop top, jeans under a tee, a top under a jacket), and nothing on the legs or feet
  is weighted to the arms.
- **Waists.** A trouser or skirt waist sits where MakeHuman puts it on MakeHuman's version of our body, within
  2 mm, before and after; it wasn't the fitting. The Blender-made trousers, shorts, leggings and skirts sit 10
  to 15 cm higher, at the natural waist (`make_outfit.py` `region_top` of the hips).
- Every kit `mh_*` piece and every pack piece was refitted. `fit: "helpers"` in `assets/packs.json` fits a
  piece the old way.

## Built: new beards and painted hair on the skin

The beards were blotchy patches with hard ragged edges, pale skin showed through them and in a ring round
the mouth, and the dwarf's braided beard read as noise. They're remade, and the skin under any hair is now
painted in the hair's colour.

- **The styles** (looks.js `FACIAL_HAIR`; every id kept, so saved looks and the dwarf preset open as before):
  short and boxed (`beard-01`), full (`beard-02`), long (`beard-03`), the dwarf's long beard with two braids
  (`beard-04`), a goatee with a moustache (`beard-05`), a moustache (`moustache-01`), and mutton chops
  (`beard-06`, new).
- **Cards fanned along the face** (`make_avatar.py` `Beards`, `Hair.sheet`). Each card is a strip about
  3 cm wide whose roots run in a row under the skin, its strands lying down the face and lifting off it
  towards their tips.
  - **Rows.** Seen from a point inside the chin, each row is the skin at one height, so rows run along
    the jaw and round under the chin. Along a row the cards overlap by about a third; each row's tips lie
    over the next row's roots.
  - **Edges.** Three more rows follow the edges that rows at one height leave in steps: the cheek line
    and the lips' edges above and below. That closes the ring round the mouth. A card's strands are
    shorter at its ends and towards the edge of where the style grows, and the cards nearest the edge
    use the texture's sparse band, so the cheek line is soft.
  - **Long beards.** From the jaw line down, long locks lie a little way down the face, then hang, turned
    in towards the middle so the beard narrows to a point. They move with the chin.
  - **Braids.** The dwarf's braids are three solid strands plaited (each crosses over the middle in
    turn), with a tie and a tuft, lying on the beard's front.
  - **The surface hair lies on.** The skin without the mouth's inside. Under the lower lip the mouth's
    inside was nearer than the chin, and hair pushed off it went into the mouth.
- **The texture** (`wwavatar.py` `facial_hair_texture`, 1,024 px): bands the full width of the picture, each
  running on from its right edge into its left, so the cards along a row show no join. There are three bands of short hair
  (dense, thinner, sparse), one of long hair, a braid's strands and a tie. The strands are drawn in locks,
  darker at their sides and roots, so a beard shows locks rather than flecks.
- **Faces.** The beards follow the face keys as before (talking, smiling): each card's column follows the
  skin at its root, and `keep_clear` keeps hanging hair off the chest.
- **Size.** The beards have about 30,000 vertices in all, as before (27,000). The models are 72.4 MB
  (male, from 68.8) and 85.1 MB (female, from 79.0).

### The skin under hair (`src/skin.js`)

- **Masks** (`scripts/build-3d-avatar-maker-masks.mjs`). For each body, three files at 1,024 px,
  `avatar-<sex>-hair-masks-<n>.png`, with three masks each (`HAIR_MASK_FILES`, `HAIR_MASKS`):
  - **Facial hair.** One mask for each style: the skin within a few millimetres of its roots and of the
    hair lying close on it, softened, kept off the lips and the mouth's inside.
  - **The scalp.** One mask for every hair style: where at least about half of the kit's hair styles lie
    on the scalp. The styles all cover the crown and differ mostly at the hairline, so one soft mask
    pulled in from the hairline serves every style, including a pack's, and doesn't need remaking when a
    style is added.
  - **Stubble.** A softer, wider version of the short beard's mask.
- **Painting** (`hairLayers`, `hairTexel`). Under the facial hair worn, and under a hair style while
  nothing hides the hair, the skin is painted towards the hair's colour (72% under a beard, 60% under a
  hair style). This uses the makeup's blend, painting over rather than multiplying, so a dark beard on pale
  skin shows no pale gaps. These layers go on after the lips and before the makeup.
- **Stubble** (looks.js `STUBBLE`, `stubble: { shape, density, colour }`; none unless chosen). It's offered on
  the Face tab beside the beards: light or heavy stubble, a moustache or goatee shadow, or a short beard.
  - **Colour.** Its own, or the hair's (a little darker).
  - **Density.** From sparse to dense.
  - **The look of it.** Painted through the masks with a grain of fine hairs. Each hair is three texels
    down the face, fixed to its place in the skin picture, so stubble reads as short hairs.
- **Checked** in the regression test:
  - the hair masks have their channels, smaller styles inside the full beard's, none on the lips;
  - the blend paints towards the hair's colour as far as the mask says;
  - denser stubble lays more hairs;
  - every beard id still opens;
  - `stubble` is checked and bounded in `checkLook`.

  Contact sheets of every style before and after (brown on pale skin, black on dark, the dwarf, talking and
  smiling, stubble, the scalp, the female body) are in the hand-over note.

## Built: Generate avatar (0.1.14)

The user asked for an avatar made from a character's description or portrait, and then for a second
call that revises it from how it looks now.

- **No server part.** The Engine's `POST /api/generate/raw` (since Engine 2.2.0; Story Writer's client uses
  it too) takes a connection id and chat messages with `images` from the page, so the maker calls it
  directly: no `routes` permission, no restart, and the package stays client only with `ui`. Wanderworld's
  `/look-design` route was the plan; reading Story Writer showed it isn't needed.
- **src/generate.js:**
  - `cardOf(row)`: a card's appearance, description and personality, and its portrait path (only an image
    under `/api/`);
  - `textConnections`: the chat connections from `/api/connections`, names and models only;
  - `designMenu()`: the options from `avatarChoices` for both bodies, each marked when only one body has it
    (sliders, skins, hair, underwear, pieces by slot, packs included; about 16,000 characters with the
    kit alone, 34,000 with both packs). The old one, copied from Wanderworld, is gone from avatar.js;
  - `designMessages`: Generate (a whole look) or Revise (the settings now from `lookForModel`, the user's
    note, and only the fields to change);
  - `designedLook`: the answer through `readDesign`, with a new race brought in as choosing it does
    (`racePreset`), merged part by part;
  - `pictureData`: a portrait or a chosen file shrunk to 768 pixels, as a JPEG;
  - `askModel`: the raw call, with the CSRF header and the admin secret as Wanderworld sends them.
- **Revise** sends `stage.snapshots()`: the whole body (512 by 768) and the face (512 square, straight on),
  drawn on a grey ground and read in the same task, then the user's view is put back.
- **The Generate tab:** off until **Let a model design avatars** is ticked (kept in this browser). It shows
  what each call sends, and offers Stop, Undo and the model's last answer. A call with pictures that fails
  is asked again with the words alone.
- `readDesign` now reads a stubble colour written `#rrggbb`.
- The test page has a stand-in connection and model (`dev/serve.mjs`), which keeps the last request in
  `dev/out/last-design-request.json`.
- Checks: `cardOf`, `textConnections`, the menu (every female piece offered, humans only, under 60,000
  characters), the messages (pictures in order, colours as `#rrggbb`, sliders as made left out), `readJson`
  and `designedLook`.

## Built: what a chat shows, nothing drawn under cloth, cloth the legs carry (0.1.16)

Asked for after trying the animations in the Engine: a creepy Happy face, fingers through the palm, skin and
underwear through clothes, a seated clip with the hands thrown up, legs missing under dresses.

- **What a chat plays.** Marinara Engine's 3D Avatars agent plays no clip. Its `computeBodyPose`
  (`packages/client/src/features/avatars/renderers/vrm/vrm-motion.ts`) turns nine bones from the T-pose: the
  upper arms 1.2 radians down, the elbows 0.25, and a few sines for breath and sway, with a head tilt, nod or
  lean for thinking, listening and talking. `src/motions.js` `chatPose` does the same sums, offered first in
  the Animation list as **In a chat** (waiting, talking, thinking, listening). The fingers stay as the file
  rests them: straight in a VRM.
- **Fingers.** The clips are measured from the library figure's T-pose, fingers straight. `referenceOf` took
  the body's own soft curl as that pose, so every clip curled the fingers that much further, through the
  palm. It now uses `tPose`. (Loosening the clips' fists was tried and dropped: folded arms then press the
  fingers into the chest.)
- **Sitting.** The library's seated talk throws both hands up by the face; the sitting animation leaves it out.
- **Happy and Relaxed.** `FACE_MOVES` in `make_avatar.py`: Happy is the lips drawn back and wide with the
  corners a little up and the eyes hardly narrowed (it was the corners pulled all the way up with the eyes
  half shut). A chat shows these keys at full weight. Both bodies rebuilt and repacked.
- **Nothing drawn under cloth** (`src/layers.js` `coveredBy`, `deepUnder`; `src/avatar.js`). Each layer was
  already tucked under the one over it at rest, but skin and inner layers are weighted to the bones a little
  differently and came through in motion. Now a triangle of the skin, the body's underwear or an inner piece
  isn't drawn (or saved) when all of it lies under an outer piece's cloth within 4 cm along the skin's
  normal, and it is at least two edges in from where that cover ends. Cloth with holes cut by its picture
  covers nothing, and neither does the part of a piece that hangs and swings.
- **Regions.** A cloth piece's `hides` words for the trunk and limbs (neck, torso, hips, upper arms,
  forearms, thighs, calves) no longer hide the whole region: they extend the reach to 8 cm for skin of that
  region under that piece (a robe's sleeve, wide trousers). So the legs under a skirt or dress, a chest in an
  open collar and a bare shoulder stay. Feet, hands and head still go whole, as does anything a piece that
  isn't layered cloth hides. With **Show underwear under clothes** off, the body's own underwear is left off
  whole under a piece that names it or covers the torso or hips, as a pack's already was.
- **Cloth and legs** (`src/hair.js`, `src/springs.js`). With the legs now there under a skirt, the old
  collision showed its limits: eight chains with joint-only collision let a lifted thigh pass between two of
  them. Now:
  - cloth has sixteen chains round;
  - the cloth's colliders are each half of each thigh and calf and each foot, as thick as what's worn there
    (boots, trousers), and the arms and hands;
  - in the preview each cloth joint is kept off the leg it hangs over (`carried`; 0.1.17 settled how), is
    drawn back to how it hangs from the hips, not to its own bone's line, and is tied to the joint at its
    level in the chain beside it (`rings`), so a pushed chain draws its neighbours after it. A VRM app does
    none of the three: it pushes each chain away from the colliders.
- **A motions page** (`dev/motions.js`, `/motions` on the test server): one avatar through every animation
  or face, frame by frame, on a sheet kept in `dev/out/`, with the springs run as the preview runs them.
- Checks: what's covered and how far in; jeans and a tee hide the skin under them and leave the head and
  hands; legs under a long skirt are drawn; the chat stand's arm angle; an open hand in a clip is open; the
  eight leg capsules in a VRM; a skirt still settles within two seconds.

Still rough after 0.1.16: a heavily pleated skirt crumpled when sitting and the thigh showed at the hip
when lifted high. 0.1.17 took those on.

## Built: cloth from the waist, and teeth that sit right (0.1.17)

- **Cloth hangs from the waist** (`src/avatar.js` `HANG_FROM`, `src/hair.js`). A piece's own `hang` said
  where its cloth leaves the body, often well down the thigh; the cloth above that stayed on the hips'
  weights, and a lifted thigh came through it. Every skirt, dress and coat now hangs from the waist (0.3 of
  the thigh's length over the hip joints), or from 3 cm under its own top where that is lower, on the hips'
  bone. A cloak still hangs from the spine bone at its line.
- **Cloth is placed by where it is, not followed along its mesh** (`hangPlan`). Its distance along is how
  far under the line it hangs, as its side is already where it is round the hips. A pleated or gathered
  skirt is many strips joined at few points; a path along the mesh gave neighbouring folds very different
  lengths, so they followed different bones and tore apart when the skirt bent.
- **Rows evened out** (`src/springs.js` `even`). Each joint's drift from where it hangs goes half the way to
  the mean of the joints beside it, twice a frame, before the ties and the legs. A lifted chain raises the
  ones beside it less and theirs less again, so cloth curves over a leg.
- **Clear of the leg, and nothing more.** Where a joint hangs over a thigh or calf it is kept the leg's own
  thickness and 3 cm off its line, the way that leg has turned "out" (forward at rest, up when lifted
  level), no further than it rests, and by the leg's true thickness (`full`), not the collider's, which
  `fitColliders` shrinks where cloth rests on it. 0.1.16 also had cloth near a leg follow it as if fixed to
  it; that dragged a hem 30 cm from a calf along with its kick, and is gone. Each joint answers only to the
  bone it rests beside (within 8 cm of its ends): without that, a seated thigh lifted the hem hanging under
  the knee up over itself and bared the legs.
- **What the leg moves isn't carried on.** Tied cloth carries on each frame only by the step it would have
  taken left alone, so a push by a leg or a neighbour adds no speed and the cloth doesn't fly off the leg.
- **Teeth** (`make_avatar.py` `mouth_parts`, `mouth_texture`). Measured against MakeHuman's own lips: the
  upper teeth's edge sat 1.7 mm up behind the upper lip, the lower teeth's 1.7 mm over the lower lip's, and
  the jaw's opening drops the lower lip 6.6 mm further than the lower teeth. So an open mouth showed a full
  lower row and no upper teeth. The upper teeth are lowered 3 mm, the lower 4 mm, and the lower teeth follow
  the jaw 1.3 times as far in the face's moves. The teeth's grey picture is lifted to ivory, its dark blots
  to soft shadow; the gums stay. Both bodies rebuilt and repacked.
- The motions page draws the face's keys one by one (`keys=aa,oh:0.5`) and has close views of the mouth.
- Checks: a skirt's sixteen chains hang from over the hip joints, and walking, over the thighs, no two side
  by side part by more than 16 cm (about 13 at the most).

## Built: a preview that spares the graphics card (0.1.18)

Reported: graphics card use near 90% with any outfit. Measured on the test page by counting the WebGL calls
of 60 frames, this build against 0.1.15's: the drawing itself was lighter than before (72,000 triangles a
frame against 88,000, the same 12 draws). Two things were wrong, both older than 0.1.16:

- **Drawn at the screen's rate** (`src/stage.js`). The loop drew on every animation frame, 121 a second on
  the test screen, into a 1861 by 1709 picture. It now draws 30 times a second at rest and 60 while the view
  is turned (and for 0.7 s after) or an animation plays, as the Engine draws a chat's avatar at 30.
- **Left on the card** (`src/avatar.js`). Each mesh's skeleton keeps a texture of its bones, which only
  `skeleton.dispose()` frees: six stayed for every avatar built, at each change of a slider. And the weights
  a moving bust gave the body were taken off its geometry before it was disposed of, so their two buffers
  stayed. `figure.dispose` now lets the skeletons go and leaves the bust's weights on. Measured over six
  rebuilds: textures steady at 5 (they climbed from 11 to 41), buffers steady.
- Check: letting an avatar go disposes of every mesh's skeleton, with the bust's weights still on the body.

## Built: a Realistic body beside the other two (0.1.19)

Asked for: the MakeHuman bodies read as semi-real; switch to a more realistic base, the body first, its
strand hair kept to see how it turns out, nude skin for now, and the current bodies set aside as a backup.

The base is Vitruvian for CharMorph (CC0; Sean Buckley, on Olaf Delgado-Friedrichs' Antonia Polygon), read as
data. It comes in as a third body, `realistic`, built by its own code (`src/realistic.js`), so the Male and
Female bodies and everything fitted to them are untouched: that is the backup, and it still works.

- **The model** (`assets/scripts/make_realistic.py`). One mesh of 37,436 vertices. The character's own
  game-rig weights (76 bones: five in the spine, twist bones, a palm bone a finger) are gathered onto the
  maker's bones; its joints are weighted means of vertices, so each slider's move of every joint is worked
  out and kept (`jointMoves` in the packed file), and the skeleton follows the shape. Each eyeball is whole
  on a bone of its own. The face's 13 moves are mixes of its 149 face shapes; 39 of its 150 morphs are
  sliders (`SLIDERS`), one key each, two-way where the character's own list says so.
- **Skin and eyes.** Its 4K EXR tiles become four skin parts (head, torso, arms, legs), each a light and a
  dark picture, a normal map made from its height map, and a roughness map raised from the character's (as
  it has it the skin looks wet in plain shading). The maker blends light and dark on a canvas by the tone
  slider. The eye's clear front is the alpha of its sclera picture: those faces are a part of their own,
  drawn black and 30% solid, which keeps a glint. Between the legs the pictures were blurred to plain skin (0.1.20 paints underwear there instead).
- **Hair.** Each strand style is Blender particle hair on a copy of the body. The script turns the style's
  own strands and a few of Blender's copies round each into about 4,500 flat ribbons (85,000 to 100,000
  triangles), with a cap of the scalp near the roots, fading at its edge. In the maker each strand moves
  whole with the skin under its root, so hair stays on a head the sliders reshape. Brows are Mindfront's
  strands as ribbons, tied to the skin under them for the sliders and the face's moves.
- **In the maker.** `createAvatar` hands a `realistic` look to `createRealistic`, which gives back the same
  figure the stage, face, motions and exporter work with. A first build takes about 0.7 s, each one after
  about 30 ms. The exporter keeps a part's own normal map, roughness and see-through. The panel swaps in the
  body's own Body, Face, Skin, Hair and Clothes tabs.
- Left out for their authors' terms to be checked first: the Combover (zoro_d) and Scene hair (O4saken) styles.
- Check: the lists and the file agree on every slider and face move; a look keeps its fields within range;
  the figure has every VRM bone, stands on the floor and takes the T-pose; a male build is wider in the
  shoulders and longer legs move the joints; hair and cap stay on the head under four builds; every style
  loads; a GLB and a VRM save, the VRM read by three-vrm with every expression.

Still to do on it, in the order asked (clothes and underwear began in 0.1.31): eyelashes; eye colours; more skins and makeup; clothes and underwear
refitted to it; hair that swings; the two hair styles left out; the rest of the morphs as sliders.

## Built: painted underwear on the Realistic body, and a switch for it (0.1.20, recut in 0.1.21)

Asked for: a switch for the blurred skin, the same for the nipples on a female build; covered to start with,
as simple underwear thin enough never to clip, perhaps just painted black; the switch takes it off. Then:
make it look like actual underwear, panties for a female build and boxer briefs for a male one.

- **Painted on the skin's pictures** (`make_realistic.py` `write_textures`). For each texel of the torso and
  legs tiles the script works out where on the body it is (`place_map`: the base shape's points across each
  UV triangle, run a few texels past each island's edge so no skin shows along a seam). Each garment is a
  region of the body in metres, given as how deep inside it a place is, with its lighter trim:
  `panties` (cheeky: under a waist line, above a leg line that starts just under where the legs meet, at
  0.828 m on the base shape, and rises to the hip, straight up the groin's crease in front and in a curve
  across the buttocks behind that leaves their lower part bare; below that line is thigh, which 0.1.20
  painted); `bra` (strapless: a cup over each breast hung on the bust's furthest point forward, dipping
  between them, a band all the way round, and one lower edge 4.4 cm under that point, close under the
  breasts; 0.1.20's had straps and sat 7 cm under); `boxer_briefs` (a wide elastic, legs a hand's width
  down the thigh, and the
  two seams that shape the front). Inside one, the colour becomes dark cloth, the relief is smoothed and
  the roughness raised. Being the skin's own picture, it moves with every slider and pose and cannot clip.
- **Three ways** for the torso and the legs (bare, `-female`, `-male`), each a light and dark colour, a
  normal map and a roughness map: 16 more pictures, about 0.7 MB.
- **In the maker** (`realistic.js` `coverOf`): covered unless the look has `realBare`; the female set on the
  female side of the first slider (0 and up), the male set below. A tick box on the body's Clothes tab. The
  bare pictures are the model's own, with nothing blurred: the blurred patch of 0.1.19 is gone.
- Check: each build takes the pictures its cover names, nothing is painted on the head or arms, and the kit
  has every one of them.

## Built: a painted scalp under the Realistic body's hair (0.1.22)

Reported, with a picture: from some angles skin shows between the strands, and a blocky patch at the temple.
The patch was the scalp cap of 0.1.19: a lifted copy of the scalp's faces near the roots, see-through at its
edge, which is as coarse as the mesh and covered only the skin near a root.

- **A picture of where each style grows** (`make_realistic.py` `scalp_paint`). For every texel of the head's
  skin picture (its place on the head from `place_map`), whether it lies within 4.5 mm of a strand's root;
  then gaps between roots up to 18 mm wide are closed (grown by 9 mm and shrunk by as much, which keeps the
  outline). A first version painted all the scalp a strand passed over, to 2 cm: that ran past the hairline
  onto the forehead and sideburns, and was reported. 512 pixels, the cover in its alpha, about 8 KB each.
  0.1.23 pulls it 9 mm in from the hairline and feathers it: along a hairline the hair is combed away from
  its roots, so the first strip inside the line showed as a painted band (reported, with a picture).
- **Painted by the maker** (`realistic.js` `skinMap`, `paintsOf`). The head's skin picture is drawn on a
  canvas: the tone's blend, then the hair's colour at 62% brightness kept only where the style's picture
  says. `skinMap` now takes a list of such paints (a mask, a colour, a strength), which makeup and the like
  can use next. The cap's mesh, material and picture are gone; a hair file is one mesh.
- Check: each style's scalp picture is in the kit. On the test page the head is drawn from the side, above
  and behind (`view=head-side`, `head-top`, `head-back` on the motions page).

## Built: Generate on the Realistic body (0.1.23)

Reported: Generate on a Realistic avatar swapped it for the old body. That was by design in 0.1.19 (a design
chose from the other bodies' lists); it now has a menu of its own.

- `generate.js` `designMenu(body)` gives `realisticMenu()` for that body: its height, every slider of
  `REALISTIC_SHAPES` with its range and ends, the skin tone, the hair styles and the hair's colour.
- `looks.js` `readRealisticDesign` reads an answer as `REALISTIC_FIELDS` alone, each through `checkLook`;
  whatever else the answer names (a body, clothes) is dropped. `designedLook` keeps the body and lays the
  sliders on part by part; `lookForModel` shows the model those fields only when revising.
- A field this body gains (eye colour, makeup) is added in three places: `REALISTIC_FIELDS`, `realisticMenu`
  and `checkLook`.
- Check: the menu lists every slider and style and no clothes; a design naming another body and clothes
  leaves the Realistic body with only its own fields set.

## Built: eyes, brows and lashes on the Realistic body (0.1.24)

Asked for: eye colours and eyelashes, as the first of the body's own customizing.

- **Eyes.** `make_realistic.py` writes the character's iris with its colour taken out (`grey_iris`,
  `realistic-iris-grey.webp`, in `assets/` only); the packer lays it beside the middles of the 24 eye pictures
  of `EYE_PICTURES` in one picture, `kit/avatar/realistic-eyes.webp` (5 by 5 tiles of 256 pixels; ffmpeg
  xstack). The iris's texture coordinates are fitted to a disc once (`discOf`, `IRIS_FIT`) and moved into the
  look's tile (`irisUvs`): `eyePicture` names a picture, else the grey tile takes `colours.eyes` as the
  material's colour (`TINT_BRIGHT` times over, as the grey is dark). The pupil's faces take the iris
  picture's coordinates too.
- **Brows.** Each of the character's 14 styles is a file of its own (`realistic-brows-<nn>`, `-- brows` in
  the script); `realBrows` picks one, the 11th unless told. `colours.brows` colours them, else the hair's
  colour a little darker.
- **Lashes.** The character's lash system is empty. Until 0.1.32 `lashes_of` grew them along a lid's edge
  found from the blink; they didn't line the lids well, so they are now the Vitruvian Project's (0.1.32 below),
  each two crossed ribbons, a piece of the body's file. The lid edges (`lid_edges`) still place the eyeliner.
- **Ties.** `strandTies` ties every point of a strand to the head's skin under the strand's root, so hair,
  brows and lashes move whole with what they grow from, under the sliders and the face's moves. In the kit a
  ribbon's `v` is 1 at the root (glTF turns Blender's over): until this release the ties and the root-to-tip
  shading read it the other way, so a lash followed the skin under its tip and didn't shut with the lid.
- New fields are in `REALISTIC_FIELDS` (`realBrows`, `eyePicture`, `colours` as `REALISTIC_COLOURS`),
  `realisticMenu` and `checkLook`.
- Check: the regression test has the lashes come down as far as the lid in a blink, every brow style over the
  eyes, a brow colour on brows and lashes, and the eye tiles. On the motions page, `view=eyes` and
  `eyes-side` draw the eyes close up.

## Built: makeup, stubble and nails on the Realistic body; Generate by body (0.1.25)

Asked for: painted nails and makeup next, "so all the customization stuff works"; the painted underwear's
switch to stay as the user left it; and Generate to send only what the selected body has.

- **Where paint goes.** `make_realistic.py -- paints` (`write_paints`) writes a picture for each kind of
  paint, white with the place in its alpha (`kit/avatar/realistic-paint-<what>.webp`), from the character's
  own marks: `ColLipMask` (lips), `BeardShadowMask` blue (the beard's ground, speckled, with a soft edge,
  thinner up the cheeks; `-moustache` and `-goatee` are cuts of it found from the mouth), the blink (the
  eyeshadow is the skin a blink moves; the eyeliner follows `lid_edges`, the lines the lashes grow from),
  a soft patch under each eye's outer half (blush), and the nails' own patches of the arms' and legs'
  pictures (`islands`: a small patch whose points are mostly without pores, by `MicroNormals`). A first try
  by pores alone also painted the skin round each nail.
- **Laying it on.** `realistic.js` `paintsOf(part, look, hair)` lists a look's paints for a part of the skin
  and `skinMap` lays them on its canvas, after the skin's tone. Makeup and nail colour are tints (`TINTS`):
  the canvas's "color" blend first, which keeps the skin's own light and dark, then a share of the flat
  colour. Stubble, eyeliner and the scalp are flat.
- **The same look fields as the other bodies**: `makeup`, `colours.lips`, `colours.nails`, `toenails`,
  `stubble`. The panel's makeup group is one function for every body (`makeupGroup`).
- **The painted underwear's switch** is written to browser storage when changed (`main.js` `BARE_KEY`) and
  read by `startingLook` and when an avatar is changed to the Realistic body, so New and Generate keep it.
- **Generate by body.** `designMenu(body)` lists one body's options: no `body` field, nothing marked as
  another body's. `designedLook` keeps the avatar's body and drops `REALISTIC_ONLY` fields from a kit
  body's design; `lookForModel` leaves them out of what the model is shown; `designMessages` says nothing
  of clothes for the Realistic body. A new design is made on `fresh(current.body)`. Before, a design could
  pick male or female itself.
- Check: the regression test covers `paintsOf` (order, strengths, toenails, stubble shapes), each picture in
  the kit, a design's makeup read on the Realistic body, each kit body's menu without the other's pieces,
  and a design that names another body. Makeup, stubble and nails were looked over on the motions page
  (`view=face`, `eyes`, `hand`); the switch was tried on the test page across New.

## Built: hair, bust and buttocks on springs, each with a switch and an amount (0.1.26)

Asked for: swinging hair and a moving bust on the Realistic body, the buttocks too "on both skins", a toggle
for each part, and a slider for how much each is moved. Built by a subagent on `feat/3d-avatar-physics`,
merged here.

- **The look.** `physics: { hair, bust, butt: { on, amount } }` (`physics.js` `checkPhysics`, `physicsOf`):
  on and amount 1 unless said, the amount held to 0…2; a look keeps only what differs. Generate neither sees
  nor sets it.
- **The amount** changes only a spring's settings (`jointAt`): stiffness and gravity divided by it, so a part
  hangs the same at every amount. At 0 the spring is 50 times as stiff. A saved VRM carries the same settings.
- **The Realistic body** (`realistic-physics.js` `softParts`): the bust is found from the `breasts` key and
  is there once it stands out 8 mm from the breastbone; the buttocks from the `glutes` key, hung from the
  thighs, which carry them on this body; each hair strand is placed along itself from where it drops under
  the eyes, and given to chains by side (`hair.js` `hangPlan`, `hangs.along`).
- **The kit's bodies** (`glutes.js`): each buttock is found from the `buttocks.hi` key and weighted by place
  round its middle, so the skin, the body's own underwear and tight clothes share it.
- **The panel**: a Movement group on the Body and Hair tabs of every body (`movement`).
- Check: the regression test builds each body with every part on and off, shakes it, and compares rest
  poses (a part moves when on, further at 2, is held at 0, and rests in the same place at any amount); a VRM
  of the Realistic body is read back with three-vrm and its springs run. Looked over on the motions page and
  the test page in the dance.
- Not yet: hanging skirts and dresses don't follow the buttocks; the kit bodies' lower cheek, on the thigh's
  bone, moves less than the upper.

## Built: every shape morph the Realistic body's model has, as sliders in groups (0.1.27)

Asked: "there doesn't seem to be much customization for facial and body features; are there more morphs we
can add?" The character ships 151 shape morphs and 39 were sliders.

- **146 sliders** (`make_realistic.py` `SLIDERS`, `looks.js` `REALISTIC_SHAPES`, the same keys). Left out:
  `Gender_Male` (the first slider backwards), `Age_Baby` (adults only), `Mouth_NoTeeth`, and the two of the
  eye's inner corner, which move it under a millimetre. A slider goes both ways where the character's own
  `morphs.json` says -1 to 1.
- **Ends from measurement.** Each morph was measured at +1 (how far its points move outwards, sideways,
  forwards and up) before its ends were worded, which showed `Nose_NoseHeight` lengthens the nose downwards:
  it is now "Nose length", and `Nose_Potrusion` "Nose projection".
- **Groups.** A seventh field of `REALISTIC_SHAPES` names each slider's group; `panel.js` `realGroups` draws a
  tab's groups in the list's order.
- **Blinks with the lids opened wider** (`realistic.js` `lidBlinks`): the Upper lids and Lower lids sliders
  move one lid only, so a blink stopped short of shut. A look that uses them gets blinks of its own, which
  take back what those sliders moved; the lashes take theirs from the skin as ever.
- **Size.** The body's model went from 17.6 to 34.6 MB and its packed file from 2.3 to 3.2 MB; a slider's key
  holds only the vertices it moves.
- Check: the regression test has every slider in a group of one tab, a sample of new ones moving the body,
  and lids opened wider shutting to the same place in a blink. Looked over on the motions page: pointed ears,
  fangs, slit pupils, a reshaped skull under hair, and the body sliders.

## Built: the Realistic body's hair draped over the body (0.1.28)

Asked for: hair that collides with the shoulders, arms and chest, "so it doesn't clip through and instead just
drapes down over top".

- **At rest** (`drape.js`, called from `realistic.js` `drapeHair`). A strand style is made on the body as
  built, and a strand only moves with the skin under its root, so on a heavier or broader build most of a
  long style lay under the skin (37,000 of 52,000 points on a heavy build, up to 59 mm deep). Each strand is
  now walked from root to tip: each piece is set down where the piece before ended, pointing as it was made,
  and where that puts it under the skin it is pushed out along the skin's normal and brought back to its
  length, which slides it along the surface. The skin is a cloud of points with normals (neck, shoulders,
  chest, back, the caps of the arms), thinned to one a centimetre and found through a grid; a point is under
  the skin when it is behind the plane of the nearest. About 17 ms for the longest style, kept until the
  sliders change.
- **In motion** (`springs.js` `fitColliders` `resting`, `bodyColliders` `snug`; `realistic-physics.js`).
  A lock that rested on a collider used to stop meeting it, so draped hair met nothing it lay on. Such a lock
  now keeps a copy of the collider, as small as lets its own joints rest. The hair's colliders on this body
  are as thick as the body is there (they sat a couple of centimetres under the skin), each breast's ball is
  one, and the hair's spring is stiffer and slowed more (`SOFT.hair.joint`). At amount 0 the hair meets
  nothing.
- Check: the regression test drapes a strand over a ball (outside it, lengths kept, hanging on below), and
  has no hair under the skin on a heavy and a broad build, with the hair still meeting the head, chest and a
  shoulder. Looked over on the motions page (`view=bust`, `bust-side`, `bust-back`, new) at rest, turning and
  dancing.
- Not yet: the chains are few (one a side), so in a fast turn part of a wide lock can still dip into the
  shoulder before its chain is pushed out.

## Built: sixteen strand hair styles grown for the Realistic body (0.1.29)

Asked for: more hairstyles "in this same type the new body has rather than the old types we had", made new or
converted from the old ones. The character ships six strand styles, four in use and two whose authors' terms
are unchecked, so new ones are grown.

- **The groomer** (`assets/scripts/groom.py`, run inside Blender by `make_realistic.py -- hair`). `Head` holds
  the scalp (the character's `scalp` vertex group, evened out over neighbours because it is painted roughly at
  its edge, and counted from a lower mark on the sides and nape than on the forehead) and a tree of the skin
  to keep hair off. `grow` picks roots by area and walks each strand out: it leaves the scalp the way the
  recipe combs it (`comb_part`, `comb_back`, `comb_crown`, …), turns to hang over `fall` metres, and where a
  step would go under the skin it is pushed out and slid along it, each strand at its own small distance
  (`layers`), which gives the hair body. `styled` then draws strands into locks (by where they lie part-way
  along, not by root: across a parting two near roots lie on opposite sides), waves or curls them and adds
  frizz. Hair is kept from hanging across the face under the brows (`clear_of_face`) unless a recipe says
  `over_face`, as a fringe does.
- **Gathered styles.** `gathered` leads each strand over the head to a tie (bent through a point up and back
  from between root and tie; the short way round from a temple to the nape crosses the cheek), and from the
  tie `tail` (a tail about a middle line that leaves the tie and turns to hang; `braid` plaits it in three),
  or `bun`, goes on as strands of its own.
- **The recipes** are `GROOMED` in `make_realistic.py`, sixteen so far, 250 to 990 KB each packed (10 MB in
  all). A style cut short at the hairline has its scalp painted nearly to it (`scalp_paint` `inset`), where
  long hair's paint stops 9 mm inside.
- **In the maker** nothing changed: a grown style is a file of ribbons like the others, so it is tied to the
  scalp, draped over the body and rigged to swing the same way. Hair's roughness went from 0.45 to 0.55 (the
  crown of a short style shone white).
- Check: the regression test builds every style, has the long grown ones swing with no hair under a heavy
  build's skin, and the short ones with nothing to swing. Each was looked over from the front, side and back
  on the motions page's new `hairs=` sheet, and the braid, ponytail and twin tails in the dance.
- Rough edges: the side part's fringe curls at the forehead; the pixie's swept fringe ends in a hard line;
  the mohawk's fan is thin seen from the front.

## Built: strand beards on the Realistic body (0.1.30)

Asked for: beards "in the same strand style" as the new hair.

- **Grown** by the groomer (`assets/scripts/groom.py`), which now grows on any marked patch of skin
  (`Head.patch`, `roots(..., on=)`), not only the scalp. The beard's patch is the character's
  `BeardShadowMask` (blue) with the lips and 2.5 mm round them taken out. `comb_beard` lies hair as a beard
  grows: down and out from the middle on the upper lip (meeting under the nose), forward under the jaw so it
  runs down the neck, down and a little towards the chin on the cheeks. Waves and curls may start a few
  millimetres from the root (`still`), as a beard is shorter than the 3 cm hair keeps straight.
- **The recipes** are `GROOMED_BEARDS` in `make_realistic.py -- beards`, each a part of the patch (`_lip`,
  `_chin`, `_round_mouth`, …) found from where the mouth is, and a length that grows from the cheekbones to
  the chin. Each has a picture of where it grows (`realistic-beard-<style>-skin.webp`), painted in its colour
  under it. 90 to 520 KB packed, 1.8 MB in all.
- **In the maker** a beard is a strand file like the brows (`strandKit(..., faces)`): each strand tied to the
  skin under its root, and the face's moves carried to it, so the chin's part opens with the jaw. It is also
  draped like the hair (`drapeHair`), but from its roots and over the face (`wholly`), against every point of
  the skin, 1.5 mm off it: a heavy build swells the face over a beard grown on the body as made. A draped
  point is pushed out again up to four times (`drape.js` `PUSHES`), for the crease under the jaw.
- **The look**: `realBeard`, `colours.beard` (else the hair's, a little darker); in `REALISTIC_FIELDS`,
  `REALISTIC_ONLY`, `realisticMenu` and `checkLook`.
- Check: the regression test builds every beard (strands, on the lower face, the chin's part coming down with
  `aa` and a moustache staying), a long beard on a heavy build counted inside the body by casting rays at the
  skin's triangles (judging by the nearest point's plane misleads in the chest's groove: under 0.5%), the paint
  under it, and Generate reading a beard. Looked over on the motions page (`beards=`, `view=chin`, `chin-side`)
  shut and open, and on the test page.
- Not yet: a long beard doesn't swing; stubble and a beard are chosen apart (a full beard over heavy stubble
  is darker at its edge).

## Built: clothes on the Realistic body (0.1.31)

Asked for: fit the Vitruvian character's own shirt and joggers onto the body, find good fabrics, and start
making "attractive/hot" fitted clothes (tank tops, crop tops, bras, panties, dolphin shorts, leggings,
miniskirts, dresses), drawn from how real ones are made.

- **Made on the base shape** by `assets/scripts/tailor.py` (`make_realistic.py -- clothes`, recipes in
  `GARMENTS`). A fitted garment is cut from the skin itself: a recipe gives every point of the skin how far
  inside the garment it is (metres), and the skin, split finer first, is cut where that is 0, so its edges are
  smooth lines. The piece is lifted off the skin (`LAYER_CLEAR`: underwear, fitted, over), pulled taut (each
  point drawn to its neighbours and pushed back out of the skin) and kept off the body with its hollows filled
  (`filled`: points only move outwards, towards their neighbours), so it spans the navel, the spine's groove and
  between the breasts as stretched cloth does. The edges are smoothed along themselves, get a hem (`trim`, its
  own material) and a thickness, and the texture coordinates are unwrapped along seams and laid out in metres,
  up the body.
- **What the skin is for cloth**: the nipples and the navel are laid on the curve of the skin round them
  (`bridged`: a quadratic fitted to a ring of skin), and between the legs smoothed (`flattened`, fading out).
  The skin's patches share points along their seams, welded first. A garment's edges are measured on the
  skin as it is (`Body.original`). The nipple is the point of the chest that stands furthest out of the curve
  of the skin round it (`stands_out`); the chest's furthest point forward is not it on this body.
- **Skirts** are rings round the trunk's outline (convex hull) at each height, from one centre, never
  narrower below the hips, flaring to the hem. The minidress is a bodice with its skirt sewn on over its hem.
- **The bra** follows a real one: a low gore, cups rising to where the straps are sewn, the outer edge
  curving smoothly down to the band, the band level and tallest at the sides. (Its first cut had a point at the
  side the user called a wing.)
- **The T-shirt and joggers** are the character's own (`assets/Shirt.blend`, `Pants.blend`, CC0, by Hope),
  already 3 to 22 mm off the base shape: decimated to 16% and their texture coordinates set in metres.
- **Fabrics**: six of Poly Haven's (CC0), downloaded to `_planning/Wanderworld asset packs/Fabrics/Poly Haven`
  with the user's OK; `-- fabrics` writes each 512 px: its colour as grey about white (the maker colours it),
  its normal map and its roughness. No CC0 lace was found; ShareTextures' licence bars passing files on.
- **In the maker** (`src/realistic-clothes.js`): every point of a garment is tied to the skin nearest it on the
  base shape (`carry.js`, moved out of `realistic.js`) and carried by the skin's moves, evened out over the
  skin first so cloth follows a growing breast but not its nipple. It is weighted as that skin is, springs
  included; points hanging loose (a skirt's hem) share their weights with the cloth round them, so a skirt
  hangs from both legs. Garments are worn inner to outer, a top over the bottom in the same layer, each kept
  off the skin and off the garment under it (`drape.js` `keepClear`, only from skin within 12 mm: a cloud with
  the covered skin taken out has its nearest point to the hole's middle at the hole's edge). The skin well
  under a close garment isn't drawn (`coveredSkin`).
- **The look**: `realWear` { bra, panties, top, bottom: { item, colour, fabric } }, in `checkLook`,
  `REALISTIC_FIELDS`, `REALISTIC_ONLY`, the realistic menu and the Clothes tab.
- Check: the regression test wears every garment (placed, weighted whole, skin hidden under the fitted ones),
  counts three outfits on a heavy build inside the skin by casting rays, and reads a look's and a design's
  clothes. Looked over in Blender (front, side, back, close) and on the motions page standing and walking.
- Not yet: skirts don't swing (they're carried by the hips and thighs); no lace or sheer fabric; dolphin shorts
  are fitted rather than loose; the clothes have one size of weave each.

## Built: the hips, skirts and lashes (0.1.32)

The user saw clothes move oddly at the hips in the animations, the hips look "really off" dancing, and the lashes
not lining the lids.

- **The hips were the body's own weights.** The game rig's weights (`weights/mannequin.npz`, which CharMorph
  marks experimental) put each buttock, the side of the hips and the waist up to the navel on the thigh, so a
  raised or turned leg folded the waist and crumpled the buttock, with or without clothes. The Vitruvian
  Project (CC0: the same character, 37,436 vertices in the same order, rigged by hand with Rigify) shares those
  between the hips and the thigh. `make_realistic.py` `project_parts` reads its vertex groups and gathers them
  onto the maker's bones (`PROJECT_TAKES`; its hip helpers stretch from the hips to the thigh and its knee turns
  half as far as the shin, so they're split half and half), taking over from 0.6 m to 1.06 m up and easing out
  by 0.48 m and 1.16 m (`HIPS_FROM`), within 28 cm of the middle so the hands keep theirs.
- **The buttocks' springs** now hang from the hips and take the hips' weight, as on the other bodies
  (`realistic-physics.js` `SOFT.butt`), with the other bodies' spring.
- **Clothes** (`realistic-clothes.js`): a garment's cloth and its trim are packed apart, each in its own box,
  so a seam's two copies of a point could round to different cells and not be welded: the weld now looks within
  0.1 mm, and welded points are given one place after fitting. That closed the row of holes along the miniskirt's
  hem and waistband. Every point's weights are evened with the cloth round it (`EVEN_WEIGHTS`: two points over a
  fold of skin are tied to either side of it), and half of what a point has on both legs goes to the hips
  (`SIDES`, `BETWEEN`): all of it left a skirt's middle behind as the thighs came forward in the dance; none
  let it drop between them.
- **Lashes**: the Project's (412, groomed by hand), the upper ones 1.25 times as long, the lower 0.6 and every
  third (`LASH_LENGTH`, `LOWER_LASHES_EVERY`).
- Looked over on the motions page: `view=hips`, `hips-side`, `hips-back` and `zoom=` are new for it.
- Not yet: skirts still don't swing, and in a deep squat a skirt's back hangs low; a pixel of the dolphin shorts'
  waistband can show through a tank top at the small of the back.

## Built: skirts that swing on the Realistic body, and a switch for skirts (0.1.33)

The user asked for the Realistic body's skirts to swing.

- **Chains, as on the other bodies.** `realistic-clothes.js` hangs the miniskirt, and the minidress below the
  waist (`HANGING`), on hair.js chains from the hips: 16 round, from the waist (`HANG_FROM`) or 3 cm under the
  garment's top. Only cloth that stands off the skin goes over to them: none within 1.6 cm, all from 3.5 cm
  (`FOLLOWS`, `SWINGS`), evened out over the cloth (`swingWeights`). With the whole skirt on chains, a thigh
  lifting under it came through between two of them, since this skirt lies only a centimetre or so off the
  hips and thighs and stands off them only towards its hem.
- **The chains follow the skin** (preview only, springs.js `follows`). Hanging straight down from the hips, as
  a loose skirt does, a fitted one hung off the thighs of a seated figure and away from the buttocks in a
  crouch. Each joint now swings towards where the skin would carry the cloth round it (`followOf`: those
  points' own weights, added up) and stretches or shrinks to reach it (0.6 to 1.8 times, `FOLLOW_STRETCH`), so
  seated, the skirt lies over the thighs as before, and dancing, the hem still swings out and settles. Such
  chains aren't pushed by the legs (`carried`): both thighs lifted the front middle chains, which bunched the
  front into the lap. A saved VRM swings them as the other bodies' skirts: from the hips.
- **A switch for skirts** (`physics.skirt`, physics.js), on both kinds of body, under **Movement** on the
  Clothes tab: off, a skirt follows the body as fitted and has no chains; the amount sets how far it swings.
- Looked over on the motions page: the miniskirt and the minidress walking, dancing, turning, sitting,
  sitting on the ground and crouching, from the front, side and back; switched off, as in 0.1.32.
- Not yet: skin shows through the minidress at the tops of the thighs when seated or crouching (as it did
  before this change); the back of a skirt spreads under a seated figure where the seat would be; at the
  bottom of a crouch, cloth can stand out over a thigh for a moment.

## Built: cleaner, detailed clothes on the Realistic body (0.1.34)

The user asked for more clothes and more detailed, realistic ones, each from reference pictures; while looking
they pointed out wobbly armholes, odd points at the shoulder tops, and nipples and the navel showing through.
The reference notes (every existing and planned garment: edges against the body's landmarks, seams, band widths,
stitching, hardware, how it sits) are `clothes-references.md` in the shared notes folder. This release redoes the
existing ten; the twenty new garments the user chose come next.

- **Clean edges** (`tailor.py`). A hem band's inner line is cut through the triangles along an evened distance
  from the edge (`edge_distance`, `split_at`), not taken from whole triangles. Edges, band lines and seams are
  kept as cut when the mesh is made lighter (the decimate's vertex group). Points the fitting pulled together are
  merged, and slivers collapsed.
- **Smooth necklines and armholes** (`make_realistic.py`). They're drawn on the body unrolled over the ridge of the
  shoulders (`_unrolled`): a rounded U for the neck, an ellipse for the armhole, so each runs straight over the
  shoulder; nothing reaches above the ridge (`RIDGE_OVER`), so a strap doesn't climb the neck.
- **Seams** are cut as clean lines where a garment's panels are sewn (`_seams`, `tailor.seamed`), and the panels
  kept apart: each is unwrapped on its own, so the fabric's weave lies evenly (`mend_unwrap` fixes the few
  triangles an unwrap fails on). Fabric coordinates are now in units of 4 m (`UV_METRES`; the kit wraps them to 0…1).
- **Detail pictures** (`detail.py`): a second set of texture coordinates lays the panels out in one square, and
  a 2048-pixel picture is baked from distances to the edges, bands and seams: folds, stitches, elastic, seams,
  ribbing, and pockets, lines and rivets placed on the body (`_details`). The maker draws it as occlusion (which a
  saved file keeps from 0.1.36 on: before then the exporter left it out), a bump over the fabric's weave, and thread colour (gold on denim). The kit packs the second
  coordinates (`uv1`).
- **How tops hang** (`tailor.tented`): the cloth is kept off a copy of the body whose front is brought out to the
  front of its outline at each height and down from the bust, coming back only `fall` for each metre down.
- **Nipples and the navel**: a slit the cut left at each nipple stopped them being pulled taut (only openings 15 cm
  round count as edges now: `OPENING`); the nipple tips and navel are smoothed for cloth (`NIPPLE_ROUND`,
  `SMOOTH_ROUND`); a small patch of skin all round which is hidden is hidden too (`ENCLOSED`). Widening the patch
  laid on the breast's curve flattened the breast's underside (the user saw it point up); kept at 2.4 cm.
- A garment's push out over one worn under it is evened over the cloth (`evenPush`), so a hem lies smoothly over
  a waistband.
- Looked over on the motions page, front, side and back, turning: every garment; `detail=0` is new.
- Not yet: the twenty new garments; lace, rib, mesh and sheer fabrics (sources found, CC0: 3dtextures.me lace,
  ambientCG, cgbookcase, TextureCan; none downloaded yet).

## Built: the midriff, the leggings' waistband and panels (0.1.35)

The user saw the bare midriff hidden between a crop top and leggings, and the leggings rising to a point under
the navel instead of a proper waistband (they sent a picture of real ones).

- **What's hidden** (`realistic-clothes.js` `coveredSkin`): a small patch of skin is filled in only when one
  garment covers all round it (each point keeps which garments cover it, a bit each), not when two bound it. Skin
  that a garment's edge is tied to is never hidden, and the hidden area is shrunk by one ring of points where it
  meets drawn skin: cloth well in from a hem could be nearest to skin just past it, which left notches of nothing
  under the leggings' hems. A regression test checks the midriff is drawn and the navel under a tank top isn't.
- **The leggings' waistband** (`leggings_top`): 2.2 cm under the navel, dipping 1.2 cm more at the middle in
  front, with its seam drawn 7.5 cm under the top and the band standing a little proud (`_details`).
- **Panels that lie flat**: the seams down the middle in front and behind are one cut, and the seams down the legs
  are on the same line as the side seams and reach 6 cm over the crotch (`INSEAM_UP`), so the cuts meet and
  the leggings and shorts come apart into front and back panels (each half a leg's tube with half the hips didn't
  lay out: it came out as rings). The fabric is laid out before the mesh is merged and made lighter, while its
  cuts are exact (`blender_object`), with minimum stretch.
- The motions page gains `view=feet`.

## Built: garment families, colours and 26 fabrics (0.1.36)

The user asked for many fabrics, colours they can mix, and garments reused as a base for others (leggings at
every rise and length, seamless, jeans and leather pants from the same pants), some of them sheer, in a system
that makes later garments easier to build. They sent pictures of real ones (ombré and high-waisted leggings,
leather pants, dolphin and booty shorts) and marked up what was still wrong as it went.

- **One spec** (`src/realistic-garments.json`, explained in `docs/GARMENTS.md`): fabrics, finishes, families and
  presets. `looks.js`, `realistic-cut.js` and `make_realistic.py` all read it.
- **Pants are one family**, built high-waisted to the ankles. The maker cuts them by four options: rise, length,
  style and sides, 192 combinations (`realistic-cut.js`). Each cut is a field, divided by its slope along the
  cloth, so that a band is as wide on a slant as on the level. Each edge's finish is drawn onto a copy of the
  style picture (`realistic-finish.js`, a CanvasTexture). The leggings and dolphin shorts are now presets of it, so
  saved looks open as they were. Eighteen items in all.
- **The leg edge** (`EDGES.leg`). A cheeky cut rises from the crotch towards each hip, in front (`front`) and
  behind (`back`, curving up under the buttock, with the cleft's cloth lifted a little so none hangs between the
  thighs). A dolphin split (`side`) is a rounded arch, 7 cm round the leg either side, with its foot eased into
  the hem. The legs' table is evened out over 7 cm, because its few millimetres of jitter zigzagged the arch, and
  a seam's two sides share one normal, so the band runs on across it. Splitting the triangles finer along an edge
  was tried and dropped: the finer points, each tied to its own skin, jittered once posed.
- **Hugging finishes**: a band whose finish `hugs` is drawn onto the skin (`drape.js` `hugSkin`), as an elastic
  is.
- **Colours**: a second colour fading top to bottom, and a colour for each edge's band. They're all vertex
  colours.
- **Fabrics**: 26, from Poly Haven, ambientCG, 3dtextures.me, TextureCan and cgbookcase (all CC0). Each is one
  file holding its three maps side by side (`kitfiles.js` `textureOf` takes them apart), because the package
  may list only 256 asset files. Sheer ones (georgette, tulle) and cut-out ones (fishnet, mesh, laces) are
  blended as far as their picture is clear, so fishnet too fine to draw from afar is a haze, not gone. The skin
  under them isn't hidden. DirectX normal maps (cgbookcase's, Fabric_Lace_036) were found by correlating each
  map's green with its height or opacity, and their green is turned over.
- **Saved files** keep each garment's style picture as occlusion (`exporter.js` passes `aoMap` on), with the
  vertex colours and sheerness.
- **Clothes tab**: a select for each option, the colour blend and second colour, and a box and colour for each
  band. Generate's menu lists the options, blends and band colours.
- **Tests**: every pants combination is cut and checked (cloth and trim, waistband at its rise, legs ending at their
  length), along with a check for the cloth under a cheeky cut's buttocks, the dolphin split's height, and the
  saved colour. The heavy-build panties allowance went from 12% to 13%: they were at 28 of 235 points before,
  and 29 now, with the new leggings over them changing what skin is hidden.
- The motions page gains `save=1`, which saves the figure as a `.glb` for the check page.

## Built: ready-made Realistic faces, and the skin's own colour (0.1.37)

The user tried to make a young woman to match their character's portrait and got a face that didn't look like
a real woman. Close renders on the faces page showed why, before any slider was touched:

- **Flat, grey skin.** The skin picture is one even beige with grey, unsaturated patches round the eyes, and the
  lips are nearly the skin's own colour. Real faces are redder on the cheeks, nose, ears and lips. The skin was
  also fully rough, with no shine at all, and the light stopped dead at its shadow's edge, which looks like
  plaster.
- **The base face.** At the middle of every slider the face is broad, with a long, square lower face, a wide
  nose with a round tip, and small eyes under heavy, straight brows (the default brow style is a thick one). No
  one slider fixes it; it takes twenty or so together (below).
- **Lashes and brows.** The lashes are there but too fine to read from a chat's distance; a little brown or black
  liner along them makes the eyes read. Red hair gives orange brows, where real ones are a darker auburn.

What changed:

- **The skin's own colour** (`realistic.js` `paintsOf`, `MADE`): two masks drawn in the browser instead of
  kept in the kit, as the head's picture is the face seen from the front. **Natural colour** (`realFlush`, 0…1,
  0.6 unless set) is soft patches on the cheeks (reaching up under the eyes, so the grey there doesn't show as a
  band), the nose, ears, chin and forehead, and a rose tint through the kit's lips mask; less of it on the dark
  skin (`FLUSH_DARK`). **Freckles** (`realFreckles`) are 900 dots of every size, the same every time, thickest
  over the nose and upper cheeks. Both go on under stubble and makeup, and are in a saved file's skin picture.
  A Blender rebuild wasn't needed.
- **Warmer skin** (`WARMTH_COLOURS`, through `made-all`): with the flush, every part of the skin gets a little
  warmer colour, its light and dark kept, so the face, neck and body still meet in one colour. A first try let
  light wrap round the skin in a shader (red furthest), but only the preview had it: a saved file looked greyer
  than the maker showed. The user's rule is that the maker shows what the file is, so everything here is in the
  skin's picture or the plain material. Sheen (`KHR_materials_sheen`, which glTF can hold) was tried too and laid
  a pink, powdery veil over the face. **A little shine** (`SKIN_ROUGHNESS` 0.92 of what the picture says) gives
  the forehead, nose and cheekbones a soft highlight; 0.8 looked oily.
- **Ten ready-made faces** (`looks.js` `REALISTIC_PRESETS`, in `BUILT_IN_PRESETS`), each with a face shape of
  its own: an oval, fine face (the freckled redhead, built from the user's portrait), a round, flat one, a long
  one with strong cheekbones, a long, narrow one with large eyes, a heart-shaped one, a square one in her
  forties; a slim, boyish man, a broad, heavy one, a long, chiselled one and a narrow one with a strong nose.
  At first the women shared one face shape and the men another, with small changes, and the user saw the same
  person with different skin and hair: each face slider moves a face only a little, even at its end, and the
  features sliders do too. A shape comes from many sliders together, the strong ones (build, age, head width,
  eye size and spacing, nose and chin length) far along. Eye size past about 0.5 makes the eyes bulge, and the
  lid sliders open them into a stare; chin length past -0.6 on a narrow chin leaves a kink at the jaw. The
  goatee and moustache read as stuck on, so the men use the short beard and stubble.
- The faces page (`/faces`, `dev/faces.js`) draws looks close up from the front and three-quarters under the
  stage's own lights: the Realistic presets unless `looks=` or `from=` (a file in `dev/out/`) says. `saved=1`
  draws beside each the avatar saved as a GLB and read back with three's GLTFLoader, to check the file looks as
  the maker shows it; `lights=engine` lights them as the Engine's 3D Avatars agent does.

## Built: hair draped as the body moves (0.1.37)

The user saw the Realistic hair hold the body's shape as it moved: swung off a shoulder it still bent round
where the shoulder had been, and with the arms up it bulged where they had been. The drape (drape.js) ran once,
as the avatar was built, and its bends were part of the hair from then on.

- **Tried and dropped.** Leaving the swinging part of the hair in its style and letting the springs' chains meet
  the body made it poof out: a style's strands run through the shoulders and arms as groomed, and a chain has only
  a few joints down each side, so it bends the hair at those alone. Draping over the trunk but not the arms left a
  bulge at the shoulders with the arms raised: the shoulder's top is the trunk's skin.
- **Draped as it moves** (`live-drape.js`, the preview only, with the hair's Movement switch): the hair is drawn
  in its style (`styled`), and each frame anything has moved, 700 guide strands are posed by the hair's bones (the
  springs' chains among them) and draped (drape.js) over the skin round the neck, shoulders, chest, back and arms,
  a centimetre apart and posed by its own bones. Every other strand follows its two nearest guides, point for
  point along its length. What each is pushed by is added after the hair is skinned (`drapeOffset`). About 9 ms
  each time on the user's machine; nothing is done while nothing moves.
- **Saved files** keep the hair draped as the body rests (its `position`); the exporter leaves the preview's own
  attributes out (`userData.previewOnly`).
- A style groomed to fan out over the shoulders (the wavy one) still does where nothing is under it: that's its
  groomed shape.

## Built: one body, the MakeHuman bodies retired (0.1.38)

The user asked to retire the MakeHuman Male and Female bodies and their clothes, keep a backup, keep the
accessories (jewellery, glasses, horns and the other bone-fixed pieces) to fit to the Realistic body later, and
have one **New avatar** button. The maker is mainly the body and its features now; clothes and accessories can
live in packages of their own.

- **Gone:** the two bodies, their hair, skins, races, anthro species, clothes and outfits, and everything that
  built or read them: most of `avatar.js` (now a few lines that build the Realistic body), `packs.js`,
  `layers.js`, `skin.js`, about half of `looks.js` and `panel.js`, the old menu in `generate.js`, the kit's
  `avatar-*` and `wardrobe/` files, the Blender scripts and models they were made from, and the masks and packs
  builders. The kit packer packs the Realistic body alone. The git history has all of it, up to commit
  `bfae62064`.
- **Old looks** (saved for the Male or Female body, or from Wanderworld) open on the Realistic body as a male or
  female build, with their height, hair colour, eye picture, colours, makeup and stubble (`checkLook`).
- **The wardrobe packs** are kept in the repository as the source for fitting their accessories to this body
  (with their fitted models, `assets/models/packs`), but taken out of the catalog
  (`scripts/catalog-incomplete.mjs` `INCOMPLETE_PACKAGE_IDS`), and the maker no longer reads them: every piece
  in them fits only the retired bodies.
- **The Start tab** has the ten ready-made faces and one **New avatar** button. Race presets wait until ears,
  horns and tails fit this body (the user's choice).

## Built: tabs, picture grids and settings with their values (0.1.39)

The user asked for a friendlier layout: tabs across the top, picture grids on the left, the avatar in the middle,
and the chosen item's settings, with their values, on the right.

- **Tabs across the top:** Presets, Face, Hair, Body, Outfit, Generate and Save, in place of Start, Generate, Body,
  Face, Skin and eyes, Hair, Clothes and Save.
- **Three columns** (`main.js` lays out what `panel.js` makes): on the left, the tab's categories and the chosen
  one's pictures; the avatar in the middle; on the right, the category's title, what it is, its controls and, for
  a group of sliders, **Reset these**, which puts them back to the body's own shape. Generate and Save have no
  categories, so their controls take the right column, wider. On a narrow screen the avatar stays at the top and
  the categories and controls scroll under it. The category chosen on each tab is kept while the maker is open.
- **Categories:** Face has the face's slider groups (Eyes with the eye pictures), Brows and Makeup; Hair has
  Hairstyle and Facial hair; Body has its slider groups (Build with Height first), Skin, Nails and Movement;
  Outfit has Top, Bottom, Bra and Panties, then Movement and Painted underwear. Every control kept its words.
- **A number box beside every slider:** −100 to 100 for a slider with two ends, 0 to 100 for one with one, and
  the height as a percentage. A number typed in it is kept to the slider's ends and applied as a drag is.
- **Pictures on the grids:** presets, hairstyles, beards, brows, makeup, garments and fabrics, each a tile of a
  picture sheet in the kit (`realistic-thumbs-<kind>.webp`, 8 tiles of 128 pixels across, in the order
  `src/thumbs.js` lists). `/thumbs` on the test page draws the sheets from the avatar itself (`dev/thumbs.js`):
  head and shoulders for a preset, the first preset's face with each hairstyle, the bearded preset with each
  beard, a close view of each brow style and each makeup preset, each garment alone on a plain build framed on
  the garment, and each fabric's weave, lit by its relief, in one cloth colour. The eyes' grid shows the irises
  of `realistic-eyes.webp`. The kit has 168 files.
- The test checks the tabs, that each sheet lists every item of its list, that every item finds its tile, and that
  each sheet in the kit is the size its list needs.
- **The Engine's theme:** the maker's colours and rounding are the Engine theme's custom properties
  (`--background`, `--card`, `--secondary`, `--border`, `--foreground`, `--muted-foreground`, `--primary`,
  `--primary-foreground`, `--destructive`, `--warning`, `--radius`), which reach into its shadow root, so it
  matches the user's app and any custom theme. The stage's glow is mixed from them too. Where a page has no theme
  (the test page), the maker's own colours stand in, light or dark as the browser is set.

## Built: the Look tab, toon shading saved in a VRM (0.1.40)

The user's rule: the Look tab holds only settings that are saved with the model, so they show wherever it's
imported. They chose a VRM only (a GLB says it's saved without them) and each part on by itself, off to start.

- **The Look tab** (after Outfit): Presets, then Skin, Hair (with the brows, lashes and beard), Eyes and
  Clothes. Each part has its switch first, then Shading (a shade colour, or the part's own darker; the edge's
  hardness and where it falls), Rim light (colour, strength, width, spread) and Outline (width in millimetres,
  colour, how much the light darkens it; none for the eyes, and round the hair and beard only, not the brows
  and lashes). The presets set every part at once: Realistic (all off), Soft toon, Outlined and Cel shaded;
  the toon ones leave the hair without an outline, as its thin strands would each be drawn in a dark line.
  Every page's first line says the Look is saved in a VRM and a GLB without it; Save as GLB says the same when
  any part is on.
- **The look:** `realLook`, { part: { on, toony, shift, shade?, rim, rimStrength, rimPower, rimLift, outline,
  outlineColour, outlineMix } }, checked by `checkLook` (looks.js `LOOK_PARTS`, `LOOK_SETTINGS`,
  `LOOK_PRESETS`), merged part by part like the other records. Generate leaves it alone.
- **The preview** (`src/look.js applyLook`, at the end of the build): each mesh of a part that's on is drawn
  with three-vrm's `MToonMaterial`, made from the same values the VRM saves (`mtoonValues`), with its base
  colour, picture, relief, see-through and sides; an outline is a second material drawn from the back, as
  three-vrm's loader adds it, and the mesh is drawn in the loader's render order. The shade is the shade colour
  times the part's picture (`shadeMultiplyTexture`), so the skin keeps its freckles and makeup in shade. The
  hair's live drape patches every material the hair is drawn with, after MToon's own set-up.
- **What toon shading can't carry:** a garment's colours on its points (a fade between two colours), its detail
  picture (seams, stitching) and roughness. A garment with its Look on is drawn in one colour, between its two
  if it fades, without the detail, in the preview and the VRM alike, and its page says so.
- **The VRM** (`exporter.js`): each toon part is written once, from its realistic material with the colour it's
  drawn in, carrying `VRMC_materials_mtoon` (listed in `extensionsUsed`); its outline is the reader's to draw.
  Its standard material stays as the fallback for readers that don't know VRM. A GLB is written from the
  realistic materials, as before.
- **Proof:** the test turns a look's parts on, checks the preview's materials, saves a GLB (no MToon, no outline)
  and a VRM, and reads the VRM back with three-vrm's `VRMLoaderPlugin`: each toon part is an `MToonMaterial` with
  the preview's values, colours and outline, and a part left off is read back realistic. In the browser,
  `/faces?saved=vrm&lights=engine` drew two looks beside their saved VRMs under the Engine's chat lighting, and they
  matched.

## Built: tops as a family (0.1.41)

The user asked for tops, skirts and dresses as families, after the Look tab. Tops come first, as their own
release: one garment, `top`, cut to any of these:

- **Neckline:** crew, scoop, V, deep V, square, boat, strapless (which leaves the arms bare as well) and off the
  shoulders (level across the upper arms).
- **Sleeves:** thin straps, straps, wide straps, cap, short, elbow, three-quarter and long sleeves.
- **Length:** cropped under the bust, cropped above the navel, to the waist, to the hips, over the hips.
- **Edges:** knit bands, ribbed bands, a binding in the trim colour, or bonded.

The tank top and the crop top are its presets now, with the same item names, so saved looks open as they were;
seven more are new (cami, tube top, fitted and V-neck T-shirts, long-sleeved top, square-neck top, off-shoulder
top). `docs/GARMENTS.md` (Tops) has how it's made.

- **Two new kinds of edge** (`realistic-cut.js` and `make_realistic.py`, measured the same): `neckline`, drawn
  on the body unrolled over the shoulders as the tank top's was, or level; and `sleeve`, an armhole as the tank
  top's, its straps the width left between it and the neckline, or a sleeve cut straight across the arm at a
  length from the shoulder joint. A `level` edge can keep what's above it (a top's hem).
- **Arms:** where the arm begins is the trunk's side under the armpit and straight up from there over the
  shoulder. The trunk's own outline narrows to the neck over the shoulders, so used up there it counted the tops
  of the shoulders as arm and the front and back stayed joined.
- **Seams:** a set-in seam round each armhole and one under each sleeve. Each seam of a top runs 2 cm past the
  armhole's, so they cross. Where two seams only met, the panels stayed joined by a triangle and the layout
  folded over itself (14,000 of its triangles were thrown out); with them crossing, 82 are, as the pants' 74.
- **Landmarks:** the bust's height, the trunk's width by height and the arm's line are in the body's file now.
- **Checked:** every neckline, sleeve and length together (320 cuts), and each edge finish, cut in the regression
  test, the hem where its length says; straps leave the arms bare, each longer sleeve reaches further, each deeper
  neckline starts lower, and
  strapless leaves nothing over its line. On the motions page every preset was looked over from the front, the
  back and the side, and a long-sleeved top through waving, dancing, celebrating and crouching.

## Built: sliders that reach far enough, and a Generate that knows what they do (0.1.41)

The user found that Generate and Revise didn't make the face look like the portrait. Many sliders barely changed
anything, some looked much the same at both ends, and the model couldn't know what a change would do. Blush and
the chest were too weak as well. They also asked to be sure the model can only answer with valid values.

- **Measured:** each slider adds its shape key in proportion to its value, so its reach is its key's. Of the 146,
  15 moved no point more than 3 mm at their end and 57 under 5 mm (the nose's width 2.5 mm, the lips' fullness
  3.1 mm, the philtrum and the lid crease 0.7 mm). At both ends such a slider is nearly the face as made, which is
  why its ends looked alike.
- **Longer tracks:** `dev/reach.mjs` measures each key's furthest move on the body and writes
  `src/realistic-reach.json`. A face slider that moves less than 6 mm runs further, up to three times its key (in
  halves), so 59 now reach about 6 mm; the ethnic features (blends towards an average face), the fantasy shapes
  and the body's sliders keep their ends, but for the breasts, which run to twice theirs for larger chests.
  `looks.js` `SHAPE_RANGE` holds every slider's range: `checkLook`, the build (`realistic.js`) and the panel
  read it, and a slider's box still reads -100 to 100 of its track. A value is still how much of its key is used,
  so a look made before, and every ready-made face, reads the same. Each widened slider was drawn at both of its
  new ends (the faces page, `from=sweep`): none breaks the face. Rerun `dev/reach.mjs` after the body is rebuilt;
  the regression test checks the file matches the keys.
- **Makeup:** each layer's strength runs to 2 (`MAKEUP_MOST`); 1 is as it was (the ready-made makeup uses about
  half). Past 1 the paint is laid on fully and its own colour shows more over the skin's light and dark, so a
  bold blush shows; the skin's own flush is painted as before.
- **What the model is told:** each slider's range and how many millimetres its end moves the face or body, that
  a slider of a few millimetres barely shows unless set near its end, which sliders make a likeness (the face's
  shape, the eyes, nose and mouth, the features), and in Revise to move them boldly where the pictures still
  differ. Makeup's amounts are 0 to 2.
- **Only valid values:** a model's answer goes through `readRealisticDesign` and `checkLook`, which keep only a
  look's own fields, hold each number to its range and take each choice only from its list. A regression test
  feeds it 400 random answers (numbers out of range, wrong types, unknown fields and values) and checks that
  every look it gives is one `checkLook` leaves as it is, each slider within its range.

## Built: skirts as a family, kept out of the legs as they move (0.1.42)

The user asked for tops, skirts and dresses as families; skirts are the second release. One garment, `skirt`,
cut to any of these:

- **Waist:** high (at the waist), mid (just under the navel) or low on the hips.
- **Length:** micro, mini, above the knee, to the knee, midi or maxi.
- **Cut:** straight, A-line or pleated. A cut changes the skirt's shape, not only where it's cut, so each is a
  base of its own (`bases` in the spec: `realistic-cloth-skirt-<cut>`), built from the waist to the ankles, and a
  variant names the base it's cut from (`realistic-cut.js` `variantOf` `file`). The A-line flares 20 cm for each
  metre under the hips, so every length has the same slope; the pleated one is the A-line in 32 knife pleats,
  stitched flat over the hips and open 6 cm under them (`tailor.ring_skirt` `angle` and `pleats`).
- **Style:** tailored (a 3.2 cm waistband, `skirt_band`, and a deep blind hem, `blind_hem`, new finishes), jeans
  (the jeans waistband and hem, with the fly, pockets, yoke, belt loops and rivets drawn for each waist), or an
  elastic waist with a free hem.

The miniskirt is a preset of it, under its old name, so saved looks open as they were; the micro skirt, pleated
miniskirt, pencil skirt, A-line skirt, pleated midi skirt and maxi skirt are new. `docs/GARMENTS.md` (Skirts) has
how it's made.

- **Kept out of the legs** (`live-drape.js` `liveCloth`, the preview's, as the hair's drape is). A skirt past the
  thighs showed the knee through it walking, sitting and crouching: its cloth there is carried by both legs and
  the hips, not by the knee. Each frame the body moves, every point of a hanging garment is pushed out of the legs
  and the hands under the hips as they are now: first from each leg bone's line to the leg's own thickness on that
  side (measured from the skin each frame, along the bone and round it, so a kneecap counts), then to 6 mm off the
  skin. About 4.5 ms a frame. A saved file has the springs only, as before.
- **Checked:** every waist, length and cut together, and each style (56 cuts), in the regression test, the
  waistband at its waist and the hem at its length; an A-line is wider at the hem than a straight skirt and a
  pleated one is pleated there; at rest the skirt lies as worn, and mid-stride no cloth is left inside the knee.
  A pencil skirt is in the heavy build's outfits that must stay outside the skin. On the motions page each preset
  was looked over standing, walking, dancing, sitting and crouching, and the jeans miniskirt close up in front and
  behind.

## Built: dresses as a family (0.1.43)

The last of the tops, skirts and dresses the user asked for. One garment, `dress`, with the tops' necklines and
sleeves, the skirts' lengths and cuts, and edges (knit bands with a free hem, a binding all round, or clean-cut
with a blind hem). The minidress is a preset under its old name; the slip dress, T-shirt dress, sundress, maxi
dress, long-sleeved dress, pleated midi dress, strapless dress and off-shoulder dress are new. `docs/GARMENTS.md`
(Dresses) has how it's made.

- **Built** (`make_realistic.py`): a top's bodice at its fullest down to just under the waist, with a skirt base
  sewn on 1.5 cm over its hem, for each cut (`realistic-cloth-dress-<cut>`). The bodice is cut from the skin's own
  points, so nothing is made lighter after and the skirt keeps every ring. Its waist is the trunk's: a long sleeve
  goes on past it down the arm.
- **Seamed apart:** the bodice as a top is, the skirt as a skirt is, before they're put together (`tailor.together`
  keeps each one's seam points). Seamed as one, the A-line and pleated dresses were laid out wrongly and slit up
  the side, as the sleeves' seams ran down a skirt as far out as the arms.
- **What's arm:** an A-line skirt below the hips is further out than the trunk's side, so the sleeve edge cut it
  away as arm. A point is the arm's now only within 15 cm of the arm's line too (`realistic-cut.js` and
  `make_realistic.py` alike): sleeve cloth lies within 7 cm of it, a flared skirt 32 cm or more. Every top cuts as
  before.
- **Checked:** every neckline with every sleeve at one length and cut, every length with every cut, and each edge
  style (85 cuts), in the regression test: the hem at its length, straps leaving the arms bare, strapless leaving
  nothing over its line. On the motions page the presets standing, walking, dancing and sitting, and the clothes
  picture sheet drawn again.

## Built: sliders that do what they say, both ways, each with its reset (0.1.44)

The user found Eye tilt and Inner eye corners moved the skin over the eyes rather than the eyes, many sliders
couldn't go below where they start (lids couldn't narrow, the neck couldn't thin), there was no slider for the
nose's width along its sides or the fuller skin beside it, nor for the mouth's height; they asked for plain words
at the sliders' ends instead of "As built", a reset for each slider as well as each section, and "Censor" for
the painted underwear.

- **Carved keys** (`make_realistic.py` `CARVED`): shape keys made in the script, for what the character has no
  morph for, named in the body file's slider list with the rest. Eye tilt turns each eye's opening (both lids and
  corners, the skin round them, not the eyeball) about the eye's middle, fading out before the brows and the nose;
  Inner eye corners moves the corner by the tear duct up or down. They take the place of the character's
  Eyes_EyelidsAngle morphs, which moved only the fold over the eye (116 points of the upper lid) and, further out,
  pulled it off the eyeball. Both are held to about 4 mm at the corner (`dev/reach.mjs` FURTHER). Nose width
  scales the nose between the eyes and the nostrils out from its middle (half as wide to half again; the old one,
  the base by the nostrils, is Nose base width now); Beside the nose brings the skin between the nose and the
  cheek forward; Mouth height moves the lips and the skin round them, and the teeth, gums and tongue inside, up or
  down, fading out before the nose and down the chin.
- **Both ways:** 19 sliders that only added their morph now run backwards too (areolas, nipples, shoulders, upper
  back, trapezius, ribs, belly, navel, the buttocks' crease and cleft, forearms, hand thickness, neck thickness,
  both lids, ear height, depth and lobes), each looked at at its far end. Breast size stays one way: backwards it
  caves the chest in (Flat chest makes it smaller).
- **Words:** one-way sliders start at "Min"; nothing says "As built" or "the skin's own" any more.
- **Resets:** a ↺ beside each slider's box puts that one back (a makeup layer's takes that layer off); "Reset this
  section" under each section's sliders, Skin and each Look part included. The painted underwear's section is
  Censor.
- Pants: the micro length is level all round (it rose 3 cm behind).
- The faces page takes `distance` and `drop` to frame the body.
- **Checked:** every new and two-way slider drawn at its ends on the faces page; the regression test (slider keys,
  ranges and reach); the panel's resets tried in the browser.

## Built: clothes that don't clip on fuller builds or in poses (0.1.45)

The user made the buttocks larger and saw skin and panties through micro shorts, a gap at the cleft, and the
crotch coming through in a crouch.

- **Skin under another garment's edge** (`coveredSkin`): the skin a garment's edge is tied to was drawn whatever
  covered it, so the panties' leg line was drawn under the shorts and showed through as the legs moved. It's drawn
  only for that garment now; another that covers it well in from its own edges hides it. A patch of skin is filled
  in when one garment covers three quarters of its rim (`ENCLOSED_BY`), not all of it: under the shorts' fly, the
  panties covering a little of the rim left a patch drawn. The bare midriff between two garments still shows.
- **The cleft:** the panels either side of the seam down the back were made lighter apart in Blender, and their
  points were up to half a millimetre apart, past the weld (0.1 mm): each took its weights from its own buttock and
  the seam opened 2 mm posed. The weld is 0.5 mm now (`WELD`); about 230 more seam points of the pants are one.
- **A garment worn under another isn't drawn where that covers it** (`hideUnder`): within 12 mm of the outer
  garment's cloth, well in from its edges, not under a sheer one. Each is weighted as its own cloth, so posed, tight
  panties came through shorts; hidden, they can't, and a saved file is lighter.
- **The preview keeps every bottom out of the drawn skin as the body moves** (`liveCloth`, which the skirts had):
  shorts, pants, leggings and joggers too, not only what hangs. Only drawn skin counts (what's hidden can't show
  through), and only a loose garment is pushed out from the legs' bones; underwear is left as it lies. As much as a
  point is pushed at rest is taken off, so the avatar standing still looks as built.
- **Checked:** the regression test (panties under shorts leave no skin drawn that the shorts alone hide; the
  midriff still drawn); on the motions page micro shorts over panties on a fuller build standing, walking, dancing,
  sitting and crouching. Left: in the deepest crouch a fleck at the bottom of the cleft.

## Built: panties as a family (0.1.46)

The user found the panties too low on the inner thigh, like shorts, and sent pictures of real ones and of styles
(thong, tanga, Brazilian, bikini, hipster, high-cut, briefs, boyshorts, strings) and of waistbands that sit up on
the hips.

- **The leg line** follows the crease of the leg from a narrow gusset (`opening`, `docs/GARMENTS.md`): 5 cm out in
  front, a bikini's is 4.5 cm over the crotch (the old one's 2 cm). The gusset ends 12 mm over the crotch, on the
  body, not hanging between the thighs.
- **Choices:** waist, waistband shape, ten cuts, band or string sides, four edges (one a lace trim). Thirteen
  presets; the old cheeky panties keep their name.
- **What's hidden under them:** skin is hidden by the cloth over it measured from the skin's surface (`above`), not
  its nearest point (1.5 cm apart on the buttocks, which made panties seem 9 mm off and hide none of it); a point of
  the skin no cloth is nearest to is hidden when most of its neighbours are (`FILL_AROUND`), and underwear hides the
  skin from 8 mm in from its edges (`HIDE_IN_UNDER`), not 15. A garment's gaps of a few millimetres where seams
  cross aren't counted as its edges (`OPENING`), and points on its open edges within 3 mm are one (`SEAM_CLOSE`).
- **Checked:** every cut (183) in the regression test, its waistband at its waist, a bikini's leg line up the crease,
  a thong's buttocks bare, boxer briefs down the thigh; each preset from the front, three-quarters and behind.
- **Left:** with Censor off, a few flecks of skin still show through the back of some cuts; a small tab at the
  gusset from three-quarters; the painted underwear (Censor) keeps its old leg line.

## Built: the Outfit tab by kind (0.1.56)

The user asked for the Outfit tab to pick the type of clothing, with the item's style, cut, length and fit among
its options, so that Leggings is listed once under Bottom and high-waisted is one of its choices, and jeans and
leather pants stay apart from leggings to get details of their own.

- **Kinds** (`realistic-garments.json` `kinds`, `looks.js` `REALISTIC_KINDS`, `kindOf`): Top, Loose T-shirt and
  Dress in the top's place; Leggings (leggings and close shorts), Pants (jeans, leather pants, denim shorts),
  Skirt and Joggers in the bottom's; Bra; Panties. Each kind's tile is its first style's picture.
- **Styles:** a kind's presets, a small picture grid at the top of its controls (none for a kind with one).
  Picking a style starts the garment afresh with that preset's choices, fabric and colour; picking the kind
  already worn keeps its style and changes.
- **Saved looks:** a look's realWear still names a preset as its `item`, each a kind's style, so every saved look
  opens as it was, under its kind. Nothing had to be moved over.
- The test checks every garment is one kind's style, once, in that kind's place.

## Built: jeans with real pockets, a fly, belt loops and metal (0.1.57)

The user asked for pants with real buttons, pockets and zips, as the next step of the plan: the painted pockets,
fly and button didn't look good on jeans and leather pants.

- **Built on as they're cut** (`realistic-cut.js` `sewOn`, docs/GARMENTS.md "What jeans have sewn on"): front
  scoop pockets cut open with a facing behind and their edge standing off it, back patch pockets, a J fly and five
  belt loops copied out of the cloth and lifted onto it, each topstitched along its own edge. They follow every
  rise, waistband, length and fit, and low-rise jeans get shorter back pockets.
- **Metal** (`realistic-metal.js`): a button, four rivets and a zip's pull, modelled, set on the cloth as worn and
  weighted as it is; hidden under a top worn over them; kept shiny in a saved file.
- The pants' jeans style picture is now its seams, topstitching and yoke only (`denim-{rise}`); the old painted
  ones are gone from the kit. The clothes thumbnails were drawn again.
- The test checks every rise and length has its pieces and metal, leggings have none, the metal is drawn, saved,
  and hidden under a tee.

## Built: leg shapes for pants (0.1.58)

The user asked for the leg shapes next, the first part of pants with a cut of their own.

- **Five bases** (the pants family's `bases`, `make_realistic.py` `leg_shaped`): skinny (as before), straight,
  bootcut, flared and wide, each built from the skin-tight pants by pushing each leg out round its middle to a
  round tube of the base's radii at the ankle, the knee and the thigh, easing in under the crotch and kept off the
  middle. Each has its own fits and style pictures; the old single pants file is gone from the kit.
- **A Leg shape choice** for every pair of pants, leggings too, and four new presets: straight-leg, bootcut and
  wide-leg jeans under Pants, flared leggings under Leggings. Thumbnails drawn again.
- The test checks each shape is cut from its own base and is the shape it says at the knee and over the hem.

## Built: trousers and cargo pants (0.1.59)

The user asked for trousers with slant pockets next, and cargo pants with bulkier pockets.

- **Two pants styles** with their own pieces (`realistic-cut.js`, docs/GARMENTS.md "What pants have sewn on"):
  trousers, with slant pockets, welt pockets behind and a flat button; cargo, with slant pockets, bellows pockets
  filled out on the thighs under snapped flaps, and flapped patch pockets behind. Pieces may overlap now, a flap
  over its pocket. Snaps and a flat button join the metal.
- **Back pockets placed from the waistline:** the user asked for them to sit as far under the waistband at
  every rise; they had been held down to a height over the hips, far under a high-rise band.
- **Four presets in two new kinds:** tailored and plaid trousers under Trousers, cargo pants and cargo shorts under
  Cargo pants; Pants is now Jeans. Thumbnails drawn again.
- No new fabric: the trousers are in the smooth scuba and the check, the cargo pants in the bold-twill denim. A
  wool suiting and a cotton twill would suit them better, but would be new downloads.

## Built: straighter stitching (0.1.60)

The user asked for the stitching to look straighter, not jagged or crooked. A finish's rows of stitches were drawn
where a distance from the edge, known at each triangle's corners and blended across it, reached the row's: on
triangles a centimetre or so wide the rows bent at every side. Each pixel is now measured from the edge's own line
in the garment as cut (`realistic-finish.js` `edgeLines`, `nearestOf`), and its dashes from how far along that line
it is, so the rows run parallel to their edge: waistbands, hems, pocket openings, patch pockets, flaps, fly and
loops. The stitching baked into the style pictures (seams, the fly's J, a yoke) is as it was.

## Built: tucked in, skirts facing out, shapes under snug clothes (0.1.61)

The user asked to fix a tee's hem showing in blotches over a skirt, for a snug garment worn over another to bump
out over it (panty lines under leggings, a waistband under a fitted top), and for a Tucked in choice for tops cut
where they meet the waistline.

- **Skirts face out** (`tailor.py` `ring_skirt` wound the other way; skirts and dresses built again): their
  normals faced in, so their thickness lay inside them and a top worn over one wasn't kept outside it.
- **Tucked in** for tops (`wornOf`, `variantOf` `tuck`): cut 1.5 cm under the waistband of what's worn below and
  worn under it; untucked, a top is now worn over a skirt too, not under it.
- **Over what's under:** pushed out within 4 cm of it, a snug garment 3.5 mm over it and evened less, and gripping
  bands standing 1.5 mm proud under it (docs/GARMENTS.md "Worn over and under").
- **Lines of what's under:** the user couldn't see the panty lines the shape alone made, so a snug garment has the
  gripping edges of what's under it drawn into its picture as ridges (`realistic-finish.js` `gripLines`), with a
  Show what's under it slider on each garment (none to twice as made); a bra's lines, which the user found strong,
  at half as made.
- The test checks a skirt faces out, and a tee tucked into jeans and a skirt and untucked over them.

## Built: the denim miniskirt with the jeans' pieces (0.1.62)

The user asked for the denim miniskirt next: skirts in the jeans style now have the jeans' pieces built on (scoop
pockets, rivets, a fly, belt loops, patch pockets behind, a button and a zip), on every cut, waist and length. Their
picture is the skirt's seams, the yoke and the middle in front under the fly (`skirt-denim-{rise}`, `_jeans`
`built`); the painted-pocket pictures are gone.

## Built: pockets to choose, ragged hems and tears (0.1.63)

The user asked for distressed jeans (ragged hems on legs and skirts, tears at places they pick, the skin showing
through) and for a choice of front pockets, back pockets or both.

- **Pockets:** front and back, front only, back only or none, on jeans, trousers, cargo pants and jeans skirts.
- **Ragged hems:** cut uneven and frayed, loose threads hanging, on any pants or skirt.
- **Tears:** at the knees, the front, sides and backs of the thighs and low on the buttocks, each picked on its
  own: holes with pale threads across them and a frayed fringe, the skin and what's worn under showing through.
- Saved files keep the tears as shading only (docs/GARMENTS.md "Pockets, ragged hems and tears").

## Built: tears of every kind and size, moved where wanted (0.1.64)

The user asked for options on each tear: its length and width, whether it's open, has threads through it or is
just worn thin, barely see-through, and moving it up, down and across within its place. Each picked tear has a
kind, a width, a length and two sliders to move it (`realistic-cut.js` `tearOf`, `TEAR_KINDS`, `TEAR_SIZE`,
`TEAR_SHIFT`); a look keeps a tear as made by its place's name alone, as before.

## Built: frayed cloth kept in saved files (0.1.65)

The user asked whether frayed cloth could be saved in a .glb and a .vrm as sheer fabrics are. A frayed garment's
look is baked into one picture as it's saved, its holes cut out with glTF's alpha mask (`exporter.js`
`frayedPicture`), about a megabyte a garment; checked by opening a saved file on the check page.

## Built: pale threads in toon VRMs (0.1.66)

The user asked for the worn threads to be pale in toon VRMs too: a frayed toon part's picture now holds its colour,
its threads pale, the material white and its shade colour a share of that colour (`exporter.js`); checked by
saving a toon .vrm and opening it on the check page.

## Built: rough edges looked at again (0.1.67)

The user asked for the rough edges to be checked first:

- **A top over a skirt:** the skirt's band and its belt loop behind came through a tee in a notch. What a garment is
  kept clear of was found only within its points' box (`drape.js` `skinCloud`), so a top's points just over the
  band found nothing and weren't pushed out, and the band came through between them and the next: the box now has a
  cell's margin. And a garment worn under another isn't drawn within 2 cm under it (`COVER_NEAR`, was 1.2), so a
  belt loop standing out between the outer one's points is hidden too.
- **The dark spot in a baggy maxi dress's V neck:** the painted bra under it, as the user thought; it isn't there
  with the painted underwear off.
- **The triangle bra's strap and the bikini's point:** not to be seen now.
- **A pocket's facing:** its edges under the front aren't openings (`raise` -1), so they aren't rimmed.
- Left: a small notch where a belt loop's foot meets a tee's hem behind; faint short dashes under a denim skirt's
  pockets; a thin pale sliver under the booty shorts behind.

## Built: races, a head size and fantasy skins (0.1.68)

The user asked for the accessories next, with race presets. The races come first, from what the body has:

- **Race** (the Body tab's first page, `looks.js` `RACES`, `racePatch`): human, elf, half-elf, dwarf, halfling,
  gnome, half-orc, tiefling. Each is the height, sliders (`RACE_SHAPES`), skin colour and eyes it sets, and a long
  beard for a dwarf man without one. Picking another race puts back every slider any race sets, the height and the
  skin's colour; the eyes and a beard stay, as a look's own. The look keeps `realRace` for the page to show; an old
  look's `race` (the retired bodies') is still dropped.
- **Head size** (`head_size`, Build): made in the maker, not the body's file (`realistic.js` `addHeadSize`). Every
  point the Head and eye joints carry moves out from the Head joint by a fifth at the key's end, as much as those
  joints carry it, so the neck blends in and what's tied to the skin follows. Its track runs to twice its key,
  0.6 to 1.4 times (`dev/reach.mjs` `MADE`). A dwarf's head is 1.16, a halfling's 1.2, a gnome's 1.36.
- **Fantasy skin** (`colours.skin`, `realSkinTint`, `SKIN_COLOURS`): the colour's hue over the skin's light and
  dark, and half of the colour itself, for its depth. It's kept off the painted underwear (`bareMask`: the part's
  light picture with and without it compared), and the flush under it shows that much less.
- Next for races: horns (four styles), tusks (two) and a tail on springs, made in Blender by ThatOneCan for this
  body (being built), then picture tiles for the Race page.

## Built: horns, tusks and a tail (0.1.69)

- **The parts** (`assets/scripts/make_realistic.py` `make_parts`, run as `-- parts`; ThatOneCan, CC0):
  `realistic-parts.glb`, packed to `kit/avatar/realistic-parts.pack.png` with its picture. Four horns (nubs,
  swept, ram, tall), two tusks (small, large) and a tail with a spade, measured from this body's skull, mouth
  corners and sacrum. Each mesh has its `roots` and the tail its `centreline` (10 points, root to tip), which the
  kit packer keeps.
- **Worn** (`realistic-parts.js` `partsFor`): `realHorns`, `realTusks`, `realTail` and `colours.horns`. Each
  point goes with the root nearest it, moved as the skin under that root is (carry's nearest vertices), so a
  pair moves apart as the head widens; the horns and tusks grow round their roots as the head's size does. The
  horns and tusks are a grey grain picture under their colour; the tail is the skin's colour as one colour
  (`skinColourOf`: the skin pictures' middle colour at the tone, with a fantasy colour laid over it).
- **The tail swings** (`realistic-physics.js` `wearTail`): a bone at each point of its centreline from the hips,
  each of its points on the two either side of where it lies along it, a `Tail` spring (`springs.js`
  `TAIL_JOINT`) meeting the legs' capsules. `physics.tail` switches it and sets how far (`physics.js`).
- The Look tab draws them as the skin; the races put back horns, tusks and a tail as they do the rest (a
  tiefling's ram's horns and tail, a half-orc's small tusks). Picture tiles for the races, horns and tusks
  (`thumbs.js`: every race in one frame, so their heights show).
- Rough edges: strand hair isn't parted round a horn (it passes through it where the two meet); the tusks are on
  the Head joint, so they don't follow the jaw as the mouth opens; a high waistband covers the tail's root.

## Built: the accessories pack on this body, the head first (0.1.71)

The user asked for the accessories next (tusks following the lower lip came first, in 0.1.70). The first slice is
the head's 27 pieces that don't meet the hair: glasses and goggles, face masks, earrings and the headset, the
circlet, face piercings and the head mirror, and the antlers and horns.

- **Refitted in Blender** (`assets/scripts/make_accessories.py`, ThatOneCan, CC0): each piece as the pack fitted it
  to the retired female body, moved onto this one by landmarks measured on both heads (eyes, nose, mouth, chin,
  crown, nape, temples, a ring over the skull, each ear's top, lobe, front and back). A thin-plate spline between
  them is refined by points all over the old head carried onto the new skin. Rigid pieces move each part whole by
  the best rotation, uniform scale and move. Masks are warped, then kept a little clear of the skin.
  `assets/models/accessories/realistic-acc-<id>.glb`, each with its `kind` ("rigid" or "hug") and `roots`.
- **The pack** (`scripts/build-3d-avatar-maker-packs.mjs`, restored for this body): `realistic/<slot>.pack.png`
  bundles with their pictures inside, `avatar-pack.json` format 2 (`body` "realistic-1") from
  `assets/accessories.json` (each piece's label, author, licence, credit and `hides`). The old bodies' bundles are
  gone. The pack is 0.3.00, 1.5 MB.
- **The maker** (`packs.js`, `realistic-accessories.js`): the installed packs are found and their indexes read
  as untrusted data. `realAccessories` holds one piece a slot (`ACCESSORY_SLOTS`), kept while its pack isn't
  installed. A rigid piece goes with the skin under its roots (`byRoots`, shared with the race's horns) and grows
  round them with the head's size. A hugging one is carried point by point and given the face's moves, so a mask
  opens with the mouth. A piece that `hides` "hair" leaves the hair and its painted scalp out. The Outfit tab has a
  page for each slot. CC BY credits go into the licence note, and a VRM's `creditNotation` is "required" with
  one worn (`accessoryCredits`). The test page serves the repo's packs as installed ones.
- Next in the refit: hats over strand hair, then jewellery on the neck, wrists and ankles, wings and the pack's
  tails, held things with a grip.

## Built: natural hairstyles, and hats the hair goes under (0.1.72, pack 0.3.01)

The user asked for the hairstyles to look natural first ("a few of them poof out weirdly, or stick off the head at
odd angles, or have weird bangs"), then hats over strand hair: "hats shouldn't be resized to fit over hair, hair
should move to fit under the hats."

- **Hair** (`assets/scripts/groom.py`, the recipes in `make_realistic.py`):
  - The band across the pixie's and side part's forehead came from `clear_of_face`, which snapped fringe points to
    the face's sides; now a strand near the brows ends there.
  - A `hug` key lays the comb along the scalp and pulls a strand risen past its layer back down. That takes the
    poof and flare out of the undercut and curly.
  - Gathered styles lie on the skin up to the tie, over the ears, so no sheet stands off behind the ear.
  - Ribbons narrow to a point at the root (`HAIR_ROOT`), and tails and braids face out from their own middle.
  - The pixie, side part and fringe have fine fringes of their own. The mohawk is a crest, shorter behind.
- **Hats** (`make_accessories.py` `PIECES["head"]`): 22 hats, hoods and helmets on the bald head at their own size.
  Rigid helmets and the top hat sit on the crown; soft hats hug the skull. Each is kept 5 mm off it where hair
  goes, the room flattened hair takes.
- **The hair under a hat** (`realistic-accessories.js` `hatCeiling`, `pressHair`):
  - The hat's inside is mapped from the head's middle in 96 × 48 directions, its triangles walked every 4 mm.
  - Each hair point outside it is moved in towards the middle, 4 mm inside.
  - Below the brim, a strand eases back to where it lay over 5 cm, so it falls from under the hat.
  - The hair is pressed before the drape and again after it, and the drape's cache knows the hat.
- **The drape keeps each edge of a ribbon off the skin** (`drape.js` `EDGE_CLEAR`, 1 mm), not only its middle: in the
  crease where a broad build's neck meets its shoulders an edge's nearest skin faces another way than the middle's,
  and two points of the long parted style lay 1.6 mm under it.
- **Hugging pieces bound as the skin under them** (`skinAround`): each point takes the nearest head or torso skin's
  weights, so a hood or veil moves with the neck and shoulders.
- Rough edges: the sun visor's band shows a few flecks between strands behind; the santa hat and fishing hat ride
  high, as the pack shaped them; bob and eve keep their own thin front hairlines; the long fringe has a light sheen
  band on top.

## Built: necklaces, bracelets, anklets and piercings (0.1.73, pack 0.3.02)

The user asked for the necklaces, bracelets and anklets next, then piercings: earrings, eyebrow, nose, lip and navel.

- **Jewellery refitted** (`make_accessories.py`, 20 pieces):
  - The body's landmarks (the sternal notch, the navel, rings round the neck, chest and belly) feed a thin-plate
    spline as the head's did.
  - Necklaces are warped onto the neck and chest and kept 1.5 mm off it ("hug").
  - Bracelets and anklets are fitted as rings: each limb is cut across through its skin, and the narrowest cut is the
    wrist or the ankle. The ring is squared to the limb and scaled until it clears the skin by its own gap, so most
    grow 1.35–1.4 times, as this body's wrists and ankles are thicker. The multi-bangle stack is fitted bangle by
    bangle. Bracelets are bound to the forearm, anklets to the calf.
  - Navel pieces move to this body's navel, bound to `spine_01`.
- **Piercings made** (`assets/scripts/make_piercings.py`, ThatOneCan, CC0, 16 pieces): ear studs, small hoops, helix
  rings, an industrial bar; an eyebrow bar and ring; a nostril stud and ring, a septum ring, a bridge bar; a labret,
  a lip ring, snake bites, a medusa; a navel bar and ring. Silver, some with a stone, sized like real jewellery
  (16g–18g wire, 6–12 mm rings), each through its measured spot on this body. One-sided ones are on the left.
- **The maker** (`realistic-accessories.js`): a rigid piece on the head takes the face's moves at its roots
  (`rootFaceMoves`: the four skin points nearest each), so a lip or nose piercing moves with the face. One on a limb is
  carried by the skin of the whole body (`skinAround` has the arms and legs now). New slots: eyebrow, nose, lips,
  neck, wrists, ankles, belly.
- The pack is 85 pieces, 6.4 MB.

## Built: sides, and several piercings at once (0.1.74, pack 0.3.03)

The user asked for left and right options, and for several piercings to be worn together, before the rest of the
refit.

- `realAccessories` is `{ slot: [{ id, side }] }`. One piece a slot, or up to six in a `MANY_SLOTS` one (ears,
  eyebrow, nose, lips, belly). `side` is one of `SIDES` (left, right, both). A look from before, one id a slot,
  reads as a one-piece list. `wornAccessories` flattens it for the readers (credits, hidden hair, the build).
- A piece whose roots are all on one side says so in the pack (`sided`, written by the pack builder). The maker
  mirrors it across the middle for the other side or both (`mirrorPiece`): points, normals and roots turned over,
  triangles wound back, bones swapped `_l` ↔ `_r`. The mirrored copy is `acc-<id>-other`.
- The Outfit pages: a piercings page adds or takes off a piece on each pick, and each one-sided piece has Left,
  Right and Both buttons.
- Fixed: `realAccessories` wasn't one of the panel's merged records (`main.js` RECORDS), so picking a piece on one
  page took off the pieces on the others.

## Built: the rest of the pack, and a hand that holds (0.1.75, pack 0.3.04)

The user asked to refit the rest of the items left.

- **Refitted** (`make_accessories.py` `fit_body`, 28 pieces):
  - Rings sit on the ring finger's proximal bone, sized to its own skin.
  - Gloves and socks are carried bone by bone (`limb_maps`, `retarget`), feet by a box under the ankle, then
    conformed 0.75 mm off the skin. Socks bridge the toes.
  - Vests sit 8 mm off the body (room for a top), bags and the guitar's strap 4.5 mm.
  - Wings are moved whole to the upper back, bound to `spine_03`. The tails are bound to the pelvis, each with its
    `centreline`.
  - Held things are fitted for a closed hand, each with its `grip` line (from the palm under the index knuckle to
    the heel of the hand).
- **The maker:**
  - New slots: fingers, hands, feet, vest, back, tail, hand_right, hand_left, bag, instrument.
  - A hand with something in it closes (`figure.js` `gripHands`): each finger joint turns towards the palm's side
    (found from the thumb), the thumb a little across. That's made the figure's rest, so every preview pose and a
    saved GLB hold it; a VRM rests in a T-pose with straight fingers.
  - The thing is moved into the fist (`holdInFist`): its grip line laid along the line from the index finger's curl
    to the little finger's. One that hangs (its box's middle 8 cm off the line, a bag) is turned about the line to
    hang straight down.
  - A pack tail swings on its own chain (`wearTail` named `acc_tail`, the spring "Tail (accessory)").
  - The faces page can aim at a bone (`&at=hand_r`).
- The pack is 113 pieces, 11 MB: every piece but its 14 card hair styles, made for the old bodies.
- Rough edges: the sword's crossguard sits a little low under the fist; gloves show a few points of skin at the
  knuckles with the hand closed; the tails' fur dips a few millimetres into the top of the buttocks.

## Built: a knotted top, a pressed crease, metal colours and suiting (0.1.76)

The user asked for more options on what's there next, the fabrics' downloads with their OK.

- **A knot** (tops to the waist and shorter, the Knot choice): the hem drawn up 4 cm to the middle in front (the
  level edge's `dip`, made negative), a knot set on the hem's edge there (`realistic-cut.js` `placeKnot`, an
  `anchor` as the metal's) and modelled in the cloth's fabric (`realistic-metal.js` `knotOf`: a twisted lump and two
  ends hanging 6 cm), and seven gathers fanning out from it in the detail picture (`gather`,
  `realistic-finish.js` `gathered`). A knotted top preset (a cropped V-neck T-shirt). The knot isn't kept clear of
  by what's worn over the top: as one, a waistband under its ends was pushed out in notches.
- **A pressed crease** (pants but the seamless and sporty styles): each point's distance round its leg from the
  lines straight in front of and behind its middle (`creasesOf`), drawn as a sharp fold in the detail picture
  (`creased`). The tailored and plaid trousers are pressed.
- **Metal colours** (jeans, trousers, cargo, jeans skirts): `METAL_FINISHES`, seven of them; the trousers' flat
  button stays horn.
- **Fabrics:** `suiting` (Poly Haven poly_wool_herringbone), `suiting_fine` (terlenka) and `twill` (denim_fabric_05
  at `contrast` 0.45: no CC0 cotton twill was found on Poly Haven, ambientCG, TextureCan or 3dtextures.me, and a
  denim is a cotton twill whose yarns are two colours). The tailored trousers are in the fine suiting, the cargo
  pants and shorts in the twill.
- **Fixed: spikes over the band of slant-pocketed pants** (cargo, trousers; worn alone too). A slant pocket's
  opening ends under the front belt loop, and the seams closed up join the loop's edges to the opening and to the
  band's top, so the three were one open edge with a facing point in it, and since 0.1.67 such an edge is the
  pocket's and none of it an opening. The band's top was then no edge, the skin under it was hidden right up to it,
  and through the gap between band and skin the cloth behind showed as dark spikes. Now only the pocket's points are
  left out of such an edge, and each other stretch of it is judged an edge on its own (`realistic-clothes.js`
  `garmentKit`). Found and fixed by a helper agent; only those two presets of 46 changed.
- An option hidden by its `onlyWith` is cut with its first value, so a look that chose it for another style (a
  crease on leggings) doesn't keep it.
- The option sweeps in the regression test leave the crease, metal and knot out (each is checked on its own): they
  move no edge, and with them the pants' sweep would have been fourteen times as long.

## Built: socks and stockings (0.1.77)

The first of the new items the user asked for, shoes and socks first; outerwear is being built beside it by a
helper agent on a branch of its own.

- **A socks family** (`socks`, its own place in the Outfit tab, worn under everything): six lengths, three
  styles (knitted, sheer, seamed) and three tops (a ribbed cuff, a welt, a lace band); ten presets. A `nylon`
  fabric for stockings, from the fine knit's weave.
- **A toe box:** cut from the skin, a sock wrapped each toe on its own. Its toes are cut off and closed with rings
  on the toes' outline, kept where they're made after fitting (`toe_box`, `toe_box_kept`). Tried first and dropped:
  fitting the cut cloth over a copy of the skin whose toes were pushed out to their outline (its triangles between
  the toes folded over each other, and the cloth crumpled on them), and a cap of the opening's ring shrunk
  towards its middle (its rings didn't match the toes' shape and creased).
- **A garment in pieces** (`apart`), and **a step after cutting** (`then`), in `make_realistic.py` `GARMENTS`.
- The clothes' picture sheet frames a pair of socks by its width as well as its height, so both feet show.

## Built: shoes and boots (0.1.78)

- **A shoes family** (`shoes`, its own place on the Outfit tab, over socks and under the rest): made as socks are,
  further off the foot with more room at the toes, and a sole for each base (`soled`, thin and thick). The figure
  stands on the soles with nothing more done: it's stood on the lowest point of all it wears.
- **A `topline` edge** measured along the foot (the landmarks' new `foot`, and a `floor` height): six cuts, from a
  flat open over the foot to a knee-high boot. The sole is a second edge, level and kept above, whose band is the
  sole's side in its own colour.
- Three style pictures on the foot's own line: trainer (toe cap, eyelets, laces), plain and boot.
- The toe box is cut 9 cm back from the toes' tip, not 8: at 8 the cut caught the web between the outer toes, the
  opening pinched into two loops, and only one was closed, leaving a slit up the outside of each sock.
- The clothes' picture sheet frames shoes by both feet, as socks.
- Left for later: heels (they tip the foot), laces in a colour of their own, and a toe spring.

## Built: outerwear (sweatshirts, cardigans and jackets) (0.1.79)

The user asked for outerwear next: hoodies, jackets and cardigans.

- **A place and a layer of its own:** the Outerwear slot (`outer`), on layer 3, 9 mm off the skin, worn over the
  top and what's worn below it, tucked in or not, and over a dress (`wornOf`, `WORN_ORDER`). It lists first on the
  Outfit tab.
- **One family, `outer`** (docs/GARMENTS.md, Outerwear): cut from the skin's own points down to the waist, its front
  falling from the bust and its back from the shoulder blades, and hanging on from there to mid-thigh as a skirt
  hangs (`tailor.carried_down`), one cloth with no seam round the waist. A stand-up collar is cut from the neck's
  skin.
- **A front opening,** a new kind of edge (`EDGES.front`, `_opening`): zipped or buttoned, its edges are closed up as
  a seam; unzipped or open, they hang apart. A zip's pull or buttons down it (`placeFasten`, `fasten`), and three
  new finishes for it: a zip, a placket and a knitted button band; and a ribbed collar, a jacket's waistband and
  cuffs.
- **Choices:** edges, front, neckline, length, sleeves, seams and pockets (plain, a kangaroo pocket, a denim jacket's
  yoke and chest pockets) and metal. Nine presets in three kinds: a zip-up, a plain and an unzipped sweatshirt; a
  cardigan and a long open cardigan; a denim jacket, a bomber, a leather jacket and a denim vest.
- **Ribbed bands over what's under:** outerwear's hugging bands draw in to the skin only where nothing worn under
  it is near; drawn onto the skin, a sweatshirt's hem went in under a top's hem standing off the belly.
- **Fixed on the way:** an edge measured on a line where its field has no slope (the opening's own middle) was
  placed a millimetre or two off, as the field there was divided by the least slope (`fieldOf`; an edge kind may
  say `metres`).
- **Left out: a hood.** It isn't cut from the skin, and lying down the back over the cloth under it, the maker's
  edges couldn't tell it from the back to cut it away. The presets are sweatshirts, not hoodies.
- **Rough edges:** sitting, the hem of a long one goes into the thighs, as a dress's skirt does. A close fit over
  the bust shows its shape, as the tops do. A kangaroo pocket is placed for the hips' length: on a longer one it
  sits high. The collar's sides take the shoulder seams' groove.

## Built: most clothes moved to the clothing pack (0.1.80)

The user asked for the clothes to move to the clothing pack, the maker keeping a default few for each build.

- `3d-avatar-maker-wardrobe-clothes` 0.2.00 is storage for the maker's garment files: 81 of them (83 presets'
  cloth, style pictures and fabrics), lent to the kit when it's installed (`packs.js` `readGarments`, `kitfiles.js`
  `lendKit`). Its MakeHuman pieces for the retired bodies are gone (the git history keeps them). It's listed as
  staging only, beside the accessory pack.
- The maker keeps 13 presets and their 24 files (`maker.presets`, `wardrobe.js`): 151 kit files, down from 232.
- Without the pack, the Outfit tab and Generate avatar offer only what the maker can make; a look keeps the pack's
  garments for when it's installed.
- The avatar build reads the packs before its clothes, accessories or not.

## Cleared out: the unused MakeHuman material

The user asked for the MakeHuman pieces and code nothing uses to go. Left: the eye pictures, and the accessory pack's
97 community pieces with their source models (`make_accessories.py` refits them from the retired Female body, read
from the git history). Removed: the clothing pack's 194 source models (`assets/models/packs/3d-avatar-maker-wardrobe-clothes`,
651 MB) and the accessory pack's 14 card hair styles, which nothing read; and from `docs/MAKEHUMAN-PACKS.md`, the
passes that built the retired bodies' clothes, skins, shapes, nails, brows and hair (its licence table and the
excluded lists stay). The code had none left to remove: what mentions MakeHuman reads the eye pictures, or opens a
look saved for the retired bodies.

## Built: one-pieces (0.1.81, Clothes 0.2.01)

- **A one-piece family** (`onepiece`, the top's place): a top's neck and sleeves and pants' legs in one cloth,
  lying on the body, a base for fitted and for wide legs. Its legs edge is the panties' opening (high-cut, cheeky,
  brief) or pants' leg (boy shorts to full length), the kind set by the choice.
- Seven presets in two kinds; in the clothing pack. A preset may say its `fit`: the rompers and jumpsuits are
  relaxed.
- Rough edges: worn fitted, a romper or jumpsuit shows the crotch, as it lies on the body (relaxed, less so). The
  painted underwear shows past a swimsuit's high cut while Censor is on, as it does past a small pair of panties.
  Wide legs cut short stood out at the side seam in a flap (pants' too): fixed in 0.1.82.

## Built: overalls (0.1.82, Clothes 0.2.02)

The user asked for overalls (dungarees, and shortalls) in the bottom place, worn over the top.

- **One family, `overalls`** (docs/GARMENTS.md, Overalls): pants with straight legs, a bib to over the bust and two
  straps over the shoulders to the back's waist, crossed or straight, all cut from the skin; buttoned openings down
  the sides. Its top is one edge of a new kind, `bib` (`EDGES.bib`, `_bib`), built a little past its lines and cut
  by the maker, so its straps can be crossed or straight and its edges finished.
- **Worn over the top:** a family's `overTop` keeps a top under it, tucked in or not, its hem as it is, hanging inside
  (`wornOf`); a dress still goes over.
- **Choices:** length (full, cropped, knee, shorts), straps, style (denim with rivets and two rows of topstitching, or
  plain) and metal. Modelled buttons on the bib's corners and the side openings, rivets at a denim pair's front
  pockets (`placeBib`). A new finish, `faced`.
- **Three presets** in the clothing pack, kind Overalls: denim overalls, shortalls and black overalls.
- **Rough edges:** the straps run on over the bib's buttons, with no slider buckle. The side openings show what's
  under them as a narrow gap, as they would unbuttoned below the button. Baggy, the legs stack at the ankles as the
  pants' do.

## Built: the overalls' strap fastenings (0.1.83)

- A clasp on each bib button (`buckle`: the button and a plate with a bar across its top, one piece, so it can't sit
  apart from the button) and a slider on each strap 7.5 cm over the bib (`slider`, on the point nearest the strap's
  middle at that height), both `METAL` kinds placed by `placeBib`, in the overalls' metal. A clasp's flat face is
  drawn darker (`BUCKLE_SHADE`), as it caught the light whole.

## Built: heels (0.1.84)

The user asked for heels on the shoes, low and high, with the foot posed on them in the preview, its motions and a
saved file.

- **Two choices on the shoes family:** Heel (none, low 5 cm, high 9 cm) and Heel shape (block or stiletto), and a court
  shoe's cut. Four presets in the clothing pack, kind Heels: pumps, block heels, heeled ankle boots and heeled knee
  boots. They need no new file: they're the thin-soled shoes.
- **The foot on its toes** (`src/heels.js`, docs/GARMENTS.md, Heels): each ankle turned toes-down and its toes back
  up until the sole at the heel's back is the heel's height over the sole under the toes, measured on the shoe as
  skinned; made the figure's rest, as a grip is. The flat shoe bends with the foot; the heel is modelled under it as
  it's posed, down to the floor, weighted to the foot's bone; the figure is stood again on the heels and the toes.
- **Everywhere from the rest pose:** the preview's stands and motions (the feet put back on the floor from where they
  rest), a .glb (its bones rest posed) and a .vrm (its T-pose baked from the rest pose). The Engine turns no leg
  bone, so in a chat the feet stay on the heels.
- **Tried and dropped:** the heel's top on the plane of the foot's bone (it stood out behind the shoe, whose sole the
  skinning bends a little differently: it's on the skinned sole now), and the heel's height measured at its middle
  (a 9 cm heel took the ankle to 50°: it's measured at its back, as a shoe's is).
- **Rough edges:** a court shoe's throat edge is a little wavy over the toes' base. A boot's back swells a little over
  the heel where the ankle bends. A clip that turns the foot, sitting on the ground with the legs out, can take a
  heel's tip a little under the floor. Left out: a pointed toe, a strap over the instep, and a platform shaped for a
  heel (the thick sole with a heel is the thick sole bent with the foot).

## Built: hoods on outerwear (0.1.85, Clothes 0.2.03)

The user asked for hoods on the sweatshirts, so they can be hoodies.

- **A Hood choice** on outerwear (docs/GARMENTS.md, The hood): none, down or up, with the crew neck and plain seams or a
  kangaroo pocket. Both hoods are built as pieces of the garment's own (`make_realistic.py` `with_hoods`): two side
  panels sewn down the middle, sewn into the neckline over the garment's own, which gets a band under the seam.
- **Not cut by the edges:** each hood point says which hood it's of and how far it is from the hood's face edge and
  along it (`_HOOD`, the kit's `hood`). The maker keeps the hood chosen and finishes its face edge from those numbers
  (`EDGES.hood`); a front opening cuts its front ends, so an unzipped one ends at the zip. This is why the hood was
  left out before: an edge measured from where a point is couldn't tell a hood lying down the back from the back.
- **Up:** on the convex hull of the head and the seam, a Coons patch between the seam, the face edge and the seam down
  the middle. It turns with the head, and the hair is left out under it, as under the accessory pack's hoods.
- **Down:** flattened on the back, folded at its crown, its lining showing inside its face edge, a narrow roll round the
  front of the neck.
- **A drawstring channel** round the face edge (`drawstring`), with an eyelet each side.
- **Two presets** in the clothing pack: a hoodie and a zip-up hoodie, hood down. The sweatshirts keep their names.
- **Fixed on the way:** a crew or V neckline on outerwear kept a strip of the collar as built round the back of the
  neck, as a point far enough up the neck, unrolled, is as far from the ridge as one down the back (`NECK_UP`).
- **Rough edges:** the hood up is a smooth shell, with no folds where a real one bunches at the neck. Long hair passes
  through a hood down, as it passes through the garment under it (the hair is draped on the skin). The drawstring's cord
  isn't modelled; its eyelets are drawn.

## Built: hair colouring and a length slider

The user asked for hair coloured in more than one colour, in the usual styles, and a length slider for each hairstyle
within a range that suits it.

- **Colouring** (looks.js `HAIR_DYES`, `src/realistic-hair.js`; a look's `hairDye`: `{ style, colour, colour3,
amount }`): highlights, balayage, streaks, half and half, ombré, dark roots, coloured tips and peekaboo, each with
  its own second colour and an amount slider; highlights (as lowlights), streaks and the ombré take a third. On the Hair
  tab's new Colouring page. The brows, beard and stubble keep the main colour.
- **How it's drawn:** each strand is found as the points its triangles join (`strandsOf`; the strands' own shade `u`
  can't tell them apart, as two in a row sometimes share one). The dyed hair is drawn with a picture of four bands
  (`dyePicture`), each a colour along the strand from tip to root, shaded as the one-colour hair's picture is, and the
  material white. Each strand's `u` is moved into one band (`dyedUvs`), keeping its own shade there: by chance for
  highlights and balayage, by where its root is round the head for streaks and peekaboo, by its root's side for half
  and half. The ombré, roots and tips are along the strand, so every strand is on one band. Picture and coordinates
  are what a GLB and a VRM keep, and the Look tab's toon shading reads the same picture, so the preview, the GLB on
  the check page and the VRM match. Under dark roots the scalp is painted in the roots' colour.
- **Length** (looks.js `HAIR_LENGTHS`, `cutHair`; a look's `hairLength`, -1 to 1 on the style's own range, 0 as
  made): each style has a shortest and longest share of itself, from a pixie's 60% to 135% to a bob's 40% to 220%;
  the bun has one length. A short style is cut or grown along the whole strand; a long one from where it last goes
  under the hang line (realistic-physics.js `hairLine`), so its top and fringe stay, and hair up into a tie and down a
  tail is measured from the tail. A strand is cut back along its own path, its points spread along what's left, or
  grown on from its tip the way its end points, bent down. The points stay the same points, so the hair's chains
  follow it: each joint is placed in the middle of the same points, wherever they are now.
- **Generate** lists both fields, with each colouring's colours and what its amount does.
- **Checked** in the regression test: checkLook bounds and drops what doesn't belong; every strand found; cut to each
  end of a style's range the strands are that share (a short style) or what hangs is (a long one), the roots where
  they grow; long hair cut short ends higher and grown long lower, with all its chains; every colouring puts strands
  on its bands, its picture holds the second colour and the brows keep the hair's; a saved GLB keeps the strands on
  their bands and the colouring in its look.
- **Rough edges:** hair grown past its tip is straight, so a curly or wavy style grown long has straight ends (their
  ranges are short for it), and a lob's ends that flare at the shoulders flare further. Highlights are single strands,
  not the fine sections a colourist paints. Peekaboo on a bob barely shows, as its lowest strands lie under the rest.
  The thumbnails show each style as made.

## Built: skirts that hang between the legs

Reported: with cloth physics on, skirts and dresses still followed the legs as if fixed to them, where they should
hang and swing.

- **Why.** Since 0.1.33 each of a skirt's chains has swung towards where the skin would carry its cloth
  (`springs.js` `follows`, `realistic-clothes.js` `followOf`), so that seated, a skirt lies over the thighs. The
  skin it went by was the cloth's own weights, and a chain hanging over one thigh has most of its weight on that
  thigh. So walking, each side of the skirt was drawn after its own leg: the chains in front of the forward thigh
  went forward and those beside them in front of the other thigh went back. The hem split between the legs into two
  tubes, parted by about a third of the knees' gap (10 to 14 cm on the maxi skirt and maxi dress, 13 cm on the
  pencil skirt), and nothing swung of its own. The weights, the stiffness and the live drape weren't the cause:
  with the chains hanging straight from the hips, the split was a third as wide.
- **What changed** (`followOf`). What a chain's cloth has on a thigh or calf stays on that leg only as much as it
  lies on the skin (its share off the chains, `swingWeights`, now handed on), and the rest is shared by both legs
  alike. Free cloth is carried by the two legs together and the hips: as one thigh goes forward and the other back,
  it hangs from the hips and swings, and seated, with both thighs level, it still turns forward over them. A pencil
  skirt's cloth lies on the legs and still goes with them.
- **The shins push the hem** (`springs.js` `carried`). A swinging chain was kept off no leg before, as the leg was
  in its target already. Now the calves push it (a maxi skirt's front had the forward shin come through it). The
  thighs still don't: pushed by both, a seated skirt's front was lifted and bunched into the lap.
- **Not changed:** with skirt physics off, a skirt follows the body as fitted. A saved VRM's spring bones, weights
  and colliders are as they were; `follows` and `carried` are the preview's only.
- **Measured** on the regression test's walk, the hem in front 1.2 to 6 cm either side of the middle: how far its
  two sides part, as a share of the knees' gap. Before: 0.20 to 0.39 (maxi skirt 0.34, sundress 0.30, pencil 0.39).
  After: 0.02 to 0.11. The test checks the maxi skirt and the sundress stay under 0.15.
- Looked over on the motions page (a new `view=side`) standing, walking and sitting: the maxi skirt, the sundress
  (an A-line knee dress), the pleated miniskirt, the pencil skirt and the maxi dress.
- **Rough edges:** walking, a pencil skirt's hem still shows the forward knee under it at the top of the stride,
  as the knee rises past a hem cut at the knee; seated, the pencil skirt's front is as ragged between the knees as
  before. The maxi skirt swings as one bell rather than in folds.

## Built: shoes shaped as shoes

The user asked for shoes that look made: a lower, flatter toe box, a crisp sole, and laces and detail that show.

- **A last and a sole** (`make_realistic.py` `soled`, docs/GARMENTS.md, Shoes): the toe shaped for each base (an
  almond toe on the thin sole, a rounder one on the thick), the underside flat (with a toe spring on the thick sole;
  on the thin one it stood one heeled foot 4 mm higher than the other), the sole's side
  straight up on its line and a ledge where the upper is sewn on, each a row of the cloth's own points. Before, the
  cloth under the foot was drawn down and out and eased back over 1.4 cm, which read as a swollen band, and the
  toe box was the foot's own shape.
- **The sole's band is the whole sole:** the `sole` edge is measured in metres straight up (`metres`), so the band
  ends just over the seam whatever the sole's slope. A shoe's top line turns across the foot at the throat with
  rounded corners; the steep ramp it closed with before drew the collar's colour down into the sole.
- **The style pictures:** a trainer's laces raised and in the thread's colour, six eyelets a side moved forward to
  the vamp, an eyelet facing, the tongue in shadow, a heel counter and tab; an outsole line round a moulded sole; a
  boot's heel stacked in layers. The thick sole's finish lost the groove it drew halfway up the old band.
- **Fixed on the way:** outerwear's kangaroo pocket shared a name (`foot`) with the shoes' recipe, so socks' and
  shoes' detail pictures failed to bake (renamed `pouch_foot`). Points nearly on a cut row are moved off it first
  (`SOLE_OFF_ROW`), and the sole's line round the toe is measured from 4 cm back (`SOLE_TOE_FROM`): both left
  folded or sliver triangles whose fabric smeared.
- **The dev page** has `feet-back`, `foot` and `foot-top` views.
- **Rough edges:** the laces are a picture (relief and the thread's colour), not modelled, so on a pale leather they
  show only up close; a few triangles round the toe cap of a thick-soled shoe still lay their fabric out a little
  stretched.

## Next, in order

1. **Check it in a real Engine:** a VRM and a GLB imported under 3D Avatars, talking, feeling, looking, and
   the hair swinging.
2. **Smaller saved files.** three's exporter writes each face key for every vertex of the body; sparse
   accessors (only the vertices a key moves) would take a few megabytes off each file. A VRM thumbnail
   picture in the meta.
3. **Faces on what's worn.** Hair, hats and clothes don't follow the face's keys yet (the pack's face masks and
   lip and nose piercings do); the maker could carry them from the skin as it does the sliders.
4. **More expressions.** Visemes beyond VRM's five vowels, a wink and a smirk as custom expressions.
5. **Colliders that allow for what's worn:** a cloak over a dress swings on its own chains through the
   dress's, and hair passes into a thick cloak.
6. **More to change:** the guitar's neck held (it floats where a hand would hold it); a held piece for the
   other hand (each is fitted for one); skin texture layers (scars, tattoos) painted as the makeup is; patterns and
   pictures on clothing; more face sliders.
7. **Generate avatar, tried on real models.** Check how well a few connections (with and without sight)
   follow the menu, and tune the instructions or the menu's wording from what they get wrong.
8. **Anime style.** A head for each body built for it, eye pictures, a hair set, flat shading with an
    outline (MToon, VRM only). The body below the neck and all clothing are shared.

## Known rough edges

- Tops: a close top over the bust shows the breasts' points a little (the old tank top's shape, measured the
  same). With an arm raised high, a short sleeve's hem shows a few flecks of the arm's skin inside it.
- The clothes: a saved file keeps a garment's seams and pockets as shading only, without the maker's relief or
  thread colour (no gold topstitching). A garment's edges are cut straight across the base's triangles, so a
  tight curve on one is drawn as short straight pieces. Under the booty shorts' cheeky back, the body's painted
  underwear shows below the cloth unless it's switched off.
- The faces: stubble is painted with a hard upper edge across the cheeks; a swept-back or parted style shows the
  painted scalp at its hairline; the side part has a band of strands across the forehead. The preview has no
  smile to give a ready-made face, which a portrait often has.
- Painted nails and lips are as glossy as bare ones (paint goes on the colour picture only); the lashes keep
  their open-eye angle on a shut lid (they move with it but don't turn); long hair passes through a body made
  much heavier than the one it was styled on (in a saved file: the preview drapes it again as the body moves);
  the hairline is a cap with a soft edge, which shows as a band where a style is swept back from it; the eye's
  clear front is drawn 30% solid, so the iris is a little darker than its picture. The wavy style fans out at
  the shoulders where nothing is under it: its groomed shape.
- Seen close from below, the upper teeth's shading changes in steps. From a chat's distance it reads as the
  mouth's shadow.
- Hanging cloth is carried by the legs at its chains' joints only, and the cloth between two joints is as flat
  as its mesh makes it. In the preview it's kept out of the legs, but in the deepest crouch a knee raised to the
  waistband can still show through a skirt's top, which follows the hips.
- A saved VRM in another app swings a skirt on plain springs: the leg pushes each chain aside, and comes
  through between them. In a chat the legs don't move, so it doesn't show there.
- In a chat a VRM's fingers are straight (the Engine turns no finger bone), so the hands look stiff.
- The bust sways only a couple of millimetres in the Moving pose, as nothing in it bounces the body up and
  down. A VRM app that walks or jumps shows more.
- The sides of a long style are found from the mesh, so a chain can follow an uneven path, and the two sides of
  a symmetrical style can get chains of different lengths.
- The animations know the body's bones, not what's worn. Long hair trails out as the body turns, sits or
  crouches, as its springs are soft. The seat, the phone and the cup the clips mime aren't shown, and the clips'
  fingers can close on nothing.
- Drafts live in the browser only.
- The lipstick multiplies over the lips, so it can't be brighter than the lips it's on.

## Built: split length, physics wording, open-in-place sections and dressed pictures (0.1.86)

The user found the split heights too alike, asked for the split to be a slider up to the garment's top edge, more
places for it, plainer physics wording, sections that open where they're clicked, no lag while dragging, and option
pictures with the figure dressed or left out.

- **Split length** is a slider (realWear `splitHeight`, 0 to 1, half by default), the share of the way from the hem
  to the edge above it, stopping 3.5 cm under that edge (`realistic-cut.js` `splitTop`). Each family's hem says which
  edge (`splitTo`): pants and skirts their waistband, tops their neckline in front and behind and the armhole at the
  sides, dresses the waist or, with the new Split up to choice, the top. Old looks' four heights open as lengths
  (`looks.js` `OLD_SPLIT_HEIGHTS`), and the dolphin shorts' preset keeps its short split (`splitHeight` 0.2).
- **Split at** is toggles for the front, the back, the left side and the right side, any of them at once (a `many`
  option, its values joined with "+": `realistic-cut.js` `optionValue`); an old pair opens as its two.
- **Sloped from**, toggles for the same four sides, slopes the hem up towards them, and **Slope height** sets how
  high (`realistic-cut.js` `slopeOf`): one side from the top there down to the hem opposite, two opposite sides
  meeting the hem between them, two neighbouring ones from that corner to the one opposite. The dress's Split up to
  is Split and slope up to, shown always.
- **Physics wording**: each part says "Hair physics: Swings with motion." and the like, and its slider is
  "Hair physics strength", Stiff to Loose (`physics.js` `PHYSICS_PARTS`, `panel.js`).
- **Sections open in place**: a pressed category's items show under its button (`panel.js` `categoryButtons`), and
  the side list keeps its scroll on the same tab.
- **No rebuild while dragging**: sliders and colour pickers only update their number box until they're let go, and
  the figure is rebuilt one build at a time, the latest choice last (`main.js` `rebuildFigure`).
- **Pictures**: clothes are drawn on their own with the body hidden, each kind at its own scale (socks and shoes by
  how high they come), centred on the garment itself; presets, hair and beards wear a plain T-shirt, races a T-shirt
  and leggings (`dev/thumbs.js`).
