import { ALL, Grid, PEERS, UNITS, bit, popcount } from "./core";

/**
 * Rates a puzzle by the hardest human technique needed to solve it, the way
 * puzzle books grade difficulty (clue count alone is a poor predictor).
 *
 *   1  Easy    – naked single, hidden single
 *   2  Medium  – locked candidates (pointing / claiming), naked & hidden pairs
 *   3  Hard    – naked & hidden triples, X-Wing
 *   4  Expert  – not solvable with the above (needs chains, Swordfish, … or guessing)
 *
 * The solver always retries the cheapest technique after any progress, so the
 * reported level is the minimum toolset that cracks the puzzle.
 */
export type Level = 1 | 2 | 3 | 4;

class State {
  values: Grid;
  cands: Uint16Array;

  constructor(grid: Grid) {
    this.values = grid.slice();
    this.cands = new Uint16Array(81);
    for (let i = 0; i < 81; i++) this.cands[i] = grid[i] ? 0 : ALL;
    for (let i = 0; i < 81; i++) if (grid[i]) this.strip(i, grid[i]);
  }

  private strip(i: number, d: number) {
    const b = ~bit(d);
    for (const p of PEERS[i]) this.cands[p] &= b;
  }

  place(i: number, d: number) {
    this.values[i] = d;
    this.cands[i] = 0;
    this.strip(i, d);
  }

  /** Remove candidate bits from a cell; true if anything changed. */
  eliminate(i: number, mask: number): boolean {
    if (this.cands[i] & mask) {
      this.cands[i] &= ~mask;
      return true;
    }
    return false;
  }

  solved() {
    return this.values.every((v) => v !== 0);
  }
}

function nakedSingle(s: State): boolean {
  for (let i = 0; i < 81; i++) {
    const m = s.cands[i];
    if (m && (m & (m - 1)) === 0) {
      s.place(i, 31 - Math.clz32(m) + 1);
      return true;
    }
  }
  return false;
}

function hiddenSingle(s: State): boolean {
  for (const unit of UNITS) {
    for (let d = 1; d <= 9; d++) {
      const b = bit(d);
      let pos = -1;
      let n = 0;
      for (const i of unit) {
        if (s.cands[i] & b) {
          pos = i;
          if (++n > 1) break;
        }
      }
      if (n === 1) {
        s.place(pos, d);
        return true;
      }
    }
  }
  return false;
}

/** Pointing (box → line) and claiming (line → box). */
function lockedCandidates(s: State): boolean {
  let changed = false;
  for (let b = 18; b < 27; b++) {
    const box = UNITS[b];
    for (let u = 0; u < 18; u++) {
      const line = UNITS[u];
      const inter = box.filter((i) => line.includes(i));
      if (inter.length !== 3) continue;
      for (let d = 1; d <= 9; d++) {
        const m = bit(d);
        const inInter = inter.some((i) => s.cands[i] & m);
        if (!inInter) continue;
        const boxRest = box.some((i) => !inter.includes(i) && s.cands[i] & m);
        const lineRest = line.some((i) => !inter.includes(i) && s.cands[i] & m);
        if (!boxRest && lineRest) {
          // pointing: digit in box confined to this line → remove from rest of line
          for (const i of line) if (!inter.includes(i)) changed = s.eliminate(i, m) || changed;
        } else if (!lineRest && boxRest) {
          // claiming: digit in line confined to this box → remove from rest of box
          for (const i of box) if (!inter.includes(i)) changed = s.eliminate(i, m) || changed;
        }
        if (changed) return true;
      }
    }
  }
  return false;
}

function combos<T>(items: T[], k: number, start = 0, acc: T[] = [], out: T[][] = []): T[][] {
  if (acc.length === k) {
    out.push(acc.slice());
    return out;
  }
  for (let i = start; i < items.length; i++) {
    acc.push(items[i]);
    combos(items, k, i + 1, acc, out);
    acc.pop();
  }
  return out;
}

