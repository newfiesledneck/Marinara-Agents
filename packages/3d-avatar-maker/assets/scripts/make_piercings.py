"""Body piercings for the Realistic body: earrings, an eyebrow bar and ring, nose, lip and navel jewellery.

Writes assets/models/accessories/realistic-acc-<id>.glb for each piece in PIECES, as make_accessories.py (beside this
file) writes the pack's pieces: one mesh named <id>, bound whole to one bone of the Realistic rig (make_realistic.py
make_rig), with glTF extras `{ id, slot, kind: "rigid", roots }`, `roots` the point of skin each separate piece goes
through, in glTF's axes, for the maker to carry it with the skin there as the sliders shape the body (and with the
face's moves, for a piece on the lips or nose). Its materials are `<id>-metal` (marked `part: "metal"`, as the pack
builder knows metal) and `<id>-gem`, plain colours with no picture.

Every piece is made here, procedurally, by ThatOneCan (CC0): rings, bars, balls and set stones in real jewellery's
sizes (wire 14g to 18g, 1.6 to 1.0 mm; rings 7 to 11 mm across inside; balls 3 to 5 mm), put where a piercer puts
them on the base shape's skin, measured: the ear lobes and rims from rays across the ear, the brow from the default
brows' hairs, the lips' edges from the character's lip mark, the nose and navel from rays into them. A stud sits on
the skin with its post into it; a ring goes in at its hole and round the edge it pierces (a lobe, a nostril, the
lip), the way round and size that hug the edge most closely while staying clear of the skin, searched (fit_ring);
a bar's balls sit on the skin either side of the flesh it goes through.

    blender --background --factory-startup --disable-autoexec --python make_piercings.py [-- <id> ...]
"""

import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_accessories as ma  # noqa: E402  (the skin to measure, and reading a .glb)
import make_realistic as mr  # noqa: E402  (the Realistic body: its character, rig and files)

OUT = os.path.join(mr.MODELS, "accessories")
log = mr.log

# Each piece's slot (the maker's Outfit tab, src/looks.js ACCESSORY_SLOTS).
PIECES = {
    "pierce_ear_studs": "ears", "pierce_ear_hoops_small": "ears", "pierce_helix": "ears", "pierce_industrial": "ears",
    "pierce_eyebrow_bar": "eyebrow", "pierce_eyebrow_ring": "eyebrow",
    "pierce_nostril_stud": "nose", "pierce_nostril_ring": "nose", "pierce_septum_ring": "nose", "pierce_bridge": "nose",
    "pierce_labret": "lips", "pierce_lip_ring": "lips", "pierce_snake_bites": "lips", "pierce_medusa": "lips",
    "pierce_navel_bar": "belly", "pierce_navel_ring": "belly",
}
SIDE = 1  # the side a one-sided piece is on: the character's left (+x)

# Sizes, metres. Wire by its radius (gauge: 14g 1.6 mm, 16g 1.2 mm, 18g 1.0 mm across).
G14, G16, G18 = 0.0008, 0.0006, 0.0005
SILVER = (0.86, 0.86, 0.88, 1.0)  # (linear: polished steel and silver)
METAL_ROUGH, METAL_METAL = 0.25, 0.9
GEMS = {"crystal": (0.82, 0.9, 1.0, 1.0), "pink": (0.9, 0.18, 0.42, 1.0)}
GEM_ROUGH, GEM_METAL = 0.04, 0.35
SIDES = 12  # round a wire
ROUND = 48  # round a ring
CLEAR = 0.00025  # how far a ring's wire keeps off the skin where it's out of it
PRESS = 0.0002  # how far a stud's back or a ball may press into the skin

LOBE_UP = 0.0055  # a lobe's hole over its lowest point
LOBE_FORWARD = 0.4  # and how far along the free lobe there from its front (the lobe runs on, joined, in front)
HELIX_IN = 0.0028  # a helix hole in from the rim's edge
BROW_IN = 0.011  # the eyebrow piercing in from the brow's outer end
BROW_SPAN = 0.0085  # between its two holes (the bar's balls), across the brow
NOSTRIL_UP = 0.0045  # the nostril hole over the ala's lower edge
NOSTRIL_BACK = 0.0125  # and behind the nose's tip
LIP_UNDER = 0.0035  # a lip stud under the lower lip's edge (the snake bites, a lip ring's hole)
LABRET_UNDER = 0.0045
MEDUSA_OVER = 0.0035  # the medusa over the upper lip's edge
SNAKE_X = 0.0125  # the snake bites each side of the middle
LIP_RING_X = 0.012
LIP_RING_UNDER = 0.0025  # a lip ring's hole under the lip's edge: near it, for a ring that hugs the lip
BRIDGE_X = 0.0068  # the bridge bar's balls each side of the middle
NAVEL_OVER = 0.006  # the navel's hole over the top of its hollow
NAVEL_LOW = 0.002  # the navel bar's lower stone under the hollow's deepest point
NAVEL_SAG = 0.003  # how far into the body the bar's curve goes, from straight
HELIX_AT = 55  # where on the rim a helix ring goes: degrees round from the back, up
INDUSTRIAL_AT = (122, 40)  # the industrial's holes: the forward helix, and the rim at the back
INDUSTRIAL_IN = 0.0025  # in from the rim's edge
INDUSTRIAL_DEEP = 0.0012  # and into it
SEPTUM_UP = 0.0025  # the septum's hole over the columella's underside
SEPTUM_GAP = math.radians(32)  # half the horseshoe's opening, round from its bottom
SEPTUM_OVER_LIP = 0.0012  # how far over the upper lip's edge its bottom keeps
BRIDGE_UP = 0.001  # the bridge bar over the eyes' middles


# ── The skin ────────────────────────────────────────────────────────────────────────────────────────────


