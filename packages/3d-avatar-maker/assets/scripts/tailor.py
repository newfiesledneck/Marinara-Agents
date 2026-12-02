"""Clothes cut and fitted on the Realistic body (make_realistic.py runs this inside Blender, `-- clothes`).

A fitted garment is cut from the body's own skin: a recipe says, for every point of the skin, how far inside
the garment it is (metres; under 0 outside), and the skin is cut where that is 0, so the garment's edges are
smooth lines whatever the skin's points are. The piece is lifted off the skin and then pulled taut: each point
drawn towards its neighbours, as stretched cloth is, and pushed back out wherever that would take it into the
skin. So it lies on the body where the body rounds out, and spans the hollows (between the breasts, under them,
between the buttocks) as cloth does. A skirt is made the other way: rings round the hips and legs, each the
outline of the body at its height, as cloth hangs from the widest of it. Then the edges get a thickness and a
hem, and the cloth its texture coordinates in metres, laid so the cloth's up runs up the body.

Everything is in the character's own space: metres, +Z up, -Y the way it faces, +X its left.
Made by ThatOneCan for this package; CC0.
"""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def smoothstep(e0, e1, x):
    t = np.clip((np.asarray(x, dtype=np.float64) - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


class Body:
    """The skin to cut from and keep off: `shape` (every vertex), `faces` (the skin's, as tuples of vertex ids)
    and `part` (each face's part of the skin: head, torso, arms or legs)."""

    def __init__(self, shape, faces, part, finer=1, original=None):
        self.shape = np.asarray(shape, dtype=np.float64)
        # (The skin as it is, where `shape` is smoothed for cloth: a garment's edges are measured on it.)
        self.original = np.asarray(original if original is not None else shape, dtype=np.float64)
        tris, tri_part = [], []
        for face, of in zip(faces, part):
            for k in range(1, len(face) - 1):
                tris.append((face[0], face[k], face[k + 1]))
                tri_part.append(of)
        self.tris = np.array(tris, dtype=np.int64)
        self.tri_part = np.array(tri_part)
        # (Each triangle split in four, `finer` times: the skin's points lie about a centimetre apart, and a
        # garment's edge cut across them is only as smooth as they are close. The body's own points keep their
        # numbers; the new ones come after them.)
        for _ in range(finer):
            self._split()
        a, b, c = (self.shape[self.tris[:, k]] for k in range(3))
        cross = np.cross(b - a, c - a)
        normals = np.zeros_like(self.shape)
        for k in range(3):
            np.add.at(normals, self.tris[:, k], cross)
        self.normals = unit(normals)
        self.tree = BVHTree.FromPolygons([Vector(p) for p in self.shape], [tuple(int(i) for i in t) for t in self.tris])
        # (The trunk's points, without the arms and head: its outline at a height is what a skirt hangs round.)
        used = np.zeros(len(self.shape), dtype=bool)
        used[self.tris[np.isin(self.tri_part, ["torso", "legs"])].ravel()] = True
        self.trunk = self.shape[used]

    def _split(self):
        middles = {}
        points = list(self.shape)
        originals = list(self.original)

        def middle(a, b):
            key = (min(a, b), max(a, b))
            if key not in middles:
                middles[key] = len(points)
                points.append((self.shape[a] + self.shape[b]) / 2)
                originals.append((self.original[a] + self.original[b]) / 2)
            return middles[key]

        tris, parts = [], []
        for (a, b, c), of in zip(self.tris.tolist(), self.tri_part):
            ab, bc, ca = middle(a, b), middle(b, c), middle(c, a)
            tris += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
            parts += [of] * 4
        self.shape = np.array(points)
        self.original = np.array(originals)
        self.tris = np.array(tris, dtype=np.int64)
        self.tri_part = np.array(parts)

    def over(self, points):
        """How far each of `points` is outside the skin (metres; under 0 inside), and the skin's nearest point
        and normal there."""
        out = np.empty(len(points))
        at = np.empty((len(points), 3))
        normal = np.empty((len(points), 3))
        for i, p in enumerate(points):
            loc, nor, _index, _distance = self.tree.find_nearest(Vector(p))
            at[i] = loc
            normal[i] = nor
            out[i] = (p[0] - loc[0]) * nor[0] + (p[1] - loc[1]) * nor[1] + (p[2] - loc[2]) * nor[2]
        return out, at, normal

    def outline(self, z, band=0.008):
        """The trunk's outline at height `z`, seen from above: the corners of the smallest round shape (a
        convex hull) holding its points within `band` of that height, and its middle."""
        near = self.trunk[np.abs(self.trunk[:, 2] - z) < band][:, :2]
        if len(near) < 3:
            return None, None
        hull = convex_hull(near)
        return hull, hull.mean(axis=0)


def welded(shape, faces):
    """`faces` with every point that shares a place with another (a seam in the skin's texture: the areola is a
    patch of its own) given the same number, and each point's number so: (faces, same)."""
    first, same = {}, np.arange(len(shape))
    for i, p in enumerate(np.round(np.asarray(shape), 6)):
        same[i] = first.setdefault(tuple(p), i)
    return [tuple(int(same[i]) for i in face) for face in faces], same


def _curve_round(shape, centre, radius, band):
    """The curve of the skin in a ring round `centre` (`radius` to `radius` + `band` out), fitted: (to frame
    points, the fit's height at framed points, its normal), or None where there's too little skin."""
    gap = np.linalg.norm(shape - centre, axis=1)
    ring = shape[(gap > radius) & (gap < radius + band)]
    if len(ring) < 6:
        return None
    middle = ring.mean(axis=0)
    _u, _s, axes = np.linalg.svd(ring - middle)
    across, along, normal = axes
    if np.dot(normal, centre - shape.mean(axis=0)) < 0:
        normal = -normal

    def frame(points):
        d = points - middle
        return d @ across, d @ along, d @ normal

    terms = lambda u, v: np.column_stack([np.ones_like(u), u, v, u * u, u * v, v * v])
    u, v, h = frame(ring)
    fit = np.linalg.lstsq(terms(u, v), h, rcond=None)[0]
    return frame, lambda u, v: terms(u, v) @ fit, normal


def stands_out(shape, centre, radius=0.012, band=0.012):
    """How far `centre` stands out of the curve of the skin round it (metres; under 0 sunk in)."""
    curve = _curve_round(shape, centre, radius, band)
    if curve is None:
        return 0.0
    frame, height, _normal = curve
    u, v, h = frame(np.asarray(centre, dtype=np.float64)[None, :])
    return float(h[0] - height(u, v)[0])


def bridged(shape, centre, radius, band=0.015):
    """`shape` with the skin within `radius` of `centre` (a nipple, the navel) laid on the curve of the skin round
    it: a smooth surface (a quadratic, in the patch's own frame) is fitted to the skin in a ring `band` wide
    outside it, and each point inside is moved along the patch's normal onto it, fading to where it was at the
    edge. So the breast's or belly's own roundness runs on across it, with nothing standing out or sunk in."""
    shape = np.asarray(shape, dtype=np.float64).copy()
    centre = np.asarray(centre, dtype=np.float64)
    gap = np.linalg.norm(shape - centre, axis=1)
    inside = np.flatnonzero(gap <= radius)
    # (The patch's frame: its normal the ring's least spread, across it the other two.)
    curve = _curve_round(shape, centre, radius, band)
    if curve is None or not len(inside):
        return shape
    frame, height, normal = curve
    u, v, h = frame(shape[inside])
    share = 1 - smoothstep(radius * 0.6, radius, gap[inside])
    shape[inside] += normal * ((height(u, v) - h) * share)[:, None]
    return shape


def flattened(shape, faces, marks, passes=14):
    """`shape` with the points `marks` says (True for each) smoothed over their neighbours, `passes` times: the
    nipples and the parts between the legs made smooth for cloth to lie over, as a bra's cup or a pair of panties
    lies over them. (The maker hides the skin under a garment, so the skin as it is can't show through.)"""
    shape = np.asarray(shape, dtype=np.float64).copy()
    faces, same = welded(shape, faces)
    # (`marks` may say how much, 0…1, so the smoothing fades out at its edge instead of leaving a rim.)
    marks = np.asarray(marks, dtype=np.float64).copy()
    np.maximum.at(marks, same, marks.copy())
    near = {}
    for face in faces:
        if not any(marks[i] > 0 for i in face):
            continue
        for a, b in zip(face, face[1:] + face[:1]):
            near.setdefault(a, set()).add(b)
            near.setdefault(b, set()).add(a)
    ids = [i for i in near if marks[i] > 0]
    others = [list(near[i]) for i in ids]
    share = (0.6 * marks[ids])[:, None]
    for _ in range(passes):
        middle = np.array([shape[o].mean(axis=0) for o in others])
        shape[ids] = shape[ids] * (1 - share) + middle * share
    return shape[same]  # (each point where the one it's welded to went)


def filled(shape, faces, passes=40):
    """`shape` with its hollows filled, as cloth stretched over it spans them: each point, `passes` times over,
    moved out along its normal towards its neighbours' middle where that lies further out, and never in. So the
    navel, the spine's groove, the cleft between the breasts or the buttocks fill, and the body's rounded parts
    keep their size."""
    shape = np.asarray(shape, dtype=np.float64).copy()
    faces, same = welded(shape, faces)
    near = [set() for _ in shape]
    cross = np.zeros_like(shape)
    for face in faces:
        for a, b in zip(face, face[1:] + face[:1]):
            near[a].add(b)
            near[b].add(a)
        for k in range(1, len(face) - 1):
            a, b, c = shape[face[0]], shape[face[k]], shape[face[k + 1]]
            n = np.cross(b - a, c - a)
            for i in (face[0], face[k], face[k + 1]):
                cross[i] += n
    normal = unit(cross)
    ids = np.array([i for i, n in enumerate(near) if n])
    # (Outwards: on a body, away from its middle on the whole, whichever way round its faces are wound.)
    if np.einsum("ij,ij->", normal[ids], shape[ids] - shape[ids].mean(axis=0)) < 0:
        normal = -normal
    starts = np.cumsum([0] + [len(near[i]) for i in ids])
    flat = np.array([j for i in ids for j in near[i]])
    for _ in range(passes):
        middle = np.add.reduceat(shape[flat], starts[:-1], axis=0) / np.diff(starts)[:, None]
        out = np.einsum("ij,ij->i", middle - shape[ids], normal[ids])
        shape[ids] += normal[ids] * np.clip(out, 0, None)[:, None]
    return shape[same]


def tented(shape, faces, part, mid_y, top, bottom, fall, slice_height=0.004, bin_width=0.006):
    """`shape` with the front of the trunk (the torso's skin in front of `mid_y(z)`, between the heights `bottom`
    and `top`) brought out to where cloth stretched over it lies: across, at each height, to the front of the
    trunk's outline there (its convex hull), so it spans between the breasts; and down, from the furthest
    forward point above, coming back towards the body only `fall` metres for each metre down (0: straight down
    from the bust, as a loose top hangs; a fitted one comes back sooner). Points are only ever moved forward."""
    shape = np.asarray(shape, dtype=np.float64).copy()
    torso = np.unique([i for face, of in zip(faces, part) if of == "torso" for i in face])
    pts = shape[torso]
    keep = (pts[:, 2] >= bottom) & (pts[:, 2] <= top)
    ids, pts = torso[keep], pts[keep]
    front = pts[:, 1] < mid_y(pts[:, 2])
    # Across: each height's outline, and each front point brought out to its front at the point's x.
    level = np.round(pts[:, 2] / slice_height).astype(np.int64)
    for k in np.unique(level):
        here = np.flatnonzero(level == k)
        if len(here) < 3:
            continue
        hull = convex_hull(pts[here, :2])
        if len(hull) < 3:
            continue
        for i in here[front[here]]:
            x = pts[i, 0]
            best = np.inf
            for a, b in zip(hull, np.roll(hull, -1, axis=0)):
                if (a[0] - x) * (b[0] - x) <= 0 and a[0] != b[0]:
                    best = min(best, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))
            if best < pts[i, 1]:
                pts[i, 1] = best
    # Down: in narrow strips across, top to bottom, never further back than the point above allows.
    strip = np.round(pts[:, 0] / bin_width).astype(np.int64)
    for k in np.unique(strip[front]):
        here = np.flatnonzero((strip == k) & front)
        here = here[np.argsort(-pts[here, 2])]
        run, last = np.inf, None
        for i in here:
            if last is not None:
                run += fall * (last - pts[i, 2])
            run = min(run, pts[i, 1])
            pts[i, 1] = run
            last = pts[i, 2]
    # (How far each point was brought out, evened over its neighbours: done height by height and strip by strip,
    # it steps from one to the next, and cloth kept off it ripples.)
    moved = np.zeros(len(shape))
    moved[ids] = shape[ids, 1] - pts[:, 1]
    welded_faces, same = welded(shape, faces)
    near = [set() for _ in shape]
    for face in welded_faces:
        for a, b in zip(face, face[1:] + face[:1]):
            near[a].add(b)
            near[b].add(a)
    np.maximum.at(moved, same, moved.copy())  # (a seam's copies of a point move as one)
    moved = moved[same]
    ring = [list(n) for n in near]
    for _ in range(TENT_EVEN):
        middle = np.array([moved[n].mean() if n else moved[i] for i, n in enumerate(ring)])
        moved = moved * 0.5 + middle * 0.5
    moved = moved[same]
    shape[:, 1] -= moved
    return shape


TENT_EVEN = 12  # times how far tented() brings each point out is evened over its neighbours


def convex_hull(points):
    """The corners of the convex hull of 2D `points`, counter-clockwise (Andrew's monotone chain)."""
    pts = sorted(set(map(tuple, np.round(points, 6))))
    if len(pts) < 3:
        return np.array(pts)

    def turn(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and turn(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and turn(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return np.array(lower[:-1] + upper[:-1])


def ray_to_outline(hull, centre, angle):
    """How far from `centre` the outline `hull` is in the direction `angle` (radians round from +X)."""
    d = np.array([math.cos(angle), math.sin(angle)])
    best = 0.0
    for a, b in zip(hull, np.roll(hull, -1, axis=0)):
        e = b - a
        m = np.array([[d[0], -e[0]], [d[1], -e[1]]])
        det = np.linalg.det(m)
        if abs(det) < 1e-12:
            continue
        t, s = np.linalg.solve(m, a - centre)
        if t > 0 and -1e-9 <= s <= 1 + 1e-9:
            best = max(best, t)
    return best


class Cloth:
    """A garment being made: its points, triangles, and for each triangle its material (0 the cloth, 1 its trim)."""

    def __init__(self, points, tris):
        self.points = np.asarray(points, dtype=np.float64)
        self.tris = np.asarray(tris, dtype=np.int64)
        self.trim = np.zeros(len(self.tris), dtype=np.int32)

    def neighbours(self):
        """Each point's neighbours, and which points are on an open edge (and their neighbours along it)."""
        edges = {}
        for t in self.tris:
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                key = (min(a, b), max(a, b))
                edges[key] = edges.get(key, 0) + 1
        near = [set() for _ in self.points]
        along = [set() for _ in self.points]
        for (a, b), n in edges.items():
            near[a].add(b)
            near[b].add(a)
            if n == 1:
                along[a].add(b)
                along[b].add(a)
        # (Only the garment's openings: a small hole or slit the cut leaves in the skin, at a nipple, is cloth to
        # pull taut like the rest, and isn't hemmed; blender_object closes it.)
        loop_of, lengths = {}, []
        for start, a in enumerate(along):
            if not a or start in loop_of:
                continue
            stack, length = [start], 0.0
            loop_of[start] = len(lengths)
            while stack:
                i = stack.pop()
                for j in along[i]:
                    length += float(np.linalg.norm(self.points[i] - self.points[j])) / 2
                    if j not in loop_of:
                        loop_of[j] = len(lengths)
                        stack.append(j)
            lengths.append(length)
        along = [a if a and lengths[loop_of[i]] >= OPENING else set() for i, a in enumerate(along)]
        return near, along


def cut(body, depth, parts=("torso", "legs", "arms")):
    """The skin of `parts` where `depth` (metres inside the garment, for every vertex of the body) is over 0, cut
    along where it is 0. Gives a Cloth on the skin, and every point's normal."""
    keep_tri = np.isin(body.tri_part, parts) & (depth[body.tris].max(axis=1) > 0)
    tris = body.tris[keep_tri]
    points, normals, ids = [], [], {}

    def vertex(i):
        if ("v", i) not in ids:
            ids[("v", i)] = len(points)
            points.append(body.shape[i])
            normals.append(body.normals[i])
        return ids[("v", i)]

    def crossing(i, j):
        key = ("e", min(i, j), max(i, j))
        if key not in ids:
            a, b = depth[i], depth[j]
            t = float(np.clip(a / (a - b), 0.02, 0.98))
            ids[key] = len(points)
            points.append(body.shape[i] + (body.shape[j] - body.shape[i]) * t)
            normals.append(unit(body.normals[i] + (body.normals[j] - body.normals[i]) * t))
        return ids[key]

    out = []
    for t in tris:
        inside = [depth[i] > 0 for i in t]
        n = sum(inside)
        if n == 3:
            out.append([vertex(i) for i in t])
        elif n == 1:
            k = inside.index(True)
            a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
            out.append([vertex(a), crossing(a, b), crossing(a, c)])
        elif n == 2:
            k = inside.index(False)
            c, a, b = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
            ac, bc = crossing(a, c), crossing(b, c)
            out.append([vertex(a), vertex(b), bc])
            out.append([vertex(a), bc, ac])
    cloth = Cloth(points, out)
    cloth.normals = np.array(normals)
    return cloth


HOLE_ROUND = 0.08  # metres round: a hole in a cut garment shorter than this round is filled (fill_small_holes); its openings are longer


def fill_small_holes(bm, longest=HOLE_ROUND):
    """Fills each hole in `bm` (a loop of open edges) shorter than `longest` round: what a cut leaves in the skin's
    hollows (the navel). A garment's openings, its neck, armholes, waist, legs and a panel's outline, are far longer,
    and are left open."""
    boundary = [e for e in bm.edges if e.is_boundary]
    seen, small = set(), []
    for start in boundary:
        if start in seen:
            continue
        loop, stack = [], [start]
        seen.add(start)
        while stack:
            e = stack.pop()
            loop.append(e)
            for v in e.verts:
                for other in v.link_edges:
                    if other.is_boundary and other not in seen:
                        seen.add(other)
                        stack.append(other)
        if sum(e.calc_length() for e in loop) < longest:
            small += loop
    if small:
        bmesh.ops.holes_fill(bm, edges=small, sides=0)


def tidy(cloth, merge=0.0012, keep_largest=True):
    """Merges points closer than `merge` (the slivers a cut leaves), drops what's left degenerate, and keeps the
    largest connected piece (or every piece over a twentieth of it)."""
    bm = bmesh.new()
    verts = [bm.verts.new(p) for p in cloth.points]
    for t, m in zip(cloth.tris, cloth.trim):
        try:
            f = bm.faces.new([verts[i] for i in t])
            f.material_index = int(m)
        except ValueError:
            pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=merge)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=merge * 0.25)
    # (Small holes filled: the skin has a few, at the navel, which would be hemmed as if they were openings.)
    fill_small_holes(bm)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    # (Pieces: kept if big enough.)
    bm.faces.ensure_lookup_table()
    seen, pieces = set(), []
    for f in bm.faces:
        if f.index in seen:
            continue
        stack, piece = [f], []
        seen.add(f.index)
        while stack:
            g = stack.pop()
            piece.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index)
                        stack.append(h)
        pieces.append(piece)
    pieces.sort(key=len, reverse=True)
    drop = []
    for piece in pieces[1:]:
        if keep_largest or len(piece) < len(pieces[0]) / 20:
            drop += piece
    bmesh.ops.delete(bm, geom=drop, context="FACES")
    loose = [v for v in bm.verts if not v.link_faces]
    bmesh.ops.delete(bm, geom=loose, context="VERTS")
    bm.verts.index_update()
    points = np.array([v.co[:] for v in bm.verts])
    tris = np.array([[v.index for v in f.verts] for f in bm.faces])
    trim = np.array([f.material_index for f in bm.faces], dtype=np.int32)
    bm.free()
    out = Cloth(points, tris)
    out.trim = trim
    return out



def keep_out(p, bodies, clear):
    """`p` pushed out to `clear` off each of `bodies` wherever it is nearer (in place)."""
    for body in bodies:
        over, at, normal = body.over(p)
        low = over < clear
        p[low] = at[low] + normal[low] * clear
    return p


def taut(cloth, body, clear, passes=30, pull=0.5, hold=None, edge_passes=25, bridge=None):
    """The cloth lifted `clear` off the skin and pulled taut over it: `passes` times, each point drawn `pull` of
    the way to its neighbours' middle (`hold`, for every point, 0…1: how much of that it takes; 1 if not given),
    then pushed out to `clear` off the skin wherever that took it nearer. An edge is drawn along itself only,
    and so that it neither shrinks nor grows (two steps, one each way), so a neckline stays where it was cut.
    `bridge`: the body smoothed (a Body of it), which the cloth is kept off too: it spans the skin's hollows (the
    navel, the spine's groove, between the breasts and the buttocks), as stretched cloth does, wider than drawing
    points to their neighbours reaches on a fine mesh."""
    bodies = [body] + ([bridge] if bridge is not None else [])
    near, along = cloth.neighbours()
    edge = np.array([len(a) > 0 for a in along])
    p = cloth.points.copy()
    over, at, normal = body.over(p)
    p = at + normal * clear
    hold = np.ones(len(p)) if hold is None else np.asarray(hold, dtype=np.float64)
    inner = [list(n) for n in near]
    rim = [list(a) for a in along]
    hold = hold * ~edge  # (an edge is drawn along itself only, below)
    for _ in range(passes):
        middle = np.array([p[n].mean(axis=0) if n else p[i] for i, n in enumerate(inner)])
        moved = p + (middle - p) * (pull * hold)[:, None]
        for factor in (0.5, -0.53):
            line = np.array([moved[r].mean(axis=0) if r else moved[i] for i, r in enumerate(rim)])
            moved[edge] = moved[edge] + (line[edge] - moved[edge]) * factor
        p = keep_out(moved, bodies, clear)
    # (Then the edges alone, a while longer: a cut edge zigzags a little from point to point, as a hem doesn't.)
    for _ in range(edge_passes):
        for factor in (0.6, -0.62):
            line = np.array([p[r].mean(axis=0) if r else p[i] for i, r in enumerate(rim)])
            p[edge] = p[edge] + (line[edge] - p[edge]) * factor
        p = keep_out(p, bodies, clear)
    cloth.points = p
    return cloth


OPENING = 0.15  # metres round: an open edge shorter than this is a hole left by the cut, not an opening (edge_distance)


def edge_distance(cloth, reach):
    """How far each point of the cloth is from its nearest open edge, along the cloth (Dijkstra over the mesh),
    as far as `reach` (further: inf), then evened over its neighbours a few times so a line of equal distance runs
    smooth, not zigzagging from edge to edge of the mesh."""
    import heapq

    near, along = cloth.neighbours()
    far = np.full(len(cloth.points), np.inf)
    frontier = [i for i, a in enumerate(along) if a]
    far[frontier] = 0.0
    heap = [(0.0, i) for i in frontier]
    while heap:
        d, i = heapq.heappop(heap)
        if d > far[i] or d > reach:
            continue
        for j in near[i]:
            nd = d + float(np.linalg.norm(cloth.points[i] - cloth.points[j]))
            if nd < far[j]:
                far[j] = nd
                heapq.heappush(heap, (nd, j))
    capped = np.minimum(far, reach)
    on_edge = np.array([bool(a) for a in along])
    inner = [list(n) for n in near]
    for _ in range(6):
        middle = np.array([capped[n].mean() if n else capped[i] for i, n in enumerate(inner)])
        capped = np.where(on_edge, 0.0, capped * 0.5 + middle * 0.5)
    return capped


def split_at(cloth, field, level, only=None):
    """The cloth with every triangle that `field` (a value per point) crosses `level` in split along where it does,
    so the line between what's under `level` and what's over it is smooth; `only` (a flag per point): just the
    triangles all of whose points have it. Gives (cloth, under: for each new triangle whether it's under)."""
    only = None if only is None else np.asarray(only, dtype=bool)
    points = [p for p in cloth.points]
    values = list(field)
    crossings = {}

    def crossing(i, j):
        key = (min(i, j), max(i, j))
        if key not in crossings:
            a, b = values[i] - level, values[j] - level
            t = float(np.clip(a / (a - b), 0.0, 1.0))
            crossings[key] = len(points)
            points.append(cloth.points[i] + (cloth.points[j] - cloth.points[i]) * t)
            values.append(level)
        return crossings[key]

    tris, under, trims = [], [], []
    for t, m in zip(cloth.tris.tolist(), cloth.trim.tolist()):
        below = [values[i] < level for i in t]
        n = sum(below)
        if n in (0, 3) or (only is not None and not only[t].all()):
            tris.append(t)
            under.append(n == 3)
            trims.append(m)
            continue
        # (The one point on its own side, and the two on the other: one triangle and a quad's two.)
        k = below.index(True) if n == 1 else below.index(False)
        a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]
        ab, ac = crossing(a, b), crossing(a, c)
        alone = n == 1
        for tri, is_under in (([a, ab, ac], alone), ([ab, b, c], not alone), ([ab, c, ac], not alone)):
            tris.append(tri)
            under.append(is_under)
            trims.append(m)
    out = Cloth(np.array(points), np.array(tris, dtype=np.int64))
    out.trim = np.array(trims, dtype=np.int32)
    # (Which points are on the line: the new ones. A seam's are kept as seam points, `on_seam`, from here on.)
    out.on_seam = np.zeros(len(points), dtype=bool)
    if getattr(cloth, "on_seam", None) is not None:
        out.on_seam[: len(cloth.on_seam)] = cloth.on_seam
    out.line = np.array(sorted(crossings.values()), dtype=np.int64)
    return out, np.array(under)


