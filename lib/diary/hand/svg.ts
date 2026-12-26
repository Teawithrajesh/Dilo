import type { Laid } from "./layout";
import { decode } from "./types";

// My Diary, Step 1: placed shapes → SVG text (screen now; the PDF in Step 3 draws the same list as vector paths).

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Smooth path; `stretch` [k, f] widens everything right of x = k by f (the hook of ि over a wider cluster). */
export function pathOf(d: string, stretch?: [number, number]): string {
  return decode(d)
    .map((p0) => {
      const p = stretch ? p0.map(([x, y]) => [x > stretch[0] ? stretch[0] + (x - stretch[0]) * stretch[1] : x, y] as [number, number]) : p0;
      const n = p.length;
      if (n < 3) return "";
      const mid = (i: number) => `${r1((p[i % n][0] + p[(i + 1) % n][0]) / 2)} ${r1((p[i % n][1] + p[(i + 1) % n][1]) / 2)}`;
      let s = `M${mid(0)}`;
      for (let i = 1; i <= n; i++) s += `Q${r1(p[i % n][0])} ${r1(p[i % n][1])} ${mid(i)}`;
      return s + "Z";
    })
    .join("");
}

export type SvgOpts = { ink?: string; id?: string; pad?: number; cls?: string };

export function toSvg(l: Laid, o: SvgOpts = {}): string {
  const ink = o.ink ?? "#1d2b6b", id = o.id ?? "h", pad = o.pad ?? 200;
  const defs: string[] = [], body: string[] = [];
  let clipN = 0;
  for (const op of l.ops) {
    if (op.t === "c") {
      const parts = op.items.map((it) => {
        const path = `<path d="${pathOf(it.d, it.stretch)}"/>`;
        if (it.clip === undefined) return `<g transform="translate(${r1(it.x)} ${r1(it.y)})">${path}</g>`;
        const cid = `${id}-c${clipN++}`;
        defs.push(`<clipPath id="${cid}"><rect x="-2000" y="-3000" width="${r1(it.clip + 2000)}" height="6000"/></clipPath>`);
        return `<g transform="translate(${r1(it.x)} ${r1(it.y)})" clip-path="url(#${cid})">${path}</g>`;
      });
      body.push(`<g transform="translate(${r1(op.x)} ${r1(op.y)}) skewX(${r1(op.sk)}) scale(${op.s.toFixed(4)})" data-c="${esc(op.text)}">${parts.join("")}</g>`);
    } else if (op.t === "l") {
      const mx = (op.x1 + op.x2) / 2, my = (op.y1 + op.y2) / 2 + op.bend;
      body.push(`<path d="M${r1(op.x1)} ${r1(op.y1)}Q${r1(mx)} ${r1(my)} ${r1(op.x2)} ${r1(op.y2)}" fill="none" stroke="${ink}" stroke-width="${r1(op.w)}" stroke-linecap="round"/>`);
    } else {
      body.push(`<text x="${r1(op.x)}" y="${r1(op.y)}" font-family="Kalam, cursive" font-size="${r1(op.size)}" fill="${ink}" lang="${op.script === "deva" ? "hi" : "en"}" data-fallback="1">${esc(op.text)}</text>`);
    }
  }
  const W = l.width + pad * 2, H = l.height;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} 0 ${r1(W)} ${r1(H)}" ${o.cls ? `class="${esc(o.cls)}" ` : ""}role="img" fill="${ink}" fill-rule="evenodd">${defs.length ? `<defs>${defs.join("")}</defs>` : ""}${body.join("")}</svg>`;
}
