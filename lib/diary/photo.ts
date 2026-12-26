"use client";

import type { PhotoMode } from "./types";

// Photos for the diary: opened and made small on the phone (≤ 200 KB, DILO rule), never uploaded in Step 1.
// Learned in the preview (26 Dec 2026): phones and browsers differ, so a photo is opened 3 ways, and HEIC photos
// (many Samsung / iPhone pictures) are recognised, because Chrome and Brave can't open them.
// HEIC is turned into a normal picture on the phone with heic-to (founder approved, 26 Dec 2026: "heic-to जोड़ो";
// LGPL-3.0, credited on /privacy/). Its ~3 MB code loads only when a HEIC photo is chosen, and the photo never leaves the phone.

export const MAX_PHOTO = 200 * 1024;

export class PhotoError extends Error {
  constructor(public step: string, public kind = "") { super(step); }
}

type Decoded = { src: CanvasImageSource; w: number; h: number; done?: () => void };

const imgFrom = (url: string) => new Promise<HTMLImageElement>((ok, no) => {
  const im = new Image();
  im.onload = () => (im.naturalWidth ? ok(im) : no(new Error("empty")));
  im.onerror = () => no(new Error("img"));
  im.src = url;
});

async function decode(file: Blob): Promise<Decoded> {
  const tried: string[] = [];
  if (typeof createImageBitmap === "function") {
    try {
      const bm = await createImageBitmap(file, { imageOrientation: "from-image" });
      if (bm.width) return { src: bm, w: bm.width, h: bm.height, done: () => bm.close() };
    } catch { /* next way */ }
    tried.push("a");
  }
  try {
    const url = URL.createObjectURL(file);
    try { const im = await imgFrom(url); return { src: im, w: im.naturalWidth, h: im.naturalHeight }; }
    finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  } catch { tried.push("b"); }
  try {
    const url = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(file); });
    const im = await imgFrom(url);
    return { src: im, w: im.naturalWidth, h: im.naturalHeight };
  } catch { tried.push("c"); }
  throw new PhotoError(`open-${tried.join("")}`);
}

/** HEIC / HEIF / AVIF files start with "ftyp" + a brand at byte 4. */
export async function sniff(file: Blob): Promise<"heic" | "avif" | ""> {
  try {
    const b = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const tag = String.fromCharCode(...b.slice(4, 12));
    if (/^ftyp(heic|heix|hevc|hevx|heim|heis|mif1|msf1)/.test(tag)) return "heic";
    if (/^ftyp(avif|avis)/.test(tag)) return "avif";
  } catch { /* unknown */ }
  return "";
}

const toBlob = (c: HTMLCanvasElement, q: number) => new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", q));

/** HEIC → a picture the browser can draw, made on this phone by heic-to (loaded only now). */
async function fromHeic(file: Blob): Promise<Decoded> {
  let heicTo: typeof import("heic-to/csp").heicTo;
  try { ({ heicTo } = await import("heic-to/csp")); }
  catch { throw new PhotoError("heic-load", "heic"); }
  try {
    const bm = await heicTo({ blob: file, type: "bitmap" });
    if (!bm.width) throw new Error("empty");
    return { src: bm, w: bm.width, h: bm.height, done: () => bm.close() };
  } catch { throw new PhotoError("heic-convert", "heic"); }
}

/** Any photo → a JPEG of at most 200 KB (redrawing drops location data), or a PhotoError with a short code.
 *  `onHeic` is called when a HEIC photo has to be converted first (that takes a few seconds). */
export async function shrinkPhoto(file: Blob, onHeic?: () => void): Promise<Blob> {
  let im: Decoded;
  try { im = await decode(file); }
  catch (e) {
    const kind = await sniff(file);
    if (kind !== "heic") throw new PhotoError((e as PhotoError).step ?? "open", kind);
    onHeic?.();
    im = await fromHeic(file);
  }
  try {
    let max = 1400;
    for (let tries = 0; tries < 6; tries++) {
      const s = Math.min(1, max / Math.max(im.w, im.h));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.w * s));
      c.height = Math.max(1, Math.round(im.h * s));
      const x = c.getContext("2d");
      if (!x) throw new PhotoError("canvas");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(im.src, 0, 0, c.width, c.height);
      for (let q = 0.86; q >= 0.5; q -= 0.08) {
        const b = await toBlob(c, q);
        if (b && b.size <= MAX_PHOTO) return b;
      }
      max = Math.round(max * 0.8);
    }
    throw new PhotoError("small");
  } finally { im.done?.(); }
}

