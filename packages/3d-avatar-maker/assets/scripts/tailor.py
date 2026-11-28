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


def hem(cloth, width=0.012):
    """Marks the cloth within `width` of an open edge (along its surface) as trim: binding, elastic, a hem."""
    near, along = cloth.neighbours()
    reach = np.full(len(cloth.points), np.inf)
    frontier = [i for i, a in enumerate(along) if a]
    reach[frontier] = 0.0
    # (Distances along the cloth's edges, nearest first: Dijkstra over the mesh.)
    import heapq

    heap = [(0.0, i) for i in frontier]
    while heap:
        d, i = heapq.heappop(heap)
        if d > reach[i] or d > width * 1.5:
            continue
        for j in near[i]:
            nd = d + float(np.linalg.norm(cloth.points[i] - cloth.points[j]))
            if nd < reach[j]:
                reach[j] = nd
                heapq.heappush(heap, (nd, j))
    cloth.trim = (reach[cloth.tris].mean(axis=1) < width).astype(np.int32)
    return cloth


def ring_skirt(body, top, hem_at, clear, flare=0.0, around=120, step=0.012, ease=0.004):
    """A skirt as rings round the trunk from `top` down to `hem_at` (heights): each ring the trunk's outline at
    its height (its convex hull, so it spans between the legs and the small of the back), `clear` off it, the
    rings from the widest down never narrower than the one above (cloth hangs from the hips), and `flare` more
    at the hem than at the hips, growing evenly. Gives a Cloth whose first ring is the top."""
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
    points = []
    for r, z in enumerate(heights):
        for a, rad in zip(angles, radii[r]):
            points.append([centres[r, 0] + math.cos(a) * rad, centres[r, 1] + math.sin(a) * rad, z])
    tris = []
    for r in range(rows - 1):
        for k in range(around):
            a, b = r * around + k, r * around + (k + 1) % around
            c, d = a + around, b + around
            tris += [[a, b, d], [a, d, c]]
    cloth = Cloth(points, tris)
    cloth.ring = around
    return cloth


def together(*cloths):
    """Cloths as one (their pieces apart): a dress's bodice and the skirt sewn over its hem."""
    points, tris, trims, at = [], [], [], 0
    for cloth in cloths:
        points.append(cloth.points)
        tris.append(cloth.tris + at)
        trims.append(cloth.trim)
        at += len(cloth.points)
    out = Cloth(np.vstack(points), np.vstack(tris))
    out.trim = np.concatenate(trims)
    return out






def blender_object(cloth, name, materials, seams_of=None, keep=0.4):
    """The cloth as a Blender mesh object with its two materials (cloth, trim), smooth shaded, made lighter
    (Blender's own decimation, to `keep` of its faces: the cut is made on finer skin than a garment needs), its
    texture coordinates unwrapped along `seams_of` (a function of an edge's two points saying whether to cut
    there) and laid out in metres with the cloth's up along the body's up."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(p) for p in cloth.points], [], [tuple(int(i) for i in t) for t in cloth.tris])
    mesh.validate()
    mesh.update()
    for material in materials:
        mesh.materials.append(material)
    trims = cloth.trim if len(cloth.trim) == len(mesh.polygons) else np.zeros(len(mesh.polygons), dtype=np.int32)
    mesh.polygons.foreach_set("material_index", trims.astype(np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    if keep < 1:
        modifier = ob.modifiers.new("lighter", "DECIMATE")
        modifier.ratio = keep
        modifier.use_collapse_triangulate = True
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.modifier_apply(modifier="lighter")
    unwrap(ob, seams_of)
    return ob


def unwrap(ob, seams_of=None):
    """Texture coordinates for `ob`: unwrapped along its seams, each piece turned so the body's up is the
    picture's up, and sized so one unit is a metre of cloth."""
    mesh = ob.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for e in bm.edges:
        e.seam = bool(seams_of and seams_of(np.array(e.verts[0].co), np.array(e.verts[1].co)))
    bm.to_mesh(mesh)
    bm.free()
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
    align_pieces(ob)


def align_pieces(ob):
    """Each piece of `ob`'s texture coordinates turned so up the body is up the picture, and scaled to metres."""
    mesh = ob.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    layer = bm.loops.layers.uv.active
    bm.faces.ensure_lookup_table()
    # (Pieces: faces joined by edges that aren't seams.)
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
                if e.seam:
                    continue
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index)
                        stack.append(h)
        pieces.append(piece)
    for piece in pieces:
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
