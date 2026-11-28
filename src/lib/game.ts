import { PEERS, bit } from "./sudoku/core";
import { DIFFICULTIES, Difficulty, Puzzle } from "./sudoku/generator";
import { Progress, emptyProgress, isProgress } from "./progress";

export type Game = {
  difficulty: Difficulty;
  puzzle: string; // 81 chars, "0" = empty (the givens)
  solution: string;
  board: string; // current entries incl. givens; wrong entries stay until erased
  notes: number[]; // 81 candidate bitmasks (pencil marks)
  mistakes: number;
  completed: boolean;
  startedAt: number;
  daily?: string; // YYYY-MM-DD when this is the puzzle of the day
};

export type Stats = Record<Difficulty, { played: number; won: number }>;

/** Everything we persist — locally and, when signed in, to the server. */
// `progress` is optional only so saves from before it existed still load (see normalizeDoc).
export type SaveDoc = { game: Game | null; stats: Stats; progress?: Progress; updatedAt: number };

export const emptyStats = (): Stats =>
  Object.fromEntries(DIFFICULTIES.map((d) => [d, { played: 0, won: 0 }])) as Stats;

export const emptyDoc = (): SaveDoc => ({ game: null, stats: emptyStats(), progress: emptyProgress(), updatedAt: 0 });

export const normalizeDoc = (d: SaveDoc): SaveDoc => (d.progress ? d : { ...d, progress: emptyProgress() });

export function newGame(p: Puzzle, daily?: string): Game {
  const puzzle = p.puzzle.join("");
  return {
    difficulty: p.difficulty,
    puzzle,
    solution: p.solution.join(""),
    board: puzzle,
    notes: new Array(81).fill(0),
    mistakes: 0,
    completed: false,
    startedAt: Date.now(),
    ...(daily ? { daily } : {}),
  };
}

export const isGiven = (g: Game, i: number) => g.puzzle[i] !== "0";
export const valueAt = (g: Game, i: number) => +g.board[i];
export const isWrong = (g: Game, i: number) => g.board[i] !== "0" && g.board[i] !== g.solution[i];

const setChar = (s: string, i: number, ch: string) => s.slice(0, i) + ch + s.slice(i + 1);

/** Place a digit (or erase with 0). Returns the same object if nothing changed. */
export function enter(g: Game, i: number, d: number): Game {
  if (g.completed || isGiven(g, i) || valueAt(g, i) === d) return g;
  const board = setChar(g.board, i, String(d));
  const notes = g.notes.slice();
  notes[i] = 0;
  const correct = d !== 0 && String(d) === g.solution[i];
  if (correct) for (const p of PEERS[i]) notes[p] &= ~bit(d); // tidy pencil marks automatically
  return {
    ...g,
    board,
    notes,
    mistakes: g.mistakes + (d !== 0 && !correct ? 1 : 0),
    completed: board === g.solution,
  };
}

export function toggleNote(g: Game, i: number, d: number): Game {
  if (g.completed || valueAt(g, i) !== 0) return g;
  const notes = g.notes.slice();
  notes[i] ^= bit(d);
  return { ...g, notes };
}

/** How many of digit d are correctly placed (to grey out finished digits on the keypad). */
export function placedCount(g: Game, d: number): number {
  let n = 0;
  for (let i = 0; i < 81; i++) if (g.board[i] === String(d) && g.solution[i] === String(d)) n++;
  return n;
}

// --- validation for data coming from the network / storage --------------------------------

const isDigits = (s: unknown) => typeof s === "string" && /^[0-9]{81}$/.test(s);

export function isSaveDoc(x: unknown): x is SaveDoc {
  if (!x || typeof x !== "object") return false;
  const d = x as SaveDoc;
  if (typeof d.updatedAt !== "number" || !d.stats || typeof d.stats !== "object") return false;
  if (d.progress !== undefined && !isProgress(d.progress)) return false;
  for (const k of DIFFICULTIES) {
    const s = d.stats[k];
    if (!s || typeof s.played !== "number" || typeof s.won !== "number") return false;
  }
  if (d.game === null) return true;
  const g = d.game;
  return (
    !!g &&
    DIFFICULTIES.includes(g.difficulty) &&
    isDigits(g.puzzle) &&
    isDigits(g.solution) &&
    isDigits(g.board) &&
    Array.isArray(g.notes) &&
    g.notes.length === 81 &&
    g.notes.every((n) => Number.isInteger(n) && n >= 0 && n <= 0x1ff) &&
    typeof g.mistakes === "number" &&
    typeof g.completed === "boolean" &&
    typeof g.startedAt === "number" &&
    (g.daily === undefined || (typeof g.daily === "string" && /^\d{4}-\d{2}-\d{2}$/.test(g.daily)))
  );
}
