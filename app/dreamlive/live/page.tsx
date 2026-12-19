"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { readDreams, usePhoto } from "@/lib/dreamlive/store";
import { categoryLabel, fmtDreamDate, fmtDreamTime, timeLeft, type Dream } from "@/lib/dreamlive/types";

// Live countdown · लाइव काउंटडाउन: a full-screen page whose countdown ticks every second (days, hours, minutes,
// seconds) in the dream's own time zone. It is a page, not the phone's wallpaper: a website can't set or change
// the wallpaper (the DreamLive Android app does that). People can add it to the home screen to open it in one tap.
// Privacy: like the wallpapers, the amount, "why" and personal photo are never shown. Everything stays on this phone.

const pill = "inline-flex min-h-11 whitespace-nowrap items-center justify-center rounded-full border border-white/25 bg-navy/60 px-4 text-small font-semibold backdrop-blur";
const two = (n: number) => String(n).padStart(2, "0");

/** The dream photo full-screen; without one, a calm gradient with the category sign in the upper half (clear of the words). */
function Backdrop({ d, icon }: { d: Dream; icon: string }) {
  const url = usePhoto(d.photo);
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" data-testid="dl-photo" />
    : <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-violet/60 via-navy to-pink/40"><span className="absolute left-1/2 top-[14%] -translate-x-1/2 text-[6rem] opacity-80">{icon}</span></div>;
}

type Lock = { release: () => Promise<void> };