def hem(cloth, width=0.012):
    """Marks the cloth within `width` of an open edge (along its surface) as trim: binding, elastic, a hem. The
    line between them is cut smooth through the triangles (split_at), as a sewn band's edge is."""
    far = edge_distance(cloth, width * 3)
    cloth, under = split_at(cloth, far, width)
    cloth.trim = under.astype(np.int32)
    return cloth


SEAM_ON = 0.002  # metres: an edge between two seam points that strays further off every seam's line isn't one (on_seam)


def seamed(cloth, seams):
    """The cloth cut through along each of its seams, as one clean line each: `seams` is a list of (field, where),
    `field` a function of points giving each one's signed distance from the seam's line (metres) and `where` one
    saying which points it runs among (or None: everywhere). The pieces are cut apart there, as a garment's panels
    are (src/realistic-clothes.js welds them again where they meet); the points along a seam are the cloth's
    `on_seam`, which blender_object keeps. Specks a seam cuts off where it runs close by an edge are dropped."""
    on = np.zeros(len(cloth.points), dtype=bool)
    for field, where in seams:
        only = None if where is None else where(cloth.points)
        cloth.on_seam = on
        cloth, under = split_at(cloth, field(cloth.points), 0.0, only)
        line = set(cloth.line.tolist())
        points = list(cloth.points)
        flags = list(cloth.on_seam)
        copies = {}
        for t in np.flatnonzero(under):
            for k in range(3):
                v = int(cloth.tris[t, k])
                if v in line:
                    if v not in copies:
                        copies[v] = len(points)
                        points.append(points[v].copy())
                        flags.append(True)
                    cloth.tris[t, k] = copies[v]
        cloth.points = np.array(points)
        on = np.array(flags, dtype=bool)
        on[cloth.line] = True
    cloth.on_seam = on
    return _without_specks(cloth)


