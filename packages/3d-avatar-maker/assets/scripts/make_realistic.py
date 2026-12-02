"""The Realistic body: built from the Vitruvian character for CharMorph (CC0: Sean Buckley, on Olaf
Delgado-Friedrichs' Antonia Polygon, with SirMaxim, Upliner, AgentA1CR, Benjamin McDonnell and Mindfront;
https://github.com/Upliner/CharMorph-Vitruvian). Its files are read as data; CharMorph itself (GPL) is
not run or copied.

Writes, for scripts/build-3d-avatar-maker-kit.mjs to pack:

- assets/models/realistic-body.glb: the body on the maker's own bone names, with the face's moves and the
  shape sliders as shape keys, and its eyelashes; realistic-body.json beside it (how each slider moves the joints).
- assets/models/realistic-brows-<nn>.glb: each of its brow styles, as narrow ribbons.
- assets/models/realistic-hair-<style>.glb: each of its strand hair styles as narrow ribbons, the character's
  own (HAIR) and those grown here from recipes (GROOMED, by groom.py beside this file); and in the
  textures, realistic-hair-<style>-scalp.webp: where the scalp lies under it, to be painted in the hair's colour.
- assets/textures/realistic/*.webp: the skin (light and dark), its normal and roughness maps, eyes and mouth.
  The torso and legs come bare, and with underwear painted on (panties and a bra, or boxer briefs).
- assets/models/realistic-beard-<style>.glb: beards grown here (GROOMED_BEARDS), as narrow ribbons; and in the
  textures, realistic-beard-<style>-skin.webp: where each grows, to be painted in its colour.
- assets/textures/realistic/realistic-paint-*.webp: where makeup, stubble and nail colour go on the skin
  (write_paints).
- assets/models/realistic-parts.glb: fantasy parts, made here (make_parts): four styles of horns, two of tusks and a
  tail; and in the textures, realistic-parts.webp: their keratin and ivory in grey.
- assets/models/realistic-cloth-<name>.glb: clothes cut and fitted on the body by tailor.py (GARMENTS), and the
  character's own shirt and pants; and in the textures, realistic-fabric-<name>.webp: the fabrics, from CC0
  sources (`FABRICS_DATA`, else `_planning/Wanderworld asset packs/Fabrics`; write_fabrics; `FABRICS_ONLY=lace,tulle`
  writes a few).

The character lives outside the repository: in `VITRUVIAN_DATA`, else in
`_planning/Wanderworld asset packs/Vitruvian/CharMorph-Vitruvian-main` in this folder or any above it. The body's
hip and thigh weights and its eyelashes come from the Vitruvian Project (CC0: the same character, rigged and
groomed by hand; https://withinamnesia.itch.io/vitruvian-project-cc0): `VITRUVIAN_PROJECT`, else
`_planning/Wanderworld asset packs/Vitruvian/Vitruvian Project/VitruvianProject142.blend` (project_parts).

    blender --background --factory-startup --disable-autoexec --python make_realistic.py [-- body textures hair brows paints beards clothes fabrics parts]
"""

import copy
import json
import math
import os
import subprocess
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import groom  # noqa: E402  (the strand hair grown here: groom.py, beside this file)
import tailor  # noqa: E402  (the clothes cut and fitted here: tailor.py, beside this file)
import detail  # noqa: E402  (their hems, seams and stitching as a picture: detail.py, beside this file)
MODELS = os.path.join(HERE, "..", "models")
TEXTURES = os.path.join(HERE, "..", "textures", "realistic")
_PACK = os.path.join("_planning", "Wanderworld asset packs", "Vitruvian", "CharMorph-Vitruvian-main")
_PROJECT = os.path.join("_planning", "Wanderworld asset packs", "Vitruvian", "Vitruvian Project", "VitruvianProject142.blend")


def found(variable, relative, what):
    """A file or folder outside the repository: in the environment variable, else at `relative` under this
    folder or any above it."""
    named = os.environ.get(variable)
    if named and os.path.exists(named):
        return named
    here = HERE
    while True:
        candidate = os.path.join(here, relative)
        if os.path.exists(candidate):
            return candidate
        up = os.path.dirname(here)
        if up == here:
            raise SystemExit(f"{what} not found: set {variable}")
        here = up


