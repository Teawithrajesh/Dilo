import {
  amountBlock, brand, details, diamond, extraBlock, eyebrow, greeting, hostBlock, mapOn, notesBlock, peopleBlock,
  people, personalMessage, purpose, qrBlock, rule, title,
} from "./blocks";
import { mulberry, type Painter } from "./paint";

// The five designs. Each has its own background treatments, ornaments and two compositions (portrait 1080×1350,
// landscape 1350×1080). They share the blocks in blocks.ts, but the arrangement, type and decoration are their own.

export type Design = {
  /** Space kept clear at the edges (the invitation number sits inside it). */
  inset: number;
  bg: (p: Painter) => void;
  /** Ornaments under the content (watermarks, landscapes) and over it (frames). */
  under: (p: Painter) => void;
  over: (p: Painter) => void;
  portrait: (p: Painter) => void;
  landscape: (p: Painter) => void;
};

const orn = (p: Painter) => p.inv.style.ornament;
const bgk = (p: Painter) => p.inv.style.background;

function vgrad(p: Painter, a: string, b: string) {
  const g = p.c.createLinearGradient(0, 0, 0, p.H);
  g.addColorStop(0, a); g.addColorStop(1, b);
  p.c.fillStyle = g; p.c.fillRect(0, 0, p.W, p.H);
}
function dgrad(p: Painter, a: string, b: string) {
  const g = p.c.createLinearGradient(0, 0, p.W, p.H);
  g.addColorStop(0, a); g.addColorStop(1, b);
  p.c.fillStyle = g; p.c.fillRect(0, 0, p.W, p.H);
}
function glow(p: Painter, x: number, y: number, r: number, color: string, alpha: number) {
  const c = p.c, g = c.createRadialGradient(x, y, 0, x, y, r);
  c.save(); c.globalAlpha = alpha; g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.fillRect(0, 0, p.W, p.H); c.restore();
}
function lemniscate(p: Painter, cx: number, cy: number, a: number, rot = 0) {
  const c = p.c;
  c.beginPath();
  for (let i = 0; i <= 240; i++) {
    const t = (i / 240) * Math.PI * 2, s = Math.sin(t), co = Math.cos(t), d = 1 + s * s;
    const x = (a * co) / d, y = (a * s * co) / d;
    const rx = cx + x * Math.cos(rot) - y * Math.sin(rot), ry = cy + x * Math.sin(rot) + y * Math.cos(rot);
    if (i) c.lineTo(rx, ry); else c.moveTo(rx, ry);
  }
  c.closePath();
}
function frame(p: Painter, inset: number, width: number, color: string | CanvasGradient, radius = 0) {
  const c = p.c;
  c.save(); c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.roundRect(inset, inset, p.W - inset * 2, p.H - inset * 2, radius); c.stroke(); c.restore();
}
/** The decorative outline offset around a photo (drawn only when the photo is there). */
function photoOutline(p: Painter, x: number, y: number, w: number, h: number, off: number, radius: number[] | number, color: string | CanvasGradient, width = 1.5) {
  if (!p.painting) return;
  const c = p.c;
  c.save(); c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.roundRect(x - off, y - off, w + off * 2, h + off * 2, radius); c.stroke(); c.restore();
}

