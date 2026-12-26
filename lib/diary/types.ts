// My Diary · मेरी डायरी, Step 1 (founder, 26 Dec 2026: speak → page, T29). Everything stays on this phone for now;
// the account copy is Step 4 (migration 0023, separate approval).

export type CoverId = "leather" | "midnight" | "velvet";
export type StyleId = "ivory" | "rose" | "midnight";
export type LangId = "hi" | "en";
export type PhotoMode = "original" | "colour" | "bw";

/** One diary page. `day` is set the moment the first word or photo goes on it, never typed in. */
export type DiaryPage = {
  id: string;
  day: string | null;      // "YYYY-MM-DD", the phone's local date when writing started
  started: string | null;  // "HH:MM"
  edited: string | null;   // a later day on which this page was changed
  text: string;
  photo: Blob | null;      // the original photo, ≤ 200 KB JPEG; sketches are drawn from it again when needed
  mode: PhotoMode;
  strength: 1 | 2 | 3;
};

export type DiaryBook = {
  name: string;
  cover: CoverId;
  style: StyleId;
  lang: LangId;
  consent: boolean;        // said yes to the speech-service note once
  opened: boolean;         // the cover has been opened before
  order: string[];         // page ids, oldest first
};

export const COVERS: { id: CoverId; label: string }[] = [
  { id: "leather", label: "भूरा चमड़ा · Leather" },
  { id: "midnight", label: "तारों भरी रात · Midnight" },
  { id: "velvet", label: "मखमल · Velvet" },
];
export const STYLES: { id: StyleId; label: string }[] = [
  { id: "ivory", label: "क्लासिक · Ivory" },
  { id: "rose", label: "गुलाबी · Rose" },
  { id: "midnight", label: "रात · Midnight" },
];
export const LANGS: { id: LangId; label: string; bcp: string }[] = [
  { id: "hi", label: "हिंदी", bcp: "hi-IN" },
  { id: "en", label: "English", bcp: "en-IN" },
];
export const MODES: { id: PhotoMode; label: string }[] = [
  { id: "original", label: "असली · Original" },
  { id: "colour", label: "रंगीन स्केच · Colour sketch" },
  { id: "bw", label: "ब्लैक एंड वाइट स्केच · B&W sketch" },
];
export const STRENGTHS: { id: 1 | 2 | 3; label: string }[] = [
  { id: 1, label: "हल्का · Light" },
  { id: 2, label: "मध्यम · Medium" },
  { id: 3, label: "गहरा · Dark" },
];
export const NAME_MAX = 28;
export const TEXT_MAX = 20000;

export const newPage = (): DiaryPage => ({
  id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
  day: null, started: null, edited: null, text: "", photo: null, mode: "original", strength: 2,
});
export const newBook = (): DiaryBook => ({ name: "", cover: "leather", style: "ivory", lang: "hi", consent: false, opened: false, order: [] });