DATA = found("VITRUVIAN_DATA", _PACK, "The Vitruvian character (its CharMorph-Vitruvian-main folder)")
WANTED = set(sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else set()
wanted = lambda what: not WANTED or what in WANTED

# ── What is built ───────────────────────────────────────────────────────────────────────────────────────

# The character's material slots, in its config's order, and the texture tile each part of the skin lies in.
SLOTS = ["Iris", "Mouth", "Pupil", "Sclera_Cornea", "UDIM.Skin", "charmorph_censor", "EyeHair", "Tearline"]
SKIN_TILES = {1001: "head", 1002: "torso", 1003: "arms", 1004: "legs"}
UV = "VitruvianUV.UDIM"

# The face's moves, by the names VRM gives them (src/face.js FACE_MOVES): each a mix of the character's own
# face shapes (morphs/L3). Left and right are the avatar's own.
FACE_MOVES = {
    "blink": {"Eyes_Closed_Left": 1.0, "Eyes_Closed_Right": 1.0},
    "blinkLeft": {"Eyes_Closed_Left": 1.0},
    "blinkRight": {"Eyes_Closed_Right": 1.0},
    "aa": {"aa_02": 1.0},
    "ih": {"y_iy_ih_ix_06": 1.0},
    "ou": {"w_uw_07": 1.0},
    "ee": {"ey_eh_uh_04": 1.0},
    "oh": {"ow_08": 1.0},
    "happy": {"Happy": 0.8},
    "angry": {"Angry": 0.9},
    "sad": {"Sad": 0.9},
    "relaxed": {"Smile_Lips_Closed": 0.45, "Eyes_Squint": 0.25},
    "surprised": {"Eyebrows_Raised_Left": 1.0, "Eyebrows_Raised_Right": 1.0, "Eyes_Opened_Max_Left": 0.8, "Eyes_Opened_Max_Right": 0.8, "Jaw_Lower": 0.35},
}

# The shape sliders: the shape key's name (src/looks.js REALISTIC_SHAPES has the same names), the character's
# morph (morphs/L2), and whether it also goes the other way (the same move, backwards: as the character's own
# morphs.json says, -1 to 1, or where backwards reads as the opposite: narrower lids, a thinner neck). Left out:
# Gender_Male (the first slider, backwards), Age_Baby (adults only), Mouth_NoTeeth, the two of the eye's inner
# corner, which move it under a millimetre, and Eyes_EyelidsAngle and Eyes_EyelidsAngle2, which move only the fold
# over the eye and pull it off the eyeball further out (the eye's tilt and inner corners are carved: CARVED).
SLIDERS = [
    ("gender", "Gender_Female", True),
    ("fat", "BodyType_Fat", False),
    ("muscular", "BodyType_Muscular", False),
    ("lean", "BodyType_Lean", False),
    ("thin", "BodyType_Emaciated", False),
    ("ectomorph", "BodyType_EctoMorph", False),
    ("mesomorph", "BodyType_MesoMorph", False),
    ("endomorph", "BodyType_EndoMorph", False),
    ("proportions", "BodyType_LongProportions", True),
    ("old", "Age_Old", False),
    ("asymmetry", "Generic_Assymetry", True),
    ("breasts", "Chest_Breast_Size", False),
    ("flat_chest", "Chest_FemaleFlatChested", False),
    ("round_breasts", "Chest_FemaleSiliconeImplants", False),
    ("areolas", "Chest_Areola_Radius", True),
    ("nipples", "Chest_Nipple_Potrusion", True),
    ("shoulders", "Shoulders_ShoulderWidth", True),
    ("upper_back", "Shoulders_ShoulderBladeWidth", True),
    ("trapezius", "Shoulders_ShoulderTrapeziusSize", True),
    ("ribs", "Torso_RibWidth", True),
    ("waist", "Waist_Width", True),
    ("belly", "Stomach_Bloating", True),
    ("navel", "Stomach_BellyButtonPotrusion", True),
    ("hips", "Waist_Hips_Width", True),
    ("glutes", "Waist_GluteSize", True),
    ("glute_fold", "Waist_GlutealFold", True),
    ("cleft_width", "Waist_GlutealCleft_Width", True),
    ("cleft_depth", "Waist_GlutealCleft_Depth", True),
    ("biceps", "Arms_BicepSize", True),
    ("triceps", "Arms_TricepSize", True),
    ("forearms", "Arms_Forearm_Girth", True),
    ("armpits", "Arms_Armpit_Loc_Z", True),
    ("hand_size", "Hands_Size", True),
    ("hand_girth", "Hands_Girth", True),
    ("nail_length", "Hands_FingernailLength", False),
    ("nail_points", "Hands_FingernailPointiness", False),
    ("thighs", "Legs_Thigh_Size", True),
    ("quads", "Legs_Quad_Size", True),
    ("hamstrings", "Legs_Hamstring_Size", True),
    ("thigh_gap", "Legs_Thigh_Gap", True),
    ("calves", "Legs_Calves_Size", True),
    ("feet_size", "Legs_FeetSize", True),
    ("flat_feet", "Legs_FlatFoot", False),
    ("toenail_length", "Legs_Toenail_Length", False),
    ("neck_girth", "Neck_Girth", True),
    ("neck_length", "Neck_Length", True),
    ("adams_apple", "Neck_AdamsApple", False),
    ("under_chin", "Neck_ChinConnection", True),
    ("head_top", "Head_TopScalpPotrusion", True),
    ("head_width", "Head_SideScalpPotrusion", True),
    ("head_back", "Head_BackScalpPotrusion", True),
    ("crown", "Head_ParietalFlatness", True),
    ("temples", "Head_SphenoidBone", True),
    ("temple_ridges", "Head_TemporalLines", True),
    ("forehead", "Face_FrontalBone", True),
    ("forehead_fullness", "Head_FrontalBoneFlatness", True),
    ("forehead_bumps", "Face_FrontalBone_FrontalEminence", True),
    ("brow_ridge", "Face_FrontalBone_BrowRidge", True),
    ("brow_droop", "Face_BrowRidge_Droop", False),
    ("brow_raise", "Face_BrowRidge_Raise", False),
    ("brow_curve_droop", "Face_BrowRidge_CurvedDroop", False),
    ("brow_curve_raise", "Face_BrowRidge_CurvedRaise", False),
    ("inner_brows", "Eyes_EyebrowsAngle", True),
    ("outer_brows", "Eyes_EyebrowsDroop", True),
    ("eye_size", "Eyes_Size", True),
    ("eye_distance", "Eyes_Distance", True),
    ("eye_height", "Eyes_VerticalShift", True),
    ("upper_lids", "Eyes_UpperLidOpenness", True),
    ("lower_lids", "Eyes_LowerLidOpenness", True),
    ("lid_crease", "Eyes_EyelidsCrease", True),
    ("monolid", "Eyes_Eyelid_Monolid", False),
    ("hooded", "Eyes_Eyelid_hooded", False),
    ("eye_sockets", "Face_EyeSocket_Potrusion", True),
    ("eye_bags", "Eyes_EyeBagsProminence", True),
    ("eye_bag_size", "Eyes_EyeBagsSize", True),
    ("nose_height", "Nose_NoseHeight", True),
    ("nose_out", "Nose_Potrusion", True),
    ("nose_width", "Nose_NasalBone_AnteriorNasalAperature", True),
    ("nose_root", "Nose_NasalBone", True),
    ("nose_bridge", "Nose_BridgeProminence", True),
    ("nose_tip", "Nose_Tip_Potrusion", True),
    ("nose_angle", "Nose_NasalAngle", True),
    ("nose_tip_crease", "Nose_TipCrease", False),
    ("nostrils", "Nose_NostrilSize", True),
    ("nose_base", "Nose_BottomFlatness", True),
    ("under_nose", "Nose_NasalBone_AnteriorNasalSpine", True),
    ("cheekbones", "Face_Zygomatic_Bone", True),
    ("upper_cheekbones", "Cheeks_UpperCheek_Bone", True),
    ("cheekbone_height", "Cheeks_CheeksBonePositionZ", True),
    ("cheek_fat", "Cheeks_BuccalFat", True),
    ("cheek_hollows", "Cheeks_BoneDefinition", False),
    ("puffy", "Face_Puffy", False),
    ("upper_jaw", "Face_Maxilla", True),
    ("lips_height", "Mouth_Lips_Height", True),
    ("lips_width", "Mouth_Lips_Length", True),
    ("upper_lip", "Mouth_Lips_UpperLipDepth", True),
    ("lower_lip", "Mouth_Lips_BottomLipDepth", True),
    ("lip_arch", "Mouth_Lips_UpperLipArch", True),
    ("upper_lip_tilt", "Mouth_Lips_UpperAngle", True),
    ("lower_lip_tilt", "Mouth_Lips_LowerAngle", True),
    ("philtrum_depth", "Mouth_PhiltrumDepth", True),
    ("philtrum_height", "Mouth_PhiltrumHeight", True),
    ("jaw_width", "Jaw_Width", True),
    ("jaw", "Jaw_Mandible", True),
    ("jaw_corners", "Jaw_Mandible_GonialAngle", True),
    ("jaw_definition", "Jaw_Definition", True),
    ("jaw_back_width", "Jaw_Ramus_Extrusion", True),
    ("jaw_back_place", "Jaw_Ramus_LocY", True),
    ("chin_width", "Chin_Width", True),
    ("chin_sides", "Chin_SecondaryWidth", True),
    ("chin_height", "Chin_Height", True),
    ("chin_length", "Chin_PosZ", True),
    ("chin_out", "Chin_Portrusion", True),
    ("chin_tilt", "Chin_Tilt", True),
    ("chin_cleft", "Chin_ChinCleft", False),
    ("ears_out", "Ears_Potrusion", True),
    ("ears_out_top", "Ears_PotrusionTop", True),
    ("ear_height", "Ears_Height", True),
    ("ear_length", "Ears_Length", True),
    ("ear_turn", "Ears_Rot", False),
    ("ear_round", "Ears_Round", False),
    ("ear_lobes", "Ears_Lobe", True),
    ("lobes_attached", "Ears_LobeAttached", False),
    ("ear_canal", "Ears_Canal_Size", False),
    ("ear_canal_depth", "Ears_Canal_Depth", False),
    ("tragus", "Ears_Tragus_Portrusion", False),
    ("features_african", "Race_African", False),
    ("features_east_asian", "Race_EastAsian", False),
    ("features_south_asian", "Race_Punjabi", False),
    ("features_bengali", "Race_Bengali", False),
    ("features_marathi", "Race_Marathi", False),
    ("features_tamil", "Race_Tamil", False),
    ("features_telugu", "Race_Telegu", False),
    ("features_kannada", "Race_Kannada", False),
    ("features_sinhalese", "Race_Sinhalese", False),
    ("features_hispanic", "Race_Hispanic", False),
    ("features_middle_eastern", "Race_MiddleEastern", False),
    ("features_white", "Race_White", False),
    ("pointed_ears", "Fantasy_Ear", False),
    ("cat_eyes", "Fantasy_CatEyes", False),
    ("fangs", "Fantasy_VampireTeeth", False),
    ("sharp_teeth", "Fantasy_SharpTeeth", False),
    ("forked_tongue", "Fantasy_SnakeTongue", False),
    ("no_nose", "Fantasy_NoNose", False),
]

# The maker's bones (assets/scripts/wwblend.py BONES, then the fingers and eyes, as make_avatar.py adds them):
# (name, parent).
BONES = [("pelvis", None), ("spine_01", "pelvis"), ("spine_02", "spine_01"), ("spine_03", "spine_02"), ("neck_01", "spine_03"), ("Head", "neck_01")]
for _s in ("l", "r"):
    BONES += [
        (f"clavicle_{_s}", "spine_03"), (f"upperarm_{_s}", f"clavicle_{_s}"), (f"lowerarm_{_s}", f"upperarm_{_s}"),
        (f"hand_{_s}", f"lowerarm_{_s}"), (f"thigh_{_s}", "pelvis"), (f"calf_{_s}", f"thigh_{_s}"),
        (f"foot_{_s}", f"calf_{_s}"), (f"ball_{_s}", f"foot_{_s}"),
    ]
FINGERS = ("thumb", "index", "middle", "ring", "pinky")
for _s in ("l", "r"):
    for _f in FINGERS:
        for _k in (1, 2, 3):
            BONES.append((f"{_f}_{_k:02d}_{_s}", f"hand_{_s}" if _k == 1 else f"{_f}_{_k - 1:02d}_{_s}"))
BONES += [("eye_l", "Head"), ("eye_r", "Head")]
BONE_NAMES = [b for b, _ in BONES]

# The character's own game rig (its "Unreal Mannequin" weights and joints) has more bones than the maker's:
# five in the spine, two in the neck, a bone in the palm for each finger, and twist bones. Each of the
# maker's bones takes the weights of those named here, and starts where the first of them does.
TAKES = {"pelvis": ["pelvis", "root"], "spine_01": ["spine_01", "spine_02"], "spine_02": ["spine_03", "spine_04"],
         "spine_03": ["spine_05"], "neck_01": ["neck_01", "neck_02"], "Head": ["head"]}
for _s in ("l", "r"):
    TAKES[f"clavicle_{_s}"] = [f"clavicle_{_s}"]
    TAKES[f"upperarm_{_s}"] = [f"upperarm_{_s}", f"upperarm_twist_01_{_s}", f"upperarm_twist_02_{_s}"]
    TAKES[f"lowerarm_{_s}"] = [f"lowerarm_{_s}", f"lowerarm_twist_01_{_s}", f"lowerarm_twist_02_{_s}"]
    TAKES[f"hand_{_s}"] = [f"hand_{_s}"] + [f"{f}_metacarpal_{_s}" for f in FINGERS[1:]]
    TAKES[f"thigh_{_s}"] = [f"thigh_{_s}", f"thigh_twist_01_{_s}", f"thigh_twist_02_{_s}"]
    TAKES[f"calf_{_s}"] = [f"calf_{_s}", f"calf_twist_01_{_s}", f"calf_twist_02_{_s}"]
    TAKES[f"foot_{_s}"] = [f"foot_{_s}"]
    TAKES[f"ball_{_s}"] = [f"ball_{_s}"]
    for _f in FINGERS:
        for _k in (1, 2, 3):
            TAKES[f"{_f}_{_k:02d}_{_s}"] = [f"{_f}_{_k:02d}_{_s}"]
# (Its bones' parents, for a joint the files give only as its parent's tail.)
THEIRS = {"spine_01": "pelvis", "spine_02": "spine_01", "spine_03": "spine_02", "spine_04": "spine_03", "spine_05": "spine_04",
          "neck_01": "spine_05", "neck_02": "neck_01", "head": "neck_02"}
for _s in ("l", "r"):
    THEIRS.update({f"clavicle_{_s}": "spine_05", f"upperarm_{_s}": f"clavicle_{_s}", f"lowerarm_{_s}": f"upperarm_{_s}",
                   f"hand_{_s}": f"lowerarm_{_s}", f"thigh_{_s}": "pelvis", f"calf_{_s}": f"thigh_{_s}",
                   f"foot_{_s}": f"calf_{_s}", f"ball_{_s}": f"foot_{_s}", f"thumb_01_{_s}": f"hand_{_s}"})
    for _f in FINGERS:
        if _f != "thumb":
            THEIRS[f"{_f}_metacarpal_{_s}"] = f"hand_{_s}"
            THEIRS[f"{_f}_01_{_s}"] = f"{_f}_metacarpal_{_s}"
        THEIRS[f"{_f}_02_{_s}"] = f"{_f}_01_{_s}"
        THEIRS[f"{_f}_03_{_s}"] = f"{_f}_02_{_s}"

# The hips and thighs are weighted as the Vitruvian Project (CC0: the same character, rigged by hand for
# Blender's Rigify) has them, not as the game rig does: that puts each buttock, the side of the hips and the waist
# up to the navel all on the thigh, so a raised or turned leg folds the waist and drags the buttock with it. Each
# of the Project's bones gives its weight to the maker's bones named, in the shares given; its hip helpers, which
# turn half as far as the thigh, share theirs between the hips and the thigh. Below the knee and above the waist,
# and on the arms, the game rig's weights stay, easing over between (HIPS_FROM).
PROJECT_TAKES = {"DEF-spine": {"pelvis": 1}, "DEF-spine.001": {"spine_01": 1}, "DEF-spine.002": {"spine_02": 1},
                 "DEF-spine.003": {"spine_02": 0.5, "spine_03": 0.5}, "DEF-abdomen": {"spine_01": 1},
                 "DEF-abdomen.001": {"spine_01": 1}}
for _s, _S in (("l", "L"), ("r", "R")):
    PROJECT_TAKES.update({
        f"DEF-pelvis.{_S}": {"pelvis": 1}, f"DEF-thigh.{_S}": {f"thigh_{_s}": 1}, f"DEF-thigh.{_S}.001": {f"thigh_{_s}": 1},
        f"DEF-thigh-lateral.{_S}": {"pelvis": 0.5, f"thigh_{_s}": 0.5}, f"DEF-thigh-medial.{_S}": {"pelvis": 0.5, f"thigh_{_s}": 0.5},
        f"DEF-knee.{_S}": {f"thigh_{_s}": 0.5, f"calf_{_s}": 0.5}, f"DEF-shin.{_S}": {f"calf_{_s}": 1},
        f"DEF-shin.{_S}.001": {f"calf_{_s}": 1}})
# Heights (metres, on the base shape) between which the Project's weights take over from the game rig's: none
# below the first, all from the second to the third, none above the fourth. Only within HIPS_WIDE of the middle
# (the hands, which hang at the hips, are further out).
HIPS_FROM = (0.48, 0.6, 1.06, 1.16)
HIPS_WIDE = 0.28

# Hair: the style's name in the file, how many of Blender's copies each strand gets, every how-manyth strand
# is kept, and the ribbons' width (metres). Each comes to about 4,500 ribbons.
# (Combover_zoro_d and SceneHair_1_O4saken are left out until their authors' terms are checked.)
# The last: how far in from its hairline its scalp is painted (scalp_paint): these lie on the head from close to it,
# and painted only a centimetre in, the skin between their strands shows along it as a comb's teeth.
HAIR = {
    "bob": ("Bob", 20, 1, 0.0026, 0.004),
    "slicked": ("SlickedBack", 4, 1, 0.0026, 0.003),
    "back": ("Back1", 4, 1, 0.0026, 0.003),
    "eve": ("Eve", 4, 1, 0.0026, 0.004),
}
# Hair grown here (groom.py): a style's name, and a recipe that gives its strands in groups, each
# (strands, the ribbons' width, points a ribbon, whether they are rooted on the scalp). Made by ThatOneCan.
# `HAIR_ONLY` (names with commas between) builds only those styles, to try one.
def _up(p, head):
    """How high on the head a point is: 1 at its top, 0 level with the skull's middle, under 0 at the nape."""
    return (p[2] - head.centre[2]) / (head.top - head.centre[2])


def _ease(low, high, x):
    t = min(1.0, max(0.0, (x - low) / (high - low)))
    return t * t * (3 - 2 * t)


def _plain(recipe, strands=4500, width=0.0026, points=11, seed=1, raw=groom.RAW):
    """A recipe for hair that is only grown, waved or curled and drawn into locks (groom.grow, groom.styled)."""

    def build(head):
        roots, normals = head.roots(strands, seed, recipe.get("region"))
        return [(groom.styled(head, groom.grow(head, roots, normals, recipe, seed, raw), recipe, seed), width, points, True)]

    return build


def _short_sides(top, sides, low=0.15, high=0.7):
    """A length for hair kept short at the back and sides: `sides` low on the head, `top` up on it."""
    return lambda p, head: sides + (top - sides) * _ease(low, high, _up(p, head))


def _gathered(ties, then, strands=3600, width=0.0026, seed=1):
    """A recipe for hair drawn to one tie or more (`ties(head)`: their places; a root goes to the nearest) and
    going on from each as `then(head, tie, at, seed)` says: more groups."""

    def build(head):
        roots, _normals = head.roots(strands, seed)
        places = ties(head)
        nearest = np.argmin(np.stack([np.linalg.norm(roots - place, axis=1) for place in places]), axis=0)
        groups = []
        for at, place in enumerate(places):
            groups.append((groom.gathered(head, roots[nearest == at], place, seed + at), width, 9, True))
            groups += then(head, place, at, seed + 10 * at)
        return groups

    build.inset = 0.002  # (pulled back from the hairline: its scalp is painted nearly to it)
    return build


def _behind(back, up, side=0.0):
    """A tie's place from the middle of the skull: metres behind it, above it and to the character's left."""
    return lambda head: [head.centre + np.array([side, back, up])]


def _tail(length, radius, heading=(0.0, 0.7, 0.25), fall=0.07, count=1700, width=0.003, points=13, **more):
    def then(head, tie, at, seed):
        way = np.array(heading) * np.array([1.0 if tie[0] >= 0 else -1.0, 1.0, 1.0])
        line = groom.middle_line(head, tie, way, length, fall, radius * 0.8)
        return [(groom.tail(head, line, count, radius, seed, **more), width, points, False, {"axis": line})]

    return then


def _jitter(p):
    """A number 0…1 that changes from one root to the next but is always the same for a root: to roughen the
    edge between two groups of a style, or vary their lengths."""
    return math.sin(p[0] * 911.0 + p[1] * 577.0 + p[2] * 313.0) * 0.5 + 0.5


def _wound(strands):
    """A bun's strands as a group: its ribbons facing out from its middle."""
    return (strands, 0.003, 12, False, {"axis": strands.reshape(-1, 3).mean(axis=0)[None]})


def _long_with_fringe(head):
    """Long straight hair, parted in the middle, and a fringe cut above the brows: the front of the scalp between
    the temples, combed forward."""
    is_fringe = lambda p: (groom.fringe(0.06)(p, head) > 0.3 + 0.2 * _jitter(p)) & (abs(p[0]) < 0.058)
    long = {"length": 0.5, "comb": groom.comb_part(0.0, 0.45, 0.55), "lift": 0.14, "fall": 0.04, "layers": 0.01, "hug": 0.8, "locks": (520, 0.35), "frizz": 0.0004,
            "region": lambda points: ~np.array([is_fringe(p) for p in points])}
    # (As long as reaches the brows: down from the root, and forward to the hairline from a root behind it; a
    # little shorter here and there, by its root's place, so the cut edge is soft. Fine strands, laid on the
    # forehead, coming to points.)
    def length(p, head):
        soft = 0.9 + 0.1 * _jitter(p)
        return soft * (0.012 + 1.15 * max(0.0, p[2] - head.brows) + 0.8 * max(0.0, p[1] - (head.centre[1] - 0.085)))

    front = {"length": length, "comb": groom.comb_forward(1.4), "lift": 0.25, "fall": 0.02, "layers": 0.005, "hug": 0.5,
             "locks": (170, 0.45), "frizz": 0.0003, "stray": 0.05, "over_face": True, "region": lambda points: np.array([is_fringe(p) for p in points])}
    fringe = [(*group, {"taper_from": 0.45}) for group in _plain(front, strands=1600, width=0.0019, points=7, seed=2, raw=12)(head)]
    return _plain(long, strands=4300, points=12, seed=1)(head) + fringe


_long_with_fringe.inset = 0.004  # (at the temples, beside the fringe, the hair lies back from close to its hairline)


def _parted(x, back, drop):
    """Parted `x` metres from the middle (groom.comb_part), and at the front hairline combed back from the face as
    well as aside, so the hair there lies back over the scalp and only falls once it is past the temples."""
    return groom.comb_mix(groom.comb_part(x, back, drop), groom.comb_part(x, 1.3, 0.12), groom.fringe(0.06))


def _swept_fringe(head, keep, to, strands=1400, reach=1.0, seed=2):
    """A fringe swept to one side (`to`: 1 the character's left, -1 its right) from the roots `keep(p)` says: fine
    strands combed forward and across the forehead and laid on it, each as long as takes it most of the way to the
    brows, more or less by its root's place, so its ends are layered and come to points (and any that would reach
    the brows are cut there)."""
    edge = head.centre[1] - 0.085  # (about where the front hairline is)

    def length(p, head):
        layered = 0.72 + 0.28 * _jitter(p)
        return reach * layered * (0.03 + 1.25 * max(0.0, p[2] - head.brows) + 0.9 * max(0.0, p[1] - edge))

    # (Forward and across, then back round the temple once it is past the brow's middle, as it lies on the head.)
    comb = lambda p, head: groom.unit(np.array([to, -0.75 + 3.0 * max(0.0, p[0] * to - 0.035), -0.55]))
    recipe = {"length": length, "comb": comb, "lift": 0.22, "fall": 0.06, "layers": 0.004,
              "hug": 0.85, "aside_to": to, "locks": (160, 0.3), "frizz": 0.0003, "stray": 0.08, "still": 0.015,
              "region": lambda points: np.array([keep(p) for p in points])}
    return [(*group, {"taper_from": 0.35}) for group in _plain(recipe, strands=strands, width=0.0017, points=8, seed=seed, raw=14)(head)]


def _pixie(head):
    """Short and layered, the top to the character's left, and a fringe swept that way over the forehead."""
    is_front = lambda p: groom.fringe(0.05)(p, head) > 0.15 + 0.2 * _jitter(p * 1.7) and abs(p[0]) < 0.06
    rest = {"length": _short_sides(0.075, 0.028, 0.0, 0.6),
            "comb": groom.comb_mix(groom.comb_mix(groom.comb_down(), groom.comb_side(1.0, 0.2, 0.3), lambda p, head: _ease(0.2, 0.6, _up(p, head))),
                                   groom.comb_side(1.0, -0.4, 0.45), groom.fringe(0.08)),
            "lift": 0.2, "fall": 0.05, "layers": 0.006, "hug": 0.7, "locks": (420, 0.45), "frizz": 0.0005,
            "region": lambda points: ~np.array([is_front(p) for p in points])}
    return _plain(rest, strands=4600, points=7, raw=14)(head) + _swept_fringe(head, is_front, 1.0, strands=1500)


def _side_part(head):
    """Short, parted on the character's left: the small side combed aside and back, the big side's front swept
    across the forehead as a fringe."""
    part = 0.034
    is_front = lambda p: groom.fringe(0.055)(p, head) > 0.1 + 0.2 * _jitter(p * 1.7) and -0.062 < p[0] < part - 0.004
    rest = {"length": _short_sides(0.075, 0.02),
            "comb": groom.comb_mix(groom.comb_mix(groom.comb_down(), groom.comb_part(part, 0.45, 0.2), lambda p, head: _ease(0.25, 0.6, _up(p, head))),
                                   groom.comb_part(part, 0.75, 0.25), groom.fringe(0.07)),
            "lift": 0.18, "fall": 0.05, "layers": 0.005, "hug": 0.7, "locks": (450, 0.4), "frizz": 0.0004,
            "region": lambda points: ~np.array([is_front(p) for p in points])}
    return _plain(rest, strands=4400, points=7, raw=14)(head) + _swept_fringe(head, is_front, -1.0, strands=1300, reach=0.95)


def _crest(p, head):
    """How a mohawk's crest stands: up at the front, leaning back more and more towards the nape."""
    back = float(np.clip((p[1] - head.centre[1]) / 0.09, -0.3, 1.2))
    return groom.unit(np.array([0.0, 0.08 + 0.4 * back, 1.0]))


def _crest_length(p, head):
    """How long a mohawk's hair is: only along the middle, longest on top towards the front, shorter and shorter
    behind the crown and down to the nape."""
    if abs(p[0]) >= 0.02:
        return 0.005
    behind = float(np.clip((p[1] - head.centre[1]) / 0.09, 0, 1))
    return 0.005 + _ease(-0.6, -0.3, _up(p, head)) * (0.03 + 0.08 * _ease(-0.2, 0.8, _up(p, head))) * (1 - 0.55 * behind)


GROOMED = {
    "buzz": _plain({"length": 0.006, "comb": groom.comb_crown(0.1), "lift": 0.85, "fall": 9, "layers": 0.0, "stray": 0.3},
                   strands=6500, width=0.0024, points=3, raw=6),
    "crop": _plain({"length": _short_sides(0.038, 0.012), "comb": groom.comb_mix(groom.comb_crown(), groom.comb_forward(0.3), groom.fringe(0.06)),
                    "lift": 0.4, "fall": 0.25, "layers": 0.004, "locks": (500, 0.45), "frizz": 0.0005, "stray": 0.25}, strands=6000, points=5, raw=10),
    "pixie": _pixie,
    "side_part": _side_part,
    "undercut": _plain({"length": lambda p, head: 0.005 + 0.09 * _ease(0.5, 0.56, _up(p, head)),
                        "comb": groom.comb_mix(groom.comb_crown(0.1), groom.comb_back(0.3), lambda p, head: _ease(0.44, 0.5, _up(p, head))),
                        "lift": 0.25, "fall": 0.08, "layers": 0.009, "hug": 0.85, "locks": (350, 0.45), "frizz": 0.0005, "stray": 0.06},
                       strands=6000, points=7, raw=14),
    "mohawk": _plain({"length": _crest_length, "comb": _crest, "lift": 0.5, "fall": 9, "layers": 0.0, "locks": (260, 0.35), "frizz": 0.0008, "stray": 0.1},
                     strands=7000, points=6, raw=10),
    "afro": _plain({"length": 0.085, "comb": groom.comb_up(), "lift": 0.9, "fall": 9, "layers": 0.0, "curl": (0.0055, 0.03),
                    "locks": (900, 0.35), "frizz": 0.0016, "stray": 0.35}, strands=4200, width=0.0032, points=16),
    "curly": _plain({"length": 0.25, "comb": _parted(0.0, 0.3, 0.5), "lift": 0.2, "fall": 0.05, "layers": 0.01, "hug": 0.8,
                     "curl": (0.0095, 0.06), "locks": (300, 0.7), "frizz": 0.001}, strands=4400, width=0.003, points=20),
    "lob": _plain({"length": 0.27, "comb": _parted(0.0, 0.45, 0.55), "lift": 0.14, "fall": 0.04, "layers": 0.009, "hug": 0.8,
                   "locks": (520, 0.35), "frizz": 0.0004}, points=11),
    "fringe": _long_with_fringe,
    "wavy": _plain({"length": 0.44, "comb": _parted(0.018, 0.45, 0.6), "lift": 0.18, "fall": 0.045, "layers": 0.011, "hug": 0.8,
                    "wave": (0.011, 0.11), "locks": (300, 0.6), "frizz": 0.0008}, strands=4200, points=16),
    "ponytail": _gathered(_behind(0.105, 0.05), _tail(0.4, 0.024, wave=(0.006, 0.13))),
    "low_ponytail": _gathered(_behind(0.085, -0.065), _tail(0.42, 0.02, heading=(0.0, 0.5, -0.5), fall=0.04, wave=(0.004, 0.15))),
    "braid": _gathered(_behind(0.085, -0.065),
                       _tail(0.46, 0.015, heading=(0.0, 0.5, -0.5), fall=0.04, count=1300, width=0.0036, points=40, raw=48, braid=(0.011, 0.085))),
    "bun": _gathered(_behind(0.1, 0.035), lambda head, tie, at, seed: [_wound(groom.bun(head, tie, 1500, 0.038, seed))]),
    "twin_tails": _gathered(lambda head: [head.centre + np.array([side * 0.078, 0.035, 0.03]) for side in (1.0, -1.0)],
                            _tail(0.36, 0.018, heading=(0.55, 0.2, 0.15), fall=0.04, count=1000, wave=(0.005, 0.12))),
}

# Beards grown here (groom.py), on the character's beard mask with its lips left out. `face` gives where
# the mouth is (make_beards): its half width `wide`, the heights of its `top` and `bottom`, its `front` and the
# `chin`'s lowest point. A recipe gives the beard's strands in groups, as GROOMED's do. Made by ThatOneCan.
def _beard(recipe, strands, width=0.0021, points=7, seed=1, raw=12):
    """A beard grown on `where(face)`'s part of the beard's patch, as the `recipe(face)` says."""

    def build(head, face):
        made = {"comb": groom.comb_beard(face), "lift": 0.25, "layers": 0.003, "stray": 0.2, "over_face": True,
                "still": 0.004, **recipe(face)}
        roots, normals = head.roots(strands, seed, made.pop("where"), 0.3, "beard")
        return [(groom.styled(head, groom.grow(head, roots, normals, made, seed, raw), made, seed), width, points, True)]

    return build


def _lip(face, wider=0.014):
    """The upper lip, under the nose: (points) → which of them are."""
    return lambda p: (p[:, 2] > face["top"] - 0.003) & (np.abs(p[:, 0]) < face["wide"] + wider)


def _chin(face):
    """The chin and under it, as wide as the mouth and a little more."""
    return lambda p: (p[:, 2] < face["bottom"] - 0.005) & (np.abs(p[:, 0]) < face["wide"] + 0.016)


def _round_mouth(face):
    """The upper lip, the chin, and between them beside the mouth: a goatee's ground."""
    return lambda p: np.abs(p[:, 0]) < face["wide"] + 0.015


def _upper(face):
    """Is a point of the upper lip (one number each way: x, height)?"""
    return lambda p: p[2] > face["top"] - 0.003 and abs(p[0]) < face["wide"] + 0.014


def _longer_down(upper, lower, face, lip):
    """A length from `upper` at the cheekbones to `lower` at the chin's lowest point; `lip` on the upper lip."""
    on_lip = _upper(face)

    def length(p, head):
        if on_lip(p):
            return lip
        t = min(1.0, max(0.0, (face["cheeks"] - p[2]) / (face["cheeks"] - face["chin"])))
        return upper + (lower - upper) * t

    return length


GROOMED_BEARDS = {
    "short": _beard(lambda face: {"where": None, "length": _longer_down(0.004, 0.007, face, 0.004), "lift": 0.12, "fall": 9,
                                  "layers": 0.0003, "stray": 0.15, "frizz": 0.0002}, strands=5200, width=0.0017, points=4, raw=6),
    "full": _beard(lambda face: {"where": None, "length": _longer_down(0.02, 0.045, face, 0.016), "fall": 0.035,
                                 "layers": 0.005, "locks": (240, 0.35), "curl": (0.0022, 0.018), "frizz": 0.0007}, strands=3400, points=8, raw=14),
    "long": _beard(lambda face: {"where": None, "length": _longer_down(0.04, 0.15, face, 0.028), "fall": 0.03, "layers": 0.007,
                                 "locks": (200, 0.5), "wave": (0.003, 0.05), "frizz": 0.0008}, strands=3200, points=12, raw=22),
    "goatee": _beard(lambda face: {"where": _round_mouth(face), "length": _longer_down(0.012, 0.028, face, 0.012), "fall": 0.04,
                                   "layers": 0.003, "locks": (120, 0.35), "curl": (0.0016, 0.014), "frizz": 0.0006}, strands=1800, points=7, raw=12),
    "moustache": _beard(lambda face: {"where": _lip(face), "length": 0.013, "fall": 0.05, "layers": 0.002, "lift": 0.2,
                                      "locks": (60, 0.3), "frizz": 0.0004}, strands=1100, points=5, raw=9),
    "walrus": _beard(lambda face: {"where": _lip(face, 0.02), "length": 0.028, "fall": 0.02, "layers": 0.004, "lift": 0.3,
                                   "locks": (80, 0.4), "frizz": 0.0005}, strands=1500, points=7, raw=12),
    "chin_curtain": _beard(lambda face: {"where": lambda p: p[:, 2] < face["bottom"] - 0.004, "length": 0.007, "lift": 0.4, "fall": 9,
                                       "layers": 0.0006, "stray": 0.3, "frizz": 0.0003}, strands=1800, points=4, raw=6),
    "mutton_chops": _beard(lambda face: {"where": lambda p: (np.abs(p[:, 0]) > face["wide"] + 0.018) & (p[:, 2] > face["bottom"] - 0.012),
                                         "length": 0.016, "fall": 0.05, "layers": 0.003, "locks": (110, 0.35), "curl": (0.0016, 0.014),
                                         "frizz": 0.0006}, strands=1900, points=6, raw=10),
}

# The brow styles: Mindfront's, as the character has them ("mind_eyebrows_01" … "_14"; the 11th is its usual).
BROW_STYLES = {n: f"mind_eyebrows_{n:02d}" + ("_Default" if n == 11 else "") for n in range(1, 15)}
# Eyelashes: the Vitruvian Project's (project_parts), as CharMorph's own lash system is empty. Every
# how-manyth of its lower lashes is kept (it has as many under the eye as over it; real ones are sparser there),
# and how long each set is, of the Project's (lower lashes are short; its upper ones a little shorter than most).
LOWER_LASHES_EVERY = 3
LASH_LENGTH = {"upper": 1.25, "lower": 0.6}
LASH_WIDTH = 0.00028
LASH_POINTS = 6
HAIR_POINTS = 11
HAIR_ROOT = 0.005  # metres over which a grown hair's ribbon widens from a point at its root (ribbons)
BROW_POINTS = 5
BROW_WIDTH = 0.00017
SCALP_SIZE = 512  # the scalp's picture for each style
SCALP_ROOT = 0.0045  # the scalp this near a strand's root is painted (metres)
SCALP_GAP = 0.009  # gaps between roots up to twice this wide are painted too
SCALP_INSET = 0.009  # how far in from the hairline the paint starts

_START = __import__("time").time()


def log(what):
    print(f"[{__import__('time').time() - _START:6.1f}s] {what}", flush=True)


# ── The character's data ────────────────────────────────────────────────────────────────────────────────


def named(array):
    return bytes(array).decode().split("\0")


def _fade(low, high, x):
    """0 at `low`, 1 at `high`, smooth between (either way round)."""
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def _eye_angle(shape, eyes_at, skip):
    """Each eye's opening turned about the eye's middle (seen from the front), the outer corner up: both lids, the
    corners and the skin round them, fading out before the brows and the nose's side; the eyeballs stay."""
    out = np.zeros_like(shape)
    for side, sign in (("l", 1), ("r", -1)):
        rel = shape - eyes_at[side]
        reach = np.hypot(rel[:, 0] / EYE_TURN_REACH[0], rel[:, 2] / EYE_TURN_REACH[1])
        w = 1 - _fade(0.55, 1.0, reach)
        w *= (rel[:, 1] < 0.02) & (shape[:, 0] * sign > 0) & ~skip
        w *= _fade(0.008, 0.016, np.abs(shape[:, 0]))
        a = sign * EYE_TURN
        out[:, 0] += w * (rel[:, 0] * (np.cos(a) - 1) - rel[:, 2] * np.sin(a))
        out[:, 2] += w * (rel[:, 0] * np.sin(a) + rel[:, 2] * (np.cos(a) - 1))
    return out


def _inner_corners(shape, eyes_at, skip):
    """Each eye's inner corner, by the tear duct, moved up, the lids easing into it and the nose's side left still."""
    out = np.zeros_like(shape)
    for side, sign in (("l", 1), ("r", -1)):
        centre = eyes_at[side]
        corner_x = centre[0] - sign * INNER_CORNER[0]
        g = np.exp(-(((shape[:, 0] - corner_x) / INNER_CORNER[1]) ** 2) - ((shape[:, 2] - centre[2]) / INNER_CORNER[2]) ** 2)
        g *= (shape[:, 1] - centre[1] < 0.02) & (shape[:, 0] * sign > 0) & ~skip
        g *= _fade(0.009, 0.015, np.abs(shape[:, 0]))
        out[:, 2] += INNER_CORNER[3] * g
    return out


def _nose_sides(shape, nose_tip, skip):
    """The nose between the eyes and the nostrils made wider, scaled out from its middle (narrower, in towards it,
    never past it; the base by the nostrils is nose_width's)."""
    x, y, z = shape[:, 0], shape[:, 1], shape[:, 2]
    across = 1 - _fade(0.012, 0.026, np.abs(x))
    up = _fade(nose_tip[2] - 0.015, nose_tip[2] - 0.005, z) * (1 - _fade(nose_tip[2] + 0.025, nose_tip[2] + 0.04, z))
    w = across * up * (y < -0.055) * ~skip
    out = np.zeros_like(shape)
    out[:, 0] = x * NOSE_SIDES * w
    return out


def _nose_cheeks(shape, nose_tip, skip):
    """The fuller skin beside the nose, between it and the cheek under the eye, brought forward and a little out."""
    out = np.zeros_like(shape)
    for sign in (1, -1):
        centre_x, centre_z = sign * BESIDE_NOSE[0], nose_tip[2] + BESIDE_NOSE[1]
        g = np.exp(-(((shape[:, 0] - centre_x) / BESIDE_NOSE[2]) ** 2) - ((shape[:, 2] - centre_z) / BESIDE_NOSE[3]) ** 2)
        g *= (shape[:, 1] < -0.045) & (shape[:, 0] * sign > 0) & ~skip
        out[:, 0] += sign * 0.4 * BESIDE_NOSE[4] * g
        out[:, 1] -= BESIDE_NOSE[4] * g
    return out


def _mouth_height(shape, mouth, skip):
    """The mouth moved up: the lips and the skin round them, fading out before the nose and down the chin, and inside
    it the teeth, gums and tongue all the way."""
    x, y, z = shape[:, 0], shape[:, 1], shape[:, 2]
    w = (1 - _fade(0.028, 0.048, np.abs(x))) * _fade(MOUTH_FROM[0], MOUTH_FROM[1], z) * (1 - _fade(MOUTH_TO[0], MOUTH_TO[1], z))
    w *= (y < -0.03) & ~skip
    w[mouth] = 1
    out = np.zeros_like(shape)
    out[:, 2] = MOUTH_MOVE * w
    return out


# Carved sliders: shape keys made here, not the character's morphs, for what it has none of (their names are in
# src/looks.js REALISTIC_SHAPES as the others' are). Metres, and radians for the eye's turn.
EYE_TURN = 0.15  # how far each eye's opening turns at 1 (outer corner up), about the eye's middle
EYE_TURN_REACH = (0.03, 0.021)  # metres across and up from the eye's middle over which the skin turns with it
INNER_CORNER = (0.016, 0.007, 0.007, 0.0025)  # the inner corner's way in from the eye's middle, how wide and tall it moves, how far
NOSE_SIDES = 0.25  # how much wider the nose is at 1, of its width (its track runs to 2: half as wide, or half again)
BESIDE_NOSE = (0.021, 0.004, 0.009, 0.011, 0.003)  # across and up from the nose's tip, how wide and tall, how far
MOUTH_FROM = (1.528, 1.552)  # heights over which the skin under the mouth comes to move with it
MOUTH_TO = (1.578, 1.589)  # and over the mouth, up to the nose's base
MOUTH_MOVE = 0.004  # how far up the mouth goes at 1
CARVED = ("eye_tilt", "inner_corners", "nose_sides", "nose_cheeks", "mouth_height")  # each both ways, -1 to 1


def morph(folder, name, count):
    """A morph's move of every vertex (count x 3), from its sparse .npz or whole .npy."""
    path = os.path.join(DATA, "morphs", folder, name)
    if os.path.exists(path + ".npz"):
        data = np.load(path + ".npz", allow_pickle=False)
        out = np.zeros((count, 3), dtype=np.float64)
        out[data["idx"]] = data["delta"]
        return out
    return np.load(path + ".npy", allow_pickle=False).astype(np.float64)


class Joints:
    """The character's joints, each a weighted mean of some vertices, so they follow any shape."""

    def __init__(self):
        data = np.load(os.path.join(DATA, "joints", "mannequin.npz"), allow_pickle=False)
        self.spans = {}
        at = 0
        for name, count in zip(named(data["names"]), data["cnt"].tolist()):  # (as Python numbers: a uint8 sum would wrap)
            self.spans[name] = (data["idx"][at : at + count].astype(np.int64), data["weights"][at : at + count].astype(np.float64))
            at += count

    def at(self, shape, name):
        ids, weights = self.spans[name]
        return (shape[ids] * weights[:, None]).sum(axis=0) / weights.sum()

    def head(self, shape, bone):
        if f"joint_{bone}_head" in self.spans:
            return self.at(shape, f"joint_{bone}_head")
        return self.at(shape, f"joint_{THEIRS[bone]}_tail")

    def tail(self, shape, bone):
        return self.at(shape, f"joint_{bone}_tail")


def their_weights(count):
    """The character's game-rig weights: bone name -> a weight for every vertex."""
    data = np.load(os.path.join(DATA, "weights", "mannequin.npz"), allow_pickle=False)
    out = {}
    at = 0
    for name, n in zip(named(data["names"]), data["cnt"].tolist()):
        w = np.zeros(count, dtype=np.float64)
        w[data["idx"][at : at + n]] = data["weights"][at : at + n]
        out[name] = w
        at += n
    return out


def project_parts(count, shape):
    """From the Vitruvian Project (the same character, rigged and groomed by hand): its weights, gathered onto
    the maker's bones ({bone: a weight per vertex}, PROJECT_TAKES), and its eyelashes as polylines, moved onto
    `shape` (the base shape: the Project's differs from it by a millimetre or so here and there). The file is
    found as `VITRUVIAN_PROJECT`, else in `_planning/Wanderworld asset packs/Vitruvian/Vitruvian Project`."""
    path = found("VITRUVIAN_PROJECT", _PROJECT, "The Vitruvian Project's VitruvianProject142.blend")
    with bpy.data.libraries.load(path) as (_found, bring):
        bring.objects = ["Vitruvian"]
    ob = bring.objects[0]
    bpy.context.scene.collection.objects.link(ob)
    if len(ob.data.vertices) != count:
        raise SystemExit(f"The Vitruvian Project's body has {len(ob.data.vertices)} vertices, not {count}")
    names = [group.name for group in ob.vertex_groups]
    weights = {bone: np.zeros(count) for bone in BONE_NAMES}
    for v in ob.data.vertices:
        for g in v.groups:
            for bone, share in PROJECT_TAKES.get(names[g.group], {}).items():
                weights[bone][v.index] += g.weight * share
    # (Its lashes as they rest on the body: its armatures, smoothing and subdivision off.)
    for modifier in list(ob.modifiers):
        if modifier.type != "PARTICLE_SYSTEM":
            ob.modifiers.remove(modifier)
    co = np.empty(count * 3, dtype=np.float32)
    ob.data.vertices.foreach_get("co", co)
    theirs = co.reshape(-1, 3).astype(np.float64)
    if ob.data.shape_keys:
        ob.shape_key_clear()
    strands = strands_of(ob, "Eyelashes", 0, 1)
    bpy.data.objects.remove(ob)
    tree = KDTree(count)
    for i, p in enumerate(theirs):
        tree.insert(p, i)
    tree.balance()
    lashes = []
    for strand in strands:
        nearest = tree.find(strand[0])[1]
        lashes.append(strand + (shape[nearest] - theirs[nearest]))
    missing = sorted(set(PROJECT_TAKES) - set(names))
    log(f"  the Vitruvian Project: {len(lashes)} eyelashes" + (f"; no weights in it for {', '.join(missing)}" if missing else ""))
    return weights, lashes


def read_character():
    """The character's mesh from char.blend: faces, the slot of each, the UVs of each corner, the base shape."""
    bpy.ops.wm.open_mainfile(filepath=os.path.join(DATA, "char.blend"), use_scripts=False)
    source = bpy.data.objects["cm_vitruvian"]
    # (The file was saved in Edit Mode, where the mesh's own data reads as empty: a copy made from the object has it.)
    mesh = bpy.data.meshes.new_from_object(source.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    faces = [tuple(p.vertices) for p in mesh.polygons]
    slots = np.empty(len(faces), dtype=np.int32)
    mesh.polygons.foreach_get("material_index", slots)
    uv = np.empty(len(mesh.loops) * 2, dtype=np.float32)
    mesh.uv_layers[UV].uv.foreach_get("vector", uv)
    starts = np.empty(len(faces), dtype=np.int32)
    totals = np.empty(len(faces), dtype=np.int32)
    mesh.polygons.foreach_get("loop_start", starts)
    mesh.polygons.foreach_get("loop_total", totals)
    shape = np.load(os.path.join(DATA, "morphs", "L1", "Default.npy"), allow_pickle=False).astype(np.float64)

    def painted(name):
        """One of the character's colour attributes, a row for each of its points or corners."""
        attribute = mesh.color_attributes[name]
        values = np.empty(len(attribute.data) * 4, dtype=np.float32)
        attribute.data.foreach_get("color", values)
        return values.reshape(-1, 4).astype(np.float64)

    # (The lips are marked by corner: a vertex is lip if any corner at it is.)
    corner_vertex = np.empty(len(mesh.loops), dtype=np.int32)
    mesh.loops.foreach_get("vertex_index", corner_vertex)
    lip = np.zeros(len(mesh.vertices))
    np.maximum.at(lip, corner_vertex, painted("ColLipMask")[:, 0])
    return {"faces": faces, "slots": slots, "uv": uv.reshape(-1, 2).astype(np.float64), "starts": starts, "totals": totals, "shape": shape,
            # The character's own marks, for every vertex: its lips, where a beard grows, and where the skin has
            # no pores (0 there), which is how its nails are told from the skin round them.
            "lip": lip, "beard": painted("BeardShadowMask")[:, 2], "pores": painted("MicroNormals")[:, 0]}


# ── Pictures ────────────────────────────────────────────────────────────────────────────────────────────


def exr(name, size):
    """One of the character's 4K textures, scaled to `size`: (size, size, 4) linear floats, rows bottom up."""
    image = bpy.data.images.load(os.path.join(DATA, "textures", "4K", name + ".exr"))
    image.colorspace_settings.name = "Non-Color"
    if image.size[0] != size:
        image.scale(size, size)
    data = np.empty(size * size * 4, dtype=np.float32)
    image.pixels.foreach_get(data)
    bpy.data.images.remove(image)
    return data.reshape(size, size, 4)


def to_srgb(linear):
    linear = np.clip(linear, 0, 1)
    return np.where(linear <= 0.0031308, linear * 12.92, 1.055 * np.power(linear, 1 / 2.4) - 0.055)


def save_picture(name, data, quality=88):
    """`data` (rows bottom up, values as they are to be written; a fourth channel is its alpha) as an 8-bit WebP
    in assets/textures/realistic (through a PNG and ffmpeg, `FFMPEG` or the one on the path: Blender's own WebP
    writer takes no quality)."""
    os.makedirs(TEXTURES, exist_ok=True)
    tall, wide = data.shape[:2]
    alpha = data.shape[2] == 4
    full = np.ones((tall, wide, 4), dtype=np.float32)
    full[:, :, : data.shape[2]] = data
    image = bpy.data.images.new(name, wide, tall, alpha=alpha, is_data=True)
    image.pixels.foreach_set(full.ravel())
    raw = os.path.join(TEXTURES, name + ".png")
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if alpha else "RGB"
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Raw"
    image.save_render(raw, scene=scene)
    bpy.data.images.remove(image)
    subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-v", "error", "-y", "-i", raw, "-quality", str(quality), os.path.join(TEXTURES, name + ".webp")], check=True)
    os.remove(raw)


def blurred(a, radius):
    """A box blur of `a` (rows x columns x channels), `radius` pixels each way, edges repeated."""
    out = a.astype(np.float64)
    for axis in (0, 1):
        pad = [(0, 0)] * out.ndim
        pad[axis] = (radius + 1, radius)
        total = np.cumsum(np.pad(out, pad, mode="edge"), axis=axis)
        n = out.shape[axis]
        out = (np.take(total, np.arange(n) + 2 * radius + 1, axis=axis) - np.take(total, np.arange(n), axis=axis)) / (2 * radius + 1)
    return out


def normal_from_height(height, strength):
    """A tangent-space normal map from a height map: its slope, `strength` times over."""
    # (A light blur first: a scan's finest grain turns to glitter once it is a normal map at this size.)
    h = blurred(height[:, :, None], 1)[:, :, 0]
    dx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5 * h.shape[1] * strength
    dy = (np.roll(h, -1, axis=0) - np.roll(h, 1, axis=0)) * 0.5 * h.shape[0] * strength
    n = np.stack([-dx, -dy, np.ones_like(h)], axis=-1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def place_map(C, tile, size, more=None, only=None, grow=12):
    """Where on the body each texel of `tile` is: (size, size, 3) points of the base shape (rows bottom up), and
    which texels have one. Past an island's edge the nearest point is repeated a few texels out, so what is
    painted by place runs under the seam and no skin shows along it. `more` (a column or more for every vertex)
    is carried across the faces the same way, in the channels after the place. `only`: of these faces alone;
    `grow`: how many texels out past an edge."""
    shape = C["shape"] if more is None else np.hstack([C["shape"], np.asarray(more, dtype=np.float64).reshape(len(C["shape"]), -1)])
    place = np.zeros((size, size, shape.shape[1]), dtype=np.float64)
    known = np.zeros((size, size), dtype=bool)
    for f, face in enumerate(C["faces"]):
        if C["tiles"][f] != tile or SLOTS[C["slots"][f]] not in ("UDIM.Skin", "charmorph_censor"):
            continue
        if only is not None and f not in only:
            continue
        corners = C["uv01"][C["starts"][f] : C["starts"][f] + C["totals"][f]] * size
        points = shape[list(face)]
        for k in range(1, len(face) - 1):
            tri = corners[[0, k, k + 1]]
            at = points[[0, k, k + 1]]
            lo = np.floor(tri.min(axis=0)).astype(int).clip(0, size - 1)
            hi = np.ceil(tri.max(axis=0)).astype(int).clip(0, size - 1)
            xs, ys = np.meshgrid(np.arange(lo[0], hi[0] + 1) + 0.5, np.arange(lo[1], hi[1] + 1) + 0.5)
            (ax, ay), (bx, by), (cx, cy) = tri
            d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
            if abs(d) < 1e-12:
                continue
            u = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d
            v = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d
            inside = (u >= -0.02) & (v >= -0.02) & (u + v <= 1.02)
            if not inside.any():
                continue
            w = 1 - u - v
            found = u[..., None] * at[0] + v[..., None] * at[1] + w[..., None] * at[2]
            window = (slice(lo[1], hi[1] + 1), slice(lo[0], hi[0] + 1))
            place[window][inside] = found[inside]
            known[window][inside] = True
    for _ in range(grow):
        grown = known.copy()
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(known, step, axis=axis) & ~grown
            place[near] = np.roll(place, step, axis=axis)[near]
            grown |= near
        known = grown
    return place, known


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


# The painted underwear: dark cloth drawn on the skin's own pictures, so it can never clip. Cheeky panties and a
# strapless bra for a female build, boxer briefs for a male one. Places are the base shape's (metres; x across, y back,
# z up); painted on the skin, they move with it under every slider.
CLOTH = (0.075, 0.075, 0.085)  # its colour (sRGB)
CLOTH_TRIM = (0.21, 0.21, 0.23)  # its elastic, hems and seams: a lighter line
CLOTH_ROUGH = 0.86
EDGE = 0.0022  # how wide its edge fades (metres)
HEM = 0.0045  # how wide a hem's lighter line is
CROTCH = 0.828  # the height the cloth between the legs starts at: just under where the legs meet (below is thigh)
GUSSET = 0.02  # how far each side of the middle it stays that low, before the leg's line rises
PANTIES_TOP = 0.958
PANTIES_SIDE = 0.93  # how high the leg's line is at the hip, front and back (the side is what's left over it)
PANTIES_GUSSET = 0.03  # how far over CROTCH their gusset is: into the fold at the crotch's middle
PANTIES_BACK_GUSSET = 0.03  # how far each side of the middle behind it stays that low (its `backGusset`)
BOXERS_TOP = 0.988
BOXERS_BAND = 0.03  # the boxer briefs' elastic
BOXERS_LEG = 0.722  # where their legs end
CUP = (0.08, 0.056)  # a bra cup's half width and half height
BRA_UNDER = 0.044  # how far under the bust's furthest point forward the bra's lower edge is
BRA_BACK = 0.034  # how far over it the band's upper edge is, at the sides and back


def line(depth, width=HEM):
    """A lighter line `width` wide just inside an edge, from how deep inside it each place is."""
    return smoothstep(0, EDGE, depth) * (1 - smoothstep(width, width + EDGE, depth))


def panties(place):
    """Cheeky panties: how deep inside them each place is (metres; under 0 outside), and their lighter trim
    (0…1). The leg's line starts between the legs, at the crotch's own middle, and rises to the hip as the cheeky
    cut's does (src/realistic-garments.json): steeply up the groin's crease in front, and in a curve across the
    buttocks behind that leaves the lower part of each bare. (Straight up from under the crotch, it ran down the
    inside of each thigh, and looked like shorts there.)"""
    x, y, z = np.abs(place[..., 0]), place[..., 1], place[..., 2]
    base = CROTCH + PANTIES_GUSSET
    out = lambda gusset: np.clip((x - gusset) / (0.17 - gusset), 0, 1)
    front = base + (PANTIES_SIDE - base) * out(GUSSET) ** 0.5
    back = base + (PANTIES_SIDE - base) * out(PANTIES_BACK_GUSSET) ** 0.7
    leg = front + (back - front) * smoothstep(-0.02, 0.05, y)
    depth = np.minimum(PANTIES_TOP - z, z - leg)
    return depth, line(depth)


def boxer_briefs(place):
    """Boxer briefs: a wide elastic at the waist, legs a hand's width down the thigh, and the two seams that
    shape the front."""
    x, y, z = np.abs(place[..., 0]), place[..., 1], place[..., 2]
    depth = np.minimum(BOXERS_TOP - z, z - BOXERS_LEG)
    elastic = smoothstep(0, EDGE, z - (BOXERS_TOP - BOXERS_BAND)) * smoothstep(0, EDGE, depth)
    seam = 0.022 + 0.33 * (z - 0.8)  # (from between the legs up and outwards to the elastic)
    seams = (1 - smoothstep(0.0009, 0.0009 + EDGE * 0.6, np.abs(x - seam))) * (y < -0.02) * (z > 0.8) * (z < BOXERS_TOP - BOXERS_BAND)
    return depth, np.maximum(np.maximum(elastic * 0.75, line(z - BOXERS_LEG)), seams * 0.8)


def painted_bra(place, bust):
    """A strapless bra: a cup over each breast (`bust`: how far from the middle, and how high, its furthest
    point forward is), dipping between them, and a band all the way round, its lower edge one line close under
    the breasts."""
    x, y, z = np.abs(place[..., 0]), place[..., 1], place[..., 2]
    ax, az = bust
    cup = np.where(y < 0.02, (1 - np.sqrt(((x - ax) / CUP[0]) ** 2 + ((z - az) / CUP[1]) ** 2)) * CUP[1], -1.0)
    band = (az + BRA_BACK) - z
    depth = np.minimum(np.maximum(cup, band), z - (az - BRA_UNDER))
    return depth, line(depth, HEM * 0.8)


IRIS_FIT = 0.47  # the iris's edge in an eye picture, from its middle (of the picture's width): the maker's too
IRIS_SIZE = 256


def iris_disc(C):
    """The iris in its own picture: (its middle, its radius), in the picture's 0..1 (the model's UVs, v up)."""
    corners = np.concatenate([C["uv01"][C["starts"][f] : C["starts"][f] + C["totals"][f]]
                              for f in range(len(C["faces"])) if SLOTS[C["slots"][f]] == "Iris"])
    low, high = corners.min(axis=0), corners.max(axis=0)
    return (low + high) / 2, float((high - low).max() / 2)


def pupil_uvs(C):
    """The pupils' corners given UVs that carry on the iris's picture across them (corner index -> uv): each
    eye's iris is flat-on to its picture, so one fit of place to UV for an eye serves its pupil too. An eye
    picture then shows its own pupil, round or slit, where the model had a black disc of its own."""
    shape = C["shape"]
    fits = {}
    for sign in (1, -1):
        places, uvs = [], []
        for f, face in enumerate(C["faces"]):
            if SLOTS[C["slots"][f]] != "Iris" or shape[face[0], 0] * sign < 0:
                continue
            for k, vertex in enumerate(face):
                places.append([shape[vertex, 0], shape[vertex, 2], 1.0])
                uvs.append(C["uv01"][C["starts"][f] + k])
        fits[sign] = np.linalg.lstsq(np.array(places), np.array(uvs), rcond=None)[0]
    out = {}
    for f, face in enumerate(C["faces"]):
        if SLOTS[C["slots"][f]] != "Pupil":
            continue
        fit = fits[1 if shape[face[0], 0] > 0 else -1]
        for k, vertex in enumerate(face):
            out[C["starts"][f] + k] = np.array([shape[vertex, 0], shape[vertex, 2], 1.0]) @ fit
    return out


def grey_iris(C):
    """The model's own iris as a grey picture the maker tints, laid out as the eye pictures are: the iris's
    middle in the picture's middle, its edge IRIS_FIT out, a black pupil the size of the model's own."""
    centre, radius = iris_disc(C)
    source = to_srgb(exr("Iris_Color.1007", 1024)[:, :, :3])
    grey = source @ np.array([0.299, 0.587, 0.114])
    at = (np.arange(IRIS_SIZE) + 0.5) / IRIS_SIZE
    nu, nv = np.meshgrid(at, at)
    u = centre[0] + (nu - 0.5) / IRIS_FIT * radius
    v = centre[1] + (nv - 0.5) / IRIS_FIT * radius
    rows = np.clip((v * 1024).astype(int), 0, 1023)
    columns = np.clip((u * 1024).astype(int), 0, 1023)
    picture = grey[rows, columns]
    out = np.hypot(nu - 0.5, nv - 0.5) / IRIS_FIT  # (0 the middle, 1 the iris's edge)
    pupil = np.array([np.linalg.norm(uv - centre) for uv in pupil_uvs(C).values()]).max() / radius
    ring = (out > pupil * 1.25) & (out < 0.85)
    picture = np.clip(picture / max(1e-6, picture[ring].mean()) * 0.62, 0, 1)
    picture *= 1 - 0.55 * smoothstep(0.86, 1.0, out)  # (the darker ring round an iris)
    picture *= smoothstep(pupil * 0.96, pupil * 1.12, out)  # (the pupil)
    return np.repeat(picture[:, :, None], 3, axis=2)


def write_textures(C):
    """The skin's pictures for each tile (light, dark, normal, roughness), the eyes' and the mouth's. The torso's
    and legs' come three ways: bare as the character has them (no suffix), and with underwear painted on for a
    female build (`-female`: panties and a strapless bra) and for a male one (`-male`: boxer briefs)."""
    centres = np.array([C["shape"][list(face)].mean(axis=0) for face in C["faces"]])
    shape = C["shape"]
    # (The bra is hung on the bust's furthest point forward, among the skin the character itself covers there.)
    chest = sorted({i for f, face in enumerate(C["faces"]) if C["slots"][f] == SLOTS.index("charmorph_censor") and centres[f, 2] > 1.1 for i in face})
    furthest = shape[chest][np.argmin(shape[chest, 1])]
    bust = (abs(furthest[0]), furthest[2])
    log(f"the bust {bust[0]:.3f} m from the middle at {bust[1]:.3f} m up")
    # (What the character itself covers must be under the cloth: counted, to see a garment's cut hasn't bared any.)
    own = np.array([f for f in range(len(C["faces"])) if C["slots"][f] == SLOTS.index("charmorph_censor")])
    low = centres[own][centres[own, 2] < 1.1]
    high = centres[own][centres[own, 2] > 1.1]
    for name, depth in (("panties", panties(low)[0]), ("boxer briefs", boxer_briefs(low)[0]), ("bra", painted_bra(high, bust)[0])):
        bare = depth < 0
        log(f"  the character's own cover outside the {name}: {int(bare.sum())} of {len(depth)} faces" + (f", the lowest at {(low if name != 'bra' else high)[bare][:, 2].min():.3f} m" if bare.any() else ""))
    for tile, part in SKIN_TILES.items():
        size = 2048
        small = 2048 if part == "head" else 1024
        covers = {"": None}
        if part in ("torso", "legs"):
            place, known = place_map(C, tile, size)
            hers, hers_trim = panties(place)
            his, his_trim = boxer_briefs(place)
            if part == "torso":
                top, top_trim = painted_bra(place, bust)
                hers_trim = np.where(top > hers, top_trim, hers_trim)
                hers = np.maximum(hers, top)
            covers = {"": None, "-female": (np.where(known, hers, -1.0), hers_trim), "-male": (np.where(known, his, -1.0), his_trim)}
        colours = {tone: to_srgb(exr(f"{tone}_Skin_Color.{tile}", size)[:, :, :3]) for tone in ("Light", "Dark")}
        height = exr(f"Skin_Height.{tile}", small)[:, :, :1]
        rough = np.clip(0.32 + exr(f"Skin_Roughness.{tile}", 1024)[:, :, 0] * 0.54, 0.05, 1)
        for suffix, cover in covers.items():
            cloth = None if cover is None else smoothstep(0, EDGE, cover[0])[:, :, None]
            for tone, colour in colours.items():
                if cloth is not None:
                    trim = cover[1][:, :, None]
                    dyed = np.array(CLOTH) * (1 - trim) + np.array(CLOTH_TRIM) * trim
                    colour = colour * (1 - cloth) + dyed * cloth
                save_picture(f"realistic-skin-{part}-{tone.lower()}{suffix}", colour)
            # (Cloth lies smooth over the skin's relief, and is not as glossy.)
            step = size // small
            lower = cloth[::step, ::step] if cloth is not None else None
            relief = height if lower is None else height * (1 - lower) + blurred(blurred(height, 8), 8) * lower
            save_picture(f"realistic-skin-{part}-normal{suffix}", normal_from_height(relief[:, :, 0], 0.004 if part == "head" else 0.002), 94)
            # (glTF keeps roughness in the green channel. As the character has it the skin looks wet in plain
            # shading, which has no light going through the skin to soften it: raised.)
            least = cloth[:: size // 1024, :: size // 1024, 0] if cloth is not None else 0
            orm = np.ones((1024, 1024, 3), dtype=np.float32)
            orm[:, :, 1] = rough * (1 - least) + CLOTH_ROUGH * least
            orm[:, :, 2] = 0
            save_picture(f"realistic-skin-{part}-rough{suffix}", orm, 80)
        log(f"skin pictures: {part} ({len(covers)} of each)")
    save_picture("realistic-iris-grey", grey_iris(C), 92)
    save_picture("realistic-eye", to_srgb(exr("Sclera_Color.1005", 1024)[:, :, :3]))
    save_picture("realistic-mouth", to_srgb(exr("Mouth_Color.1008", 1024)[:, :, :3]))
    log("eye and mouth pictures")


# ── Strands ─────────────────────────────────────────────────────────────────────────────────────────────


def strands_of(haired, style, children, every):
    """A particle hair style of `haired` as polylines (each n x 3), with `children` of Blender's copies a strand."""
    chosen = None
    for modifier in haired.modifiers:
        if modifier.type == "PARTICLE_SYSTEM":
            modifier.show_viewport = modifier.name.strip() == style
            if modifier.show_viewport:
                chosen = modifier
    settings = chosen.particle_system.settings
    if children:
        settings.child_percent = children
    else:
        settings.child_type = "NONE"
    settings.display_step = 4
    for ob in bpy.data.objects:
        ob.select_set(ob is haired)
    bpy.context.view_layer.objects.active = haired
    bpy.context.view_layer.update()
    before = set(bpy.data.objects)
    with bpy.context.temp_override(object=haired, active_object=haired, selected_objects=[haired]):
        bpy.ops.object.modifier_convert(modifier=chosen.name)
    made = next(iter(set(bpy.data.objects) - before))
    count = len(made.data.vertices)
    co = np.empty(count * 3, dtype=np.float32)
    made.data.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3).astype(np.float64)
    edges = np.empty(len(made.data.edges) * 2, dtype=np.int32)
    made.data.edges.foreach_get("vertices", edges)
    edges = edges.reshape(-1, 2)
    bpy.data.objects.remove(made)
    # (The strands come out one after another, each a run of joined points: a strand ends where no edge goes on.)
    joined = np.zeros(count, dtype=bool)
    joined[edges[:, 0]] = edges[:, 1] == edges[:, 0] + 1
    ends = np.flatnonzero(~joined)
    starts = np.concatenate([[0], ends[:-1] + 1])
    return [co[a : b + 1] for a, b in zip(starts, ends) if b - a >= 2][::every]


def ribbons(strands, centre, points, width, seed=7, taper_from=0.7, least=0.003, root=None, axis=None):
    """Each strand as a flat ribbon lying along the head (its face turned away from `centre`): vertices,
    quads, and for each vertex (a shade of its strand's own, how far along the strand it is). A strand shorter than
    `least` is left out. `root` (metres): the ribbon widens from a point at its root over that much of it, so a
    hairline is fine hairs coming out of the skin, not a row of flat ends. `axis` (points): hair that hangs
    from a tie, or is wound into a bun, faces away from its own middle line (or point) instead: away from the
    head's middle, a tail hanging under it would be turned edge on."""
    rng = np.random.default_rng(seed)
    verts, marks, faces = [], [], []
    for strand in strands:
        steps = np.linalg.norm(np.diff(strand, axis=0), axis=1)
        length = np.concatenate([[0], np.cumsum(steps)])
        if length[-1] < least:
            continue
        at = np.linspace(0, length[-1], points)
        pointed = bool(root) and length[-1] > root * 3
        if pointed:
            at = np.concatenate([[0], np.linspace(min(root, length[-1] / (points - 1)), length[-1], points - 1)])
        line = np.stack([np.interp(at, length, strand[:, k]) for k in range(3)], axis=1)
        tangent = np.gradient(line, axis=0)
        tangent /= np.linalg.norm(tangent, axis=1, keepdims=True) + 1e-12
        out_from = line - centre
        if axis is not None:
            nearest = np.argmin(np.linalg.norm(line[:, None, :] - np.asarray(axis)[None, :, :], axis=2), axis=1)
            own = line - np.asarray(axis)[nearest]
            # (A strand at the middle of its tail has no way out of its own: it keeps the head's.)
            out_from = np.where(np.linalg.norm(own, axis=1, keepdims=True) > 0.001, own, out_from)
        out_from /= np.linalg.norm(out_from, axis=1, keepdims=True) + 1e-12
        side = np.cross(tangent, out_from)
        norm = np.linalg.norm(side, axis=1, keepdims=True)
        side = np.where(norm > 1e-4, side / (norm + 1e-12), np.array([1.0, 0, 0]))
        v = at / length[-1]
        taper = np.where(v < taper_from, 1.0, 1.0 - (v - taper_from) / (1 - taper_from) * 0.75)[:, None]
        if pointed:
            taper[0] = 0.25
        half = width * 0.5 * taper
        base = len(verts)
        shade = rng.uniform(0.04, 0.96)
        for k in range(points):
            verts.append(line[k] - side[k] * half[k])
            verts.append(line[k] + side[k] * half[k])
            marks += [(shade, v[k] * 0.98 + 0.01)] * 2
        for k in range(points - 1):
            a = base + k * 2
            faces.append((a, a + 1, a + 3, a + 2))
    return verts, marks, faces


def scalp_paint(head, strands, inset=None):
    """Where a style's hair grows, as a picture over the head's skin picture: the texels of the head (`head`:
    place_map of its tile) within SCALP_ROOT of a strand's root, with the gaps between roots up to twice
    SCALP_GAP wide closed, pulled in from the hairline by `inset` (SCALP_INSET unless said: short hair, which
    stands at its hairline and isn't combed away from it, is painted nearly to it). The maker paints the
    hair's colour there, so no skin shows between the strands."""
    tree = KDTree(len(strands))
    for at, strand in enumerate(strands):
        tree.insert(strand[0], at)
    tree.balance()
    place, known = head
    rooted = np.zeros(known.shape)
    for row, column in zip(*np.nonzero(known)):
        rooted[row, column] = tree.find(place[row, column, :3])[2] < SCALP_ROOT
    # (Closing the gaps: grown by SCALP_GAP, then shrunk by as much, which gives back the outline it had.)
    texel = np.linalg.norm(place[1:, :, :3] - place[:-1, :, :3], axis=2)[known[1:] & known[:-1]]
    reach = max(1, int(round(SCALP_GAP / max(1e-6, float(np.median(texel))))))
    grown = blurred(rooted[:, :, None], reach)[:, :, 0] > 1e-6
    closed = (blurred(grown.astype(np.float64)[:, :, None], reach)[:, :, 0] > 1 - 1e-6) | (rooted > 0)
    # Pulled in from its edge: along a hairline the hair is combed away from its roots, and the first strip of
    # scalp inside the line has no hair over it to hide the paint. (What lies past the picture's islands counts
    # as inside, so only a hairline is pulled in, not a seam.) Then feathered.
    inset = max(1, int(round((SCALP_INSET if inset is None else inset) / max(1e-6, float(np.median(texel))))))
    inner = blurred((closed | ~known).astype(np.float64)[:, :, None], inset)[:, :, 0] > 1 - 1e-6
    return blurred((inner & closed & known).astype(np.float64)[:, :, None], 3)[:, :, 0]


def lid_edges(C, shape, blink, eyes):
    """Each eye's lid edges as lines of points from the nose's side outwards: { side: (upper, lower) }. An edge
    is found from the blink: across the eye in steps, the skin a blink brings down furthest is the upper lid's
    edge, and where that lands when the eye is shut is the lower lid's."""
    skin = np.array(sorted({i for f, face in enumerate(C["faces"]) if SLOTS[C["slots"][f]] == "UDIM.Skin" and C["tiles"][f] == 1001 for i in face}))
    out = {}
    for side, sign in (("l", 1), ("r", -1)):
        centre = eyes[side]
        near = skin[(np.abs(shape[skin, 0] - centre[0]) < 0.026) & (np.abs(shape[skin, 2] - centre[2]) < 0.022) & (shape[skin, 1] < centre[1] + 0.006)]
        drop = blink[near, 2]
        across = (shape[near, 0] - centre[0]) * sign  # (from the nose's side of the eye outwards)
        moving = drop < drop.min() * 0.5
        steps = np.linspace(across[moving].min(), across[moving].max(), 20)
        upper, lower, rims = [], [], []
        still = near[drop > drop.min() * 0.08]
        for a, b in zip(steps[:-1], steps[1:]):
            inside = np.flatnonzero((across >= a) & (across <= b) & (drop < drop.min() * 0.25))
            if not len(inside):
                continue
            # (The lid's rim comes down together, front and back of it and a little of the lid above: of what
            # comes down nearly as far as the furthest, the lowest and furthest forward is the rim's front.)
            rim = near[inside[drop[inside] <= drop[inside].min() * 0.85]]
            top = rim[np.argmin(shape[rim, 2] + shape[rim, 1])]
            rims.append((np.ptp(shape[rim, 2]), np.ptp(shape[rim, 1])))
            upper.append(shape[top])
            shut = shape[top] + blink[top]
            lower.append(shape[still[np.argmin(np.linalg.norm(shape[still] - shut, axis=1))]])
        log(f"  eye {side}: the upper lid's edge {len(upper)} points, a blink brings it down {-drop.min() * 1000:.1f} mm; "
            f"its rim up to {max(r[0] for r in rims) * 1000:.1f} mm tall and {max(r[1] for r in rims) * 1000:.1f} mm deep")
        # (Evened out along the lid: from step to step the rim's front is one vertex or its neighbour.)
        out[side] = tuple(evened(np.array(line)) for line in (upper, lower))
    return out


def evened(line, passes=3):
    """A line of points with each inner point pulled towards the middle of its neighbours, `passes` times."""
    line = line.copy()
    for _ in range(passes):
        line[1:-1] = 0.25 * line[:-2] + 0.5 * line[1:-1] + 0.25 * line[2:]
    return line


# ── Paint: where makeup, stubble and nail colour go ─────────────────────────────────────────────────────

PAINT_SIZE = 1024  # a mask's picture
LINER_SIZE = 2048  # the eyeliner's and the nails': thin lines and small patches
LINER = (0.0013, 0.0008)  # how far from a lid's edge the eyeliner reaches, upper lid and lower (metres)
LINER_WING = 0.003  # how far past the outer corner the upper line runs on, along the lid's own line
SHADOW = (0.04, 0.4)  # the eyeshadow starts where a blink moves the skin this share of its furthest, full from this
BLUSH = (0.027, 0.017)  # a cheek's blush, half its width and half its height
BLUSH_AT = (0.016, 0.046)  # its middle: how far out from the eye's, and how far under


def to_line(points, line):
    """How far each of `points` (… x 3) is from a line of points (n x 3): the nearest of its pieces."""
    least = np.full(points.shape[:-1], np.inf)
    for a, b in zip(line[:-1], line[1:]):
        along = b - a
        t = np.clip(((points - a) @ along) / (along @ along + 1e-18), 0, 1)
        least = np.minimum(least, np.linalg.norm(points - (a + t[..., None] * along), axis=-1))
    return least


def save_mask(name, mask, known, soften=1):
    """A mask (0…1, where paint goes) as a picture whose alpha it is, white throughout."""
    mask = np.where(known, np.clip(mask, 0, 1), 0)
    if soften:
        mask = blurred(mask[:, :, None], soften)[:, :, 0]
    picture = np.ones(mask.shape + (4,), dtype=np.float32)
    picture[:, :, 3] = mask
    save_picture(name, picture, 90)
    return mask


def write_paints(C, blink, eyes, edges):
    """Where paint goes on the skin, each a picture over its tile's (white, the place in its alpha), which the
    maker lays a colour through (src/realistic.js paintsOf):

    - realistic-paint-lips: the lips, as the character marks them.
    - realistic-paint-eyeshadow: the upper lids, from the lashes up: the skin a blink moves.
    - realistic-paint-eyeliner: a line along each lid's edge, the upper one running on past the outer corner.
    - realistic-paint-blush: a soft patch on each cheek.
    - realistic-paint-stubble, -moustache, -goatee: where a beard grows as the character marks it, speckled as
      short hairs are: all of it, the upper lip alone, the upper lip and chin.
    - realistic-paint-nails (the arms' tile) and realistic-paint-toenails (the legs'): the nails, which the
      character leaves without pores, each on a patch of the picture of its own."""
    shape = C["shape"]
    drop = np.clip(-blink[:, 2], 0, None)
    more = np.stack([C["lip"], C["beard"], drop / drop.max()], axis=1)
    place, known = place_map(C, 1001, PAINT_SIZE, more)
    at, lip, beard, moved = place[:, :, :3], place[:, :, 3], place[:, :, 4], place[:, :, 5]
    lips = save_mask("realistic-paint-lips", smoothstep(0.3, 0.7, lip), known)

    # Eyeshadow: only by the eyes, and only over the lower lid's edge.
    by_eye = np.zeros(known.shape)
    blush = np.zeros(known.shape)
    for side, sign in (("l", 1), ("r", -1)):
        eye = eyes[side]
        across = np.abs(at[:, :, 0] - eye[0])
        by_eye = np.maximum(by_eye, (1 - smoothstep(0.024, 0.03, across)) * smoothstep(-0.004, 0.0, at[:, :, 2] - eye[2] + 0.004))
        # Blush: on the front of the cheek under the eye's outer half, rising outwards.
        dx = (at[:, :, 0] * sign - (eye[0] * sign + BLUSH_AT[0])) / BLUSH[0]
        dz = (at[:, :, 2] - (eye[2] - BLUSH_AT[1]) - 0.3 * (at[:, :, 0] * sign - eye[0] * sign - BLUSH_AT[0])) / BLUSH[1]
        front = 1 - smoothstep(eye[1] + 0.03, eye[1] + 0.045, at[:, :, 1])  # (not the side of the head behind it)
        blush = np.maximum(blush, np.exp(-(dx * dx + dz * dz) * 1.4) * (at[:, :, 0] * sign > 0) * front)
    shadow = save_mask("realistic-paint-eyeshadow", smoothstep(SHADOW[0], SHADOW[1], moved) * by_eye, known, 2)
    save_mask("realistic-paint-blush", blush, known, 3)

    liner_place, liner_known = place_map(C, 1001, LINER_SIZE)
    liner = np.zeros(liner_known.shape)
    for side, sign in (("l", 1), ("r", -1)):
        upper, lower = edges[side]
        # (The upper line runs on past the outer corner, outwards and a little up: a small wing.)
        onward = upper[-1] - upper[-3]
        wing = upper[-1] + onward / np.linalg.norm(onward) * LINER_WING + np.array([0.0, 0.0, LINER_WING * 0.3])
        box = (np.abs(liner_place[:, :, 0] - eyes[side][0]) < 0.04) & (np.abs(liner_place[:, :, 2] - eyes[side][2]) < 0.03)
        points = liner_place[box]
        line = 1 - smoothstep(LINER[0] * 0.6, LINER[0], to_line(points, np.vstack([upper, wing])))
        # (The lower line: the outer two thirds of the lid, fainter.)
        outer = lower[len(lower) // 3 :]
        line = np.maximum(line, 0.7 * (1 - smoothstep(LINER[1] * 0.6, LINER[1], to_line(points, outer))))
        liner[box] = np.maximum(liner[box], line)
    save_mask("realistic-paint-eyeliner", liner, liner_known)

    # Stubble: the beard's ground, speckled. The mouth is found from the lips.
    mouth = shape[C["lip"] > 0.5]
    wide, top, middle = np.abs(mouth[:, 0]).max(), mouth[:, 2].max(), mouth[:, 2].mean()
    speckle = 0.25 + 0.75 * smoothstep(0.35, 0.8, np.random.default_rng(5).random(known.shape))
    # (Its edge fades over a few millimetres, and it thins up the cheeks, as a beard's ground does.)
    cheek = smoothstep(wide * 0.9, wide + 0.02, np.abs(at[:, :, 0])) * smoothstep(middle - 0.01, middle + 0.045, at[:, :, 2])
    ground = blurred(np.where(known, smoothstep(0.15, 0.6, beard), 0)[:, :, None], 7)[:, :, 0] * (1 - 0.65 * cheek) * speckle
    narrow = 1 - smoothstep(wide + 0.004, wide + 0.012, np.abs(at[:, :, 0]))
    under_nose = 1 - smoothstep(top + 0.018, top + 0.024, at[:, :, 2])
    for name, mask in (("stubble", ground), ("moustache", ground * narrow * under_nose * smoothstep(middle - 0.003, middle + 0.001, at[:, :, 2])),
                       ("goatee", ground * narrow * under_nose)):
        kept = save_mask(f"realistic-paint-{name}", mask, known, 0)
        log(f"  {name}: {kept.mean() * 100:.1f}% of the head's picture")
    log(f"paint: lips {lips.mean() * 100:.2f}%, eyeshadow {shadow.mean() * 100:.2f}% of the head's picture; the mouth {wide * 2000:.0f} mm wide at {middle:.3f} m")

    # Nails: each has a patch of the picture to itself, without pores (the skin round it is on the hand's or
    # foot's patch, and stays skin).
    for name, tile in (("nails", 1003), ("toenails", 1004)):
        nails = set()
        for faces in islands(C, tile):
            points = np.array(sorted({i for f in faces for i in C["faces"][f]}))
            # (A nail's patch is small, and its points mostly poreless: 77% to 100% of them, as the character has it.)
            if len(faces) < 120 and (C["pores"][points] < 0.05).mean() > 0.6:
                nails.update(faces)
        _place, on_nail = place_map(C, tile, LINER_SIZE, only=nails, grow=2)
        kept = save_mask(f"realistic-paint-{name}", on_nail.astype(np.float64), on_nail, 0)
        log(f"  {name}: {len(nails)} faces, {kept.mean() * 100:.2f}% of the tile's picture")


def islands(C, tile):
    """The patches of a tile's picture the skin is laid out in: lists of faces, joined where they share a
    corner's place in the picture."""
    parent = {}

    def root(key):
        while parent.setdefault(key, key) != key:
            parent[key] = parent[parent[key]]
            key = parent[key]
        return key

    first = {}
    for f, face in enumerate(C["faces"]):
        if C["tiles"][f] != tile or SLOTS[C["slots"][f]] not in ("UDIM.Skin", "charmorph_censor"):
            continue
        corners = C["uv01"][C["starts"][f] : C["starts"][f] + C["totals"][f]]
        keys = [(i, round(float(u) * 20000), round(float(v) * 20000)) for i, (u, v) in zip(face, corners)]
        for key in keys[1:]:
            parent[root(key)] = root(keys[0])
        first[f] = keys[0]
    out = {}
    for f, key in first.items():
        out.setdefault(root(key), []).append(f)
    return list(out.values())


# ── Meshes, the rig and the files ───────────────────────────────────────────────────────────────────────


def new_mesh(name, verts, faces, uvs_per_vertex=None, loop_uvs=None, materials=(), material_index=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in verts], [], [tuple(int(i) for i in f) for f in faces])
    layer = mesh.uv_layers.new(name="UVMap")
    if uvs_per_vertex is not None:
        ids = np.empty(len(mesh.loops), dtype=np.int32)
        mesh.loops.foreach_get("vertex_index", ids)
        loop_uvs = np.asarray(uvs_per_vertex, dtype=np.float32)[ids]
    if loop_uvs is not None:
        layer.uv.foreach_set("vector", np.asarray(loop_uvs, dtype=np.float32).ravel())
    for material in materials:
        mesh.materials.append(material)
    if material_index is not None:
        mesh.polygons.foreach_set("material_index", np.asarray(material_index, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    mesh.update()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def plain_material(name, colour=(0.8, 0.8, 0.8, 1.0), roughness=0.5, alpha=1.0):
    # (One of a name: a second "hair" would be named "hair.001", and the maker knows a part by its material's name.)
    made = bpy.data.materials.get(name)
    if made:
        return made
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    shader = made.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = colour
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Alpha"].default_value = alpha
    if alpha < 1:
        made.blend_method = "BLEND"
    return made


def make_rig(joints, tails):
    armature = bpy.data.armatures.new("realistic-rig")
    rig = bpy.data.objects.new("realistic-rig", armature)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    children = {}
    for name, parent in BONES:
        children.setdefault(parent, []).append(name)
    for name, parent in BONES:
        bone = armature.edit_bones.new(name)
        bone.head = Vector(joints[name])
        bone.tail = Vector(tails[name]) if name in tails else Vector(joints[children[name][0]])
        if parent:
            bone.parent = armature.edit_bones[parent]
        # (As the maker's other bodies: arms and feet, lying flat, roll their Z up; the rest roll their Z forward.)
        direction = (bone.tail - bone.head).normalized()
        bone.align_roll(Vector((0, 0, 1)) if abs(direction.z) < 0.5 or name.startswith("eye_") else Vector((0, -1, 0)))
    bpy.ops.object.mode_set(mode="OBJECT")
    return rig


def skin_to(ob, rig, weights):
    """Binds `ob` to `rig`: `weights` is {bone: a weight per vertex} (already at most four a vertex), or a bone's name for all of it."""
    count = len(ob.data.vertices)
    if isinstance(weights, str):
        ob.vertex_groups.new(name=weights).add(list(range(count)), 1.0, "REPLACE")
    else:
        for bone, w in weights.items():
            ids = np.flatnonzero(w > 0)
            if not len(ids):
                continue
            group = ob.vertex_groups.new(name=bone)
            for i in ids:
                group.add([int(i)], float(w[i]), "REPLACE")
    ob.parent = rig
    modifier = ob.modifiers.new("Armature", "ARMATURE")
    modifier.object = rig


def export(path, objects, attributes=False, extras=False):
    """`objects` written as a GLB; with `attributes`, their meshes' own attributes too (a garment's fits, `_FIT_*`);
    with `extras`, their own properties as glTF extras (a part's roots and centreline)."""
    for ob in bpy.data.objects:
        ob.select_set(ob in objects)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
        export_skins=True, export_animations=False, export_morph=True, export_morph_normal=True,
        export_morph_tangent=False, export_tangents=False, export_materials="EXPORT", export_image_format="NONE",
        export_attributes=attributes, export_extras=extras,
    )
    log(f"wrote {os.path.basename(path)}: {os.path.getsize(path) / 1e6:.1f} MB")


def to_gltf(v):
    """A point or move from Blender's axes (x, -forward, up) to glTF's (x, up, forward)."""
    return [round(float(v[0]), 5), round(float(v[2]), 5), round(float(-v[1]), 5)]


# ── Clothes ─────────────────────────────────────────────────────────────────────────────────────────────
# Garments cut and fitted on the base shape by tailor.py (beside this file), and the character's own shirt and
# pants. The maker carries each over the skin under it as the sliders shape the body, and weights it as that
# skin is (src/realistic.js), so one garment fits every shape. Places are the base shape's (metres; x across,
# y back, z up).

# How far each layer of clothes lies off the skin (metres): underwear, then what's fitted over it, then over that,
# then outerwear over all of them.
LAYER_CLEAR = (0.0016, 0.0034, 0.006, 0.009)


class Figure:
    """The base shape's landmarks, measured: where a garment's edges are drawn from."""

    def __init__(self, body, joints, C):
        shape = body.shape
        trunk = body.trunk
        self.heights = np.arange(0.05, 1.62, 0.005)
        middle, half, deep = [], [], []
        for z in self.heights:
            near = trunk[np.abs(trunk[:, 2] - z) < 0.006]
            if len(near) < 3:
                middle.append(middle[-1] if middle else 0.0)
                half.append(half[-1] if half else 0.1)
                deep.append(deep[-1] if deep else 0.1)
                continue
            middle.append((near[:, 1].min() + near[:, 1].max()) / 2)
            half.append(np.abs(near[:, 0]).max())
            deep.append(near[:, 1].max() - near[:, 1].min())
        self.middle_y, self.half, self.deep = np.array(middle), np.array(half), np.array(deep)
        self.crotch = CROTCH
        self.knee = float(joints["calf_l"][2])
        self.ankle = float(joints["foot_l"][2])
        self.hip_joint = joints["thigh_l"]
        legs = shape[np.unique(body.tris[body.tri_part == "legs"].ravel())]
        legs = legs[legs[:, 0] > 0.005]
        self.leg_heights = np.arange(0.05, CROTCH, 0.01)
        centre = [legs[np.abs(legs[:, 2] - z) < 0.006].mean(axis=0) for z in self.leg_heights]
        self.leg_heights = np.append(self.leg_heights, 2.0)
        self.leg_x = np.append([c[0] for c in centre], self.hip_joint[0])
        self.leg_y = np.append([c[1] for c in centre], self.hip_joint[1])
        self.shoulder_joint = joints["upperarm_l"]
        # (The left arm's line as the base shape holds it, shoulder to elbow to wrist: a sleeve is cut across it.)
        self.arm_line = np.array([joints["upperarm_l"], joints["lowerarm_l"], joints["hand_l"]], dtype=np.float64)
        self.neck = float(joints["neck_01"][2])
        # (The bust's furthest point forward, as the painted bra finds it.)
        centres = np.array([shape[list(face)].mean(axis=0) for face in C["faces"]])
        chest = sorted({i for f, face in enumerate(C["faces"]) if C["slots"][f] == SLOTS.index("charmorph_censor") and centres[f, 2] > 1.1 for i in face})
        apex = shape[chest][np.argmin(shape[chest, 1])]
        self.bust = np.array([abs(apex[0]), apex[1], apex[2]])
        # (The waist: the trunk narrowest between the bust and the hips; the hips widest under it.)
        band = (self.heights > CROTCH + 0.05) & (self.heights < self.bust[2] - 0.05)
        self.waist = float(self.heights[band][np.argmin(self.half[band])])
        band = (self.heights > CROTCH + 0.04) & (self.heights < self.waist - 0.04)
        self.hips = float(self.heights[band][np.argmax(self.half[band])])
        # (The navel: on the front's middle line between the hips and the bust, the point sunk furthest in from
        # the line's own course two centimetres above and below it.)
        line = C["shape"][(np.abs(C["shape"][:, 0]) < 0.006) & (C["shape"][:, 1] < 0) & (C["shape"][:, 2] > 0.9) & (C["shape"][:, 2] < 1.2)]
        line = line[np.argsort(line[:, 2])]
        course = lambda z: np.interp(z, line[:, 2], line[:, 1])
        sunk = line[:, 1] - (course(line[:, 2] - 0.02) + course(line[:, 2] + 0.02)) / 2
        self.navel = float(line[np.argmax(sunk)][2])
        # (The armpit: the highest height at which the trunk's outline still holds no arm, found from the torso's
        # own skin beside the arms'.)
        arm_points = shape[np.unique(body.tris[body.tri_part == "arms"].ravel())]
        torso_points = shape[np.unique(body.tris[body.tri_part == "torso"].ravel())]
        both = set(map(tuple, np.round(arm_points, 6))) & set(map(tuple, np.round(torso_points, 6)))
        seam = np.array(sorted(both)) if both else arm_points
        self.armpit = float(seam[:, 2].min())
        self.arm_seam = seam
        top = torso_points[(np.abs(torso_points[:, 0]) > 0.09) & (np.abs(torso_points[:, 0]) < 0.12)]
        self.shoulder = float(top[:, 2].max())
        neck_points = torso_points[(np.abs(torso_points[:, 0]) < 0.015) & (torso_points[:, 1] < 0)]
        self.notch = float(neck_points[:, 2].max())  # (the front of the neck's foot: the torso's skin ends there)
        # (The ridge along the top of the shoulders, from the neck out: at each distance across, the torso's highest
        # point. A neckline and an armhole are drawn on the body unrolled over it: `unrolled`.)
        # (From the flat of the shoulder out: nearer the middle the torso's skin climbs the neck, and a strap drawn
        # to follow it there rose up the neck in a point. Inside it, the ridge is the flat's, carried in level.)
        upper = torso_points[torso_points[:, 2] > self.armpit]
        self.ridge_x = np.arange(0.09, 0.2, 0.005)
        ridge = []
        for x in self.ridge_x:
            near = upper[np.abs(np.abs(upper[:, 0]) - x) < 0.004]
            ridge.append(near[np.argmax(near[:, 2])] if len(near) else ridge[-1])
        self.ridge_y = np.array([p[1] for p in ridge])
        self.ridge_z = np.array([p[2] for p in ridge])
        log("clothes' landmarks: " + ", ".join(f"{k} {getattr(self, k):.3f}" for k in ("ankle", "knee", "crotch", "hips", "navel", "waist", "armpit", "shoulder", "notch", "neck")) +
            f", bust {self.bust[0]:.3f} across at {self.bust[2]:.3f} up, {self.bust[1]:.3f} forward; the arm's seam {self.arm_seam[:, 0].min():.3f} to {self.arm_seam[:, 0].max():.3f} across")

    def y_mid(self, z):
        """The trunk's middle, front to back, at each height: what's front of it is the garment's front."""
        return np.interp(z, self.heights, self.middle_y)

    def side_x(self, z):
        return np.interp(z, self.heights, self.half)

    def thigh(self, z):
        """A leg's middle across and front to back at each height (the left's; the right is its mirror): measured
        from the legs' skin under the crotch (they splay out, in the pose the body is made in), the hip joint's
        above it."""
        z = np.asarray(z, dtype=np.float64)
        return np.interp(z, self.leg_heights, self.leg_x), np.interp(z, self.leg_heights, self.leg_y)


def _front(F, y, z, soft=0.03):
    """0 at the back, 1 at the front, easing across the sides."""
    return 1 - smoothstep(-soft, soft, y - F.y_mid(z))


def _unrolled(F, P):
    """The body round the shoulders unrolled, as a garment's pattern lies over it: for each point, its distance
    across from the middle, and how far it is from the ridge along the top of the shoulders (F.ridge_*), in front
    under 0 and behind over 0. A neckline or an armhole drawn as a smooth curve in these runs on smoothly over the
    top of the shoulder, which a curve drawn on the body seen from in front can't: there it faces up."""
    ax = np.abs(P[:, 0])
    ry = np.interp(ax, F.ridge_x, F.ridge_y)
    rz = np.interp(ax, F.ridge_x, F.ridge_z)
    away = np.hypot(rz - P[:, 2], P[:, 1] - ry)
    return ax, np.where(P[:, 1] < ry, -away, away)


def _neckline(F, P, front_low, back_low, width, square=3.0):
    """How far out from a scoop neckline (metres): a rounded U on the unrolled body (a superellipse, `square` its
    power: 2 an ellipse's V, higher a squarer U), its middle `front_low` down from the shoulders' ridge in front and
    `back_low` behind, meeting the ridge `width` out from the middle, where it runs straight over the shoulder."""
    ax, v = _unrolled(F, P)
    low = np.where(v < 0, front_low, back_low)
    return (((ax / width) ** square + (np.abs(v) / low) ** square) ** (1 / square) - 1) * width


def _armhole(F, P, strap_out, drop=0.025):
    """How far in from an armhole: an ellipse on the unrolled body, leaving the shoulders' ridge `strap_out` from the
    middle and curving smoothly down round the arm to the side, `drop` under the armpit, in front and behind."""
    ax, v = _unrolled(F, P)
    wide = F.side_x(F.armpit - drop) + 0.012 - strap_out
    deep = F.shoulder - F.armpit + drop
    return (np.hypot((ax - strap_out - wide) / wide, v / deep) - 1) * wide


def bra_fit(F, P):
    """A bra at its fullest, which the maker cuts to the cups, band and straps chosen (the spec's `bra` family): the
    chest from a longline band's lower edge (the spec's `built` `low`) up over the shoulders (`top`), no hems."""
    built = SPEC["families"]["bra"]["built"]
    z = P[:, 2]
    return np.minimum(_height(F, built["top"]) - z, z - _height(F, built["low"]))


def panties_fit(F, P):
    """Panties at their fullest, which the maker cuts to the waist and cut chosen (the spec's `panties` family): from
    over the navel down to a ring round each thigh a hand's width under the crotch (the spec's `built`), no hems."""
    built = SPEC["families"]["panties"]["built"]
    z = P[:, 2]
    return np.minimum(_height(F, built["top"]) - z, z - (F.crotch - built["legs"]["down"]))


def _leg_angle(F, x, y, z):
    """Round a thigh from its outer side: 0 at the outside, ±π inside between the legs (front negative)."""
    cx, cy = F.thigh(z)
    return np.arctan2(y - cy, np.abs(x) - cx)


# The garments' spec, which the maker reads too (src/realistic-garments.json; docs/GARMENTS.md).
with open(os.path.join(HERE, "..", "..", "src", "realistic-garments.json"), encoding="utf-8") as _spec:
    SPEC = json.load(_spec)


def _landmark(F, name):
    """A landmark's height on the base shape (the spec's names; the maker has the same, realistic-landmarks.json)."""
    return {"floor": F.sole, "ankle": F.ankle, "knee": F.knee, "crotch": F.crotch, "hips": F.hips, "navel": F.navel,
            "waist": F.waist, "bust": float(F.bust[2]), "armpit": F.armpit, "shoulder": F.shoulder}[name]


def _height(F, h):
    """A spec height: {"at": landmark, "by": metres} or {"between": [a, b], "share": s} (src/realistic-cut.js heightOf)."""
    if "between" in h:
        a, b = (_landmark(F, name) for name in h["between"])
        return a + (b - a) * h["share"]
    return _landmark(F, h["at"]) + h.get("by", 0.0)


def _edge_with(edge, patch):
    """An edge's parameters with a value's patch merged in: a patch naming a height ("at" or "between") replaces the
    edge's whole height (src/realistic-cut.js edgeWith)."""
    out = dict(edge)
    if "at" in patch or "between" in patch:
        for key in ("at", "by", "between", "share"):
            out.pop(key, None)
    out.update(patch)
    return out


def _level(F, edge, P):
    """A `level` edge's height at each of `P`: level, `dip` lower at the middle in front and `backDip` behind,
    easing out over `dipWide` across, and `hipRise` higher over each hip (src/realistic-cut.js EDGES.level)."""
    front = _front(F, P[..., 1], P[..., 2])
    middle = np.exp(-((P[..., 0] / edge.get("dipWide", 0.09)) ** 2))
    dip = (edge.get("dip", 0.0) * front + edge.get("backDip", 0.0) * (1 - front)) * middle
    rise = edge.get("hipRise", 0.0) * smoothstep(HIP_RISE_FROM[0], HIP_RISE_FROM[1], np.abs(P[..., 0]))
    return _height(F, edge) + rise - dip


HIP_RISE_FROM = (0.03, 0.15)  # metres across over which a waistband's `hipRise` comes in (src/realistic-cut.js)


def pants(F, P):
    """Pants at their fullest, which the maker cuts to the rise and length chosen: from just over the waist to just
    under the ankles (the spec's `built`), no hems (the maker finishes the edges it cuts)."""
    built = SPEC["families"]["pants"]["built"]
    z = P[:, 2]
    return np.minimum(_height(F, built["top"]) - z, z - _height(F, built["leg"]))


# Overalls' bib and straps (the `bib` edge's, src/realistic-cut.js EDGES.bib): a strap reaches BIB_STRAP_INTO down into
# the bib or the back it's sewn to; a side opening comes to its point over BIB_SLIT_POINT and runs on BIB_SLIT_OVER
# past the waist's top.
BIB_STRAP_INTO = 0.01
BIB_SLIT_POINT = 0.04
BIB_SLIT_OVER = 0.03


def _bib(F, edge, P, cross=None):
    """How far inside overalls' bib, straps and waist each point is (metres; src/realistic-cut.js EDGES.bib, measured
    the same way): the waist's top at `waistFront` in front and `waistBack` behind; a bib in front up to `bib`,
    `bibTop` either side of the middle at its top and `bibFoot` at the waist; two straps `strap` wide from the bib's
    top corners up over the shoulders, `strapOver` out from the middle, and down the back to its waist `strapBack` out
    from the middle, on their own side or crossed to the other (`cross`); and an opening down each side from the
    waist's top to `slit`, `slitWide` either side of the side seam."""
    cross = edge.get("cross", True) if cross is None else cross
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    f = _front(F, y, z)
    dy = y - F.y_mid(z)
    top, front, back = (_height(F, edge[key]) for key in ("bib", "waistFront", "waistBack"))
    wide = edge["bibTop"] + (edge["bibFoot"] - edge["bibTop"]) * np.clip((top - z) / (top - front), 0, 1)
    inside = np.maximum(back + (front - back) * f - z, np.minimum.reduce([top - z, wide - np.abs(x), -dy]))
    half = edge["strap"] / 2
    corner, over = edge["bibTop"] - half, edge["strapOver"]
    end = -edge["strapBack"] if cross else edge["strapBack"]
    x_front = corner + (over - corner) * np.clip((z - top) / (F.shoulder - top), 0, 1)
    x_back = over + (end - over) * np.clip((F.shoulder - z) / (F.shoulder - back), 0, 1)
    at = x_back + (x_front - x_back) * f
    low = back + (top - back) * f - BIB_STRAP_INTO
    for side in (1, -1):
        inside = np.maximum(inside, np.minimum(half - np.abs(x - side * at), z - low))
    slit = _height(F, edge["slit"])
    gap = edge.get("slitWide", 0.0) * smoothstep(slit, slit + BIB_SLIT_POINT, z)
    return np.minimum(inside, np.maximum.reduce([np.abs(dy) - gap, slit - z, z - front - BIB_SLIT_OVER]))


def overalls(F, P):
    """Overalls at their fullest, which the maker cuts to the length and straps chosen (the spec's `overalls` family):
    pants to just under the ankles (the spec's `built` `leg`), with the bib, both ways of the straps behind, and the
    waist, `margin` past their lines (the maker cuts them there, and the side openings)."""
    family = SPEC["families"]["overalls"]
    built = family["built"]
    edge = family["edges"]["top"]
    top = np.maximum(_bib(F, edge, P, cross=True), _bib(F, edge, P, cross=False)) + built["top"]["margin"]
    return np.minimum(top, P[:, 2] - _height(F, built["leg"]))


def socks(F, P):
    """Socks at their fullest, which the maker cuts to the length chosen: each foot and leg up to over the knee (the
    spec's `built`), no cuff (the maker finishes the edge it cuts)."""
    return _height(F, SPEC["families"]["socks"]["built"]["top"]) - P[:, 2]


TOE_BOX = 0.09  # metres back from the toes' tip a sock's toe box starts…
TOE_BOX_RINGS = 9  # …and how many rings of points it's made of, from there to over the tip


TOE_STEP = 0.006  # metres along the foot between a toe box's rings
TOE_HOLE = 12  # points round at most a hole the cut leaves beside a toe box's opening is (closed)


def _ray_out(hull, middle, way):
    """How far from `middle` the ray along `way` leaves the convex polygon `hull` (2D)."""
    best = 0.0
    for a, b in zip(hull, np.roll(hull, -1, axis=0)):
        edge, rel = b - a, a - middle
        den = way[0] * edge[1] - way[1] * edge[0]
        if abs(den) < 1e-12:
            continue
        t = (rel[0] * edge[1] - rel[1] * edge[0]) / den
        u = (rel[0] * way[1] - rel[1] * way[0]) / den
        if t > 0 and -1e-9 <= u <= 1 + 1e-9:
            best = max(best, t)
    return best


def _shares_round(loop):
    """How far round a closed loop of 2D points each is from its first, as a share of the way round."""
    steps = np.linalg.norm(np.diff(np.vstack([loop, loop[:1]]), axis=0), axis=1)
    return list(np.concatenate([[0.0], np.cumsum(steps[:-1])]) / steps.sum())


def _round_outline(hull, middle, shares):
    """Points on the convex polygon `hull` (2D, in the order to go round), each `shares` of the way round it from
    where it's crossed straight up from `middle`."""
    top = middle + np.array([0.0, _ray_out(hull, middle, np.array([0.0, 1.0]))])

    def gap(a, b):
        t = np.clip((top - a) @ (b - a) / max((b - a) @ (b - a), 1e-12), 0, 1)
        return np.linalg.norm(top - (a + (b - a) * t))

    k = int(np.argmin([gap(a, b) for a, b in zip(hull, np.roll(hull, -1, axis=0))]))
    path = np.vstack([top, np.roll(hull, -(k + 1), axis=0), top])
    lengths = np.linalg.norm(np.diff(path, axis=0), axis=1)
    reach = np.concatenate([[0.0], np.cumsum(lengths)])
    out = []
    for share in shares:
        want = share * reach[-1]
        i = min(int(np.searchsorted(reach, want, side="right")) - 1, len(lengths) - 1)
        out.append(path[i] + (path[i + 1] - path[i]) * (want - reach[i]) / max(lengths[i], 1e-12))
    return out


def _zipped(outer, outer_at, inner, inner_at):
    """Triangles joining two closed rings of points (their ids, each with its share of the way round, from 0, rising),
    wound as the cloth's are on `outer`'s side: each step on along whichever ring's next point comes first."""
    out, i, j = [], 0, 0
    a_at = list(outer_at) + [outer_at[0] + 1]
    b_at = list(inner_at) + [inner_at[0] + 1]
    while i < len(outer) or j < len(inner):
        a, a_next = outer[i % len(outer)], outer[(i + 1) % len(outer)]
        b, b_next = inner[j % len(inner)], inner[(j + 1) % len(inner)]
        if j >= len(inner) or (i < len(outer) and a_at[i + 1] <= b_at[j + 1]):
            out.append((a_next, a, b))
            i += 1
        else:
            out.append((a, b, b_next))
            j += 1
    return out


def toe_box(cloth, F, room=0.0):
    """Socks (`cloth`, as cut from the skin) with the cloth over each foot's toes, which the cut wraps round each toe
    as a glove's fingers, made a toe box: cut away TOE_BOX back from the toes' tip, and the opening closed with a cap
    of rings, each smaller and further forward, to a point over the tip. Fitting it (tailor.taut) lays it over the
    toes, spanning between them, `room` past their tip (a shoe's); its points are the cloth's `cap`, kept where they're made (`cap_at`, on the toes'
    outline, and `cap_out`, outwards there) as it's fitted (toe_box_kept)."""
    cap_at, cap_out = {}, {}
    for side in (1.0, -1.0):
        tip, heel = F.feet[side]
        ahead = (tip - heel)[:2] / np.linalg.norm((tip - heel)[:2])
        backs = lambda at: (tip[0] - at[:, 0]) * ahead[0] + (tip[1] - at[:, 1]) * ahead[1]
        feet = lambda at: (np.sign(at[:, 0]) == side) & (at[:, 2] < F.ankle)
        # (Cut along a clean line across the foot, not by whole triangles: a ragged opening's zigzags ran on round the
        # cap as folds.)
        cloth, under = tailor.split_at(cloth, np.where(feet(cloth.points), backs(cloth.points), 1.0), TOE_BOX)
        points, tris = list(cloth.points), cloth.tris[~under]
        at = np.array(points)
        back, foot = backs(at), feet(at)
        # (The opening left: the edges of only one triangle near the cut, followed round in the triangles' order, edge
        # by edge, as a point can be on it twice where it pinches.)
        near = foot & (back < TOE_BOX + 0.02)
        edges = {(int(a), int(b)) for t in tris for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}
        leaving = {}
        for a, b in edges:
            if (b, a) not in edges and near[a] and near[b]:
                leaving.setdefault(a, []).append(b)
        loops = []
        while leaving:
            start = next(iter(leaving))
            loop = [start]
            while leaving.get(loop[-1]):
                step = leaving[loop[-1]].pop()
                if not leaving[loop[-1]]:
                    del leaving[loop[-1]]
                if step == start:
                    break
                loop.append(step)
            loops.append(loop)
        loop = max(loops, key=len)
        # (Any other, a few points round, is a hole the cut left beside it: closed with a point in its middle.)
        more = []
        for hole in loops:
            if hole is not loop and len(hole) <= TOE_HOLE:
                points.append(at[hole].mean(axis=0))
                more += [(hole[(i + 1) % len(hole)], hole[i], len(points) - 1) for i in range(len(hole))]
        # (Each ring on the toes' outline (its hull) a slice further forward, as many points round as its outline is long
        # beside the opening's. Each point is as far round its ring, from the top, as the opening's point it's joined to
        # is round the opening: so the rings neither bunch nor cross. Matched by their angle round the middle, a wide,
        # flat outline's corners were joined to the wrong points and folded over.)
        across_way = np.array([-ahead[1], ahead[0]])
        flat = lambda P: np.column_stack([P[:, :2] @ across_way, P[:, 2]])
        skin = F.skin[feet(F.skin)]
        skin_back = backs(skin)
        rim_flat = flat(at[loop])
        centre = rim_flat.mean(axis=0)
        angles = np.arctan2(rim_flat[:, 1] - centre[1], rim_flat[:, 0] - centre[0])
        turning = 1.0 if np.unwrap(angles)[-1] > np.unwrap(angles)[0] else -1.0
        top = int(np.argmin(np.abs((angles - np.pi / 2 + np.pi) % (2 * np.pi) - np.pi)))
        loop = loop[top:] + loop[:top]
        params = _shares_round(flat(at[loop]))
        rim_long = np.linalg.norm(np.diff(np.vstack([rim_flat, rim_flat[:1]]), axis=0), axis=1).sum()
        last = loop
        for b in np.arange(TOE_BOX - TOE_STEP, TOE_STEP * 0.9, -TOE_STEP):
            slab = flat(skin[np.abs(skin_back - b) < TOE_STEP * 0.4])
            hull = tailor.convex_hull(slab) if len(slab) >= 6 else np.zeros((0, 2))
            if len(hull) < 3:
                break
            hull = hull if turning > 0 else hull[::-1]
            middle = hull.mean(axis=0)
            long = np.linalg.norm(np.diff(np.vstack([hull, hull[:1]]), axis=0), axis=1).sum()
            count = max(8, int(round(len(loop) * long / rim_long)))
            ring_params = [j / count for j in range(count)]
            ring = list(range(len(points), len(points) + count))
            ahead_of = b - room * (1 - b / TOE_BOX)
            for lateral, height in _round_outline(hull, middle, ring_params):
                cap_at[len(points)] = np.array([*(ahead * (tip[:2] @ ahead - ahead_of) + across_way * lateral), height])
                way = np.array([lateral, height]) - middle
                way /= max(np.linalg.norm(way), 1e-9)
                cap_out[len(points)] = np.array([*(across_way * way[0]), way[1]])
                points.append(cap_at[len(points)])
            more += _zipped(last, params, ring, ring_params)
            last, params = ring, ring_params
        # (And the tip: a point over the last ring's middle, at the toes' tip.)
        end = np.array(points)[last].mean(axis=0)
        end[:2] += ahead * (backs(end[None])[0] + 0.002 + room)
        cap_at[len(points)], cap_out[len(points)] = end, np.array([ahead[0], ahead[1], 0.0])
        points.append(end)
        more += [(last[(i + 1) % len(last)], last[i], len(points) - 1) for i in range(len(last))]
        tris = np.vstack([tris, np.array(more, dtype=np.int64)])
        used = np.unique(tris)
        index = np.full(len(points), -1, dtype=np.int64)
        index[used] = np.arange(len(used))
        cloth = tailor.Cloth(np.array(points)[used], index[tris])
        cap_at = {int(index[i]): at_ for i, at_ in cap_at.items()}
        cap_out = {int(index[i]): out for i, out in cap_out.items()}
    cloth.cap = np.zeros(len(cloth.points), dtype=bool)
    cloth.cap[list(cap_at)] = True
    cloth.cap_ids = np.array(list(cap_at), dtype=np.int64)
    cloth.cap_at, cloth.cap_out = np.array(list(cap_at.values())), np.array([cap_out[i] for i in cap_at])
    return cloth


TOE_BOX_EVEN = 4  # times a toe box's points are evened over their neighbours once they're put back (toe_box_kept)


def toe_box_kept(fitted, made, clear):
    """Socks (`fitted`, as tailor.taut left them) with their toe boxes' points (`made`, toe_box's) put back where they
    were made, `clear` out from the toes' outline, then evened a little over their neighbours, so the toe box runs on
    smooth from the rest. Fitted onto the skin, they went in between the toes."""
    ids = made.cap_ids
    fitted.points[ids] = made.cap_at + made.cap_out * clear
    near, _along = fitted.neighbours()
    for _ in range(TOE_BOX_EVEN):
        middle = np.array([fitted.points[list(near[i])].mean(axis=0) for i in ids])
        fitted.points[ids] = fitted.points[ids] * 0.5 + middle * 0.5
    return fitted


SHOE_CLEAR = 0.003  # metres a shoe's upper stands off the foot
SHOE_TOE_ROOM = 0.012  # metres past the toes' tip a shoe's toe box reaches
# A shoe's sole and last (soled; the shoes family's `bases` give each sole's own numbers, the spec's).
SOLE_FLAT = -0.65  # a shoe's cloth facing further down than this (its normal's up) is its sole's underside…
SOLE_FLOORED = 0.006  # …where it's within this of the floor…
SOLE_UNDER = 0.025  # …or within this and SOLE_INSET in from the sole's line, under the arch
SOLE_INSET = 0.012
SOLE_WALL = 0.004  # metres of the cloth, up from the underside, that are the sole's side…
SOLE_LEDGE = 0.0015  # …then its top, where the upper is sewn on (a seam), rising this much inward (metres of cloth and of height)
SOLE_STRAIGHT = 0.02  # metres up the upper over which it eases from straight down onto the sole to as it's fitted
SOLE_LINE = 0.03  # metres over the floor within which the cloth's outline, seen from above (its convex hull), is the sole's line
SOLE_SPRING_FROM = 0.065  # metres back from the toes' tip (the ball of the foot) the toe spring starts, rising to the tip
TOE_SHAPED = 0.06  # metres back from the toes' tip the toe's shape (`toeLonger`, `toeNarrow`, `toeLower`) starts
SOLE_OFF_ROW = 0.0003  # metres of the cloth a point nearer a row (_split_rows) than this is moved off it to, first
SOLE_EVEN = 60  # times a sole's underside is evened out, seen from above (soled)
SOLE_TOE_FROM = 0.04  # metres back from the toes' tip the foot's line ends, for the sole's line round the toe


def _welded_ids(points):
    """For each point, the number of the first point at its place (a seam's two sides are one)."""
    first, same = {}, np.arange(len(points))
    for i, p in enumerate(np.round(np.asarray(points), 6)):
        same[i] = first.setdefault(tuple(p), i)
    return same


def _point_normals(cloth):
    """Each point's normal: its triangles' (each as big as it is) added up, a seam's two sides as one."""
    P, T = cloth.points, cloth.tris
    same = _welded_ids(P)
    normal = np.zeros_like(P)
    faces = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3):
        np.add.at(normal, same[T[:, k]], faces)
    normal = normal[same]
    return normal / np.maximum(np.linalg.norm(normal, axis=1), 1e-12)[:, None]


def _up_from_sole(cloth, under, reach=0.08):
    """How far each point of the cloth is from its sole's underside (`under`, a flag a point), along the cloth (a seam's
    two sides one), evened a little so lines of equal distance run smooth; -0.001 on the underside itself."""
    import heapq

    same = _welded_ids(cloth.points)
    near = {}
    for t in same[cloth.tris]:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            near.setdefault(int(a), set()).add(int(b))
            near.setdefault(int(b), set()).add(int(a))
    sole = np.zeros(len(same), dtype=bool)
    sole[same[under]] = True
    far = np.full(len(same), np.inf)
    heap = [(0.0, int(i)) for i in np.flatnonzero(sole) if int(i) in near]
    for _, i in heap:
        far[i] = 0.0
    while heap:
        d, i = heapq.heappop(heap)
        if d > far[i] or d > reach:
            continue
        for j in near[i]:
            nd = d + float(np.linalg.norm(cloth.points[i] - cloth.points[j]))
            if nd < far[j]:
                far[j] = nd
                heapq.heappush(heap, (nd, j))
    far = np.minimum(far, reach)
    keys = [i for i in near if not sole[i]]
    rings = [list(near[i]) for i in keys]
    for _ in range(4):
        far[keys] = far[keys] * 0.5 + np.array([far[ring].mean() for ring in rings]) * 0.5
    far[sole] = -0.001
    return far[same]


def _split_rows(cloth, field, levels):
    """The cloth split along where `field` (a number a point) is each of `levels` (tailor.split_at), the points on each
    line kept as cut (`on_seam`, which blender_object neither merges nor lightens away), and the field for every point
    after. (A point nearly on a line is moved off it first, to SOLE_OFF_ROW: cut so near it, the cloth kept a sliver of a
    triangle there that the unwrap failed on, and its fabric drew in a smear.)"""
    for level in levels:
        field = _off_row(field, level)
        before = len(cloth.points)
        flags = getattr(cloth, "on_seam", None)
        flags = np.zeros(before, dtype=bool) if flags is None or len(flags) != before else flags
        cloth, _under = tailor.split_at(cloth, field, level)
        field = np.concatenate([field, np.full(len(cloth.points) - before, level)])
        cloth.on_seam = np.concatenate([flags, np.ones(len(cloth.points) - before, dtype=bool)])
    return cloth, field


def _off_row(field, level):
    """`field` with each value nearer `level` than SOLE_OFF_ROW moved to SOLE_OFF_ROW from it, the side it was on."""
    near = np.abs(field - level) < SOLE_OFF_ROW
    return np.where(near, level + np.where(field >= level, SOLE_OFF_ROW, -SOLE_OFF_ROW), field)


def _toe_shaped(P, F, shaped):
    """The shoes' points `P` (changed in place) with each toe shaped as the base says: `toeLonger` metres further past
    the toes, narrowed to its middle by up to `toeNarrow` of its width, and its top brought down by up to `toeLower` of
    its height over the sole; all of it most at the tip, easing out TOE_SHAPED back from the toes' tip."""
    longer, narrow, lower = (shaped.get(key, 0.0) for key in ("toeLonger", "toeNarrow", "toeLower"))
    for side in (1.0, -1.0):
        tip, heel = (np.asarray(point)[:2] for point in F.feet[side])
        ahead = (tip - heel) / np.linalg.norm(tip - heel)
        across = np.array([-ahead[1], ahead[0]]) * (1 if -ahead[1] * side > 0 else -1)
        on = np.flatnonzero((np.sign(P[:, 0]) == side) & (P[:, 2] < F.ankle))
        u = (tip - P[on, :2]) @ ahead
        v = (P[on, :2] - tip) @ across
        front = u.min()
        near_tip = u < 0.02
        middle = 0.5 * (v[near_tip].min() + v[near_tip].max()) if near_tip.any() else 0.0
        r = np.clip((TOE_SHAPED - u) / (TOE_SHAPED - front), 0, 1) ** 2
        v = middle + (v - middle) * (1 - narrow * r)
        u = u - longer * r
        P[on, :2] = tip - np.outer(u, ahead) + np.outer(v, across)
        h = P[on, 2] - F.sole
        P[on, 2] -= np.maximum(0, h - SOLE_LINE / 2) * lower * r


def _from_foot_line(P, F, side, hull):
    """For points `P` of the foot on `side`, seen from above: the nearest point of the foot's line (heel to toe, ending
    SOLE_TOE_FROM short of the toes' tip), how far out from it each is and which way, and how far out the sole's line
    (`hull`) is that way. (Round the toe, from its tip itself: so near the cloth, its outline folded over itself.)"""
    tip, heel = (np.asarray(point)[:2] for point in F.feet[side])
    line = tip - heel
    t = np.clip(((P[:, :2] - heel) @ line) / (line @ line), 0, 1 - SOLE_TOE_FROM / np.linalg.norm(line))
    foot = heel + t[:, None] * line
    away = P[:, :2] - foot
    far = np.linalg.norm(away, axis=1)
    way = away / np.maximum(far, 1e-9)[:, None]
    return foot, far, way, np.array([_ray_out(hull, b, w) for b, w in zip(foot, way)])


def soled(cloth, F, shaped):
    """Shoes (`cloth`, fitted and seamed) on a sole and shaped as a shoe's last, for a base of the family (`shaped`, the
    spec's: its `sole` thickness, metres; `wall`, how high over the floor its side comes; `out`, how far it stands out
    past the upper; `flare`, how much further out at its foot; `spring`, how far its underside rises at the toe; and the
    toe's shape, _toe_shaped). A copy.

    The cloth facing down near the floor is the sole's underside: brought down flat to the sole's thickness under the
    floor, rising at the toe (the toe spring), and evened out seen from above (SOLE_EVEN). The SOLE_WALL of the cloth up from it is the sole's side, standing straight
    up on the sole's line (the outline of the cloth near the floor, seen from above, out by `out` and `flare`) to `wall`
    over the floor; then its top, a narrow ledge in to the upper, where the upper is sewn on (a seam). The upper eases
    from straight down onto the sole to as it was fitted over SOLE_STRAIGHT. Each of those lines is a row of the cloth's
    own points, so its corners stay sharp."""
    out = copy.copy(cloth)
    out.points = cloth.points.copy()
    _toe_shaped(out.points, F, shaped)
    # (Each foot's sole's line, and how far in from it each point is, seen from above.)
    P = out.points
    hulls = {side: tailor.convex_hull(P[(np.sign(P[:, 0]) == side) & (P[:, 2] - F.sole < SOLE_LINE), :2]) for side in (1.0, -1.0)}
    inset = np.full(len(P), np.inf)
    for side in (1.0, -1.0):
        on = np.flatnonzero(np.sign(P[:, 0]) == side)
        _foot, far, _way, edge = _from_foot_line(P[on], F, side, hulls[side])
        inset[on] = edge - far
    # (Facing down: within SOLE_FLOORED of the floor, or further in than SOLE_INSET, under the arch. Not where the foot's
    # outer edge bulges over the floor: taken down to it, the sole's side dipped there in a V.)
    up = P[:, 2] - F.sole
    under = (_point_normals(out)[:, 2] < SOLE_FLAT) & ((up < SOLE_FLOORED) | ((up < SOLE_UNDER) & (inset > SOLE_INSET)))
    q = _up_from_sole(out, under)
    out, q = _split_rows(out, q, (0.0, SOLE_WALL))
    flags = out.on_seam
    q = _off_row(q, SOLE_WALL + SOLE_LEDGE)
    before = len(out.points)
    out = tailor.seamed(out, [(lambda P, q=q: q - (SOLE_WALL + SOLE_LEDGE), None)])
    q = np.concatenate([q, np.full(len(out.points) - before, SOLE_WALL + SOLE_LEDGE)])
    out.on_seam[: len(flags)] |= flags
    P = out.points
    thick, wall, ledge, flare, spring = (shaped.get(key, 0.0) for key in ("sole", "wall", "out", "flare", "spring"))
    top = F.sole + wall

    def bottom_of(side, at):
        """How high the underside is under the points `at` of the foot on `side`: rising at the toe (`spring`)."""
        tip, heel = (np.asarray(point)[:2] for point in F.feet[side])
        ahead = (tip - heel) / np.linalg.norm(tip - heel)
        front = ((tip - hulls[side]) @ ahead).min()
        u = (tip - at[:, :2]) @ ahead
        return F.sole - thick + spring * np.clip((SOLE_SPRING_FROM - u) / (SOLE_SPRING_FROM - front), 0, 1) ** 2

    for side in (1.0, -1.0):
        mine = np.sign(P[:, 0]) == side
        on = np.flatnonzero(mine & (q < SOLE_WALL + SOLE_LEDGE + SOLE_STRAIGHT))
        foot, far, way, edge = _from_foot_line(P[on], F, side, hulls[side])
        bottom = bottom_of(side, P[on])
        z, s = P[on, 2], q[on]
        sole_side = (s >= 0) & (s < SOLE_WALL)
        on_top = (s >= SOLE_WALL) & (s < SOLE_WALL + SOLE_LEDGE)
        upper = s >= SOLE_WALL + SOLE_LEDGE
        k = s / SOLE_WALL
        new_far = np.where(sole_side, edge + ledge + flare * (1 - k), far)
        new_z = np.where(s < 0, bottom, np.where(sole_side, bottom + (top - bottom) * k, z))
        k = (s - SOLE_WALL) / SOLE_LEDGE
        new_far = np.where(on_top, edge + ledge * (1 - k), new_far)
        new_z = np.where(on_top, top + SOLE_LEDGE * k, new_z)
        k = smoothstep(0.0, SOLE_STRAIGHT, s - SOLE_WALL - SOLE_LEDGE)
        straight = top + SOLE_LEDGE + (s - SOLE_WALL - SOLE_LEDGE)
        new_far = np.where(upper, edge + (far - edge) * k, new_far)
        new_z = np.where(upper, straight + (z - straight) * k, new_z)
        moved = (s >= 0) & (far > 1e-6)
        P[on[moved], :2] = foot[moved] + way[moved] * new_far[moved][:, None]
        P[on, 2] = new_z
    # (The underside evened out, seen from above, inside the bottom of the sole's side (held where it is): left where the
    # cloth lay, it folded over itself where the toe box curves under, and its fabric smeared there.)
    same = _welded_ids(P)
    pairs = same[out.tris[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)]
    a, b = np.unique(np.sort(pairs, axis=1), axis=0).T
    free = np.flatnonzero((q < 0) & (same == np.arange(len(P))))
    count = np.bincount(a, minlength=len(P)) + np.bincount(b, minlength=len(P))
    for _ in range(SOLE_EVEN):
        total = np.zeros((len(P), 2))
        np.add.at(total, a, P[b, :2])
        np.add.at(total, b, P[a, :2])
        P[free, :2] = total[free] / count[free, None]
    P[:, :2] = P[same, :2]
    for side in (1.0, -1.0):
        below = np.flatnonzero((q < 0) & (np.sign(P[:, 0]) == side))
        P[below, 2] = bottom_of(side, P[below])
    return out


# A leg shape (the pants family's `bases`, the spec's): under the crotch each leg's cloth is pushed out round the
# leg's middle (F.thigh) to a round tube at least the base's radius: `hem` at the ankle, `knee` at the knee and
# `thigh` LEG_THIGH under the crotch (the knee's if not given), straight between; easing in from LEG_EASE[0] under
# the crotch to all of it at LEG_EASE[1], and kept LEG_APART either side of the middle, where the legs meet.
LEG_THIGH = 0.06
LEG_EASE = (0.02, 0.1)
LEG_APART = 0.004
LEG_EVEN = 4  # centimetres either side each height's leg middle is evened out over, as many times (leg_shaped)


def leg_shaped(cloth, F, shaped):
    """Pants (`cloth`, as made, skin-tight) with their legs in a base's shape (`shaped`: the spec's, its radii in
    metres; none for skin-tight): a copy, its triangles and seams as they were."""
    out = copy.copy(cloth)
    out.points = cloth.points.copy()
    if not shaped.get("knee"):
        return out
    P = out.points
    z = P[:, 2]
    side = np.where(P[:, 0] < 0, -1.0, 1.0)
    # (Each leg's middle evened out up its length: measured from the skin a centimetre at a time, it wobbled, and a
    # round tube about it rippled in rings.)
    heights = F.leg_heights[:-1]
    middles = [F.leg_x[:-1].copy(), F.leg_y[:-1].copy()]
    for values in middles:
        for _ in range(LEG_EVEN):
            padded = np.pad(values, LEG_EVEN, mode="edge")
            values[:] = np.convolve(padded, np.ones(2 * LEG_EVEN + 1) / (2 * LEG_EVEN + 1), mode="valid")
    cx = np.interp(z, heights, middles[0]) * side
    cy = np.interp(z, heights, middles[1])
    dx, dy = P[:, 0] - cx, P[:, 1] - cy
    d = np.maximum(np.hypot(dx, dy), 1e-6)
    heights = [F.ankle, F.knee, F.crotch - LEG_THIGH]
    target = np.interp(z, heights, [shaped["hem"], shaped["knee"], shaped.get("thigh", shaped["knee"])])
    weight = 1 - smoothstep(F.crotch - LEG_EASE[1], F.crotch - LEG_EASE[0], z)
    reach = d + weight * np.maximum(0.0, target - d)
    P[:, 0] = cx + dx / d * reach
    P[:, 1] = cy + dy / d * reach
    legs = z < F.crotch
    P[legs, 0] = side[legs] * np.maximum(np.abs(P[legs, 0]), LEG_APART)
    return out


ARM_GAP = 0.012  # metres out past the trunk's side at a height where the arm begins (a sleeve's cloth from the body's)
SEAMS_MEET = 0.02  # metres each seam of a top runs on past the armhole's, so they cross (_seams)
ARM_NEAR = 0.15  # metres from the arm's line within which cloth is the arm's (_on_arm)


def _arm_from(F, z):
    """How far out the arm begins at each height (src/realistic-cut.js armFrom): under the armpit, the trunk's side;
    above it, straight up from there and over the shoulder, as a sleeve is set in (the trunk's own outline narrows
    to the neck over the shoulders, and would count their tops as arm)."""
    return F.side_x(np.minimum(z, F.armpit))


def _on_arm(F, P, gap=ARM_GAP):
    """Whether each point is on an arm (src/realistic-cut.js onArm): `gap` further out than where it begins
    (_arm_from), and within ARM_NEAR of the arm's line (a flared skirt is as far out as the arm hanging beside it,
    but a long way from its line)."""
    P = np.asarray(P, dtype=np.float64).reshape(-1, 3)
    out = np.abs(P[:, 0]) > _arm_from(F, P[:, 2]) + gap
    if out.any():
        _s, near = _along_arm(F, P[out])
        near[:, 0] = np.abs(near[:, 0])
        far = np.linalg.norm(np.column_stack([np.abs(P[out, 0]), P[out, 1], P[out, 2]]) - near, axis=1)
        out[np.flatnonzero(out)[far >= ARM_NEAR]] = False
    return out


def _along_arm(F, P):
    """How far along the arm each point lies (metres from the shoulder joint, down its line through the elbow to the
    wrist; the left's line, mirrored for the right), and the line's nearest point to it (src/realistic-cut.js
    alongArm). Before the shoulder and past the wrist the line runs straight on."""
    Q = np.array(P, dtype=np.float64).reshape(-1, 3)
    Q[:, 0] = np.abs(Q[:, 0])
    line = F.arm_line
    best = np.full(len(Q), np.inf)
    s = np.zeros(len(Q))
    near = np.zeros_like(Q)
    start = 0.0
    for k in range(len(line) - 1):
        a, b = line[k], line[k + 1]
        d = b - a
        length = float(np.linalg.norm(d))
        t = (Q - a) @ d / length**2
        t = np.clip(t, -np.inf if k == 0 else 0.0, np.inf if k == len(line) - 2 else 1.0)
        c = a + t[:, None] * d
        far = np.linalg.norm(Q - c, axis=1)
        take = far < best
        best[take], s[take], near[take] = far[take], start + t[take] * length, c[take]
        start += length
    near[:, 0] *= np.where(np.asarray(P).reshape(-1, 3)[:, 0] < 0, -1.0, 1.0)
    return s, near


def _neck(F, edge, P):
    """How far inside a neckline each point is (metres; src/realistic-cut.js EDGES.neckline): `round`, a superellipse
    on the body unrolled over the shoulders (`front` and `back` how far down from the shoulders' ridge its middle is,
    `width` how far out it meets the ridge, `square` its power: 1 a V, 2 an oval, higher a squarer U); `level`, a
    line level round the body and arms at its height (strapless, off the shoulders), keeping what's under it."""
    if edge.get("shape") == "level":
        return _height(F, edge) - P[:, 2]
    return _neckline(F, P, edge["front"], edge["back"], edge["width"], edge.get("square", 2.0))


def _sleeve(F, edge, P):
    """How far inside an armhole or a sleeve's hem each point is (src/realistic-cut.js EDGES.sleeve): with `sleeve`
    0, the arm is left bare and the armhole curves from the shoulders' ridge `strapOut` from the middle down to `drop`
    under the armpit; else the sleeve is cut straight across the arm `sleeve` metres along it from the shoulder."""
    sleeve = edge.get("sleeve", 0.0)
    arm = _on_arm(F, P)
    if sleeve <= 0:
        return np.where(arm, -0.05, _armhole(F, P, edge["strapOut"], edge.get("drop", 0.025)))
    s, _near = _along_arm(F, P)
    return np.where(arm, sleeve - s, sleeve)


def top(F, P):
    """A top at its fullest, which the maker cuts to the neckline, sleeves and length chosen (the spec's `top`
    family, built as its `built` edges say): a high round neck, sleeves to the wrists, down past the hips. No hems:
    the maker finishes the edges it cuts."""
    family = SPEC["families"]["top"]
    built = family["built"]
    edges = {name: _edge_with(family["edges"][name], built[name]) for name in built}
    return np.minimum.reduce([_neck(F, edges["neck"], P), _sleeve(F, edges["arm"], P), P[:, 2] - _level(F, edges["hem"], P)])


def onepiece(F, P):
    """A one-piece at its fullest, which the maker cuts to the neckline, sleeves and legs chosen (the spec's
    `onepiece` family, built as its `built` edges say): a top's high round neck and sleeves to the wrists, and on
    down over the hips and round each leg to the ankles, spanning the crotch, as pants do. No hems."""
    family = SPEC["families"]["onepiece"]
    built = family["built"]
    edges = {name: _edge_with(family["edges"][name], built[name]) for name in ("neck", "arm")}
    return np.minimum.reduce([_neck(F, edges["neck"], P), _sleeve(F, edges["arm"], P), P[:, 2] - _height(F, built["legs"])])


def bodice(F, P):
    """A dress's top at its fullest (the spec's `dress` family, built as its `built` edges say): a top's high round
    neck and sleeves to the wrists, down to just under the waist, where its skirt is sewn on."""
    family = SPEC["families"]["dress"]
    built = family["built"]
    edges = {name: _edge_with(family["edges"][name], built[name]) for name in ("neck", "arm")}
    # (Its waist is the trunk's: a long sleeve goes on down the arm past it.)
    waist = np.where(_on_arm(F, P), 1.0, P[:, 2] - _height(F, built["waist"]))
    return np.minimum.reduce([_neck(F, edges["neck"], P), _sleeve(F, edges["arm"], P), waist])


def _opening(F, edge, P):
    """How far inside a front opening each point is (metres; src/realistic-cut.js EDGES.front): `open` either side of
    the middle in front, and on round the sides behind it; none (a pullover) with `open` 0."""
    wide = edge.get("open", 0.0)
    if wide <= 0:
        return np.ones(len(P))
    return np.abs(P[:, 0]) - wide + np.maximum(0.0, P[:, 1] - F.y_mid(P[:, 2]))


OUTER_HUNG = 0.0  # metres over the waist outerwear is cut from the skin to; under that it hangs (outer)


def outer(F, P):
    """Outerwear at its fullest, which the maker cuts to the neckline, front, sleeves and length chosen (the spec's
    `outer` family, built as its `built` edges say): a collar standing up round the neck (a `level` line on it, lower
    in front), sleeves to the wrists and closed down the front, cut from the skin down to the waist. Under the waist
    it hangs on down to its `built` hem as a skirt hangs from the hips, over the buttocks and on straight down from
    them (tailor.carried_down, GARMENTS `hung`). No hems."""
    family = SPEC["families"]["outer"]
    built = family["built"]
    edges = {name: _edge_with(family["edges"][name], built[name]) for name in built}
    neck = edges["neck"]
    collar = _level(F, neck, P) - P[:, 2] if neck.get("type") == "level" else _neck(F, neck, P)
    waist = np.where(_on_arm(F, P), 1.0, P[:, 2] - (F.waist + OUTER_HUNG))
    return np.minimum.reduce([collar, _sleeve(F, edges["arm"], P), waist, _opening(F, edges["front"], P)])


# A hood on outerwear (the spec's `outer` family, its Hood choice), made in two ways, up over the head and down on the
# back, each two side panels sewn together down the middle. It isn't cut from the skin: each is its own pieces of the
# garment's cloth, and each point says which hood it's of and how far it is in from the hood's face edge and along it
# (`_HOOD`: 1 up, 2 down, 0 the rest of the garment), so the maker keeps the one chosen and finishes its face edge
# without measuring where it is (src/realistic-cut.js EDGES.hood). Its seam is the crew neckline HOOD_OVER further
# out, over the garment's own neckline, which the maker cuts at the crew.
# Both are made on one grid, each panel `t` along its seam (0 at the front's middle, 1 behind) by `s` from its seam
# (0) to its face edge (1); `t` 1 runs up the seam down the middle. Up, each line of the grid is drawn on a shell
# round the head (hood_up); down, it runs from the seam out over the shoulders and down the back, folds, and comes
# back on top to the face edge (hood_down).
HOOD_SEAM = (0.16, 0.05, 0.088, 2.2)  # the hood's seam on the body unrolled (_neckline): front, back, width, power
HOOD_OFF = 0.004  # metres a hood lies off the garment's cloth, at its seam and lying down
NECK_UP = 0.02  # metres over the shoulders' ridge, by the neck, a round neckline keeps nothing (src/realistic-cut.js)
HOOD_ROOM = 0.021  # metres the hood up stands off the head, all round (the convex hull of the head so far out)
HOOD_FROM = 0.01  # metres over the head's joint the head's skin starts shaping the hood up (the neck under it is spanned)
# The face edge up (hood_up): its least angle from the left of the head (seen from the skull's middle), how far round
# from straight ahead that is (by the cheek), how far round its top is (over the forehead's middle), and its power
# (under 1, its sides steeper).
HOOD_FACE = (math.radians(41), math.radians(-5), math.radians(38), 0.7)
HOOD_GRID = (36, 44)  # points along each panel's seam, and from its seam to its face edge
HOOD_EVEN = 12  # times the hood up's grid is evened out within its edges (hood_up)
HOOD_FOLD = (0.004, 0.009)  # metres round the fold of a hood lying down, at the sides and at its crown behind: its top layer lies twice this over the one under it
# Lying down (hood_down), metres: how far out from its seam its face edge is round the front of the neck, at the
# sides, and how much further at the middle behind; how far past that it folds over, the same; and how far its face
# edge rises off the layer under it, at the front and from the sides back.
HOOD_DOWN = ((0.012, 0.03, 0.08), (0.008, 0.02, 0.09), (0.008, 0.02))


def _hood_seam(F, chart, samples=600):
    """A hood's seam, the left half (front's middle to the middle behind): dense points on the garment (`chart`,
    _chart_of) along the crew neckline made HOOD_SEAM, HOOD_OFF off it."""
    front, back, width, power = HOOD_SEAM
    a = np.linspace(0.0, math.pi, samples)
    x = width * np.abs(np.sin(a)) ** (2 / power)
    v = -np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / power) * np.where(np.cos(a) > 0, front, back)
    return chart(np.column_stack([x, v]), HOOD_OFF), np.column_stack([x, v])


def _chart_of(F, cloth, body):
    """The garment's own cloth (`cloth`) round the shoulders unrolled (_unrolled, but across signed): a function
    giving, for points (across, from the shoulders' ridge) on it, where they are on the cloth, `off` metres out from
    it along the skin's normal. Only the cloth the maker keeps there (outside the crew neckline, not the arms): the
    collar as built stands up the neck, and unrolled lies over the chest."""
    P = cloth.points
    # (Each point's normal, the cloth's own made smooth, turned out from the body.)
    a, b, c = (P[cloth.tris[:, k]] for k in range(3))
    normals = np.zeros_like(P)
    for k in range(3):
        np.add.at(normals, cloth.tris[:, k], np.cross(b - a, c - a))
    normals /= np.maximum(np.linalg.norm(normals, axis=1), 1e-9)[:, None]
    crew = SPEC["families"]["outer"]["options"]["neck"]["values"][0][2]["neck"]
    keep = (_neckline(F, P, crew["front"], crew["back"], crew["width"], crew["square"]) > 0) & ~_on_arm(F, P) & (P[:, 2] > F.armpit - 0.25)
    # (Nor the collar's top up the back of the neck, which unrolled is as far from the ridge as the back under it:
    # the maker keeps nothing NECK_UP over the ridge by the neck, src/realistic-cut.js EDGES.neckline.)
    keep &= ~((np.abs(P[:, 0]) < F.ridge_x[0]) & (P[:, 2] > F.ridge_z[0] + NECK_UP))
    P, normals = P[keep], normals[keep]
    for i, p in enumerate(P):
        if np.dot(normals[i], np.array(body.tree.find_nearest(Vector(p))[1])) < 0:
            normals[i] = -normals[i]
    _ax, v = _unrolled(F, P)
    flat = np.column_stack([P[:, 0], v])
    tree = KDTree(len(flat))
    for i, (x, y) in enumerate(flat):
        tree.insert((x, y, 0.0), i)
    tree.balance()

    def chart(points, off):
        out = np.zeros((len(points), 3))
        for i, (x, y) in enumerate(points):
            near = tree.find_n((x, y, 0.0), 12)
            ids = [j for _co, j, _far in near]
            reach = max(far for _co, _j, far in near) + 1e-4
            w = np.array([math.exp(-((far / reach) ** 2) * 3) for _co, _j, far in near])
            spot = (w[:, None] * P[ids]).sum(axis=0) / w.sum()
            normal = (w[:, None] * normals[ids]).sum(axis=0)
            out[i] = spot + normal / np.linalg.norm(normal) * off
        return out

    return chart


def _resampled(points, count):
    """`count` points evenly along the line through `points`, and its length."""
    step = np.linalg.norm(np.diff(points, axis=0), axis=1)
    run = np.concatenate([[0.0], np.cumsum(step)])
    at = np.linspace(0.0, run[-1], count)
    return np.column_stack([np.interp(at, run, points[:, k]) for k in range(points.shape[1])]), run[-1]


def _grid_tris(n_t, n_s):
    """A grid's triangles, `t` by `s` (point t * n_s + s)."""
    tris = []
    for i in range(n_t - 1):
        for j in range(n_s - 1):
            a, b, c, d = i * n_s + j, (i + 1) * n_s + j, (i + 1) * n_s + j + 1, i * n_s + j + 1
            tris += [(a, b, c), (a, c, d)]
    return np.array(tris, dtype=np.int64)


def hood_up(F, head, seam, body):
    """The hood up, the left panel on the grid (`seam`: its seam's points, front to back): each point on a shell round
    the head, the convex hull of the head's skin over HOOD_FROM above the neck's joint, HOOD_ROOM out from the skull's
    middle, and of the seam (so it spans from the back of the head and the jaw down to the neckline, as a hood hangs).
    Each line of the grid is found on the hull seen from the skull's middle, in directions mapped flat round the left
    of the head (θ from the left, φ round from the front): a patch whose sides are the seam, the face edge
    (HOOD_FACE, through the seam's front end and over the forehead), and the seam down the middle, from behind over the
    crown to the forehead (Coons' patch). Then evened out round the hood and kept off the skin (`body`, tailor.Body)
    no nearer than its seam is."""
    from mathutils.bvhtree import BVHTree
    middle = np.array(SKULL_MIDDLE)
    grown = middle + (head - middle) * (1 + HOOD_ROOM / np.linalg.norm(head - middle, axis=1))[:, None]
    bm = bmesh.new()
    for p in np.vstack([grown, seam]):
        bm.verts.new(p)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    tree = BVHTree.FromBMesh(bm)
    bm.free()

    def on_hull(theta, phi):
        way = np.array([math.cos(theta), -math.sin(theta) * math.cos(phi), math.sin(theta) * math.sin(phi)])
        hit = tree.ray_cast(Vector(middle), Vector(way))[0]
        return np.array(hit) if hit is not None else middle + way * 0.1

    def angles(p):
        d = (p - middle) / np.linalg.norm(p - middle)
        return math.acos(np.clip(d[0], -1, 1)), math.atan2(d[2], -d[1]) % (2 * math.pi)

    flat = lambda theta, phi: np.array([theta * math.cos(phi), theta * math.sin(phi)])
    n_t, n_s = HOOD_GRID
    seam, _ = _resampled(seam, n_t)
    _, phi_c = angles(seam[0])
    _, phi_b = angles(seam[-1])
    least, widest, top, power = HOOD_FACE
    # (The face edge: from the seam's front end round the side of the face to the forehead's middle (`top`, round
    # from straight ahead of the skull's middle), its angle from the left of the head least at `widest`, by the cheek:
    # a sine's hump skewed to peak there.)
    phi_f = top + 2 * math.pi
    phis = np.linspace(phi_c, phi_f, 400)
    u = (phis - phi_c) / (phi_f - phi_c)
    peak = (widest + 2 * math.pi - phi_c) / (phi_f - phi_c)
    lean = np.sin(np.pi * u ** (math.log(0.5) / math.log(peak)))
    thetas = math.pi / 2 - (math.pi / 2 - least) * np.abs(lean) ** power
    face, _ = _resampled(np.array([on_hull(th, ph) for th, ph in zip(thetas, phis)]), n_t)
    face[0] = seam[0]
    # (The seam down the middle: from behind round over the crown to the forehead.)
    rim, _ = _resampled(np.array([on_hull(math.pi / 2, ph) for ph in np.linspace(phi_b, phi_f - 2 * math.pi, 400)]), n_s)
    S = np.array([flat(*angles(p)) for p in seam])
    R = np.array([flat(*angles(p)) for p in face])
    A = np.array([flat(*angles(p)) for p in rim])
    points = np.zeros((n_t, n_s, 3))
    for i in range(n_t):
        t = i / (n_t - 1)
        for j in range(n_s):
            s = j / (n_s - 1)
            q = (1 - s) * S[i] + s * R[i] + t * (A[j] - (1 - s) * S[-1] - s * R[-1])
            theta, phi = float(np.hypot(*q)), math.atan2(q[1], q[0])
            points[i, j] = on_hull(theta, phi)
        points[i, 0], points[i, -1] = seam[i], face[i]
    points[-1] = rim
    points[0, :, 0] = 0.0  # (its front end on the middle, where the other panel's meets it)
    # (Evened out along its rows, round the hood, HOOD_EVEN times: the hull's long facets from the seam up to the head
    # left the rows just over the seam in a sawtooth. Evened up and down too, it sank into the garment over the seam.)
    for _ in range(HOOD_EVEN):
        points[1:-1, 1:-1] = points[1:-1, 1:-1] * 0.5 + (points[:-2, 1:-1] + points[2:, 1:-1]) * 0.25
    # (And nowhere nearer the skin than its seam is.)
    least = float(np.linalg.norm(seam - np.array([body.tree.find_nearest(Vector(p))[0] for p in seam]), axis=1).min())
    for i in range(n_t):
        for j in range(1, n_s - 1):
            near, _normal, _index, far = body.tree.find_nearest(Vector(points[i, j]))
            if far < least:
                out = points[i, j] - np.array(near)
                points[i, j] = np.array(near) + out / max(np.linalg.norm(out), 1e-9) * least
    return points


def hood_down(F, chart, seam_flat):
    """The hood down, the left panel on the grid (`seam_flat`: its seam on the body unrolled, front to back, as
    _hood_seam gives it): from each point of the seam straight out over the shoulders and down the back (on the
    garment's cloth, HOOD_OFF off it), folding over (HOOD_FOLD round) where the hood reaches furthest, and back on
    top to its face edge (HOOD_DOWN). So it lies on the back with its face edge turned up and its lining showing
    inside it, as a hood flattened when it's let down; at the front's middle, where its seam and face edge meet, it
    narrows to nothing."""
    n_t, n_s = HOOD_GRID
    seam_flat, _ = _resampled(seam_flat, n_t)
    (front_edge, side_edge, back_edge), (front_fold, side_fold, back_fold), (front_roll, side_roll) = HOOD_DOWN
    along = np.gradient(seam_flat, axis=0)
    out = np.column_stack([along[:, 1], -along[:, 0]])
    out /= np.linalg.norm(out, axis=1)[:, None]
    out[np.einsum("ij,ij->i", out, seam_flat) < 0] *= -1  # (away from the neck)
    points = np.zeros((n_t, n_s, 3))
    for i, (s0, n) in enumerate(zip(seam_flat, out)):
        t = i / (n_t - 1)
        # (Nothing at the front's middle, a narrow roll round the front of the neck, its full width from the sides
        # back, and deepest at the middle behind.)
        rise = smoothstep(0.0, 0.25, t)
        sides = smoothstep(-0.1, 0.0, s0[1])
        behind = smoothstep(0.0, 0.06, s0[1])
        across = min(1.0, abs(s0[0]) / HOOD_SEAM[2])
        middle = behind * math.cos(math.pi / 2 * across) ** 1.5
        edge = rise * (front_edge + (side_edge - front_edge) * sides + back_edge * middle)
        # (Its fold, the crown, rounder across than its face edge's dip.)
        fold = rise * (front_fold + (side_fold - front_fold) * sides + back_fold * behind * math.cos(math.pi / 2 * across) ** 0.6)
        roll = rise * (front_roll + (side_roll - front_roll) * sides)
        # (Fuller where it folds behind, the crown, than at the sides.)
        bend = HOOD_FOLD[0] + (HOOD_FOLD[1] - HOOD_FOLD[0]) * behind * math.cos(math.pi / 2 * across) ** 0.6
        first, round_, last = edge + fold, math.pi * bend, fold
        total = first + round_ + last
        flat, high = [], []
        for j in range(n_s):
            run = total * j / (n_s - 1)
            if run <= first:
                flat.append(s0 + n * run)
                high.append(HOOD_OFF)
            elif run <= first + round_:
                a = (run - first) / bend
                flat.append(s0 + n * (first + bend * math.sin(a)))
                high.append(HOOD_OFF + bend * (1 - math.cos(a)))
            else:
                # (The top layer rising off the one under it towards the face edge, `roll`: the hood's sides
                # standing a little, as they do round the neck.)
                back = (run - first - round_) / max(last, 1e-6)
                flat.append(s0 + n * (first - (run - first - round_)))
                high.append(HOOD_OFF + 2 * bend + roll * back * back)
        for j, (f, h) in enumerate(zip(flat, high)):
            points[i, j] = chart(np.array([f]), h)[0]
    points[-1, :, 0] = 0.0  # (its seam down the middle on the middle, where the other panel meets it)
    points[0, :, 0] = 0.0
    return points


def with_hoods(cloth, F, chart, head, body):
    """The garment's cloth (`cloth`, seamed) and its hoods, up and down (hood_up, hood_down), each two panels apart
    as tailor.seamed leaves them, its seam down the middle the cloth's `on_seam`, and every point's `_HOOD`: which
    hood (0 none), how far in from its face edge (metres, along the grid's line to it), how far along the face edge
    from the front's middle (the nearer: each panel's from its own end)."""
    seam, seam_flat = _hood_seam(F, chart)
    n_t, n_s = HOOD_GRID
    tris = _grid_tris(n_t, n_s)
    pieces, hoods = [cloth], [np.zeros((len(cloth.points), 3))]
    for which, grid in ((1, hood_up(F, head, seam, body)), (2, hood_down(F, chart, seam_flat))):
        step = np.linalg.norm(np.diff(grid, axis=1), axis=2)
        inside = np.concatenate([np.cumsum(step[:, ::-1], axis=1)[:, ::-1], np.zeros((n_t, 1))], axis=1)
        along = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(grid[:, -1], axis=0), axis=1))])
        log(f"  hood {('up', 'down')[which - 1]}: its face edge {along[-1] * 200:.0f} cm round, its seam down the middle "
            f"{inside[-1, 0] * 100:.0f} cm")
        # (Facing out from the head: the panel's triangles turned so.)
        a, b, c = (grid.reshape(-1, 3)[tris[len(tris) // 2, k]] for k in range(3))
        turned = np.dot(np.cross(b - a, c - a), a - np.array(SKULL_MIDDLE)) < 0 if which == 1 else turned
        for side in (1.0, -1.0):
            points = grid.reshape(-1, 3) * np.array([side, 1.0, 1.0])
            panel = tailor.Cloth(points, tris[:, ::-1] if turned != (side < 0) else tris)
            panel.on_seam = np.zeros(len(points), dtype=bool)
            panel.on_seam[(n_t - 1) * n_s:] = True
            pieces.append(panel)
            hoods.append(np.column_stack([np.full(n_t * n_s, which), inside.ravel(), np.repeat(along, n_s)]))
    out = tailor.together(*pieces)
    out.attributes = {"_HOOD": np.vstack(hoods)}
    return out


def _seams(F, back=False, front=False, shoulders=False, inner_legs=False, sides=False, arms=False, socks=False, shoes=False,
           overalls=False):
    """A garment's seams, as lines through its cloth (tailor.seamed): the middle behind (`back`), in front
    (`front`), over the shoulders, down each side (from the crotch up; a height: from there up, a skirt's whole
    length), down the inside of each leg, and for sleeves (`arms`) round each armhole, where a sleeve is set in, and
    along the underside of each arm; `socks`, round each sole SOCK_SOLE over the floor and up the back of each leg
    from it (a sock's layout, not drawn); `shoes`, only the one up the back (soled sews the upper onto the sole);
    `overalls`, their own (_overall_seams). Each is (its signed distance, where it runs)."""
    out = _overall_seams(F) if overalls else []
    if socks:
        out.append((lambda P: P[:, 2] - (F.sole + SOCK_SOLE), None))
    if socks or shoes:
        # (A shoe's from the floor up: it crosses where the upper is sewn onto the sole, wherever that is round the heel.)
        from_ = F.sole + (0.0 if shoes else SOCK_SOLE / 2)
        out.append((lambda P: P[:, 0] - np.sign(P[:, 0]) * np.interp(P[:, 2], F.leg_heights, np.abs(F.leg_x)),
                    lambda P: (P[:, 1] > np.interp(P[:, 2], F.leg_heights, F.leg_y)) & (P[:, 2] > from_)))
    fronting = lambda P: P[:, 1] - F.y_mid(P[:, 2])  # (behind the trunk's middle: over 0)
    # (Where front meets back: down each side, over the shoulders, and down the inside and the outside of each leg,
    # all one cut, so they meet where they join (at the hips, under the crotch) and the panels come apart.)
    reaches = []
    # (Each seam reaches SEAMS_MEET past the armhole's, so they cross: a seam only cuts the triangles wholly where it
    # runs, and two ending at one line leave the panels joined there by a triangle.)
    body_only = (lambda P: ~_on_arm(F, P, ARM_GAP + SEAMS_MEET)) if arms else (lambda P: np.ones(len(P), dtype=bool))
    if sides is not False or shoulders:
        low = F.armpit if sides is False else CROTCH - 0.01 if sides is True else sides
        high = 9.0 if shoulders else F.armpit
        reaches.append(lambda P, low=low, high=high: (np.abs(P[:, 0]) > 0.04) & (P[:, 2] > low) & (P[:, 2] < high) & body_only(P))
    if arms:
        # (Round the armhole: where the arm begins. Along each sleeve's underside: its front from its back, on the
        # half of the arm towards the body and down.)
        out.append((lambda P: np.abs(P[:, 0]) - (_arm_from(F, P[:, 2]) + ARM_GAP), lambda P: P[:, 2] > F.armpit - 0.15))
        down = F.arm_line[1] - F.arm_line[0]
        up = np.array([-down[2], 0.0, down[0]]) / np.hypot(down[0], down[2])  # (across the arm, up and out from it)

        def from_line(P):
            """Each point less the arm line's nearest point to it, as on the left arm."""
            P = np.asarray(P, dtype=np.float64).reshape(-1, 3)
            rel = P - _along_arm(F, P)[1]
            rel[:, 0] *= np.where(P[:, 0] < 0, -1.0, 1.0)
            return rel

        out.append((lambda P: from_line(P)[:, 1], lambda P: _on_arm(F, P, ARM_GAP - SEAMS_MEET) & (from_line(P) @ up < 0)))
    if inner_legs:
        reaches.append(lambda P: P[:, 2] < CROTCH + INSEAM_UP)
    if reaches:
        out.append((fronting, lambda P: np.logical_or.reduce([reach(P) for reach in reaches])))
    # (Down the middle in front and behind: one line, so where they meet under the crotch the cut is whole.)
    if back and front:
        out.append((lambda P: P[:, 0], None))
    elif back:
        out.append((lambda P: P[:, 0], lambda P: fronting(P) > 0))
    elif front:
        out.append((lambda P: P[:, 0], lambda P: fronting(P) < 0))
    return out


OVERALLS_BAND = 0.035  # metres deep overalls' front waistband is, under the waist's top in front: the bib is sewn on over it
OVERALLS_STRAP_SEAM = 0.03  # metres over the bib's top and over the back's that each strap is sewn on (_overall_seams)
OVERALL_BACK_POCKET = 0.15  # metres over the crotch an overalls' back pockets' tops are (12.5 cm deep, their point under)
# The ends of an overalls' front pockets' openings, where a denim pair has a rivet each (src/realistic-cut.js
# OVERALL_RIVETS, the same): (metres out from the middle, metres under the front waistband's foot), the inner end and
# the outer, which is in front of the side opening.
OVERALL_RIVETS = ((0.093, 0.004), (0.135, 0.072))


def _overall_seams(F):
    """Overalls' seams (_seams `overalls`), as real ones are sewn: down the middle in front under the front waistband,
    and across under it (the bib and the band one piece over it, the legs' fronts under it); down the middle behind up
    to the back's top; and across each strap a little over the bib and over the back, where it's sewn on, so each strap
    (or crossed, the two) is its own piece. The sides and the insides of the legs are a pair of pants' (`sides`,
    `inner_legs`)."""
    edge = SPEC["families"]["overalls"]["edges"]["top"]
    top, front, back = (_height(F, edge[key]) for key in ("bib", "waistFront", "waistBack"))
    band = front - OVERALLS_BAND
    fronting = lambda P: P[:, 1] - F.y_mid(P[:, 2])
    # (Each reaches SEAMS_MEET past the line it ends at, so the two cross: a seam cuts only the triangles wholly where it
    # runs. The middle in front and behind one line, so they meet under the crotch.)
    return [
        (lambda P: P[:, 0], lambda P: np.where(fronting(P) < 0, P[:, 2] < band + SEAMS_MEET, P[:, 2] < back + SEAMS_MEET)),
        (lambda P: P[:, 2] - band, lambda P: fronting(P) < SEAMS_MEET),
        (lambda P: P[:, 2] - (top + OVERALLS_STRAP_SEAM), lambda P: (fronting(P) < 0) & (P[:, 2] > top + 0.012)),
        (lambda P: P[:, 2] - (back + OVERALLS_STRAP_SEAM), lambda P: (fronting(P) > 0) & (P[:, 2] > back + 0.012) & (P[:, 2] < F.armpit)),
    ]


def _jeans(F, top_at, band_width, behind, infront, middle_seams=False, built=False):
    """What's sewn on a jeans garment below its waistband (detail.py recipes): a back yoke and patch pockets, front
    scoop pockets, a fly, belt loops, copper rivets and a button. `top_at(x, back)` is the waistband's top at `x`
    across, in front or behind; the band is `band_width` deep. With `middle_seams` the garment has seams of its own
    down the middle (pants), else the middle in front under the fly is drawn (a skirt). With `built`, the yoke only:
    the maker builds the rest on (realistic-cut.js sewOn)."""
    z = lambda P: P[..., 2]
    band = lambda x, back: top_at(x, back) - band_width
    # (Built jeans' yoke a little shallower, its dip at the middle too: their pockets start under it, BACK_UNDER.)
    yoke_at = band(0.0, True) - (0.022 if built else 0.025)
    yoke = lambda P: z(P) - (yoke_at - (0.028 if built else 0.035) * np.clip(1 - np.abs(P[..., 0]) / 0.17, 0, 1))
    pb = band(0.08, True)
    pocket = [(0.035, pb - 0.06), (0.125, pb - 0.06), (0.125, pb - 0.165), (0.08, pb - 0.185), (0.035, pb - 0.165)]
    fb = band(0.1, False)
    side_x = F.side_x(fb - 0.06)
    scoop = [(0.1, fb), (0.105, fb - 0.03), (0.125, fb - 0.06), (side_x + 0.02, fb - 0.075)]
    cf = band(0.0, False)
    fly = [(0.0, cf - 0.13), (0.03, cf - 0.115), (0.036, cf - 0.09), (0.036, cf)]
    loop = lambda cx, back: detail.polyline(
        [(cx - 0.005, top_at(cx, back)), (cx + 0.005, top_at(cx, back)), (cx + 0.005, top_at(cx, back) - band_width - 0.007),
         (cx - 0.005, top_at(cx, back) - band_width - 0.007)],
        behind if back else infront, closed=True, mirror=True)
    yoke_line = ("line", dict(shape=lambda P: np.where(behind(P), yoke(P), 1.0), rows=(0.003, 0.009)))
    # (A skirt's middle in front, under where its fly ends: a seam of its own, topstitched.)
    middle = ("line", dict(shape=detail.polyline([(0.0, cf - 0.13), (0.0, -1.0)], infront, mirror=False), rows=(0.003, -0.003)))
    if built:
        return [yoke_line] if middle_seams else [yoke_line, middle]
    out = [
        yoke_line,
        ("patch", dict(shape=detail.polyline(pocket, behind, closed=True), rows=(0.002, 0.008))),
        ("line", dict(shape=detail.polyline(scoop, infront), rows=(0.003, 0.009))),
        ("line", dict(shape=detail.polyline(fly, infront, mirror=False), width=0, rows=(0.0, 0.006))),
        *[("patch", dict(shape=loop(cx, back), lift=0.0012, rows=(0.0015,))) for cx, back in ((0.0, True), (0.12, True), (0.12, False))],
        ("rivet", dict(points=[(0.1, fb - 0.004), (-0.1, fb - 0.004), (side_x + 0.015, fb - 0.07), (-side_x - 0.015, fb - 0.07)], side=infront)),
        ("rivet", dict(points=[(0.0, top_at(0.0, False) - band_width / 2)], side=infront, radius=0.008)),
    ]
    if not middle_seams:
        out.append(middle)
    return out


def _details(F):
    """Each tailored garment's detail recipe (detail.py), from how real ones are made (the reference notes: a
    garment's bands and hems, its seams, the stitching beside them, pockets and the like), placed on this figure.
    A family's style pictures are named `<family>-<picture>` (the spec's `picture`s, docs/GARMENTS.md): only what's
    sewn in one place however the maker cuts it; its edges are finished by the maker."""
    behind = lambda P: P[..., 1] > F.y_mid(P[..., 2])
    infront = lambda P: ~behind(P)
    z = lambda P: P[..., 2]
    under_bust = F.bust[2] - 0.04
    seams = ("seam", dict(line="seam"))
    # Bras (the spec's family): seamed at the sides and down the middle; a cup seam across each cup from the gore
    # to the side, over the bust's point; the maker draws the edges' finishes.
    cup_seam = detail.polyline([(0.012, under_bust + 0.025), (F.bust[0], F.bust[2] + 0.004), (F.bust[0] + 0.06, under_bust + 0.03)], infront)
    out = {"bra-plain": [seams, ("line", dict(shape=cup_seam, where=lambda P: z(P) > under_bust))]}
    # Pants (the spec's family). Panelled: seams down the middle, the sides and the inside of the legs, flatlocked
    # (a flat ladder of stitches either side). Seamless knit: no seams drawn, a scrunch seam gathered down the middle
    # behind over the buttocks, honeycomb knit zones under the buttocks and behind the knees, and a raised knit
    # contour down the outside of each leg. Jeans: topstitched seams and what _jeans sews on, placed for each rise.
    legs = lambda P: z(P) < F.crotch
    outside = lambda P: np.abs(P[..., 0]) > F.thigh(P[..., 2])[0]
    out["pants-plain"] = [seams, ("stitch", dict(line="seam", at=(0.0025,), length=0.0015, gap=0.0009))]
    # Tops (the spec's family): jersey seamed at the sides, over the shoulders, round the armholes and under the
    # sleeves, overlocked inside, so only a soft seam line shows; the maker draws its edges' bands.
    out["top-plain"] = [seams]
    # One-pieces (the spec's family): seamed at the sides, over the shoulders, round the armholes and under the
    # sleeves, down the middle behind and the inside of each leg, overlocked inside; the maker draws its edges' bands.
    out["onepiece-plain"] = [seams]
    # Panties (the spec's family): seamed at the sides, overlocked inside; the maker draws the edges' finishes.
    out["panties-plain"] = [seams]
    # Dresses (the spec's family): a top's seams over the bodice, princess seams from the armholes over the bust to
    # the waist in front and behind, and the skirt's sides and back.
    out["dress-plain"] = [seams,
                          ("line", dict(shape=detail.polyline([(0.155, F.armpit - 0.01), (0.125, F.bust[2] + 0.04), (F.bust[0], F.bust[2]), (0.085, F.waist)], infront))),
                          ("line", dict(shape=detail.polyline([(0.15, F.armpit - 0.01), (0.1, F.bust[2]), (0.08, F.waist)], behind)))]
    out["pants-seamless"] = [
        ("ripple", dict(shape=lambda P: np.where(behind(P), np.abs(P[..., 0]), 1.0), width=0.03, spacing=0.008, depth=0.0005,
                        where=lambda P: (z(P) > F.crotch - 0.01) & (z(P) < F.crotch + 0.17))),
        ("knit", dict(spacing=0.004, depth=0.00025,
                      where=lambda P: behind(P) & (((z(P) > F.knee - 0.05) & (z(P) < F.knee + 0.07)) | ((z(P) > F.crotch - 0.06) & (z(P) < F.crotch + 0.02) & outside(P))))),
        ("seam", dict(line="seam", width=0.0015, depth=-0.0005, where=lambda P: legs(P) & outside(P))),
    ]
    pants = SPEC["families"]["pants"]
    band_width = SPEC["finishes"]["jeans_band"]["width"]
    for rise, _label, patch in pants["options"]["rise"]["values"]:
        edge = _edge_with(pants["edges"]["top"], patch.get("top", {}))
        top_at = lambda x, back, edge=edge: float(_level(F, edge, np.array([x, 0.5 if back else -0.5, _height(F, edge)])))
        # (Pants' jeans style is built with its pockets, fly, loops and metal (realistic-cut.js sewOn): its picture
        # is its seams, their topstitching and the back yoke.)
        out[f"pants-denim-{rise}"] = [seams, ("stitch", dict(line="seam", at=(0.003, 0.0095), where=lambda P: z(P) < F.navel)),
                                      *_jeans(F, top_at, band_width, behind, infront, middle_seams=True, built=True)]
    # Socks (the spec's family), knitted in the round, so no seams but the toe's: a seam across the top of the toes,
    # SOCK_TOE back from their tip; the heel and toe knitted denser. Sheer ones (stockings) have the toe and heel
    # reinforced, the knit denser and darker there; seamed ones a seam up the back of the leg from the heel, as fully
    # fashioned stockings are knitted flat and sewn, rising from a Cuban heel.
    foot = lambda P: z(P) < F.ankle + 0.02
    toe_at = lambda P: np.where(foot(P), P[..., 1] - (F.toe_y + SOCK_TOE), 1.0)
    heel_at = lambda P: np.where(foot(P), np.maximum(F.heel_y - SOCK_HEEL - P[..., 1], z(P) - (F.ankle - 0.01)), 1.0)
    toe_seam = ("line", dict(shape=toe_at, rows=(0.002,)))
    out["socks-knit"] = [toe_seam, ("knit", dict(spacing=0.0025, depth=0.0002, where=lambda P: (toe_at(P) < 0) | (heel_at(P) < 0)))]
    reinforced = [("shade", dict(shape=toe_at, by=0.35)), ("shade", dict(shape=heel_at, by=0.35))]
    out["socks-sheer"] = [toe_seam, *reinforced]
    leg_x = lambda P: P[..., 0] - np.sign(P[..., 0]) * np.interp(z(P), F.leg_heights, np.abs(F.leg_x))
    behind_leg = lambda P: P[..., 1] > np.interp(z(P), F.leg_heights, F.leg_y)
    back_seam = ("line", dict(shape=lambda P: np.where(behind_leg(P) & (z(P) > F.ankle), leg_x(P), 1.0), rows=(0.0012, -0.0012)))
    cuban = ("shade", dict(shape=lambda P: np.where(behind_leg(P), np.maximum(np.abs(leg_x(P)) - 0.012 - 0.35 * np.maximum(0, F.ankle + 0.04 - z(P)),
                                                                              z(P) - (F.ankle + 0.04)), 1.0), by=0.4))
    out["socks-seamed"] = [toe_seam, *reinforced, cuban, back_seam]
    # Shoes (the spec's family), on each foot's own line (heel to toe: `along`, metres back from the toes' tip;
    # `across`, out from it). Every style is sewn onto its sole (soled's seam, `line="seam"`) and up the back of the
    # heel; the sole's side has its own lines: a moulded one's outsole a little over its foot (trainers' and plain
    # shoes'), and a boot's heel stacked in layers.
    # Trainers: a toe cap round the toes, an eyelet facing either side of the laces (two rows of eyelets up the instep,
    # the laces criss-crossed through them, raised and in thread's colour, the tongue in shadow between), a heel
    # counter over the back of each side and a tab up the back of the heel, all topstitched. Plain: stitched round
    # over the sole (a thick one's outsole lined). Boots: a toe cap, a seam up the back of the leg and the stacked heel.
    tip, heel = (np.asarray(point)[:2] for point in F.feet[1.0])
    ahead = (tip - heel) / np.linalg.norm(tip - heel)
    foot_long = float(np.linalg.norm(tip - heel))
    along = lambda P: (tip[0] - np.abs(P[..., 0])) * ahead[0] + (tip[1] - P[..., 1]) * ahead[1]
    across = lambda P: (np.abs(P[..., 0]) - tip[0]) * -ahead[1] + (P[..., 1] - tip[1]) * ahead[0]
    heel_across = float((heel[0] - tip[0]) * -ahead[1] + (heel[1] - tip[1]) * ahead[0])
    up = lambda P: z(P) - F.sole
    on_top = lambda P: up(P) > SHOE_TOP_FROM
    shoe = lambda P: z(P) < F.ankle + 0.02

    def side_line(points):
        """A line on each side of the shoe through `points` ((along, height over the floor) each): each pixel's distance
        from it, seen from the side; far from it away from the shoe's sides."""
        pts = np.asarray(points, dtype=np.float64)

        def shape(P):
            u, h = along(P), up(P)
            best = np.full(u.shape, np.inf)
            for (au, ah), (bu, bh) in zip(pts[:-1], pts[1:]):
                eu, eh = bu - au, bh - ah
                t = np.clip(((u - au) * eu + (h - ah) * eh) / (eu * eu + eh * eh), 0, 1)
                best = np.minimum(best, np.hypot(u - au - eu * t, h - ah - eh * t))
            return np.where(shoe(P) & (up(P) > SHOE_UPPER_FROM), best, 1.0)

        return shape

    thick = SPEC["families"]["shoes"]["bases"]["thick"]
    spring_from = -(SHOE_TOE_ROOM + thick["toeLonger"])
    floor_of = lambda P: (F.sole - thick["sole"]
                          + thick["spring"] * np.clip((SOLE_SPRING_FROM - along(P)) / (SOLE_SPRING_FROM - spring_from), 0, 1) ** 2)
    in_sole = lambda P: shoe(P) & (up(P) < thick["wall"] - 0.0005)
    outsole = ("line", dict(shape=lambda P: np.where(in_sole(P), z(P) - (floor_of(P) + SHOE_OUTSOLE), 1.0), width=0.0007, depth=0.0005))
    seat = lambda P: along(P) > foot_long - SHOE_HEEL_SEAT
    layer = lambda P: np.abs(np.mod(z(P) - (F.sole - thick["sole"]) + SHOE_STACK / 2, SHOE_STACK) - SHOE_STACK / 2)
    stacked = [("line", dict(shape=lambda P: np.where(in_sole(P) & seat(P) & (z(P) > F.sole - thick["sole"] + 0.002), layer(P), 1.0),
                             width=0.0004, depth=0.00025)),
               ("line", dict(shape=lambda P: np.where(in_sole(P), along(P) - (foot_long - SHOE_HEEL_SEAT), 1.0), width=0.0008, depth=0.0006))]
    sewn_on = ("stitch", dict(line="seam", at=(0.0035,), where=lambda P: up(P) > 0.0026))
    heel_seam = ("line", dict(shape=lambda P: np.where((along(P) > foot_long - 0.03) & shoe(P), across(P) - heel_across, 1.0)))
    toe_cap = ("line", dict(shape=lambda P: np.where(shoe(P) & (along(P) < SHOE_TOE_CAP + 0.04),
                                                      along(P) - SHOE_TOE_CAP - 0.022 * (1 - np.clip(up(P) / 0.035, 0, 1)) ** 1.5, 1.0),
                            rows=(0.002, 0.0045)))
    out["shoes-plain"] = [sewn_on, heel_seam, outsole]
    eyelets = [(u, SHOE_INSTEP + side * SHOE_LACES) for u in np.linspace(*SHOE_EYELETS) for side in (-1, 1)]
    nearest = lambda P, points: np.min([np.hypot(along(P) - u, across(P) - v) for u, v in points], axis=0)

    def laces(P):
        """Each pixel's distance from the laces: from each eyelet across to the other row's next one up, both ways."""
        best = np.full(P.shape[:-1], np.inf)
        rungs = np.linspace(*SHOE_EYELETS)
        for u0, u1 in zip(rungs[:-1], rungs[1:]):
            for v0, v1 in ((SHOE_INSTEP - SHOE_LACES, SHOE_INSTEP + SHOE_LACES), (SHOE_INSTEP + SHOE_LACES, SHOE_INSTEP - SHOE_LACES)):
                eu, ev = u1 - u0, v1 - v0
                pu, pv = along(P) - u0, across(P) - v0
                t = np.clip((pu * eu + pv * ev) / (eu * eu + ev * ev), 0, 1)
                best = np.minimum(best, np.hypot(pu - eu * t, pv - ev * t))
        return best

    lacing = lambda P: on_top(P) & shoe(P)
    from_instep = lambda P: np.abs(across(P) - SHOE_INSTEP)
    first, last = SHOE_EYELETS[0] - 0.012, SHOE_EYELETS[1] + 0.02
    facing = lambda P: np.where(lacing(P), np.maximum.reduce([from_instep(P) - (SHOE_LACES + SHOE_FACING), SHOE_LACES - SHOE_FACING - from_instep(P),
                                                               first - along(P), along(P) - last]), 1.0)
    tongue = lambda P: np.where(lacing(P), np.maximum.reduce([from_instep(P) - (SHOE_LACES - 0.004), first - along(P),
                                                               SHOE_LACE_WIDE - laces(P)]), 1.0)
    out["shoes-sneaker"] = [
        sewn_on, heel_seam, toe_cap, outsole,
        ("patch", dict(shape=facing, lift=0.0005, rows=(0.0018,))),
        ("shade", dict(shape=tongue, by=0.32, soft=0.0025)),
        ("line", dict(shape=lambda P: np.where(lacing(P), nearest(P, eyelets) - SHOE_EYELET, 1.0), width=0.0008, depth=0.0006)),
        ("shade", dict(shape=lambda P: np.where(lacing(P), nearest(P, eyelets) - SHOE_EYELET * 0.6, 1.0), by=0.55, soft=0.001)),
        ("patch", dict(shape=lambda P: np.where(lacing(P), laces(P) - SHOE_LACE_WIDE, 1.0), lift=0.0015, rows=(), width=0.0007, depth=0.0006,
                       thread=1.0)),
        ("line", dict(shape=side_line([(foot_long - 0.085, 0.0), (foot_long - 0.062, 0.024), (foot_long - 0.035, 0.04), (foot_long - 0.01, 0.046)]),
                      rows=(-0.002, 0.002))),
        ("line", dict(shape=side_line([(first - 0.002, 0.05), (first + 0.006, 0.026), (first + 0.02, 0.0)]), rows=(0.002,))),
        ("patch", dict(shape=lambda P: np.where(shoe(P) & (along(P) > foot_long - 0.02),
                                                 np.maximum(np.abs(across(P) - heel_across) - SHOE_TAB, F.sole + 0.034 - z(P)), 1.0),
                       lift=0.0006, rows=(0.0018,))),
    ]
    out["shoes-boot"] = [sewn_on, toe_cap, back_seam, *stacked]
    # Skirts (the spec's family): seamed at the sides and down the middle behind; jeans ones topstitched, with what
    # _jeans sews on (the middle in front under the fly drawn), placed for each waist.
    out["skirt-plain"] = [seams]
    skirt = SPEC["families"]["skirt"]
    for rise, _label, patch in skirt["options"]["rise"]["values"]:
        edge = _edge_with(skirt["edges"]["top"], patch.get("top", {}))
        top_at = lambda x, back, edge=edge: float(_level(F, edge, np.array([x, 0.5 if back else -0.5, _height(F, edge)])))
        # (Skirts' jeans style is built with its pockets, fly, loops and metal too, as pants' is: realistic-cut.js sewOn.)
        out[f"skirt-denim-{rise}"] = [seams, ("stitch", dict(line="seam", at=(0.003, 0.0095), where=lambda P, top=_height(F, edge): z(P) < top - band_width)),
                                      *_jeans(F, top_at, band_width, behind, infront, built=True)]
    # Outerwear (the spec's family): seamed at the sides, over the shoulders, round the armholes and under the
    # sleeves. Its seam down the middle in front is where it opens, and a pullover's front is one piece: no seam is
    # drawn there. Plain: the seams. Pouch: a sweatshirt's kangaroo pocket across the front, its openings slanting
    # in at its sides, its foot on the ribbed hem of one cut to the hips. Trucker: a denim jacket's pointed yoke
    # across the chest and the back, a flapped pocket on each breast, two panel seams down each front and two
    # behind, all topstitched in two rows.
    # (Not a hood's seam down the middle over the forehead: with_hoods.)
    middle_front = lambda P: infront(P) & (np.abs(P[..., 0]) < 0.008) & (P[..., 2] < F.shoulder + 0.06)
    outer_seams = ("seam", dict(line="seam", where=lambda P: ~middle_front(P)))
    out["outer-plain"] = [outer_seams]
    outer = SPEC["families"]["outer"]
    lengths = {value: patch for value, _label, patch in outer["options"]["length"]["values"]}
    hip_hem = _height(F, _edge_with(outer["edges"]["hem"], lengths["hip"]["hem"]))
    pouch_foot = hip_hem + SPEC["finishes"]["rib"]["width"] + 0.004
    pouch = [(-0.085, pouch_foot + 0.17), (0.085, pouch_foot + 0.17), (0.135, pouch_foot + 0.065), (0.135, pouch_foot), (-0.135, pouch_foot), (-0.135, pouch_foot + 0.065)]
    out["outer-pouch"] = [outer_seams, ("patch", dict(shape=detail.polyline(pouch, infront, closed=True, mirror=False), rows=(0.0025, 0.009)))]
    yoke = F.armpit + 0.025
    topstitched = ("stitch", dict(line="seam", at=(0.003, 0.0095), where=lambda P: ~middle_front(P)))
    double = (0.003, 0.009)
    flap = [(0.052, yoke - 0.03), (0.138, yoke - 0.012), (0.138, yoke - 0.048), (0.095, yoke - 0.068), (0.052, yoke - 0.052)]
    chest = [(0.055, yoke - 0.045), (0.135, yoke - 0.03), (0.135, yoke - 0.125), (0.055, yoke - 0.135)]
    out["outer-trucker"] = [
        outer_seams,
        topstitched,
        ("line", dict(shape=detail.polyline([(0.012, yoke - 0.01), (0.05, yoke - 0.012), (0.095, yoke - 0.03), (0.2, yoke + 0.005)], infront), rows=double)),
        ("line", dict(shape=detail.polyline([(0.0, yoke - 0.03), (0.07, yoke - 0.005), (0.2, yoke + 0.005)], behind), rows=double)),
        ("patch", dict(shape=detail.polyline(chest, infront, closed=True), rows=(0.002, 0.008))),
        ("patch", dict(shape=detail.polyline(flap, infront, closed=True), lift=0.0009, rows=(0.002, 0.008))),
        ("line", dict(shape=detail.polyline([(0.05, yoke - 0.012), (0.05, 0.0)], infront), rows=double)),
        ("line", dict(shape=detail.polyline([(0.142, yoke - 0.12), (0.135, 0.0)], infront), rows=double)),
        ("line", dict(shape=detail.polyline([(0.085, yoke - 0.012), (0.07, F.waist), (0.07, 0.0)], behind), rows=double)),
    ]
    # Overalls (the spec's family): seamed as _overall_seams has them, the bib sewn on over the front waistband (a line
    # across its foot), a patch pocket on the bib with a pencil slot stitched down its side, a patch pocket on each
    # buttock and a pocket in front of each hip, clear of the side openings. Denim: every seam topstitched in two rows,
    # scoop pockets in front (their rivets are the maker's: realistic-cut.js placeBib, OVERALL_RIVETS); plain: in one
    # row, slant pockets.
    edge = SPEC["families"]["overalls"]["edges"]["top"]
    bib_top, waist_top = _height(F, edge["bib"]), _height(F, edge["waistFront"])
    band = waist_top - OVERALLS_BAND
    bib_pocket = [(-0.07, bib_top - 0.045), (0.07, bib_top - 0.045), (0.07, bib_top - 0.17), (-0.07, bib_top - 0.17)]
    slot = detail.polyline([(0.032, bib_top - 0.045), (0.032, bib_top - 0.15)], infront, mirror=False)
    bib_foot = detail.polyline([(-edge["bibFoot"], waist_top), (edge["bibFoot"], waist_top)], infront, mirror=False)
    pt = F.crotch + OVERALL_BACK_POCKET
    back_pocket = [(0.035, pt), (0.125, pt), (0.125, pt - 0.105), (0.08, pt - 0.125), (0.035, pt - 0.105)]
    (ix, iz), (ox, oz) = OVERALL_RIVETS
    scoop = [(ix - 0.003, band), (ix + 0.005, band - 0.035), (ix + 0.02, band - 0.06), (ox + 0.004, band - oz - 0.004)]
    slant = [(ix + 0.01, band), (ox + 0.006, band - 0.12)]
    for style, rows, front_pocket in (("denim", (0.003, 0.0095), scoop), ("plain", (0.003,), slant)):
        out[f"overalls-{style}"] = [
            seams,
            ("stitch", dict(line="seam", at=rows)),
            ("line", dict(shape=bib_foot, rows=rows)),
            ("patch", dict(shape=detail.polyline(bib_pocket, infront, closed=True, mirror=False), rows=(0.002, 0.008)[: len(rows)])),
            ("line", dict(shape=slot, width=0, rows=(0.0,))),
            ("patch", dict(shape=detail.polyline(back_pocket, behind, closed=True), rows=(0.002, 0.008)[: len(rows)])),
            ("line", dict(shape=detail.polyline(front_pocket, infront), rows=rows)),
        ]
    return out


def _pictures(name):
    """A family's style pictures (the spec's), each name with any option it names filled in: `jeans-{rise}` for every
    rise. Empty for a garment that isn't a family with options."""
    family = SPEC["families"].get(name, {})
    options = family.get("options", {})
    names = set()
    for values in [[family.get("picture")]] + [[patch.get("picture") for _v, _l, patch in o["values"]] for o in options.values()]:
        for picture in values:
            if not picture:
                continue
            expanded = [picture]
            for option, spec in options.items():
                key = "{" + option + "}"
                expanded = [e.replace(key, value) for e in expanded for value, _l, _p in spec["values"]] if any(key in e for e in expanded) else expanded
            names.update(expanded)
    return sorted(names)


# Each garment: `make` (its recipe, a function of the figure and the skin's points giving how far inside it each
# is; or "skirt" or "dress"), `layer` (LAYER_CLEAR), `pulls` (how taut: tailor.taut's passes), `seams` (_seams),
# `trim` (how wide its bands and hems are, metres; None for a family the maker finishes) and `fall` (for a top: how far its front comes back towards the
# body for each metre down from the bust, tailor.tented; None: it lies on the body, as underwear and a
# compression top do).
GARMENTS = {
    # (Bras: one family, built at its fullest from a longline band up over the shoulders; the maker cuts the cups,
    # band and straps.)
    "bra": dict(make=bra_fit, layer=0, pulls=40, seams=dict(front=True, back=True, sides=True, shoulders=True), trim=None,
                parts=("torso",), keep=1.0),
    # (Panties: one family, built at their fullest as boxer briefs reaching over the navel; the maker cuts the leg
    # openings along the crease of the leg.)
    "panties": dict(make=panties_fit, layer=0, pulls=18, seams=dict(front=True, back=True, inner_legs=True, sides=True), trim=None),
    # (A family: built at its fullest with no hems, its style pictures baked; the maker cuts and finishes it.)
    "pants": dict(make=pants, layer=1, pulls=10, seams=dict(front=True, back=True, inner_legs=True, sides=True), trim=None,
                  fits=lambda F, P: held_from_top(P), shaped=lambda cloth, F, shaped: leg_shaped(cloth, F, shaped)),
    # (Overalls: one family, a pair of pants with a bib and straps, cut from the trunk and legs; its front falls from
    # the bust as a top's does, so a top under it lies inside it. Held by its straps over the shoulders and at the
    # waist as it settles; its legs straight, a pants base's.)
    "overalls": dict(make=overalls, layer=1, pulls=20, seams=dict(inner_legs=True, sides=True, overalls=True), trim=None, fall=0.35,
                     parts=("torso", "arms", "legs"),
                     fits=lambda F, P: np.maximum(held_from_top(P), 1 - smoothstep(FIT_HOLD / 2, FIT_HOLD, np.abs(P[:, 2] - F.waist))),
                     shaped=lambda cloth, F, shaped: leg_shaped(cloth, F, shaped)),
    # (Shoes: one family, cut from the feet and legs as socks are, a little further off them and with more room at the
    # toes; a sole for each of its `bases`, the cloth under the foot pushed down and out to it.)
    "shoes": dict(make=lambda F, P: _height(F, SPEC["families"]["shoes"]["built"]["top"]) - P[:, 2], toe_room=SHOE_TOE_ROOM,
                  clear=SHOE_CLEAR, layer=0, pulls=30, seams=dict(shoes=True), trim=None, parts=("legs",), apart=True,
                  shaped=lambda cloth, F, shaped: soled(cloth, F, shaped)),
    # (Socks: one family, cut from the feet and legs, knitted in the round: only the toe is seamed (drawn); the pieces
    # are laid out apart from their soles and opened up the back of the leg, along lines that aren't drawn.)
    "socks": dict(make=socks, toe_room=0.0, layer=0, pulls=30, seams=dict(socks=True), trim=None, parts=("legs",), apart=True),
    # (Tops: one family, cut from the trunk and the arms; sewn at the sides and over the shoulders, its sleeves set in
    # round the armholes and sewn along their undersides.)
    "top": dict(make=top, layer=1, pulls=30, seams=dict(sides=True, shoulders=True, arms=True), trim=None, fall=0.35,
                parts=("torso", "arms", "legs"),
                fits=lambda F, P: held_from_top(P)),
    # (One-pieces: one family, a top's neck and sleeves and pants' legs in one cloth, lying on the body as a swimsuit
    # does, not hanging from the bust (a top's `fall`); seamed as a top is above and as pants are below, with a seam
    # down the middle behind; a base for each leg shape, as pants have.)
    "onepiece": dict(make=onepiece, layer=1, pulls=30, seams=dict(sides=True, shoulders=True, arms=True, inner_legs=True, back=True),
                     trim=None, parts=("torso", "arms", "legs"), fits=lambda F, P: held_from_top(P),
                     shaped=lambda cloth, F, shaped: leg_shaped(cloth, F, shaped)),
    # (Skirts: one family, a ring skirt for each of its `bases` (the spec's: its cuts), from the waist to the ankles.)
    "skirt": dict(make="skirt", layer=2, pulls=0, seams=dict(back=True, sides=0.0), trim=None),
    # (Dresses: one family, a top's bodice to the waist with a ring skirt sewn on for each of its `bases`, as skirts'.)
    "dress": dict(make="dress", layer=2, pulls=30, seams=dict(back=True, sides=True, shoulders=True, arms=True), trim=None, fall=0.35,
                  fits=lambda F, P: np.maximum(held_from_top(P), held_at_waist_seam(F, P))),
    # (Outerwear: one family, cut from the trunk, the arms and the neck down to the hips and hanging on from there
    # (`hung`); sewn as a top is, and down the middle in front, where it opens. Held at its shoulders as it settles:
    # its top is its collar. Its hoods, up and down, are pieces of its own beside it (`hood`: with_hoods).)
    "outer": dict(make=outer, layer=3, pulls=30, seams=dict(front=True, sides=0.0, shoulders=True, arms=True), trim=None, fall=0.15,
                  parts=("torso", "arms", "legs", "head"), hung=True, back_fall=0.12, coarse=True, keep=1.0, hood=True,
                  fits=lambda F, P: 1 - smoothstep(FIT_HOLD, 2 * FIT_HOLD, F.shoulder - P[:, 2])),
}
SOCK_TOE = 0.045  # metres back from the toes' tip a sock's toe seam runs across them
SHOE_TOP_FROM = 0.03  # metres over the floor a shoe's toe cap and laces start (its top, not its sides)
SHOE_TOE_CAP = 0.05  # metres back from the toes' tip a toe cap's seam runs across
SHOE_INSTEP = 0.008  # metres out from the foot's line (heel to big toe) the middle of its instep is
SHOE_LACES = 0.017  # metres either side of it a trainer's eyelets are…
SHOE_EYELETS = (0.072, 0.145, 6)  # …from and to (metres back from the toes' tip), and how many each side
SHOE_EYELET = 0.0028  # metres round an eyelet's ring (its hole 60% of that)
SHOE_LACE_WIDE = 0.0028  # metres either side of a lace's middle: a flat lace 5.6 mm wide
SHOE_FACING = 0.007  # metres either side of the row of eyelets a trainer's eyelet facing reaches
SHOE_TAB = 0.013  # metres either side of the back of the heel a trainer's heel tab reaches
SHOE_OUTSOLE = 0.006  # metres over its foot a moulded sole's outsole meets its midsole (a line round its side)
SHOE_HEEL_SEAT = 0.075  # metres forward of the back of the heel a sole's heel ends (a boot's stacked in layers)…
SHOE_STACK = 0.005  # …each layer this thick
SHOE_UPPER_FROM = 0.0065  # metres over the floor a trainer's panels' seams reach down to (just over a thick sole)
SOCK_SOLE = 0.012  # metres over the floor a sock's sole is laid out apart from the rest of it
SOCK_HEEL = 0.06  # metres forward from the back of the heel a sock's heel is knitted denser
OUTER_FLARE = 0.06  # metres further out outerwear hangs for each metre under its hips (tailor.carried_down's `angle`)
INSEAM_UP = 0.06  # metres over the crotch the seams down the legs run, to meet the one down the middle (the cloth spans the crotch above it)
DETAIL_SIZE, DETAIL_QUALITY = 2048, 92  # a garment's detail picture (detail.py): pixels across, and WebP quality
SMOOTH_ROUND = (0.015, 0.032)  # metres round the navel the skin is smoothed for cloth: all of it, then fading out
NIPPLE_ROUND = (0.006, 0.014)  # metres round a nipple's tip the skin is smoothed for cloth: all of it, then fading out
NIPPLE_SPAN, NAVEL_SPAN = 0.024, 0.02  # metres round a nipple's tip and the navel laid on the skin's curve round them
BRIDGE_WIDE, BRIDGE_CLOSE = 60, 15  # times the body's hollows are filled for cloth to span them (tailor.filled, taut `bridge`)
SKIRT_AROUND = 120  # points round a skirt's ring
DRESS_SEAM = 0.015  # metres over a dress's bodice's hem that its skirt is sewn on
PLEAT_POINTS = 6  # points round a skirt's ring for each of its pleats


# The fabrics (src/realistic-garments.json `fabrics`, all CC0): each read from its source's folder (`from`: Poly
# Haven, ambientCG, 3dtextures.me, TextureCan or cgbookcase) in `FABRICS_DATA`, else `_planning/Wanderworld asset
# packs/Fabrics` in this folder or any above it. Each is written as one picture, realistic-fabric-<name>, its three
# side by side (one asset file, not three: a package lists at most 256): its weave's light and dark in grey, about
# white, for the maker to colour (and where it's cut out, `cut`, how solid it is, as its alpha); its relief (an
# OpenGL normal map: a DirectX one, `normal: "directx"`, has its green turned over); its roughness in green, as glTF
# has it (src/kitfiles.js textureOf takes them apart).
FABRICS = {fabric["name"]: fabric for fabric in SPEC["fabrics"]}
FABRIC_SIZE = 512
FABRIC_LIGHT = 0.9  # how light a fabric's colour picture is on the whole (so the colour chosen comes through)
FABRIC_DEPTH = 0.9  # how much of its weave's own light and dark it keeps
# Each map's file, by what its name holds (lower case), the first that matches; a source's packed AO, roughness
# and metal picture (Poly Haven's arm) stands in for a roughness map, its green.
FABRIC_MAPS = {
    "colour": ("_color", "basecolor", "_diff_"),
    "normal": ("normalgl", "nor_gl", "normal_opengl", "_normal"),
    "rough": ("roughness", "_rough_", "_arm_"),
    "opacity": ("opacity", "_mask"),
}


def fabrics_dir():
    found = os.environ.get("FABRICS_DATA")
    if found and os.path.isdir(found):
        return found
    here = HERE
    while True:
        candidate = os.path.join(here, "_planning", "Wanderworld asset packs", "Fabrics")
        if os.path.isdir(candidate):
            return candidate
        up = os.path.dirname(here)
        if up == here:
            raise SystemExit("The fabrics not found: set FABRICS_DATA to the folder of the fabrics' sources")
        here = up


def fabric_map(folder, kind):
    """The file in `folder` that is a fabric's `kind` of map (FABRIC_MAPS), or None."""
    files = sorted(os.listdir(folder))
    for key in FABRIC_MAPS[kind]:
        for file in files:
            if key in file.lower() and file.lower().endswith((".jpg", ".png")):
                return os.path.join(folder, file)
    return None


def write_fabrics():
    source = fabrics_dir()

    def read(path):
        image = bpy.data.images.load(path)
        image.colorspace_settings.name = "Non-Color"
        image.scale(FABRIC_SIZE, FABRIC_SIZE)
        data = np.empty(FABRIC_SIZE * FABRIC_SIZE * 4, dtype=np.float32)
        image.pixels.foreach_get(data)
        bpy.data.images.remove(image)
        return data.reshape(FABRIC_SIZE, FABRIC_SIZE, 4)

    only = set(filter(None, os.environ.get("FABRICS_ONLY", "").split(",")))
    for name, fabric in FABRICS.items():
        if only and name not in only:
            continue
        where, theirs = fabric["from"]
        folder = os.path.join(source, where, theirs)
        found = {kind: fabric_map(folder, kind) for kind in FABRIC_MAPS}
        for kind in ("colour", "normal", "rough") + (("opacity",) if fabric.get("cut") else ()):
            if not found[kind]:
                raise SystemExit(f"fabric {name}: no {kind} map in {folder}")
        solid = read(found["opacity"])[:, :, 0] if fabric.get("cut") else np.ones((FABRIC_SIZE, FABRIC_SIZE), np.float32)
        grey = read(found["colour"])[:, :, :3] @ np.array([0.299, 0.587, 0.114])
        # (Its light and dark measured where it is cloth, not where it's cut away.)
        cloth = grey[solid > 0.5] if (solid > 0.5).any() else grey.ravel()
        # (A fabric's `contrast` keeps less of its weave's light and dark: a cotton twill from a denim's weave, its
        # white and indigo yarns one colour.)
        depth = FABRIC_DEPTH * fabric.get("contrast", 1)
        grey = np.clip(FABRIC_LIGHT + (grey - cloth.mean()) / max(cloth.std(), 1e-6) * 0.08 * depth, 0, 1)
        normal = read(found["normal"])[:, :, :3]
        if fabric.get("normal") == "directx":
            normal[:, :, 1] = 1 - normal[:, :, 1]
        rough = np.ones((FABRIC_SIZE, FABRIC_SIZE, 3), dtype=np.float32)
        rough[:, :, 1] = read(found["rough"])[:, :, 1 if "_arm_" in found["rough"].lower() else 0]
        rough[:, :, 2] = 0
        parts = [np.repeat(grey[:, :, None], 3, axis=2), normal, rough]
        if fabric.get("cut"):
            parts = [np.concatenate([part, (solid if i == 0 else np.ones_like(solid))[:, :, None]], axis=2) for i, part in enumerate(parts)]
        save_picture(f"realistic-fabric-{name}", np.concatenate(parts, axis=1), 88)
        log(f"fabric {name} ({where} {theirs}): roughness {rough[:, :, 1].mean():.2f} on the whole"
            + (f", {solid.mean():.0%} solid" if fabric.get("cut") else ""))


def write_landmarks(F):
    """The base shape's landmarks, as the maker cuts garments by them (src/realistic-cut.js; docs/GARMENTS.md):
    assets/models/realistic-landmarks.json, packed into the body's file. Blender's axes, metres."""
    r = lambda values: [round(float(v), 5) for v in values]
    marks = {
        "heights": {name: round(float(_landmark(F, name)), 5) for name in ("floor", "ankle", "knee", "crotch", "hips", "navel", "waist", "bust", "armpit", "shoulder")},
        "middle": {"z": r(F.heights[::2]), "y": r(F.middle_y[::2])},
        "legs": {"z": r(F.leg_heights), "x": r(F.leg_x), "y": r(F.leg_y)},
        "ridge": {"x": r(F.ridge_x), "y": r(F.ridge_y), "z": r(F.ridge_z)},
        # (The trunk's half width by height, which tells the arm from the trunk under the armpit, and the arm's line.)
        "sides": {"z": r(F.heights[::2]), "x": r(F.half[::2])},
        "arm": [r(point) for point in F.arm_line],
        # (The bust's furthest point forward, a nipple's tip: across, front to back, up. A bra's cups are drawn round it.)
        "bust": r([abs(F.bust[0]), F.bust[1], F.bust[2]]),
        # (The left foot's toes' tip and the back of its heel, on the floor: a shoe's top line is measured along it.)
        "foot": {"tip": r(F.feet[1.0][0]), "heel": r(F.feet[1.0][1])},
    }
    with open(os.path.join(MODELS, "realistic-landmarks.json"), "w", encoding="utf-8", newline="\n") as out:
        json.dump(marks, out, indent=1)
    log("wrote realistic-landmarks.json")


FIT_GROWS = {"relaxed": 0.06, "baggy": 0.14}  # how much bigger a garment's cloth is made before it settles, each fit
FIT_FRAMES = 100  # frames (24 a second) Blender's cloth simulation lets it settle over
FIT_HOLD = 0.03  # metres under its top a garment is held up by (a top's shoulders, a waistband), easing off over as far again
FIT_SEW = 0.002  # metres apart its panels' points along a seam are sewn together, for a fit's moves
FIT_TIGHT_REACH = 0.1  # metres in along its own normal a skin-tight garment's cloth looks for the skin under it
FIT_EDGE = 0.012  # metres from an opening (a cuff, the hem) the cloth is held a little, easing off over as far again…
FIT_EDGE_HOLD = 0.4  # …this much
FIT_TIGHT_NEAR = 0.0025  # metres further off the skin than its gap a skin-tight garment's cloth must be to be drawn in
FIT_JOIN = 0.03  # metres from a piece's edge another piece of the garment is sewn to it for its fits (a dress's skirt)
FIT_SMOOTH = 2  # times a fit's moves are evened out over the cloth: the simulation's jitter left its hems ragged


def held_from_top(points):
    """How much each of a garment's points is held up as it settles (`fits` in GARMENTS): within FIT_HOLD of its
    top, a top's or a dress's shoulders, a waistband, easing off over as far again."""
    return 1 - smoothstep(FIT_HOLD, 2 * FIT_HOLD, points[:, 2].max() - points[:, 2])


def held_at_waist_seam(F, points):
    """A dress held at its waist seam as it settles (`fits` in GARMENTS): within FIT_HOLD of where its skirt is sewn
    on, easing off over as far again. Grown, the skirt hung from the bodice's hem and pulled away from it, a gap at
    the waist."""
    built = SPEC["families"]["dress"]["built"]
    seam = _height(F, built.get("top", built.get("waist"))) + DRESS_SEAM / 2
    return 1 - smoothstep(FIT_HOLD / 2, FIT_HOLD, np.abs(points[:, 2] - seam))


def sewn_cloth(ob):
    """A garment's points (`ob`, its panels apart) sewn into one cloth: (its points, its edges, its triangles, each
    of the garment's points' sewn point, its joins), so its fits move both sides of a seam alike. A piece still
    apart after that (a dress's skirt, sewn on over the bodice's hem) is joined to the rest: each point on its edge
    to the nearest point of another piece within FIT_JOIN, `joins`, which the simulation sews (sewing springs) and
    the evening out crosses."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=FIT_SEW)
    bm.verts.index_update()
    sewn = np.array([v.co for v in bm.verts])
    edges = np.array([(e.verts[0].index, e.verts[1].index) for e in bm.edges])
    tris = [[v.index for v in f.verts] for f in bm.faces]
    rim = [v.index for v in bm.verts if v.is_boundary]
    bm.free()
    piece = np.arange(len(sewn))

    def root(i):
        while piece[i] != i:
            piece[i] = piece[piece[i]]
            i = piece[i]
        return i

    for a, b in edges:
        piece[root(a)] = root(b)
    piece = np.array([root(i) for i in range(len(sewn))])
    tree = KDTree(len(sewn))
    for i, p in enumerate(sewn):
        tree.insert(p, i)
    tree.balance()
    joins = []
    if len(set(piece.tolist())) > 1:
        for i in rim:
            for _, j, far in tree.find_range(sewn[i], FIT_JOIN):
                if piece[j] != piece[i]:
                    nearest = min((far, j) for _, j, far in tree.find_range(sewn[i], FIT_JOIN) if piece[j] != piece[i])
                    joins.append((i, nearest[1]))
                    break
    joins = np.array(joins, dtype=np.int64).reshape(-1, 2)
    one = np.array([tree.find(v.co)[1] for v in ob.data.vertices])
    return sewn, edges, tris, one, joins


def evened(moves, edges, passes=FIT_SMOOTH):
    """Moves on the sewn cloth, each evened out with its neighbours' `passes` times."""
    for _ in range(passes):
        total = np.zeros_like(moves)
        count = np.zeros(len(moves))
        np.add.at(total, edges[:, 0], moves[edges[:, 1]])
        np.add.at(total, edges[:, 1], moves[edges[:, 0]])
        np.add.at(count, edges[:, 0], 1)
        np.add.at(count, edges[:, 1], 1)
        moves = moves * 0.5 + total / np.maximum(count, 1)[:, None] * 0.5
    return moves


def normals_of(points, tris, body):
    """Each point's normal on the cloth its triangles make, turned to face away from the body (`body`, a
    tailor.Body): a skirt's rings face in, and let out along them it went in under the bodice."""
    mesh = bpy.data.meshes.new("fit-normals")
    mesh.from_pydata([tuple(p) for p in points], [], tris)
    mesh.update()
    normals = np.array([v.normal for v in mesh.vertices])
    bpy.data.meshes.remove(mesh)
    for i, p in enumerate(points):
        nearest = body.tree.find_nearest(Vector(p))[0]
        if nearest is not None and np.dot(normals[i], p - np.array(nearest)) < 0:
            normals[i] = -normals[i]
    return normals


def tight_moves(ob, body, clear):
    """How far each of a garment's points moves made skin-tight: in along its own normal onto the skin under it
    (`body`, the skin smoothed for cloth, tailor.Body), `clear` off it, so it follows under the bust and between
    the breasts where it was made to span them. Not sideways: a sleeve's underside is as near the side of the chest."""
    sewn, edges, tris, one, joins = sewn_cloth(ob)
    normals = normals_of(sewn, tris, body)
    moves = np.zeros_like(sewn)
    for i, (p, n) in enumerate(zip(sewn, normals)):
        location, facing, _, far = body.tree.ray_cast(Vector(p), Vector(-n), FIT_TIGHT_REACH)
        # (Only cloth standing off the skin: a dress's skirt sewn on a little out from its bodice stays out.)
        if location is not None and far > clear + FIT_TIGHT_NEAR:
            moves[i] = np.array(location) + np.array(facing) * clear - p
    moves = evened(moves, np.concatenate([edges, joins]))
    log(f"  made skin-tight: points moved {np.linalg.norm(moves, axis=1).mean() * 1000:.1f} mm on average, "
        f"{np.linalg.norm(moves, axis=1).max() * 1000:.1f} at most")
    return moves[one]


def settled_moves(ob, body, hold, grow):
    """How far each of a garment's points (`ob`) moves made looser: its panels sewn together, its cloth made `grow`
    bigger (Blender's shrinking, run backwards) and let settle on the body (`body`, the skin smoothed for cloth, a
    tailor.Body) by Blender's cloth simulation, colliding with itself. It's held where `hold` (each point's share,
    0 to 1) says, its top (a top's shoulders, a waistband), and its openings (a cuff, the hem) a little, FIT_EDGE_HOLD:
    the cloth hangs and folds where it can, falling from the bust, and what it has more of in length stacks above
    a cuff instead of sliding down over the hand. Let out evenly instead, it stood an even distance off the body
    all round, and a pair of shorts' legs passed through each other between the thighs. (A band that hugs, an
    elastic or a rib, the maker draws in.)"""
    scene = bpy.context.scene
    body_mesh = bpy.data.meshes.new("fit-body")
    body_mesh.from_pydata([tuple(p) for p in body.shape], [], [tuple(int(i) for i in t) for t in body.tris])
    body_mesh.update()
    skin = bpy.data.objects.new("fit-body", body_mesh)
    scene.collection.objects.link(skin)
    skin.modifiers.new("collision", "COLLISION")
    skin.collision.thickness_outer = 0.002
    skin.collision.cloth_friction = 5
    sewn, edges, tris, one, joins = sewn_cloth(ob)
    mesh = bpy.data.meshes.new("fit-cloth")
    mesh.from_pydata([tuple(p) for p in sewn], [tuple(int(i) for i in pair) for pair in joins], tris)
    mesh.update()
    sim = bpy.data.objects.new("fit-cloth", mesh)
    scene.collection.objects.link(sim)
    held = np.zeros(len(sewn))
    np.maximum.at(held, one, hold)
    # (Its openings: the edges of its faces, not where a piece is sewn on, `joins`.)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    sewn_on = set(joins.ravel().tolist())
    edge = [v.co.copy() for v in bm.verts if v.link_faces and v.is_boundary and v.index not in sewn_on]
    bm.free()
    pinned = held
    if edge:
        edges_near = KDTree(len(edge))
        for i, p in enumerate(edge):
            edges_near.insert(p, i)
        edges_near.balance()
        far = np.array([edges_near.find(v.co)[2] for v in mesh.vertices])
        pinned = np.maximum(held, FIT_EDGE_HOLD * (1 - smoothstep(FIT_EDGE, 2 * FIT_EDGE, far)))
    # (And where a piece is sewn on, a dress's waist seam, held where it's fitted: the skirt grown hung from it,
    # and its sewing springs let it pull away from the bodice, a gap at the waist.)
    if len(joins):
        pinned = pinned.copy()
        pinned[joins.ravel()] = 1
    group = sim.vertex_groups.new(name="hold")
    for i in np.nonzero(pinned > 0)[0]:
        group.add([int(i)], float(pinned[i]), "REPLACE")
    cloth = sim.modifiers.new("cloth", "CLOTH")
    settings = cloth.settings
    settings.quality = 10
    settings.mass = 0.3
    settings.tension_stiffness = 15
    settings.compression_stiffness = 4
    settings.shear_stiffness = 4
    settings.bending_stiffness = 0.01
    settings.air_damping = 2
    settings.vertex_group_mass = "hold"
    settings.shrink_min = -grow
    if len(joins):
        settings.use_sewing_springs = True
    cloth.collision_settings.distance_min = 0.002
    cloth.collision_settings.collision_quality = 4
    cloth.collision_settings.use_self_collision = True
    cloth.collision_settings.self_distance_min = 0.0025
    cloth.point_cache.frame_start, cloth.point_cache.frame_end = 1, FIT_FRAMES
    for frame in range(1, FIT_FRAMES + 1):
        scene.frame_set(frame)
    settled = np.array([v.co for v in sim.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices])
    scene.frame_set(1)
    moves = evened(settled - sewn, np.concatenate([edges, joins]))
    for thing in (sim, skin):
        data = thing.data
        bpy.data.objects.remove(thing)
        bpy.data.meshes.remove(data)
    log(f"  made {grow * 100:.0f}% bigger and settled: points moved {np.linalg.norm(moves, axis=1).mean() * 1000:.1f} mm "
        f"on average, {np.linalg.norm(moves, axis=1).max() * 1000:.1f} at most")
    return moves[one]


def _without_points(ob, dropped):
    """A copy of `ob` without its points `dropped` (and their faces), the rest in their order: a garment without
    its hoods, for its fits."""
    every = np.array([v.co for v in ob.data.vertices])
    kept = np.flatnonzero(~dropped)
    number = np.full(len(every), -1)
    number[kept] = np.arange(len(kept))
    faces = [[int(number[i]) for i in poly.vertices] for poly in ob.data.polygons if not dropped[list(poly.vertices)].any()]
    mesh = bpy.data.meshes.new(f"{ob.name}-core")
    mesh.from_pydata([tuple(p) for p in every[kept]], [], faces)
    mesh.update()
    core = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(core)
    return core


def make_clothes(C, joints, tails):
    """The garments (GARMENTS, `CLOTHES_ONLY=bra,panties` to make a few) and the character's own shirt and pants,
    each written as assets/models/realistic-cloth-<name>.glb: its cloth and its trim, bound to the pelvis (the
    maker weights it as the skin under it)."""
    skin = [(face, SKIN_TILES[C["tiles"][f]]) for f, face in enumerate(C["faces"]) if SLOTS[C["slots"][f]] in ("UDIM.Skin", "charmorph_censor")]
    # The skin smoothed for cloth to lie over, as a bra's cup or a top lies over it. The nipples and the navel:
    # each laid on the curve of the skin round it (tailor.bridged). A nipple's tip is the point of the chest that
    # stands furthest out of the curve of the skin round it (tailor.stands_out); the navel is where Figure finds
    # it. Between the legs: the skin smoothed over its neighbours, fading out at the edge (tailor.flattened).
    base = C["shape"]
    chest = base[(base[:, 2] > 1.15) & (base[:, 2] < 1.4) & (base[:, 1] < -0.03) & (base[:, 0] > 0.02) & (base[:, 0] < 0.15)]
    stands = np.array([tailor.stands_out(base, point) for point in chest])
    tip = chest[np.argmax(stands)]
    log(f"  the chest's most standing point {stands.max() * 1000:.1f} mm out of the curve round it")
    line = base[(np.abs(base[:, 0]) < 0.006) & (base[:, 1] < 0) & (base[:, 2] > 0.9) & (base[:, 2] < 1.2)]
    line = line[np.argsort(line[:, 2])]
    course = lambda z: np.interp(z, line[:, 2], line[:, 1])
    navel = line[np.argmax(line[:, 1] - (course(line[:, 2] - 0.02) + course(line[:, 2] + 0.02)) / 2)]
    smooth = base
    for centre, radius in ((tip, NIPPLE_SPAN), (tip * np.array([-1, 1, 1]), NIPPLE_SPAN), (navel, NAVEL_SPAN)):
        smooth = tailor.bridged(smooth, centre, radius)
    log(f"a nipple's tip at {tip[0]:.3f} across, {tip[2]:.3f} up, laid {np.linalg.norm(smooth - base, axis=1)[np.linalg.norm(base - tip, axis=1) < 0.004].max() * 1000:.1f} mm in; "
        f"the navel at {navel[2]:.3f} up, filled {np.linalg.norm(smooth - base, axis=1)[np.linalg.norm(base - navel, axis=1) < 0.004].max() * 1000:.1f} mm")
    middle = np.array([0.0, base[(np.abs(base[:, 0]) < 0.01) & (np.abs(base[:, 2] - CROTCH - 0.03) < 0.01), 1].min(), CROTCH + 0.03])
    marks = (1 - smoothstep(0.02, 0.045, np.linalg.norm(base - middle, axis=1))) * (base[:, 1] < 0.02)
    # (And round the navel, after it's laid on the curve round it: what was left of it showed through a top as a
    # dimple. Not round the nipples: smoothed, the breast sank there, and the nipple itself, under the cloth, then
    # pushed it out into a point in the maker.)
    marks = np.maximum(marks, (1 - smoothstep(SMOOTH_ROUND[0], SMOOTH_ROUND[1], np.linalg.norm(base - navel, axis=1))) * (base[:, 1] < 0))
    # (The nipples themselves, within NIPPLE_ROUND: what's left of them after they're laid on the breast's curve
    # stood out of a top as a point. Smoothed over no more than that, the breast keeps its shape.)
    for centre in (tip, tip * np.array([-1, 1, 1])):
        marks = np.maximum(marks, (1 - smoothstep(NIPPLE_ROUND[0], NIPPLE_ROUND[1], np.linalg.norm(base - centre, axis=1))) * (base[:, 1] < 0))
    faces = [face for face, _ in skin]
    smooth = tailor.flattened(smooth, faces, marks, passes=30)
    body = tailor.Body(smooth, faces, [part for _, part in skin], original=base)
    # (And the body smoothed all over, which fitted cloth spans the hollows of: tailor.taut `bridge`. Tops and
    # dresses span them wide; what's worn below follows the body closer.)
    bridges = {strength: tailor.Body(tailor.filled(smooth, faces, passes=strength), faces, [part for _, part in skin], finer=0)
               for strength in (BRIDGE_WIDE, BRIDGE_CLOSE)}
    shape = body.original  # (a garment's edges are drawn on the skin as it is)
    F = Figure(body, joints, C)
    coarse = tailor.Body(smooth, faces, [part for _, part in skin], finer=0, original=base)  # (the skin's own points: a dress's bodice)
    F.bust = np.array([abs(tip[0]), tip[1], tip[2]])  # (the bust as it is, not as smoothed for cloth)
    # (Each foot's toe and heel, front to back, and its sole's height: where a sock's toe seam and heel go.)
    sole = shape[(shape[:, 2] < 0.04) & (shape[:, 0] > 0.02)]
    F.skin = shape
    F.toe_y, F.heel_y, F.sole = float(sole[:, 1].min()), float(sole[:, 1].max()), float(shape[:, 2].min())
    low = shape[shape[:, 2] < 0.04]
    F.feet = {side: (low[side * low[:, 0] > 0.02][np.argmin(low[side * low[:, 0] > 0.02][:, 1])],
                     low[side * low[:, 0] > 0.02][np.argmax(low[side * low[:, 0] > 0.02][:, 1])]) for side in (1.0, -1.0)}
    write_landmarks(F)
    rig = make_rig(joints, tails)
    materials = [plain_material("cloth", (0.8, 0.8, 0.8, 1.0), 0.8), plain_material("trim", (0.7, 0.7, 0.7, 1.0), 0.8)]
    only = [name for name in os.environ.get("CLOTHES_ONLY", "").split(",") if name]
    parts = [part for _, part in skin]
    tents = {}

    def tent(fall, back=None):
        """The body with its front tented for a top that falls `fall` (tailor.tented), its hollows filled: made once a fall.
        With `back`, its back tented too, falling that much from the shoulder blades (outerwear: GARMENTS `back_fall`):
        tented as the front is, the body turned front to back."""
        if (fall, back) not in tents:
            shape_tented = tailor.tented(smooth, faces, parts, F.y_mid, F.shoulder + 0.05, F.hips - 0.06, fall)
            if back is not None:
                turned = np.array([1.0, -1.0, 1.0])
                shape_tented = tailor.tented(shape_tented * turned, faces, parts, lambda z: -F.y_mid(z), F.shoulder + 0.05, F.hips - 0.06, back) * turned
            tents[(fall, back)] = tailor.Body(tailor.filled(shape_tented, faces, passes=BRIDGE_WIDE), faces, parts, finer=0)
        return tents[(fall, back)]

    recipes = _details(F)

    def write_garment(file, name, cloth, layer, trim, keep=0.4):
        """A garment's cloth written as realistic-cloth-<file>.glb (`name` its family or garment), with its detail
        pictures: its hems, bands, seams and stitching on a second set of texture coordinates (detail.py). A family's
        are each of its style pictures, on the one layout, as realistic-cloth-<file>-<picture>-detail. The maker draws
        its edges' finishes; the edges it cuts are its own, so no thickness is given to the ones it was built with,
        which it cuts away."""
        ob = tailor.blender_object(cloth, f"realistic-cloth-{file}", materials, keep)
        pictures = _pictures(name)
        if pictures:
            detail.atlas(ob)
            for picture in pictures:
                save_picture(f"realistic-cloth-{file}-{picture}-detail", detail.bake(ob, recipes[f"{name}-{picture}"], DETAIL_SIZE), DETAIL_QUALITY)
        elif name in recipes:
            detail.atlas(ob)
            save_picture(f"realistic-cloth-{file}-detail", detail.bake(ob, recipes[name], DETAIL_SIZE), DETAIL_QUALITY)
        if trim is not None:
            tailor.edges_thick(ob, 0.0011 if layer else 0.0008)
        # (Its fits, a family's that has them: each point's move made skin-tight, relaxed and baggy, `_FIT_<FIT>`,
        # which the maker takes for a look's fit. Fitted is as it's made.)
        fits = GARMENTS.get(name, {}).get("fits")
        if fits:
            # (A hood isn't fitted with the rest (with_hoods): each of its points moves as the garment's nearest.)
            core, hooded = ob, None
            if "_HOOD" in ob.data.attributes:
                hood = np.zeros((len(ob.data.vertices), 3), dtype=np.float32)
                ob.data.attributes["_HOOD"].data.foreach_get("vector", hood.ravel())
                hooded = hood[:, 0] > 0.5
                core = _without_points(ob, hooded)
            points = np.array([v.co for v in core.data.vertices])
            moves = {"tight": tight_moves(core, body, LAYER_CLEAR[layer])}
            for fit, grow in FIT_GROWS.items():
                moves[fit] = settled_moves(core, body, fits(F, points), grow)  # (on the skin smoothed for cloth)
            if hooded is not None:
                every = np.array([v.co for v in ob.data.vertices])
                tree = KDTree(len(points))
                for i, p in enumerate(points):
                    tree.insert(p, i)
                tree.balance()
                nearest = np.array([tree.find(p)[1] if h else 0 for p, h in zip(every, hooded)])
                for fit, move in moves.items():
                    whole = np.zeros((len(every), 3))
                    whole[~hooded] = move
                    whole[hooded] = move[nearest[hooded]]
                    moves[fit] = whole
                data = core.data
                bpy.data.objects.remove(core)
                bpy.data.meshes.remove(data)
            for fit, move in moves.items():
                ob.data.attributes.new(f"_FIT_{fit.upper()}", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", move.ravel())
        skin_to(ob, rig, "pelvis")
        log(f"cloth {file}: {len(ob.data.vertices)} points, {len(ob.data.polygons)} faces")
        export(os.path.join(MODELS, f"realistic-cloth-{file}.glb"), [rig, ob], attributes=bool(fits))
        bpy.data.objects.remove(ob)

    for name, garment in GARMENTS.items():
        if only and name not in only:
            continue
        made_by, layer, pulls, seams, trim = (garment[key] for key in ("make", "layer", "pulls", "seams", "trim"))
        fall = garment.get("fall")
        clear = garment.get("clear", LAYER_CLEAR[layer])
        if made_by in ("skirt", "dress"):
            # (Each of the family's bases, its cuts: a skirt built from just over the waist to the ankles, as rings
            # round the trunk, flaring by an angle so a shorter cut keeps its shape; pleated ones finer round. A
            # dress's is sewn on over its bodice's hem, a little out from it: a waist seam. The bodice is cut from
            # the skin as it's made, a point a centimetre, not split finer: the cloth isn't made lighter after, so
            # the skirt keeps every ring, and the maker cuts the bodice's edges where it's worn.)
            family = SPEC["families"][name]
            built = family["built"]
            top, skirt_top, skirt_clear = None, _height(F, built.get("top", built.get("waist"))), clear
            if made_by == "dress":
                # (Its bodice seamed as a top is, and its skirt as a skirt is, each on its own: a flared skirt reaches
                # as far out as the arms hanging beside it, which the sleeves' seams would take it for.)
                top = tailor.tidy(tailor.cut(coarse, bodice(F, coarse.original), ("torso", "arms", "legs")))
                top = tailor.taut(top, body, clear, pulls, bridge=tent(fall))
                top = tailor.seamed(top, _seams(F, **seams))
                skirt_top, skirt_clear = skirt_top + DRESS_SEAM, clear + 0.0015
            for base, shaped in family["bases"].items():
                pleats = None
                if shaped.get("pleats"):
                    start, end = (_height(F, h) for h in shaped["open"])
                    pleats = (shaped["pleats"], shaped["depth"], start, end)
                cloth = tailor.ring_skirt(body, skirt_top, _height(F, built["hem"]), skirt_clear, angle=shaped["flare"],
                                          around=shaped["pleats"] * PLEAT_POINTS if pleats else SKIRT_AROUND, pleats=pleats,
                                          ease=0.0 if top else 0.004)
                cloth = tailor.seamed(cloth, _seams(F, **GARMENTS["skirt"]["seams"]))
                if top:
                    cloth = tailor.together(top, cloth)
                write_garment(f"{name}-{base}", name, cloth, layer, trim, keep=1.0)
            continue
        else:
            # (Outerwear is cut from the skin's own points, `coarse`, not split finer, and kept whole after
            # (GARMENTS `keep`), as a dress is: lightened, the rows it hangs in were thinned to one in four where
            # they run flat, and a top's front bulging over a waistband came through between them. One piece, the
            # largest, unless it's made in several: a sock on each foot.)
            skin_of = coarse if garment.get("coarse") else body
            cloth = tailor.tidy(tailor.cut(skin_of, made_by(F, skin_of.original), garment.get("parts", ("torso", "legs"))),
                                keep_largest=not garment.get("apart"))
            if garment.get("toe_room") is not None:
                cloth = toe_box(cloth, F, garment["toe_room"])
            bridge = tent(fall, garment.get("back_fall")) if fall is not None else bridges[BRIDGE_WIDE if pulls >= 25 else BRIDGE_CLOSE]
            made = cloth
            cloth = tailor.taut(copy.copy(cloth), body, clear, pulls, bridge=bridge)
            if garment.get("toe_room") is not None:
                cloth = toe_box_kept(cloth, made, clear)
            # (Outerwear: on down from its hem at the hips, hanging, to the family's `built` hem.)
            if garment.get("hung"):
                cloth = tailor.carried_down(cloth, body, _height(F, SPEC["families"][name]["built"]["hem"]), clear, angle=OUTER_FLARE)
            if trim is not None:
                cloth = tailor.hem(cloth, trim)
        # (Its seams cut through it as clean lines, where its pieces are sewn: the fabric is laid out piece by piece.)
        cloth = tailor.seamed(cloth, _seams(F, **seams))
        # (Outerwear's hoods, up and down, pieces of its own beside it: with_hoods.)
        if garment.get("hood"):
            head = coarse.original[np.unique(coarse.tris[coarse.tri_part == "head"].ravel())]
            head = head[head[:, 2] > joints["Head"][2] + HOOD_FROM]
            cloth = with_hoods(cloth, F, _chart_of(F, cloth, body), head, body)
        # (A family built once for each of its `bases`, each its shape made (`shaped`): pants' legs pushed out to each
        # leg shape, shoes' soles each thickness.)
        bases = SPEC["families"].get(name, {}).get("bases")
        if bases and garment.get("shaped"):
            for base, shaped in bases.items():
                write_garment(f"{name}-{base}", name, garment["shaped"](cloth, F, shaped), layer, trim, keep=garment.get("keep", 0.4))
            continue
        # (Its full detail kept where it's cut into narrow parts, a bra's straps: thinned, they fell apart in pieces.)
        write_garment(name, name, cloth, layer, trim, keep=garment.get("keep", 0.4))
    # The character's own shirt and pants (CC0, by Hope, made on this shape): made lighter for the browser, and
    # their texture coordinates set in metres.
    for name, (theirs, ratio) in {"tshirt": ("Shirt", 0.16), "joggers": ("Pants", 0.16)}.items():
        if only and name not in only:
            continue
        with bpy.data.libraries.load(os.path.join(DATA, "assets", f"{theirs}.blend")) as (_found, bring):
            bring.objects = [theirs]
        ob = bring.objects[0]
        bpy.context.scene.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        for other in bpy.context.scene.objects:
            other.select_set(other is ob)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.seams_from_islands()
        bpy.ops.object.mode_set(mode="OBJECT")
        modifier = ob.modifiers.new("lighter", "DECIMATE")
        modifier.ratio = ratio
        bpy.ops.object.modifier_apply(modifier="lighter")
        ob.data.materials.clear()
        ob.data.materials.append(materials[0])
        tailor.align_pieces(ob)
        ob.name = f"realistic-cloth-{name}"
        skin_to(ob, rig, "pelvis")
        log(f"cloth {name} (the character's own): {len(ob.data.vertices)} points, {len(ob.data.polygons)} faces")
        export(os.path.join(MODELS, f"realistic-cloth-{name}.glb"), [rig, ob])
        bpy.data.objects.remove(ob)
    bpy.data.objects.remove(rig)


# ── Fantasy parts: horns, tusks and a tail ──────────────────────────────────────────────────────────────
# Made here by ThatOneCan (CC0), as the rest of this file's parts are, and fitted to the base shape's head and hips:
# assets/models/realistic-parts.glb (make_parts), a mesh each, its material named as it is. The horns and tusks are
# bound whole to the Head, the tail to the pelvis: the maker hangs a chain of bones of its own along the tail's
# `centreline` (its extras: points from the root to the tip, glTF's axes). Each mesh's extras also say where it
# is rooted (`roots`, on the skin). And assets/textures/realistic/realistic-parts.webp: the horns' keratin and the
# tusks' ivory in grey, darker at the root, a strip each (PARTS_STRIPS), for the maker to tint by a colour.
# Places are the base shape's (metres; x across, y back, z up).

PARTS_STRIPS = ("horns-nubs", "horns-swept", "horns-ram", "horns-tall", "tusks")  # the picture's strips, left to right
PARTS_STRIP = (128, 512)  # a strip's width (round the part) and height (along it), in pixels
PARTS_MARGIN = 0.03  # of a strip's width left each side, so its neighbour never bleeds in
SKULL_MIDDLE = (0.0, 0.022, 1.635)  # where a horn's root is found from: the middle of the skull
HORN_SUNK = 0.009  # how far a horn's root goes on under the skin
HORN_CLEAR = 0.01  # how far its sides keep off the skin past the root (strand hair lies between)
HORN_COLOUR = (0.3, 0.24, 0.19, 1.0)  # linear; the picture darkens it at the root and the rings
TUSK_COLOUR = (0.8, 0.72, 0.55, 1.0)  # ivory, linear
TAIL_COLOUR = (0.55, 0.36, 0.3, 1.0)  # a skin's (the maker paints it the skin's own colour)

# Each horn style: where its root is on the skull (degrees round from the front to its own side, and up from level,
# from SKULL_MIDDLE), its radius at the root and the tip, its rings (how many, how deep of its radius, how far they
# lean), its cross-section (`squash`: its depth over its width; `keel`: how far to a rounded triangle, flat to the
# head), how many points round it (and at most along it: `along`), and its line from the root: (out to its side, up, back) in metres.
HORN_STYLES = {
    # Short nubs, at the top of the forehead, leaning up and back.
    "nubs": dict(at=(20, 36), r=(0.0135, 0.0042), rings=4, depth=0.05, lean=0.12, squash=0.92, keel=0.0, around=14, taper=1.2, along=26,
                 line=[(0, 0, 0), (0.003, 0.009, -0.003), (0.006, 0.017, -0.001), (0.008, 0.023, 0.004)]),
    # Swept back over the skull from the top of the forehead, the tips turning up past the back of the head.
    "swept": dict(at=(22, 40), r=(0.015, 0.0026), rings=11, depth=0.05, lean=0.18, squash=0.84, keel=0.05, around=14, taper=1.1,
                  line=[(0, 0, 0), (0.003, 0.014, 0.003), (0.008, 0.029, 0.012), (0.014, 0.05, 0.03), (0.02, 0.063, 0.06), (0.027, 0.069, 0.1),
                        (0.034, 0.07, 0.14), (0.04, 0.071, 0.18), (0.044, 0.081, 0.21), (0.046, 0.095, 0.23)]),
    # A ram's curl: from over the temple up, back and out, down behind the ear and forward under it, its tip in front
    # of the ear. A spiral round a point over the ear's middle (`curl`: how far over it, the turns, its last radius
    # over its first, and how far out to its side it moves over its first stretch, then on to the tip).
    "ram": dict(at=(66, 42), r=(0.02, 0.004), rings=12, depth=0.06, lean=0.25, squash=0.8, keel=0.1, around=14, taper=0.75,
                curl=dict(over=0.022, turns=0.95, ratio=0.42, out=(0.062, 0.014))),
    # Tall: rising from the top of the forehead, curving gently back, the tips leaning in.
    "tall": dict(at=(22, 42), r=(0.017, 0.0028), rings=12, depth=0.05, lean=0.15, squash=0.88, keel=0.03, around=14, taper=0.95,
                 line=[(0, 0, 0), (0.004, 0.025, -0.008), (0.01, 0.075, 0.004), (0.016, 0.125, 0.022), (0.016, 0.17, 0.048), (0.010, 0.205, 0.08)]),
}
HORN_RINGS_TO = 0.82  # how far along a horn its rings reach (they fade out before the tip)

# Each tusk style: how far over the parting of the lips it rises, its radius at its thickest and the tip, and how far
# forward of upright it leans where it comes out of the lower lip (degrees: a thicker one has further to come forward
# to clear the upper lip).
TUSK_STYLES = {"small": (0.013, 0.0042, 0.0011, 56), "large": (0.024, 0.0062, 0.0014, 64)}
TUSK_IN = 0.8  # how far out a tusk stands, of the mouth's half width: by its corner
TUSK_FROM = 0.002  # how far under the parting of the lips it comes out of the lower lip
TUSK_TIP = -6  # how far forward of upright it leans at its tip (degrees: a little back)
TUSK_ROOT = 0.018  # how far its root runs on into the lower lip and the jaw behind it
TUSK_NECK = 0.7  # how thick it is where it comes out of the lip, of its thickest

TAIL_AT = 0.965  # the tail's root: the height of the sacrum, just over the cleft of the buttocks
TAIL_SUNK = 0.014  # how far its root goes on into the body
# Its line from the root: (to the left, back, up) in metres, about 0.8 m long with its spade, its tip at the height of
# the middle of the calf.
TAIL_LINE = [(0, 0, 0), (0, 0.045, -0.012), (0, 0.1, -0.055), (0.0, 0.14, -0.12), (0.006, 0.162, -0.22), (0.016, 0.172, -0.33),
             (0.03, 0.176, -0.44), (0.046, 0.186, -0.53), (0.058, 0.204, -0.585), (0.066, 0.228, -0.612), (0.07, 0.252, -0.616)]
TAIL_R = (0.019, 0.0052)  # its radius at the root and at the spade
TAIL_SPADE = (0.062, 0.026, 0.0042)  # the spade: its length, half width and half thickness
TAIL_CENTRELINE = 10  # the points given for its bones


def _smooth_line(points, n):
    """`n` points evenly spaced along a smooth curve through `points` (Catmull-Rom)."""
    pts = np.asarray(points, dtype=np.float64)
    dense = []
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        p0 = pts[i - 1] if i > 0 else a - (b - a)
        p3 = pts[i + 2] if i + 2 < len(pts) else b + (b - a)
        for t in np.linspace(0, 1, 32, endpoint=False):
            dense.append(0.5 * (2 * a + (-p0 + b) * t + (2 * p0 - 5 * a + 4 * b - p3) * t * t + (-p0 + 3 * a - 3 * b + p3) * t**3))
    dense.append(pts[-1])
    dense = np.array(dense)
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(dense, axis=0), axis=1))])
    return np.stack([np.interp(np.linspace(0, s[-1], n), s, dense[:, i]) for i in range(pts.shape[1])], axis=1)