class Skin(ma.Head):
    """The base shape's skin (all of it), to measure: rays, nearest points, which side of it a point is."""

    def cast(self, origin, direction, far=1.0):
        """The skin a ray meets first, and its normal there; or None."""
        d = Vector(direction).normalized()
        hit, normal, _i, _d = self.tree.ray_cast(Vector(origin), d, far)
        return None if hit is None else (np.array(hit), np.array(normal))

    def through(self, origin, direction, far=0.05, most=3):
        """The first `most` crossings of the skin along a ray, nearest first: [(point, normal)]."""
        d = np.asarray(direction, float) / np.linalg.norm(direction)
        out, at, gone = [], np.asarray(origin, float), 0.0
        while gone < far and len(out) < most:
            hit = self.cast(at, d, far - gone)
            if hit is None:
                break
            out.append(hit)
            gone += np.linalg.norm(hit[0] - at) + 1e-5
            at = hit[0] + d * 1e-5
        return out

    def normal(self, p, reach=0.0015):
        """The skin's outward normal at `p`, smoothed over `reach` round it."""
        _hit, n, _d = self.nearest(p)
        a = np.cross(n, [0, 0, 1] if abs(n[2]) < 0.9 else [1, 0, 0])
        a /= np.linalg.norm(a)
        b = np.cross(n, a)
        total = n.copy()
        for k in range(8):
            t = 2 * math.pi * k / 8
            total += self.nearest(p + reach * (math.cos(t) * a + math.sin(t) * b))[1]
        return total / np.linalg.norm(total)

    def front(self, x, z, way=(0, 1, 0)):
        """The skin a ray from in front meets at (x, z)."""
        return self.cast((x, -1.0, z), way)


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def across(v, n):
    """`v` with its part along `n` taken away, made a unit."""
    return unit(v - (v @ n) * n)


# ── Measuring: where each piercing goes ──────────────────────────────────────────────────────────────────


def ear_map(skin, sign, L):
    """An ear seen from its side: rays across from outside on a grid (y back, z up), each telling the first skin it
    meets and whether that is a free flap (in and out of the skin within 12 mm, then air): {"ys", "zs", "x" (the first
    skin's), "free", "out" (where the ray leaves the flap), "ear"}."""
    ys = np.arange(L[f"ear_front_{'l' if sign > 0 else 'r'}"][1] - 0.012, L[f"ear_back_{'l' if sign > 0 else 'r'}"][1] + 0.01, 0.0005)
    zs = np.arange(L[f"ear_lobe_{'l' if sign > 0 else 'r'}"][2] - 0.006, L[f"ear_top_{'l' if sign > 0 else 'r'}"][2] + 0.01, 0.0005)
    x = np.full((len(zs), len(ys)), np.nan)
    out = np.full((len(zs), len(ys)), np.nan)
    free = np.zeros((len(zs), len(ys)), dtype=bool)
    for a, z in enumerate(zs):
        for b, y in enumerate(ys):
            hits = skin.through((sign * 0.2, y, z), (-sign, 0, 0), 0.2)
            if not hits:
                continue
            x[a, b] = hits[0][0][0]
            if len(hits) >= 2 and abs(hits[0][0][0] - hits[1][0][0]) < 0.012 and (len(hits) == 2 or abs(hits[1][0][0] - hits[2][0][0]) > 0.0015):
                free[a, b] = True
                out[a, b] = hits[1][0][0]
    # (And all of the ear, joined to the head or not: what stands out of the side of the head more than 3 mm past the
    # head's side just in front of the ear, at each height.)
    ear = sign * x > sign * x[:, :1] + 0.003
    return {"ys": ys, "zs": zs, "x": x, "free": free, "out": out, "ear": ear}


def runs(row):
    """The runs of True in a row: [(first, last)]."""
    found, start = [], None
    for i, v in enumerate(list(row) + [False]):
        if v and start is None:
            start = i
        elif not v and start is not None:
            found.append((start, i - 1))
            start = None
    return found


def measure(C):
    """Where each piercing goes on the base shape: {name: value}, points in Blender's axes (metres)."""
    joints, _tails, _eyes, _joints_of = mr.rig_joints(C)
    head = ma.new_head(C, joints)
    skin = Skin(head.points, head.triangles, head.eyes, head.lips)
    L = ma.landmarks(skin)
    M = {"skin": skin, "L": L, "joints": joints}
    shape = C["shape"]

    # The ears: each lobe's hole, LOBE_UP over its lowest free point, in the middle of the free lobe there; and the
    # rim of each ear (the free flap's outline), for a helix hole and the industrial.
    for sign, side in ((1, "l"), (-1, "r")):
        E = ear_map(skin, sign, L)
        M[f"ear_{side}"] = E
        ys, zs, free = E["ys"], E["zs"], E["free"]
        rows = np.flatnonzero(free.any(axis=1))
        low = rows[0]
        at = int(np.argmin(np.abs(zs - (zs[low] + LOBE_UP))))
        first, last = max(runs(free[at]), key=lambda r: r[1] - r[0])
        b = int(first + LOBE_FORWARD * (last - first))
        entry = np.array([E["x"][at, b], ys[b], zs[at]])
        exit_ = np.array([E["out"][at, b], ys[b], zs[at]])
        M[f"lobe_{side}"] = {"entry": entry, "exit": exit_, "normal": skin.normal(entry), "span": (ys[first], ys[last])}
    # The brow: the default brows' hairs (realistic-brows-11.glb), their outer end on the left, and the brow's middle line.
    doc, accessor = ma.read_glb(os.path.join(mr.MODELS, "realistic-brows-11.glb"))
    hairs = ma.blender_axes(np.vstack([accessor(p["attributes"]["POSITION"]) for m in doc["meshes"] for p in m["primitives"]]))
    hairs = hairs[hairs[:, 0] * SIDE > 0]
    end = np.quantile(hairs[:, 0] * SIDE, 0.995)
    x = SIDE * (end - BROW_IN)
    near = hairs[np.abs(hairs[:, 0] - x) < 0.0015]
    line = near.mean(axis=0)
    beyond = hairs[np.abs(hairs[:, 0] - (x + SIDE * 0.004)) < 0.0015].mean(axis=0)
    M["brow"] = {"middle": line, "along": unit(beyond - line), "end": end}

    # The lips' edges (the character's lip mark), at a distance across.
    lips = shape[C["lip"] > 0.5]
    lips = lips[lips[:, 1] < L["mouth"][1] + 0.012]  # (the outside of the lips, not inside the mouth)

    def lip_edge(x, lower=True):
        near = lips[np.abs(lips[:, 0] - x) < 0.0012]
        return near[:, 2].min() if lower else near[:, 2].max()

    M["lip_edge"] = lip_edge
    # The nose. The columella's underside (rays up at the middle), from the tip back to where the lip starts; the
    # nostrils open either side of it.
    tip = L["nose_tip"]
    under = []
    for y in np.arange(tip[1] + 0.001, tip[1] + 0.02, 0.0005):
        hit = skin.cast((0.0, y, tip[2] - 0.04), (0, 0, 1), 0.06)
        if hit is None or hit[0][2] < tip[2] - 0.015:
            break
        under.append(hit[0])
    under = np.array(under)
    M["columella"] = under
    # A nostril's ala, from its side: at a depth `y`, the lowest height (going down from the tip) at which a ray from
    # the side still meets the ala rather than going under it into the nostril.
    def ala_edge(y):
        z = tip[2]
        while z > tip[2] - 0.02:
            hit = skin.cast((SIDE * 0.1, y, z - 0.00025), (-SIDE, 0, 0), 0.2)
            if hit is None or abs(hit[0][0]) < 0.008:  # (under the ala: the columella, inside)
                return z
            z -= 0.00025
        return z

    y = tip[1] + NOSTRIL_BACK
    M["ala"] = {"y": y, "edge": ala_edge(y)}
    return M


