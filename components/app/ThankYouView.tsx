"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { cardLines, drawThankCard, personalThanks, shareText } from "@/lib/thankCard";

const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-display font-bold transition active:scale-[0.98]";

/**
 * The group thank-you card for a wish that came true. Privacy (decision of 5 Dec 2026): it goes to the wish
 * person first; only they see it here and choose to share it — with everyone, or a personal note to each giver.
 */
export function ThankYouView({ wishId }: { wishId: string }) {
  const d = useDemo();
  const card = d.thankCard(wishId);
  const [img, setImg] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const key = card ? `${card.wishId}:${card.givers.map((g) => g.key + (g.photo ? "p" : "")).join(",")}:${card.centerPhoto ?? ""}` : "";

  useEffect(() => {
    if (!card) return;
    let live = true;
    drawThankCard(card).then((u) => live && setImg(u)).catch(() => live && setImg(null));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!card) {
    return (
      <AppShell title="Thank-you card">
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center" data-testid="card-private">
          <p className="font-display text-heading font-bold">This card is private</p>
          <p className="mt-2 text-small text-white/70">A thank-you card goes first to the person whose wish came true. Only they can open it here and share it.</p>
          <Link href="/home/" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 text-small font-semibold">Back to Home</Link>
        </div>
      </AppShell>
    );
  }

  const lines = cardLines(card);
  const text = shareText(card);

  async function shareAll() {
    setNote(null);
    try {
      if (img && typeof navigator.share === "function") {
        const blob = await (await fetch(img)).blob();
        const file = new File([blob], "dilo-thank-you.png", { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text });
          return;
        }
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") return; // the person closed the share sheet
    }
    setNote("This phone can't share the picture directly. Save the card, then send it on WhatsApp with the message.");
  }

  return (
    <AppShell title="Thank-you card">
      <p className="text-small text-white/70">
        💌 <b className="text-white">{card.wishTitle}</b> came true for {card.eventTitle}. DILO made this card from everyone who tapped &ldquo;I gave&rdquo;. Only you can see it until you share it.
      </p>

      <figure className="mx-auto mt-4 max-w-md overflow-hidden rounded-3xl border border-gold/30 bg-navy shadow-2xl" data-testid="thank-card">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} width={1080} height={1350} alt={`Thank-you card: ${lines.en}. Around ${card.centerName}: ${card.givers.map((g) => g.name).join(", ")}.`} className="block h-auto w-full" data-testid="thank-card-image" />
        ) : (
          <div className="grid aspect-[4/5] place-items-center text-small text-white/60" role="status">Making your card…</div>
        )}
        <figcaption className="sr-only">{lines.hi}</figcaption>
      </figure>

      <div className="mx-auto mt-5 flex max-w-md flex-col gap-3">
        <button type="button" onClick={shareAll} className={`${btn} bg-gradient-to-r from-[#ff4f8f] to-orange text-navy`} data-testid="share-all">
          💛 सबको धन्यवाद भेजो · Thank everyone
        </button>
        {note && <p role="status" className="rounded-2xl bg-white/[0.08] px-4 py-3 text-small">{note}</p>}
        <div className="flex gap-3">
          {img && (
            <a href={img} download="dilo-thank-you.png" className={`${btn} flex-1 border border-white/25 text-small`} data-testid="save-card">⬇ Save card</a>
          )}
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={`${btn} flex-1 border border-white/25 text-small`} data-testid="whatsapp-text">WhatsApp message</a>
        </div>
      </div>

      <section className="mx-auto mt-8 max-w-md" aria-labelledby="personal-title">
        <h2 id="personal-title" className="font-display text-heading font-bold">Say thank you to each one</h2>
        <p className="mt-1 text-small text-white/70">A short personal note, without anyone else&apos;s photo or name.</p>
        <ul className="mt-3 space-y-2">
          {card.givers.map((g) => (
            <li key={g.key} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3" data-testid="giver">
              <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-gold to-orange font-display font-extrabold text-navy" aria-hidden>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.photo ? <img src={g.photo} alt="" className="h-full w-full object-cover" /> : g.initial}
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold">{g.name}</span>
              {g.initial !== "♥" ? (
                <a href={`https://wa.me/?text=${encodeURIComponent(personalThanks(card, g.name))}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-small font-semibold" data-testid="personal-thanks">
                  Thank {g.name}
                </a>
              ) : (
                <span className="text-tiny text-white/60">Anonymous</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <p className="mx-auto mt-8 max-w-md text-center text-small text-white/70">
        This card is saved on your <Link href="/profile/#memories" className="font-semibold text-white underline underline-offset-4">memory wall · यादों की दीवार</Link>.
      </p>
    </AppShell>
  );
}
