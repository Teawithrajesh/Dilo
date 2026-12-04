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

export type Template = {
  id: string;
  occasion: OccasionId;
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
    name: "Luxury Black & Gold",
    hi: "काला और सुनहरा",
    blurb: "Midnight black with gold foil. Velvet curtains part to reveal the celebration.",
    palette: {
      bg: "#0f0d0b", paper: "#1a1612", ink: "#f4ead6", muted: "#c8b896", accent: "#f0cd7a", gold: "#d9b25f",
      coverBg: "radial-gradient(80% 60% at 50% 40%, #2a2219 0, #0f0d0b 70%)", coverInk: "#f4ead6",
      button: "linear-gradient(180deg, #f0cd7a, #b98a3e)", buttonInk: "#14100b",
    },
    cover: "curtain",
    music: "musicbox",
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
];

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);
export const templatesFor = (occasion: string) => TEMPLATES.filter((t) => t.occasion === occasion);
