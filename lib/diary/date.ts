import type { DiaryPage } from "./types";

// The date rule (founder, 26 Dec 2026: "जब भी कोई लिखने लगे तो उस दिन का डेट रिमेंबर करके खुद वेबसाइट मार्क कर दे").
// Always the phone's own local date (never toISOString, which is UTC and wrong in India before 5:30 am).

export const localIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
export const fromIso = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };

/** Called when a word or photo goes on the page. The first time stamps the date; a later day adds an "edited" note. */
export function markStarted(p: DiaryPage, now = new Date()): DiaryPage {
  const today = localIso(now);
  if (!p.day) return { ...p, day: today, started: hhmm(now) };
  if (p.day !== today && p.edited !== today) return { ...p, edited: today };
  return p;
}

/** Opening the diary on a new day lands on a fresh page; an empty last page is reused. */
export const needsFreshPage = (last: DiaryPage | undefined, now = new Date()) =>
  !!last && !!last.day && last.day !== localIso(now);

const fmt = (d: Date, loc: string, o: Intl.DateTimeFormatOptions) => { try { return new Intl.DateTimeFormat(loc, o).format(d); } catch { return d.toDateString(); } };
const LONG: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
export const dateHi = (iso: string) => fmt(fromIso(iso), "hi-IN", LONG);
export const dateEn = (iso: string) => fmt(fromIso(iso), "en-IN", LONG);
export const dayMonthHi = (iso: string) => fmt(fromIso(iso), "hi-IN", { day: "numeric", month: "long" });
