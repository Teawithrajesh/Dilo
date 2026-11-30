"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { METAL_FOR, MIRROR_COLOURS, colourFit, readCard, type StyleCard } from "@/lib/style/rules";

type Pattern = "plain" | "zari" | "bandhani" | "chikan";
const PATTERNS: { id: Pattern; label: string }[] = [
  { id: "plain", label: "सादा" }, { id: "zari", label: "ज़री border" }, { id: "bandhani", label: "बांधनी" }, { id: "chikan", label: "चिकनकारी" },
];
const FIT_TEXT = { great: "✨ ये रंग आप पर खिलेगा", ok: "👍 ये रंग ठीक लगेगा", less: "🙂 ये रंग थोड़ा कम जँचेगा" } as const;
const W = 720, H = 960;

/** Paint the drape: a cloth over the shoulders with a neckline, in one or two colours. */
function paintDrape(ctx: CanvasRenderingContext2D, hexes: string[], pattern: Pattern, metal: string) {
  const top = H * 0.66;
  const shape = (x0: number, x1: number) => {
    ctx.beginPath();
    ctx.moveTo(x0, H);
    ctx.lineTo(x0, top + 40);
    ctx.quadraticCurveTo(W * 0.18, top - 30, W * 0.36, top - 10);
    ctx.quadraticCurveTo(W * 0.5, top + 120, W * 0.64, top - 10);
    ctx.quadraticCurveTo(W * 0.82, top - 30, x1, top + 40);
    ctx.lineTo(x1, H);
    ctx.closePath();
  };
  hexes.forEach((hex, i) => {
    const x0 = hexes.length === 1 ? 0 : (W / 2) * i, x1 = hexes.length === 1 ? W : x0 + W / 2;
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, 0, x1 - x0, H); ctx.clip();
    shape(0, W);
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, hex); g.addColorStop(1, shade(hex, -0.25));
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // soft folds
    ctx.globalAlpha = 0.12; ctx.strokeStyle = "#000"; ctx.lineWidth = 18;
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.moveTo(60 + k * 120, H); ctx.quadraticCurveTo(80 + k * 120, top + 120, 40 + k * 125, top + 30); ctx.stroke(); }
    ctx.globalAlpha = 1;
    const gold = metal === "silver" ? "#d9dde3" : metal === "rose-gold" ? "#e8b3a0" : "#e6b84a";
    if (pattern === "zari") {
      ctx.strokeStyle = gold; ctx.lineWidth = 16; shape(0, W); ctx.stroke();
      ctx.lineWidth = 4; ctx.setLineDash([2, 14]); ctx.beginPath(); ctx.moveTo(0, top + 100); ctx.lineTo(W, top + 100); ctx.stroke(); ctx.setLineDash([]);
    } else if (pattern === "bandhani") {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      for (let y = top; y < H; y += 26) for (let x = (y / 26) % 2 ? 13 : 0; x < W; x += 26) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); }
    } else if (pattern === "chikan") {
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2.5;
      for (let y = top + 40; y < H; y += 70) for (let x = (y / 70) % 2 ? 35 : 0; x < W; x += 70) {
        for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7, 3.5, a, 0, Math.PI * 2); ctx.stroke(); }
      }
    }
    ctx.restore();
  });
  if (hexes.length === 2) { ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillRect(W / 2 - 2, 0, 4, H); }
}
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v + v * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export default function Mirror() {
  const { me } = useDemo();
  const [card, setCard] = useState<StyleCard | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "live" | "photo" | "denied">("idle");
  const [i, setI] = useState(0);
  const [j, setJ] = useState(6);
  const [compare, setCompare] = useState(false);
  const [pattern, setPattern] = useState<Pattern>("plain");
  const [msg, setMsg] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLImageElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const raf = useRef(0);
  const swipe = useRef<number | null>(null);

  useEffect(() => { if (me) setCard(readCard(me.id)); }, [me]);
  const stop = useCallback(() => { cancelAnimationFrame(raf.current); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; }, []);
  useEffect(() => stop, [stop]);

  const metal = METAL_FOR(card);
  const draw = useCallback(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); // mirror, like a real mirror
    const v = video.current, src: CanvasImageSource | null = still.current ?? (v && v.readyState >= 2 ? v : null);
    if (src) {
      const sw = (src as HTMLVideoElement).videoWidth || (src as HTMLImageElement).naturalWidth, sh = (src as HTMLVideoElement).videoHeight || (src as HTMLImageElement).naturalHeight;
      const s = Math.max(W / sw, H / sh); ctx.drawImage(src, (W - sw * s) / 2, (H - sh * s) / 2, sw * s, sh * s);
    } else { ctx.fillStyle = "#1a2266"; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
    paintDrape(ctx, compare ? [MIRROR_COLOURS[i].hex, MIRROR_COLOURS[j].hex] : [MIRROR_COLOURS[i].hex], pattern, metal);
    // face guide
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.setLineDash([10, 10]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(W / 2, H * 0.38, W * 0.2, H * 0.19, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }, [i, j, compare, pattern, metal]);

  useEffect(() => {
    if (state !== "live" && state !== "photo") return;
    const loop = () => { draw(); raf.current = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(raf.current);
  }, [state, draw]);

  async function start() {
    setMsg(null); still.current = null; setState("starting");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } }, audio: false });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      setState("live");
    } catch {
      setState("denied");
    }
  }
  function usePhoto(file: File) {
    stop();
    const img = new Image();
    img.onload = () => { still.current = img; setState("photo"); };
    img.src = URL.createObjectURL(file);
  }
  function capture() {
    const c = canvas.current; if (!c) return;
    draw();
    c.toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = url; a.download = `DILO-mirror-${MIRROR_COLOURS[i].name.replace(/\s+/g, "-")}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setMsg("📸 Photo आपके phone में save हो गई (Downloads / Gallery)। DILO पर कुछ upload नहीं हुआ।");
    }, "image/png");
  }
  const step = (d: number) => setI((x) => (x + d + MIRROR_COLOURS.length) % MIRROR_COLOURS.length);
  const col = MIRROR_COLOURS[i];
  const fit = colourFit(card, col.name);
  const on = state === "live" || state === "photo";

  return (
    <AppShell title="DILO Mirror">
      <p className="text-small text-white/80">🪞 आईने की तरह खुद को देखो, और रंग बदल-बदल कर देखो कि कौन सा आप पर सबसे अच्छा लगता है।</p>

      <div
        className="relative mt-4 overflow-hidden rounded-3xl border border-white/15 bg-black/30"
        onPointerDown={(e) => { swipe.current = e.clientX; }}
        onPointerUp={(e) => { if (swipe.current !== null && Math.abs(e.clientX - swipe.current) > 40) step(e.clientX < swipe.current ? 1 : -1); swipe.current = null; }}
      >
        <video ref={video} playsInline muted className="hidden" />
        <canvas ref={canvas} width={W} height={H} className={`block h-auto w-full ${on ? "" : "hidden"}`} data-testid="mirror-canvas" aria-label={`Mirror with a ${col.name} drape`} role="img" />
        {!on && (
          <div className="flex aspect-[3/4] flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-[3rem]" aria-hidden>🪞</p>
            {state === "denied" ? (
              <p role="alert" className="text-small text-[#ffd0da]" data-testid="camera-denied">Camera नहीं खुला। Browser में camera की इजाज़त दें, या नीचे से एक photo चुनें।</p>
            ) : (
              <p className="text-small text-white/80">Camera सिर्फ़ आपके phone पर चलता है। कुछ भी upload नहीं होता।</p>
            )}
            <button type="button" onClick={start} disabled={state === "starting"} className="inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">
              {state === "starting" ? "खुल रहा है…" : "📷 Mirror खोलो"}
            </button>
          </div>
        )}
        {on && (
          <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
            <button type="button" onClick={() => step(-1)} aria-label="Previous colour" className="grid h-11 w-11 place-items-center rounded-full bg-black/50 text-white">‹</button>
            <span className="rounded-full bg-black/55 px-4 py-2 text-small font-bold" data-testid="mirror-colour">{compare ? `${col.hi} vs ${MIRROR_COLOURS[j].hi}` : col.hi}</span>
            <button type="button" onClick={() => step(1)} aria-label="Next colour" className="grid h-11 w-11 place-items-center rounded-full bg-black/50 text-white">›</button>
          </div>
        )}
      </div>

      <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/20 px-4 text-small font-semibold">
        🖼️ Camera के बजाय photo चुनें
        <input type="file" accept="image/*" className="sr-only" data-testid="mirror-photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) usePhoto(f); }} />
      </label>

      {on && (
        <>
          <p className="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3 text-small" data-testid="mirror-fit" data-fit={fit}>
            {FIT_TEXT[fit]}{card ? "" : " · (Style card भरने पर सही सलाह मिलेगी)"} · साथ में <b>{metal}</b> के गहने
          </p>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-2" role="radiogroup" aria-label="Colours">
            {MIRROR_COLOURS.map((c, k) => (
              <button key={c.name} type="button" role="radio" aria-checked={k === i} aria-label={c.hi} onClick={() => setI(k)} className={`h-11 w-11 shrink-0 rounded-full border-2 ${k === i ? "border-white ring-2 ring-orange" : "border-white/30"}`} style={{ background: c.hex }} />
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Design">
            {PATTERNS.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={pattern === p.id} onClick={() => setPattern(p.id)} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small ${pattern === p.id ? "border-orange bg-orange/20" : "border-white/20"}`}>{p.label}</button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setCompare((v) => !v); setJ((i + 6) % MIRROR_COLOURS.length); }} aria-pressed={compare} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-small font-semibold">
              {compare ? "↩︎ एक रंग" : "⚖️ दो रंग साथ में"}
            </button>
            {compare && (
              <button type="button" onClick={() => setJ((x) => (x + 1) % MIRROR_COLOURS.length)} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-small font-semibold">दूसरा रंग बदलो</button>
            )}
            <button type="button" onClick={capture} className="inline-flex min-h-11 items-center rounded-full bg-orange px-5 text-small font-bold text-navy" data-testid="mirror-capture">📸 Photo लो</button>
          </div>
          {msg && <p role="status" className="mt-3 rounded-2xl bg-white/[0.06] px-4 py-3 text-small">{msg}</p>}
        </>
      )}

      {!card && (
        <Link href="/daily/style/" className="mt-6 block rounded-2xl border border-dashed border-orange/50 p-4 text-small">👗 अपना style card भरो (1 मिनट), तो Mirror बताएगा कि कौन से रंग आप पर सबसे अच्छे लगेंगे।</Link>
      )}
      <p className="mt-6 text-tiny text-white/60">ये आम styling सुझाव हैं। जो रंग आपको अच्छा लगे, वही सबसे सुंदर है। 💛</p>
    </AppShell>
  );
}
