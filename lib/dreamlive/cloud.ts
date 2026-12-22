"use client";

import { authEnabled, db, getSession, rpc, storageFetch, supabaseUrl } from "@/lib/auth";
import { compressPhoto } from "@/lib/image";
import { blankDream, deletePhoto, getPhoto, putPhotoAt, readDreams, readGone, writeDreams, writeGone } from "./store";
import type { Dream } from "./types";
import { disconnectApp } from "./wall";

// DreamLive backup & sync (plan step 7; live site only, opt-in). Uses migration 0017:
//  - each dream is one private row (the same Dream JSON the phone keeps); photos go to the private "dreamlive-media"
//    bucket under <my user id>/<photo key>, never inside the dream;
//  - newer wins: (version, updatedAt) decides; the database refuses an older copy too, so two phones can't undo each other;
//  - a dream deleted here is deleted in the backup (tombstone), and then on the other phones;
//  - photos no dream uses any more are removed from the backup.
// The phone build (preview/) has no Supabase: there backup is not offered.

const ON = "dilo-dreamlive:sync";
const LAST = "dilo-dreamlive:synced";
const BUCKET = "dreamlive-media";
const PHOTO_KEY = /^ph_[a-z0-9]{4,40}$/;
/** Backup copies are at most 250 KB and 20 per person (founder, 19 Dec 2026); the database enforces both (0018). */
export const BACKUP_PHOTO_MAX = 250 * 1024;
export const BACKUP_PHOTO_LIMIT = 20;

export const backupAvailable = () => authEnabled();
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } };
export const backupOn = () => get(ON) === "on";
export const setBackupOn = (on: boolean) => set(ON, on ? "on" : null);
export const lastSync = () => get(LAST);

type Row = { id: string; doc: Partial<Dream>; version: number; changed_at: string; deleted: boolean };
export type SyncResult = { ok: true; sent: number; received: number; removed: number; phoneOnly: number } | { ok: false; error: string };

const keysOf = (d: Dream) => [d.photo, d.personalPhoto, d.achievement?.photo ?? ""].filter((k) => PHOTO_KEY.test(k));
const iso = (t: string) => { const n = Date.parse(t); return Number.isNaN(n) ? "1970-01-01T00:00:00.000Z" : new Date(n).toISOString(); };
/** > 0 when a is newer than b. */
const newer = (a: { v: number; t: string }, b: { v: number; t: string }) => (a.v !== b.v ? a.v - b.v : a.t < b.t ? -1 : a.t > b.t ? 1 : 0);

/** A dream from the backup, with every field the app needs (an older app's copy may miss new fields). */
function fromRow(r: Row): Dream | null {
  if (!r.doc || r.doc.id !== r.id || typeof r.doc.title !== "string") return null;
  return { ...blankDream(), ...r.doc, id: r.id, version: r.version, updatedAt: r.changed_at } as Dream;
}

async function listRemotePhotos(uid: string): Promise<Set<string> | null> {
  const r = await storageFetch(`object/list/${BUCKET}`, { method: "POST", json: { prefix: `${uid}/`, limit: 1000, offset: 0 } });
  if (!r.ok || !Array.isArray(r.value)) return null;
  return new Set((r.value as { name: string }[]).map((x) => x.name).filter((n) => PHOTO_KEY.test(n)));
}

/** "sent", "skip" (stays on this phone only: too big even after shrinking, or the 20-photo backup limit) or "fail". */
async function upload(uid: string, key: string): Promise<"sent" | "skip" | "fail"> {
  const src = await getPhoto(key);
  if (!src) return "sent"; // nothing on this phone to send (the dream simply shows without it)
  let blob: Blob;
  try {
    blob = await (await fetch(src)).blob();
    if (blob.size > BACKUP_PHOTO_MAX) blob = await (await fetch(await compressPhoto(blob, 2160, BACKUP_PHOTO_MAX, 200 * 1024))).blob();
  } catch { return "fail"; }
  if (blob.size > BACKUP_PHOTO_MAX) return "skip";
  const r = await storageFetch(`object/${BUCKET}/${uid}/${key}`, { method: "POST", body: blob, type: blob.type || "image/jpeg" });
  if (r.ok) return "sent";
  const status = r.ok ? 0 : r.status ?? 0;
  return [400, 403, 413].includes(status) ? "skip" : "fail"; // the server said no (size or 20-photo limit), not a network problem
}

async function download(uid: string, keys: string[]) {
  if (!keys.length) return;
  const r = await storageFetch(`object/sign/${BUCKET}`, { method: "POST", json: { expiresIn: 600, paths: keys.map((k) => `${uid}/${k}`) } });
  if (!r.ok || !Array.isArray(r.value)) return;
  for (const x of r.value as { path: string; signedURL: string | null; error: string | null }[]) {
    if (!x.signedURL || x.error) continue;
    try {
      const res = await fetch(`${supabaseUrl()}/storage/v1${x.signedURL}`);
      const blob = await res.blob();
      if (!res.ok || !/^image\/(jpeg|png|webp)$/.test(blob.type) || blob.size > BACKUP_PHOTO_MAX) continue; // only a real photo is kept
      const url = await new Promise<string>((ok, fail) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => fail(f.error); f.readAsDataURL(blob); });
      await putPhotoAt(x.path.split("/")[1], url);
    } catch { /* this photo comes next time */ }
  }
}

