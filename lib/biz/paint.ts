import qrcode from "qrcode-generator";
import type { BizPalette, BizTemplate, ColorKey, RoleId } from "./templates";
import type { Align, BizInvite, Crop, ElementId, FontId, PhotoRef, StyleTarget, Weight } from "./types";

// The drawing toolkit shared by all five designs: fonts, wrapped text, photos with crop, QR codes, and a
// "Flow" that stacks blocks down a column. Every design is drawn twice: once to MEASURE (nothing is painted)
// and once to DRAW. Between the two, the engine (render.ts) shrinks spacing/text/photos if the content is too
// long, or shares out spare room in the gaps the design marked as flexible. So unused fields simply disappear
// and the composition re-balances itself, and the preview and every download come from the same code.

export type Box = { id: ElementId; x: number; y: number; w: number; h: number };
/** t = text scale, g = gap scale, p = photo scale. */
export type Fit = { t: number; g: number; p: number };
export type Img = CanvasImageSource & { width: number; height: number };

const FALLBACK = `"Noto Sans Devanagari", "Noto Sans", sans-serif`;
export const FONTS: Record<FontId, { name: string; family: string; w: Record<Weight, number>; italic: boolean }> = {
  jakarta: { name: "Plus Jakarta Sans", family: `"Plus Jakarta Sans Variable"`, w: { regular: 400, medium: 600, bold: 800 }, italic: false },
  inter: { name: "Inter", family: `"Inter Variable"`, w: { regular: 400, medium: 500, bold: 700 }, italic: false },
  cormorant: { name: "Cormorant Garamond", family: `"Cormorant Garamond"`, w: { regular: 500, medium: 600, bold: 600 }, italic: true },
  playfair: { name: "Playfair Display", family: `"Playfair Display"`, w: { regular: 400, medium: 700, bold: 900 }, italic: true },
  cinzel: { name: "Cinzel", family: `"Cinzel"`, w: { regular: 500, medium: 600, bold: 700 }, italic: false },
};
/** Font faces to load before drawing (the canvas can't wait for a font by itself). */
export const FONT_FACES = [
  `400 40px "Plus Jakarta Sans Variable"`, `600 40px "Plus Jakarta Sans Variable"`, `800 40px "Plus Jakarta Sans Variable"`,
  `400 40px "Inter Variable"`, `600 40px "Inter Variable"`, `700 40px "Inter Variable"`,
  `500 40px "Cormorant Garamond"`, `600 40px "Cormorant Garamond"`, `italic 500 40px "Cormorant Garamond"`,
  `400 40px "Playfair Display"`, `700 40px "Playfair Display"`, `900 40px "Playfair Display"`, `italic 400 40px "Playfair Display"`,
  `500 40px "Cinzel"`, `600 40px "Cinzel"`, `700 40px "Cinzel"`,
  `400 40px "Noto Sans Devanagari"`, `600 40px "Noto Sans Devanagari"`, `700 40px "Noto Sans Devanagari"`,
];
export function loadFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.all(FONT_FACES.map((f) => document.fonts.load(f, f.includes("Devanagari") ? "नमस्ते" : "Aa").catch(() => []))).then(() => undefined);
}

/** Size steps a person may choose: never a free number, so the design keeps its hierarchy. */
export const SIZE_STEPS: Record<number, number> = { [-2]: 0.8, [-1]: 0.9, 0: 1, 1: 1.12, 2: 1.25 };

type Resolved = { css: string; size: number; lh: number; track: number; upper: boolean; color: string; align?: Align };
export type TextOpts = { maxLines?: number; color?: string; metal?: boolean; size?: number; noUpper?: boolean };

export function shapePath(c: CanvasRenderingContext2D, shape: Shape, x: number, y: number, w: number, h: number, r: number | number[] = 24) {
  c.beginPath();
  if (shape === "circle") { c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); return; }
  if (shape === "arch") {
    const rr = w / 2;
    c.moveTo(x, y + h); c.lineTo(x, y + rr); c.arc(x + rr, y + rr, rr, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); return;
  }
  const lim = (v: number) => Math.min(v, w / 2, h);
  c.roundRect(x, y, w, h, shape === "rect" ? 0 : Array.isArray(r) ? r.map(lim) : Math.min(r, w / 2, h / 2));
}
export type Shape = "rect" | "round" | "circle" | "arch";

/** Draws a photo so it covers the frame, honouring the person's crop (focal point + zoom). */
export function drawCover(c: CanvasRenderingContext2D, img: Img, crop: Crop, x: number, y: number, w: number, h: number) {
  const s = Math.max(w / img.width, h / img.height) * Math.max(1, Math.min(4, crop.zoom || 1));
  const dw = img.width * s, dh = img.height * s;
  const dx = Math.min(x, Math.max(x + w - dw, x + w / 2 - crop.x * dw));
  const dy = Math.min(y, Math.max(y + h - dh, y + h / 2 - crop.y * dh));
  c.drawImage(img, dx, dy, dw, dh);
}

