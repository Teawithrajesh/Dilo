"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { todayIso } from "@/lib/calendar";
import { readPhoto } from "@/lib/diary/hand/client";
import { TEST_LINES } from "@/lib/diary/hand/font";
import { sheetSvg } from "@/lib/diary/hand/printsheet";
import { derive, type Found, type Problem } from "@/lib/diary/hand/read";
import { samplePage, type SampleKind } from "@/lib/diary/hand/sample";
import { DERIVED, ENGLISH_ROWS, HINDI_ROWS, itemFor, labelOf, type Choice, type Item } from "@/lib/diary/hand/sheet";
import { clearSet, loadSet, saveSet } from "@/lib/diary/hand/store";
import { setBytes, type Glyph, type HandSet } from "@/lib/diary/hand/types";
import { FingerPad } from "./FingerPad";
import { GlyphView, HandText } from "./HandText";

// My Diary, Step 1: the hidden handwriting test page (go / no-go). Demo only: everything stays on this phone.
// Way A = photo of a guided page, Way B = finger. Review is required before anything is saved.

type Entry = { glyph: Glyph; crop?: string };
type Stage = "start" | "write" | "busy" | "review" | "saved";

const pages = (c: Choice): { title: string; rows: Item[][] }[] =>
  c === "deva" ? [{ title: "Hindi · हिंदी", rows: HINDI_ROWS }] : c === "latn" ? [{ title: "English", rows: ENGLISH_ROWS }]
    : [{ title: "Hindi · हिंदी", rows: HINDI_ROWS }, { title: "English", rows: ENGLISH_ROWS }];

const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-small font-semibold transition active:scale-[0.98] disabled:opacity-40";
const gold = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ffd56a] via-gold to-orange px-5 font-display text-small font-extrabold text-navy shadow-[0_15px_40px_-16px_rgba(255,176,0,0.7)] transition active:scale-[0.98] disabled:opacity-40";
const card = "rounded-3xl border border-white/10 bg-white/[0.04] p-4 sm:p-5";

function message(p: Problem): string {
  switch (p.code) {
    case "dark": return "फ़ोटो बहुत अँधेरी है · Too dark. Go near a window or turn on a light.";
    case "light": return "लिखावट बहुत हल्की है · The writing is too light. Use a dark pen.";
    case "blur": return "फ़ोटो धुँधली है · The photo is blurred. Hold the phone still and tap to focus.";
    case "empty": return "पेज पर लिखावट नहीं मिली · No writing found on the page.";
    case "cut": return "पूरा पेज फ़ोटो में लें · Fit the whole page in the photo.";
    case "rows": return `हमें ${p.found} लाइनें मिलीं, ${p.want} चाहिए · We found ${p.found} rows, we expected ${p.want}. Leave an empty line between rows.`;
    case "count": return `लाइन ${p.row + 1} में ${p.found} अक्षर मिले, ${p.want} चाहिए · Row ${p.row + 1} has ${p.found} letters, we expected ${p.want}. Write that row again, or draw those letters with your finger below.`;
  }
}

function cropUrl(c: Found["crop"]): string | undefined {
  if (!c) return undefined;
  const cv = document.createElement("canvas"); cv.width = c.w; cv.height = c.h;
  const x = cv.getContext("2d")!, im = x.createImageData(c.w, c.h);
  for (let i = 0; i < c.w * c.h; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = c.px[i]; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0);
  return cv.toDataURL("image/png");
}

const median = (a: number[]) => { const s = [...a].sort((p, q) => p - q); return s.length ? s[s.length >> 1] : 0; };

