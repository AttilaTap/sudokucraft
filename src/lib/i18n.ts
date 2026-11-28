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
  },
};