/** The message a person sees when a photo can't be used, with a code to screenshot for support. */
export function photoMessage(err: unknown, file: File): string {
  const e = err instanceof PhotoError ? err : new PhotoError("x");
  const code = `(${[file.type || "type?", `${(file.size / 1048576).toFixed(1)} MB`, e.kind, e.step].filter(Boolean).join(" · ")})`;
  if (e.step === "heic-load") return `HEIC फ़ोटो बदलने वाला हिस्सा load नहीं हो सका (पहली बार internet चाहिए)। Internet देखकर फिर से कोशिश करें। ${code}`;
  if (e.kind === "heic") return `यह HEIC फ़ोटो बदल नहीं सकी (शायद फ़ाइल अधूरी या खराब है)। इसी फ़ोटो का screenshot लेकर वो लगाएँ, या camera से नई फ़ोटो लें। ${code}`;
  return `यह फ़ोटो नहीं खुल सकी। कोई दूसरी फ़ोटो चुनें। ${code}`;
}

function boxBlur(src: Float32Array, w: number, h: number, r: number, passes = 3) {
  // three passes of a box blur ≈ a soft gaussian
  let a = src;
  const b = new Float32Array(w * h);
  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
    }
    const t = new Float32Array(w * h);
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { t[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; }
    }
    a = t;
  }
  return a;
}

const sketches = new WeakMap<Blob, Map<string, string>>();

/** "Sketch effect, made on your phone": pencil lines (colour dodge) over grey or over the photo's own lighter colours.
 *  Same code for every photo, no AI. Runs on the main thread at ≤ 1000 px (≈ 0.1–0.3 s); a Web Worker can come later. */
export async function sketchUrl(photo: Blob, mode: Exclude<PhotoMode, "original">, strength: 1 | 2 | 3): Promise<string> {
  const key = `${mode}${strength}`;
  const cached = sketches.get(photo)?.get(key);
  if (cached) return cached;
  const im = await decode(photo);
  const s = Math.min(1, 1000 / Math.max(im.w, im.h));
  const w = Math.max(1, Math.round(im.w * s)), h = Math.max(1, Math.round(im.h * s));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  if (!x) throw new PhotoError("canvas");
  x.drawImage(im.src, 0, 0, w, h);
  im.done?.();
  const img = x.getImageData(0, 0, w, h), d = img.data, n = w * h;
  const g0 = new Float32Array(n), inv = new Float32Array(n);
  for (let i = 0; i < n; i++) g0[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const g = boxBlur(g0, w, h, 1, 2); // softens JPEG blocks so they don't turn into pencil marks
  for (let i = 0; i < n; i++) inv[i] = 255 - g[i];
  const bl = boxBlur(inv, w, h, Math.max(2, Math.round(Math.max(w, h) / [0, 160, 110, 80][strength])));
  const gamma = [0, 1.5, 2.2, 3.1][strength];
  for (let i = 0; i < n; i++) {
    let v = Math.min(255, (g[i] * 255) / (256 - bl[i])); // colour dodge = pencil lines
    v = 255 * Math.pow(v / 255, gamma);
    if (mode === "bw") { d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = Math.min(255, v * 0.985 + 2); continue; }
    const k = v / 255, R = d[i * 4], G = d[i * 4 + 1], B = d[i * 4 + 2], m = (R + G + B) / 3;
    const light = (c0: number) => 255 - (255 - Math.max(0, Math.min(255, m + (c0 - m) * 1.35))) * 0.5;
    d[i * 4] = light(R) * k; d[i * 4 + 1] = light(G) * k; d[i * 4 + 2] = light(B) * k;
  }
  x.putImageData(img, 0, 0);
  const blob = await toBlob(c, 0.9);
  if (!blob) throw new PhotoError("sketch");
  const url = URL.createObjectURL(blob);
  let m = sketches.get(photo);
  if (!m) sketches.set(photo, (m = new Map()));
  m.set(key, url);
  return url;
}
