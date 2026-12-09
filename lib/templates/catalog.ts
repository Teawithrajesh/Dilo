// Templates business (founder's rules T1–T14, 9 Dec 2026). Step 1: the catalogue of Static cards.
// Every design here is original (T14). All names, dates and places are DEMO DATA.

export type Lang = "hi" | "en" | "pa"; // no Urdu unless users ask for it (T3)
export type Community = "hindu" | "muslim" | "sikh" | "christian" | "all";
export type TemplateOccasion = "wedding" | "birthday";
export type Motif = "kalash" | "mehraab" | "phulkari" | "vine" | "confetti" | "deco";

export type CardText = {
  title: string;
  names: string;
  line: string;
  date: string;
  time: string;
  venue: string;
  hosts: string;
};

export type StaticTemplate = {
  id: string;
  name: string;
  blurb: string;
  occasion: TemplateOccasion;
  community: Community;
  motif: Motif;
  /** Small sacred symbol at the top, once (T14). */
  symbol?: string;
  palette: { bg: string; bg2: string; ink: string; accent: string; gold: string };
  /** Languages this design comes in; the first one is shown first. */
  text: Partial<Record<Lang, CardText>>;
};

export const LANG_LABEL: Record<Lang, string> = { hi: "हिन्दी", en: "English", pa: "ਪੰਜਾਬੀ" };
export const COMMUNITY_LABEL: Record<Community, string> = { hindu: "Hindu", muslim: "Muslim", sikh: "Sikh", christian: "Christian", all: "Everyone" };
export const OCCASION_LABEL: Record<TemplateOccasion, string> = { wedding: "Wedding · शादी", birthday: "Birthday · जन्मदिन" };

