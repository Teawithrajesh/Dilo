// My Diary, Step 1: ink → smooth vector outline. Own code (marching squares + simplification), no GPL tracer.
// Input: a small "darkness" field for one letter (0 = paper, 1 = full ink), already cut out from its neighbours.

type Pt = [number, number];

/** Outlines where the field crosses `level`, with sub-pixel positions. Closed loops, outer edges and holes alike. */
export function contours(f: Float32Array, w: number, h: number, level = 0.5): Pt[][] {
  // Pad by one paper pixel all round so every loop closes.
  const W = w + 2, H = h + 2, g = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[(y + 1) * W + x + 1] = f[y * w + x];
  const v = (x: number, y: number) => g[y * W + x];
  // Edge ids: horizontal edge (x,y)-(x+1,y) = 2*(y*W+x); vertical edge (x,y)-(x,y+1) = 2*(y*W+x)+1.
  const pos = new Map<number, Pt>();
  const link = new Map<number, number[]>();
  const point = (id: number): Pt => {
    let p = pos.get(id);
    if (p) return p;
    const cell = id >> 1, x = cell % W, y = (cell - x) / W;
    if (id & 1) { const a = v(x, y), b = v(x, y + 1); p = [x, y + (level - a) / (b - a)]; }
    else { const a = v(x, y), b = v(x + 1, y); p = [x + (level - a) / (b - a), y]; }
    pos.set(id, p);
    return p;
  };
  const add = (a: number, b: number) => {
    point(a); point(b);
    (link.get(a) ?? link.set(a, []).get(a)!).push(b);
    (link.get(b) ?? link.set(b, []).get(b)!).push(a);
  };
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const tl = v(x, y) >= level ? 1 : 0, tr = v(x + 1, y) >= level ? 1 : 0, br = v(x + 1, y + 1) >= level ? 1 : 0, bl = v(x, y + 1) >= level ? 1 : 0;
    const c = tl * 8 + tr * 4 + br * 2 + bl;
    if (c === 0 || c === 15) continue;
    const T = 2 * (y * W + x), B = 2 * ((y + 1) * W + x), L = 2 * (y * W + x) + 1, R = 2 * (y * W + x + 1) + 1;
    const centre = (v(x, y) + v(x + 1, y) + v(x + 1, y + 1) + v(x, y + 1)) / 4 >= level;
    switch (c) {
      case 1: case 14: add(L, B); break;
      case 2: case 13: add(B, R); break;
      case 3: case 12: add(L, R); break;
      case 4: case 11: add(T, R); break;
      case 6: case 9: add(T, B); break;
      case 7: case 8: add(L, T); break;
      case 5: if (centre) { add(L, T); add(B, R); } else { add(L, B); add(T, R); } break;
      case 10: if (centre) { add(L, B); add(T, R); } else { add(L, T); add(B, R); } break;
    }
  }
  const seen = new Set<number>(), loops: Pt[][] = [];
  for (const start of link.keys()) {
    if (seen.has(start)) continue;
    const loop: Pt[] = [];
    let prev = -1, cur = start;
    while (!seen.has(cur)) {
      seen.add(cur);
      const p = pos.get(cur)!;
      loop.push([p[0] - 1, p[1] - 1]);
      const next = (link.get(cur) ?? []).find((n) => n !== prev && !seen.has(n));
      if (next === undefined) break;
      prev = cur; cur = next;
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return loops;
}

const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};

function rdp(p: Pt[], eps: number): Pt[] {
  if (p.length < 3) return p;
  let idx = 0, best = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = segDist(p[i], p[0], p[p.length - 1]); if (d > best) { best = d; idx = i; } }
  if (best <= eps) return [p[0], p[p.length - 1]];
  return [...rdp(p.slice(0, idx + 1), eps).slice(0, -1), ...rdp(p.slice(idx), eps)];
}

export const area = (p: Pt[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

/** Fewer points, same shape (within `eps` pixels). Tiny loops (specks) are dropped. */
export function simplify(loops: Pt[][], eps: number, minArea: number): Pt[][] {
  return loops
    .filter((l) => area(l) >= minArea)
    .map((l) => {
      // Split the closed loop at its two farthest-apart points, simplify both halves.
      let far = 0, fd = 0;
      for (let i = 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]); if (d > fd) { fd = d; far = i; } }
      const a = rdp(l.slice(0, far + 1), eps), b = rdp([...l.slice(far), l[0]], eps);
      const out = [...a.slice(0, -1), ...b.slice(0, -1)];
      return out.length >= 3 ? out : l;
    });
}
