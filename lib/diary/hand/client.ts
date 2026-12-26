import { readPage, type PageResult } from "./read";
import type { Item } from "./sheet";

// My Diary, Step 1: photo file → smaller pixels → read in a Web Worker (or on the page if workers aren't available).
// The photo never leaves the phone: nothing here sends anything over the network.

const MAX = 2400;

export async function decodePhoto(file: Blob): Promise<ImageData> {
  let src: CanvasImageSource & { width: number; height: number };
  try {
    src = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(file);
    try {
      src = await new Promise<HTMLImageElement>((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error("decode")); im.src = url; });
    } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
  const s = Math.min(1, MAX / Math.max(src.width, src.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(src.width * s)); c.height = Math.max(1, Math.round(src.height * s));
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(src, 0, 0, c.width, c.height);
  if ("close" in src && typeof src.close === "function") src.close();
  return x.getImageData(0, 0, c.width, c.height);
}

let worker: Worker | null | undefined;
let seq = 0;
function getWorker(): Worker | null {
  if (worker !== undefined) return worker;
  try { worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }); }
  catch { worker = null; }
  return worker;
}

export async function readPhoto(file: Blob, rows: Item[][]): Promise<PageResult & { worker: boolean }> {
  const img = await decodePhoto(file);
  const w = getWorker();
  if (w) {
    try {
      const id = ++seq;
      const result = await new Promise<PageResult>((ok, no) => {
        const on = (e: MessageEvent) => {
          if (e.data?.id !== id) return;
          w.removeEventListener("message", on);
          if (e.data.ok) ok(e.data.result); else no(new Error(e.data.error));
        };
        w.addEventListener("message", on);
        w.addEventListener("error", (ev) => no(new Error(ev.message || "worker")), { once: true });
        w.postMessage({ id, data: img.data.buffer, width: img.width, height: img.height, rows }, [img.data.buffer]);
      });
      return { ...result, worker: true };
    } catch {
      worker = null; // fall back to the page below (the pixels were handed over, so decode again)
      return { ...readPage(await decodePhoto(file), rows), worker: false };
    }
  }
  return { ...readPage(img, rows), worker: false };
}