// ─────────────────────────────── 01 · Signature Rose ───────────────────────────────
const signatureRose: Design = {
  inset: 56,
  bg(p) {
    const k = bgk(p);
    if (k === "plain") { p.c.fillStyle = p.pal.bg; p.c.fillRect(0, 0, p.W, p.H); return; }
    vgrad(p, p.pal.bg, p.pal.bg2);
    if (k === "silk") {
      const c = p.c, g = c.createLinearGradient(0, 0, p.W, p.H * 0.9);
      g.addColorStop(0.18, "rgba(255,255,255,0)"); g.addColorStop(0.36, "rgba(255,255,255,0.55)"); g.addColorStop(0.5, "rgba(255,255,255,0)");
      g.addColorStop(0.66, "rgba(255,255,255,0.3)"); g.addColorStop(0.8, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, p.W, p.H);
    } else {
      glow(p, 0, 0, p.W * 0.8, "#E0457B", 0.16);
      glow(p, p.W, p.H, p.W * 0.85, "#6C4CE0", 0.12);
    }
  },
  under(p) {
    if (orn(p) !== "infinity") return;
    const c = p.c;
    c.save();
    lemniscate(p, p.W / 2, p.H * 0.6, Math.min(p.W, p.H) * 0.46);
    c.lineWidth = 34; c.strokeStyle = p.pal.accent; c.globalAlpha = 0.04; c.stroke();
    c.lineWidth = 1.4; c.strokeStyle = p.pal.gold; c.globalAlpha = 0.2; c.stroke();
    c.restore();
  },
  over(p) {
    if (orn(p) !== "frame") return;
    frame(p, 30, 1.6, p.metal(0, p.W)); frame(p, 40, 0.8, p.pal.line);
  },
  portrait(p) {
    const x = 104, w = p.W - 208;
    const f = p.flow(x, w, 80, p.H - 86);
    f.gap(0, 1);
    const venue = p.img(p.inv.venue.photo);
    if (venue) {
      const pw = Math.min(w, 660 * p.fit.p), ph = 360 * p.fit.p, px = x + (w - pw) / 2, r = ph * 0.62;
      photoOutline(p, px, f.y, pw, ph, 12, [r + 12, r + 12, 14, 14], p.pal.line);
      p.photo("venuePhoto", p.inv.venue.photo, px, f.y, pw, ph, "round", [r, r, 4, 4]);
      f.add(ph);
      f.gap(44, 0.3);
    }
    if (eyebrow(f, "center")) f.gap(18);
    if (greeting(f, "center")) f.gap(20);
    if (title(f, "center")) f.gap(16);
    if (purpose(f, "center")) f.gap(14);
    if (personalMessage(f, "center")) f.gap(10);
    f.gap(18, 0.3); rule(f, 220); f.gap(34, 0.3);
    if (peopleBlock(f, { shape: "circle", two: { w: 176, h: 176 }, one: "center", oneSize: { w: 210, h: 210 }, align: "center", ring: "metal", ringW: 3 })) f.gap(34, 0.3);
    if (details(f, "columns", "center")) f.gap(28, 0.3);
    if (amountBlock(f, "center")) f.gap(24, 0.2);
    if (notesBlock(f, "center")) f.gap(24, 0.2);
    if (extraBlock(f, { shape: "round", radius: 22, ratio: 16 / 9, maxH: 300, ring: "line" })) f.gap(26, 0.2);
    if (hostBlock(f, "center")) f.gap(20);
    qrBlock(f, "center", 104);
    f.gap(0, 1);
    f.end();
    brand(p, 0, p.H - 62, p.W, "center");
  },
  landscape(p) {
    const venue = p.img(p.inv.venue.photo);
    const lx = 70, lw = 540, rx = 680, rw = p.W - rx - 76;
    if (venue) {
      const ph = p.H - 140, r = lw / 2;
      photoOutline(p, lx, 70, lw, ph, 12, [r + 12, r + 12, 14, 14], p.pal.line);
      p.photo("venuePhoto", p.inv.venue.photo, lx, 70, lw, ph, "round", [r, r, 4, 4]);
      const f = p.flow(rx, rw, 70, p.H - 90);
      f.gap(0, 1);
      if (eyebrow(f, "center")) f.gap(16);
      if (greeting(f, "center")) f.gap(16);
      if (title(f, "center")) f.gap(14);
      if (purpose(f, "center")) f.gap(12);
      if (personalMessage(f, "center")) f.gap(8);
      f.gap(14, 0.3); rule(f, 200); f.gap(28, 0.3);
      if (peopleBlock(f, { shape: "circle", two: { w: 140, h: 140 }, one: "center", oneSize: { w: 170, h: 170 }, align: "center", ring: "metal", ringW: 3, gap: 30 })) f.gap(28, 0.3);
      if (details(f, "columns", "center")) f.gap(24, 0.3);
      if (amountBlock(f, "center")) f.gap(20);
      if (notesBlock(f, "center")) f.gap(20);
      if (extraBlock(f, { shape: "round", radius: 20, ratio: 16 / 9, maxH: 220, ring: "line" })) f.gap(20);
      if (hostBlock(f, "center")) f.gap(16);
      qrBlock(f, "center", 92);
      f.gap(0, 1);
      f.end();
      brand(p, rx, p.H - 58, rw, "center");
      return;
    }
    // No venue photo: the left half becomes an editorial cover (never an empty frame).
    if (p.painting) {
      const c = p.c, g = c.createLinearGradient(lx, 70, lx + lw, p.H - 70);
      g.addColorStop(0, p.pal.bg2); g.addColorStop(1, p.pal.bg);
      c.save(); c.beginPath(); c.roundRect(lx, 70, lw, p.H - 140, [lw / 2, lw / 2, 18, 18]); c.fillStyle = g; c.fill();
      c.strokeStyle = p.pal.line; c.lineWidth = 1.5; c.stroke(); c.clip();
      lemniscate(p, lx + lw / 2, p.H * 0.72, lw * 0.42); c.globalAlpha = 0.35; c.strokeStyle = p.pal.gold; c.lineWidth = 1.4; c.stroke();
      c.restore();
    }
    const l = p.flow(lx + 56, lw - 112, 150, p.H - 120);
    l.gap(0, 1);
    if (eyebrow(l, "center")) l.gap(18);
    if (greeting(l, "center")) l.gap(18);
    if (title(l, "center")) l.gap(16);
    purpose(l, "center");
    l.gap(0, 1.3);
    l.end();
    const f = p.flow(rx, rw, 76, p.H - 96);
    f.gap(0, 1);
    if (personalMessage(f, "center")) f.gap(22);
    if (peopleBlock(f, { shape: "circle", two: { w: 150, h: 150 }, one: "center", oneSize: { w: 180, h: 180 }, align: "center", ring: "metal", ringW: 3, gap: 30 })) { f.gap(26, 0.3); rule(f, 200); f.gap(28, 0.3); }
    if (details(f, "columns", "center")) f.gap(26, 0.3);
    if (amountBlock(f, "center")) f.gap(20);
    if (notesBlock(f, "center")) f.gap(22, 0.2);
    if (extraBlock(f, { shape: "round", radius: 20, ratio: 16 / 9, maxH: 240, ring: "line" })) f.gap(22);
    if (hostBlock(f, "center")) f.gap(16);
    qrBlock(f, "center", 96);
    f.gap(0, 1);
    f.end();
    brand(p, rx, p.H - 58, rw, "center");
  },
};

