"use client";

import Link from "next/link";
import { useDemo } from "@/lib/demo/store";

/**
 * यादों की दीवार · Memory wall (decision of 5 Dec 2026): every thank-you card I received stays here.
 * Over the years it becomes the family's album of birthdays and wishes that came true.
 */
export function MemoryWall() {
  const d = useDemo();
  const cards = d.myThankCards;
  return (
    <section id="memories" className="scroll-mt-24" aria-labelledby="memories-title" data-testid="memory-wall">
      <h2 id="memories-title" className="mb-3 mt-10 font-display text-small font-semibold uppercase tracking-[0.15em] text-white/70">
        🖼️ यादों की दीवार · Memory wall
      </h2>
      {cards.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-white/15 p-5 text-small text-white/70">
          When a wish of yours comes true, the family&apos;s thank-you card is kept here.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {cards.map((c) => (
            <li key={c.wishId}>
              <Link href={`/thanks/?wish=${c.wishId}`} className="block h-full rounded-3xl border border-gold/25 bg-gradient-to-b from-[#141c52] to-[#140a3a] p-4 transition active:scale-[0.98]" data-testid="memory">
                <span className="flex -space-x-2" aria-hidden>
                  {c.givers.slice(0, 4).map((g) => (
                    <span key={g.key} className="grid h-8 w-8 place-items-center overflow-hidden rounded-full border-2 border-[#141c52] bg-gradient-to-br from-gold to-orange text-tiny font-extrabold text-navy">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {g.photo ? <img src={g.photo} alt="" className="h-full w-full object-cover" /> : g.initial}
                    </span>
                  ))}
                </span>
                <span className="mt-3 block font-display font-bold leading-tight">{c.wishTitle}</span>
                <span className="mt-1 block text-tiny text-white/65">{c.eventTitle}</span>
                <span className="mt-2 block text-tiny font-semibold text-[#ffd27a]">💛 {c.givers.length === 1 ? "1 person gave" : `${c.givers.length} people gave`}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
