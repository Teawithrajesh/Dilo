"use client";

import { newBook, type DiaryBook, type DiaryPage } from "./types";

// The diary on this phone: one IndexedDB database per account (`dilo-diary-<account id>`, `dilo-diary-demo` in the
// phone copy), so a second account on the same phone sees nothing. Keys: "book" and "page:<id>".
// If IndexedDB is blocked (some private modes), pages live in memory for this visit only and the diary says so.
// Limit, by design for Step 1: nothing goes to the account yet (Step 4), so clearing the browser's data deletes the diary.

const STORE = "kv";
const dbs = new Map<string, Promise<IDBDatabase | null>>();
const memory = new Map<string, Map<string, unknown>>();

function open(owner: string): Promise<IDBDatabase | null> {
  let p = dbs.get(owner);
  if (!p) {
    p = new Promise((res) => {
      try {
        const r = indexedDB.open(`dilo-diary-${owner}`, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
        r.onblocked = () => res(null);
      } catch { res(null); }
    });
    dbs.set(owner, p);
  }
  return p;
}
const mem = (owner: string) => { let m = memory.get(owner); if (!m) memory.set(owner, (m = new Map())); return m; };

async function get<T>(owner: string, key: string): Promise<T | undefined> {
  const db = await open(owner);
  if (!db) return mem(owner).get(key) as T | undefined;
  return new Promise((res) => {
    try {
      const q = db.transaction(STORE).objectStore(STORE).get(key);
      q.onsuccess = () => res(q.result as T | undefined);
      q.onerror = () => res(undefined);
    } catch { res(undefined); }
  });
}
/** Resolves true once the write is really stored (false: it failed, e.g. the phone is full). */
async function put(owner: string, key: string, value: unknown): Promise<boolean> {
  const db = await open(owner);
  if (!db) { mem(owner).set(key, value); return true; }
  return new Promise((res) => {
    try {
      const t = db.transaction(STORE, "readwrite");
      t.objectStore(STORE).put(value, key);
      t.oncomplete = () => res(true);
      t.onerror = () => res(false);
      t.onabort = () => res(false);
    } catch { res(false); }
  });
}
async function del(owner: string, key: string): Promise<boolean> {
  const db = await open(owner);
  if (!db) { mem(owner).delete(key); return true; }
  return new Promise((res) => {
    try {
      const t = db.transaction(STORE, "readwrite");
      t.objectStore(STORE).delete(key);
      t.oncomplete = () => res(true);
      t.onerror = () => res(false);
    } catch { res(false); }
  });
}

/** True when pages survive closing the browser on this phone. */
export const persistent = async (owner: string) => !!(await open(owner));

export async function loadDiary(owner: string): Promise<{ book: DiaryBook; pages: DiaryPage[] }> {
  const book = { ...newBook(), ...((await get<DiaryBook>(owner, "book")) ?? {}) };
  const pages: DiaryPage[] = [];
  for (const id of book.order) {
    const p = await get<DiaryPage>(owner, `page:${id}`);
    if (p) pages.push(p);
  }
  book.order = pages.map((p) => p.id);
  return { book, pages };
}
export const saveBook = (owner: string, book: DiaryBook) => put(owner, "book", book);
export const savePage = (owner: string, page: DiaryPage) => put(owner, `page:${page.id}`, page);
export const deletePage = (owner: string, id: string) => del(owner, `page:${id}`);
