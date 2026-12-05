"use client";

import Link from "next/link";
import { getCelebration } from "@/lib/celebrations";
import { useDemo } from "@/lib/demo/store";
import { CelebrationIcon } from "@/components/celebrate/CelebrationIcon";

/**
 * Home: dreams that came true in my communities, as a row of round "stories", newest first.
 * Tap one to open that celebration.
 */
export function DreamsSpotlight() {
  const { dreamsCameTrue: list } = useDemo();
  if (list.length === 0) return null;
  return (
    <section aria-labelledby="dreams-title" className="mt-8" data-testid="dreams-spotlight">
      <h2 id="dreams-title" className="font-display text-heading font-bold">सपने जो पूरे हुए ✨ <span className="text-small font-medium text-white/55">· Dreams that came true</span></h2>
      <ul className="-mx-4 mt-3 flex gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
        {list.map((d, n) => {
          const c = getCelebration(d.eventKind)!;
          return (
            <li key={d.id} className="w-[5.5rem] shrink-0">
              <Link href={`/event/?id=${d.eventId}`} data-testid="dream-card" className={`group block text-center ${n === 0 ? "dream-flash" : ""}`}>
                <span className="mx-auto block h-[4.5rem] w-[4.5rem] rounded-full p-[3px]" style={{ background: `conic-gradient(${c.glows[0]}, ${c.gold}, ${c.glows[1]}, ${c.glows[0]})` }}>
                  <span className="grid h-full w-full place-items-center rounded-full border-2 border-navy" style={{ background: c.base, color: c.gold }}>
                    {d.kind === "goal" ? <span aria-hidden className="text-[1.6rem]">🎯</span> : <CelebrationIcon slug={c.slug} className="h-8 w-8" />}
                  </span>
                </span>
                <span className="mt-1.5 block text-tiny font-semibold leading-tight text-white/85 line-clamp-2" data-testid="dream-title">{d.title}</span>
                <span className="sr-only"> · {d.kind === "goal" ? "Every wish came true 🎉" : "Wish came true 🎉"} · {d.eventTitle} · {d.communityName}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
