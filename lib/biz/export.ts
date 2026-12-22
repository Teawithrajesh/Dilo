"use client";

import type { Img } from "./paint";
import { renderBiz, whoFor, type RenderResult, type Who } from "./render";
import type { BizInvite } from "./types";
import { zip } from "./zip";

// Downloads and sharing. Every file is drawn by the same renderer as the live preview, only larger.
//  PNG  2× (2160 × 2700 portrait): sharpest, for printing.
//  JPG  1.5× (1620 × 2025), quality 90 %: smaller, for WhatsApp.
//  PDF  one page (8 × 10 in, the 4:5 shape) holding the 2× picture; the map QR is also a tappable link.
// Sharing opens the phone's share sheet. DILO cannot see whether a message was sent, so it never says "delivered".

export type ExportKind = "png" | "jpg" | "pdf";
export const SCALE: Record<ExportKind, number> = { png: 2, jpg: 1.5, pdf: 2 };

export function drawAt(inv: BizInvite, images: Map<string, Img>, scale: number, who: Who = whoFor(inv)): { canvas: HTMLCanvasElement; result: RenderResult } {
  const canvas = document.createElement("canvas");
  const base = inv.format === "landscape" ? { w: 1350, h: 1080 } : { w: 1080, h: 1350 };
  canvas.width = Math.round(base.w * scale); canvas.height = Math.round(base.h * scale);
  const result = renderBiz(canvas.getContext("2d")!, inv, images, who, scale);
  return { canvas, result };
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("The picture could not be made. Please try again."))), type, q));

/** A file-name part: "Café Meet 2027" → "cafe-meet-2027", "श्री राजेश" stays readable (Hindi vowel signs kept). */
export function slug(text: string, max: number): string {
  return text.toLowerCase().normalize("NFKD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, max).replace(/-+$/, "");
}

/** "Success Meet 2027" → "success-meet-2027-invitation". */
export function fileBase(inv: BizInvite, who?: Who): string {
  return `${slug(`${inv.event.title || "invitation"}${who?.name ? ` ${who.name}` : ""}`, 60) || "dilo"}-invitation`;
}

/** The invitation as a file. With `who` (a guest's copy), the guest's name goes in the file name. */
export async function makeFile(kind: ExportKind, inv: BizInvite, images: Map<string, Img>, who?: Who): Promise<File> {
  const { canvas, result } = drawAt(inv, images, SCALE[kind], who ?? whoFor(inv));
  const name = `${fileBase(inv, who)}.${kind}`;
  if (kind === "png") return new File([await toBlob(canvas, "image/png")], name, { type: "image/png" });
  if (kind === "jpg") return new File([await toBlob(canvas, "image/jpeg", 0.9)], name, { type: "image/jpeg" });
  const jpeg = new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.92)).arrayBuffer());
  const map = inv.venue.map.trim();
  const qr = result.boxes.find((b) => b.id === "qr");
  const link = qr && /^https:\/\/\S+$/i.test(map) ? { url: map, box: qr } : undefined;
  return new File([pdf(jpeg, canvas.width, canvas.height, result.w, result.h, link)], name, { type: "application/pdf" });
}

/** A one-page PDF around a JPEG (DCTDecode), with an optional link rectangle (design coordinates). */
export function pdf(jpeg: Uint8Array, pxW: number, pxH: number, designW: number, designH: number, link?: { url: string; box: { x: number; y: number; w: number; h: number } }): Blob {
  // 8 × 10 inch page for portrait (10 × 8 for landscape) = 576 × 720 points.
  const pw = designW > designH ? 720 : 576, ph = designW > designH ? 576 : 720;
  const k = pw / designW;
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (b: Uint8Array | string) => { const u = typeof b === "string" ? enc.encode(b) : b; parts.push(u); size += u.length; };
  const obj = (n: number, body: string | (() => void)) => {
    offsets[n] = size;
    push(`${n} 0 obj\n`);
    if (typeof body === "string") push(body); else body();
    push("\nendobj\n");
  };
  const content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  // PDF strings: escape \ ( ) and keep ASCII only (the URL was checked to be https with no spaces).
  const uri = link ? link.url.replace(/[^\x21-\x7e]/g, "").replace(/([\\()])/g, "\\$1") : "";
  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R${link ? " /Annots [6 0 R]" : ""} >>`);
  obj(4, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    push(jpeg);
    push("\nendstream");
  });
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  if (link) {
    const b = link.box, x1 = b.x * k, x2 = (b.x + b.w) * k, y1 = ph - (b.y + b.h) * k, y2 = ph - b.y * k;
    obj(6, `<< /Type /Annot /Subtype /Link /Rect [${x1.toFixed(1)} ${y1.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`);
  }
  const count = link ? 7 : 6;
  const xref = size;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let i = 1; i < count; i++) push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url; a.download = file.name; a.rel = "noopener";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export type ShareOutcome = "shared" | "cancelled" | "downloaded";

/** Opens the share sheet with the picture (WhatsApp is one of the choices on a phone). Where a browser cannot
 *  share files, the picture is downloaded and WhatsApp opens with the message, so the person can attach it. */
export async function shareInvite(file: File, text: string): Promise<ShareOutcome> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], text }); return "shared"; }
    catch (e) { if ((e as Error)?.name === "AbortError") return "cancelled"; }
  }
  download(file);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  return "downloaded";
}

/** "004-arjun-mehta.jpg": the guest's number (or place in the list) and name. */
export function guestFileName(inv: BizInvite, index: number, used: Set<string>): string {
  const r = inv.recipients[index];
  const who = whoFor(inv, index);
  const num = slug(r.number?.trim() || String(r.seq || index + 1).padStart(3, "0"), 12) || String(index + 1);
  const nm = slug(who.name, 40) || "guest";
  let name = `${num}-${nm}.jpg`, k = 2;
  while (used.has(name)) name = `${num}-${nm}-${k++}.jpg`;
  used.add(name);
  return name;
}

/** Every guest's invitation as a JPG (1080 px wide, the size WhatsApp shows), in one ZIP. Made on the phone, one by
 *  one so the screen stays responsive; `stop.cancelled` ends it early (returns null). */
export async function guestsZip(inv: BizInvite, images: Map<string, Img>, onProgress: (done: number, total: number) => void, stop: { cancelled: boolean }): Promise<File | null> {
  const files: { name: string; data: Uint8Array }[] = [];
  const used = new Set<string>();
  const total = inv.recipients.length;
  for (let i = 0; i < total; i++) {
    if (stop.cancelled) return null;
    const { canvas } = drawAt(inv, images, 1, whoFor(inv, i));
    files.push({ name: guestFileName(inv, i, used), data: new Uint8Array(await (await toBlob(canvas, "image/jpeg", 0.88)).arrayBuffer()) });
    canvas.width = canvas.height = 0; // free the memory now, not later
    onProgress(i + 1, total);
    await new Promise((r) => setTimeout(r, 0));
  }
  return new File([zip(files)], `${fileBase(inv)}-guests.zip`, { type: "application/zip" });
}
