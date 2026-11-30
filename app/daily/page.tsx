"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { DAILY_SLOGAN, dailyTiles } from "@/lib/daily/registry";
import { addDays, itemsBetween, todayIso, whenLabel } from "@/lib/calendar";
import { readReminders, type Reminder } from "@/lib/reminders";
import { dailyHoroscope } from "@/lib/horoscope";

export default function Daily() {
  const { me, myUpcoming, calendarBirthdays } = useDemo();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  useEffect(() => { if (me) setReminders(readReminders(me.id)); }, [me]);
  const today = todayIso();
  const events = useMemo(() => myUpcoming.map((e) => ({ id: e.id, title: e.title, date: e.date })), [myUpcoming]);
  const soon = itemsBetween(today, addDays(today, 30), events, calendarBirthdays, reminders).slice(0, 3);
  const dateLabel = new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" });
  const h = me?.birthday ? dailyHoroscope(me.birthday.d, me.birthday.m) : null;

  return (
    <AppShell title="Daily">
      <header className="rounded-3xl bg-gradient-to-br from-pink/30 via-violet/25 to-orange/25 p-6" data-testid="daily-hero">
        <p className="text-tiny font-semibold uppercase tracking-[0.25em] text-white/80">DILO Daily</p>
        <h2 className="mt-1 font-display text-title font-extrabold">{DAILY_SLOGAN.hi}</h2>
        <p className="mt-1 text-small text-white/80">{DAILY_SLOGAN.en}</p>
      </header>

      <section className="mt-6 space-y-3" aria-labelledby="today-title">
        <h2 id="today-title" className="font-display text-heading font-bold">आज का दिन · {dateLabel}</h2>
        {h ? (
          <Link href="/daily/horoscope/" className="flex min-h-11 items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-r from-violet/30 to-pink/20 p-4" data-testid="daily-horoscope">
            <span className="text-[1.8rem]" aria-hidden>{h.sign.symbol}</span>
            <span className="min-w-0 text-small"><b>आज का राशिफल · {h.sign.hi}</b><span className="block text-white/80">{h.family}</span></span>
          </Link>
        ) : (
          <Link href="/daily/horoscope/" className="block rounded-2xl border border-dashed border-orange/50 p-4 text-small" data-testid="daily-horoscope-cta">🔮 जन्मदिन जोड़ें और रोज़ अपना राशिफल पढ़ें।</Link>
        )}
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" data-testid="daily-soon">
          <p className="text-small font-semibold">📅 आने वाले दिन</p>
          {soon.length === 0 ? (
            <p className="mt-1 text-small text-white/65">अगले 30 दिन में कुछ नहीं।</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-small">
              {soon.map((it) => <li key={it.id}><b>{it.kind === "event" ? `🎉 ${it.title}` : it.kind === "reminder" ? `🔔 ${it.title}` : it.title}</b> <span className="text-white/65">· {whenLabel(it.date, today)}</span></li>)}
            </ul>
          )}
          <Link href="/daily/calendar/" className="mt-2 inline-flex min-h-11 items-center text-small font-semibold text-orange">पूरा calendar देखें →</Link>
        </div>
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
