"""The accessories pack's head pieces, refitted from the retired MakeHuman female body to the Realistic body.

Writes assets/models/accessories/realistic-acc-<id>.glb for each piece in PIECES: one mesh named <id>, bound whole to
the Head joint of the Realistic rig (make_realistic.py make_rig), with its own picture, and glTF extras
`{ id, slot, kind, roots }`: `kind` "rigid" (moved whole) or "hug" (bent to the face, kept CLEAR of it), and `roots`, a
point on the skin for each of its rigid parts (or the face's middle, for a hug), in glTF's axes, for the maker to carry
each part with the skin under it as the sliders change the head.

The pieces are their authors' (avatar-pack.json: licence, author, credit), as the pack fitted them to the old body
(assets/models/packs/3d-avatar-maker-wardrobe-accessories/outfit-<id>.glb, read as they are). The refit is
ThatOneCan's, by the same method for every piece:

- Landmarks measured the same way on both heads (old_landmarks, new_landmarks: the eyes, the mouth's corners and
  middle, the nose's tip and bridge, the chin, the forehead, crown, back of the skull and nape, the temples, a ring
  of points over the skull, and each ear's top, lobe, front, back and outermost point, the ear found as what stands
  out of the side of the head).
- A smooth warp of space between them (a thin-plate spline, TPS), then refined by points all over the old head
  carried onto the new one's skin (warp).
- Rigid pieces: each part (pieces of the mesh within GROUP_GAP of each other) moved whole by the rotation, uniform
  scale and move that best matches where the warp puts it, weighted to its points near the skin (fit_rigid). Hugging
  pieces: warped, then kept CLEAR off the skin (keep_clear).

The pieces below the neck (LIMB_SLOTS, TRUNK_SLOTS, RIGID_BODY: rings, gloves, socks, vests, wings, tails, bags,
the guitar and what's held) are fitted by their own ways (fit_body), each bound whole to one bone; a tail's extras
also give its `centreline` (from the root to the tip, for the maker's swinging bones), and a held piece's its `grip`
(the closed hand's grip line on the palm, from under the index finger's knuckle to the heel of the hand).

The old female body comes from git (`OLD_BODY`, else `git show` of OLD_COMMIT); the male one for a piece the pack
fitted to him only.

    blender --background --factory-startup --disable-autoexec --python make_accessories.py [-- <id> ...]
"""

import json
import os
import subprocess
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_realistic as mr  # noqa: E402  (the Realistic body: its character, rig and files)

PACKAGE = os.path.normpath(os.path.join(HERE, "..", ".."))
SOURCES = os.path.join(PACKAGE, "assets", "models", "packs", "3d-avatar-maker-wardrobe-accessories")
INDEX = os.path.join(PACKAGE, "..", "3d-avatar-maker-wardrobe-accessories", "avatar-pack.json")
OUT = os.path.join(PACKAGE, "assets", "models", "accessories")
OLD_COMMIT = "bfae62064"
OLD_BODY = "packages/3d-avatar-maker/assets/models/avatar-female.glb"
log = mr.log

# The pieces refitted, by slot; and how each is moved (KIND: "hug" for those bent to the face, else rigid).
PIECES = {
    "face": ["spamrakuen_sagerfrogs_glasses_01", "spamrakuen_sagerfrogs_glasses_02", "spamrakuen_sagerfrogs_glasses_03",
             "spamrakuen_sagerfrogs_glasses_04", "spamrakuen_tbm_glasses_frames_01", "toigo_round_glasses_leopard",
             "elvs_covid_goggles1", "gredal_gas_mask", "punkduck_goggles", "punkduck_sport_sunglasses"],
    "mouth": ["elvs_covid_mask", "joepal_medical_mouth_protection"],
    "ears": ["elvs_double_hoops", "elvs_twisty_hoops1", "elvs_f_earring_array1_l", "punkduck_pearl_chain_earrings",
             "punkduck_wireless_headset", "toigo_pearl_earrings"],
    "brow": ["elvs_m_facial_jewel_array1", "punkduck_brass_circlet_crown", "punkduck_head_mirror"],
    "horns": ["elvs_deer_antlers_1", "elvs_moose_antlers_1", "elvs_gazelle_horns_1", "elvs_gazelle_horns_2",
              "elvs_longhorn_steer_horns_1", "elvs_unicorn_horn_1"],
    "head": ["aethelraed_unraed_cloche_hat", "donitz_monk_robe_hood", "donitz_monk_robe_hood_down", "drednicolson_pith_helmet",
             "elvs_basic_brave_feathers1", "elvs_charity_veil1", "elvs_dirty_lil_maid_bonnet", "elvs_male_flat_cap1", "elvs_santa_hat",
             "elvs_slouchy_beanie1", "elvs_tophat1", "elvs_unisex_chef_hat_1", "joepal_xmas_cap", "mindfront_fishing_hat_01",
             "mindfront_helmet_kz45", "mindfront_knitted_hat_01", "mindfront_patrol_cap", "mindfront_sherpa_hat",
             "punkduck_bicycle_helmet_time_trial_aero_helmet", "punkduck_swim_cap", "punkduck_sun_visor_sports_visor",
             "punkduck_riding_helmet"],
    "neck": ["elvs_candy_cane_necklace", "elvs_goth_statement_necklace1", "punkduck_lace_choker",
             "punkduck_necklace_native_american_fashion", "punkduck_spike_collar", "punkduck_twisted_pearl_necklace",
             "punkduck_stethoscope"],
    "wrists": ["elvs_bangle_bracelet1", "elvs_bracelet_pearls_l1", "elvs_multi_bangle_bracelet1", "punkduck_bracelet_infinity_love"],
    "ankles": ["elvs_braided_anklet1", "elvs_chunky_chain_anklet", "elvs_circle_chain_anklet1", "elvs_interlocking_rings_anklet1",
               "elvs_pearl_anklet_1"],
    "belly": ["elvs_heart_belly_jewel", "elvs_navel_ring_heartfob", "elvs_stars_belly_circlet", "wojackowl_belly_piercing"],
    "fingers": ["joachip_ring_1", "wolgade_diamond_ring_01"],
    "hands": ["toigo_gloves_short", "toigo_gloves_medium", "toigo_gloves_long"],
    "feet": ["joepal_crude_high_socks", "joepal_crude_low_socks", "toigo_lace_frill_socks", "toigo_leg_warmer_socks",
             "punkduck_french_lingerie_stockings"],
    "vest": ["mindfront_tactical_vest_female", "mindfront_tactical_vest_male"],
    "back": ["elvs_childrens_costume_wings1", "elvs_dual_fanned_wings_collaberation", "elvs_static_wings1_dragonfly",
             "elvs_static_wings2_dragon1", "elvs_static_wings3_butterfly1", "elvs_static_wings4_bone_wings1",
             "elvs_static_wings5_fairy_moth1"],
    "tail": ["elvs_cat_tail_as_clothes_1", "elvs_fluffy_tail_as_clothes_1"],
    "hand_right": ["joepal_crude_sword", "punkduck_microphone", "punkduck_tennis_racket"],
    "hand_left": ["punkduck_shopping_bag01"],
    "bag": ["punkduck_handbag01", "elvs_sling_purse1"],
    "instrument": ["punkduck_electric_guitar"],
}
# The jewellery below the head. Necklaces (and the stars round the navel) hug the skin, carried by the body's warp
# (body_warp); bracelets and anklets are rings fitted round the limb under them (fit_ring); the navel pieces sit in
# the navel (fit_navel). Rigid ones are bound to the bone under them (BONE_OF).
BODY_SLOTS = {"neck", "wrists", "ankles", "belly"}
JEWEL_CLEAR = 0.0015  # how far a hugging necklace keeps off the skin
RING_CLEAR = {"elvs_bangle_bracelet1": 0.004, "elvs_multi_bangle_bracelet1": 0.004}  # bangles hang loose; the rest sit close
RING_LEAST = 0.0008  # the least gap between a bracelet or anklet and the skin
STACKS = {"elvs_multi_bangle_bracelet1"}  # bracelets of several rings, each fitted as its own (fit_stack)
STACK_TOUCH = 0.0005  # rings of a stack nearer each other than this are one ring
WRIST_ROOM = 0.02  # how far past the wrist's narrowest (of the forearm's length) a bracelet may reach
ANKLE_ROOM = 1.03  # an anklet rests where the leg over the ankle's bones is no more than this much wider than its narrowest
PEARL = (0.86, 0.84, 0.78, 1.0)  # a plain pearl's colour (linear), for a piece without a picture
# The hats: fitted to the bald head as they sit on a real one, with room under them over the scalp for hair pressed
# flat (HAT_OVER_HAIR: the maker keeps hair 4 mm off the skin), never made larger for hair than that. The hard ones are
# rigid (HARD_HATS); the rest are soft and hug the skull.
HARD_HATS = {"drednicolson_pith_helmet", "elvs_tophat1", "elvs_unisex_chef_hat_1", "mindfront_helmet_kz45",
             "punkduck_bicycle_helmet_time_trial_aero_helmet", "punkduck_riding_helmet", "punkduck_sun_visor_sports_visor"}
HAT_CLEAR = 0.002  # how far a hat keeps off the skin where no hair grows (the forehead, a chin strap), unless CLEAR says
HAT_OVER_HAIR = 0.005  # how far a hat keeps off the scalp (scalp_of), for the hair pressed under it
HAT_DROP = 0.03  # how far a hat fitted high may come down to sit on the skull (hat_settle)
HAT_LIFT = 0.015  # how far a rigid hat in the skull may go up out of it
KIND = {"elvs_covid_mask": "hug", "joepal_medical_mouth_protection": "hug", "gredal_gas_mask": "hug"}
KIND.update({hat: "hug" for hat in PIECES["head"] if hat not in HARD_HATS})
KIND.update({piece: "hug" for piece in PIECES["neck"]})
KIND["elvs_stars_belly_circlet"] = "hug"
CLEAR = {"elvs_covid_mask": 0.002, "joepal_medical_mouth_protection": 0.0015, "gredal_gas_mask": 0.0025,  # metres off the skin
         "punkduck_swim_cap": 0.0015, "donitz_monk_robe_hood": 0.003, "donitz_monk_robe_hood_down": 0.003, "elvs_charity_veil1": 0.003}
# Rigid pieces that rest on the skin, kept this far off it where the fit leaves them nearer (glasses' temples over the
# ears, a band round the head): only those points are moved, the move spread smoothly along the piece. Not the ear
# pieces (their posts go through the lobes), the face piercings (through the skin), or horns (rooted in the skull).
RELIEVE = {"face": 0.0008, "brow": 0.001, "punkduck_wireless_headset": 0.003, "head": 0.0015}
NOT_RELIEVED = {"elvs_m_facial_jewel_array1"}
THIN = {"elvs_m_facial_jewel_array1": 4000}  # triangles at most, for the heavy ones
EAR_OUT = 0.005  # how far out of the head's own curve an ear stands, at least
GROUP_GAP = 0.004
WHOLE = {"punkduck_wireless_headset", "punkduck_head_mirror"} | HARD_HATS  # moved as one part however many pieces they're in
SMALL = 0.05
HEM = {"gredal_gas_mask": 0.012}  # hoods whose edge is drawn in to this far off the skin, at most (draw_hem)
THROUGH = 0.006
RING_WAYS = 16  # directions round each ring of the body's landmarks
SETTLED = 0.005  # the share of a hard hat's points over the eyes that may touch the skin when it's settled
HORN_SINK = 0.002  # how deep a horn's base goes into the skin at least
STUD_UNDER = 0.3  # the most of an earring under the skin (its post through the lobe), as a share of its points  # how deep under a hugging piece the skin is looked for  # a part smaller than this each way keeps the head's own scale  # pieces of a mesh this near each other move as one part
WRAPS = 0.1  # a part wider than this goes round the head: its root is the slot's own point (ROOT_OF), not its nearest skin
ROOT_OF = {"face": "nasion", "mouth": "midface", "ears": "crown", "brow": "forehead", "head": "crown"}  # (a horn's: its nearest skin)
ROOT_AT = {"punkduck_sun_visor_sports_visor": "forehead", "elvs_stars_belly_circlet": "navel"}  # a piece's own
ROOT_OF.update({"neck": "neck_front", "belly": "navel"})
# The rest of the body's pieces. Gloves, socks, the vests and the bags hug the skin (fit_hug): the gloves and socks
# carried from the old limbs to the new by their bones (retarget), the vests and bags by the body's warp, then each
# point set as far off the new skin as it stood off the old past the piece's nearest (conform), HUG_CLEAR at the
# nearest, and kept HUG_LEAST off it at least (keep_clear). The rest are rigid: rings round the ring finger
# (fit_finger_ring), wings set on the upper back (fit_back), tails at the sacrum (fit_tail), what's held set along
# the closed hand's grip (fit_held), and the guitar hung on its strap (fit_guitar).
LIMB_SLOTS = {"hands", "feet"}
TRUNK_SLOTS = {"vest", "bag"}
RIGID_BODY = {"fingers", "back", "tail", "hand_right", "hand_left", "instrument"}
BODY_SLOTS |= LIMB_SLOTS | TRUNK_SLOTS | RIGID_BODY
KIND.update({piece: "hug" for slot in LIMB_SLOTS | TRUNK_SLOTS for piece in PIECES[slot]})
HUG_CLEAR = {"hands": 0.00075, "feet": 0.00075, "vest": 0.008, "bag": 0.0045}  # how far a hug's nearest points are set off the skin
HUG_LEAST = {"hands": 0.0005, "feet": 0.0005, "vest": 0.0075, "bag": 0.004}  # and the least any point keeps off it
HUG_SPREAD = {"vest": 0.02, "bag": 0.02}  # how far each point's move is shared with its neighbours (a pouch moves as one)
SUBDIVIDE = {"joepal_crude_high_socks", "joepal_crude_low_socks"}  # too coarse to lie 1 mm off the skin: cut in four first
THIN_TO = {"wolgade_diamond_ring_01": 2000, "elvs_childrens_costume_wings1": 3800, "elvs_static_wings4_bone_wings1": 3800,
           "elvs_sling_purse1": 2300}  # vertices at most, thinned before fitting (a written file splits them again along
