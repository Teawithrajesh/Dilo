"use client";

import { useEffect, useRef, useState } from "react";
import { calendarFile, directionsLink, inviteTitle } from "@/lib/invite/drafts";
import { functionCalendarFile, functionDirections, functionTheme } from "@/lib/invite/functions";
import { MUSIC, startMusic, tuneOf, type Player } from "@/lib/invite/music";
import { WORDS, isPair } from "@/lib/invite/occasions";
import { deviceKey, passReplyId, saveReply, type GuestReply } from "@/lib/invite/publish";
import { paletteFor, templateById } from "@/lib/invite/templates";
import type { Invitation, InviteEvent, StoryItem } from "@/lib/invite/types";
import { DeliveryRenderer } from "@/components/invite/delivery/DeliveryRenderer";
import { ChatRenderer } from "./chat/ChatRenderer";
import { ExpressRenderer } from "./express/ExpressRenderer";
import { PassportRenderer } from "./passport/PassportRenderer";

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
/** Boarding Pass: a three-letter "airport code" from a name. */
const code3 = (name: string) => Array.from(name.trim().replace(/^the\s+/i, "")).slice(0, 3).join("").toUpperCase() || "—";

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

type Going = Record<string, "yes" | "no">;

const HINTS: Record<string, [string, string]> = {
  envelope: ["मुहर दबाकर निमंत्रण खोलें", "Tap the seal to open"],
  curtain: ["खोलने के लिए tap करें", "Tap to open"],
  doors: ["कुंडी खटखटाइए, दरवाज़े खुलेंगे", "Knock to open the doors"],
  lotus: ["कमल को छूइए, वह खिल उठेगा", "Touch the lotus to bloom"],
  lanterns: ["लालटेन छोड़िए, आसमान रौशन होगा", "Release the lanterns"],
  book: ["किताब खोलिए, कहानी शुरू होगी", "Open the book"],
  giftbox: ["रिबन खींचिए, तोहफ़ा खोलिए", "Pull the ribbon"],
  palace: ["महल के द्वार खोलिए", "Open the palace doors"],
  mirror: ["शीशों को छूइए, महल जगमगाएगा", "Touch the mirrors"],
  scroll: ["मुहर तोड़िए, फ़रमान खुलेगा", "Break the seal"],
  arches: ["सितारे को छूइए, बाग़ के दरवाज़े खुलेंगे", "Walk through the arches"],
  jewel: ["संदूक खोलिए, हीरा चमकेगा", "Open the jewel box"],
  champagne: ["कॉर्क खोलिए, जश्न शुरू", "Pop the cork"],
  ticket: ["टिकट फाड़िए, सफ़र शुरू", "Tear the stub to board"],
  magazine: ["पन्ना पलटिए, बड़ी ख़बर पढ़िए", "Turn the page"],
  clouds: ["बादल को छूइए, आसमान खुलेगा", "Touch the cloud"],
  bangles: ["चूड़ियाँ छूइए, खनक सुनिए", "Touch the bangles"],
  key: ["चाबी घुमाइए, नया घर जगमगाएगा", "Turn the key"],
  rangoli: ["कलश को छूइए, रंगोली सजेगी", "Touch the kalash"],
};

/** Mughal Bagh: one marble arch, drawn as a wall with a pointed arch cut out (the wall reaches far past the screen). */
const ARCH = "M-150 -150H250V250H-150Z M14 102V44C14 26 30 14 50 6C70 14 86 26 86 44V102Z";

/** The Royal Heritage monogram: initials drawn in gold inside a jaali medallion. */
function Monogram({ initials }: { initials: string }) {
  return (
    <svg className="inv-mono" viewBox="0 0 200 200" aria-hidden>
      <circle className="draw" cx="100" cy="100" r="92" />
      <circle className="draw d2" cx="100" cy="100" r="84" />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} className="draw d3" transform={`rotate(${i * 15} 100 100)`} d="M100 8c4 6 4 10 0 14-4-4-4-8 0-14z" />
      ))}
      <text className="ink" x="100" y="102" textAnchor="middle" dominantBaseline="central">{initials}</text>
    </svg>
  );
}

