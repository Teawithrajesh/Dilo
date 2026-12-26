import { blur, components, median } from "./image";
import { hasStem } from "./shape";
import type { Zone } from "./sheet";
import { contours, simplify } from "./trace";
import { encode, type Glyph } from "./types";

// My Diary, Step 1: one letter. Measure it (top line, bar, pen) and turn it into a stored shape.
// Used by both ways: the photo (Way A) and the finger pad (Way B), so both give the same kind of shape.
// All inputs are pixels of a small cut-out ("crop"): mask = 1 where there is ink.

export type Crop = { mask: Uint8Array; dark: Float32Array; w: number; h: number };
export type Box = { x0: number; y0: number; x1: number; y1: number };

export function inkBox(mask: Uint8Array, w: number, h: number, y0 = 0, y1 = h - 1): Box | null {
  let b: Box | null = null;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = 0; x < w; x++) {
    if (!mask[y * w + x]) continue;
    if (!b) b = { x0: x, y0: y, x1: x, y1: y };
    else { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; }
  }
  return b;
}

/** Pen width in pixels: 2 × ink area ÷ edge length (a stroke of width p and length L has area pL and edge 2L). */
export function penWidth(mask: Uint8Array, w: number, h: number): number {
  let a = 0, e = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!mask[i]) continue;
    a++;
    if (!mask[i - 1] || !mask[i + 1] || !mask[i - w] || !mask[i + w]) e++;
  }
  return e ? Math.max(1, (2 * a) / e) : 1;
}

/** The Hindi top line: the most-inked row between y0 and y1 (smoothed by the pen width). */
export function topLine(mask: Uint8Array, w: number, h: number, y0: number, y1: number, pen: number): { y: number; x0: number; x1: number } | null {
  const rows = new Float32Array(h);
  for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) s += mask[y * w + x]; rows[y] = s; }
  const r = Math.max(1, Math.round(pen / 2));
  let best = -1, by = -1;
  for (let y = Math.max(0, Math.round(y0)); y <= Math.min(h - 1, Math.round(y1)); y++) {
    let s = 0; for (let k = -r; k <= r; k++) s += rows[Math.min(h - 1, Math.max(0, y + k))];
    if (s > best) { best = s; by = y; }
  }
  if (by < 0 || best <= 0) return null;
  const band = inkBox(mask, w, h, by - r, by + r);
  return band ? { y: by, x0: band.x0, x1: band.x1 } : null;
}

/** The main vertical bar: the column (in the right 60% of the letter) whose ink covers most of the body height. */
export function stemX(mask: Uint8Array, w: number, h: number, top: number, base: number, pen: number): number | undefined {
  const b = inkBox(mask, w, h, Math.round(top), Math.round(base));
  if (!b) return undefined;
  const ya = Math.round(top), yb = Math.round(base), span = Math.max(1, yb - ya + 1), r = Math.max(1, Math.round(pen / 2));
  const cover = new Float32Array(w);
  for (let x = b.x0; x <= b.x1; x++) {
    let n = 0;
    for (let y = ya; y <= yb; y++) {
      let hit = 0;
      for (let k = -r; k <= r && !hit; k++) { const xx = x + k; if (xx >= 0 && xx < w && mask[y * w + xx]) hit = 1; }
      n += hit;
    }
    cover[x] = n / span;
  }
  let max = 0;
  const from = Math.round(b.x0 + 0.4 * (b.x1 - b.x0));
  for (let x = from; x <= b.x1; x++) max = Math.max(max, cover[x]);
  if (max < 0.6) return undefined;
  for (let x = b.x1; x >= from; x--) if (cover[x] >= max * 0.92) {
    let e = x; while (e > from && cover[e - 1] >= max * 0.92) e--;
    return (x + e) / 2;
  }
  return undefined;
}

/** Splits a carrier + mark ("कु") into the mark only, and the point the mark hangs on (DIARY_PLAN.md 5.2). */
export function splitMark(mask: Uint8Array, w: number, h: number, zone: Zone, m: { head: number; base: number; em: number; pen: number; stem?: number }):
  { mark: Uint8Array; anchor: number; cw?: number } | null {
  const band = Math.max(m.pen, 0.07 * m.em);
  const above = m.head - band * 0.7, below = m.base + 0.04 * m.em;
  const out = new Uint8Array(w * h);
  const set = (f: (x: number, y: number) => boolean) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x] && f(x, y)) out[y * w + x] = 1; };
  const body = inkBox(mask, w, h, Math.round(m.head + band), Math.round(m.base - 0.05 * m.em));
  if (!body) return null;
  // Columns of the body (top line excluded) with ink, to find the gap between the letter and the matra.
  const cols = new Uint8Array(w);
  for (let y = Math.round(m.head + band); y <= Math.round(m.base - 0.05 * m.em); y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) cols[x] = 1;
  const blocks: [number, number][] = [];
  for (let x = 0; x < w; x++) if (cols[x]) { const s = x; while (x + 1 < w && cols[x + 1]) x++; blocks.push([s, x]); }
  const centre = (body.x0 + body.x1) / 2;
  // A mark written as its own stroke (a dot, a ु apart from the letter) goes whole, even the bit past the cut line.
  const whole = (test: (cy: number) => boolean) => {
    const { labels, stats } = components(mask, w, h);
    stats.forEach((st, i) => { if (test(st.sy / st.area)) for (let j = 0; j < w * h; j++) if (labels[j] === i + 1) out[j] = 1; });
  };
  if (zone === "top") {
    whole((cy) => cy < m.head - band);
    set((_, y) => y < above);
    const rest = inkBox(mask.map((v, i) => (v && !out[i] ? 1 : 0)), w, h);
    return { mark: out, anchor: rest ? rest.x1 : body.x1 };
  }
  if (zone === "bottom") {
    whole((cy) => cy > m.base - 0.02 * m.em);
    set((_, y) => y > below);
    return { mark: out, anchor: m.stem ?? centre };
  }
  if (zone === "stem") {
    if (m.stem === undefined) return null;
    const s = m.stem;
    set((x, y) => x < s - m.pen * 0.7 && y > m.base - 0.36 * m.em);
    return { mark: out, anchor: s };
  }
  if (blocks.length < 2) return null;
  if (zone === "post") {
    const cut = blocks[blocks.length - 1][0], end = blocks[blocks.length - 2][1];
    set((x, y) => y < above || x >= cut - 1);
    return { mark: out, anchor: end };
  }
  // pre (ि): the matra's bar is the first block.
  const cut = blocks[0][1], start = blocks[1][0];
  set((x, y) => y < above || x <= cut + 1);
  return { mark: out, anchor: start, cw: body.x1 - start };
}

