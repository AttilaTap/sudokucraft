import { ALL, Grid, boxOf, colOf, popcount, rowOf, shuffle } from "./core";

/**
 * Backtracking search with bitmasks and the "minimum remaining values" heuristic:
 * always branch on the empty cell with the fewest legal digits.
 * Stops as soon as `limit` solutions are found, so `limit = 2` is a cheap uniqueness test.
 */
function search(grid: Grid, limit: number, rand?: () => number): { count: number; first: Grid | null } {
  const g = grid.slice();
  const rows = new Uint16Array(9);
  const cols = new Uint16Array(9);
  const boxes = new Uint16Array(9);

  for (let i = 0; i < 81; i++) {
    const d = g[i];
    if (!d) continue;
    const b = 1 << (d - 1);
    const r = rowOf(i), c = colOf(i), x = boxOf(i);
    if ((rows[r] | cols[c] | boxes[x]) & b) return { count: 0, first: null }; // given clues conflict
    rows[r] |= b;
    cols[c] |= b;
    boxes[x] |= b;
  }

  let count = 0;
  let first: Grid | null = null;

  const step = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const mask = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
      const n = popcount(mask);
      if (n === 0) return false; // dead end
      if (n < bestN) {
        best = i;
        bestMask = mask;
        bestN = n;
        if (n === 1) break;
      }
    }
    if (best === -1) {
      count++;
      if (!first) first = g.slice();
      return count >= limit;
    }

    const digits: number[] = [];
    for (let d = 1; d <= 9; d++) if (bestMask & (1 << (d - 1))) digits.push(d);
    if (rand) shuffle(digits, rand);

    const r = rowOf(best), c = colOf(best), x = boxOf(best);
    for (const d of digits) {
      const b = 1 << (d - 1);
      g[best] = d;
      rows[r] |= b;
      cols[c] |= b;
      boxes[x] |= b;
      if (step()) return true;
      rows[r] &= ~b;
      cols[c] &= ~b;
      boxes[x] &= ~b;
    }
    g[best] = 0;
    return false;
  };

  step();
  return { count, first };
}

/** Number of solutions, capped at `limit`. */
export function countSolutions(grid: Grid, limit = 2): number {
  return search(grid, limit).count;
}

export function solve(grid: Grid): Grid | null {
  return search(grid, 1).first;
}

/** A randomly shuffled, completely filled valid grid. Pass a seeded `rand` for repeatable grids. */
export function randomFullGrid(rand: () => number = Math.random): Grid {
  return search(new Array(81).fill(0), 1, rand).first!;
}