// ─────────────────────────────── 02 · Infinity Night ───────────────────────────────
const infinityNight: Design = {
  inset: 56,
  bg(p) {
    dgrad(p, p.pal.bg, p.pal.bg2);
    const k = bgk(p);
    if (k === "glow") {
      glow(p, p.W * 0.86, p.H * 0.06, p.W * 0.95, p.pal.accent, 0.26);
      const c = p.c;
      c.save(); c.translate(p.W * 0.86, 0); c.rotate(0.62);
      const g = c.createLinearGradient(-90, 0, 90, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,230,220,0.07)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(-90, 0, 180, p.H * 1.6); c.restore();
      const v = c.createRadialGradient(p.W / 2, p.H / 2, Math.min(p.W, p.H) * 0.35, p.W / 2, p.H / 2, Math.max(p.W, p.H) * 0.8);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.42)");
      c.fillStyle = v; c.fillRect(0, 0, p.W, p.H);
    } else if (k === "aurora") {
      glow(p, p.W * 0.1, p.H * 0.15, p.W * 0.8, "#7B5CFF", 0.3);
      glow(p, p.W * 0.95, p.H * 0.85, p.W * 0.75, p.pal.accent, 0.18);
    }
  },
  under(p) {
    const c = p.c;
    if (orn(p) === "orbit") {
      c.save(); c.globalAlpha = 0.4; c.strokeStyle = p.pal.gold2; c.lineWidth = 1.3;
      lemniscate(p, p.W - 170, 150, 190, -0.35); c.stroke();
      c.globalAlpha = 0.18; lemniscate(p, p.W - 160, 160, 250, -0.35); c.stroke();
      c.restore();
    } else if (orn(p) === "lines") {
      const g = c.createLinearGradient(0, 100, 0, p.H - 100);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.2, p.pal.accent); g.addColorStop(0.8, p.pal.accent); g.addColorStop(1, "rgba(0,0,0,0)");
      c.save(); c.globalAlpha = 0.55; c.fillStyle = g; c.fillRect(48, 100, 2, p.H - 200); c.restore();
    }
  },
  over() { /* clean edges: this design has no frame */ },
  portrait(p) {
    const x = 88, w = p.W - 176;
    const f = p.flow(x, w, 88, p.H - 90);
    f.gap(0, 0.7);
    if (eyebrow(f, "left")) f.gap(26, 0.2);
    if (p.img(p.inv.venue.photo)) {
      const ph = 330 * p.fit.p;
      p.photo("venuePhoto", p.inv.venue.photo, x, f.y, w, ph, "round", 30, { shadow: "rgba(242,184,168,0.35)", ring: p.pal.line, ringW: 1.2 });
      f.add(ph); f.gap(40, 0.3);
    }
    if (greeting(f, "left")) f.gap(16);
    if (title(f, "left")) f.gap(18);
    if (purpose(f, "left")) f.gap(14);
    if (personalMessage(f, "left")) f.gap(10);
    f.gap(22, 0.3);
    if (peopleBlock(f, { shape: "round", radius: 26, two: { w: 156, h: 184 }, one: "side", oneSize: { w: 190, h: 224 }, align: "left", card: true, ring: "line", ringW: 1.2, gap: 22 })) f.gap(26, 0.3);
    if (details(f, "grid", "left")) f.gap(24, 0.3);
    if (amountBlock(f, "left")) f.gap(22);
    if (notesBlock(f, "left")) f.gap(22, 0.2);
    if (extraBlock(f, { shape: "round", radius: 26, ratio: 16 / 9, maxH: 280, ring: "line", align: "left" })) f.gap(24, 0.2);
    if (hostBlock(f, "left", { logo: "side" })) f.gap(20);
    qrBlock(f, "left", 100);
    f.gap(0, 1);
    f.end();
    brand(p, x, p.H - 60, w, "left");
  },
  landscape(p) {
    const right = !!p.img(p.inv.venue.photo) || people(p).length > 0 || !!p.img(p.inv.extra.photo);
    const lx = 96, lw = right ? 640 : p.W - 192, rx = 790, rw = p.W - rx - 80;
    const f = p.flow(lx, lw, 80, p.H - 90);
    f.gap(0, 1);
    if (eyebrow(f, "left")) f.gap(22);
    if (greeting(f, "left")) f.gap(14);
    if (title(f, "left")) f.gap(16);
    if (purpose(f, "left")) f.gap(12);
    if (personalMessage(f, "left")) f.gap(8);
    f.gap(24, 0.3);
    if (!right && peopleBlock(f, { shape: "round", radius: 24, two: { w: 140, h: 166 }, one: "side", oneSize: { w: 170, h: 200 }, align: "left", card: true, ring: "line", ringW: 1.2 })) f.gap(22);
    if (details(f, "grid", "left")) f.gap(22, 0.3);
    if (amountBlock(f, "left")) f.gap(18);
    if (notesBlock(f, "left")) f.gap(18, 0.2);
    if (hostBlock(f, "left", { logo: "side" })) f.gap(16);
    if (!right || !p.img(p.inv.venue.photo)) qrBlock(f, "left", 92);
    f.gap(0, 1);
    f.end();
    brand(p, lx, p.H - 56, lw, "left");
    if (!right) return;
    const r = p.flow(rx, rw, 80, p.H - 80);
    r.gap(0, 1);
    if (p.img(p.inv.venue.photo)) {
      const ph = 360 * p.fit.p;
      p.photo("venuePhoto", p.inv.venue.photo, rx, r.y, rw, ph, "round", 28, { shadow: "rgba(242,184,168,0.35)", ring: p.pal.line, ringW: 1.2 });
      r.add(ph); r.gap(26, 0.3);
    }
    if (peopleBlock(r, { shape: "round", radius: 22, two: { w: 150, h: 176 }, one: "side", oneSize: { w: 160, h: 190 }, align: "left", card: true, ring: "line", ringW: 1.2, gap: 18 })) r.gap(24, 0.3);
    if (extraBlock(r, { shape: "round", radius: 24, ratio: 16 / 9, maxH: 240, ring: "line", align: "left" })) r.gap(22);
    if (p.img(p.inv.venue.photo)) qrBlock(r, "left", 92);
    r.gap(0, 1);
    r.end();
  },
};

