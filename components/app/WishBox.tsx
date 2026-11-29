"use client";

import { useState } from "react";
import { useDemo } from "@/lib/demo/store";
import type { PersonId, WishBoxOccasion } from "@/lib/demo/data";

export const occasionLabel: Record<WishBoxOccasion, string> = {
  birthday: "🎂 Birthday", engagement: "💍 Engagement", wedding: "🎊 Wedding", anniversary: "💞 Anniversary", any: "✨ Any time",
};
const box = "w-full rounded-2xl border border-white/15 bg-black/20 px-4 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none [color-scheme:dark]";

/** My own Wish Box: dreams written any time, so family can plan (even a surprise) without anyone asking. */
export function MyWishBox() {
  const d = useDemo();
  const [title, setTitle] = useState("");
  const [occasion, setOccasion] = useState<WishBoxOccasion>("birthday");
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  if (!d.me) return null;
  const items = d.wishBoxOf(d.me.id);

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5" data-testid="my-wishbox">
      <p className="text-small text-white/75">
        अपने सपने यहाँ लिखकर रखो, किसी मौक़े की ज़रूरत नहीं। आपकी community के लोग इन्हें देख सकते हैं, ताकि वो सही तोहफ़ा या surprise सोच सकें।
      </p>
      {items.length > 0 && (
        <ul className="mt-4 space-y-2">
          {items.map((w) => (
            <li key={w.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/15 p-3" data-testid="wishbox-item">
              <span className="min-w-0">
                <span className="block font-semibold">{w.title}</span>
                <span className="text-tiny text-white/65">{occasionLabel[w.occasion]}</span>
              </span>
              <button type="button" onClick={() => d.removeFromWishBox(w.id)} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-white/20 px-3 text-tiny font-semibold" aria-label={`Remove ${w.title}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        noValidate
        className="mt-4 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const r = d.addToWishBox({ title, occasion });
          if (!r.ok) return setMsg({ kind: "error", text: r.error });
          setTitle("");
          setMsg({ kind: "ok", text: "Added to your Wish Box." });
        }}
      >
        <label className="block text-small font-semibold">
          A dream of mine
          <input value={title} maxLength={80} onChange={(e) => { setTitle(e.target.value); setMsg(null); }} placeholder="e.g. A laptop for my studies" className={`${box} mt-1 min-h-12`} />
        </label>
        <div className="flex gap-2">
          <select aria-label="Occasion" value={occasion} onChange={(e) => setOccasion(e.target.value as WishBoxOccasion)} className={`${box} min-h-12 flex-1`}>
            {Object.entries(occasionLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-orange px-5 font-display text-small font-bold text-navy">Add</button>
        </div>
        {msg && <p role={msg.kind === "error" ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-small ${msg.kind === "error" ? "bg-[#ffb4c4]/15 text-[#ffd0da]" : "bg-white/[0.06]"}`}>{msg.text}</p>}
      </form>
    </section>
  );
}

/** Someone else's Wish Box, shown to people in their communities. */
export function TheirWishBox({ personId }: { personId: PersonId }) {
  const d = useDemo();
  const [open, setOpen] = useState(false);
  const items = d.wishBoxOf(personId);
  if (items.length === 0 || personId === d.me?.id) return null;
  return (
    <div className="mt-2 w-full">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex min-h-11 items-center text-small font-semibold text-orange">
        🎁 Wish Box ({items.length})
      </button>
      {open && (
        <ul className="mt-1 space-y-1" data-testid="their-wishbox">
          {items.map((w) => (
            <li key={w.id} className="rounded-xl bg-black/15 px-3 py-2 text-small">{w.title} <span className="text-tiny text-white/65">· {occasionLabel[w.occasion]}</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}