/** One function's own page (T13): its colour, mood line, time, place, dress code, directions, calendar and RSVP. */
function FunctionPage({ inv, title, index, going, setGoing, onClose, onGo, box }: {
  inv: Invitation; title: string; index: number; going: Going; setGoing: (id: string, v: "yes" | "no") => void;
  onClose: () => void; onGo: (i: number) => void; box?: { top: number; height: number };
}) {
  const e: InviteEvent = inv.events[index];
  const th = functionTheme(e.name, index);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, [index]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const cal = functionCalendarFile(inv, e, title);
  const dir = functionDirections(inv, e);
  const n = inv.events.length;
  const g = going[e.id];
  const style = { "--fn-from": th.from, "--fn-to": th.to, "--fn-ink": th.ink, "--fn-soft": th.soft, ...(box ? { top: box.top, height: box.height, bottom: "auto" } : {}) } as React.CSSProperties;
  return (
    <div className="inv-fn" style={style} role="dialog" aria-modal="true" aria-label={`${e.name || "Function"} details`} data-testid="inv-fn" data-theme={th.key}>
      <div className="inv-fn-hero">
        <button ref={closeRef} type="button" className="inv-fn-close" onClick={onClose} data-testid="inv-fn-close">‹ All functions</button>
        <p className="inv-fn-step">{index + 1} / {n}</p>
        <p className="inv-fn-icon" aria-hidden>{th.icon}</p>
        <h2 className="inv-fn-name" data-testid="inv-fn-name">{e.name || "Function"}</h2>
        <p className="inv-fn-line" lang="hi">{th.line}</p>
        {e.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="inv-fn-photo" src={e.photo} alt="" />
        )}
      </div>
      <div className="inv-fn-body">
        <dl className="inv-fn-facts">
          {e.date && <div><dt>Date · तारीख़</dt><dd>{fmtDate(e.date)}</dd></div>}
          {e.time && <div><dt>Time · समय</dt><dd>{fmtTime(e.time)}{e.endTime && ` – ${fmtTime(e.endTime)}`}</dd></div>}
          {e.place && <div><dt>Place · जगह</dt><dd>{e.place}</dd></div>}
          {e.dress && <div><dt>Dress code · पहनावा</dt><dd><i className="inv-fn-swatch" aria-hidden />{e.dress}</dd></div>}
        </dl>
        {e.about && <p className="inv-fn-about" data-testid="inv-fn-about">{e.about}</p>}
        <div className="inv-row">
          {dir && <a className="inv-fn-btn" href={dir} target="_blank" rel="noopener noreferrer">📍 Directions</a>}
          {cal && <a className="inv-fn-btn ghost" href={cal} download={`${(e.name || "function").replace(/[^\w-]+/g, "-")}.ics`} data-testid="inv-fn-calendar">📅 Add to calendar</a>}
        </div>
        <p className="inv-fn-q" lang="hi">क्या आप {e.name || "इस समारोह"} में आएँगे?</p>
        <div className="inv-fn-rsvp" role="group" aria-label={`RSVP for ${e.name || "this function"}`}>
          <button type="button" aria-pressed={g === "yes"} onClick={() => setGoing(e.id, "yes")} data-testid="inv-fn-yes">🎉 हाँ, आऊँगा · Yes</button>
          <button type="button" aria-pressed={g === "no"} onClick={() => setGoing(e.id, "no")} data-testid="inv-fn-no">🙏 नहीं आ पाऊँगा · No</button>
        </div>
        <p className="inv-fn-thanks" role="status">{g === "yes" ? "धन्यवाद! आपका इंतज़ार रहेगा 💛" : g === "no" ? "कोई बात नहीं, आपकी शुभकामनाएँ साथ हैं 🙏" : ""}</p>
        <div className="inv-fn-nav">
          <button type="button" disabled={index === 0} onClick={() => onGo(index - 1)} data-testid="inv-fn-prev">‹ {index > 0 ? inv.events[index - 1].name || "Previous" : "Previous"}</button>
          <button type="button" disabled={index === n - 1} onClick={() => onGo(index + 1)} data-testid="inv-fn-next">{index < n - 1 ? inv.events[index + 1].name || "Next" : "Next"} ›</button>
        </div>
      </div>
    </div>
  );
}

