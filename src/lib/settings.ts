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