def _along(line):
    """How far along `line` each of its points is, of its length (0 to 1)."""
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    return s / s[-1]


def _frames(line, side):
    """A frame at each point of a line that doesn't twist along it: (tangents, sides, normals), the first side as
    near `side` as the line allows."""
    T = np.gradient(line, axis=0)
    T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-12)
    S = np.zeros_like(line)
    s = np.asarray(side, dtype=np.float64)
    for i in range(len(line)):
        s = s - T[i] * (s @ T[i])
        s /= max(np.linalg.norm(s), 1e-12)
        S[i] = s
    return T, S, np.cross(T, S)


def _tube(line, radius, side, around, squash=1.0, keel=0.0, groove=None, along=None):
    """A closed tube round `line`: a ring of `around` points at each of its points (`radius` each; `squash` its
    depth over its width; `keel` towards a rounded triangle, its point to `side`), less `groove` (a share of the
    radius at each ring's each point), capped at its start and closed to a point at its end. Returns (points,
    faces, uvs): uvs per face corner, u once round (0 to 1), v along (0 at the start, 1 at the tip; or `along`,
    each ring's own)."""
    T, S, N = _frames(line, side)
    n = len(line)
    angle = 2 * np.pi * np.arange(around) / around
    r = radius[:, None] * (1 + keel * np.cos(3 * angle))[None, :] * (1 - (0 if groove is None else groove))
    squash = np.broadcast_to(np.asarray(squash, dtype=np.float64), (n,))[:, None]
    ring = np.cos(angle)[None, :, None] * S[:, None, :] + (squash * np.sin(angle)[None, :])[:, :, None] * N[:, None, :]
    points = list((line[:, None, :] + ring * r[:, :, None]).reshape(-1, 3))
    v = _along(line) if along is None else along
    faces, uvs = [], []
    for i in range(n - 1):
        for j in range(around):
            k = (j + 1) % around
            faces.append((i * around + j, i * around + k, (i + 1) * around + k, (i + 1) * around + j))
            uvs += [(j / around, v[i]), ((j + 1) / around, v[i]), ((j + 1) / around, v[i + 1]), (j / around, v[i + 1])]
    tip = len(points)
    points.append(line[-1] + T[-1] * radius[-1] * 0.6)
    start = len(points)
    points.append(line[0] - T[0] * radius[0] * 0.3)
    for j in range(around):
        k = (j + 1) % around
        faces.append(((n - 1) * around + j, (n - 1) * around + k, tip))
        uvs += [(j / around, 1.0), ((j + 1) / around, 1.0), ((j + 0.5) / around, 1.0)]
        faces.append((start, k, j))
        uvs += [((j + 0.5) / around, 0.0), ((j + 1) / around, 0.0), (j / around, 0.0)]
    return np.array(points), faces, uvs


