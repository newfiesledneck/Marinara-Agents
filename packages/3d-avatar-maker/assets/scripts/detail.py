"""The small things a garment is made with, as a picture: its hems folded and stitched, its bands, its seams and
the topstitching beside them, ribbing, elastic. make_realistic.py runs this inside Blender on each garment tailor.py
has made, before its edges are given their thickness.

A garment gets a second set of texture coordinates, `detail`: its pieces laid out side by side in the unit square,
none over another (`atlas`). Then, for every point of the garment, how far it is along the cloth from its open
edges, from the line where its band or trim is sewn on, and from its seams, and how far along each of those lines
the nearest point of it is (`fields`). A garment's `detail` recipe turns those into a picture, pixel by pixel
(`bake`): red is how much light reaches the cloth there (the grooves of seams and stitches are darker), green how
high the cloth stands (0.5 is as it lies; DEPTH metres either way at 0 and 1) and blue where there is thread on
top, which the maker can colour (denim's gold topstitching). Distances are metres.

Made by ThatOneCan for this package; CC0.
"""

import heapq
import math

import bmesh
import bpy
import numpy as np

DEPTH = 0.0015  # metres of height either way of the picture's green
MOST_OVERLAP = 0.005  # the share of a detail picture's cloth that may be covered twice (atlas) before the build stops


def atlas(ob, margin=0.006):
    """A second set of texture coordinates for `ob`, `detail`: its pieces (tailor.pieces) as the first set has
    them, each turned upright or on its side as it fits, in rows side by side in the unit square, all at one
    scale and `margin` apart."""
    import tailor

    mesh = ob.data
    mesh.uv_layers.new(name="detail")
    bm = bmesh.new()
    bm.from_mesh(mesh)
    first = bm.loops.layers.uv[0]
    layer = bm.loops.layers.uv["detail"]
    found = tailor.pieces(bm)
    boxes = []
    for piece in found:
        uv = np.array([l[first].uv[:] for f in piece for l in f.loops])
        low, high = uv.min(axis=0), uv.max(axis=0)
        size = high - low
        turn = size[1] > size[0]  # (lying on its side: rows are wider than tall)
        boxes.append((piece, low, size[::-1] if turn else size, turn))
    # Rows, tallest first, as wide as the square of the whole: then all of it scaled to fit.
    order = sorted(range(len(boxes)), key=lambda k: -boxes[k][2][1])
    total = sum(b[2][0] * b[2][1] for b in boxes)
    width = max(math.sqrt(total) * 1.15, max(b[2][0] for b in boxes))
    places, x, y, row = {}, 0.0, 0.0, 0.0
    for k in order:
        w, h = boxes[k][2]
        if x > 0 and x + w > width:
            x, y, row = 0.0, y + row + margin, 0.0
        places[k] = (x, y)
        x += w + margin
        row = max(row, h)
    scale = 1 / max(width, y + row) * (1 - 2 * margin)
    for k, (piece, low, size, turn) in enumerate(boxes):
        px, py = places[k]
        for f in piece:
            for l in f.loops:
                u, v = np.array(l[first].uv[:]) - low
                if turn:
                    u, v = v, size[1] - u  # (size is the turned box: its height is the piece's width)
                l[layer].uv = (margin + (px + u) * scale, margin + (py + v) * scale)
    # (Nothing laid over anything else: a garment's picture would show one panel's pockets on another.)
    over = tailor.overlapped([[np.array(l[layer].uv[:]) for l in list(f.loops)[:3]] for f in bm.faces], 512)
    if over > MOST_OVERLAP:
        raise SystemExit(f"{ob.name}: {over:.1%} of its detail picture is laid over twice; a piece of it folds or two pieces are joined")
    bm.to_mesh(mesh)
    bm.free()
    mesh.uv_layers.active = mesh.uv_layers[0]
    mesh.uv_layers[0].active_render = True
    print(f"{ob.name}: {len(found)} pieces in the detail picture, a metre of cloth {scale / tailor.UV_METRES:.2f} of its width")


