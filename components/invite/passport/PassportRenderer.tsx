"use client";

import "./passport.css";
import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";
import { directionsLink } from "@/lib/invite/drafts";
import { startMusic, tuneOf, type Player } from "@/lib/invite/music";
import { bars, drawTickets, passportPages, serial, TICKET_NOTE, tickets, type Ticket } from "@/lib/invite/passport";
import { deviceKey, passReplyId, saveReply, type GuestReply } from "@/lib/invite/publish";
import { paletteFor, templateById } from "@/lib/invite/templates";
import type { Invitation } from "@/lib/invite/types";

// The Wedding Passport: a passport that opens page by page (welcome, identity, one visa stamp per
// function, destination, two boarding passes, final page, RSVP). Same data and same RSVP as every
// other design; only the look is different. Styles: ./passport.css.

type Props = {
  inv: Invitation; mode?: "full" | "embedded"; startOpen?: boolean; slug?: string;
  pass?: { code: string; name: string; seats: number };
  onReply?: (r: Omit<GuestReply, "id" | "at">, guestKey: string) => Promise<{ ok: true } | { ok: false; error: string }>;
};

const fmtDate = (iso: string) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }).toUpperCase() : "—");
const fmtLong = (iso: string) => (iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "");
const fmtTime = (t: string) => {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const STAMPS = ["round", "rect", "oval", "hex"] as const;

function Emblem({ initials }: { initials: string }) {
  return (
    <svg className="pp-emblem" viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
      <path d="M60 18l5 8-5 8-5-8zM60 86l5 8-5 8-5-8zM18 60l8-5 8 5-8 5zM86 60l8-5 8 5-8 5z" fill="currentColor" />
      <text x="60" y="66" textAnchor="middle" fontSize="20" fill="currentColor" fontFamily="Cinzel, Georgia, serif">{initials}</text>
    </svg>
  );
}

// Cover art: a gold compass rose with tiny hearts (our own mark, never a national emblem).
function Compass({ initials }: { initials: string }) {
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
  return (
    <svg className="pp-compass" viewBox="0 0 160 160" aria-hidden>
      <circle cx="80" cy="80" r="62" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="80" cy="80" r="54" fill="none" stroke="currentColor" strokeWidth=".8" strokeDasharray="1.5 3.5" />
      {rays.map((a) => <line key={a} x1="80" y1="22" x2="80" y2={a % 90 ? "28" : "32"} stroke="currentColor" strokeWidth="1" transform={`rotate(${a} 80 80)`} />)}
      <path d="M80 8 88 72 152 80 88 88 80 152 72 88 8 80 72 72Z" fill="currentColor" opacity=".9" />
      <path d="M80 34 84 76 126 80 84 84 80 126 76 84 34 80 76 76Z" fill="var(--pp-cover)" opacity=".55" transform="rotate(45 80 80)" />
      <circle cx="80" cy="80" r="15" fill="var(--pp-cover)" stroke="currentColor" strokeWidth="1.2" />
      <text x="80" y="85" textAnchor="middle" fontSize="13" fill="currentColor" fontFamily="Cinzel, Georgia, serif">{initials}</text>
      {[[40, 30], [124, 40], [128, 124], [34, 120]].map(([x, y]) => <path key={x} d={`M${x} ${y + 3}c-3-3-6-5-6-8a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 3-3 5-6 8z`} fill="currentColor" />)}
    </svg>
  );
}

function Plane() {
  return (
    <svg className="pp-plane" viewBox="0 0 64 64" aria-hidden>
      <path d="M58 32c0-2.2-1.8-3-4-3H40L26 8h-6l7 21H15l-5-6H5l3 9-3 9h5l5-6h12l-7 21h6l14-21h14c2.2 0 4-.8 4-3z" fill="url(#pp-foil)" stroke="#7a5a1e" strokeWidth=".8" />
      <defs><linearGradient id="pp-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff1c4" /><stop offset=".45" stopColor="#d8b25e" /><stop offset=".7" stopColor="#a47a2c" /><stop offset="1" stopColor="#f3dc9a" /></linearGradient></defs>
    </svg>
  );
}

// A dotted flight path that loops into a heart, ending in a small plane.
function HeartPath() {
  return (
    <svg className="pp-heartpath" viewBox="0 0 240 70" aria-hidden>
      <path d="M8 58 C 50 58, 70 40, 104 40 C 96 22, 120 12, 126 30 C 132 12, 156 22, 148 40 C 140 52, 120 56, 126 30 M148 40 C 180 40, 196 26, 222 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 5" strokeLinecap="round" />
      <path d="M232 14l-12 1 4 3-3 4 3 1 3-3 3 2 1-3-3-2z" fill="currentColor" />
    </svg>
  );
}

function BoardingPass({ t, qr }: { t: Ticket; qr: string }) {
  return (
    <article className="pp-ticket" data-testid={`pp-ticket-${t.side}`} aria-label={`${t.title}: boarding pass for ${t.passenger}`}>
      <header className="pp-ticket-head"><span>✈ Forever Airways</span><span>Boarding pass</span></header>
      <div className="pp-ticket-body">
        <div className="pp-ticket-main">
          <p className="pp-ticket-title">{t.title}</p>
          <dl>
            <div className="wide"><dt>Passenger</dt><dd data-testid="pp-passenger">{t.passenger}</dd></div>
            <div><dt>From</dt><dd>{t.from}</dd></div><div><dt>To</dt><dd>{t.to}</dd></div>
            <div><dt>Flight</dt><dd>{t.flight}</dd></div><div><dt>Date</dt><dd>{t.date}</dd></div>
            <div><dt>Boarding</dt><dd>{t.time}</dd></div>
          </dl>
        </div>
        <div className="pp-ticket-stub">
          <dl><div><dt>Seat</dt><dd>{t.seat}</dd></div><div><dt>Gate</dt><dd>{t.gate}</dd></div><div><dt>No.</dt><dd>{t.serial}</dd></div></dl>
          {qr
            ? <span className="pp-qr" data-testid="pp-qr" role="img" aria-label="QR code of this invitation" dangerouslySetInnerHTML={{ __html: qr }} />
            : <span className="pp-bars" aria-hidden>{bars(t.serial, 26).map((b, i) => <i key={i} style={{ width: b * 2 }} />)}</span>}
        </div>
      </div>
      <p className="pp-ticket-note">{TICKET_NOTE}</p>
    </article>
  );
}

export function PassportRenderer({ inv, mode = "full", startOpen = false, slug, pass, onReply }: Props) {
  const t = templateById(inv.template)!;
  const p = paletteFor(t, inv.palette);
  const showRsvp = t.sections.includes("rsvp") && !inv.rsvpOff;
  const pages = passportPages(inv, showRsvp);
  const [opened, setOpened] = useState(startOpen);
  const [opening, setOpening] = useState(false);
  const [at, setAt] = useState(0);
  const [dirn, setDirn] = useState<"next" | "prev">("next");
  const [music, setMusic] = useState(false);
  const player = useRef<Player | null>(null);
  const x0 = useRef<number | null>(null);
  const [dl, setDl] = useState<"" | "ok" | "error">("");
  // RSVP (same rules as the classic designs: honest errors, never a fake success).
  const [answer, setAnswer] = useState<GuestReply["answer"] | null>(null);
  const [guests, setGuests] = useState(1);
  const [which, setWhich] = useState<Record<string, boolean>>({});
  const [name, setName] = useState(pass?.name ?? "");
  const [msg, setMsg] = useState("");
  const [trap, setTrap] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<"" | "sent" | "preview" | "error" | "name">("");
  const [err, setErr] = useState("");

  useEffect(() => () => { player.current?.stop(); player.current = null; }, [inv.music, inv.musicOff]);
  useEffect(() => { setAt((a) => Math.min(a, pages.length - 1)); }, [pages.length]);

  const url = slug && typeof window !== "undefined" ? window.location.href : "";
  const qr = useMemo(() => {
    if (!url) return "";
    const q = qrcode(0, "M"); q.addData(url); q.make();
    return q.createSvgTag({ cellSize: 3, margin: 1, scalable: true });
  }, [url]);

  const initials = `${(inv.nameA[0] || "").toUpperCase()}${(inv.nameB[0] || "").toUpperCase()}`;
  const date = fmtDate(inv.date);
  const list = tickets(inv, date, fmtTime(inv.time));
  const style = {
    "--pp-bg": p.bg, "--pp-paper": p.paper, "--pp-ink": p.ink, "--pp-muted": p.muted, "--pp-accent": p.accent,
    "--pp-gold": p.gold, "--pp-cover": p.coverBg, "--pp-cover-ink": p.coverInk, "--pp-btn": p.button, "--pp-btn-ink": p.buttonInk,
  } as React.CSSProperties;

  const playMusic = (on: boolean) => {
    if (on && !player.current) player.current = startMusic(tuneOf(inv.music, t.music));
    else player.current?.setMuted(!on);
    setMusic(on && !!player.current);
  };
  const open = () => { setOpened(true); if (mode === "full" && !inv.musicOff) playMusic(true); };
  // Opening: the plane flies off the gold thread, the boarding pass slides out, the cover swings open.
  const reduce = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const start = () => { if (opening) return; if (reduce()) return open(); setOpening(true); window.setTimeout(open, 1700); };
  const go = (i: number) => { if (i < 0 || i >= pages.length || i === at) return; setDirn(i > at ? "next" : "prev"); setAt(i); };
  const onDown = (e: React.PointerEvent) => { x0.current = e.clientX; };
  const onUp = (e: React.PointerEvent) => {
    if (x0.current === null) return;
    const dx = e.clientX - x0.current; x0.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? at + 1 : at - 1);
  };
  const onKey = (e: React.KeyboardEvent) => { if (e.key === "ArrowRight") go(at + 1); if (e.key === "ArrowLeft") go(at - 1); };

  const download = () => {
    try {
      const a = document.createElement("a");
      a.href = drawTickets(list, p); a.download = `${(inv.nameA || "bride")}-${(inv.nameB || "groom")}-tickets.png`.replace(/[^\w.-]+/g, "-");
      a.click(); setDl("ok");
    } catch { setDl("error"); }
  };
  const share = async () => {
    try {
      const blob = await (await fetch(drawTickets(list, p))).blob();
      const file = new File([blob], "wedding-tickets.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "Wedding tickets" }); return; }
    } catch { /* fall back to the download below */ }
    download();
  };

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

  const pg = pages[at];
  const ev = pg.kind === "visa" ? inv.events[pg.index] : null;
  const dir = directionsLink(inv);
  const famA = (inv.familyA ?? []).filter((m) => m.name.trim());
  const famB = (inv.familyB ?? []).filter((m) => m.name.trim());
  const label = (k: (typeof pages)[number]) => k.kind === "visa" ? (inv.events[k.index]?.name || "Function") : k.kind[0].toUpperCase() + k.kind.slice(1);

  return (
    <div className={`pp pp--${mode} ${opened ? "is-open" : ""}`} style={style} data-testid="invitation" data-template={t.id}>
      {!opened && (
        <div className="pp-stage">
          <div className={`pp-set ${opening ? "is-opening" : ""}`}>
            <div className="pp-peek" aria-hidden>
              <span className="pp-peek-band">RSVP</span>
              <span className="pp-peek-text">Boarding pass · scan inside</span>
              <span className="pp-peek-bars" />
            </div>
            <div className="pp-cover inv-cover-in" data-testid="inv-cover" data-cover="passport">
              <p className="pp-cover-top">Passport</p>
              <p className="pp-cover-rep">Wedding Invitation</p>
              <div className="pp-crest">
                <Compass initials={initials} />
                <span className="pp-thread" aria-hidden />
                <Plane />
              </div>
              <h1 className="pp-cover-names" data-testid="inv-names">{inv.nameA || "—"} <span>&amp;</span> {inv.nameB || "—"}</h1>
              <p className="pp-cover-ed">{inv.date ? inv.date.split("-").reverse().join(" · ") : date}</p>
              {pass && <p className="pp-cover-for" data-testid="inv-for-cover">{pass.name}, you are invited</p>}
              <span className="pp-passchip" aria-hidden />
            </div>
          </div>
          <button type="button" className="pp-open" onClick={start} disabled={opening} data-testid="inv-open">Open your passport · पासपोर्ट खोलिए</button>
          <button type="button" className="pp-skip" onClick={open} data-testid="inv-skip">Skip ›<span className="sr-only"> the opening animation</span></button>
        </div>
      )}

      {opened && (
        <div className="pp-stage inv-page">
          <div className="pp-book" role="region" aria-roledescription="passport" aria-label={`Page ${at + 1} of ${pages.length}: ${label(pg)}`}
            tabIndex={0} onKeyDown={onKey} onPointerDown={onDown} onPointerUp={onUp} data-testid="pp-book">
            <div className="pp-left" aria-hidden><Emblem initials={initials} /><p>Republic of Love</p><p className="pp-left-names">{inv.nameA} &amp; {inv.nameB}</p><HeartPath /></div>
            <div key={at} className={`pp-page pp-turn-${dirn}`} data-testid="pp-page" data-kind={pg.kind}>
              {pg.kind === "welcome" && (
                <section>
                  <p className="pp-eyebrow">Page 1 · Welcome</p>
                  <h2 className="pp-h2">Welcome, Dear Traveller!</h2>
                  <p className="pp-text">Your journey to celebrate love begins here. This passport grants you exclusive access to the most beautiful celebration of our lives.</p>
                  {inv.coverPhoto && <img className="pp-photo" src={inv.coverPhoto} alt={`${inv.nameA} and ${inv.nameB}`} />}
                  <dl className="pp-facts">
                    <div><dt>Travellers</dt><dd>Family &amp; Friends</dd></div>
                    <div><dt>Destination</dt><dd>Forever Together</dd></div>
                    <div><dt>Journey date</dt><dd data-testid="pp-date">{fmtLong(inv.date) || "—"}</dd></div>
                  </dl>
                  {inv.hosts && <p className="pp-small">{inv.hosts}</p>}
                  <HeartPath />
                  <p className="pp-eyebrow">Turn the page · पन्ना पलटिए →</p>
                </section>
              )}
              {pg.kind === "identity" && (
                <section className="pp-data">
                  <p className="pp-eyebrow">Identity · पहचान</p>
                  <h2 className="pp-h2">Passport to Wedding</h2>
                  <dl className="pp-data-top">
                    <div><dt>Type</dt><dd>Wedding</dd></div>
                    <div><dt>Code</dt><dd>LOVE</dd></div>
                    <div><dt>Passport no.</dt><dd>{`WP-${serial(inv.id || `${inv.nameA}|${inv.nameB}`, "p")}`}</dd></div>
                  </dl>
                  <div className="pp-ids">
                    {([["a", inv.nameA, inv.photoA, inv.parentsA, "Bride"], ["b", inv.nameB, inv.photoB, inv.parentsB, "Groom"]] as const).map(([k, n, ph, par, role]) => (
                      <div key={k} className="pp-id" data-testid={`pp-id-${k}`}>
                        <div className="pp-id-photo">{ph ? <img src={ph} alt={n} /> : <span aria-hidden>{(n[0] || "?").toUpperCase()}</span>}</div>
                        <p className="pp-id-role">{role}</p>
                        <p className="pp-id-name">{n || "—"}</p>
                        {par && <p className="pp-small">{par}</p>}
                      </div>
                    ))}
                  </div>
                  <dl className="pp-data-grid">
                    <div><dt>Date</dt><dd>{fmtDate(inv.date) || "—"}</dd></div>
                    <div><dt>Time</dt><dd>{fmtTime(inv.time)}</dd></div>
                    <div><dt>Location</dt><dd>{inv.venueName || "—"}</dd></div>
                  </dl>
                  <div className="pp-stamp pp-stamp--round pp-data-stamp" aria-hidden><span>Love</span><b>{initials}</b><span>Forever</span></div>
                  {inv.message && <p className="pp-hand" data-testid="pp-message">{inv.message}</p>}
                  <p className="pp-mrz" aria-hidden>
                    {`P<LOVE<${(inv.nameA || "BRIDE").toUpperCase().replace(/\s+/g, "<")}<<${(inv.nameB || "GROOM").toUpperCase().replace(/\s+/g, "<")}`.padEnd(44, "<").slice(0, 44)}
                    <br />{`${(inv.date || "").replace(/-/g, "")}<WEDDING<FOREVER<TOGETHER`.padEnd(44, "<").slice(0, 44)}
                  </p>
                </section>
              )}
              {ev && pg.kind === "visa" && (
                <section className="pp-visa">
                  <p className="pp-eyebrow">Visa · Entry {pg.index + 1} of {inv.events.length}</p>
                  <h2 className="pp-h2" data-testid="pp-visa-name">{ev.name || "Function"}</h2>
                  <div className={`pp-stamp pp-stamp--${STAMPS[pg.index % STAMPS.length]}`} data-testid="pp-stamp" aria-hidden>
                    <span>{(ev.name || "Function").toUpperCase()}</span><b>{fmtDate(ev.date)}</b><span>Admitted</span>
                  </div>
                  {ev.photo && <img className="pp-photo" src={ev.photo} alt={ev.name} />}
                  <dl className="pp-facts">
                    <div><dt>Date</dt><dd>{fmtLong(ev.date) || "—"}</dd></div>
                    <div><dt>Time</dt><dd>{fmtTime(ev.time)}{ev.endTime ? ` – ${fmtTime(ev.endTime)}` : ""}</dd></div>
                    <div><dt>Venue</dt><dd>{ev.place || inv.venueName || "—"}</dd></div>
                    {ev.dress && <div><dt>Dress code</dt><dd>{ev.dress}</dd></div>}
                  </dl>
                  {ev.about && <p className="pp-text">{ev.about}</p>}
                </section>
              )}
              {pg.kind === "destination" && (
                <section>
                  <p className="pp-eyebrow">Destination</p>
                  <h2 className="pp-h2">Your destination awaits</h2>
                  <div className="pp-map" aria-hidden><i className="pin" /><HeartPath /></div>
                  <p className="pp-venue" data-testid="pp-venue">{inv.venueName || "—"}</p>
                  {inv.venueAddress && <p className="pp-text">{inv.venueAddress}</p>}
                  {dir && <a className="pp-btn" href={dir} target="_blank" rel="noopener noreferrer" data-testid="pp-directions">📍 Get directions</a>}
                </section>
              )}
              {pg.kind === "tickets" && (
                <section>
                  <p className="pp-eyebrow">Now boarding</p>
                  <h2 className="pp-h2">Two souls. One destination.</h2>
                  <div className="pp-tickets">{list.map((k) => <BoardingPass key={k.side} t={k} qr={qr} />)}</div>
                  <div className="pp-row">
                    <button type="button" className="pp-btn" onClick={download} data-testid="pp-download">⬇ Download tickets</button>
                    <button type="button" className="pp-btn ghost" onClick={() => void share()} data-testid="pp-share">Share</button>
                  </div>
                  <p className="pp-small" role="status" data-testid="pp-download-status">{dl === "ok" ? "Saved as a picture." : dl === "error" ? "Couldn't make the picture on this phone." : ""}</p>
                </section>
              )}
              {pg.kind === "final" && (
                <section>
                  <Emblem initials={initials} />
                  <h2 className="pp-h2">Your presence is our greatest gift.</h2>
                  <p className="pp-text">{inv.closing || "We warmly invite you to join our family and celebrate the beginning of our forever journey."}</p>
                  {(famA.length > 0 || famB.length > 0) && (
                    <div className="pp-fams">
                      {[famA, famB].map((f, i) => f.length > 0 && <ul key={i}>{f.map((m) => <li key={m.id}>{m.name}{m.relation && <small> · {m.relation}</small>}</li>)}</ul>)}
                    </div>
                  )}
                  <p className="pp-hand">With love,{inv.signOff ? <><br />{inv.signOff.replace(/^—\s*/, "")}</> : null}</p>
                  {showRsvp && <button type="button" className="pp-btn" onClick={() => go(pages.length - 1)} data-testid="pp-to-rsvp">RSVP · जवाब दीजिए</button>}
                </section>
              )}
              {pg.kind === "rsvp" && (
                <section className="pp-rsvpcard" data-testid="inv-rsvp">
                  <p className="pp-rsvpband" aria-hidden><span>✈ Boarding pass</span><span>RSVP</span></p>
                  <p className="pp-eyebrow">Immigration · RSVP</p>
                  <h2 className="pp-h2">Will you join the journey?</h2>
                  {sent === "sent" && <div className="pp-stamp pp-stamp--approved" data-testid="pp-approved" aria-hidden><span>Entry</span><b>Approved</b><span>{date}</span></div>}
                  <div className="pp-row" role="group" aria-label="RSVP">
                    {([["yes", "🎉 Attending · आऊँगा"], ["maybe", "🤔 Maybe · शायद"], ["no", "🙏 Can't come · नहीं"]] as const).map(([v, l]) => (
                      <button key={v} type="button" className={`pp-chip ${answer === v ? "on" : ""}`} aria-pressed={answer === v} onClick={() => { setAnswer(v); setSent(""); }} data-testid={`pp-rsvp-${v}`}>{l}</button>
                    ))}
                  </div>
                  {answer && answer !== "no" && (
                    <>
                      <div className="pp-stepper">
                        <button type="button" onClick={() => setGuests((g) => Math.max(1, g - 1))} aria-label="One less guest" disabled={guests <= 1}>−</button>
                        <output data-testid="inv-guests" aria-live="polite">{guests}</output>
                        <button type="button" onClick={() => setGuests((g) => Math.min(pass?.seats ?? 20, g + 1))} aria-label="One more guest" disabled={guests >= (pass?.seats ?? 20)}>+</button>
                      </div>
                      {inv.events.length > 1 && (
                        <div className="pp-which">
                          {inv.events.map((e) => (
                            <label key={e.id}><input type="checkbox" checked={!!which[e.id]} onChange={(x) => setWhich((w) => ({ ...w, [e.id]: x.target.checked }))} data-testid="inv-which" /> {e.name || "Function"}</label>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  {answer && (
                    <div className="pp-form">
                      <label>Your name · आपका नाम<input value={name} maxLength={60} autoComplete="name" onChange={(e) => { setName(e.target.value); setSent(""); }} data-testid="inv-rsvp-name" /></label>
                      <label>A message <small>(optional)</small><textarea rows={2} maxLength={200} value={msg} onChange={(e) => setMsg(e.target.value)} data-testid="inv-rsvp-msg" /></label>
                      <input className="inv-trap" tabIndex={-1} aria-hidden autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
                      <button type="button" className="pp-btn" onClick={() => void send()} disabled={sending} aria-busy={sending} data-testid="inv-rsvp-send">{sending ? "Sending…" : sent === "sent" ? "✓ Update my reply" : "Send my reply · भेजें"}</button>
                    </div>
                  )}
                  <p className="pp-small" role="status" data-testid="inv-rsvp-status">
                    {sent === "sent" ? "Sent to the family. धन्यवाद! Sending again updates your reply." : sent === "preview" ? "This is a preview, so nothing was sent." : sent === "error" ? (err || "Couldn't send. Please try again.") : sent === "name" ? "Please write your name." : ""}
                  </p>
                  <p className="pp-small">{slug ? "Only the family sees your reply." : "Preview only: RSVP replies are not sent yet."}</p>
                </section>
              )}
            </div>
          </div>
          <nav className="pp-nav" aria-label="Passport pages">
            <button type="button" onClick={() => go(at - 1)} disabled={at === 0} data-testid="pp-prev" aria-label="Previous page">‹</button>
            <div className="pp-dots">
              {pages.map((k, i) => <button key={i} type="button" aria-label={`Page ${i + 1}: ${label(k)}`} aria-current={i === at ? "page" : undefined} onClick={() => go(i)} data-testid="pp-dot" />)}
            </div>
            <button type="button" onClick={() => go(at + 1)} disabled={at === pages.length - 1} data-testid="pp-next" aria-label="Next page">›</button>
          </nav>
          {!inv.musicOff && (
            <button type="button" className="pp-music" aria-pressed={music} onClick={() => playMusic(!music)} data-testid="inv-music">{music ? "♫ Music on" : "♪ Play music"}</button>
          )}
          <p className="pp-made">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="" width={666} height={705} />Made with DILO Wish
          </p>
        </div>
      )}
    </div>
  );
}
