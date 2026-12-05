"use client";

import { giversText, wishProgress } from "@/lib/demo/progress";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isBirthdayToday } from "@/lib/birthday";
import { todayIso } from "@/lib/calendar";
import { daysUntil } from "@/lib/countdown";
import { getCelebration } from "@/lib/celebrations";
import { useDemo } from "@/lib/demo/store";

/**
 * Home's one big card: what to do for my people today.
 * 1) someone's birthday today → wish them, 2) else the next celebration and how close its dream is,
 * 3) else help to start (create a group).
 */
export function TodayCard() {
  const d = useDemo();
  const [today, setToday] = useState("");
  useEffect(() => setToday(todayIso()), []);
  if (!today || !d.me || d.isPlatformAdmin) return null;

  const bdays = d.calendarBirthdays.filter((b) => !b.mine && isBirthdayToday({ d: b.d, m: b.m }));
  const next = d.myUpcoming[0];

  const shell = (children: React.ReactNode, tone = "from-[#ff4f8f] via-orange to-gold") => (
    <section aria-labelledby="today-title" data-testid="today-card" className={`relative mt-5 rounded-[1.9rem] bg-gradient-to-br ${tone} p-[2px] shadow-[0_18px_50px_-18px_rgba(253,33,110,0.55)]`}>
      <div className="relative overflow-hidden rounded-[calc(1.9rem-2px)] bg-[#121a4a] p-5">
        <span aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-[#4b1a5e] opacity-80 blur-3xl" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-mascot.png" alt="" aria-hidden width={359} height={511} className="mascot-bob pointer-events-none absolute -right-1 top-5 h-28 w-auto drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]" />
        <div className="relative pr-20">
          <p className="text-tiny font-extrabold uppercase tracking-[0.18em] text-gold">✨ आज · Today</p>
          {children}
        </div>
      </div>
    </section>
  );

  if (bdays.length > 0) {
    const b = bdays[0];
    const first = b.name.split(" ")[0];
    const wished = d.wishedBirthday(b.personId);
    return shell(
      <>
        <h2 id="today-title" className="mt-2 font-display text-[1.4rem] font-extrabold leading-tight">
          आज <span className="bg-gradient-to-r from-[#ff4f8f] to-orange bg-clip-text text-transparent">{first}</span> का जन्मदिन है 🎂
        </h2>
        <p className="mt-1 text-small text-white/70">{b.name}&apos;s birthday is today{bdays.length > 1 ? ` · और ${bdays.length - 1} का भी` : ""}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {wished ? (
            <p role="status" className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-5 font-display text-small font-bold">✓ Wish भेज दी · Wished</p>
          ) : (
            <button type="button" onClick={() => d.wishBirthday(b.personId)} className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 font-display text-small font-bold text-navy shadow-[0_8px_24px_rgba(254,100,60,0.35)] active:scale-[0.98]">
              🎉 Wish भेजें
            </button>
          )}
          <Link href="/daily/calendar/" className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 font-display text-small font-bold">Calendar</Link>
        </div>
      </>,
    );
  }

  if (next) {
    const c = getCelebration(next.kind)!;
    const pct = wishProgress(next).pct;
    const n = daysUntil(next.date, today);
    const when = n <= 0 ? "आज है!" : n === 1 ? "कल है!" : `${n} दिन बाकी`;
    const R = 26, L = 2 * Math.PI * R;
    return shell(
      <>
        <h2 id="today-title" className="mt-2 font-display text-[1.45rem] font-extrabold leading-tight">{next.title}</h2>
        <p className="mt-1 text-small text-white/70">{c.title} · <b className="text-white">{when}</b></p>
        <div className="mt-4 flex items-center gap-3">
          <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0 -rotate-90" role="img" aria-label={`${pct}% of the wishes came true`}>
            <circle cx="32" cy="32" r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="7" />
            <circle cx="32" cy="32" r={R} fill="none" stroke="url(#todayRing)" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(pct / 100) * L} ${L}`} />
            <defs><linearGradient id="todayRing" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="64" y2="64"><stop offset="0" stopColor="#ff4f8f" /><stop offset="1" stopColor="#fe8f02" /></linearGradient></defs>
          </svg>
          <p className="text-small leading-snug text-white/80"><b className="font-display text-heading text-white">{pct}%</b><br />wishes पूरे · came true</p>
        </div>
        <Link href={`/event/?id=${next.id}`} data-testid="today-open" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 font-display text-small font-bold text-navy shadow-[0_8px_24px_rgba(254,100,60,0.35)]">
          Wishlist देखें · Open →
        </Link>
      </>,
    );
  }

  return shell(
    <>
      <h2 id="today-title" className="mt-2 font-display text-[1.45rem] font-extrabold leading-tight">अपनों का पहला group बनाएँ</h2>
      <p className="mt-1 text-small text-white/70">Start a private group for your family or friends, then add the first celebration.</p>
      <Link href="/communities/new/" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 font-display text-small font-bold text-navy">
        + Group बनाएँ
      </Link>
    </>,
    "from-violet via-pink to-orange",
  );
}
