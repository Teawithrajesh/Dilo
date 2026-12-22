"use client";

import { getSession, storageFetch, supabaseUrl } from "@/lib/auth";
import { drawPack, jpeg, packDreams, type PackManifest } from "./pack";
import { phoneSize } from "./render";
import { readDreams } from "./store";

// DreamLive step 7b (22 Dec 2026): the Android app gets its wallpaper pictures from the person's account.
// Founder's choices: the app is joined with a LINK made here (no password in the app), at most 5 wallpaper dreams,
// the app syncs when opened, on "Sync now" and once a day on Wi-Fi. Migration 0019: private bucket "dreamlive-wall",
// only the owner's own folder:
//   <uid>/link.json                       { v, id, size }: which link folder, and the phone's screen size
//   <uid>/<id>/manifest.json              the pack manifest + "files" (1-year signed links to the pictures) + "self"
//   <uid>/<id>/img/<dream>_<hash>-lock.jpg / -home.jpg   named by their content, so the app fetches only new ones
// The link the app keeps is a signed link to manifest.json. It opens only these pictures: the notes, amount, "why"
// and personal photo never go into them (as in the .zip pack). "Disconnect" removes the folder, so the link stops working.
// Pictures are drawn here, in the browser, the same way as the .zip pack (lib/dreamlive/pack.ts).

const BUCKET = "dreamlive-wall";
export const WALL = { format: "dilo-dreamlive-cloud", maxDreams: 5, maxBytes: 290 * 1024 } as const;
export const APP_PACKAGE = "com.dilowish.dreamlive";
const YEAR = 365 * 24 * 3600;
const APP = "dilo-dreamlive:app"; // "on" = this browser knows the app is connected (a hint; link.json is the truth)
const DONE = "dilo-dreamlive:app-done"; // what was last sent to the app from this browser, to skip redrawing
const LINK_ID = /^[a-z0-9]{20,40}$/;

type LinkFile = { v: 1; id: string; size: { w: number; h: number } };
export type CloudManifest = Omit<PackManifest, "format"> & { format: typeof WALL.format; files: Record<string, string>; self: string | null };
/** link: the signed link for the app (only when new pictures were sent); left: wallpaper dreams beyond the 5. */
export type WallResult = { ok: true; link: string | null; dreams: number; left: number; changed: boolean } | { ok: false; error: string };
type Item = { name: string; id: string | null };

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ } };
const fail = (error: string) => ({ ok: false as const, error });
export const appConnected = () => get(APP) === "on";

const full = (signed: string) => `${supabaseUrl()}/storage/v1${signed}`;
const randomId = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join(""); };
async function hash(data: Uint8Array) {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource));
  return Array.from(h.slice(0, 5), (b) => b.toString(16).padStart(2, "0")).join("");
}
/** The JPEG at the best quality that fits the bucket's 300 KB limit. */
async function small(c: HTMLCanvasElement) {
  for (const q of [0.86, 0.78, 0.7, 0.6, 0.5]) { const b = await jpeg(c, q); if (b.length <= WALL.maxBytes) return b; }
  throw new Error("picture too big");
}

const put = (path: string, data: Uint8Array | string, type: string, cache?: string) =>
  storageFetch(`object/${BUCKET}/${path}`, { method: "POST", body: new Blob([data as BlobPart], { type }), type, upsert: true, cache });
async function list(prefix: string): Promise<Item[] | null> {
  const r = await storageFetch(`object/list/${BUCKET}`, { method: "POST", json: { prefix, limit: 100, offset: 0 } });
  return r.ok && Array.isArray(r.value) ? (r.value as Item[]) : null;
}
const remove = (paths: string[]) => (paths.length ? storageFetch(`object/${BUCKET}`, { method: "DELETE", json: { prefixes: paths } }) : Promise.resolve({ ok: true as const, value: null }));
async function signOne(path: string): Promise<string | null> {
  const r = await storageFetch(`object/sign/${BUCKET}/${path}`, { method: "POST", json: { expiresIn: YEAR } });
  const s = r.ok ? (r.value as { signedURL?: string } | null)?.signedURL : null;
  return s ? full(s) : null;
}