# ── Making the pieces ───────────────────────────────────────────────────────────────────────────────────


class Piece:
    """A piece's mesh as it's made: points, faces, each face's material (0 metal, 1 gem) and smoothness."""

    def __init__(self):
        self.points, self.faces, self.material, self.smooth = [], [], [], []

    def add(self, points, faces, material=0, smooth=True):
        start = len(self.points)
        self.points += [tuple(p) for p in points]
        self.faces += [tuple(start + i for i in f) for f in faces]
        self.material += [material] * len(faces)
        self.smooth += [smooth] * len(faces)

    def tube(self, path, r, closed=False, sides=SIDES, material=0):
        """A wire along `path`, `r` thick (its radius); an open one's ends capped."""
        P = np.asarray(path, float)
        n = len(P)
        T = np.array([P[(i + 1) % n] - P[i - 1] for i in range(n)]) if closed else np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        N = np.zeros_like(P)
        N[0] = across([0, 0, 1] if abs(T[0][2]) < 0.9 else [1, 0, 0], T[0])
        for i in range(1, n):
            N[i] = across(N[i - 1], T[i])
        if closed:
            # (The twist left where the wire meets itself, spread along it.)
            back = across(N[-1], T[0])
            twist = math.atan2(np.cross(back, N[0]) @ T[0], back @ N[0])
            for i in range(n):
                t = twist * i / n
                N[i] = N[i] * math.cos(t) + np.cross(T[i], N[i]) * math.sin(t)
        B = np.cross(T, N)
        angles = np.linspace(0, 2 * math.pi, sides, endpoint=False)
        points = [P[i] + r * (math.cos(a) * N[i] + math.sin(a) * B[i]) for i in range(n) for a in angles]
        faces = []
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for k in range(sides):
                m = (k + 1) % sides
                faces.append((i * sides + k, i * sides + m, j * sides + m, j * sides + k))
        if not closed:
            points += [P[0], P[-1]]
            c0, c1 = n * sides, n * sides + 1
            faces += [(c0, (k + 1) % sides, k) for k in range(sides)]
            faces += [(c1, (n - 1) * sides + k, (n - 1) * sides + (k + 1) % sides) for k in range(sides)]
        self.add(points, faces, material)

    def lathe(self, profile, centre, axis, segments=24, material=0, smooth=True, turn=0.0):
        """A shape turned round `axis` from `centre`: `profile` rows of (radius, height[, turn as a share of a
        step]); a row of radius 0 is one point."""
        z = unit(axis)
        x = across([0, 0, 1] if abs(z[2]) < 0.9 else [1, 0, 0], z)
        y = np.cross(z, x)
        c = np.asarray(centre, float)
        rows, points = [], []
        for row in profile:
            r, h = row[0], row[1]
            shift = (row[2] if len(row) > 2 else 0.0) + turn
            if r < 1e-9:
                rows.append([len(points)])
                points.append(c + h * z)
                continue
            ids = []
            for k in range(segments):
                a = 2 * math.pi * (k + shift) / segments
                ids.append(len(points))
                points.append(c + h * z + r * (math.cos(a) * x + math.sin(a) * y))
            rows.append(ids)
        faces = []
        for lo, hi in zip(rows[:-1], rows[1:]):
            if len(lo) == 1 and len(hi) == 1:
                continue
            for k in range(segments):
                m = (k + 1) % segments
                if len(lo) == 1:
                    faces.append((lo[0], hi[m], hi[k]))
                elif len(hi) == 1:
                    faces.append((lo[k], lo[m], hi[0]))
                elif smooth:
                    faces.append((lo[k], lo[m], hi[m], hi[k]))
                else:
                    faces += [(lo[k], lo[m], hi[m]), (lo[k], hi[m], hi[k])]
        # (Faced outward: the profile runs from the bottom up, so each face goes round the axis the right way.)
        self.add(points, faces, material, smooth)

    def ball(self, centre, r, axis=(0, 0, 1)):
        rows = 12
        self.lathe([(r * math.sin(math.pi * i / rows), -r * math.cos(math.pi * i / rows)) for i in range(rows + 1)], centre, axis, 20)

    def disc(self, centre, axis, r, thick):
        """A flat round back (an earring's clutch, a stud's disc), its face at `centre`, its back `thick` behind along -axis."""
        e = thick * 0.35
        self.lathe([(0, -thick), (r - e, -thick), (r, -thick + e), (r, -e), (r - e, 0), (0, 0)], centre, axis, 20)

    def set_stone(self, centre, axis, r, gem=1):
        """A round stone in a bezel cup, `r` the cup's radius, its back on `centre`, facing `axis`: the cup polished
        metal, the stone faceted (a brilliant's table, crown and girdle, eight-fold)."""
        self.lathe([(0, 0), (0.82 * r, 0), (0.97 * r, 0.08 * r), (r, 0.25 * r), (r, 0.5 * r), (0.95 * r, 0.6 * r),
                    (0.86 * r, 0.58 * r), (0.84 * r, 0.42 * r), (0, 0.42 * r)], centre, axis, 24)
        self.lathe([(0, 0.2 * r), (0.85 * r, 0.5 * r), (0.85 * r, 0.56 * r), (0.72 * r, 0.76 * r, 0.5), (0.46 * r, 0.88 * r),
                    (0, 0.88 * r)], centre, axis, 8, material=gem, smooth=False)

    def build(self, name, materials):
        # (Its UVs all at 0, as no picture is drawn on it: a new UV layer's own square on each face would split every point.)
        ob = mr.new_mesh(name, self.points, self.faces, uvs_per_vertex=np.zeros((len(self.points), 2)), materials=materials,
                         material_index=self.material)
        ob.data.polygons.foreach_set("use_smooth", np.array(self.smooth, dtype=bool))
        ob.data.update()
        return ob