def _without_specks(cloth):
    """The cloth without its pieces smaller than SPECK (joined by shared points)."""
    parent = np.arange(len(cloth.points))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b, c in cloth.tris:
        ra, rb, rc = root(a), root(b), root(c)
        parent[rb] = ra
        parent[root(rc)] = ra
    roots = np.array([root(t[0]) for t in cloth.tris])
    a, b, c = (cloth.points[cloth.tris[:, k]] for k in range(3))
    areas = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    total = {}
    for r, area in zip(roots, areas):
        total[r] = total.get(r, 0.0) + area
    keep = np.array([total[r] >= SPECK for r in roots])
    cloth.tris = cloth.tris[keep]
    cloth.trim = cloth.trim[keep]
    return cloth


def ring_skirt(body, top, hem_at, clear, flare=0.0, around=120, step=0.012, ease=0.004, angle=0.0, pleats=None):
    """A skirt as rings round the trunk from `top` down to `hem_at` (heights): each ring the trunk's outline at
    its height (its convex hull, so it spans between the legs and the small of the back), `clear` off it, the
    rings from the widest down never narrower than the one above (cloth hangs from the hips), and `flare` more
    at the hem than at the hips, growing evenly; or `angle` more for each metre under the widest, so a skirt cut
    shorter keeps its shape. `pleats` (count, depth, from, to): knife pleats all round, each `depth` deep, stitched
    flat above the height `from` and wholly open from `to` down. Gives a Cloth whose first ring is the top."""
    rows = max(2, int(round((top - hem_at) / step)) + 1)
    heights = np.linspace(top, hem_at, rows)
    angles = np.linspace(0, 2 * math.pi, around, endpoint=False)
    radii = np.zeros((rows, around))
    centres = np.zeros((rows, 2))
    for r, z in enumerate(heights):
        hull, centre = body.outline(z)
        centres[r] = centre
        radii[r] = [ray_to_outline(hull, centre, a) for a in angles]
    # (One centre for the whole skirt, its widest ring's: it hangs straight, not bending with the legs, and its
    # rings don't wander from side to side as the outline's own middle does from one height to the next.)
    widest = int(np.argmax(radii.mean(axis=1)))
    centres[:] = centres[widest]
    for r in range(rows):
        hull, _ = body.outline(heights[r])
        radii[r] = [ray_to_outline(hull, centres[r], a) for a in angles]
    radii += clear
    for r in range(widest + 1, rows):
        radii[r] = np.maximum(radii[r], radii[r - 1])
    if rows - 1 > widest:
        grow = np.clip((np.arange(rows) - widest) / (rows - 1 - widest), 0, 1)
        radii += flare * grow[:, None]
    radii += angle * np.clip(heights[widest] - heights, 0, None)[:, None]
    # (Evened round each ring and down the skirt a little: cloth doesn't follow every bump.)
    for _ in range(3):
        radii = (np.roll(radii, 1, axis=1) + 2 * radii + np.roll(radii, -1, axis=1)) / 4
    # (Down the skirt more: from one ring's height to the next the outline steps a little, as the skin's points
    # fall; cloth runs smooth over that. Held at or over the outline still, so it doesn't sink in.)
    least = radii.copy()
    for _ in range(12):
        radii[1:-1] = radii[1:-1] * 0.5 + (radii[:-2] + radii[2:]) * 0.25
        radii = np.maximum(radii, least)
    radii += ease
    if pleats:
        # (Each pleat's face runs out evenly from its fold to its edge and turns back at the edge in one step, as a
        # knife pleat lies; flat where it's stitched, opening to its whole depth below. After the evening out, which
        # would round them off.)
        count, depth, start, end = pleats
        share = (np.arange(around) * count / around) % 1.0
        opening = np.clip((start - heights) / (start - end), 0, 1)
        opening = opening * opening * (3 - 2 * opening)
        radii += depth * opening[:, None] * share[None, :]  # (outwards only: never nearer the body)
    points = []
    for r, z in enumerate(heights):
        for a, rad in zip(angles, radii[r]):
            points.append([centres[r, 0] + math.cos(a) * rad, centres[r, 1] + math.sin(a) * rad, z])
    tris = []
    for r in range(rows - 1):
        for k in range(around):
            a, b = r * around + k, r * around + (k + 1) % around
            c, d = a + around, b + around
            # (Wound so each faces out, away from the body: wound the other way, the skirts' normals faced in, and
            # what's worn over a skirt wasn't kept outside it, nor its thickness laid on its outside.)
            tris += [[a, d, b], [a, c, d]]
    cloth = Cloth(points, tris)
    cloth.ring = around
    return cloth


