"use client";

import { useState } from "react";
import { useDemo } from "@/lib/demo/store";
import type { DemoEvent } from "@/lib/demo/data";
import { Confetti } from "./Confetti";

/** For a surprise: organisers see "keep it secret" + Reveal; the person sees a special card after the reveal. */
export function SurprisePanel({ e }: { e: DemoEvent }) {
  const d = useDemo();
  const [msg, setMsg] = useState<string | null>(null);
  if (!e.surprise || !e.forPerson) return null;
  const name = d.person(e.forPerson).short;
  const mine = d.me?.id === e.forPerson;

  if (mine) {
    if (!e.revealedAt) return null; // can't happen: hidden until revealed
    return (
      <section className="relative mt-10 overflow-hidden rounded-[1.75rem] border border-gold/60 bg-gradient-to-br from-pink/35 via-violet/35 to-orange/30 p-6 text-center" data-testid="surprise-reveal-card" aria-label="A surprise for you">
        <Confetti />
        <div className="relative">
          <p className="text-[2.4rem]" aria-hidden>🎁</p>
          <p className="font-display text-title font-extrabold">Surprise, {name}!</p>
          <p className="mt-2 font-display text-heading font-bold">आपके अपनों ने आपके लिए ये सपना चुपके से सजाया था। ❤️</p>
          <p className="mt-2 text-small text-white/80">Your family planned this for you, together.</p>
        </div>
      </section>
    );
  }

  const org = d.isOrganiser(e.id);
  return (
    <section className="mt-10 rounded-[1.75rem] border border-violet/50 bg-violet/15 p-5 text-center" data-testid="surprise-panel">
      {e.revealedAt ? (
        <p className="font-semibold">🎁 The surprise for {name} has been revealed.</p>
      ) : (
        <>
          <p className="font-display text-heading font-bold">🤫 Surprise for {name}</p>
          <p className="mt-1 text-small text-white/80">{name} can&apos;t see this celebration. Please don&apos;t tell them!</p>
          {org && (
            <button
              type="button"
              onClick={async () => { const r = await d.revealSurprise(e.id); setMsg(r.ok ? `Revealed! ${name} has been told. 🎉` : r.error); }}
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-white px-6 text-small font-bold text-navy"
            >
              🎁 Reveal the surprise
            </button>
          )}
        </>
      )}
      {msg && <p role="status" className="mt-3 text-small">{msg}</p>}
    </section>
  );
}