def _mirrored(points, faces, uvs):
    """A part and its mirror image across the body's middle, as one."""
    count = len(points)
    other = points * np.array([-1.0, 1.0, 1.0])
    flipped, at = [], 0
    for face in faces:
        corners = uvs[at : at + len(face)]
        at += len(face)
        flipped.append((tuple(i + count for i in reversed(face)), list(reversed(corners))))
    return (np.concatenate([points, other]), list(faces) + [face for face, _ in flipped], list(uvs) + [uv for _, corners in flipped for uv in corners])


def _in_strip(uvs, name):
    """A part's uvs (u round it, 0 to 1) laid into its strip of realistic-parts.webp."""
    at = PARTS_STRIPS.index(name)
    return [((at + PARTS_MARGIN + (1 - 2 * PARTS_MARGIN) * u) / len(PARTS_STRIPS), v) for u, v in uvs]


class _Skin:
    """The base shape's skin, to measure the parts against: rays, nearest points, and which side of it a point is."""

    def __init__(self, C):
        from mathutils.bvhtree import BVHTree

        shape = C["shape"]
        tris = []
        for f, face in enumerate(C["faces"]):
            if SLOTS[C["slots"][f]] in ("UDIM.Skin", "charmorph_censor"):
                tris += [(face[0], face[k], face[k + 1]) for k in range(1, len(face) - 1)]
        self.tree = BVHTree.FromPolygons([Vector(p) for p in shape], tris)

    def ray(self, origin, direction):
        """Where a ray from `origin` first meets the skin, and the skin's normal there."""
        hit, normal, _i, _d = self.tree.ray_cast(Vector(origin), Vector(direction).normalized(), 3.0)
        if hit is None:
            raise SystemExit(f"no skin from {origin} towards {direction}")
        return np.array(hit), np.array(normal)

    def off(self, points):
        """How far each point is off the skin: less than 0 under it."""
        out = np.empty(len(points))
        for i, p in enumerate(points):
            hit, normal, _i, d = self.tree.find_nearest(Vector(p))
            out[i] = d if (np.asarray(p) - np.array(hit)) @ np.array(normal) >= 0 else -d
        return out

    def nearest(self, point):
        hit, normal, _i, d = self.tree.find_nearest(Vector(point))
        return np.array(hit), np.array(normal), d


