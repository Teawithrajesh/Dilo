"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { LookCard } from "@/components/daily/LookCard";
import { StyleCardForm } from "@/components/daily/StyleCardForm";
import { useDemo } from "@/lib/demo/store";
import { OCCASIONS, readCard, readLooks, saveCard, saveLooks, suggest, type Occasion, type SavedLook, type StyleCard } from "@/lib/style/rules";

const btn = "inline-flex min-h-11 items-center justify-center rounded-full px-5 text-small font-semibold";

export default function StylePage() {
  const { me } = useDemo();
  const [card, setCard] = useState<StyleCard | null>(null);
  const [editing, setEditing] = useState(false);
  const [occasion, setOccasion] = useState<Occasion>("wedding");
  const [variant, setVariant] = useState(0);
  const [looks, setLooks] = useState<SavedLook[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => { if (me) { setCard(readCard(me.id)); setLooks(readLooks(me.id)); } }, [me]);
  if (!me) return <AppShell title="What to wear">{null}</AppShell>;

  const s = card ? suggest(card, occasion, variant) : null;

  return (
    <AppShell title="What to wear">
      <p className="text-small text-white/75">आपके रंग, कद और मौक़े के हिसाब से कपड़ों, जूतों और accessories का combination।</p>
      <Link href="/daily/mirror/" className="mt-4 flex min-h-14 items-center justify-between rounded-3xl bg-gradient-to-r from-pink to-orange px-5 font-display font-bold text-navy" data-testid="open-mirror">
        <span>🪞 DILO Mirror खोलो · रंग खुद पर आज़माओ</span><span aria-hidden>→</span>
      </Link>

      {!card || editing ? (
        <div className="mt-4">
          <StyleCardForm initial={card} onSave={(c) => { saveCard(me.id, c); setCard(c); setEditing(false); setVariant(0); setMsg("Style card saved."); }} />
        </div>
      ) : (
        <>
          {msg && <p role="status" className="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3 text-small">{msg}</p>}
          <fieldset className="mt-5">
            <legend className="font-display font-bold">Occasion</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <button key={o.id} type="button" aria-pressed={occasion === o.id} onClick={() => { setOccasion(o.id); setVariant(0); setMsg(null); }} className={`${btn} border ${occasion === o.id ? "border-orange bg-orange/20" : "border-white/20"}`}>
                  {o.emoji} {o.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-5">{s && <LookCard s={s} />}</div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setVariant((v) => v + 1); setMsg(null); }} className={`${btn} border border-white/25`}>🔁 Another option</button>
            <button
              type="button"
              onClick={() => {
                if (!s) return;
                const occ = OCCASIONS.find((o) => o.id === s.occasion)!;
                const look: SavedLook = { id: `look-${Date.now()}`, occasion: s.occasion, title: `${occ.emoji} ${occ.label}`, summary: `${s.outfit} · ${s.shoes} · ${s.accessories}` };
                if (looks.some((l) => l.summary === look.summary)) return setMsg("This look is already saved.");
                const next = [look, ...looks];
                setLooks(next); saveLooks(me.id, next); setMsg("Saved to My Looks.");
              }}
              className={`${btn} bg-orange font-bold text-navy`}
            >
              ❤️ Save look
            </button>
            <button type="button" onClick={() => { setEditing(true); setMsg(null); }} className={`${btn} border border-white/25`}>✏️ Edit style card</button>
          </div>

          <section className="mt-8" aria-labelledby="looks-title">
            <h2 id="looks-title" className="font-display text-heading font-bold">❤️ My Looks</h2>
            {looks.length === 0 ? (
              <p className="mt-2 text-small text-white/70">Saved looks appear here, ready when you get dressed.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {looks.map((l) => (
                  <li key={l.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" data-testid="saved-look">
                    <p className="font-semibold">{l.title}</p>
                    <p className="mt-1 text-small text-white/80">{l.summary}</p>
                    <button type="button" onClick={() => { const next = looks.filter((x) => x.id !== l.id); setLooks(next); saveLooks(me.id, next); }} className={`${btn} mt-2 -ml-3 text-white/75`}>
                      Remove<span className="sr-only"> {l.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <p className="mt-8 text-tiny text-white/60">ये आम styling सुझाव हैं, पक्की गारंटी नहीं। जो आपको अच्छा लगे, वही सबसे सुंदर है। 💛</p>
    </AppShell>
  );
}
