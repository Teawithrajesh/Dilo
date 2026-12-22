"use client";

import { useEffect, useId, useRef, useState } from "react";
import { getMedia, picture, putMedia } from "@/lib/biz/media";
import { drawCover } from "@/lib/biz/paint";
import { kb, optimize, PhotoError, SLOTS } from "@/lib/biz/photo";
import type { Crop, Media, PhotoRef, SlotId } from "@/lib/biz/types";

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";

/**
 * One optional photo slot: add, replace, crop / reposition, remove. Photos are optimized on this phone first
 * (see lib/biz/photo.ts) and the note shows how much smaller they became. Empty = the design leaves the space out.
 */
export function PhotoSlot({ slot, value, aspect, onChange, highlight = false }: {
  slot: SlotId;
  value?: PhotoRef;
  /** Width ÷ height of the photo's frame in the current design (for the crop view). */
  aspect: number;
  onChange: (next: PhotoRef | undefined, what: string) => void;
  highlight?: boolean;
}) {
  const id = useId();
  const info = SLOTS[slot];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [media, setMedia] = useState<Media | undefined>();
  const [src, setSrc] = useState("");
  const [crop, setCrop] = useState(false);
  const [fresh, setFresh] = useState(false);
  /** The invitation points to a photo that is not on this phone (it stayed on the phone where it was added). */
  const [absent, setAbsent] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let on = true, url = "";
    setAbsent(false);
    if (!value) { setMedia(undefined); setSrc(""); return; }
    void getMedia(value.id).then((m) => {
      if (!on) return;
      if (!m) { setMedia(undefined); setSrc(""); setAbsent(true); return; }
      setMedia(m); url = URL.createObjectURL(m.blob); setSrc(url);
    });
    return () => { on = false; if (url) URL.revokeObjectURL(url); };
  }, [value?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (highlight) box.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [highlight]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true); setError("");
    try {
      const o = await optimize(file, slot);
      await putMedia(o.id, { w: o.w, h: o.h, bytes: o.bytes, type: o.type, blob: o.blob, orig: { bytes: o.original.bytes, w: o.original.w, h: o.original.h } });
      setFresh(true);
      onChange({ id: o.id, crop: { x: 0.5, y: 0.5, zoom: 1 } }, value ? `Replaced the ${info.en.toLowerCase()}` : `Added the ${info.en.toLowerCase()}`);
    } catch (err) {
      setError(err instanceof PhotoError ? err.message : "This photo could not be used. Please try another one.");
    } finally { setBusy(false); }
  }

  const input = (text: string, testId: string, cls: string) => (
    <label className={`cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-white ${cls}`}>
      {text}
      <input type="file" accept={PHOTO_ACCEPT} className="sr-only" onChange={pick} disabled={busy} data-testid={testId} aria-describedby={`${id}-hint`} />
    </label>
  );

  return (
    <div ref={box} className={`rounded-2xl border p-3 transition ${highlight ? "border-[#ffb36b] bg-[#ffb36b]/10" : "border-white/10 bg-white/[0.04]"}`} data-testid={`slot-${slot}`}>
      <div className="flex items-center gap-3">
        <div className={`grid h-16 w-16 shrink-0 place-items-center overflow-hidden bg-white/[0.06] ${slot === "speaker" || slot === "chief" ? "rounded-full" : "rounded-xl"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt={info.en} className={`h-full w-full ${slot === "logo" ? "object-contain p-1" : "object-cover"}`} /> : <span aria-hidden className="text-[1.4rem] text-white/50">＋</span>}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-small font-bold">{info.en} <span className="font-normal text-white/60" lang="hi">· {info.hi}</span></p>
          <p id={`${id}-hint`} className="text-tiny text-white/60" data-testid={`slot-${slot}-note`}>
            {busy ? "Optimizing the photo on your phone…"
              : media ? <>{media.orig && fresh ? <>{kb(media.orig.bytes)} → <b className="text-[#9be7b8]">{kb(media.bytes)}</b> · {Math.max(0, Math.round((1 - media.bytes / media.orig.bytes) * 100))}% smaller · </> : <>{kb(media.bytes)} · </>}{media.w}×{media.h} · {media.type.replace("image/", "").toUpperCase()}</>
              : absent ? <span className="text-[#ffd9a8]">This photo is not on this phone (your account keeps up to 20 photos). Replace it here, or edit on the phone where it was added.</span>
              : "Optional. Leave it empty and the design closes the gap."}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-small font-semibold">
        {!value && input(`Add photo`, `slot-${slot}-add`, "inline-flex min-h-11 items-center rounded-full bg-orange px-4 font-extrabold text-navy")}
        {value && slot !== "logo" && (
          <button type="button" onClick={() => setCrop(true)} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4" data-testid={`slot-${slot}-crop`}>Crop & position</button>
        )}
        {value && input("Replace", `slot-${slot}-replace`, "inline-flex min-h-11 items-center rounded-full bg-white/10 px-4")}
        {value && (
          <button type="button" onClick={() => onChange(undefined, `Removed the ${info.en.toLowerCase()}`)} className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-[#ffd0da]" data-testid={`slot-${slot}-remove`}>Remove</button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-small text-[#ffd0da]" data-testid={`slot-${slot}-error`}>{error}</p>}
      {crop && value && (
        <CropSheet photo={value} aspect={aspect} round={slot === "speaker" || slot === "chief"} title={info.en}
          onClose={() => setCrop(false)} onDone={(c) => { setCrop(false); onChange({ ...value, crop: c }, `Repositioned the ${info.en.toLowerCase()}`); }} />
      )}
    </div>
  );
}

/** Drag to reposition, slider to zoom. Shows exactly the frame the design uses. */
function CropSheet({ photo, aspect, round, title, onClose, onDone }: { photo: PhotoRef; aspect: number; round: boolean; title: string; onClose: () => void; onDone: (c: Crop) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<HTMLImageElement>();
  const [c, setC] = useState<Crop>(photo.crop);
  const drag = useRef<{ x: number; y: number; c: Crop } | null>(null);
  const W = 640, H = Math.round(W / Math.max(0.3, Math.min(3.5, aspect || 1)));

  useEffect(() => { void picture(photo.id).then(setImg); }, [photo.id]);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !img) return;
    const x = cv.getContext("2d")!;
    x.clearRect(0, 0, W, H);
    drawCover(x, img, c, 0, 0, W, H);
  }, [img, c, W, H]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  /** The drawn photo's size in canvas pixels, to turn a finger move into a focal-point move. */
  function drawn() {
    if (!img) return { dw: W, dh: H };
    const s = Math.max(W / img.width, H / img.height) * c.zoom;
    return { dw: img.width * s, dh: img.height * s };
  }
  const clamp = (v: number, half: number) => Math.min(1 - half, Math.max(half, v));
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return;
    const r = e.currentTarget.getBoundingClientRect(), k = W / r.width;
    const { dw, dh } = drawn();
    const nx = drag.current.c.x - ((e.clientX - drag.current.x) * k) / dw;
    const ny = drag.current.c.y - ((e.clientY - drag.current.y) * k) / dh;
    setC((p) => ({ ...p, x: clamp(nx, W / 2 / dw), y: clamp(ny, H / 2 / dh) }));
  }

  return (
    <div role="dialog" aria-modal="true" aria-label={`Crop and position: ${title}`} className="fixed inset-0 z-50 grid place-items-center bg-[#050a22]/85 p-4" data-testid="crop-sheet">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-navy p-4 text-white shadow-2xl">
        <p className="font-display font-bold">Crop & position · फ़ोटो सेट करें</p>
        <p className="text-tiny text-white/60">Drag the photo to move it. Use the slider to zoom. This is the frame the design uses.</p>
        <div className="mt-3 overflow-hidden rounded-xl bg-black/40">
          <canvas ref={ref} width={W} height={H} data-testid="crop-canvas"
            className={`block w-full touch-none select-none ${round ? "[clip-path:ellipse(50%_50%_at_50%_50%)]" : ""} cursor-grab active:cursor-grabbing`}
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, c }; }}
            onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
        </div>
        <label className="mt-4 block text-small font-semibold">
          Zoom · ज़ूम
          <input type="range" min={1} max={3} step={0.05} value={c.zoom} data-testid="crop-zoom" className="mt-2 block w-full accent-[#ffb36b]"
            onChange={(e) => setC((p) => ({ ...p, zoom: Number(e.target.value) }))} />
        </label>
        <div className="mt-4 flex flex-wrap justify-end gap-2 text-small font-semibold">
          <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4" onClick={() => setC({ x: 0.5, y: 0.5, zoom: 1 })}>Reset</button>
          <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4" onClick={onClose}>Cancel</button>
          <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-orange px-5 font-extrabold text-navy" onClick={() => onDone(c)} data-testid="crop-done">Done</button>
        </div>
      </div>
    </div>
  );
}
