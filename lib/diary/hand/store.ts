import type { HandSet } from "./types";

// My Diary, Step 1 (demo): the letter set is kept only on this phone (localStorage). Step 4 adds the private account copy.
const KEY = "dilo-hand-v1";

export function loadSet(): HandSet | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && v.v === 1 && Array.isArray(v.glyphs) ? (v as HandSet) : null;
  } catch { return null; }
}

/** Returns false if the phone refused to save (storage full or blocked) — never pretend it worked. */
export function saveSet(set: HandSet): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(set)); return localStorage.getItem(KEY) !== null; }
  catch { return false; }
}

export function clearSet() { try { localStorage.removeItem(KEY); } catch { /* nothing saved */ } }
