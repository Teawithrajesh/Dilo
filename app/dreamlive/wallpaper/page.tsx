"use client";

import { useEffect, useRef, useState } from "react";
import { DreamShell } from "@/components/dreamlive/DreamShell";
import { savePicture } from "@/components/invite/book/book";
import { getPhoto, readDreams, useDreams } from "@/lib/dreamlive/store";
import { type Dream } from "@/lib/dreamlive/types";
import { autoWall, DESIGNS, loadWallFonts, phoneSize, renderWall, wallFileName, type DesignId, type Target, type Wall, type WallFields } from "@/lib/dreamlive/render";

// Dream wallpaper: pick one of 10 designs (or Auto), choose what shows, preview the lock and home screen,
// then save a PNG made for this phone's screen. A website can't set the wallpaper itself, so we say how to
// set it from the gallery (the DreamLive Android app does it automatically later, plan step 5).
// Privacy: the amount, "why" and the personal photo are never drawn; the home screen shows title, date and days only.

const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold";
const FIELDS: { k: keyof WallFields; en: string; hi: string }[] = [
  { k: "title", en: "Dream title", hi: "सपने का नाम" },
  { k: "date", en: "Target date", hi: "तारीख" },
  { k: "time", en: "Target time", hi: "समय" },
  { k: "countdown", en: "Days to go", hi: "बाकी दिन" },
  { k: "affirmation", en: "Affirmation", hi: "संकल्प" },
  { k: "progress", en: "Progress bar", hi: "प्रगति" },
  { k: "next", en: "Next step", hi: "अगला कदम" },
];

const loadImg = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

function Thumb({ dream, img, wall, design, on, pick, ready }: { dream: Dream; img: HTMLImageElement | null; wall: Wall; design: (typeof DESIGNS)[number]; on: boolean; pick: () => void; ready: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (c && ready) renderWall(c, 216, 468, dream, img, { ...wall, design: design.id }, "lock");
  }, [dream, img, wall, design.id, ready]);
  return (
    <button type="button" onClick={pick} aria-pressed={on} className={`w-24 shrink-0 rounded-2xl p-1 text-left ${on ? "bg-gradient-to-br from-pink to-orange" : "bg-white/10"}`} data-testid={`dl-design-${design.id}`}>
      <canvas ref={ref} width={216} height={468} className="h-auto w-full rounded-xl bg-black" aria-hidden />
      <span className="block px-1 py-1 text-tiny font-semibold leading-tight">{design.name}</span>
    </button>
  );
}