async function readLink(uid: string): Promise<{ ok: true; link: LinkFile | null } | { ok: false; error: string }> {
  const r = await storageFetch(`object/authenticated/${BUCKET}/${uid}/link.json`);
  if (!r.ok) return [400, 404].includes(r.status ?? 0) ? { ok: true, link: null } : fail("The app link could not be checked. Please try again.");
  const v = r.value as Partial<LinkFile> | null;
  const w = Number(v?.size?.w), h = Number(v?.size?.h);
  if (!v || typeof v.id !== "string" || !LINK_ID.test(v.id) || !(w >= 320 && w <= 4096 && h >= 320 && h <= 8192)) return { ok: true, link: null };
  return { ok: true, link: { v: 1, id: v.id, size: { w, h } } };
}

/** Draws the wallpaper dreams and sends what changed: new pictures, then the manifest, then old pictures leave. */
async function publish(uid: string, link: LinkFile, force: boolean): Promise<WallResult> {
  const all = packDreams(readDreams());
  const chosen = all.slice(0, WALL.maxDreams);
  const left = all.length - chosen.length;
  const key = JSON.stringify([WALL.format, link.id, link.size, chosen.map((d) => [d.id, d.version, d.updatedAt])]);
  if (!force && get(DONE) === key) return { ok: true, link: null, dreams: chosen.length, left, changed: false };

  let drawn: Awaited<ReturnType<typeof drawPack>>;
  try { drawn = await drawPack(chosen, link.size, new Date(), small); } catch { return fail("The app pictures couldn't be drawn on this browser."); }
  const folder = `${uid}/${link.id}/`;
  const pics = new Map<string, Uint8Array>(); // "img/<name>" → JPEG
  const rename = new Map<string, string>();
  for (const f of drawn.files) {
    const m = f.name.match(/^img\/(.+)-(lock|home)\.jpg$/);
    if (!m) continue;
    const name = `img/${m[1].slice(0, 40)}_${await hash(f.data)}-${m[2]}.jpg`;
    rename.set(f.name, name);
    pics.set(name, f.data);
  }
  const dreams = drawn.manifest.dreams.map((d) => ({ ...d, lock: { ...d.lock, image: rename.get(d.lock.image) ?? "" }, home: { ...d.home, image: rename.get(d.home.image) ?? "" } }));

  const there = await list(`${folder}img/`);
  if (!there) return fail("The app pictures could not be checked. Please try again.");
  const have = new Set(there.filter((x) => x.id !== null).map((x) => `img/${x.name}`));
  const old = [...have].filter((n) => !pics.has(n)).map((n) => folder + n);
  const missing = [...pics.keys()].filter((n) => !have.has(n));
  // At most 24 files (0019). Normally the old pictures stay until the new manifest is saved; if a failed try left
  // too many behind, they go first (the app then keeps its last pictures and gets the new ones next time).
  if (have.size + missing.length > WALL.maxDreams * 4 && !(await remove(old)).ok) return fail("Old app pictures could not be removed. Please try again.");
  for (const n of missing) if (!(await put(folder + n, pics.get(n)!, "image/jpeg")).ok) return fail("An app picture could not be saved. Please try again.");

  const files: Record<string, string> = {};
  if (pics.size) {
    const s = await storageFetch(`object/sign/${BUCKET}`, { method: "POST", json: { expiresIn: YEAR, paths: [...pics.keys()].map((n) => folder + n) } });
    if (!s.ok || !Array.isArray(s.value)) return fail("The app pictures could not be shared with the app. Please try again.");
    for (const x of s.value as { path: string; signedURL: string | null; error: string | null }[]) if (x.signedURL && !x.error && x.path.startsWith(folder)) files[x.path.slice(folder.length)] = full(x.signedURL);
    if (Object.keys(files).length !== pics.size) return fail("The app pictures could not be shared with the app. Please try again.");
  }

  // The manifest is replaced in place (same name), so the app's link keeps working; "self" is a fresh link to it,
  // so the app's link renews itself each time. The first time there is nothing to sign yet: save, sign, save again.
  const path = `${folder}manifest.json`;
  const body = (self: string | null): CloudManifest => ({ format: WALL.format, v: 1, createdAt: drawn.manifest.createdAt, size: link.size, dreams, files, self });
  const save = async (self: string | null) => (await put(path, JSON.stringify(body(self)), "application/json", "max-age=0")).ok;
  let self = await signOne(path);
  if (!(await save(self))) return fail("The app pictures could not be saved. Please try again.");
  if (!self) {
    self = await signOne(path);
    if (!self || !(await save(self))) return fail("The app link could not be made. Please try again.");
  }
  await remove(old); // if this fails, the next update removes them
  set(DONE, key);
  return { ok: true, link: self, dreams: chosen.length, left, changed: true };
}