def together(*cloths):
    """Cloths as one (their pieces apart): a dress's bodice and the skirt sewn over its hem, each seamed already."""
    points, tris, trims, at = [], [], [], 0
    for cloth in cloths:
        points.append(cloth.points)
        tris.append(cloth.tris + at)
        trims.append(cloth.trim)
        at += len(cloth.points)
    out = Cloth(np.vstack(points), np.vstack(tris))
    out.trim = np.concatenate(trims)
    # (Each one's seam points, seamed apart before they're put together: blender_object keeps the panels apart.)
    out.on_seam = np.concatenate([getattr(cloth, "on_seam", None) if getattr(cloth, "on_seam", None) is not None
                                  else np.zeros(len(cloth.points), dtype=bool) for cloth in cloths])
    return out


def _loops(tris):
    """The open edges of triangles `tris` as loops of point numbers, each in order along it."""
    count = {}
    for t in tris:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            key = (min(a, b), max(a, b))
            count[key] = count.get(key, 0) + 1
    near = {}
    for (a, b), n in count.items():
        if n == 1:
            near.setdefault(a, []).append(b)
            near.setdefault(b, []).append(a)
    loops, seen = [], set()
    for start in near:
        if start in seen:
            continue
        loop, last = [start], None
        seen.add(start)
        while True:
            ahead = [v for v in near[loop[-1]] if v != last and v not in seen]
            if not ahead:
                break
            last = loop[-1]
            loop.append(ahead[0])
            seen.add(ahead[0])
        loops.append(loop)
    return loops