/** A photo shown big, with its year and line; previous/next skip moments without a photo. */
function PhotoView({ items, index, onGo, onClose, box }: { items: StoryItem[]; index: number; onGo: (i: number) => void; onClose: () => void; box?: { top: number; height: number } }) {
  const x = items[index];
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeRef.current?.focus(); }, [index]);
  useEffect(() => {
    const k = (ev: KeyboardEvent) => { if (ev.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const step = (d: 1 | -1) => { for (let i = index + d; i >= 0 && i < items.length; i += d) if (items[i].photo) return i; return null; };
  const prev = step(-1), next = step(1);
  return (
    <div className="inv-shot" role="dialog" aria-modal="true" aria-label="Photo" data-testid="inv-photo-view" style={box ? { top: box.top, height: box.height, bottom: "auto" } : undefined}>
      <button ref={closeRef} type="button" className="inv-shot-close" onClick={onClose}>✕ Close</button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={x.photo} alt={x.caption || x.year || "Photo"} />
      <p>{x.year && <b>{x.year}</b>}{x.caption}</p>
      <div className="inv-shot-nav">
        <button type="button" disabled={prev === null} onClick={() => prev !== null && onGo(prev)} aria-label="Previous photo">‹</button>
        <button type="button" disabled={next === null} onClick={() => next !== null && onGo(next)} aria-label="Next photo">›</button>
      </div>
    </div>
  );
}

function ClassicRenderer({ inv, mode = "full", startOpen = false, slug, pass, onReply }: {
  inv: Invitation; mode?: "full" | "embedded"; startOpen?: boolean;
  /** Set on the public (published) page: RSVP replies are then sent to the host. */
  slug?: string;
  /** Guest Pass: this family's personal link (their name, their seats). `inv` already has only their functions. */
  pass?: { code: string; name: string; seats: number };
  /** Account invitations (live site): the reply goes to the database instead of this phone. */
  onReply?: (r: Omit<GuestReply, "id" | "at">, guestKey: string) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const t = templateById(inv.template);
  const [skipped, setSkipped] = useState(false);
  const [guestName, setGuestName] = useState(pass?.name ?? "");
  const [guestMsg, setGuestMsg] = useState("");
  const [trap, setTrap] = useState("");
  const [sent, setSent] = useState<"" | "sent" | "preview" | "error" | "name">("");
  const [opened, setOpened] = useState(startOpen);
  const [revealed, setRevealed] = useState(false);
  const [rsvp, setRsvp] = useState<number | null>(null);
  const [guests, setGuests] = useState(1);
  const maxGuests = pass?.seats ?? 20;
  const [going, setGoingAll] = useState<Going>({});
  const [shot, setShotRaw] = useState<{ g: "story" | "gallery"; i: number } | null>(null);
  const [side, setSide] = useState<"a" | "b" | null>("a");
  const [fn, setFnRaw] = useState<number | null>(null);
  const [fnBox, setFnBox] = useState<{ top: number; height: number } | undefined>();
  // Inside the builder's phone frame the invitation scrolls by itself, so the function page covers
  // exactly the part that is on screen, and the frame stops scrolling while it is open.
  const setFn = (i: number | null) => {
    const el = root.current;
    if (i !== null && mode === "embedded" && el) setFnBox({ top: el.scrollTop, height: el.clientHeight });
    setFnRaw(i);
  };
  const setGoing = (id: string, v: "yes" | "no") => {
    setGoingAll((g) => ({ ...g, [id]: v }));
    if (v === "yes") { setRsvp((r) => (r === null || r === 2 ? 0 : r)); setPetalKey((k) => k + 1); }
  };
  const [copied, setCopied] = useState(false);
  const [petalKey, setPetalKey] = useState(0);
  const [drag, setDrag] = useState(0);
  const y0 = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const [music, setMusic] = useState(false);

  // A full-page invitation always starts at the top (cover first). Moving here from a scrolled page
  // (e.g. the builder's "Preview ▶") used to keep the old scroll position and show the end first.
  useEffect(() => { if (mode === "full") window.scrollTo(0, 0); }, [mode, inv.id]);

  // Music: stops when the design changes, music is turned off, or the guest leaves.
  useEffect(() => {
    return () => { player.current?.stop(); player.current = null; setMusic(false); };
  }, [inv.template, inv.musicOff, inv.music]);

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

  if (!t) return null;
  const p = paletteFor(t, inv.palette);
  const cover = inv.opening ?? t.cover;
  const lang = inv.lang ?? "both";
  /** Headings in the organiser's chosen language ("both" keeps the bilingual look: English eyebrow, Hindi heading). */
  const T = (hi: string, en: string) => (lang === "en" ? en : hi);
  const E = (hi: string, en: string) => (lang === "hi" ? hi : en);
  /** Two names on the invitation (wedding, engagement, baby shower). */
  const wedding = isPair(inv.occasion);
  /** Phase 4 occasions use their own words; wedding and birthday keep the wording they always had. */
  const w = inv.occasion === "wedding" || inv.occasion === "birthday" ? null : WORDS[inv.occasion];
  const title = inviteTitle(inv);
  /** Long names get a smaller cover font so they never run into the cover's decorations. */
  const longNames = wedding ? Math.max(inv.nameA.length, inv.nameB.length) > 12 || inv.nameA.length + inv.nameB.length > 22 : inv.nameA.length > 14;
  const initials = wedding ? `${(inv.nameA[0] || "").toUpperCase()}${(inv.nameB[0] || "").toUpperCase()}` : (inv.nameA[0] || "").toUpperCase();
  const has = (s: string) => t.sections.includes(s as never);
  const story = (inv.story ?? []).filter((x) => x.photo || x.caption || x.year);
  const gallery = (inv.gallery ?? []).filter((x) => x.photo || x.caption);
  const shotList = shot?.g === "gallery" ? gallery : story;
  const setShot = (g: "story" | "gallery", i: number | null) => {
    if (i === null) { setShotRaw(null); return; }
    const el = root.current;
    if (mode === "embedded" && el) setFnBox({ top: el.scrollTop, height: el.clientHeight });
    setShotRaw({ g, i });
  };
  const couple = wedding && has("couple") && !!(inv.photoA || inv.photoB || inv.parentsA || inv.parentsB);
  const showRsvp = has("rsvp") && !inv.rsvpOff;
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState("");
  const sendRsvp = async () => {
    if (trap || sending) return; // a bot filled the hidden field / already sending
    if (!guestName.trim()) { setSent("name"); return; }
    if (!slug) { setSent("preview"); return; }
    const reply = {
      name: guestName.trim().slice(0, 60), answer: (rsvp === 0 ? "yes" : rsvp === 1 ? "maybe" : "no") as GuestReply["answer"], guests: rsvp === 2 ? 0 : guests,
      events: inv.events.filter((e) => going[e.id] === "yes").map((e) => e.name), message: guestMsg.trim().slice(0, 200),
    };
    if (onReply) {
      setSending(true);
      const r = await onReply(reply, deviceKey());
      setSending(false);
      setSendErr(r.ok ? "" : r.error);
      setSent(r.ok ? "sent" : "error");
      return;
    }
    const ok = saveReply(slug, reply, pass ? passReplyId(pass.code) : deviceKey());
    setSent(ok ? "sent" : "error");
  };
  const famA = (inv.familyA ?? []).filter((m) => m.name.trim());
  const famB = wedding ? (inv.familyB ?? []).filter((m) => m.name.trim()) : [];
  const dir = directionsLink(inv);
  const cal = calendarFile(inv, title);

  const playMusic = (on: boolean) => {
    if (on && !player.current) player.current = startMusic(tuneOf(inv.music, t.music));
    else player.current?.setMuted(!on);
    setMusic(on && !!player.current);
  };
  // The guest's tap that opens the invitation also starts the music (browsers allow sound only after a tap).
  const open = () => { setOpened(true); setPetalKey((k) => k + 1); if (mode === "full" && !inv.musicOff) playMusic(true); };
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
    <div ref={root} className={`inv inv--${mode} inv--${t.id} ${inv.palette ? `inv-pal--${inv.palette}` : ""} ${fn !== null || shot !== null ? "has-fn" : ""}`} style={style} data-testid="invitation" data-template={t.id}>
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
        <div className={`inv-cover inv-cover--${cover} ${opened ? "is-open" : ""} ${skipped ? "is-skip" : ""}`} aria-hidden={opened} data-testid="inv-cover" data-cover={cover}>
          {!opened && (
            <button type="button" className="inv-skip" onClick={() => { setSkipped(true); open(); }} data-testid="inv-skip">Skip ›<span className="sr-only"> the opening animation</span></button>
          )}
          {cover === "palace" && (
            <div className="inv-palace-scene" aria-hidden>
              <div className="jaali" />
              <div className="gate">
                <div className="leaf l"><i /><i /><i /></div>
                <div className="leaf r"><i /><i /><i /></div>
                <div className="glow" />
              </div>
              <div className="dust">{Array.from({ length: 22 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 47) % 100}%`, top: `${(i * 31) % 100}%`, animationDelay: `${(i % 11) * 0.45}s`, ["--d" as string]: `${6 + (i % 5)}s` }} />
              ))}</div>
            </div>
          )}
          {cover === "mirror" && (
            <div className="inv-sheesh" aria-hidden><div className="tiles" /><div className="sweep" /></div>
          )}
          {cover === "arches" && (
            <div className="inv-arches" aria-hidden>
              <div className="moon" />
              {[2, 1, 0].map((k) => (
                <svg key={k} className={`arch a${k}`} viewBox="0 0 100 100" preserveAspectRatio="none"><path d={ARCH} fillRule="evenodd" /></svg>
              ))}
            </div>
          )}
          {cover === "champagne" && opened && (
            <div className="inv-fizz" aria-hidden>{Array.from({ length: 30 }, (_, i) => (
              <i key={i} style={{ left: `${(i * 67) % 100}%`, animationDelay: `${(i % 10) * 0.08}s`, ["--sway" as string]: `${((i * 41) % 80) - 40}px`, ["--sz" as string]: `${0.4 + ((i * 17) % 7) / 10}` }} />
            ))}</div>
          )}
          {cover === "ticket" && (
            <div className="inv-flight" aria-hidden><svg viewBox="0 0 400 200" preserveAspectRatio="none"><path d="M-10 170C90 40 250 20 410 60" /></svg><i>✈</i></div>
          )}
          {cover === "clouds" && (
            <div className="inv-clouds" aria-hidden>
              <div className="mobile"><i className="bar" />{["moon", "star", "heart", "star b"].map((k) => <span key={k} className={`toy ${k}`}><i /></span>)}</div>
              <i className="cl c1" /><i className="cl c2" /><i className="cl c3" /><i className="cl c4" />
              {opened && <div className="balloons">{Array.from({ length: 10 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 41) % 92 + 2}%`, background: t.petals[i % t.petals.length], animationDelay: `${(i % 5) * 0.12}s`, ["--sway" as string]: `${((i * 29) % 50) - 25}px` }} />
              ))}</div>}
            </div>
          )}
          {cover === "bangles" && (
            <div className="inv-bunting" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ background: ["#c2185b", "#137a43", "#1e6fd9", "#ff7a1a"][i % 4] }} />)}</div>
          )}
          {cover === "key" && <div className="inv-dusk" aria-hidden><i className="moon" /><div className="stars s1" /></div>}
          {cover === "rangoli" && (
            <div className="inv-feet" aria-hidden>{Array.from({ length: 6 }, (_, i) => <i key={i} className={i % 2 ? "r" : "l"} style={{ ["--k" as string]: i }} />)}</div>
          )}
          <div className="inv-frame" />
          <Corner className="c1" /><Corner className="c2" /><Corner className="c3" /><Corner className="c4" />
          {cover === "curtain" && (<><div className="inv-curtain l" /><div className="inv-curtain r" /></>)}
          {cover === "doors" && (
            <div className="inv-doors" aria-hidden>
              <div className="door l"><i className="panel a" /><i className="panel b" /><i className="panel c" /></div>
              <div className="door r"><i className="panel a" /><i className="panel b" /><i className="panel c" /></div>
              <div className="inv-diyas">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ animationDelay: `${i * 0.18}s` }} />)}</div>
            </div>
          )}
          {cover === "lanterns" && (
            <div className="inv-sky" aria-hidden>
              <div className="stars s1" /><div className="stars s2" />
              {opened && <div className="inv-lanterns">{Array.from({ length: 16 }, (_, i) => (
                <i key={i} style={{ left: `${(i * 61) % 96}%`, animationDelay: `${(i % 8) * 0.22}s`, ["--sway" as string]: `${((i * 37) % 60) - 30}px`, ["--sz" as string]: `${0.7 + ((i * 13) % 6) / 10}` }} />
              ))}</div>}
            </div>
          )}
          <div className="inv-cover-in">
            {pass && <p className="inv-for" data-testid="inv-for-cover"><span lang="hi">{pass.name}, आप आमंत्रित हैं</span><small>{pass.name}, you are invited</small></p>}
            <p className="inv-pre">{t.coverPre ? <span className="inv-pre-own">{t.coverPre}</span> : w ? <><span lang="hi">{w.pre[0]}</span> · {w.pre[1]}</> : wedding ? <><span lang="hi">शुभ विवाह</span> · A wedding invitation</> : <>A birthday invitation</>}</p>
            <p className="inv-cover-names" data-long={longNames || undefined}>{wedding ? <>{inv.nameA || "—"}<i>&amp;</i>{inv.nameB || "—"}</> : <>{inv.nameA || "—"}{inv.age && <i>{inv.age}</i>}</>}</p>
            {cover === "envelope" && (
              <div className="inv-env">
                <div className="back" /><div className="card">{initials}</div><div className="pocket" /><div className="flap" />
                <button type="button" className="inv-seal" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span aria-hidden>{initials}</span><span className="sr-only">Open the invitation</span>
                </button>
              </div>
            )}
            {cover === "curtain" && (
              <button type="button" className="inv-medal" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <span aria-hidden>{initials}</span><span className="sr-only">Open the invitation</span>
              </button>
            )}
            {cover === "doors" && (
              <button type="button" className="inv-knock" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <span className="ring" aria-hidden>{initials}</span><span className="sr-only">Open the doors</span>
              </button>
            )}
            {cover === "lotus" && (
              <button type="button" className="inv-lotus" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <svg viewBox="-100 -100 200 200" aria-hidden>
                  {[0, 1, 2].map((ring) => (
                    <g key={ring} className={`ring r${ring}`}>
                      {Array.from({ length: 8 }, (_, k) => (
                        <path key={k} transform={`rotate(${k * 45 + ring * 22.5})`} d={`M0 0 C ${18 - ring * 3} ${-25 + ring * 4}, ${14 - ring * 3} ${-70 + ring * 12}, 0 ${-86 + ring * 16} C ${-14 + ring * 3} ${-70 + ring * 12}, ${-18 + ring * 3} ${-25 + ring * 4}, 0 0 Z`} />
                      ))}
                    </g>
                  ))}
                  <circle r="16" className="core" />
                </svg>
                <span className="inv-lotus-mono" aria-hidden>{initials}</span>
                <span className="sr-only">Open the invitation</span>
              </button>
            )}
            {cover === "lanterns" && (
              <button type="button" className="inv-lantern" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <i aria-hidden /><span className="sr-only">Release the lanterns and open</span>
              </button>
            )}
            {cover === "book" && (
              <div className="inv-book">
                <div className="pages" aria-hidden><p>Chapter One</p><b>{wedding ? `${inv.nameA} & ${inv.nameB}` : inv.nameA}</b></div>
                <button type="button" className="front" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span className="foil" aria-hidden><small>{wedding ? "The wedding of" : "Celebrating"}</small><b>{initials}</b><small>{inv.date ? new Date(inv.date + "T00:00:00").getFullYear() : ""}</small></span>
                  <span className="sr-only">Open the book</span>
                </button>
              </div>
            )}
            {cover === "giftbox" && (
              <div className="inv-gift">
                <div className="box" aria-hidden><i className="rib-v" /></div>
                <div className="lid" aria-hidden><i className="rib-v" /></div>
                <button type="button" className="bow" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <i className="loop l" aria-hidden /><i className="loop r" aria-hidden /><i className="knot" aria-hidden />
                  <span className="sr-only">Pull the ribbon to open the gift</span>
                </button>
              </div>
            )}
            {cover === "mirror" && (
              <button type="button" className="inv-mirror" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <span className="facets" aria-hidden /><span className="mono" aria-hidden>{initials}</span>
                <span className="sr-only">Open the invitation</span>
              </button>
            )}
            {cover === "scroll" && (
              <div className="inv-farmaan">
                <i className="rod t" aria-hidden />
                <div className="parch" aria-hidden><small>{wedding ? "Hear ye, hear ye" : "You are invited"}</small><b>{initials}</b><small lang="hi">सादर आमंत्रण</small></div>
                <i className="rod b" aria-hidden />
                <button type="button" className="inv-wax" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span aria-hidden>{initials}</span><span className="sr-only">Break the seal and unroll the scroll</span>
                </button>
              </div>
            )}
            {cover === "arches" && (
              <button type="button" className="inv-khatim" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <span aria-hidden>{initials}</span><span className="sr-only">Walk through the arches and open</span>
              </button>
            )}
            {cover === "jewel" && (
              <div className="inv-jewel">
                <div className="base" aria-hidden>
                  <svg className="gem" viewBox="0 0 100 80">
                    <path className="g0" d="M20 4H80L98 26L50 78L2 26Z" />
                    <path className="g1" d="M20 4L35 26H65L80 4Z" /><path className="g2" d="M2 26L35 26L50 78Z" /><path className="g3" d="M98 26L65 26L50 78Z" />
                    <path className="g4" d="M35 26L50 4L65 26Z" />
                    <path className="ln" d="M2 26H98M20 4L35 26L50 4L65 26L80 4M35 26L50 78L65 26" />
                  </svg>
                  <i className="glint a" /><i className="glint b" /><i className="glint c" />
                </div>
                <div className="lid" aria-hidden><span>{initials}</span></div>
                <button type="button" className="clasp" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span className="sr-only">Open the jewel box</span>
                </button>
              </div>
            )}
            {cover === "champagne" && (
              <div className="inv-bubbly">
                <div className="bottle" aria-hidden><i className="neck" /><i className="label">{initials}</i></div>
                <button type="button" className="cork" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span className="sr-only">Pop the cork and open</span>
                </button>
              </div>
            )}
            {cover === "ticket" && (
              <div className="inv-pass">
                <div className="main" aria-hidden>
                  <p className="hd"><span>Boarding pass</span><span lang="hi">बोर्डिंग पास</span></p>
                  <div className="route">
                    <span><b>{code3(inv.nameA)}</b><small>{inv.nameA || "—"}</small></span>
                    <i>✈</i>
                    <span><b>{code3(inv.nameB)}</b><small>{inv.nameB || "—"}</small></span>
                  </div>
                  <dl>
                    <div><dt>Date</dt><dd>{fmtDate(inv.date, { day: "numeric", month: "short" }) || "—"}</dd></div>
                    <div><dt>Boarding</dt><dd>{fmtTime(inv.time) || "—"}</dd></div>
                    <div><dt>Seat</dt><dd>2A · 2B</dd></div>
                  </dl>
                </div>
                <button type="button" className="stub" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <i className="bars" aria-hidden /><span aria-hidden>Tear to board ✂</span><span className="sr-only">Tear the stub and open the invitation</span>
                </button>
              </div>
            )}
            {cover === "magazine" && (
              <div className="inv-mag">
                <div className="page" aria-hidden>
                  {inv.coverPhoto
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={inv.coverPhoto} alt="" />
                    : <span className="duo">{initials}</span>}
                  <p className="mast">Sagai</p>
                  <p className="issue">Issue 01 · {fmtDate(inv.date, { month: "long", year: "numeric" })} · Priceless</p>
                  <p className="line l1"><b>Exclusive</b>The ring, the date &amp; the party</p>
                  <p className="line l2"><b>Inside</b>Page 2: the plan</p>
                  <p className="star">{inv.nameA || "—"}<i>&amp;</i>{inv.nameB || "—"}</p>
                </div>
                <button type="button" className="turn" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span aria-hidden>Turn the page ›</span><span className="sr-only">Turn the page and open the invitation</span>
                </button>
              </div>
            )}
            {cover === "clouds" && (
              <button type="button" className="inv-puff" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                <span aria-hidden>{initials}</span><span className="sr-only">Touch the cloud and open the invitation</span>
              </button>
            )}
            {cover === "bangles" && (
              <button type="button" className="inv-chudi" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                {["#c2185b", "#e7b53c", "#137a43", "#e7b53c", "#1e6fd9", "#e7b53c", "#ff7a1a"].map((c, k) => (
                  <i key={k} aria-hidden style={{ ["--c" as string]: c, ["--k" as string]: k, ["--dir" as string]: k % 2 ? 1 : -1 }} />
                ))}
                <span className="sr-only">Touch the bangles and open the invitation</span>
              </button>
            )}
            {cover === "key" && (
              <div className="inv-home">
                <div className="house" aria-hidden>
                  <i className="roof" />
                  <div className="wins">{Array.from({ length: 6 }, (_, k) => <i key={k} style={{ ["--k" as string]: k }} />)}</div>
                  <div className="door"><i className="hole" /></div>
                </div>
                <button type="button" className="key" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <svg viewBox="0 0 120 40" aria-hidden>
                    <circle cx="20" cy="20" r="16" /><circle cx="20" cy="20" r="7" className="cut" />
                    <path d="M34 16H112V24H104V32H96V24H88V30H80V24H34Z" />
                  </svg>
                  <span className="sr-only">Turn the key and open the invitation</span>
                </button>
              </div>
            )}
            {cover === "rangoli" && (
              <div className="inv-aangan">
                <svg className="rgl" viewBox="-100 -100 200 200" aria-hidden>
                  <circle r="92" pathLength={1} className="r0" />
                  {Array.from({ length: 8 }, (_, k) => (
                    <path key={k} transform={`rotate(${k * 45})`} pathLength={1} className="r1" d="M0 -30C22 -42 26 -70 0 -88C-26 -70 -22 -42 0 -30Z" />
                  ))}
                  {Array.from({ length: 8 }, (_, k) => (
                    <path key={k} transform={`rotate(${k * 45 + 22.5})`} pathLength={1} className="r2" d="M0 -34C12 -44 14 -58 0 -66C-14 -58 -12 -44 0 -34Z" />
                  ))}
                  <circle r="30" pathLength={1} className="r3" />
                  {Array.from({ length: 16 }, (_, k) => <circle key={k} transform={`rotate(${k * 22.5}) translate(0 -80)`} r="3.2" className="dot" />)}
                </svg>
                <button type="button" className="kalash" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <svg viewBox="0 0 100 120" aria-hidden>
                    <path className="leaf" d="M50 36C38 24 26 22 14 26C24 34 36 38 50 38ZM50 36C62 24 74 22 86 26C76 34 64 38 50 38ZM50 36C44 22 36 14 26 10C30 22 38 32 50 38ZM50 36C56 22 64 14 74 10C70 22 62 32 50 38Z" />
                    <ellipse className="nut" cx="50" cy="22" rx="11" ry="14" />
                    <path className="pot" d="M34 40H66V46C80 52 88 66 86 82C84 100 68 112 50 112C32 112 16 100 14 82C12 66 20 52 34 46Z" />
                    <path className="band" d="M18 74H82V80H18Z" />
                    <path className="neck" d="M32 38H68V46H32Z" />
                  </svg>
                  <span className="sr-only">Touch the kalash and open the invitation</span>
                </button>
              </div>
            )}
            {cover === "palace" && (
              <div className="inv-palace-open">
                <Monogram initials={initials} />
                <button type="button" className="inv-royal-btn" onClick={open} tabIndex={opened ? -1 : 0} data-testid="inv-open">
                  <span>Open Invitation</span><small lang="hi">निमंत्रण खोलें</small>
                </button>
              </div>
            )}
            <p className="inv-hint"><span lang="hi">{HINTS[cover][0]}</span><small>{HINTS[cover][1]}</small></p>
          </div>
        </div>
      )}

      {(opened || startOpen) && !inv.musicOff && (
        <div className="inv-music-wrap">
          <button type="button" className="inv-music" aria-pressed={music} onClick={() => playMusic(!music)} data-testid="inv-music">
            <span aria-hidden>{music ? "♫" : "♪"}</span>
            <span className="inv-music-l">{music ? "Music on" : "Play music"}</span>
            <span className="sr-only">: {MUSIC[tuneOf(inv.music, t.music)].en}</span>
          </button>
        </div>
      )}

      <div className="inv-page">
        {/* Stage 4: main invitation */}
        {has("main") && (
          <section className="inv-sec inv-rv">
            {t.blessing && <p className="inv-blessing" lang={t.blessing.length > 2 ? "hi" : undefined}>{t.blessing}</p>}
            <Ornament />
            {pass && (
              <p className="inv-for-main" data-testid="inv-for">
                <span>Welcome, <b>{pass.name}</b></span>
                <small>{pass.seats} {pass.seats === 1 ? "seat" : "seats"} reserved for you{inv.events.length > 0 && ` · ${inv.events.length} ${inv.events.length === 1 ? "function" : "functions"}`}</small>
              </p>
            )}
            <p className="inv-eyebrow">{t.eyebrow}</p>
            {names}
            {inv.hosts && <p className="inv-hosts">{lines(inv.hosts).map((l, i) => <span key={i}>{l}</span>)}</p>}
            {inv.message && <p className="inv-message">{inv.message}</p>}
            <div className={`inv-arch ${inv.coverPhoto ? "has-photo" : ""}`}>
              <div>
                {inv.coverPhoto
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={inv.coverPhoto} alt={wedding ? `${inv.nameA} and ${inv.nameB}` : inv.nameA} data-testid="inv-cover-photo" />
                  : <Palace />}
                <span>{wedding ? `${inv.nameA} & ${inv.nameB}` : inv.nameA}</span>
              </div>
            </div>
          </section>
        )}

        {/* Bride and groom: two portraits under arches, with their parents. */}
        {couple && (
          <section className="inv-sec inv-rv" data-testid="inv-couple">
            <p className="inv-eyebrow">{E("वर-वधू", "The bride & the groom")}</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{T("दो दिल, एक बंधन", "Two hearts, one promise")}</h2>
            <Ornament />
            <div className="inv-couple">
              {([["a", inv.nameA, inv.photoA, inv.parentsA, E("दुल्हन", "The bride")], ["b", inv.nameB, inv.photoB, inv.parentsB, E("दूल्हा", "The groom")]] as const).map(([k, name, photo, parents, role]) => (
                <figure key={k} className="inv-portrait">
                  <div className="frame">
                    {photo
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={photo} alt={name} data-testid={`inv-photo-${k}`} />
                      : <span className="initial" aria-hidden>{(name || "—")[0]?.toUpperCase()}</span>}
                  </div>
                  <figcaption>
                    <small>{role}</small>
                    <b>{name || "—"}</b>
                    {parents && <span>{parents}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Our Story / Memories: swipe through photos; tap one to see it big. */}
        {story.length > 0 && (
          <section className="inv-sec inv-rv" data-testid="inv-story">
            <p className="inv-eyebrow">{w ? E(w.story[0], w.story[1]) : wedding ? E("हमारी कहानी", "Our story") : E("यादें", "Memories")}</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{w ? T(w.story[0], w.story[1]) : wedding ? T("हमारी कहानी", "Our story") : T("यादों का सफ़र", "A walk down memory lane")}</h2>
            <Ornament />
            <div className="inv-story" tabIndex={0} role="region" aria-label={wedding ? "Our story photos" : "Memories"}>
              {story.map((x, i) => (
                <figure key={x.id} className="inv-polaroid" style={{ ["--tilt" as string]: `${[-3, 2, -1.5, 3, -2, 1.5][i % 6]}deg` }}>
                  <button type="button" onClick={() => { if (x.photo) setShot("story", i); }} disabled={!x.photo} data-testid="inv-story-item" aria-label={x.photo ? `Open photo: ${x.caption || x.year}` : "Photo coming soon"}>
                    {x.photo
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={x.photo} alt="" />
                      : <span className="inv-ph" aria-hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="3" y="5" width="18" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-5 4 4 3-3 4 4" /></svg><small>Photo</small></span>}
                  </button>
                  <figcaption>{x.year && <b>{x.year}</b>}{x.caption}</figcaption>
                </figure>
              ))}
            </div>
            {story.length > 1 && <p className="inv-swipe">‹ Swipe through {wedding ? "our story" : "the memories"} ›</p>}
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
                {!has("countdown") && <Countdown date={inv.date} time={inv.time} />}
                {cal && <a className="inv-pill" href={cal} download={`${title}.ics`}>📅 Add to calendar</a>}
              </div>
            )}
          </section>
        )}

        {/* Countdown to the big day. */}
        {has("countdown") && inv.date && (
          <section className="inv-sec inv-rv inv-countdown-sec" data-testid="inv-countdown-sec">
            <p className="inv-eyebrow">{E("उल्टी गिनती", inv.occasion === "wedding" || inv.occasion === "engagement" ? "Counting down to forever" : "Counting down to the day")}</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{T("शुभ घड़ी आने में", "Until the big day")}</h2>
            <Countdown date={inv.date} time={inv.time} />
            <p className="inv-small">{fmtDate(inv.date)}{inv.time && ` · ${fmtTime(inv.time)}`}</p>
          </section>
        )}

        {/* Family: bride's side and groom's side (or one family for a birthday), opening like an accordion. */}
        {(famA.length > 0 || famB.length > 0) && (
          <section className="inv-sec inv-rv" data-testid="inv-family">
            <p className="inv-eyebrow">{wedding ? "Two families, one celebration" : "With love from"}</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{wedding ? T("हमारा परिवार", "Our families") : T("परिवार", "Family")}</h2>
            <Ornament />
            <div className="inv-fam">
              {([["a", famA, w ? w.famA[1] : wedding ? `${inv.nameA || "Bride"}'s family` : "Family", w ? w.famA[0] : wedding ? "लड़की वाले" : "परिवार"], ["b", famB, w ? w.famB[1] : `${inv.nameB || "Groom"}'s family`, w ? w.famB[0] : "लड़के वाले"]] as const)
                .filter(([, list]) => list.length > 0)
                .map(([k, list, en, hi]) => (
                  <div key={k} className={`inv-fam-side ${side === k ? "open" : ""}`}>
                    <button type="button" aria-expanded={side === k} aria-controls={`fam-${k}`} onClick={() => setSide(side === k ? null : k)} data-testid={`inv-family-${k}`}>
                      <span><b>{en}</b><small lang="hi">{hi}</small></span><i aria-hidden>{side === k ? "−" : "+"}</i>
                    </button>
                    <ul id={`fam-${k}`} hidden={side !== k}>
                      {list.map((m) => (
                        <li key={m.id}><span className="mono" aria-hidden>{m.name.trim()[0]?.toUpperCase()}</span><span><b>{m.name}</b>{m.relation && <small>{m.relation}</small>}</span></li>
                      ))}
                    </ul>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* Stage 5: functions */}
        {has("events") && inv.events.length > 0 && (
          <section className="inv-sec inv-rv">
            <p className="inv-eyebrow">{E("सभी समारोह", "Swipe through the celebrations")}</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{w ? T(w.plan[0], w.plan[1]) : wedding ? T("शादी की रस्में", "The celebrations") : "Celebration plan"}</h2>
            <Ornament />
            <div className="inv-cards" data-testid="inv-events" tabIndex={0} role="region" aria-label="Functions">
              {inv.events.map((e, i) => {
                const th = functionTheme(e.name, i);
                return (
                  <button key={e.id} type="button" className="inv-card" data-testid="inv-event" onClick={() => setFn(i)} aria-label={`${e.name || "Function"}: open details`}>
                    <div className="top" style={{ background: `linear-gradient(135deg, ${th.from}, ${th.to})` }}>
                      <span aria-hidden>{th.icon}</span>
                      {going[e.id] === "yes" && <b className="inv-card-going">✓ Going</b>}
                    </div>
                    <div className="body">
                      <h3>{e.name || "Function"}</h3>
                      <p className="meta">{[e.date && fmtDate(e.date, { weekday: "short", day: "numeric", month: "short" }), fmtTime(e.time) + (e.time && e.endTime ? ` – ${fmtTime(e.endTime)}` : "")].filter(Boolean).join(" · ")}{e.place && <><br />{e.place}</>}</p>
                      {e.dress && <p className="dress"><i style={{ background: th.from }} />Dress code: {e.dress}</p>}
                      <p className="inv-card-open">Open · खोलें ›</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {inv.events.length > 1 && <p className="inv-swipe">‹ Swipe · tap a function to open it ›</p>}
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

        {/* Photo gallery: a premium grid; tap a photo to see it big. */}
        {gallery.length > 0 && (
          <section className="inv-sec inv-rv" data-testid="inv-gallery">
            <p className="inv-eyebrow">{E("तस्वीरें", "Gallery")}</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{T("यादों के पल", "Moments to treasure")}</h2>
            <Ornament />
            <div className="inv-gallery">
              {gallery.map((x, i) => (
                <button key={x.id} type="button" className="inv-gal" disabled={!x.photo} onClick={() => setShot("gallery", i)} data-testid="inv-gallery-item" aria-label={x.photo ? `Open photo: ${x.caption || i + 1}` : "Photo coming soon"}>
                  {x.photo
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={x.photo} alt="" loading="lazy" />
                    : <span className="inv-ph" aria-hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"><rect x="3" y="5" width="18" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-5 4 4 3-3 4 4" /></svg><small>{x.caption || "Photo"}</small></span>}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* RSVP (Phase 1: stays on this screen only) */}
        {showRsvp && (
          <section className="inv-sec inv-rv" data-testid="inv-rsvp">
            <p className="inv-eyebrow">RSVP</p>
            <h2 className="inv-h2" lang={lang === "en" ? undefined : "hi"}>{T("क्या आप आएँगे?", "Will you join us?")}</h2>
            <div className="inv-rsvp" role="group" aria-label="RSVP">
              {["🎉 हाँ, ज़रूर आऊँगा · Attending", "🤔 शायद · Maybe", "🙏 नहीं आ पाऊँगा · Can't come"].map((l, i) => (
                <button key={l} type="button" aria-pressed={rsvp === i} className={rsvp === i ? "sel" : ""} onClick={() => { setRsvp(i); if (i === 0) setPetalKey((k) => k + 1); }}>{l}</button>
              ))}
            </div>
            <p className="inv-thanks" role="status">{rsvp === null ? "" : ["धन्यवाद! आपका इंतज़ार रहेगा 💛", "ठीक है, बता दीजिएगा 🙂", "कोई बात नहीं, आपकी दुआएँ साथ हैं 🙏"][rsvp]}</p>
            {rsvp !== null && rsvp < 2 && (
              <div className="inv-rsvp-more" data-testid="inv-rsvp-more">
                <p className="inv-fn-q">How many of you? · कितने लोग?</p>
                <div className="inv-stepper">
                  <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="One less guest" disabled={guests <= 1}>−</button>
                  <output data-testid="inv-guests" aria-live="polite">{guests}</output>
                  <button type="button" onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))} aria-label="One more guest" disabled={guests >= maxGuests}>+</button>
                </div>
                {pass && <p className="inv-small" data-testid="inv-seats">Seats for you: up to {pass.seats} · अधिकतम {pass.seats}</p>}
                {has("events") && inv.events.length > 1 && (
                  <>
                    <p className="inv-fn-q">Which functions? · किन रस्मों में?</p>
                    <div className="inv-which">
                      {inv.events.map((e, i) => (
                        <label key={e.id} className={going[e.id] === "yes" ? "on" : ""}>
                          <input type="checkbox" checked={going[e.id] === "yes"} onChange={(ev) => setGoingAll((g) => ({ ...g, [e.id]: ev.target.checked ? "yes" : "no" }))} data-testid="inv-which" />
                          <span aria-hidden>{functionTheme(e.name, i).icon}</span> {e.name || "Function"}
                        </label>
                      ))}
                    </div>
                  </>
                )}
                <p className="inv-small" data-testid="inv-rsvp-summary">
                  {guests} {guests === 1 ? "guest" : "guests"}{has("events") && inv.events.length > 0 ? ` · ${inv.events.filter((e) => going[e.id] === "yes").length} of ${inv.events.length} functions` : ""}
                </p>
              </div>
            )}
            {rsvp !== null && (
              <div className="inv-rsvp-send">
                <label className="inv-field">Your name · आपका नाम
                  <input value={guestName} maxLength={60} onChange={(e) => { setGuestName(e.target.value); setSent(""); }} autoComplete="name" data-testid="inv-rsvp-name" />
                </label>
                <label className="inv-field">A message for the family <small>(optional)</small>
                  <textarea rows={2} value={guestMsg} maxLength={200} onChange={(e) => setGuestMsg(e.target.value)} data-testid="inv-rsvp-msg" />
                </label>
                {/* Hidden from people; bots that fill every field are ignored. */}
                <input className="inv-trap" tabIndex={-1} aria-hidden autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
                <button type="button" className="inv-btn" onClick={() => void sendRsvp()} disabled={sending} aria-busy={sending} data-testid="inv-rsvp-send">{sending ? "Sending…" : sent === "sent" ? "✓ Update my reply" : "Send my reply · भेजें"}</button>
                <p className="inv-small" role="status" data-testid="inv-rsvp-status">
                  {sent === "sent" ? "Sent to the family. धन्यवाद! Sending again updates your reply." : sent === "preview" ? "This is a preview, so nothing was sent." : sent === "error" ? (sendErr || "Couldn't send. Please try again.") : sent === "name" ? "Please write your name." : ""}
                </p>
              </div>
            )}
            <p className="inv-small">{slug ? "Only the family sees your reply." : "Preview only: RSVP replies are not sent yet."}</p>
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
      {shot !== null && shotList[shot.i]?.photo && (
        <PhotoView items={shotList} index={shot.i} onGo={(i) => setShotRaw({ g: shot.g, i })} onClose={() => setShotRaw(null)} box={mode === "embedded" ? fnBox : undefined} />
      )}
      {fn !== null && inv.events[fn] && (
        <FunctionPage inv={inv} title={title} index={fn} going={going} setGoing={setGoing} onClose={() => setFn(null)} onGo={setFn} box={mode === "embedded" ? fnBox : undefined} />
      )}
    </div>
  );
}

/** Most designs share the classic renderer; the Wedding Passport has its own page-by-page renderer. */
export function InvitationRenderer(props: Parameters<typeof ClassicRenderer>[0]) {
  const cover = templateById(props.inv.template)?.cover;
  if (cover === "passport") return <PassportRenderer {...props} />;
  if (cover === "train") return <ExpressRenderer {...props} />;
  if (cover === "parcel") return <DeliveryRenderer {...props} />;
  if (cover === "chat") return <ChatRenderer {...props} />;
  return <ClassicRenderer {...props} />;
}
