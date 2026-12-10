"use client";

import { authEnabled, db, publicRpc, publicStorageFetch, rpc, storageFetch, supabaseUrl, type AuthResult } from "@/lib/auth";
import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/lib/image";
import { newInvitation } from "./drafts";
import { isPackage, type PackageId } from "./packages";
import { MAX_SEATS, type GuestPass, type GuestReply, type Published } from "./publish";
import { templateById } from "./templates";
import type { Invitation } from "./types";

// Phase C: invitations in the customer's account (live site only). Uses the database functions of migrations 0007 + 0008:
//  - the draft is private to its owner; every save checks "was it changed on another device?";
//  - Publish freezes the draft as a numbered version on ONE permanent link (the slug never changes);
//  - the package is set on the server (only a DILO admin can change it; no payment yet, T7);
//  - photos go to the private "invite-media" bucket (folder inv/<invitation id>/), never inside the draft;
//  - guests read the published version and reply through checked functions. Nothing here trusts the browser.
// The phone build (preview/) has no Supabase, so it keeps using lib/invite/publish.ts on the device.

export const cloudEnabled = () => authEnabled();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isCloudId = (id: string) => UUID.test(id);

export type CloudInvitation = {
  inv: Invitation;
  slug: string;
  pkg: PackageId;
  /** draft_updated_at as the database last told us: sent back with each save (conflict check). */
  seen: string;
  publishedAt: string | null;
  current: number | null;
};

type Row = {
  id: string; slug: string; template_id: string; package_id: string; draft: Partial<Invitation>;
  draft_updated_at: string; current_version: number | null; published_at: string | null;
};
const COLS = "id,slug,template_id,package_id,draft,draft_updated_at,current_version,published_at";

function fromRow(r: Row): CloudInvitation | null {
  const t = templateById(r.draft?.template ?? r.template_id) ?? templateById(r.template_id);
  if (!t) return null;
  const base = newInvitation(t.id)!;
  const inv: Invitation = { ...base, ...r.draft, id: r.id, template: t.id, occasion: t.occasion };
  return { inv, slug: r.slug, pkg: isPackage(r.package_id) ? r.package_id : "basic", seen: r.draft_updated_at, publishedAt: r.published_at, current: r.current_version };
}

/** My invitations, newest first (the database only ever returns the signed-in person's own). */
export async function listMine(): Promise<AuthResult<CloudInvitation[]>> {
  const r = await db<Row[]>(`invitations?select=${COLS}&order=draft_updated_at.desc`);
  if (!r.ok) return r;
  return { ok: true, value: r.value.map(fromRow).filter((x): x is CloudInvitation => !!x) };
}

export async function loadOne(id: string): Promise<AuthResult<CloudInvitation | null>> {
  if (!isCloudId(id)) return { ok: true, value: null };
  const r = await db<Row[]>(`invitations?id=eq.${id}&select=${COLS}`);
  if (!r.ok) return r;
  return { ok: true, value: r.value[0] ? fromRow(r.value[0]) : null };
}

/** What is stored as the draft: no id/timestamps (the row has them), and never a pasted photo. */
const toDraft = (inv: Invitation) => {
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = inv;
  void _id; void _c; void _u;
  return rest;
};

/** Saves the draft. `seen` must be the time the database gave us last; returns the new one. */
export function saveDraft(inv: Invitation, seen: string) {
  return rpc<string>("save_invitation_draft", { p_id: inv.id, p_draft: toDraft(inv), p_seen: seen });
}

