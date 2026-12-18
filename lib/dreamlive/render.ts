// DreamLive wallpaper renderer: ONE drawing function for the on-screen preview, the thumbnails and the PNG
// export (and later the Android app reads the same `Wall` JSON, spec 1). Pure canvas, no packages.
// Privacy: the estimated amount, "why" and the personal photo are never drawn.

import { categoryLabel, countdown, fmtDreamDate, fmtDreamTime, type Dream } from "./types";

export const DESIGNS = [
  { id: "royal-gold", name: "Royal Gold", hi: "शाही सुनहरा" },
  { id: "midnight", name: "Midnight Luxury", hi: "आधी रात" },
  { id: "cinematic", name: "Cinematic Vision", hi: "फ़िल्मी" },
  { id: "aura", name: "Spiritual Aura", hi: "आभा" },
  { id: "billionaire", name: "Billionaire Lifestyle", hi: "शान" },
  { id: "minimal", name: "Elegant Minimalism", hi: "सादगी" },
  { id: "himalayan", name: "Himalayan Serenity", hi: "हिमालय" },
  { id: "architectural", name: "Modern Architectural", hi: "आधुनिक" },
  { id: "golden", name: "Golden Manifestation", hi: "सुनहरा संकल्प" },
  { id: "magazine", name: "Personal Magazine Cover", hi: "मैगज़ीन कवर" },
] as const;
export type DesignId = (typeof DESIGNS)[number]["id"];

export type WallFields = { title: boolean; date: boolean; time: boolean; countdown: boolean; affirmation: boolean; progress: boolean; next: boolean };
export type Wall = {
  spec: 1;
  design: DesignId;
  fields: WallFields;
  /** Which part of the photo stays in view when it is cropped to the screen (0–1). */
  focusX: number;
  focusY: number;
  /** Photo brightness, -40…40 (%). */
  bright: number;
  /** Free edits from the canvas editor (step 3). Missing = the design as it is. */
  edit?: WallEdit;
};

/** The 5 fonts the canvas editor offers. */
export const FONTS = {
  cinzel: { name: "Cinzel", css: "Cinzel, Georgia, serif", title: "600", body: "600" },
  playfair: { name: "Playfair", css: "'Playfair Display', Georgia, serif", title: "900", body: "italic 400" },
  cormorant: { name: "Cormorant", css: "'Cormorant Garamond', Georgia, serif", title: "600", body: "italic 500" },
  jakarta: { name: "Jakarta", css: "'Plus Jakarta Sans Variable', system-ui, sans-serif", title: "800", body: "500" },
  vibes: { name: "Great Vibes", css: "'Great Vibes', cursive", title: "400", body: "400" },
} as const;
export type FontId = keyof typeof FONTS;

/** One line of the user's own words, placed anywhere (x, y = its centre, 0–1). Size is in % of the width. */
export type TextLayer = { id: string; text: string; x: number; y: number; size: number; font: FontId; color: string };
export type WallEdit = {
  /** Photo zoom (crop), 1–3, and contrast, -40…40 (%). */
  zoom: number;
  contrast: number;
  /** Colour wash over the photo, to make words easier to read. */
  overlay: { color: string; strength: number; from: "bottom" | "top" | "all" };
  /** The design's own words: moved (fractions of the screen) and resized. */
  block: { dx: number; dy: number; scale: number };
  font: FontId | "";
  ink: string;
  texts: TextLayer[];
  /** Drawing order, back to front: "block" and the text ids. */
  order: string[];
};
export const EDIT_LIMITS = { texts: 5, text: 60 };
export const blankEdit = (): WallEdit => ({ zoom: 1, contrast: 0, overlay: { color: "#000000", strength: 0, from: "bottom" }, block: { dx: 0, dy: 0, scale: 1 }, font: "", ink: "", texts: [], order: ["block"] });
export type Box = { x: number; y: number; w: number; h: number };
export type Hits = { block: Box | null; texts: Record<string, Box> };

const num = (v: unknown, min: number, max: number, dflt: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : dflt);
const hex = (v: unknown, dflt: string) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v : dflt);

