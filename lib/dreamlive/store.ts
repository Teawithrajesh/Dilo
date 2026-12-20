"use client";

// DreamLive store, phone only (decision T23: works without an account). Dream text lives in localStorage,
// photos (up to 400 KB each) in IndexedDB, so a few photos don't fill the browser's ~5 MB localStorage.
// Signed in on the live site, lib/dreamlive/cloud.ts can back the same dreams up to the account (plan step 7, opt-in).

import { useCallback, useEffect, useState } from "react";
import { LIMITS, localZone, type Dream } from "./types";

const KEY = "dilo-dreamlive:v1";
const DB = "dilo-dreamlive";
const STORE = "photos";

export const newId = (p: string) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function readDreams(): Dream[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(v?.dreams) ? (v.dreams as Dream[]).sort((a, b) => a.sort - b.sort) : [];
  } catch {
    return [];
  }
}

export function writeDreams(dreams: Dream[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, dreams }));
    return true;
  } catch {
    return false;
  }
}

export function blankDream(category = "home"): Dream {
  const now = new Date().toISOString();
  return {
    id: newId("dr"), category, customCategory: "", title: "", why: "", targetDate: "", targetTime: "", timezone: localZone(),
    amount: "", affirmation: "", photo: "", personalPhoto: "", milestones: [], actions: [], progress: 0,
    status: "active", onWallpaper: true, achievedOn: "", sort: 0, version: 0, createdAt: now, updatedAt: now,
  };
}

// ── Photos in IndexedDB ──
function db(): Promise<IDBDatabase> {
  return new Promise((ok, fail) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  try {
    return await new Promise<T>((ok, fail) => {
      const req = run(d.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
  } finally {
    d.close();
  }
}
export const putPhoto = async (dataUrl: string) => { const k = newId("ph"); await tx("readwrite", (s) => s.put(dataUrl, k)); return k; };
/** Stores a photo under a known key (a photo coming back from the backup keeps its key). */
export const putPhotoAt = async (key: string, dataUrl: string) => { await tx("readwrite", (s) => s.put(dataUrl, key)); };
export const getPhoto = (key: string) => (key ? tx<string | undefined>("readonly", (s) => s.get(key)).catch(() => undefined) : Promise.resolve(undefined));
export const deletePhoto = (key: string) => (key ? tx("readwrite", (s) => s.delete(key)).then(() => undefined, () => undefined) : Promise.resolve());

/** A photo from IndexedDB as a data: URL (undefined while loading or if missing). */
export function usePhoto(key: string) {
  const [url, setUrl] = useState<string | undefined>();
  useEffect(() => {
    let live = true;
    setUrl(undefined);
    void getPhoto(key).then((u) => { if (live) setUrl(u); });
    return () => { live = false; };
  }, [key]);
  return url;
}

// Dreams deleted on this phone and not yet deleted from the backup: { id: version }.
const GONE = "dilo-dreamlive:deleted";
export function readGone(): Record<string, number> {
  try { const v = JSON.parse(localStorage.getItem(GONE) ?? "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
export function writeGone(g: Record<string, number>) {
  try { if (Object.keys(g).length) localStorage.setItem(GONE, JSON.stringify(g)); else localStorage.removeItem(GONE); } catch { /* full: the next delete tries again */ }
}

/** All dreams plus the actions the dashboard and editor need. Every change is saved at once. */
export function useDreams() {
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setDreams(readDreams()); setReady(true); }, []);

  const commit = useCallback((next: Dream[]) => {
    const ordered = next.map((d, i) => ({ ...d, sort: i }));
    if (!writeDreams(ordered)) { setError("This phone is out of space. Remove a photo or a dream and try again."); return false; }
    setError(""); setDreams(ordered); return true;
  }, []);

  /** Adds or updates a dream. New dreams go to the top. */
  const save = useCallback((d: Dream) => {
    const list = readDreams();
    const exists = list.some((x) => x.id === d.id);
    if (!exists && list.length >= LIMITS.dreams) { setError(`You can keep up to ${LIMITS.dreams} dreams. Archive or delete one first.`); return false; }
    const next = { ...d, version: d.version + 1, updatedAt: new Date().toISOString() };
    return commit(exists ? list.map((x) => (x.id === d.id ? next : x)) : [next, ...list]);
  }, [commit]);

  const update = useCallback((id: string, patch: Partial<Dream>) => {
    const d = readDreams().find((x) => x.id === id);
    return d ? save({ ...d, ...patch }) : false;
  }, [save]);

  const remove = useCallback(async (id: string) => {
    const list = readDreams();
    const d = list.find((x) => x.id === id);
    if (!d) return;
    if (commit(list.filter((x) => x.id !== id))) { writeGone({ ...readGone(), [id]: d.version }); await deletePhoto(d.photo); await deletePhoto(d.personalPhoto); await deletePhoto(d.achievement?.photo ?? ""); }
  }, [commit]);

  /** Moves a dream one place up or down among dreams with the same status group. */
  const move = useCallback((id: string, dir: -1 | 1) => {
    const list = readDreams();
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return;
    const group = (s: Dream["status"]) => (s === "paused" ? "active" : s);
    let j = i + dir;
    while (j >= 0 && j < list.length && group(list[j].status) !== group(list[i].status)) j += dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    commit(list);
  }, [commit]);

  /** Reads the dreams again (after a sync changed them). */
  const reload = useCallback(() => setDreams(readDreams()), []);

  return { dreams, ready, error, save, update, remove, move, reload };
}
