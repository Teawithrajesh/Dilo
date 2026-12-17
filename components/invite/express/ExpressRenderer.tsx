"use client";

import "./express.css";
import { useState } from "react";
import { BookFooter, BookNav, fmtDate, fmtLong, fmtTime, reducedMotion, RsvpForm, savePicture, useBook, useMusic, type BookProps } from "@/components/invite/book/book";
import { directionsLink } from "@/lib/invite/drafts";
import { drawExpressTicket, EXPRESS_NOTE, expressPages, expressTicket, stationName } from "@/lib/invite/express";
import { bars } from "@/lib/invite/passport";
import { paletteFor, templateById } from "@/lib/invite/templates";

// Shaadi Express: the wedding as a train journey. A ticket, one station per function (Haldi Junction,
// Mehendi Nagar, … Terminal), the route, the destination and "Confirm your berth" (RSVP). Same data and
// same RSVP as every other design. Styles: ./express.css; shared parts: ../book.

/** Departure-board letters that flip in one by one (a CSS flip, not a mechanical board). */
function Board({ text, testid }: { text: string; testid?: string }) {
  let k = 0; // running letter count, for the flip delay
  return (
    <p className="tx-board" aria-label={text} data-testid={testid}>
      {text.toUpperCase().split(/\s+/).filter(Boolean).map((word, w) => (
        <span key={w} className="tx-word" aria-hidden>
          {Array.from(word).map((ch, i) => <span key={i} style={{ animationDelay: `${Math.min(k++, 24) * 45}ms` }}>{ch}</span>)}
        </span>
      ))}
    </p>
  );
}

function Train() {
  return (
    <svg className="tx-train" viewBox="0 0 120 40" aria-hidden>
      <rect x="6" y="8" width="72" height="22" rx="5" fill="currentColor" />
      <path d="M78 10h18c8 0 14 6 16 14v6H78z" fill="currentColor" />
      <rect x="14" y="13" width="10" height="7" rx="1.5" fill="var(--tx-paper)" /><rect x="30" y="13" width="10" height="7" rx="1.5" fill="var(--tx-paper)" />
      <rect x="46" y="13" width="10" height="7" rx="1.5" fill="var(--tx-paper)" /><rect x="84" y="13" width="9" height="7" rx="1.5" fill="var(--tx-paper)" />
      <path d="M60 23c0-3 3-5 5-3 2-2 5 0 5 3 0 3-5 5-5 5s-5-2-5-5z" fill="var(--tx-gold)" />
      {[18, 40, 66, 92].map((c) => <circle key={c} cx={c} cy="33" r="4" fill="var(--tx-ink)" stroke="var(--tx-paper)" strokeWidth="1.5" />)}
    </svg>
  );
}