/** Checks a saved wallpaper (it comes from this phone's storage) and puts every number back in range. */
export function normWall(raw: unknown, d: Pick<Dream, "category" | "affirmation" | "targetDate" | "targetTime">): Wall {
  const base = autoWall(d);
  const r = (raw ?? {}) as Partial<Wall>;
  if (r.spec !== 1 || !DESIGNS.some((x) => x.id === r.design)) return base;
  const f = (r.fields ?? {}) as Partial<WallFields>;
  const w: Wall = {
    spec: 1, design: r.design!, focusX: num(r.focusX, 0, 1, 0.5), focusY: num(r.focusY, 0, 1, 0.5), bright: num(r.bright, -40, 40, 0),
    fields: Object.fromEntries(Object.keys(DEFAULT_FIELDS).map((k) => [k, typeof f[k as keyof WallFields] === "boolean" ? f[k as keyof WallFields] : base.fields[k as keyof WallFields]])) as WallFields,
  };
  if (r.edit) {
    const e = r.edit, b = blankEdit();
    const texts = (Array.isArray(e.texts) ? e.texts : []).slice(0, EDIT_LIMITS.texts).filter((t) => t && typeof t.id === "string" && typeof t.text === "string").map((t) => ({
      id: t.id.slice(0, 40), text: t.text.slice(0, EDIT_LIMITS.text), x: num(t.x, 0, 1, 0.5), y: num(t.y, 0, 1, 0.5), size: num(t.size, 3, 20, 7),
      font: (t.font in FONTS ? t.font : "jakarta") as FontId, color: hex(t.color, "#ffffff"),
    }));
    const ids = ["block", ...texts.map((t) => t.id)];
    const order = (Array.isArray(e.order) ? e.order : []).filter((id, i, a) => ids.includes(id) && a.indexOf(id) === i);
    w.edit = {
      zoom: num(e.zoom, 1, 3, 1), contrast: num(e.contrast, -40, 40, 0),
      overlay: { color: hex(e.overlay?.color, "#000000"), strength: num(e.overlay?.strength, 0, 80, 0), from: (["bottom", "top", "all"] as const).find((v) => v === e.overlay?.from) ?? "bottom" },
      block: { dx: num(e.block?.dx, -0.5, 0.5, 0), dy: num(e.block?.dy, -0.9, 0.9, 0), scale: num(e.block?.scale, 0.6, 1.6, 1) },
      font: e.font && e.font in FONTS ? e.font : b.font, ink: e.ink ? hex(e.ink, "") : "",
      texts, order: [...order, ...ids.filter((id) => !order.includes(id))],
    };
  }
  return w;
}
export type Target = "lock" | "home";

export const DEFAULT_FIELDS: WallFields = { title: true, date: true, time: false, countdown: true, affirmation: true, progress: false, next: false };

/** The design that suits each kind of dream best ("Auto layout"). */
const AUTO: Record<string, DesignId> = {
  home: "royal-gold", car: "billionaire", business: "architectural", freedom: "golden", career: "magazine", education: "minimal",
  travel: "cinematic", family: "aura", relationships: "aura", health: "himalayan", spiritual: "aura", lifestyle: "midnight",
  growth: "minimal", giving: "golden", retirement: "himalayan", custom: "midnight",
};

/** One tap: the best design for this dream, the usual fields, photo centred. */
export function autoWall(d: Pick<Dream, "category" | "affirmation" | "targetDate" | "targetTime">): Wall {
  return {
    spec: 1, design: AUTO[d.category] ?? "midnight", focusX: 0.5, focusY: 0.5, bright: 0,
    fields: { ...DEFAULT_FIELDS, affirmation: !!d.affirmation.trim(), date: !!d.targetDate, countdown: !!d.targetDate, time: !!d.targetTime },
  };
}

/** Lock screen: keep text out of the clock (top) and the shortcuts/fingerprint area (bottom). Home: icons cover most of it. */
export const SAFE: Record<Target, { top: number; bottom: number }> = { lock: { top: 0.3, bottom: 0.85 }, home: { top: 0.07, bottom: 0.24 } };

/** Fonts the designs use; wait for them before drawing so the PNG isn't drawn in a fallback font. */
export const WALL_FONTS = ["600 40px Cinzel", "900 40px 'Playfair Display'", "italic 400 40px 'Playfair Display'", "400 40px 'Great Vibes'",
  "700 40px 'Space Mono'", "600 40px 'Cormorant Garamond'", "italic 500 40px 'Cormorant Garamond'", "800 40px 'Plus Jakarta Sans Variable'"];
export const loadWallFonts = () => Promise.all(WALL_FONTS.map((f) => document.fonts.load(f).catch(() => []))).then(() => undefined);

type Ctx = CanvasRenderingContext2D;
/** `cd` marks a countdown line and holds its template ({n} = days, {DAYS} = DAY/DAYS) for the Android app. */
type Line = { text: string; font: string; color: string; gap: number; spacing?: number; maxLines?: number; cd?: string };

