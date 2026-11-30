// 🔮 Daily horoscope — for fun and a positive start to the day, not advice.
// Based on the SUN SIGN from the person's birthday (day + month). A traditional Indian rashi usually
// needs the moon sign (birth time and place), which DILO does not ask for; the page says so.

export type Sign = { id: string; hi: string; en: string; symbol: string; from: [number, number]; to: [number, number] };

export const SIGNS: Sign[] = [
  { id: "aries", hi: "मेष", en: "Aries", symbol: "♈", from: [3, 21], to: [4, 19] },
  { id: "taurus", hi: "वृषभ", en: "Taurus", symbol: "♉", from: [4, 20], to: [5, 20] },
  { id: "gemini", hi: "मिथुन", en: "Gemini", symbol: "♊", from: [5, 21], to: [6, 20] },
  { id: "cancer", hi: "कर्क", en: "Cancer", symbol: "♋", from: [6, 21], to: [7, 22] },
  { id: "leo", hi: "सिंह", en: "Leo", symbol: "♌", from: [7, 23], to: [8, 22] },
  { id: "virgo", hi: "कन्या", en: "Virgo", symbol: "♍", from: [8, 23], to: [9, 22] },
  { id: "libra", hi: "तुला", en: "Libra", symbol: "♎", from: [9, 23], to: [10, 22] },
  { id: "scorpio", hi: "वृश्चिक", en: "Scorpio", symbol: "♏", from: [10, 23], to: [11, 21] },
  { id: "sagittarius", hi: "धनु", en: "Sagittarius", symbol: "♐", from: [11, 22], to: [12, 21] },
  { id: "capricorn", hi: "मकर", en: "Capricorn", symbol: "♑", from: [12, 22], to: [1, 19] },
  { id: "aquarius", hi: "कुंभ", en: "Aquarius", symbol: "♒", from: [1, 20], to: [2, 18] },
  { id: "pisces", hi: "मीन", en: "Pisces", symbol: "♓", from: [2, 19], to: [3, 20] },
];

const n = (m: number, d: number) => m * 100 + d;
export function signFor(d: number, m: number): Sign {
  const x = n(m, d);
  for (const s of SIGNS) {
    const a = n(...s.from), b = n(...s.to);
    if (a <= b ? x >= a && x <= b : x >= a || x <= b) return s;
  }
  return SIGNS[0];
}

const FAMILY = [
  "आज परिवार के किसी बड़े से बात करें, उनकी एक बात आपका दिन बना देगी।",
  "किसी अपने का छोटा सा सपना आज आपको पता चल सकता है। ध्यान से सुनें।",
  "घर में आपकी मुस्कान आज सबका मूड अच्छा रखेगी।",
  "किसी पुराने दोस्त या रिश्तेदार को आज एक message भेजें।",
  "आज किसी की तारीफ़ खुलकर करें, रिश्ते और मज़बूत होंगे।",
  "परिवार के साथ बिताया आज का थोड़ा सा समय बहुत क़ीमती रहेगा।",
  "किसी की मदद करने का मौक़ा मिलेगा, पीछे न हटें।",
];
const WORK = [
  "काम में धैर्य रखें, जल्दबाज़ी से बचें। शाम तक अच्छा नतीजा मिलेगा।",
  "आज कोई नया काम शुरू करने के लिए अच्छा दिन है। पहला क़दम उठाएँ।",
  "किसी अधूरे काम को आज पूरा करने पर ध्यान दें।",
  "टीम के साथ मिलकर काम करें, अकेले सब करने की ज़रूरत नहीं।",
  "आज की एक छोटी सीख आगे बड़े काम आएगी।",
  "अपनी बात साफ़ और विनम्रता से रखें, लोग सुनेंगे।",
  "ध्यान भटकाने वाली चीज़ों से थोड़ा दूर रहें, काम जल्दी होगा।",
];
const CARE = [
  "पानी ज़्यादा पिएँ और थोड़ी देर टहलें।",
  "आज जल्दी सोने की कोशिश करें, कल ताज़गी रहेगी।",
  "खर्च सोच-समझकर करें, ज़रूरी और चाहत में फ़र्क़ रखें।",
  "5 मिनट गहरी साँस लें, मन शांत रहेगा।",
  "फल या सलाद ज़रूर खाएँ।",
  "Phone से थोड़ा break लें और बाहर की हवा लें।",
  "किसी एक सपने के लिए आज थोड़ा-सा बचत करें।",
];
const COLOURS = [["लाल", "#d4343a"], ["नारंगी", "#f08a24"], ["पीला", "#e9b824"], ["हरा", "#2f9e57"], ["नीला", "#2f6fd6"], ["बैंगनी", "#7a4fd1"], ["गुलाबी", "#e2558f"], ["सफ़ेद", "#f2f0ea"], ["सुनहरा", "#d6a43c"]] as const;

function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export const dayStamp = (now = new Date()) => `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;

export type Horoscope = { sign: Sign; family: string; work: string; care: string; luckyColour: { name: string; hex: string }; luckyNumber: number; mood: number };

/** Same sign + same day = same reading for everyone with that sign; it changes every day. */
export function dailyHoroscope(d: number, m: number, now = new Date()): Horoscope {
  const sign = signFor(d, m);
  const h = hash(`${sign.id}|${dayStamp(now)}`);
  const c = COLOURS[(h >>> 8) % COLOURS.length];
  return {
    sign,
    family: FAMILY[h % FAMILY.length],
    work: WORK[(h >>> 4) % WORK.length],
    care: CARE[(h >>> 12) % CARE.length],
    luckyColour: { name: c[0], hex: c[1] },
    luckyNumber: 1 + ((h >>> 16) % 9),
    mood: 3 + ((h >>> 20) % 3),
  };
}
