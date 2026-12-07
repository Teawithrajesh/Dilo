// Step 3b: photos in the private "photos" bucket. The app never makes a photo public:
// it shows them through signed links that stop working after an hour (the app fetches new ones).
// Folders decide who may see a photo (see supabase/migrations/0005_photos.sql).
import { storageFetch, supabaseUrl } from "@/lib/auth";
import { PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/lib/image";

const BUCKET = "photos";

function randomName(kind: string, type: string) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const ext = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  return `${kind}-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}.${ext}`;
}

/** Uploads a photo the app already made small (a data: or blob: link) into a folder. Returns its path. */
export async function uploadPhoto(folder: string, kind: string, src: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  let blob: Blob;
  try { blob = await (await fetch(src)).blob(); } catch { return { ok: false, error: "The photo could not be read. Please choose it again." }; }
  if (!PHOTO_TYPES.includes(blob.type)) return { ok: false, error: "Please choose a JPG, PNG or WebP photo." };
  if (blob.size > PHOTO_MAX_BYTES) return { ok: false, error: "That photo is too big (over 500 KB). Please choose another." };
  const path = `${folder}/${randomName(kind, blob.type)}`;
  const r = await storageFetch(`object/${BUCKET}/${path}`, { method: "POST", body: blob, type: blob.type });
  return r.ok ? { ok: true, path } : r;
}

export function removePhoto(path?: string | null) {
  if (path) void storageFetch(`object/${BUCKET}/${path}`, { method: "DELETE" });
}

/** One request for many photos: path → a link that works for an hour. Photos I may not see are simply left out. */
export async function signPhotos(paths: (string | null | undefined)[]): Promise<Record<string, string>> {
  const list = [...new Set(paths.filter((p): p is string => !!p))];
  if (!list.length) return {};
  const r = await storageFetch(`object/sign/${BUCKET}`, { method: "POST", json: { expiresIn: 3600, paths: list } });
  if (!r.ok || !Array.isArray(r.value)) return {};
  const out: Record<string, string> = {};
  for (const x of r.value as { path?: string; signedURL?: string; error?: string | null }[]) {
    if (x.path && x.signedURL && !x.error) out[x.path] = `${supabaseUrl()}/storage/v1${x.signedURL}`;
  }
  return out;
}
