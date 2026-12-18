// Every photo is made small on the phone before it is kept or uploaded (founder's decision of 7 Dec 2026):
// under 200 KB, aiming for about 150 KB. Big camera photos (10–15 MB) are fine as input.

export const PHOTO_MAX_BYTES = 200 * 1024;
export const PHOTO_TARGET_BYTES = 150 * 1024;
export const PHOTO_INPUT_MAX_BYTES = 25 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Bytes of a data: URL. */
export const dataUrlBytes = (url: string) => Math.floor(((url.length - url.indexOf(",") - 1) * 3) / 4);

async function load(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // the decoded image keeps its pixels; the blob link can go
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/** DreamLive wallpaper photos may be up to 400 KB (founder, 18 Dec 2026, T23) so a phone-size wallpaper stays sharp. */
export const DREAM_PHOTO = { maxSide: 2160, max: 400 * 1024, target: 320 * 1024 };

/**
 * Shrinks a photo to a JPEG data: URL under 200 KB (≈ 150 KB), or under `max` when given.
 * Re-drawing on a canvas also drops EXIF data (location, camera). Throws if the file can't be read.
 */
export async function compressPhoto(file: Blob, maxSide = 1280, max = PHOTO_MAX_BYTES, target = PHOTO_TARGET_BYTES): Promise<string> {
  const img = await load(file);
  let side = maxSide;
  let best = "";
  for (let round = 0; round < 8; round++) {
    const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs get a white background in JPEG
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    for (const q of [0.82, 0.72, 0.62, 0.52]) {
      best = canvas.toDataURL("image/jpeg", q);
      if (dataUrlBytes(best) <= target) return best;
    }
    if (dataUrlBytes(best) <= max) return best;
    side = Math.round(side * 0.75);
  }
  return best;
}
