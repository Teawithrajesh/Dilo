import type { TourStep } from "./Tour";

const tab = (href: string) => `nav[aria-label="App"] a[href="${href}"]`;

/** First visit to Home: a short walk through the whole app. */
export const homeTour: TourStep[] = [
  {
    title: "Welcome to DILO, {name}!",
    body: "DILO has four big buttons: invitation cards, your dream wallpaper, My Diary, and your family's celebrations. Tap one and its choices open right below it. Let me show you around. It takes one minute.",
  },
  {
    target: '[data-testid="today-card"]',
    title: "Today, for your people",
    body: "One card that tells you what matters today: a birthday to wish, or the next celebration and how close its dream is.",
  },
  {
    target: '[data-tour="tile-invite"]',
    title: "Invitation cards · निमंत्रण कार्ड",
    body: "Tap to choose the occasion: wedding, engagement, birthday, griha pravesh, baby shower or business. Make a beautiful card and send it on WhatsApp.",
  },
  {
    target: '[data-tour="tile-dream"]',
    title: "Dream wallpaper · सपनों का Wallpaper",
    body: "Write your own dreams, add a photo and a date, and turn a dream into your phone's wallpaper. Only you can see it.",
  },
  {
    target: '[data-tour="tile-diary"]',
    title: "My Diary · मेरी डायरी",
    body: "Speak or type, and your words appear on a beautiful page with one photo. The date is added for you. For now it stays on this phone.",
  },
  {
    target: '[data-tour="tile-family"]',
    title: "Family & wishes · परिवार और जश्न",
    body: "Your private family groups, the celebrations coming up, and the dreams your family made come true together.",
  },
  {
    target: '[data-testid="sparkles-card"]',
    title: "Daily Sparkles",
    body: "Open DILO every day and collect Sparkles. Come back 7 days in a row for the biggest reward.",
  },
  {
    target: tab("/communities/"),
    title: "परिवार tab · Family",
    body: "All your private groups. Open one to add a Birthday, Engagement, Wedding or Anniversary. Everyone in it gets a notification.",
  },
  {
    target: tab("/create/"),
    title: "बनाएँ · Create",
    body: "Start anything new from here: an invitation card, a dream wallpaper or a new family group.",
  },
  {
    target: tab("/notifications/"),
    title: "Alerts",
    body: "New celebrations, join requests and updates from your family show up here.",
  },
  {
    target: tab("/profile/"),
    title: "Your profile",
    body: "Change your name and privacy, send us feedback, or take this tour again any time.",
  },
];

/** First visit to a celebration page. */
export const eventTour: TourStep[] = [
  {
    target: '[data-tour="progress"]',
    title: "How close is the dream?",
    body: "This ring shows how many wishes have come true. People give directly, the way they always do. DILO never asks how much and never handles money.",
  },
  {
    target: '[data-tour="dream"]',
    title: "The dream wish",
    body: "The one big thing this person really wants, and its estimated budget.",
  },
  {
    target: '[data-tour="wishlist"]',
    title: "Wishlist",
    body: "Smaller wishes that make up the dream. The organiser adds them and ticks them off when they're covered.",
  },
  {
    target: '[data-tour="contributions"]',
    title: "I gave · मैंने दिया",
    body: "After you give, tap here. When the wish comes true you'll be on the family's thank-you card. You can stay anonymous. It shows as Self-reported until the organiser confirms it.",
  },
];
