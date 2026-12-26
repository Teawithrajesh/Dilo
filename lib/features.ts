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
    one: "बोलिए या लिखिए, आपके शब्द सुंदर पन्ने पर उतर जाएँ। एक photo भी। तारीख अपने-आप।",
    ask: "क्या करना है?",
    icon: "M5 4.5h11a2 2 0 0 1 2 2V20H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h6M9 11h4",
    bg: "bg-gradient-to-br from-[#52306a] via-[#2f1a45] to-[#1a0e2a]",
    options: [
      { hi: "आज का पन्ना", en: "Today's page", href: "/diary/" },
      { hi: "नाम और कवर", en: "Name and cover", href: "/diary/#cover" },
    ],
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
  { label: "रोज़ का", hi: "आने वाले दिन, calendar", href: "/daily/", testid: "more-daily" },
  { label: "Feedback", hi: "आपकी राय", href: "/feedback/", testid: "feedback-card" },
] as const;

/** The "बनाएँ" tab (founder, 26 Dec 2026): everything you can start, on one page. `tile` borrows that tile's colour and picture. */
export const CREATE_LINKS: { id: string; hi: string; en: string; one: string; href: string; tile: TileId }[] = [
  { id: "invite", hi: "निमंत्रण कार्ड", en: "Invitation card", one: "शादी, सगाई, जन्मदिन, गृह प्रवेश या गोद भराई।", href: "/invitations/#designs", tile: "invite" },
  { id: "business", hi: "Business निमंत्रण", en: "Business invitation", one: "दुकान, office, seminar या उद्घाटन।", href: "/invitations/business/", tile: "invite" },
  { id: "dream", hi: "नया सपना", en: "Dream wallpaper", one: "सपना लिखिए, photo लगाइए, phone का wallpaper बनाइए।", href: "/dreamlive/edit/", tile: "dream" },
  { id: "diary", hi: "आज का पन्ना", en: "My Diary", one: "बोलिए या लिखिए, एक photo लगाइए। तारीख अपने-आप।", href: "/diary/", tile: "diary" },
  { id: "group", hi: "नया group", en: "Family group", one: "ससुराल, दोस्त या मोहल्ला: अपनों का private group।", href: "/communities/new/", tile: "family" },
];

/** Remembers the last opened tile on this phone, so coming back to Home shows it again. */
export const OPEN_TILE_KEY = "dilo-home-tile";