// ─────────────────────────────── 03 · Royal Black Edition ───────────────────────────────
const royalBlack: Design = {
  inset: 76,
  bg(p) {
    const k = bgk(p), c = p.c;
    vgrad(p, p.pal.bg, p.pal.bg2);
    if (k === "vignette") {
      const v = c.createRadialGradient(p.W / 2, p.H * 0.42, 0, p.W / 2, p.H * 0.42, Math.max(p.W, p.H) * 0.75);
      v.addColorStop(0, "rgba(255,255,255,0.07)"); v.addColorStop(0.6, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.5)");
      c.fillStyle = v; c.fillRect(0, 0, p.W, p.H);
    } else if (k === "pinstripe") {
      c.save(); c.strokeStyle = "rgba(255,255,255,0.035)"; c.lineWidth = 1;
      for (let x = 9; x < p.W; x += 18) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, p.H); c.stroke(); }
      c.restore();
    }
  },
  under() { /* the frame is drawn over the content */ },
  over(p) {
    const o = orn(p), c = p.c;
    if (o === "double") {
      frame(p, 30, 2.2, p.metal(0, p.W)); frame(p, 42, 0.9, p.pal.line);
      for (const [x, y] of [[42, 42], [p.W - 42, 42], [42, p.H - 42], [p.W - 42, p.H - 42]]) diamond(p, x, y, 8, p.metal(x - 8, 16));
    } else if (o === "deco") {
      frame(p, 34, 1.4, p.metal(0, p.W));
      for (const [cy, dir] of [[34, 1], [p.H - 34, -1]] as const) {
        c.save(); c.strokeStyle = p.metal(p.W / 2 - 120, 240); c.lineWidth = 1.2;
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI * (i / 10);
          c.beginPath(); c.moveTo(p.W / 2, cy); c.lineTo(p.W / 2 + Math.cos(a) * 110, cy + dir * Math.sin(a) * 52); c.stroke();
        }
        c.beginPath(); c.ellipse(p.W / 2, cy, 120, 58, 0, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : Math.PI * 2); c.stroke();
        c.restore();
        diamond(p, p.W / 2, cy, 7, p.metal(p.W / 2 - 7, 14));
      }
    } else frame(p, 34, 1.2, p.metal(0, p.W));
  },
  portrait(p) {
    const x = 116, w = p.W - 232;
    const f = p.flow(x, w, p.inv.style.ornament === "deco" ? 120 : 96, p.H - (p.inv.style.ornament === "deco" ? 130 : 104));
    f.gap(0, 1);
    rule(f, 120); f.gap(28);
    if (eyebrow(f, "center")) f.gap(18);
    if (greeting(f, "center", 4)) f.gap(18);
    if (title(f, "center", true)) f.gap(16);
    if (purpose(f, "center")) f.gap(12);
    if (personalMessage(f, "center")) f.gap(8);
    f.gap(20, 0.3);
    if (p.img(p.inv.venue.photo)) {
      const pw = Math.min(w, 760 * p.fit.p), ph = 270 * p.fit.p, px = x + (w - pw) / 2;
      photoOutline(p, px, f.y, pw, ph, 10, 0, p.pal.line, 1);
      p.photo("venuePhoto", p.inv.venue.photo, px, f.y, pw, ph, "rect", 0, { ring: p.metal(px, pw), ringW: 2 });
      f.add(ph); f.gap(36, 0.3);
    } else { rule(f, 260); f.gap(30, 0.3); }
    if (details(f, "stack", "center")) f.gap(30, 0.3);
    if (peopleBlock(f, { shape: "circle", two: { w: 160, h: 160 }, one: "center", oneSize: { w: 190, h: 190 }, align: "center", ring: "metal", ringW: 3 })) f.gap(28, 0.3);
    if (amountBlock(f, "center")) f.gap(22);
    if (notesBlock(f, "center")) f.gap(22, 0.2);
    if (extraBlock(f, { shape: "rect", ratio: 16 / 9, maxH: 260, ring: "metal" })) f.gap(22, 0.2);
    if (hostBlock(f, "center")) f.gap(18);
    qrBlock(f, "center", 100);
    f.gap(0, 1);
    f.end();
    brand(p, 0, p.H - (p.inv.style.ornament === "deco" ? 104 : 74), p.W, "center");
  },
  landscape(p) {
    const split = !!p.img(p.inv.venue.photo) || people(p).length > 0 || !!p.img(p.inv.extra.photo);
    const top = 96, bottom = p.H - 100;
    if (!split) {
      const f = p.flow(220, p.W - 440, top, bottom);
      f.gap(0, 1); rule(f, 120); f.gap(24);
      if (eyebrow(f, "center")) f.gap(16);
      if (greeting(f, "center", 4)) f.gap(16);
      if (title(f, "center", true)) f.gap(14);
      if (purpose(f, "center")) f.gap(12);
      if (personalMessage(f, "center")) f.gap(8);
      f.gap(18, 0.3); rule(f, 240); f.gap(26, 0.3);
      if (details(f, "columns", "center")) f.gap(24, 0.3);
      if (amountBlock(f, "center")) f.gap(18);
      if (notesBlock(f, "center")) f.gap(18);
      if (hostBlock(f, "center")) f.gap(14);
      qrBlock(f, "center", 92);
      f.gap(0, 1); f.end();
      brand(p, 0, p.H - 74, p.W, "center");
      return;
    }
    const lx = 110, lw = 520, rx = 720, rw = p.W - rx - 110;
    const f = p.flow(lx, lw, top, bottom);
    f.gap(0, 1); rule(f, 110); f.gap(22);
    if (eyebrow(f, "center")) f.gap(16);
    if (greeting(f, "center", 4)) f.gap(14);
    if (title(f, "center", true)) f.gap(14);
    if (purpose(f, "center")) f.gap(10);
    if (personalMessage(f, "center")) f.gap(8);
    f.gap(18, 0.3); rule(f, 220); f.gap(24, 0.3);
    if (details(f, "stack", "center")) f.gap(20, 0.3);
    if (amountBlock(f, "center")) f.gap(14);
    f.gap(0, 1); f.end();
    if (p.painting) { const g = p.c.createLinearGradient(0, top, 0, bottom); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, p.pal.accent); g.addColorStop(1, "rgba(0,0,0,0)"); p.c.fillStyle = g; p.c.fillRect(675, top, 1.4, bottom - top); diamond(p, 675.7, (top + bottom) / 2, 6, p.metal(669, 14)); }
    const r = p.flow(rx, rw, top, bottom);
    r.gap(0, 1);
    if (p.img(p.inv.venue.photo)) {
      const ph = 250 * p.fit.p;
      photoOutline(p, rx, r.y, rw, ph, 9, 0, p.pal.line, 1);
      p.photo("venuePhoto", p.inv.venue.photo, rx, r.y, rw, ph, "rect", 0, { ring: p.metal(rx, rw), ringW: 2 });
      r.add(ph); r.gap(30, 0.3);
    }
    if (peopleBlock(r, { shape: "circle", two: { w: 140, h: 140 }, one: "center", oneSize: { w: 160, h: 160 }, align: "center", ring: "metal", ringW: 3, gap: 30 })) r.gap(24, 0.3);
    if (notesBlock(r, "center")) r.gap(18);
    if (extraBlock(r, { shape: "rect", ratio: 16 / 9, maxH: 200, ring: "metal" })) r.gap(18);
    if (hostBlock(r, "center")) r.gap(14);
    qrBlock(r, "center", 88);
    r.gap(0, 1); r.end();
    brand(p, 0, p.H - 74, p.W, "center");
  },
};