/**
 * A countdown line the Android app draws itself, so "days to go" stays right every day.
 * Positions and sizes are fractions of the picture's width (x, size, spacing, shadow) or height (y).
 */
export type CdItem = {
  tpl: string; x: number; y: number; align: "left" | "center";
  font: { family: "cinzel" | "playfair" | "spacemono" | "jakarta" | "cormorant" | "vibes"; weight: number; italic: boolean; size: number };
  color: string; spacing: number; shadow: number;
};
/** Filled by renderWall when the countdown is left out of the picture: what to draw before / on the day. */
export type Live = { future: CdItem[]; today: CdItem[] };

function fontSpec(css: string, W: number): CdItem["font"] {
  const m = /^(italic )?(\d+) ([\d.]+)px (.+)$/.exec(css.trim());
  const fam = m?.[4] ?? "";
  const family = /Cinzel/.test(fam) ? "cinzel" : /Playfair/.test(fam) ? "playfair" : /Space Mono/.test(fam) ? "spacemono"
    : /Cormorant/.test(fam) ? "cormorant" : /Great Vibes/.test(fam) ? "vibes" : "jakarta";
  return { family, weight: Number(m?.[2] ?? 700), italic: !!m?.[1], size: Number(m?.[3] ?? 16) / W };
}
type Style = {
  align: "left" | "center";
  /** Where the text block sits inside the safe area. */
  place: "bottom" | "center" | "top";
  title: (u: number) => string; body: (u: number) => string; small: (u: number) => string;
  ink: string; muted: string; accent: string;
  caps?: boolean; big?: boolean; script?: boolean;
  bg: (x: Ctx, W: number, H: number, img: HTMLImageElement | null, w: Wall, d: Dream) => void;
  deco?: (x: Ctx, W: number, H: number, t: Target) => void;
};

const SERIF = "'Cormorant Garamond', Georgia, serif";
const SANS = "'Plus Jakarta Sans Variable', 'Inter Variable', system-ui, sans-serif";

/** Draws the photo like CSS object-fit: cover, keeping the focus point in view. */
function cover(x: Ctx, img: HTMLImageElement, dx: number, dy: number, dw: number, dh: number, w: Wall) {
  const s = Math.max(dw / img.naturalWidth, dh / img.naturalHeight) * (w.edit?.zoom ?? 1);
  const sw = dw / s, sh = dh / s;
  const sx = Math.min(Math.max(0, img.naturalWidth * w.focusX - sw / 2), img.naturalWidth - sw);
  const sy = Math.min(Math.max(0, img.naturalHeight * w.focusY - sh / 2), img.naturalHeight - sh);
  x.save();
  const c = w.edit?.contrast ?? 0;
  if (w.bright || c) x.filter = `brightness(${1 + w.bright / 100}) contrast(${1 + c / 100})`;
  x.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  x.restore();
}
/** No photo yet: a calm gradient with the dream's sign. */
function noPhoto(x: Ctx, dx: number, dy: number, dw: number, dh: number, d: Dream, from = "#3a1ecf", to = "#0a1440") {
  const g = x.createLinearGradient(dx, dy, dx + dw, dy + dh);
  g.addColorStop(0, from); g.addColorStop(1, to);
  x.fillStyle = g; x.fillRect(dx, dy, dw, dh);
  x.font = `${Math.round(Math.min(dw, dh) * 0.3)}px system-ui, sans-serif`;
  x.textAlign = "center"; x.textBaseline = "middle"; x.globalAlpha = 0.85;
  x.fillText(categoryLabel(d).icon, dx + dw / 2, dy + dh / 2);
  x.globalAlpha = 1;
}
const photo = (x: Ctx, img: HTMLImageElement | null, dx: number, dy: number, dw: number, dh: number, w: Wall, d: Dream, from?: string, to?: string) =>
  img ? cover(x, img, dx, dy, dw, dh, w) : noPhoto(x, dx, dy, dw, dh, d, from, to);
function fade(x: Ctx, y0: number, y1: number, W: number, color: string, from = 0, to = 1) {
  const g = x.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, color.replace("A", String(from))); g.addColorStop(1, color.replace("A", String(to)));
  x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
}

/** Splits text into at most `max` lines that fit `width` (the last one gets "…"). */
function wrap(x: Ctx, text: string, width: number, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (x.measureText(t).width <= width || !cur) cur = t; else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > max) { lines.length = max; let l = lines[max - 1]; while (l && x.measureText(`${l}…`).width > width) l = l.slice(0, -1); lines[max - 1] = `${l.trimEnd()}…`; }
  return lines;
}
const size = (font: string) => Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16);