// "यह क्या है?" strip at the top of every inner page (founder, 26 Dec 2026: "हर एक पेज पे एक्सप्लेनेशन").
// One sentence + 3 short steps. Shown on the first visit; "समझ गया, छुपाएँ" hides it, "? यह क्या है?" brings it back.
// Pages that already explain themselves in one line (Home, sign-in, feedback, letters, guest pages) have none,
// nor does the DreamLive canvas editor: the strip would push the picture you edit off the phone screen.
export type PageHelpText = { id: string; paths: string[]; one: string; steps: [string, string, string] };
export const PAGE_HELP: PageHelpText[] = [
  // Family & wishes
  { id: "communities", paths: ["/communities/"], one: "आपके सारे private groups यहाँ हैं: ननिहाल, ददिहाल और दोस्त। सिर्फ़ group के लोग अंदर की चीज़ें देखते हैं।", steps: ["Group खोलें", "जश्न जोड़ें", "अपनों को बुलाएँ"] },
  { id: "community-new", paths: ["/communities/new/"], one: "अपना नया private group बनाइए, जैसे ससुराल, दोस्तों या मोहल्ले का। जिसे आप मंज़ूरी देंगे, वही अंदर आएगा।", steps: ["नाम और photo", "Group बनाएँ", "Link भेजकर बुलाएँ"] },
  { id: "community", paths: ["/community/"], one: "यह आपका एक private group है। इसमें इस group के जन्मदिन, शादी और बाकी जश्न दिखते हैं।", steps: ["जश्न खोलें", "नया जश्न जोड़ें", "Members देखें"] },
  { id: "community-invite", paths: ["/community/invite/"], one: "इस group में अपनों को बुलाने का link यहाँ बनता है। Link से आने वाले को admin की मंज़ूरी चाहिए।", steps: ["Link बनाएँ", "WhatsApp पर भेजें", "मंज़ूरी दें"] },
  { id: "community-members", paths: ["/community/members/"], one: "जो लोग इस group में आना चाहते हैं, उनकी requests यहाँ आती हैं। आप तय करते हैं कौन अंदर आए।", steps: ["Request देखें", "पहचान जाँचें", "Approve या मना करें"] },
  { id: "event", paths: ["/event/"], one: "यह एक जश्न का page है। यहाँ शुभकामना, सपनों की list और \"मैंने दिया\" का record है। DILO पैसे नहीं लेता, सिर्फ़ याद रखता है।", steps: ["सपना देखें", "जो दिया, दर्ज करें", "धन्यवाद card पाएँ"] },
  { id: "daily", paths: ["/daily/"], one: "रोज़ के लिए छोटी काम की चीज़ें: आने वाले दिन, राशिफल और family calendar।", steps: ["आने वाले दिन", "आज का राशिफल", "पूरा calendar"] },
  { id: "calendar", paths: ["/daily/calendar/"], one: "आपके सारे groups के जन्मदिन और जश्न एक ही calendar में।", steps: ["महीना चुनें", "दिन पर tap करें", "जश्न खोलें"] },
  { id: "horoscope", paths: ["/daily/horoscope/"], one: "आपके जन्मदिन (दिन और महीना) से बना आज का राशिफल। बस मज़े और सोच के लिए।", steps: ["जन्मदिन जोड़ें", "आज का पढ़ें", "शुभ रंग देखें"] },
  { id: "notifications", paths: ["/notifications/"], one: "नए जश्न, group में जुड़ने की requests और परिवार की खबरें यहाँ आती हैं।", steps: ["नई खबर पढ़ें", "Tap करके खोलें", "Request का जवाब दें"] },
  { id: "profile", paths: ["/profile/"], one: "यह आपका अपना page है: आपके groups, यादें, privacy और मदद।", steps: ["नाम और photo", "Privacy बदलें", "Tour दोबारा देखें"] },
  { id: "settings", paths: ["/settings/"], one: "आपकी privacy की settings। आप तय करते हैं कि क्या, किसे दिखे।", steps: ["Anonymous रहें", "किसी को block करें", "जब चाहें बदलें"] },
  { id: "sparkles", paths: ["/sparkles/"], one: "रोज़ DILO खोलिए और Sparkles इकट्ठा कीजिए। 7 दिन लगातार आने पर सबसे बड़ा इनाम। Sparkles पैसे नहीं हैं।", steps: ["आज के लें", "रोज़ आएँ", "7वें दिन bonus"] },
  // Invitation cards
  { id: "studio", paths: ["/invitations/", "/studio/"], one: "यहाँ आप शादी, जन्मदिन, सगाई या गृह प्रवेश का सुंदर निमंत्रण कार्ड बनाते हैं, और उसे WhatsApp पर अपनों को भेजते हैं।", steps: ["Design चुनें", "नाम-तारीख भरें", "WhatsApp पर भेजें"] },
  { id: "studio-edit", paths: ["/studio/edit/"], one: "यहाँ आपका card बनता है। जो भरेंगे, वो साथ-साथ card पर दिखेगा।", steps: ["नाम और तारीख", "Functions जोड़ें", "Publish करके भेजें"] },
  { id: "business", paths: ["/invitations/business/"], one: "दुकान, office, seminar या उद्घाटन के लिए business निमंत्रण। आपका logo और photo, Hindi या English।", steps: ["Design चुनें", "Logo और details", "Download या WhatsApp"] },
  { id: "business-edit", paths: ["/invitations/business/edit/"], one: "यहाँ आपका business card बनता है। Card पर tap करके कोई भी लिखा हुआ बदलें।", steps: ["Details भरें", "Photo और logo", "Download या share"] },
  { id: "business-mine", paths: ["/invitations/business/mine/"], one: "आपके बनाए सारे business निमंत्रण यहाँ हैं। किसी को खोलकर बदलें या दोबारा भेजें।", steps: ["Card खोलें", "बदलें", "फिर से भेजें"] },
  // Dream wallpaper
  { id: "dreamlive", paths: ["/dreamlive/"], one: "आपके अपने सपने, photo और तारीख के साथ। हर सपने से phone का wallpaper बन सकता है। यह सिर्फ़ आप देखते हैं।", steps: ["सपना लिखें", "Photo और तारीख", "Wallpaper बनाएँ"] },
  { id: "dreamlive-edit", paths: ["/dreamlive/edit/"], one: "नया सपना लिखिए या पुराना बदलिए। बस सपने का type और नाम ज़रूरी है, बाकी बाद में भी भर सकते हैं।", steps: ["कैसा सपना?", "नाम और photo", "Save करें"] },
  { id: "dreamlive-achieved", paths: ["/dreamlive/achieved/"], one: "जो सपने पूरे हो गए, वो यहाँ चमकते हैं। सपना पूरा होने पर उस पर \"Achieved 🎉\" दबाइए।", steps: ["सपना पूरा करें", "Achieved दबाएँ", "यहाँ देखें"] },
  { id: "dreamlive-wallpaper", paths: ["/dreamlive/wallpaper/"], one: "अपने सपने से phone का wallpaper बनाइए। घड़ी और icons सिर्फ़ जाँचने के लिए दिखते हैं, picture में नहीं आते।", steps: ["Design चुनें", "देखें कैसा लगेगा", "Download करें"] },
  // The बनाएँ tab
  { id: "create", paths: ["/create/"], one: "कुछ भी नया बनाना हो, यहीं से शुरू कीजिए: निमंत्रण कार्ड, सपनों का wallpaper या अपनों का नया group।", steps: ["चुनें क्या बनाना है", "Details भरें", "Save करें या भेजें"] },
  // My Diary
  { id: "diary", paths: ["/diary/"], one: "आपकी अपनी डायरी: बोलिए या लिखिए, शब्द सुंदर पन्ने पर आ जाते हैं। तारीख अपने-आप लगती है। अभी यह सिर्फ़ इसी phone पर रहती है।", steps: ["नाम और कवर", "बोलें या लिखें", "एक photo लगाएँ"] },
  // More
  { id: "gifts", paths: ["/gifts/"], one: "कोई gift लेना है? उसका नाम या model लिखिए और सारी shops पर एक tap में दाम देखिए।", steps: ["नाम लिखें", "Shop चुनें", "दाम मिलाएँ"] },
];
export const HELP_HIDDEN_KEY = "dilo-help-hidden";
export const helpFor = (path: string) => PAGE_HELP.find((h) => h.paths.includes(path.endsWith("/") ? path : `${path}/`));
