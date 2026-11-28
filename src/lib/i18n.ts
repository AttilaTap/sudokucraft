import type { Difficulty } from "./sudoku/generator";

export type Lang = "hu" | "en";

type Dict = {
  newGame: string;
  chooseDifficulty: string;
  difficulty: Record<Difficulty, string>;
  difficultyHint: Record<Difficulty, string>;
  notes: string;
  erase: string;
  mistakes: string;
  generating: string;
  cancel: string;
  signIn: string;
  signOut: string;
  syncedAs: string;
  localOnly: string;
  stats: string;
  played: string;
  won: string;
  close: string;
  congrats: string;
  solvedWith: (mistakes: number) => string;
  playAgain: string;
  language: string;
  privacy: string;
  darkMode: string;
  lightMode: string;
  on: string;
  off: string;
  daily: string;
  dailyHint: string;
  dailySolved: (stars: string) => string;
  streak: (n: number) => string;
  bestStreak: string;
  totalSolved: string;
  flawlessCount: string;
  badgesTitle: string;
  newBadge: string;
  share: string;
  copied: string;
  shareText: (day: string, stars: string, mistakes: number) => string;
  badges: Record<string, [name: string, hint: string]>;
};

export const dict: Record<Lang, Dict> = {
  hu: {
    newGame: "Új játék",
    chooseDifficulty: "Válassz nehézséget",
    difficulty: { easy: "Könnyű", medium: "Közepes", hard: "Nehéz", expert: "Mester" },
    difficultyHint: {
      easy: "Kényelmes, sok megadott számmal",
      medium: "Néha párokat is figyelni kell",
      hard: "Hármasok és X-szárny kellenek",
      expert: "Igazi fejtörő",
    },
    notes: "Jegyzet",
    erase: "Törlés",
    mistakes: "Hibák",
    generating: "Rejtvény készül…",
    cancel: "Mégse",
    signIn: "Belépés Google-lel",
    signOut: "Kijelentkezés",
    syncedAs: "Mentés ide:",
    localOnly: "Jelentkezz be, hogy a játékod minden eszközön meglegyen.",
    stats: "Statisztika",
    played: "Elkezdett",
    won: "Megoldott",
    close: "Bezárás",
    congrats: "Gratulálok!",
    solvedWith: (m) => (m === 0 ? "Hibátlan megoldás! 🌟" : `Megoldva ${m} hibával.`),
    playAgain: "Még egyet!",
    language: "Nyelv",
    privacy: "Adatvédelem",
    darkMode: "Sötét mód",
    lightMode: "Világos mód",
    on: "BE",
    off: "KI",
    daily: "Napi rejtvény",
    dailyHint: "Ma mindenki ugyanezt kapja",
    dailySolved: (st) => `Mára kész ${st}`,
    streak: (n) => `${n} napja egymás után`,
    bestStreak: "Leghosszabb sorozat",
    totalSolved: "Összes megoldott",
    flawlessCount: "Hibátlan",
    badgesTitle: "Kitüntetések",
    newBadge: "Új kitüntetés!",
    share: "Megosztás",
    copied: "Vágólapra másolva!",
    shareText: (day, st, m) => `☀️ Napi sudoku ${day}
${st}  ${m === 0 ? "hibátlan" : `${m} hiba`}
https://sudokucraft.vercel.app`,
    badges: {
      first: ["Első megoldás", "Oldj meg egy rejtvényt"],
      flawless: ["Hibátlan", "Oldj meg egyet hiba nélkül"],
      medium: ["Közepes", "Oldj meg egy közepeset"],
      hard: ["Nehéz", "Oldj meg egy nehezet"],
      expert: ["Mester", "Oldj meg egy mester szintűt"],
      solved10: ["10 megoldás", "Oldj meg 10 rejtvényt"],
      solved50: ["50 megoldás", "Oldj meg 50 rejtvényt"],
      solved100: ["100 megoldás", "Oldj meg 100 rejtvényt"],
      flawless10: ["Gyémánt", "10 hibátlan megoldás"],
      streak3: ["3 napos sorozat", "Játssz 3 napig egymás után"],
      streak7: ["Egy teljes hét", "Játssz 7 napig egymás után"],
      streak30: ["Egy teljes hónap", "Játssz 30 napig egymás után"],
      daily1: ["Napi rejtvény", "Oldd meg a napi rejtvényt"],
      daily10: ["10 napi", "10 napi rejtvény megoldva"],
      daily30: ["30 napi", "30 napi rejtvény megoldva"],
    },
  },
  en: {
    newGame: "New game",
    chooseDifficulty: "Choose difficulty",
    difficulty: { easy: "Easy", medium: "Medium", hard: "Hard", expert: "Expert" },
    difficultyHint: {
      easy: "Relaxed, lots of given numbers",
      medium: "Sometimes you need to spot pairs",
      hard: "Needs triples and X-Wings",
      expert: "A real brain teaser",
    },
    notes: "Notes",
    erase: "Erase",
    mistakes: "Mistakes",
    generating: "Creating puzzle…",
    cancel: "Cancel",
    signIn: "Sign in with Google",
    signOut: "Sign out",
    syncedAs: "Saving to:",
    localOnly: "Sign in to keep your game on all your devices.",
    stats: "Statistics",
    played: "Started",
    won: "Solved",
    close: "Close",
    congrats: "Well done!",
    solvedWith: (m) => (m === 0 ? "Solved without a single mistake! 🌟" : `Solved with ${m} mistake${m === 1 ? "" : "s"}.`),
    playAgain: "Another one!",
    language: "Language",
    privacy: "Privacy",
    darkMode: "Dark mode",
    lightMode: "Light mode",
    on: "ON",
    off: "OFF",
    daily: "Daily puzzle",
    dailyHint: "Everyone gets the same one today",
    dailySolved: (st) => `Done for today ${st}`,
    streak: (n) => `${n} day${n === 1 ? "" : "s"} in a row`,
    bestStreak: "Longest streak",
    totalSolved: "Total solved",
    flawlessCount: "Flawless",
    badgesTitle: "Badges",
    newBadge: "New badge!",
    share: "Share",
    copied: "Copied to clipboard!",
    shareText: (day, st, m) => `☀️ Daily sudoku ${day}
${st}  ${m === 0 ? "flawless" : `${m} mistake${m === 1 ? "" : "s"}`}
https://sudokucraft.vercel.app`,
    badges: {
      first: ["First solve", "Solve a puzzle"],
      flawless: ["Flawless", "Solve one without mistakes"],
      medium: ["Medium", "Solve a medium puzzle"],
      hard: ["Hard", "Solve a hard puzzle"],
      expert: ["Expert", "Solve an expert puzzle"],
      solved10: ["10 solved", "Solve 10 puzzles"],
      solved50: ["50 solved", "Solve 50 puzzles"],
      solved100: ["100 solved", "Solve 100 puzzles"],
      flawless10: ["Diamond", "10 flawless solves"],
      streak3: ["3-day streak", "Play 3 days in a row"],
      streak7: ["A whole week", "Play 7 days in a row"],
      streak30: ["A whole month", "Play 30 days in a row"],
      daily1: ["Daily puzzle", "Solve a daily puzzle"],
      daily10: ["10 dailies", "Solve 10 daily puzzles"],
      daily30: ["30 dailies", "Solve 30 daily puzzles"],
    },
  },
};
