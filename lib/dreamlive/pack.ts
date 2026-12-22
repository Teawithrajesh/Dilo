// DreamLive wallpaper pack for the Android app (plan step 5, "Phase 2 first step": no account needed).
// The website draws each dream's lock and home wallpaper WITHOUT the countdown and describes where the
// countdown goes (render.ts `Live`). The app draws "days to go" itself, so it stays right every day.
// Format: a plain .zip (stored, no compression — the pictures are already JPEG):
//   manifest.json            { format, v, createdAt, size, dreams: [...] }
//   img/<dreamId>-lock.jpg   img/<dreamId>-home.jpg
// Never in the pack: the amount, the "why", the personal photo, the story.

import { getPhoto } from "./store";
import { type Dream } from "./types";
import { loadWallFonts, normWall, renderWall, type Live, type Target } from "./render";

export const PACK = { format: "dilo-dreamlive-pack", v: 1, maxDreams: 20 } as const;

export type PackDream = {
  id: string; title: string; version: number; targetDate: string; timezone: string;
  lock: { image: string; countdown: Live }; home: { image: string; countdown: Live };
};
export type PackManifest = { format: typeof PACK.format; v: 1; createdAt: string; size: { w: number; h: number }; dreams: PackDream[] };

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A minimal .zip writer (stored entries, UTF-8 names). Enough for a few dozen files. */
export function zip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name), crc = crc32(f.data), n = f.data.length;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint32(14, crc, true); local.setUint32(18, n, true); local.setUint32(22, n, true); local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, f.data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, n, true); cen.setUint32(24, n, true); cen.setUint16(28, name.length, true); cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + n;
  }
  const cenSize = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cenSize, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}

/** Dreams that go into the pack: active (not paused/achieved/archived) with "use for wallpapers" on. */
export const packDreams = (dreams: Dream[]) => dreams.filter((d) => d.status === "active" && d.onWallpaper).slice(0, PACK.maxDreams);

const loadImg = (src: string) => new Promise<HTMLImageElement | null>((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export const jpeg = (c: HTMLCanvasElement, quality = 0.9) => new Promise<Uint8Array>((ok, fail) =>
  c.toBlob((b) => (b ? b.arrayBuffer().then((a) => ok(new Uint8Array(a)), fail) : fail(new Error("no picture"))), "image/jpeg", quality));

export type PackFile = { name: string; data: Uint8Array };

/** Makes the pack for these dreams at this screen size. */
export async function buildPack(dreams: Dream[], size: { w: number; h: number }, now = new Date()): Promise<{ bytes: Uint8Array; manifest: PackManifest }> {
  const { files, manifest } = await drawPack(dreams, size, now);
  return { bytes: zip(files), manifest };
}

/** The pack's files (manifest.json first) without the zip. [encode] turns each drawn picture into a JPEG. */
export async function drawPack(dreams: Dream[], size: { w: number; h: number }, now = new Date(), encode: (c: HTMLCanvasElement) => Promise<Uint8Array> = (c) => jpeg(c)): Promise<{ files: PackFile[]; manifest: PackManifest }> {
  await loadWallFonts();
  const files: PackFile[] = [];
  const out: PackDream[] = [];
  const c = document.createElement("canvas");
  c.width = size.w; c.height = size.h;
  const x = c.getContext("2d");
  if (!x) throw new Error("This browser can't draw pictures.");
  for (const d of packDreams(dreams)) {
    const img = await loadImg((await getPhoto(d.photo)) ?? "");
    const wall = normWall(d.wall, d);
    const one = {} as Record<Target, { image: string; countdown: Live }>;
    for (const t of ["lock", "home"] as const) {
      const live: Live = { future: [], today: [] };
      renderWall(x, size.w, size.h, d, img, wall, t, now, live);
      const name = `img/${d.id.replace(/[^a-z0-9_-]/gi, "")}-${t}.jpg`;
      files.push({ name, data: await encode(c) });
      one[t] = { image: name, countdown: live };
    }
    out.push({ id: d.id, title: d.title, version: d.version, targetDate: d.targetDate, timezone: d.timezone, lock: one.lock, home: one.home });
  }
  const manifest: PackManifest = { format: PACK.format, v: PACK.v, createdAt: now.toISOString(), size, dreams: out };
  files.unshift({ name: "manifest.json", data: new TextEncoder().encode(JSON.stringify(manifest)) });
  return { files, manifest };
}