#                                         its picture's seams: 2000, 6000, 6000 and 3000 there)
FINGER_RING_CLEAR = 0.0004  # how far a ring keeps off its finger
FINGER_NEAR = 0.012  # how far from a finger's line its own skin is
WING_TOUCH = 0.0005  # how far a wing's attachment is set off the upper back
WING_NEAR = 0.03  # a wing's points this near the old skin are its attachment (and a harness's straps)
WING_REACH = 0.08  # how far into the wing a move of its attachment is felt
TAIL_SINK = 0.002  # how deep a tail's base goes into the skin
TAIL_ROOT = (0.0, 0.133, 0.965)  # where it's rooted: the sacrum, as the maker's own tail (make_realistic.py _tail)
TAIL_FREE = 0.06  # past this far from its base (along it), a tail keeps TAIL_CLEAR off the body
TAIL_CLEAR = 0.015
TAIL_BASE = 0.02  # past this far along from its end, a tail's base is out of the skin
TAIL_LIFT = 0.008  # how far it may be moved out for that
TAIL_FUR = 0.004  # how deep its fur may lie in the skin there
TAIL_OUT = 50  # degrees down from straight out of the sacrum its first stretch leaves at
TAIL_LINE = 24  # slices along a tail its centreline is the middle of
# What's held, set along the grip of the hand closed round it (grip_line): which of its points are the handle (from
# the handle's end, along the piece, in metres), and which of its own axes faces the way the palm does ("edge": a
# blade's width, as the knuckles lead a cut; "face": a racket's strings, the palm behind them). The racket's wrist
# loop is left off (DROP): it lay round the old wrist, open-handed.
HELD = {"joepal_crude_sword": ((0.02, 0.09), "edge"), "punkduck_microphone": ((0.03, 0.13), "edge"),
        "punkduck_tennis_racket": ((0.005, 0.08), "face"), "punkduck_shopping_bag01": (None, "hangs")}
DROP = {"punkduck_tennis_racket": lambda part: part[:, 1].max() > -0.1}  # (the loop: the piece reaching back to the old wrist)
HELD_HEEL = 0.35  # the heel of the hand: this far from the wrist's joint towards the little finger's knuckle
GUITAR_CLEAR = 0.005  # how far the guitar's body keeps off the skin


# ── The two heads ───────────────────────────────────────────────────────────────────────────────────────


def read_glb(path):
    """A .glb's JSON and a reader of its accessors (as float arrays, rows of components)."""
    with open(path, "rb") as f:
        data = f.read()
    length = int.from_bytes(data[12:16], "little")
    doc = json.loads(data[20 : 20 + length])
    binary = data[20 + length + 8 :]
    types = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
    sizes = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}

    def accessor(i):
        a = doc["accessors"][i]
        view = doc["bufferViews"][a["bufferView"]]
        dtype = np.dtype(types[a["componentType"]])
        size = sizes[a["type"]]
        start = view.get("byteOffset", 0) + a.get("byteOffset", 0)
        stride = view.get("byteStride", dtype.itemsize * size)
        raw = np.frombuffer(binary, dtype=np.uint8, count=stride * (a["count"] - 1) + dtype.itemsize * size, offset=start)
        rows = np.lib.stride_tricks.as_strided(raw, shape=(a["count"], dtype.itemsize * size), strides=(stride, 1))
        return np.ascontiguousarray(rows).view(dtype).reshape(a["count"], size).astype(np.float64)

    return doc, accessor


def blender_axes(p):
    """glTF's (x, up, forward) to Blender's (x, back, up), as the base shape's places are."""
    return np.stack([p[:, 0], -p[:, 2], p[:, 1]], axis=1)


class Head:
    """A head's skin to measure: rays, nearest points, which side of it a point is; its eyes' middles and its lips."""

    def __init__(self, points, triangles, eyes, lips):
        self.points, self.triangles = points, np.asarray(triangles)
        self.tree = BVHTree.FromPolygons([Vector(p) for p in points], [tuple(int(i) for i in t) for t in triangles])
        self.eyes, self.lips = eyes, lips

    def ray(self, origin, direction, far=3.0):
        hit, _n, _i, _d = self.tree.ray_cast(Vector(origin), Vector(direction).normalized(), far)
        return None if hit is None else np.array(hit)

    def nearest(self, p):
        hit, normal, _i, d = self.tree.find_nearest(Vector(p))
        return np.array(hit), np.array(normal), d

    def off(self, points):
        """How far each point is off the skin: less than 0 under it."""
        out = np.empty(len(points))
        for i, p in enumerate(points):
            hit, normal, d = self.nearest(p)
            out[i] = d if (np.asarray(p) - hit) @ normal >= 0 else -d
        return out


def old_head(sex="female"):
    """The retired female body's skin, eyes and lips, at rest (its base shape); or the male one's, for a piece the pack
    fitted to him only."""
    path = os.environ.get("OLD_BODY") if sex == "female" else None
    if not path:
        path = os.path.join(tempfile.gettempdir(), f"make_accessories-avatar-{sex}.glb")
        if not os.path.exists(path):
            with open(path, "wb") as f:
                f.write(subprocess.run(["git", "show", f"{OLD_COMMIT}:{OLD_BODY.replace('female', sex)}"], cwd=PACKAGE, check=True,
                                       capture_output=True).stdout)
    doc, accessor = read_glb(path)
    mesh = next(m for m in doc["meshes"] if m["name"] == f"avatar-{sex}")
    parts = {}
    for primitive in mesh["primitives"]:
        name = doc["materials"][primitive["material"]]["name"]
        parts[name] = (blender_axes(accessor(primitive["attributes"]["POSITION"])), accessor(primitive["indices"]).astype(np.int64).reshape(-1, 3))
    skin, triangles = parts["skin"]
    white = parts["eye_white"][0]
    joints = node_places(doc)
    eyes = {side: (lambda b: (b.min(axis=0) + b.max(axis=0)) / 2)(white[white[:, 0] * sign > 0]) for side, sign in (("l", 1), ("r", -1))}
    head = Head(skin, triangles, eyes, parts["lips"][0])
    head.joints = joints
    return head


def node_places(doc):
    """Every node's place in the world (Blender's axes), by name: its parents' moves, turns and sizes applied."""
    from mathutils import Matrix, Quaternion

    parent = {}
    for i, node in enumerate(doc["nodes"]):
        for child in node.get("children", []):
            parent[child] = i

    def local(i):
        node = doc["nodes"][i]
        t = Vector(node.get("translation", (0, 0, 0)))
        x, y, z, w = node.get("rotation", (0, 0, 0, 1))
        size = node.get("scale", (1, 1, 1))
        return Matrix.Translation(t) @ Quaternion((w, x, y, z)).to_matrix().to_4x4() @ Matrix.Diagonal((*size, 1))

    def world(i):
        return world(parent[i]) @ local(i) if i in parent else local(i)

    out = {}
    for i, node in enumerate(doc["nodes"]):
        p = world(i).translation
        out[node["name"]] = np.array([p.x, -p.z, p.y])
    return out


def new_head(C, joints):
    """The Realistic body's skin (base shape), eyes and lips."""
    tris = []
    for f, face in enumerate(C["faces"]):
        if mr.SLOTS[C["slots"][f]] in ("UDIM.Skin", "charmorph_censor"):
            tris += [(face[0], face[k], face[k + 1]) for k in range(1, len(face) - 1)]
    head = Head(C["shape"], np.array(tris), {side: np.array(joints[f"eye_{side}"]) for side in ("l", "r")}, C["shape"][C["lip"] > 0.5])
    head.joints = {name: np.asarray(place, dtype=float) for name, place in joints.items()}
    return head


def ears_of(head, sign, eye, mouth_z):
    """One ear's landmarks: what stands out of the side of the head behind the eye, between the mouth and over the
    eye. Rays from its side give the side of the head; the head's own curve there (a quadratic) is taken away, and
    what stands over EAR_OUT out of it (the largest piece) is the ear. Its top, lobe, front, back and outermost point."""
    ys = np.arange(eye[1] + 0.03, eye[1] + 0.2, 0.002)
    zs = np.arange(mouth_z - 0.05, eye[2] + 0.07, 0.002)
    side = np.full((len(zs), len(ys)), np.nan)
    for a, z in enumerate(zs):
        for b, y in enumerate(ys):
            hit = head.ray((sign * 0.6, y, z), (-sign, 0, 0), 0.6)
            if hit is not None and hit[0] * sign > 0.02:
                side[a, b] = hit[0] * sign
    # (The head's own curve: a quadratic in height and depth fitted to the side, leaving out, again and again,
    # where it stands more than 2 mm off it.)
    known = ~np.isnan(side) & (ys[None, :] < eye[1] + 0.16)
    Y, Z = np.meshgrid(ys - ys.mean(), zs - zs.mean())
    terms = np.stack([np.ones_like(Y), Y, Z, Y * Y, Y * Z, Z * Z], axis=-1)
    use = known.copy()
    for _ in range(8):
        fitted, *_ = np.linalg.lstsq(terms[use], side[use], rcond=None)
        rest = np.where(known, side - terms @ fitted, 0)
        use = known & (np.abs(rest) < 0.002)
    ear = known & (rest > EAR_OUT) & (ys[None, :] > eye[1] + 0.05) & (ys[None, :] < eye[1] + 0.15)
    ear &= (zs[:, None] > mouth_z - 0.035) & (zs[:, None] < eye[2] + 0.045)
    # (The largest piece of it.)
    labels = np.zeros(ear.shape, dtype=int)
    best, best_size, n = 0, 0, 0
    for a, b in zip(*np.nonzero(ear)):
        if labels[a, b]:
            continue
        n += 1
        stack, size = [(a, b)], 0
        labels[a, b] = n
        while stack:
            i, j = stack.pop()
            size += 1
            for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                p, q = i + di, j + dj
                if 0 <= p < len(zs) and 0 <= q < len(ys) and ear[p, q] and not labels[p, q]:
                    labels[p, q] = n
                    stack.append((p, q))
        if size > best_size:
            best, best_size = n, size
    cells = np.argwhere(labels == best)
    point = lambda a, b: np.array([sign * side[a, b], ys[b], zs[a]])
    top = cells[np.argmax(cells[:, 0])]
    low = cells[np.argmin(cells[:, 0])]
    front = cells[np.argmin(cells[:, 1])]
    back = cells[np.argmax(cells[:, 1])]
    outer = cells[np.argmax([side[a, b] for a, b in cells])]
    return {"top": point(*top), "lobe": point(*low), "front": point(*front), "back": point(*back), "outer": point(*outer)}


