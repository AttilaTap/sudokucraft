import { Grid, shuffle } from "./core";
import { Level, rate } from "./rater";
import { countSolutions, randomFullGrid } from "./solver";

export type Difficulty = "easy" | "medium" | "hard" | "expert";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "expert"];

const LEVEL: Record<Difficulty, Level> = { easy: 1, medium: 2, hard: 3, expert: 4 };

/**
 * How many numbers each level shows: [fewest, most]. Players expect fewer numbers at higher
 * levels, so a puzzle must fit this range *and* need exactly its level's techniques.
 * Removal stops at the lower bound, so easier levels never get sparser than intended.
 */
export const CLUES: Record<Difficulty, [number, number]> = {
  easy: [38, 42],
  medium: [30, 34],
  hard: [26, 29],
  expert: [22, 26],
};

/** Expert drops the mirror-image pattern: single-cell removal is what gets it down to ~22–24. */
const SYMMETRIC: Record<Difficulty, boolean> = { easy: true, medium: true, hard: true, expert: false };

export type Puzzle = { puzzle: Grid; solution: Grid; difficulty: Difficulty; level: Level };

const clueCount = (g: Grid) => g.reduce((n, v) => n + (v ? 1 : 0), 0);

/**
 * 1. Build a random full grid.
 * 2. Visit cells in random order, removing each one (for symmetric levels together with its
 *    180°-rotated partner), and keep the removal only if the puzzle still has exactly one
 *    solution and is not harder than the target.
 * 3. The caller accepts the result if it rates exactly at the target and its clue count is in
 *    range; otherwise it retries.
 */
function attempt(difficulty: Difficulty, rand: () => number): Puzzle {
  const target = LEVEL[difficulty];
  const [minClues] = CLUES[difficulty];
  const symmetric = SYMMETRIC[difficulty];
  const solution = randomFullGrid(rand);
  const puzzle = solution.slice();
  let clues = 81;

  // symmetric: 0..40 covers each mirrored pair once; otherwise every cell on its own
  const cells = shuffle(Array.from({ length: symmetric ? 41 : 81 }, (_, i) => i), rand);
  for (const i of cells) {
    const j = symmetric ? 80 - i : i;
    const removing = i === j ? 1 : 2;
    if (clues - removing < minClues) continue;

    const a = puzzle[i], b = puzzle[j];
    puzzle[i] = 0;
    puzzle[j] = 0;
    const ok = countSolutions(puzzle, 2) === 1 && (target === 4 || rate(puzzle, target) <= target);
    if (ok) {
      clues -= removing;
    } else {
      puzzle[i] = a;
      puzzle[j] = b;
    }
  }

  return { puzzle, solution, difficulty, level: rate(puzzle, 3) };
}

/** 0 = perfect; used to keep the closest fallback if the time budget runs out. */
function miss(p: Puzzle): number {
  const [lo, hi] = CLUES[p.difficulty];
  const n = clueCount(p.puzzle);
  return Math.abs(p.level - LEVEL[p.difficulty]) * 100 + Math.max(0, lo - n, n - hi);
}

/**
 * Puzzles that need exactly the "hard" toolset are rare (~1 in 150 attempts, each ~1 ms),
 * so retry within a time budget rather than a fixed attempt count.
 */
export function generate(difficulty: Difficulty, budgetMs = 4000, rand: () => number = Math.random): Puzzle {
  const deadline = Date.now() + budgetMs;
  let best: Puzzle | null = null;
  while (!best || Date.now() < deadline) {
    const p = attempt(difficulty, rand);
    if (miss(p) === 0) return p;
    if (!best || miss(p) < miss(best)) best = p;
  }
  return best;
}

// --- daily puzzle ---------------------------------------------------------------------------------

/** Small fast seeded PRNG (mulberry32); the seed comes from a string such as the date. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sunday … Saturday: mostly relaxed, a harder one at the weekend.
const DAILY_BY_WEEKDAY: Difficulty[] = ["easy", "easy", "medium", "easy", "medium", "medium", "hard"];

export function dailyDifficulty(day: string): Difficulty {
  const [y, m, d] = day.split("-").map(Number);
  return DAILY_BY_WEEKDAY[new Date(y, m - 1, d).getDay()];
}

/**
 * The puzzle of the day: identical on every device because the whole search is driven by a
 * PRNG seeded with the date, and it has no time budget (a deadline could cut it short
 * differently on a slow phone).
 */
export function generateDaily(day: string): Puzzle {
  return generate(dailyDifficulty(day), Infinity, seededRandom(`sudokucraft:${day}`));
}
