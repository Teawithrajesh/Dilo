"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { welcomeLetter, type Lang } from "@/lib/welcomeLetter";

// The founder's welcome letter, shown like a letter on cream paper (the founder's chosen look, 26 Dec 2026): Cormorant
// for English, the app's Devanagari font for Hindi, dark ink and warm gold-brown labels. The DILO logo sits on a small
// navy seal (its "DIL" is white). Same text the welcome email uses.
const PAPER = "#f8f1e6";
const INK = "#2b2118";
const GOLD = "#6f5428"; // labels and accents (AA on the paper)
const LINE = "#c9a36a"; // frames and rules (not text)

/** A thin gold line with a small diamond in the middle. */
function Rule() {
  return (
    <div aria-hidden className="mx-auto mt-3 flex max-w-[14rem] items-center gap-2" style={{ color: LINE }}>
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, transparent, ${LINE})` }} />
      <span className="text-[0.6rem]">◆</span>
      <span className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${LINE}, transparent)` }} />
    </div>
  );
}
export default function LetterPage() {
  const { me } = useDemo();
  const [lang, setLang] = useState<Lang>("en");
  const [welcome, setWelcome] = useState(false); // opened right after making the account
  useEffect(() => setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1"), []);
  const first = me ? me.name.split(" ")[0] : "";
  const l = welcomeLetter(first, lang);
  // Small spaced capitals for English labels; Hindi gets no letter-spacing (it breaks the joined letters).
  const caps = lang === "hi" ? "text-small" : "text-tiny uppercase tracking-[0.18em]";

  return (
    <AppShell title="Welcome letter">
      <div role="tablist" aria-label="Language" className="mb-5 grid grid-cols-2 gap-2">
        {(["en", "hi"] as const).map((x) => (
          <button
            key={x}
            role="tab"
            aria-selected={lang === x}
            onClick={() => setLang(x)}
            className={`min-h-11 rounded-full border text-small font-semibold transition ${lang === x ? "border-white bg-white text-navy" : "border-white/20"}`}
          >
            {x === "en" ? "English" : "हिंदी"}
          </button>
        ))}
      </div>

      <article
        lang={lang}
        data-testid="letter"
        className="relative overflow-hidden rounded-[1.25rem] px-6 py-8 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)] sm:px-10 sm:py-9"
        style={{ background: PAPER, color: INK }}
      >
        {/* a double gold frame, like a royal letter */}
        <div aria-hidden className="pointer-events-none absolute inset-2.5 rounded-[1rem] border" style={{ borderColor: "#c9a36a88" }} />
        <div aria-hidden className="pointer-events-none absolute inset-[15px] rounded-[0.8rem] border" style={{ borderColor: "#c9a36a40" }} />

        <header className="relative text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {/* the logo's "DIL" is white, so it sits on a small navy seal with a gold ring */}
          <div className="mx-auto flex h-[4.9rem] w-[4.9rem] items-center justify-center rounded-full"
            style={{ background: "radial-gradient(circle at 50% 35%, #22337f, #0a1338)", boxShadow: `0 0 0 2px ${LINE}, 0 0 0 5px ${PAPER}, 0 0 0 6px #c9a36a80, 0 10px 24px -10px rgba(10,19,56,0.6)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO Wish" width={666} height={705} className="h-auto w-[2.9rem]" data-testid="letter-logo" />
          </div>
          <p className="mt-3 text-balance text-tiny font-semibold uppercase tracking-[0.25em]" style={{ color: GOLD }}>Together, We Make Dreams Come True</p>
          <Rule />
        </header>

        <h1 className={`relative mt-4 text-center font-semibold leading-tight ${lang === "hi" ? "text-[1.45rem]" : "font-serif text-[1.6rem]"}`}
          data-testid="letter-subject">{l.subject}</h1>

        <div className={`relative mt-4 space-y-3 ${lang === "hi" ? "text-[1.02rem] leading-[1.85]" : "font-serif text-[1.18rem] leading-relaxed"}`}>
          <p className="font-semibold">{l.greeting}</p>
          {l.paragraphs.map((p, i) => <p key={i}>{p}</p>)}

          <section data-testid="letter-meaning" aria-label={l.meaning.heading}>
            <h2 className={`text-center font-display font-semibold ${caps}`} style={{ color: GOLD }}>{l.meaning.heading}</h2>
            <dl className="mt-3 grid grid-cols-3 gap-2">
              {l.meaning.parts.map((m) => (
                <div key={m.word} className="rounded-xl border px-2 py-3 text-center" style={{ borderColor: "#c9a36a77", background: "rgba(255,255,255,0.55)" }}>
                  <dt className="flex h-9 items-center justify-center font-serif text-[1.75rem] font-semibold leading-none" style={{ color: m.word === "Wish" ? GOLD : INK }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {m.word === "O" ? <img src="/brand/dilo-o.png" alt="O" width={184} height={178} className="h-8 w-auto" /> : m.word}
                  </dt>
                  <dd className={`mt-1.5 font-display leading-snug ${lang === "hi" ? "text-[0.85rem]" : "text-[0.8rem]"}`} style={{ color: INK }}>{m.text}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-center italic" style={{ color: GOLD }}>{l.meaning.line}</p>
          </section>

          {l.sections.map((sec) => (
            <section key={sec.heading} data-testid="letter-section">
              <h2 className={`border-b pb-1 font-display font-semibold ${caps}`} style={{ color: GOLD, borderColor: "#c9a36a66" }}>{sec.heading}</h2>
              {sec.note ? <p className="mt-2">{sec.note}</p> : (
                <ul className="mt-2 list-disc space-y-1.5 pl-6 marker:text-[#6f5428]">
                  {sec.items?.map((it) => (
                    <li key={it.text}>{it.title && <strong className="font-semibold">{it.title}: </strong>}{it.text}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          {l.closing.map((p, i) => <p key={i}>{p}</p>)}
          <div className="pt-1">
            <p>{l.signoff[0]}</p>
            <p className={`mt-2 font-semibold ${lang === "hi" ? "text-[1.15rem]" : "font-serif text-[1.35rem]"}`} data-testid="letter-name">{l.signoff[1]}</p>
            <p className="mt-0.5 text-small" style={{ color: "#5c4630" }}>{l.signoff[2]}</p>
          </div>
        </div>
      </article>
      {welcome && (
        <Link href="/home/" data-testid="letter-continue"
          className="mt-6 flex min-h-14 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#ff4f8f] to-orange px-6 font-display font-bold text-navy shadow-[0_12px_30px_-10px_rgba(254,100,60,0.75)]">
          Continue to my DILO · आगे बढ़ें →
        </Link>
      )}
      <p className="mt-4 text-center text-tiny text-white/60">You can read this letter again any time from Profile → Welcome letter.</p>
    </AppShell>
  );
}
