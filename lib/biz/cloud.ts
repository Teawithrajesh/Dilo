"use client";

import { authEnabled, db, getSession, rpc, storageFetch, supabaseUrl } from "@/lib/auth";
import { cloudProblem, LIMITS, newBizId } from "./format";
import { getMedia, picture, putMedia } from "./media";
import { loadFonts, type Img } from "./paint";
import { renderBiz } from "./render";
import { clean, deleteDraft, readBook, readList, saveThumb, updateBook, writeList } from "./store";
import { photoRefs, SIZE, type BizInvite } from "./types";

// Business invitations in the DILO account (Step 3; live site only, migration 0020). The phone keeps its own copy and
// is always written first, so the editor works without internet; this file brings the phone and the account in step:
//  - each invitation is one private row (the same JSON the phone keeps); photos go to the private "biz-media" bucket as
//    <my user id>/<photo hash>, at most 20 per person and 200 KB each; a photo used twice is kept once;
//  - newer wins, and nothing is lost: if an invitation was changed on two phones, the account's version keeps its place
//    and this phone's version becomes a separate copy ("· this phone's copy");
//  - deleted here → deleted in the account (its content wiped at once) → deleted on the other phones;
//  - the invitation open in the editor is never replaced under the person's fingers (see holdForEditing);
//  - photos no invitation uses any more leave the account.
// The phone build (preview/) has no Supabase: nothing here runs there.

const BUCKET = "biz-media";
const PHOTO = /^[a-f0-9]{8,64}$/;
/** The founder's limits (22 Dec 2026); the database enforces both. */
export const ACCOUNT_PHOTO_LIMIT = 20;
export const ACCOUNT_PHOTO_MAX = 200 * 1024;
/** Bytes of one invitation; the database allows 450 KB (its own text form is a little longer than ours). */
const DOC_MAX = 430_000;
/** A photo uploaded in the last 15 minutes may belong to another phone's invitation that is still being saved. */
const FRESH_MS = 15 * 60 * 1000;
const OFFLINE = /^No internet\?/;
const TOO_BIG = "This invitation is too big for your account. Remove some guests or shorten their messages.";
const BOTH_CHANGED = "This invitation was also changed on another phone. When you go back, DILO keeps both versions.";
const DELETED_THERE = "This invitation was deleted on another phone. It stays on this phone while it is open here.";

export const cloudAvailable = () => authEnabled();

export type CloudState = {
  phase: "idle" | "running" | "done" | "offline" | "error";
  /** Still running after 8 seconds (slow internet). */
  slow: boolean;
  error: string;
  /** When the last sync finished. */
  at: string;
  /** Invitations kept on this phone only, with the reason (the account refused it, or it changed on two phones). */
  held: Record<string, string>;
  /** Photos on this phone that are not in the account (the 20-photo limit). */
  phoneOnly: number;
  /** Goes up whenever this phone's list changed because of the account. */
  changed: number;
};

let state: CloudState = { phase: "idle", slow: false, error: "", at: "", held: {}, phoneOnly: 0, changed: 0 };
const subs = new Set<() => void>();
const emit = (p: Partial<CloudState>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const cloudState = () => state;
export const onCloud = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** True when the account has exactly this phone's latest copy of the invitation. */
export const inAccount = (owner: string, id: string, rev: number) => readBook(owner).synced[id] === rev;

let open: string | null = null;
/** The editor's invitation: while it is open, a sync only saves it; it never replaces or deletes it here. */
export const holdForEditing = (id: string | null) => { open = id; };

let running: Promise<void> | null = null, again = false, timer = 0, owner0 = "", listening = false;

/** Brings this phone and the account in step. One sync at a time; a request during a sync runs once more after it. */
export function syncNow(owner: string): Promise<void> {
  if (!authEnabled() || !owner || owner === "demo") return Promise.resolve();
  owner0 = owner;
  if (running) { again = true; return running; }
  running = (async () => { do { again = false; await run(owner); } while (again); })().finally(() => { running = null; });
  return running;
}

/** A sync shortly after the last change (typing does not send a request per key). */
export function syncSoon(owner: string, ms = 1500) {
  if (!authEnabled() || !owner || owner === "demo") return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void syncNow(owner), ms);
}

/** Syncs now, again when the internet comes back, and when the person comes back to this tab. */
export function startCloud(owner: string) {
  if (!authEnabled() || !owner || owner === "demo") return;
  owner0 = owner;
  if (!listening) {
    listening = true;
    window.addEventListener("online", () => void syncNow(owner0));
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void syncNow(owner0); });
  }
  void syncNow(owner);
}

