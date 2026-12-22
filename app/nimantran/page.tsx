"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InvitationRenderer } from "@/components/invite/InvitationRenderer";
import { sampleInvitation } from "@/lib/invite/drafts";
import { OCCASIONS } from "@/lib/invite/occasions";
import { TEMPLATES } from "@/lib/invite/templates";

// The DILO promo invitation (founder request, 14 Dec 2026). Every design here is the real renderer
// running on sample data, so a visitor can tap and open it. No payments (T7): everything is free.

const READY = OCCASIONS.filter((o) => o.ready);
const byOccasion = READY.map((o) => ({ ...o, designs: TEMPLATES.filter((t) => t.occasion === o.id) }));
const LIVE = ["royal-heritage", "forever-pass", "black-gold", "cloud-nine", "nayi-chaabi", "champagne-toast"];

const SHARE_URL = "https://dilowish.com/nimantran/";
const SHARE_TEXT = [
  "💌 *DILO* पर अपनों के लिए जादुई invitation card बनाइए!",
  "",
  "✨ ये सब invitation मिलते हैं:",
  ...byOccasion.map((o) => `${o.emoji} ${o.hi} · ${o.en} (${o.designs.length} designs)`),
  "",
  "🎵 Music, RSVP, countdown, map, photo gallery, Guest Pass: Premium और Luxury सब कुछ free!",
  `👉 ${SHARE_URL}`,
  "",
  "Try करके अपना experience ज़रूर बताइए 🙏",
].join("\n");
const WHATSAPP = `https://wa.me/?text=${encodeURIComponent(SHARE_TEXT)}`;

const FEATURES: [string, string, string][] = [
  ["💌", "खुलने वाला cover", "Every design opens in its own way"],
  ["🎵", "Music", "Plays when the guest opens it"],
  ["✅", "RSVP", "Guests reply; you see the list"],
  ["⏳", "Countdown", "Days, hours, minutes to the day"],
  ["📍", "Map", "One tap to directions"],
  ["🖼️", "Photo gallery", "Your memories, inside the card"],
  ["👨‍👩‍👧", "Family", "Both families, with love"],
  ["🎟️", "Guest Pass", "A personal pass for each family"],
  ["🔗", "एक ही link", "Change details; the link stays the same"],
];

const APP: [string, string, string][] = [
  ["🎁", "Community wishes", "अपनों के सपने मिलकर पूरे करें। कौन क्या दे रहा है, सबको दिखे।"],
  ["🤝", "I gave · मैंने दिया", "किसने क्या दिया, उसका साफ़ record। DILO पैसे नहीं लेता।"],
  ["💐", "Thank-you card", "देने वाले को अपने-आप सुंदर धन्यवाद card।"],
  ["🧭", "Gift ideas", "क्या दें, ये सोचने में मदद।"],
];

