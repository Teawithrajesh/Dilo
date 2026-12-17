"use client";

import "./delivery.css";
import { useState } from "react";
import { BookFooter, BookNav, fmtDate, fmtLong, fmtTime, reducedMotion, RsvpForm, useBook, useMusic, type BookProps } from "@/components/invite/book/book";
import { directionsLink } from "@/lib/invite/drafts";
import { DELIVERY_NOTE, deliveryPages, orderId } from "@/lib/invite/delivery";
import { paletteFor, templateById } from "@/lib/invite/templates";

// Special Delivery (baby shower): a parcel "packed with love". Tracking timeline, one checkpoint per
// function, the delivery address, a note from the parents and an RSVP that gets a DELIVERED stamp only
// after a real save. Gender-neutral by rule (PCPNDT). Styles: ./delivery.css; shared parts: ../book.

/** Balloons that float up when the parcel opens (decoration only). */
function Balloons() {
  return (
    <div className="dl-balloons" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ left: `${8 + i * 21}%`, animationDelay: `${(i % 3) * 120}ms` }} />)}
    </div>
  );
}

export function DeliveryRenderer({ inv, mode = "full", startOpen = false, slug, pass, onReply }: BookProps) {
  const t = templateById(inv.template)!;
  const p = paletteFor(t, inv.palette);
  const showRsvp = t.sections.includes("rsvp") && !inv.rsvpOff;
  const pages = deliveryPages(inv, showRsvp);
  const [opened, setOpened] = useState(startOpen);
  const [opening, setOpening] = useState(false);
  const { at, dirn, go, bind } = useBook(pages.length);
  const { music, playMusic } = useMusic(inv, t.music);

  const from = [inv.nameA, inv.nameB].filter((s) => s.trim()).join(" & ") || "—";
  const to = pass?.name || "Our Family & Friends";
  const style = {
    "--dl-bg": p.bg, "--dl-paper": p.paper, "--dl-ink": p.ink, "--dl-muted": p.muted, "--dl-accent": p.accent, "--dl-gold": p.gold,
    "--dl-cover": p.coverBg, "--dl-cover-ink": p.coverInk,
    "--bk-paper": p.paper, "--bk-ink": p.ink, "--bk-muted": p.muted, "--bk-accent": p.accent, "--bk-gold": p.gold, "--bk-btn": p.button, "--bk-btn-ink": p.buttonInk,
  } as React.CSSProperties;

  const open = () => { setOpened(true); if (mode === "full" && !inv.musicOff) playMusic(true); };
  // Opening: the tape peels, the lid lifts, balloons float up.
  const start = () => { if (opening) return; if (reducedMotion()) return open(); setOpening(true); window.setTimeout(open, 1500); };

  const pg = pages[at];
  const ev = pg.kind === "stop" ? inv.events[pg.index] : null;
  const n = inv.events.length;
  const dir = directionsLink(inv);
  const famA = (inv.familyA ?? []).filter((m) => m.name.trim());
  const famB = (inv.familyB ?? []).filter((m) => m.name.trim());
  const due = (inv.dueMonth ?? "").trim();
  const label = (i: number) => {
    const k = pages[i];
    return k.kind === "stop" ? inv.events[k.index]?.name || "Function" : ({ tracking: "Tracking", address: "Address", note: "Note", rsvp: "RSVP" } as const)[k.kind];
  };
  const steps: { key: string; title: string; detail?: string; state: "done" | "now" | "next" }[] = [
    { key: "love", title: "Love confirmed · प्यार पक्का", state: "done" },
    { key: "packed", title: "Packed with love · प्यार से पैक", state: "done" },
    { key: "party", title: "Godh bharai celebration · गोद भराई", detail: [fmtLong(inv.date) || fmtDate(inv.date), inv.time && fmtTime(inv.time), inv.venueName].filter(Boolean).join(" · "), state: "now" },
    { key: "out", title: "Out for delivery · रास्ते में", state: "next" },
    { key: "arrive", title: "Arriving soon 👶 · जल्द आ रहा है", detail: due ? `Expected ${due}` : undefined, state: "next" },
  ];

  return (
    <div className={`dl dl--${mode}`} style={style} data-testid="invitation" data-template={t.id}>
      {!opened && (
        <div className="dl-stage">
          <p className="dl-kicker">{pass ? `${pass.name}, you've got a parcel!` : "You've got a parcel!"} 📦 <span lang="hi">आपके लिए</span></p>
          <div className={`dl-parcel ${opening ? "is-opening" : ""}`}>
            {opening && <Balloons />}
            <div className="dl-lid" aria-hidden />
            <div className="dl-box inv-cover-in" data-testid="inv-cover" data-cover="parcel">
              <span className="dl-tape" aria-hidden>FRAGILE · Handle with love · नाज़ुक है</span>
              <div className="dl-label">
                <p className="dl-label-top"><span>Special Delivery</span><span lang="hi">ख़ास पार्सल</span></p>
                <dl>
                  <div><dt>To</dt><dd data-testid="dl-to">{to}</dd></div>
                  <div><dt>From</dt><dd><h1 className="dl-names" data-testid="inv-names">{from}</h1></dd></div>
                  <div><dt>Deliver on</dt><dd>{fmtLong(inv.date) || "—"}{inv.time ? ` · ${fmtTime(inv.time)}` : ""}</dd></div>
                </dl>
                <p className="dl-arrows" aria-hidden>↑↑ This side up</p>
                <span className="dl-sticker" aria-hidden>🍼<small>with love</small></span>
              </div>
            </div>
          </div>
          <button type="button" className="dl-open" onClick={start} disabled={opening} data-testid="inv-open">Open the parcel · पार्सल खोलिए</button>
          <button type="button" className="dl-skip" onClick={open} data-testid="inv-skip">Skip ›<span className="sr-only"> the opening animation</span></button>
        </div>
      )}

      {opened && (
        <div className="dl-stage inv-page">
          <div className="dl-book" role="region" aria-roledescription="parcel" aria-label={`Page ${at + 1} of ${pages.length}: ${label(at)}`} {...bind} data-testid="pp-book">
            <div key={at} className={`dl-page dl-turn-${dirn}`} data-testid="pp-page" data-kind={pg.kind}>
              {pg.kind === "tracking" && (
                <section>
                  <p className="dl-eyebrow">Track your parcel · पार्सल कहाँ है</p>
                  <h2 className="dl-h2">A little bundle of joy is on the way!</h2>
                  <p className="dl-order">Order ID <b data-testid="dl-order">{orderId(inv)}</b></p>
                  {inv.hosts && <p className="dl-text">{inv.hosts}</p>}
                  <ol className="dl-track" data-testid="dl-track">
                    {steps.map((s) => (
                      <li key={s.key} className={`is-${s.state}`} data-testid="dl-step" data-state={s.state}>
                        <span className="dl-dot" aria-hidden>{s.state === "done" ? "✓" : ""}</span>
                        <b>{s.title}</b>
                        {s.state === "now" && <em>You&apos;re invited</em>}
                        {s.detail && <small data-testid={s.key === "arrive" ? "dl-due" : undefined}>{s.detail}</small>}
                      </li>
                    ))}
                  </ol>
                  <p className="dl-note">{DELIVERY_NOTE}</p>
                </section>
              )}
              {ev && pg.kind === "stop" && (
                <section>
                  <p className="dl-eyebrow">Checkpoint {pg.index + 1} of {n} · पड़ाव</p>
                  <h2 className="dl-h2" data-testid="dl-stop-name">{ev.name || "Function"}</h2>
                  {ev.photo && <img className="dl-photo" src={ev.photo} alt={ev.name} />}
                  <dl className="dl-facts">
                    <div><dt>Date</dt><dd>{fmtLong(ev.date) || "—"}</dd></div>
                    <div><dt>Time</dt><dd>{fmtTime(ev.time)}{ev.endTime ? ` – ${fmtTime(ev.endTime)}` : ""}</dd></div>
                    <div><dt>Where</dt><dd>{ev.place || inv.venueName || "—"}</dd></div>
                    {ev.dress && <div><dt>Dress</dt><dd>{ev.dress}</dd></div>}
                  </dl>
                  {ev.about && <p className="dl-text">{ev.about}</p>}
                  <p className="dl-scan" aria-hidden>📦 Scanned · {pg.index + 1 < n ? "next checkpoint ›" : "last checkpoint 🎉"}</p>
                </section>
              )}
              {pg.kind === "address" && (
                <section>
                  <p className="dl-eyebrow">Delivery address · पता</p>
                  <h2 className="dl-h2">Where the love is delivered</h2>
                  <div className="dl-addr">
                    <p className="dl-venue" data-testid="pp-venue">{inv.venueName || "—"}</p>
                    {inv.venueAddress && <p className="dl-text">{inv.venueAddress}</p>}
                  </div>
                  {dir && <a className="bk-btn" href={dir} target="_blank" rel="noopener noreferrer" data-testid="pp-directions">📍 Get directions</a>}
                </section>
              )}
              {pg.kind === "note" && (
                <section>
                  <p className="dl-eyebrow">A note inside the box · दिल से</p>
                  {inv.message && <p className="dl-hand" data-testid="pp-message">{inv.message}</p>}
                  <p className="dl-text">{inv.closing || "Your blessings are the best gift for the little one."}</p>
                  {(famA.length > 0 || famB.length > 0) && (
                    <div className="dl-fams">
                      {[famA, famB].map((f, i) => f.length > 0 && <ul key={i}>{f.map((m) => <li key={m.id}>{m.name}{m.relation && <small> · {m.relation}</small>}</li>)}</ul>)}
                    </div>
                  )}
                  <p className="dl-hand">With love,{inv.signOff ? <><br />{inv.signOff.replace(/^—\s*/, "")}</> : null}</p>
                  {showRsvp && <button type="button" className="bk-btn" onClick={() => go(pages.length - 1)} data-testid="pp-to-rsvp">Confirm you&apos;ll be there · बताइए</button>}
                </section>
              )}
              {pg.kind === "rsvp" && (
                <section data-testid="inv-rsvp">
                  <p className="dl-eyebrow">Delivery confirmation · RSVP</p>
                  <h2 className="dl-h2">Confirm you&apos;ll be there</h2>
                  <RsvpForm inv={inv} slug={slug} pass={pass} onReply={onReply}
                    answers={[["yes", "🎉 I'll be there · आऊँगा"], ["maybe", "🤔 Maybe · शायद"], ["no", "🙏 Can't come · नहीं"]]}
                    stamp={<div className="dl-stamp" data-testid="dl-delivered" aria-hidden><b>DELIVERED ✓</b><span>with love</span></div>} />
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