export const STATIC_TEMPLATES: StaticTemplate[] = [
  {
    id: "mangal-kalash",
    name: "Mangal Kalash",
    blurb: "Maroon and antique gold, with a kalash border.",
    occasion: "wedding",
    community: "hindu",
    motif: "kalash",
    symbol: "ॐ",
    palette: { bg: "#5b0f1d", bg2: "#7d1a2b", ink: "#fbecd2", accent: "#ffd58a", gold: "#d9a441" },
    text: {
      hi: { title: "शुभ विवाह", names: "अनन्या & विवान", line: "आपको सपरिवार सादर आमंत्रित करते हैं", date: "शुक्रवार, 12 फ़रवरी 2027", time: "शाम 7 बजे", venue: "उम्मेद गार्डन, जोधपुर", hosts: "शर्मा एवं मेहता परिवार" },
      en: { title: "The Wedding of", names: "Ananya & Vivaan", line: "request the pleasure of your company", date: "Friday, 12 February 2027", time: "7 PM", venue: "Ummed Garden, Jodhpur", hosts: "The Sharma & Mehta families" },
    },
  },
  {
    id: "chandni-mehraab",
    name: "Chandni Mehraab",
    blurb: "Emerald and ivory under a moonlit arch.",
    occasion: "wedding",
    community: "muslim",
    motif: "mehraab",
    symbol: "☪",
    palette: { bg: "#0d3b33", bg2: "#145246", ink: "#f4efe2", accent: "#e9d8a6", gold: "#c9a54a" },
    text: {
      en: { title: "Nikah Ceremony", names: "Zoya & Arman", line: "with the blessings of our elders, we invite you", date: "Sunday, 14 February 2027", time: "After Maghrib", venue: "Noor Mahal Lawns, Lucknow", hosts: "The Khan & Siddiqui families" },
      hi: { title: "निकाह", names: "ज़ोया & अरमान", line: "बड़ों की दुआओं के साथ आपको दावत देते हैं", date: "रविवार, 14 फ़रवरी 2027", time: "मग़रिब के बाद", venue: "नूर महल लॉन्स, लखनऊ", hosts: "ख़ान एवं सिद्दीक़ी परिवार" },
    },
  },
  {
    id: "phulkari-rang",
    name: "Phulkari Rang",
    blurb: "Mustard and magenta phulkari stitches.",
    occasion: "wedding",
    community: "sikh",
    motif: "phulkari",
    symbol: "ੴ",
    palette: { bg: "#7a1347", bg2: "#981c59", ink: "#fff4e0", accent: "#ffc93c", gold: "#f2a900" },
    text: {
      pa: { title: "ਅਨੰਦ ਕਾਰਜ", names: "ਸਿਮਰਨ ਅਤੇ ਅਰਜੁਨ", line: "ਆਪ ਜੀ ਨੂੰ ਪਰਿਵਾਰ ਸਮੇਤ ਸਨਿਮਰ ਸੱਦਾ ਹੈ", date: "ਸ਼ਨੀਵਾਰ, 13 ਫ਼ਰਵਰੀ 2027", time: "ਸਵੇਰੇ 10 ਵਜੇ", venue: "ਗੁਰਦੁਆਰਾ ਸਾਹਿਬ, ਲੁਧਿਆਣਾ", hosts: "ਗਿੱਲ ਅਤੇ ਸੰਧੂ ਪਰਿਵਾਰ" },
      en: { title: "Anand Karaj", names: "Simran & Arjun", line: "you and your family are warmly invited", date: "Saturday, 13 February 2027", time: "10 AM", venue: "Gurdwara Sahib, Ludhiana", hosts: "The Gill & Sandhu families" },
      hi: { title: "आनंद कारज", names: "सिमरन & अर्जुन", line: "आपको सपरिवार सादर आमंत्रित करते हैं", date: "शनिवार, 13 फ़रवरी 2027", time: "सुबह 10 बजे", venue: "गुरुद्वारा साहिब, लुधियाना", hosts: "गिल एवं संधू परिवार" },
    },
  },
  {
    id: "ivory-vows",
    name: "Ivory Vows",
    blurb: "Ivory and sage with soft climbing vines.",
    occasion: "wedding",
    community: "christian",
    motif: "vine",
    symbol: "✝",
    palette: { bg: "#f7f3ea", bg2: "#ece5d3", ink: "#2f3a2f", accent: "#5b7a5a", gold: "#b08d4a" },
    text: {
      en: { title: "Holy Matrimony", names: "Grace & Joel", line: "together with their families, invite you to celebrate", date: "Saturday, 20 February 2027", time: "4 PM", venue: "Church of Hope, Kochi", hosts: "The Mathew & Thomas families" },
      hi: { title: "पवित्र विवाह", names: "ग्रेस & जोएल", line: "अपने परिवारों के साथ आपको आमंत्रित करते हैं", date: "शनिवार, 20 फ़रवरी 2027", time: "शाम 4 बजे", venue: "चर्च ऑफ़ होप, कोच्चि", hosts: "मैथ्यू एवं थॉमस परिवार" },
    },
  },
  {
    id: "confetti-party",
    name: "Confetti Party",
    blurb: "Bright confetti for a child's big day.",
    occasion: "birthday",
    community: "all",
    motif: "confetti",
    palette: { bg: "#1d2a6b", bg2: "#283b8f", ink: "#ffffff", accent: "#ffd23f", gold: "#ff7aa8" },
    text: {
      en: { title: "You're invited!", names: "Aarav turns 7", line: "join us for cake, games and lots of fun", date: "Sunday, 7 March 2027", time: "4 PM", venue: "Green Park Club House, Indore", hosts: "Love, Riya & Amit" },
      hi: { title: "आप आमंत्रित हैं!", names: "आरव हुआ 7 साल का", line: "केक, खेल और ढेर सारी मस्ती के लिए आइए", date: "रविवार, 7 मार्च 2027", time: "शाम 4 बजे", venue: "ग्रीन पार्क क्लब हाउस, इंदौर", hosts: "प्यार से, रिया & अमित" },
    },
  },
  {
    id: "golden-toast",
    name: "Golden Toast",
    blurb: "Black and gold art-deco lines for a milestone.",
    occasion: "birthday",
    community: "all",
    motif: "deco",
    palette: { bg: "#111111", bg2: "#1e1e1e", ink: "#f5ecd7", accent: "#e8c472", gold: "#c9a24a" },
    text: {
      en: { title: "Celebrating", names: "Kabir at 40", line: "an evening of dinner, music and memories", date: "Saturday, 20 March 2027", time: "8 PM", venue: "The Terrace, Pune", hosts: "Hosted by Meera" },
      hi: { title: "जश्न", names: "कबीर के 40 साल", line: "खाना, संगीत और यादों की एक शाम", date: "शनिवार, 20 मार्च 2027", time: "रात 8 बजे", venue: "द टैरेस, पुणे", hosts: "मेज़बान: मीरा" },
    },
  },
];

export const templateLangs = (t: StaticTemplate) => (Object.keys(t.text) as Lang[]);
export const staticTemplateById = (id: string) => STATIC_TEMPLATES.find((t) => t.id === id);
