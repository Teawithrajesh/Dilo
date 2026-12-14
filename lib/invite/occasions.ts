import type { OccasionId } from "./types";

// Occasions in the studio. "ready: false" ones are shown as "coming soon" until they get templates.
export type Occasion = { id: OccasionId; en: string; hi: string; emoji: string; ready: boolean };

export const OCCASIONS: Occasion[] = [
  { id: "wedding", en: "Wedding", hi: "शादी", emoji: "💍", ready: true },
  { id: "birthday", en: "Birthday", hi: "जन्मदिन", emoji: "🎂", ready: true },
  { id: "anniversary", en: "Anniversary", hi: "सालगिरह", emoji: "💞", ready: false },
  { id: "engagement", en: "Engagement", hi: "सगाई", emoji: "💫", ready: true },
  { id: "baby", en: "Baby Shower", hi: "गोद भराई", emoji: "🍼", ready: true },
  { id: "griha", en: "Griha Pravesh", hi: "गृह प्रवेश", emoji: "🏡", ready: true },
];

export const occasionById = (id: string) => OCCASIONS.find((o) => o.id === id);

/** Ready-made functions an organiser can add with one tap (they can rename them after). */
export const FUNCTION_PRESETS: Record<string, string[]> = {
  wedding: ["Engagement", "Haldi", "Mehndi", "Sangeet", "Chooda Ceremony", "Baraat & Pheras", "Reception"],
  birthday: ["Cake cutting", "Dinner", "Games & music"],
  engagement: ["Roka", "Ring ceremony", "Dinner", "Dance night"],
  baby: ["Godh Bharai rasam", "Lunch", "Games"],
  griha: ["Vastu puja", "Havan", "Bhoj · lunch"],
};

/** Occasions with two names on the invitation (the second name field shows). */
export const isPair = (o: OccasionId) => o === "wedding" || o === "engagement" || o === "baby" || o === "anniversary";

/** The words that change with the occasion: [Hindi, English]. Wedding and birthday keep their old wording. */
export type Words = {
  pre: [string, string]; // cover line
  a: [string, string]; b: [string, string]; // name labels in the builder
  story: [string, string]; plan: [string, string];
  famA: [string, string]; famB: [string, string];
};
const W = (pre: [string, string], a: [string, string], b: [string, string], story: [string, string], plan: [string, string], famA: [string, string], famB: [string, string]): Words => ({ pre, a, b, story, plan, famA, famB });
export const WORDS: Record<OccasionId, Words> = {
  wedding: W(["शुभ विवाह", "A wedding invitation"], ["दुल्हन", "Bride's name"], ["दूल्हा", "Groom's name"], ["हमारी कहानी", "Our story"], ["शादी की रस्में", "The celebrations"], ["लड़की वाले", "Bride's family"], ["लड़के वाले", "Groom's family"]),
  birthday: W(["जन्मदिन", "A birthday invitation"], ["नाम", "Name"], ["", ""], ["यादों का सफ़र", "Memories"], ["कार्यक्रम", "Celebration plan"], ["परिवार", "Family"], ["", ""]),
  engagement: W(["सगाई", "An engagement invitation"], ["उनका नाम", "Her name"], ["उनका नाम", "His name"], ["हमारी कहानी", "How we met"], ["सगाई के कार्यक्रम", "The plan"], ["लड़की वाले", "Her family"], ["लड़के वाले", "His family"]),
  baby: W(["गोद भराई", "A baby shower"], ["होने वाली माँ", "Mom-to-be"], ["होने वाले पापा", "Dad-to-be"], ["इंतज़ार के पल", "Waiting for you"], ["कार्यक्रम", "The plan"], ["मायका", "Mom's family"], ["ससुराल", "Dad's family"]),
  griha: W(["गृह प्रवेश", "A housewarming"], ["परिवार का नाम", "Family name"], ["", ""], ["नया घर", "Our new home"], ["पूजा और भोज", "The plan"], ["परिवार", "Family"], ["", ""]),
  anniversary: W(["सालगिरह", "An anniversary"], ["नाम", "Name"], ["नाम", "Name"], ["हमारा सफ़र", "Our journey"], ["कार्यक्रम", "The plan"], ["परिवार", "Family"], ["परिवार", "Family"]),
};
