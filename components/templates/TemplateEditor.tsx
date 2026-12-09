"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { PriceBox } from "@/components/templates/PriceBox";
import { StaticCard } from "@/components/templates/StaticCard";
import { LANG_LABEL, staticTemplateById, templateLangs, type CardText, type Lang } from "@/lib/templates/catalog";

// Templates step 2: fill in your own details and watch the card change live.
// The draft stays on this phone only (localStorage). The "SAMPLE" mark stays until a card is bought (T9);
// buying is not open yet (T7).

const FIELDS: { key: keyof CardText; label: string; max: number }[] = [
  { key: "names", label: "Names · नाम", max: 40 },
  { key: "title", label: "Heading · शीर्षक", max: 30 },
  { key: "line", label: "Invitation line · निमंत्रण की पंक्ति", max: 80 },
  { key: "date", label: "Date · तारीख़", max: 40 },
  { key: "time", label: "Time · समय", max: 30 },
  { key: "venue", label: "Place · जगह", max: 50 },
  { key: "hosts", label: "From · निमंत्रक", max: 50 },
];
const draftKey = (id: string, lang: Lang) => `dilo-template-draft:${id}:${lang}`;

function loadDraft(id: string, lang: Lang, sample: CardText): CardText {
  try {
    const v = JSON.parse(localStorage.getItem(draftKey(id, lang)) ?? "null");
    if (v && typeof v === "object") {
      const out = { ...sample };
      for (const f of FIELDS) if (typeof v[f.key] === "string") out[f.key] = v[f.key].slice(0, f.max);
      return out;
    }
  } catch { /* private mode */ }
  return sample;
}

export function TemplateEditor({ id }: { id: string }) {
  const t = staticTemplateById(id);
  const langs = t ? templateLangs(t) : [];
  const [lang, setLang] = useState<Lang>(langs[0] ?? "en");
  const [text, setText] = useState<CardText | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!t) return;
    const want = new URLSearchParams(window.location.search).get("lang") as Lang | null;
    if (want && templateLangs(t).includes(want)) setLang(want);
  }, [t]);
  useEffect(() => { if (t) setText(loadDraft(t.id, lang, t.text[lang]!)); }, [t, lang]);

  if (!t) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white">
        <div><p className="font-display text-heading font-bold">This design was not found.</p>
          <Link href="/templates/" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-bold text-navy">See all designs</Link></div>
      </main>
    );
  }
  const sample = t.text[lang]!;
  const cur = text ?? sample;
  const set = (k: keyof CardText, v: string) => {
    const next = { ...cur, [k]: v };
    setText(next); setSaved(true);
    try { localStorage.setItem(draftKey(t.id, lang), JSON.stringify(next)); } catch { setSaved(false); }
  };
  const reset = () => {
    setText(sample); setSaved(false);
    try { localStorage.removeItem(draftKey(t.id, lang)); } catch { /* ignore */ }
  };

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-clip bg-navy px-4 pb-20 text-white">
      <Glows />
      <div className="relative mx-auto max-w-5xl">
        <header className="flex items-center justify-between pt-4">
          <Link href="/templates/" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold">← All designs</Link>
          <p className="font-display text-small font-bold text-white/80">{t.name}</p>
        </header>
        <h1 className="mt-6 text-center font-serif text-[2rem] font-semibold leading-tight">Make it yours · <span className="text-[#ffd27a]">अपना बनाएँ</span></h1>
        <p className="mt-2 text-center text-small text-white/70">Type your details. The card changes as you type.</p>

        <div className="mt-6 md:grid md:grid-cols-2 md:items-start md:gap-6">
          <div className="sticky top-8 z-10 -mx-4 bg-navy/90 px-4 py-2 backdrop-blur md:top-12 md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
            <StaticCard t={t} lang={lang} text={cur} className="mx-auto w-44 shadow-2xl sm:w-56 md:w-full md:max-w-sm" />
            <p className="mt-1 text-center text-tiny text-white/60">The &ldquo;SAMPLE&rdquo; mark goes away after you buy the card.</p>
          </div>

          <form className="mt-4 rounded-3xl md:mt-0 border border-white/10 bg-white/[0.05] p-5" onSubmit={(e) => e.preventDefault()} data-testid="template-form">
            {langs.length > 1 && (
              <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Card language">
                {langs.map((l) => (
                  <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)} data-testid={`edit-lang-${l}`}
                    className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold ${l === lang ? "border-gold bg-gold/15 text-[#ffd27a]" : "border-white/15 text-white/80"}`}>{LANG_LABEL[l]}</button>
                ))}
              </div>
            )}
            <div className="space-y-3" lang={lang}>
              {FIELDS.map((f) => (
                <label key={f.key} className="block">
                  <span className="text-small font-semibold text-white/85">{f.label}</span>
                  <input value={cur[f.key]} maxLength={f.max} onChange={(e) => set(f.key, e.target.value)} placeholder={sample[f.key]}
                    data-testid={`field-${f.key}`}
                    className="mt-1 block min-h-12 w-full rounded-2xl border border-white/15 bg-navy/60 px-4 text-white placeholder:text-white/40 focus:border-gold focus:outline-none" />
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 text-tiny text-white/60">
              <span data-testid="draft-status" aria-live="polite">{saved ? "Saved on this phone ✓" : "Sample text"}</span>
              <button type="button" onClick={reset} className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold text-white/80" data-testid="reset-sample">Reset to sample</button>
            </div>
          </form>
        </div>
        <div className="mx-auto max-w-md"><PriceBox /></div>
      </div>
    </main>
  );
}