const STYLES: Record<DesignId, Style> = {
  "royal-gold": {
    align: "center", place: "bottom", ink: "#fff6e0", muted: "#f1dfb3", accent: "#f5c46b", caps: true,
    title: (u) => `600 ${u * 7.4}px Cinzel, Georgia, serif`, body: (u) => `italic 500 ${u * 5.2}px ${SERIF}`, small: (u) => `600 ${u * 4}px Cinzel, Georgia, serif`,
    bg: (x, W, H, img, w, d) => { photo(x, img, 0, 0, W, H, w, d, "#5a3a10", "#140c05"); fade(x, H * 0.3, H * 0.62, W, "rgba(12,8,2,A)", 0, 0.9); x.fillStyle = "rgba(12,8,2,.9)"; x.fillRect(0, H * 0.62, W, H * 0.38); },
    deco: (x, W, H) => {
      const u = W / 100; x.strokeStyle = "#d9a843"; x.lineWidth = u * 0.5; x.strokeRect(u * 4, u * 4, W - u * 8, H - u * 8);
      x.lineWidth = u * 0.2; x.strokeRect(u * 5.6, u * 5.6, W - u * 11.2, H - u * 11.2);
    },
  },
  midnight: {
    align: "left", place: "bottom", ink: "#ffffff", muted: "#c9c3e6", accent: "#b9a7ff", big: true,
    title: (u) => `900 ${u * 9}px 'Playfair Display', Georgia, serif`, body: (u) => `italic 400 ${u * 4.6}px 'Playfair Display', Georgia, serif`, small: (u) => `700 ${u * 3.6}px ${SANS}`,
    bg: (x, W, H, img, w, d) => { x.fillStyle = "#0b1030"; x.fillRect(0, 0, W, H); photo(x, img, 0, 0, W, H * 0.66, w, d); fade(x, H * 0.3, H * 0.66, W, "rgba(11,16,48,A)"); },
  },
  cinematic: {
    align: "center", place: "bottom", ink: "#ffffff", muted: "#d8d8d8", accent: "#ffd27a", caps: true,
    title: (u) => `800 ${u * 6.4}px ${SANS}`, body: (u) => `italic 500 ${u * 4.8}px ${SERIF}`, small: (u) => `700 ${u * 3.4}px 'Space Mono', monospace`,
    bg: (x, W, H, img, w, d) => { photo(x, img, 0, 0, W, H, w, d, "#1b1b1b", "#000"); x.fillStyle = "#000"; x.fillRect(0, 0, W, H * 0.12); fade(x, H * 0.55, H * 0.7, W, "rgba(0,0,0,A)", 0, 1); x.fillStyle = "#000"; x.fillRect(0, H * 0.7, W, H * 0.3); },
  },
  aura: {
    align: "center", place: "center", ink: "#fff8ef", muted: "#e8dcff", accent: "#ffd98a", script: true,
    title: (u) => `600 ${u * 6.6}px ${SERIF}`, body: (u) => `italic 500 ${u * 5.6}px ${SERIF}`, small: (u) => `700 ${u * 3.4}px ${SANS}`,
    bg: (x, W, H, img, w, d) => {
      const g = x.createRadialGradient(W / 2, H * 0.44, 0, W / 2, H * 0.44, H * 0.7);
      g.addColorStop(0, "#6a3fb8"); g.addColorStop(0.45, "#2a1458"); g.addColorStop(1, "#0d0820");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const r = W * 0.27, cx = W / 2, cy = H * 0.44;
      for (let i = 4; i >= 1; i--) { x.beginPath(); x.arc(cx, cy, r + i * W * 0.03, 0, Math.PI * 2); x.strokeStyle = `rgba(255,217,138,${0.08 * (5 - i)})`; x.lineWidth = W * 0.006; x.stroke(); }
      x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip(); photo(x, img, cx - r, cy - r, r * 2, r * 2, w, d, "#8a5cd6", "#2a1458"); x.restore();
    },
  },
  billionaire: {
    align: "left", place: "bottom", ink: "#ffffff", muted: "#d6cdb8", accent: "#e8c066", caps: true, big: true,
    title: (u) => `600 ${u * 6}px Cinzel, Georgia, serif`, body: (u) => `italic 500 ${u * 4.6}px ${SERIF}`, small: (u) => `700 ${u * 3.4}px 'Space Mono', monospace`,
    bg: (x, W, H, img, w, d) => { photo(x, img, 0, 0, W, H, w, d, "#2b2b2b", "#050505"); fade(x, H * 0.4, H * 0.6, W, "rgba(5,5,5,A)", 0, 0.95); x.fillStyle = "rgba(5,5,5,.95)"; x.fillRect(0, H * 0.6, W, H * 0.4); },
    deco: (x, W, H) => { x.strokeStyle = "#c9a14a"; x.lineWidth = W * 0.003; for (const y of [0.88]) { x.beginPath(); x.moveTo(W * 0.07, H * y); x.lineTo(W * 0.93, H * y); x.stroke(); } },
  },
  minimal: {
    align: "left", place: "bottom", ink: "#1b1530", muted: "#4e4866", accent: "#6c4ce0",
    title: (u) => `600 ${u * 7.6}px ${SERIF}`, body: (u) => `italic 500 ${u * 4.8}px ${SERIF}`, small: (u) => `700 ${u * 3.3}px ${SANS}`,
    bg: (x, W, H, img, w, d) => {
      x.fillStyle = "#f4f1ea"; x.fillRect(0, 0, W, H);
      const m = W * 0.08, top = H * 0.1, h = H * 0.5;
      x.save(); x.beginPath(); x.roundRect(m, top, W - m * 2, h, W * 0.04); x.clip(); photo(x, img, m, top, W - m * 2, h, w, d, "#d8d2c4", "#b9b1a0"); x.restore();
    },
  },
  himalayan: {
    align: "center", place: "bottom", ink: "#ffffff", muted: "#dceaf7", accent: "#bfe3ff",
    title: (u) => `800 ${u * 7.2}px ${SANS}`, body: (u) => `italic 500 ${u * 5}px ${SERIF}`, small: (u) => `700 ${u * 3.4}px ${SANS}`,
    bg: (x, W, H, img, w, d) => {
      photo(x, img, 0, 0, W, H, w, d, "#7fb2d9", "#1d3b5c"); fade(x, H * 0.3, H * 0.6, W, "rgba(14,36,64,A)", 0, 0.88); x.fillStyle = "rgba(14,36,64,.88)"; x.fillRect(0, H * 0.6, W, H * 0.4);
      x.fillStyle = "rgba(255,255,255,.14)"; x.beginPath(); x.moveTo(0, H * 0.9);
      for (const [px, py] of [[0.15, 0.8], [0.3, 0.86], [0.5, 0.74], [0.68, 0.84], [0.85, 0.78], [1, 0.86]]) x.lineTo(W * px, H * py);
      x.lineTo(W, H); x.lineTo(0, H); x.fill();
    },
  },
  architectural: {
    align: "left", place: "bottom", ink: "#141414", muted: "#4a4a4a", accent: "#c4471d", caps: true,
    title: (u) => `800 ${u * 7}px ${SANS}`, body: (u) => `500 ${u * 4}px ${SANS}`, small: (u) => `700 ${u * 3.2}px 'Space Mono', monospace`,
    bg: (x, W, H, img, w, d) => {
      x.fillStyle = "#e9e6e1"; x.fillRect(0, 0, W, H);
      x.save(); x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0); x.lineTo(W, H * 0.5); x.lineTo(0, H * 0.6); x.closePath(); x.clip();
      photo(x, img, 0, 0, W, H * 0.6, w, d, "#8d8d8d", "#3a3a3a"); x.restore();
    },
    deco: (x, W, H) => { x.strokeStyle = "rgba(20,20,20,.18)"; x.lineWidth = 1; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo((W / 6) * i, H * 0.6); x.lineTo((W / 6) * i, H); x.stroke(); } },
  },
  golden: {
    align: "center", place: "bottom", ink: "#fff6e0", muted: "#f0e2ff", accent: "#ffcf5a", script: true,
    title: (u) => `600 ${u * 6.6}px Cinzel, Georgia, serif`, body: (u) => `400 ${u * 7.4}px 'Great Vibes', cursive`, small: (u) => `700 ${u * 3.4}px ${SANS}`,
    bg: (x, W, H, img, w, d) => {
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#3a1ecf"); g.addColorStop(1, "#120a3a"); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = "#ffcf5a"; for (let i = 0; i < 40; i++) { const sx = ((i * 97) % 100) / 100, sy = ((i * 61) % 100) / 100; x.globalAlpha = 0.25 + ((i * 13) % 10) / 20; x.beginPath(); x.arc(W * sx, H * sy, W * 0.004 + (i % 3) * W * 0.002, 0, Math.PI * 2); x.fill(); }
      x.globalAlpha = 1;
      const aw = W * 0.6, ah = H * 0.32, ax = (W - aw) / 2, ay = H * 0.3;
      x.save(); x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + aw / 2); x.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); x.lineTo(ax + aw, ay + ah); x.closePath();
      x.clip(); photo(x, img, ax, ay, aw, ah, w, d, "#6c4ce0", "#2a1458"); x.restore();
      x.strokeStyle = "#ffcf5a"; x.lineWidth = W * 0.006; x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + aw / 2); x.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); x.lineTo(ax + aw, ay + ah); x.stroke();
    },
  },
  magazine: {
    align: "left", place: "bottom", ink: "#ffffff", muted: "#f2f2f2", accent: "#ff4d7e", caps: true,
    title: (u) => `900 ${u * 8.4}px 'Playfair Display', Georgia, serif`, body: (u) => `italic 400 ${u * 4.6}px 'Playfair Display', Georgia, serif`, small: (u) => `700 ${u * 3.4}px ${SANS}`,
    bg: (x, W, H, img, w, d) => { photo(x, img, 0, 0, W, H, w, d, "#e0457b", "#1b1530"); fade(x, H * 0.45, H * 0.75, W, "rgba(0,0,0,A)", 0, 0.88); x.fillStyle = "rgba(0,0,0,.88)"; x.fillRect(0, H * 0.75, W, H * 0.25); fade(x, 0, H * 0.45, W, "rgba(0,0,0,A)", 0.35, 0); },
    // Masthead just under the lock-screen clock; left out on the home screen, where app icons would cover it.
    deco: (x, W, H, t) => {
      if (t !== "lock") return;
      x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "top";
      x.font = `900 ${W * 0.17}px 'Playfair Display', Georgia, serif`; x.fillText("DREAMS", W / 2, H * SAFE.lock.top);
      x.font = `700 ${W * 0.03}px 'Plus Jakarta Sans Variable', sans-serif`; x.fillText("THE  PERSONAL  ISSUE", W / 2, H * SAFE.lock.top + W * 0.2);
    },
  },
};

