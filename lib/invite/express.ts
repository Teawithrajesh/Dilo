// Shaadi Express: pure helpers (page list, station names, ticket data, the ticket PNG).
// A playful wedding ticket. Never a real railway ticket: no railway's name, logo or colours, and the
// ticket says so.
import { bars, serial } from "./passport";
import type { Invitation } from "./types";

export type ExpressPage =
  | { kind: "ticket" } | { kind: "station"; index: number } | { kind: "route" }
  | { kind: "destination" } | { kind: "final" } | { kind: "rsvp" };

/** Pages after the cover: the ticket, one station per function, the route, destination, final, RSVP (if on). */
export function expressPages(inv: Invitation, rsvp: boolean): ExpressPage[] {
  return [
    { kind: "ticket" },
    ...inv.events.map((_, index) => ({ kind: "station" as const, index })),
    ...(inv.events.length > 1 ? [{ kind: "route" as const }] : []),
    { kind: "destination" }, { kind: "final" },
    ...(rsvp ? [{ kind: "rsvp" as const }] : []),
  ];
}

export const EXPRESS_NOTE = "A wedding ticket, not a railway ticket.";

// Hindi names only for words we are sure of; anything else shows in English only (no guessed spellings).
const HI: Record<string, string> = {
  haldi: "हल्दी", mehendi: "मेहंदी", mehndi: "मेहंदी", sangeet: "संगीत", wedding: "शादी", shaadi: "शादी",
  reception: "रिसेप्शन", engagement: "सगाई", sagai: "सगाई", nikah: "निकाह", walima: "वलीमा", baraat: "बारात",
  pheras: "फेरे", cocktail: "कॉकटेल", puja: "पूजा", tilak: "तिलक", jaago: "जागो", "anand karaj": "आनंद कारज",
};
const SUFFIX = [["Junction", "जंक्शन"], ["Nagar", "नगर"], ["Central", "सेंट्रल"]] as const;

/** "Haldi" → { en: "Haldi Junction", hi: "हल्दी जंक्शन" }. The last stop is always the Terminal. */
export function stationName(event: string, index: number, total: number) {
  const base = (event || "Function").trim();
  const [en, hi] = index === total - 1 && total > 1 ? ["Terminal", "टर्मिनल"] : SUFFIX[index % SUFFIX.length];
  const key = base.toLowerCase().replace(/\s+(night|ceremony|party|evening|function)$/, "");
  const hiBase = HI[key];
  return { en: `${base} ${en}`, hi: hiBase ? `${hiBase} ${hi}` : "" };
}

/** Train number from the wedding date: 14 Feb → "1402". */
export const trainNo = (date: string) => (date ? `${date.slice(8, 10)}${date.slice(5, 7)}` : "1402");

/** A stable 10-digit PNR for this invitation (same invitation, same PNR). */
export const pnr = (inv: Invitation) => `${serial(inv.id || `${inv.nameA}|${inv.nameB}`, "pnr")}${serial(inv.id || inv.nameA, "x").slice(0, 4)}`;

export type ExpressTicket = {
  pnr: string; train: string; passenger: string; coach: string; berth: string; klass: string;
  from: string; to: string; date: string; time: string;
};

export function expressTicket(inv: Invitation, passenger: string, date: string, time: string): ExpressTicket {
  return {
    pnr: pnr(inv), train: trainNo(inv.date), passenger, coach: "LOVE", berth: "SOULMATE", klass: "FOREVER",
    from: "SINGLE LIFE", to: "FOREVER TOGETHER", date, time,
  };
}

type Colors = { paper: string; ink: string; muted: string; accent: string; gold: string };

/** The ticket as a 1080 px PNG, drawn on the phone. Returns a data URL. */
export function drawExpressTicket(t: ExpressTicket, names: string, c: Colors): string {
  const W = 1080, H = 640, P = 40;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext("2d")!;
  x.fillStyle = "#0f1a3a"; x.fillRect(0, 0, W, H);
  const left = P, top = P, w = W - P * 2, h = H - P * 2, stubX = left + w * 0.74;
  x.fillStyle = c.paper; x.beginPath(); x.roundRect(left, top, w, h, 26); x.fill();
  x.fillStyle = c.accent; x.beginPath(); x.roundRect(left, top, w, 100, [26, 26, 0, 0]); x.fill();
  x.textBaseline = "middle";
  x.fillStyle = c.gold; x.font = "700 38px Cinzel, Georgia, serif"; x.fillText("SHAADI EXPRESS", left + 36, top + 50);
  x.textAlign = "right"; x.font = "700 26px 'Space Mono', monospace"; x.fillText(`TRAIN NO. ${t.train}`, left + w - 36, top + 50); x.textAlign = "left";
  x.fillStyle = "#0f1a3a";
  for (let y = top + 116; y < top + h - 10; y += 22) { x.beginPath(); x.arc(stubX, y, 5, 0, Math.PI * 2); x.fill(); }
  const label = (s: string, lx: number, ly: number) => { x.fillStyle = c.muted; x.font = "700 18px 'Space Mono', monospace"; x.fillText(s, lx, ly); };
  const value = (s: string, lx: number, ly: number, size = 28, maxW = 320) => {
    x.fillStyle = c.ink; x.font = `700 ${size}px 'Space Mono', monospace`;
    while (x.measureText(s).width > maxW && size > 14) { size -= 2; x.font = `700 ${size}px 'Space Mono', monospace`; }
    x.fillText(s, lx, ly);
  };
  x.fillStyle = c.accent; x.font = "600 34px Cinzel, Georgia, serif";
  const n = names.toUpperCase(); let size = 34;
  while (x.measureText(n).width > stubX - left - 72 && size > 18) { size -= 2; x.font = `600 ${size}px Cinzel, Georgia, serif`; }
  x.fillText(n, left + 36, top + 146);
  label("PASSENGER", left + 36, top + 200); value(t.passenger.toUpperCase(), left + 36, top + 234, 30, stubX - left - 72);
  label("FROM", left + 36, top + 290); value(t.from, left + 36, top + 324, 26, 280);
  label("TO", left + 340, top + 290); value(t.to, left + 340, top + 324, 26, stubX - left - 380);
  label("DATE", left + 36, top + 380); value(t.date, left + 36, top + 414, 26, 260);
  label("DEPARTS", left + 340, top + 380); value(t.time, left + 340, top + 414, 26, 200);
  label("COACH", stubX + 30, top + 146); value(t.coach, stubX + 30, top + 180, 26, w - (stubX - left) - 60);
  label("BERTH", stubX + 30, top + 232); value(t.berth, stubX + 30, top + 266, 22, w - (stubX - left) - 60);
  label("CLASS", stubX + 30, top + 318); value(t.klass, stubX + 30, top + 352, 22, w - (stubX - left) - 60);
  label("PNR", left + 36, top + 470); value(t.pnr, left + 36, top + 504, 28, 320);
  let bx = stubX + 30; x.fillStyle = c.ink;
  for (const b of bars(t.pnr, 30)) { x.fillRect(bx, top + 400, b * 2, 80); bx += b * 2 + 3; }
  x.fillStyle = c.muted; x.font = "italic 18px Georgia, serif"; x.fillText(EXPRESS_NOTE, left + 340, top + 504);
  return canvas.toDataURL("image/png");
}
