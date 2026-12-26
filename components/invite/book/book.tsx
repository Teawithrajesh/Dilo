"use client";

import "./book.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { startMusic, tuneOf, type MusicId, type MusicState, type Player } from "@/lib/invite/music";
import { deviceKey, passReplyId, saveReply, type GuestReply } from "@/lib/invite/publish";
import type { Invitation } from "@/lib/invite/types";

// Shared parts of the "book" designs (pages you swipe through): the Wedding Passport and Shaadi Express.
// One place for page turning, music, the RSVP form and the footer, so a fix lands in every design.

export type BookProps = {
  inv: Invitation; mode?: "full" | "embedded"; startOpen?: boolean; slug?: string;
  pass?: { code: string; name: string; seats: number };
  onReply?: (r: Omit<GuestReply, "id" | "at">, guestKey: string) => Promise<{ ok: true } | { ok: false; error: string }>;
};

export const fmtDate = (iso: string) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }).toUpperCase() : "—");
export const fmtLong = (iso: string) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "");
export const fmtTime = (t: string) => {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Page turning: buttons, dots, swipe (50 px) and arrow keys. */
export function useBook(count: number) {
  const [at, setAt] = useState(0);
  const [dirn, setDirn] = useState<"next" | "prev">("next");
  const x0 = useRef<number | null>(null);
  useEffect(() => { setAt((a) => Math.min(a, Math.max(0, count - 1))); }, [count]);
  const go = (i: number) => { if (i < 0 || i >= count || i === at) return; setDirn(i > at ? "next" : "prev"); setAt(i); };
  const bind = {
    tabIndex: 0,
    onPointerDown: (e: React.PointerEvent) => { x0.current = e.clientX; },
    onPointerUp: (e: React.PointerEvent) => {
      if (x0.current === null) return;
      const dx = e.clientX - x0.current; x0.current = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? at + 1 : at - 1);
    },
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); },
  };
  return { at, dirn, go, bind };
}

/** The music button's real state ("on" only while the phone plays) and a short code when it can't play. */
export type MusicView = { state: MusicState; code: string };
export const musicPlaying = (m: MusicView) => m.state === "on" || m.state === "starting";

/** Background music for a design (starts only after a tap, as browsers require). */
export function useMusic(inv: Invitation, fallback: MusicId) {
  const [music, setMusic] = useState<MusicView>({ state: "off", code: "" });
  const player = useRef<Player | null>(null);
  useEffect(() => () => { player.current?.stop(); player.current = null; setMusic({ state: "off", code: "" }); }, [inv.template, inv.music, inv.musicOff, fallback]);
  const playMusic = (on: boolean) => {
    if (on && !player.current) {
      player.current = startMusic(tuneOf(inv.music, fallback), (state, code = "") => setMusic({ state, code }));
      if (!player.current) setMusic({ state: "failed", code: "no-audio" });
    } else player.current?.setMuted(!on);
  };
  return { music, playMusic };
}

/** Said next to the music button when the phone didn't play it (shown, not hidden: the guest can tap again). */
export function MusicNote({ music, className }: { music: MusicView; className: string }) {
  if (music.state !== "blocked" && music.state !== "failed") return null;
  return (
    <span className={className} role="status" data-testid="inv-music-note" lang="hi">
      {music.state === "blocked"
        ? "Browser ने आवाज़ रोक दी। ♪ दबाकर चलाएँ।"
        : `Music नहीं चल सका${music.code ? ` (${music.code})` : ""}। Internet देखकर ♪ फिर से दबाएँ।`}
    </span>
  );
}

export function BookNav({ at, count, go, label }: { at: number; count: number; go: (i: number) => void; label: (i: number) => string }) {
  return (
    <nav className="bk-nav" aria-label="Pages">
      <button type="button" onClick={() => go(at - 1)} disabled={at === 0} data-testid="pp-prev" aria-label="Previous page">‹</button>
      <div className="bk-dots">
        {Array.from({ length: count }, (_, i) => <button key={i} type="button" aria-label={`Page ${i + 1}: ${label(i)}`} aria-current={i === at ? "page" : undefined} onClick={() => go(i)} data-testid="pp-dot" />)}
      </div>
      <button type="button" onClick={() => go(at + 1)} disabled={at === count - 1} data-testid="pp-next" aria-label="Next page">›</button>
    </nav>
  );
}

export function BookFooter({ inv, music, playMusic }: { inv: Invitation; music: MusicView; playMusic: (on: boolean) => void }) {
  const on = musicPlaying(music);
  return (
    <>
      {!inv.musicOff && (
        <>
          <button type="button" className="bk-music" aria-pressed={on} onClick={() => playMusic(!on)} data-testid="inv-music">
            {music.state === "on" ? "♫ Music on" : music.state === "starting" ? "♪ Music…" : "♪ Play music"}
          </button>
          <MusicNote music={music} className="bk-music-note" />
        </>
      )}
      <p className="bk-made">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-logo.png" alt="" width={666} height={705} />Made with DILO Wish
      </p>
    </>
  );
}