export function ExpressRenderer({ inv, mode = "full", startOpen = false, slug, pass, onReply }: BookProps) {
  const t = templateById(inv.template)!;
  const p = paletteFor(t, inv.palette);
  const showRsvp = t.sections.includes("rsvp") && !inv.rsvpOff;
  const pages = expressPages(inv, showRsvp);
  const [opened, setOpened] = useState(startOpen);
  const [opening, setOpening] = useState(false);
  const { at, dirn, go, bind } = useBook(pages.length);
  const { music, playMusic } = useMusic(inv, t.music);
  const [dl, setDl] = useState<"" | "ok" | "error">("");

  const names = `${inv.nameA || "—"} & ${inv.nameB || "—"}`;
  const date = fmtDate(inv.date);
  const ticket = expressTicket(inv, pass?.name || "Family & Friends", date, fmtTime(inv.time));
  const n = inv.events.length;
  const station = (i: number) => stationName(inv.events[i]?.name ?? "", i, n);
  const style = {
    "--tx-bg": p.bg, "--tx-paper": p.paper, "--tx-ink": p.ink, "--tx-muted": p.muted, "--tx-accent": p.accent, "--tx-gold": p.gold,
    "--tx-cover": p.coverBg, "--tx-cover-ink": p.coverInk,
    "--bk-paper": p.paper, "--bk-ink": p.ink, "--bk-muted": p.muted, "--bk-accent": p.accent, "--bk-gold": p.gold, "--bk-btn": p.button, "--bk-btn-ink": p.buttonInk,
  } as React.CSSProperties;

  const open = () => { setOpened(true); if (mode === "full" && !inv.musicOff) playMusic(true); };
  // Opening: the ticket is punched, then slides away and the journey begins.
  const start = () => { if (opening) return; if (reducedMotion()) return open(); setOpening(true); window.setTimeout(open, 1300); };

  const pic = () => savePicture(drawExpressTicket(ticket, names, p), `${inv.nameA || "bride"}-${inv.nameB || "groom"}-shaadi-express.png`, "Shaadi Express ticket");
  const download = () => { try { pic().download(); setDl("ok"); } catch { setDl("error"); } };
  const share = async () => { try { await pic().share(); } catch { setDl("error"); } };

  const pg = pages[at];
  const ev = pg.kind === "station" ? inv.events[pg.index] : null;
  const dir = directionsLink(inv);
  const famA = (inv.familyA ?? []).filter((m) => m.name.trim());
  const famB = (inv.familyB ?? []).filter((m) => m.name.trim());
  const label = (i: number) => {
    const k = pages[i];
    return k.kind === "station" ? station(k.index).en : ({ ticket: "Ticket", route: "Route", destination: "Destination", final: "Welcome", rsvp: "RSVP" } as const)[k.kind];
  };

  return (
    <div className={`tx tx--${mode}`} style={style} data-testid="invitation" data-template={t.id}>
      {!opened && (
        <div className="tx-stage">
          <div className={`tx-set ${opening ? "is-opening" : ""}`}>
            <Board text={names} />
            <div className="tx-cover inv-cover-in" data-testid="inv-cover" data-cover="train">
              <div className="tx-cover-band"><span>Shaadi Express</span><span lang="hi">शादी एक्सप्रेस</span></div>
              <div className="tx-cover-body">
                <p className="tx-cover-no">Train No. {ticket.train} · Coach LOVE</p>
                <h1 className="tx-cover-names" data-testid="inv-names">{inv.nameA || "—"} <span>&amp;</span> {inv.nameB || "—"}</h1>
                <div className="tx-cover-route"><b>Single Life</b><Train /><b>Forever</b></div>
                <p className="tx-cover-date">{fmtLong(inv.date) || date}{inv.time ? ` · ${fmtTime(inv.time)}` : ""}</p>
                {pass && <p className="tx-cover-for" data-testid="inv-for-cover">{pass.name}, your seat is reserved</p>}
              </div>
              <span className="tx-punch" aria-hidden />
            </div>
          </div>
          <button type="button" className="tx-open" onClick={start} disabled={opening} data-testid="inv-open">Board the train · सफ़र शुरू करें</button>
          <button type="button" className="tx-skip" onClick={open} data-testid="inv-skip">Skip ›<span className="sr-only"> the opening animation</span></button>
        </div>
      )}

      {opened && (
        <div className="tx-stage inv-page">
          <div className="tx-book" role="region" aria-roledescription="journey" aria-label={`Page ${at + 1} of ${pages.length}: ${label(at)}`} {...bind} data-testid="pp-book">
            <div key={at} className={`tx-page tx-turn-${dirn}`} data-testid="pp-page" data-kind={pg.kind}>
              {pg.kind === "ticket" && (
                <section>
                  <p className="tx-eyebrow">Your ticket · आपका टिकट</p>
                  <h2 className="tx-h2">All aboard the Shaadi Express!</h2>
                  {inv.hosts && <p className="tx-text">{inv.hosts}</p>}
                  <article className="tx-ticket" data-testid="tx-ticket" aria-label={`Ticket for ${ticket.passenger}`}>
                    <header><span>Shaadi Express</span><span>Train {ticket.train}</span></header>
                    <div className="tx-ticket-body">
                      <dl>
                        <div className="wide"><dt>Passenger</dt><dd data-testid="tx-passenger">{ticket.passenger}</dd></div>
                        <div><dt>From</dt><dd>{ticket.from}</dd></div><div><dt>To</dt><dd>{ticket.to}</dd></div>
                        <div><dt>Date</dt><dd>{ticket.date}</dd></div><div><dt>Departs</dt><dd>{ticket.time}</dd></div>
                        <div className="wide"><dt>PNR</dt><dd data-testid="tx-pnr">{ticket.pnr}</dd></div>
                      </dl>
                      <dl className="tx-stub">
                        <div><dt>Coach</dt><dd>{ticket.coach}</dd></div><div><dt>Berth</dt><dd>{ticket.berth}</dd></div><div><dt>Class</dt><dd>{ticket.klass}</dd></div>
                        <div className="tx-bars" aria-hidden>{bars(ticket.pnr, 26).map((b, i) => <i key={i} style={{ width: b * 1.6 }} />)}</div>
                      </dl>
                    </div>
                    <p className="tx-note">{EXPRESS_NOTE}</p>
                  </article>
                  {inv.message && <p className="tx-hand" data-testid="pp-message">{inv.message}</p>}
                  <div className="bk-row">
                    <button type="button" className="bk-btn" onClick={download} data-testid="pp-download">⬇ Download ticket</button>
                    <button type="button" className="bk-btn ghost" onClick={() => void share()} data-testid="pp-share">Share</button>
                  </div>
                  <p className="bk-small" role="status" data-testid="pp-download-status">{dl === "ok" ? "Saved as a picture." : dl === "error" ? "Couldn't make the picture on this phone." : ""}</p>
                </section>
              )}
              {ev && pg.kind === "station" && (
                <section>
                  <p className="tx-eyebrow">Stop {pg.index + 1} of {n} · Next station · अगला स्टेशन</p>
                  <div className="tx-signboard">
                    <Board text={station(pg.index).en} testid="tx-station-name" />
                    {station(pg.index).hi && <p className="tx-sign-hi" lang="hi">{station(pg.index).hi}</p>}
                    <span className="tx-platform" data-testid="tx-platform">Platform {pg.index + 1}</span>
                  </div>
                  {ev.photo && <img className="tx-photo" src={ev.photo} alt={ev.name} />}
                  <dl className="tx-facts">
                    <div><dt>Arrival</dt><dd>{fmtLong(ev.date) || "—"}</dd></div>
                    <div><dt>Time</dt><dd>{fmtTime(ev.time)}{ev.endTime ? ` – ${fmtTime(ev.endTime)}` : ""}</dd></div>
                    <div><dt>Venue</dt><dd>{ev.place || inv.venueName || "—"}</dd></div>
                    {ev.dress && <div><dt>Dress code</dt><dd>{ev.dress}</dd></div>}
                  </dl>
                  {ev.about && <p className="tx-text">{ev.about}</p>}
                  <div className="tx-track" aria-hidden><Train /></div>
                  <p className="tx-next">{pg.index + 1 < n ? <>Next stop · अगला पड़ाव: <b>{station(pg.index + 1).en}</b></> : <>Last stop · आख़िरी पड़ाव 🎉</>}</p>
                </section>
              )}
              {pg.kind === "route" && (
                <section>
                  <p className="tx-eyebrow">Route · पूरा सफ़र</p>
                  <h2 className="tx-h2">Your journey, stop by stop</h2>
                  <ol className="tx-route">
                    {inv.events.map((e, i) => (
                      <li key={e.id}>
                        <button type="button" onClick={() => go(pages.findIndex((k) => k.kind === "station" && k.index === i))} data-testid="tx-route-stop">
                          <b>{station(i).en}</b><small>{fmtDate(e.date)} · {fmtTime(e.time)}</small>
                        </button>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              {pg.kind === "destination" && (
                <section>
                  <p className="tx-eyebrow">Final destination · मंज़िल</p>
                  <h2 className="tx-h2">Where the journey leads</h2>
                  <Train />
                  <p className="tx-venue" data-testid="pp-venue">{inv.venueName || "—"}</p>
                  {inv.venueAddress && <p className="tx-text">{inv.venueAddress}</p>}
                  {dir && <a className="bk-btn" href={dir} target="_blank" rel="noopener noreferrer" data-testid="pp-directions">📍 Get directions</a>}
                </section>
              )}
              {pg.kind === "final" && (
                <section>
                  <p className="tx-eyebrow">Welcome aboard · स्वागत है</p>
                  <h2 className="tx-h2">The best journeys are shared.</h2>
                  <p className="tx-text">{inv.closing || "Come travel with us to the start of our forever. Your presence is our greatest gift."}</p>
                  {(famA.length > 0 || famB.length > 0) && (
                    <div className="tx-fams">
                      {[famA, famB].map((f, i) => f.length > 0 && <ul key={i}>{f.map((m) => <li key={m.id}>{m.name}{m.relation && <small> · {m.relation}</small>}</li>)}</ul>)}
                    </div>
                  )}
                  <p className="tx-hand">With love,{inv.signOff ? <><br />{inv.signOff.replace(/^—\s*/, "")}</> : null}</p>
                  {showRsvp && <button type="button" className="bk-btn" onClick={() => go(pages.length - 1)} data-testid="pp-to-rsvp">Confirm your berth · सीट पक्की करें</button>}
                </section>
              )}
              {pg.kind === "rsvp" && (
                <section data-testid="inv-rsvp">
                  <p className="tx-eyebrow">Reservation · RSVP</p>
                  <h2 className="tx-h2">Confirm your berth</h2>
                  <RsvpForm inv={inv} slug={slug} pass={pass} onReply={onReply}
                    answers={[["yes", "🎉 Coming · आऊँगा"], ["maybe", "🤔 Waitlist · शायद"], ["no", "🙏 Can't travel · नहीं"]]}
                    stamp={<div className="tx-cnf" data-testid="tx-cnf" aria-hidden><b>CNF</b><span>Berth confirmed</span></div>} />
                </section>
              )}
            </div>
          </div>
          <BookNav at={at} count={pages.length} go={go} label={label} />
          <BookFooter inv={inv} music={music} playMusic={playMusic} />
        </div>
      )}
    </div>
  );
}
