// Site visitor counter (founder, 25 Dec 2026; migration 0021). Live site only (dilowish.com); the phone build counts
// nothing. Counts only: the server gets "a page was opened" and, on this browser's first page of the day, how many days
// passed since its previous visit. It never gets an id, a name or the page. This browser keeps just one date.
import { authEnabled, publicRpc } from "@/lib/auth";

const LAST = "dilo-visit-last"; // the India date of this browser's last counted visit, e.g. "2026-12-25"
const OFF = "dilo-visit-off"; // "1" on a DILO admin's phone or browser: never counted, even signed out
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|telegram/i;

/** Today's date in India, as YYYY-MM-DD (the server counts in India time too). */
export const indiaDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);

/** Days between two YYYY-MM-DD dates, 1 … 31 (31 = 31 or more, or no earlier visit). */
export function gapDays(last: string | null, today: string): number {
  if (!last || !/^\d{4}-\d{2}-\d{2}$/.test(last)) return 31;
  const days = Math.round((Date.parse(today) - Date.parse(last)) / 86_400_000);
  return days >= 1 && days <= 31 ? days : 31;
}

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: fine */ } };

let countedThisLoad = false; // when storage is blocked, count the visitor once per page load

/** True on a phone or browser that must not be counted (a DILO admin's, or a robot). */
export function notCounted(): boolean {
  if (read(OFF) === "1") return true;
  if (typeof navigator === "undefined") return true;
  return navigator.webdriver === true || BOT.test(navigator.userAgent);
}

/** Called for every page opened on the live site. Never throws and never slows the page. */
export async function countVisit(): Promise<void> {
  if (!authEnabled() || notCounted()) return;
  const today = indiaDay();
  const last = read(LAST);
  let gap: number | null = null;
  if (last !== today && !(countedThisLoad && last === null)) {
    gap = gapDays(last, today);
    write(LAST, today);
    countedThisLoad = true;
  }
  await publicRpc("record_visit", { p_gap: gap }).catch(() => undefined);
}

/** On the Admin page, once the server says this person is a DILO admin: this phone or browser stops being counted. */
export const stopCountingThisDevice = () => write(OFF, "1");
export const thisDeviceCounted = () => read(OFF) !== "1";
