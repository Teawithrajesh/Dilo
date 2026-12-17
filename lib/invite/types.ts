// Invitation Studio: the data an organiser fills in. One shape for every occasion and template;
// each template decides which parts it shows (see lib/invite/templates.ts).

export type OccasionId = "wedding" | "birthday" | "anniversary" | "engagement" | "baby" | "griha";

export type InviteEvent = {
  id: string;
  name: string; // e.g. "Haldi"
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24 h)
  place: string;
  dress: string; // free text, optional
  /** Optional end time, HH:MM. */
  endTime?: string;
  /** A short description of the function (optional). */
  about?: string;
  /** A photo for this function's page (≤ 200 KB, Premium). */
  photo?: string;
};

/** One "Our Story" moment: a photo (≤ 200 KB, kept on this phone in the demo), a year and a short line. */
export type StoryItem = { id: string; photo: string; year: string; caption: string };

/** One person (or couple) in the Family section, e.g. "Mrs. Sunita & Mr. Rajesh Mehta" · "Parents". */
export type FamilyMember = { id: string; name: string; relation: string };

export type Invitation = {
  id: string;
  occasion: OccasionId;
  template: string;
  /** Wedding: bride; birthday: the birthday person. */
  nameA: string;
  /** Wedding: groom. Unused for a birthday. */
  nameB: string;
  /** Birthday: the age they are turning (optional). */
  age: string;
  /** e.g. "सुपुत्री श्रीमती सुनीता एवं श्री राजेश मेहता" or "Hosted by the Kapoor family". */
  hosts: string;
  message: string;
  date: string; // main date, YYYY-MM-DD
  time: string; // HH:MM
  venueName: string;
  venueAddress: string;
  /** Optional map link the organiser pastes. We never invent locations. */
  mapLink: string;
  events: InviteEvent[];
  closing: string;
  signOff: string; // e.g. "— मेहता एवं शर्मा परिवार"
  /** Main photo of the couple / birthday person, shown in the arch. Data URL ≤ 200 KB. */
  coverPhoto?: string;
  /** "Our Story" (wedding) or "Memories" (birthday): up to 6 photos with a year and a line. */
  story?: StoryItem[];
  /** Family: wedding = bride's side (A) and groom's side (B); birthday = one list (A). */
  familyA?: FamilyMember[];
  familyB?: FamilyMember[];
  /** Background music is on unless the organiser turns it off. */
  musicOff?: boolean;
  /** Which approved track plays (default: the design's own). */
  music?: import("./music").MusicId;
  /** Wedding: the bride's and groom's parents, shown under their portraits ("Daughter of …"). */
  parentsA?: string;
  parentsB?: string;
  /** Wedding: separate portraits of the bride and the groom (≤ 200 KB each, Premium). */
  photoA?: string;
  photoB?: string;
  /** Photo gallery (Premium: up to 6, Luxury: up to 24). */
  gallery?: StoryItem[];
  /** One of the design's approved colour palettes (default: the first). */
  palette?: string;
  /** Which language the invitation's headings use. */
  lang?: InviteLang;
  /** Luxury: open with another design's opening animation. */
  opening?: CoverId;
  /** Baby shower: optional "Due month" for the "Arriving soon" step, e.g. "June 2027" (never a gender). */
  dueMonth?: string;
  /** Set when the package has no RSVP: the RSVP section is left out. */
  rsvpOff?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CoverId = "envelope" | "curtain" | "doors" | "lotus" | "lanterns" | "book" | "giftbox" | "palace"
  | "mirror" | "scroll" | "arches" | "jewel" | "champagne"
  | "ticket" | "magazine" | "clouds" | "bangles" | "key" | "rangoli" | "passport" | "train" | "chat" | "parcel";
/** Designs that are a "book" of pages with their own renderer and own opening (no opening picker in the editor). */
export const BOOK_COVERS: CoverId[] = ["passport", "train", "chat", "parcel"];

export type InviteLang = "both" | "en" | "hi";

export type SectionId = "main" | "couple" | "reveal" | "countdown" | "events" | "venue" | "gallery" | "rsvp" | "closing";