def _ring_phase(style, m, t, angle):
    """Where in its rings each point of a horn is (a ring each whole number), at `m` (its spacing along it, made in
    _horn), `t` (how far along, 0 to 1) and `angle` (round it): each ring leaning, and a little uneven."""
    phase = style["rings"] * m[:, None] + style["lean"] * np.cos(angle)[None, :] + 0.06 * np.sin(3 * angle[None, :] + 1.7 * m[:, None] * style["rings"])
    phase += 0.1 * np.sin(2.3 * m[:, None] * style["rings"] + 0.7)
    return phase


def _groove(style, phase, t, begin, sharp=2):
    """How deep in a groove between two rings each point is (0 to 1): narrow grooves between rounded rings, each
    ring its own depth; none at the root (coming in from it to `begin` along, and as far again) or towards the tip."""
    ring = np.floor(phase)
    each = 0.7 + 0.6 * np.abs(np.sin(ring * 12.9898 + 4.1) * 43758.5453 % 1.0)
    fade = smoothstep(begin, begin * 2.2, t) * smoothstep(HORN_RINGS_TO + 0.06, HORN_RINGS_TO - 0.12, t)
    return (0.5 + 0.5 * np.cos(2 * np.pi * phase)) ** sharp * each * fade[:, None]


def _horn(style, skin, name, ear):
    """One horn of a style, on the avatar's left: (points, faces, uvs, its root on the skin, its picture's grooves
    as a function of (v, u))."""
    r_round, r_up = np.radians(style["at"])
    direction = np.array([np.sin(r_round) * np.cos(r_up), -np.cos(r_round) * np.cos(r_up), np.sin(r_up)])
    middle = np.array(SKULL_MIDDLE)
    root, normal = skin.ray(middle + direction * 0.3, -direction)
    side, up, back = np.array([1.0, 0, 0]), np.array([0, 0, 1.0]), np.array([0, 1.0, 0])
    if "curl" in style:
        c = style["curl"]
        centre = np.array([0.0, ear[1], ear[2] + c["over"]])
        start = root - centre
        r_first = np.hypot(start[1], start[2])
        a0 = np.arctan2(start[2], start[1])
        u = np.linspace(0, 1, 24) * 0.97 + 0.03
        a = a0 - 2 * np.pi * c["turns"] * u  # (over the top to the back, down and forward)
        rad = r_first * c["ratio"] ** u
        x = root[0] + c["out"][0] * smoothstep(0.0, 0.3, u) ** 0.7 + c["out"][1] * u
        points = [root - normal * HORN_SUNK, root, root + normal * 0.012] + [np.array([x[i], centre[1] + np.cos(a[i]) * rad[i], centre[2] + np.sin(a[i]) * rad[i]]) for i in range(2, 24)]
    else:
        points = [root + side * o + up * u + back * b for o, u, b in style["line"]]
        # (Its root goes on under the skin the way it leaves it: bent there, it folded into a knob.)
        leaves = (points[1] - root) / np.linalg.norm(points[1] - root)
        points = [root - leaves * HORN_SUNK / max(leaves @ normal, 0.5)] + points
    dense = _smooth_line(points, 600)
    t = _along(dense)
    length = np.linalg.norm(np.diff(dense, axis=0), axis=1).sum()
    sunk = HORN_SUNK / length
    r0, r1 = style["r"]
    radius = r1 + (r0 - r1) * (1 - t) ** style["taper"]
    radius *= 1 + 0.06 * np.exp(-np.maximum(t - sunk, 0) * length / 0.015)  # (flared where it leaves the skin)
    begin = sunk + 0.012 / length  # (its rings start a little past the skin)
    # (Kept off the skin past the root, pushed out where it would come too near: its sides clear of the skin from
    # where it leaves it, and further on by HORN_CLEAR. Each push is spread smoothly along it, a little at a time:
    # pushed point by point, it bent sharply where the pushing began.)
    from_root = (t - sunk) * length
    past = from_root > 0
    designed = dense.copy()
    hold = smoothstep(0.008, 0.05, from_root)  # (its root stays where it is, and bends away from there)
    spread = np.exp(-0.5 * (np.arange(-150, 151) / 50.0) ** 2)
    spread /= spread.sum()
    for _ in range(40):
        push = np.zeros_like(dense)
        for i in np.flatnonzero(from_root > 0.02):
            hit, n, d = skin.nearest(dense[i])
            want = radius[i] * (0.4 + 0.6 * smoothstep(0.02, 0.07, from_root[i])) + HORN_CLEAR * smoothstep(0.04, 0.1, from_root[i])
            away = dense[i] - hit
            inside = away @ n < 0
            if inside or d < want:
                # (Straight away from the skin's nearest point; along its normal only from under it. A thin part, an
                # ear, has normals every way, and pushing along them crumpled the horn.)
                push[i] = (n if inside or d < 1e-6 else away / d) * (want + (d if inside else -d))
        if not push.any():
            break
        smooth = np.stack([np.convolve(np.pad(push[:, c], 150, mode="edge"), spread, mode="valid") for c in range(3)], axis=1)
        dense += smooth * 1.5 * hold[:, None]
    # (Its root then runs on into the skin from where it leaves it, turned halfway to straight in, deep enough that
    # its end is HORN_SUNK under the skin all round.)
    first = int(np.searchsorted(from_root, 0.006))
    leaves = dense[first + 8] - dense[first]
    leaves /= np.linalg.norm(leaves)
    inward = leaves + normal * 1.5
    inward /= np.linalg.norm(inward)
    slant = inward @ normal
    under = (HORN_SUNK + r0 * np.sqrt(1 - slant**2)) / slant
    dense[:first] = dense[first] - inward[None, :] * np.linspace(under, 0, first, endpoint=False)[:, None]
    # (Points along it as far apart as it is thick: closer towards the tip, about four to each ring.)
    m_dense = np.concatenate([[0.0], np.cumsum(np.diff(t) / (radius[1:] + 0.01))])
    ringed = (np.interp(HORN_RINGS_TO, t, m_dense) - np.interp(sunk, t, m_dense)) / m_dense[-1]
    count = min(int(np.ceil(5 * style["rings"] / ringed)) + 4, style.get("along", 999))
    m = np.linspace(0, m_dense[-1], count)
    line = np.stack([np.interp(m, m_dense, dense[:, i]) for i in range(3)], axis=1)
    ts = np.interp(m, m_dense, t)
    rs = np.interp(m, m_dense, radius)
    spacing = lambda tt: (np.interp(tt, t, m_dense) - np.interp(sunk, t, m_dense)) / (np.interp(HORN_RINGS_TO, t, m_dense) - np.interp(sunk, t, m_dense))
    angle = 2 * np.pi * np.arange(style["around"]) / style["around"]
    groove = style["depth"] * _groove(style, _ring_phase(style, spacing(ts), ts, angle), ts, begin)
    # (Each ring's v is how far along the horn it is, as the picture's grooves are drawn by it.)
    verts, faces, uvs = _tube(line, rs, side, style["around"], style["squash"], style["keel"], groove, along=ts)
    showing = int((skin.off(verts[: style["around"]]) > 0).sum())  # (its root's end out of the skin: none, rightly)
    # (In the picture the grooves are narrower, and fine growth lines run between them.)
    def grooves(v, u):
        phase = _ring_phase(style, spacing(v), v, 2 * np.pi * u)
        return np.clip(_groove(style, phase, v, begin, 6) + 0.35 * _groove(style, phase * 4 + 0.5, v, begin, 4), 0, 1)
    clear = skin.off(line[(ts - sunk) * length > 0.06]) - rs[(ts - sunk) * length > 0.06]
    log(f"  {name}: root {root[0]:.3f} across, {root[1]:.3f} back, {root[2]:.3f} up; {length * 100:.1f} cm, {count} rings of points, "
        f"at least {clear.min() * 1000 if len(clear) else 0:.1f} mm off the skin from 6 cm along, pushed out up to "
        f"{np.linalg.norm(dense - designed, axis=1)[from_root > 0].max() * 1000:.0f} mm; {showing} points of its root's end out of the skin")
    return verts, faces, uvs, root, grooves