/** "📱 Connect the app": made on the phone where the app is (its screen size is used for the pictures). */
export async function connectApp(): Promise<WallResult> {
  const s = await getSession();
  if (!s) return fail("Please sign in again.");
  const uid = s.user.id;
  const r = await readLink(uid);
  if (!r.ok) return r;
  const size = phoneSize();
  let link = r.link;
  if (!link || link.size.w !== size.w || link.size.h !== size.h) {
    link = { v: 1, id: link?.id ?? randomId(), size };
    if (!(await put(`${uid}/link.json`, JSON.stringify(link), "application/json", "max-age=0")).ok) return fail("The app could not be connected. Please try again.");
  }
  set(APP, "on");
  return publish(uid, link, true);
}

/** After a sync: if an app is connected (from any of the person's phones), it gets the new pictures. null = no app. */
export async function updateWall(): Promise<WallResult | null> {
  const s = await getSession();
  if (!s) return fail("Please sign in again.");
  const r = await readLink(s.user.id);
  if (!r.ok) return r;
  if (!r.link) { set(APP, null); return null; }
  set(APP, "on");
  return publish(s.user.id, r.link, false);
}

/** "Disconnect the app" (and "Delete my backup"): every file goes, so every link the app had stops working. */
export async function disconnectApp(): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = await getSession();
  if (!s) return fail("Please sign in again.");
  const uid = s.user.id;
  const top = await list(`${uid}/`);
  if (!top) return fail("The app link could not be reached. Please try again.");
  const paths: string[] = [];
  for (const x of top) {
    if (x.name === "link.json") paths.push(`${uid}/link.json`);
    if (!LINK_ID.test(x.name)) continue;
    const inner = await list(`${uid}/${x.name}/`), img = await list(`${uid}/${x.name}/img/`);
    if (!inner || !img) return fail("The app link could not be reached. Please try again.");
    for (const y of inner) if (y.name === "manifest.json") paths.push(`${uid}/${x.name}/manifest.json`);
    for (const y of img) if (y.id !== null) paths.push(`${uid}/${x.name}/img/${y.name}`);
  }
  if (!(await remove(paths)).ok) return fail("The app pictures could not be removed. Please try again.");
  set(APP, null);
  set(DONE, null);
  return { ok: true };
}

/** Opens the DreamLive app (Android Chrome); without the app, Chrome comes back to the DreamLive page. */
export const appIntent = (link: string) =>
  `intent://connect?m=${encodeURIComponent(link)}#Intent;scheme=dilodreamlive;package=${APP_PACKAGE};S.browser_fallback_url=${encodeURIComponent(`${location.origin}/dreamlive/`)};end`;
/** The same link as text, for "Paste link" in the app. */
export const appLink = (link: string) => `dilodreamlive://connect?m=${encodeURIComponent(link)}`;
