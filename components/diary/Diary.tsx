"use client";

import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "./diary.css";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PageHelp } from "@/components/app/PageHelp";
import { dateEn, dateHi, dayMonthHi, localIso, markStarted, needsFreshPage } from "@/lib/diary/date";
import { photoMessage, shrinkPhoto, sketchUrl } from "@/lib/diary/photo";
import { listen, speechSupported, type SpeechError } from "@/lib/diary/speech";
import { deletePage, loadDiary, persistent, saveBook, savePage } from "@/lib/diary/store";
import {
  COVERS, LANGS, MODES, NAME_MAX, STRENGTHS, STYLES, TEXT_MAX, newPage,
  type DiaryBook, type DiaryPage,
} from "@/lib/diary/types";

// My Diary, Step 1 (founder, 26 Dec 2026: "अब डायरी पर काम शुरू करो"): a closed cover with the person's name opens to
// dated pages. Speak (the phone's own speech) or type; one photo per page, as it is or as a colour / B&W sketch.
// Saved on this phone only; the account copy comes in Step 4. Nothing here records audio or uploads anything.

const SPEECH_MSG: Record<SpeechError, string> = {
  unsupported: "इस browser में बोलकर लिखना नहीं चलता। नीचे type करें, या keyboard का 🎤 दबाकर बोलें।",
  denied: "Mic की इजाज़त नहीं मिली। Browser की settings में इस site के लिए mic चालू करें, या keyboard का 🎤 दबाकर बोलें।",
  "no-mic": "Mic नहीं मिला। Phone का mic चालू है?",
  network: "बोलकर लिखने के लिए internet चाहिए।",
  failed: "बोलकर लिखना शुरू नहीं हो सका। Keyboard का 🎤 इस्तेमाल करें।",
};
const PUNCT: [string, string][] = [["।", "।"], [",", ","], ["?", "?"], ["!", "!"], ["\n", "नई लाइन ↵"]];
const pill = (on: boolean) =>
  `inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-small font-bold transition ${on ? "border-[#ffb000] bg-[#ffb000]/15 text-white" : "border-white/20 bg-white/[0.04] text-white/85 hover:bg-white/10"}`;
const label = "mb-2 mt-5 block text-small font-extrabold text-[#ffd56a]";

function Choice<T extends string | number>({ id, title, items, value, onPick }: { id: string; title: string; items: { id: T; label: string }[]; value: T; onPick: (v: T) => void }) {
  return (
    <>
      <span className={label} id={id}>{title}</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby={id}>
        {items.map((it) => (
          <button key={String(it.id)} type="button" role="radio" aria-checked={value === it.id} className={pill(value === it.id)} onClick={() => onPick(it.id)}>
            {it.label}
          </button>
        ))}
      </div>
    </>
  );
}

function Ornament({ at }: { at: "tl" | "br" }) {
  return (
    <svg className={`dy-orn ${at}`} viewBox="0 0 80 80" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M6 40C6 20 20 6 40 6" /><path d="M12 40c0-15 13-28 28-28" />
      <path d="M22 18c6 2 9 7 8 13-4-1-8-5-8-13z" fill="currentColor" fillOpacity=".25" />
      <path d="M18 22c-2 6-7 9-13 8 1-4 5-8 13-8z" fill="currentColor" fillOpacity=".25" />
      <circle cx="40" cy="6" r="2" fill="currentColor" /><circle cx="6" cy="40" r="2" fill="currentColor" /><circle cx="24" cy="24" r="1.6" fill="currentColor" />
    </svg>
  );
}

