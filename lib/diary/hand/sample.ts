import { homography } from "./image";
import { A4, sheetCells, sheetSvg } from "./printsheet";
import type { Item } from "./sheet";

// My Diary, Step 1: a made-up "photo" of a guided page, drawn by code with the Kalam font (no real person's writing:
// the repo is public). Used by the "try a sample page" button and by the tests, including bad photos on purpose.

export type SampleKind = "good" | "sheet" | "blur" | "dark" | "cut" | "missing";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export async function samplePage(rows: Item[][], kind: SampleKind = "good", seed = 7): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all([document.fonts.load("60px Kalam", "कखग"), document.fonts.load("60px Kalam", "Abc")]).catch(() => undefined);
  }
  const R = rng(seed);
  // The paper, flat: white with faint blue ruled lines and a red margin, like a school notebook.
  const PW = 1500, PH = 2100, paper = document.createElement("canvas");
  paper.width = PW; paper.height = PH;
  const p = paper.getContext("2d")!;
  p.fillStyle = "#fbfaf6"; p.fillRect(0, 0, PW, PH);
  p.fillStyle = "#1d2b6b"; p.textBaseline = "alphabetic";
  if (kind === "sheet") {
    // The printed A4 sheet (corner squares, light boxes), filled in.
    const k = PW / A4.w;
    const svg = new Blob([sheetSvg(rows, "DILO")], { type: "image/svg+xml" }), url = URL.createObjectURL(svg);
    try {
      const im = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("sheet")); i.src = url; });
      p.drawImage(im, 0, 0, PW, A4.h * k);
    } finally { URL.revokeObjectURL(url); }
    for (const cell of sheetCells(rows)) {
      p.save();
      p.translate((cell.x + cell.w * 0.14) * k, cell.base * k);
      p.rotate((R() - 0.5) * 0.06);
      p.font = `${Math.round((cell.base - cell.head) * k * 1.12)}px Kalam, sans-serif`;
      p.fillText(cell.it.show, 0, 0);
      p.restore();
    }
  } else {
  p.strokeStyle = "rgba(120,160,220,0.55)"; p.lineWidth = 2;
  for (let y = 90; y < PH; y += 58) { p.beginPath(); p.moveTo(0, y); p.lineTo(PW, y); p.stroke(); }
  p.strokeStyle = "rgba(220,90,90,0.5)"; p.beginPath(); p.moveTo(110, 0); p.lineTo(110, PH); p.stroke();
  const pitch = Math.min(260, (PH - 240) / rows.length), size = Math.min(78, pitch * 0.36);
  rows.forEach((row, r) => {
    const y = 200 + r * pitch + pitch * 0.45;
    row.forEach((it, i) => {
      if (kind === "missing" && r === 1 && i === 4) return;
      const x = 170 + i * ((PW - 260) / Math.max(9, row.length)) + (R() - 0.5) * 10;
      p.save();
      p.translate(x, y + (R() - 0.5) * 8);
      p.rotate((R() - 0.5) * 0.06);
      p.font = `${Math.round(size * (0.96 + R() * 0.08))}px Kalam, sans-serif`;
      p.fillText(it.show, 0, 0);
      p.restore();
    });
  });
  }
  // The photo: the page in perspective on a darker table, with a soft shadow across it.
  const W = 1800, Hh = 2400, cv = document.createElement("canvas");
  cv.width = W; cv.height = Hh;
  const c = cv.getContext("2d")!;
  const src = p.getImageData(0, 0, PW, PH).data;
  const out = c.createImageData(W, Hh), o = out.data;
  const quad: [number, number][] = [[160, 150], [1650, 200], [1690, 2270], [120, 2230]];
  const Hm = homography(quad, [[0, 0], [PW - 1, 0], [PW - 1, PH - 1], [0, PH - 1]]);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const z = Hm[6] * x + Hm[7] * y + Hm[8], u = (Hm[0] * x + Hm[1] * y + Hm[2]) / z, v = (Hm[3] * x + Hm[4] * y + Hm[5]) / z;
    const j = (y * W + x) * 4, shade = 0.74 + 0.26 * (x / W) * (1 - 0.4 * (y / Hh)), noise = (R() - 0.5) * 10;
    if (u >= 0 && v >= 0 && u < PW - 1 && v < PH - 1) {
      const i = ((v | 0) * PW + (u | 0)) * 4;
      o[j] = src[i] * shade + noise; o[j + 1] = src[i + 1] * shade + noise; o[j + 2] = src[i + 2] * shade + noise;
    } else {
      o[j] = 96 * shade + noise; o[j + 1] = 70 * shade + noise; o[j + 2] = 52 * shade + noise;
    }
    o[j + 3] = 255;
  }
  c.putImageData(out, 0, 0);
  let final = cv;
  if (kind === "blur") { const b = document.createElement("canvas"); b.width = W; b.height = Hh; const bc = b.getContext("2d")!; bc.filter = "blur(7px)"; bc.drawImage(cv, 0, 0); final = b; }
  if (kind === "dark") { c.fillStyle = "rgba(0,0,0,0.84)"; c.fillRect(0, 0, W, Hh); }
  if (kind === "cut") { const b = document.createElement("canvas"); b.width = W; b.height = 1500; b.getContext("2d")!.drawImage(cv, 0, 0); final = b; }
  return await new Promise<Blob>((ok, no) => final.toBlob((bl) => (bl ? ok(bl) : no(new Error("no image"))), "image/jpeg", 0.9));
}