def _tusk(style, face, skin):
    """One tusk, on the avatar's left: rooted in the lower jaw by the mouth's corner, it comes out of the lower lip
    leaning forward, and curves up to stand nearly upright in front of the upper lip. (points, faces, uvs, where it
    comes out of the lip)."""
    rise, r0, r1, lean0 = TUSK_STYLES[style]
    x = face["wide"] * TUSK_IN
    z = face["mouth"]
    front = lambda xx, zz: skin.ray((xx, -0.5, zz), (0, 1, 0))[0][1]
    # (Its line: from TUSK_FROM under the parting, turning from its lean there to TUSK_TIP.)
    count = 22
    lean = np.radians(TUSK_TIP + (lean0 - TUSK_TIP) * (1 - np.linspace(0, 1, count)) ** 1.4)
    step = (rise + TUSK_FROM) / np.cos(lean).sum()
    line = np.zeros((count, 3))
    line[:, 1] = -np.cumsum(np.sin(lean)) * step
    line[:, 2] = np.cumsum(np.cos(lean)) * step
    line[:, 0] = x + 0.0025 * np.linspace(0, 1, count) ** 2
    line[:, 2] += z - TUSK_FROM - line[0, 2]
    t = _along(line)
    # (Thickest a quarter of the way up, narrower to its neck where it comes out of the lip, as a tooth is.)
    radius = (r1 + (r0 - r1) * (1 - t**1.6)) * (TUSK_NECK + (1 - TUSK_NECK) * smoothstep(0.0, 0.3, t))
    # (Put as far forward as keeps all of it over the parting in front of the upper lip, by a little.)
    over = line[:, 2] > z + 0.0015
    gaps = [front(p[0], p[2]) - (p[1] + r * 0.88 + 0.0006) for p, r in zip(line[over], radius[over])]
    line[:, 1] += min(gaps)
    # (Its root: on the way it starts, down and back, into the lower lip and the jaw behind it: it comes out of the
    # top of the lower lip as a tooth does out of the gum.)
    way = line[1] - line[0]
    way /= np.linalg.norm(way)
    root = line[0] - way[None, :] * np.linspace(TUSK_ROOT, 0, 7, endpoint=False)[:, None]
    line = np.concatenate([root, line])
    radius = np.concatenate([np.full(7, radius[0]), radius])
    out = next(p for p in line if p[1] < front(p[0], p[2]))  # (where it comes out of the lip)
    verts, faces, uvs = _tube(line, radius, (1.0, 0, 0), 14, squash=0.86)
    # (Checked: none of its root seen from the front, the side, below or above, the skin in the way; and none of
    # it over the parting under the skin.)
    views = [np.array(d) / np.linalg.norm(d) for d in ((0, -1, 0), (1, -1, 0), (1, 0, 0), (1, -1, -1), (0, -1, -1), (0.5, -1, 0.6))]
    seen = lambda p: any(skin.tree.ray_cast(Vector(p + d * 1e-4), Vector(d), 1.0)[0] is None for d in views)
    rooted = verts[: 14 * 7]
    showing = [sum(1 for p in rooted[ring * 14 : ring * 14 + 14] if seen(p)) for ring in range(7)]
    above = verts[:, 2] > z + 0.003
    log(f"  tusks {style}: out of the lower lip at {out[0]:.3f} across, {out[1]:.3f} forward, {out[2]:.3f} up; {rise * 100:.1f} cm over "
        f"the parting; its root's points seen, ring by ring from its end: {showing}; "
        f"{int((skin.off(verts[above]) < 0).sum())} over the parting under the skin")
    return verts, faces, uvs, out