/** A new invitation in my account, pre-filled with the design's sample text (or with `from`). */
export async function createInvitation(templateId: string, from?: Invitation): Promise<AuthResult<CloudInvitation>> {
  const start = from ?? newInvitation(templateId);
  if (!start) return { ok: false, error: "That design is not available." };
  const c = await rpc<{ id: string; slug: string }[]>("create_invitation", { p_template: templateId, p_names: [start.nameA, start.nameB].filter(Boolean).join(" ") });
  if (!c.ok) return c;
  const id = c.value[0]?.id;
  if (!id) return { ok: false, error: "Something went wrong. Please try again." };
  const row = await loadOne(id);
  if (!row.ok || !row.value) return { ok: false, error: row.ok ? "Something went wrong. Please try again." : row.error };
  const inv: Invitation = { ...start, id, template: templateId };
  const s = await saveDraft(inv, row.value.seen);
  if (!s.ok) return s;
  return { ok: true, value: { ...row.value, inv, seen: s.value } };
}

/** Freezes the draft as the next version on the same link. Package rules are applied by the database. */
export const publishInvitation = (id: string) => rpc<number>("publish_invitation", { p_id: id });
export const restoreVersion = (id: string, v: number) => rpc<number>("restore_invitation_version", { p_id: id, p_version: v });

/** The newest published versions, in the shape the share panel uses. */
export async function publishedInfo(c: Pick<CloudInvitation, "inv" | "slug" | "current">): Promise<AuthResult<Published | undefined>> {
  if (!c.current) return { ok: true, value: undefined }; // never published, or the link was taken down
  const r = await db<{ version: number; content: Invitation; published_at: string }[]>(
    `invitation_versions?invitation_id=eq.${c.inv.id}&select=version,content,published_at&order=version.desc&limit=3`);
  if (!r.ok) return r;
  if (!r.value.length) return { ok: true, value: undefined };
  const versions = r.value.map((x) => ({ v: x.version, at: x.published_at, content: { ...x.content, id: c.inv.id } as Invitation })).reverse();
  return { ok: true, value: { slug: c.slug, invId: c.inv.id, current: c.current, versions } };
}

/** Guests' replies (only the owner can read them). */
export async function readReplies(id: string): Promise<AuthResult<GuestReply[]>> {
  const r = await db<{ id: string; name: string; answer: GuestReply["answer"]; guests: number; events: string[]; message: string; updated_at: string; pass_code: string | null }[]>(
    `invitation_rsvps?invitation_id=eq.${id}&select=id,name,answer,guests,events,message,updated_at,pass_code&order=updated_at.desc`);
  if (!r.ok) return r;
  // A family's reply carries its Guest Pass code, so the host sees it next to that family.
  return { ok: true, value: r.value.map((x) => ({ id: x.pass_code ? `pass:${x.pass_code}` : x.id, name: x.name, answer: x.answer, guests: x.guests, events: x.events, message: x.message, at: x.updated_at })) };
}

/** True for a DILO admin (they may set a package while there is no payment). */
export async function amAdmin() {
  const r = await rpc<boolean>("is_platform_admin");
  return r.ok && r.value === true;
}
export const adminSetPackage = (id: string, pkg: PackageId) => rpc("admin_set_invitation_package", { p_id: id, p_package: pkg });

/** Takes the public link down. The versions stay, so publishing again brings it back on the same link. */
export const unpublishInvitation = (id: string) => rpc("unpublish_invitation", { p_id: id });

/** Deletes an invitation for good: its photos (through Storage), then the row with its versions, replies and passes. */
export async function deleteInvitation(id: string): Promise<AuthResult<null>> {
  const m = await db<{ path: string }[]>(`invitation_media?invitation_id=eq.${id}&select=path`);
  if (!m.ok) return m;
  if (m.value.length) {
    // If this fails, the files stay private (nobody can read them once the invitation is gone).
    await storageFetch("object/invite-media", { method: "DELETE", json: { prefixes: m.value.map((x) => x.path) } });
  }
  const r = await rpc("delete_invitation", { p_id: id });
  return r.ok ? { ok: true, value: null } : r;
}

// ── Guest Pass · मेहमान पास (owner side) ──
type PassRow = { code: string; name: string; seats: number; events: string[]; off: boolean; opened_at: string | null };
const fromPass = (x: PassRow): GuestPass => ({ code: x.code, name: x.name, seats: x.seats, events: x.events, off: x.off || undefined, openedAt: x.opened_at ?? undefined });

