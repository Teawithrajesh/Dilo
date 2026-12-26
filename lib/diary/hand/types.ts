import type { Script, Zone } from "./sheet";

// My Diary, Step 1: how a person's letters are stored (DIARY_PLAN.md 5.3).
// Units: 1/1000 of the letter height (Hindi: top line to writing line; English: capital height). y = 0 is the writing
// line, up is negative (as in SVG). x = 0 is the left edge of the ink.

export type Glyph = {
  k: string;            // label ("क", "a", "ु", "reph")
  n: number;            // variant 0, 1, 2
  d: string;            // outline, compact (see encode/decode below)
  adv: number;          // ink width
  box: [number, number, number, number]; // x0 y0 x1 y1
  head?: [number, number, number];       // Hindi top line: y, x0, x1
  stem?: number;        // x of the main vertical bar
  br?: number;          // Hindi: right edge of the body, without the top line (a matra like ा starts here)
  z?: Zone;             // marks: where they sit
  ax?: number;          // marks: x offset from the point they hang on (see layout.ts)
  cw?: number;          // ि: width of the letter it was written on (its hook is stretched to fit other letters)
  src?: "photo" | "finger" | "dilo";
};

export type HandSet = { v: 1; scripts: Script[]; pen: number; slant: number; made: string; glyphs: Glyph[] };

// Compact outline: contours split by ";", each "x y dx dy dx dy …" (first point, then steps), whole numbers.
// About 3 times smaller than SVG path text. The drawing turns the points into smooth curves (midpoint quadratics).
export function encode(contours: [number, number][][]): string {
  return contours
    .filter((c) => c.length >= 3)
    .map((c) => {
      const out: number[] = [];
      let px = 0, py = 0;
      c.forEach(([x, y], i) => {
        const rx = Math.round(x), ry = Math.round(y);
        if (i === 0) out.push(rx, ry); else { if (rx === px && ry === py) return; out.push(rx - px, ry - py); }
        px = rx; py = ry;
      });
      return out.join(" ");
    })
    .join(";");
}

export function decode(d: string): [number, number][][] {
  if (!d) return [];
  return d.split(";").map((c) => {
    const n = c.trim().split(/\s+/).map(Number);
    const pts: [number, number][] = [];
    let x = 0, y = 0;
    for (let i = 0; i + 1 < n.length; i += 2) { x += n[i]; y += n[i + 1]; pts.push([x, y]); }
    return pts;
  });
}

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Smooth SVG path from the compact outline: a quadratic curve through each pair of midpoints. */
export function toPath(d: string): string {
  return decode(d)
    .map((p) => {
      const n = p.length;
      if (n < 3) return "";
      const mid = (i: number) => [r1((p[i % n][0] + p[(i + 1) % n][0]) / 2), r1((p[i % n][1] + p[(i + 1) % n][1]) / 2)];
      let s = `M${mid(0).join(" ")}`;
      for (let i = 1; i <= n; i++) s += `Q${p[i % n][0]} ${p[i % n][1]} ${mid(i).join(" ")}`;
      return s + "Z";
    })
    .join("");
}

export const glyphBytes = (g: Glyph) => JSON.stringify(g).length;
export const setBytes = (h: HandSet) => new TextEncoder().encode(JSON.stringify(h)).length;
