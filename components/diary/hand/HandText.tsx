"use client";

import { useEffect, useMemo, useState } from "react";
import { kalamMeasure, kalamReady, kalamSizes } from "@/lib/diary/hand/font";
import { layout, missingLabels, type Laid } from "@/lib/diary/hand/layout";
import { pathOf, toSvg } from "@/lib/diary/hand/svg";
import type { Glyph, HandSet } from "@/lib/diary/hand/types";

/** Text drawn in the person's handwriting. Words with a missing letter are written whole in Kalam, and said so. */
export function HandText({ text, set, seed, width = 11000, onAdd, testId = "hand-line" }: {
  text: string; set: HandSet | null; seed: string; width?: number; onAdd?: (keys: string[]) => void; testId?: string;
}) {
  const [font, setFont] = useState<{ deva: number; latn: number } | null>(null);
  useEffect(() => { let on = true; kalamReady().then(() => on && setFont(kalamSizes())); return () => { on = false; }; }, []);
  const laid: Laid | null = useMemo(() => (font ? layout(text, set, { seed, width, measure: kalamMeasure, font }) : null), [text, set, seed, width, font]);
  const id = useMemo(() => "h" + Math.abs([...seed + text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)).toString(36), [seed, text]);
  if (!laid) return <p className="text-small text-white/60">…</p>;
  return (
    <div>
      <div
        className="overflow-hidden rounded-2xl bg-[#fbfaf6] px-2 py-1 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        data-testid={testId}
        data-missing={laid.missing.join(" ")}
        data-order={laid.order.join("|")}
        dangerouslySetInnerHTML={{ __html: toSvg(laid, { id }) }}
      />
      {laid.missing.length > 0 && (
        <p className="mt-1 flex flex-wrap items-center gap-2 text-small text-[#ffd27a]" data-testid="missing-note">
          <span>{laid.missing.length} {laid.missing.length === 1 ? "letter" : "letters"} missing · <span lang="hi">{missingLabels(laid.missing).join(" ")}</span> (shown in the fallback font)</span>
          {onAdd && <button type="button" onClick={() => onAdd(laid.missing)} className="min-h-9 rounded-full border border-gold/40 px-3 text-tiny font-bold text-gold">Add them ✍️</button>}
        </p>
      )}
    </div>
  );
}

/** One stored shape, on its writing line. */
export function GlyphView({ g, className = "" }: { g: Glyph; className?: string }) {
  const w = Math.max(900, g.box[2] + 300);
  // A mark (matra, dot, reph…) is small: show it fitted to its own box, so it can be judged.
  const [x0, y0, x1, y1] = g.box, m = Math.max(x1 - x0, y1 - y0) * 0.35 + 60;
  const vb = g.z ? `${x0 - m} ${y0 - m} ${x1 - x0 + 2 * m} ${y1 - y0 + 2 * m}` : `-150 -1550 ${w} 2350`;
  return (
    <svg viewBox={vb} className={className} aria-hidden fill="currentColor" fillRule="evenodd">
      {!g.z && <line x1={-150} x2={w - 150} y1={0} y2={0} stroke="currentColor" strokeOpacity={0.15} strokeWidth={14} />}
      <path d={pathOf(g.d)} />
    </svg>
  );
}
