"use client";

import type { FamilyMember, Invitation, InviteEvent, OccasionId, StoryItem, Wish } from "./types";
import { templateById } from "./templates";

// Phase 1 (demo): invitations are kept on THIS phone (localStorage "dilo-invitations"). Nothing is published.
// Phase 2: saved to the database, with a private draft and a published link.

const KEY = "dilo-invitations";
export const MAX_EVENTS = 12;
export const MAX_STORY = 6;
export const MAX_FAMILY = 12;
export const MAX_WISHES = 12;
export const MAX_GALLERY = 24;
export const LIMITS = { name: 40, hosts: 200, message: 400, venue: 80, address: 200, map: 300, event: 40, place: 60, dress: 40, closing: 80, signOff: 60, age: 3, caption: 60, year: 4, member: 60, relation: 40, wish: 50, wishText: 100, wishNote: 160, parents: 90, about: 160 };

export const newId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Sample "Our Story" moments without photos: the guest sees elegant "photo here" frames until real photos are added. */
export function sampleStory(occasion: OccasionId): StoryItem[] {
  const w: [string, string][] = [["2019", "Where it all began · पहली मुलाक़ात"], ["2023", "The proposal · जब हाँ कहा"], ["2027", "Forever begins · अब हमेशा साथ"]];
  const b: [string, string][] = [["", "The little one · बचपन"], ["", "Best friends · पक्के दोस्त"], ["", "This year · इस साल"]];
  return (occasion === "wedding" ? w : b).map(([year, caption], i) => ({ id: `st${i + 1}`, photo: "", year, caption }));
}

/** Sample gallery frames (no photos until the organiser adds them). */
export function sampleGallery(occasion: OccasionId): StoryItem[] {
  const w = ["Roka", "Engagement", "Pre-wedding", "Family"];
  const b = ["Last year", "Friends", "Family", "Fun"];
  return (occasion === "wedding" ? w : b).map((caption, i) => ({ id: `gl${i + 1}`, photo: "", year: "", caption }));
}

/** Money words are not allowed in the Wish Box (decision 3: DILO never handles money; wishes are things or experiences). */
const MONEY = /(₹|\brs\.?\s*\d|\brupees?\b|\bcash\b|\bmoney\b|\bupi\b|paytm|phonepe|gpay|google ?pay|\bshagun\b|पैसे|पैसा|नकद|रुपये|रुपए|शगुन)/i;
export const mentionsMoney = (s: string) => MONEY.test(s);

/** Sample family, so a new invitation shows the section; the organiser replaces the names. */
export function sampleFamily(occasion: OccasionId): { a: FamilyMember[]; b: FamilyMember[] } {
  const m = (id: string, name: string, relation: string) => ({ id, name, relation });
  if (occasion !== "wedding") return { a: [m("fa1", "Grandma & Grandpa", "Grandparents"), m("fa2", "Mom & Dad", "Parents"), m("fa3", "Big sister", "Sister")], b: [] };
  return {
    a: [m("fa1", "Grandma & Grandpa", "Grandparents"), m("fa2", "Mom & Dad", "Parents"), m("fa3", "Brother & sister-in-law", "Siblings")],
    b: [m("fb1", "Grandma & Grandpa", "Grandparents"), m("fb2", "Mom & Dad", "Parents"), m("fb3", "Sister & brother-in-law", "Siblings")],
  };
}

/** Sample wishes: things and experiences only, never money. */
export function sampleWishes(occasion: OccasionId): { note: string; list: Wish[] } {
  const w = (id: string, title: string, note: string) => ({ id, title, note });
  if (occasion !== "wedding") return {
    note: "Your presence is the best gift. If you'd like to bring something, here are a few ideas.",
    list: [w("w1", "📚 Story books", "Adventure or space stories"), w("w2", "🎨 Art set", "Colours, sketch pad"), w("w3", "🧩 A puzzle or board game", "")],
  };
  return {
    note: "Your blessings are our biggest gift. If you'd still like to give something, here are a few ideas for our new home.",
    list: [w("w1", "🪔 Silver pooja thali", "For our first puja at home"), w("w2", "🌿 Indoor plants", "For the balcony"), w("w3", "☕ Coffee machine", "We both love coffee"), w("w4", "📖 Your favourite book, with a note", "")],
  };
}

export function blankEvent(name = ""): InviteEvent {
  return { id: newId("ev"), name, date: "", time: "", place: "", dress: "" };
}

export function readDrafts(): Invitation[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? (v.filter((x) => x && typeof x === "object" && typeof x.id === "string" && templateById(x.template)) as Invitation[]) : [];
  } catch {
    return [];
  }
}

function write(list: Invitation[]) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}

export const getDraft = (id: string) => readDrafts().find((d) => d.id === id);