def _lines(bm, which):
    """The mesh's edges that are `which`: "edge" (open edges: a hem, a neckline), "band" (where faces of two
    materials meet) or "seam" (a panel's edge along a seam, both its points the mesh's "seam" points: tailor.seamed
    cuts the panels apart there)."""
    on = bm.verts.layers.int.get("seam")
    out = []
    for e in bm.edges:
        faces = e.link_faces
        sewn = bool(on and e.verts[0][on] and e.verts[1][on])
        if which == "edge":
            keep = len(faces) == 1 and not sewn
        elif which == "band":
            keep = len(faces) == 2 and faces[0].material_index != faces[1].material_index
        else:
            keep = len(faces) == 1 and sewn
        if keep:
            out.append((e.verts[0].index, e.verts[1].index))
    return out


def _arc(points, edges):
    """How far along its line each of the lines' points is (metres, from one end, or anywhere on a loop)."""
    near = {}
    for a, b in edges:
        near.setdefault(a, []).append(b)
        near.setdefault(b, []).append(a)
    arc, seen = {}, set()
    for start in sorted(near, key=lambda v: (len(near[v]) != 1, v)):
        if start in seen:
            continue
        arc[start] = 0.0
        seen.add(start)
        stack = [start]
        while stack:
            v = stack.pop()
            for w in near[v]:
                if w not in seen:
                    seen.add(w)
                    arc[w] = arc[v] + float(np.linalg.norm(points[v] - points[w]))
                    stack.append(w)
    return arc


