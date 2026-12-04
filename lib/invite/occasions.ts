import type { OccasionId } from "./types";

// Occasions in the studio. "ready: false" ones are shown as "coming soon" until they get templates.
export type Occasion = { id: OccasionId; en: string; hi: string; emoji: string; ready: boolean };

export const OCCASIONS: Occasion[] = [
  { id: "wedding", en: "Wedding", hi: "शादी", emoji: "💍", ready: true },
  { id: "birthday", en: "Birthday", hi: "जन्मदिन", emoji: "🎂", ready: true },
  { id: "anniversary", en: "Anniversary", hi: "सालगिरह", emoji: "💞", ready: false },
  { id: "engagement", en: "Engagement", hi: "सगाई", emoji: "💫", ready: false },
  { id: "baby", en: "Welcome Baby", hi: "गोद भराई", emoji: "🍼", ready: false },
  { id: "griha", en: "Griha Pravesh", hi: "गृह प्रवेश", emoji: "🏡", ready: false },
];

export const occasionById = (id: string) => OCCASIONS.find((o) => o.id === id);

/** Ready-made functions an organiser can add with one tap (they can rename them after). */
export const FUNCTION_PRESETS: Record<string, string[]> = {
  wedding: ["Engagement", "Haldi", "Mehndi", "Sangeet", "Chooda Ceremony", "Baraat & Pheras", "Reception"],
  birthday: ["Cake cutting", "Dinner", "Games & music"],
};
