// The Wedding Passport design: pure helpers (page list, ticket data, the two-ticket PNG).
// The tickets are artistic wedding tickets, never real travel documents (said on every ticket).
import type { Invitation } from "./types";

export type PassportPage =
  | { kind: "welcome" } | { kind: "identity" } | { kind: "visa"; index: number }
  | { kind: "destination" } | { kind: "tickets" } | { kind: "final" } | { kind: "rsvp" };

/** Pages after the cover: one visa page per function; RSVP only when the invitation has it. */
export function passportPages(inv: Invitation, rsvp: boolean): PassportPage[] {
  return [
    { kind: "welcome" }, { kind: "identity" },
    ...inv.events.map((_, index) => ({ kind: "visa" as const, index })),
    { kind: "destination" }, { kind: "tickets" }, { kind: "final" },
    ...(rsvp ? [{ kind: "rsvp" as const }] : []),
  ];
}

export const TICKET_NOTE = "An artistic wedding ticket, not a travel document.";

export type Ticket = {
  side: "a" | "b"; title: string; passenger: string; flight: string;
  from: string; to: string; date: string; time: string; seat: string; gate: string; serial: string;
};

/** A stable 6-digit serial from the invitation id, so the same invitation always shows the same number. */
export function serial(seed: string, side: string) {
  let h = 2166136261;
  for (const c of seed + side) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return String((h >>> 0) % 1_000_000).padStart(6, "0");
}

export function tickets(inv: Invitation, date: string, time: string): Ticket[] {
  const base = { from: "SINGLE LIFE", to: "FOREVER TOGETHER", date, time, seat: "SOULMATE", gate: "CELEBRATION" };
  return [
    { ...base, side: "a", title: "THE BRIDE'S JOURNEY", passenger: inv.nameA || "Bride", flight: "LOVE-001", serial: `FA-${serial(inv.id, "a")}` },
    { ...base, side: "b", title: "THE GROOM'S JOURNEY", passenger: inv.nameB || "Groom", flight: "LOVE-002", serial: `FA-${serial(inv.id, "b")}` },
  ];
}

/** Decorative barcode: bar widths (1–3) from the serial. Not a scannable code. */
export function bars(code: string, n = 44) {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(1 + ((code.charCodeAt(i % code.length) * (i + 7)) % 3));
  return out;
}

type Colors = { paper: string; ink: string; muted: string; accent: string; gold: string };

/** Both tickets on one PNG (1080 px wide), drawn on the phone. Returns a data URL. */
export function drawTickets(list: Ticket[], c: Colors): string {
  const W = 1080, TH = 520, GAP = 40, PAD = 40;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = PAD * 2 + TH * list.length + GAP * (list.length - 1);
  const x = canvas.getContext("2d")!;
  x.fillStyle = "#0f1a3a"; x.fillRect(0, 0, canvas.width, canvas.height);
  list.forEach((t, k) => {
    const top = PAD + k * (TH + GAP), left = PAD, w = W - PAD * 2, stubX = left + w * 0.72;
    x.fillStyle = c.paper; x.beginPath(); x.roundRect(left, top, w, TH, 28); x.fill();
    x.fillStyle = c.accent; x.beginPath(); x.roundRect(left, top, w, 96, [28, 28, 0, 0]); x.fill();
    x.fillStyle = c.gold; x.font = "600 34px Cinzel, Georgia, serif"; x.textBaseline = "middle";
    x.fillText("✈ FOREVER AIRWAYS", left + 36, top + 48);
    x.textAlign = "right"; x.font = "700 26px 'Space Mono', monospace"; x.fillText("BOARDING PASS", left + w - 36, top + 48); x.textAlign = "left";
    // Perforation between the pass and the stub.
    x.fillStyle = "#0f1a3a";
    for (let y = top + 110; y < top + TH - 10; y += 22) { x.beginPath(); x.arc(stubX, y, 5, 0, Math.PI * 2); x.fill(); }
    const label = (s: string, lx: number, ly: number) => { x.fillStyle = c.muted; x.font = "700 18px 'Space Mono', monospace"; x.fillText(s, lx, ly); };
    const value = (s: string, lx: number, ly: number, size = 30, maxW = 360) => {
      x.fillStyle = c.ink; x.font = `700 ${size}px 'Space Mono', monospace`;
      while (x.measureText(s).width > maxW && size > 16) { size -= 2; x.font = `700 ${size}px 'Space Mono', monospace`; }
      x.fillText(s, lx, ly);
    };
    x.fillStyle = c.accent; x.font = "600 30px Cinzel, Georgia, serif"; x.fillText(t.title, left + 36, top + 140);
    label("PASSENGER", left + 36, top + 190); value(t.passenger.toUpperCase(), left + 36, top + 226, 34, stubX - left - 72);
    label("FROM", left + 36, top + 280); value(t.from, left + 36, top + 314, 26, 300);
    label("TO", left + 360, top + 280); value(t.to, left + 360, top + 314, 26, stubX - left - 400);
    label("FLIGHT", left + 36, top + 368); value(t.flight, left + 36, top + 402, 26);
    label("DATE", left + 240, top + 368); value(t.date, left + 240, top + 402, 26, 230);
    label("BOARDING", left + 500, top + 368); value(t.time, left + 500, top + 402, 26, 200);
    label("SEAT", stubX + 30, top + 140); value(t.seat, stubX + 30, top + 176, 24, w - (stubX - left) - 60);
    label("GATE", stubX + 30, top + 230); value(t.gate, stubX + 30, top + 266, 24, w - (stubX - left) - 60);
    label("NO.", stubX + 30, top + 320); value(t.serial, stubX + 30, top + 356, 24);
    // Decorative barcode on the stub.
    let bx = stubX + 30; x.fillStyle = c.ink;
    for (const b of bars(t.serial, 30)) { x.fillRect(bx, top + 390, b * 2, 70); bx += b * 2 + 3; }
    x.fillStyle = c.muted; x.font = "italic 18px Georgia, serif"; x.fillText(TICKET_NOTE, left + 36, top + TH - 34);
  });
  return canvas.toDataURL("image/png");
}