// ─────────────────────────────── 04 · Himalayan Luxe ───────────────────────────────
function paperGrain(p: Painter, linen: boolean) {
  const c = p.c, rnd = mulberry(20261222);
  c.save();
  if (linen) {
    c.lineWidth = 1;
    for (let y = 0; y < p.H; y += 5) { c.strokeStyle = `rgba(90,70,40,${0.018 + rnd() * 0.02})`; c.beginPath(); c.moveTo(0, y + rnd()); c.lineTo(p.W, y + rnd()); c.stroke(); }
    for (let x = 0; x < p.W; x += 5) { c.strokeStyle = `rgba(255,255,255,${0.03 + rnd() * 0.03})`; c.beginPath(); c.moveTo(x + rnd(), 0); c.lineTo(x + rnd(), p.H); c.stroke(); }
  } else {
    for (let i = 0; i < 7000; i++) {
      const dark = rnd() < 0.55;
      c.fillStyle = dark ? `rgba(80,60,30,${0.02 + rnd() * 0.035})` : `rgba(255,255,255,${0.05 + rnd() * 0.06})`;
      c.fillRect(rnd() * p.W, rnd() * p.H, 1 + rnd() * 1.6, 1 + rnd() * 1.6);
    }
    c.lineWidth = 0.8;
    for (let i = 0; i < 140; i++) {
      const x = rnd() * p.W, y = rnd() * p.H, a = rnd() * Math.PI, l = 8 + rnd() * 30;
      c.strokeStyle = `rgba(120,95,55,${0.04 + rnd() * 0.04})`;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
  }
  c.restore();
}
function mountains(p: Painter, baseY: number, height: number) {
  const c = p.c, rnd = mulberry(1402);
  const layers = [{ a: 0.5, amp: 1, off: 0 }, { a: 0.7, amp: 0.7, off: height * 0.35 }, { a: 0.9, amp: 0.45, off: height * 0.62 }];
  c.save();
  layers.forEach((L, li) => {
    c.beginPath(); c.moveTo(0, p.H);
    let x = 0, y = baseY + L.off + height * 0.2;
    c.lineTo(0, y);
    while (x < p.W) {
      const nx = x + 70 + rnd() * 140, peak = baseY + L.off + (1 - L.amp * (0.35 + rnd() * 0.65)) * height * 0.8;
      c.lineTo((x + nx) / 2, peak); c.lineTo(nx, baseY + L.off + height * (0.25 + rnd() * 0.2)); x = nx;
    }
    c.lineTo(p.W, p.H); c.closePath();
    c.globalAlpha = L.a; c.fillStyle = li === 0 ? p.pal.bg2 : li === 1 ? mix(p.pal.bg2, p.pal.gold2, 0.35) : mix(p.pal.bg2, p.pal.gold, 0.28); c.fill();
    if (li === 0) { c.globalAlpha = 0.5; c.strokeStyle = p.pal.gold; c.lineWidth = 1.2; c.stroke(); }
  });
  c.restore();
}
function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

const himalayanLuxe: Design = {
  inset: 52,
  bg(p) {
    const k = bgk(p);
    vgrad(p, p.pal.bg, mix(p.pal.bg, p.pal.bg2, 0.45));
    if (k === "paper") paperGrain(p, false);
    else if (k === "linen") paperGrain(p, true);
  },
  under(p) {
    const o = orn(p);
    if (o === "mountains") mountains(p, p.H - 170, 170);
    else if (o === "sun" && !p.img(p.inv.venue.photo)) {
      const c = p.c, cx = p.W - 190, cy = 170;
      c.save(); c.strokeStyle = p.pal.gold; c.globalAlpha = 0.7; c.lineWidth = 1.4;
      c.beginPath(); c.arc(cx, cy, 64, Math.PI, 0); c.stroke();
      c.beginPath(); c.moveTo(cx - 130, cy); c.lineTo(cx + 130, cy); c.stroke();
      for (let i = 1; i < 8; i++) { const a = Math.PI + (Math.PI * i) / 8; c.beginPath(); c.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); c.lineTo(cx + Math.cos(a) * 100, cy + Math.sin(a) * 100); c.stroke(); }
      c.restore();
    }
  },
  over() { /* calm edges */ },
  portrait(p) {
    const x = 112, w = p.W - 224;
    const venue = p.img(p.inv.venue.photo);
    let top = 104;
    if (venue) {
      const ph = 560 * p.fit.p;
      p.photo("venuePhoto", p.inv.venue.photo, 0, 0, p.W, ph, "rect", 0, { fade: "bottom", fadeTo: p.pal.bg });
      top = ph - 40;
    }
    const f = p.flow(x, w, top, p.H - (orn(p) === "mountains" ? 100 : 90));
    f.gap(0, venue ? 0.3 : 1);
    if (greeting(f, "left")) f.gap(22, 0.2);
    if (eyebrow(f, "left")) f.gap(16);
    if (title(f, "left")) f.gap(20);
    if (p.painting) p.line(x, f.y, x + 90, f.y, p.metal(x, 90), 2);
    f.gap(22);
    if (purpose(f, "left")) f.gap(12);
    if (personalMessage(f, "left")) f.gap(8);
    f.gap(26, 0.3);
    if (details(f, "list", "left", { labelW: 200 })) f.gap(30, 0.3);
    if (peopleBlock(f, { shape: "round", radius: 6, two: { w: 150, h: 190 }, one: "side", oneSize: { w: 170, h: 214 }, align: "left", ring: "line", ringW: 1 })) f.gap(28, 0.3);
    if (amountBlock(f, "left")) f.gap(22);
    if (notesBlock(f, "left")) f.gap(22, 0.2);
    if (extraBlock(f, { shape: "round", radius: 8, ratio: 3 / 2, maxH: 270, align: "left" })) f.gap(22, 0.2);
    if (hostBlock(f, "left", { logo: "side" })) f.gap(18);
    qrBlock(f, "left", 96);
    f.gap(0, 1);
    f.end();
    brand(p, x, p.H - 60, w, "left");
  },
  landscape(p) {
    const venue = p.img(p.inv.venue.photo);
    const bottom = p.H - (orn(p) === "mountains" ? 96 : 84);
    if (venue) {
      const pw = 640;
      p.photo("venuePhoto", p.inv.venue.photo, 0, 0, pw, p.H, "rect", 0, { fade: "right", fadeTo: p.pal.bg });
      const x = 690, w = p.W - x - 90;
      const f = p.flow(x, w, 80, bottom);
      f.gap(0, 1);
      if (greeting(f, "left")) f.gap(18);
      if (eyebrow(f, "left")) f.gap(14);
      if (title(f, "left")) f.gap(16);
      if (p.painting) p.line(x, f.y, x + 80, f.y, p.metal(x, 80), 2);
      f.gap(18);
      if (purpose(f, "left")) f.gap(10);
      if (personalMessage(f, "left")) f.gap(6);
      f.gap(20, 0.3);
      if (details(f, "list", "left", { labelW: 170 })) f.gap(22, 0.3);
      if (peopleBlock(f, { shape: "round", radius: 6, two: { w: 120, h: 152 }, one: "side", oneSize: { w: 130, h: 165 }, align: "left", ring: "line", ringW: 1, gap: 26 })) f.gap(22, 0.3);
      if (amountBlock(f, "left")) f.gap(16);
      if (notesBlock(f, "left")) f.gap(16);
      if (extraBlock(f, { shape: "round", radius: 8, ratio: 16 / 9, maxH: 170, align: "left" })) f.gap(16);
      if (hostBlock(f, "left", { logo: "side" })) f.gap(14);
      qrBlock(f, "left", 86);
      f.gap(0, 1);
      f.end();
      brand(p, x, p.H - 56, w, "left");
      return;
    }
    const lx = 130, lw = 600, rx = 800, rw = p.W - rx - 110;
    const split = people(p).length > 0 || !!p.img(p.inv.extra.photo) || mapOn(p);
    const f = p.flow(lx, split ? lw : p.W - 260, 96, bottom);
    f.gap(0, 1);
    if (greeting(f, "left")) f.gap(20);
    if (eyebrow(f, "left")) f.gap(14);
    if (title(f, "left")) f.gap(18);
    if (p.painting) p.line(lx, f.y, lx + 90, f.y, p.metal(lx, 90), 2);
    f.gap(20);
    if (purpose(f, "left")) f.gap(10);
    if (personalMessage(f, "left")) f.gap(6);
    f.gap(22, 0.3);
    if (details(f, "list", "left", { labelW: 180 })) f.gap(22, 0.3);
    if (amountBlock(f, "left")) f.gap(16);
    if (!split && notesBlock(f, "left")) f.gap(16);
    if (!split) hostBlock(f, "left", { logo: "side" });
    f.gap(0, 1);
    f.end();
    brand(p, lx, p.H - 56, lw, "left");
    if (!split) return;
    const r = p.flow(rx, rw, 110, bottom);
    r.gap(0, 1);
    if (peopleBlock(r, { shape: "round", radius: 6, two: { w: 140, h: 176 }, one: "center", oneSize: { w: 170, h: 214 }, align: "left", ring: "line", ringW: 1, gap: 26 })) r.gap(24, 0.3);
    if (extraBlock(r, { shape: "round", radius: 8, ratio: 3 / 2, maxH: 220, align: "left" })) r.gap(20);
    if (notesBlock(r, "left")) r.gap(18);
    if (hostBlock(r, "left", { logo: "side" })) r.gap(14);
    qrBlock(r, "left", 86);
    r.gap(0, 1);
    r.end();
  },
};

