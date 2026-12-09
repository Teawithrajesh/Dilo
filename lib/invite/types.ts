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
};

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
  /** Optional photo (birthday person / the couple), made on the phone as a data: image under 200 KB. */
  photo?: string;
  /** Background music is on unless the organiser turns it off. */
  musicOff?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SectionId = "main" | "reveal" | "events" | "venue" | "rsvp" | "closing";