def _spade(end, tangent, wide):
    """The tail's spade: flat, barbed back towards the tail, pointed, its edge thin and its middle thicker. (points,
    faces, uvs, its tip)."""
    length, half, thick = TAIL_SPADE
    # Its outline's one half, (along, across) from its neck, of its length and half width, round by its barb to its
    # point; mirrored for the other.
    half_line = _smooth_line([(0.0, 0.17), (0.09, 0.37), (0.06, 0.7), (-0.06, 1.0), (0.09, 0.96), (0.31, 0.78), (0.55, 0.48),
                              (0.8, 0.2), (1.0, 0.0)], 22) * [length, half]
    outline = np.concatenate([half_line, (half_line * [1, -1])[-2:0:-1]])
    centre = np.array([length * 0.36, 0.0])
    T = tangent / np.linalg.norm(tangent)
    W = wide - T * (wide @ T)
    W /= np.linalg.norm(W)
    H = np.cross(T, W)
    rings = 6
    points, faces = [], []
    count = len(outline)
    for side in (1, -1):
        first = len(points)
        for k in range(rings):
            s = k / rings
            height = 0.0008 + (thick - 0.0008) * np.sqrt(1 - (1 - s) ** 2)
            for a, b in centre + (outline - centre) * (1 - s):
                points.append(end + T * a + W * b + H * height * side)
        points.append(end + T * centre[0] + H * thick * side)
        apex = len(points) - 1
        for k in range(rings - 1):
            for j in range(count):
                jj = (j + 1) % count
                quad = (first + k * count + j, first + k * count + jj, first + (k + 1) * count + jj, first + (k + 1) * count + j)
                faces.append(quad if side > 0 else tuple(reversed(quad)))
        for j in range(count):
            jj = (j + 1) % count
            tri = (first + (rings - 1) * count + j, first + (rings - 1) * count + jj, apex)
            faces.append(tri if side > 0 else tuple(reversed(tri)))
    # (Its edge: the top's outline and the bottom's, joined.)
    below = len(points) // 2
    for j in range(count):
        jj = (j + 1) % count
        faces.append((jj, j, below + j, below + jj))
    faces = [tuple(reversed(face)) for face in faces]  # (each face out: the outline runs clockwise)
    # (Its uvs: the tail's last, all over: the maker colours it as the tail.)
    corners = [(0.5, 1.0)] * sum(len(face) for face in faces)
    return np.array(points), faces, corners, end + T * length


