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
  { id: "style", emoji: "👗", title: "What to wear", titleHi: "आज क्या पहनें", blurb: "Colour combinations and accessories that suit you, for any occasion.", status: "live", href: "/daily/style/" },
  { id: "mirror", emoji: "🪞", title: "DILO Mirror", titleHi: "DILO आईना", blurb: "See which colours suit you, live on your camera, and take a photo.", status: "live", href: "/daily/mirror/" },
  { id: "calendar", emoji: "📅", title: "Family calendar", titleHi: "परिवार का calendar", blurb: "Every birthday, anniversary and function in one place.", status: "soon" },
  { id: "places", emoji: "📍", title: "My places", titleHi: "मेरे ठिकाने", blurb: "Save food and travel reels by city, find them when you're there.", status: "soon" },
  { id: "reviews", emoji: "⭐", title: "Place reviews", titleHi: "ठिकाना review", blurb: "Menu, special dishes and ambience from people you trust. Earn Shining Stars.", status: "soon" },
  { id: "diet", emoji: "🍽️", title: "Diet & calories", titleHi: "खाना और calories", blurb: "Simple meal and calorie notes. Not medical advice.", status: "soon" },
];

export const DAILY_SLOGAN = { en: "DILO Daily — Har din, aapke saath", hi: "हर दिन, आपके साथ" };
