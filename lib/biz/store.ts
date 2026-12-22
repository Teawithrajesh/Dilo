"use client";

import { BIZ_TEMPLATES, bizTemplateById } from "./templates";
import { categoryById } from "./categories";
import { LIMITS, MAX_GUESTS, newBizId, newBizInvite, originalStyle } from "./format";
import { deleteMedia, getMedia, putMedia } from "./media";
import { photoRefs, STYLE_TARGETS, type BizInvite, type PhotoRef } from "./types";

// Business invitation drafts, kept on this device, one list per account ("demo" in the phone build).
// On the live site each draft is also saved in the DILO account (Step 3, lib/biz/cloud.ts): this phone's copy is
// always written first, so the editor works without internet. Every change adds 1 to `rev`; `book` remembers which
// revision the account has, and which invitations were deleted here and still have to be deleted in the account.
// Photos live in IndexedDB (media.ts) and are referenced by content hash; a draft itself is small JSON.

export const MAX_DRAFTS = 20;
const key = (owner: string) => `dilo-biz:${owner || "demo"}`;

export type StoreResult<T = true> = { ok: true; value: T } | { ok: false; error: string };

/** Every draft on this phone, as stored (for the account sync). */
export function readList(owner: string): BizInvite[] { return read(owner); }
/** Replaces the stored list (for the account sync, which re-reads first and changes only what it must). */
export function writeList(owner: string, list: BizInvite[]): StoreResult { return write(owner, list); }

/** What the DILO account holds. `synced[id]` = the revision it has; `gone[id]` = deleted here, not yet in the account;
 *  `sent[id]` = "rev|time" being saved right now (if the reply is lost on a bad network, the next sync knows it was ours). */
export type SyncBook = { synced: Record<string, number>; gone: Record<string, number>; sent: Record<string, string> };
const bookKey = (owner: string) => `dilo-biz-sync:${owner || "demo"}`;
const ID = /^biz-[a-z0-9]{4,30}$/;
export function readBook(owner: string): SyncBook {
  try {
    const b = JSON.parse(localStorage.getItem(bookKey(owner)) || "{}");
    const pick = <T,>(o: unknown, ok: (v: unknown) => v is T): Record<string, T> =>
      Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k, v]) => ID.test(k) && ok(v))) as Record<string, T>;
    const isNum = (v: unknown): v is number => typeof v === "number";
    const isStr = (v: unknown): v is string => typeof v === "string" && v.length < 80;
    return { synced: pick(b.synced, isNum), gone: pick(b.gone, isNum), sent: pick(b.sent, isStr) };
  } catch { return { synced: {}, gone: {}, sent: {} }; }
}
/** Changes the book in one step (read, change, write), so two changes never undo each other. */
export function updateBook(owner: string, fn: (b: SyncBook) => void) {
  const b = readBook(owner);
  fn(b);
  try { localStorage.setItem(bookKey(owner), JSON.stringify(b)); } catch { /* storage full: the next sync simply repeats */ }
}

function read(owner: string): BizInvite[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key(owner)) || "[]");
    return Array.isArray(raw) ? raw.map(clean).filter((x): x is BizInvite => !!x) : [];
  } catch { return []; }
}

function write(owner: string, list: BizInvite[]): StoreResult {
  try { localStorage.setItem(key(owner), JSON.stringify(list)); return { ok: true, value: true }; }
  catch { return { ok: false, error: "This phone is out of storage space. Delete an old draft and try again. · फ़ोन में जगह नहीं है।" }; }
}