def landmarks(head):
    """The landmarks, measured the same way on any head: {name: point}."""
    L = {}
    eye_l, eye_r = head.eyes["l"], head.eyes["r"]
    eye = (eye_l + eye_r) / 2
    L["eye_l"], L["eye_r"] = eye_l, eye_r
    lips = head.lips
    L["mouth_l"] = lips[np.argmax(lips[:, 0])]
    L["mouth_r"] = lips[np.argmin(lips[:, 0])]
    mouth_z = (L["mouth_l"][2] + L["mouth_r"][2]) / 2
    front = lambda x, z: head.ray((x, -1.0, z), (0, 1, 0))
    profile = lambda z0, z1: [p for p in (front(0.0, z) for z in np.linspace(z0, z1, 60)) if p is not None]
    L["mouth"] = front(0.0, mouth_z)
    between = profile(mouth_z + 0.01, eye[2])
    L["nose_tip"] = min(between, key=lambda p: p[1])
    bridge = profile(eye[2] - 0.005, eye[2] + 0.03)
    L["nasion"] = max(bridge, key=lambda p: p[1])
    L["midface"] = front(0.0, (L["nose_tip"][2] + mouth_z) / 2)
    chin = profile(mouth_z - 0.075, mouth_z - 0.02)
    L["chin"] = min(chin, key=lambda p: p[1])
    tops = [head.ray((0.0, y, 3.0), (0, 0, -1)) for y in np.linspace(eye[1], eye[1] + 0.2, 60)]
    L["crown"] = max((p for p in tops if p is not None), key=lambda p: p[2])
    top_z = L["crown"][2]
    L["forehead"] = front(0.0, eye[2] + 0.5 * (top_z - eye[2]))
    L["back"] = head.ray((0.0, 1.0, eye[2] + 0.02), (0, -1, 0))
    L["nape"] = head.ray((0.0, 1.0, mouth_z), (0, -1, 0))
    for side, sign in (("l", 1), ("r", -1)):
        L[f"brow_{side}"] = front(sign * 0.03, eye[2] + 0.25 * (top_z - eye[2]))
        L[f"cheek_{side}"] = front(sign * 0.04, (eye[2] + mouth_z) / 2)
        L[f"temple_{side}"] = head.ray((sign * 0.6, eye[1] + 0.035, eye[2] + 0.02), (-sign, 0, 0))
        for name, p in ears_of(head, sign, eye, mouth_z).items():
            L[f"ear_{name}_{side}"] = p
    # (And a ring of points over the skull: from its middle, round and up.)
    middle = np.array([0.0, (L["nasion"][1] + L["back"][1]) / 2, eye[2] + 0.02])
    for up in (25, 50, 72):
        for round_ in range(0, 360, 45):
            u, r = np.radians(up), np.radians(round_)
            d = np.array([np.sin(r) * np.cos(u), -np.cos(r) * np.cos(u), np.sin(u)])
            hit = head.ray(middle, d, 0.4)
            if hit is not None:
                L[f"skull_{up}_{round_}"] = hit
    return L


# ── The warp ────────────────────────────────────────────────────────────────────────────────────────────


class Warp:
    """A thin-plate spline in 3D from points `a` to points `b` (its kernel |r|), smoothed by `smooth`."""

    def __init__(self, a, b, smooth=0.0, weights=None):
        a, b = np.asarray(a, float), np.asarray(b, float)
        n = len(a)
        K = np.linalg.norm(a[:, None] - a[None], axis=2)
        K += np.diag(smooth / (np.ones(n) if weights is None else np.asarray(weights)))
        P = np.hstack([np.ones((n, 1)), a])
        A = np.zeros((n + 4, n + 4))
        A[:n, :n], A[:n, n:], A[n:, :n] = K, P, P.T
        rhs = np.zeros((n + 4, 3))
        rhs[:n] = b
        solved = np.linalg.solve(A, rhs)
        self.a, self.w, self.affine = a, solved[:n], solved[n:]

    def __call__(self, p):
        p = np.atleast_2d(np.asarray(p, float))
        out = np.hstack([np.ones((len(p), 1)), p]) @ self.affine
        for start in range(0, len(p), 2000):
            chunk = p[start : start + 2000]
            out[start : start + 2000] += np.linalg.norm(chunk[:, None] - self.a[None], axis=2) @ self.w
        return out


def warp(old, new):
    """The warp from the old head to the new: by the landmarks, then refined by points all over the old head's skin
    carried by it onto the new one's skin (the nearest point there, if within 12 mm)."""
    La, Lb = landmarks(old), landmarks(new)
    names = sorted(set(La) & set(Lb))
    a = np.array([La[n] for n in names])
    b = np.array([Lb[n] for n in names])
    first = Warp(a, b)
    centre = (La["nasion"] + La["back"]) / 2
    region = old.points[(np.linalg.norm(old.points - centre, axis=1) < 0.16) & (old.points[:, 2] > La["mouth"][2] - 0.12)]
    rng = np.random.default_rng(3)
    sample = region[rng.choice(len(region), min(900, len(region)), replace=False)]
    carried = first(sample)
    near = np.array([new.nearest(p)[0] for p in carried])
    keep = np.linalg.norm(near - carried, axis=1) < 0.012
    both_a = np.vstack([a, sample[keep]])
    both_b = np.vstack([b, near[keep]])
    weights = np.concatenate([np.full(len(a), 20.0), np.ones(int(keep.sum()))])
    second = Warp(both_a, both_b, smooth=2e-4, weights=weights)
    _move, second.scale = similarity(a, b, np.ones(len(a)))
    miss = np.linalg.norm(second(a) - b, axis=1)
    skin = np.abs(new.off(second(region[::7])))
    log(f"the warp: {len(names)} landmarks and {int(keep.sum())} skin points; landmarks within {miss.max() * 1000:.1f} mm "
        f"(mean {miss.mean() * 1000:.1f}); the old skin carried onto the new within {np.median(skin) * 1000:.1f} mm (median), "
        f"{np.quantile(skin, 0.95) * 1000:.1f} mm (95%); the new head {second.scale:.3f} times the old")
    for n in ("eye_l", "nasion", "nose_tip", "mouth_l", "chin", "crown", "back", "ear_top_l", "ear_lobe_l", "ear_front_l", "ear_outer_l", "temple_l"):
        log(f"  {n:12s} old {np.round(La[n], 3)}  new {np.round(Lb[n], 3)}")
    return second, La, Lb


# ── Fitting a piece ─────────────────────────────────────────────────────────────────────────────────────


def parts_of(points, edges, gap=None):
    """Which part each point is in: pieces of the mesh joined by edges, or within `gap` (GROUP_GAP) of each other."""
    gap = GROUP_GAP if gap is None else gap
    parent = np.arange(len(points))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    def join(i, j):
        i, j = root(i), root(j)
        if i != j:
            parent[max(i, j)] = min(i, j)

    for i, j in edges:
        join(i, j)
    tree = KDTree(len(points))
    for i, p in enumerate(points):
        tree.insert(p, i)
    tree.balance()
    for i, p in enumerate(points):
        for _co, j, _d in tree.find_range(p, gap):
            join(i, j)
    roots = np.array([root(i) for i in range(len(points))])
    return np.unique(roots, return_inverse=True)[1]


def similarity(a, b, w, scale=None, within=None):
    """The rotation, uniform scale and move taking points `a` nearest to `b`, weighted by `w` (Umeyama); its scale
    `scale` if given, or kept `within` (least, most)."""
    w = w / w.sum()
    ma, mb = w @ a, w @ b
    A, B = a - ma, b - mb
    cov = (B * w[:, None]).T @ A
    U, S, Vt = np.linalg.svd(cov)
    d = np.sign(np.linalg.det(U @ Vt))
    D = np.diag([1, 1, d])
    R = U @ D @ Vt
    s = (S * np.diag(D)).sum() / (w @ (A * A).sum(axis=1))
    if scale is not None:
        s = scale
    elif within is not None:
        s = float(np.clip(s, *within))
    return lambda p: s * (p - ma) @ R.T + mb, s


def keep_clear(points, neighbours, new, clear, passes=12, triangles=None, dense=False):
    room = clear if callable(clear) else (lambda _p: clear)
    """Points pushed out to `clear` off the new skin wherever nearer or under it, the push spread over their
    neighbours so the surface stays smooth, and pushed again until none is nearer. With `triangles` (the piece's), its
    faces too: wherever the skin comes through one between its points (a coarse mask over the nose), the face is
    pushed out over it; looked for at the skin's points, and (`dense`) at its triangles' middles and edges' too (a
    knuckle through a glove between both's points). Returns the points and how many points of skin come through."""
    skin = None
    if triangles is not None:
        lo, hi = points.min(axis=0) - 0.01, points.max(axis=0) + 0.01
        near = np.unique(new.triangles)
        near = near[np.all((new.points[near] > lo) & (new.points[near] < hi), axis=1)]
        at = new.points[near]
        if dense:
            tris = new.triangles[np.isin(new.triangles, near).all(axis=1)]
            corners = new.points[tris]
            at = np.concatenate([at, corners.mean(axis=1), (corners + np.roll(corners, 1, axis=1)).reshape(-1, 3) / 2])
        skin = [(q, new.nearest(q)[1]) for q in at]
    through = 0
    for _ in range(passes):
        push = np.zeros_like(points)
        for i, p in enumerate(points):
            hit, normal, d = new.nearest(p)
            away = p - hit
            under = away @ normal < 0
            want = room(hit)
            if under or d < want:
                push[i] = normal * (want + d) if under else away / max(d, 1e-9) * (want - d)
        through = 0
        if skin is not None:
            tree = BVHTree.FromPolygons([Vector(p) for p in points], [tuple(int(i) for i in t) for t in triangles])
            for at, normal in skin:
                # (A ray from the skin inwards meeting the piece within THROUGH, inside the skin all the way: the piece
                # is under the skin there. One leaving the skin first has gone through a thin part, an ear.)
                hit, _n, face, depth = tree.ray_cast(Vector(at + normal * 1e-4), Vector(-normal), THROUGH)
                if hit is None or new.tree.ray_cast(Vector(at - normal * 1e-4), Vector(-normal), depth)[0] is not None:
                    continue
                # (Nor where more of the piece covers it, outside: the inside of a gas mask's valve, under its hood.)
                if tree.ray_cast(Vector(at + normal * 2e-4), Vector(normal), 0.05)[0] is not None:
                    continue
                through += 1
                # (The face lifted there by the least move of its corners: each by its share of the point.)
                corners = points[triangles[face]]
                share = np.linalg.lstsq(np.vstack([corners.T, np.ones(3)]), np.append(np.array(hit), 1.0), rcond=None)[0]
                share = np.clip(share, 0, 1)
                share /= max(share.sum(), 1e-9)
                want = depth + room(at)
                rise = np.minimum(want * share / max(share @ share, 1e-9), 3 * want)
                for i, amount in zip(triangles[face], rise):
                    if amount > np.linalg.norm(push[i]):
                        push[i] = normal * amount
        if not push.any():
            break
        for _ in range(4):
            spread = np.array([push[near].mean(axis=0) if near else push[i] for i, near in enumerate(neighbours)])
            larger = np.linalg.norm(spread, axis=1) > np.linalg.norm(push, axis=1)
            push[larger] = spread[larger]
        points = points + push
    return points, through


def draw_hem(points, mesh, neighbours, new, reach):
    """The edge of a hood (its points on one face only) drawn in to `reach` off the skin wherever further out, the
    move spread over the points next to them: the gas mask's hem stood out round the neck in flaps, as the pack
    fitted it. Returns the points and how many of the edge's were drawn in."""
    count = {}
    for poly in mesh.polygons:
        for key in poly.edge_keys:
            count[key] = count.get(key, 0) + 1
    edge = sorted({i for key, n in count.items() if n == 1 for i in key})
    # (Only the hood's own edge: the largest piece joined by edges, not the canister or the eyepieces.)
    piece = np.zeros(len(points), dtype=int) - 1
    for start in range(len(points)):
        if piece[start] >= 0:
            continue
        piece[start] = start
        stack = [start]
        while stack:
            i = stack.pop()
            for j in neighbours[i]:
                if piece[j] < 0:
                    piece[j] = start
                    stack.append(j)
    hood = np.bincount(piece).argmax()
    edge = [i for i in edge if piece[i] == hood]
    pull = np.zeros_like(points)
    for i in edge:
        hit, _normal, d = new.nearest(points[i])
        if d > reach:
            pull[i] = (hit - points[i]) * (1 - reach / d)
    drawn = int((np.linalg.norm(pull, axis=1) > 0).sum())
    for _ in range(10):
        spread = np.array([pull[near].mean(axis=0) * 0.85 if near else pull[i] for i, near in enumerate(neighbours)])
        larger = np.linalg.norm(spread, axis=1) > np.linalg.norm(pull, axis=1)
        pull[larger] = spread[larger]
    return points + pull, drawn


