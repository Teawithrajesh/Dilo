import type { Item } from "./sheet";

// My Diary, Step 1: the optional printable A4 sheet (DIARY_PLAN.md 5.2). 4 black corner squares let the phone find
// and straighten the page exactly. Boxes, guide lines and labels are very light grey, so the reading step sees only
// the person's ink. Units: millimetres.

export const A4 = { w: 210, h: 297 };
export const MARK = { size: 10, inset: 8 };

export type Cell = { it: Item; x: number; y: number; w: number; h: number; base: number; head: number };

export function sheetCells(rows: Item[][]): Cell[] {
  const cells: Cell[] = [];
  const top = 34, bottom = 26, pitch = Math.min(34, (A4.h - top - bottom) / rows.length);
  rows.forEach((row, r) => {
    const n = Math.max(row.length, 9), gap = 1.6, w = Math.min(19, (A4.w - 2 * 14 - (n - 1) * gap) / n), h = pitch * 0.74;
    const x0 = (A4.w - (n * w + (n - 1) * gap)) / 2, y = top + r * pitch;
    row.forEach((it, i) => cells.push({ it, x: x0 + i * (w + gap), y, w, h, base: y + h * 0.72, head: y + h * 0.3 }));
  });
  return cells;
}

const LIGHT = "#dfe4ec", LABEL = "#d3d9e3";

export function sheetSvg(rows: Item[][], title: string): string {
  const cells = sheetCells(rows);
  const m = MARK, sq = [[m.inset, m.inset], [A4.w - m.inset - m.size, m.inset], [A4.w - m.inset - m.size, A4.h - m.inset - m.size], [m.inset, A4.h - m.inset - m.size]];
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${A4.w} ${A4.h}" width="${A4.w}mm" height="${A4.h}mm">`
    + `<rect width="${A4.w}" height="${A4.h}" fill="#fff"/>`
    + sq.map(([x, y]) => `<rect x="${x}" y="${y}" width="${m.size}" height="${m.size}" fill="#000"/>`).join("")
    + `<text x="${A4.w / 2}" y="24" text-anchor="middle" font-size="4" fill="${LABEL}" font-family="sans-serif">${esc(title)}</text>`
    + cells.map((c) => `<g><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="1.5" fill="none" stroke="${LIGHT}" stroke-width="0.3"/>`
      + `<line x1="${c.x + 1}" x2="${c.x + c.w - 1}" y1="${c.base}" y2="${c.base}" stroke="${LIGHT}" stroke-width="0.3"/>`
      + (c.it.script === "deva" ? `<line x1="${c.x + 1}" x2="${c.x + c.w - 1}" y1="${c.head}" y2="${c.head}" stroke="${LIGHT}" stroke-width="0.3" stroke-dasharray="1 1"/>` : "")
      + `<text x="${c.x + 1.2}" y="${c.y + 3.6}" font-size="3" fill="${LABEL}" font-family="sans-serif">${esc(c.it.show)}</text></g>`).join("")
    + `</svg>`;
}