/** A new invitation pre-filled with the template's sample text, so the preview looks finished from the start. */
export function createDraft(templateId: string): Invitation | null {
  const t = templateById(templateId);
  if (!t) return null;
  const now = new Date().toISOString();
  const s = t.sample;
  const inv: Invitation = {
    id: newId("inv"), occasion: t.occasion, template: t.id,
    nameA: s.nameA ?? "", nameB: s.nameB ?? "", age: s.age ?? "", hosts: s.hosts ?? "", message: s.message ?? "",
    date: s.date ?? "", time: s.time ?? "", venueName: s.venueName ?? "", venueAddress: s.venueAddress ?? "", mapLink: "",
    events: (s.events ?? []).map((e) => ({ ...e, id: newId("ev") })),
    closing: s.closing ?? "", signOff: s.signOff ?? "", createdAt: now, updatedAt: now,
    story: sampleStory(t.occasion).map((x) => ({ ...x, id: newId("st") })),
    familyA: sampleFamily(t.occasion).a.map((x) => ({ ...x, id: newId("fm") })),
    familyB: sampleFamily(t.occasion).b.map((x) => ({ ...x, id: newId("fm") })),
    wishNote: sampleWishes(t.occasion).note,
    wishes: sampleWishes(t.occasion).list.map((x) => ({ ...x, id: newId("ws") })),
    parentsA: s.parentsA ?? "", parentsB: s.parentsB ?? "",
    gallery: t.sections.includes("gallery") ? sampleGallery(t.occasion).map((x) => ({ ...x, id: newId("gl") })) : [],
  };
  write([inv, ...readDrafts()]);
  return inv;
}

/** The template's sample as an invitation (for "Explore designs"); never saved. */
export function sampleInvitation(templateId: string): Invitation | null {
  const t = templateById(templateId);
  if (!t) return null;
  const s = t.sample;
  return {
    id: "sample", occasion: t.occasion, template: t.id, nameA: s.nameA ?? "", nameB: s.nameB ?? "", age: s.age ?? "",
    hosts: s.hosts ?? "", message: s.message ?? "", date: s.date ?? "", time: s.time ?? "", venueName: s.venueName ?? "",
    venueAddress: s.venueAddress ?? "", mapLink: "", events: s.events ?? [], closing: s.closing ?? "", signOff: s.signOff ?? "",
    createdAt: "", updatedAt: "", story: sampleStory(t.occasion),
    familyA: sampleFamily(t.occasion).a, familyB: sampleFamily(t.occasion).b,
    wishNote: sampleWishes(t.occasion).note, wishes: sampleWishes(t.occasion).list,
    parentsA: s.parentsA ?? "", parentsB: s.parentsB ?? "",
    gallery: t.sections.includes("gallery") ? sampleGallery(t.occasion) : [],
  };
}

export function saveDraft(inv: Invitation) {
  const list = readDrafts();
  const next = { ...inv, updatedAt: new Date().toISOString() };
  const i = list.findIndex((d) => d.id === inv.id);
  if (i >= 0) list[i] = next; else list.unshift(next);
  return write(list);
}

export function duplicateDraft(id: string) {
  const d = getDraft(id);
  if (!d) return null;
  const now = new Date().toISOString();
  const copy: Invitation = { ...d, id: newId("inv"), events: d.events.map((e) => ({ ...e, id: newId("ev") })), story: d.story?.map((x) => ({ ...x, id: newId("st") })), familyA: d.familyA?.map((x) => ({ ...x, id: newId("fm") })), familyB: d.familyB?.map((x) => ({ ...x, id: newId("fm") })), wishes: d.wishes?.map((x) => ({ ...x, id: newId("ws") })), gallery: d.gallery?.map((x) => ({ ...x, id: newId("gl") })), createdAt: now, updatedAt: now };
  return write([copy, ...readDrafts()]) ? copy : null; // a phone can run out of space when photos are copied
}

export function deleteDraft(id: string) {
  write(readDrafts().filter((d) => d.id !== id));
}

/** Only http(s) links are kept for the map, so a pasted "javascript:" link can never run. */
export function safeMapLink(raw: string) {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

/** Directions link built only from the address the organiser typed. */
export function directionsLink(inv: Pick<Invitation, "mapLink" | "venueName" | "venueAddress">) {
  const own = safeMapLink(inv.mapLink);
  if (own) return own;
  const q = [inv.venueName, inv.venueAddress].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "";
}

/** A calendar file (.ics) for the main date, made on the phone. */
export function calendarFile(inv: Invitation, title: string) {
  if (!inv.date) return "";
  const [y, m, d] = inv.date.split("-");
  const [hh, mm] = (inv.time || "18:00").split(":");
  const start = `${y}${m}${d}T${hh}${mm}00`;
  const end = `${y}${m}${d}T${String(Math.min(23, Number(hh) + 3)).padStart(2, "0")}${mm}00`;
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DILO Wish//Invitation Studio//EN", "BEGIN:VEVENT",
    `UID:${inv.id}@dilowish.com`, `DTSTART;TZID=Asia/Kolkata:${start}`, `DTEND;TZID=Asia/Kolkata:${end}`,
    `SUMMARY:${esc(title)}`, `LOCATION:${esc([inv.venueName, inv.venueAddress].filter(Boolean).join(", "))}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
}

export function inviteTitle(inv: Pick<Invitation, "occasion" | "nameA" | "nameB">) {
  if (inv.occasion === "wedding") return `${inv.nameA || "Bride"} & ${inv.nameB || "Groom"}'s Wedding`;
  return `${inv.nameA || "Someone"}'s Birthday`;
}

/** A guest's Wish Box marks for one invitation, kept on the guest's phone (Phase 1). Record only. */
export type WishMark = "bringing" | "gave";
const MARKS = (invId: string) => `dilo-wish-marks:${invId}`;
export function readWishMarks(invId: string): Record<string, WishMark> {
  try { const v = JSON.parse(localStorage.getItem(MARKS(invId)) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
export function saveWishMarks(invId: string, marks: Record<string, WishMark>) {
  try { localStorage.setItem(MARKS(invId), JSON.stringify(marks)); } catch { /* private mode: marks stay on screen */ }
}