def skull_middle(L):
    """The middle of the head inside the skull: between the bridge of the nose and the back of the skull, over the eyes."""
    return np.array([0.0, (L["nasion"][1] + L["back"][1]) / 2, (L["eye_l"][2] + L["eye_r"][2]) / 2 + 0.02])


def scalp_of(L):
    """Whether a point of skin is where hair grows: over the hairline at the front, over the temples at the sides, and
    behind the ears down to the nape."""
    eye_z = (L["eye_l"][2] + L["eye_r"][2]) / 2
    ear_y = (L["ear_front_l"][1] + L["ear_front_r"][1]) / 2
    return lambda p: p[2] > eye_z + 0.05 or (p[2] > eye_z + 0.015 and abs(p[0]) > 0.055) or (p[1] > ear_y and p[2] > L["nape"][2] - 0.01)


def hat_clear(L, bare):
    """How far a hat keeps off the skin at a point of it: HAT_OVER_HAIR over the scalp, `bare` elsewhere."""
    scalp = scalp_of(L)
    return lambda p: HAT_OVER_HAIR if scalp(p) else bare


def hat_settle(points, new, L, lift=True):
    """A hat set down on the head as it would sit, moved straight up or down. One the pack fitted high (over the old
    body's hair) comes down till it rests on the skull (and the hair under it, hat_clear): more than SETTLED of its
    points over the eyes nearer than that. A rigid one in the skull (more than SETTLED of them under the skin) goes up
    till it's out, by HAT_LIFT at most (`lift`). Returns the points and how far up (less than 0: down)."""
    way = np.array([0.0, 0.0, 1.0])
    over = points[points[:, 2] > L["eye_l"][2]]
    over = over[:: max(1, len(over) // 1500)]
    clear = hat_clear(L, 0.001)
    room = np.array([clear(new.nearest(p)[0]) for p in over])
    touching = lambda at: (new.off(over + way * at) < room).mean() > SETTLED
    inside = lambda at: (new.off(over + way * at) < 0).mean() > SETTLED
    moved = 0.0
    if inside(0.0):
        while lift and moved < HAT_LIFT and inside(moved):
            moved += 0.0005
    else:
        while moved > -HAT_DROP and not touching(moved - 0.0005):
            moved -= 0.0005
    return points + way * moved, moved


def body_landmarks(head, L):
    """The body's landmarks, measured the same way on any body from its skin and joints: the front of the body's
    middle from the chin down (`profile`), the notch at the top of the breastbone, the bust's height, the navel, the
    crotch; and rings of points round the neck and trunk at heights between them (`ring_<level>_<k>`), each cast out
    from the middle of that height in RING_WAYS directions."""
    front = lambda x, z: head.ray((x, -1.0, z), (0, 1, 0))
    back = lambda x, z: head.ray((x, 1.0, z), (0, -1, 0))
    B = {}
    pelvis = head.joints["pelvis"]
    below = head.ray((0.0, pelvis[1], pelvis[2] - 0.3), (0, 0, 1))
    B["crotch"] = below
    zs = np.arange(B["crotch"][2] + 0.1, L["chin"][2], 0.002)
    profile = np.array([p if p is not None else (np.nan, np.nan, np.nan) for p in (front(0.0, z) for z in zs)])
    # (The navel: the deepest dent in the front of the belly, a hand over the crotch.)
    dent = lambda i: profile[i, 1] - (profile[max(i - 10, 0), 1] + profile[min(i + 10, len(zs) - 1), 1]) / 2
    belly = [i for i in range(len(zs)) if 0.15 < zs[i] - B["crotch"][2] < 0.38 and not np.isnan(profile[i, 1])]
    B["navel"] = profile[max(belly, key=dent)]
    # (The notch: the front of the neck comes forward into the chest there. The lowest height under the chin whose
    # front is still within 1 cm of the neck's own front.)
    neck = [i for i in range(len(zs)) if 0.04 < L["chin"][2] - zs[i] < 0.1 and not np.isnan(profile[i, 1])]
    neck_y = np.median(profile[neck, 1])
    down = [i for i in range(len(zs)) if L["chin"][2] - zs[i] < 0.22 and zs[i] < L["chin"][2] - 0.04 and profile[i, 1] > neck_y - 0.01]
    B["notch"] = profile[min(down)]
    chest = [p for p in (front(0.09, z) for z in np.arange(B["navel"][2] + 0.1, B["notch"][2] - 0.04, 0.003)) if p is not None]
    bust_z = min(chest, key=lambda p: p[1])[2]
    B["neck_front"] = front(0.0, (B["notch"][2] + L["chin"][2] - 0.04) / 2)
    levels = {"neck": [B["notch"][2] + f * (L["chin"][2] - 0.035 - B["notch"][2]) for f in (0.0, 0.33, 0.66, 1.0)],
              "chest": [B["notch"][2] - f * (B["notch"][2] - bust_z) for f in (0.33, 0.66, 1.0)],
              "belly": [bust_z - f * (bust_z - B["navel"][2]) for f in (0.5, 1.0)] + [B["navel"][2] - 0.5 * (B["navel"][2] - B["crotch"][2])]}
    for part, heights in levels.items():
        for n, z in enumerate(heights):
            f, b = front(0.0, z), back(0.0, z)
            middle = np.array([0.0, (f[1] + b[1]) / 2, z])
            for k in range(RING_WAYS):
                a = 2 * np.pi * k / RING_WAYS
                hit = head.ray(middle, (np.sin(a), -np.cos(a), 0.0), 0.4)
                if hit is not None:
                    B[f"ring_{part}{n}_{k}"] = hit
    return B


def body_warp(old, new, La, Lb):
    """The warp from the old body to the new over the neck, the trunk and the head: by the head's landmarks and the
    body's (body_landmarks), refined as the head's is by points of the old skin carried onto the new."""
    Ba, Bb = body_landmarks(old, La), body_landmarks(new, Lb)
    A, Bn = {**La, **Ba}, {**Lb, **Bb}
    names = sorted(set(A) & set(Bn) - {"profile"})
    a = np.array([A[n] for n in names])
    b = np.array([Bn[n] for n in names])
    first = Warp(a, b)
    region = old.points[(old.points[:, 2] > Ba["crotch"][2] + 0.05) & (np.abs(old.points[:, 0]) < 0.2)]
    rng = np.random.default_rng(4)
    sample = region[rng.choice(len(region), min(1500, len(region)), replace=False)]
    carried = first(sample)
    near = np.array([new.nearest(p)[0] for p in carried])
    keep = np.linalg.norm(near - carried, axis=1) < 0.012
    weights = np.concatenate([np.full(len(a), 20.0), np.ones(int(keep.sum()))])
    second = Warp(np.vstack([a, sample[keep]]), np.vstack([b, near[keep]]), smooth=2e-4, weights=weights)
    miss = np.abs(new.off(second(region[::9])))
    log(f"the body's warp: {len(names)} landmarks and {int(keep.sum())} skin points; the old skin carried onto the new "
        f"within {np.median(miss) * 1000:.1f} mm (median), {np.quantile(miss, 0.95) * 1000:.1f} mm (95%)")
    for n in ("notch", "neck_front", "navel", "crotch"):
        log(f"  {n:12s} old {np.round(Ba[n], 3)}  new {np.round(Bb[n], 3)}")
    return second, Ba, Bb


def limb_section(head, top, end, t, near=0.09):
    """The limb from joint `top` to `end`, cut across `t` of the way along: the middle of the skin's outline there (its
    triangles cut by the plane, within `near` of the line) and its mean radius, and the limb's line."""
    axis = end - top
    length = np.linalg.norm(axis)
    axis = axis / length
    at = top + axis * length * t
    tris = head.triangles
    side = (head.points - at) @ axis
    s = side[tris]
    cut = tris[(s.min(axis=1) < 0) & (s.max(axis=1) > 0)]
    if not len(cut):
        return None, axis, None
    edges = np.concatenate([cut[:, [0, 1]], cut[:, [1, 2]], cut[:, [2, 0]]])
    sa, sb = side[edges[:, 0]], side[edges[:, 1]]
    crossing = (sa < 0) != (sb < 0)
    e, sa, sb = edges[crossing], sa[crossing], sb[crossing]
    f = sa / (sa - sb)
    outline = head.points[e[:, 0]] + (head.points[e[:, 1]] - head.points[e[:, 0]]) * f[:, None]
    rel = outline - at
    outline = outline[np.linalg.norm(rel - np.outer(rel @ axis, axis), axis=1) < near]
    if len(outline) < 6:
        return None, axis, None
    middle = outline.mean(axis=0)
    return middle, axis, np.linalg.norm(outline - middle, axis=1).mean()


def narrowest(head, top, end, span):
    """How far along the limb (of its length, within `span`) it's narrowest: the wrist, or the ankle over its bones."""
    best = None
    for t in np.arange(span[0], span[1], 0.01):
        _middle, _axis, radius = limb_section(head, head.joints[top], head.joints[end], t)
        if radius is not None and (best is None or radius < best[1]):
            best = (t, radius)
    return best[0]


def fit_ring(points, old, new, piece_id, slot, at=None):
    """A bracelet or anklet: where it sits along the forearm or shin, from the limb's narrowest point (the wrist, the
    ankle over its bones; as a share of the limb's length), carried to the same place on the new limb: centred on its
    skin there, turned as the limb is turned, and sized (uniformly) to sit as near the skin as it did (RING_CLEAR for a
    bangle), never nearer than RING_LEAST; or put `at` (of the new limb's length) as given, one of a stack. Returns
    the points, its bone, its root on the skin, and a note (and its size, last)."""
    side = "l" if points[:, 0].mean() > 0 else "r"
    top, end = (f"lowerarm_{side}", f"hand_{side}") if slot == "wrists" else (f"calf_{side}", f"foot_{side}")
    span = (0.6, 1.15) if slot == "wrists" else (0.55, 1.0)
    o_top, o_end, n_top, n_end = old.joints[top], old.joints[end], new.joints[top], new.joints[end]
    o_axis = (o_end - o_top) / np.linalg.norm(o_end - o_top)
    o_t = ((points.mean(axis=0) - o_top) @ o_axis) / np.linalg.norm(o_end - o_top)
    o_w, n_w = narrowest(old, top, end, span), narrowest(new, top, end, span)
    n_t = n_w + (o_t - o_w)
    if slot == "ankles":
        # (An anklet rests just over the ankle's bones: the lowest place under the shin's narrowest whose skin is still
        # within ANKLE_ROOM of that narrowest. The two bodies' ankles differ too much to carry its place over as it was.)
        narrow = limb_section(new, n_top, n_end, n_w)[2]
        n_t = n_w
        for t in np.arange(n_w, n_w + 0.12, 0.005):
            radius = limb_section(new, n_top, n_end, t)[2]
            if radius is None or radius > narrow * ANKLE_ROOM:
                break
            n_t = t
    if slot == "wrists":
        # (A bracelet rests at the wrist, its whole width on the forearm's side of the wrist's narrowest, WRIST_ROOM
        # past it at most: the old body's hand began lower, and carried over as they were, a wide cuff or one worn
        # low came over the base of the hand.)
        limb = np.linalg.norm(n_end - n_top)
        half = np.ptp((points - points.mean(axis=0)) @ o_axis) / 2
        n_t = min(n_t, n_w + WRIST_ROOM - half / limb)
    if at is not None:
        n_t = at
    # (Centred on the limb's middle at its narrowest, moved along its line to the ring's place: cut lower, near the
    # joint, the outline takes in the heel or the instep and its middle wanders off the limb's.)
    w_mid, n_axis, _r = limb_section(new, n_top, n_end, n_w)
    n_mid = w_mid + n_axis * (n_t - n_w) * np.linalg.norm(n_end - n_top)
    # (The ring's own plane, from its points' spread, turned square to the new limb's line and centred on its skin
    # there: the pack's sat tilted on the old ankles, over the instep.)
    mean = points.mean(axis=0)
    _values, vectors = np.linalg.eigh(np.cov((points - mean).T))
    normal = vectors[:, 0] * np.sign(vectors[:, 0] @ o_axis)
    # (Its middle: the circle best through its points in its plane, not their mean, which a clasp or charm, thick
    # with points, pulls aside.)
    u, v = vectors[:, 2], vectors[:, 1]
    x, y = (points - mean) @ u, (points - mean) @ v
    (cx, cy, _c), *_ = np.linalg.lstsq(np.stack([x, y, np.ones_like(x)], axis=1), x * x + y * y, rcond=None)
    centre = mean + u * cx / 2 + v * cy / 2
    # (What it keeps facing the same way round the limb: up, for a forearm; forward, for an upright shin, whose
    # "up" would be its own line.)
    keep = np.array([0.0, 0.0, 1.0]) if slot == "wrists" else np.array([0.0, -1.0, 0.0])

    def frame(axis):
        up = keep - axis * (keep @ axis)
        up /= np.linalg.norm(up)
        return np.stack([axis, up, np.cross(axis, up)], axis=1)
    R = frame(n_axis) @ frame(normal).T
    o_gap = np.abs(old.off(points)).min()
    want = max(RING_CLEAR.get(piece_id, o_gap), RING_LEAST)
    place = lambda size: n_mid + (size * (points - centre)) @ R.T
    sub = slice(None, None, max(1, len(points) // 800))
    gap = lambda size: new.off(place(size)[sub]).min()
    low, high = 0.5, 2.0
    for _ in range(30):
        mid = (low + high) / 2
        low, high = (mid, high) if gap(mid) < want else (low, mid)
    size = high
    moved = place(size)
    hit = min((new.nearest(q) for q in moved[sub]), key=lambda h: h[2])
    return moved, top, hit[0], size, (f"{n_t:.2f} along the {'forearm' if slot == 'wrists' else 'shin'} (narrowest {n_w:.2f}, "
                                f"old {o_t:.2f} of {o_w:.2f}), sized {size:.3f}, {want * 1000:.1f} mm off")


def belly_facing(head, at):
    """Which way the belly faces round a point: its skin's normals 1.5 to 4 cm from it, together (not the navel's own
    dent, whose sides face every way)."""
    rel = np.linalg.norm(head.points - at, axis=1)
    ring = np.unique(head.triangles)
    ring = ring[(rel[ring] > 0.015) & (rel[ring] < 0.04)]
    normals = np.array([head.nearest(p)[1] for p in head.points[ring]])
    normals = normals[normals[:, 1] < 0]  # (the front's)
    way = normals.mean(axis=0)
    return way / np.linalg.norm(way)


def fit_stack(points, edges, old, new, piece_id, slot):
    """A stack of bangles, each its own ring (pieces of the mesh joined by edges, or touching): each fitted as fit_ring
    fits one, square to the limb and clearing the skin by its own gap, at its place in the stack as the pack had them
    (their spacing along the limb kept, in metres), the stack as a whole set at the wrist as one bracelet would be.
    Returns the points, the bone, and each ring's (root, size, nearest gap)."""
    ring = parts_of(points, edges, gap=STACK_TOUCH)
    side = "l" if points[:, 0].mean() > 0 else "r"
    top, end = (f"lowerarm_{side}", f"hand_{side}") if slot == "wrists" else (f"calf_{side}", f"foot_{side}")
    o_len = np.linalg.norm(old.joints[end] - old.joints[top])
    n_len = np.linalg.norm(new.joints[end] - new.joints[top])
    o_axis = (old.joints[end] - old.joints[top]) / o_len
    # (Where the whole stack goes, as one bracelet: fit_ring's own placing, read from its note's first number.)
    _m, _b, _r, _s, note = fit_ring(points, old, new, piece_id, slot)
    stack_t = float(note.split(" ")[0])
    stack_o = ((points.mean(axis=0) - old.joints[top]) @ o_axis) / o_len
    moved = points.copy()
    rings = []
    for k in range(ring.max() + 1):
        ids = np.flatnonzero(ring == k)
        o_t = ((points[ids].mean(axis=0) - old.joints[top]) @ o_axis) / o_len
        at = stack_t + (o_t - stack_o) * o_len / n_len
        moved[ids], bone, root, size, _note = fit_ring(points[ids], old, new, piece_id, slot, at=at)
        rings.append((root, size, new.off(moved[ids]).min()))
    return moved, bone, rings


def fit_navel(points, old, new, Ba, Bb):
    """A navel piece: moved from the old navel to the new, turned as the belly round it faces, its own size kept.
    Returns the points and a note."""
    facing = belly_facing
    a, b = facing(old, Ba["navel"]), facing(new, Bb["navel"])
    v = np.cross(a, b)
    c = a @ b
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    R = np.eye(3) + K + K @ K / (1 + c)
    return Bb["navel"] + (points - Ba["navel"]) @ R.T, f"turned {np.degrees(np.arccos(np.clip(c, -1, 1))):.1f} degrees"


def navel_bone(navel):
    """Which bone weights the Realistic body's skin within 3 cm of its navel most (read from realistic-body.glb)."""
    doc, accessor = read_glb(os.path.join(PACKAGE, "assets", "models", "realistic-body.glb"))
    node = next(n for n in doc["nodes"] if n.get("skin") is not None and doc["meshes"][n["mesh"]]["name"] == "realistic-body")
    names = [doc["nodes"][j]["name"] for j in doc["skins"][node["skin"]]["joints"]]
    totals = {}
    for primitive in doc["meshes"][node["mesh"]]["primitives"]:
        place = blender_axes(accessor(primitive["attributes"]["POSITION"]))
        near = np.linalg.norm(place - navel, axis=1) < 0.03
        for j, w in zip(accessor(primitive["attributes"]["JOINTS_0"])[near].astype(int).ravel(), accessor(primitive["attributes"]["WEIGHTS_0"])[near].ravel()):
            totals[names[j]] = totals.get(names[j], 0.0) + w
    share = {bone: w / sum(totals.values()) for bone, w in totals.items()}
    log("the skin round the navel: " + ", ".join(f"{bone} {w:.2f}" for bone, w in sorted(share.items(), key=lambda x: -x[1])[:3]))
    return max(share, key=share.get)


# ── Below the neck ──────────────────────────────────────────────────────────────────────────────────────

# Where each bone ends: at this joint (the last of a chain, on past its own joint as far as the bone before it ran).
LIMB_ENDS = {"pelvis": "spine_01", "spine_01": "spine_02", "spine_02": "spine_03", "spine_03": "neck_01", "neck_01": "Head"}
LIMB_LAST = {}
for _s in ("l", "r"):
    LIMB_ENDS.update({f"clavicle_{_s}": f"upperarm_{_s}", f"upperarm_{_s}": f"lowerarm_{_s}", f"lowerarm_{_s}": f"hand_{_s}",
                      f"hand_{_s}": f"middle_01_{_s}", f"thigh_{_s}": f"calf_{_s}", f"calf_{_s}": f"foot_{_s}", f"foot_{_s}": f"ball_{_s}"})
    LIMB_LAST[f"ball_{_s}"] = f"foot_{_s}"
    for _f in mr.FINGERS:
        LIMB_ENDS[f"{_f}_01_{_s}"], LIMB_ENDS[f"{_f}_02_{_s}"] = f"{_f}_02_{_s}", f"{_f}_03_{_s}"
        LIMB_LAST[f"{_f}_03_{_s}"] = f"{_f}_02_{_s}"
ROUND_LIMBS = ("upperarm", "lowerarm", "thigh", "calf")


def leaf_end(head, bone):
    """Where the last bone of a chain ends on a body: the furthest of its skin on along the line from the bone before
    it (a fingertip, the toes' tips), within FINGER_NEAR of that line (a finger's) or 6 cm (the toes')."""
    at = np.asarray(head.joints[bone], float)
    way = at - np.asarray(head.joints[LIMB_LAST[bone]], float)
    way /= np.linalg.norm(way)
    rel = head.points - at
    t = rel @ way
    side = np.linalg.norm(rel - np.outer(t, way), axis=1)
    near = (t > 0) & (t < 0.12) & (side < (0.06 if bone.startswith("ball_") else FINGER_NEAR * 0.75))
    return at + way * (t[near].max() if near.any() else 0.02)


def bone_frame(joints, bone, end=None):
    """A bone's joint, axes and length, found the same way on any body: along it from its joint to its end (`end`, for
    the last of a chain: leaf_end), and turned about that line by the knuckles (a hand's or a finger's: from the little
    finger's to the index finger's) or by the world's up (forward, for an upright bone). Its axes are the columns:
    across, along, and the third."""
    at = np.asarray(joints[bone], float)
    if end is None:
        end = np.asarray(joints[LIMB_ENDS[bone]], float) if bone in LIMB_ENDS else at + (at - np.asarray(joints[LIMB_LAST[bone]])) * 0.8
    length = np.linalg.norm(end - at)
    y = (end - at) / length
    side = bone[-1]
    if bone.startswith("hand_") or bone.split("_")[0] in mr.FINGERS:
        ref = np.asarray(joints[f"index_01_{side}"]) - np.asarray(joints[f"pinky_01_{side}"])
    else:
        ref = np.array([0.0, 0.0, 1.0]) if abs(y[2]) < 0.9 else np.array([0.0, -1.0, 0.0])
    x = ref - y * (ref @ y)
    x /= np.linalg.norm(x)
    return at, np.stack([x, y, np.cross(x, y)], axis=1), length


def toes_covered(head):
    """The skin with each foot's toes under one cover (the hull of the skin in front of the ball of the foot), for a sock
    to lie over: it bridges the gaps between the toes, as cloth does, and the toes' tips stay under it."""
    import bmesh

    points, triangles = [head.points], [head.triangles[~np.zeros(len(head.triangles), bool)]]
    inside = np.zeros(len(head.points), bool)
    for side in ("l", "r"):
        ankle, F, _lo, _hi = foot_box(head, side)
        ball = (np.asarray(head.joints[f"ball_{side}"], float) - ankle) @ F
        local = (head.points - ankle) @ F
        toes = (local[:, 1] > ball[1] - 0.01) & (local[:, 2] < 0) & (np.abs(local[:, 0]) < 0.08)
        inside |= toes
        bm = bmesh.new()
        for p in head.points[toes]:
            bm.verts.new(p)
        hull = bmesh.ops.convex_hull(bm, input=bm.verts)
        faces = [f for f in hull["geom"] if isinstance(f, bmesh.types.BMFace)]
        bmesh.ops.recalc_face_normals(bm, faces=faces)  # (each out of the hull, for which side of it a point is)
        bm.verts.index_update()
        start = sum(len(p) for p in points)
        points.append(np.array([v.co[:] for v in bm.verts]))
        triangles.append(np.array([[start + f.verts[0].index, start + f.verts[k].index, start + f.verts[k + 1].index]
                                   for f in faces for k in range(1, len(f.verts) - 1)]))
        bm.free()
    triangles[0] = head.triangles[~inside[head.triangles].all(axis=1)]
    return Head(np.concatenate(points), np.concatenate(triangles), head.eyes, head.lips)


def foot_box(head, side):
    """A foot's box: its skin under the ankle's joint, in the foot's own axes (across, forward along the ground to the
    ball of the foot, up), and the least and most of it along each. (The ankle's joint sits at different heights in
    the two feet, so a foot is carried by its box, not by its bones.)"""
    ankle = np.asarray(head.joints[f"foot_{side}"], float)
    forward = np.asarray(head.joints[f"ball_{side}"], float) - ankle
    forward[2] = 0.0
    forward /= np.linalg.norm(forward)
    up = np.array([0.0, 0.0, 1.0])
    F = np.stack([np.cross(forward, up), forward, up], axis=1)
    local = (head.points - ankle) @ F
    local = local[(local[:, 2] < 0) & (np.abs(local[:, 0]) < 0.08) & (local[:, 1] > -0.12) & (local[:, 1] < 0.35)]
    return ankle, F, local.min(axis=0), local.max(axis=0)


def limb_maps(old, new, bones):
    """For each bone, the move taking the old body's bone onto the new one's: its joint to the new joint, its axes to
    the new axes, stretched along it as the bone is longer and across it as the limb is thicker (a round limb's or a
    finger's mean radius halfway along; a hand's knuckles' width). {bone: (old joint, old axes, new joint, new axes
    stretched)}."""
    maps = {}
    for bone in bones:
        if bone not in old.joints or bone not in new.joints or (bone not in LIMB_ENDS and bone not in LIMB_LAST):
            continue
        last = bone in LIMB_LAST
        a, Fa, la = bone_frame(old.joints, bone, leaf_end(old, bone) if last else None)
        b, Fb, lb = bone_frame(new.joints, bone, leaf_end(new, bone) if last else None)
        across = lb / la
        kind = bone.split("_")[0]
        if kind in ROUND_LIMBS or kind in mr.FINGERS:
            near = 0.09 if kind in ROUND_LIMBS else FINGER_NEAR
            ra = limb_section(old, a, a + Fa[:, 1] * la, 0.5, near)[2]
            rb = limb_section(new, b, b + Fb[:, 1] * lb, 0.5, near)[2]
            if ra and rb:
                across = rb / ra
        elif kind == "hand":
            side = bone[-1]
            width = lambda J: np.linalg.norm(np.asarray(J[f"index_01_{side}"]) - np.asarray(J[f"pinky_01_{side}"]))
            across = width(new.joints) / width(old.joints)
        maps[bone] = (a, Fa, b, Fb @ np.diag([across, lb / la, across]))
    for side in ("l", "r"):
        # (A foot and its toes: by its box, foot_box.)
        if f"foot_{side}" in maps or f"ball_{side}" in maps:
            ao, Fo, lo_o, hi_o = foot_box(old, side)
            an, Fn, lo_n, hi_n = foot_box(new, side)
            box = (ao + Fo @ lo_o, Fo, an + Fn @ lo_n, Fn @ np.diag((hi_n - lo_n) / (hi_o - lo_o)))
            for bone in (f"foot_{side}", f"ball_{side}"):
                if bone in maps:
                    maps[bone] = box
    return maps


def retarget(points, weights, maps):
    """Points carried from the old body to the new by the bones they were weighted to (each bone's move, limb_maps,
    blended by the weights)."""
    out = np.zeros_like(points)
    total = np.zeros(len(points))
    for bone, w in weights.items():
        if bone in maps:
            a, Fa, b, Fb = maps[bone]
            out += w[:, None] * (b + ((points - a) @ Fa) @ Fb.T)
            total += w
    some = total > 0
    out[some] /= total[some, None]
    out[~some] = points[~some]
    return out


def conform(points, neighbours, d_old, new, clear, inner=None, moves=None, spread=None, reach=None, smooth=6):
    """Points set off the new skin as they stood off the old: each of `inner` (all, if not given) `clear` off it plus
    however much further than the nearest of them it stood off the old skin (`d_old`): a sock's frill, a glove's web
    between the fingers, a vest's pouches keep their own depth. Each move shared over `spread` (metres: a pouch moves
    as one) and with its neighbours (`smooth` times); the rest of the points moved as the inner ones nearest them,
    less and less `reach` away. Only `moves` move, if given."""
    count = len(points)
    inner = np.ones(count, bool) if inner is None else inner
    ids = np.flatnonzero(inner)
    least = np.quantile(d_old[ids], 0.02)
    move = np.zeros_like(points)
    for i in ids:
        hit, normal, d = new.nearest(points[i])
        away = points[i] - hit
        way, off = (away / d, d) if away @ normal >= 0 and d > 1e-7 else (normal, -d)
        move[i] = way * (clear + max(0.0, d_old[i] - least) - off)
    if spread:
        sample = ids[:: max(1, len(ids) // 1500)]
        tree = KDTree(len(sample))
        for k, i in enumerate(sample):
            tree.insert(points[i], k)
        tree.balance()
        shared = move.copy()
        for i in ids:
            near = tree.find_range(points[i], 3 * spread)
            if near:
                w = np.exp(-np.array([d for _c, _k, d in near]) ** 2 / (2 * spread * spread))
                shared[i] = w @ move[sample[[k for _c, k, _d in near]]] / w.sum()
        move[ids] = shared[ids]
    rest = np.flatnonzero(~inner)
    if len(rest):
        tree = KDTree(len(ids))
        for k, i in enumerate(ids):
            tree.insert(points[i], k)
        tree.balance()
        for i in rest:
            near = tree.find_n(points[i], 6)
            d = np.array([max(dist, 1e-6) for _c, _k, dist in near])
            w = 1 / d
            move[i] = w @ move[ids[[k for _c, k, _d in near]]] / w.sum() * (np.exp(-d.min() / reach) if reach else 1.0)
    if moves is not None:
        move[~moves] = 0
    for _ in range(smooth):
        mean = np.array([move[near].mean(axis=0) if near else move[i] for i, near in enumerate(neighbours)])
        move = 0.5 * move + 0.5 * mean
        if moves is not None:
            move[~moves] = 0
    return points + move


def palm_of(head, side):
    """A hand's palm: its wrist's joint, the knuckles' line across (from the little finger's to the index finger's), its
    line along (from the wrist to the middle finger's knuckle), and the way the palm faces (towards the body's middle,
    as the hands hang)."""
    J = head.joints
    wrist = np.asarray(J[f"hand_{side}"], float)
    along = np.asarray(J[f"middle_01_{side}"]) - wrist
    along /= np.linalg.norm(along)
    across = np.asarray(J[f"index_01_{side}"]) - np.asarray(J[f"pinky_01_{side}"])
    across -= along * (across @ along)
    across /= np.linalg.norm(across)
    palm = np.cross(across, along)
    if palm[0] * (1 if side == "r" else -1) < 0:
        palm = -palm
    return wrist, across, along, palm


def grip_line(head, side):
    """The line a closed hand grips along: on the palm's skin, from under the index finger's knuckle to the heel of the
    hand (HELD_HEEL of the way from the wrist's joint to the little finger's knuckle), each found by a ray from inside
    the hand out through the palm."""
    wrist, _across, _along, palm = palm_of(head, side)
    knuckle = np.asarray(head.joints[f"index_01_{side}"], float)
    heel = wrist + HELD_HEEL * (np.asarray(head.joints[f"pinky_01_{side}"]) - wrist)
    return head.ray(knuckle, palm, 0.06), head.ray(heel, palm, 0.06), palm


def finger_skin(head, side, finger="ring"):
    """A finger's own skin (its first two bones' length, and the knuckle's), as a Head to measure against: the skin
    nearer that finger's line than any other's, within FINGER_NEAR of it."""
    J = head.joints
    lines = {}
    for f in mr.FINGERS:
        a, b, c = (np.asarray(J[f"{f}_0{k}_{side}"], float) for k in (1, 2, 3))
        lines[f] = (a - (b - a) * 0.3, c)

    def distance(p, line):
        a, b = line
        t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        return np.linalg.norm(p - (a + np.outer(t, b - a)), axis=1)

    gaps = np.stack([distance(head.points, lines[f]) for f in mr.FINGERS], axis=1)
    own = (np.argmin(gaps, axis=1) == mr.FINGERS.index(finger)) & (gaps[:, mr.FINGERS.index(finger)] < FINGER_NEAR)
    tris = head.triangles[own[head.triangles].all(axis=1)]
    return Head(head.points, tris, head.eyes, head.lips)


def fit_finger_ring(points, old, new):
    """A ring: where it sat along the ring finger's first bone (of its length), carried to the same place on the new
    finger: centred on the finger's skin there, square to it, turned round it as it was (from the back of the hand),
    and sized to sit FINGER_RING_CLEAR off that finger's skin. Returns the points, its bone, its root and a note."""
    side = "l" if points[:, 0].mean() > 0 else "r"
    top, end = f"ring_01_{side}", f"ring_02_{side}"
    o_top, o_end = old.joints[top], old.joints[end]
    o_axis = (o_end - o_top) / np.linalg.norm(o_end - o_top)
    mean = points.mean(axis=0)
    _values, vectors = np.linalg.eigh(np.cov((points - mean).T))
    normal = vectors[:, 0] * np.sign(vectors[:, 0] @ o_axis)
    u, v = vectors[:, 2], vectors[:, 1]
    x, y = (points - mean) @ u, (points - mean) @ v
    (cx, cy, _c), *_ = np.linalg.lstsq(np.stack([x, y, np.ones_like(x)], axis=1), x * x + y * y, rcond=None)
    centre = mean + u * cx / 2 + v * cy / 2
    o_t = ((centre - o_top) @ o_axis) / np.linalg.norm(o_end - o_top)
    n_top, n_end = new.joints[top], new.joints[end]
    middle, n_axis, _r = limb_section(new, n_top, n_end, o_t, FINGER_NEAR)
    if middle is None:
        middle = n_top + (n_end - n_top) * o_t
    back_old, back_new = -palm_of(old, side)[3], -palm_of(new, side)[3]

    def frame(axis, keep):
        up = keep - axis * (keep @ axis)
        up /= np.linalg.norm(up)
        return np.stack([axis, up, np.cross(axis, up)], axis=1)
    R = frame(n_axis, back_new) @ frame(normal, back_old).T
    finger = finger_skin(new, side)
    place = lambda size: middle + (size * (points - centre)) @ R.T
    sub = slice(None, None, max(1, len(points) // 800))
    low, high = 0.5, 2.0
    for _ in range(30):
        mid = (low + high) / 2
        low, high = (mid, high) if finger.off(place(mid)[sub]).min() < FINGER_RING_CLEAR else (low, mid)
    moved = place(high)
    hit = min((finger.nearest(q) for q in moved[sub]), key=lambda h: h[2])
    return moved, top, hit[0], f"{o_t:.2f} along the ring finger, sized {high:.3f}, {FINGER_RING_CLEAR * 1000:.1f} mm off it"


def geodesic(points, neighbours, start):
    """How far each point is from the `start` points along the mesh's edges (Dijkstra); inf where it can't be reached."""
    import heapq

    far = np.full(len(points), np.inf)
    queue = [(0.0, int(i)) for i in start]
    far[start] = 0.0
    heapq.heapify(queue)
    while queue:
        d, i = heapq.heappop(queue)
        if d > far[i]:
            continue
        for j in neighbours[i]:
            nd = d + np.linalg.norm(points[j] - points[i])
            if nd < far[j]:
                far[j] = nd
                heapq.heappush(queue, (nd, j))
    return far


def fit_back(points, neighbours, d_old, new, Tb):
    """Wings: moved whole (turned and moved, their size kept) as the body's warp moves their attachment (their points
    within WING_NEAR of the old skin, the nearest weighted most), then the attachment (and a harness's straps) set
    WING_TOUCH off the new back as it stood off the old, the move fading WING_REACH into the wing. Returns the
    points, their root (the upper back's middle at the attachment's height) and a note."""
    near = d_old < WING_NEAR
    move, _s = similarity(points[near], Tb(points[near]), np.exp(-d_old[near] / 0.01), scale=1.0)
    moved = move(points)
    moved = conform(moved, neighbours, d_old, new, WING_TOUCH, inner=near, reach=WING_REACH)
    back = moved[near & (moved[:, 1] > 0)]
    height = np.median(back[:, 2]) if len(back) else np.median(moved[near][:, 2])
    root = new.ray((0.0, 1.0, height), (0, -1, 0))
    off = new.off(moved[near])
    return moved, root, f"attachment {off.min() * 1000:.1f} to {np.median(off) * 1000:.1f} mm off the back (median)"


def fit_tail(points, neighbours, d_old, old, new, Tb):
    """A tail: its base (its end nearer the old body's own tail root) turned as the body's
    warp turns it, set on the new sacrum (TAIL_ROOT) TAIL_SINK into the skin, then swung back about the root till it's
    TAIL_CLEAR off the buttocks and legs past TAIL_FREE along it. Returns the points, its root, its centreline (from
    the root to the tip, along its middle: TAIL_LINE slices of it by the distance along it) and a note."""
    # (Its two ends: the furthest point along it from any, and the furthest from that. Its base is the one nearer the
    # old body's own tail root, and its points within 3 cm of that end along it.)
    first = geodesic(points, neighbours, [0])
    first[~np.isfinite(first)] = -1
    one = int(np.argmax(first))
    from_one = geodesic(points, neighbours, [one])
    from_one[~np.isfinite(from_one)] = -1
    other = int(np.argmax(from_one))
    tail_root = old.joints["tail_01"]
    end = min((one, other), key=lambda i: np.linalg.norm(points[i] - tail_root))
    base = geodesic(points, neighbours, [end]) < 0.03
    move, _s = similarity(points[base], Tb(points[base]), np.ones(int(base.sum())), scale=1.0)
    moved = move(points)
    root, normal, _d = new.nearest(np.array(TAIL_ROOT))
    # (Its first stretch, from the base to TAIL_FREE along it, turned to leave the sacrum out and down at TAIL_OUT
    # from the skin's normal, as a tail does: the pack's lay down along the old buttocks.)
    along = geodesic(moved, neighbours, np.flatnonzero(base))
    start = moved[base].mean(axis=0)
    stretch = moved[(along > TAIL_FREE * 0.7) & (along < TAIL_FREE * 1.3)]
    if len(stretch):
        was = stretch.mean(axis=0) - start
        was /= np.linalg.norm(was)
        want = normal * np.cos(np.radians(TAIL_OUT)) + np.array([0.0, 0.0, -1.0]) * np.sin(np.radians(TAIL_OUT))
        want /= np.linalg.norm(want)
        v, c = np.cross(was, want), was @ want
        K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
        moved = start + (moved - start) @ (np.eye(3) + K + K @ K / (1 + c)).T
    centre = moved[base].mean(axis=0)
    at, _n, _d = new.nearest(centre)
    moved += root - at
    moved -= normal * (new.off(moved[base]).min() + TAIL_SINK)
    along = geodesic(moved, neighbours, np.flatnonzero(base))
    along[~np.isfinite(along)] = np.linalg.norm(moved[~np.isfinite(along)] - root, axis=1)
    free = along > TAIL_FREE
    swing = lambda p, a: root + (p - root) @ np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]).T
    turned = 0
    while turned < 60 and new.off(swing(moved[free], np.radians(turned))[:: max(1, int(free.sum()) // 600)]).min() < TAIL_CLEAR:
        turned += 2
    moved = swing(moved, np.radians(turned))
    # (Out of the buttocks: moved out along the skin's normal till nothing past its base is more than TAIL_FUR under
    # the skin, by TAIL_LIFT at most; a fluffy base stands a little off the sacrum then.)
    past = along > TAIL_BASE
    lifted = 0.0
    while lifted < TAIL_LIFT and new.off(moved[past] + normal * lifted).min() < -TAIL_FUR:
        lifted += 0.0005
    moved += normal * lifted
    base_off = new.off(moved[base]).min()
    # (Its middle: the mean of each slice of it by the distance along it, from the root on.)
    edges = np.linspace(0, along.max(), TAIL_LINE + 1)
    middles = [root]
    for lo, hi in zip(edges[:-1], edges[1:]):
        inside = (along >= lo) & (along <= hi)
        if inside.any():
            middles.append(moved[inside].mean(axis=0))
    line = mr._smooth_line(np.array(middles), 10)
    clear = new.off(moved[free]).min()
    return moved, root, line, (f"swung back {turned} degrees, out {lifted * 1000:.1f} mm (its base {base_off * 1000:.1f} mm off the skin "
                               f"at the nearest); {clear * 1000:.0f} mm off the body past {TAIL_FREE * 100:.0f} cm")


def fit_held(points, edges, old, new, piece_id, side):
    """Something held: its handle (HELD) laid along the closed hand's grip (grip_line), touching the palm, the piece
    out past the index finger's knuckle (a bag's loops along it instead, the bag hanging straight down from them), and
    turned round it as HELD says. Returns the points, the root (the palm under the handle's middle), the grip line and a
    note."""
    span, facing = HELD[piece_id]
    a, b, palm = grip_line(new, side)
    old_palm = palm_of(old, side)[3]
    grip = (a - b) / np.linalg.norm(a - b)
    mean = points.mean(axis=0)
    _values, vectors = np.linalg.eigh(np.cov((points - mean).T))
    if facing == "hangs":
        # (A bag: its loops' tops, the quarter of each loop furthest from the bag.)
        part = parts_of(points, edges, gap=0.0005)
        sizes = np.bincount(part)
        loops = [k for k in range(len(sizes)) if k != np.argmax(sizes)]
        tops = []
        for k in loops:
            q = points[part == k]
            up = (q - mean) @ ((q.mean(axis=0) - mean) / np.linalg.norm(q.mean(axis=0) - mean))
            tops.append(q[up > np.quantile(up, 0.75)])
        handle = np.concatenate(tops)
        h_mean = handle.mean(axis=0)
        _hv, h_vectors = np.linalg.eigh(np.cov((handle - h_mean).T))
        u1 = h_vectors[:, 2] * np.sign(h_vectors[:, 2] @ palm_of(old, side)[1])
        hang = mean - h_mean
        u2 = hang - u1 * (hang @ u1)
        u2 /= np.linalg.norm(u2)
        down = np.array([0.0, 0.0, -1.0])
        g2 = down - grip * (down @ grip)
        g2 /= np.linalg.norm(g2)
        U = np.stack([u1, u2, np.cross(u1, u2)], axis=1)
        G = np.stack([grip, g2, np.cross(grip, g2)], axis=1)
        radius = np.ptp((handle - h_mean) @ h_vectors[:, 0]) / 2 + 0.004
    else:
        axis = vectors[:, 2]
        t = (points - mean) @ axis
        hand = old.joints[f"hand_{side}"]
        end_t = t.max() if (points[np.argmax(t)] - hand) @ (points[np.argmax(t)] - hand) < (points[np.argmin(t)] - hand) @ (points[np.argmin(t)] - hand) else t.min()
        from_end = np.abs(t - end_t)
        handle = points[(from_end >= span[0]) & (from_end <= span[1])]
        h_mean = handle.mean(axis=0)
        u1 = axis * np.sign(axis @ (mean - h_mean))
        rel = handle - h_mean
        radius = np.linalg.norm(rel - np.outer(rel @ u1, u1), axis=1).mean()
        wide = vectors[:, 1] if facing == "edge" else vectors[:, 0]
        u2 = wide - u1 * (wide @ u1)
        u2 /= np.linalg.norm(u2)
        u2 *= np.sign(u2 @ old_palm) or 1.0
        U = np.stack([u1, u2, np.cross(u1, u2)], axis=1)
        G = np.stack([grip, palm, np.cross(grip, palm)], axis=1)
    R = G @ U.T
    on_palm = (a + b) / 2
    # (The handle's side towards the palm, on it: a flat grip is deeper that way than its mean radius.)
    axis_at = on_palm + palm * max(-(((handle - h_mean) @ R.T) @ palm).min(), radius)
    moved = axis_at + (points - h_mean) @ R.T
    # (Off the palm where the handle would sink into it: the handle's points over the grip line's middle, not the open
    # fingers' or thumb's, which the closed hand moves.)
    lift = 0.0
    held = axis_at + (handle - h_mean) @ R.T
    share = ((held - b) @ (a - b)) / ((a - b) @ (a - b))
    held = held[(share > 0.15) & (share < 0.85)]
    before = new.off(held).min()
    while new.off(held + palm * lift).min() < 0.0005 and lift < 0.01:
        lift += 0.0005
    moved += palm * lift
    return moved, on_palm, (a, b), f"handle radius {radius * 1000:.0f} mm, {before * 1000:.1f} mm off the palm, lifted {lift * 1000:.1f} mm"


def fit_guitar(points, edges, neighbours, d_old, new, Tb):
    """The guitar: moved whole (its size kept) as the body's warp moves its points near the old skin, set forward till
    its body keeps GUITAR_CLEAR off the skin, then its strap (the part reaching over the shoulder) set over the skin as
    it lay over the old (conform), HUG_CLEAR["bag"] off it, the move fading where it meets the guitar. Returns the
    points, its strap (which points) and a note."""
    near = d_old < 0.03
    move, _s = similarity(points[near], Tb(points[near]), np.exp(-d_old[near] / 0.02), scale=1.0)
    moved = move(points)
    part = parts_of(moved, edges, gap=0.0005)
    strap_parts = [k for k in range(part.max() + 1) if moved[part == k][:, 2].max() > 1.3]
    strap = np.isin(part, strap_parts)
    forward = np.array([0.0, -1.0, 0.0])
    out = 0.0
    while new.off(moved[~strap][::3] + forward * out).min() < GUITAR_CLEAR and out < 0.08:
        out += 0.001
    moved += forward * out
    moved = conform(moved, neighbours, d_old, new, HUG_CLEAR["bag"], inner=strap & (d_old < 0.02), moves=strap, reach=0.04)
    return moved, strap, f"set {out * 1000:.0f} mm forward, its strap {int(strap.sum())} points"


def triangles_of(mesh):
    """A mesh's faces as triangles (fans), as point numbers."""
    return np.array([(poly.vertices[0], poly.vertices[k], poly.vertices[k + 1]) for poly in mesh.polygons for k in range(1, len(poly.vertices) - 1)])


def fit_body(piece_id, slot, points, edges, neighbours, weights, mesh, new, body):
    """A piece below the neck (LIMB_SLOTS, TRUNK_SLOTS, RIGID_BODY), fitted against the old body the pack fitted it to
    (`body`: its skin, and the warp from it to the new body). Returns the points, its bone, its roots, notes for the
    log, and its own extras (a tail's centreline, a held piece's grip), as points."""
    old, Tb = body["old"], body["Tb"]
    d_old = old.off(points)
    notes, more = [], {}
    used = {b: w for b, w in weights.items() if w.any() and b in new.joints}
    heaviest = max(used, key=lambda b: used[b].sum()) if used else "spine_02"
    if slot in LIMB_SLOTS | TRUNK_SLOTS:
        if slot in LIMB_SLOTS:
            moved = retarget(points, used, limb_maps(old, new, used))
        else:
            moved = Tb(points)
        over = toes_covered(new) if slot == "feet" else new
        moved = conform(moved, neighbours, d_old, over, HUG_CLEAR[slot], spread=HUG_SPREAD.get(slot))
        moved, through = keep_clear(moved, neighbours, over, HUG_LEAST[slot], passes=40, triangles=triangles_of(mesh), dense=True)
        notes.append(f"{through} points of skin through it")
        part = parts_of(moved, edges, gap=0.0005)
        sizes = np.bincount(part)
        big = [k for k in range(len(sizes)) if sizes[k] > 0.2 * sizes.max()] if slot in LIMB_SLOTS else [int(np.argmax(sizes))]
        roots = [new.nearest(moved[part == k].mean(axis=0))[0] for k in big]
        return moved, heaviest, roots, notes, more
    if slot == "fingers":
        moved, bone, root, note = fit_finger_ring(points, old, new)
        return moved, bone, [root], [note], more
    if slot == "back":
        moved, root, note = fit_back(points, neighbours, d_old, new, Tb)
        moved, _through = keep_clear(moved, neighbours, new, WING_TOUCH)
        return moved, "spine_03", [root], [note], more
    if slot == "tail":
        moved, root, line, note = fit_tail(points, neighbours, d_old, old, new, Tb)
        more["centreline"] = line
        return moved, "pelvis", [root], [note], more
    if slot in ("hand_right", "hand_left"):
        side = "r" if slot == "hand_right" else "l"
        moved, root, grip, note = fit_held(points, edges, old, new, piece_id, side)
        more["grip"] = list(grip)
        return moved, f"hand_{side}", [root], [note], more
    if slot == "instrument":
        moved, strap, note = fit_guitar(points, edges, neighbours, d_old, new, Tb)
        moved, _through = keep_clear(moved, neighbours, new, HUG_LEAST["bag"])
        hit = new.nearest(moved[strap][np.argmax(moved[strap][:, 2])])[0]
        return moved, "spine_02", [hit], [note], more
    raise ValueError(slot)


def apply_modifier(ob, kind, **settings):
    """A modifier of `kind` applied to `ob` (its vertex groups carried through)."""
    modifier = ob.modifiers.new("once", kind)
    for key, value in settings.items():
        setattr(modifier, key, value)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier="once")


def fit(piece_id, slot, T, old, new, La, Lb, rig, Tb=None, Ba=None, Bb=None, navel=None, bodies=None):
    """One piece: brought in, fitted, written as realistic-acc-<id>.glb. Returns a line for the log."""
    path = os.path.join(SOURCES, f"outfit-{piece_id}.glb")
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    brought = [ob for ob in bpy.data.objects if ob not in before]
    meshes = {ob.name.split(".")[0]: ob for ob in brought if ob.type == "MESH"}
    ob = meshes.get("female") or meshes["male"]
    sex = "female" if "female" in meshes else "male"
    for other in brought:
        if other is not ob:
            bpy.data.objects.remove(other)
    world = ob.matrix_world.copy()
    ob.parent = None
    if ob.data.shape_keys:
        ob.shape_key_clear()
    for modifier in list(ob.modifiers):
        ob.modifiers.remove(modifier)
    if slot in LIMB_SLOTS | TRUNK_SLOTS | RIGID_BODY:
        # (Its points split along its pictures' seams joined again, so it's moved as one surface.)
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bm.to_mesh(ob.data)
        bm.free()
    if piece_id in SUBDIVIDE:
        apply_modifier(ob, "SUBSURF", subdivision_type="SIMPLE", levels=1, render_levels=1)
    if piece_id in THIN_TO and len(ob.data.vertices) > THIN_TO[piece_id]:
        apply_modifier(ob, "DECIMATE", ratio=THIN_TO[piece_id] / len(ob.data.vertices))
    if slot in LIMB_SLOTS | TRUNK_SLOTS:
        # (A hug cut in triangles as it'll be written, so the faces kept clear of the skin are the ones drawn.)
        apply_modifier(ob, "TRIANGULATE")
    if piece_id in DROP:
        # (A piece of it left off: DROP.)
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bm.verts.ensure_lookup_table()
        seen = set()
        gone = []
        for v in bm.verts:
            if v.index in seen:
                continue
            group, stack = [], [v]
            seen.add(v.index)
            while stack:
                u = stack.pop()
                group.append(u)
                for e in u.link_edges:
                    w = e.other_vert(u)
                    if w.index not in seen:
                        seen.add(w.index)
                        stack.append(w)
            if DROP[piece_id](np.array([world @ u.co for u in group])):
                gone += group
        bmesh.ops.delete(bm, geom=gone, context="VERTS")
        bm.to_mesh(ob.data)
        bm.free()
    # (Its own weights to the old body's bones, for carrying it limb by limb: retarget.)
    weights = {}
    for group in ob.vertex_groups:
        weights[group.name] = np.zeros(len(ob.data.vertices))
    for v in ob.data.vertices:
        for g in v.groups:
            weights[ob.vertex_groups[g.group].name][v.index] = g.weight
    ob.vertex_groups.clear()
    ob.data.transform(world)
    ob.matrix_world.identity()
    mesh = ob.data
    points = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", points)
    points = points.reshape(-1, 3)
    edges = np.empty(len(mesh.edges) * 2, dtype=np.int64)
    mesh.edges.foreach_get("vertices", edges)
    edges = edges.reshape(-1, 2)
    kind = KIND.get(piece_id, "rigid")
    part = parts_of(points, edges) if piece_id not in WHOLE else np.zeros(len(points), dtype=int)
    neighbours = [[] for _ in points]
    for i, j in edges:
        neighbours[i].append(j)
        neighbours[j].append(i)
    roots, notes = [], []
    bone = "Head"
    more = {}
    marks = {**Lb, **(Bb or {})}
    if slot in LIMB_SLOTS | TRUNK_SLOTS | RIGID_BODY:
        moved, bone, roots, notes, more = fit_body(piece_id, slot, points, edges, neighbours, weights, mesh, new, bodies(sex))
    elif slot in ("wrists", "ankles") and piece_id in STACKS:
        moved, bone, rings = fit_stack(points, edges, old, new, piece_id, slot)
        roots += [root for root, _size, _gap in rings]
        notes.append(f"{len(rings)} rings, each sized " + ", ".join(f"{size:.3f}" for _root, size, _gap in rings)
                     + "; nearest " + ", ".join(f"{gap * 1000:.1f}" for _root, _size, gap in rings) + " mm off")
    elif slot in ("wrists", "ankles"):
        moved, bone, root, _size, note = fit_ring(points, old, new, piece_id, slot)
        roots.append(root)
        notes.append(note)
    elif slot == "belly" and kind == "rigid":
        moved, note = fit_navel(points, old, new, Ba, Bb)
        bone = navel
        roots.append(Bb["navel"])
        notes.append(note)
        off = new.off(moved)
        if (off < 0).mean() > STUD_UNDER:
            # (Mostly under the skin: drawn out of the navel along its normal till only its post or ring is.)
            normal = belly_facing(new, Bb["navel"])
            out = 0.0
            while (new.off(moved + normal * out) < 0).mean() > STUD_UNDER and out < 0.006:
                out += 0.00025
            moved += normal * out
            notes.append(f"drawn out {out * 1000:.2f} mm")
    elif kind == "hug":
        moved = (Tb if slot in BODY_SLOTS else T)(points)
        if slot == "belly":
            bone = navel
        if piece_id in HEM:
            moved, drawn = draw_hem(moved, mesh, neighbours, new, HEM[piece_id])
            notes.append(f"{drawn} points of its hem drawn in to {HEM[piece_id] * 1000:.0f} mm off the skin")
        clear = CLEAR.get(piece_id, JEWEL_CLEAR if slot in BODY_SLOTS else HAT_CLEAR)
        if slot == "head":
            clear = hat_clear(Lb, clear)
            moved, lifted = hat_settle(moved, new, Lb, lift=False)
            notes.append(f"set {'up' if lifted >= 0 else 'down'} {abs(lifted) * 1000:.1f} mm to sit on the skull")
        moved, through = keep_clear(moved, neighbours, new, clear, passes=20, triangles=triangles_of(mesh))
        notes.append(f"{through} points of skin through it")
        roots.append(marks[ROOT_AT.get(piece_id, ROOT_OF[slot] if slot != "face" else "midface")])
    else:
        moved = points.copy()
        near_old = np.abs(old.off(points))
        for p in range(part.max() + 1):
            ids = np.flatnonzero(part == p)
            weight = 0.15 + np.exp(-near_old[ids] / 0.02)
            # (A small part, jewellery, keeps the head's own scale: the warp's scale over a few millimetres is
            # the shapes of the two faces there, not the part's size. A larger one stays near it.)
            small = np.ptp(points[ids], axis=0).max() < SMALL
            move, scale = similarity(points[ids], T(points[ids]), weight, scale=T.scale if small else None,
                                     within=(T.scale * 0.92, T.scale * 1.08))
            moved[ids] = move(points[ids])
            span = np.ptp(moved[ids][:, 0])
            nearest = min((new.nearest(q) for q in moved[ids][:: max(1, len(ids) // 400)]), key=lambda h: h[2])
            roots.append(Lb[ROOT_AT.get(piece_id, ROOT_OF[slot])] if span > WRAPS and slot != "horns" else nearest[0])
            off = new.off(moved[ids])
            if slot == "horns" and off.min() > -HORN_SINK:
                # (A horn's base sunk HORN_SINK into the skin, so no gap shows round it.)
                moved[ids] -= nearest[1] * (off.min() + HORN_SINK)
                notes.append(f"sunk {(off.min() + HORN_SINK) * 1000:.1f} mm")
            elif slot == "ears" and (off < 0).mean() > STUD_UNDER:
                # (An earring mostly under the skin: drawn out along the skin's normal till only its post is.)
                out = 0.0
                while (new.off(moved[ids] + nearest[1] * out) < 0).mean() > STUD_UNDER and out < 0.004:
                    out += 0.00025
                moved[ids] += nearest[1] * out
                notes.append(f"drawn out {out * 1000:.2f} mm")
            notes.append(f"{scale:.3f}")
            if slot == "head":
                moved[ids], lifted = hat_settle(moved[ids], new, Lb)
                notes.append(f"set {'up' if lifted >= 0 else 'down'} {abs(lifted) * 1000:.1f} mm to sit on the skull")
        relieve = RELIEVE.get(piece_id, RELIEVE.get(slot)) if piece_id not in NOT_RELIEVED else None
        if relieve:
            rigid = moved
            moved, _through = keep_clear(moved, neighbours, new, hat_clear(Lb, relieve) if slot == "head" else relieve)
            bent = np.linalg.norm(moved - rigid, axis=1)
            notes.append(f"kept {relieve * 1000:.1f} mm off the skin{' (5 over the scalp)' if slot == 'head' else ''}: "
                         f"{(bent > 1e-5).sum()} points moved, at most {bent.max() * 1000:.1f} mm")
    mesh.vertices.foreach_set("co", moved.astype(np.float32).ravel())
    mesh.update()
    triangles = sum(len(poly.vertices) - 2 for poly in mesh.polygons)
    if piece_id in THIN and triangles > THIN[piece_id]:
        modifier = ob.modifiers.new("thinner", "DECIMATE")
        modifier.ratio = THIN[piece_id] / triangles
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier="thinner")
        triangles = sum(len(poly.vertices) - 2 for poly in mesh.polygons)
    final = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", final)
    final = final.reshape(-1, 3)
    off = new.off(final)
    # The piece, named and bound as the maker's other parts are.
    ob.name = mesh.name = piece_id
    for material in mesh.materials:
        if material:
            material.name = f"{piece_id}-{material.name.split('-')[-1].split('.')[0]}"
    extras = {"id": piece_id, "slot": slot, "kind": kind, "roots": [mr.to_gltf(r) for r in roots]}
    extras.update({key: [mr.to_gltf(p) for p in value] for key, value in more.items()})
    for holder in (ob, mesh):
        for key in list(holder.keys()):  # (the pack's own, brought in with it: outfit, body, layer…)
            del holder[key]
    for key, value in extras.items():
        ob[key] = value
        mesh[key] = value
    for material in mesh.materials:
        # (A piece without a picture, the pearl anklet: a plain pearl's colour.)
        if material and material.use_nodes and not any(n.type == "TEX_IMAGE" for n in material.node_tree.nodes):
            shader = material.node_tree.nodes.get("Principled BSDF")
            if shader and piece_id == "elvs_pearl_anklet_1":
                shader.inputs["Base Color"].default_value = PEARL
                shader.inputs["Roughness"].default_value = 0.3
    mr.skin_to(ob, rig, bone)
    notes.append(f"bound to {bone}")
    os.makedirs(OUT, exist_ok=True)
    target = os.path.join(OUT, f"realistic-acc-{piece_id}.glb")
    for other in bpy.data.objects:
        other.select_set(other in (rig, ob))
    bpy.ops.export_scene.gltf(
        filepath=target, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
        export_skins=True, export_animations=False, export_morph=False, export_materials="EXPORT",
        export_image_format="AUTO", export_extras=True,
    )
    line = (f"{piece_id}: {kind}, {part.max() + 1} part(s){'; ' + ', '.join(notes) if notes else ''}; {triangles} triangles; "
            f"{(off < -0.0005).sum()} points under the skin (deepest {-min(off.min(), 0) * 1000:.1f} mm), nearest "
            f"{off[off >= -0.0005].min() * 1000 if (off >= -0.0005).any() else 0:.1f} mm off; {os.path.getsize(target) / 1e3:.0f} KB")
    bpy.data.objects.remove(ob)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.images, bpy.data.armatures):
        for item in list(block):
            if item.users == 0:
                block.remove(item)
    return line


def main():
    only = set(sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else set()
    C = mr.read_character()
    joints, tails, _eyes, _joints_of = mr.rig_joints(C)
    new = new_head(C, joints)
    old = old_head()
    T, La, Lb = warp(old, new)
    body = {}
    if any(slot in BODY_SLOTS and (not only or only & set(ids)) for slot, ids in PIECES.items()):
        Tb, Ba, Bb = body_warp(old, new, La, Lb)
        body = {"Tb": Tb, "Ba": Ba, "Bb": Bb, "navel": navel_bone(Bb["navel"])}
    olds = {"female": {"old": old, "Tb": body.get("Tb")}}

    def bodies(sex):
        """The old body a piece was fitted to, and the warp from it to the new body (the male one's made when asked)."""
        if sex not in olds:
            other = old_head(sex)
            Tb_o, _Ba, _Bb = body_warp(other, new, landmarks(other), Lb)
            olds[sex] = {"old": other, "Tb": Tb_o}
        return olds[sex]

    rig = mr.make_rig(joints, tails)
    for slot, ids in PIECES.items():
        for piece_id in ids:
            if only and piece_id not in only:
                continue
            log("  " + fit(piece_id, slot, T, old, new, La, Lb, rig, bodies=bodies, **body))


if __name__ == "__main__":
    main()
