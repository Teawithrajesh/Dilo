import type { MusicId } from "./music";
import type { Invitation, OccasionId, SectionId } from "./types";

// The template library. A template is CONFIGURATION, not a page: colours, cover style, reveal style
// and which sections it shows. The one renderer (components/invite/InvitationRenderer.tsx) draws them all,
// so adding a design = adding an entry here (plus, rarely, a new cover/reveal variant in the renderer).

export type Palette = {
  bg: string; // page background
  paper: string; // cards
  ink: string; // main text
  muted: string; // secondary text (AA contrast on bg and paper)
  accent: string; // headings / names
  gold: string; // ornaments, eyebrows
  coverBg: string; // CSS background of the cover screen
  coverInk: string; // text on the cover
  button: string; // CSS background of primary buttons
  buttonInk: string;
};

export type Community = "hindu" | "muslim" | "sikh" | "christian" | "all";

export type Template = {
  id: string;
  occasion: OccasionId;
  /** Wedding designs are grouped by community (founder's rule T3). Birthdays are for everyone. */
  community: Community;
  /** Small line above the names on the cover; default "शुभ विवाह · A wedding invitation". */
  coverPre?: string;
  name: string;
  hi: string;
  blurb: string;
  palette: Palette;
  cover: "envelope" | "curtain";
  /** "thread": pull a mauli/ribbon to unroll the date. */
  reveal: "thread" | "none";
  threadColors: [string, string];
  blessing?: string; // small line at the top, e.g. "॥ श्री गणेशाय नमः ॥"
  eyebrow: string; // above the names
  sections: SectionId[];
  petals: string[]; // colours of falling petals / confetti
  music: MusicId; // occasion music, starts when the guest opens the invitation
  sample: Partial<Invitation>;
};