/** The text lines for a dream, in drawing order. Days left is worked out at draw time. */
function lines(d: Dream, w: Wall, s: Style, u: number, t: Target, now: Date): Line[] {
  // `u` here is already multiplied by the editor's text size.
  const f = t === "home" ? { ...w.fields, affirmation: false, progress: false, next: false, time: false } : w.fields;
  const out: Line[] = [];
  const c = countdown(d, now);
  const cat = categoryLabel(d).en;
  if (f.title) out.push({ text: `${categoryLabel(d).icon} ${cat.toUpperCase()}`, font: s.small(u), color: s.accent, gap: u * 2, spacing: u * 0.5 });
  if (f.title && d.title) out.push({ text: s.caps ? d.title.toUpperCase() : d.title, font: s.title(u), color: s.ink, gap: u * 2.4, maxLines: 3, spacing: s.caps ? u * 0.2 : 0 });
  const when = [f.date && d.targetDate ? fmtDreamDate(d.targetDate) : "", f.time && d.targetTime ? fmtDreamTime(d.targetTime) : ""].filter(Boolean).join(" · ");
  if (when) out.push({ text: when, font: s.small(u), color: s.muted, gap: u * 2, spacing: u * 0.2 });
  if (f.countdown && c.state === "future") {
    if (s.big && t === "lock") out.push({ text: c.days.toLocaleString("en-IN"), font: `900 ${u * 16}px 'Playfair Display', Georgia, serif`, color: s.accent, gap: 0, cd: "{n}" }, { text: c.days === 1 ? "DAY TO GO" : "DAYS TO GO", font: s.small(u), color: s.muted, gap: u * 3, spacing: u * 0.6, cd: "{DAYS} TO GO" });
    else out.push({ text: `${c.days.toLocaleString("en-IN")} ${c.days === 1 ? "day" : "days"} to go`.toUpperCase(), font: s.small(u), color: s.accent, gap: u * 2.4, spacing: u * 0.4, cd: "{n} {DAYS} TO GO" });
  } else if (f.countdown && c.state === "today") out.push({ text: "TODAY IS THE DAY", font: s.small(u), color: s.accent, gap: u * 2.4, spacing: u * 0.4, cd: "TODAY IS THE DAY" });
  if (f.affirmation && d.affirmation.trim()) out.push({ text: d.affirmation.trim(), font: s.body(u), color: s.ink, gap: u * 2.4, maxLines: s.script ? 3 : 4 });
  if (f.next) { const n = d.actions.find((a) => !a.done); if (n) out.push({ text: `Next step: ${n.title}`, font: s.small(u), color: s.muted, gap: u * 2 }); }
  return out;
}

