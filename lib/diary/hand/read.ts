import { components, findPaper, flatten, median, otsu, removeLines, shrink, toGray, warp, type Gray, type Quad, type Rgba } from "./image";
import { grow, letterGlyph, penWidth, splitMark, stemX, toGlyph, topLine } from "./letter";
import { hasStem } from "./shape";
import { A4, MARK, sheetCells } from "./printsheet";
import { OFF_LINE, type Item } from "./sheet";
import type { Glyph } from "./types";

// My Diary, Step 1, Way A: photo of the guided page → the person's shapes (DIARY_PLAN.md 5.2, steps 1–10).
// Pure code on plain arrays: runs in a Web Worker (worker.ts) or, if workers aren't available, on the page.
// Never guesses: a row with the wrong number of letters gives no shapes, only a clear message.

export type Problem =
  | { code: "dark" | "light" | "blur" | "empty" | "cut" }
  | { code: "rows"; found: number; want: number }
  | { code: "count"; row: number; found: number; want: number };

export type Found = { key: string; row: number; i: number; glyph: Glyph | null; crop: { w: number; h: number; px: Uint8Array } | null };
export type PageResult = { problems: Problem[]; shapes: Found[]; em: number; pen: number; ms: number; sheet: boolean; size: [number, number] };

const MAX = 2400;

