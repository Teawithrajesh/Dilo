// The welcome letter every new DILO member receives (in the app now; by email from Phase 2).
// Written in the founder's own voice. Keep it plain and personal: short sentences, real examples,
// no marketing words. The email templates in /emails are made from this same text.

export type Lang = "en" | "hi";

/** One line of a section: an optional bold title, then the text. */
export type LetterItem = { title?: string; text: string };
export type LetterSection = { heading: string; items: LetterItem[] };

export type Letter = {
  subject: string;
  greeting: string;
  paragraphs: string[];
  /** "What you can do on DILO" (what is built so far, in short) and "Our promises". */
  sections: LetterSection[];
  closing: string[];
  /** [closing words, the handwritten-style sign, the printed name, title] */
  signoff: [string, string, string, string];
};

export const FOUNDER_NAME = { en: "Rajesh Kumar", hi: "राजेश कुमार" };
/** The founder's sign at the end of the letter: his name in a handwriting-style font (Great Vibes), not a copy of his
 *  real signature (a real signature on a public website could be copied onto papers). Founder, 26 Dec 2026. */
export const FOUNDER_SIGN = "Rajesh Kumar";
const TITLE = "Founder, DILO · dilowish.com";

// Short on purpose: the whole letter fits one page (founder, 26 Dec 2026). The feature list is a one-line-each summary
// of what is built so far. Keep it in step with the Home tiles (lib/features.ts) and never list what isn't built yet.
export function welcomeLetter(firstName: string, lang: Lang = "en"): Letter {
  if (lang === "hi") {
    return {
      subject: `DILO में आपका स्वागत है, ${firstName}`,
      greeting: `नमस्ते ${firstName} जी,`,
      paragraphs: [
        `DILO से जुड़ने के लिए धन्यवाद। मैं ${FOUNDER_NAME.hi} हूँ, DILO का founder। DILO इसलिए बना है कि परिवार का प्यार अलमारी में रखे तोहफ़ों में नहीं, उस एक चीज़ में लगे जो अपने को सच में चाहिए।`,
      ],
      sections: [
        {
          heading: "DILO पर आप क्या कर सकते हैं",
          items: [
            { title: "परिवार और जश्न", text: "private groups, खास दिन, सपनों की list, “मैंने दिया” का record और धन्यवाद card।" },
            { title: "निमंत्रण कार्ड", text: "शादी, जन्मदिन और बाकी मौकों के card, music और RSVP के साथ। Business निमंत्रण भी।" },
            { title: "सपनों का Wallpaper", text: "अपने सपने से phone का wallpaper।" },
            { title: "मेरी डायरी", text: "बोलिए या लिखिए। यह सिर्फ़ आपके phone पर रहती है।" },
            { title: "रोज़ के लिए", text: "परिवार का calendar, राशिफल और gift के दाम।" },
          ],
        },
        {
          heading: "हमारे वादे",
          items: [
            { text: "आपके groups private हैं। अंदर वही आता है जिसे आप मंज़ूरी दें।" },
            { text: "DILO आपके पैसों को कभी नहीं छूता। आप नकद या UPI से दीजिए, यहाँ बस लिख दीजिए।" },
            { text: "आपकी जानकारी न बेचते हैं, न ads के लिए इस्तेमाल करते हैं।" },
          ],
        },
      ],
      closing: ["DILO अभी नया है। क्या बेहतर हो सकता है, Profile → Send feedback से बताइए। वो सीधे मुझ तक आता है।"],
      signoff: ["शुभकामनाओं सहित,", FOUNDER_SIGN, FOUNDER_NAME.hi, TITLE],
    };
  }
  return {
    subject: `Welcome to DILO, ${firstName}`,
    greeting: `Dear ${firstName},`,
    paragraphs: [
      `Thank you for joining DILO. I'm ${FOUNDER_NAME.en}, the founder. DILO helps a family put its love into the one thing someone truly wants, not into gifts that sit in a cupboard.`,
    ],
    sections: [
      {
        heading: "What you can do on DILO",
        items: [
          { title: "Family & wishes", text: "private groups, special days, wish lists, \"I gave\" records and thank-you cards." },
          { title: "Invitation cards", text: "weddings, birthdays and more, with music and RSVP. Business invitations too." },
          { title: "DreamLive", text: "turn a dream into your phone wallpaper." },
          { title: "My Diary", text: "speak or type. It stays on your phone." },
          { title: "Every day", text: "family calendar, horoscope and gift prices." },
        ],
      },
      {
        heading: "Our promises",
        items: [
          { text: "Your groups are private. Only people you approve get in." },
          { text: "DILO never touches your money. Give by cash or UPI, and just note it here." },
          { text: "We don't sell your details or use them for ads." },
        ],
      },
    ],
    closing: ["DILO is new. Tell me what to improve from Profile → Send feedback. It comes straight to me."],
    signoff: ["Warm regards,", FOUNDER_SIGN, FOUNDER_NAME.en, TITLE],
  };
}