CARRY_EASE = 4  # rows under a carried-down hem over which its own unevenness eases out (carried_down)
CARRY_NEAR = (0.015, 0.3)  # metres up or down, and out from the trunk's middle, an open edge's point is the hem's (carried_down)


def carried_down(cloth, body, bottom, clear, step=0.012, angle=0.0):
    """`cloth` (a jacket cut from the skin down to its hips) with its longest opening, the hem round the hips,
    carried on down to the height `bottom` as a ring skirt hangs (ring_skirt): row by row under it, each of its points
    straight down, `clear` off the trunk's outline at that height (its convex hull: it spans between the legs and over
    the small of the back), never further in than the row above, and `angle` further out for each metre down. Joined
    to the hem's own points, so it's one cloth with no seam across it. Gives a Cloth."""
    P = cloth.points
    loops = _loops(cloth.tris)
    length = lambda loop: sum(float(np.linalg.norm(P[loop[k]] - P[loop[k - 1]])) for k in range(len(loop)))
    hem = max(loops, key=length)
    top = float(np.mean(P[hem, 2]))
    _hull, centre = body.outline(top)
    # (With any piece of it a pinched corner broke off its walk: the open edges' points as low, round the trunk.)
    near = lambda k: abs(P[k, 2] - top) < CARRY_NEAR[0] and np.hypot(P[k, 0] - centre[0], P[k, 1] - centre[1]) < CARRY_NEAR[1]
    hem = sorted({k for loop in loops for k in loop if near(k)})
    # (In order round the body, seen from above: the hem goes once round it, and walked along its edges a point
    # where the cut left two triangles touching at a corner could turn it back on itself.)
    angles = np.arctan2(P[hem, 1] - centre[1], P[hem, 0] - centre[0])
    order = np.argsort(angles)
    hem, angles = [hem[k] for k in order], angles[order]
    print(f"  carried down: a hem of {len(hem)} points, {length(hem):.2f} m round, from {top:.3f} m to {bottom:.3f}")
    rows = max(1, int(round((top - bottom) / step)))
    heights = np.linspace(top, bottom, rows + 1)
    radii = np.zeros((rows + 1, len(hem)))
    radii[0] = np.hypot(P[hem, 0] - centre[0], P[hem, 1] - centre[1])
    for r in range(1, rows + 1):
        hull, _ = body.outline(heights[r])
        round_it = np.array([ray_to_outline(hull, centre, a) for a in angles]) + clear if hull is not None else radii[r - 1]
        radii[r] = np.maximum(radii[r - 1], round_it)
    radii += angle * (top - heights)[:, None]
    # (Evened round each row and down the rows, as ring_skirt does, held at or over where they were: cloth doesn't
    # follow every bump. The hem's own row stays as it was cut.)
    least = radii.copy()
    for _ in range(3):
        radii[1:] = (np.roll(radii[1:], 1, axis=1) + 2 * radii[1:] + np.roll(radii[1:], -1, axis=1)) / 4
    for _ in range(12):
        radii[1:-1] = radii[1:-1] * 0.5 + (radii[:-2] + radii[2:]) * 0.25
        radii = np.maximum(radii, least)
    own = P[hem, 2] - top
    points = [P]
    for r in range(1, rows + 1):
        z = heights[r] + own * max(0.0, 1 - r / CARRY_EASE)
        points.append(np.column_stack([centre[0] + np.cos(angles) * radii[r], centre[1] + np.sin(angles) * radii[r], z]))
    at = lambda r, k: hem[k % len(hem)] if r == 0 else len(P) + (r - 1) * len(hem) + k % len(hem)
    tris = []
    for r in range(rows):
        for k in range(len(hem)):
            a, b, c, d = at(r, k), at(r, k + 1), at(r + 1, k), at(r + 1, k + 1)
            tris += [[a, d, b], [a, c, d]]
    tris = np.array(tris, dtype=np.int64)
    out_points = np.vstack(points)
    # (Wound as the cloth's own triangles are: each faces out, away from the body.)
    a, b, c = (out_points[tris[0, k]] for k in range(3))
    if np.dot(np.cross(b - a, c - a), np.append(a[:2] - centre, 0.0)) < 0:
        tris = tris[:, [0, 2, 1]]
    out = Cloth(out_points, np.vstack([cloth.tris, tris]))
    out.trim = np.concatenate([cloth.trim, np.zeros(len(tris), dtype=np.int32)])
    return out