export async function listPasses(id: string): Promise<AuthResult<GuestPass[]>> {
  const r = await db<PassRow[]>(`invitation_guest_passes?invitation_id=eq.${id}&select=code,name,seats,events,off,opened_at&order=created_at.asc`);
  return r.ok ? { ok: true, value: r.value.map(fromPass) } : r;
}
/** The codes are made on the server, so nobody can guess a family's link. */
export const addPasses = (id: string, names: string[], seats: number, events: string[]) =>
  rpc("add_guest_passes", { p_id: id, p_names: names, p_seats: Math.min(MAX_SEATS, Math.max(1, Math.round(seats) || 1)), p_events: events });
export const setPassOff = (id: string, code: string, off: boolean) => rpc("set_guest_pass_off", { p_id: id, p_code: code, p_off: off });
export const removePass = (id: string, code: string) => rpc("remove_guest_pass", { p_id: id, p_code: code });

/** The Guest Pass list of one invitation, in the shape the share panel uses. */
export function passStore(id: string) {
  const again = async (r: AuthResult<unknown>) => {
    if (!r.ok) return { ok: false as const, error: r.error };
    const l = await listPasses(id);
    return l.ok ? { ok: true as const, list: l.value } : { ok: false as const, error: l.error };
  };
  return {
    list: () => again({ ok: true, value: null }),
    add: async (names: string[], seats: number, events: string[]) => again(await addPasses(id, names, seats, events)),
    setOff: async (code: string, off: boolean) => again(await setPassOff(id, code, off)),
    remove: async (code: string) => again(await removePass(id, code)),
  };
}

// ── Guests (no sign-in needed) ──

/** The public link: only the current published version. Null when unknown or not published. */
export async function getPublished(slug: string): Promise<AuthResult<Invitation | null>> {
  if (!/^[a-z0-9-]{6,48}$/.test(slug)) return { ok: true, value: null };
  const r = await publicRpc<Invitation | null>("get_published_invitation", { p_slug: slug });
  if (!r.ok) return r;
  return { ok: true, value: r.value && typeof r.value === "object" ? ({ ...r.value, id: `pub-${slug}` } as Invitation) : null };
}

/** A guest's reply. One per guest phone: the same key sends an update instead of a second reply. */
export async function sendReply(slug: string, reply: Omit<GuestReply, "id" | "at">, guestKey: string) {
  const r = await publicRpc("submit_invitation_rsvp", {
    p_slug: slug, p_guest_key: guestKey, p_name: reply.name, p_answer: reply.answer, p_guests: reply.guests, p_events: reply.events, p_message: reply.message,
  });
  return r.ok ? { ok: true as const } : { ok: false as const, error: r.error };
}

/** A family's personal link: the live version with only their functions, plus their name and seats. Null = not active. */
export async function openGuestPass(slug: string, code: string): Promise<AuthResult<{ inv: Invitation; pass: { code: string; name: string; seats: number } } | null>> {
  if (!/^[a-z0-9-]{6,48}$/.test(slug) || !/^[a-z0-9]{1,12}-[a-z0-9]{8}$/.test(code)) return { ok: true, value: null };
  const r = await publicRpc<(Invitation & { pass?: { code: string; name: string; seats: number } }) | null>("open_guest_pass", { p_slug: slug, p_code: code });
  if (!r.ok) return r;
  if (!r.value || typeof r.value !== "object" || !r.value.pass) return { ok: true, value: null };
  const { pass, ...inv } = r.value;
  return { ok: true, value: { inv: { ...inv, id: `pub-${slug}` } as Invitation, pass } };
}

/** A family's reply through their personal link (one per family; sending again updates it). */
export async function sendPassReply(slug: string, code: string, reply: Omit<GuestReply, "id" | "at">) {
  const r = await publicRpc("submit_guest_pass_rsvp", {
    p_slug: slug, p_code: code, p_name: reply.name, p_answer: reply.answer, p_guests: reply.guests, p_events: reply.events, p_message: reply.message,
  });
  return r.ok ? { ok: true as const } : { ok: false as const, error: r.error };
}