export function listDrafts(owner: string): BizInvite[] {
  return read(owner).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getDraft(owner: string, id: string): BizInvite | undefined {
  return read(owner).find((d) => d.id === id);
}

export function createDraft(owner: string, templateId: string, categoryId: string): StoreResult<BizInvite> {
  const list = read(owner);
  if (list.length >= MAX_DRAFTS) return { ok: false, error: `You can keep up to ${MAX_DRAFTS} business invitations. Delete one to make a new one.` };
  const inv = newBizInvite(templateId, categoryId);
  const r = write(owner, [inv, ...list]);
  return r.ok ? { ok: true, value: inv } : r;
}

/** Saves the draft. `what` (e.g. "Changed the design") is added to its history when given. */
export function saveDraft(owner: string, inv: BizInvite, what?: string): StoreResult<BizInvite> {
  const list = read(owner);
  const at = new Date().toISOString();
  const i = list.findIndex((d) => d.id === inv.id);
  if (i < 0) return { ok: false, error: "This invitation was deleted on this phone." };
  // The stored history is the record (the editor's copy may be older than the last save).
  const past = list[i].history;
  const next: BizInvite = { ...inv, rev: list[i].rev + 1, updatedAt: at, history: what ? [{ at, what }, ...past].slice(0, 30) : past };
  list[i] = next;
  const r = write(owner, list);
  return r.ok ? { ok: true, value: next } : r;
}

/** Stars an invitation (or not) without counting it as an edit. */
export function setFavorite(owner: string, id: string, on: boolean): StoreResult {
  const list = read(owner);
  const d = list.find((x) => x.id === id);
  if (!d) return { ok: false, error: "This invitation was deleted on this phone." };
  d.favorite = on;
  d.rev += 1;
  return write(owner, list);
}

export function duplicateDraft(owner: string, id: string): StoreResult<BizInvite> {
  const list = read(owner);
  const src = list.find((d) => d.id === id);
  if (!src) return { ok: false, error: "Not found." };
  if (list.length >= MAX_DRAFTS) return { ok: false, error: `You can keep up to ${MAX_DRAFTS} business invitations. Delete one first.` };
  const at = new Date().toISOString();
  const copy: BizInvite = { ...structuredClone(src), id: newBizId(), favorite: false, rev: 1, createdAt: at, updatedAt: at, history: [{ at, what: "Duplicated" }],
    event: { ...src.event, title: `${src.event.title} (copy)`.slice(0, LIMITS.title) } };
  const r = write(owner, [copy, ...list]);
  return r.ok ? { ok: true, value: copy } : r;
}

/** Deletes a draft and its unused photos. `fromAccount` = it was deleted on another phone (nothing to tell the account). */
export async function deleteDraft(owner: string, id: string, fromAccount = false): Promise<StoreResult> {
  const list = read(owner);
  const gone = list.find((d) => d.id === id);
  const r = write(owner, list.filter((d) => d.id !== id));
  if (!r.ok || !gone) return r;
  updateBook(owner, (b) => { if (!fromAccount) b.gone[id] = Math.max(gone.rev, b.synced[id] ?? 0); delete b.synced[id]; delete b.sent[id]; });
  // Photos used by no other invitation on this device are removed too.
  const used = new Set(allOnDevice().flatMap((d) => photoRefs(d).map((p) => p.ref.id)));
  await Promise.all(photoRefs(gone).map((p) => (used.has(p.ref.id) ? null : deleteMedia(p.ref.id))));
  await deleteMedia(`thumb:${id}`);
  return { ok: true, value: true };
}

function allOnDevice(): BizInvite[] {
  const out: BizInvite[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith("dilo-biz:")) out.push(...read(k.slice(9)));
    }
  } catch { /* storage blocked */ }
  return out;
}

/** A small picture of the invitation for the drafts list (kept with the photos, not in the draft). */
export async function saveThumb(id: string, canvas: HTMLCanvasElement) {
  const w = 270, h = Math.round((canvas.height / canvas.width) * w);
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(canvas, 0, 0, w, h);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.8));
  if (blob) await putMedia(`thumb:${id}`, { w, h, bytes: blob.size, type: blob.type, blob });
}
export const thumbBlob = (id: string) => getMedia(`thumb:${id}`).then((m) => m?.blob);

// ── Reading drafts safely: a damaged or old draft must never crash the editor. ──

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const time = (v: unknown) => (typeof v === "string" && /^\d{1,2}:\d{2}$/.test(v) ? v : "");
const date = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
function ref(v: unknown): PhotoRef | undefined {
  const o = v as PhotoRef;
  if (!o || typeof o.id !== "string" || !/^[a-f0-9]{8,64}$/.test(o.id)) return undefined;
  return { id: o.id, crop: { x: num(o.crop?.x, 0, 1, 0.5), y: num(o.crop?.y, 0, 1, 0.5), zoom: num(o.crop?.zoom, 1, 4, 1) } };
}
const pick = <T extends string>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
const FONT_IDS = ["jakarta", "inter", "cormorant", "playfair", "cinzel"] as const;
const COLOR_IDS = ["ink", "muted", "accent", "gold", "light"] as const;