MERGE_FITTED = 0.0005  # metres: a fitted garment's points this close are one (blender_object)


def blender_object(cloth, name, materials, keep=0.4):
    """The cloth as a Blender mesh object with its two materials (cloth, trim), smooth shaded, made lighter
    (Blender's own decimation, to `keep` of its faces: the cut is made on finer skin than a garment needs), its
    texture coordinates unwrapped piece by piece (its panels, tailor.seamed cut apart) and laid out in metres with
    the cloth's up along the body's up."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(p) for p in cloth.points], [], [tuple(int(i) for i in t) for t in cloth.tris])
    mesh.validate()
    mesh.update()
    for material in materials:
        mesh.materials.append(material)
    trims = cloth.trim if len(cloth.trim) == len(mesh.polygons) else np.zeros(len(mesh.polygons), dtype=np.int32)
    mesh.polygons.foreach_set("material_index", trims.astype(np.int32))
    # (Its seam points, tailor.seamed's, as an attribute: kept through the merging and lightening below, so the
    # panels stay apart and their edges along a seam aren't taken for hems: detail.py.)
    seam_points = getattr(cloth, "on_seam", None)
    if seam_points is not None and len(seam_points) == len(mesh.vertices):
        mesh.attributes.new("seam", "INT", "POINT").data.foreach_set("value", seam_points.astype(np.int32))
    # (And any of its own, three numbers a point: a hood's, make_realistic.py with_hoods.)
    for named, values in getattr(cloth, "attributes", {}).items():
        if len(values) == len(mesh.vertices):
            mesh.attributes.new(named, "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.asarray(values, dtype=np.float32).ravel())
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    # (Its fabric laid out first, while the cuts along its seams are exact: merged and made lighter, a cut can be
    # bridged here and there, and a leg's tube then laid out as rings. What follows keeps the layout.)
    unwrap(ob)
    # (Points pulled together by the fitting merged: where the skin had many points in a hollow, the navel, the
    # cloth over it gathers them in one place, and their slivers of triangles shade as a dark spot. Not a seam's.)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    on = bm.verts.layers.int.get("seam")
    # (Within each panel only: merged across a seam, two panels became one piece, laid out over each other.)
    for piece in pieces(bm):
        verts = list({v for f in piece for v in f.verts if not (on and v[on])})
        bmesh.ops.remove_doubles(bm, verts=verts, dist=MERGE_FITTED)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=MERGE_FITTED * 0.5)
    # (Any small hole that leaves filled: its edge would be hemmed, and turned in, shade dark.)
    fill_small_holes(bm)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    if keep < 1:
        # (Its edges and the lines where its trim meets its cloth are kept as cut: made lighter there, an edge
        # zigzagged from one remaining point to the next.)
        edges = {}
        for poly in mesh.polygons:
            for key in poly.edge_keys:
                edges.setdefault(key, set()).add(poly.material_index)
        uses = {}
        for poly in mesh.polygons:
            for key in poly.edge_keys:
                uses[key] = uses.get(key, 0) + 1
        lines = {i for key, n in uses.items() if n == 1 or len(edges[key]) > 1 for i in key}
        if "seam" in mesh.attributes:
            flags = np.zeros(len(mesh.vertices), dtype=np.int32)
            mesh.attributes["seam"].data.foreach_get("value", flags)
            lines |= set(np.flatnonzero(flags).tolist())
        group = ob.vertex_groups.new(name="lines")
        group.add(sorted(lines), 1.0, "REPLACE")
        modifier = ob.modifiers.new("lighter", "DECIMATE")
        modifier.ratio = keep
        modifier.use_collapse_triangulate = True
        modifier.vertex_group = "lines"
        modifier.invert_vertex_group = True
        modifier.vertex_group_factor = 1000.0
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier="lighter")
    # (Edges next to nothing long, which the lightening leaves, collapsed: unwrapped, their slivers can take a large
    # part of the picture.)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=SLIVER)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    return ob


SLIVER = 0.0002  # metres: an edge this short is collapsed (blender_object)


def unwrap(ob):
    """Texture coordinates for `ob`: unwrapped piece by piece (its panels), each turned so the body's up is the
    picture's up, and sized in metres of cloth (align_pieces)."""
    mesh = ob.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    for other in bpy.context.scene.objects:
        other.select_set(False)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    mend_unwrap(ob)
    align_pieces(ob)
    folded(ob)


