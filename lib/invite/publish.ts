"use client";

import { applyPackage, isPackage, type PackageId } from "./packages";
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

/** The package chosen for an invitation (demo: no payment, the organiser picks it). */
export function getPackage(invId: string): PackageId {
  const p = read<Record<string, string>>(PKG, {})[invId];
  return isPackage(p) ? p : "premium";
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
