"use client";

import { useEffect, useRef, useState } from "react";
import type { Box, Img } from "@/lib/biz/paint";
import { renderBiz, whoFor, type RenderResult, type Who } from "@/lib/biz/render";
import { SIZE, type BizInvite, type ElementId } from "@/lib/biz/types";

/**
 * The live invitation: drawn by the same engine as every download, at full design size, scaled down by CSS.
 * Tapping it selects the element under the finger (the editor then opens that field).
 */
export function BizCanvas({ inv, images, fonts, selected, onSelect, onRendered, className = "", label = "Invitation preview", testId = "biz-canvas", scale = 1, who }: {
  inv: BizInvite;
  images: Map<string, Img>;
  fonts: boolean;
  selected?: ElementId | null;
  onSelect?: (id: ElementId | null) => void;
  onRendered?: (r: RenderResult, canvas: HTMLCanvasElement) => void;
  className?: string;
  label?: string;
  testId?: string;
  /** Drawing size × the design size (0.3 for small thumbnails, 2 for the full-size check). */
  scale?: number;
  /** A guest's copy (name, number); the main card when left out. */
  who?: Who;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [state, setState] = useState<{ overflow: boolean; hidden: string; fit: number; v: number }>({ overflow: false, hidden: "", fit: 1, v: 0 });
  const done = useRef(onRendered);
  done.current = onRendered;
  const { w, h } = SIZE[inv.format];
  const whoKey = who ? JSON.stringify(who) : "";

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const id = requestAnimationFrame(() => {
      c.width = Math.round(w * scale); c.height = Math.round(h * scale);
      const r = renderBiz(c.getContext("2d")!, inv, images, whoKey ? (JSON.parse(whoKey) as Who) : whoFor(inv), scale);
      setBoxes(r.boxes);
      setState((s) => ({ overflow: r.overflow, hidden: r.hidden.join(" "), fit: r.fit.t, v: s.v + 1 }));
      done.current?.(r, c);
    });
    return () => cancelAnimationFrame(id);
  }, [inv, images, fonts, w, h, scale, whoKey]);

  function tap(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!onSelect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * w, y = ((e.clientY - rect.top) / rect.height) * h;
    // The smallest box under the finger wins (a name inside a card beats the card).
    const hit = boxes.filter((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    onSelect(hit?.id ?? null);
  }

  const sel = selected ? boxes.filter((b) => b.id === selected) : [];
  return (
    <div className={`relative ${className}`} style={{ aspectRatio: `${w} / ${h}` }}>
      <canvas ref={ref} width={Math.round(w * scale)} height={Math.round(h * scale)} role="img" aria-label={label} data-testid={testId} data-format={inv.format}
        data-template={inv.template} data-who={who?.name ?? ""} data-number={who ? who.number : whoFor(inv).number} data-render={state.v} data-overflow={state.overflow ? "1" : "0"} data-hidden={state.hidden} data-fit={state.fit}
        data-elements={[...new Set(boxes.map((b) => b.id))].join(" ")} data-boxes={JSON.stringify(boxes.map((b) => [b.id, Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)]))}
        onPointerUp={tap} className={`block h-full w-full rounded-xl shadow-[0_20px_60px_-20px_rgba(0,0,0,.7)] ${onSelect ? "cursor-pointer" : ""}`} />
      {sel.map((b, i) => (
        <span key={i} aria-hidden data-testid="biz-selection" className="pointer-events-none absolute rounded-md border-2 border-[#ffb36b] shadow-[0_0_14px_rgba(255,179,107,0.65)]"
          style={{ left: `${(b.x / w) * 100}%`, top: `${(b.y / h) * 100}%`, width: `${(b.w / w) * 100}%`, height: `${(b.h / h) * 100}%` }} />
      ))}
    </div>
  );
}