export function HandTest() {
  const [stage, setStage] = useState<Stage>("start");
  const [choice, setChoice] = useState<Choice>("both");
  const [page, setPage] = useState(0);
  const [done, setDone] = useState<number[]>([]);
  const [draft, setDraft] = useState<Record<string, Entry>>({});
  const [problems, setProblems] = useState<Problem[]>([]);
  const [info, setInfo] = useState("");
  const [pens, setPens] = useState<number[]>([]);
  const [own, setOwn] = useState(false);
  const [saved, setSaved] = useState<HandSet | null>(null);
  const [saveError, setSaveError] = useState("");
  const [pad, setPad] = useState<{ queue: string[]; i: number } | null>(null);
  const [print, setPrint] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [seedN, setSeedN] = useState(1);
  const [free, setFree] = useState("आज का दिन बहुत अच्छा था। Thank you, Maa!");
  const started = useRef(0);
  const camera = useRef<HTMLInputElement>(null), gallery = useRef<HTMLInputElement>(null);
  const P = pages(choice);

  useEffect(() => {
    const s = loadSet();
    if (s) { setSaved(s); setStage("saved"); }
    // Tests and the sample button: a computer-drawn page (Kalam font), never a real person's writing.
    (window as unknown as { diloHandSample?: unknown }).diloHandSample = (script: "deva" | "latn", kind: SampleKind) => samplePage(script === "deva" ? HINDI_ROWS : ENGLISH_ROWS, kind);
  }, []);

  const allItems = useMemo(() => P.flatMap((p) => p.rows.flat()), [P]);
  // What would be saved now: the person's letters plus the shapes DILO derives from them (shown in review, labelled).
  const made: HandSet = useMemo(() => {
    const own = Object.values(draft).map((e) => e.glyph).filter((g) => g.src !== "dilo");
    return { v: 1, scripts: ["deva", "latn"], pen: 85, slant: 0, made: "", glyphs: [...own, ...derive(own)] };
  }, [draft]);
  const ready = allItems.filter((it) => draft[it.key]).length;
  const penUnits = pens.length ? median(pens) : saved?.pen ?? 85;

  const handle = async (file: Blob | undefined, label: string) => {
    if (!file) return;
    const took = started.current ? Math.round((Date.now() - started.current) / 60000) : 0;
    setStage("busy"); setProblems([]); setInfo("");
    try {
      const r = await readPhoto(file, P[page].rows);
      setProblems(r.problems);
      const next = { ...draft };
      let got = 0;
      r.shapes.forEach((s) => { if (s.glyph) { next[s.key] = { glyph: s.glyph, crop: cropUrl(s.crop) }; got++; } });
      setDraft(next);
      if (r.em) setPens((v) => [...v, (r.pen * 1000) / r.em]);
      if (got) setDone((d) => (d.includes(page) ? d : [...d, page]));
      setInfo(`${label}: ${got} of ${r.shapes.length || P[page].rows.flat().length} letters read in ${(r.ms / 1000).toFixed(1)} s${r.worker ? "" : " (on the page)"}${r.sheet ? " · printed sheet found" : ""}${took && label === "Your photo" ? ` · you took about ${took} min to write it` : ""}.`);
      setStage("review");
    } catch {
      setProblems([]);
      setInfo("This photo could not be opened. Try another photo.");
      setStage("write");
    } finally {
      if (camera.current) camera.current.value = "";
      if (gallery.current) gallery.current.value = "";
    }
  };

  const save = () => {
    const glyphs = Object.values(draft).map((e) => e.glyph).filter((g) => g.src !== "dilo");
    const set: HandSet = {
      v: 1,
      scripts: choice === "both" ? ["deva", "latn"] : [choice],
      pen: Math.round(penUnits),
      slant: 0,
      made: todayIso(),
      glyphs: [...glyphs, ...derive(glyphs)],
    };
    if (!saveSet(set)) { setSaveError("इस फ़ोन पर सेव नहीं हो सका · Could not save on this phone (storage full or blocked). Nothing was saved."); return; }
    setSaveError("");
    setSaved(set);
    // The review is over: drop the photo cut-outs from memory. (The photo itself was never kept.)
    setDraft(Object.fromEntries(Object.entries(draft).map(([k, e]) => [k, { glyph: e.glyph }])));
    setStage("saved");
  };

  // Back to the review with the saved letters (the tick must be given again before saving).
  const editSaved = (set: HandSet) => {
    setDraft(Object.fromEntries(set.glyphs.filter((g) => g.src !== "dilo").map((g) => [g.k, { glyph: g }])));
    setChoice(set.scripts.length === 2 ? "both" : set.scripts[0]);
    setOwn(false); setInfo(""); setProblems([]); setStage("review");
  };

  const openPad = (keys: string[]) => {
    const q = keys.map((k) => DERIVED[k] ?? k).filter((k, i, a) => a.indexOf(k) === i && itemFor(k));
    if (q.length) setPad({ queue: q, i: 0 });
  };

  const swap = (a: string, b: string) => setDraft((d) => {
    const n = { ...d }, x = n[a], y = n[b];
    if (y) n[a] = { ...y, glyph: { ...y.glyph, k: a } }; else delete n[a];
    if (x) n[b] = { ...x, glyph: { ...x.glyph, k: b } }; else delete n[b];
    return n;
  });

  const padItem = pad ? itemFor(pad.queue[pad.i]) : undefined;

  return (
    <div className="min-h-[calc(100dvh-2rem)] bg-navy pb-20 text-white">
      <header className="sticky top-8 z-40 border-b border-white/10 bg-navy/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-heading font-bold">My handwriting</span>
            <span className="text-small text-white/70" lang="hi">मेरी लिखावट</span>
          </span>
          <Link href="/" className="inline-flex min-h-11 items-center text-small font-semibold text-white/80">← DILO</Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-6">
        <p className="rounded-2xl border border-gold/30 bg-gold/10 p-3 text-small">
          <b>Test page (Step 1).</b> Your photo and your letters stay <b>only on this phone</b>. Nothing is uploaded.
          <span lang="hi"> · आपकी फ़ोटो और अक्षर सिर्फ़ इसी फ़ोन पर रहते हैं।</span>
        </p>

        {stage === "start" && (
          <section className={card}>
            <h1 className="font-display text-title font-bold">Write in your own handwriting</h1>
            <p className="mt-2 text-small text-white/80">Write each letter once on paper and take a photo. DILO learns your letters and writes your diary in your handwriting. <span lang="hi">एक बार हर अक्षर लिखें, फ़ोटो लें।</span></p>
            <p className="mt-4 font-semibold" lang="hi">आप ज़्यादातर किसमें लिखते हैं? <span lang="en" className="font-normal text-white/70">· You mostly write in</span></p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Script">
              {([["deva", "हिंदी", "58 letters · ~4 min"], ["latn", "English", "72 letters · ~3½ min"], ["both", "दोनों · Both", "130 · ~7 min"]] as const).map(([k, t, s]) => (
                <button key={k} type="button" role="radio" aria-checked={choice === k} onClick={() => setChoice(k)}
                  className={`min-h-16 rounded-2xl border px-2 py-2 text-center ${choice === k ? "border-gold bg-gold/15" : "border-white/15"}`}>
                  <span className="block font-display font-bold">{t}</span><span className="block text-tiny text-white/70">{s}</span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className={gold} onClick={() => { setPage(0); setStage("write"); started.current = Date.now(); }}>Start · शुरू करें</button>
              <button type="button" className={btn} onClick={() => { setStage("review"); openPad(allItems.map((i) => i.key)); }}>✍️ Draw with finger instead</button>
            </div>
          </section>
        )}

        {stage === "write" && (
          <section className={card} data-testid="write-page">
            <p className="text-tiny font-bold uppercase tracking-wide text-gold">Page {page + 1} of {P.length} · {P[page].title}</p>
            <h2 className="mt-1 font-display text-heading font-bold">Copy these rows on paper · <span lang="hi">ये लाइनें काग़ज़ पर लिखें</span></h2>
            <ol className="mt-3 space-y-2" data-testid="rows">
              {P[page].rows.map((row, r) => (
                <li key={r} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl bg-[#fbfaf6] px-3 py-2 text-navy">
                  <span className="text-tiny font-bold text-slate">{r + 1}</span>
                  {row.map((it) => <span key={it.key} className="text-[1.6rem] leading-tight" lang={it.script === "deva" ? "hi" : "en"}>{it.show}</span>)}
                </li>
              ))}
            </ol>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-small text-white/80">
              <li>Dark pen, plain white paper. <span lang="hi">गहरा पेन, सादा काग़ज़।</span></li>
              <li>A finger&apos;s gap between letters, an empty line between rows. <span lang="hi">अक्षरों के बीच उँगली भर जगह, लाइनों के बीच एक खाली लाइन।</span></li>
              <li>In row {choice === "latn" ? "—" : "5–6"}, write the whole letter (कु, के…); DILO keeps only the mark.</li>
              <li>Good light, the whole page in the photo, phone held straight.</li>
            </ul>
            {info && <p className="mt-3 text-small text-[#ffb3c7]" role="alert">{info}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={gold} onClick={() => camera.current?.click()}>📷 Take photo · फ़ोटो लें</button>
              <button type="button" className={btn} onClick={() => gallery.current?.click()}>🖼️ Choose photo</button>
              <button type="button" className={btn} onClick={async () => handle(await samplePage(P[page].rows, "good"), "Sample page")} data-testid="try-sample">Try a sample page</button>
              <button type="button" className={btn} onClick={() => setPrint(true)}>🖨️ Print A4 sheet (optional)</button>
            </div>
            <input ref={camera} type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Take photo" onChange={(e) => handle(e.target.files?.[0], "Your photo")} />
            <input ref={gallery} type="file" accept="image/*" className="sr-only" aria-label="Choose photo" data-testid="photo-input" onChange={(e) => handle(e.target.files?.[0], "Your photo")} />
            <p className="mt-3 text-tiny text-white/60">The sample page is drawn by the computer in the Kalam font, so you can see how it works. It is not anyone&apos;s real handwriting.</p>
          </section>
        )}

        {stage === "busy" && (
          <section className={card} aria-live="polite">
            <p className="font-display text-heading font-bold">Reading your page… <span lang="hi">पढ़ रहे हैं…</span></p>
            <p className="mt-1 text-small text-white/70">This happens on your phone. Nothing is uploaded.</p>
          </section>
        )}

        {stage === "review" && (
          <section className="space-y-4" data-testid="review">
            {(info || problems.length > 0) && (
              <div className={card}>
                {info && <p className="text-small text-white/80" data-testid="read-info">{info}</p>}
                {problems.length > 0 && (
                  <ul className="mt-2 space-y-1" data-testid="problems">
                    {problems.map((p, i) => <li key={i} className="rounded-xl bg-[#ff4f8f]/15 px-3 py-2 text-small" data-code={p.code}>{message(p)}</li>)}
                  </ul>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={btn} onClick={() => { setStage("write"); started.current = Date.now(); }}>↺ Photo of page {page + 1} again</button>
                  {page + 1 < P.length && <button type="button" className={gold} onClick={() => { setPage(page + 1); setInfo(""); setProblems([]); setStage("write"); started.current = Date.now(); }}>Next: page {page + 2} · {P[page + 1].title} →</button>}
                </div>
              </div>
            )}
            <div className={card}>
              <h2 className="font-display text-heading font-bold">Check your letters · <span lang="hi">अपने अक्षर जाँचें</span></h2>
              <p className="mt-1 text-small text-white/75">Each letter next to its label. Tap one to compare it with your photo, redraw it, swap it with the next one, or remove it. <span data-testid="ready-count">{ready} of {allItems.length} ready</span>.</p>
              {P.map((pg, pi) => (
                <div key={pi} className="mt-4">
                  <p className="text-tiny font-bold uppercase tracking-wide text-gold">{pg.title}{!done.includes(pi) && " · not photographed yet"}</p>
                  {pg.rows.map((row, r) => {
                    const si = row.findIndex((it) => it.key === sel), it = row[si], e = it ? draft[it.key] : undefined, next = row[si + 1];
                    return (
                      <div key={r}>
                        <div className="mt-2 grid grid-cols-5 gap-1.5">
                          {row.map((c) => {
                            const ce = draft[c.key];
                            return (
                              <button key={c.key} type="button" onClick={() => setSel(sel === c.key ? null : c.key)} aria-pressed={sel === c.key}
                                aria-label={`${c.show}: ${ce ? "ready" : "missing"}`} data-testid="cell" data-key={c.key} data-ok={ce ? "1" : "0"}
                                className={`min-h-20 rounded-xl border p-1 text-left ${ce ? "border-white/10 bg-[#fbfaf6] text-navy" : "border-dashed border-white/30"} ${sel === c.key ? "ring-2 ring-gold" : ""}`}>
                                <span className={`block text-tiny font-bold ${ce ? "text-slate" : "text-white/80"}`} lang={c.script === "deva" ? "hi" : "en"}>{c.show}{ce?.glyph.src === "finger" ? " ✍️" : ""}</span>
                                {ce ? <GlyphView g={ce.glyph} className="h-12 w-full text-[#1d2b6b]" /> : <span className="grid h-12 place-items-center text-tiny text-white/70">missing</span>}
                              </button>
                            );
                          })}
                        </div>
                        {it && (
                          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl bg-white/[0.06] p-2" data-testid="cell-actions">
                            <span className="px-2 font-display text-heading font-bold" lang={it.script === "deva" ? "hi" : "en"}>{it.show}</span>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {e?.crop && <img src={e.crop} alt={`Your photo of ${it.show}`} className="h-14 w-auto rounded-lg" />}
                            <button type="button" className={btn} onClick={() => openPad([it.key])}>✍️ {e ? "Redraw" : "Draw"}</button>
                            {e && next && !it.zone && !next.zone && <button type="button" className={btn} onClick={() => { swap(it.key, next.key); setSel(next.key); }}>⇄ Swap with {next.show}</button>}
                            {e && <button type="button" className={btn} onClick={() => setDraft((d) => { const n = { ...d }; delete n[it.key]; return n; })}>✕ Remove</button>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
              {allItems.some((it) => !draft[it.key]) && (
                <button type="button" className={`${btn} mt-4`} onClick={() => openPad(allItems.filter((it) => !draft[it.key]).map((it) => it.key))}>✍️ Draw the missing ones with finger</button>
              )}
              {made.glyphs.some((g) => g.src === "dilo") && (
                <div className="mt-5" data-testid="made-by-dilo">
                  <p className="text-tiny font-bold uppercase tracking-wide text-gold">Made by DILO from your letters</p>
                  <p className="mt-1 text-tiny text-white/70">Not written by you: DILO made these from your letters. Don&apos;t like one? Redraw the letter it comes from.</p>
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {made.glyphs.filter((g) => g.src === "dilo").map((g) => (
                      <button key={g.k} type="button" onClick={() => openPad([g.k])} className="rounded-xl border border-white/10 bg-[#fbfaf6] p-1 text-left text-navy" aria-label={`Made by DILO: ${g.k === "dot" ? "dot" : "chandra"}. Redraw ${labelOf(DERIVED[g.k])}`}>
                        <span className="block text-tiny font-bold text-slate" lang="hi">{g.k === "dot" ? "dot (क़)" : "chandra (कॅ)"} · from {labelOf(DERIVED[g.k])}</span>
                        <GlyphView g={g} className="h-12 w-full text-[#1d2b6b]" />
                        <span className="block text-[0.65rem] font-semibold text-slate">made by DILO</span>
                      </button>
                    ))}
                  </div>
                  {made.glyphs.some((g) => g.k === "स") && made.glyphs.some((g) => g.k === "क") && (
                    <div className="mt-2">
                      <p className="text-tiny text-white/70">Half letters (made by DILO by removing the bar): <span lang="hi">स्कूल · कृष्ण · प्यार</span></p>
                      <HandText text="स्कूल कृष्ण प्यार" set={made} seed="review" width={9000} testId="half-sample" />
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className={card}>
              <label className="flex min-h-11 items-start gap-3 text-small">
                <input type="checkbox" checked={own} onChange={(e) => setOwn(e.target.checked)} className="mt-1 h-5 w-5 accent-[#ffb000]" data-testid="own-tick" />
                <span><span lang="hi">यह मेरी अपनी लिखावट है</span> · This is my own handwriting. <span className="text-white/60">(Only your own: never someone else&apos;s writing or signature.)</span></span>
              </label>
              {saveError && <p className="mt-2 text-small text-[#ffb3c7]" role="alert">{saveError}</p>}
              <button type="button" className={`${gold} mt-3 w-full`} disabled={!own || ready === 0} onClick={save} data-testid="save-letters">These are my letters · सेव करें</button>
              <p className="mt-2 text-tiny text-white/60">Saved only on this phone (demo).</p>
            </div>
          </section>
        )}

        {stage === "saved" && saved && (
          <section className="space-y-4" data-testid="saved">
            <div className={card}>
              <h2 className="font-display text-heading font-bold">Your handwriting · <span lang="hi">आपकी लिखावट</span></h2>
              <p className="mt-1 text-small text-white/75" data-testid="set-info">{saved.glyphs.length} letters · {(setBytes(saved) / 1024).toFixed(0)} KB · only on this phone.</p>
              <p className="mt-3 text-small text-white/80">Step 1 test: do these lines look like your writing, and is every letter there, in order? Tell the team <b>GO</b> or <b>NO-GO</b>.</p>
            </div>
            <div className={card}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold">The 8 test lines</h3>
                <button type="button" className="min-h-11 rounded-full border border-white/15 px-3 text-tiny font-semibold" onClick={() => setSeedN((n) => n + 1)} data-testid="new-seed">Another page (entry {seedN}) ↻</button>
              </div>
              <div className="mt-3 space-y-3">
                {TEST_LINES.map((t) => <HandText key={t} text={t} set={saved} seed={`demo-entry-${seedN}`} onAdd={(k) => { editSaved(saved); openPad(k); }} />)}
              </div>
            </div>
            <div className={card}>
              <label className="block font-display font-bold" htmlFor="free">Type anything · <span lang="hi">कुछ भी लिखें</span></label>
              <textarea id="free" value={free} onChange={(e) => setFree(e.target.value.slice(0, 600))} rows={3} className="mt-2 w-full rounded-2xl border border-white/15 bg-white/5 p-3 text-body text-white" />
              <div className="mt-2"><HandText text={free} set={saved} seed={`demo-entry-${seedN}`} testId="hand-free" /></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => editSaved(saved)}>Change letters</button>
              <button type="button" className={btn} onClick={() => { if (window.confirm("Delete your handwriting from this phone?")) { clearSet(); setSaved(null); setDraft({}); setDone([]); setStage("start"); } }}>Delete my handwriting</button>
            </div>
          </section>
        )}
      </main>

      {pad && padItem && (
        <FingerPad
          item={padItem}
          pen={penUnits}
          progress={pad.queue.length > 1 ? `${pad.i + 1} / ${pad.queue.length}` : undefined}
          onSave={(g) => {
            setDraft((d) => ({ ...d, [padItem.key]: { glyph: g } }));
            if (pad.i + 1 < pad.queue.length) setPad({ ...pad, i: pad.i + 1 }); else setPad(null);
          }}
          onSkip={pad.queue.length > 1 ? () => (pad.i + 1 < pad.queue.length ? setPad({ ...pad, i: pad.i + 1 }) : setPad(null)) : undefined}
          onClose={() => setPad(null)}
        />
      )}

      {print && <PrintSheet rows={P[page].rows} title={`DILO · My handwriting · ${P[page].title} · one letter in each box`} onClose={() => setPrint(false)} />}
    </div>
  );
}

function PrintSheet({ rows, title, onClose }: { rows: Item[][]; title: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] overflow-auto bg-navy/90 p-4 print:static print:bg-white print:p-0" role="dialog" aria-modal="true" aria-label="Printable sheet">
      <style>{`@media print { @page { size: A4; margin: 0 } body * { visibility: hidden !important } .dilo-sheet, .dilo-sheet * { visibility: visible !important } .dilo-sheet { position: absolute; left: 0; top: 0; width: 210mm } }`}</style>
      <div className="mx-auto max-w-md print:hidden">
        <p className="text-small text-white/80">Print on A4, write one letter in each box, then take a photo with all 4 black corners in it. <span lang="hi">चारों काले कोने फ़ोटो में आने चाहिए।</span></p>
        <div className="mt-3 flex gap-2">
          <button type="button" className={gold} onClick={() => window.print()}>🖨️ Print</button>
          <button type="button" className={btn} onClick={onClose}>Close</button>
        </div>
      </div>
      <div className="dilo-sheet mx-auto mt-4 max-w-md bg-white [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: sheetSvg(rows, title) }} />
    </div>
  );
}
