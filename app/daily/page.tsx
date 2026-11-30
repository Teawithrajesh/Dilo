"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { LookCard } from "@/components/daily/LookCard";
import { useDemo } from "@/lib/demo/store";
import { DAILY_SLOGAN, dailyTiles } from "@/lib/daily/registry";
import { readCard, todaysLook, type StyleCard } from "@/lib/style/rules";

export default function Daily() {
  const { me, myUpcoming } = useDemo();
  const [card, setCard] = useState<StyleCard | null>(null);
  useEffect(() => { if (me) setCard(readCard(me.id)); }, [me]);
  const next = myUpcoming[0];
  const today = new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <AppShell title="Daily">
      <header className="rounded-3xl bg-gradient-to-br from-pink/30 via-violet/25 to-orange/25 p-6" data-testid="daily-hero">
        <p className="text-tiny font-semibold uppercase tracking-[0.25em] text-white/80">DILO Daily</p>
        <h2 className="mt-1 font-display text-title font-extrabold">{DAILY_SLOGAN.hi}</h2>
        <p className="mt-1 text-small text-white/80">{DAILY_SLOGAN.en}</p>
      </header>

      <section className="mt-6 space-y-3" aria-labelledby="today-title">
        <h2 id="today-title" className="font-display text-heading font-bold">आज का दिन · {today}</h2>
        {next && (
          <Link href={`/event/?id=${next.id}`} className="flex min-h-11 items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4" data-testid="daily-next">
            <span className="text-small">📅 Next in your family: <b>{next.title}</b></span>
            <span aria-hidden>→</span>
          </Link>
        )}
        {card ? (
          <div>
            <p className="mb-2 text-small font-semibold">👗 Today&apos;s look for you</p>
            <LookCard s={todaysLook(card)} compact />
            <Link href="/daily/style/" className="mt-2 inline-flex min-h-11 items-center text-small font-semibold text-orange">More looks and occasions →</Link>
          </div>
        ) : (
          <Link href="/daily/style/" className="block rounded-2xl border border-dashed border-orange/50 p-4 text-small" data-testid="daily-style-cta">
            👗 <b>Set up your style card</b> (2 minutes) and get a new look every day.
          </Link>
        )}
      </section>

      <section className="mt-8" aria-labelledby="tiles-title">
        <h2 id="tiles-title" className="font-display text-heading font-bold">Everyday helpers</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3" data-testid="daily-tiles">
          {dailyTiles.map((t) => {
            const inner = (
              <>
                <span className="text-[1.8rem]" aria-hidden>{t.emoji}</span>
                <span className="mt-1 block font-display font-bold">{t.titleHi}</span>
                <span className="block text-tiny text-white/70">{t.title}</span>
                {t.status === "soon" && <span className="mt-2 inline-block rounded-full bg-white/10 px-2 py-0.5 text-tiny font-semibold">Coming soon</span>}
              </>
            );
            return (
              <li key={t.id} data-testid={`tile-${t.id}`} data-status={t.status}>
                {t.status === "live" && t.href ? (
                  <Link href={t.href} className="block h-full rounded-3xl border border-white/15 bg-white/[0.06] p-4 transition hover:bg-white/[0.1]">{inner}</Link>
                ) : (
                  <div className="h-full rounded-3xl border border-white/10 bg-white/[0.02] p-4 opacity-70" title={t.blurb}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </AppShell>
  );
}
