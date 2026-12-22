// DILO Invitations · Premium Invitation Studio for business and professional events (founder, 22 Dec 2026).
// One invitation = structured, editable data (never a flattened picture). The picture is drawn from this data by
// lib/biz/render.ts, the same code for the live preview and for every download, so the download matches the preview.
// Photos are NOT inside this data: each slot keeps a reference (`PhotoRef.id` = the photo's content hash) to a small,
// optimized copy kept separately (lib/biz/media.ts), so the same photo is never stored twice.

export type BizFormat = "portrait" | "landscape";
/** Design size in pixels. 4:5 (founder, 22 Dec 2026): portrait 1080×1350, landscape 1350×1080. */
export const SIZE: Record<BizFormat, { w: number; h: number }> = {
  portrait: { w: 1080, h: 1350 },
  landscape: { w: 1350, h: 1080 },
};

export type SlotId = "venue" | "speaker" | "chief" | "extra" | "logo";
/** Which part of the photo is shown: focal point (0–1 of the photo's width/height) and zoom (1 = just covers the frame). */
export type Crop = { x: number; y: number; zoom: number };
export type PhotoRef = { id: string; crop: Crop };
/** The optimized copy of a photo, as kept on this device. */
/** A kept photo. `orig` = the file the person picked (only for the "4.2 MB → 168 KB" note). */
export type Media = { w: number; h: number; bytes: number; type: string; blob: Blob; orig?: { bytes: number; w: number; h: number } };

export type Person = { photo?: PhotoRef; name: string; role: string; org: string };

export type FontId = "jakarta" | "inter" | "cormorant" | "playfair" | "cinzel";
export type Weight = "regular" | "medium" | "bold";
export type Align = "left" | "center" | "right";
/** Controlled typography: the size is a step (-2 … +2) around the design's own size, never a free number. */
export type TextStyle = { font?: FontId; size?: number; weight?: Weight; align?: Align; color?: string };

/** Parts of the invitation a person can tap in the preview. */
export type ElementId =
  | "eyebrow" | "greeting" | "title" | "purpose" | "details" | "people" | "host" | "notes" | "number" | "amount"
  | "venuePhoto" | "speaker" | "chief" | "extra" | "logo" | "qr";
/** Parts whose look (font, size, weight, alignment, colour) can be changed. */
export type StyleTarget = "eyebrow" | "greeting" | "title" | "purpose" | "details" | "people" | "host" | "notes";
export const STYLE_TARGETS: StyleTarget[] = ["eyebrow", "greeting", "title", "purpose", "details", "people", "host", "notes"];

export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
export type LabelLang = "en" | "hi" | "both";
export type Spacing = "compact" | "balanced" | "airy";

/** One guest's copy. `seq` is the guest's place in the numbering and never changes when another guest is removed,
 *  so numbers already sent stay true. `number` overrides the automatic number. `sharedAt` = when the share menu was
 *  opened for this guest (DILO cannot know whether the message was actually sent). */
export type Recipient = { id: string; name: string; greeting?: string; message?: string; number?: string; seq: number; sharedAt?: string };

export type BizInvite = {
  kind: "biz";
  v: 1;
  id: string;
  template: string;
  category: string;
  format: BizFormat;
  /** A: recipient */
  recipient: { name: string; greeting: string; line: string; message: string };
  /** B: event. `kind` = the category line printed above the title. Dates YYYY-MM-DD, times HH:MM (24 h); empty = not shown. */
  event: { kind: string; title: string; purpose: string; date: string; arrival: string; start: string; end: string; tea: string; lunch: string; dinner: string };
  /** C: venue */
  venue: { name: string; address: string; city: string; map: string; about: string; photo?: PhotoRef };
  /** D: organiser */
  host: { name: string; org: string; role: string; phone: string; logo?: PhotoRef };
  speaker: Person;
  chief: Person;
  extra: { photo?: PhotoRef; caption: string };
  /** E: additional information */
  more: { dress: string; rsvp: string; notes: string; message: string };
  /** Optional numbering ("INVITE NO. 001"). */
  numbering: { on: boolean; mode: "auto" | "manual"; start: number; manual: string; format: string; position: Corner };
  /** Optional expected contribution / commitment: information only. DILO never collects or processes money. */
  amount: { label: string; value: string };
  /** One design, many personalized invitations. */
  recipients: Recipient[];
  style: {
    palette: string;
    background: string;
    ornament: string;
    spacing: Spacing;
    labels: LabelLang;
    /** Show a QR code that opens the map link. */
    qr: boolean;
    text: Partial<Record<StyleTarget, TextStyle>>;
  };
  favorite?: boolean;
  /** Revision: +1 on every change on this phone. With `updatedAt` it decides which copy is newer when the
   *  invitation is saved in the DILO account (Step 3); the account never takes an older copy. */
  rev: number;
  history: { at: string; what: string }[];
  createdAt: string;
  updatedAt: string;
};

/** Every photo the invitation points to. */
export function photoRefs(inv: BizInvite): { slot: SlotId; ref: PhotoRef }[] {
  const out: { slot: SlotId; ref: PhotoRef }[] = [];
  if (inv.venue.photo) out.push({ slot: "venue", ref: inv.venue.photo });
  if (inv.speaker.photo) out.push({ slot: "speaker", ref: inv.speaker.photo });
  if (inv.chief.photo) out.push({ slot: "chief", ref: inv.chief.photo });
  if (inv.extra.photo) out.push({ slot: "extra", ref: inv.extra.photo });
  if (inv.host.logo) out.push({ slot: "logo", ref: inv.host.logo });
  return out;
}
