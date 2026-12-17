"use client";

import { applyPackage, isPackage, PACKAGES, type PackageId } from "./packages";
import type { Invitation } from "./types";

// Draft → published (demo, on this phone). The real version (Phase B) does the same in the database:
// the draft is private; "Publish" copies it into a numbered version; the public link shows only the current
// published version; the link (slug) is made once and never changes; older versions can be restored.

const PUB = "dilo-published";
const PKG = "dilo-invite-package";
const RSVP = "dilo-invite-rsvps:";
const MAX_VERSIONS = 3;

export type Version = { v: number; at: string; content: Invitation };
export type Published = { slug: string; invId: string; current: number; versions: Version[] };
export type GuestReply = { id: string; name: string; answer: "yes" | "maybe" | "no"; guests: number; events: string[]; message: string; at: string };

const read = <T,>(k: string, d: T): T => {
  try { const v = JSON.parse(localStorage.getItem(k) ?? "null"); return v ?? d; } catch { return d; }
};
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

const allPublished = () => read<Record<string, Published>>(PUB, {});

/** The package chosen for an invitation (demo: no payment, the organiser picks it). Free for now (T22): everyone starts on Luxury. */
export function getPackage(invId: string): PackageId {
  const p = read<Record<string, string>>(PKG, {})[invId];
  return isPackage(p) ? p : "luxury";
}
export function setPackage(invId: string, pkg: PackageId) {
  const all = read<Record<string, string>>(PKG, {});
  write(PKG, { ...all, [invId]: pkg });
}

export function publishedFor(invId: string): Published | undefined {
  return Object.values(allPublished()).find((p) => p.invId === invId);
}

/** What the public link shows: only the current published version, never the draft. */
export function getPublished(slug: string): Invitation | null {
  const p = allPublished()[slug];
  return p?.versions.find((x) => x.v === p.current)?.content ?? null;
}

/** A short, permanent link name: "riya-kabir-7k2f". Made once per invitation. */
export function makeSlug(inv: Pick<Invitation, "nameA" | "nameB">, taken: (s: string) => boolean) {
  const base = [inv.nameA, inv.nameB].map((n) => n.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "")).filter(Boolean).join("-").slice(0, 30) || "invite";
  for (;;) {
    const s = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    if (!taken(s)) return s;
  }
}

/** Publishes the draft as the next version. Keeps the same link for ever. Returns the slug, or null if this phone is full. */
export function publish(inv: Invitation, pkg: PackageId): Published | null {
  const all = allPublished();
  const prev = Object.values(all).find((p) => p.invId === inv.id);
  const slug = prev?.slug ?? makeSlug(inv, (s) => s in all);
  const v = (prev?.versions.reduce((m, x) => Math.max(m, x.v), 0) ?? 0) + 1;
  const content = applyPackage(inv, pkg);
  let versions = [...(prev?.versions ?? []), { v, at: new Date().toISOString(), content }];
  // Photos make versions big; keep the newest few, and drop old ones first if the phone runs out of space.
  versions = versions.slice(-MAX_VERSIONS);
  for (;;) {
    const next: Published = { slug, invId: inv.id, current: v, versions };
    if (write(PUB, { ...all, [slug]: next })) return next;
    if (versions.length <= 1) return null;
    versions = versions.slice(1);
  }
}

/** Makes an older version live again (as a new version number, so the history stays honest). */
export function restoreVersion(slug: string, v: number): Published | null {
  const all = allPublished();
  const p = all[slug];
  const old = p?.versions.find((x) => x.v === v);
  if (!p || !old) return null;
  const nv = p.versions.reduce((m, x) => Math.max(m, x.v), 0) + 1;
  const next: Published = { ...p, current: nv, versions: [...p.versions, { v: nv, at: new Date().toISOString(), content: old.content }].slice(-MAX_VERSIONS) };
  return write(PUB, { ...all, [slug]: next }) ? next : null;
}

/** True when the draft has changes that are not on the public link yet. */
export function hasUnpublished(inv: Invitation, pkg: PackageId) {
  const p = publishedFor(inv.id);
  if (!p) return true;
  const cur = p.versions.find((x) => x.v === p.current)?.content;
  const strip = (x: Invitation) => JSON.stringify({ ...x, updatedAt: "" });
  return !cur || strip(cur) !== strip(applyPackage(inv, pkg));
}

export const publicPath = (slug: string) => `/i/?s=${encodeURIComponent(slug)}`;