def fields(ob, reach=0.08):
    """For each vertex of `ob`, for each kind of line (_lines): how far along the cloth it is from the nearest of
    them (up to `reach`; further, `reach`), and how far along that line the nearest point is. Gives
    {kind: (distance, along)}, and each vertex's place."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.verts.ensure_lookup_table()
    points = np.array([v.co[:] for v in bm.verts])
    near = [[(e.other_vert(v).index, e.calc_length()) for e in v.link_edges] for v in bm.verts]
    out = {}
    for kind in ("edge", "band", "seam"):
        edges = _lines(bm, kind)
        far = np.full(len(points), reach)
        along = np.zeros(len(points))
        if edges:
            arc = _arc(points, edges)
            heap = []
            for v, a in arc.items():
                far[v] = 0.0
                along[v] = a
                heap.append((0.0, v))
            heapq.heapify(heap)
            while heap:
                d, v = heapq.heappop(heap)
                if d > far[v]:
                    continue
                for w, length in near[v]:
                    nd = d + length
                    if nd < far[w]:
                        far[w] = nd
                        along[w] = along[v]
                        heapq.heappush(heap, (nd, w))
        out[kind] = (far, along)
    bm.free()
    return out, points


def _gauss(x, width):
    return np.exp(-((x / width) ** 2))


def _dashes(along, length=0.003, gap=0.0012):
    """1 on a stitch, 0 between: dashes `length` long with `gap` between, softened at their ends."""
    period = length + gap
    t = np.mod(along, period)
    return np.clip(np.minimum(t, length - t) / 0.0004, 0, 1) * (t < length)


# Each kind of detail, given the pixels' fields (`f`: kind → (distance, along), and "trim": 1 on a band) and its
# own settings; each adds to `height` (metres), `dark` (how much light it takes away, 0…1) and `thread`.
def _fold(f, h, d, t, line="edge", width=0.02, lift=0.0004):
    """A hem folded under: the cloth `width` from the line a little thicker, rounding over at the line."""
    dist = f[line][0]
    inside = np.clip(dist / width, 0, 1)
    h += lift * np.where(dist < width, np.sqrt(np.clip(1 - (1 - inside) ** 6, 0, 1)), 0)
    h -= lift * 0.5 * _gauss(dist - width, 0.0012)  # (where the fold ends under it)


def _stitch(f, h, d, t, line="edge", at=(0.016,), length=0.0035, gap=0.0013, width=0.0005, sink=0.00035):
    """Rows of stitches `at` these distances from the line: each thread lies on top, and pulls the cloth in round it."""
    dist, along = f[line]
    for row in at:
        on = _gauss(dist - row, width) * _dashes(along, length, gap)
        groove = _gauss(dist - row, width * 3)
        h -= sink * groove
        h += sink * 1.4 * on
        d += 0.18 * groove * (1 - on)
        t += on


def _seam(f, h, d, t, line="seam", width=0.0012, depth=0.0006):
    """A seam: the cloth sewn together, drawn in along the line."""
    dist = f[line][0]
    groove = _gauss(dist, width)
    h -= depth * groove
    h += depth * 0.35 * _gauss(dist - width * 2.2, width * 1.2)  # (the seam allowance under it, either side)
    d += 0.3 * groove


def _rib(f, h, d, t, line="edge", width=0.03, spacing=0.0028, depth=0.00035, only_trim=False):
    """Ribbing across a band (a cuff, a neckband): ridges running away from the line, every `spacing`."""
    dist, along = f[line]
    inside = dist < width if not only_trim else f["trim"] > 0.5
    wave = np.cos(along / spacing * 2 * math.pi)
    h += np.where(inside, depth * wave, 0)
    d += np.where(inside, 0.08 * (1 - wave) / 2, 0)


def _elastic(f, h, d, t, line="edge", width=0.008, lift=0.0005, spacing=0.0016):
    """An elastic band at the edge (underwear, a bra's band): standing a little proud, finely ridged as it's gathered."""
    dist, along = f[line]
    inside = dist < width
    h += np.where(inside, lift * (0.7 + 0.3 * np.cos(along / spacing * 2 * math.pi)), 0)
    d += 0.25 * _gauss(dist - width, 0.0008)


def _along_shape(pos):
    """How far along an outline or a line drawn on the body a pixel is, for its stitches' dashes: across plus up,
    which runs on along a line in any direction but one (a line at 45° down and across) rarely drawn."""
    return np.abs(pos[..., 0]) + pos[..., 2]


def _patch(f, h, d, t, shape, lift=0.0006, rows=(0.002, 0.0075), width=0.0009, depth=0.0005, thread=0.0):
    """A piece sewn on over the cloth (a pocket, a belt loop, a yoke): `shape` gives each pixel's place (x, y, z)
    a signed distance from its outline (metres, under 0 inside). Inside it stands `lift` proud, its edge is drawn
    in, and rows of stitches run `rows` in from the edge; `thread` of it in thread's colour (a shoe's laces)."""
    dist = shape(f["pos"])
    inside = np.clip(-dist / 0.0012, 0, 1)
    h += lift * inside
    t += thread * inside
    h -= depth * _gauss(dist, width)
    d += 0.35 * _gauss(dist, width) + 0.12 * _gauss(dist - 0.0015, 0.0015)  # (a little shade under its edge)
    along = _along_shape(f["pos"])
    for row in rows:
        on = _gauss(dist + row, 0.0005) * _dashes(along)
        groove = _gauss(dist + row, 0.0015)
        h -= 0.00035 * groove
        h += 0.0005 * on
        d += 0.15 * groove * (1 - on)
        t += on


def _line(f, h, d, t, shape, width=0.0012, depth=0.0006, rows=(), dashed=True):
    """A seam drawn on the body where the garment has no seam of its own cut (a princess line, a yoke, a fly's
    curve): `shape` gives each pixel a signed distance from the line; stitches `rows` off it (either side: a
    negative distance for the other)."""
    dist = shape(f["pos"])
    if width:
        groove = _gauss(dist, width)
        h -= depth * groove
        d += 0.3 * groove
    along = _along_shape(f["pos"])
    for row in rows:
        on = _gauss(dist - row, 0.0005) * (_dashes(along) if dashed else 1)
        groove = _gauss(dist - row, 0.0015)
        h -= 0.00035 * groove
        h += 0.0005 * on
        d += 0.15 * groove * (1 - on)
        t += on


def _rivet(f, h, d, t, points, side, radius=0.0035):
    """Metal rivets or buttons at `points` (x, z each, seen from in front or behind as `side` says: a function of
    the pixels' places, True where they're on that side): a raised dome, its edge shaded, in thread's place (blue)
    so it takes the thread's colour, as a copper rivet takes denim's gold."""
    pos = f["pos"]
    on = side(pos)
    for x, z in points:
        r = np.where(on, np.hypot(pos[..., 0] - x, pos[..., 2] - z), 1.0)
        dome = np.sqrt(np.clip(1 - (r / radius) ** 2, 0, 1))
        h += 0.0012 * dome
        d += 0.4 * _gauss(r - radius, 0.0006)
        t += (r < radius * 0.95) * 0.9


def _ripple(f, h, d, t, shape, width=0.03, spacing=0.008, depth=0.0005):
    """Cloth gathered along a line (a scrunch seam): ripples across it, every `spacing` up the body, fading out
    `width` either side of the line (`shape`: each pixel's distance from it)."""
    near = np.exp(-((shape(f["pos"]) / width) ** 2))
    wave = np.cos(f["pos"][..., 2] / spacing * 2 * math.pi)
    h += depth * near * wave
    d += 0.12 * near * (1 - wave) / 2


def _knit(f, h, d, t, spacing=0.004, depth=0.00025):
    """A honeycomb knit zone (breathable panels knitted into seamless garments): small dimples in staggered rows."""
    pos = f["pos"]
    across = (pos[..., 0] + pos[..., 1]) / spacing * 2 * math.pi
    up = pos[..., 2] / spacing * 2 * math.pi
    dimple = np.clip(np.cos(across) * np.cos(up) + np.cos(across + math.pi) * np.cos(up + math.pi), -1, 1)
    h -= depth * np.clip(dimple, 0, 1)
    d += 0.12 * np.clip(dimple, 0, 1)


def _shade(f, h, d, t, shape, by=0.35, soft=0.004):
    """A patch of the cloth knitted denser, so darker (a stocking's reinforced toe and heel): `by` darker inside
    `shape` (each pixel's signed distance from its edge, under 0 inside), easing in over `soft` at its edge."""
    d += by * np.clip(0.5 - shape(f["pos"]) / soft, 0, 1)


def polyline(points, side, closed=False, mirror=True):
    """A shape for _patch or _line: the pixels' distance from a line through `points` ((x, z) each, seen from in
    front or behind as `side` says), signed for a `closed` outline (under 0 inside). `mirror`: on both sides of the
    body (the left's given; x taken as |x|). Away from `side`, far from it."""
    pts = np.asarray(points, dtype=np.float64)
    if closed:
        pts = np.vstack([pts, pts[:1]])

    def shape(pos):
        x = np.abs(pos[..., 0]) if mirror else pos[..., 0]
        z = pos[..., 2]
        best = np.full(x.shape, np.inf)
        crossings = np.zeros(x.shape, dtype=bool)
        for (ax, az), (bx, bz) in zip(pts[:-1], pts[1:]):
            ex, ez = bx - ax, bz - az
            t = np.clip(((x - ax) * ex + (z - az) * ez) / max(ex * ex + ez * ez, 1e-12), 0, 1)
            best = np.minimum(best, np.hypot(x - ax - ex * t, z - az - ez * t))
            if closed:
                crossings ^= ((az > z) != (bz > z)) & (x < ax + (z - az) * ex / (ez if ez else 1e-12))
        signed = np.where(crossings, -best, best) if closed else best
        return np.where(side(pos), signed, 1.0)

    return shape


DETAIL = {
    "fold": _fold,
    "stitch": _stitch,
    "seam": _seam,
    "rib": _rib,
    "elastic": _elastic,
    "patch": _patch,
    "line": _line,
    "rivet": _rivet,
    "ripple": _ripple,
    "knit": _knit,
    "shade": _shade,
}


def bake(ob, recipe, size=1024, data=None):
    """`ob`'s detail picture (rows bottom up, RGB, as make_realistic.save_picture takes it) from its `recipe`: a
    list of (kind, settings) of DETAIL. `data` is fields() of it, made here if not given."""
    data, points = data or fields(ob)
    mesh = ob.data
    mesh.calc_loop_triangles()
    uv_layer = mesh.uv_layers["detail"].data
    uv = np.empty(len(mesh.loops) * 2, dtype=np.float32)
    uv_layer.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2) * size
    tris = mesh.loop_triangles
    loops = np.empty(len(tris) * 3, dtype=np.int64)
    tris.foreach_get("loops", loops)
    loops = loops.reshape(-1, 3)
    verts = np.empty(len(tris) * 3, dtype=np.int64)
    tris.foreach_get("vertices", verts)
    verts = verts.reshape(-1, 3)
    materials = np.empty(len(tris), dtype=np.int64)
    tris.foreach_get("material_index", materials)
    kinds = list(data)
    per_vertex = np.column_stack([data[k][0] for k in kinds] + [data[k][1] for k in kinds] + [points])
    width = per_vertex.shape[1]
    grid = np.zeros((size, size, width + 1), dtype=np.float32)  # (+ the trim)
    filled = np.zeros((size, size), dtype=bool)
    for tri, (l3, v3, m) in enumerate(zip(loops, verts, materials)):
        a, b, c = uv[l3]
        lo = np.floor(np.minimum(np.minimum(a, b), c)).astype(int)
        hi = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int)
        lo = np.clip(lo - 1, 0, size - 1)
        hi = np.clip(hi + 1, 0, size - 1)
        xs, ys = np.meshgrid(np.arange(lo[0], hi[0] + 1) + 0.5, np.arange(lo[1], hi[1] + 1) + 0.5)
        v0, v1 = b - a, c - a
        den = v0[0] * v1[1] - v1[0] * v0[1]
        if abs(den) < 1e-12:
            continue
        px, py = xs - a[0], ys - a[1]
        wb = (px * v1[1] - v1[0] * py) / den
        wc = (v0[0] * py - px * v0[1]) / den
        wa = 1 - wb - wc
        # (A pixel a little outside counts too, so the pieces' edges have no seam of empty pixels.)
        slack = 1.5 / max(np.linalg.norm(v0), np.linalg.norm(v1), 1e-6)
        inside = (wa >= -slack) & (wb >= -slack) & (wc >= -slack)
        if not inside.any():
            continue
        values = wa[..., None] * per_vertex[v3[0]] + wb[..., None] * per_vertex[v3[1]] + wc[..., None] * per_vertex[v3[2]]
        ix, iy = xs[inside].astype(int), ys[inside].astype(int)
        grid[iy, ix, :width] = values[inside]
        grid[iy, ix, width] = float(m)
        filled[iy, ix] = True
    f = {k: (grid[..., i], grid[..., len(kinds) + i]) for i, k in enumerate(kinds)}
    f["pos"] = grid[..., 2 * len(kinds) : 2 * len(kinds) + 3]
    f["trim"] = grid[..., width]
    height = np.zeros((size, size), dtype=np.float32)
    dark = np.zeros((size, size), dtype=np.float32)
    thread = np.zeros((size, size), dtype=np.float32)
    # (Each detail, or where it says `where` (a function of the pixels' places), only there.)
    for kind, settings in recipe:
        settings = dict(settings)
        where = settings.pop("where", None)
        if where is None:
            DETAIL[kind](f, height, dark, thread, **settings)
            continue
        parts = [np.zeros_like(height) for _ in range(3)]
        DETAIL[kind](f, *parts, **settings)
        keep = where(f["pos"]).astype(np.float32)
        height += parts[0] * keep
        dark += parts[1] * keep
        thread += parts[2] * keep
    out = np.zeros((size, size, 3), dtype=np.float32)
    out[..., 0] = np.clip(1 - dark, 0, 1)
    out[..., 1] = np.clip(0.5 + height / (2 * DEPTH), 0, 1)
    out[..., 2] = np.clip(thread, 0, 1)
    out[~filled] = (1.0, 0.5, 0.0)
    return out