export const TEMPLATES: Template[] = [
  {
    id: "royal-heritage",
    occasion: "wedding",
    community: "hindu",
    name: "Royal Heritage",
    hi: "राजसी परंपरा",
    blurb: "Ivory, antique gold and maroon. A sealed envelope and a mauli thread that unrolls the date.",
    palette: {
      bg: "#fbf5e9", paper: "#fffaf0", ink: "#2a1a14", muted: "#6b5442", accent: "#6e1424", gold: "#8a6427",
      coverBg: "radial-gradient(90% 60% at 50% 35%, #9a2238 0, #6e1424 45%, #3a0a14 100%)", coverInk: "#f6e7c4",
      button: "linear-gradient(180deg, #8f1d30, #6e1424)", buttonInk: "#fbeed0",
    },
    cover: "envelope",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#c4162f", "#e8a33a"],
    blessing: "॥ श्री गणेशाय नमः ॥",
    eyebrow: "Together with their families",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#f6b93b", "#e2c07a", "#c4162f", "#f08a9c", "#ff9f1a"],
    sample: {
      nameA: "Riya", nameB: "Kabir",
      hosts: "सुपुत्री श्रीमती सुनीता एवं श्री राजेश मेहता\nसुपुत्र श्रीमती अनीता एवं श्री विक्रम शर्मा",
      message: "request the pleasure of your company as they begin their forever",
      date: "2027-02-12", time: "20:30", venueName: "Ummed Garden, Jodhpur",
      venueAddress: "Circuit House Road, Jodhpur, Rajasthan 342006",
      closing: "आपके आने की राह देखेंगे", signOff: "— मेहता एवं शर्मा परिवार",
      events: [
        { id: "e1", name: "Haldi", date: "2027-02-11", time: "10:00", place: "The Courtyard", dress: "Shades of yellow" },
        { id: "e2", name: "Mehndi", date: "2027-02-11", time: "16:00", place: "Garden Lawns", dress: "Green & pastels" },
        { id: "e3", name: "Sangeet", date: "2027-02-11", time: "20:00", place: "Mirror Hall", dress: "Indo-western" },
        { id: "e4", name: "Baraat & Pheras", date: "2027-02-12", time: "19:00", place: "Palace Lawns", dress: "Festive red & gold" },
        { id: "e5", name: "Reception", date: "2027-02-13", time: "19:30", place: "Grand Ballroom", dress: "Black tie & sarees" },
      ],
    },
  },
  {
    id: "black-gold",
    occasion: "birthday",
    community: "all",
    name: "Luxury Black & Gold",
    hi: "काला और सुनहरा",
    blurb: "Midnight black with gold foil. Velvet curtains part to reveal the celebration.",
    palette: {
      bg: "#0f0d0b", paper: "#1a1612", ink: "#f4ead6", muted: "#c8b896", accent: "#f0cd7a", gold: "#d9b25f",
      coverBg: "radial-gradient(80% 60% at 50% 40%, #2a2219 0, #0f0d0b 70%)", coverInk: "#f4ead6",
      button: "linear-gradient(180deg, #f0cd7a, #b98a3e)", buttonInk: "#14100b",
    },
    cover: "curtain",
    music: "birthday",
    reveal: "thread",
    threadColors: ["#d9b25f", "#f4ead6"],
    eyebrow: "You're invited to celebrate",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#f0cd7a", "#d9b25f", "#fff3d6", "#b98a3e"],
    sample: {
      nameA: "Aanya", nameB: "", age: "30",
      hosts: "Hosted with love by the Kapoor family",
      message: "Join us for an evening of music, laughter and cake as Aanya turns thirty.",
      date: "2027-03-20", time: "19:30", venueName: "The Gold Room, Jaipur",
      venueAddress: "C-Scheme, Jaipur, Rajasthan 302001",
      closing: "Come celebrate with us", signOff: "— Aanya & family",
      events: [
        { id: "e1", name: "Welcome drinks", date: "2027-03-20", time: "19:30", place: "Terrace", dress: "Black & gold" },
        { id: "e2", name: "Cake cutting", date: "2027-03-20", time: "21:00", place: "The Gold Room", dress: "" },
      ],
    },
  },
  {
    id: "chandni-nikah",
    occasion: "wedding",
    community: "muslim",
    coverPre: "Nikah · निकाह",
    name: "Chandni Nikah",
    hi: "चाँदनी निकाह",
    blurb: "Emerald and moonlit ivory under a tall arch. The envelope opens to a crescent and soft green petals.",
    palette: {
      bg: "#f3f1e8", paper: "#fbfaf4", ink: "#14261f", muted: "#4d5f55", accent: "#0d4a3c", gold: "#7a6224",
      coverBg: "radial-gradient(90% 60% at 50% 30%, #1d6b58 0, #0d4a3c 45%, #062820 100%)", coverInk: "#f4efe2",
      button: "linear-gradient(180deg, #146652, #0d4a3c)", buttonInk: "#f4efe2",
    },
    cover: "envelope",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#c9a54a", "#f4efe2"],
    blessing: "☪",
    eyebrow: "With the blessings of our elders",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#c9a54a", "#e9d8a6", "#5fae8f", "#f4efe2"],
    sample: {
      nameA: "Zoya", nameB: "Arman",
      hosts: "Daughter of Mrs. Farah & Mr. Imran Khan\nSon of Mrs. Nazia & Mr. Salim Siddiqui",
      message: "request the honour of your presence at their Nikah",
      date: "2027-02-14", time: "19:30", venueName: "Noor Mahal Lawns, Lucknow",
      venueAddress: "Gomti Nagar, Lucknow, Uttar Pradesh 226010",
      closing: "आपकी दुआओं का इंतज़ार रहेगा", signOff: "— Khan & Siddiqui families",
      events: [
        { id: "e1", name: "Mehndi", date: "2027-02-12", time: "17:00", place: "Rose Garden", dress: "Shades of green" },
        { id: "e2", name: "Manjha / Haldi", date: "2027-02-13", time: "11:00", place: "The Courtyard", dress: "Yellow" },
        { id: "e3", name: "Nikah", date: "2027-02-14", time: "19:30", place: "Noor Mahal Lawns", dress: "Ivory & gold" },
        { id: "e4", name: "Walima", date: "2027-02-15", time: "20:00", place: "Grand Ballroom", dress: "Formal" },
      ],
    },
  },
  {
    id: "phulkari-karaj",
    occasion: "wedding",
    community: "sikh",
    coverPre: "ਅਨੰਦ ਕਾਰਜ · Anand Karaj",
    name: "Phulkari Karaj",
    hi: "फुलकारी कारज",
    blurb: "Phulkari magenta and marigold. A bright envelope, a thread in kesari and gold, and marigold petals.",
    palette: {
      bg: "#fff6ec", paper: "#fffbf5", ink: "#2b1020", muted: "#6a4757", accent: "#8a1450", gold: "#9a5a00",
      coverBg: "radial-gradient(90% 60% at 50% 30%, #b01e66 0, #8a1450 45%, #4a0a2a 100%)", coverInk: "#fff1dc",
      button: "linear-gradient(180deg, #a3195e, #8a1450)", buttonInk: "#fff1dc",
    },
    cover: "envelope",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#f59e0b", "#d8452b"],
    blessing: "ੴ",
    eyebrow: "With the grace of Waheguru",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#f59e0b", "#fbbf24", "#e11d74", "#fb923c"],
    sample: {
      nameA: "Simran", nameB: "Arjun",
      hosts: "Daughter of Sardarni Jaspreet Kaur & S. Harjit Singh Gill\nSon of Sardarni Manpreet Kaur & S. Kuldeep Singh Sandhu",
      message: "invite you and your family to bless them at their Anand Karaj",
      date: "2027-02-13", time: "10:00", venueName: "Gurdwara Sahib, Ludhiana",
      venueAddress: "Model Town, Ludhiana, Punjab 141002",
      closing: "आपके आने से ख़ुशी दुगुनी होगी", signOff: "— Gill & Sandhu families",
      events: [
        { id: "e1", name: "Chooda & Kaleere", date: "2027-02-12", time: "10:00", place: "Gill Haveli", dress: "Pink & orange" },
        { id: "e2", name: "Jaago", date: "2027-02-12", time: "20:00", place: "Gill Haveli", dress: "Phulkari" },
        { id: "e3", name: "Anand Karaj", date: "2027-02-13", time: "10:00", place: "Gurdwara Sahib", dress: "Heads covered, please" },
        { id: "e4", name: "Reception", date: "2027-02-13", time: "19:30", place: "Royal Palms", dress: "Festive" },
      ],
    },
  },
  {
    id: "ivory-vows",
    occasion: "wedding",
    community: "christian",
    coverPre: "Holy Matrimony · पवित्र विवाह",
    name: "Ivory Vows",
    hi: "आइवरी वचन",
    blurb: "Ivory, sage and soft gold, with velvet curtains that part like church doors.",
    palette: {
      bg: "#f7f4ec", paper: "#fffdf7", ink: "#25291f", muted: "#575d4d", accent: "#3d5a3a", gold: "#7d6630",
      coverBg: "radial-gradient(90% 60% at 50% 30%, #fffdf5 0, #ece5d3 55%, #cfc4a8 100%)", coverInk: "#2f3a2c",
      button: "linear-gradient(180deg, #4b6d47, #3d5a3a)", buttonInk: "#fbf8ef",
    },
    cover: "curtain",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#c8b26a", "#8fa98a"],
    blessing: "✝",
    eyebrow: "Together with their families",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#ffffff", "#e8dfc6", "#b9cbb4", "#d8c58d"],
    sample: {
      nameA: "Grace", nameB: "Joel",
      hosts: "Daughter of Mrs. Mary & Mr. Thomas Mathew\nSon of Mrs. Annie & Mr. George Thomas",
      message: "invite you to share their joy as they exchange vows before God",
      date: "2027-02-20", time: "16:00", venueName: "Church of Hope, Kochi",
      venueAddress: "Fort Kochi, Kerala 682001",
      closing: "Your presence is our blessing", signOff: "— Mathew & Thomas families",
      events: [
        { id: "e1", name: "Engagement", date: "2027-02-18", time: "18:00", place: "Mathew residence", dress: "Pastels" },
        { id: "e2", name: "Wedding Service", date: "2027-02-20", time: "16:00", place: "Church of Hope", dress: "Formal" },
        { id: "e3", name: "Reception", date: "2027-02-20", time: "19:30", place: "Harbour Hall", dress: "Evening wear" },
      ],
    },
  },
  {
    id: "confetti-party",
    occasion: "birthday",
    community: "all",
    coverPre: "Party time! · पार्टी है!",
    name: "Confetti Party",
    hi: "कॉन्फ़ेटी पार्टी",
    blurb: "Bright and playful for kids: balloons of colour, a curtain that pops open and a shower of confetti.",
    palette: {
      bg: "#fff8ee", paper: "#ffffff", ink: "#1f1a3a", muted: "#5a5378", accent: "#5b2bd6", gold: "#b4480c",
      coverBg: "radial-gradient(90% 60% at 50% 30%, #7c4dff 0, #5b2bd6 45%, #2c1475 100%)", coverInk: "#fff8ee",
      button: "linear-gradient(180deg, #ff6a3d, #e8501f)", buttonInk: "#1f1a3a",
    },
    cover: "curtain",
    music: "birthday",
    reveal: "thread",
    threadColors: ["#ff6a3d", "#22c3a6"],
    eyebrow: "You're invited to the party",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#ff6a3d", "#22c3a6", "#ffd23f", "#7c4dff", "#ff4f8f"],
    sample: {
      nameA: "Aarav", nameB: "", age: "7",
      hosts: "Love, Riya & Amit",
      message: "Cake, games, magic and lots of fun. Come play with us!",
      date: "2027-03-07", time: "16:00", venueName: "Green Park Club House, Indore",
      venueAddress: "Vijay Nagar, Indore, Madhya Pradesh 452010",
      closing: "See you at the party!", signOff: "— Aarav & family",
      events: [
        { id: "e1", name: "Magic show", date: "2027-03-07", time: "16:30", place: "Lawn", dress: "Superhero colours" },
        { id: "e2", name: "Cake cutting", date: "2027-03-07", time: "17:30", place: "Party Hall", dress: "" },
      ],
    },
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);
export const templatesFor = (occasion: string) => TEMPLATES.filter((t) => t.occasion === occasion);
export const COMMUNITY_LABEL: Record<Community, string> = { all: "All", hindu: "Hindu", muslim: "Muslim", sikh: "Sikh", christian: "Christian" };