// RSVP replies (demo: kept on this phone; Phase B: saved in the database, visible only to the owner).
export function readReplies(slug: string): GuestReply[] {
  return read<GuestReply[]>(RSVP + slug, []);
}
/** One reply per guest on this phone: sending again updates it instead of adding a duplicate. */
export function saveReply(slug: string, r: Omit<GuestReply, "id" | "at">, deviceKey: string): boolean {
  const list = readReplies(slug).filter((x) => x.id !== deviceKey);
  return write(RSVP + slug, [...list, { ...r, id: deviceKey, at: new Date().toISOString() }]);
}

// Guest Pass · मेहमान पास (demo, on this phone). Each family gets its own link: their name on the cover, only the
// functions they are invited to, and their seats. The list is private to the host and is never part of the
// published invitation. Phase C: a database table that only the owner can read, checked on the server.
const PASSES = "dilo-invite-passes:";
export const MAX_PASSES = 300;
export const MAX_SEATS = 20;

export type GuestPass = {
  code: string;
  /** e.g. "Sharma family" */
  name: string;
  seats: number;
  /** Event ids this family is invited to; empty = every function. */
  events: string[];
  /** The host switched this link off. */
  off?: boolean;
  /** First time the link was opened. */
  openedAt?: string;
};

export function readPasses(slug: string): GuestPass[] {
  return read<GuestPass[]>(PASSES + slug, []);
}
export function savePasses(slug: string, list: GuestPass[]): boolean {
  return write(PASSES + slug, list.slice(0, MAX_PASSES));
}

/** A link code like "sharma-k3x9qz7m": a readable part plus 8 random characters, so it can't be guessed. */
export function makePassCode(name: string, taken: (c: string) => boolean) {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "").slice(0, 12) || "guest";
  for (;;) {
    const r = new Uint8Array(8);
    crypto.getRandomValues(r);
    const c = `${base}-${Array.from(r, (b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("")}`;
    if (!taken(c)) return c;
  }
}

export function newPass(slug: string, name: string, seats: number, events: string[], list = readPasses(slug)): GuestPass {
  const taken = new Set(list.map((p) => p.code));
  return { code: makePassCode(name, (c) => taken.has(c)), name: name.trim().slice(0, 60), seats: Math.min(MAX_SEATS, Math.max(1, Math.round(seats) || 1)), events };
}

/** Opens a family's pass. Returns null for an unknown or switched-off code. Marks it opened the first time. */
export function openPass(slug: string, code: string): GuestPass | null {
  const pub = allPublished()[slug];
  if (!pub || !PACKAGES[getPackage(pub.invId)].can.passes) return null;
  const list = readPasses(slug);
  const p = list.find((x) => x.code === code);
  if (!p || p.off) return null;
  if (!p.openedAt) { p.openedAt = new Date().toISOString(); savePasses(slug, list); }
  return p;
}

/** The invitation as this family sees it: only their functions. The others are removed, not hidden. */
export function passView(inv: Invitation, pass: GuestPass): Invitation {
  if (!pass.events.length) return inv;
  return { ...inv, events: inv.events.filter((e) => pass.events.includes(e.id)) };
}

/** The reply key for a family, so their reply shows next to their name in the host's list. */
export const passReplyId = (code: string) => `pass:${code}`;
export const passPath = (slug: string, code: string) => `${publicPath(slug)}&g=${encodeURIComponent(code)}`;

/** Deleting an invitation also takes its link down, so no orphan page stays live that its owner can no longer edit.
 *  Removes the published versions, RSVP replies, guest passes and package choice (only on this phone, demo). */
export function unpublish(invId: string) {
  const all = allPublished();
  const p = Object.values(all).find((x) => x.invId === invId);
  try {
    if (p) {
      delete all[p.slug];
      localStorage.setItem(PUB, JSON.stringify(all));
      localStorage.removeItem(RSVP + p.slug);
      localStorage.removeItem(PASSES + p.slug);
    }
    const pk = read<Record<string, string>>(PKG, {});
    if (invId in pk) { delete pk[invId]; localStorage.setItem(PKG, JSON.stringify(pk)); }
  } catch { /* storage blocked: nothing to remove */ }
}

/** A stable key for this guest's phone, so sending an RSVP twice updates it instead of adding a duplicate. */
export function deviceKey() {
  try {
    let k = localStorage.getItem("dilo-guest-key");
    if (!k || k.length < 16) { k = `g-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`.padEnd(16, "0"); localStorage.setItem("dilo-guest-key", k); }
    return k;
  } catch { return `g-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`.padEnd(16, "0"); }
}