export function clean(raw: unknown): BizInvite | null {
  const d = raw as Record<string, unknown>;
  if (!d || d.kind !== "biz" || typeof d.id !== "string" || !/^biz-[a-z0-9]{4,30}$/.test(d.id)) return null;
  const tpl = bizTemplateById(String(d.template)) ?? BIZ_TEMPLATES[0];
  const base = newBizInvite(tpl.id, categoryById(String(d.category))?.id ?? "custom");
  const o = (k: string) => (d[k] && typeof d[k] === "object" ? d[k] : {}) as Record<string, unknown>;
  const person = (k: "speaker" | "chief") => ({ photo: ref(o(k).photo), name: str(o(k).name, LIMITS.personName), role: str(o(k).role, LIMITS.role), org: str(o(k).org, LIMITS.org) });
  const st = o("style"), tx = (st.text && typeof st.text === "object" ? st.text : {}) as Record<string, Record<string, unknown>>;
  const text: BizInvite["style"]["text"] = {};
  for (const t of STYLE_TARGETS) {
    const s = tx[t];
    if (!s || typeof s !== "object") continue;
    text[t] = {
      font: s.font ? pick(s.font, FONT_IDS, "jakarta") : undefined,
      size: typeof s.size === "number" ? Math.round(num(s.size, -2, 2, 0)) : undefined,
      weight: s.weight ? pick(s.weight, ["regular", "medium", "bold"] as const, "regular") : undefined,
      align: s.align ? pick(s.align, ["left", "center", "right"] as const, "left") : undefined,
      color: s.color ? pick(s.color, COLOR_IDS, "ink") : undefined,
    };
  }
  const n = o("numbering"), r = o("recipient"), e = o("event"), v = o("venue"), h = o("host"), x = o("extra"), m = o("more"), a = o("amount");
  const orig = originalStyle(tpl.id);
  return {
    ...base,
    id: d.id,
    format: pick(d.format, ["portrait", "landscape"] as const, "portrait"),
    recipient: { name: str(r.name, LIMITS.name), greeting: str(r.greeting, LIMITS.greeting), line: str(r.line, LIMITS.line), message: str(r.message, LIMITS.message) },
    event: { kind: str(e.kind, LIMITS.kind), title: str(e.title, LIMITS.title), purpose: str(e.purpose, LIMITS.purpose), date: date(e.date), arrival: time(e.arrival), start: time(e.start), end: time(e.end), tea: time(e.tea), lunch: time(e.lunch), dinner: time(e.dinner) },
    venue: { name: str(v.name, LIMITS.venueName), address: str(v.address, LIMITS.address), city: str(v.city, LIMITS.city), map: str(v.map, LIMITS.map), about: str(v.about, LIMITS.about), photo: ref(v.photo) },
    host: { name: str(h.name, LIMITS.hostName), org: str(h.org, LIMITS.org), role: str(h.role, LIMITS.role), phone: str(h.phone, LIMITS.phone), logo: ref(h.logo) },
    speaker: person("speaker"), chief: person("chief"),
    extra: { photo: ref(x.photo), caption: str(x.caption, LIMITS.caption) },
    more: { dress: str(m.dress, LIMITS.dress), rsvp: str(m.rsvp, LIMITS.rsvp), notes: str(m.notes, LIMITS.notes), message: str(m.message, LIMITS.more) },
    numbering: { on: n.on === true, mode: pick(n.mode, ["auto", "manual"] as const, "auto"), start: Math.round(num(n.start, 0, 99999, 1)), manual: str(n.manual, LIMITS.manual), format: str(n.format, LIMITS.numberFormat) || "INVITE NO. {n}", position: pick(n.position, ["top-left", "top-right", "bottom-left", "bottom-right"] as const, "top-right") },
    amount: { label: str(a.label, LIMITS.amountLabel), value: str(a.value, LIMITS.amountValue) },
    recipients: Array.isArray(d.recipients) ? (d.recipients as Record<string, unknown>[]).slice(0, MAX_GUESTS).filter((q) => q && typeof q.id === "string" && /^g-[a-z0-9]{4,30}$/.test(q.id)).map((q, i) => ({
      id: String(q.id), name: str(q.name, LIMITS.name), greeting: str(q.greeting, LIMITS.greeting), message: str(q.message, LIMITS.message), number: str(q.number, LIMITS.manual),
      seq: Math.round(num(q.seq, 1, 99999, i + 1)), ...(typeof q.sharedAt === "string" && !Number.isNaN(Date.parse(q.sharedAt)) ? { sharedAt: q.sharedAt.slice(0, 40) } : {}),
    })) : [],
    style: {
      palette: tpl.palettes.some((p) => p.id === st.palette) ? String(st.palette) : orig.palette,
      background: tpl.backgrounds.some((p) => p.id === st.background) ? String(st.background) : orig.background,
      ornament: tpl.ornaments.some((p) => p.id === st.ornament) ? String(st.ornament) : orig.ornament,
      spacing: pick(st.spacing, ["compact", "balanced", "airy"] as const, "balanced"),
      labels: pick(st.labels, ["en", "hi", "both"] as const, "en"),
      qr: st.qr !== false,
      text,
    },
    favorite: d.favorite === true,
    rev: Math.round(num(d.rev, 0, 10000000, 0)),
    history: Array.isArray(d.history) ? (d.history as { at: unknown; what: unknown }[]).slice(0, 30).map((q) => ({ at: str(q?.at, 40), what: str(q?.what, 80) })) : [],
    createdAt: str(d.createdAt, 40) || base.createdAt,
    updatedAt: str(d.updatedAt, 40) || base.updatedAt,
  };
}
