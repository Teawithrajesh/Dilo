import { clusters, hasStem, shapeCluster, words, type Info, type Shaped } from "./shape";
import { DOT, labelOf } from "./sheet";
import type { Glyph, HandSet } from "./types";

// My Diary, Step 1: text → placed shapes (DIARY_PLAN.md 5.4). One list feeds the screen (svg.ts) and, later, the PDF.
// Units: 1000 = letter height. Variation is seeded from the entry id, so the same entry always looks the same.

export type Item = { k: string; d: string; x: number; y: number; clip?: number; stretch?: [number, number] };
export type ClusterOp = { t: "c"; text: string; x: number; y: number; s: number; sk: number; items: Item[]; need: string[] };
export type LineOp = { t: "l"; x1: number; y1: number; x2: number; y2: number; bend: number; w: number };
export type TextOp = { t: "t"; text: string; x: number; y: number; size: number; script: "deva" | "latn"; parts: string[] };
export type Op = ClusterOp | LineOp | TextOp;
export type Laid = { ops: Op[]; width: number; height: number; lines: number; missing: string[]; order: string[] };

export type LayoutOpts = {
  seed: string;
  width: number;                                   // line width in units
  measure: (text: string, size: number) => number; // fallback font: width in units at this size
  font: { deva: number; latn: number };            // fallback font sizes that give a letter height of 1000
  pitch?: number;                                  // line distance (default 2100)
};

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
function rand(seed: number) {
  let a = seed >>> 0;
  a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function indexSet(set: HandSet | null) {
  const map = new Map<string, Glyph[]>();
  for (const g of set?.glyphs ?? []) { const l = map.get(g.k) ?? []; l[g.n] = g; map.set(g.k, l.filter(Boolean)); }
  return map;
}

export function layout(text: string, set: HandSet | null, o: LayoutOpts): Laid {
  const map = indexSet(set);
  // A half form needs the bar's measured place; without it the letter keeps a visible halant instead.
  const info: Info = { has: (k) => map.has(k), stem: (k) => hasStem(k) && map.get(k)?.[0]?.stem !== undefined };
  const base = hash(o.seed);
  let pos = 0;
  const r = (salt: number) => rand(base ^ Math.imul(pos + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b));
  const pen = Math.max(30, (set?.pen ?? 60));
  const pick = (k: string): Glyph => { const l = map.get(k)!; return l[Math.floor(r(9) * l.length) % l.length]; };

  type Built = { ops: Op[]; w: number; heads: { l: number; r: number; y: number }[] };
  const missing: string[] = [], order: string[] = [];

  // One cluster in local units (writing line y = 0, left x = 0).
  const cluster = (sh: Shaped): { items: Item[]; w: number; head?: { l: number; r: number; y: number } } => {
    const items: Item[] = [];
    const gap = 20;
    let x = 0;
    let pre: Glyph | null = null;
    if (sh.pre) { pre = pick(sh.pre); x = Math.max(0, -(pre.ax ?? 0)); }
    const bodyStart = x;
    let last: { x: number; g: Glyph } | null = null, hl = Infinity, hr = -Infinity, hy = 0, hn = 0;
    const anchorOf = (u: { x: number; g: Glyph }) => u.x + (u.g.stem ?? u.g.adv / 2);
    const mark = (k: string, at: number, dy = 0) => { const g = pick(k); items.push({ k, d: g.d, x: at + (g.ax ?? 0), y: dy }); return g; };
    for (const u of sh.units) {
      const g = pick(u.key);
      const here = { x, g };
      if (g.head) { hl = Math.min(hl, x + g.head[1]); hr = Math.max(hr, x + g.head[2]); hy += g.head[0]; hn++; }
      if (u.form === "half" && g.stem !== undefined) {
        const clip = g.stem - pen * 0.6;
        items.push({ k: u.key, d: g.d, x, y: 0, clip });
        if (g.head) hr = Math.max(hr, x + Math.min(g.head[2], clip));
        x += clip + gap;
      } else {
        items.push({ k: u.key, d: g.d, x, y: 0 });
        if (u.form !== "full") mark("्", anchorOf(here));
        x += g.adv + gap;
      }
      if (u.nukta) { const dot = pick(DOT); mark(DOT, anchorOf(here), 80 - dot.box[1]); }
      last = here;
    }
    let right = x - gap;
    // A matra like ा starts after the letter's body (its top line may reach further right).
    let bodyRight = last && !(sh.units[sh.units.length - 1].form === "half") ? last.x + (last.g.br ?? last.g.adv) : right;
    if (last && sh.rakar) mark(sh.rakar, anchorOf(last));
    for (const k of sh.bottom) if (last) mark(k, anchorOf(last));
    for (const k of sh.post) {
      const g = pick(k), mx = bodyRight + (g.ax ?? 0);
      items.push({ k, d: g.d, x: mx, y: 0 });
      hr = Math.max(hr, mx + g.adv);
      right = Math.max(right, mx + g.adv);
      bodyRight = mx + g.adv;
    }
    if (sh.reph) mark("reph", right);
    for (const k of sh.top) mark(k, right);
    if (pre) {
      const at = bodyStart + (pre.ax ?? 0), k = -(pre.ax ?? 0);
      const span = right - bodyStart, f = pre.cw ? Math.max(0.7, Math.min(1.8, span / pre.cw)) : 1;
      items.unshift({ k: sh.pre!, d: pre.d, x: at, y: 0, ...(Math.abs(f - 1) > 0.05 ? { stretch: [k, f] as [number, number] } : {}) });
      if (pre.ax !== undefined) hl = Math.min(hl, at);
    }
    if (sh.visarga) {
      const dot = pick(DOT), cy = (dot.box[1] + dot.box[3]) / 2;
      items.push({ k: DOT, d: dot.d, x: right + 50, y: -620 - cy }, { k: DOT, d: dot.d, x: right + 50, y: -220 - cy });
      right += 50 + dot.adv;
    }
    return { items, w: Math.max(right, 0), head: hn ? { l: hl, r: hr, y: hy / hn } : undefined };
  };

  const word = (cs: ReturnType<typeof words>[number]): Built => {
    const shaped = cs.map((c) => shapeCluster(c, info));
    const miss = shaped.flatMap((s) => s.missing);
    const textOf = cs.map((c) => c.text).join("");
    cs.forEach((c) => order.push(c.text));
    if (miss.length) {
      for (const m of miss) if (!missing.includes(m)) missing.push(m);
      const script = cs.some((c) => c.kind === "deva") ? "deva" : "latn";
      const size = o.font[script], t = textOf.normalize("NFC");
      return { ops: [{ t: "t", text: t, x: 0, y: 0, size, script, parts: cs.map((c) => c.text) }], w: o.measure(t, size), heads: [] };
    }
    const ops: Op[] = [], heads: Built["heads"] = [];
    let x = 0;
    shaped.forEach((sh, i) => {
      pos++;
      const built = cluster(sh);
      const s = 1 + (r(1) - 0.5) * 0.06, sk = (r(2) - 0.5) * 4, dy = (r(3) - 0.5) * 30;
      ops.push({ t: "c", text: cs[i].text, x, y: dy, s, sk, items: built.items, need: needOf(sh) });
      if (built.head) heads.push({ l: x + built.head.l * s, r: x + built.head.r * s, y: dy + built.head.y * s });
      else heads.push({ l: NaN, r: NaN, y: NaN });
      const g = sh.deva ? 40 : 75;
      x += built.w * s + g * (1 + (r(4) - 0.5) * 0.08);
    });
    // One continuous top line across a Hindi word: join the gaps between letters' own top lines.
    for (let i = 1; i < heads.length; i++) {
      const a = heads[i - 1], b = heads[i];
      if (!Number.isFinite(a.r) || !Number.isFinite(b.l)) continue;
      if (b.l - a.r > 0 && b.l - a.r < 900) ops.push({ t: "l", x1: a.r - pen * 0.3, y1: a.y, x2: b.l + pen * 0.3, y2: b.y, bend: (r(5) - 0.5) * 16, w: pen });
    }
    return { ops, w: x, heads };
  };

  // Lines: words placed left to right, a new line when the next word doesn't fit.
  const pitch = o.pitch ?? 2100, first = 1450;
  const out: Op[] = [];
  let line = 0, x = 0, widest = 0;
  const place = (b: Built, wx: number, wy: number) => {
    for (const op of b.ops) {
      if (op.t === "l") out.push({ ...op, x1: op.x1 + wx, x2: op.x2 + wx, y1: op.y1 + wy, y2: op.y2 + wy });
      else out.push({ ...op, x: op.x + wx, y: op.y + wy });
    }
  };
  for (const cs of words(text)) {
    if (cs.length === 1 && cs[0].kind === "newline") { line++; x = 0; continue; }
    const b = word(cs);
    if (x > 0 && x + b.w > o.width) { line++; x = 0; }
    place(b, x, first + line * pitch);
    x += b.w;
    widest = Math.max(widest, x);
    pos++;
    x += 420 * (1 + (r(6) - 0.5) * 0.08);
  }
  return { ops: out, width: Math.max(o.width, widest), height: first + line * pitch + 700, lines: line + 1, missing, order };
}

/** Keys a cluster needs (for the test "every letter drawn"). */
export function needOf(sh: Shaped): string[] {
  const k = sh.units.map((u) => u.key);
  if (sh.reph) k.push("reph");
  if (sh.rakar) k.push(sh.rakar);
  if (sh.pre) k.push(sh.pre);
  return [...k, ...sh.post, ...sh.top, ...sh.bottom];
}

/** "3 letters missing: २ ० ६" — readable labels for internal keys. */
export const missingLabels = (keys: string[]) => keys.map((k) => (k === "reph" ? "र्" : k === "rakar" || k === "rakar-low" ? "्र" : k === DOT ? "़" : labelOf(k)));

export const clusterTexts = (text: string) => clusters(text).filter((c) => c.kind !== "space" && c.kind !== "newline").map((c) => c.text);