export default function LiveCountdown() {
  const [dreams, setDreams] = useState<Dream[] | null>(null);
  const [i, setI] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [help, setHelp] = useState(false);
  const [canFull, setCanFull] = useState(false);
  const [canWake, setCanWake] = useState(false);
  const [awake, setAwake] = useState(false);
  const lock = useRef<Lock | null>(null);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    const list = readDreams().filter((d) => d.status === "active");
    const id = new URLSearchParams(window.location.search).get("id");
    setDreams(list);
    setI(Math.max(0, list.findIndex((d) => d.id === id)));
    setCanFull(!!document.documentElement.requestFullscreen);
    setCanWake("wakeLock" in navigator);
  }, []);

  // One tick per second, lined up with the clock's second.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const tick = () => { setNow(new Date()); t = setTimeout(tick, 1000 - (Date.now() % 1000)); };
    tick();
    return () => clearTimeout(t);
  }, []);

  const go = useCallback((step: number) => setI((x) => (dreams && dreams.length ? (x + step + dreams.length) % dreams.length : 0)), [dreams]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go]);

  // "Keep screen on" (only where the browser offers it). The browser drops it when the page is hidden, so ask again on return.
  const wake = useCallback(async (on: boolean) => {
    try {
      if (on) lock.current = await (navigator as unknown as { wakeLock: { request: (t: "screen") => Promise<Lock> } }).wakeLock.request("screen");
      else { await lock.current?.release(); lock.current = null; }
      setAwake(on);
    } catch { setAwake(false); }
  }, []);
  useEffect(() => {
    const back = () => { if (awake && document.visibilityState === "visible") void wake(true); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [awake, wake]);
  useEffect(() => () => { void lock.current?.release(); }, []);

  if (!dreams) return <div className="min-h-[calc(100dvh-2rem)] bg-navy p-6 text-white/70" aria-busy="true">One moment…</div>;
  if (!dreams.length) {
    return (
      <div className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy p-6 text-center text-white" data-testid="dl-live-empty">
        <div>
          <p className="font-display text-heading font-bold">No active dreams yet</p>
          <p className="mt-2 text-small text-white/80">Add a dream with a date, and its countdown shows here.</p>
          <Link href="/dreamlive/" className={`${pill} mt-4 bg-white text-navy`}>← My dreams</Link>
        </div>
      </div>
    );
  }

  const d = dreams[Math.min(i, dreams.length - 1)];
  const c = categoryLabel(d);
  const left = timeLeft(d, now);
  const units = [["days", "Days", "दिन", left.days], ["hours", "Hours", "घंटे", left.hours], ["minutes", "Min", "मिनट", left.minutes], ["seconds", "Sec", "सेकंड", left.seconds]] as const;

  return (
    <div
      className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy text-white"
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}
      data-testid="dl-live"
    >
      <Backdrop key={d.id} d={d} icon={c.icon} />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-navy/70 via-navy/35 to-navy/90" />

      <div className="relative mx-auto flex min-h-[calc(100dvh-2rem)] max-w-xl flex-col px-5 pb-8 pt-4">
        <div className="flex items-center justify-between gap-2">
          <Link href="/dreamlive/" className={pill} data-testid="dl-live-back">← Dreams</Link>
          <div className="flex gap-2">
            {canWake && <button type="button" className={`${pill} ${awake ? "border-gold text-gold" : ""}`} aria-pressed={awake} aria-label="Keep the screen on" onClick={() => void wake(!awake)} data-testid="dl-live-awake">{awake ? "☀ Stays on" : "☀ Screen on"}</button>}
            {canFull && <button type="button" className={pill} aria-label="Full screen" onClick={() => void document.documentElement.requestFullscreen?.().catch(() => undefined)} data-testid="dl-live-full">⛶ Full</button>}
          </div>
        </div>

        <div className="mt-auto pt-24 text-center">
          <p className="text-tiny font-semibold uppercase tracking-[0.2em] text-white/85">{c.icon} {c.en}</p>
          <h1 className="mt-2 break-words font-display text-[2rem] font-bold leading-tight drop-shadow" data-testid="dl-live-title">{d.title}</h1>

          {left.state === "future" && (
            <div role="timer" aria-live="off" aria-label={`${left.days} days, ${left.hours} hours, ${left.minutes} minutes to go`} className="mt-6 grid grid-cols-4 gap-2" data-testid="dl-live-timer">
              {units.map(([k, en, hi, v]) => (
                <div key={k} className="rounded-2xl border border-white/20 bg-navy/55 px-1 py-3 backdrop-blur" data-testid={`dl-live-${k}`}>
                  <p className="font-display text-[2.1rem] font-bold leading-none tabular-nums text-gold">{k === "days" ? v.toLocaleString("en-IN") : two(v)}</p>
                  <p className="mt-1 text-tiny font-semibold uppercase tracking-wider text-white/85">{en}</p>
                  <p className="text-tiny text-white/70" lang="hi">{hi}</p>
                </div>
              ))}
            </div>
          )}
          {left.state === "today" && <p className="mt-6 font-display text-heading font-bold text-gold" data-testid="dl-live-today">Today is the day · आज वो दिन है ✨</p>}
          {left.state === "passed" && (
            <p className="mt-6 text-small text-white/90" data-testid="dl-live-passed">
              The date passed {left.days} {left.days === 1 ? "day" : "days"} ago. <Link href={`/dreamlive/edit/?id=${d.id}`} className="font-semibold underline">Set a new date</Link> or mark it achieved 🎉
            </p>
          )}
          {left.state === "none" && <p className="mt-6 text-small text-white/90" data-testid="dl-live-nodate">No date yet. <Link href={`/dreamlive/edit/?id=${d.id}`} className="font-semibold underline">Add a date</Link> to start the countdown.</p>}

          {d.targetDate && <p className="mt-4 text-small text-white/85" data-testid="dl-live-date">{fmtDreamDate(d.targetDate)} · {d.targetTime ? fmtDreamTime(d.targetTime) : "12:00 AM"} ({d.timezone})</p>}
          {d.affirmation && <p className="mx-auto mt-4 max-w-md font-display text-body italic text-white/90">“{d.affirmation}”</p>}
          <Link href={`/dreamlive/edit/?id=${d.id}`} className={`${pill} mt-5`} data-testid="dl-live-edit">✏️ Change photo, date or time</Link>
        </div>

        {dreams.length > 1 && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button type="button" className={pill} onClick={() => go(-1)} aria-label="Previous dream" data-testid="dl-live-prev">←</button>
            <span className="text-small text-white/85" data-testid="dl-live-pos">{dreams.indexOf(d) + 1} / {dreams.length}</span>
            <button type="button" className={pill} onClick={() => go(1)} aria-label="Next dream" data-testid="dl-live-next">→</button>
          </div>
        )}

        <div className="mt-6 text-center">
          <button type="button" className={pill} aria-expanded={help} onClick={() => setHelp(!help)} data-testid="dl-live-howto">📲 Put it on my home screen</button>
          {help && (
            <div className="mx-auto mt-3 max-w-md rounded-2xl border border-white/20 bg-navy/80 p-4 text-left text-small text-white/90 backdrop-blur" data-testid="dl-live-help">
              <p><b>Android (Chrome):</b> ⋮ menu → <b>Add to Home screen</b>.</p>
              <p className="mt-1"><b>iPhone (Safari):</b> Share ⬆ → <b>Add to Home Screen</b>.</p>
              <p className="mt-2 text-white/75">This opens the live countdown in one tap. It is a page, not your wallpaper: a website can&apos;t change the wallpaper. On Android, the DreamLive app keeps the wallpaper&apos;s “days to go” right every day.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
