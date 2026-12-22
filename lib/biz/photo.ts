import type { SlotId } from "./types";

// Smart image optimization, one engine for every design. Runs on the phone (in the browser), so big camera photos
// are never uploaded. Each slot has a maximum output size; the kept copy is just large enough to COVER that frame
// (so the photo can still be repositioned later), never enlarged, re-encoded as WebP (JPEG where WebP can't be made)
// at 75–82 % quality, and always under 200 KB (DILO decision 8). Re-drawing on a canvas drops EXIF data
// (camera, GPS location). The copy is named by a hash of its bytes, so the same photo is stored once.

export const SLOTS: Record<SlotId, { w: number; h: number; en: string; hi: string; fit: "cover" | "contain" }> = {
  venue: { w: 1200, h: 675, en: "Venue / hotel photo", hi: "वेन्यू / होटल फ़ोटो", fit: "cover" },
  speaker: { w: 600, h: 600, en: "Speaker photo", hi: "वक्ता की फ़ोटो", fit: "cover" },
  chief: { w: 600, h: 600, en: "Chief guest photo", hi: "मुख्य अतिथि की फ़ोटो", fit: "cover" },
  extra: { w: 1200, h: 900, en: "Additional event photo", hi: "अतिरिक्त फ़ोटो", fit: "cover" },
  logo: { w: 400, h: 400, en: "Company logo", hi: "कंपनी लोगो", fit: "contain" },
};

export const MAX_BYTES = 200 * 1024;
export const INPUT_MAX_BYTES = 25 * 1024 * 1024;
export const QUALITY = { min: 0.75, max: 0.82, default: 0.8 };

export type Optimized = {
  id: string;
  blob: Blob;
  w: number;
  h: number;
  bytes: number;
  type: string;
  quality: number;
  original: { bytes: number; w: number; h: number; type: string };
};

let webp: boolean | undefined;
/** Can this browser make WebP files? (Older Safari can't; then JPEG is used.) */
export function webpSupported(): boolean {
  if (webp === undefined) {
    try {
      const c = document.createElement("canvas"); c.width = c.height = 2;
      webp = c.toDataURL("image/webp").startsWith("data:image/webp");
    } catch { webp = false; }
  }
  return webp;
}

export async function decode(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

function toBlob(c: HTMLCanvasElement, type: string, q: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not make the picture."))), type, q));
}

/** The size the kept copy should have (cover the slot, or fit inside it for a logo; never enlarge). */
export function targetSize(slot: SlotId, iw: number, ih: number): { w: number; h: number } {
  const box = SLOTS[slot];
  const s = Math.min(1, box.fit === "contain" ? Math.min(box.w / iw, box.h / ih) : Math.max(box.w / iw, box.h / ih));
  return { w: Math.max(1, Math.round(iw * s)), h: Math.max(1, Math.round(ih * s)) };
}

export async function hashBlob(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer());
  try {
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
    return Array.from(d.slice(0, 12), (x) => x.toString(16).padStart(2, "0")).join("");
  } catch {
    // no WebCrypto (very old browser or insecure page): FNV-1a, good enough to avoid duplicates
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < buf.length; i++) { h1 = Math.imul(h1 ^ buf[i], 16777619); h2 = Math.imul(h2 ^ buf[(i * 7) % buf.length], 2246822519); }
    return ((h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0") + buf.length.toString(16)).slice(0, 24);
  }
}

export class PhotoError extends Error {}

/** Makes the small copy for a slot. Throws PhotoError with a message for the person when the file can't be used. */
export async function optimize(file: Blob, slot: SlotId, quality: number = QUALITY.default): Promise<Optimized> {
  if (file.size > INPUT_MAX_BYTES) throw new PhotoError("This photo is larger than 25 MB. Please pick a smaller one. · 25 MB से छोटी फ़ोटो चुनें।");
  if (file.type && !file.type.startsWith("image/")) throw new PhotoError("Please pick a photo (JPG, PNG or WebP). · कृपया फ़ोटो चुनें।");
  let img: HTMLImageElement;
  try { img = await decode(file); } catch { throw new PhotoError("This photo could not be opened. Try a JPG or PNG. · यह फ़ोटो नहीं खुली।"); }
  const iw = img.naturalWidth, ih = img.naturalHeight;
  let { w, h } = targetSize(slot, iw, ih);
  const type = webpSupported() ? "image/webp" : "image/jpeg";
  const q = Math.min(QUALITY.max, Math.max(QUALITY.min, quality));
  let out: Blob | null = null, usedQ = q;
  for (let round = 0; round < 10; round++) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d")!;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    if (type === "image/jpeg") { x.fillStyle = "#ffffff"; x.fillRect(0, 0, w, h); } // JPEG has no transparency
    x.drawImage(img, 0, 0, w, h);
    // Try the chosen quality, then step down inside the allowed range.
    for (const tryQ of [q, Math.max(QUALITY.min, q - 0.035), QUALITY.min]) {
      out = await toBlob(c, type, tryQ); usedQ = tryQ;
      if (out.size <= MAX_BYTES) break;
    }
    if (out && out.size <= MAX_BYTES) break;
    // Still too big at 75 %: make it a little smaller instead of lowering quality further.
    w = Math.max(1, Math.round(w * 0.88)); h = Math.max(1, Math.round(h * 0.88));
  }
  if (!out || out.size > MAX_BYTES) throw new PhotoError("This photo could not be made small enough. Please try another one.");
  return { id: await hashBlob(out), blob: out, w, h, bytes: out.size, type: out.type || type, quality: usedQ, original: { bytes: file.size, w: iw, h: ih, type: file.type || "image" } };
}

export const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