/** The 4 black corner squares of the printed sheet, if this is a photo of it. Centres, in photo pixels. */
function cornerMarks(g: Gray): Quad | null {
  const f = Math.max(1, Math.round(Math.max(g.w, g.h) / 500)), s = shrink(g, f);
  const t = otsu(s.g) * 0.75, dark = new Uint8Array(s.w * s.h);
  for (let i = 0; i < dark.length; i++) dark[i] = s.g[i] < t ? 1 : 0;
  const { stats } = components(dark, s.w, s.h);
  const side = Math.min(s.w, s.h);
  const cands = stats.filter((c) => {
    const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
    return bw > side * 0.015 && bw < side * 0.09 && bh / bw > 0.75 && bh / bw < 1.33 && c.area / (bw * bh) > 0.8;
  });
  const corners: [number, number][] = [[0, 0], [s.w, 0], [s.w, s.h], [0, s.h]];
  const quad: [number, number][] = [];
  for (const [cx, cy] of corners) {
    let best: (typeof cands)[number] | null = null, bd = Infinity;
    for (const c of cands) {
      const x = c.sx / c.area, y = c.sy / c.area, d = Math.hypot(x - cx, y - cy);
      if (d < bd && d < side * 0.45) { bd = d; best = c; }
    }
    if (!best) return null;
    quad.push([(best.sx / best.area + 0.5) * f, (best.sy / best.area + 0.5) * f]);
  }
  const area = Math.abs(quad.reduce((a, p, i) => { const q = quad[(i + 1) % 4]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  return area > g.w * g.h * 0.2 && new Set(quad.map((p) => p.join())).size === 4 ? (quad as Quad) : null;
}

const len = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

type Group = { comps: number[]; x0: number; y0: number; x1: number; y1: number };

export function readPage(img: Rgba, rows: Item[][]): PageResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  const problems: Problem[] = [];
  const g0 = toGray(img);
  let mean = 0; for (let i = 0; i < g0.g.length; i++) mean += g0.g[i]; mean /= g0.g.length;

  // 2–3. Find the page and straighten it.
  const marks = cornerMarks(g0);
  let quad: Quad | null = marks;
  if (!quad) {
    const f = Math.max(1, Math.round(Math.max(g0.w, g0.h) / 400));
    const q = findPaper(shrink(g0, f));
    quad = q ? (q.map(([x, y]) => [(x + 0.5) * f, (y + 0.5) * f]) as Quad) : null;
  }
  const touches = !marks && (!quad || quad.some(([x, y]) => x < g0.w * 0.02 || y < g0.h * 0.02 || x > g0.w * 0.98 || y > g0.h * 0.98));
  if (!quad) quad = [[0, 0], [img.width - 1, 0], [img.width - 1, img.height - 1], [0, img.height - 1]];
  let ow = Math.max(len(quad[0], quad[1]), len(quad[3], quad[2])), oh = Math.max(len(quad[0], quad[3]), len(quad[1], quad[2]));
  const k = Math.min(1, MAX / Math.max(ow, oh));
  ow = Math.max(50, Math.round(ow * k)); oh = Math.max(50, Math.round(oh * k));
  const { gray, chroma } = warp(img, quad, ow, oh);

  // 4. Even out shadows.
  const { n, paper } = flatten(gray);
  if (mean < 55 || paper < 70) problems.push({ code: "dark" });

  // 5–6. Ink vs paper; light coloured ruled lines go by colour, long straight lines by shape.
  const T = Math.max(110, Math.min(185, otsu(n)));
  const W = ow, H = oh, mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) mask[i] = n[i] < T && !(chroma[i] > 50 && n[i] > 150) ? 1 : 0;
  const before = mask.slice();
  removeLines(mask, W, H);
  // Close the small gaps a removed line leaves in letters that crossed it.
  for (let y = 3; y < H - 3; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (mask[i] || !before[i]) continue;
    let up = 0, dn = 0;
    for (let d = 1; d <= 3; d++) { if (mask[i - d * W]) up = 1; if (mask[i + d * W]) dn = 1; }
    if (up && dn) mask[i] = 1;
  }

  // Parts: drop specks and anything touching the edge (table, shadow, the printed corner squares).
  let { labels, stats } = components(mask, W, H);
  const edge = Math.max(2, Math.round(Math.min(W, H) * 0.008));
  const keep = new Uint8Array(stats.length);
  stats.forEach((s, i) => { keep[i] = s.x0 > edge && s.y0 > edge && s.x1 < W - 1 - edge && s.y1 < H - 1 - edge ? 1 : 0; });
  for (let i = 0; i < W * H; i++) if (labels[i] && !keep[labels[i] - 1]) mask[i] = 0;
  const pen = penWidth(mask, W, H);
  ({ labels, stats } = components(mask, W, H));
  const minArea = Math.max(3, 0.35 * pen * pen);
  const alive = stats.map((s) => s.area >= minArea);
  let inkTotal = 0;
  stats.forEach((s, i) => { if (alive[i]) inkTotal += s.area; });
  if (inkTotal < W * H * 0.0008) {
    problems.push({ code: problems.some((p) => p.code === "dark") ? "dark" : "empty" });
    return done();
  }

  // Blur: how wide the edge of the ink is, compared with the pen.
  {
    let inkLevel = 0, cnt = 0;
    for (let i = 0; i < W * H; i++) if (mask[i]) { inkLevel += n[i]; cnt++; }
    inkLevel /= Math.max(1, cnt);
    const C = 255 - inkLevel;
    if (C < 60) problems.push({ code: "light" });
    const grads: number[] = [];
    for (let y = 1; y < H - 1; y += 1) for (let x = 1; x < W - 1; x += 1) {
      const i = y * W + x;
      if (!mask[i] || (mask[i - 1] && mask[i + 1] && mask[i - W] && mask[i + W])) continue;
      const gx = n[i - W + 1] + 2 * n[i + 1] + n[i + W + 1] - n[i - W - 1] - 2 * n[i - 1] - n[i + W - 1];
      const gy = n[i + W - 1] + 2 * n[i + W] + n[i + W + 1] - n[i - W - 1] - 2 * n[i - W] - n[i - W + 1];
      grads.push(Math.hypot(gx, gy) / 8);
      if (grads.length > 40000) break;
    }
    const sharp = median(grads) / Math.max(1, C); // ≈ 1 ÷ edge width in pixels
    if (C >= 60 && 1 / Math.max(1e-3, sharp) > Math.max(2.6, pen * 0.75)) problems.push({ code: "blur" });
  }

  const want = rows.length;
  const found = marks ? byCells() : byGaps();
  if (!found) return done();
  const { perRow, span } = found;

  // Printed sheet: the corner squares give exact places, so each box is one letter (an empty box is just missing).
  function byCells() {
    const cells = sheetCells(rows);
    const c0 = MARK.inset + MARK.size / 2, sx = (W - 1) / (A4.w - 2 * c0), sy = (H - 1) / (A4.h - 2 * c0);
    const box = cells.map((c) => ({ x0: (c.x - 1.2 - c0) * sx, x1: (c.x + c.w + 1.2 - c0) * sx, y0: (c.y - 1.2 - c0) * sy, y1: (c.y + c.h + 1.2 - c0) * sy }));
    const groups: (Group | null)[] = cells.map(() => null);
    stats.forEach((st, i) => {
      if (!alive[i]) return;
      const cx = st.sx / st.area, cy = st.sy / st.area;
      const j = box.findIndex((b) => cx >= b.x0 && cx <= b.x1 && cy >= b.y0 && cy <= b.y1);
      if (j < 0) return;
      const g = groups[j];
      if (g) { g.comps.push(i); g.x0 = Math.min(g.x0, st.x0); g.x1 = Math.max(g.x1, st.x1); g.y0 = Math.min(g.y0, st.y0); g.y1 = Math.max(g.y1, st.y1); }
      else groups[j] = { comps: [i], x0: st.x0, y0: st.y0, x1: st.x1, y1: st.y1 };
    });
    const perRow: (Group | null)[][] = [];
    let k = 0;
    rows.forEach((row, r) => {
      perRow.push(groups.slice(k, k + row.length));
      k += row.length;
      const n = perRow[r].filter(Boolean).length;
      if (n !== row.length) problems.push({ code: "count", row: r, found: n, want: row.length });
    });
    return { perRow, span: rows.map((_, r) => (cells.find((c) => c.it === rows[r][0])!.h) * sy) };
  }

  function byGaps(): { perRow: (Group | null)[][]; span: number[] } | null {
    // 7. Rows: bands of ink with empty space between them.
    const prof = new Float32Array(H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = labels[y * W + x]; if (l && alive[l - 1]) prof[y]++; }
    let bands: [number, number][] = [];
    for (let y = 0; y < H; y++) if (prof[y] > 0) { const s = y; while (y + 1 < H && prof[y + 1] > 0) y++; bands.push([s, y]); }
    // Dots and matras floating above or below a row belong to the nearest row.
    const tall = () => median(bands.map(([a, b]) => b - a + 1));
    for (let changed = true; changed && bands.length > 1;) {
      changed = false;
      const mh = tall();
      for (let i = 0; i < bands.length; i++) {
        const [a, b] = bands[i];
        if (b - a + 1 >= mh * 0.35) continue;
        const up = i > 0 ? a - bands[i - 1][1] : Infinity, dn = i < bands.length - 1 ? bands[i + 1][0] - b : Infinity;
        const j = up <= dn ? i - 1 : i + 1;
        if (j < 0 || j >= bands.length) continue;
        bands[j] = [Math.min(bands[j][0], a), Math.max(bands[j][1], b)];
        bands.splice(i, 1); changed = true; break;
      }
    }
    while (bands.length > want) {
      let gi = 1, gmin = Infinity;
      for (let i = 1; i < bands.length; i++) { const gap = bands[i][0] - bands[i - 1][1]; if (gap < gmin) { gmin = gap; gi = i; } }
      const gaps = bands.slice(1).map((b, i) => b[0] - bands[i][1]);
      if (gmin > median(gaps) * 0.5) break;
      bands[gi - 1] = [bands[gi - 1][0], bands[gi][1]]; bands.splice(gi, 1);
    }
    while (bands.length < want) {
      const mh = tall();
      let bi = -1; bands.forEach(([a, b], i) => { if (b - a > mh * 1.6 && (bi < 0 || b - a > bands[bi][1] - bands[bi][0])) bi = i; });
      if (bi < 0) break;
      const [a, b] = bands[bi];
      let cy = -1, cmin = Infinity;
      for (let y = Math.round(a + (b - a) * 0.3); y <= Math.round(a + (b - a) * 0.7); y++) if (prof[y] < cmin) { cmin = prof[y]; cy = y; }
      bands.splice(bi, 1, [a, cy], [cy + 1, b]);
    }
    if (bands.length !== want) {
      problems.push({ code: "rows", found: bands.length, want });
      if (touches) problems.push({ code: "cut" });
      return null;
    }
    bands = bands.slice(0, want);

    // 8. Letters in each row: parts that overlap or nearly touch from left to right are one letter.
    const rowOf = new Int32Array(stats.length).fill(-1);
    stats.forEach((s, i) => {
      if (!alive[i]) return;
      const cy = s.sy / s.area;
      rowOf[i] = bands.findIndex(([a, b]) => cy >= a - 1 && cy <= b + 1);
    });
    const perRow: (Group | null)[][] = bands.map(() => []);
    for (let r = 0; r < want; r++) {
      const [a, b] = bands[r], tol = (b - a + 1) * 0.12;
      const ids = stats.map((_, i) => i).filter((i) => rowOf[i] === r).sort((p, q) => stats[p].x0 - stats[q].x0);
      const gs: Group[] = [];
      for (const i of ids) {
        const s = stats[i], last = gs[gs.length - 1];
        if (last && s.x0 <= last.x1 + tol) { last.comps.push(i); last.x1 = Math.max(last.x1, s.x1); last.y0 = Math.min(last.y0, s.y0); last.y1 = Math.max(last.y1, s.y1); }
        else gs.push({ comps: [i], x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1 });
      }
      // Too many: join the narrowest gaps, but only when they are clearly narrower than the gaps between letters.
      while (gs.length > rows[r].length) {
        const gaps = gs.slice(1).map((g, i) => g.x0 - gs[i].x1);
        const gmin = Math.min(...gaps), gi = gaps.indexOf(gmin) + 1;
        if (gmin > median(gaps) * 0.45) break;
        const p = gs[gi - 1], q = gs[gi];
        gs.splice(gi - 1, 2, { comps: [...p.comps, ...q.comps], x0: p.x0, y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1) });
      }
      perRow[r] = gs.length === rows[r].length ? gs : rows[r].map(() => null);
      if (gs.length !== rows[r].length) problems.push({ code: "count", row: r, found: gs.length, want: rows[r].length });
    }
    if (touches && problems.some((p) => p.code === "count")) problems.push({ code: "cut" });
    return { perRow, span: bands.map(([a, b]) => b - a + 1) };

  }

  // 10. Writing line per row (a straight line through the bottoms of letters that sit on it), and the letter height.
  const lineOf = perRow.map((gs, r) => {
    const pts = gs.map((g, i) => ({ g, it: rows[r][i] })).filter(({ g, it }) => g && it && !OFF_LINE.has(it.key) && it.zone !== "top" && it.zone !== "bottom").map(({ g }) => [(g!.x0 + g!.x1) / 2, g!.y1]);
    const ys = pts.map((p) => p[1]);
    const my = median(ys.length ? ys : gs.filter((g): g is Group => !!g).map((g) => g.y1));
    const good = pts.filter((p) => Math.abs(p[1] - my) < span[r] * 0.25);
    if (good.length < 3) return { a: 0, b: my };
    const mx = good.reduce((s, p) => s + p[0], 0) / good.length, mY = good.reduce((s, p) => s + p[1], 0) / good.length;
    const sxx = good.reduce((s, p) => s + (p[0] - mx) ** 2, 0), sxy = good.reduce((s, p) => s + (p[0] - mx) * (p[1] - mY), 0);
    const a = sxx ? Math.max(-0.08, Math.min(0.08, sxy / sxx)) : 0;
    return { a, b: mY - a * mx };
  });
  const baseAt = (r: number, x: number) => lineOf[r].a * x + lineOf[r].b;

  // Cut-outs of one group: its own ink only (neighbours' ink is paper here).
  const cut = (gr: Group) => {
    const m = Math.round(pen * 2) + 2;
    const x0 = Math.max(0, gr.x0 - m), y0 = Math.max(0, gr.y0 - m), x1 = Math.min(W - 1, gr.x1 + m), y1 = Math.min(H - 1, gr.y1 + m);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, own = new Set(gr.comps.map((c) => c + 1));
    const cm = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (own.has(labels[(y + y0) * W + x + x0])) cm[y * w + x] = 1;
    return { x0, y0, w, h, mask: cm };
  };
  const darkOf = (c: { x0: number; y0: number; w: number; h: number }, allowed: Uint8Array, not?: Uint8Array) => {
    const f = new Float32Array(c.w * c.h), soft = 28;
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      const i = y * c.w + x;
      if (!allowed[i] || (not && not[i])) continue;
      f[i] = Math.max(0, Math.min(1, 0.5 + (T - n[(y + c.y0) * W + x + c.x0]) / (2 * soft)));
    }
    return f;
  };

  // Letter height: Hindi = top line to writing line; English = capital height.
  const heights: number[] = [];
  perRow.forEach((gs, r) => {
    gs.forEach((gr, i) => {
      const it = rows[r][i];
      if (!gr || it.zone || OFF_LINE.has(it.key)) return;
      const base = baseAt(r, (gr.x0 + gr.x1) / 2);
      if (it.script === "deva") {
        const c = cut(gr);
        const tl = topLine(c.mask, c.w, c.h, gr.y0 - c.y0, gr.y0 - c.y0 + 0.55 * (base - gr.y0), pen);
        if (tl) heights.push(base - (tl.y + c.y0));
      } else if (/^[A-PR-Z]$/.test(it.key)) heights.push(base - gr.y0);
    });
  });
  if (!heights.length) perRow.forEach((gs, r) => gs.forEach((gr) => { if (gr) heights.push(baseAt(r, (gr.x0 + gr.x1) / 2) - gr.y0); }));
  const em = Math.max(8, median(heights));

  // 9. Trace each letter, or cut the mark out of its carrier letter.
  const shapes: Found[] = [];
  perRow.forEach((gs, r) => {
    rows[r].forEach((it, i) => {
      const gr = gs[i] ?? null;
      if (!gr) { shapes.push({ key: it.key, row: r, i, glyph: null, crop: null }); return; }
      const c = cut(gr);
      const base = baseAt(r, (gr.x0 + gr.x1) / 2) - c.y0;
      const place = { base, em, pen };
      let glyph: Glyph | null = null;
      if (it.script === "deva") {
        const tl = topLine(c.mask, c.w, c.h, base - 1.3 * em, base - 0.62 * em, pen);
        const head = tl?.y ?? base - em;
        const stem = hasStem(it.carrier ?? it.key) ? stemX(c.mask, c.w, c.h, head + 0.15 * em, base - 0.08 * em, pen) : undefined;
        if (it.zone) {
          const sp = splitMark(c.mask, c.w, c.h, it.zone, { head, base, em, pen, stem });
          if (sp) {
            const carrier = c.mask.map((v, j) => (v && !sp.mark[j] ? 1 : 0));
            glyph = toGlyph(it.key, darkOf(c, grow(sp.mark, c.w, c.h, 2), carrier), c.w, c.h, place,
              { z: it.zone, src: "photo", ...(sp.cw ? { cw: Math.round((sp.cw * 1000) / em) } : {}) }, sp.anchor);
          }
        } else glyph = letterGlyph(it.key, true, c.mask, darkOf(c, grow(c.mask, c.w, c.h, 2)), c.w, c.h, place, "photo");
      } else {
        glyph = letterGlyph(it.key, false, c.mask, darkOf(c, grow(c.mask, c.w, c.h, 2)), c.w, c.h, place, "photo");
      }
      shapes.push({ key: it.key, row: r, i, glyph, crop: thumb(c) });
    });
  });
  return done(shapes, em);

  function thumb(c: { x0: number; y0: number; w: number; h: number }) {
    const s = Math.min(1, 96 / c.h), w = Math.max(1, Math.round(c.w * s)), h = Math.max(1, Math.round(c.h * s)), px = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px[y * w + x] = Math.round(n[Math.min(H - 1, Math.round(c.y0 + y / s)) * W + Math.min(W - 1, Math.round(c.x0 + x / s))]);
    return { w, h, px };
  }
  function done(shapes: Found[] = [], em = 0): PageResult {
    return { problems, shapes, em, pen, ms: Math.round((typeof performance !== "undefined" ? performance.now() : 0) - t0), sheet: !!marks, size: [ow, oh] };
  }
}

/** Shapes made by DILO from other shapes: the dot (from ं) and the chandra without its dot (from ँ). */
export function derive(glyphs: Glyph[]): Glyph[] {
  const out: Glyph[] = [];
  const dot = glyphs.find((g) => g.k === "ं");
  if (dot && !glyphs.some((g) => g.k === "dot")) out.push({ ...dot, k: "dot", z: "bottom", ax: -Math.round(dot.adv / 2), src: "dilo" });
  const ch = glyphs.find((g) => g.k === "ँ");
  if (ch && !glyphs.some((g) => g.k === "ॅ")) {
    const parts = ch.d.split(";");
    if (parts.length >= 2) {
      // Drop the smallest loop (the dot).
      const size = (p: string) => p.split(/\s+/).length;
      const small = parts.reduce((m, p, i) => (size(p) < size(parts[m]) ? i : m), 0);
      out.push({ ...ch, k: "ॅ", d: parts.filter((_, i) => i !== small).join(";"), src: "dilo" });
    }
  }
  return out;
}