def ring_points(centre, a, b, R, count=ROUND, start=0.0, stop=2 * math.pi, closed=True):
    """Points round a circle: centre + R (cos t a + sin t b)."""
    t = np.linspace(start, stop, count, endpoint=not closed)
    return np.asarray(centre) + R * (np.cos(t)[:, None] * np.asarray(a) + np.sin(t)[:, None] * np.asarray(b))


def fit_ring(skin, hole, n, toward, radii, wire, turns=(0,), tilts=(0,), hug=True, tissue=0.012, seam=0.0, must=None):
    """A ring through the skin at `hole` (its outward normal `n`) that goes round the edge `toward` lies: its
    centre, its plane's two ways (a: from the centre to the hole; b: the way it goes into the skin there) and its
    radius (to the wire's middle). Tried over `radii`, turned round `n` by `turns` and tilted toward the edge by `tilts`
    (degrees): a ring is kept if it is in the skin once only (at its hole, for at most `tissue`, the flesh pierced)
    and out of it everywhere else by its wire and CLEAR, away from where it goes in and out; but for stretches no
    longer than `seam` (where it passes between closed lips); and `must(its points)` says so, if given. Of those, the
    one lying nearest the skin (`hug`), else the first. Returns (centre, a, b, R, how far its nearest point is off the
    skin, how far it's in the skin)."""
    n = unit(n)
    u0 = across(toward, n)
    w = np.cross(n, u0)
    best, fallback = None, None
    for R in radii:
        for turn in turns:
            for tilt in tilts:
                p, q = math.radians(turn), math.radians(tilt)
                u1 = u0 * math.cos(p) + w * math.sin(p)
                t = -n * math.cos(q) + u1 * math.sin(q)
                u = u1 * math.cos(q) + n * math.sin(q)
                centre = hole + R * u
                ring = ring_points(centre, -u, t, R, 96)
                off = skin.off(ring)
                inside = off < 0
                spans = runs(inside)
                if inside[0] and inside[-1] and len(spans) > 1:  # (a run through the start, wrapped round)
                    spans = [(spans[-1][0] - len(ring), spans[0][1])] + spans[1:-1]
                through = [s for s in spans if s[0] <= 2 and s[1] >= 0]
                if not through:
                    continue
                first, last = through[0]
                step = R * 2 * math.pi / 96
                keep = int(math.ceil(0.0012 / step))
                others = [r for r in spans if r != through[0]]
                passed = [r for r in others if (r[1] - r[0] + 1) * step <= seam]
                near = {i % len(ring) for r in passed for i in range(r[0] - keep, r[1] + keep + 1)}
                rest = [i for i in range(last + keep, len(ring) + first - keep) if i % len(ring) not in near]
                if not rest:
                    continue
                outside = off[[i % len(ring) for i in rest]]
                length = (last - min(first, 0) + 1) * step
                fails = (len(others) - len(passed)) * 10 + max(0.0, wire + CLEAR - outside.min()) * 1000 + max(0.0, length - tissue) * 100
                if must is not None and not must(ring):
                    fails += 50
                score = outside.mean() if hug else 0.0
                found = (centre, -u, t, R, float(outside.min()), length)
                if fails == 0 and (best is None or score < best[0]):
                    best = (score, found)
                if fallback is None or fails < fallback[0]:
                    fallback = (fails, found)
    if best is None:
        log(f"    (no ring clear of the skin: the nearest misses by {fallback[0]:.2f})")
        return fallback[1]
    return best[1]


# ── Putting things on the skin ──────────────────────────────────────────────────────────────────────────


def frame(n):
    """Two ways across `n`."""
    a = across([0, 0, 1] if abs(n[2]) < 0.9 else [1, 0, 0], n)
    return a, np.cross(n, a)


def seat(skin, at, n, r, ball=False):
    """How far along `n` from `at` (a point of skin) a stud's back of radius `r` (or a ball's middle) goes, to rest on
    the skin: its middle just touching, nowhere into it more than PRESS."""
    a, b = frame(n)
    t = np.linspace(0, 2 * math.pi, 16, endpoint=False)
    if ball:
        shell = np.array([-n * math.sin(math.radians(d)) + (math.cos(u) * a + math.sin(u) * b) * math.cos(math.radians(d))
                          for d in (0, 30, 60) for u in t] + [-n])
        lift = r - PRESS
        while lift < r * 2 and skin.off(at + n * lift + r * shell).min() < -PRESS:
            lift += 0.00005
        return lift
    rim = np.array([at + 0.9 * r * (math.cos(u) * a + math.sin(u) * b) for u in t])
    return max(0.00005 - skin.off([at])[0], -PRESS - skin.off(rim).min(), 0.0)


