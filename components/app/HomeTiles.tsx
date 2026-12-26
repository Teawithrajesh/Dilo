"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HOME_TILES, OPEN_TILE_KEY, type TileId } from "@/lib/features";

/**
 * Home's four big buttons. Tapping one opens its next choices right below it (one open at a time).
 * The family tile shows the real family content passed in as `family` (groups, coming up, dreams).
 */
export function HomeTiles({ family }: { family: React.ReactNode }) {
  const [open, setOpen] = useState<TileId | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(OPEN_TILE_KEY);
      if (HOME_TILES.some((t) => t.id === saved)) setOpen(saved as TileId);
    } catch { /* storage blocked: start closed */ }
    setReady(true);
  }, []);

  function toggle(id: TileId) {
    const next = open === id ? null : id;
    setOpen(next);
    try {
      if (next) localStorage.setItem(OPEN_TILE_KEY, next);
      else localStorage.removeItem(OPEN_TILE_KEY);
    } catch { /* storage blocked: only this visit remembers */ }
  }

  return (
    <div className="mt-6 flex flex-col gap-4" data-testid="home-tiles" data-ready={ready ? "" : undefined}>
      {HOME_TILES.map((t, i) => {
        const isOpen = open === t.id;
        return (
          <section
            key={t.id}
            data-tour={`tile-${t.id}`}
            className={`overflow-hidden rounded-[1.75rem] border ${t.bg} shadow-[0_18px_40px_rgba(0,0,0,0.35)] ${isOpen ? "border-[#e8c473]/75" : "border-[#e8c473]/35"}`}
          >
            <button
              type="button"
              onClick={() => toggle(t.id)}
              aria-expanded={isOpen}
              aria-controls={`tile-${t.id}-panel`}
              data-testid={`tile-${t.id}`}
              className="relative flex min-h-36 w-full flex-col items-start gap-1 overflow-hidden px-5 pb-5 pt-5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#e8c473]"
            >
              <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="#e8c473" strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute -right-3 top-2 h-32 w-32 opacity-25">
                <path d={t.icon} />
              </svg>
              <span className="flex items-center gap-2">
                <span className="text-tiny font-bold tracking-[0.22em] text-[#e8c473]">0{i + 1}</span>
                {t.soon && <span className="rounded-full bg-[#e8c473] px-2 text-tiny font-bold text-navy">जल्द · Soon</span>}
              </span>
              <span className="font-display text-[1.6rem] font-bold leading-tight">{t.hi}</span>
              <span className="text-small font-semibold tracking-[0.04em] text-white/80">{t.en}</span>
              <span className="mt-1.5 max-w-[17rem] text-small leading-relaxed text-white/90">{t.one}</span>
              <span
                className={`mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#e8c473]/60 px-4 text-small font-bold ${isOpen ? "text-[#f3d892]" : "bg-gradient-to-br from-[#f3d892] to-[#d4a94f] text-navy"}`}
              >
                {isOpen ? "बंद करें" : "खोलें"}
                <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
              </span>
            </button>

            {isOpen && (
              <div id={`tile-${t.id}-panel`} data-testid={`tile-${t.id}-panel`} className="px-3.5 pb-4">
                <p className="mx-1.5 mb-2.5 text-small font-semibold tracking-[0.04em] text-[#f3d892]">{t.ask}</p>
                {t.options && (
                  <div className="grid grid-cols-2 gap-2">
                    {t.options.map((o) => (
                      <Link
                        key={o.href}
                        href={o.href}
                        className="flex min-h-[3.75rem] items-center justify-between gap-1.5 rounded-2xl border border-white/15 bg-black/30 px-3 py-2.5 transition hover:bg-black/40 [&:last-child:nth-child(odd)]:col-span-2"
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="font-bold leading-snug">{o.hi}</span>
                          <span className="text-tiny leading-snug text-white/75">{o.en}</span>
                        </span>
                        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="#e8c473" strokeWidth={2} strokeLinecap="round" className="h-4 w-4 shrink-0"><path d="M9 6l6 6-6 6" /></svg>
                      </Link>
                    ))}
                  </div>
                )}
                {t.soon && <p className="mx-1.5 rounded-2xl bg-black/30 p-4 text-small leading-relaxed text-white/90">{t.soon}</p>}
                {t.id === "family" && <div className="rounded-2xl bg-black/25 px-3 pb-4 pt-1">{family}</div>}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
