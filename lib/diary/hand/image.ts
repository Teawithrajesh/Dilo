// My Diary, Step 1: pixel work for the photo of the guided page (DIARY_PLAN.md 5.2). Own code, no library.
// Everything here runs on the phone (in a Web Worker) on plain typed arrays. Nothing is uploaded.

export type Gray = { g: Float32Array; w: number; h: number };
export type Rgba = { data: Uint8ClampedArray; width: number; height: number };

export function toGray(img: Rgba): Gray {
  const { data, width: w, height: h } = img;
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  return { g, w, h };
}

/** Smaller copy; each new pixel is the average (or the brightest, `max`) of the block it covers. */
export function shrink(src: Gray, f: number, max = false): Gray {
  const w = Math.max(1, Math.floor(src.w / f)), h = Math.max(1, Math.floor(src.h / f));
  const g = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0, m = 0, n = 0;
    for (let yy = y * f; yy < Math.min(src.h, (y + 1) * f); yy++) for (let xx = x * f; xx < Math.min(src.w, (x + 1) * f); xx++) {
      const v = src.g[yy * src.w + xx]; s += v; n++; if (v > m) m = v;
    }
    g[y * w + x] = max ? m : s / Math.max(1, n);
  }
  return { g, w, h };
}

/** Three box blurs ≈ a soft Gaussian. In place. */
export function blur(a: Float32Array, w: number, h: number, r: number) {
  if (r < 1) return a;
  const t = new Float32Array(a.length), k = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) { t[o + x] = s / k; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = s / k; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
    }
  }
  return a;
}

function maxFilter(a: Float32Array, w: number, h: number, r: number) {
  const t = new Float32Array(a.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = 0; for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) m = Math.max(m, a[y * w + k]);
    t[y * w + x] = m;
  }
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
    let m = 0; for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) m = Math.max(m, t[k * w + x]);
    a[y * w + x] = m;
  }
  return a;
}

export function otsu(values: ArrayLike<number>, lo = 0, hi = 255): number {
  const hist = new Float64Array(256);
  let n = 0;
  for (let i = 0; i < values.length; i++) { const v = values[i]; if (v >= lo && v <= hi) { hist[Math.max(0, Math.min(255, v | 0))]++; n++; } }
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, t = 128;
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB) continue;
    const wF = n - wB; if (!wF) break;
    sB += i * hist[i];
    const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; t = i; }
  }
  return t;
}

export type Quad = [number, number][]; // top-left, top-right, bottom-right, bottom-left

/** The paper: the biggest bright area. Its four extreme corners, or null if it isn't clearly a page in the photo. */
export function findPaper(small: Gray): Quad | null {
  const { g, w, h } = small;
  const t = otsu(g);
  const bright = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) bright[i] = g[i] > t ? 1 : 0;
  const { labels, stats } = components(bright, w, h);
  let best = -1;
  stats.forEach((s, i) => { if (best < 0 || s.area > stats[best].area) best = i; });
  if (best < 0 || stats[best].area < w * h * 0.2) return null;
  let tl = [0, 0], tr = [0, 0], br = [0, 0], bl = [0, 0], a = Infinity, b = -Infinity, c = -Infinity, d = Infinity;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (labels[y * w + x] !== best + 1) continue;
    if (x + y < a) { a = x + y; tl = [x, y]; }
    if (x + y > b) { b = x + y; br = [x, y]; }
    if (x - y > c) { c = x - y; tr = [x, y]; }
    if (x - y < d) { d = x - y; bl = [x, y]; }
  }
  const quad: Quad = [tl, tr, br, bl] as Quad;
  // A page that fills the photo (close-up) gives the photo's own corners: no straightening needed.
  const area = Math.abs(quad.reduce((s, p, i) => { const q = quad[(i + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  if (area < w * h * 0.2) return null;
  return quad;
}

/** 3×3 matrix taking (u, v) in the output rectangle to (x, y) in the photo. */
export function homography(from: Quad, to: Quad): number[] {
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = from[i], [x, y] = to[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x]);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y, y]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    const div = A[c][c] || 1e-12;
    for (let k = c; k < 9; k++) A[c][k] /= div;
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c]; for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]; }
  }
  return [...A.map((r) => r[8]), 1];
}