// ─────────────────────────────── 05 · Leadership Signature ───────────────────────────────
const leadership: Design = {
  inset: 54,
  bg(p) {
    const k = bgk(p), c = p.c;
    vgrad(p, p.pal.bg, p.pal.bg2);
    if (k === "band") {
      const h = p.W > p.H ? p.H : Math.min(p.H * 0.6, (p.marks.header ?? p.H * 0.3) + 2);
      const w = p.W > p.H ? p.W * 0.56 : p.W;
      c.save(); c.fillStyle = "rgba(0,0,0,0.24)"; c.fillRect(0, 0, w, h);
      c.fillStyle = p.metal(0, w); c.globalAlpha = 0.85;
      if (p.W > p.H) c.fillRect(w - 2, 0, 2, h); else c.fillRect(0, h - 2, w, 2);
      c.restore();
    } else if (k === "diagonal") {
      c.save(); c.strokeStyle = p.pal.gold2; c.globalAlpha = 0.07; c.lineWidth = 1;
      for (let x = -p.H; x < p.W; x += 44) { c.beginPath(); c.moveTo(x, p.H); c.lineTo(x + p.H, 0); c.stroke(); }
      c.restore();
    }
  },
  under() { /* ornaments go on top */ },
  over(p) {
    if (orn(p) !== "corners") return;
    const c = p.c, i = 34, L = 96;
    c.save(); c.strokeStyle = p.metal(0, p.W); c.lineWidth = 3;
    for (const [x, y, dx, dy] of [[i, i, 1, 1], [p.W - i, i, -1, 1], [i, p.H - i, 1, -1], [p.W - i, p.H - i, -1, -1]]) {
      c.beginPath(); c.moveTo(x + dx * L, y); c.lineTo(x, y); c.lineTo(x, y + dy * L); c.stroke();
    }
    c.restore();
  },
  portrait(p) {
    const x = 84, w = p.W - 168;
    const f = p.flow(x, w, 84, p.H - 88);
    f.gap(0, 0.6);
    if (greeting(f, "left")) f.gap(20);
    if (eyebrow(f, "left")) f.gap(14);
    if (title(f, "left")) f.gap(20);
    if (orn(p) === "goldbar") { if (p.painting) { p.c.fillStyle = p.metal(x, 130); p.c.fillRect(x, f.y, 130, 7); } f.add(7); f.gap(22); }
    if (purpose(f, "left")) f.gap(12);
    if (personalMessage(f, "left")) f.gap(8);
    f.gap(14, 0.15);
    p.mark("header", f.y);
    f.gap(30, 0.3);
    if (peopleBlock(f, { shape: "round", radius: 6, two: { w: 150, h: 186 }, twoMode: "side", one: "side", oneSize: { w: 220, h: 262 }, align: "left", card: true, ring: "metal", ringW: 2, gap: 24 })) f.gap(28, 0.3);
    if (p.img(p.inv.venue.photo)) {
      const ph = 250 * p.fit.p;
      p.photo("venuePhoto", p.inv.venue.photo, 0, f.y, p.W, ph, "rect", 0, {});
      if (p.painting) { p.c.fillStyle = p.metal(0, p.W); p.c.fillRect(0, f.y, p.W, 2); p.c.fillRect(0, f.y + ph - 2, p.W, 2); }
      f.add(ph); f.gap(30, 0.3);
    }
    if (details(f, "bar", "left")) f.gap(26, 0.3);
    if (amountBlock(f, "left")) f.gap(20);
    if (notesBlock(f, "left")) f.gap(22, 0.2);
    if (extraBlock(f, { shape: "round", radius: 8, ratio: 16 / 9, maxH: 260, ring: "metal", align: "left" })) f.gap(22, 0.2);
    if (hostBlock(f, "left", { logo: "side" })) f.gap(18);
    qrBlock(f, "left", 100);
    f.gap(0, 1);
    f.end();
    brand(p, x, p.H - 58, w, "left");
  },
  landscape(p) {
    const right = !!p.img(p.inv.venue.photo) || people(p).length > 0 || !!p.img(p.inv.extra.photo);
    const lx = 86, lw = right ? 640 : p.W - 172;
    const f = p.flow(lx, lw, 80, p.H - 86);
    f.gap(0, 1);
    if (greeting(f, "left")) f.gap(16);
    if (eyebrow(f, "left")) f.gap(12);
    if (title(f, "left")) f.gap(16);
    if (orn(p) === "goldbar") { if (p.painting) { p.c.fillStyle = p.metal(lx, 120); p.c.fillRect(lx, f.y, 120, 6); } f.add(6); f.gap(18); }
    if (purpose(f, "left")) f.gap(10);
    if (personalMessage(f, "left")) f.gap(6);
    f.gap(22, 0.3);
    if (details(f, "bar", "left")) f.gap(22, 0.3);
    if (amountBlock(f, "left")) f.gap(16);
    if (notesBlock(f, "left")) f.gap(16, 0.2);
    if (hostBlock(f, "left", { logo: "side" })) f.gap(14);
    qrBlock(f, "left", 88);
    f.gap(0, 1);
    f.end();
    brand(p, lx, p.H - 56, lw, "left");
    if (!right) return;
    const px = 790, pw = p.W - px;
    if (p.painting) { p.c.fillStyle = "rgba(0,0,0,0.26)"; p.c.fillRect(px, 0, pw, p.H); p.c.fillStyle = p.metal(0, p.H); p.c.fillRect(px, 0, 2, p.H); }
    let top = 70;
    if (p.img(p.inv.venue.photo)) {
      const ph = 300 * p.fit.p;
      p.photo("venuePhoto", p.inv.venue.photo, px + 2, 0, pw - 2, ph, "rect", 0, { fade: "bottom", fadeTo: "rgba(0,0,0,0.5)" });
      top = ph + 34;
    }
    const r = p.flow(px + 50, pw - 100, top, p.H - 70);
    r.gap(0, 1);
    if (peopleBlock(r, { shape: "round", radius: 6, two: { w: 150, h: 180 }, one: "center", oneSize: { w: 180, h: 214 }, align: "left", ring: "metal", ringW: 2, gap: 24 })) r.gap(22, 0.3);
    extraBlock(r, { shape: "round", radius: 8, ratio: 16 / 9, maxH: 200, ring: "metal", align: "left" });
    r.gap(0, 1);
    r.end();
  },
};

export const DESIGNS: Record<string, Design> = {
  "biz-signature-rose": signatureRose,
  "biz-infinity-night": infinityNight,
  "biz-royal-black": royalBlack,
  "biz-himalayan-luxe": himalayanLuxe,
  "biz-leadership": leadership,
};
