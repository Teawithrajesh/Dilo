// Birthdays: day and month only (no year — age is personal). Optional, and shared with a person's
// communities only if they turn it on. Demo: kept on this device only.
export type Birthday = { d: number; m: number }; // m: 1–12

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function validBirthday(b: unknown): b is Birthday {
  if (!b || typeof b !== "object") return false;
  const { d, m } = b as Birthday;
  return Number.isInteger(m) && m >= 1 && m <= 12 && Number.isInteger(d) && d >= 1 && d <= DAYS_IN[m - 1];
}

/** True on the person's birthday (local date). People born on 29 Feb are wished on 28 Feb in other years. */
export function isBirthdayToday(b: Birthday | undefined, now = new Date()) {
  if (!b || !validBirthday(b)) return false;
  const d = now.getDate(), m = now.getMonth() + 1;
  if (b.m === m && b.d === d) return true;
  const leap = new Date(now.getFullYear(), 1, 29).getDate() === 29;
  return b.m === 2 && b.d === 29 && !leap && m === 2 && d === 28;
}

export const birthdayLabel = (b: Birthday) => `${b.d} ${MONTHS[b.m - 1]}`;
export const todayKey = (now = new Date()) => `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

/** Lines DILO sends on a birthday (Hindi + English). */
export const birthdayLines: { hi: string; en: string }[] = [
  { hi: "आपका हर सपना पूरा हो, और हर दिन अपनों से भरा हो।", en: "May every dream come true, and every day be full of the people you love." },
  { hi: "आज का दिन आपका है। मुस्कुराइए, आप बहुतों की खुशी की वजह हैं।", en: "Today is yours. Smile — you are the reason many people smile." },
  { hi: "नया साल, नए सपने, और वही अपनों का साथ।", en: "A new year, new dreams, and the same people by your side." },
  { hi: "जो सपना दिल में है, उसे इस साल ज़रूर लिखिए। अपने साथ हैं।", en: "Write down the dream in your heart this year. Your people are with you." },
];
