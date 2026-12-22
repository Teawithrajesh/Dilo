import { DESIGNS } from "./designs";
import { inviteNumber } from "./format";
import { Painter, withAlpha, type Box, type Fit, type Img } from "./paint";
import { BIZ_TEMPLATES, bizTemplateById, paletteOf } from "./templates";
import { SIZE, type BizInvite, type Recipient } from "./types";

// The one renderer for preview AND downloads. It tries the design at full size first; if the content does not fit,
// it tightens spacing, then photos and text, step by step (never below a readable size). Spare room is shared out in
// the design's flexible gaps, so a short invitation is balanced instead of crowded at the top.

const FITS: Fit[] = [
  { t: 1, g: 1, p: 1 }, { t: 1, g: 0.86, p: 1 }, { t: 1, g: 0.72, p: 0.92 }, { t: 0.95, g: 0.62, p: 0.85 },
  { t: 0.9, g: 0.54, p: 0.78 }, { t: 0.85, g: 0.47, p: 0.72 }, { t: 0.8, g: 0.42, p: 0.66 }, { t: 0.76, g: 0.38, p: 0.6 },
  { t: 0.74, g: 0.3, p: 0.5 }, { t: 0.72, g: 0.24, p: 0.42 },
];

export type Who = { name: string; greeting: string; message: string; number: string };
/** hidden: optional extras switched off to make room ("extra" photo, "qr").
 *  overflow: even then the smallest fit was too long, and `dropped` lists what was left out of the picture. */
export type RenderResult = { boxes: Box[]; clipped: boolean; overflow: boolean; hidden: string[]; dropped: string[]; fit: Fit; w: number; h: number };
/** If the content is too long at every size, these optional extras are switched off, in this order. */
const SPARE: string[][] = [[], ["extra"], ["extra", "qr"]];

/** The recipient shown on copy `index` (-1 = the master invitation). */
export function whoFor(inv: BizInvite, index = -1): Who {
  const r: Recipient | undefined = index >= 0 ? inv.recipients[index] : undefined;
  if (!r) return { name: inv.recipient.name, greeting: inv.recipient.greeting, message: inv.recipient.message, number: inviteNumber(inv, 0) };
  return {
    name: r.name,
    greeting: r.greeting?.trim() || inv.recipient.greeting,
    message: r.message?.trim() || inv.recipient.message,
    number: inviteNumber(inv, Math.max(1, r.seq || index + 1) - 1, r.number),
  };
}

/** Paints the invitation on `c` (whose canvas is `scale` × the design size). */
export function renderBiz(c: CanvasRenderingContext2D, inv: BizInvite, images: Map<string, Img>, who: Who = whoFor(inv), scale = 1): RenderResult {
  const tpl = bizTemplateById(inv.template) ?? BIZ_TEMPLATES[0];
  const pal = paletteOf(tpl, inv.style.palette);
  const { w: W, h: H } = SIZE[inv.format] ?? SIZE.portrait;
  const design = DESIGNS[tpl.id];
  const layout = inv.format === "landscape" ? design.landscape : design.portrait;
  let fit = FITS[FITS.length - 1], extra: number[] = [], overflow = true, hidden: string[] = [];
  search: for (const spare of SPARE) {
    for (const f of FITS) {
      const m = new Painter(c, false, f, inv, tpl, pal, images, W, H, [], who);
      spare.forEach((s) => m.hidden.add(s));
      layout(m);
      if (m.ends.every((e) => e.y <= e.bottom + 0.5)) {
        fit = f; overflow = false; hidden = spare;
        extra = m.ends.map((e) => (e.flex > 0 ? Math.min((e.bottom - e.y) / e.flex, 320) : 0));
        break search;
      }
    }
  }
  if (overflow) hidden = SPARE[SPARE.length - 1];
  c.save();
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  // A silent layout pass first, so backgrounds can line up with where blocks actually land.
  const pre = new Painter(c, true, fit, inv, tpl, pal, images, W, H, extra, who);
  hidden.forEach((s) => pre.hidden.add(s));
  pre.dry(() => layout(pre));
  const p = new Painter(c, true, fit, inv, tpl, pal, images, W, H, extra, who);
  hidden.forEach((s) => p.hidden.add(s));
  p.marks = { ...pre.marks };
  p.reserved = numberRect(p, design.inset);
  design.bg(p);
  design.under(p);
  layout(p);
  design.over(p);
  numberMark(p, design.inset);
  c.restore();
  return { boxes: p.boxes, clipped: p.clipped, overflow, hidden: hidden.filter((s) => (s === "extra" ? !!inv.extra.photo : !!inv.venue.map.trim() && inv.style.qr)), dropped: p.dropped, fit, w: W, h: H };
}

/** Where the number pill goes: the chosen corner, inside the design's margin. */
function numberRect(p: Painter, inset: number) {
  const text = p.who.number;
  if (!text) return null;
  const pos = p.inv.numbering.position;
  const r = p.resolve("number");
  const h = r.size * 2.1, w = Math.min(p.W / 2 - inset, p.lineWidth(text, "number") + 32);
  return { x: pos.endsWith("left") ? inset : p.W - inset - w, y: pos.startsWith("top") ? inset - h / 2 + 6 : p.H - inset - h / 2 - 6, w, h };
}

/** "INVITE NO. 001" in the chosen corner, in a fine outlined pill. */
function numberMark(p: Painter, inset: number) {
  const text = p.who.number, box = numberRect(p, inset);
  if (!text || !box) return;
  const r = p.resolve("number");
  const { x, y, w, h } = box;
  const c = p.c;
  // A soft backing in the card's own colour keeps the number readable over a photo.
  c.save(); c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fillStyle = withAlpha(p.pal.bg, 0.86); c.fill(); c.lineWidth = 1.2; c.strokeStyle = p.pal.line; c.stroke(); c.restore();
  p.hit("number", x, y, w, h);
  p.text("number", text, "number", undefined, x, y + (h - r.size * r.lh) / 2, w, "center");
}