let running: Promise<SyncResult> | null = null;

/** Brings this phone and the backup in step. Safe to call often: one sync at a time. */
export function syncNow(): Promise<SyncResult> {
  running ??= run().finally(() => { running = null; });
  return running;
}

async function run(): Promise<SyncResult> {
  const s = await getSession();
  if (!s) return { ok: false, error: "Please sign in again." };
  const uid = s.user.id;
  const rows = await db<Row[]>("dl_dreams?select=id,doc,version,changed_at,deleted");
  if (!rows.ok) return rows;
  const remote = new Map(rows.value.map((r) => [r.id, r]));
  const photos = await listRemotePhotos(uid);
  if (!photos) return { ok: false, error: "Your photos could not be checked. Please try again." };
  let sent = 0, received = 0, removed = 0, phoneOnly = 0;

  // 1. Dreams deleted on this phone → deleted in the backup.
  const gone = readGone();
  for (const [id, v] of Object.entries(gone)) {
    const r = await rpc("dl_delete_dream", { p_id: id, p_version: v });
    if (!r.ok) return r;
    const row = remote.get(id);
    if (row) Object.assign(row, { deleted: true, doc: {}, version: Math.max(row.version, v) });
    delete gone[id];
    writeGone(gone);
  }

  // 2. Compare every dream; the newer copy wins.
  const local = readDreams();
  const next = new Map(local.map((d) => [d.id, d]));
  const push = async (d: Dream): Promise<SyncResult | null> => {
    for (const k of keysOf(d)) {
      if (photos.has(k)) continue;
      if (photos.size >= BACKUP_PHOTO_LIMIT) { phoneOnly++; continue; } // the dream is backed up; this photo stays on this phone
      const u = await upload(uid, k);
      if (u === "fail") return { ok: false, error: "A photo could not be backed up. Please try again." };
      if (u === "skip") phoneOnly++; else photos.add(k);
    }
    const r = await rpc<boolean>("dl_save_dream", { p_id: d.id, p_doc: d, p_version: d.version, p_changed_at: iso(d.updatedAt) });
    if (!r.ok) return r;
    sent++;
    return null;
  };
  for (const d of local) {
    const r = remote.get(d.id);
    const mine = { v: d.version, t: iso(d.updatedAt) };
    if (r?.deleted) {
      if (d.version > r.version) { const e = await push(d); if (e) return e; }
      else { next.delete(d.id); for (const k of keysOf(d)) await deletePhoto(k); received++; }
    } else if (!r || newer(mine, { v: r.version, t: r.changed_at }) > 0) {
      const e = await push(d); if (e) return e;
    }
  }
  const want: string[] = [];
  for (const r of remote.values()) {
    if (r.deleted) continue;
    const d = next.get(r.id);
    if (d && newer({ v: d.version, t: iso(d.updatedAt) }, { v: r.version, t: r.changed_at }) >= 0) continue;
    const fresh = fromRow(r);
    if (!fresh) continue;
    next.set(r.id, fresh);
    received++;
    for (const k of keysOf(fresh)) if (!(await getPhoto(k))) want.push(k);
  }
  await download(uid, want);
  const list = [...next.values()].sort((a, b) => a.sort - b.sort);
  if (!writeDreams(list)) return { ok: false, error: "This phone is out of space. Remove a photo or a dream and try again." };

  // 3. Photos no dream uses any more leave the backup.
  const used = new Set(list.flatMap(keysOf));
  const extra = [...photos].filter((k) => !used.has(k));
  if (extra.length) {
    const r = await storageFetch(`object/${BUCKET}`, { method: "DELETE", json: { prefixes: extra.map((k) => `${uid}/${k}`) } });
    if (r.ok) removed = extra.length;
  }
  set(LAST, new Date().toISOString());
  return { ok: true, sent, received, removed, phoneOnly };
}

/** "Delete my backup": the app's pictures (step 7b), every photo, then every row. The dreams on this phone stay. */
export async function deleteBackup(): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = await getSession();
  if (!s) return { ok: false, error: "Please sign in again." };
  const app = await disconnectApp();
  if (!app.ok) return app;
  const photos = await listRemotePhotos(s.user.id);
  if (!photos) return { ok: false, error: "Your backup could not be reached. Please try again." };
  if (photos.size) {
    const r = await storageFetch(`object/${BUCKET}`, { method: "DELETE", json: { prefixes: [...photos].map((k) => `${s.user.id}/${k}`) } });
    if (!r.ok) return { ok: false, error: "Your photos could not be removed. Please try again." };
  }
  const r = await rpc("dl_delete_backup");
  if (!r.ok) return r;
  setBackupOn(false);
  set(LAST, null);
  writeGone({});
  return { ok: true };
}