def leave(skin, at, d, far=0.03):
    """Where a line from `at` (in the skin) along `d` comes out of it. (Rays a hair apart, the middle one of those
    that meet the skin: one ray can slip between two triangles.)"""
    d = unit(d)
    a, b = frame(d)
    found = []
    for da, db in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
        hits = skin.through(np.asarray(at) + d * 1e-5, d + 0.003 * (da * a + db * b), far, most=1)
        if hits:
            found.append(hits[0][0])
    if not found:
        return None
    return sorted(found, key=lambda p: np.linalg.norm(p - at))[len(found) // 2]


def stud(piece, skin, at, n, r, post, wire=G16, stone=None):
    """A stud on the skin at `at`: a stone in a cup (`stone`, the gem's material) or a polished ball, `r` its
    radius, and its post `post` long into the skin."""
    if stone is None:
        base = at + n * seat(skin, at, n, r, ball=True)
        piece.ball(base, r, n)
    else:
        base = at + n * seat(skin, at, n, r)
        piece.set_stone(base, n, r, stone)
    piece.tube([base - n * k * post / 6 for k in range(7)], wire)
    return base


def bar_ball(skin, at, n, r):
    """A barbell's ball resting on the skin at `at`: its middle."""
    return at + n * seat(skin, at, n, r, ball=True)


def arc(p, q, sag, way, count=24):
    """A circle's arc from `p` to `q`, its middle `sag` off their middle along `way`."""
    p, q = np.asarray(p, float), np.asarray(q, float)
    m = (p + q) / 2 + across(way, unit(q - p)) * sag
    # (The circle through the three points.)
    a, b = p - m, q - m
    axb = np.cross(a, b)
    centre = m + (np.cross(axb, a) * (b @ b) + np.cross(b, axb) * (a @ a)) / (2 * (axb @ axb))
    R = np.linalg.norm(p - centre)
    u = unit(p - centre)
    v = across(m - centre, u)
    stop = math.atan2((q - centre) @ v, (q - centre) @ u) % (2 * math.pi)
    return ring_points(centre, u, v, R, count, 0.0, stop, closed=False)


def lowest_off(skin, path, start, stop):
    """The nearest the skin a stretch of a wire's middle line comes (a share of it, from `start` to `stop`)."""
    path = np.asarray(path)
    return float(skin.off(path[int(start * len(path)) : int(math.ceil(stop * len(path)))]).min())


# ── The pieces ──────────────────────────────────────────────────────────────────────────────────────────
# Each makes its piece on the base shape: (Piece, roots, notes).


def ear_studs(M):
    skin, P, roots, notes = M["skin"], Piece(), [], []
    for side in ("l", "r"):
        lobe = M[f"lobe_{side}"]
        # (Its post straight through the lobe, between the lobe's own slant, down and out, and straight across: along
        # the slant alone it would come out up behind, on the head.)
        n = unit(lobe["normal"] + unit(lobe["entry"] - lobe["exit"]))
        out = leave(skin, lobe["entry"] - n * 0.0003, -n)
        if out is None:  # (the right lobe's skin has a crack there that rays slip through: its thickness across, then)
            out = lobe["entry"] - n * np.linalg.norm(lobe["exit"] - lobe["entry"])
        thick = np.linalg.norm(out - lobe["entry"])
        stud(P, skin, lobe["entry"], n, 0.0015, thick + 0.0014, G18, stone=1)
        P.disc(out - n * 0.0002, n, 0.0024, 0.0011)  # (the clutch behind the lobe)
        roots.append(lobe["entry"])
        notes.append(f"{side}: the lobe {thick * 1000:.1f} mm thick")
    return P, roots, notes


def ring_piece(P, ring, wire, bead=None):
    centre, a, b, R, _clear, _in = ring
    P.tube(ring_points(centre, a, b, R), wire, closed=True)
    if bead:
        P.ball(centre - a * R, bead, -a)


def ear_hoops(M):
    skin, P, roots, notes = M["skin"], Piece(), [], []
    for side in ("l", "r"):
        lobe = M[f"lobe_{side}"]
        ring = fit_ring(skin, lobe["entry"], lobe["normal"], (0, 0, -1), [0.0055], G18, turns=(0, 10, -10, 20, -20),
                        tilts=(0, 10, -10, 20, -20), hug=False)
        ring_piece(P, ring, G18)
        roots.append(lobe["entry"])
        notes.append(f"{side}: {(ring[3] - G18) * 2000:.1f} mm inside, {ring[4] * 1000:.1f} mm off the skin at least")
    return P, roots, notes


def ear_rim(M, side, angle, inset=HELIX_IN, part="free"):
    """A point on an ear's rim seen from its side: from the ear's middle out at `angle` (degrees: 0 back, 90 up) to
    the free flap's edge (or the ear's: `part` "ear"), then `inset` back in; where the rim isn't free there (the front
    of the helix, joined to the head), as near that way as it is. Returns (the point of skin, its normal, the way out to the edge)."""
    E, L, skin = M[f"ear_{side}"], M["L"], M["skin"]
    middle = np.array([(L[f"ear_front_{side}"][1] + L[f"ear_back_{side}"][1]) / 2, (L[f"ear_lobe_{side}"][2] + L[f"ear_top_{side}"][2]) / 2])
    ys, zs = E["ys"], E["zs"]
    edge = None
    while edge is None:
        way = np.array([math.cos(math.radians(angle)), math.sin(math.radians(angle))])
        for step in np.arange(0, 0.05, 0.00025):
            p = middle + way * step
            a, b = int(round((p[1] - zs[0]) / (zs[1] - zs[0]))), int(round((p[0] - ys[0]) / (ys[1] - ys[0])))
            if not (0 <= a < len(zs) and 0 <= b < len(ys)):
                break
            if E[part][a, b]:
                edge = p
        angle += -2 if angle > 90 else 2
    p = edge - way * inset
    sign = 1 if side == "l" else -1
    hit, _n = skin.cast((sign * 0.2, p[0], p[1]), (-sign, 0, 0), 0.2)
    return hit, skin.normal(hit, 0.001), np.array([0.0, way[0], way[1]])


def helix(M):
    skin, P, roots, notes = M["skin"], Piece(), [], []
    for side in ("l", "r"):
        at, n, way = ear_rim(M, side, HELIX_AT)
        ring = fit_ring(skin, at, n, way, [0.0038, 0.0041, 0.0044, 0.0047, 0.005], G18, turns=(0, 15, -15, 30, -30),
                        tilts=(0, 15, -15, 30, -30, 45, -45))
        ring_piece(P, ring, G18)
        roots.append(at)
        notes.append(f"{side}: {(ring[3] - G18) * 2000:.1f} mm inside, {ring[4] * 1000:.2f} mm off the skin at least")
    return P, roots, notes


def industrial(M):
    """A long barbell across the top of the ear, through the forward helix and the rim at the back: its balls just
    outside where the line through the two holes leaves the ear at each end."""
    skin, P = M["skin"], Piece()
    side = "l" if SIDE > 0 else "r"
    ends = []
    for angle in INDUSTRIAL_AT:
        at, n, _way = ear_rim(M, side, angle, INDUSTRIAL_IN)
        ends.append(at - n * INDUSTRIAL_DEEP)  # (a point inside the rim's cartilage)
    a, b = ends
    d = unit(b - a)
    t = np.arange(-0.015, np.linalg.norm(b - a) + 0.015, 0.0002)
    spans = runs(skin.off(a + t[:, None] * d) < 0)
    # (The flesh round each hole, where the line goes in and comes out at that end.)
    at_a = min(spans, key=lambda r: 0 if t[r[0]] <= 0 <= t[r[1]] else min(abs(t[r[0]]), abs(t[r[1]])))
    at_b = min(spans, key=lambda r: 0 if t[r[0]] <= t[-1] - 0.015 <= t[r[1]] else min(abs(t[r[0]] - t[-1] + 0.015), abs(t[r[1]] - t[-1] + 0.015)))
    balls = [a + d * (t[at_a[0]] - 0.002 + PRESS), a + d * (t[at_b[1]] + 0.002 - PRESS)]
    P.tube([balls[0] + (balls[1] - balls[0]) * k / 30 for k in range(31)], G14)
    for c, way in zip(balls, (-d, d)):
        P.ball(c, 0.002, way)
    middle = (balls[0] + balls[1]) / 2
    through = len([r for r in spans if t[r[1]] > t[at_a[0]] - 1e-9 and t[r[0]] < t[at_b[1]] + 1e-9])
    gap = lowest_off(skin, [balls[0] + (balls[1] - balls[0]) * k / 60 for k in range(61)], 0.25, 0.75)
    return P, [skin.nearest(middle)[0]], [f"{np.linalg.norm(balls[1] - balls[0]) * 1000:.1f} mm between the balls; through the "
                                         f"ear {through} times; its middle half {gap * 1000:.1f} mm off the skin at least"]


def brow_spot(M):
    """The eyebrow piercing's place: the skin under the brow's line there, its normal, and the way across the brow (up)."""
    skin = M["skin"]
    at = skin.nearest(M["brow"]["middle"])[0]
    n = skin.normal(at, 0.002)
    up = unit(np.cross(n, M["brow"]["along"]))
    return at, n, up if up[2] > 0 else -up


def eyebrow_bar(M):
    skin, P = M["skin"], Piece()
    at, n, up = brow_spot(M)
    centres = []
    for s in (1, -1):
        hole = skin.nearest(at + up * s * BROW_SPAN / 2)[0]
        centres.append(bar_ball(skin, hole, skin.normal(hole, 0.001), 0.0015))
    P.tube(arc(centres[0], centres[1], 0.0028, -n), G16)
    for c in centres:
        P.ball(c, 0.0015, n)
    return P, [at], [f"{np.linalg.norm(centres[0] - centres[1]) * 1000:.1f} mm between the balls"]


def eyebrow_ring(M):
    skin, P = M["skin"], Piece()
    at, n, up = brow_spot(M)
    R, chord = 0.0046, 0.0072
    centre = at + n * math.sqrt(R * R - chord * chord / 4)
    ring_piece(P, (centre, -n, up, R, 0, 0), G16, bead=0.0015)
    deep = -skin.off([centre - n * R])[0]
    return P, [at], [f"{(R - G16) * 2000:.1f} mm inside, {deep * 1000:.1f} mm under the skin at its deepest"]


def nostril_hole(M):
    skin = M["skin"]
    ala = M["ala"]
    hit, _n = skin.cast((SIDE * 0.1, ala["y"], ala["edge"] + NOSTRIL_UP), (-SIDE, 0, 0), 0.2)
    return hit, skin.normal(hit, 0.0012)


def nostril_stud(M):
    skin, P = M["skin"], Piece()
    at, n = nostril_hole(M)
    out = leave(skin, at - n * 0.0002, -n)
    thick = np.linalg.norm(out - at) if out is not None else 0.004
    stud(P, skin, at, n, 0.00115, min(thick * 0.8, 0.004), G18, stone=1)
    return P, [at], [f"the ala {thick * 1000:.1f} mm thick there"]


def nostril_ring(M):
    skin, P = M["skin"], Piece()
    at, n = nostril_hole(M)
    ring = fit_ring(skin, at, n, (0, 0.3, -1), [0.0041, 0.0044, 0.0047, 0.005], G18, turns=(0, 15, -15, 30, -30, 45, -45),
                    tilts=(0, 15, -15, 30, -30, 45, -45))
    ring_piece(P, ring, G18)
    return P, [at], [f"{(ring[3] - G18) * 2000:.1f} mm inside, {ring[4] * 1000:.2f} mm off the skin at least"]


def septum_ring(M):
    """A horseshoe (a circular barbell) through the septum, its balls hanging over the lip, facing each other: the
    largest that keeps SEPTUM_OVER_LIP over the lip, hung as near straight down as clears the skin under the nose."""
    skin, P = M["skin"], Piece()
    under = M["columella"]
    base = under[len(under) // 2]
    hole = base + np.array([0, 0, SEPTUM_UP])
    lip = M["lip_edge"](0.0, lower=False)
    x = np.array([1.0, 0, 0])
    best = None
    for R in (0.0045, 0.0048, 0.0051, 0.0054, 0.0057, 0.006, 0.0063, 0.0066):
        for lean in range(0, 61, 3):
            v = np.array([0, -math.sin(math.radians(lean)), -math.cos(math.radians(lean))])
            centre = hole + v * R
            path = ring_points(centre, -v, x, R, 56, SEPTUM_GAP - math.pi, math.pi - SEPTUM_GAP, closed=False)
            ends = [centre + R * (math.cos(t) * -v + math.sin(t) * x) for t in (math.pi - SEPTUM_GAP, math.pi + SEPTUM_GAP)]
            shown = path[path[:, 2] < base[2] - 0.001]
            clear = min(skin.off(shown).min() - G16, skin.off(ends).min() - 0.0015)
            low = (centre + v * R)[2] - G16
            if clear >= CLEAR * 2:
                if low >= lip + SEPTUM_OVER_LIP and (best is None or R > best[0]):
                    best = (R, lean, path, ends, clear, low)
                break
    R, lean, path, ends, clear, low = best
    P.tube(path, G16)
    for e in ends:
        P.ball(e, 0.0015)
    return P, [base], [f"{(R - G16) * 2000:.1f} mm inside, hung {lean} degrees forward, {clear * 1000:.1f} mm off the skin "
                       f"at least, its bottom {(low - lip) * 1000:.1f} mm over the lip"]


def bridge(M):
    skin, P, L = M["skin"], Piece(), M["L"]
    z = (L["eye_l"][2] + L["eye_r"][2]) / 2 + BRIDGE_UP
    centres = []
    for s in (1, -1):
        hit, _n = skin.front(s * BRIDGE_X, z)
        centres.append(bar_ball(skin, hit, skin.normal(hit, 0.001), 0.0015))
    P.tube([centres[0] + (centres[1] - centres[0]) * k / 20 for k in range(21)], G16)
    for c in centres:
        P.ball(c, 0.0015)
    deep = -skin.off([(centres[0] + centres[1]) / 2])[0]
    return P, [skin.front(0.0, z)[0]], [f"{np.linalg.norm(centres[1] - centres[0]) * 1000:.1f} mm between the balls, the bar "
                                        f"{deep * 1000:.1f} mm under the skin at the middle"]


def lip_hole(M, x, under):
    skin = M["skin"]
    hit, _n = skin.front(x, M["lip_edge"](x) - under)
    return hit, skin.normal(hit, 0.0012)


def labret(M):
    skin, P = M["skin"], Piece()
    at, n = lip_hole(M, 0.0, LABRET_UNDER)
    stud(P, skin, at, n, 0.0015, 0.004)
    return P, [at], []


def snake_bites(M):
    skin, P, roots = M["skin"], Piece(), []
    for s in (1, -1):
        at, n = lip_hole(M, s * SNAKE_X, LIP_UNDER)
        stud(P, skin, at, n, 0.0014, 0.004)
        roots.append(at)
    return P, roots, []


def lip_ring(M):
    skin, P = M["skin"], Piece()
    at, n = lip_hole(M, SIDE * LIP_RING_X, LIP_RING_UNDER)
    # (Round the lower lip's edge: up over its front to where the lips meet, and through between them into the mouth.)
    meet = M["L"]["mouth"][2]
    ring = fit_ring(skin, at, n, (0, 0.4, 1), [0.0045, 0.0048, 0.0051, 0.0054, 0.0057, 0.006], G16,
                    turns=(0, 10, -10, 20, -20), tilts=(0, 10, -10, 20, -20, 30, -30), tissue=0.02, seam=0.005,
                    must=lambda ring: ring[:, 2].max() > meet)
    ring_piece(P, ring, G16)
    return P, [at], [f"{(ring[3] - G16) * 2000:.1f} mm inside, {ring[4] * 1000:.2f} mm off the skin at least, "
                     f"{ring[5] * 1000:.1f} mm through the lip"]


def medusa(M):
    skin, P = M["skin"], Piece()
    hit, _n = skin.front(0.0, M["lip_edge"](0.0, lower=False) + MEDUSA_OVER)
    n = skin.normal(hit, 0.0012)
    stud(P, skin, hit, n, 0.00125, 0.004, stone=1)
    return P, [hit], []


def navel(M):
    """The navel's hollow, from the front at the middle: its top edge and deepest point; and the hole, NAVEL_OVER
    over the top edge."""
    if "navel" not in M:
        skin = M["skin"]
        heights = np.arange(1.03, 1.13, 0.0005)
        hits = np.array([skin.front(0.0, z)[0] for z in heights])
        deepest = int(np.argmax(hits[:, 1]))
        belly = hits[deepest:, 1].min()
        top = deepest + int(np.argmax(hits[deepest:, 1] < belly + 0.0015))
        hole = skin.front(0.0, heights[top] + NAVEL_OVER)[0]
        M["navel"] = {"top": hits[top], "deepest": hits[deepest], "hole": hole, "normal": skin.normal(hole, 0.002)}
    return M["navel"]


def navel_bar(M):
    """A curved barbell, a small stone on the top end over the navel and a larger one on the lower end in it."""
    skin, P, N = M["skin"], Piece(), navel(M)
    n = N["normal"]
    top = N["hole"] + n * seat(skin, N["hole"], n, 0.002)
    P.set_stone(top, n, 0.002, 1)
    # (The lower stone's back in the navel, as far forward as clears the hollow's sides.)
    face = unit(np.array([0, -1.0, 0.25]))
    low = np.array([0.0, N["top"][1], N["deepest"][2] - NAVEL_LOW])
    while skin.off(ring_points(low, *frame(face), 0.0034, 16)).min() < -PRESS:
        low = low + face * 0.0002
    P.set_stone(low, face, 0.0035, 1)
    path = arc(top, low, NAVEL_SAG, -n, 28)
    P.tube(path, G14)
    shown = lowest_off(skin, path, 0.6, 0.95)
    return P, [N["hole"]], [f"the bar {np.linalg.norm(low - top) * 1000:.1f} mm between its ends, {shown * 1000:.1f} mm off "
                            "the skin at least in the navel"]


def navel_ring(M):
    skin, P, N = M["skin"], Piece(), navel(M)
    ring = fit_ring(skin, N["hole"], N["normal"], (0, 0, -1), [0.0058, 0.0062, 0.0066], G14, turns=(0,),
                    tilts=(0, 10, -10, 20, -20, 30, -30, 40, -40), hug=False, tissue=0.016)
    ring_piece(P, ring, G14, bead=0.002)
    return P, [N["hole"]], [f"{(ring[3] - G14) * 2000:.1f} mm inside, {ring[4] * 1000:.2f} mm off the skin at least"]


MAKE = {"pierce_ear_studs": ear_studs, "pierce_ear_hoops_small": ear_hoops, "pierce_helix": helix, "pierce_industrial": industrial,
        "pierce_eyebrow_bar": eyebrow_bar, "pierce_eyebrow_ring": eyebrow_ring, "pierce_nostril_stud": nostril_stud,
        "pierce_nostril_ring": nostril_ring, "pierce_septum_ring": septum_ring, "pierce_bridge": bridge, "pierce_labret": labret,
        "pierce_lip_ring": lip_ring, "pierce_snake_bites": snake_bites, "pierce_medusa": medusa, "pierce_navel_bar": navel_bar,
        "pierce_navel_ring": navel_ring}
STONE = {"pierce_navel_bar": "pink"}  # (every other stone is clear)


# ── Writing them ────────────────────────────────────────────────────────────────────────────────────────


def bone_under(points):
    """The bone that carries the skin round `points` most (the built body's own weights, within 15 mm), and each
    bone's share there."""
    doc, accessor = ma.read_glb(os.path.join(mr.MODELS, "realistic-body.glb"))
    mesh = next(m for m in doc["meshes"] if m["name"] == "realistic-body")
    names = [doc["nodes"][j]["name"] for j in doc["skins"][0]["joints"]]
    total = {}
    for primitive in mesh["primitives"]:
        where = ma.blender_axes(accessor(primitive["attributes"]["POSITION"]))
        near = np.flatnonzero(np.min([np.linalg.norm(where - p, axis=1) for p in points], axis=0) < 0.015)
        joints = accessor(primitive["attributes"]["JOINTS_0"])[near].astype(int)
        weights = accessor(primitive["attributes"]["WEIGHTS_0"])[near]
        for j, w in zip(joints.ravel(), weights.ravel()):
            total[names[j]] = total.get(names[j], 0.0) + w
    share = {bone: w / sum(total.values()) for bone, w in total.items()}
    return max(share, key=share.get), share


def write(piece_id, M, rig):
    P, roots, notes = MAKE[piece_id](M)
    slot = PIECES[piece_id]
    bone = "Head"
    if slot == "belly":
        bone, share = bone_under(roots)
        notes.append("the skin there " + ", ".join(f"{b} {w:.2f}" for b, w in sorted(share.items(), key=lambda s: -s[1]) if w > 0.01))
    metal = mr.plain_material(f"{piece_id}-metal", SILVER, METAL_ROUGH)
    metal.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = METAL_METAL
    metal["part"] = "metal"  # (the pack builder's mark for metal: scripts/build-3d-avatar-maker-packs.mjs)
    materials = [metal]
    if 1 in P.material:
        gem = mr.plain_material(f"{piece_id}-gem", GEMS[STONE.get(piece_id, "crystal")], GEM_ROUGH)
        gem.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value = GEM_METAL
        gem["part"] = "gem"
        materials.append(gem)
    ob = P.build(piece_id, materials)
    extras = {"id": piece_id, "slot": slot, "kind": "rigid", "roots": [mr.to_gltf(r) for r in roots]}
    for key, value in extras.items():
        ob[key] = value
        ob.data[key] = value
    mr.skin_to(ob, rig, bone)
    os.makedirs(OUT, exist_ok=True)
    target = os.path.join(OUT, f"realistic-acc-{piece_id}.glb")
    for other in bpy.data.objects:
        other.select_set(other in (rig, ob))
    bpy.ops.export_scene.gltf(
        filepath=target, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
        export_skins=True, export_animations=False, export_morph=False, export_materials="EXPORT",
        export_image_format="AUTO", export_extras=True,
    )
    triangles = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    log(f"  {piece_id} ({slot}, {bone}): {triangles} triangles, {os.path.getsize(target) / 1e3:.0f} KB, roots "
        f"{extras['roots']}{'; ' + '; '.join(notes) if notes else ''}")
    bpy.data.objects.remove(ob)
    for block in (bpy.data.meshes, bpy.data.materials):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def main():
    only = set(sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else set()
    C = mr.read_character()
    M = measure(C)
    rig = mr.make_rig(M["joints"], mr.rig_joints(C)[1])
    for piece_id in PIECES:
        if not only or piece_id in only:
            write(piece_id, M, rig)


if __name__ == "__main__":
    main()