/** Draws one wallpaper. `W×H` is the export size; the same call makes the preview and the thumbnails. */
/** `live` given = the countdown is left out of the picture and described in `live` instead (Android pack). */
export function renderWall(x: Ctx, W: number, H: number, d: Dream, img: HTMLImageElement | null, w: Wall, t: Target = "lock", now = new Date(), live?: Live): Hits {
  const e = w.edit;
  const s = restyle(STYLES[w.design] ?? STYLES.midnight, e);
  const u = W / 100;
  const hits: Hits = { block: null, texts: {} };
  x.save();
  x.clearRect(0, 0, W, H);
  s.bg(x, W, H, img, w, d);
  if (e?.overlay.strength) overlay(x, W, H, e.overlay);
  s.deco?.(x, W, H, t);
  for (const id of e?.order ?? ["block"]) {
    if (id === "block") hits.block = drawBlock(x, W, H, d, w, s, u, t, now, live);
    else { const l = e?.texts.find((v) => v.id === id); if (l) hits.texts[id] = drawText(x, W, H, l); }
  }
  x.restore();
  return hits;
}

/** The editor's font and colour choices, applied on top of the design. */
function restyle(s: Style, e?: WallEdit): Style {
  if (!e || (!e.font && !e.ink)) return s;
  const out = { ...s };
  if (e.font) {
    const F = FONTS[e.font];
    out.title = (u) => `${F.title} ${size(s.title(u))}px ${F.css}`;
    out.body = (u) => `${F.body} ${size(s.body(u))}px ${F.css}`;
    if (e.font === "vibes") out.caps = false;
  }
  if (e.ink) { out.ink = e.ink; out.muted = e.ink; }
  return out;
}

