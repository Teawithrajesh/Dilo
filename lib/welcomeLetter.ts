// The welcome letter every new DILO member receives (in the app now; by email from Phase 2).
// Written in the founder's own voice. Keep it plain and personal: short sentences, real examples,
// no marketing words. The email templates in /emails are made from this same text.

export type Lang = "en" | "hi";

/** One line of a section: an optional bold title, then the text. */
export type LetterItem = { title?: string; text: string };
/** A section is a short list, or (with `note`) one short paragraph. */
export type LetterSection = { heading: string; items?: LetterItem[]; note?: string };

export type Letter = {
  subject: string;
  greeting: string;
  paragraphs: string[];
  /** What the name means: DIL (heart) + O (your circle) + Wish. Founder, 26 Dec 2026. */
  meaning: { heading: string; parts: { word: "DIL" | "O" | "Wish"; text: string }[]; line: string };
  /** "What you can do on DILO Wish" (what is built so far, in short) and "Our promise". */
  sections: LetterSection[];
  closing: string[];
  /** [closing words, the founder's printed name, title]. No signature: the name is enough (founder, 26 Dec 2026). */
  signoff: [string, string, string];
};

export const FOUNDER_NAME = { en: "Rajesh Kumar", hi: "राजेश कुमार" };
const TITLE = "Founder, DILO Wish · dilowish.com";

// Short on purpose: the whole letter fits one page (founder, 26 Dec 2026). The feature list is a one-line-each summary
// of what is built so far. Keep it in step with the Home tiles (lib/features.ts) and never list what isn't built yet.
export function welcomeLetter(firstName: string, lang: Lang = "en"): Letter {
  if (lang === "hi") {
    return {
      subject: `DILO Wish में आपका स्वागत है, ${firstName}`,
      greeting: `नमस्ते ${firstName} जी,`,
      paragraphs: ["DILO Wish परिवार में आपका दिल से स्वागत है। आपको यहाँ पाकर हम सच में बहुत excited हैं।"],
      meaning: {
        heading: "हमारे नाम का मतलब",
        parts: [
          { word: "DIL", text: "आपका दिल, आपका प्यार।" },
          { word: "O", text: "आपका अपना circle: परिवार, दोस्त और अपने लोग।" },
          { word: "Wish", text: "वो सपने और दुआएँ जो आप उनके लिए रखते हैं।" },
        ],
        line: "यानी DILO Wish वो जगह है जहाँ आपका दिल, आपके अपने और उनके सपने एक साथ मिलते हैं।",
      },
      sections: [
        {
          heading: "DILO Wish पर आप क्या कर सकते हैं",
          items: [
            { title: "परिवार और जश्न", text: "private groups, खास दिन, सपनों की list और धन्यवाद card।" },
            { title: "निमंत्रण कार्ड", text: "शादी, जन्मदिन और business के card, music और RSVP के साथ।" },
            { title: "सपनों का Wallpaper", text: "अपने सपने से phone का wallpaper।" },
            { title: "मेरी डायरी", text: "बोलिए या लिखिए। यह सिर्फ़ आपके phone पर रहती है।" },
          ],
        },
        {
          heading: "हमारे वादे",
          note: "आपके groups private हैं। DILO Wish आपके पैसों को कभी नहीं छूता। आपकी जानकारी न बेचते हैं, न ads के लिए इस्तेमाल करते हैं।",
        },
      ],
      closing: [
        "हम आपको सबसे अच्छा अनुभव देने के लिए पूरी तरह committed हैं। DILO Wish अभी नया है, और आपकी राय से ही यह और बेहतर बनेगा। क्या अच्छा लगा और क्या बेहतर हो सकता है, Profile → Send feedback से ज़रूर बताइए। आपका हर संदेश सीधे मुझ तक आता है।",
      ],
      signoff: ["शुभकामनाओं सहित,", FOUNDER_NAME.hi, TITLE],
    };
  }
  return {
    subject: `Welcome to DILO Wish, ${firstName}`,
    greeting: `Dear ${firstName},`,
    paragraphs: ["Welcome to the DILO Wish family. We're truly excited to have you here."],
    meaning: {
      heading: "What our name means",
      parts: [
        { word: "DIL", text: "your heart, your love." },
        { word: "O", text: "your circle: family, friends and the people who are yours." },
        { word: "Wish", text: "the dreams and good wishes you hold for them." },
      ],
      line: "DILO Wish is where your heart, your people and their dreams come together.",
    },
    sections: [
      {
        heading: "What you can do on DILO Wish",
        items: [
          { title: "Family & wishes", text: "private groups, special days, wish lists and thank-you cards." },
          { title: "Invitation cards", text: "wedding, birthday and business cards, with music and RSVP." },
          { title: "DreamLive", text: "turn a dream into your phone wallpaper." },
          { title: "My Diary", text: "speak or type. It stays on your phone." },
        ],
      },
      {
        heading: "Our promise",
        note: "Your groups are private, DILO Wish never touches your money, and we never sell your details or use them for ads.",
      },
    ],
    closing: [
      "We're committed to giving you the best experience. DILO Wish is new, and your feedback is what will make it better. Tell us what you love and what we can improve from Profile → Send feedback. It comes straight to me.",
    ],
    signoff: ["Warm regards,", FOUNDER_NAME.en, TITLE],
  };
}
