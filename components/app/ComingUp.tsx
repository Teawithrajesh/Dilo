"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { addDays, todayIso } from "@/lib/calendar";
import { countdownLabel } from "@/lib/countdown";
import { useDemo } from "@/lib/demo/store";
import { EventCard } from "./ui";

const yearly = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(Math.min(d, new Date(y, m, 0).getDate())).padStart(2, "0")}`;

/** Home: celebrations and birthdays coming up, in one row you can swipe. */
export function ComingUp() {
  const d = useDemo();
  const [today, setToday] = useState("");
  useEffect(() => setToday(todayIso()), []);

  const soon = today ? addDays(today, 30) : "";
  const bdays = !today ? [] : d.calendarBirthdays.flatMap((b) => {
    const y = Number(today.slice(0, 4));
    const date = [yearly(y, b.m, b.d), yearly(y + 1, b.m, b.d)].find((x) => x > today && x <= soon);
    return date ? [{ kind: "birthday" as const, date, b }] : [];
  });
  const items = [
    ...d.myUpcoming.map((e) => ({ kind: "event" as const, date: e.date, e })),
    ...bdays,
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section aria-labelledby="coming-title" className="mt-8">
      <div className="flex items-baseline justify-between">
        <h2 id="coming-title" className="font-display text-heading font-bold">आने वाले दिन <span className="text-small font-medium text-white/55">· Coming up</span></h2>
        <Link href="/daily/calendar/" className="inline-flex min-h-11 items-center text-small font-semibold text-[#ffb36b]">Calendar →</Link>
      </div>
      {items.length === 0 ? (
        <p data-tour="upcoming" className="mt-2 rounded-3xl border border-dashed border-white/15 p-6 text-center text-small text-white/70">
          Celebrations appear here once you join a community.
        </p>
      ) : (
        <div data-tour="upcoming" data-testid="coming-up" className="-mx-4 mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          {items.map((it) =>
            it.kind === "event" ? (
              <EventCard key={it.e.id} e={it.e} community={d.myCommunities.find((c) => c.id === it.e.communityId)?.name} countdown={today ? countdownLabel(it.date, today) : undefined} className="w-[17.5rem] shrink-0 snap-start" />
            ) : (
              <Link key={`b-${it.b.personId}`} href="/daily/calendar/" data-testid="birthday-soon" className="flex w-[11.5rem] shrink-0 snap-start flex-col rounded-3xl border border-white/10 bg-gradient-to-br from-pink/15 to-orange/10 p-5">
                <p className="text-tiny font-extrabold text-[#ffb36b]">⏳ {countdownLabel(it.date, today)}</p>
                <p className="mt-3 text-[1.8rem]" aria-hidden>🎂</p>
                <p className="mt-1 font-display font-bold leading-snug">{it.b.mine ? "मेरा जन्मदिन" : `${it.b.name.split(" ")[0]} का जन्मदिन`}</p>
                <p className="text-small text-white/60">{it.b.mine ? "My birthday" : `${it.b.name}'s birthday`}</p>
              </Link>
            ),
          )}
        </div>
      )}
    </section>
  );
}
