import { findPaymentDetails } from "@/lib/paymentGuard";
import { categoryById, CATEGORIES } from "./categories";
import { BIZ_TEMPLATES, bizTemplateById } from "./templates";
import type { BizInvite, LabelLang } from "./types";

// Words, dates, sample content, limits and checks for business invitations.

export const LIMITS = {
  name: 60, greeting: 30, line: 80, message: 240, kind: 50, title: 80, purpose: 140, venueName: 80, address: 160, city: 60,
  map: 300, about: 200, hostName: 60, org: 80, role: 60, phone: 20, personName: 60, caption: 80, dress: 60, rsvp: 120,
  notes: 240, more: 240, amountLabel: 40, amountValue: 9, numberFormat: 30, manual: 12,
} as const;

const L = {
  date: ["Date", "दिनांक"], time: ["Time", "समय"], venue: ["Venue", "स्थान"], arrival: ["Guest arrival", "आगमन"],
  meeting: ["Meeting", "मीटिंग"], tea: ["Tea & refreshments", "चाय-नाश्ता"], lunch: ["Lunch", "दोपहर का भोजन"],
  dinner: ["Dinner", "रात्रि भोज"], speaker: ["Speaker", "वक्ता"], chief: ["Chief Guest", "मुख्य अतिथि"],
  host: ["Hosted by", "आयोजक"], dress: ["Dress code", "ड्रेस कोड"], rsvp: ["RSVP", "कृपया सूचित करें"],
  notes: ["Please note", "विशेष निर्देश"], map: ["Scan for location", "लोकेशन के लिए स्कैन करें"],
  schedule: ["Schedule", "कार्यक्रम"], contact: ["Contact", "संपर्क"], about: ["About the venue", "स्थान के बारे में"],
} as const;
export type LabelKey = keyof typeof L;

export function label(key: LabelKey, lang: LabelLang): string {
  const [en, hi] = L[key];
  return lang === "en" ? en : lang === "hi" ? hi : `${en} · ${hi}`;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_HI = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];

