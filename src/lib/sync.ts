import { SaveDoc, emptyDoc, isSaveDoc, normalizeDoc } from "./game";

// Local-first: the phone's storage is always written; when signed in the same
// document is mirrored to the server, newest `updatedAt` wins.

const KEY = "sudokucraft:save";

export function loadLocal(): SaveDoc {
  try {
    const doc = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return isSaveDoc(doc) ? normalizeDoc(doc) : emptyDoc();
  } catch {
    return emptyDoc();
  }
}

export function saveLocal(doc: SaveDoc) {
  try {
    localStorage.setItem(KEY, JSON.stringify(doc));
  } catch {
    // storage full / private mode — the game still works in memory
  }
}

export type User = { name?: string | null; email?: string | null; image?: string | null };

export async function fetchRemote(): Promise<{ user: User | null; doc: SaveDoc | null }> {
  try {
    const res = await fetch("/api/progress", { cache: "no-store" });
    if (!res.ok) return { user: null, doc: null };
    const body = await res.json();
    return { user: body.user, doc: isSaveDoc(body.doc) ? normalizeDoc(body.doc) : null };
  } catch {
    return { user: null, doc: null }; // offline
  }
}

export async function pushRemote(doc: SaveDoc): Promise<boolean> {
  try {
    const res = await fetch("/api/progress", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(doc),
      keepalive: true, // survives the app being closed right after a move
    });
    return res.ok;
  } catch {
    return false;
  }
}
