import { LIMITS, MAX_GUESTS } from "./format";
import type { BizInvite, Recipient } from "./types";

// Guests: one design, many personalised copies. Each guest keeps the same place in the numbering for good
// (`seq`), so removing a guest never changes a number that may already have been sent.

export const newGuestId = () => `g-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** "Name" or "Name | personal message", one guest per line. Empty lines are ignored. */
export function parseGuestList(text: string): { name: string; message: string }[] {
  return text.split(/\r?\n/).map((line) => {
    const [name, ...rest] = line.split("|");
    return { name: name.trim().replace(/\s+/g, " ").slice(0, LIMITS.name), message: rest.join("|").trim().slice(0, LIMITS.message) };
  }).filter((g) => g.name);
}

const nextSeq = (list: Recipient[]) => list.reduce((m, r) => Math.max(m, r.seq || 0), 0) + 1;

/** Adds guests at the end of the list, each with the next number. Stops at MAX_GUESTS. */
export function addGuests(inv: BizInvite, guests: { name: string; message?: string }[]): { inv: BizInvite; added: number; skipped: number } {
  const room = Math.max(0, MAX_GUESTS - inv.recipients.length);
  const take = guests.slice(0, room);
  let seq = nextSeq(inv.recipients);
  const fresh: Recipient[] = take.map((g) => ({ id: newGuestId(), name: g.name, message: g.message || "", seq: seq++ }));
  return { inv: { ...inv, recipients: [...inv.recipients, ...fresh] }, added: fresh.length, skipped: guests.length - fresh.length };
}

export function updateGuest(inv: BizInvite, id: string, patch: Partial<Omit<Recipient, "id" | "seq">>): BizInvite {
  return { ...inv, recipients: inv.recipients.map((r) => (r.id === id ? { ...r, ...patch } : r)) };
}

export function removeGuest(inv: BizInvite, id: string): BizInvite {
  return { ...inv, recipients: inv.recipients.filter((r) => r.id !== id) };
}

/** True when removed guests left gaps in the numbers (1, 2, 4 …). */
export const hasGaps = (inv: BizInvite) => inv.recipients.some((r, i) => r.seq !== i + 1);

/** Numbers the guests 1 … N again, in list order. Only on request: numbers already sent would change. */
export function renumber(inv: BizInvite): BizInvite {
  return { ...inv, recipients: inv.recipients.map((r, i) => ({ ...r, seq: i + 1 })) };
}
