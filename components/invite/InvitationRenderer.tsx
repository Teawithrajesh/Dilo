"use client";

import { useEffect, useRef, useState } from "react";
import { calendarFile, directionsLink, inviteTitle } from "@/lib/invite/drafts";
import { MUSIC, startMusic, type Player } from "@/lib/invite/music";
import { templateById } from "@/lib/invite/templates";
import type { Invitation } from "@/lib/invite/types";

// One renderer for every template. The template config (lib/invite/templates.ts) picks colours,
// the cover style, the reveal style and which sections appear. Styles: app/studio/invite.css.
// "embedded" = inside the builder's phone frame; "full" = the full-screen invitation.

const DAY = { weekday: "long", day: "numeric", month: "long", year: "numeric" } as const;
const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = DAY) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", opts) : "");
const fmtTime = (t: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const lines = (s: string) => s.split("\n").filter(Boolean);
const EVENT_TINTS = ["#f6c431", "#6aa84f", "#7b5ce0", "#b3122d", "#1b2a6b", "#e07a2e", "#2f8f8a"];

function Ornament() {
  return (
    <svg className="inv-ornament" viewBox="0 0 180 18" aria-hidden>
      <path d="M0 9h68M112 9h68" stroke="currentColor" strokeWidth=".8" />
      <path d="M90 1c4 5 4 11 0 16-4-5-4-11 0-16zM76 9c5-4 9-4 14 0-5 4-9 4-14 0zM104 9c-5-4-9-4-14 0 5 4 9 4 14 0z" fill="currentColor" />
      <circle cx="70" cy="9" r="1.6" fill="currentColor" />
      <circle cx="110" cy="9" r="1.6" fill="currentColor" />
    </svg>
  );
}

function Corner({ className }: { className: string }) {
  return (
    <svg className={`inv-corner ${className}`} viewBox="0 0 64 64" aria-hidden>
      <path d="M2 62V22C2 10 10 2 22 2h40" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 62V26c0-10 8-18 18-18h36" fill="none" stroke="currentColor" strokeWidth=".8" opacity=".7" />
      <circle cx="14" cy="14" r="3.2" fill="currentColor" />
    </svg>
  );
}

function Palace() {
  return (
    <svg viewBox="0 0 400 90" aria-hidden className="inv-palace">
      <path d="M0 90V62h40V44l10-10 10 10v18h30V38c0-10 20-26 20-26s20 16 20 26v24h20V30c0-16 40-30 50-30s50 14 50 30v32h20V38c0-10 20-26 20-26s20 16 20 26v24h30V44l10-10 10 10v18h40v28z" fill="currentColor" />
    </svg>
  );
}

function Countdown({ date, time }: { date: string; time: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  if (!date || now === null) return null;
  const target = new Date(`${date}T${time || "00:00"}:00+05:30`).getTime();
  let s = Math.max(0, Math.floor((target - now) / 1000));
  const d = Math.floor(s / 86400); s %= 86400;
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60); s %= 60;
  return (
    <p className="inv-count" data-testid="inv-countdown" aria-label={`${d} days to go`}>
      {[[d, "days"], [h, "hrs"], [m, "min"], [s, "sec"]].map(([v, l]) => (
        <span key={l}>{v}<small>{l}</small></span>
      ))}
    </p>
  );
}

export function InvitationRenderer({ inv, mode = "full", startOpen = false }: { inv: Invitation; mode?: "full" | "embedded"; startOpen?: boolean }) {
  const t = templateById(inv.template);
  const [opened, setOpened] = useState(startOpen);
  const [revealed, setRevealed] = useState(false);
  const [rsvp, setRsvp] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [petalKey, setPetalKey] = useState(0);
  const [drag, setDrag] = useState(0);
  const y0 = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const [music, setMusic] = useState(false);

  // Music: stops when the design changes, music is turned off, or the guest leaves.
  useEffect(() => {
    return () => { player.current?.stop(); player.current = null; setMusic(false); };
  }, [inv.template, inv.musicOff]);

  // Sections fade in as they scroll into view (they are fully visible without JS / with reduced motion).
  // The mark is a data-in attribute, not a class: React rewrites className when a section changes
  // (e.g. "is-revealed" after the mauli is pulled), which used to wipe the mark and hide the date again.
  useEffect(() => {
    const el = root.current;
    if (!el || !opened) return;
    const items = el.querySelectorAll(".inv-rv");
    if (!("IntersectionObserver" in window)) { items.forEach((i) => i.setAttribute("data-in", "")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.setAttribute("data-in", "")), { threshold: 0.15 });
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [opened, inv.template]);

  // Bug of 9 Dec: the invitation opened at the bottom. The full-screen cover is fixed, so a swipe on it
  // scrolled the hidden page underneath (and a page reached from a scrolled-down screen kept that position).
  // Now the page starts at the top, can't scroll while the cover is shown, and opening always lands at the top.
  useEffect(() => {
    if (mode !== "full" || startOpen) return;
    window.scrollTo(0, 0);
    if (opened) return;
    const html = document.documentElement;
    const prev = [html.style.overflow, html.style.overscrollBehavior];
    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    return () => { html.style.overflow = prev[0]; html.style.overscrollBehavior = prev[1]; };
  }, [mode, opened, startOpen]);

  if (!t) return null;
  const p = t.palette;
  const wedding = inv.occasion === "wedding";
  const title = inviteTitle(inv);
  const initials = wedding ? `${(inv.nameA[0] || "").toUpperCase()}${(inv.nameB[0] || "").toUpperCase()}` : (inv.nameA[0] || "").toUpperCase();
  const has = (s: string) => t.sections.includes(s as never);
  const dir = directionsLink(inv);
  const cal = calendarFile(inv, title);

  const playMusic = (on: boolean) => {
    if (on && !player.current) player.current = startMusic(t.music);
    else player.current?.setMuted(!on);
    setMusic(on && !!player.current);
  };
  // The guest's tap that opens the invitation also starts the music (browsers allow sound only after a tap).
  const open = () => {
    if (mode === "full") window.scrollTo(0, 0);
    else root.current?.scrollTo(0, 0);
    setOpened(true); setPetalKey((k) => k + 1); if (mode === "full" && !inv.musicOff) playMusic(true);
  };
  // Only a photo made on the phone (data:image) is shown, never a pasted outside link.
  const photo = inv.photo && /^data:image\/(jpeg|png|webp);base64,/.test(inv.photo) ? inv.photo : "";
  // The design's sample and the builder's live preview show where the photo will go.
  const photoSlot = !photo && (inv.id === "sample" || mode === "embedded");
  const reveal = () => { if (!revealed) { setRevealed(true); setPetalKey((k) => k + 1); } };

  const style = {
    "--inv-bg": p.bg, "--inv-paper": p.paper, "--inv-ink": p.ink, "--inv-muted": p.muted, "--inv-accent": p.accent,
    "--inv-gold": p.gold, "--inv-cover": p.coverBg, "--inv-cover-ink": p.coverInk, "--inv-btn": p.button, "--inv-btn-ink": p.buttonInk,
    "--inv-t1": t.threadColors[0], "--inv-t2": t.threadColors[1],
  } as React.CSSProperties;

  const names = wedding ? (
    <h1 className="inv-names" data-testid="inv-names">{inv.nameA || "—"}<span className="inv-amp">&amp;</span>{inv.nameB || "—"}</h1>
  ) : (
    <h1 className="inv-names" data-testid="inv-names">{inv.nameA || "—"}{inv.age && <span className="inv-age">turns {inv.age}</span>}</h1>
  );

  return (
    <div ref={root} className={`inv inv--${mode} inv--${t.id}`} style={style} data-testid="invitation" data-template={t.id}>
      {/* Falling petals / confetti (decorative). Re-keyed to replay. */}
      {petalKey > 0 && (
        <div key={petalKey} className="inv-petals" aria-hidden>
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, background: t.petals[i % t.petals.length], animationDelay: `${(i % 9) * 0.13}s`, ["--dx" as string]: `${((i * 53) % 120) - 60}px`, ["--r" as string]: `${(i * 97) % 720}deg` }} />
          ))}
        </div>
      )}

      {/* Stage 1–2: cover and opening */}
      {!startOpen && (
        <div className={`inv-cover inv-cover--${t.cover} ${opened ? "is-open" : ""}`} aria-hidden={opened}>
          <div className="inv-frame" />
          <Corner className="c1" /><Corner className="c2" /><Corner className="c3" /><Corner className="c4" />
          {t.cover === "curtain" && (<><div className="inv-curtain l" /><div className="inv-curtain r" /></>)}
          <div className="inv-cover-in">
            <p className="inv-pre">{wedding ? <><span lang="hi">शुभ विवाह</span> · A wedding invitation</> : <>A birthday invitation</>}</p>
            <p className="inv-cover-names">{wedding ? <>{inv.nameA || "—"}<i>&amp;</i>{inv.nameB || "—"}</> : <>{inv.nameA || "—"}{inv.age && <i>{inv.age}</i>}</>}</p>
            {t.cover === "envelope" ? (
              <div className="inv-env">
                <div className="back" /><div className="card">{initials}</div><div className="pocket" /><div className="flap" />
                <button type="button" className="inv-seal" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span aria-hidden>{initials}</span><span className="sr-only">Open the invitation</span>
                </button>
              </div>
            ) : (
              <button type="button" className={`inv-medal ${photo ? "has-photo" : ""}`} onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {photo ? <img src={photo} alt="" aria-hidden /> : <span aria-hidden>{initials}</span>}
                <span className="sr-only">Open the invitation</span>
              </button>
            )}
            <p className="inv-hint"><span lang="hi">{t.cover === "envelope" ? "मुहर दबाकर निमंत्रण खोलें" : "खोलने के लिए tap करें"}</span><small>{t.cover === "envelope" ? "Tap the seal to open" : "Tap to open"}</small></p>
          </div>
        </div>
      )}

      {(opened || startOpen) && !inv.musicOff && (
        <div className="inv-music-wrap">
          <button type="button" className="inv-music" aria-pressed={music} onClick={() => playMusic(!music)} data-testid="inv-music">
            <span aria-hidden>{music ? "♫" : "♪"}</span>
            <span className="inv-music-l">{music ? "Music on" : "Play music"}</span>
            <span className="sr-only">: {MUSIC[t.music].en}</span>
          </button>
        </div>
      )}

      <div className="inv-page">
        {/* Stage 4: main invitation */}
        {has("main") && (
          <section className="inv-sec inv-rv">
            {t.blessing && <p className="inv-blessing" lang="hi">{t.blessing}</p>}
            {photo && (
              <div className="inv-photo" data-testid="inv-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt={wedding ? `${inv.nameA} & ${inv.nameB}` : inv.nameA} />
              </div>
            )}
            {photoSlot && (
              <div className="inv-photo is-empty" data-testid="inv-photo-slot">
                <span aria-hidden>📷</span>
                <small lang="hi">यहाँ आपकी फ़ोटो</small>
              </div>
            )}
            <Ornament />
            <p className="inv-eyebrow">{t.eyebrow}</p>
            {names}
            {inv.hosts && <p className="inv-hosts">{lines(inv.hosts).map((l, i) => <span key={i}>{l}</span>)}</p>}
            {inv.message && <p className="inv-message">{inv.message}</p>}
            <div className="inv-arch"><div><span>{wedding ? `${inv.nameA} & ${inv.nameB}` : inv.nameA}</span><Palace /></div></div>
          </section>
        )}

        {/* Stage 3: pull to reveal the date */}
        {has("reveal") && inv.date && (
          <section className={`inv-sec inv-rv ${revealed ? "is-revealed" : ""}`} data-testid="inv-reveal">
            <p className="inv-eyebrow">Save the date</p>
            <h2 className="inv-h2" lang="hi">{wedding ? "मौली खोलें, तारीख़ देखें" : "धागा खींचें, तारीख़ देखें"}</h2>
            <div className="inv-scroll">
              <div className="rod top" />
              <div className="paper" aria-hidden={!revealed}>
                <p className="day">{fmtDate(inv.date, { weekday: "long" }).toUpperCase()}</p>
                <p className="num">{fmtDate(inv.date, { day: "numeric" })}</p>
                <p className="mon">{fmtDate(inv.date, { month: "long" })}</p>
                <p className="yr">{fmtDate(inv.date, { year: "numeric" })}</p>
                {(inv.time || inv.venueName) && <p className="at">{[fmtTime(inv.time), inv.venueName].filter(Boolean).join(" · ")}</p>}
              </div>
              <div className="rod bot" />
              {!revealed && (
                <button
                  type="button"
                  className="inv-thread"
                  style={{ transform: `translateX(-50%) translateY(${drag}px)` }}
                  onPointerDown={(e) => { y0.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
                  onPointerMove={(e) => { if (y0.current === null) return; const d = Math.max(0, e.clientY - y0.current); setDrag(Math.min(d, 110)); if (d > 80) { y0.current = null; setDrag(0); reveal(); } }}
                  onPointerUp={() => { y0.current = null; setDrag(0); }}
                  onClick={reveal}
                  aria-label="Pull the thread to reveal the date"
                  data-testid="inv-thread"
                >
                  <span className="th" /><span className="knot" /><span className="tassel" />
                </button>
              )}
              {!revealed && <p className="inv-pullhint" lang="hi">धागा नीचे खींचें<small>Pull the thread to reveal</small></p>}
            </div>
            {!revealed && <button type="button" className="inv-pill" onClick={reveal} data-testid="inv-reveal-tap">या यहाँ tap करें · Show the date</button>}
            {revealed && (
              <div className="inv-after">
                <p className="inv-small">See you on {fmtDate(inv.date)}</p>
                <Countdown date={inv.date} time={inv.time} />
                {cal && <a className="inv-pill" href={cal} download={`${title}.ics`}>📅 Add to calendar</a>}
              </div>
            )}
          </section>
        )}

        {/* Stage 5: functions */}
        {has("events") && inv.events.length > 0 && (
          <section className="inv-sec inv-rv">
            <p className="inv-eyebrow">Swipe through the celebrations</p>
            <h2 className="inv-h2" lang="hi">{wedding ? "शादी की रस्में" : "Celebration plan"}</h2>
            <Ornament />
            <div className="inv-cards" data-testid="inv-events" tabIndex={0} role="region" aria-label="Functions">
              {inv.events.map((e, i) => (
                <article key={e.id} className="inv-card" data-testid="inv-event">
                  <div className="top" style={{ background: `linear-gradient(135deg, ${EVENT_TINTS[i % EVENT_TINTS.length]}33, ${EVENT_TINTS[i % EVENT_TINTS.length]})` }}>
                    <span>{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="body">
                    <h3>{e.name || "Function"}</h3>
                    <p className="meta">{[e.date && fmtDate(e.date, { weekday: "short", day: "numeric", month: "short" }), fmtTime(e.time)].filter(Boolean).join(" · ")}{e.place && <><br />{e.place}</>}</p>
                    {e.dress && <p className="dress"><i style={{ background: EVENT_TINTS[i % EVENT_TINTS.length] }} />Dress code: {e.dress}</p>}
                  </div>
                </article>
              ))}
            </div>
            {inv.events.length > 1 && <p className="inv-swipe">‹ Swipe to see every function ›</p>}
          </section>
        )}

        {/* Stage 7: venue */}
        {has("venue") && (inv.venueName || inv.venueAddress) && (
          <section className="inv-sec inv-rv">
            <p className="inv-eyebrow">How to reach</p>
            <div className="inv-venue">
              <div className="pic"><Palace /></div>
              <div className="txt">
                <h3>{inv.venueName}</h3>
                {inv.venueAddress && <p>{inv.venueAddress}</p>}
                <div className="inv-row">
                  {dir && <a className="inv-btn" href={dir} target="_blank" rel="noopener noreferrer">📍 Directions</a>}
                  {inv.venueAddress && (
                    <button type="button" className="inv-btn ghost" onClick={() => { navigator.clipboard?.writeText([inv.venueName, inv.venueAddress].filter(Boolean).join(", ")).catch(() => {}); setCopied(true); }}>
                      {copied ? "✓ Copied" : "Copy address"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* RSVP (Phase 1: stays on this screen only) */}
        {has("rsvp") && (
          <section className="inv-sec inv-rv">
            <p className="inv-eyebrow">RSVP</p>
            <h2 className="inv-h2" lang="hi">क्या आप आएँगे?</h2>
            <div className="inv-rsvp" role="group" aria-label="RSVP">
              {["🎉 हाँ, ज़रूर आऊँगा · Attending", "🤔 शायद · Maybe", "🙏 नहीं आ पाऊँगा · Can't come"].map((l, i) => (
                <button key={l} type="button" aria-pressed={rsvp === i} className={rsvp === i ? "sel" : ""} onClick={() => { setRsvp(i); if (i === 0) setPetalKey((k) => k + 1); }}>{l}</button>
              ))}
            </div>
            <p className="inv-thanks" role="status">{rsvp === null ? "" : ["धन्यवाद! आपका इंतज़ार रहेगा 💛", "ठीक है, बता दीजिएगा 🙂", "कोई बात नहीं, आपकी दुआएँ साथ हैं 🙏"][rsvp]}</p>
            <p className="inv-small">Preview only: RSVP replies are not sent yet.</p>
          </section>
        )}

        {/* Stage 8: closing */}
        {has("closing") && (
          <section className="inv-sec inv-closing inv-rv">
            <Ornament />
            <p className="inv-big">{inv.closing || "We look forward to celebrating with you"}</p>
            {inv.signOff && <p className="inv-small">{inv.signOff}</p>}
            <p className="inv-made">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/dilo-logo.png" alt="" width={666} height={705} />Made with DILO Wish
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
