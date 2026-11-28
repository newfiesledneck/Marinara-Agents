// Points carried by the skin nearest them: what the Realistic body's brows, lashes, hair, beards and clothes are
// moved by when its sliders and face move the skin (realistic.js, realistic-clothes.js).

const CARRY_CELL = 0.012; // metres: the cells the skin is sorted into, to find the skin nearest a point
export const CARRY_NEAREST = 3;

/**
 * For each of `points` (x, y, z each), the `skin` vertices nearest it and their shares: { ids, shares },
 * CARRY_NEAREST each. `reach`: how many cells out it looks at most (a brow hair lies within millimetres of the
 * skin; a skirt's hem between the legs some centimetres).
 */
export function nearestOf(points, skin, reach = 6) {
  // (The skin sorted into cells, each known by one number: a body is well within 512 cells of the middle.)
  const cellOf = (x, y, z) =>
    ((Math.floor(x / CARRY_CELL) + 512) << 20) |
    ((Math.floor(y / CARRY_CELL) + 512) << 10) |
    (Math.floor(z / CARRY_CELL) + 512);
  const cells = new Map();
  for (let v = 0; v < skin.length / 3; v++) {
    const cell = cellOf(skin[v * 3], skin[v * 3 + 1], skin[v * 3 + 2]);
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(v);
  }
  const count = points.length / 3;
  const ids = new Uint32Array(count * CARRY_NEAREST);
  const shares = new Float32Array(count * CARRY_NEAREST);
  const best = new Float64Array(CARRY_NEAREST);
  const bestId = new Int32Array(CARRY_NEAREST);
  for (let p = 0; p < count; p++) {
    const [x, y, z] = [points[p * 3], points[p * 3 + 1], points[p * 3 + 2]];
    let found = 0;
    // (Wider and wider until enough skin is found: a brow hair or a strand's root lies within millimetres of it.)
    for (let out = 1; out <= reach && found < CARRY_NEAREST; out++) {
      found = 0;
      best.fill(Infinity);
      for (let dx = -out; dx <= out; dx++)
        for (let dy = -out; dy <= out; dy++)
          for (let dz = -out; dz <= out; dz++) {
            const list = cells.get(cellOf(x + dx * CARRY_CELL, y + dy * CARRY_CELL, z + dz * CARRY_CELL));
            if (!list) continue;
            for (const v of list) {
              const distance = Math.hypot(skin[v * 3] - x, skin[v * 3 + 1] - y, skin[v * 3 + 2] - z);
              found++;
              // (Kept in order, nearest first.)
              for (let k = 0; k < CARRY_NEAREST; k++)
                if (distance < best[k]) {
                  for (let j = CARRY_NEAREST - 1; j > k; j--) {
                    best[j] = best[j - 1];
                    bestId[j] = bestId[j - 1];
                  }
                  best[k] = distance;
                  bestId[k] = v;
                  break;
                }
            }
          }
    }
    let total = 0;
    for (let k = 0; k < CARRY_NEAREST; k++) {
      const at = Math.min(k, Math.max(0, found - 1));
      ids[p * CARRY_NEAREST + k] = found ? bestId[at] : 0;
      shares[p * CARRY_NEAREST + k] = found ? 1 / (best[at] + 1e-4) : 0;
      total += shares[p * CARRY_NEAREST + k];
    }
    for (let k = 0; k < CARRY_NEAREST; k++) shares[p * CARRY_NEAREST + k] /= total || 1;
  }
  return { ids, shares };
}

/** Adds to `out` the skin's `moves`, `weight` times over, as each tied point's nearest skin vertices share them. */
export function carry(out, tied, moves, weight) {
  for (let p = 0; p < out.length / 3; p++)
    for (let k = 0; k < CARRY_NEAREST; k++) {
      const v = tied.ids[p * CARRY_NEAREST + k];
      const share = tied.shares[p * CARRY_NEAREST + k] * weight;
      for (let c = 0; c < 3; c++) out[p * 3 + c] += moves[v * 3 + c] * share;
    }
}
