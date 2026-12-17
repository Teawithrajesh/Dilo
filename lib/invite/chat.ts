// Love Story Chat: pure helpers. The invitation plays as a chat between the couple. Every line is built
// from data the family already filled in (names, our story, functions, venue, message); nothing new to type.
import type { Invitation } from "./types";

export type ChatFrom = "a" | "b" | "sys";
export type ChatItem =
  | { from: ChatFrom; kind: "text"; text: string }
  | { from: ChatFrom; kind: "photo"; photo: string; text: string }
  | { from: ChatFrom; kind: "date" }
  | { from: ChatFrom; kind: "event"; index: number }
  | { from: ChatFrom; kind: "venue" };

/** The whole conversation, in order. `occasion` changes the big news; `guest` personalises the "added" line. */
export function chatScript(inv: Invitation, occasion: "wedding" | "engagement", guest?: string): ChatItem[] {
  const A = inv.nameA || "—", B = inv.nameB || "—";
  const wedding = occasion === "wedding";
  const out: ChatItem[] = [];
  const say = (from: ChatFrom, text: string) => out.push({ from, kind: "text", text });

  say("sys", "Today · आज");
  say("b", `${A}… should we tell everyone? 🙈`);
  say("a", "Yes!! I can't keep it a secret any more 😄");
  (inv.story ?? []).filter((s) => s.photo || s.caption).slice(0, 6).forEach((s, i) => {
    const text = [s.year, s.caption].filter(Boolean).join(" · ");
    if (s.photo) out.push({ from: i % 2 ? "b" : "a", kind: "photo", photo: s.photo, text });
    else say(i % 2 ? "b" : "a", text);
  });
  say("b", "Okay, here goes… 🥁");
  say("a", wedding ? "We're getting married! 💍" : "She said YES! We're getting engaged! 💍");
  out.push({ from: "b", kind: "date" });
  if (inv.events.length) {
    say("a", inv.events.length > 1 ? "Here's the whole plan 👇" : "Here's the plan 👇");
    inv.events.forEach((_, index) => out.push({ from: index % 2 ? "a" : "b", kind: "event", index }));
  }
  if (inv.venueName) out.push({ from: "b", kind: "venue" });
  if (inv.message) say("a", inv.message);
  if (inv.hosts) say("sys", inv.hosts);
  say("sys", `${guest ? `${guest}, you were` : "You were"} added to "${A} ❤ ${B} — ${wedding ? "Wedding" : "Engagement"}"`);
  say("b", "It won't be the same without you. Will you come? 🥹");
  return out;
}

/** How long one item "types" before it appears (ms). System lines appear quicker. */
export const typingTime = (it: ChatItem) => (it.from === "sys" ? 350 : it.kind === "text" ? Math.min(1100, 450 + it.text.length * 12) : 750);