// ── Photos ──

const MEDIA = /^inv\/[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,80}$/;
export const isMediaPath = (v: unknown): v is string => typeof v === "string" && MEDIA.test(v);

/** Uploads a photo the app already made small (data: link) and registers it. Returns its path. */
export async function uploadPhoto(invId: string, src: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  let blob: Blob;
  try { blob = await (await fetch(src)).blob(); } catch { return { ok: false, error: "The photo could not be read. Please choose it again." }; }
  if (!PHOTO_TYPES.includes(blob.type)) return { ok: false, error: "Please choose a JPG, PNG or WebP photo." };
  if (blob.size > PHOTO_MAX_BYTES) return { ok: false, error: "That photo is too big (over 200 KB). Please choose another." };
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
  const path = `inv/${invId}/p-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}.${ext}`;
  const up = await storageFetch(`object/invite-media/${path}`, { method: "POST", body: blob, type: blob.type });
  if (!up.ok) return up;
  const reg = await rpc("add_invitation_photo", { p_id: invId, p_path: path });
  return reg.ok ? { ok: true, path } : reg;
}

/** Every photo path inside an invitation (cover, couple, story, functions, gallery). */
export function mediaPaths(x: unknown, out: string[] = []): string[] {
  if (isMediaPath(x)) out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => mediaPaths(y, out));
  else if (x && typeof x === "object") Object.values(x).forEach((y) => mediaPaths(y, out));
  return out;
}

/** The invitation with each photo path swapped for a link (paths with no link become empty: a frame is shown). */
export function withMedia<T>(x: T, urls: Record<string, string>): T {
  if (isMediaPath(x)) return (urls[x] ?? "") as T;
  if (Array.isArray(x)) return x.map((y) => withMedia(y, urls)) as T;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, withMedia(v, urls)])) as T;
  return x;
}

const cache: Record<string, { url: string; until: number }> = {};
/** Short-lived links (1 hour) for photos this visitor may see: the owner, or anyone while the live version uses them. */
export async function signMedia(paths: string[]): Promise<Record<string, string>> {
  const now = Date.now();
  const need = [...new Set(paths)].filter((p) => !(cache[p]?.until > now));
  if (need.length) {
    const r = await publicStorageFetch("object/sign/invite-media", { expiresIn: 3600, paths: need });
    if (r.ok && Array.isArray(r.value)) {
      for (const x of r.value as { path?: string; signedURL?: string; error?: string | null }[]) {
        if (x.path && x.signedURL && !x.error) cache[x.path] = { url: `${supabaseUrl()}/storage/v1${x.signedURL}`, until: now + 50 * 60_000 };
      }
    }
  }
  return Object.fromEntries(paths.filter((p) => cache[p]).map((p) => [p, cache[p].url]));
}

/** Drops photos that are pasted into the data (an old on-phone draft) when they can't be uploaded. */
export function dropPastedPhotos<T>(x: T): T {
  if (typeof x === "string") return (x.startsWith("data:") ? "" : x) as T;
  if (Array.isArray(x)) return x.map(dropPastedPhotos) as T;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, dropPastedPhotos(v)])) as T;
  return x;
}

/** Uploads every pasted photo in an old on-phone draft into the account (if the package allows photos). */
export async function uploadPastedPhotos<T>(invId: string, x: T): Promise<T> {
  if (typeof x === "string" && x.startsWith("data:image")) {
    const r = await uploadPhoto(invId, x);
    return (r.ok ? r.path : "") as T;
  }
  if (Array.isArray(x)) { const out = []; for (const y of x) out.push(await uploadPastedPhotos(invId, y)); return out as T; }
  if (x && typeof x === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) out[k] = await uploadPastedPhotos(invId, v);
    return out as T;
  }
  return x;
}