def folded(ob):
    """Logs each piece of `ob` whose layout folds over itself: the share of its area laid out the other way round."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    layer = bm.loops.layers.uv.active
    for k, piece in enumerate(pieces(bm)):
        signs = []
        for f in piece:
            a, b, c = (np.array(l[layer].uv[:]) for l in list(f.loops)[:3])
            signs.append((np.sign((b - a)[0] * (c - a)[1] - (b - a)[1] * (c - a)[0]), f.calc_area()))
        total = sum(area for _s, area in signs) or 1.0
        main = 1.0 if sum(area for s, area in signs if s > 0) >= total / 2 else -1.0
        flipped = sum(area for s, area in signs if s == -main) / total
        over = overlapped([[np.array(l[layer].uv[:]) for l in list(f.loops)[:3]] for f in piece])
        if flipped > 0.002 or over > 0.002:
            print(f"{ob.name}: piece {k} of {len(piece)} faces ({total * 1e4:.0f} cm2): {flipped:.1%} folded over, {over:.1%} laid over itself")
    bm.free()


def overlapped(tris, size=256):
    """The share of the area covered by triangles `tris` (each three 2D points) that more than one covers."""
    pts = np.array([p for t in tris for p in t])
    lo, span = pts.min(axis=0), max((pts.max(axis=0) - pts.min(axis=0)).max(), 1e-9)
    count = np.zeros((size, size), dtype=np.int32)
    for t in tris:
        a, b, c = ((np.array(p) - lo) / span * (size - 1) for p in t)
        x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int)
        x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        v0, v1 = b - a, c - a
        den = v0[0] * v1[1] - v1[0] * v0[1]
        if abs(den) < 1e-12:
            continue
        px, py = xs - a[0], ys - a[1]
        wb = (px * v1[1] - v1[0] * py) / den
        wc = (v0[0] * py - px * v0[1]) / den
        inside = (wb > 0.01) & (wc > 0.01) & (1 - wb - wc > 0.01)
        ix, iy = np.clip(xs[inside].astype(int), 0, size - 1), np.clip(ys[inside].astype(int), 0, size - 1)
        np.add.at(count, (iy, ix), 1)
    covered = (count > 0).sum()
    return float((count > 1).sum() / covered) if covered else 0.0


def mend_unwrap(ob, most=8.0):
    """Triangles the unwrap failed on (a few millimetres of cloth laid out far bigger than the rest: over `most`
    times the usual picture area for their size) given the texture coordinates the cloth beside them has at
    their points, so they take no room of their own."""
    mesh = ob.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.loops.layers.uv.active

    def ratio(f):
        loops = list(f.loops)
        a, b, c = (np.array(l[layer].uv[:]) for l in loops[:3])
        uv_area = abs((b - a)[0] * (c - a)[1] - (b - a)[1] * (c - a)[0]) / 2
        return uv_area / max(f.calc_area(), 1e-14)

    bm.faces.ensure_lookup_table()
    # (Against the usual of its own piece: the unwrap scales each piece as it likes.)
    bad = set()
    for piece in pieces(bm):
        ratios = np.array([ratio(f) for f in piece])
        usual = np.median(ratios)
        bad |= {f.index for f, r in zip(piece, ratios) if r > usual * most}
    # (And within each piece, whatever isn't joined in the picture to the most of it: a bit the unwrap laid out
    # apart, which would make the piece's box large and its cloth small in the detail picture.)
    parent = list(range(len(bm.faces)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    same_uv = lambda a, b: (a[layer].uv - b[layer].uv).length < 1e-5
    for e in bm.edges:
        if e.seam or len(e.link_faces) != 2:
            continue
        f, g = e.link_faces
        lf = {l.vert: l for l in f.loops}
        lg = {l.vert: l for l in g.loops}
        if all(same_uv(lf[v], lg[v]) for v in e.verts):
            parent[root(f.index)] = root(g.index)
    for piece in pieces(bm):
        area = {}
        for f in piece:
            area[root(f.index)] = area.get(root(f.index), 0.0) + f.calc_area()
        main = max(area, key=area.get)
        bad |= {f.index for f in piece if root(f.index) != main}
    # Each of a bad triangle's points: where a good triangle round it has that point, else a good point next to
    # it; spreading out from the good cloth until none is left.
    left = set(bad)
    for _ in range(50):
        if not left:
            break
        mended = set()
        for i in left:
            f = bm.faces[i]
            uvs = []
            for l in f.loops:
                good = [o for o in l.vert.link_loops if o.face.index not in left]
                if not good:
                    ring = [e.other_vert(l.vert) for e in l.vert.link_edges]
                    good = [o for v in ring for o in v.link_loops if o.face.index not in left]
                uvs.append(good[0][layer].uv.copy() if good else None)
            if all(uv is not None for uv in uvs):
                for l, uv in zip(f.loops, uvs):
                    l[layer].uv = uv
                mended.add(i)
        if not mended:
            break
        left -= mended
    bm.to_mesh(mesh)
    bm.free()
    if bad:
        print(f"{ob.name}: {len(bad)} triangles the unwrap failed on, given the cloth's beside them")


UV_METRES = 4.0  # metres of cloth for each unit of its texture coordinates (src/realistic-clothes.js CLOTH_UV_METRES)
SPECK = 0.0004  # square metres: a piece the seams cut off smaller than this is dropped (seamed)


def pieces(bm):
    """A bmesh's pieces of cloth: lists of faces joined by edges that aren't seams."""
    bm.faces.ensure_lookup_table()
    seen, out = set(), []
    for f in bm.faces:
        if f.index in seen:
            continue
        stack, piece = [f], []
        seen.add(f.index)
        while stack:
            g = stack.pop()
            piece.append(g)
            for e in g.edges:
                if e.seam:
                    continue
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index)
                        stack.append(h)
        out.append(piece)
    return out


def align_pieces(ob):
    """Each piece of `ob`'s texture coordinates turned so up the body is up the picture, and scaled so a unit is
    UV_METRES of cloth."""
    mesh = ob.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.loops.layers.uv.active
    for piece in pieces(bm):
        loops = [l for f in piece for l in f.loops]
        uv = np.array([l[layer].uv[:] for l in loops])
        xyz = np.array([l.vert.co[:] for l in loops])
        area3 = sum(f.calc_area() for f in piece)
        area2 = 0.0
        for f in piece:
            c = [np.array(l[layer].uv[:]) for l in f.loops]
            for k in range(1, len(c) - 1):
                a, b = c[k] - c[0], c[k + 1] - c[0]
                area2 += abs(a[0] * b[1] - a[1] * b[0]) / 2
        scale = math.sqrt(area3 / area2) if area2 > 1e-12 else 1.0
        uv = (uv - uv.mean(axis=0)) * scale
        # (Which way up is: the height's slope across the piece, fitted.)
        a = np.column_stack([uv, np.ones(len(uv))])
        slope = np.linalg.lstsq(a, xyz[:, 2], rcond=None)[0][:2]
        if np.linalg.norm(slope) > 1e-6:
            turn = math.atan2(slope[0], slope[1])
            c, s = math.cos(turn), math.sin(turn)
            uv = uv @ np.array([[c, -s], [s, c]])
        # (In units of UV_METRES, each piece inside the unit square: the kit keeps texture coordinates between 0
        # and 1 and wraps the rest point by point, so a triangle across a whole unit was smeared.)
        uv = uv / UV_METRES
        uv = uv - uv.min(axis=0) + 0.001
        if uv.max() > 0.999:
            print(f"warning: a piece of {ob.name} is over {UV_METRES} m across; its fabric will smear")
        for l, value in zip(loops, uv):
            l[layer].uv = value
    bm.to_mesh(mesh)
    bm.free()


def edges_thick(ob, thickness=0.0012):
    """The cloth's open edges given a thickness, turned in towards the body: a rim, so an edge isn't a paper line."""
    modifier = ob.modifiers.new("rim", "SOLIDIFY")
    modifier.thickness = thickness
    modifier.offset = -1
    modifier.use_rim = True
    modifier.use_rim_only = True
    modifier.material_offset_rim = 0
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier="rim")