function Envelope({ onOpen }: { onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  const go = () => { if (opening) return; setOpening(true); setTimeout(onOpen, 1300); };
  return (
    <div className={`nim-intro ${opening ? "is-opening" : ""}`} data-testid="nim-intro">
      <div className="nim-sparkles" aria-hidden />
      <p className="nim-intro-pre">DILO की ओर से</p>
      <div className="nim-env" aria-hidden>
        <div className="nim-env-back" />
        <div className="nim-env-card"><span>आप आमंत्रित हैं</span><small>You&apos;re invited</small></div>
        <div className="nim-env-front" />
        <div className="nim-env-flap" />
        <div className="nim-env-seal"><img src="/brand/dilo-o.png" alt="" width={40} height={40} /></div>
      </div>
      <h1 className="nim-intro-title">आप आमंत्रित हैं</h1>
      <button type="button" className="nim-open" onClick={go} data-testid="nim-open">
        <span>खोलिए · Open</span>
      </button>
    </div>
  );
}

export default function Nimantran() {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  // Samples use localStorage-free data, but render on the client only (dates, random ids).
  useEffect(() => setReady(true), []);
  useEffect(() => { if (open) window.scrollTo(0, 0); }, [open]);

  return (
    <main className="nim" data-testid="nimantran">
      {!open && <Envelope onOpen={() => setOpen(true)} />}

      <section className="nim-hero">
        <div className="nim-petals" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</div>
        <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="nim-logo" />
        <p className="nim-badge" data-testid="nim-free">✨ Premium और Luxury, सब कुछ free</p>
        <h2 className="nim-h1">अपनों की ख़ुशी के लिए,<br /><em>दिल से निमंत्रण</em></h2>
        <p className="nim-lead">ऐसे invitation card जो खुलते हैं जादू की तरह: music, RSVP, countdown और map के साथ। WhatsApp पर एक link भेजिए, बस।</p>
        <div className="nim-photos" aria-hidden>
          <figure className="nim-polaroid nim-polaroid--a"><img src="/nimantran/family.jpg" alt="A family smiling together at an invitation on a phone during a celebration" width={160} height={199} /><figcaption>अपनों के साथ</figcaption></figure>
          <figure className="nim-polaroid nim-polaroid--b"><img src="/nimantran/flatlay.jpg" alt="A phone with a gold digital invitation card, an envelope, diyas and rose petals" width={160} height={199} /><figcaption>एक link, पूरा उत्सव</figcaption></figure>
        </div>
        <div className="nim-ctas">
          <Link href="/invitations/" className="nim-btn nim-btn--gold" data-testid="nim-make">Invitation बनाइए</Link>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="nim-btn nim-btn--wa" data-testid="nim-whatsapp">WhatsApp पर भेजिए</a>
        </div>
      </section>

      <section className="nim-sec" aria-labelledby="nim-kinds">
        <p className="nim-eyebrow">कौन-कौन से invitation हैं</p>
        <h2 id="nim-kinds" className="nim-h2">{READY.length} मौके, {TEMPLATES.length} designs</h2>
        <div className="nim-kinds" data-testid="nim-occasions">
          {byOccasion.map((o) => (
            <div key={o.id} className="nim-kind" data-testid={`nim-occ-${o.id}`}>
              <h3><span aria-hidden>{o.emoji}</span> {o.hi} <small>{o.en}</small></h3>
              <ul>{o.designs.map((t) => <li key={t.id}>{t.name}</li>)}</ul>
            </div>
          ))}
          <div className="nim-kind nim-kind--soon"><h3><span aria-hidden>💞</span> सालगिरह <small>Anniversary</small></h3><p>जल्द आ रहा है · Coming soon</p></div>
        </div>
      </section>

      <section className="nim-sec nim-sec--live" aria-labelledby="nim-live">
        <p className="nim-eyebrow">छूकर देखिए · Tap to open</p>
        <h2 id="nim-live" className="nim-h2">ये तस्वीर नहीं, असली invitation हैं</h2>
        <p className="nim-sub">हर card खोलिए, scroll कीजिए। आपके card में आपके नाम, आपकी तस्वीरें होंगी।</p>
        <div className="nim-rail" data-testid="nim-rail">
          {LIVE.map((id) => {
            const inv = ready ? sampleInvitation(id) : null;
            const t = TEMPLATES.find((x) => x.id === id);
            return (
              <figure key={id} className="nim-phone-wrap">
                <div className="nim-phone"><div className="nim-screen"><div className="nim-scale">{inv && <InvitationRenderer inv={inv} mode="embedded" />}</div></div></div>
                <figcaption>{t?.name}<small>{OCCASIONS.find((o) => o.id === t?.occasion)?.hi} · sample</small></figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      <section className="nim-sec" aria-labelledby="nim-feat">
        <p className="nim-eyebrow">हर card में</p>
        <h2 id="nim-feat" className="nim-h2">Premium का सारा जादू, free</h2>
        <ul className="nim-feats">
          {FEATURES.map(([e, h, s]) => <li key={h}><span aria-hidden>{e}</span><b>{h}</b><small>{s}</small></li>)}
        </ul>
      </section>

      <section className="nim-sec nim-app" aria-labelledby="nim-app">
        <img src="/nimantran/flatlay.jpg" alt="" width={160} height={199} className="nim-app-img" aria-hidden />
        <p className="nim-eyebrow">और भी है · DILO app</p>
        <h2 id="nim-app" className="nim-h2">Invitation के बाद भी, DILO साथ है</h2>
        <ul className="nim-appgrid">
          {APP.map(([e, h, s]) => <li key={h}><span aria-hidden>{e}</span><b>{h}</b><small>{s}</small></li>)}
        </ul>
        <Link href="/" className="nim-btn nim-btn--ghost">DILO app देखिए</Link>
      </section>

      <section className="nim-close" data-testid="nim-closing">
        <p className="nim-close-text">अपनों को जो भी मैसेज लिखना हो, लिखिए।<br /><em>अपनों की ख़ुशी के लिए invitation card बनाइए।</em></p>
        <div className="nim-ctas">
          <Link href="/invitations/" className="nim-btn nim-btn--gold">Invitation बनाइए</Link>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="nim-btn nim-btn--wa">WhatsApp पर भेजिए</a>
        </div>
      </section>

      <section className="nim-sec nim-feedback" data-testid="nim-feedback">
        <h2 className="nim-h2">आपका experience कैसा रहा?</h2>
        <p className="nim-sub">हमें feedback दीजिए, ताकि हम DILO को और बेहतर बना सकें। 🙏</p>
        <Link href="/feedback/" className="nim-btn nim-btn--ghost" data-testid="nim-feedback-link">Feedback दीजिए</Link>
      </section>

      <footer className="nim-foot">DILO · dilowish.com · अपनों के साथ, हर ख़ुशी</footer>
    </main>
  );
}