/** Right edge of a Hindi letter's body (the top line left out), where a following ा starts. */
export function bodyRight(mask: Uint8Array, w: number, h: number, head: number, base: number): { br: number } | null {
  const y0 = Math.round(head + (base - head) * 0.18), y1 = Math.round(base - (base - head) * 0.05);
  let x1 = -1;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = w - 1; x > x1; x--) if (mask[y * w + x]) { x1 = x; break; }
  return x1 >= 0 ? { br: x1 } : null;
}

/** Grows a mask by r pixels (to keep the soft edge of the ink when cutting a letter out). */
export function grow(mask: Uint8Array, w: number, h: number, r: number): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!mask[y * w + x]) continue;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h) out[yy * w + xx] = 1;
    }
  }
  return out;
}

export type Place = { base: number; em: number; pen: number };

/** Ink (darkness 0–1, pixels) → stored shape in units of 1/1000 of the letter height, on the writing line. */
export function toGlyph(key: string, dark: Float32Array, w: number, h: number, p: Place, extra: Partial<Glyph> = {}, anchor?: number): Glyph | null {
  const f = new Float32Array(dark);
  if (p.pen >= 4) blur(f, w, h, 1);
  const eps = Math.max(0.55, p.em * 0.009), minArea = Math.max(2, 0.3 * p.pen * p.pen);
  const loops = simplify(contours(f, w, h, 0.5), eps, minArea);
  if (!loops.length) return null;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const l of loops) for (const [x, y] of l) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const u = 1000 / p.em;
  const X = (x: number) => Math.round((x - x0) * u), Y = (y: number) => Math.round((y - p.base) * u);
  const g: Glyph = {
    k: key, n: 0,
    d: encode(loops.map((l) => l.map(([x, y]) => [X(x), Y(y)] as [number, number]))),
    adv: X(x1), box: [0, Y(y0), X(x1), Y(y1)],
    ...extra,
  };
  if (extra.head) g.head = [Y(extra.head[0]), X(extra.head[1]), X(extra.head[2])];
  if (extra.stem !== undefined) g.stem = X(extra.stem);
  if (extra.br !== undefined) g.br = X(extra.br);
  if (anchor !== undefined) g.ax = Math.round((x0 - anchor) * u);
  return g;
}

/** Same writing line and size for a whole page: the middle value of many letters. */
export const mid = median;

/** A whole letter (not a mark): traced, plus the top line, bar and body edge for Hindi letters. */
export function letterGlyph(key: string, deva: boolean, mask: Uint8Array, dark: Float32Array, w: number, h: number, p: Place, src: Glyph["src"]): Glyph | null {
  if (!deva) return toGlyph(key, dark, w, h, p, { src });
  const tl = topLine(mask, w, h, p.base - 1.3 * p.em, p.base - 0.62 * p.em, p.pen);
  const head = tl?.y ?? p.base - p.em;
  const stem = hasStem(key) ? stemX(mask, w, h, head + 0.15 * p.em, p.base - 0.08 * p.em, p.pen) : undefined;
  return toGlyph(key, dark, w, h, p, {
    src,
    ...(tl && key !== "।" ? { head: [tl.y, tl.x0, tl.x1] as [number, number, number] } : {}),
    ...(stem !== undefined ? { stem } : {}),
    ...(bodyRight(mask, w, h, head, p.base) ?? {}),
  });
}

/** Way B: where a mark drawn by finger hangs on the faded guide letter (the same points as splitMark uses). */
export function guideAnchor(zone: Zone, carrier: string, mask: Uint8Array, w: number, h: number, p: Place): { anchor: number; cw?: number } | null {
  const all = inkBox(mask, w, h);
  if (!all) return null;
  const tl = topLine(mask, w, h, p.base - 1.3 * p.em, p.base - 0.62 * p.em, p.pen);
  const head = tl?.y ?? p.base - p.em;
  const body = inkBox(mask, w, h, Math.round(head + Math.max(p.pen, 0.07 * p.em)), Math.round(p.base - 0.05 * p.em)) ?? all;
  const stem = hasStem(carrier) ? stemX(mask, w, h, head + 0.15 * p.em, p.base - 0.08 * p.em, p.pen) : undefined;
  if (zone === "top") return { anchor: all.x1 };
  if (zone === "bottom") return { anchor: stem ?? (body.x0 + body.x1) / 2 };
  if (zone === "stem") return stem === undefined ? null : { anchor: stem };
  if (zone === "post") return { anchor: bodyRight(mask, w, h, head, p.base)?.br ?? body.x1 };
  return { anchor: body.x0, cw: body.x1 - body.x0 };
}
