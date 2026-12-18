// DILO DreamLive · सपनों की दीवार — a private dream board (plan: docs/DREAMLIVE_PLAN.md, decisions T23).
// Personal and private: this is NOT a community Dream Wish and never asks anyone for money.
// Manifestation here means visualisation and goal-setting, never a guarantee.

export type DreamStatus = "active" | "paused" | "achieved" | "archived";
export type DreamStep = { id: string; title: string; done: boolean };
/** `photo` = IndexedDB key of the real-life photo; `shareStory` = put the story on the share card (off by default). */
export type Achievement = { story: string; photo: string; shareStory: boolean };

export type Dream = {
  id: string;
  category: string; // a CATEGORIES id, or "custom"
  customCategory: string; // the user's own category name when category === "custom"
  title: string;
  why: string;
  targetDate: string; // YYYY-MM-DD or ""
  targetTime: string; // HH:MM or ""
  timezone: string; // IANA, e.g. "Asia/Kolkata"
  /** Optional estimated amount in rupees. Private: never shown on a wallpaper or the dashboard card. */
  amount: string;
  affirmation: string;
  /** Photos live in IndexedDB on this phone; these are their keys ("" = none). */
  photo: string;
  personalPhoto: string;
  milestones: DreamStep[];
  actions: DreamStep[];
  progress: number; // 0–100
  status: DreamStatus;
  /** Show this dream in the wallpaper rotation (used by the wallpaper steps that come next). */
  onWallpaper: boolean;
  achievedOn: string; // YYYY-MM-DD or ""
  sort: number;
  /** Filled in when the dream comes true (achievement gallery). Private unless the user shares the card. */
  achievement?: Achievement;
  /** The chosen wallpaper look (lib/dreamlive/render.ts). Missing = Auto layout. */
  wall?: import("./render").Wall;
  version: number; // bumps on every save (the wallpaper manifest uses it later)
  createdAt: string;
  updatedAt: string;
};

export const CATEGORIES = [
  { id: "home", en: "Dream Home", hi: "सपनों का घर", icon: "🏡" },
  { id: "car", en: "Dream Car", hi: "सपनों की गाड़ी", icon: "🚗" },
  { id: "business", en: "Dream Business", hi: "अपना business", icon: "🏢" },
  { id: "freedom", en: "Financial Freedom", hi: "आर्थिक आज़ादी", icon: "🗝️" },
  { id: "career", en: "Career", hi: "करियर", icon: "📈" },
  { id: "education", en: "Education", hi: "पढ़ाई", icon: "🎓" },
  { id: "travel", en: "International Travel", hi: "विदेश यात्रा", icon: "✈️" },
  { id: "family", en: "Family Happiness", hi: "परिवार की ख़ुशी", icon: "👨‍👩‍👧" },
  { id: "relationships", en: "Relationships", hi: "रिश्ते", icon: "💞" },
  { id: "health", en: "Health & Fitness", hi: "सेहत", icon: "💪" },
  { id: "spiritual", en: "Spiritual Growth", hi: "आध्यात्मिक विकास", icon: "🪔" },
  { id: "lifestyle", en: "Lifestyle", hi: "जीवनशैली", icon: "🌴" },
  { id: "growth", en: "Personal Development", hi: "ख़ुद को बेहतर बनाना", icon: "🌱" },
  { id: "giving", en: "Social Contribution", hi: "समाज सेवा", icon: "🤝" },
  { id: "retirement", en: "Retirement", hi: "सुकून भरा रिटायरमेंट", icon: "🌅" },
  { id: "custom", en: "My own", hi: "मेरी अपनी", icon: "✨" },
] as const;

export const LIMITS = { story: 1000, dreams: 50, title: 80, why: 400, affirmation: 160, custom: 40, step: 80, steps: 20, amount: 13 };

export function categoryLabel(d: Pick<Dream, "category" | "customCategory">) {
  if (d.category === "custom") return { en: d.customCategory.trim() || "My own", hi: "", icon: "✨" };
  const c = CATEGORIES.find((x) => x.id === d.category);
  return c ? { en: c.en, hi: c.hi, icon: c.icon } : { en: "Dream", hi: "", icon: "✨" };
}

/** Today's date (YYYY-MM-DD) in a time zone. */
export function todayIn(timezone: string, now = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  }
}

/** Whole days between two YYYY-MM-DD dates (b − a). */
export const daysBetween = (a: string, b: string) => {
  const day = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return Math.round((day(b) - day(a)) / 86_400_000);
};

export type Countdown = { state: "none" | "future" | "today" | "passed"; days: number };

/** Whole days from today (in the dream's time zone) to the target date. */
export function countdown(d: Pick<Dream, "targetDate" | "timezone">, now = new Date()): Countdown {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.targetDate)) return { state: "none", days: 0 };
  const day = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  const days = Math.round((day(d.targetDate) - day(todayIn(d.timezone, now))) / 86_400_000);
  return { state: days > 0 ? "future" : days === 0 ? "today" : "passed", days: Math.abs(days) };
}

export const localZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";

export const fmtDreamDate = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "";

export const fmtDreamTime = (t: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

/** A one-tap affirmation in the user's own words (they can edit it). */
export const suggestAffirmation = (title: string) =>
  title.trim() ? `Every day I take one more step toward ${title.trim().replace(/^my\s+/i, "my ")}.` : "Every day I take one more step toward my dream.";