async function run(owner: string) {
  const s = await getSession();
  if (!s || s.user.id !== owner) { emit({ phase: "error", error: "Please sign in again." }); return; }
  emit({ phase: "running", error: "" });
  const slow = window.setTimeout(() => emit({ slow: true }), 8000);
  const out = { changed: false };
  try {
    const r = await pass(owner, s.user.id, out);
    emit(r.ok ? { phase: "done", at: new Date().toISOString(), held: r.held, phoneOnly: r.phoneOnly } : { phase: OFFLINE.test(r.error) ? "offline" : "error", error: r.error });
  } catch {
    emit({ phase: "error", error: "Your account could not be reached. Please try again." });
  } finally {
    window.clearTimeout(slow);
    emit({ slow: false, ...(out.changed ? { changed: state.changed + 1 } : {}) });
  }
}

type Row = { id: string; doc: unknown; rev: number; changed_at: string; deleted: boolean };
type Pass = { ok: true; held: Record<string, string>; phoneOnly: number } | { ok: false; error: string };

const iso = (t: string) => { const n = Date.parse(t); return Number.isNaN(n) ? "1970-01-01T00:00:00.000Z" : new Date(n).toISOString(); };
const stamp = (rev: number, at: string) => `${rev}|${at}`;
const bytes = (inv: BizInvite) => new TextEncoder().encode(JSON.stringify(inv)).length;
const refsOf = (doc: unknown) => { const d = clean(doc); return d ? photoRefs(d).map((p) => p.ref.id) : []; };