/** "2027-03-13" → "Saturday, 13 March 2027" (Hindi labels: "शनिवार, 13 मार्च 2027"). Empty or bad → "". */
export function fmtDate(iso: string, lang: LabelLang = "en"): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getMonth() !== Number(m[2]) - 1) return "";
  return lang === "hi"
    ? `${DAYS_HI[d.getDay()]}, ${d.getDate()} ${MONTHS_HI[d.getMonth()]} ${d.getFullYear()}`
    : `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "13:05" → "1:05 PM". Empty or bad → "". */
export function fmtTime(t: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || "");
  if (!m) return "";
  const h = Number(m[1]), min = m[2];
  if (h > 23 || Number(min) > 59) return "";
  return `${h % 12 === 0 ? 12 : h % 12}:${min} ${h < 12 ? "AM" : "PM"}`;
}

export function timeRange(start: string, end: string): string {
  const a = fmtTime(start), b = fmtTime(end);
  return a && b ? `${a} – ${b}` : a || (b ? `Until ${b}` : "");
}

/** Digits only → "₹1,00,000" (Indian grouping). Empty → "". */
export function fmtAmount(value: string): string {
  const digits = (value || "").replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!digits) return "";
  return "₹" + Number(digits).toLocaleString("en-IN");
}

/** Most guests one invitation can have (one design → many personalised copies). */
export const MAX_GUESTS = 300;

/** The invitation number at `offset` from the start (0 = the first number, used on the main card), or "" when
 *  numbering is off. A guest's own `manual` number wins. */
export function inviteNumber(inv: BizInvite, offset = 0, manual?: string): string {
  const n = inv.numbering;
  if (!n.on) return "";
  const value = (manual ?? (n.mode === "manual" ? n.manual : "")).trim() || String(Math.max(0, n.start) + offset).padStart(3, "0");
  const fmt = n.format.includes("{n}") ? n.format : "INVITE NO. {n}";
  return fmt.replace("{n}", value);
}

export const newBizId = () => `biz-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function inDays(days: number) {
  const d = new Date(Date.now() + days * 864e5);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A new invitation with the category's sample wording. Sample names are placeholders the organiser replaces. */
export function newBizInvite(templateId: string, categoryId = "custom"): BizInvite {
  const t = bizTemplateById(templateId) ?? BIZ_TEMPLATES[0];
  const c = categoryById(categoryId) ?? CATEGORIES[CATEGORIES.length - 1];
  const now = new Date().toISOString();
  return {
    kind: "biz", v: 1, id: newBizId(), template: t.id, category: c.id, format: "portrait",
    recipient: { name: "Mr. Arjun Mehta", greeting: "Dear", line: c.sample.line, message: "" },
    event: { kind: c.eyebrow, title: c.sample.title, purpose: c.sample.purpose, date: inDays(30), arrival: "09:30", start: "10:00", end: "13:00", tea: "11:30", lunch: "13:00", dinner: "" },
    venue: { name: "The Grand Ballroom, Hotel Aurum", address: "12 Residency Road", city: "Jaipur, Rajasthan", map: "", about: "" },
    host: { name: "Ananya Kapoor", org: "Kapoor Ventures", role: "Founder & Director", phone: "" },
    speaker: { name: "Dr. Vikram Rao", role: "Keynote Speaker", org: "Growth Academy" },
    chief: { name: "Shri R. K. Malhotra", role: "Chairman", org: "Malhotra Group" },
    extra: { caption: "" },
    more: { dress: "Business formal", rsvp: "Please confirm your presence", notes: "", message: "" },
    numbering: { on: false, mode: "auto", start: 1, manual: "", format: "INVITE NO. {n}", position: "top-right" },
    amount: { label: "Expected contribution", value: "" },
    recipients: [],
    style: { palette: t.palettes[0].id, background: t.backgrounds[0].id, ornament: t.ornaments[0].id, spacing: "balanced", labels: "en", qr: true, text: {} },
    rev: 1, history: [{ at: now, what: "Created" }],
    createdAt: now, updatedAt: now,
  };
}

/** The design choices of a template, as it was made (used by "Reset to the original design"). */
export function originalStyle(templateId: string): BizInvite["style"] {
  const t = bizTemplateById(templateId) ?? BIZ_TEMPLATES[0];
  return { palette: t.palettes[0].id, background: t.backgrounds[0].id, ornament: t.ornaments[0].id, spacing: "balanced", labels: "en", qr: true, text: {} };
}

export type Problem = { field: string; message: string };

const BANNED_AMOUNT_WORDS = /\b(paid|payment\s*received|received|pay\s*now|deposit(ed)?|refund)\b/i;

/** What must be fixed before the invitation can be downloaded or shared. Same text rules as the rest of DILO. */
export function problems(inv: BizInvite): Problem[] {
  const out: Problem[] = [];
  const texts: [string, string][] = [
    ["recipient.name", inv.recipient.name], ["recipient.greeting", inv.recipient.greeting], ["recipient.line", inv.recipient.line],
    ["recipient.message", inv.recipient.message], ["event.kind", inv.event.kind], ["event.title", inv.event.title], ["event.purpose", inv.event.purpose],
    ["venue.name", inv.venue.name], ["venue.address", inv.venue.address], ["venue.city", inv.venue.city], ["venue.about", inv.venue.about],
    ["host.name", inv.host.name], ["host.org", inv.host.org], ["host.role", inv.host.role],
    ["speaker.name", inv.speaker.name], ["speaker.role", inv.speaker.role], ["speaker.org", inv.speaker.org],
    ["chief.name", inv.chief.name], ["chief.role", inv.chief.role], ["chief.org", inv.chief.org], ["extra.caption", inv.extra.caption],
    ["more.dress", inv.more.dress], ["more.rsvp", inv.more.rsvp], ["more.notes", inv.more.notes], ["more.message", inv.more.message],
    ["amount.label", inv.amount.label], ["numbering.format", inv.numbering.format],
    ...inv.recipients.flatMap((r, i): [string, string][] => [[`recipients.${i}.name`, r.name], [`recipients.${i}.message`, r.message ?? ""]]),
  ];
  for (const [field, text] of texts) {
    const why = findPaymentDetails(text);
    if (why) out.push({ field, message: `Payment details (${why}) are not allowed on DILO. · पेमेंट की जानकारी नहीं डाल सकते।` });
  }
  if (inv.venue.map.trim() && !/^https:\/\/[^\s]+$/i.test(inv.venue.map.trim())) out.push({ field: "venue.map", message: "The map link must start with https:// · मैप लिंक https:// से शुरू होना चाहिए।" });
  if (inv.host.phone.trim() && !/^\+?[0-9][0-9 -]{5,18}$/.test(inv.host.phone.trim())) out.push({ field: "host.phone", message: "Use only digits, spaces and + in the phone number." });
  if (inv.amount.value.trim() && !/^\d{1,9}$/.test(inv.amount.value.trim())) out.push({ field: "amount.value", message: "Amount: digits only (for example 500)." });
  if (BANNED_AMOUNT_WORDS.test(inv.amount.label)) out.push({ field: "amount.label", message: "DILO does not take payments, so the label cannot say paid or received. · DILO पैसे नहीं लेता।" });
  return out;
}

/** The problems that also keep an invitation out of the DILO account: the database refuses them too (migration 0020). */
export const cloudProblem = (inv: BizInvite): string | undefined =>
  problems(inv).find((p) => p.field.startsWith("amount.") || p.message.startsWith("Payment details"))?.message;
