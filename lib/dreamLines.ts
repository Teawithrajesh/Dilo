import type { CelebrationSlug } from "./celebrations";

// DILO's congratulations when every wish of a celebration came true: a line that fits the kind of dream.
// Honest wording: the family made it happen; DILO never gives or handles money.
export type Line = { hi: string; en: string };

export const dreamLines: Record<CelebrationSlug, Line[]> = {
  birthday: [
    { hi: "इस जन्मदिन पर एक सपना सच हुआ, और सबके दिल जुड़ गए।", en: "A dream came true this birthday, and every heart came closer." },
    { hi: "उम्र एक साल बढ़ी, और अपनों का प्यार कई गुना।", en: "One year older, and loved many times over." },
    { hi: "सबसे प्यारा तोहफ़ा वो है, जो सच में चाहिए था।", en: "The sweetest gift is the one that was truly wished for." },
    { hi: "छोटे-छोटे हाथ मिले, और एक बड़ी खुशी बनी।", en: "Many small hands, one big happiness." },
  ],
  engagement: [
    { hi: "नई शुरुआत, अपनों के आशीर्वाद के साथ।", en: "A new beginning, with the blessings of loved ones." },
    { hi: "दो दिलों का वादा, पूरे परिवार की खुशी।", en: "A promise between two hearts, a joy for the whole family." },
    { hi: "आज एक रिश्ता जुड़ा, और सबने मिलकर उसे सजाया।", en: "A bond began today, and everyone came together to celebrate it." },
    { hi: "प्यार की इस शुरुआत में, सबका साथ सबसे सुंदर तोहफ़ा है।", en: "In love's first chapter, togetherness is the most beautiful gift." },
  ],
  wedding: [
    { hi: "दो दिल मिले, और पूरा परिवार साथ आया।", en: "Two hearts met, and the whole family came together." },
    { hi: "इस शादी में तोहफ़े कम नहीं, पर हर तोहफ़ा काम का था।", en: "Not fewer gifts at this wedding — just gifts that truly mattered." },
    { hi: "नई ज़िंदगी की शुरुआत, अपनों की दुआओं के साथ।", en: "A new life begins, carried by the blessings of loved ones." },
    { hi: "जब सब मिलकर देते हैं, तो सपना सच होता है।", en: "When everyone gives together, dreams come true." },
  ],
  anniversary: [
    { hi: "साल बीते, साथ और गहरा हुआ।", en: "The years passed, and the bond grew deeper." },
    { hi: "प्यार की हर सालगिरह, परिवार का एक नया त्योहार।", en: "Every anniversary of love is a new festival for the family." },
    { hi: "जिन्होंने सबको जोड़ा, आज सब उनके लिए साथ हैं।", en: "They brought everyone together; today everyone is here for them." },
    { hi: "साथ चलते रहिए, सपने यूँ ही सच होते रहेंगे।", en: "Keep walking together, and dreams will keep coming true." },
  ],
};

/** A stable first line for a dream (so everyone sees the same card), then the next ones in turn. */
export function lineFor(kind: CelebrationSlug, seed: string, turn = 0): Line {
  const list = dreamLines[kind] ?? dreamLines.birthday;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[(h + turn) % list.length];
}
