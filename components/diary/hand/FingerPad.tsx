"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { kalamReady, kalamSizes } from "@/lib/diary/hand/font";
import { guideAnchor, letterGlyph, toGlyph } from "@/lib/diary/hand/letter";
import type { Item } from "@/lib/diary/hand/sheet";
import type { Glyph } from "@/lib/diary/hand/types";

// Way B: one letter at a time with a finger or stylus (DIARY_PLAN.md 5.2). Marks are drawn on a faded guide letter,
// so DILO knows exactly where they sit. The strokes go through the same tracing as the photo.

const L = { w: 340, h: 290, base: 200, em: 110 };
type Pt = [number, number];

export function FingerPad({ item, pen = 85, progress, onSave, onSkip, onClose }: {
  item: Item; pen?: number; progress?: string; onSave: (g: Glyph) => void; onSkip?: () => void; onClose: () => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Pt[][]>([]);
  const [error, setError] = useState("");
  const drawing = useRef<Pt[] | null>(null);
  const [font, setFont] = useState(1550);
  const penPx = Math.max(5, (pen / 1000) * L.em);
  const deva = item.script === "deva";
  const guideX = 110;

  useEffect(() => { let on = true; kalamReady().then(() => on && setFont(kalamSizes().deva)); return () => { on = false; }; }, []);
  useEffect(() => { setStrokes([]); setError(""); }, [item.key]);

  const paintGuide = useCallback((c: CanvasRenderingContext2D, k: number, faded: boolean) => {
    if (!item.carrier) return;
    c.fillStyle = faded ? "rgba(10,20,64,0.18)" : "#000";
    c.font = `${(L.em * font * k) / 1000}px Kalam, cursive`;
    c.fillText(item.carrier, guideX * k, L.base * k);
  }, [item.carrier, font]);

  const paint = useCallback(() => {
    const c = cv.current?.getContext("2d");
    if (!c) return;
    const r = 2;
    c.setTransform(r, 0, 0, r, 0, 0);
    c.clearRect(0, 0, L.w, L.h);
    c.strokeStyle = "rgba(10,20,64,0.16)"; c.lineWidth = 1.5;
    const line = (y: number, dash = false) => { c.setLineDash(dash ? [6, 6] : []); c.beginPath(); c.moveTo(12, y); c.lineTo(L.w - 12, y); c.stroke(); };
    line(L.base);
    line(L.base - L.em, deva);
    if (!deva) line(L.base - L.em * 0.66, true);
    c.setLineDash([]);
    paintGuide(c, 1, true);
    c.strokeStyle = "#1d2b6b"; c.lineWidth = penPx; c.lineCap = "round"; c.lineJoin = "round";
    for (const s of [...strokes, ...(drawing.current ? [drawing.current] : [])]) {
      c.beginPath();
      s.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      if (s.length === 1) c.lineTo(s[0][0] + 0.1, s[0][1]);
      c.stroke();
    }
  }, [strokes, penPx, deva, paintGuide]);
  useEffect(paint, [paint]);

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const b = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * L.w, ((e.clientY - b.top) / b.height) * L.h];
  };

  const save = () => {
    const k = 3, w = L.w * k, h = L.h * k;
    const off = document.createElement("canvas"); off.width = w; off.height = h;
    const c = off.getContext("2d", { willReadFrequently: true })!;
    c.scale(k, k); c.strokeStyle = "#000"; c.lineWidth = penPx; c.lineCap = "round"; c.lineJoin = "round";
    for (const s of strokes) { c.beginPath(); s.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (s.length === 1) c.lineTo(s[0][0] + 0.1, s[0][1]); c.stroke(); }
    const a = c.getImageData(0, 0, w, h).data, dark = new Float32Array(w * h), mask = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { dark[i] = a[i * 4 + 3] / 255; mask[i] = a[i * 4 + 3] >= 128 ? 1 : 0; }
    const place = { base: L.base * k, em: L.em * k, pen: penPx * k };
    let g: Glyph | null = null;
    if (item.zone && item.carrier) {
      const gc = document.createElement("canvas"); gc.width = w; gc.height = h;
      const gx = gc.getContext("2d", { willReadFrequently: true })!;
      paintGuide(gx, k, false);
      const ga = gx.getImageData(0, 0, w, h).data, gm = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) gm[i] = ga[i * 4 + 3] >= 128 ? 1 : 0;
      const an = guideAnchor(item.zone, item.carrier, gm, w, h, place);
      if (an) g = toGlyph(item.key, dark, w, h, place, { z: item.zone, src: "finger", ...(an.cw ? { cw: Math.round((an.cw * 1000) / place.em) } : {}) }, an.anchor);
    } else g = letterGlyph(item.key, deva, mask, dark, w, h, place, "finger");
    if (!g) { setError("कुछ बना नहीं · Nothing drawn yet"); return; }
    onSave(g);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/80 p-3 backdrop-blur sm:items-center" role="dialog" aria-modal="true" aria-label="Draw a letter">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#101b52] p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <p className="text-small text-white/75">{progress ?? "उँगली से लिखें · Draw with your finger"}</p>
          <button type="button" onClick={onClose} className="min-h-11 rounded-full px-3 text-small font-semibold text-white/80">Close ✕</button>
        </div>
        <p className="mt-1 text-center font-display text-title font-bold" lang={deva ? "hi" : "en"} data-testid="pad-label">
          {item.carrier ? <>Only the mark of <span className="text-gold">{item.show}</span></> : <span className="text-gold">{item.show}</span>}
        </p>
        <canvas
          ref={cv}
          width={L.w * 2}
          height={L.h * 2}
          data-testid="finger-pad"
          className="mt-3 aspect-[340/290] w-full touch-none rounded-2xl bg-[#fbfaf6]"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drawing.current = [at(e)]; paint(); }}
          onPointerMove={(e) => { if (drawing.current) { drawing.current.push(at(e)); paint(); } }}
          onPointerUp={() => { if (drawing.current) { const s = drawing.current; drawing.current = null; setStrokes((v) => [...v, s]); } }}
          onPointerCancel={() => { drawing.current = null; paint(); }}
        />
        {error && <p className="mt-2 text-small text-[#ffb3c7]" role="alert">{error}</p>}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button type="button" disabled={!strokes.length} onClick={() => setStrokes((v) => v.slice(0, -1))} className="min-h-11 rounded-full border border-white/15 text-small font-semibold disabled:opacity-40">Undo</button>
          {onSkip ? <button type="button" onClick={onSkip} className="min-h-11 rounded-full border border-white/15 text-small font-semibold">Skip</button>
            : <button type="button" disabled={!strokes.length} onClick={() => setStrokes([])} className="min-h-11 rounded-full border border-white/15 text-small font-semibold disabled:opacity-40">Clear</button>}
          <button type="button" disabled={!strokes.length} onClick={save} className="min-h-11 rounded-full bg-gradient-to-r from-[#ffd56a] via-gold to-orange text-small font-extrabold text-navy disabled:opacity-40">Save</button>
        </div>
      </div>
    </div>
  );
}
