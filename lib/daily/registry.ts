// DILO Daily — "Har din, aapke saath". Every daily feature is one entry here.
// To add a feature: add one line below and build its page under app/daily/<id>/. To remove it: delete the line.
export type DailyTile = {
  id: string;
  emoji: string;
  title: string;
  titleHi: string;
  blurb: string;
  /** "live" opens its page; "soon" shows as a coming-soon tile. */
  status: "live" | "soon";
  href?: string;
};

export const dailyTiles: DailyTile[] = [
  { id: "calendar", emoji: "📅", title: "Family calendar", titleHi: "परिवार का calendar", blurb: "Celebrations, shared birthdays and your own reminders in one place.", status: "live", href: "/daily/calendar/" },
  { id: "horoscope", emoji: "🔮", title: "Today's horoscope", titleHi: "आज का राशिफल", blurb: "Your own daily reading from your birthday. For fun, not advice.", status: "live", href: "/daily/horoscope/" },
  { id: "dreamlive", emoji: "🌠", title: "DreamLive", titleHi: "सपनों की दीवार", blurb: "Your private dream board: your dreams, dates, photos and small next steps.", status: "live", href: "/dreamlive/" },
  { id: "places", emoji: "📍", title: "My places", titleHi: "मेरे ठिकाने", blurb: "Save food and travel reels by city, find them when you're there.", status: "soon" },
  { id: "reviews", emoji: "⭐", title: "Place reviews", titleHi: "ठिकाना review", blurb: "Menu, special dishes and ambience from people you trust. Earn Shining Stars.", status: "soon" },
  { id: "diet", emoji: "🍽️", title: "Diet & calories", titleHi: "खाना और calories", blurb: "Simple meal and calorie notes. Not medical advice.", status: "soon" },
];

export const DAILY_SLOGAN = { en: "DILO Daily — Har din, aapke saath", hi: "हर दिन, आपके साथ" };
