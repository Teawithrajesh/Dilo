"use client";

import "@fontsource/great-vibes/400.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { welcomeLetter, type Lang } from "@/lib/welcomeLetter";

// The founder's welcome letter, shown like a letter on paper. Same text the welcome email will use.
export default function LetterPage() {
  const { me } = useDemo();
  const [lang, setLang] = useState<Lang>("en");
  const [welcome, setWelcome] = useState(false); // opened right after making the account
  useEffect(() => setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1"), []);
  const first = me ? me.name.split(" ")[0] : "";
  const l = welcomeLetter(first, lang);
  const ink = "#2b2118";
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
        style={{ background: "#f8f1e6", color: ink }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-3 rounded-[0.9rem] border" style={{ borderColor: "#c9a36a55" }} />
        <header className="relative flex items-center justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="DILO" width={192} height={192} className="h-12 w-12 rounded-xl" />
          <p className="text-right text-tiny font-semibold uppercase tracking-[0.25em]" style={{ color: "#6f5428" }}>Together, We Make<br />Dreams Come True</p>
        </header>

        <p className={`relative mt-6 font-semibold ${caps}`} style={{ color: "#6f5428" }}>{lang === "hi" ? "विषय" : "Subject"}</p>
        <h1 className="relative mt-1 font-serif text-[1.7rem] font-semibold leading-tight" data-testid="letter-subject">{l.subject}</h1>

        <div className={`relative mt-6 space-y-4 ${lang === "hi" ? "text-[1.05rem] leading-[1.9]" : "font-serif text-[1.2rem] leading-relaxed"}`}>
          <p className="font-semibold">{l.greeting}</p>
          {l.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          {l.sections.map((sec) => (
            <section key={sec.heading} data-testid="letter-section" className="pt-1">
              <h2 className={`border-b pb-1 font-semibold ${caps}`} style={{ color: "#6f5428", borderColor: "#c9a36a66" }}>{sec.heading}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-6">
                {sec.items.map((it) => (
                  <li key={it.text}>{it.title && <strong className="font-semibold">{it.title}: </strong>}{it.text}</li>
                ))}
              </ul>
            </section>
          ))}
          {l.closing.map((p, i) => <p key={i}>{p}</p>)}
          <div className="pt-2">
            <p>{l.signoff[0]}</p>
            <p className="mt-2 text-[1.7rem] leading-none" lang="en" aria-hidden data-testid="letter-sign" style={{ color: "#1d2b6b", fontFamily: '"Great Vibes", cursive' }}>{l.signoff[1]}</p>
            <p className="mt-2 font-semibold" data-testid="letter-name">{l.signoff[2]}</p>
            <p className="mt-0.5 text-small" style={{ color: "#5c4630" }}>{l.signoff[3]}</p>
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