async function pass(owner: string, uid: string, out: { changed: boolean }): Promise<Pass> {
  const rows = await db<Row[]>("biz_invitations?select=id,doc,rev,changed_at,deleted");
  if (!rows.ok) return rows;
  if (!Array.isArray(rows.value)) return { ok: false, error: "Your account could not be read. Please try again." };
  const remote = new Map(rows.value.filter((r) => r && typeof r.id === "string" && typeof r.rev === "number").map((r) => [r.id, r]));
  const listed = await listPhotos(uid);
  if (!listed.ok) return listed;
  const photos = listed.value;
  const held: Record<string, string> = {};
  const fresh: BizInvite[] = []; // new or changed on this phone because of the account: they need a new thumbnail
  let stop = ""; // set when the internet or the sign-in is gone: the rest waits for the next sync
  const halt = (e: string) => OFFLINE.test(e) || e === "Please sign in again.";

  // 1. Deleted on this phone → deleted in the account.
  for (const [id, rev] of Object.entries(readBook(owner).gone)) {
    const r = await rpc("biz_delete_invitation", { p_id: id, p_rev: rev });
    if (!r.ok && halt(r.error)) return r;
    updateBook(owner, (b) => { delete b.gone[id]; delete b.synced[id]; delete b.sent[id]; });
    const row = remote.get(id);
    if (row) Object.assign(row, { deleted: true, doc: {}, rev: Math.max(row.rev, rev) });
  }

  /** Saves one invitation (photos first). Never throws; sets `stop` when the internet is gone. */
  const push = async (inv: BizInvite) => {
    const why = cloudProblem(inv) ?? (bytes(inv) > DOC_MAX ? TOO_BIG : "");
    if (why) { held[inv.id] = why; return; }
    for (const { ref } of photoRefs(inv)) {
      if (!PHOTO.test(ref.id) || photos.has(ref.id) || photos.size >= ACCOUNT_PHOTO_LIMIT) continue;
      const u = await upload(uid, ref.id);
      if (u === "offline") { stop = "No internet? Please check your connection and try again."; return; }
      if (u === "sent") photos.set(ref.id, Date.now());
    }
    const at = iso(inv.updatedAt);
    updateBook(owner, (b) => { b.sent[inv.id] = stamp(inv.rev, at); });
    const r = await rpc<boolean>("biz_save_invitation", { p_id: inv.id, p_doc: inv, p_rev: inv.rev, p_changed_at: at });
    if (!r.ok) {
      if (halt(r.error)) { stop = r.error; return; }
      held[inv.id] = r.error; // refused by the account (a limit or a rule): stays on this phone, with the reason
      updateBook(owner, (b) => { delete b.sent[inv.id]; });
      return;
    }
    // false = the account already has a newer copy (another phone, just now): the next sync sorts it out.
    updateBook(owner, (b) => { if (r.value === true) b.synced[inv.id] = inv.rev; delete b.sent[inv.id]; });
  };

  /** Puts the account's copy on this phone, in one step, only if this phone didn't change it meanwhile. */
  const take = (r: Row, before: number | undefined) => {
    const inv = clean(r.doc);
    if (!inv || inv.id !== r.id) return;
    inv.rev = r.rev;
    const list = readList(owner);
    const i = list.findIndex((d) => d.id === r.id);
    if (i >= 0 ? list[i].rev !== before : before !== undefined) return;
    if (i >= 0) list[i] = inv; else list.unshift(inv);
    const w = writeList(owner, list);
    if (!w.ok) { stop ||= w.error; return; }
    updateBook(owner, (b) => { b.synced[r.id] = r.rev; delete b.sent[r.id]; });
    out.changed = true;
    fresh.push(inv);
  };

  /** This phone's version becomes a separate invitation (new id), so neither phone's changes are lost. */
  const keepCopy = (inv: BizInvite, what: string, title: boolean): BizInvite | null => {
    const at = new Date().toISOString();
    const copy: BizInvite = { ...inv, id: newBizId(), rev: 1, updatedAt: at, favorite: false, history: [{ at, what }, ...inv.history].slice(0, 30),
      event: title ? { ...inv.event, title: `${inv.event.title || "Untitled invitation"} · this phone's copy`.slice(0, LIMITS.title) } : inv.event };
    const list = readList(owner);
    const i = list.findIndex((d) => d.id === inv.id);
    if (i < 0 || list[i].rev !== inv.rev) return null; // changed meanwhile: the next sync decides
    list[i] = copy;
    const w = writeList(owner, list);
    if (!w.ok) { stop ||= w.error; return null; }
    updateBook(owner, (b) => { delete b.synced[inv.id]; delete b.sent[inv.id]; });
    out.changed = true;
    fresh.push(copy);
    return copy;
  };

  // 2. Every invitation on this phone.
  const book = readBook(owner);
  for (const inv of readList(owner)) {
    if (stop) break;
    const r = remote.get(inv.id);
    let s = book.synced[inv.id];
    if (r && !r.deleted && book.sent[inv.id] === stamp(r.rev, r.changed_at)) {
      s = r.rev; // our own save, whose reply was lost
      updateBook(owner, (b) => { b.synced[inv.id] = r.rev; delete b.sent[inv.id]; });
    }
    if (r && !r.deleted && r.rev === inv.rev && r.changed_at === iso(inv.updatedAt)) {
      if (s !== inv.rev) updateBook(owner, (b) => { b.synced[inv.id] = inv.rev; });
      continue;
    }
    const mine = inv.rev !== s;
    if (!r) { await push(inv); continue; }
    if (r.deleted) {
      if (inv.id === open) { held[inv.id] = DELETED_THERE; continue; }
      if (!mine) { await deleteDraft(owner, inv.id, true); out.changed = true; continue; }
      const c = keepCopy(inv, "Kept on this phone (it was deleted on another phone)", false);
      if (c) await push(c);
      continue;
    }
    const theirs = r.rev !== s;
    if (!theirs) { if (mine) await push(inv); continue; }
    if (inv.id === open) { held[inv.id] = BOTH_CHANGED; continue; }
    if (!mine) { take(r, inv.rev); continue; }
    // Changed on both phones: the account's version keeps its place, this phone's version becomes a copy.
    const c = keepCopy(inv, "Changed on two phones: this is this phone's version", true);
    if (c) { take(r, undefined); await push(c); }
  }
  if (stop) return { ok: false, error: stop };

  // 3. Invitations made or changed on another phone that this phone doesn't have yet.
  const here = new Set(readList(owner).map((d) => d.id));
  const goneHere = readBook(owner).gone;
  for (const r of remote.values()) if (!r.deleted && !here.has(r.id) && !(r.id in goneHere)) take(r, undefined);
  if (stop) return { ok: false, error: stop };

  // 4. Photos the account has and this phone doesn't (a new phone, or a photo added on another phone).
  const local = readList(owner);
  const want = new Set<string>();
  for (const d of local) for (const { ref } of photoRefs(d)) if (photos.has(ref.id) && !(await getMedia(ref.id))) want.add(ref.id);
  const got = await download(uid, [...want]);
  for (const d of local) if (fresh.some((f) => f.id === d.id) || photoRefs(d).some((p) => got.has(p.ref.id))) await makeThumb(d);

  // 5. Photos no invitation uses any more leave the account (not ones uploaded in the last 15 minutes).
  const used = new Set(local.flatMap((d) => photoRefs(d).map((p) => p.ref.id)));
  for (const r of remote.values()) if (!r.deleted) for (const k of refsOf(r.doc)) used.add(k);
  const extra = [...photos].filter(([k, t]) => !used.has(k) && t < Date.now() - FRESH_MS).map(([k]) => k);
  if (extra.length) {
    const r = await storageFetch(`object/${BUCKET}`, { method: "DELETE", json: { prefixes: extra.map((k) => `${uid}/${k}`) } });
    if (r.ok) extra.forEach((k) => photos.delete(k));
  }

  let phoneOnly = 0;
  for (const k of new Set(local.flatMap((d) => photoRefs(d).map((p) => p.ref.id)))) if (!photos.has(k) && (await getMedia(k))) phoneOnly++;
  return { ok: true, held, phoneOnly };
}