function overlay(x: Ctx, W: number, H: number, o: WallEdit["overlay"]) {
  const a = o.strength / 100;
  const rgb = [1, 3, 5].map((i) => parseInt(o.color.slice(i, i + 2), 16)).join(",");
  if (o.from === "all") { x.fillStyle = `rgba(${rgb},${a})`; x.fillRect(0, 0, W, H); return; }
  const g = x.createLinearGradient(0, o.from === "bottom" ? H : 0, 0, o.from === "bottom" ? 0 : H);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.65, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}

/** One of the user's own text lines, centred on (x, y). */
function drawText(x: Ctx, W: number, H: number, l: TextLayer): Box {
  const u = W / 100, F = FONTS[l.font], px = l.size * u;
  x.save();
  x.font = `${F.title} ${px}px ${F.css}`; if ("letterSpacing" in x) x.letterSpacing = "0px";
  const rows = wrap(x, l.text, u * 86, 3);
  const lh = px * 1.18, h = rows.length * lh, wMax = Math.max(...rows.map((r) => x.measureText(r).width), u);
  const cx = l.x * W, top = l.y * H - h / 2;
  x.textAlign = "center"; x.textBaseline = "top"; x.fillStyle = l.color;
  x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = u * 1.2;
  rows.forEach((r, i) => x.fillText(r, cx, top + i * lh));
  x.restore();
  return { x: (cx - wMax / 2) / W, y: top / H, w: wMax / W, h: h / H };
}

