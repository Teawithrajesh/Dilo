"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { StaticCard } from "@/components/templates/StaticCard";
import {
  COMMUNITY_LABEL, LANG_LABEL, OCCASION_LABEL, STATIC_TEMPLATES, templateLangs,
  type Community, type Lang, type StaticTemplate, type TemplateOccasion,
} from "@/lib/templates/catalog";
import { STATIC_PRICE_PAISE, rupees, withGst } from "@/lib/templates/price";

// Templates page (founder's rules T2–T14, 9 Dec 2026). Step 1: three categories.
// Static is open for browsing (watermarked previews, price with GST shown up front).
// Animated and Premium say "Coming Soon". No payment yet (T7 is still open).

type Tab = "static" | "animated" | "premium";
const TABS: { id: Tab; label: string; note: string }[] = [
  { id: "static", label: "Static", note: "Live" },
  { id: "animated", label: "Animated", note: "Coming Soon" },
  { id: "premium", label: "Premium", note: "Coming Soon" },
];
const price = withGst(STATIC_PRICE_PAISE);

function Chip({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: React.ReactNode; testId?: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} data-testid={testId}
      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold transition ${on ? "border-gold bg-gold/15 text-[#ffd27a]" : "border-white/15 text-white/80 hover:bg-white/[0.06]"}`}>
      {children}
    </button>
  );
}

function Preview({ t, startLang, onClose }: { t: StaticTemplate; startLang: Lang; onClose: () => void }) {
  const langs = templateLangs(t);
  const [lang, setLang] = useState<Lang>(langs.includes(startLang) ? startLang : langs[0]);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    const html = document.documentElement; const prev = html.style.overflow; html.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); html.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#050a24]/90 px-4 py-6 backdrop-blur" role="dialog" aria-modal="true" aria-label={`${t.name} preview`} data-testid="template-preview">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <p className="font-display text-heading font-bold">{t.name}</p>
          <button ref={close} type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-small font-semibold">Close ✕</button>
        </div>
        <StaticCard t={t} lang={lang} className="mt-4" />
        {langs.length > 1 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Card language">
            {langs.map((l) => <Chip key={l} on={l === lang} onClick={() => setLang(l)} testId={`preview-lang-${l}`}>{LANG_LABEL[l]}</Chip>)}
          </div>
        )}
        <p className="mt-3 text-center text-tiny text-white/60">Sample names and dates. You will add your own. The &ldquo;SAMPLE&rdquo; mark is only on the preview.</p>

        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.05] p-5" data-testid="price-box">
          <h2 className="font-display font-bold">Price · कीमत</h2>
          <dl className="mt-3 space-y-1.5 text-small">
            <div className="flex justify-between"><dt>Card (1 card, 1 occasion)</dt><dd>{rupees(price.base)}</dd></div>
            <div className="flex justify-between text-white/75"><dt>GST 18%</dt><dd>{rupees(price.gst)}</dd></div>
            <div className="flex justify-between border-t border-white/10 pt-2 font-display font-bold"><dt>Total you pay</dt><dd data-testid="price-total">{rupees(price.total)}</dd></div>
          </dl>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-small text-white/75">
            <li>Your names, date and place; no &ldquo;SAMPLE&rdquo; mark.</li>
            <li>When you download or share, the card is locked. One correction is allowed within 24 hours.</li>
            <li>No refund after download or share. A refund only if the card fails to open, or a technical fault isn&apos;t fixed within 48 hours.</li>
          </ul>
          <button type="button" disabled className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-white/15 font-display font-bold text-white/70" data-testid="buy-soon">
            Buying opens soon · ख़रीदारी जल्द
          </button>
          <p className="mt-2 text-center text-tiny text-white/60">No payment is taken in this version. A GST invoice will come with every purchase.</p>
        </section>
      </div>
    </div>
  );
}

function ComingSoon({ kind }: { kind: "animated" | "premium" }) {
  const items = kind === "animated"
    ? ["3 cards for 3 different occasions", "Gentle animation and licensed music", "Your names, date, place and photo", "Share on WhatsApp"]
    : ["3 cards for 3 different occasions", "Every event opens: Haldi, Mehndi, Sangeet, Wedding… each with its own map, calendar, dress code and RSVP",
       "Our Story, Family, Venue, Wish Box (“I gave · मैंने दिया”, record only), Blessings wall",
       "Short link + QR code · edit until the event · online 6 months after", "A free Static card of the same design"];
  return (
    <section className="mt-6 rounded-3xl border border-gold/25 bg-gradient-to-b from-gold/10 to-transparent p-6 text-center" data-testid={`coming-${kind}`}>
      <p className="mx-auto w-max rounded-full border border-gold/40 px-3 py-1 text-tiny font-bold uppercase tracking-[0.2em] text-[#ffd27a]">Coming Soon</p>
      <h2 className="mt-4 font-display text-title font-extrabold">{kind === "animated" ? "Animated cards" : "Premium interactive cards"}</h2>
      <p className="mt-1 text-white/70" lang="hi">{kind === "animated" ? "चलते-फिरते सुंदर निमंत्रण, जल्द आ रहे हैं।" : "हर हिस्सा खुलने वाला निमंत्रण, जल्द आ रहा है।"}</p>
      <ul className="mx-auto mt-5 max-w-md space-y-2 text-left text-small text-white/80">
        {items.map((i) => <li key={i} className="flex gap-2"><span aria-hidden className="text-[#ffd27a]">✦</span><span>{i}</span></li>)}
      </ul>
      <p className="mt-5 text-tiny text-white/60">Price will be shown, with GST, before launch.</p>
    </section>
  );
}

export default function Templates() {
  const [tab, setTab] = useState<Tab>("static");
  const [occasion, setOccasion] = useState<TemplateOccasion>("wedding");
  const [community, setCommunity] = useState<Community>("all");
  const [lang, setLang] = useState<Lang | "any">("any");
  const [open, setOpen] = useState<StaticTemplate | null>(null);

  const list = STATIC_TEMPLATES.filter((t) =>
    t.occasion === occasion &&
    (occasion !== "wedding" || community === "all" || t.community === community) &&
    (lang === "any" || templateLangs(t).includes(lang)));
  const showLang = (t: StaticTemplate): Lang => (lang !== "any" && templateLangs(t).includes(lang) ? lang : templateLangs(t)[0]);

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 pb-20 text-white">
      <Glows />
      <div className="relative mx-auto max-w-3xl">
        <header className="flex items-center justify-between pt-4">
          <Link href="/welcome/" className="inline-flex min-h-11 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-small font-bold tracking-wide text-white/80">Templates</span>
          </Link>
          <Link href="/home/" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold">App</Link>
        </header>

        <section className="pt-10 text-center" data-testid="templates-hero">
          <h1 className="text-balance font-serif text-[2.3rem] font-semibold leading-[1.1] sm:text-[2.9rem]">
            Invitation cards, <span className="italic text-[#ffd27a]">made with love</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-balance text-white/75" lang="hi">शादी और जन्मदिन के सुंदर कार्ड — हिन्दी, English और ਪੰਜਾਬੀ में।</p>
        </section>

        <div className="mt-8 grid grid-cols-3 gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="Card types">
          {TABS.map((x) => (
            <button key={x.id} type="button" role="tab" id={`tab-${x.id}`} aria-selected={tab === x.id} aria-controls={`panel-${x.id}`} onClick={() => setTab(x.id)} data-testid={`tab-${x.id}`}
              className={`flex min-h-12 flex-col items-center justify-center rounded-full px-2 leading-tight transition ${tab === x.id ? "bg-white text-navy" : "text-white/80"}`}>
              <span className="font-display text-small font-bold">{x.label}</span>
              <span className={`text-[0.7rem] font-semibold ${tab === x.id ? "text-navy/70" : x.id === "static" ? "text-[#7ef0c4]" : "text-white/55"}`}>{x.note}</span>
            </button>
          ))}
        </div>

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "static" ? (
            <section data-testid="static-panel">
              <div className="mt-6 space-y-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Occasion">
                  {(Object.keys(OCCASION_LABEL) as TemplateOccasion[]).map((o) => <Chip key={o} on={occasion === o} onClick={() => setOccasion(o)} testId={`occ-${o}`}>{OCCASION_LABEL[o]}</Chip>)}
                </div>
                {occasion === "wedding" && (
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Community">
                    {(["all", "hindu", "muslim", "sikh", "christian"] as Community[]).map((c) => <Chip key={c} on={community === c} onClick={() => setCommunity(c)} testId={`com-${c}`}>{c === "all" ? "All" : COMMUNITY_LABEL[c]}</Chip>)}
                  </div>
                )}
                <div className="flex flex-wrap gap-2" role="group" aria-label="Language">
                  <Chip on={lang === "any"} onClick={() => setLang("any")} testId="lang-any">Any language</Chip>
                  {(Object.keys(LANG_LABEL) as Lang[]).map((l) => <Chip key={l} on={lang === l} onClick={() => setLang(l)} testId={`lang-${l}`}>{LANG_LABEL[l]}</Chip>)}
                </div>
              </div>

              {list.length === 0 ? (
                <p className="mt-8 rounded-3xl border border-white/10 p-6 text-center text-white/70" data-testid="no-templates">No design for this choice yet. More are coming soon.</p>
              ) : (
                <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3" data-testid="template-grid">
                  {list.map((t) => (
                    <li key={t.id}>
                      <button type="button" onClick={() => setOpen(t)} className="block w-full text-left" data-testid={`template-${t.id}`} aria-label={`Preview ${t.name}`}>
                        <StaticCard t={t} lang={showLang(t)} />
                        <p className="mt-2 font-display text-small font-bold">{t.name}</p>
                        <p className="text-tiny text-white/60">{COMMUNITY_LABEL[t.community]} · {templateLangs(t).map((l) => LANG_LABEL[l]).join(" · ")}</p>
                        <p className="mt-1 text-small font-semibold text-[#ffd27a]">{rupees(price.base)} <span className="font-normal text-white/60">+ GST</span></p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-6 text-center text-tiny text-white/60">Every design is original to DiloWish. Sacred symbols stay small, at the top, once.</p>
            </section>
          ) : (
            <ComingSoon kind={tab} />
          )}
        </div>
      </div>
      {open && <Preview t={open} startLang={showLang(open)} onClose={() => setOpen(null)} />}
    </main>
  );
}
