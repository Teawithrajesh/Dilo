"use client";

import { useEffect, useRef, useState } from "react";
import { DreamShell } from "@/components/dreamlive/DreamShell";
import { savePicture } from "@/components/invite/book/book";
import { getPhoto, newId, readDreams, useDreams } from "@/lib/dreamlive/store";
import { type Dream } from "@/lib/dreamlive/types";
import {
  blankEdit, DESIGNS, EDIT_LIMITS, FONTS, inUnsafe, loadWallFonts, makePng, normWall, phoneSize, renderWall, wallFileName,
  type FontId, type Hits, type Target, type TextLayer, type Wall, type WallEdit,
} from "@/lib/dreamlive/render";

// DreamLive canvas editor (plan step 3): start from the chosen design, then change it freely.
// Drag on the picture to move the selected item, pinch (two fingers) to resize it; every change can also be
// made with the buttons and sliders below (works without touch, and with a screen reader).
// Undo/redo keeps the last 30 steps. Unsaved changes are kept as a draft on this phone until Save or Discard.

const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold disabled:opacity-40";
const box = "mt-1 w-full rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none";
const SWATCHES = ["#ffffff", "#fff6e0", "#ffcf5a", "#fd216e", "#b9a7ff", "#0a1440", "#000000"];
const HISTORY = 30;
const draftKey = (id: string) => `dilo-dreamlive:draft:${id}`;
type Sel = "photo" | "block" | string;
type Tab = "photo" | "text" | "overlay" | "layers";

const loadImg = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function Swatches({ value, onPick, label, testid }: { value: string; onPick: (c: string) => void; label: string; testid: string }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      {SWATCHES.map((c) => (
        <button key={c} type="button" onClick={() => onPick(c)} aria-label={`${label} ${c}`} aria-pressed={value === c}
          className={`h-11 w-11 rounded-full border-2 ${value === c ? "border-pink" : "border-white/30"}`} style={{ background: c }} data-testid={`${testid}-${c.slice(1)}`} />
      ))}
      <label className="inline-flex min-h-11 items-center gap-2 text-small">
        <input type="color" value={value || "#ffffff"} onChange={(e) => onPick(e.target.value)} className="h-11 w-11 rounded-full bg-transparent" data-testid={`${testid}-custom`} />
        Other
      </label>
    </div>
  );
}

function Range({ label, min, max, step, value, onChange, testid }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void; testid: string }) {
  return (
    <label className="mt-3 block text-small">
      {label}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 block w-full accent-pink" data-testid={testid} />
    </label>
  );
}