/** The design's own words (title, date, days to go …), placed in the safe area, then moved/resized by the editor. */
function drawBlock(x: Ctx, W: number, H: number, d: Dream, w: Wall, s: Style, u0: number, t: Target, now: Date, live?: Live): Box | null {
  const b = w.edit?.block ?? { dx: 0, dy: 0, scale: 1 };
  const u = u0 * b.scale;
  x.save();

  const pad = u0 * 9, maxW = W - pad * 2;
  const tx = (s.align === "center" ? W / 2 : pad) + b.dx * W;
  const all = lines(d, w, s, u, t, now);
  const showProgress = t === "lock" && w.fields.progress && d.progress > 0;
  // measure
  type Laid = Line & { rows: string[] };
  const laid: Laid[] = all.map((l) => { x.font = l.font; if ("letterSpacing" in x) x.letterSpacing = `${l.spacing ?? 0}px`; return { ...l, rows: wrap(x, l.text, maxW, l.maxLines ?? 2) }; });
  const height = laid.reduce((h, l) => h + l.rows.length * size(l.font) * 1.18 + l.gap, 0) + (showProgress ? u * 5 : 0);
  const top = H * SAFE[t].top, bottom = H * SAFE[t].bottom;
  let y = s.place === "top" ? top : s.place === "center" ? Math.max(top, (top + bottom) / 2 - height / 2) : Math.max(top, bottom - height);
  if (w.design === "aura" && t === "lock") y = Math.max(y, H * 0.44 + W * 0.36); // under the halo
  if (w.design === "minimal" && t === "lock") y = Math.max(y, H * 0.63);
  y = Math.min(Math.max(0, y + b.dy * H), Math.max(0, H - height));
  if (!laid.length && !showProgress) { x.restore(); return null; }
  const box: Box = { x: (pad + b.dx * W) / W, y: y / H, w: maxW / W, h: height / H };

  const darkInk = s.ink === "#1b1530" || s.ink === "#141414";
  // Home screen: the text sits over the bright top of the photo, so it gets a soft panel to stay readable.
  if (t === "home") {
    x.fillStyle = darkInk ? "rgba(255,255,255,.78)" : "rgba(0,0,0,.5)";
    x.beginPath(); x.roundRect(pad + b.dx * W - u0 * 4, y - u0 * 3, maxW + u0 * 8, height + u0 * 4, u0 * 4); x.fill();
  }
  x.textAlign = s.align; x.textBaseline = "top";
  x.shadowColor = darkInk ? "transparent" : "rgba(0,0,0,.45)"; x.shadowBlur = u * 1.2;
  const shadow = darkInk ? 0 : 1.2 / 100;
  for (const l of laid) {
    x.font = l.font; x.fillStyle = l.color; if ("letterSpacing" in x) x.letterSpacing = `${l.spacing ?? 0}px`;
    if (live && l.cd) {
      const item: CdItem = { tpl: l.cd, x: tx / W, y: y / H, align: s.align, font: fontSpec(l.font, W), color: l.color, spacing: (l.spacing ?? 0) / W, shadow };
      if (l.cd === "TODAY IS THE DAY") live.today.push(item);
      else {
        // On the day itself the app shows "TODAY IS THE DAY" where the countdown starts.
        if (!live.future.length) live.today.push({ ...item, tpl: "TODAY IS THE DAY", font: fontSpec(s.small(u), W), color: s.accent, spacing: (u * 0.4) / W });
        live.future.push(item);
      }
      y += size(l.font) * 1.18 + l.gap;
      continue;
    }
    for (const r of l.rows) { x.fillText(r, tx, y); y += size(l.font) * 1.18; }
    y += l.gap;
  }
  if (showProgress) {
    x.shadowColor = "transparent";
    const bw = Math.min(maxW, u * 60), bx = (s.align === "center" ? (W - bw) / 2 : pad) + b.dx * W;
    x.fillStyle = "rgba(255,255,255,.25)"; x.beginPath(); x.roundRect(bx, y, bw, u * 1.4, u); x.fill();
    x.fillStyle = s.accent; x.beginPath(); x.roundRect(bx, y, (bw * d.progress) / 100, u * 1.4, u); x.fill();
    x.font = s.small(u); x.fillStyle = s.muted; x.textAlign = s.align; x.fillText(`${d.progress}%`, s.align === "center" ? tx : bx, y + u * 2.4);
  }
  x.restore();
  return box;
}

/** The finished PNG (data URL) at the export size, or "" if this browser can't make one. */
export function makePng(d: Dream, img: HTMLImageElement | null, w: Wall, t: Target, sz: { w: number; h: number }) {
  const c = document.createElement("canvas");
  c.width = sz.w; c.height = sz.h;
  const x = c.getContext("2d");
  if (!x) return "";
  renderWall(x, sz.w, sz.h, d, img, w, t);
  return c.toDataURL("image/png");
}

/** True when a box reaches into the lock-screen clock or the bottom shortcuts. */
export const inUnsafe = (b: Box | null | undefined) => !!b && (b.y < SAFE.lock.top - 0.005 || b.y + b.h > SAFE.lock.bottom + 0.005);

/** Export size for this phone: its screen in real pixels, kept within 720–1440 px wide. */
export function phoneSize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 4);
  let w = Math.round(window.screen.width * dpr), h = Math.round(window.screen.height * dpr);
  if (w > h) [w, h] = [h, w];
  const k = w < 720 ? 720 / w : w > 1440 ? 1440 / w : 1;
  return { w: Math.round(w * k), h: Math.round(h * k) };
}

export const wallFileName = (d: Pick<Dream, "title">, t: Target) =>
  `dreamlive-${(d.title || "dream").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "dream"}-${t}.png`;
