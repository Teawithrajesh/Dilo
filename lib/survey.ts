// The DILO research survey (/survey/): 11 short questions about how families give group gifts today.
// Answers are short ids from these lists, so the database can check them and the founder can count them.
// Gift: the first 100 people who ask for it get 1000 Sparkles once DILO opens (Sparkles are not money).

export type Choice = { id: string; hi: string; en: string };
export type Question = { id: QuestionId; hi: string; en: string; multi: boolean; choices: Choice[]; skipIfNoGift?: boolean };
export type QuestionId = "had_group_gift" | "occasions" | "organiser" | "coordination" | "problems" | "pain" | "wishlist_feel" | "money_way" | "would_use" | "hard_times";

export const GIFT_SPARKLES = 1000;
export const GIFT_LIMIT = 100;
export const COMMENT_MAX = 1000;

export const QUESTIONS: Question[] = [
  { id: "had_group_gift", multi: false, hi: "पिछले 1 साल में आपके परिवार या दोस्तों में मिलकर gift देने वाला कोई मौका आया?", en: "In the last year, did your family or friends give a group gift?", choices: [
    { id: "1-2", hi: "हाँ, 1–2 बार", en: "Yes, 1–2 times" },
    { id: "3+", hi: "हाँ, 3 या ज़्यादा बार", en: "Yes, 3 or more times" },
    { id: "no", hi: "नहीं", en: "No" },
  ] },
  { id: "occasions", multi: true, skipIfNoGift: true, hi: "वो मौका क्या था?", en: "What was the occasion?", choices: [
    { id: "birthday", hi: "जन्मदिन", en: "Birthday" },
    { id: "engagement", hi: "सगाई", en: "Engagement" },
    { id: "wedding", hi: "शादी", en: "Wedding" },
    { id: "anniversary", hi: "सालगिरह", en: "Anniversary" },
    { id: "farewell", hi: "Retirement या farewell", en: "Retirement or farewell" },
    { id: "child", hi: "बच्चे का कोई मौका (मुंडन, admission…)", en: "A child's occasion" },
    { id: "other", hi: "दूसरा", en: "Something else" },
  ] },
  { id: "organiser", multi: false, skipIfNoGift: true, hi: "सब कुछ किसने सँभाला?", en: "Who organised it?", choices: [
    { id: "me", hi: "मैंने खुद", en: "I did" },
    { id: "sibling", hi: "भाई या बहन", en: "A brother or sister" },
    { id: "parent", hi: "मम्मी या पापा", en: "Mum or dad" },
    { id: "cousin_friend", hi: "कोई cousin या दोस्त", en: "A cousin or friend" },
    { id: "nobody", hi: "कोई एक तय नहीं था", en: "Nobody in particular" },
  ] },
  { id: "coordination", multi: true, skipIfNoGift: true, hi: "तालमेल कैसे हुआ?", en: "How did you coordinate?", choices: [
    { id: "whatsapp", hi: "WhatsApp group", en: "WhatsApp group" },
    { id: "calls", hi: "Phone calls", en: "Phone calls" },
    { id: "in_person", hi: "मिलकर बात की", en: "Talked in person" },
    { id: "sheet", hi: "Excel या diary में हिसाब", en: "A spreadsheet or diary" },
    { id: "none", hi: "कोई तरीका नहीं, जो हुआ सो हुआ", en: "No real plan" },
  ] },
  { id: "problems", multi: true, skipIfNoGift: true, hi: "सबसे बड़ी परेशानी क्या थी?", en: "What was the biggest problem?", choices: [
    { id: "unknown_wish", hi: "पता नहीं था कि उन्हें क्या चाहिए", en: "Didn't know what they wanted" },
    { id: "duplicates", hi: "एक जैसे gifts आ गए", en: "Duplicate gifts" },
    { id: "collecting", hi: "पैसे इकट्ठा करना मुश्किल था", en: "Collecting money was hard" },
    { id: "tracking", hi: "किसने कितना दिया, हिसाब नहीं रहा", en: "Lost track of who gave what" },
    { id: "lost_messages", hi: "WhatsApp पर बातें खो गईं", en: "Messages got lost on WhatsApp" },
    { id: "none", hi: "कोई परेशानी नहीं हुई", en: "No problem at all" },
  ] },
  { id: "pain", multi: false, skipIfNoGift: true, hi: "ये परेशानी कितनी बड़ी लगी?", en: "How painful was it?", choices: [
    { id: "1", hi: "😌 बिल्कुल नहीं", en: "Not at all" },
    { id: "2", hi: "🙂 थोड़ी", en: "A little" },
    { id: "3", hi: "😕 काफ़ी", en: "Quite a lot" },
    { id: "4", hi: "😫 बहुत ज़्यादा", en: "A lot" },
  ] },
  { id: "wishlist_feel", multi: false, hi: "अगर आपके अपनों की \"wish list\" पहले से पता हो, तो कैसा लगेगा?", en: "If you could see your loved one's wishlist in advance?", choices: [
    { id: "great", hi: "बहुत अच्छा, असली ज़रूरत पता चलेगी", en: "Great, I'd know what they really need" },
    { id: "ok", hi: "ठीक है", en: "It's okay" },
    { id: "awkward", hi: "अजीब लगेगा, gift माँगना अच्छा नहीं लगता", en: "Awkward, asking for gifts feels wrong" },
  ] },
  { id: "money_way", multi: false, hi: "पैसे देने का आपका सामान्य तरीका?", en: "How do you usually give money for a group gift?", choices: [
    { id: "upi", hi: "UPI", en: "UPI" },
    { id: "cash", hi: "Cash या लिफ़ाफ़ा", en: "Cash or envelope" },
    { id: "bank", hi: "Bank transfer", en: "Bank transfer" },
    { id: "buy_gift", hi: "पैसा नहीं, खुद gift खरीदते हैं", en: "No money, we buy a gift ourselves" },
  ] },
  { id: "would_use", multi: false, hi: "क्या आप ऐसा private app इस्तेमाल करेंगे जहाँ परिवार मिलकर सपना, wishlist और हिसाब एक जगह देखे?", en: "Would you use a private app where the family sees the dream, wishlist and record in one place?", choices: [
    { id: "yes", hi: "हाँ, ज़रूर", en: "Yes, definitely" },
    { id: "maybe", hi: "शायद, देखकर बताऊँगा", en: "Maybe, I'd like to see it first" },
    { id: "no", hi: "नहीं, WhatsApp काफ़ी है", en: "No, WhatsApp is enough" },
  ] },
  // Validates the "DILO Saath" idea (help in hard times). Not about gifts, so never skipped.
  { id: "hard_times", multi: false, hi: "जब परिवार में कोई मुश्किल आई (बीमारी, accident, नौकरी जाना), तो क्या मदद अपने-आप organise हुई?", en: "When your family faced a hard time (illness, accident, job loss), did help get organised on its own?", choices: [
    { id: "together", hi: "हाँ, सबने मिलकर संभाला", en: "Yes, everyone pitched in" },
    { id: "late", hi: "कुछ लोगों ने, पर देर से", en: "Some did, but late" },
    { id: "alone", hi: "नहीं, परिवार को खुद अकेले संभालना पड़ा", en: "No, the family managed alone" },
    { id: "never", hi: "ऐसा मौका नहीं आया", en: "It hasn't happened" },
  ] },
];