export default function DreamCanvas() {
  const { update, error } = useDreams();
  const [dream, setDream] = useState<Dream | null>(null);
  const [missing, setMissing] = useState(false);
  const [wall, setWall] = useState<Wall | null>(null);
  const [saved, setSaved] = useState<Wall | null>(null);
  const [undo, setUndo] = useState<Wall[]>([]);
  const [redo, setRedo] = useState<Wall[]>([]);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [target, setTarget] = useState<Target>("lock");
  const [sel, setSel] = useState<Sel>("block");
  const [tab, setTab] = useState<Tab>("text");
  const [fonts, setFonts] = useState(false);
  const [size, setSize] = useState({ w: 1080, h: 2340 });
  const [hits, setHits] = useState<Hits>({ block: null, texts: {} });
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState(false);
  const [newText, setNewText] = useState("");
  const view = useRef<HTMLCanvasElement>(null);
  /** Last history push, so a slider drag becomes one undo step instead of fifty. */
  const lastPush = useRef({ key: "", at: 0 });
  const gesture = useRef<{ pts: Map<number, { x: number; y: number }>; start: Wall | null; from: { x: number; y: number }; dist: number }>({ pts: new Map(), start: null, from: { x: 0, y: 0 }, dist: 0 });

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    const d = readDreams().find((x) => x.id === id);
    if (!d) { setMissing(true); return; }
    const base = normWall(d.wall, d);
    let start = base;
    try {
      const raw = localStorage.getItem(draftKey(d.id));
      if (raw) { const w = normWall(JSON.parse(raw), d); if (!same(w, base)) { start = w; setDraft(true); } }
    } catch { /* a broken draft is ignored */ }
    setDream(d); setSaved(base); setWall(start); setSize(phoneSize());
    void loadWallFonts().then(() => setFonts(true));
    void getPhoto(d.photo).then((u) => (u ? loadImg(u) : null)).then(setImg);
  }, []);

  // Draw the preview (half the export size: the same drawing as the PNG).
  useEffect(() => {
    const c = view.current?.getContext("2d");
    if (c && dream && wall && fonts) setHits(renderWall(c, Math.round(size.w / 2), Math.round(size.h / 2), dream, img, wall, target));
  }, [dream, wall, img, target, fonts, size]);

  // Draft autosave (this phone only). Nothing unsaved = no draft.
  useEffect(() => {
    if (!dream || !wall || !saved) return;
    const t = setTimeout(() => {
      try { if (same(wall, saved)) localStorage.removeItem(draftKey(dream.id)); else localStorage.setItem(draftKey(dream.id), JSON.stringify(wall)); } catch { /* storage full: the draft is only a convenience */ }
    }, 300);
    return () => clearTimeout(t);
  }, [dream, wall, saved]);

  if (missing) {
    return <DreamShell back={{ href: "/dreamlive/", label: "← My dreams" }}><p className="rounded-2xl border border-white/15 p-6 text-center" data-testid="dl-missing">This dream isn&apos;t on this phone. <a href="/dreamlive/" className="underline">Back to my dreams</a></p></DreamShell>;
  }
  if (!dream || !wall || !saved) return <DreamShell><p aria-busy="true" className="text-white/70">One moment…</p></DreamShell>;

  /** Every change goes through here, so undo/redo always works. `key` merges quick repeats (a slider drag = one step). */
  const change = (next: Wall, key = "") => {
    if (same(wall, next)) return;
    const now = Date.now();
    const merge = key && lastPush.current.key === key && now - lastPush.current.at < 800;
    lastPush.current = { key, at: now };
    if (!merge) { setUndo((u) => [...u, wall].slice(-HISTORY)); setRedo([]); }
    setWall(next); setNote("");
  };
  const e: WallEdit = wall.edit ?? blankEdit();
  const edit = (p: Partial<WallEdit>, key = "") => change({ ...wall, edit: { ...e, ...p } }, key);
  const text = e.texts.find((t) => t.id === sel);
  const setText = (p: Partial<TextLayer>, key = "") => text && edit({ texts: e.texts.map((t) => (t.id === text.id ? { ...t, ...p } : t)) }, key);
  const selBox = sel === "block" ? hits.block : sel === "photo" ? null : hits.texts[sel];
  const unsafe = target === "lock" && inUnsafe(selBox);
  const designName = DESIGNS.find((x) => x.id === wall.design)?.name;

  /** Moves the selected item by a fraction of the screen (drag or the arrow buttons). */
  const nudge = (from: Wall, dx: number, dy: number, key: string) => {
    const fe = from.edit ?? blankEdit();
    if (sel === "photo") {
      const k = 1 / (fe.zoom * 1.5); // dragging the photo right shows more of its left side
      change({ ...from, focusX: clamp(from.focusX - dx * k, 0, 1), focusY: clamp(from.focusY - dy * k, 0, 1) }, key);
    } else if (sel === "block") {
      change({ ...from, edit: { ...fe, block: { ...fe.block, dx: clamp(fe.block.dx + dx, -0.5, 0.5), dy: clamp(fe.block.dy + dy, -0.9, 0.9) } } }, key);
    } else {
      change({ ...from, edit: { ...fe, texts: fe.texts.map((t) => (t.id === sel ? { ...t, x: clamp(t.x + dx, 0, 1), y: clamp(t.y + dy, 0, 1) } : t)) } }, key);
    }
  };
  /** Makes the selected item bigger or smaller (pinch or the size slider). */
  const resize = (from: Wall, k: number, key: string) => {
    const fe = from.edit ?? blankEdit();
    if (sel === "photo") change({ ...from, edit: { ...fe, zoom: clamp(fe.zoom * k, 1, 3) } }, key);
    else if (sel === "block") change({ ...from, edit: { ...fe, block: { ...fe.block, scale: clamp(fe.block.scale * k, 0.6, 1.6) } } }, key);
    else change({ ...from, edit: { ...fe, texts: fe.texts.map((t) => (t.id === sel ? { ...t, size: clamp(t.size * k, 3, 20) } : t)) } }, key);
  };

  const at = (ev: React.PointerEvent) => { const r = ev.currentTarget.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width, y: (ev.clientY - r.top) / r.height }; };
  const inside = (p: { x: number; y: number }, b?: { x: number; y: number; w: number; h: number } | null) => !!b && p.x >= b.x - 0.02 && p.x <= b.x + b.w + 0.02 && p.y >= b.y - 0.01 && p.y <= b.y + b.h + 0.01;
  const down = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch { /* not a real pointer (some browsers) */ }
    const g = gesture.current, p = at(ev);
    g.pts.set(ev.pointerId, p);
    if (g.pts.size === 1) {
      // Pick the top-most item under the finger (texts drawn last are on top).
      const hit = [...e.order].reverse().find((id) => inside(p, id === "block" ? hits.block : hits.texts[id]));
      setSel(hit ?? "photo");
      if (hit === "block" || hit === undefined) setTab(hit ? "text" : "photo");
      g.from = p;
    } else if (g.pts.size === 2) {
      const [a, b] = [...g.pts.values()];
      g.dist = Math.hypot(a.x - b.x, a.y - b.y) || 0.001;
    }
    g.start = wall;
  };
  const move = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    if (!g.pts.has(ev.pointerId) || !g.start) return;
    g.pts.set(ev.pointerId, at(ev));
    if (g.pts.size === 1) { const p = at(ev); nudge(g.start, p.x - g.from.x, p.y - g.from.y, "drag"); }
    else if (g.pts.size === 2) { const [a, b] = [...g.pts.values()]; resize(g.start, Math.hypot(a.x - b.x, a.y - b.y) / g.dist, "pinch"); }
  };
  const up = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const g = gesture.current;
    g.pts.delete(ev.pointerId);
    if (g.pts.size === 1) { g.from = [...g.pts.values()][0]; g.start = wall; } // pinch → drag with the finger that is left
    if (g.pts.size === 0) { g.start = null; lastPush.current = { key: "", at: 0 }; }
  };

  const back = () => { const p = undo[undo.length - 1]; if (!p) return; setRedo((r) => [...r, wall]); setUndo((u) => u.slice(0, -1)); setWall(p); lastPush.current = { key: "", at: 0 }; };
  const fwd = () => { const n = redo[redo.length - 1]; if (!n) return; setUndo((u) => [...u, wall].slice(-HISTORY)); setRedo((r) => r.slice(0, -1)); setWall(n); lastPush.current = { key: "", at: 0 }; };
  const save = () => {
    if (!update(dream.id, { wall })) return;
    setSaved(wall); setDraft(false);
    try { localStorage.removeItem(draftKey(dream.id)); } catch { /* nothing to remove */ }
    setNote("Saved · सेव हो गया. The Wallpaper page now uses this look.");
  };
  const discard = () => { change(saved, ""); setDraft(false); try { localStorage.removeItem(draftKey(dream.id)); } catch { /* ignore */ } setNote("Draft discarded."); };
  const addText = () => {
    const t = newText.trim().slice(0, EDIT_LIMITS.text);
    if (!t || e.texts.length >= EDIT_LIMITS.texts) return;
    const l: TextLayer = { id: newId("tx"), text: t, x: 0.5, y: target === "lock" ? 0.36 : 0.3, size: 7, font: "jakarta", color: "#ffffff" };
    edit({ texts: [...e.texts, l], order: [...e.order, l.id] });
    setSel(l.id); setNewText("");
  };
  const removeText = (id: string) => { edit({ texts: e.texts.filter((t) => t.id !== id), order: e.order.filter((x) => x !== id) }); setSel("block"); };
  const reorder = (id: string, dir: -1 | 1) => {
    const i = e.order.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= e.order.length) return;
    const o = [...e.order]; [o[i], o[j]] = [o[j], o[i]];
    edit({ order: o });
  };
  const savePng = async (how: "download" | "share") => {
    const url = makePng(dream, img, wall, target, size);
    if (!url) { setNote("Sorry, this browser couldn't make the picture."); return; }
    const pic = savePicture(url, wallFileName(dream, target), dream.title);
    if (how === "share") await pic.share(); else pic.download();
    setNote(`${target === "lock" ? "Lock screen" : "Home screen"} picture saved (${size.w} × ${size.h}).`);
  };
  const layerName = (id: string) => (id === "block" ? `Design words (${designName})` : `“${e.texts.find((t) => t.id === id)?.text ?? ""}”`);
  const selName = sel === "photo" ? "Photo" : sel === "block" ? "Design words" : "Your text";

  return (
    <DreamShell back={{ href: `/dreamlive/wallpaper/?id=${dream.id}`, label: "← Wallpaper" }}>
      <h1 className="font-display text-title font-extrabold">Edit freely · खुद बदलें</h1>
      <p className="mt-1 text-small text-white/80">{dream.title} · {designName}</p>

      {draft && (
        <p role="status" className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-gold/15 px-4 py-3 text-small" data-testid="dl-draft">
          We kept your unsaved changes (draft). · पिछला बदलाव वापस आ गया।
          <button type="button" className={pill} onClick={discard} data-testid="dl-draft-discard">Discard draft</button>
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {(["lock", "home"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={target === t} onClick={() => setTarget(t)} className={`${pill} ${target === t ? "bg-white text-navy" : ""}`} data-testid={`dl-target-${t}`}>{t === "lock" ? "Lock screen" : "Home screen"}</button>
        ))}
        <span className="ml-auto flex gap-2">
          <button type="button" className={pill} onClick={back} disabled={!undo.length} aria-label="Undo" data-testid="dl-undo">↶ Undo</button>
          <button type="button" className={pill} onClick={fwd} disabled={!redo.length} aria-label="Redo" data-testid="dl-redo">↷</button>
        </span>
      </div>

      <div className="relative mx-auto mt-4 w-full max-w-[17rem] overflow-hidden rounded-[2rem] border-4 border-white/20 bg-black" style={{ aspectRatio: `${size.w} / ${size.h}` }}>
        <canvas ref={view} width={Math.round(size.w / 2)} height={Math.round(size.h / 2)} className="block h-full w-full cursor-move touch-none select-none"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          data-testid="dl-edit-canvas" data-target={target} data-sel={sel} role="img" aria-label={`Wallpaper being edited. Selected: ${selName}. Drag to move, pinch to resize, or use the buttons below.`} />
        {/* Shown only here, never in the PNG: the clock / shortcut zones and the selected item. */}
        {target === "lock" && <>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 border-b border-dashed border-white/40 bg-white/[0.04]" style={{ height: "30%" }}><p className="pt-[30%] text-center font-display text-4xl font-light text-white/70">10:00</p></div>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-dashed border-white/40 bg-white/[0.04]" style={{ height: "15%" }} />
        </>}
        {selBox && <div aria-hidden className={`pointer-events-none absolute rounded-md border-2 ${unsafe ? "border-[#ff8fa8]" : "border-gold"}`} data-testid="dl-sel-box"
          style={{ left: `${selBox.x * 100}%`, top: `${selBox.y * 100}%`, width: `${selBox.w * 100}%`, height: `${selBox.h * 100}%` }} />}
      </div>
      {unsafe && <p role="status" className="mt-2 text-center text-small text-[#ffd0da]" data-testid="dl-unsafe">⚠ Part of this text is under the clock or the shortcuts. Move it into the middle.</p>}

      <div className="mt-4 rounded-2xl bg-white/[0.06] p-3" data-testid="dl-selected">
        <p className="text-small">Selected: <span className="font-semibold">{selName}</span> <span className="text-white/60">· tap the picture to pick something else</span></p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`Move ${selName}`}>
          {([["←", -0.02, 0, "left"], ["↑", 0, -0.01, "up"], ["↓", 0, 0.01, "down"], ["→", 0.02, 0, "right"]] as const).map(([s, dx, dy, n]) => (
            <button key={n} type="button" className={pill} onClick={() => nudge(wall, dx, dy, `nudge-${n}`)} aria-label={`Move ${n}`} data-testid={`dl-nudge-${n}`}>{s}</button>
          ))}
          <button type="button" className={pill} onClick={() => resize(wall, 0.9, "size-")} aria-label="Smaller" data-testid="dl-smaller">A−</button>
          <button type="button" className={pill} onClick={() => resize(wall, 1.1, "size+")} aria-label="Bigger" data-testid="dl-bigger">A+</button>
        </div>
      </div>

      <div className="mt-5 flex gap-2 overflow-x-auto" role="tablist" aria-label="Tools">
        {([["photo", "Photo · फ़ोटो"], ["text", "Text · शब्द"], ["overlay", "Colour wash"], ["layers", "Layers"]] as const).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); if (k === "photo") setSel("photo"); }} className={`${pill} shrink-0 ${tab === k ? "bg-white text-navy" : ""}`} data-testid={`dl-tab-${k}`}>{l}</button>
        ))}
      </div>

      <section className="mt-2 rounded-2xl border border-white/10 p-4" role="tabpanel">
        {tab === "photo" && <>
          {!img && <p className="text-small text-white/70">No dream photo yet. <a className="underline" href={`/dreamlive/edit/?id=${dream.id}`}>Add a photo</a></p>}
          <p className="text-small text-white/75">Drag the picture to move the photo; pinch or use Zoom to crop.</p>
          <Range label="Zoom (crop)" min={1} max={3} step={0.05} value={e.zoom} onChange={(v) => edit({ zoom: v }, "zoom")} testid="dl-zoom" />
          <Range label="Brightness" min={-40} max={40} step={1} value={wall.bright} onChange={(v) => change({ ...wall, bright: v }, "bright")} testid="dl-bright" />
          <Range label="Contrast" min={-40} max={40} step={1} value={e.contrast} onChange={(v) => edit({ contrast: v }, "contrast")} testid="dl-contrast" />
        </>}

        {tab === "text" && <>
          <p className="font-semibold">{text ? "Your text" : "Design words"} <span className="font-normal text-white/60">(title, date, days to go …)</span></p>
          {text ? <>
            <input className={box} value={text.text} maxLength={EDIT_LIMITS.text} onChange={(ev) => setText({ text: ev.target.value }, `txt-${text.id}`)} aria-label="Your text" data-testid="dl-text-edit" />
            <label className="mt-3 block text-small">Font
              <select className={box} value={text.font} onChange={(ev) => setText({ font: ev.target.value as FontId })} data-testid="dl-text-font">
                {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k} className="text-navy">{f.name}</option>)}
              </select>
            </label>
            <Range label="Size" min={3} max={20} step={0.5} value={text.size} onChange={(v) => setText({ size: v }, `tsize-${text.id}`)} testid="dl-text-size" />
            <p className="mt-3 text-small">Colour</p>
            <Swatches value={text.color} onPick={(c) => setText({ color: c })} label="Text colour" testid="dl-text-color" />
            <button type="button" className={`${pill} mt-3`} onClick={() => setSel("block")}>Edit the design words instead</button>
          </> : <>
            <label className="mt-2 block text-small">Font
              <select className={box} value={e.font} onChange={(ev) => edit({ font: ev.target.value as FontId | "" })} data-testid="dl-font">
                <option value="" className="text-navy">The design&apos;s own</option>
                {Object.entries(FONTS).map(([k, f]) => <option key={k} value={k} className="text-navy">{f.name}</option>)}
              </select>
            </label>
            <Range label="Size" min={0.6} max={1.6} step={0.05} value={e.block.scale} onChange={(v) => edit({ block: { ...e.block, scale: v } }, "bscale")} testid="dl-block-size" />
            <p className="mt-3 text-small">Colour</p>
            <Swatches value={e.ink} onPick={(c) => edit({ ink: c })} label="Words colour" testid="dl-ink" />
            {e.ink && <button type="button" className={`${pill} mt-2`} onClick={() => edit({ ink: "" })} data-testid="dl-ink-reset">Design colour</button>}
            <p className="mt-2 text-tiny text-white/60">Which words show (title, date, affirmation …) is chosen on the Wallpaper page.</p>
          </>}
          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="font-semibold">Add your own words <span className="font-normal text-white/60">({e.texts.length}/{EDIT_LIMITS.texts})</span></p>
            <div className="mt-1 flex gap-2">
              <input className={`${box} mt-0 min-h-12 flex-1`} value={newText} maxLength={EDIT_LIMITS.text} placeholder="e.g. Goa 2028 ✨" onChange={(ev) => setNewText(ev.target.value)}
                onKeyDown={(ev) => { if (ev.key === "Enter") { ev.preventDefault(); addText(); } }} aria-label="New text" data-testid="dl-text-new" />
              <button type="button" className={pill} onClick={addText} disabled={!newText.trim() || e.texts.length >= EDIT_LIMITS.texts} data-testid="dl-text-add">Add</button>
            </div>
          </div>
        </>}

        {tab === "overlay" && <>
          <p className="text-small text-white/75">A soft colour over the photo makes words easier to read.</p>
          <Range label="Strength" min={0} max={80} step={1} value={e.overlay.strength} onChange={(v) => edit({ overlay: { ...e.overlay, strength: v } }, "ostr")} testid="dl-overlay" />
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Where">
            {([["bottom", "From bottom"], ["top", "From top"], ["all", "Everywhere"]] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={e.overlay.from === k} className={`${pill} ${e.overlay.from === k ? "bg-white text-navy" : ""}`} onClick={() => edit({ overlay: { ...e.overlay, from: k } })} data-testid={`dl-overlay-${k}`}>{l}</button>
            ))}
          </div>
          <p className="mt-3 text-small">Colour</p>
          <Swatches value={e.overlay.color} onPick={(c) => edit({ overlay: { ...e.overlay, color: c, strength: e.overlay.strength || 40 } })} label="Wash colour" testid="dl-overlay-color" />
        </>}

        {tab === "layers" && <>
          <p className="text-small text-white/75">Top of the list = in front. The photo is always at the back.</p>
          <ol className="mt-2 space-y-2" data-testid="dl-layers">
            {[...e.order].reverse().map((id, i, a) => (
              <li key={id} className={`flex flex-wrap items-center gap-2 rounded-2xl px-3 py-2 ${sel === id ? "bg-white/15" : "bg-white/[0.05]"}`} data-testid="dl-layer" data-id={id}>
                <button type="button" className="min-h-11 flex-1 truncate text-left text-small" onClick={() => { setSel(id); }}>{layerName(id)}</button>
                <button type="button" className={pill} onClick={() => reorder(id, 1)} disabled={i === 0} aria-label={`Bring ${layerName(id)} forward`} data-testid="dl-layer-up">↑</button>
                <button type="button" className={pill} onClick={() => reorder(id, -1)} disabled={i === a.length - 1} aria-label={`Send ${layerName(id)} back`} data-testid="dl-layer-down">↓</button>
                {id !== "block" && <button type="button" className={pill} onClick={() => removeText(id)} aria-label={`Remove ${layerName(id)}`} data-testid="dl-layer-remove">✕</button>}
              </li>
            ))}
            <li className="rounded-2xl bg-white/[0.05] px-3 py-3 text-small text-white/70">Photo</li>
          </ol>
        </>}
      </section>

      {(error || note) && <p role="status" className="mt-5 rounded-2xl bg-white/[0.08] px-4 py-3 text-small" data-testid="dl-canvas-note">{error || note}</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className={`${pill} border-transparent bg-gradient-to-r from-pink to-orange font-display text-white`} onClick={save} disabled={same(wall, saved)} data-testid="dl-canvas-save">Save · सेव</button>
        <button type="button" className={`${pill} bg-white text-navy`} onClick={() => void savePng("download")} data-testid="dl-canvas-download">⬇ Save picture</button>
        <button type="button" className={pill} onClick={() => void savePng("share")} data-testid="dl-canvas-share">Share</button>
        <button type="button" className={pill} onClick={() => change({ ...wall, edit: undefined }, "")} disabled={!wall.edit} data-testid="dl-canvas-reset">Reset to the design</button>
      </div>
      <p className="mt-3 text-tiny text-white/60">Private: saved only on this phone. The amount, your “why” and your personal photo are never put on a wallpaper.</p>
    </DreamShell>
  );
}
