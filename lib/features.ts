// The four big buttons on Home (founder, 26 Dec 2026: "चारों बटन रखो").
// One list, so Home, the tour and later the "यह क्या है?" panels all say the same thing.
// Every option links to a page that really exists. Nothing here is a placeholder button.

export type TileId = "invite" | "dream" | "diary" | "family";

export type TileOption = { hi: string; en: string; href: string };

export type HomeTile = {
  id: TileId;
  hi: string;
  en: string;
  /** One line: what this is, in simple words. */
  one: string;
  /** Shown above the next buttons when the tile is open. */
  ask: string;
  /** SVG path (24 × 24, stroke) for the large faint picture on the tile. */
  icon: string;
  /** Tile background (Tailwind classes). */
  bg: string;
  options?: TileOption[];
  /** Not built yet: the tile says so and shows no links. */
  soon?: string;
};

export const HOME_TILES: HomeTile[] = [
  {
    id: "invite",
    hi: "निमंत्रण कार्ड",
    en: "Invitation cards",
    one: "शादी से business तक, सुंदर card बनाइए और WhatsApp पर भेजिए।",
    ask: "किस मौके का card बनाना है?",
    icon: "M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5zM3.5 7l8.5 6 8.5-6",
    bg: "bg-gradient-to-br from-[#6a1830] via-[#3e0e1c] to-[#22060f]",
    options: [
      { hi: "शादी", en: "Wedding", href: "/invitations/?occasion=wedding#designs" },
      { hi: "सगाई", en: "Engagement", href: "/invitations/?occasion=engagement#designs" },
      { hi: "जन्मदिन", en: "Birthday", href: "/invitations/?occasion=birthday#designs" },
      { hi: "गृह प्रवेश", en: "Griha pravesh", href: "/invitations/?occasion=griha#designs" },
      { hi: "गोद भराई", en: "Baby shower", href: "/invitations/?occasion=baby#designs" },
      { hi: "Business", en: "दुकान, office", href: "/invitations/business/" },
      { hi: "मेरे निमंत्रण", en: "My invitations", href: "/invitations/" },
    ],
  },
  {
    id: "dream",
    hi: "सपनों का Wallpaper",
    en: "DreamLive",
    one: "अपने सपने लिखिए, photo लगाइए, और phone का wallpaper बनाइए। सिर्फ़ आपके लिए।",
    ask: "क्या करना है?",
    icon: "M7.5 2.5h9A1.5 1.5 0 0 1 18 4v16a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V4a1.5 1.5 0 0 1 1.5-1.5zM12 7.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4zM10.5 18.5h3",
    bg: "bg-gradient-to-br from-[#134566] via-[#0b2840] to-[#061726]",
    options: [
      { hi: "नया सपना लिखें", en: "New dream", href: "/dreamlive/edit/" },
      { hi: "मेरे सपने", en: "हर सपने पर Wallpaper बटन", href: "/dreamlive/" },
      { hi: "पूरे हुए सपने", en: "Achieved dreams", href: "/dreamlive/achieved/" },
    ],
  },
  {
    id: "diary",
    hi: "मेरी डायरी",
    en: "My Diary",
    one: "बोलिए, आपके शब्द सुंदर पन्ने पर लिख जाएँ। तारीख अपने-आप।",
    ask: "जल्द आ रही है",
    icon: "M5 4.5h11a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h6M9 11h4",
    bg: "bg-gradient-to-br from-[#52306a] via-[#2f1a45] to-[#1a0e2a]",
    soon: "My Diary अभी बन रही है। तैयार होते ही यहीं खुलेगी: बोलकर या लिखकर रोज़ का पन्ना, हर पन्ने पर एक photo, और तारीख अपने-आप।",
  },
  {
    id: "family",
    hi: "परिवार और जश्न",
    en: "Family & wishes",
    one: "अपनों के private group, खास दिन, और सब मिलकर पूरे होने वाले सपने।",
    ask: "आपके अपने और आने वाले खास दिन",
    icon: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19a5.5 5.5 0 0 1 11 0M16 11a2.5 2.5 0 1 0 0-5M17 14.5a4.5 4.5 0 0 1 3.5 4.5",
    bg: "bg-gradient-to-br from-[#22307a] via-[#161f55] to-[#0c1233]",
  },
];

/** Small links under the tiles ("और भी"). */
export const MORE_LINKS = [
  { label: "Gift finder", hi: "गिफ़्ट खोजें", href: "/gifts/", testid: "more-gifts" },
  { label: "आज का राशिफल", hi: "Horoscope", href: "/daily/horoscope/", testid: "more-horoscope" },
  { label: "Feedback", hi: "आपकी राय", href: "/feedback/", testid: "feedback-card" },
] as const;

/** Remembers the last opened tile on this phone, so coming back to Home shows it again. */
export const OPEN_TILE_KEY = "dilo-home-tile";
