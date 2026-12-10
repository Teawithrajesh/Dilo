import type { Invitation } from "./types";

// What each invitation package allows. The SAME rules live in the database (supabase/migrations/0007_invitations.sql,
// function public.invitation_apply_package), which enforces them when an invitation is published.
// The builder uses this file only to show locks; it is never the real check.
// No payment exists yet (T7): in the demo the organiser can switch packages freely to try them.

export type PackageId = "basic" | "premium" | "luxury";

export type Entitlements = {
  /** Couple portraits, cover photo, Our Story, function photos. */
  photos: boolean;
  /** How many functions (Haldi, Mehndi …) the invitation may list. */
  maxEvents: number;
  /** Background music from the approved tracks. */
  music: boolean;
  /** The design's extra colour palettes (the first palette is always allowed). */
  palettes: boolean;
  /** Guests can RSVP (and the host sees the replies). */
  rsvp: boolean;
  /** Family accordion (bride's side / groom's side). */
  extras: boolean;
  /** Photo gallery size (0 = no gallery). */
  gallery: number;
  /** Choose a different opening animation from other designs. */
  openings: boolean;
  /** Guest Pass: a personal link per family (on this phone in the demo; in the database on the live site, migration 0008). */
  passes: boolean;
};

export const PACKAGES: Record<PackageId, { name: string; hi: string; blurb: string; can: Entitlements }> = {
  basic: {
    name: "Basic", hi: "बेसिक",
    blurb: "One design, names, text, date, venue and a permanent link.",
    can: { photos: false, maxEvents: 1, music: false, palettes: false, rsvp: false, extras: false, gallery: 0, openings: false, passes: false },
  },
  premium: {
    name: "Premium", hi: "प्रीमियम",
    blurb: "Basic + photos, every function, music, colour choices, family, RSVP and Guest Pass.",
    can: { photos: true, maxEvents: 12, music: true, palettes: true, rsvp: true, extras: true, gallery: 6, openings: false, passes: true },
  },
  luxury: {
    name: "Luxury", hi: "लग्ज़री",
    blurb: "Premium + a 24-photo gallery and a choice of opening animations.",
    can: { photos: true, maxEvents: 12, music: true, palettes: true, rsvp: true, extras: true, gallery: 24, openings: true, passes: true },
  },
};

export const PACKAGE_IDS = Object.keys(PACKAGES) as PackageId[];
export const isPackage = (v: unknown): v is PackageId => typeof v === "string" && v in PACKAGES;

/** The invitation as the package allows it to be published. Content the package doesn't include is removed,
 *  never hidden with CSS, so it can't leak into the public page. */
export function applyPackage(inv: Invitation, pkg: PackageId): Invitation {
  const c = PACKAGES[pkg].can;
  const out: Invitation = { ...inv, events: inv.events.slice(0, c.maxEvents) };
  if (!c.photos) {
    out.coverPhoto = ""; out.photoA = ""; out.photoB = "";
    out.story = (inv.story ?? []).map((x) => ({ ...x, photo: "" }));
    out.events = out.events.map((e) => ({ ...e, photo: "" }));
  }
  if (!c.music) out.musicOff = true;
  if (!c.palettes) out.palette = undefined;
  if (!c.extras) { out.familyA = []; out.familyB = []; }
  out.gallery = (inv.gallery ?? []).slice(0, c.gallery);
  if (!c.openings) out.opening = undefined;
  out.rsvpOff = !c.rsvp;
  return out;
}

/** Things in the draft that the package will drop when publishing (shown to the organiser before publishing). */
export function packageLosses(inv: Invitation, pkg: PackageId): string[] {
  const c = PACKAGES[pkg].can;
  const out: string[] = [];
  const hasPhotos = !!(inv.coverPhoto || inv.photoA || inv.photoB || (inv.story ?? []).some((x) => x.photo) || inv.events.some((e) => e.photo));
  if (!c.photos && hasPhotos) out.push("photos");
  if (inv.events.length > c.maxEvents) out.push(`functions after the first ${c.maxEvents}`);
  if (!c.music && !inv.musicOff) out.push("music");
  if (!c.palettes && inv.palette) out.push("colour choice");
  if (!c.extras && ((inv.familyA ?? []).length || (inv.familyB ?? []).length)) out.push("family");
  if ((inv.gallery ?? []).length > c.gallery) out.push(c.gallery ? `gallery photos after ${c.gallery}` : "gallery");
  if (!c.openings && inv.opening) out.push("opening choice");
  return out;
}
