// Builds the family calendar: celebrations in my communities, shared birthdays, and my own reminders.
import type { Reminder } from "./reminders";

export type CalItem = { kind: "event" | "birthday" | "reminder"; date: string; title: string; href?: string; id: string; mine?: boolean };
type Ev = { id: string; title: string; date: string };
type Bd = { personId: string; name: string; d: number; m: number; mine: boolean };

const pad = (n: number) => String(n).padStart(2, "0");
export const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();
/** A yearly day in a given year (29 Feb → 28 Feb in non-leap years). */
const yearly = (y: number, m: number, d: number) => iso(y, m, Math.min(d, daysIn(y, m)));

export function itemsBetween(from: string, to: string, events: Ev[], birthdays: Bd[], reminders: Reminder[]): CalItem[] {
  const out: CalItem[] = [];
  for (const e of events) if (e.date >= from && e.date <= to) out.push({ kind: "event", date: e.date, title: e.title, href: `/event/?id=${e.id}`, id: `e-${e.id}` });
  const y0 = Number(from.slice(0, 4)), y1 = Number(to.slice(0, 4));
  for (let y = y0; y <= y1; y++) {
    for (const b of birthdays) {
      const date = yearly(y, b.m, b.d);
      if (date >= from && date <= to) out.push({ kind: "birthday", date, title: b.mine ? "🎂 मेरा जन्मदिन" : `🎂 ${b.name} का जन्मदिन`, id: `b-${b.personId}-${y}`, mine: b.mine });
    }
    for (const r of reminders) {
      const [ry, rm, rd] = r.date.split("-").map(Number);
      const date = r.yearly ? yearly(y, rm, rd) : r.date;
      if (!r.yearly && y !== ry) continue;
      if (date >= from && date <= to) out.push({ kind: "reminder", date, title: r.title, id: `r-${r.id}-${y}` });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));
}

export const todayIso = (now = new Date()) => iso(now.getFullYear(), now.getMonth() + 1, now.getDate());
export function addDays(isoDate: string, n: number) { const d = new Date(isoDate + "T00:00:00"); d.setDate(d.getDate() + n); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
export const monthDays = daysIn;
export function whenLabel(date: string, today: string) {
  if (date === today) return "आज";
  if (date === addDays(today, 1)) return "कल";
  const diff = Math.round((new Date(date + "T00:00:00").getTime() - new Date(today + "T00:00:00").getTime()) / 86_400_000);
  const nice = new Date(date + "T00:00:00").toLocaleDateString("hi-IN", { day: "numeric", month: "short" });
  return diff > 0 && diff <= 30 ? `${nice} · ${diff} दिन में` : nice;
}
