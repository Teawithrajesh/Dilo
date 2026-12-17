"use client";

import "./chat.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { BookFooter, fmtDate, fmtLong, fmtTime, reducedMotion, RsvpForm, useMusic, type BookProps } from "@/components/invite/book/book";
import { chatScript, typingTime, type ChatItem } from "@/lib/invite/chat";
import { directionsLink } from "@/lib/invite/drafts";
import { paletteFor, templateById } from "@/lib/invite/templates";

// Love Story Chat: the invitation plays as a chat between the couple. A lock-screen notification opens
// the chat; messages arrive one by one with "typing…"; tap to go faster or "Show all". The RSVP is a reply
// at the end, and the couple's thank-you bubble appears only after a real save. DILO navy/ivory colours,
// never a chat app's look or name. Styles: ./chat.css; shared parts: ../book.

function Avatar({ name, photo }: { name: string; photo?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return photo ? <img className="ch-av" src={photo} alt="" /> : <span className="ch-av" aria-hidden>{(name[0] || "?").toUpperCase()}</span>;
}

export function ChatRenderer({ inv, mode = "full", startOpen = false, slug, pass, onReply }: BookProps) {
  const t = templateById(inv.template)!;
  const p = paletteFor(t, inv.palette);
  const occasion = t.occasion === "engagement" ? "engagement" : "wedding";
  const showRsvp = t.sections.includes("rsvp") && !inv.rsvpOff;
  const items = useMemo(() => chatScript(inv, occasion, pass?.name), [inv, occasion, pass?.name]);
  const [opened, setOpened] = useState(startOpen);
  const [shown, setShown] = useState(startOpen ? items.length : 0);
  const { music, playMusic } = useMusic(inv, t.music);
  const body = useRef<HTMLDivElement | null>(null);
  const done = shown >= items.length;
  const typing = opened && !done && items[shown].from !== "sys";

  // Play: each message "types" for a moment, then appears.
  useEffect(() => {
    if (!opened || done) return;
    const id = window.setTimeout(() => setShown((s) => s + 1), typingTime(items[shown]));
    return () => window.clearTimeout(id);
  }, [opened, done, shown, items]);
  // Keep the newest message in view (inside the chat only, never the page around it).
  useEffect(() => {
    const el = body.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? "auto" : "smooth" });
  }, [shown, opened]);

  const open = (all = false) => {
    setOpened(true);
    if (all || reducedMotion()) setShown(items.length);
    if (mode === "full" && !inv.musicOff) playMusic(true);
  };
  const A = inv.nameA || "—", B = inv.nameB || "—";
  const dir = directionsLink(inv);
  const style = {
    "--ch-bg": p.bg, "--ch-paper": p.paper, "--ch-ink": p.ink, "--ch-muted": p.muted, "--ch-accent": p.accent, "--ch-gold": p.gold,
    "--ch-cover": p.coverBg, "--ch-cover-ink": p.coverInk, "--ch-btn": p.button, "--ch-btn-ink": p.buttonInk,
    "--bk-paper": p.paper, "--bk-ink": p.ink, "--bk-muted": p.muted, "--bk-accent": p.accent, "--bk-gold": p.gold, "--bk-btn": p.button, "--bk-btn-ink": p.buttonInk,
  } as React.CSSProperties;

  const bubble = (it: ChatItem, i: number) => {
    const who = it.from === "a" ? A : B;
    if (it.from === "sys" && it.kind === "text") return <li key={i} className="ch-sys" data-testid="ch-msg">{it.text}</li>;
    let inner: React.ReactNode = null;
    if (it.kind === "text") inner = <p>{it.text}</p>;
    if (it.kind === "photo") inner = <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={it.photo} alt={it.text || "Our story"} />{it.text && <p>{it.text}</p>}</>;
    if (it.kind === "date") inner = (
      <div className="ch-card ch-date" data-testid="ch-date">
        <small>Save the date · तारीख़ याद रखें</small>
        <b>{fmtLong(inv.date) || "—"}</b>
        {inv.time && <span>{fmtTime(inv.time)}</span>}
      </div>
    );
    if (it.kind === "event") {
      const e = inv.events[it.index];
      inner = (
        <div className="ch-card" data-testid="ch-event">
          <small>Event · {it.index + 1}/{inv.events.length}</small>
          <b>{e.name || "Function"}</b>
          <span>📅 {fmtDate(e.date)} · {fmtTime(e.time)}{e.endTime ? ` – ${fmtTime(e.endTime)}` : ""}</span>
          <span>📍 {e.place || inv.venueName || "—"}</span>
          {e.dress && <span>👗 {e.dress}</span>}
        </div>
      );
    }
    if (it.kind === "venue") inner = (
      <div className="ch-card" data-testid="ch-venue">
        <small>Location · जगह</small>
        <b data-testid="pp-venue">{inv.venueName}</b>
        {inv.venueAddress && <span>{inv.venueAddress}</span>}
        {dir && <a className="bk-btn" href={dir} target="_blank" rel="noopener noreferrer" data-testid="pp-directions">📍 Get directions</a>}
      </div>
    );
    return (
      <li key={i} className={`ch-msg ch-${it.from}`} data-testid="ch-msg">
        <span className="ch-who">{who}</span>
        <div className="ch-bubble">{inner}</div>
      </li>
    );
  };

  return (
    <div className={`ch ch--${mode}`} style={style} data-testid="invitation" data-template={t.id}>
      {!opened && (
        <div className="ch-lock">
          <p className="ch-clock" aria-hidden>{fmtTime(inv.time || "19:00").replace(/ (AM|PM)$/, "")}</p>
          <p className="ch-lockdate">{fmtLong(inv.date)}</p>
          <div className="ch-note inv-cover-in" data-testid="inv-cover" data-cover="chat">
            <div className="ch-note-top">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/dilo-logo.png" alt="" width={666} height={705} /><span>DILO Wish · now</span>
            </div>
            <h1 className="ch-note-names" data-testid="inv-names">{A} <span>❤</span> {B}</h1>
            <p className="ch-note-text">{pass ? `${pass.name}, you have a new invitation 💌` : "You have a new invitation 💌"}</p>
            <p className="ch-note-sub">{occasion === "wedding" ? "We have some big news… 💍" : "Guess what happened… 💍"}</p>
          </div>
          <button type="button" className="ch-open" onClick={() => open()} data-testid="inv-open">Open chat · चैट खोलिए</button>
          <button type="button" className="ch-skip" onClick={() => open(true)} data-testid="inv-skip">Skip ›<span className="sr-only"> the chat animation and show everything</span></button>
        </div>
      )}

      {opened && (
        <div className="ch-app inv-page">
          <header className="ch-head">
            <span className="ch-avs"><Avatar name={A} photo={inv.photoA} /><Avatar name={B} photo={inv.photoB} /></span>
            <span className="ch-title"><b>{A} ❤ {B}</b><small data-testid="ch-status" aria-live="polite">{typing ? "typing…" : "online"}</small></span>
            {!done
              ? <button type="button" className="ch-all" onClick={() => setShown(items.length)} data-testid="ch-show-all">Show all ⏩</button>
              : <button type="button" className="ch-all" onClick={() => setShown(0)} data-testid="ch-replay">Replay ↺</button>}
          </header>
          <div className="ch-body" ref={body} data-testid="ch-body" onClick={() => !done && setShown((s) => Math.min(items.length, s + 1))}>
            <ol className="ch-list" aria-live="polite">
              {items.slice(0, shown).map(bubble)}
              {typing && <li className={`ch-msg ch-${items[shown].from}`} aria-hidden><div className="ch-bubble ch-typing" data-testid="ch-typing"><i /><i /><i /></div></li>}
              {done && showRsvp && (
                <li className="ch-msg ch-guest" data-testid="inv-rsvp">
                  <span className="ch-who">Your reply · आपका जवाब</span>
                  <div className="ch-bubble ch-reply">
                    <RsvpForm inv={inv} slug={slug} pass={pass} onReply={onReply}
                      answers={[["yes", "🎉 I'm coming · आऊँगा"], ["maybe", "🤔 Maybe · शायद"], ["no", "🙏 Can't come · नहीं"]]}
                      stamp={<p className="ch-thanks" data-testid="ch-thanks">{A} & {B}: Can&apos;t wait to see you! ❤</p>} />
                  </div>
                </li>
              )}
            </ol>
          </div>
          <footer className="ch-foot">
            <BookFooter inv={inv} music={music} playMusic={playMusic} />
          </footer>
        </div>
      )}
    </div>
  );
}
