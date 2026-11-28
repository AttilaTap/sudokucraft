import { Grid, shuffle } from "./core";
import { Level, rate } from "./rater";
import { countSolutions, randomFullGrid } from "./solver";

export type Difficulty = "easy" | "medium" | "hard" | "expert";
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "expert"];

const LEVEL: Record<Difficulty, Level> = { easy: 1, medium: 2, hard: 3, expert: 4 };

/** Easy puzzles stop early so they stay relaxed instead of becoming minimal. */
const MIN_CLUES: Record<Difficulty, number> = { easy: 38, medium: 28, hard: 22, expert: 17 };

export type Puzzle = { puzzle: Grid; solution: Grid; difficulty: Difficulty; level: Level };

/**
 * 1. Build a random full grid.
 * 2. Visit cells in random order, removing each one together with its 180°-rotated
 *    partner (classic symmetric look), and keep the removal only if the puzzle still
 *    has exactly one solution and is not harder than the target.
 * 3. Accept the result if it rates exactly at the target level; otherwise retry.
 */
function attempt(difficulty: Difficulty): Puzzle {
  const target = LEVEL[difficulty];
  const solution = randomFullGrid();
  const puzzle = solution.slice();
  let clues = 81;

  const cells = shuffle(Array.from({ length: 41 }, (_, i) => i)); // 0..40 covers each symmetric pair once
  for (const i of cells) {
    const j = 80 - i;
    const removing = i === j ? 1 : 2;
    if (clues - removing < MIN_CLUES[difficulty]) continue;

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

/**
 * Puzzles that need exactly the "hard" toolset are rare (~1 in 150 attempts, each ~1 ms),
 * so retry within a time budget rather than a fixed attempt count.
 */
export function generate(difficulty: Difficulty, budgetMs = 4000): Puzzle {
  const target = LEVEL[difficulty];
  const deadline = Date.now() + budgetMs;
  let best: Puzzle | null = null;
  while (!best || Date.now() < deadline) {
    const p = attempt(difficulty);
    if (p.level === target) return p;
    // keep the closest-to-target fallback (only matters if we run out of attempts)
    if (!best || Math.abs(p.level - target) < Math.abs(best.level - target)) best = p;
  }
  return best!;
}