async function listPhotos(uid: string): Promise<{ ok: true; value: Map<string, number> } | { ok: false; error: string }> {
  const r = await storageFetch(`object/list/${BUCKET}`, { method: "POST", json: { prefix: `${uid}/`, limit: 1000, offset: 0 } });
  if (!r.ok) return r;
  if (!Array.isArray(r.value)) return { ok: false, error: "Your photos could not be checked. Please try again." };
  const items = r.value as { name?: unknown; created_at?: unknown }[];
  // Unknown upload time counts as "just now", so it is never removed by mistake.
  return { ok: true, value: new Map(items.filter((x) => x && typeof x.name === "string" && PHOTO.test(x.name)).map((x) => [String(x.name), Date.parse(String(x.created_at ?? "")) || Date.now()])) };
}

/** "sent", "skip" (stays on this phone: refused by the account, e.g. the 20-photo limit) or "offline". */
async function upload(uid: string, key: string): Promise<"sent" | "skip" | "offline"> {
  const m = await getMedia(key);
  if (!m || m.blob.size > ACCOUNT_PHOTO_MAX || !/^image\/(jpeg|webp)$/.test(m.type)) return "skip";
  const r = await storageFetch(`object/${BUCKET}/${uid}/${key}`, { method: "POST", body: m.blob, type: m.type });
  if (r.ok) return "sent";
  return OFFLINE.test(r.error) ? "offline" : "skip";
}

async function size(blob: Blob): Promise<{ w: number; h: number }> {
  try { const b = await createImageBitmap(blob); const out = { w: b.width, h: b.height }; b.close(); return out; } catch { /* below */ }
  const url = URL.createObjectURL(blob);
  try { const i = new Image(); i.src = url; await i.decode(); return { w: i.naturalWidth, h: i.naturalHeight }; } finally { URL.revokeObjectURL(url); }
}

/** Fetches the photos by short-lived private links; returns the ones now on this phone. */
async function download(uid: string, keys: string[]): Promise<Set<string>> {
  const got = new Set<string>();
  if (!keys.length) return got;
  const r = await storageFetch(`object/sign/${BUCKET}`, { method: "POST", json: { expiresIn: 600, paths: keys.map((k) => `${uid}/${k}`) } });
  if (!r.ok || !Array.isArray(r.value)) return got;
  for (const x of r.value as { path?: string; signedURL?: string | null; error?: string | null }[]) {
    const key = String(x?.path ?? "").split("/")[1] ?? "";
    if (!x?.signedURL || x.error || !keys.includes(key)) continue;
    try {
      const res = await fetch(`${supabaseUrl()}/storage/v1${x.signedURL}`);
      const blob = await res.blob();
      if (!res.ok || !/^image\/(jpeg|webp)$/.test(blob.type) || blob.size > ACCOUNT_PHOTO_MAX) continue; // only a real photo is kept
      const { w, h } = await size(blob);
      if (!w || !h) continue;
      await putMedia(key, { w, h, bytes: blob.size, type: blob.type, blob });
      got.add(key);
    } catch { /* this photo comes next time */ }
  }
  return got;
}

/** The small picture for the lists, drawn on this phone (thumbnails are not kept in the account). */
async function makeThumb(inv: BizInvite) {
  try {
    await loadFonts();
    const images = new Map<string, Img>();
    for (const { ref } of photoRefs(inv)) { const img = await picture(ref.id); if (img) images.set(ref.id, img); }
    const { w, h } = SIZE[inv.format];
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    renderBiz(c.getContext("2d")!, inv, images);
    await saveThumb(inv.id, c);
  } catch { /* the list simply shows no picture until the invitation is opened */ }
}
