import type { Game, SaveDoc, Stats } from "./game";
import type { Difficulty } from "./sudoku/generator";

// Gentle gamification: stars per solve, a daily streak, a badge shelf and the daily puzzle.
// Nothing is ever taken away — a missed day just starts the streak again quietly.

export type Progress = {
  streak: number; // consecutive days with at least one solved puzzle
  bestStreak: number;
  lastSolvedDay: string | null; // YYYY-MM-DD, local time
  flawless: number; // solves with 0 mistakes
  dailySolved: number;
  daily: Record<string, { mistakes: number }>; // recent daily results, pruned
  badges: Record<string, number>; // badge id → earned at (ms)
};

export const emptyProgress = (): Progress => ({
  streak: 0,
  bestStreak: 0,
  lastSolvedDay: null,
  flawless: 0,
  dailySolved: 0,
  daily: {},
  badges: {},
});

/** Local calendar day as YYYY-MM-DD. */
export function dayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

/** Streak as it stands today (it only "counts" if the last solve was today or yesterday). */
export function currentStreak(p: Progress, today = dayKey()): number {
  return p.lastSolvedDay === today || p.lastSolvedDay === previousDay(today) ? p.streak : 0;
}

export const starsFor = (mistakes: number) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);

// --- badges ---------------------------------------------------------------------------------------

type Facts = { stats: Stats; progress: Progress; won: Game };
const totalWon = (s: Stats) => Object.values(s).reduce((n, x) => n + x.won, 0);
const wonAt = (s: Stats, d: Difficulty) => s[d].won > 0;

export type Badge = { id: string; icon: string; earned: (f: Facts) => boolean };

export const BADGES: Badge[] = [
  { id: "first", icon: "🎉", earned: (f) => totalWon(f.stats) >= 1 },
  { id: "flawless", icon: "🌟", earned: (f) => f.progress.flawless >= 1 },
  { id: "medium", icon: "🧩", earned: (f) => wonAt(f.stats, "medium") },
  { id: "hard", icon: "🧠", earned: (f) => wonAt(f.stats, "hard") },
  { id: "expert", icon: "👑", earned: (f) => wonAt(f.stats, "expert") },
  { id: "solved10", icon: "🥉", earned: (f) => totalWon(f.stats) >= 10 },
  { id: "solved50", icon: "🥈", earned: (f) => totalWon(f.stats) >= 50 },
  { id: "solved100", icon: "🥇", earned: (f) => totalWon(f.stats) >= 100 },
  { id: "flawless10", icon: "💎", earned: (f) => f.progress.flawless >= 10 },
  { id: "streak3", icon: "🔥", earned: (f) => f.progress.bestStreak >= 3 },
  { id: "streak7", icon: "📅", earned: (f) => f.progress.bestStreak >= 7 },
  { id: "streak30", icon: "🏆", earned: (f) => f.progress.bestStreak >= 30 },
  { id: "daily1", icon: "☀️", earned: (f) => f.progress.dailySolved >= 1 },
  { id: "daily10", icon: "🌻", earned: (f) => f.progress.dailySolved >= 10 },
  { id: "daily30", icon: "🌈", earned: (f) => f.progress.dailySolved >= 30 },
];

/**
 * Bookkeeping for a just-solved game (stats.won must already include it).
 * Returns the updated progress and the ids of badges earned by this solve.
 */
export function recordWin(doc: SaveDoc, game: Game, now = new Date()): { progress: Progress; newBadges: string[] } {
  const prev = doc.progress ?? emptyProgress();
  const today = dayKey(now);
  const p: Progress = { ...prev, daily: { ...prev.daily }, badges: { ...prev.badges } };

  if (p.lastSolvedDay !== today) {
    p.streak = p.lastSolvedDay === previousDay(today) ? p.streak + 1 : 1;
    p.lastSolvedDay = today;
    p.bestStreak = Math.max(p.bestStreak, p.streak);
  }
  if (game.mistakes === 0) p.flawless += 1;
  if (game.daily && !p.daily[game.daily]) {
    p.dailySolved += 1;
    p.daily[game.daily] = { mistakes: game.mistakes };
    // keep the save small: only the last ~2 months of daily results
    for (const k of Object.keys(p.daily).sort().slice(0, -60)) delete p.daily[k];
  }

  const newBadges: string[] = [];
  for (const b of BADGES) {
    if (!p.badges[b.id] && b.earned({ stats: doc.stats, progress: p, won: game })) {
      p.badges[b.id] = now.getTime();
      newBadges.push(b.id);
    }
  }
  return { progress: p, newBadges };
}

export function isProgress(x: unknown): x is Progress {
  if (!x || typeof x !== "object") return false;
  const p = x as Progress;
  return (
    typeof p.streak === "number" &&
    typeof p.bestStreak === "number" &&
    (p.lastSolvedDay === null || typeof p.lastSolvedDay === "string") &&
    typeof p.flawless === "number" &&
    typeof p.dailySolved === "number" &&
    !!p.daily &&
    typeof p.daily === "object" &&
    !!p.badges &&
    typeof p.badges === "object"
  );
}
