"use client";

import { useEffect, useState } from "react";
import { birthdayLines, isBirthdayToday, todayKey } from "@/lib/birthday";
import { useDemo } from "@/lib/demo/store";
import { Confetti } from "./Confetti";

/** On your birthday, Home opens with DILO's wishes. Can be closed; stays closed for the day. */
export function BirthdayCard() {
  const { me } = useDemo();
  const [hidden, setHidden] = useState(true);
  const key = me ? `dilo-bday-${me.id}-${todayKey()}` : "";

  useEffect(() => {
    if (!me || !isBirthdayToday(me.birthday)) return setHidden(true);
    let closed = false;
    try { closed = localStorage.getItem(key) === "closed"; } catch { /* ignore */ }
    setHidden(closed);
  }, [me, key]);

  if (!me || hidden) return null;
  const line = birthdayLines[(me.id.length + new Date().getDate()) % birthdayLines.length];

  return (
    <section
      aria-labelledby="bday-title"
      data-testid="birthday-card"
      className="relative mt-6 overflow-hidden rounded-3xl border border-gold/50 bg-gradient-to-br from-pink/30 via-violet/30 to-orange/25 p-6 text-center"
    >
      <Confetti />
      <div className="relative">
        <p className="text-[2.6rem]" aria-hidden>🎂</p>
        <h2 id="bday-title" className="mt-1 font-display text-title font-extrabold">जन्मदिन मुबारक हो, {me.short}!</h2>
        <p className="text-small font-semibold text-white/85">Happy Birthday from DILO</p>
        <p className="mx-auto mt-4 max-w-sm font-display text-[1.15rem] font-bold leading-snug">{line.hi}</p>
        <p className="mx-auto mt-1 max-w-sm text-small italic text-white/75">{line.en}</p>
        <p className="mt-4 text-tiny text-white/70">— पूरे DILO परिवार की ओर से ढेर सारी शुभकामनाएँ</p>
        <button
          type="button"
          onClick={() => { try { localStorage.setItem(key, "closed"); } catch { /* ignore */ } setHidden(true); }}
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-white px-6 text-small font-bold text-navy"
        >
          धन्यवाद! 💛
        </button>
      </div>
    </section>
  );
}
