// Special Delivery (baby shower): pure helpers. A playful parcel, never a real shop or courier:
// no shop's name, logo or colours. No gender: no "boy or girl", no gender colours (India's PCPNDT law).
import { serial } from "./passport";
import type { Invitation } from "./types";

export type DeliveryPage =
  | { kind: "tracking" } | { kind: "stop"; index: number } | { kind: "address" } | { kind: "note" } | { kind: "rsvp" };

/** Pages after the parcel opens: tracking, one page per function (only when there are 2+), address, note, RSVP (if on). */
export function deliveryPages(inv: Invitation, rsvp: boolean): DeliveryPage[] {
  return [
    { kind: "tracking" },
    ...(inv.events.length > 1 ? inv.events.map((_, index) => ({ kind: "stop" as const, index })) : []),
    { kind: "address" }, { kind: "note" },
    ...(rsvp ? [{ kind: "rsvp" as const }] : []),
  ];
}

/** A stable order id for this invitation (same invitation, same id): "DW-482913-07". */
export const orderId = (inv: Invitation) => {
  const seed = inv.id && inv.id !== "sample" ? inv.id : `${inv.nameA}|${inv.nameB}|${inv.date}`;
  return `DW-${serial(seed, "order")}-${serial(seed, "box").slice(0, 2)}`;
};

export const DELIVERY_NOTE = "A celebration parcel, not a real order. No boy-or-girl guesses here, only love.";