export type Answers = Partial<Record<QuestionId, string[]>>;

/** The questions this person sees: if there was no group gift, the questions about "that occasion" are skipped. */
export const visibleQuestions = (a: Answers) => QUESTIONS.filter((q) => !(q.skipIfNoGift && a.had_group_gift?.[0] === "no"));

const PHONE = /^(?:\+?91)?[6-9]\d{9}$/;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** A 10-digit Indian mobile number or an email. Returns the cleaned value, or null if it isn't one. */
export function cleanContact(raw: string): string | null {
  const t = raw.trim();
  const digits = t.replace(/[\s-]/g, "");
  if (PHONE.test(digits)) return digits.slice(-10);
  if (EMAIL.test(t) && t.length <= 254) return t.toLowerCase();
  return null;
}

/** The row sent to the database (or kept on this phone in the demo). Skipped questions are null. */
export function surveyRow(a: Answers, extra: { comment: string; otherOccasion: string; name: string; city: string; wantsGift: boolean; contact: string | null; version: string }) {
  const shown = new Set(visibleQuestions(a).map((q) => q.id));
  const one = (id: QuestionId) => (shown.has(id) ? a[id]?.[0] ?? null : null);
  const many = (id: QuestionId) => (shown.has(id) && a[id]?.length ? a[id]! : null);
  const occasions = many("occasions");
  return {
    had_group_gift: one("had_group_gift"),
    occasions,
    other_occasion: occasions?.includes("other") ? extra.otherOccasion.trim().slice(0, 60) || null : null,
    organiser: one("organiser"),
    coordination: many("coordination"),
    problems: many("problems"),
    pain: one("pain") ? Number(one("pain")) : null,
    wishlist_feel: one("wishlist_feel"),
    money_way: one("money_way"),
    would_use: one("would_use"),
    hard_times: one("hard_times"),
    comment: extra.comment.trim().slice(0, COMMENT_MAX) || null,
    name: extra.name.trim().slice(0, 60) || null,
    city: extra.city || null,
    wants_gift: extra.wantsGift,
    contact: extra.wantsGift ? extra.contact : null,
    consent_text_version: extra.version,
  };
}
export type SurveyRow = ReturnType<typeof surveyRow>;