/** `color` (#rgb, #rrggbb or rgb()/rgba()) with alpha `a`, multiplied with any alpha it already has. */
export function withAlpha(color: string, a: number): string {
  const m = color.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const h = m[1].length === 3 ? m[1].replace(/./g, (d) => d + d) : m[1];
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  const r = color.match(/^rgba?\(([^)]+)\)$/i);
  if (r) {
    const [cr, cg, cb, ca = "1"] = r[1].split(",").map((s) => s.trim());
    return `rgba(${cr},${cg},${cb},${+ca * a})`;
  }
  return color;
}
const clear = (color: string) => withAlpha(color, 0);

/** Letter-spacing breaks Hindi (Devanagari) letters apart, so it is switched off for such text. */
const INDIC = /[\u0900-\u097F]/;
function noTrackForIndic<T extends { track: number }>(r: T, text: string): T {
  return r.track && INDIC.test(text) ? { ...r, track: 0 } : r;
}

export function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Painter {
  readonly c: CanvasRenderingContext2D;
  boxes: Box[] = [];
  /** Per flow, in creation order: where it ended and how much flexible gap it has (measure pass). */
  ends: { y: number; flex: number; bottom: number }[] = [];
  flowCount = 0;
  /** Lines that had to be cut with "…" (the editor warns). */
  clipped = false;
  readonly spacing: number;
  private dryDepth = 0;
  /** Named y positions a design records while laying out (e.g. where its header ends), for backgrounds. */
  marks: Record<string, number> = {};
  /** Bottom edge of the column being filled. In the draw pass, anything that would cross it is left out
   *  (and listed in `dropped`) instead of being painted over the footer. Only reached when even the
   *  smallest fit is too long; the editor then asks the person to shorten something. */
  limit = Infinity;
  dropped: string[] = [];
  /** Optional extras the engine switched off because the content is long ("extra" photo, "qr"). */
  hidden = new Set<string>();
  /** Space taken by the invitation number (drawn last); the brand line moves aside from it. */
  reserved: { x: number; y: number; w: number; h: number } | null = null;
  /** False (and noted) when a block from y to y+h would cross the column's bottom edge. */
  fits(what: string, y: number, h: number) {
    if (y + h <= this.limit + 1) return true;
    if (this.painting && !this.dropped.includes(what)) this.dropped.push(what);
    return false;
  }
  mark(name: string, y: number) { this.marks[name] = y; }

  /** True only in the draw pass and outside a dry run. */
  get painting() { return this.draw && this.dryDepth === 0; }
  /** Runs `fn` without painting anything (to measure a block before drawing it). */
  dry<T>(fn: () => T): T { this.dryDepth++; try { return fn(); } finally { this.dryDepth--; } }

  constructor(
    c: CanvasRenderingContext2D,
    readonly draw: boolean,
    readonly fit: Fit,
    readonly inv: BizInvite,
    readonly tpl: BizTemplate,
    readonly pal: BizPalette,
    readonly images: Map<string, Img>,
    readonly W: number,
    readonly H: number,
    readonly extra: number[],
    /** The recipient shown on this copy (one design, many invitations). */
    readonly who: { name: string; greeting: string; message: string; number: string },
  ) {
    this.c = c;
    this.spacing = inv.style.spacing === "compact" ? 0.82 : inv.style.spacing === "airy" ? 1.18 : 1;
  }

  col(k: ColorKey | string): string {
    return k in this.pal ? (this.pal as unknown as Record<string, string>)[k] : k;
  }

  /** The photo for a slot, only if it is really there (so a layout never leaves an empty frame). */
  img(ref?: PhotoRef): Img | undefined {
    return ref ? this.images.get(ref.id) : undefined;
  }

  resolve(role: RoleId, target?: StyleTarget, opts: TextOpts = {}): Resolved {
    const base = this.tpl.roles[role];
    const o = (target && this.inv.style.text[target]) || {};
    const font = o.font ?? base.font;
    const f = FONTS[font];
    const weight = o.weight ? f.w[o.weight] : font === base.font ? base.weight : f.w.medium;
    const italic = base.italic && f.italic;
    const size = (opts.size ?? base.size) * (SIZE_STEPS[o.size ?? 0] ?? 1) * this.fit.t;
    return {
      css: `${italic ? "italic " : ""}${weight} ${size.toFixed(2)}px ${f.family}, ${FALLBACK}`,
      size, lh: base.lh, track: base.track ?? 0, upper: !!base.upper && !opts.noUpper,
      // A chosen colour recolours the words, not the small labels (they keep the design's accent).
      color: opts.color ?? this.col(o.color && role !== "label" ? o.color : base.color), align: o.align,
    };
  }

  private setFont(r: Resolved) {
    this.c.font = r.css;
    if ("letterSpacing" in this.c) (this.c as unknown as { letterSpacing: string }).letterSpacing = `${(r.track * r.size).toFixed(2)}px`;
  }

  private width(s: string, r: Resolved) {
    return Math.max(0, this.c.measureText(s).width - r.track * r.size);
  }

  /** Splits text into lines that fit `maxW` (explicit line breaks kept); the last line gets "…" if cut. */
  wrap(text: string, r: Resolved, maxW: number, maxLines = 99): string[] {
    this.setFont(r);
    const out: string[] = [];
    const paras = (r.upper ? text.toUpperCase() : text).split(/\n/);
    for (const para of paras) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      let line = "";
      for (let word of words) {
        while (this.width(word, r) > maxW && word.length > 1) {
          // A very long word (a link): break it.
          let cut = word.length - 1;
          while (cut > 1 && this.width((line ? line + " " : "") + word.slice(0, cut), r) > maxW) cut--;
          out.push((line ? line + " " : "") + word.slice(0, cut)); line = ""; word = word.slice(cut);
        }
        const tryLine = line ? `${line} ${word}` : word;
        if (this.width(tryLine, r) <= maxW || !line) line = tryLine;
        else { out.push(line); line = word; }
      }
      if (line) out.push(line);
    }
    if (out.length > maxLines) {
      this.clipped = true;
      const kept = out.slice(0, maxLines);
      let last = kept[maxLines - 1];
      while (last.length > 1 && this.width(last + "…", r) > maxW) last = last.slice(0, -1).trimEnd();
      kept[maxLines - 1] = last + "…";
      return kept;
    }
    return out;
  }

  /** Measures (and in the draw pass, paints) wrapped text in [x, x+w]. Returns its height. */
  text(id: ElementId | null, text: string, role: RoleId, target: StyleTarget | undefined, x: number, y: number, w: number, align: Align = "left", opts: TextOpts = {}): number {
    if (!text || !text.trim()) return 0;
    const r = noTrackForIndic(this.resolve(role, target, opts), text);
    const lines = this.wrap(text, r, w, opts.maxLines);
    const lineH = r.size * r.lh;
    const h = lines.length * lineH;
    if (this.painting && this.fits(id ?? role, y, h)) {
      const a = r.align ?? align;
      this.setFont(r);
      this.c.textBaseline = "alphabetic";
      this.c.textAlign = "left";
      lines.forEach((ln, i) => {
        const lw = this.width(ln, r);
        const lx = a === "center" ? x + (w - lw) / 2 : a === "right" ? x + w - lw : x;
        const base = y + i * lineH + (lineH - r.size) / 2 + r.size * 0.8;
        if (opts.metal) {
          const g = this.c.createLinearGradient(lx, base - r.size, lx + lw, base);
          g.addColorStop(0, this.pal.gold); g.addColorStop(0.5, this.pal.gold2); g.addColorStop(1, this.pal.gold);
          this.c.fillStyle = g;
        } else this.c.fillStyle = r.color;
        this.c.fillText(ln, lx, base);
      });
      if (id) {
        const widths = lines.map((ln) => this.width(ln, r));
        const mw = Math.min(w, Math.max(...widths));
        const bx = (r.align ?? align) === "center" ? x + (w - mw) / 2 : (r.align ?? align) === "right" ? x + w - mw : x;
        this.hit(id, bx - 8, y - 4, mw + 16, h + 8);
      }
    }
    return h;
  }

  /** Width of one line of text (for side-by-side layouts). */
  lineWidth(text: string, role: RoleId, target?: StyleTarget, opts: TextOpts = {}) {
    const r = noTrackForIndic(this.resolve(role, target, opts), text);
    this.setFont(r);
    return this.width(r.upper ? text.toUpperCase() : text, r);
  }

  photo(id: ElementId, ref: PhotoRef | undefined, x: number, y: number, w: number, h: number, shape: Shape = "rect", radius: number | number[] = 24, opts: { ring?: string | CanvasGradient; ringW?: number; shadow?: string; fade?: "bottom" | "right"; fadeTo?: string } = {}) {
    const img = this.img(ref);
    if (!img || !ref || !this.painting || !this.fits(id, y, h)) return;
    const c = this.c;
    if (opts.shadow) {
      c.save(); c.shadowColor = opts.shadow; c.shadowBlur = 60; c.shadowOffsetY = 18;
      shapePath(c, shape, x, y, w, h, radius); c.fillStyle = this.pal.bg2; c.fill(); c.restore();
    }
    c.save(); shapePath(c, shape, x, y, w, h, radius); c.clip(); drawCover(c, img, ref.crop, x, y, w, h);
    if (opts.fade) {
      const g = opts.fade === "bottom" ? c.createLinearGradient(0, y + h * 0.55, 0, y + h) : c.createLinearGradient(x + w * 0.55, 0, x + w, 0);
      // Fade from the SAME colour at 0 % opacity (fading from transparent black would leave a grey band).
      const to = opts.fadeTo ?? this.pal.bg;
      g.addColorStop(0, clear(to)); g.addColorStop(0.55, withAlpha(to, 0.72)); g.addColorStop(1, to);
      c.fillStyle = g; c.fillRect(x, y, w, h);
    }
    c.restore();
    if (opts.ring) {
      c.save(); c.lineWidth = opts.ringW ?? 3; c.strokeStyle = opts.ring; shapePath(c, shape, x, y, w, h, radius); c.stroke(); c.restore();
    }
    this.hit(id, x, y, w, h);
  }

  /** A logo: fitted inside the box (never cropped). Returns the drawn width. */
  logo(ref: PhotoRef | undefined, x: number, y: number, maxW: number, maxH: number, align: Align = "left"): number {
    const img = this.img(ref);
    if (!img) return 0;
    const s = Math.min(maxW / img.width, maxH / img.height, 1.5);
    const w = img.width * s, h = img.height * s;
    const lx = align === "center" ? x + (maxW - w) / 2 : align === "right" ? x + maxW - w : x;
    if (this.painting && this.fits("logo", y, maxH)) { this.c.drawImage(img, lx, y + (maxH - h) / 2, w, h); this.hit("logo", lx, y, w, maxH); }
    return w;
  }

  qr(url: string, x: number, y: number, size: number, dark: string, light: string | null) {
    if (!this.painting || !this.fits("qr", y, size)) return;
    const q = qrcode(0, "M"); q.addData(url); q.make();
    const n = q.getModuleCount(), quiet = 2, cell = size / (n + quiet * 2);
    if (light) { this.c.fillStyle = light; this.c.beginPath(); this.c.roundRect(x, y, size, size, 10); this.c.fill(); }
    this.c.fillStyle = dark;
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) this.c.fillRect(x + (k + quiet) * cell, y + (r + quiet) * cell, cell + 0.4, cell + 0.4);
    this.hit("qr", x, y, size, size);
  }

  hit(id: ElementId, x: number, y: number, w: number, h: number) {
    if (this.painting) this.boxes.push({ id, x, y, w, h });
  }

  line(x1: number, y1: number, x2: number, y2: number, color: string | CanvasGradient, width = 1.5) {
    if (!this.painting || Math.max(y1, y2) > this.limit + 1) return;
    this.c.save(); this.c.strokeStyle = color; this.c.lineWidth = width; this.c.beginPath(); this.c.moveTo(x1, y1); this.c.lineTo(x2, y2); this.c.stroke(); this.c.restore();
  }

  /** A horizontal metal gradient across [x, x+w]. */
  metal(x: number, w: number): CanvasGradient {
    const g = this.c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, this.pal.gold); g.addColorStop(0.5, this.pal.gold2); g.addColorStop(1, this.pal.gold);
    return g;
  }

  flow(x: number, w: number, top: number, bottom: number) {
    this.limit = bottom;
    return new Flow(this, x, w, top, bottom);
  }
}

/** A column that grows downwards. `gap(px, flex)` adds space; flexible gaps share the spare room in the draw pass. */
export class Flow {
  y: number;
  private flex = 0;
  private readonly idx: number;
  private readonly per: number;
  constructor(readonly p: Painter, readonly x: number, readonly w: number, readonly top: number, readonly bottom: number) {
    this.y = top;
    this.idx = p.flowCount++;
    this.per = p.draw ? p.extra[this.idx] ?? 0 : 0;
  }
  gap(px: number, flex = 0) {
    this.y += px * this.p.fit.g * this.p.spacing + flex * this.per;
    this.flex += flex;
  }
  text(id: ElementId | null, text: string, role: RoleId, target: StyleTarget | undefined, align: Align = "left", opts: TextOpts = {}) {
    const h = this.p.text(id, text, role, target, this.x, this.y, this.w, align, opts);
    this.y += h;
    return h;
  }
  /** Reserve `h` pixels (a custom block that drew itself at this.y). */
  add(h: number) { this.y += h; }
  /** Call once the column is complete. */
  end() { this.p.ends[this.idx] = { y: this.y, flex: this.flex, bottom: this.bottom }; this.p.limit = Infinity; }
}
