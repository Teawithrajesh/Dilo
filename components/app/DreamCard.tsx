"use client";

import { useState } from "react";
import type { Celebration } from "@/lib/celebrations";
import { lineFor } from "@/lib/dreamLines";
import { Confetti } from "./Confetti";

type Ev = { id: string; kind: Celebration["slug"]; title: string; dream: string };

/** DILO's congratulations when every wish of a celebration came true. The line fits the kind of dream. */
export function DreamCard({ e, c }: { e: Ev; c: Celebration }) {
  const [turn, setTurn] = useState(0);
  const [shared, setShared] = useState<string | null>(null);
  const line = lineFor(e.kind, e.id, turn);

  async function share() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    const text = `🎉 ${e.title}: सपना सच हुआ! "${line.hi}" — DILO`;
    try {
      if (navigator.share) { await navigator.share({ title: "DILO", text, url }); return; }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShared("Copied. Paste it in WhatsApp or anywhere.");
    } catch {
      setShared(null);
    }
  }

  return (
    <section
      role="status"
      aria-label="The dream came true"
      data-testid="celebration-banner"
      data-kind={e.kind}
      className="relative mt-10 overflow-hidden rounded-[1.75rem] border p-6 text-center sm:p-8"
      style={{ borderColor: `${c.gold}80`, background: `radial-gradient(120% 90% at 50% 0%, ${c.glows[0]}55, transparent 60%), linear-gradient(160deg, ${c.glows[2]}40, ${c.glows[1]}30)` }}
    >
      <Confetti />
      <div className="relative">
        <p className="text-tiny font-semibold uppercase tracking-[0.3em]" style={{ color: c.gold }}>Congratulations from DILO</p>
        <p className="mt-1 text-small font-semibold text-white/85">DILO की ओर से बधाई</p>
        <p className="mt-3 text-[2.2rem]" aria-hidden>🎉</p>
        <p className="font-serif text-[2.1rem] font-semibold italic leading-tight">The dream came true!</p>
        <p className="mt-1 font-display text-heading font-bold">सपना सच हुआ!</p>
        <p className="mx-auto mt-3 max-w-sm text-small text-white/80">&ldquo;{e.dream}&rdquo;</p>

        <figure className="mx-auto mt-6 max-w-md rounded-2xl border border-white/15 bg-black/20 px-5 py-4" data-testid="dream-line">
          <blockquote className="font-display text-[1.25rem] font-bold leading-snug">{line.hi}</blockquote>
          <figcaption className="mt-2 text-small italic text-white/75">{line.en}</figcaption>
        </figure>

        <p className="mt-5 text-small text-white/85">आप सबने मिलकर इसे सच किया। Thank you, everyone.</p>

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => setTurn((t) => t + 1)} className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-small font-semibold">
            ↻ एक और line
          </button>
          <button type="button" onClick={share} className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-small font-bold text-navy">
            Share the joy
          </button>
        </div>
        {shared && <p role="status" className="mt-3 text-tiny text-white/75">{shared}</p>}
      </div>
    </section>
  );
}