/** Straightens the page: grey value and colour strength (for coloured ruled lines) of every output pixel. */
export function warp(img: Rgba, quad: Quad, ow: number, oh: number): { gray: Gray; chroma: Float32Array } {
  const H = homography([[0, 0], [ow - 1, 0], [ow - 1, oh - 1], [0, oh - 1]], quad);
  const g = new Float32Array(ow * oh), ch = new Float32Array(ow * oh);
  const { data, width: w, height: h } = img;
  for (let v = 0; v < oh; v++) for (let u = 0; u < ow; u++) {
    const z = H[6] * u + H[7] * v + H[8];
    const x = (H[0] * u + H[1] * v + H[2]) / z, y = (H[3] * u + H[4] * v + H[5]) / z;
    const x0 = Math.max(0, Math.min(w - 2, Math.floor(x))), y0 = Math.max(0, Math.min(h - 2, Math.floor(y)));
    const fx = Math.max(0, Math.min(1, x - x0)), fy = Math.max(0, Math.min(1, y - y0));
    let r = 0, gg = 0, b = 0;
    for (const [dx, dy, wt] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
      const i = ((y0 + dy) * w + x0 + dx) * 4;
      r += data[i] * wt; gg += data[i + 1] * wt; b += data[i + 2] * wt;
    }
    g[v * ow + u] = 0.299 * r + 0.587 * gg + 0.114 * b;
    ch[v * ow + u] = Math.max(r, gg, b) - Math.min(r, gg, b);
  }
  return { gray: { g, w: ow, h: oh }, chroma: ch };
}

/** Evens out shadows: each pixel divided by the paper's brightness around it (ink removed first). 0 = ink, 255 = paper. */
export function flatten(src: Gray): { n: Float32Array; paper: number } {
  const f = 4, small = shrink(src, f, true);
  maxFilter(small.g, small.w, small.h, 3);
  blur(small.g, small.w, small.h, 5);
  const n = new Float32Array(src.w * src.h);
  let paper = 0;
  for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
    const sx = Math.min(small.w - 1, Math.max(0, x / f - 0.5)), sy = Math.min(small.h - 1, Math.max(0, y / f - 0.5));
    const x0 = Math.floor(sx), y0 = Math.floor(sy), x1 = Math.min(small.w - 1, x0 + 1), y1 = Math.min(small.h - 1, y0 + 1), fx = sx - x0, fy = sy - y0;
    const bg = (small.g[y0 * small.w + x0] * (1 - fx) + small.g[y0 * small.w + x1] * fx) * (1 - fy) + (small.g[y1 * small.w + x0] * (1 - fx) + small.g[y1 * small.w + x1] * fx) * fy;
    paper += bg;
    n[y * src.w + x] = Math.min(255, (src.g[y * src.w + x] * 255) / Math.max(8, bg));
  }
  return { n, paper: paper / (src.w * src.h) };
}

export type Stat = { area: number; x0: number; y0: number; x1: number; y1: number; sx: number; sy: number };

/** Connected parts (8 neighbours). labels: 0 = background, i + 1 = part i. */
export function components(mask: Uint8Array, w: number, h: number): { labels: Int32Array; stats: Stat[] } {
  const labels = new Int32Array(w * h), stats: Stat[] = [], stack = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!mask[i] || labels[i]) continue;
    const id = stats.length + 1, s: Stat = { area: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    let top = 0; stack[top++] = i; labels[i] = id;
    while (top) {
      const p = stack[--top], x = p % w, y = (p - x) / w;
      s.area++; s.sx += x; s.sy += y;
      if (x < s.x0) s.x0 = x; if (x > s.x1) s.x1 = x; if (y < s.y0) s.y0 = y; if (y > s.y1) s.y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (mask[q] && !labels[q]) { labels[q] = id; stack[top++] = q; }
      }
    }
    stats.push(s);
  }
  return { labels, stats };
}

/** Distance (in pixels, chamfer 3-4) from every pixel to the nearest pixel where `feature` is 1. */
export function distance(feature: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e9, d = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) d[i] = feature[i] ? 0 : INF;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + 3);
    if (y > 0) { v = Math.min(v, d[i - w] + 3); if (x > 0) v = Math.min(v, d[i - w - 1] + 4); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4); }
    d[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; let v = d[i];
    if (x < w - 1) v = Math.min(v, d[i + 1] + 3);
    if (y < h - 1) { v = Math.min(v, d[i + w] + 3); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4); if (x > 0) v = Math.min(v, d[i + w - 1] + 4); }
    d[i] = v;
  }
  for (let i = 0; i < w * h; i++) d[i] /= 3;
  return d;
}

/** Removes long thin straight lines (ruled lines, margins). Letters are short, so they stay. */
export function removeLines(mask: Uint8Array, w: number, h: number) {
  const clear = (len: number, horiz: boolean) => {
    const A = horiz ? h : w, B = horiz ? w : h;
    for (let a = 0; a < A; a++) {
      let start = -1;
      for (let b = 0; b <= B; b++) {
        const on = b < B && mask[horiz ? a * w + b : b * w + a];
        if (on && start < 0) start = b;
        if (!on && start >= 0) {
          if (b - start > len) for (let k = start; k < b; k++) mask[horiz ? a * w + k : k * w + a] = 2;
          start = -1;
        }
      }
    }
  };
  clear(w * 0.3, true);
  clear(h * 0.3, false);
  for (let i = 0; i < w * h; i++) if (mask[i] === 2) mask[i] = 0;
}

export const median = (a: number[]) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
