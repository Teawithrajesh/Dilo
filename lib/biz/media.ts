"use client";

import type { Media } from "./types";

// The optimized photos, kept on this device in IndexedDB (localStorage is too small for pictures).
// Key = the photo's content hash, so a photo used twice is kept once. If IndexedDB is blocked (private mode in
// some browsers), photos are kept for this visit only and the editor says so.

const DB = "dilo-biz", STORE = "media";
const memory = new Map<string, Media>();
let dbp: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (!dbp) {
    dbp = new Promise((res) => {
      try {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
      } catch { res(null); }
    });
  }
  return dbp;
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return open().then((db) => new Promise((res) => {
    if (!db) return res(undefined);
    try {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(undefined);
    } catch { res(undefined); }
  }));
}

/** True when photos survive a reload on this device. */
export const persistent = () => open().then((db) => !!db);

export async function putMedia(id: string, m: Media): Promise<void> {
  memory.set(id, m);
  await tx("readwrite", (s) => s.put(m, id));
}

export async function getMedia(id: string): Promise<Media | undefined> {
  const hit = memory.get(id);
  if (hit) return hit;
  const m = (await tx<Media>("readonly", (s) => s.get(id))) as Media | undefined;
  if (m && m.blob) { memory.set(id, m); return m; }
  return undefined;
}

export async function deleteMedia(id: string): Promise<void> {
  memory.delete(id);
  await tx("readwrite", (s) => s.delete(id));
}

export async function allMediaIds(): Promise<string[]> {
  const keys = (await tx<IDBValidKey[]>("readonly", (s) => s.getAllKeys())) ?? [];
  return Array.from(new Set([...keys.map(String), ...memory.keys()]));
}

/** Decoded pictures for drawing, cached by id. */
const pictures = new Map<string, Promise<HTMLImageElement | undefined>>();
export function picture(id: string): Promise<HTMLImageElement | undefined> {
  let p = pictures.get(id);
  if (!p) {
    p = getMedia(id).then(async (m) => {
      if (!m) return undefined;
      const url = URL.createObjectURL(m.blob);
      const img = new Image();
      img.src = url;
      try { await img.decode(); return img; } catch { URL.revokeObjectURL(url); return undefined; }
    });
    pictures.set(id, p);
    p.then((img) => { if (!img) pictures.delete(id); });
  }
  return p;
}