/**
 * The RSVP form. Honest by rule: a preview never pretends to send, errors are shown as they are,
 * and `stamp` (the design's "approved/confirmed" mark) appears only after a real save.
 */
export function RsvpForm({ inv, slug, pass, onReply, stamp, answers }: Pick<BookProps, "inv" | "slug" | "pass" | "onReply"> & {
  stamp: ReactNode; answers?: [GuestReply["answer"], string][];
}) {
  const [answer, setAnswer] = useState<GuestReply["answer"] | null>(null);
  const [guests, setGuests] = useState(1);
  const [which, setWhich] = useState<Record<string, boolean>>({});
  const [name, setName] = useState(pass?.name ?? "");
  const [msg, setMsg] = useState("");
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<"" | "sent" | "preview" | "error" | "name">("");
  const [err, setErr] = useState("");
  const opts = answers ?? [["yes", "🎉 Attending · आऊँगा"], ["maybe", "🤔 Maybe · शायद"], ["no", "🙏 Can't come · नहीं"]];

  const send = async () => {
    if (trap || sending || !answer) return;
    if (!name.trim()) { setSent("name"); return; }
    if (!slug) { setSent("preview"); return; }
    const reply = {
      name: name.trim().slice(0, 60), answer, guests: answer === "no" ? 0 : guests,
      events: inv.events.filter((e) => which[e.id]).map((e) => e.name), message: msg.trim().slice(0, 200),
    };
    if (onReply) {
      setSending(true);
      const r = await onReply(reply, deviceKey());
      setSending(false);
      setErr(r.ok ? "" : r.error); setSent(r.ok ? "sent" : "error");
      return;
    }
    setSent(saveReply(slug, reply, pass ? passReplyId(pass.code) : deviceKey()) ? "sent" : "error");
  };

  return (
    <>
      {sent === "sent" && stamp}
      <div className="bk-row" role="group" aria-label="RSVP">
        {opts.map(([v, l]) => (
          <button key={v} type="button" className={`bk-answer ${answer === v ? "on" : ""}`} aria-pressed={answer === v} onClick={() => { setAnswer(v); setSent(""); }} data-testid={`pp-rsvp-${v}`}>{l}</button>
        ))}
      </div>
      {answer && answer !== "no" && (
        <>
          <div className="bk-stepper">
            <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="One less guest" disabled={guests <= 1}>−</button>
            <output data-testid="inv-guests" aria-live="polite">{guests}</output>
            <button type="button" onClick={() => setGuests((g) => Math.min(pass?.seats ?? 20, g + 1))} aria-label="One more guest" disabled={guests >= (pass?.seats ?? 20)}>+</button>
          </div>
          {inv.events.length > 1 && (
            <div className="bk-which">
              {inv.events.map((e) => (
                <label key={e.id}><input type="checkbox" checked={!!which[e.id]} onChange={(x) => setWhich((w) => ({ ...w, [e.id]: x.target.checked }))} data-testid="inv-which" /> {e.name || "Function"}</label>
              ))}
            </div>
          )}
        </>
      )}
      {answer && (
        <div className="bk-form">
          <label>Your name · आपका नाम<input value={name} maxLength={60} autoComplete="name" onChange={(e) => { setName(e.target.value); setSent(""); }} data-testid="inv-rsvp-name" /></label>
          <label>A message <small>(optional)</small><textarea rows={2} maxLength={200} value={msg} onChange={(e) => setMsg(e.target.value)} data-testid="inv-rsvp-msg" /></label>
          <input className="inv-trap" tabIndex={-1} aria-hidden autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
          <button type="button" className="bk-btn" onClick={() => void send()} disabled={sending} aria-busy={sending} data-testid="inv-rsvp-send">{sending ? "Sending…" : sent === "sent" ? "✓ Update my reply" : "Send my reply · भेजें"}</button>
        </div>
      )}
      <p className="bk-small" role="status" data-testid="inv-rsvp-status">
        {sent === "sent" ? "Sent to the family. धन्यवाद! Sending again updates your reply." : sent === "preview" ? "This is a preview, so nothing was sent." : sent === "error" ? (err || "Couldn't send. Please try again.") : sent === "name" ? "Please write your name." : ""}
      </p>
      <p className="bk-small">{slug ? "Only the family sees your reply." : "Preview only: RSVP replies are not sent yet."}</p>
    </>
  );
}

/** Saves a canvas picture: Web Share with the file when the phone can, else a download. */
export function savePicture(dataUrl: string, fileName: string, title: string) {
  const download = () => { const a = document.createElement("a"); a.href = dataUrl; a.download = fileName.replace(/[^\w.-]+/g, "-"); a.click(); };
  return {
    download,
    share: async () => {
      try {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], fileName.replace(/[^\w.-]+/g, "-"), { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title }); return; }
      } catch { /* fall back to the download below */ }
      download();
    },
  };
}
