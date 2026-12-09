import type { MusicId } from "./music";
import type { CoverId, Invitation, OccasionId, SectionId } from "./types";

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
  /** How the invitation opens. Each is a different experience, not a recolour. */
  cover: CoverId;
  /** Extra approved colour palettes the organiser may choose (Premium). The first is `palette` itself. */
  palettes?: { id: string; name: string; palette: Palette; coverInk?: string }[];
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
    blurb: "A palace entrance: a gold monogram draws itself, marble doors with jaali open, and the invitation glows in.",
    palette: {
      bg: "#f8f1e5", paper: "#fffbf3", ink: "#241b20", muted: "#5b4842", accent: "#651f32", gold: "#80612a",
      coverBg: "radial-gradient(120% 80% at 50% 20%, #7a2a3f 0, #651f32 35%, #3a1420 70%, #241b20 100%)", coverInk: "#e8d6ac",
      button: "linear-gradient(180deg, #7a2a3f, #651f32)", buttonInk: "#f8f1e5",
    },
    palettes: [
      { id: "ivory-maroon", name: "Royal ivory & maroon", palette: {
        bg: "#f8f1e5", paper: "#fffbf3", ink: "#241b20", muted: "#5b4842", accent: "#651f32", gold: "#80612a",
        coverBg: "radial-gradient(120% 80% at 50% 20%, #7a2a3f 0, #651f32 35%, #3a1420 70%, #241b20 100%)", coverInk: "#e8d6ac",
        button: "linear-gradient(180deg, #7a2a3f, #651f32)", buttonInk: "#f8f1e5" } },
      { id: "marble-emerald", name: "Marble & emerald", palette: {
        bg: "#f3f1ea", paper: "#fffdf8", ink: "#1c2320", muted: "#4b5650", accent: "#1d4b39", gold: "#75602a",
        coverBg: "radial-gradient(120% 80% at 50% 20%, #2a6a52 0, #1d4b39 38%, #12302a 72%, #0d1f1b 100%)", coverInk: "#ead9ae",
        button: "linear-gradient(180deg, #276049, #1d4b39)", buttonInk: "#f7f3e8" } },
      { id: "midnight-gold", name: "Midnight & champagne", palette: {
        bg: "#1a1418", paper: "#241c22", ink: "#f4ead6", muted: "#cbbca0", accent: "#e8d6ac", gold: "#c5a15b",
        coverBg: "radial-gradient(120% 80% at 50% 20%, #3b2a33 0, #241b20 45%, #120d10 100%)", coverInk: "#e8d6ac",
        button: "linear-gradient(180deg, #d9bd7c, #c5a15b)", buttonInk: "#241b20" } },
    ],
    cover: "palace",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#9b1b30", "#c5a15b"],
    blessing: "॥ श्री गणेशाय नमः ॥",
    eyebrow: "Together with their families",
    sections: ["main", "couple", "reveal", "countdown", "events", "venue", "gallery", "rsvp", "closing"],
    petals: ["#c5a15b", "#e8d6ac", "#651f32", "#f2c6c9", "#d9b26a"],
    sample: {
      nameA: "Riya", nameB: "Kabir",
      parentsA: "Daughter of Mrs. Sunita & Mr. Rajesh Mehta", parentsB: "Son of Mrs. Anita & Mr. Vikram Sharma",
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
  {
    id: "haveli-darwaza",
    occasion: "wedding",
    community: "hindu",
    coverPre: "शुभ विवाह · A royal wedding",
    name: "Haveli Darwaza",
    hi: "हवेली दरवाज़ा",
    blurb: "Carved haveli doors with brass knockers swing open onto a courtyard of glowing diyas. Peacock teal, brass and rani pink.",
    palette: {
      bg: "#0b2a2d", paper: "#123a3e", ink: "#f6ead0", muted: "#c9bfa6", accent: "#f2c66d", gold: "#d4a94e",
      coverBg: "radial-gradient(70% 50% at 50% 55%, #ffcf7a 0, #b8621c 30%, #3a1608 70%)", coverInk: "#fff1d6",
      button: "linear-gradient(180deg, #e0487f, #b0124f)", buttonInk: "#fff5ea",
    },
    cover: "doors",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#e0487f", "#f2c66d"],
    blessing: "॥ श्री गणेशाय नमः ॥",
    eyebrow: "With joy, the families invite you",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#f2c66d", "#e0487f", "#ff9f1a", "#ffd9a0"],
    sample: {
      nameA: "Meera", nameB: "Raghav",
      hosts: "सुपुत्री श्रीमती कविता एवं श्री अजय राठौड़\nसुपुत्र श्रीमती सीमा एवं श्री विनोद शेखावत",
      message: "invite you to the haveli where two families become one",
      date: "2027-11-26", time: "19:00", venueName: "Samode Haveli, Jaipur",
      venueAddress: "Gangapole, Jaipur, Rajasthan 302002",
      closing: "पधारो म्हारे देस", signOff: "— राठौड़ एवं शेखावत परिवार",
      events: [
        { id: "e1", name: "Ganesh Puja", date: "2027-11-24", time: "09:00", place: "Haveli courtyard", dress: "Traditional" },
        { id: "e2", name: "Haldi", date: "2027-11-25", time: "10:00", place: "Zenana Mahal", dress: "Yellow & white" },
        { id: "e3", name: "Mehndi", date: "2027-11-25", time: "16:00", place: "Bagh lawns", dress: "Green & pink" },
        { id: "e4", name: "Sangeet", date: "2027-11-25", time: "20:30", place: "Durbar Hall", dress: "Glamour" },
        { id: "e5", name: "Baraat & Pheras", date: "2027-11-26", time: "19:00", place: "Haveli courtyard", dress: "Royal Rajputana" },
      ],
    },
  },
  {
    id: "kamal-bloom",
    occasion: "wedding",
    community: "all",
    coverPre: "A wedding invitation · शुभ विवाह",
    name: "Kamal Bloom",
    hi: "कमल",
    blurb: "A golden lotus bud on a dawn-pink sky. Tap it and the petals unfold, one layer at a time. Soft, serene, for every family.",
    palette: {
      bg: "#fdf3f4", paper: "#fffafa", ink: "#3b1f2b", muted: "#6c5260", accent: "#9c2f5b", gold: "#8b6420",
      coverBg: "linear-gradient(180deg, #ffe3e8 0, #ffd2c2 45%, #f7b7c7 100%)", coverInk: "#5a1f3a",
      button: "linear-gradient(180deg, #b8456f, #9c2f5b)", buttonInk: "#fff7f9",
    },
    cover: "lotus",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#e66b93", "#d8b061"],
    eyebrow: "In the presence of our families",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#f7b7c7", "#ffd2c2", "#e66b93", "#f4dca0", "#ffffff"],
    sample: {
      nameA: "Ishita", nameB: "Neel",
      hosts: "Daughter of Mrs. Pooja & Mr. Sanjay Jain\nSon of Mrs. Rekha & Mr. Alok Mehta",
      message: "invite you to bless the beginning of their life together",
      date: "2027-01-23", time: "11:00", venueName: "Lotus Lake Resort, Udaipur",
      venueAddress: "Fateh Sagar Road, Udaipur, Rajasthan 313001",
      closing: "आपके आशीर्वाद की प्रतीक्षा में", signOff: "— Jain & Mehta families",
      events: [
        { id: "e1", name: "Mehndi", date: "2027-01-22", time: "15:00", place: "Lakeside lawns", dress: "Pastels" },
        { id: "e2", name: "Sangeet", date: "2027-01-22", time: "20:00", place: "Pavilion", dress: "Shimmer" },
        { id: "e3", name: "Wedding", date: "2027-01-23", time: "11:00", place: "Lotus Pavilion", dress: "Blush & ivory" },
      ],
    },
  },
  {
    id: "sitaron-ki-raat",
    occasion: "wedding",
    community: "muslim",
    coverPre: "Nikah · निकाह",
    name: "Sitaron ki Raat",
    hi: "सितारों की रात",
    blurb: "A midnight sky full of stars. Release the lanterns and watch them rise as the names light up. Navy, amber and silver.",
    palette: {
      bg: "#0a1330", paper: "#121d42", ink: "#eef1fb", muted: "#b7bfd9", accent: "#ffcf6e", gold: "#e3b25a",
      coverBg: "radial-gradient(120% 80% at 50% 100%, #24356f 0, #0e1840 45%, #050a20 100%)", coverInk: "#eef1fb",
      button: "linear-gradient(180deg, #ffcf6e, #e3a23a)", buttonInk: "#141a33",
    },
    cover: "lanterns",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#ffcf6e", "#c7d2fe"],
    eyebrow: "Under a sky of blessings",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#ffcf6e", "#fff4d6", "#c7d2fe", "#e3b25a"],
    sample: {
      nameA: "Ayesha", nameB: "Rehan",
      hosts: "Daughter of Mrs. Shabana & Mr. Javed Qureshi\nSon of Mrs. Rukhsar & Mr. Anwar Ansari",
      message: "request the honour of your presence as they begin their journey together",
      date: "2027-12-18", time: "20:00", venueName: "Taj Falaknuma Gardens, Hyderabad",
      venueAddress: "Engine Bowli, Falaknuma, Hyderabad, Telangana 500053",
      closing: "आपकी दुआओं के साथ", signOff: "— Qureshi & Ansari families",
      events: [
        { id: "e1", name: "Mehndi", date: "2027-12-16", time: "18:00", place: "Courtyard of Lights", dress: "Green & gold" },
        { id: "e2", name: "Sangeet", date: "2027-12-17", time: "20:00", place: "Moonlit Terrace", dress: "Navy & silver" },
        { id: "e3", name: "Nikah", date: "2027-12-18", time: "20:00", place: "Falaknuma Gardens", dress: "Ivory & gold" },
        { id: "e4", name: "Walima", date: "2027-12-19", time: "20:30", place: "Grand Ballroom", dress: "Formal" },
      ],
    },
  },
  {
    id: "prem-kahani",
    occasion: "wedding",
    community: "all",
    coverPre: "Our love story · हमारी कहानी",
    name: "Prem Kahani",
    hi: "प्रेम कहानी",
    blurb: "A leather-bound storybook with gold-foil lettering. Its cover swings open to the first page of your story.",
    palette: {
      bg: "#f6efe3", paper: "#fffaf1", ink: "#2b1d17", muted: "#5e4b40", accent: "#6b1d2a", gold: "#86631f",
      coverBg: "radial-gradient(90% 70% at 50% 40%, #3b2a22 0, #1f1511 60%, #120c09 100%)", coverInk: "#f3e3c3",
      button: "linear-gradient(180deg, #84283a, #6b1d2a)", buttonInk: "#fbf1de",
    },
    cover: "book",
    music: "wedding",
    reveal: "thread",
    threadColors: ["#6b1d2a", "#c9a14a"],
    eyebrow: "And so the story begins",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#c9a14a", "#f3e3c3", "#84283a", "#e8cfa0"],
    sample: {
      nameA: "Tara", nameB: "Dev",
      hosts: "With their parents\nMrs. Nisha & Mr. Kunal Arora · Mrs. Leena & Mr. Rohit Bhatia",
      message: "From a chance meeting in a Delhi bookshop to forever. Come write the next chapter with us.",
      date: "2027-03-06", time: "18:30", venueName: "The Library Lawns, New Delhi",
      venueAddress: "Lodhi Estate, New Delhi 110003",
      closing: "The best chapter is the one we write together", signOff: "— Tara & Dev",
      events: [
        { id: "e1", name: "Cocktail Evening", date: "2027-03-05", time: "20:00", place: "The Reading Room", dress: "Black tie" },
        { id: "e2", name: "Haldi", date: "2027-03-06", time: "10:00", place: "Garden Courtyard", dress: "Yellow" },
        { id: "e3", name: "Wedding", date: "2027-03-06", time: "18:30", place: "Library Lawns", dress: "Indian formal" },
      ],
    },
  },
  {
    id: "velvet-gift",
    occasion: "birthday",
    community: "all",
    coverPre: "A gift for you · आपके लिए",
    name: "Velvet Gift",
    hi: "मखमली तोहफ़ा",
    blurb: "A black velvet gift box with a rose-gold satin bow. Pull the ribbon, the lid lifts and the party bursts out.",
    palette: {
      bg: "#14100f", paper: "#1f1918", ink: "#f8e9e4", muted: "#cdb5ad", accent: "#f3b8a8", gold: "#e0a98f",
      coverBg: "radial-gradient(80% 60% at 50% 45%, #3a2622 0, #1a1210 60%, #0b0807 100%)", coverInk: "#f8e9e4",
      button: "linear-gradient(180deg, #f6c8b8, #d9917a)", buttonInk: "#1a1210",
    },
    cover: "giftbox",
    music: "birthday",
    reveal: "thread",
    threadColors: ["#e0a98f", "#f8e9e4"],
    eyebrow: "You're invited to celebrate",
    sections: ["main", "reveal", "events", "venue", "rsvp", "closing"],
    petals: ["#f3b8a8", "#e0a98f", "#fff1ea", "#c98670"],
    sample: {
      nameA: "Naina", nameB: "", age: "40",
      hosts: "Hosted by Vikram & the kids",
      message: "An evening of champagne, jazz and stories, because forty looks fabulous on her.",
      date: "2027-05-15", time: "20:00", venueName: "The Rooftop at Marine Drive, Mumbai",
      venueAddress: "Marine Drive, Churchgate, Mumbai, Maharashtra 400020",
      closing: "Dress up, show up, celebrate", signOff: "— With love, Vikram",
      events: [
        { id: "e1", name: "Welcome drinks", date: "2027-05-15", time: "20:00", place: "Sky Bar", dress: "Black & blush" },
        { id: "e2", name: "Dinner & jazz", date: "2027-05-15", time: "21:00", place: "Rooftop", dress: "" },
        { id: "e3", name: "Cake cutting", date: "2027-05-15", time: "23:00", place: "Rooftop", dress: "" },
      ],
    },
  },
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);
export const templatesFor = (occasion: string) => TEMPLATES.filter((t) => t.occasion === occasion);
export const COMMUNITY_LABEL: Record<Community, string> = { all: "All", hindu: "Hindu", muslim: "Muslim", sikh: "Sikh", christian: "Christian" };

/** The palette an invitation uses: its chosen approved palette, or the design's own. */
export function paletteFor(t: Template, id?: string): Palette {
  return t.palettes?.find((p) => p.id === id)?.palette ?? t.palette;
}