def _tail(skin):
    """The tail: from the sacrum back and down, hanging behind the legs, to a spade. (points, faces, uvs, its root,
    its centreline from the root on the skin to the spade's tip)."""
    root, _normal = skin.ray((0.0, 0.6, TAIL_AT), (0, -1, 0))
    points = [root + np.array([0.0, -TAIL_SUNK, 0.004])] + [root + np.array(offset) for offset in TAIL_LINE]
    dense = _smooth_line(points, 800)
    t = _along(dense)
    length = np.linalg.norm(np.diff(dense, axis=0), axis=1).sum()
    sunk = TAIL_SUNK / length
    end_t = 1 - 0.015 / length  # (the tube runs on into the spade's neck, as a ridge down its middle)
    radius = TAIL_R[1] + (TAIL_R[0] - TAIL_R[1]) * (1 - t) ** 1.5
    radius *= 1 + 0.35 * np.exp(-np.maximum(t - sunk, 0) * length / 0.02)
    radius *= 1 - 0.45 * smoothstep(end_t - 0.03, 1.0, t)
    m_dense = np.concatenate([[0.0], np.cumsum(np.diff(t) / (radius[1:] + 0.012))])
    m = np.linspace(0, m_dense[-1], 100)
    line = np.stack([np.interp(m, m_dense, dense[:, i]) for i in range(3)], axis=1)
    rs = np.interp(m, m_dense, radius)
    verts, faces, uvs = _tube(line, rs, (1.0, 0, 0), 14)
    tangent = dense[-1] - dense[-40]
    end = dense[np.searchsorted(t, end_t)]
    spade, spade_faces, spade_uvs, tip = _spade(end, tangent, np.array([0.3, 0.0, 1.0]))  # (upright, seen whole from the side)
    faces += [tuple(i + len(verts) for i in face) for face in spade_faces]
    uvs += spade_uvs
    verts = np.concatenate([verts, spade])
    # (Its line for the maker's bones: from where it leaves the skin to the spade's tip, evenly spaced.)
    on = dense[t >= sunk]
    centreline = _smooth_line(np.concatenate([on[:: max(1, len(on) // 40)], [on[-1], tip]]), TAIL_CENTRELINE)
    keep = np.linalg.norm(verts - root, axis=1) > 0.05
    log(f"  tail: root {root[1]:.3f} back, {root[2]:.3f} up; {(length - TAIL_SUNK + TAIL_SPADE[0] - 0.015) * 100:.0f} cm; at least "
        f"{skin.off(verts[keep]).min() * 1000:.0f} mm off the skin past its root, its tip at {tip[2]:.2f} up, {tip[1]:.2f} back")
    return verts, faces, uvs, root, centreline


def parts_picture(grooves):
    """realistic-parts.webp: each horn style's keratin and the tusks' ivory, in grey (a strip each, PARTS_STRIPS):
    darker at the root and paler to the tip, with a fine grain along it and the rings' grooves darker."""
    wide, tall = PARTS_STRIP
    rng = np.random.default_rng(5)
    v = (np.arange(tall) + 0.5) / tall
    u = (np.arange(wide) + 0.5) / wide
    strips = []
    for name in PARTS_STRIPS:
        # (A grain along it: noise stretched along its length, wrapped round it.)
        coarse = rng.normal(size=(24, wide))
        grain = np.stack([np.interp(v, np.linspace(0, 1, 24), coarse[:, i]) for i in range(wide)], axis=1)
        grain = (grain + np.roll(grain, 1, axis=1) + np.roll(grain, -1, axis=1)) / 3
        grain /= grain.std()
        fine = rng.normal(size=(tall, wide))
        fine = (fine + np.roll(fine, 1, axis=0) + np.roll(fine, -1, axis=0) + np.roll(fine, 2, axis=0)) / 4
        fine /= fine.std()
        if name == "tusks":
            grey = 0.97 - 0.2 * (1 - smoothstep(0.0, 0.45, v))[:, None] + 0.025 * np.sin(v * 2 * np.pi * 9)[:, None] * (v < 0.7)[:, None]
            grey = grey * (1 + 0.025 * grain + 0.012 * fine)
        else:
            grey = 0.55 + 0.45 * smoothstep(0.02, 1.0, v) ** 1.15
            grey = grey[:, None] * (1 - 0.32 * grooves[name](v, (u - PARTS_MARGIN) / (1 - 2 * PARTS_MARGIN))) * (1 + 0.07 * grain + 0.025 * fine)
        strips.append(np.clip(grey, 0, 1))
    grey = np.concatenate(strips, axis=1)
    save_picture("realistic-parts", np.repeat(grey[:, :, None], 3, axis=2).astype(np.float32), 88)
    log(f"wrote realistic-parts.webp: {grey.shape[1]} x {grey.shape[0]}")


def make_parts(C, joints, tails):
    """The fantasy parts, written as assets/models/realistic-parts.glb, and their picture (parts_picture)."""
    skin = _Skin(C)
    rig = make_rig(joints, tails)
    made, grooves = [], {}
    # (The left ear's middle, which a ram's curl turns round: the head's skin furthest out to its side, at the ear.)
    shape = C["shape"]
    out = shape[(shape[:, 2] > 1.55) & (shape[:, 2] < 1.67) & (shape[:, 1] > -0.02) & (shape[:, 1] < 0.1)]
    ear = out[out[:, 0] > np.quantile(out[:, 0], 0.97)].mean(axis=0)
    log(f"  the ear's middle: {ear[0]:.3f} across, {ear[1]:.3f} back, {ear[2]:.3f} up")

    def add(name, verts, faces, uvs, bone, colour, roughness, roots, **extras):
        ob = new_mesh(name, verts, faces, loop_uvs=uvs, materials=[plain_material(name, colour, roughness)])
        ob["roots"] = [to_gltf(root) for root in roots]
        for key, value in extras.items():
            ob[key] = value
        skin_to(ob, rig, bone)
        made.append(ob)
        log(f"  {name}: {sum(len(face) - 2 for face in faces)} triangles")

    for style, spec in HORN_STYLES.items():
        name = f"horns-{style}"
        verts, faces, uvs, root, grooves[name] = _horn(spec, skin, name, ear)
        verts, faces, uvs = _mirrored(verts, faces, _in_strip(uvs, name))
        add(name, verts, faces, uvs, "Head", HORN_COLOUR, 0.42, [root, root * [-1, 1, 1]])

    lips = C["shape"][C["lip"] > 0.5]
    corner = lips[np.argmax(np.abs(lips[:, 0]))]
    face = {"wide": float(np.abs(lips[:, 0]).max()), "mouth": float(corner[2])}
    for style in TUSK_STYLES:
        verts, faces, uvs, root = _tusk(style, face, skin)
        verts, faces, uvs = _mirrored(verts, faces, _in_strip(uvs, "tusks"))
        add(f"tusks-{style}", verts, faces, uvs, "Head", TUSK_COLOUR, 0.32, [root, root * [-1, 1, 1]])

    verts, faces, uvs, root, centreline = _tail(skin)
    add("tail", verts, faces, uvs, "pelvis", TAIL_COLOUR, 0.55, [root], centreline=[to_gltf(p) for p in centreline])

    parts_picture(grooves)
    export(os.path.join(MODELS, "realistic-parts.glb"), [rig, *made], extras=True)
    for ob in made:
        bpy.data.objects.remove(ob)
    bpy.data.objects.remove(rig)


def rig_joints(C):
    """The rig's joints and bone ends on the base shape: (joints, tails, each eye's points, the joints of any shape)."""
    J = Joints()
    shape, faces, slots = C["shape"], C["faces"], C["slots"]

    def joints_of(s):
        out = {}
        for bone, theirs in TAKES.items():
            out[bone] = J.head(s, theirs[0])
        return out

    eye_ids = {}
    for side, sign in (("l", 1), ("r", -1)):
        ids = sorted({i for f, face in enumerate(faces) if SLOTS[slots[f]] in ("Sclera_Cornea", "Iris", "Pupil") for i in face if shape[i, 0] * sign > 0})
        eye_ids[side] = np.array(ids)
    joints = joints_of(shape)
    tails = {}
    for side in ("l", "r"):
        ball = shape[[i for i in eye_ids[side] if True]]
        centre = (ball.min(axis=0) + ball.max(axis=0)) / 2
        radius = (ball[:, 0].max() - ball[:, 0].min()) / 2
        joints[f"eye_{side}"] = centre
        tails[f"eye_{side}"] = centre + np.array([0, -radius * 2, 0])
        tails[f"hand_{side}"] = J.tail(shape, f"hand_{side}")
        tails[f"ball_{side}"] = joints[f"ball_{side}"] + np.array([0, -0.06, 0])
        for finger in FINGERS:
            tails[f"{finger}_03_{side}"] = J.tail(shape, f"{finger}_03_{side}")
    tails["Head"] = J.tail(shape, "head")
    tails["pelvis"] = joints["pelvis"] + np.array([0, 0, 0.08])
    return joints, tails, eye_ids, joints_of


def main():
    C = read_character()
    shape = C["shape"]
    count = len(shape)
    faces, slots = C["faces"], C["slots"]
    centre_uv = np.add.reduceat(C["uv"], C["starts"]) / C["totals"][:, None]
    C["tiles"] = 1001 + np.floor(centre_uv[:, 0]).astype(int) + 10 * np.floor(centre_uv[:, 1]).astype(int)
    C["uv01"] = C["uv"] - np.floor(np.repeat(centre_uv, C["totals"], axis=0))
    log(f"the character: {count} vertices, {len(faces)} faces")
    for tile, part in SKIN_TILES.items():
        ids = sorted({i for f, face in enumerate(faces) if C["tiles"][f] == tile for i in face})
        log(f"  tile {tile} ({part}): heights {shape[ids, 2].min():.2f} to {shape[ids, 2].max():.2f}, across {np.abs(shape[ids, 0]).max():.2f}")

    if wanted("textures"):
        write_textures(C)
    if not (wanted("body") or wanted("hair") or wanted("brows") or wanted("paints") or wanted("beards") or wanted("clothes") or wanted("fabrics") or wanted("parts")):
        return

    # The joints, and how each slider moves them.
    joints, tails, eye_ids, joints_of = rig_joints(C)
    log("joints: " + ", ".join(f"{b} {joints[b][2]:.3f}" for b in ("pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "Head", "eye_l")))
    if wanted("clothes"):
        make_clothes(C, joints, tails)
    if wanted("fabrics"):
        write_fabrics()
    if wanted("parts"):
        make_parts(C, joints, tails)
    if not (wanted("body") or wanted("hair") or wanted("brows") or wanted("paints") or wanted("beards")):
        return

    keys = {}  # name -> every vertex's move
    for name, mix in FACE_MOVES.items():
        keys[name] = sum(weight * morph("L3", each, count) for each, weight in mix.items())
    moves = {}
    for name, source, _both in SLIDERS:
        delta = morph("L2", source, count)
        keys[name] = delta
        moved = joints_of(shape + delta)
        for side in ("l", "r"):
            moved[f"eye_{side}"] = joints[f"eye_{side}"] + delta[eye_ids[side]].mean(axis=0)
        per = {bone: to_gltf(moved[bone] - joints[bone]) for bone in BONE_NAMES if np.linalg.norm(moved[bone] - joints[bone]) > 0.0002}
        if per:
            moves[name] = per
    # (The carved sliders, each a move of every vertex made here: CARVED.)
    mouth_ids = np.array(sorted({i for f, face in enumerate(faces) if SLOTS[slots[f]] == "Mouth" for i in face}))
    eyeballs = np.zeros(count, dtype=bool)
    eyeballs[np.concatenate([eye_ids["l"], eye_ids["r"]])] = True
    in_mouth = np.zeros(count, dtype=bool)
    in_mouth[mouth_ids] = True
    front = shape[(shape[:, 2] > 1.5) & (np.abs(shape[:, 0]) < 0.003)]
    nose_tip = front[np.argmin(front[:, 1])]
    eyes_mid = {side: joints[f"eye_{side}"] for side in ("l", "r")}
    carved = {
        "eye_tilt": _eye_angle(shape, eyes_mid, eyeballs | in_mouth),
        "inner_corners": _inner_corners(shape, eyes_mid, eyeballs | in_mouth),
        "nose_sides": _nose_sides(shape, nose_tip, eyeballs | in_mouth),
        "nose_cheeks": _nose_cheeks(shape, nose_tip, eyeballs | in_mouth),
        "mouth_height": _mouth_height(shape, mouth_ids, eyeballs),
    }
    assert tuple(carved) == CARVED
    for name, delta in carved.items():
        keys[name] = delta
        moved = joints_of(shape + delta)
        for side in ("l", "r"):
            moved[f"eye_{side}"] = joints[f"eye_{side}"] + delta[eye_ids[side]].mean(axis=0)
        per = {bone: to_gltf(moved[bone] - joints[bone]) for bone in BONE_NAMES if np.linalg.norm(moved[bone] - joints[bone]) > 0.0002}
        if per:
            moves[name] = per
        log(f"  carved {name}: {int((np.linalg.norm(delta, axis=1) > 1e-4).sum())} vertices, at most {np.linalg.norm(delta, axis=1).max() * 1000:.1f} mm")
    log(f"{len(FACE_MOVES)} face moves, {len(SLIDERS)} sliders, {len(carved)} carved")

    eyes_at = {side: joints[f"eye_{side}"] for side in ("l", "r")}
    if wanted("paints"):
        write_paints(C, keys["blink"], eyes_at, lid_edges(C, shape, keys["blink"], eyes_at))
    if not (wanted("body") or wanted("hair") or wanted("brows") or wanted("beards")):
        return

    # The weights: the character's game rig's, gathered onto the maker's bones; each eyeball whole on its own.
    theirs = their_weights(count)
    W = {bone: sum(theirs[each] for each in take if each in theirs) for bone, take in TAKES.items()}
    missing = sorted({each for take in TAKES.values() for each in take} - set(theirs))
    if missing:
        log(f"  (no weights in the file for: {', '.join(missing)})")
    for side in ("l", "r"):
        for bone in W:
            W[bone][eye_ids[side]] = 0
        W[f"eye_{side}"] = np.zeros(count)
        W[f"eye_{side}"][eye_ids[side]] = 1
    table = np.stack([W[bone] if not np.isscalar(W[bone]) else np.zeros(count) for bone in BONE_NAMES], axis=1)
    table[table < 1e-4] = 0
    bare = table.sum(axis=1) < 1e-6
    table[bare, BONE_NAMES.index("Head")] = 1  # (what the file leaves unweighted: none is expected)
    log(f"  vertices without a weight in the file: {int(bare.sum())}")
    if wanted("body"):
        # (The hips and thighs as the Vitruvian Project weights them: PROJECT_TAKES.)
        project, project_lashes = project_parts(count, shape)
        theirs_too = np.stack([project[bone] for bone in BONE_NAMES], axis=1)
        low, full, high, none = HIPS_FROM
        z = shape[:, 2]
        take = np.clip((z - low) / (full - low), 0, 1) * np.clip((none - z) / (none - high), 0, 1)
        take[(np.abs(shape[:, 0]) > HIPS_WIDE) | (theirs_too.sum(axis=1) < 0.5)] = 0
        table = (table / table.sum(axis=1, keepdims=True) * (1 - take[:, None])
                 + theirs_too / np.maximum(theirs_too.sum(axis=1, keepdims=True), 1e-9) * take[:, None])
        log(f"  the hips and thighs weighted as the Vitruvian Project has them: {int((take > 0).sum())} vertices")
    # (At most four bones a vertex, as glTF holds.)
    order = np.argsort(-table, axis=1)[:, 4:]
    np.put_along_axis(table, order, 0, axis=1)
    table /= table.sum(axis=1, keepdims=True)
    weights = {bone: table[:, i] for i, bone in enumerate(BONE_NAMES)}

    # The hair file's copy of the body carries the strand styles and brows: brought in, at the base shape.
    with bpy.data.libraries.load(os.path.join(DATA, "hair.blend")) as (_found, bring):
        bring.objects = ["hair-src"]
    haired = bring.objects[0]
    bpy.context.scene.collection.objects.link(haired)
    haired.data.vertices.foreach_set("co", shape.astype(np.float32).ravel())
    haired.data.update()
    normals = np.empty(count * 3, dtype=np.float32)
    haired.data.vertices.foreach_get("normal", normals)
    normals = normals.reshape(-1, 3).astype(np.float64)
    skull = shape[shape[:, 2] > shape[:, 2].max() - 0.2]
    head_centre = np.array([0.0, skull[:, 1].mean(), skull[:, 2].max() - 0.115])

    rig = make_rig(joints, tails)

    if wanted("body"):
        # The parts: the skin by its texture tile, the mouth, each eye's white, clear front and iris (with its pupil).
        sclera_alpha = exr("Sclera_Color.1005", 1024)[:, :, 3]
        part_names, part_of, keep = [], [], []
        for f, face in enumerate(faces):
            slot = SLOTS[slots[f]]
            if slot in ("UDIM.Skin", "charmorph_censor"):
                part = f"skin_{SKIN_TILES[C['tiles'][f]]}"
            elif slot == "Sclera_Cornea":
                u, v = centre_uv[f] - np.floor(centre_uv[f])
                clear = sclera_alpha[min(1023, int(v * 1024)), min(1023, int(u * 1024))] < 0.5
                part = "cornea" if clear else "eye_white"
            elif slot in ("Iris", "Pupil"):
                part = "iris"  # (the pupil is the middle of the iris's picture: pupil_uvs)
            elif slot == "Mouth":
                part = "mouth"
            else:
                continue  # (the tear line: a wet glint plain shading can't give)
            if part not in part_names:
                part_names.append(part)
            part_of.append(part_names.index(part))
            keep.append(f)
        LOOKS = {"cornea": ((0.0, 0.0, 0.0, 1.0), 0.03, 0.3),
                 "eye_white": ((0.8, 0.8, 0.8, 1.0), 0.25, 1.0), "iris": ((0.8, 0.8, 0.8, 1.0), 0.35, 1.0),
                 "mouth": ((0.8, 0.8, 0.8, 1.0), 0.35, 1.0)}
        materials = [plain_material(name, *LOOKS.get(name, ((0.8, 0.8, 0.8, 1.0), 0.6, 1.0))) for name in part_names]
        corners = C["uv01"].copy()
        for corner, uv in pupil_uvs(C).items():
            corners[corner] = uv
        loop_uvs = np.concatenate([corners[C["starts"][f] : C["starts"][f] + C["totals"][f]] for f in keep])
        body = new_mesh("realistic-body", shape, [faces[f] for f in keep], loop_uvs=loop_uvs, materials=materials, material_index=part_of)
        log(f"body: {len(keep)} faces in parts {', '.join(part_names)}")
        body.shape_key_add(name="Basis")
        for name, delta in keys.items():
            key = body.shape_key_add(name=name)
            key.data.foreach_set("co", (shape + delta).astype(np.float32).ravel())
        skin_to(body, rig, weights)

        verts, marks, quads = [], [], []
        # (The Project's lashes, by eye, at LASH_LENGTH; every LOWER_LASHES_EVERY-th of those under the eye's middle.)
        by_eye = []
        for side, sign in (("l", 1), ("r", -1)):
            mine = [s for s in project_lashes if s[0][0] * sign > 0]
            upper = [s[0] + (s - s[0]) * LASH_LENGTH["upper"] for s in mine if s[0][2] >= eyes_at[side][2]]
            lower = [s[0] + (s - s[0]) * LASH_LENGTH["lower"] for s in mine if s[0][2] < eyes_at[side][2]][::LOWER_LASHES_EVERY]
            by_eye.append((upper + lower, eyes_at[side]))
        for seed, (strands, centre) in enumerate(by_eye):
            # (Each lash twice, as two ribbons across each other: one faces away from the eye, one faces forwards,
            # so a lash has some width from the front and from the side. Each strand's own shade is kept apart
            # for the four sets, so the maker can tell a lash's points from the next's.)
            for turn, towards in enumerate((centre, centre + np.array([0.0, 0.6, 0.0]))):
                more, their_marks, their_quads = ribbons(strands, towards, LASH_POINTS, LASH_WIDTH, seed=20 + seed, taper_from=0.2, least=0.0008)
                quads += [tuple(i + len(verts) for i in quad) for quad in their_quads]
                marks += [(0.01 + 0.24 * (seed * 2 + turn + mark[0]), mark[1]) for mark in their_marks]
                verts += more
        lashes = new_mesh("realistic-lashes", verts, quads, uvs_per_vertex=marks, materials=[plain_material("lashes", (0.02, 0.015, 0.012, 1.0), 0.5)])
        skin_to(lashes, rig, "Head")
        log(f"lashes: {len(quads) // (LASH_POINTS - 1) // 2} of them, {len(quads) * 2} triangles")
        export(os.path.join(MODELS, "realistic-body.glb"), [rig, body, lashes])
        with open(os.path.join(MODELS, "realistic-body.json"), "w", encoding="utf8") as f:
            json.dump({"source": "make_realistic.py", "jointMoves": moves,
                       "sliders": [[name, -1 if both else 0, 1] for name, _source, both in SLIDERS]
                       + [[name, -1, 1] for name in CARVED]}, f, separators=(",", ":"))
        bpy.data.objects.remove(body)
        bpy.data.objects.remove(lashes)

    if wanted("brows"):
        for n, style in BROW_STYLES.items():
            strands = strands_of(haired, style, 0, 1)
            verts, marks, quads = ribbons(strands, head_centre, BROW_POINTS, BROW_WIDTH, taper_from=0.5)
            brows = new_mesh(f"realistic-brows-{n:02d}", verts, quads, uvs_per_vertex=marks, materials=[plain_material("brows", (0.07, 0.045, 0.03, 1.0), 0.55)])
            skin_to(brows, rig, "Head")
            log(f"brows {n}: {len(strands)} strands, {len(quads) * 2} triangles")
            export(os.path.join(MODELS, f"realistic-brows-{n:02d}.glb"), [rig, brows])
            bpy.data.objects.remove(brows)

    def groomer_of():
        """The groomer's head (groom.py): the character's scalp to grow hair on, and its beard mask with the
        lips left out (a margin round them too) to grow a beard on."""
        scalp = np.zeros(count)
        group = haired.vertex_groups["scalp"].index
        for vertex in haired.data.vertices:
            for of in vertex.groups:
                if of.group == group:
                    scalp[vertex.index] = of.weight
        skin_faces = [faces[f] for f in range(len(faces)) if SLOTS[slots[f]] in ("UDIM.Skin", "charmorph_censor")]
        made = groom.Head(shape, skin_faces, scalp, normals, joints["eye_l"][2])
        lips = shape[C["lip"] > 0.2]
        tree = KDTree(len(lips))
        for at, point in enumerate(lips):
            tree.insert(point, at)
        tree.balance()
        clear = np.array([tree.find(point)[2] for point in shape]) > 0.0025
        made.patch("beard", np.clip(C["beard"], 0, 1) * (1 - np.clip(C["lip"] * 3, 0, 1)) * clear)
        return made

    if wanted("hair"):
        head = place_map(C, 1001, SCALP_SIZE)
        for name, (style, children, every, width, inset) in HAIR.items():
            if os.environ.get("HAIR_ONLY") and name not in os.environ["HAIR_ONLY"].split(","):
                continue  # (trying a style or a few: the others are left as they are)
            strands = strands_of(haired, style, children, every)
            verts, marks, quads = ribbons(strands, head_centre, HAIR_POINTS, width, root=HAIR_ROOT)
            hair = new_mesh(f"realistic-hair-{name}", verts, quads, uvs_per_vertex=marks, materials=[plain_material("hair", (0.13, 0.075, 0.04, 1.0), 0.42)])
            skin_to(hair, rig, "Head")
            cover = scalp_paint(head, strands, inset)
            picture = np.ones((SCALP_SIZE, SCALP_SIZE, 4), dtype=np.float32)
            picture[:, :, 3] = cover
            save_picture(f"realistic-hair-{name}-scalp", picture, 80)
            log(f"hair {name}: {len(strands)} strands, {len(quads) * 2} triangles; {cover.mean() * 100:.0f}% of the head's picture is where it grows")
            export(os.path.join(MODELS, f"realistic-hair-{name}.glb"), [rig, hair])
            bpy.data.objects.remove(hair)

        # The styles grown here (GROOMED): strands from groom.py's recipes, made ribbons and saved the same way.
        groomer = groomer_of()
        only = [name for name in os.environ.get("HAIR_ONLY", "").split(",") if name]
        for at, (name, recipe) in enumerate(GROOMED.items()):
            if only and name not in only:
                continue
            verts, marks, quads, rooted = [], [], [], []
            for part, (strands, width, points, grows, *shaped) in enumerate(recipe(groomer)):
                # (A group may say how its ribbons taper: `taper_from`, `root`. Hair rooted on the scalp comes out
                # of it as a point, unless it says.)
                shaped = {"root": HAIR_ROOT if grows else None, **(shaped[0] if shaped else {})}
                more, their_marks, their_quads = ribbons(list(strands), head_centre, points, width, seed=31 + at * 7 + part, least=0.002, **shaped)
                quads += [tuple(i + len(verts) for i in quad) for quad in their_quads]
                marks += their_marks
                verts += more
                if grows:
                    rooted += list(strands)
            hair = new_mesh(f"realistic-hair-{name}", verts, quads, uvs_per_vertex=marks, materials=[plain_material("hair", (0.13, 0.075, 0.04, 1.0), 0.42)])
            skin_to(hair, rig, "Head")
            # (Hair cut short all over stands at its hairline, and hair pulled back tight lies on it from its edge
            # (a recipe's `inset`): their scalp is painted nearly to it.)
            lengths = np.array([np.linalg.norm(np.diff(strand, axis=0), axis=1).sum() for strand in rooted])
            short = float(np.quantile(lengths, 0.2)) < 0.03
            cover = scalp_paint(head, rooted, 0.002 if short else getattr(recipe, "inset", None))
            picture = np.ones((SCALP_SIZE, SCALP_SIZE, 4), dtype=np.float32)
            picture[:, :, 3] = cover
            save_picture(f"realistic-hair-{name}-scalp", picture, 80)
            log(f"hair {name} (grown): {len(verts) // 2} points, {len(quads) * 2} triangles" + ("; short at the hairline" if short else ""))
            export(os.path.join(MODELS, f"realistic-hair-{name}.glb"), [rig, hair])
            bpy.data.objects.remove(hair)

    if wanted("beards"):
        # Beards (GROOMED_BEARDS): grown the same way, on the beard's patch; each with a picture of where it grows,
        # which the maker paints in its colour under it, as it does a scalp.
        head = place_map(C, 1001, SCALP_SIZE)
        groomer = groomer_of()
        lips = shape[C["lip"] > 0.5]
        middle = shape[(np.abs(shape[:, 0]) < 0.006) & (shape[:, 2] > 1.45) & (shape[:, 2] < lips[:, 2].min())]
        front = lips[:, 1].min()
        chin = middle[middle[:, 1] < front + 0.02][:, 2].min()  # (the lowest point still at the front of the face)
        face = {"wide": float(np.abs(lips[:, 0]).max()), "top": float(lips[:, 2].max()), "bottom": float(lips[:, 2].min()),
                "front": float(front), "chin": float(chin), "cheeks": float(joints["eye_l"][2] - 0.035)}
        log("the mouth for beards: " + ", ".join(f"{key} {value:.3f}" for key, value in face.items()))
        only = [name for name in os.environ.get("BEARD_ONLY", "").split(",") if name]
        for at, (name, recipe) in enumerate(GROOMED_BEARDS.items()):
            if only and name not in only:
                continue
            verts, marks, quads, rooted = [], [], [], []
            for part, (strands, width, points, grows) in enumerate(recipe(groomer, face)):
                more, their_marks, their_quads = ribbons(list(strands), head_centre, points, width, seed=71 + at * 7 + part, least=0.001)
                quads += [tuple(i + len(verts) for i in quad) for quad in their_quads]
                marks += their_marks
                verts += more
                if grows:
                    rooted += list(strands)
            beard = new_mesh(f"realistic-beard-{name}", verts, quads, uvs_per_vertex=marks, materials=[plain_material("beard", (0.13, 0.075, 0.04, 1.0), 0.5)])
            skin_to(beard, rig, "Head")
            cover = scalp_paint(head, rooted, 0.0015)
            picture = np.ones((SCALP_SIZE, SCALP_SIZE, 4), dtype=np.float32)
            picture[:, :, 3] = cover
            save_picture(f"realistic-beard-{name}-skin", picture, 80)
            log(f"beard {name}: {len(rooted)} strands, {len(quads) * 2} triangles")
            export(os.path.join(MODELS, f"realistic-beard-{name}.glb"), [rig, beard])
            bpy.data.objects.remove(beard)


if __name__ == "__main__":  # (make_accessories.py, beside it, borrows its parts)
    main()
