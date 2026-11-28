import type { Lang } from "./i18n";

const LANG_KEY = "sudokucraft:lang";

export function loadLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "hu" || saved === "en") return saved;
  } catch {}
  return navigator.language?.toLowerCase().startsWith("en") ? "en" : "hu";
}

export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
}

// --- light / dark theme -------------------------------------------------------------------------
// The choice is applied as <html data-theme="…">; an inline script in layout.tsx sets it before
// first paint so there is no flash. Without a saved choice the phone's own setting is used.

export type Theme = "light" | "dark";
export const THEME_KEY = "sudokucraft:theme";

export function currentTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", bg));
}