/** k cells in a unit whose candidates together are exactly k digits. */
function nakedSubset(s: State, k: number): boolean {
  for (const unit of UNITS) {
    const open = unit.filter((i) => s.cands[i] && popcount(s.cands[i]) <= k);
    if (open.length < k) continue;
    for (const set of combos(open, k)) {
      const union = set.reduce((m, i) => m | s.cands[i], 0);
      if (popcount(union) !== k) continue;
      let changed = false;
      for (const i of unit) if (!set.includes(i)) changed = s.eliminate(i, union) || changed;
      if (changed) return true;
    }
  }
  return false;
}

/** k digits in a unit that can only go in the same k cells. */
function hiddenSubset(s: State, k: number): boolean {
  for (const unit of UNITS) {
    const where = new Map<number, number[]>();
    for (let d = 1; d <= 9; d++) {
      const cells = unit.filter((i) => s.cands[i] & bit(d));
      if (cells.length >= 2 && cells.length <= k) where.set(d, cells);
    }
    if (where.size < k) continue;
    for (const ds of combos([...where.keys()], k)) {
      const cells = new Set(ds.flatMap((d) => where.get(d)!));
      if (cells.size !== k) continue;
      const keep = ds.reduce((m, d) => m | bit(d), 0);
      let changed = false;
      for (const i of cells) changed = s.eliminate(i, ALL & ~keep) || changed;
      if (changed) return true;
    }
  }
  return false;
}

function xWing(s: State): boolean {
  for (let d = 1; d <= 9; d++) {
    const m = bit(d);
    for (const byRow of [true, false]) {
      // base lines (rows or cols) where d has exactly two spots
      const pairs: { line: number; a: number; b: number }[] = [];
      for (let l = 0; l < 9; l++) {
        const spots: number[] = [];
        for (let k = 0; k < 9; k++) {
          const i = byRow ? l * 9 + k : k * 9 + l;
          if (s.cands[i] & m) spots.push(k);
        }
        if (spots.length === 2) pairs.push({ line: l, a: spots[0], b: spots[1] });
      }
      for (let x = 0; x < pairs.length; x++) {
        for (let y = x + 1; y < pairs.length; y++) {
          const p = pairs[x], q = pairs[y];
          if (p.a !== q.a || p.b !== q.b) continue;
          let changed = false;
          for (const cross of [p.a, p.b]) {
            for (let l = 0; l < 9; l++) {
              if (l === p.line || l === q.line) continue;
              const i = byRow ? l * 9 + cross : cross * 9 + l;
              changed = s.eliminate(i, m) || changed;
            }
          }
          if (changed) return true;
        }
      }
    }
  }
  return false;
}

const TECHNIQUES: { level: Level; run: (s: State) => boolean }[] = [
  { level: 1, run: nakedSingle },
  { level: 1, run: hiddenSingle },
  { level: 2, run: lockedCandidates },
  { level: 2, run: (s) => nakedSubset(s, 2) },
  { level: 2, run: (s) => hiddenSubset(s, 2) },
  { level: 3, run: (s) => nakedSubset(s, 3) },
  { level: 3, run: (s) => hiddenSubset(s, 3) },
  { level: 3, run: xWing },
];

/**
 * Returns the difficulty level (1–4). With `maxLevel`, gives up early and returns
 * `maxLevel + 1` once a harder technique would be needed (used by the generator).
 */
export function rate(grid: Grid, maxLevel: Level = 3): Level {
  const s = new State(grid);
  let hardest: Level = 1;
  outer: while (!s.solved()) {
    for (const t of TECHNIQUES) {
      if (t.level > maxLevel) break;
      if (t.run(s)) {
        if (t.level > hardest) hardest = t.level;
        continue outer;
      }
    }
    return (maxLevel + 1) as Level;
  }
  return hardest;
}
