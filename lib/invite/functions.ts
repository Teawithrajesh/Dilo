import type { Invitation, InviteEvent } from "./types";

// Each function (Haldi, Mehndi, Sangeet…) gets its own page with its own colour and mood (founder's rule T13).
// The theme is picked from the function's name; unknown names get a colour from the list.

export type FnTheme = { key: string; icon: string; hi: string; from: string; to: string; ink: string; soft: string; line: string };

const T = (key: string, icon: string, hi: string, from: string, to: string, ink: string, soft: string, line: string): FnTheme => ({ key, icon, hi, from, to, ink, soft, line });

const THEMES: [RegExp, FnTheme][] = [
  [/haldi|manjha|pithi|ubtan/i, T("haldi", "🌼", "हल्दी", "#ffd84d", "#f59e0b", "#3b2600", "#fff4c7", "हल्दी की रौनक में आपका साथ चाहिए")],
  [/mehndi|mehendi|henna/i, T("mehndi", "🌿", "मेहंदी", "#8bc34a", "#2e7d32", "#ffffff", "#e7f5dc", "हाथों में मेहंदी, दिल में ख़ुशियाँ")],
  [/sangeet|jaago|music|dj/i, T("sangeet", "🎶", "संगीत", "#9b6bff", "#4c1d95", "#ffffff", "#efe7ff", "नाच-गाने की शाम, आपके बिना अधूरी")],
  [/chooda|kaleer|chura/i, T("chooda", "❤️", "चूड़ा", "#ff6b81", "#b3122d", "#ffffff", "#ffe3e8", "चूड़े की रस्म, घर की रौनक")],
  [/engage|roka|sagai|ring/i, T("engagement", "💫", "सगाई", "#ff9ec4", "#c2185b", "#ffffff", "#ffe6f0", "दो परिवार, एक रिश्ता")],
  [/nikah/i, T("nikah", "🌙", "निकाह", "#2f9e7e", "#0d4a3c", "#ffffff", "#ddf2ea", "दुआओं के साये में एक नई शुरुआत")],
  [/walima|reception|dinner|party/i, T("reception", "✨", "रिसेप्शन", "#3b4fb8", "#141c52", "#ffffff", "#e4e8fb", "जश्न की शाम, आपके साथ")],
  [/baraat|phera|vivah|wedding|anand karaj|service|shaadi/i, T("wedding", "💍", "शादी", "#d63a4f", "#6e1424", "#ffffff", "#fbe3e6", "सात फेरे, सात वचन, एक जीवन")],
  [/cake|birthday/i, T("cake", "🎂", "केक", "#ff8fb3", "#d6336c", "#ffffff", "#ffe5ee", "केक कटेगा, आप ज़रूर आइए")],
  [/magic|game|play/i, T("games", "🎩", "खेल", "#22c3a6", "#0f766e", "#ffffff", "#d9f7f1", "खेल, जादू और ढेर सारी मस्ती")],
  [/welcome|drink/i, T("welcome", "🥂", "स्वागत", "#f0cd7a", "#8a6427", "#1a1206", "#fbf1d6", "स्वागत है, पधारिए")],
];
const FALLBACK = [
  T("f1", "🎉", "समारोह", "#ff8a5b", "#c2410c", "#ffffff", "#ffe8dc", "आपका आना हमारी ख़ुशी है"),
  T("f2", "🎉", "समारोह", "#38bdf8", "#0c4a6e", "#ffffff", "#e0f2fe", "आपका आना हमारी ख़ुशी है"),
  T("f3", "🎉", "समारोह", "#a78bfa", "#5b21b6", "#ffffff", "#ede9fe", "आपका आना हमारी ख़ुशी है"),
];

export function functionTheme(name: string, index: number): FnTheme {
  for (const [re, th] of THEMES) if (re.test(name)) return th;
  return FALLBACK[index % FALLBACK.length];
}

/** Directions for one function: its own place, near the main venue's address. */
export function functionDirections(inv: Invitation, e: InviteEvent) {
  const q = [e.place, inv.venueAddress || inv.venueName].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : "";
}

/** A calendar file (.ics) for one function, made on the phone. Empty if it has no date. */
export function functionCalendarFile(inv: Invitation, e: InviteEvent, title: string) {
  if (!e.date) return "";
  const [y, m, d] = e.date.split("-");
  const [hh, mm] = (e.time || "18:00").split(":");
  const start = `${y}${m}${d}T${hh}${mm}00`;
  const end = `${y}${m}${d}T${String(Math.min(23, Number(hh) + 3)).padStart(2, "0")}${mm}00`;
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DILO Wish//Invitation Studio//EN", "BEGIN:VEVENT",
    `UID:${inv.id}-${e.id}@dilowish.com`, `DTSTART;TZID=Asia/Kolkata:${start}`, `DTEND;TZID=Asia/Kolkata:${end}`,
    `SUMMARY:${esc(`${e.name || "Function"} · ${title}`)}`,
    `LOCATION:${esc([e.place, inv.venueAddress || inv.venueName].filter(Boolean).join(", "))}`,
    ...(e.dress ? [`DESCRIPTION:${esc(`Dress code: ${e.dress}`)}`] : []),
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
}