export function Diary({ owner }: { owner: string }) {
  const [book, setBook] = useState<DiaryBook | null>(null);
  const [pages, setPages] = useState<DiaryPage[]>([]);
  const [cur, setCurState] = useState(0);
  const [view, setView] = useState<"cover" | "book">("cover");
  const [opening, setOpening] = useState(false);
  const [kept, setKept] = useState<boolean | null>(null);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [status, setStatus] = useState<{ text: string; err?: boolean }>({ text: "" });
  const [interim, setInterim] = useState("");
  const [listening, setListening] = useState(false);
  const [askConsent, setAskConsent] = useState(false);
  const [canSpeak, setCanSpeak] = useState(true);
  const [photo, setPhoto] = useState<{ url: string; shown: string } | null>(null);
  const [delArmed, setDelArmed] = useState(false);
  const [busyPhoto, setBusyPhoto] = useState(false);

  const bookRef = useRef<DiaryBook | null>(null);
  const pagesRef = useRef<DiaryPage[]>([]);
  const curRef = useRef(0);
  const dirty = useRef({ book: false, pages: new Set<string>() });
  const timer = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
  const speechErr = useRef(false);
  const askedPersist = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const swipe = useRef<number | null>(null);

  // ---------- saving (this phone) ----------
  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    const b = bookRef.current, d = dirty.current;
    if (!b || (!d.book && !d.pages.size)) return;
    const ids = [...d.pages];
    const wroteBook = d.book;
    d.pages.clear();
    d.book = false;
    const jobs: Promise<boolean>[] = [];
    if (wroteBook) jobs.push(saveBook(owner, b));
    for (const id of ids) { const p = pagesRef.current.find((x) => x.id === id); if (p) jobs.push(savePage(owner, p)); }
    const ok = (await Promise.all(jobs)).every(Boolean);
    setSaved(ok ? "saved" : "failed");
    if (ok && !askedPersist.current) {
      askedPersist.current = true;
      try { void navigator.storage?.persist?.(); } catch { /* the browser decides */ }
    }
  }, [owner]);

  const apply = useCallback((b: DiaryBook, ps: DiaryPage[], changed: { book?: boolean; page?: string | string[] }) => {
    bookRef.current = b;
    pagesRef.current = ps;
    setBook(b);
    setPages(ps);
    if (changed.book) dirty.current.book = true;
    for (const id of ([] as string[]).concat(changed.page ?? [])) dirty.current.pages.add(id);
    setSaved("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 350);
  }, [flush]);

  const setCur = (i: number) => { curRef.current = i; setCurState(i); setDelArmed(false); };
  const patchBook = (patch: Partial<DiaryBook>) => { if (bookRef.current) apply({ ...bookRef.current, ...patch }, pagesRef.current, { book: true }); };
  const patchPage = (fn: (p: DiaryPage) => DiaryPage) => {
    const ps = [...pagesRef.current];
    const i = curRef.current;
    if (!ps[i] || !bookRef.current) return;
    ps[i] = fn(ps[i]);
    apply(bookRef.current, ps, { page: ps[i].id });
  };

  /** Lands on today's page: a new day (or an empty diary) gets a fresh page; an empty last page is reused. */
  const enterBook = useCallback((b: DiaryBook, ps: DiaryPage[]) => {
    let next = ps, nb = { ...b, opened: true }, added: string | undefined;
    if (!ps.length || needsFreshPage(ps[ps.length - 1])) {
      const np = newPage();
      next = [...ps, np];
      added = np.id;
    }
    nb = { ...nb, order: next.map((p) => p.id) };
    curRef.current = next.length - 1;
    setCurState(next.length - 1);
    apply(nb, next, { book: true, page: added });
    setView("book");
  }, [apply]);

  // ---------- load ----------
  useEffect(() => {
    let on = true;
    setCanSpeak(speechSupported());
    void persistent(owner).then((k) => on && setKept(k));
    void loadDiary(owner).then(({ book: b, pages: ps }) => {
      if (!on) return;
      bookRef.current = b;
      pagesRef.current = ps;
      setBook(b);
      setPages(ps);
      if (b.opened && window.location.hash !== "#cover") enterBook(b, ps);
    });
    return () => { on = false; };
  }, [owner, enterBook]);

  const stopListening = useCallback(() => { stopRef.current?.(); }, []);

  useEffect(() => {
    const onHash = () => { if (window.location.hash === "#cover") { stopListening(); setView("cover"); } };
    const onHide = () => { if (document.visibilityState === "hidden") { stopListening(); void flush(); } };
    const onLeave = () => void flush();
    window.addEventListener("hashchange", onHash);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
      stopListening();
      void flush();
    };
  }, [flush, stopListening]);

  // ---------- the photo on this page (original or a sketch drawn from it) ----------
  const page = pages[cur];
  useEffect(() => {
    let on = true, made: string | null = null;
    const p = page?.photo ?? null;
    if (!p || !page) { setPhoto(null); return; }
    if (page.mode === "original") {
      made = URL.createObjectURL(p);
      setPhoto({ url: made, shown: "original" });
    } else {
      const shown = `${page.mode}-${page.strength}`;
      void sketchUrl(p, page.mode, page.strength)
        .then((u) => on && setPhoto({ url: u, shown }))
        .catch(() => { if (on) { made = URL.createObjectURL(p); setPhoto({ url: made, shown: "original" }); } });
    }
    return () => { on = false; if (made) URL.revokeObjectURL(made); };
  }, [page?.photo, page?.mode, page?.strength]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!book) return <main className="min-h-[calc(100dvh-2rem)] bg-navy" aria-busy="true" />;

  // ---------- actions ----------
  const addWords = (t: string) =>
    patchPage((p) => {
      const sep = !p.text || /\s$/.test(p.text) ? "" : " ";
      return markStarted({ ...p, text: (p.text + sep + t).slice(0, TEXT_MAX) });
    });

  const startListening = () => {
    speechErr.current = false;
    setStatus({ text: "सुन रहे हैं… बोलिए। · Listening…" });
    setListening(true);
    const lang = LANGS.find((l) => l.id === bookRef.current?.lang) ?? LANGS[0];
    stopRef.current = listen(lang.bcp, {
      onInterim: setInterim,
      onFinal: addWords,
      onError: (k) => { speechErr.current = true; setStatus({ text: SPEECH_MSG[k], err: true }); if (k === "unsupported") setCanSpeak(false); },
      onStop: (heard) => {
        stopRef.current = null;
        setListening(false);
        setInterim("");
        if (!speechErr.current) setStatus({ text: heard ? "रुक गया। फिर से बोलने के लिए mic दबाएँ।" : "" });
      },
    });
  };
  const onMic = () => {
    if (listening) { stopListening(); return; }
    if (!book.consent) { setAskConsent(true); return; }
    startListening();
  };

  const openBook = () => {
    stopListening();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOpening(true);
    window.setTimeout(() => {
      setOpening(false);
      if (window.location.hash === "#cover") history.replaceState(null, "", window.location.pathname + window.location.search);
      enterBook(bookRef.current!, pagesRef.current);
      window.scrollTo(0, 0);
    }, reduce ? 0 : 950);
  };
  const toCover = () => { stopListening(); setView("cover"); window.scrollTo(0, 0); };
  const go = (d: number) => {
    const i = curRef.current + d;
    if (i < 0 || i >= pagesRef.current.length) return;
    stopListening();
    setStatus({ text: "" });
    setCur(i);
  };
  const addPage = () => {
    stopListening();
    setStatus({ text: "" });
    const ps = pagesRef.current, last = ps[ps.length - 1];
    if (last && !last.text.trim() && !last.photo) { setCur(ps.length - 1); return; } // an empty page is already waiting
    const np = newPage(), next = [...ps, np];
    apply({ ...bookRef.current!, order: next.map((p) => p.id) }, next, { book: true, page: np.id });
    setCur(next.length - 1);
  };
  const removePage = () => {
    if (!delArmed) { setDelArmed(true); window.setTimeout(() => setDelArmed(false), 4000); return; }
    stopListening();
    const ps = pagesRef.current, gone = ps[curRef.current];
    let next = ps.filter((p) => p.id !== gone.id);
    let added: string | undefined;
    if (!next.length) { const np = newPage(); next = [np]; added = np.id; }
    dirty.current.pages.delete(gone.id);
    void deletePage(owner, gone.id);
    const i = Math.min(curRef.current, next.length - 1);
    apply({ ...bookRef.current!, order: next.map((p) => p.id) }, next, { book: true, page: added });
    setCur(i);
    setStatus({ text: "पन्ना मिटा दिया।" });
  };
  const onPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target, f = input.files?.[0];
    if (!f) return;
    setBusyPhoto(true);
    setStatus({ text: "फ़ोटो खुल रही है…" });
    try {
      const blob = await shrinkPhoto(f, () => setStatus({ text: "HEIC फ़ोटो को इसी phone पर JPEG में बदल रहे हैं… कुछ सेकंड लगेंगे।" }));
      patchPage((p) => markStarted({ ...p, photo: blob }));
      setStatus({ text: "" });
    } catch (err) {
      setStatus({ text: photoMessage(err, f), err: true });
    } finally {
      input.value = "";
      setBusyPhoto(false);
    }
  };

  const today = localIso(new Date());
  const year = String(new Date().getFullYear());
  const name = book.name.trim() || "मेरी डायरी";
  const saveLine = kept === false
    ? { text: "यह browser पन्ने याद नहीं रख पा रहा (शायद private mode)। Page बंद करते ही पन्ने मिट जाएँगे।", err: true }
    : saved === "failed" ? { text: "Save नहीं हो सका (phone में जगह कम है?)। नए बदलाव page बंद करने पर मिट सकते हैं।", err: true }
    : saved === "saving" ? { text: "Save हो रहा है…" }
    : saved === "saved" ? { text: "✓ इसी phone पर save हुआ · Saved on this phone" }
    : { text: "" };

  // ---------- frame ----------
  const frame = (children: React.ReactNode) => (
    <div className="min-h-[calc(100dvh-2rem)] bg-navy pb-16 text-white">
      <header className="sticky top-8 z-40 border-b border-white/10 bg-navy/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-heading font-bold">मेरी डायरी</span>
            <span className="text-small text-white/70">My Diary</span>
          </span>
          <Link href="/home/" className="inline-flex min-h-11 items-center text-small font-semibold text-white/80">← DILO</Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-6" data-testid="diary" data-view={view}>
        <PageHelp className="mx-auto mb-6 max-w-2xl" />
        {children}
      </main>
    </div>
  );

  if (view === "cover") {
    return frame(
      <section aria-label="डायरी का कवर · Diary cover" className="grid justify-items-center gap-7" data-testid="diary-cover">
        <div className="dy-stage">
          <div className={`dy-book ${opening ? "opening" : ""}`}>
            <div className="dy-inside" aria-hidden />
            <div className="dy-cover" data-cover={book.cover}>
              <p className="dy-kicker">मेरी डायरी · MY DIARY</p>
              <p className="dy-name" data-testid="diary-cover-name">{name}</p>
              <p className="dy-year">{year}</p>
              <p className="dy-site">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} />dilowish.com
              </p>
            </div>
            <div className="dy-spine" aria-hidden />
          </div>
        </div>
        <div className="w-full max-w-md">
          <label className={label} htmlFor="diary-name">डायरी पर नाम · Name on the diary</label>
          <input id="diary-name" data-testid="diary-name" maxLength={NAME_MAX} autoComplete="off" placeholder="जैसे: राजेश की डायरी" value={book.name}
            onChange={(e) => patchBook({ name: e.target.value.slice(0, NAME_MAX) })}
            className="min-h-12 w-full rounded-2xl border border-white/20 bg-white/[0.05] px-4 text-body outline-none focus:border-[#ffb000]" />
          <Choice id="diary-cover-label" title="कवर · Cover" items={COVERS} value={book.cover} onPick={(v) => patchBook({ cover: v })} />
          <button type="button" onClick={openBook} disabled={opening} data-testid="diary-open"
            className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-gradient-to-r from-[#ffd56a] via-[#ffb000] to-[#ff8a00] px-6 font-display text-body font-extrabold text-navy shadow-[0_14px_36px_-16px_#ffb000b3]">
            डायरी खोलें · Open the diary
          </button>
          <p className="mt-4 text-center text-small text-white/70">आपकी डायरी अभी सिर्फ़ इसी phone पर रहती है। · Kept on this phone.</p>
        </div>
      </section>,
    );
  }

  const p = page ?? pages[pages.length - 1];
  const editedNote = p.edited ? ` · बदला गया ${dayMonthHi(p.edited)}` : "";
  return frame(
    <section aria-label="डायरी के पन्ने · Diary pages" data-testid="diary-book">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={toCover} className={pill(false)} data-testid="diary-to-cover">← कवर · Cover</button>
        <div className="flex items-center gap-2 font-bold">
          <button type="button" onClick={() => go(-1)} disabled={cur === 0} aria-label="पिछला पन्ना · Previous page" className={`${pill(false)} min-w-11 disabled:opacity-40`} data-testid="diary-prev">‹</button>
          <span aria-live="polite" data-testid="diary-pageno">{cur + 1} / {pages.length}</span>
          <button type="button" onClick={() => go(1)} disabled={cur === pages.length - 1} aria-label="अगला पन्ना · Next page" className={`${pill(false)} min-w-11 disabled:opacity-40`} data-testid="diary-next">›</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className="lg:sticky lg:top-24">
          <article className="dy-page" data-style={book.style} aria-label={`डायरी का पन्ना ${cur + 1}`} data-testid="diary-page"
            onPointerDown={(e) => { swipe.current = e.clientX; }}
            onPointerUp={(e) => { const s = swipe.current; swipe.current = null; if (s !== null && Math.abs(e.clientX - s) > 60) go(e.clientX < s ? 1 : -1); }}>
            <Ornament at="tl" /><Ornament at="br" />
            <div className={`dy-date ${p.day ? "" : "soon"}`} data-testid="diary-date">
              {dateHi(p.day ?? today)}
              <small>{p.day ? `${dateEn(p.day)}${editedNote}` : "लिखना शुरू करते ही आज की तारीख़ अपने-आप लग जाएगी"}</small>
            </div>
            {p.photo && photo && (
              <figure className="dy-photo" data-testid="diary-photo" data-mode={p.mode}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} data-shown={photo.shown} alt={photo.shown === "original" ? "इस पन्ने की फ़ोटो" : "इस पन्ने की फ़ोटो, स्केच जैसी"} />
              </figure>
            )}
            <div className="dy-text" data-testid="diary-text">
              {!p.text && !interim ? <span className="hint">आज क्या हुआ? Mic दबाकर बोलिए, या नीचे लिखिए…</span> : (
                <>{p.text}{interim && <span className="interim">{(p.text ? " " : "") + interim}</span>}</>
              )}
            </div>
            <div className="dy-foot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/dilo-logo.png" alt="" width={666} height={705} />
              <span>dilowish.com</span>
              <span className="num">पन्ना {cur + 1}</span>
            </div>
          </article>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 sm:p-5" data-testid="diary-controls">
          <Choice id="diary-lang-label" title="आप किस भाषा में बोलेंगे? · Language" items={LANGS} value={book.lang}
            onPick={(v) => { stopListening(); patchBook({ lang: v }); }} />

          {askConsent && (
            <div className="mt-4 rounded-2xl border border-[#ffb000]/40 bg-[#ffb000]/10 p-4 text-small" data-testid="diary-consent">
              <p>बोलने पर आपका phone या browser आपकी आवाज़ अपनी speech service (जैसे Google) को भेज सकता है, ताकि शब्द बन सकें। DILO खुद आवाज़ न record करता है, न रखता है।</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[#ffb000] px-5 font-bold text-navy" data-testid="diary-consent-yes"
                  onClick={() => { setAskConsent(false); patchBook({ consent: true }); startListening(); }}>ठीक है, शुरू करें</button>
                <button type="button" className={pill(false)} onClick={() => { setAskConsent(false); document.getElementById("diary-words")?.focus(); }}>नहीं, मैं type करूँगा</button>
              </div>
            </div>
          )}

          {canSpeak ? (
            <button type="button" onClick={onMic} aria-pressed={listening} data-testid="diary-mic"
              className={`mt-4 flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl font-display text-heading font-extrabold transition ${listening ? "dy-mic-on bg-gradient-to-r from-[#ff7aa2] to-[#ff4f8f] text-white" : "bg-gradient-to-r from-[#ffd56a] via-[#ffb000] to-[#ff8a00] text-navy shadow-[0_18px_40px_-18px_#ffb000c0]"}`}>
              <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              {listening ? "रुकें · Stop" : "बोलकर लिखें · Speak"}
            </button>
          ) : (
            <p className="mt-4 rounded-2xl border border-white/15 bg-white/[0.05] p-4 text-small text-white/85" data-testid="diary-no-speech">{SPEECH_MSG.unsupported}</p>
          )}
          <p className={`mt-2 min-h-6 text-small ${status.err ? "text-[#ffb3c7]" : "text-white/85"}`} role="status" data-testid="diary-status">{status.text}</p>

          <label className={label} htmlFor="diary-words">पन्ने पर लिखा · Your words <span className="font-semibold text-white/70">(ठीक भी कर सकते हैं)</span></label>
          <textarea id="diary-words" data-testid="diary-words" value={p.text} maxLength={TEXT_MAX} placeholder="यहाँ type करें, या keyboard का 🎤 दबाकर बोलें।"
            onChange={(e) => { const v = e.target.value; patchPage((x) => (v.trim() ? markStarted({ ...x, text: v }) : { ...x, text: v })); }}
            className="min-h-36 w-full resize-y rounded-2xl border border-white/20 bg-white/[0.05] p-3 text-body leading-relaxed outline-none focus:border-[#ffb000]" />
          <div className="mt-2 flex flex-wrap gap-2">
            {PUNCT.map(([ch, l]) => (
              <button key={l} type="button" className={`${pill(false)} min-w-11`} aria-label={ch === "\n" ? "नई लाइन · New line" : undefined}
                onClick={() => patchPage((x) => markStarted({ ...x, text: x.text.replace(/[ \t]+$/, "") + ch + (ch === "\n" ? "" : " ") }))}>{l}</button>
            ))}
          </div>

          <span className={label}>फ़ोटो · Photo <span className="font-semibold text-white/70">(एक पन्ने पर एक)</span></span>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={pill(false)} onClick={() => fileRef.current?.click()} disabled={busyPhoto} data-testid="diary-photo-add">
              {p.photo ? "फ़ोटो बदलें · Change photo" : "फ़ोटो लगाएँ · Add photo"}
            </button>
            {p.photo && (
              <button type="button" className={`${pill(false)} border-[#ff4f8f]/50 text-[#ffc2d4]`} data-testid="diary-photo-remove"
                onClick={() => patchPage((x) => ({ ...x, photo: null, mode: "original" }))}>फ़ोटो हटाएँ</button>
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} data-testid="diary-photo-input" />
          {p.photo && (
            <>
              <Choice id="diary-mode-label" title="फ़ोटो कैसी दिखे? · Photo look" items={MODES} value={p.mode} onPick={(v) => patchPage((x) => ({ ...x, mode: v }))} />
              {p.mode !== "original" && (
                <Choice id="diary-strength-label" title="स्केच कितना गहरा? · Sketch strength" items={STRENGTHS} value={p.strength} onPick={(v) => patchPage((x) => ({ ...x, strength: v }))} />
              )}
              <p className="mt-2 text-tiny text-white/70">स्केच जैसा effect आपके phone पर ही बनता है। असली फ़ोटो साथ रहती है, कभी भी वापस बदलें।</p>
            </>
          )}

          <Choice id="diary-style-label" title="पन्नों का design · Page design" items={STYLES} value={book.style} onPick={(v) => patchBook({ style: v })} />

          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={addPage} data-testid="diary-new"
              className="inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-[#ffd56a] via-[#ffb000] to-[#ff8a00] px-5 font-display font-extrabold text-navy">+ नया पन्ना · New page</button>
            <button type="button" onClick={removePage} data-testid="diary-delete" className={`${pill(false)} border-[#ff4f8f]/50 text-[#ffc2d4]`}>
              {delArmed ? "पक्का? फिर से दबाएँ" : "यह पन्ना मिटाएँ"}
            </button>
          </div>
          <p className={`mt-3 min-h-6 text-small ${saveLine.err ? "text-[#ffb3c7]" : "text-white/85"}`} data-testid="diary-saved">{saveLine.text}</p>
          <p className="mt-1 text-tiny text-white/70">
            अभी डायरी सिर्फ़ इसी phone के इसी browser में रहती है। Account में save होना अगले कदम में आएगा। Browser का data साफ़ करने पर पन्ने मिट जाएँगे।
          </p>
        </div>
      </div>
    </section>,
  );
}
