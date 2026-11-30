"use client";

import Link from "next/link";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { dailyHoroscope } from "@/lib/horoscope";

export default function HoroscopePage() {
  const { me } = useDemo();
  if (!me) return <AppShell title="आज का राशिफल">{null}</AppShell>;
  const b = me.birthday;
  const today = new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <AppShell title="आज का राशिफल">
      {!b ? (
        <div className="rounded-3xl border border-dashed border-orange/50 p-6 text-center" data-testid="horoscope-need-birthday">
          <p className="text-[2.5rem]" aria-hidden>🔮</p>
          <p className="mt-2 font-display text-heading font-bold">अपना जन्मदिन जोड़ें</p>
          <p className="mt-1 text-small text-white/75">आपका राशिफल आपके जन्मदिन (दिन और महीना) से बनता है। साल नहीं चाहिए।</p>
          <Link href="/profile/" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">Profile में जन्मदिन जोड़ें</Link>
        </div>
      ) : (
        <HoroscopeCard d={b.d} m={b.m} today={today} />
      )}
      <p className="mt-6 text-tiny text-white/60">
        🔮 ये राशिफल मनोरंजन और दिन की अच्छी शुरुआत के लिए है, कोई सलाह या भविष्यवाणी नहीं। ये आपकी <b>सूर्य राशि</b> (जन्म की तारीख़) पर आधारित है; पारंपरिक भारतीय राशि के लिए जन्म का समय और जगह चाहिए। सिर्फ़ आपको दिखता है।
      </p>
    </AppShell>
  );
}

function HoroscopeCard({ d, m, today }: { d: number; m: number; today: string }) {
  const h = dailyHoroscope(d, m);
  return (
    <article className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet/35 via-white/[0.04] to-pink/25 p-6" data-testid="horoscope-card" data-sign={h.sign.id}>
      <p className="text-tiny font-semibold uppercase tracking-[0.25em] text-orange">{today}</p>
      <div className="mt-2 flex items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-[2.2rem]" aria-hidden>{h.sign.symbol}</span>
        <div>
          <h2 className="font-display text-title font-extrabold" data-testid="horoscope-sign">{h.sign.hi} · {h.sign.en}</h2>
          <p className="text-small text-white/75" aria-label={`Mood ${h.mood} of 5`}>{"★".repeat(h.mood)}{"☆".repeat(5 - h.mood)}</p>
        </div>
      </div>
      <dl className="mt-5 space-y-3 text-small">
        <div><dt className="font-semibold">❤️ परिवार और रिश्ते</dt><dd className="text-white/85" data-testid="horoscope-family">{h.family}</dd></div>
        <div><dt className="font-semibold">💼 काम और पढ़ाई</dt><dd className="text-white/85">{h.work}</dd></div>
        <div><dt className="font-semibold">🌿 अपना ध्यान</dt><dd className="text-white/85">{h.care}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3 text-small">
        <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5">शुभ रंग: <span aria-hidden className="h-4 w-4 rounded-full border border-white/40" style={{ background: h.luckyColour.hex }} /><b>{h.luckyColour.name}</b></span>
        <span className="rounded-full bg-white/10 px-3 py-1.5">शुभ अंक: <b data-testid="horoscope-number">{h.luckyNumber}</b></span>
      </div>
    </article>
  );
}