export default function DreamWallpaper() {
  const { update, error } = useDreams();
  const [dream, setDream] = useState<Dream | null>(null);
  const [missing, setMissing] = useState(false);
  const [wall, setWall] = useState<Wall | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [target, setTarget] = useState<Target>("lock");
  const [fonts, setFonts] = useState(false);
  const [size, setSize] = useState({ w: 1080, h: 2340 });
  const [note, setNote] = useState("");
  const view = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    const d = readDreams().find((x) => x.id === id);
    if (!d) { setMissing(true); return; }
    setDream(d);
    setWall(d.wall?.spec === 1 && DESIGNS.some((x) => x.id === d.wall?.design) ? d.wall : autoWall(d));
    setSize(phoneSize());
    void loadWallFonts().then(() => setFonts(true));
    void getPhoto(d.photo).then((u) => (u ? loadImg(u) : null)).then(setImg);
  }, []);

  // Preview at half the export size: same drawing, so what you see is what you save.
  useEffect(() => {
    const c = view.current?.getContext("2d");
    if (c && dream && wall && fonts) renderWall(c, Math.round(size.w / 2), Math.round(size.h / 2), dream, img, wall, target);
  }, [dream, wall, img, target, fonts, size]);

  if (missing) {
    return <DreamShell back={{ href: "/dreamlive/", label: "← My dreams" }}><p className="rounded-2xl border border-white/15 p-6 text-center" data-testid="dl-missing">This dream isn&apos;t on this phone. <a href="/dreamlive/" className="underline">Back to my dreams</a></p></DreamShell>;
  }
  if (!dream || !wall) return <DreamShell><p aria-busy="true" className="text-white/70">One moment…</p></DreamShell>;

  const set = (p: Partial<Wall>) => { setWall({ ...wall, ...p }); setNote(""); };
  const setField = (k: keyof WallFields, v: boolean) => set({ fields: { ...wall.fields, [k]: v } });
  const photoOnly = Object.values(wall.fields).every((v) => !v);
  const keep = () => { if (update(dream.id, { wall })) setNote("Style saved · सेव हो गया"); };

  const make = (t: Target) => {
    const c = document.createElement("canvas");
    c.width = size.w; c.height = size.h;
    const x = c.getContext("2d");
    if (!x) return null;
    renderWall(x, size.w, size.h, dream, img, wall, t);
    return c.toDataURL("image/png");
  };
  const out = async (t: Target, how: "download" | "share") => {
    const url = make(t);
    if (!url) { setNote("Sorry, this browser couldn't make the picture."); return; }
    update(dream.id, { wall });
    const pic = savePicture(url, wallFileName(dream, t), dream.title);
    if (how === "share") await pic.share(); else pic.download();
    setNote(`${t === "lock" ? "Lock screen" : "Home screen"} picture saved (${size.w} × ${size.h}). Now set it as your wallpaper — steps below.`);
  };

  return (
    <DreamShell back={{ href: "/dreamlive/", label: "← My dreams" }}>
      <h1 className="font-display text-title font-extrabold">Dream wallpaper</h1>
      <p className="mt-1 text-white/85" lang="hi">सपनों का वॉलपेपर — <span className="font-semibold">{dream.title}</span></p>

      <div className="mt-5 flex gap-2" role="group" aria-label="Screen">
        {(["lock", "home"] as const).map((t) => (
          <button key={t} type="button" aria-pressed={target === t} onClick={() => setTarget(t)} className={`${pill} ${target === t ? "bg-white text-navy" : ""}`} data-testid={`dl-target-${t}`}>
            {t === "lock" ? "Lock screen · लॉक" : "Home screen · होम"}
          </button>
        ))}
      </div>

      <div className="relative mx-auto mt-4 w-full max-w-[17rem] overflow-hidden rounded-[2rem] border-4 border-white/20 bg-black" style={{ aspectRatio: `${size.w} / ${size.h}` }}>
        <canvas ref={view} width={Math.round(size.w / 2)} height={Math.round(size.h / 2)} className="block h-full w-full" data-testid="dl-wall-canvas" data-design={wall.design} data-target={target} role="img" aria-label={`${target === "lock" ? "Lock screen" : "Home screen"} wallpaper preview: ${DESIGNS.find((x) => x.id === wall.design)?.name}`} />
        {/* Guides only on screen, never in the PNG: where the clock and the shortcuts / app icons sit. */}
        {target === "lock"
          ? <><div aria-hidden className="pointer-events-none absolute inset-x-0 top-[9%] text-center font-display text-4xl font-light text-white/80 drop-shadow">10:00</div>
              <div aria-hidden className="pointer-events-none absolute inset-x-6 bottom-[4%] flex justify-between text-xl opacity-70"><span>🔦</span><span>📷</span></div></>
          : <div aria-hidden className="pointer-events-none absolute inset-x-4 top-[28%] bottom-[5%] grid grid-cols-4 content-between gap-3 opacity-60">{Array.from({ length: 20 }, (_, i) => <span key={i} className="mx-auto h-8 w-8 rounded-xl bg-white/35" />)}</div>}
      </div>
      <p className="mt-2 text-center text-tiny text-white/60">Clock and icons are shown only to help you check. They aren&apos;t in the picture.</p>

      <section className="mt-6" aria-labelledby="dl-designs">
        <div className="flex items-center justify-between gap-3">
          <h2 id="dl-designs" className="font-display text-heading font-bold">Design · डिज़ाइन</h2>
          <button type="button" className={pill} onClick={() => { setWall({ ...autoWall(dream) }); setNote("Auto layout: the best design and the usual details for this dream."); }} data-testid="dl-auto">✨ Auto</button>
        </div>
        <div className="mt-3 flex gap-3 overflow-x-auto pb-2" data-testid="dl-designs">
          {DESIGNS.map((x) => <Thumb key={x.id} dream={dream} img={img} wall={wall} design={x} on={wall.design === x.id} pick={() => set({ design: x.id as DesignId })} ready={fonts} />)}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="dl-show">
        <h2 id="dl-show" className="font-display text-heading font-bold">What to show · क्या दिखे</h2>
        <label className="mt-3 flex min-h-11 items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-2">
          <input type="checkbox" className="h-5 w-5 accent-pink" checked={photoOnly} onChange={(e) => set({ fields: e.target.checked ? { title: false, date: false, time: false, countdown: false, affirmation: false, progress: false, next: false } : autoWall(dream).fields })} data-testid="dl-privacy" />
          <span><span className="font-semibold">Privacy mode</span> — photo only, no words <span className="text-white/60">· सिर्फ़ फ़ोटो</span></span>
        </label>
        <div className="mt-2 grid grid-cols-2 gap-x-3">
          {FIELDS.map((f) => (
            <label key={f.k} className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="h-5 w-5 accent-pink" checked={wall.fields[f.k]} onChange={(e) => setField(f.k, e.target.checked)} data-testid={`dl-show-${f.k}`} />
              <span className="text-small">{f.en} <span className="text-white/60">· {f.hi}</span></span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-tiny text-white/70" data-testid="dl-private-note">Never on a wallpaper: the estimated amount, your “why” and your personal photo. The home screen shows only the title, date and days to go, because app icons cover the rest.</p>
      </section>

      <section className="mt-6" aria-labelledby="dl-photo-pos">
        <h2 id="dl-photo-pos" className="font-display text-heading font-bold">Photo · फ़ोटो</h2>
        {!dream.photo && <p className="mt-1 text-small text-white/70">No dream photo yet — the design uses a soft colour. <a className="underline" href={`/dreamlive/edit/?id=${dream.id}`}>Add a photo</a></p>}
        {([["focusX", "Left ↔ right", 0, 1, 0.01], ["focusY", "Up ↕ down", 0, 1, 0.01], ["bright", "Brightness", -40, 40, 1]] as const).map(([k, l, min, max, step]) => (
          <label key={k} className="mt-3 block text-small">
            {l}
            <input type="range" min={min} max={max} step={step} value={wall[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} className="mt-1 block w-full accent-pink" data-testid={`dl-${k}`} />
          </label>
        ))}
      </section>

      {(error || note) && <p role="status" className="mt-5 rounded-2xl bg-white/[0.08] px-4 py-3 text-small" data-testid="dl-wall-note">{error || note}</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" className={`${pill} border-transparent bg-gradient-to-r from-pink to-orange font-display text-white`} onClick={() => void out(target, "download")} data-testid="dl-wall-download">⬇ Save {target === "lock" ? "lock" : "home"} picture</button>
        <button type="button" className={`${pill} bg-white text-navy`} onClick={() => void out(target, "share")} data-testid="dl-wall-share">Share / set as wallpaper</button>
        <button type="button" className={pill} onClick={keep} data-testid="dl-wall-save">Save style</button>
      </div>
      <p className="mt-2 text-tiny text-white/60" data-testid="dl-wall-size">Picture size: {size.w} × {size.h} (made for this screen)</p>

      <details className="mt-6 rounded-2xl border border-white/10 p-4" data-testid="dl-howto">
        <summary className="min-h-11 cursor-pointer font-semibold">How do I set it as my wallpaper? · वॉलपेपर कैसे लगाएँ?</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-small text-white/85">
          <li>Tap <span className="font-semibold">Save</span> (or Share). The picture goes to your Downloads / Gallery.</li>
          <li>Open the picture in Gallery or Photos.</li>
          <li>Tap <span className="font-semibold">⋮ → Set as wallpaper</span>, then choose Lock screen or Home screen.</li>
        </ol>
        <p className="mt-2 text-tiny text-white/60">The days-to-go number is fixed in a saved picture. Save a new one now and then, or wait for the DreamLive Android app, which updates it every day.</p>
      </details>
    </DreamShell>
  );
}
