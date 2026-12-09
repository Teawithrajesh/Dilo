"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { createDraft, deleteDraft, duplicateDraft, inviteTitle, readDrafts } from "@/lib/invite/drafts";
import { OCCASIONS, occasionById } from "@/lib/invite/occasions";
import { COMMUNITY_LABEL, templateById, templatesFor, type Community } from "@/lib/invite/templates";
import type { Invitation, OccasionId } from "@/lib/invite/types";

// Invitation Studio home: pick an occasion, pick a design, or continue a draft.
// Phase 1 (demo): drafts are kept on this phone; publishing a link comes with real accounts.

export default function Studio() {
  const router = useRouter();
  const [occasion, setOccasion] = useState<OccasionId>("wedding");
  const [community, setCommunity] = useState<Community>("all");
  const [drafts, setDrafts] = useState<Invitation[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setDrafts(readDrafts()), []);

  function use(templateId: string) {
    const d = createDraft(templateId);
    if (!d) return setError("This design couldn't be opened. Please try again.");
    router.push(`/studio/edit/?id=${d.id}`);
  }

  const designs = templatesFor(occasion).filter((t) => occasion !== "wedding" || community === "all" || t.community === community || t.community === "all");

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 pb-20 text-white">
      <Glows />
      <div className="relative mx-auto max-w-3xl">
        <header className="flex items-center justify-between pt-4">
          <Link href="/welcome/" className="inline-flex min-h-11 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-small font-bold tracking-wide text-white/80">Invitation Studio</span>
          </Link>
          <Link href="/home/" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold">App</Link>
        </header>

        <section className="pt-10 text-center" data-testid="studio-hero">
          <p className="mx-auto w-max rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-tiny font-bold text-[#ffd27a]">✨ Premium interactive invitations</p>
          <h1 className="mt-5 text-balance font-serif text-[2.4rem] font-semibold leading-[1.1] sm:text-[3rem]">
            Every Celebration Deserves an <span className="italic text-[#ffd27a]">Extraordinary</span> Invitation.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-white/75">Guests open the envelope, pull the mauli to see the date, explore every function, get directions and reply, all from one link.</p>
          <p className="mt-1 text-small text-white/60" lang="hi">लिफ़ाफ़ा, मौली, हर रस्म, रास्ता और RSVP: सब एक link में। Hindu · Muslim · Sikh · Christian</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="#create" className="inline-flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-6 font-display font-extrabold text-navy">Create Your Invitation</a>
            <a href="#designs" className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-6 font-display font-bold">Explore Designs</a>
          </div>
        </section>

        {drafts.length > 0 && (
          <section className="mt-14" data-testid="studio-drafts">
            <h2 className="font-display text-small font-semibold uppercase tracking-[0.15em] text-white/70">Your invitations · आपके निमंत्रण</h2>
            <ul className="mt-3 space-y-3">
              {drafts.map((d) => (
                <li key={d.id} className="rounded-3xl border border-white/10 bg-white/[0.05] p-4" data-testid="studio-draft">
                  <p className="font-display font-bold">{inviteTitle(d)}</p>
                  <p className="text-tiny text-white/60">{templateById(d.template)?.name} · Draft on this phone</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-small font-semibold">
                    <Link href={`/studio/edit/?id=${d.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Edit</Link>
                    <Link href={`/studio/view/?id=${d.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Preview</Link>
                    <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4" onClick={() => { duplicateDraft(d.id); setDrafts(readDrafts()); }}>Duplicate</button>
                    <button type="button" className="inline-flex min-h-11 items-center rounded-full px-4 text-[#ffd0da]" onClick={() => { if (window.confirm("Delete this invitation from this phone?")) { deleteDraft(d.id); setDrafts(readDrafts()); } }}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="create" className="mt-14 scroll-mt-12">
          <p className="text-tiny font-bold uppercase tracking-[0.2em] text-[#ffb36b]">Step 1</p>
          <h2 className="mt-1 font-display text-title font-extrabold">Choose the occasion · मौका चुनें</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Occasion">
            {OCCASIONS.map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={occasion === o.id}
                disabled={!o.ready}
                onClick={() => setOccasion(o.id)}
                className={`min-h-20 rounded-2xl border p-3 text-left transition ${occasion === o.id ? "border-[#ff7a59] bg-gradient-to-br from-[#ff4f8f]/20 to-orange/10" : "border-white/10 bg-white/[0.05]"} disabled:opacity-60`}
              >
                <span className="text-[1.5rem]" aria-hidden>{o.emoji}</span>
                <span className="block font-display font-bold">{o.en}</span>
                <span className="block text-tiny text-white/70" lang="hi">{o.hi}{!o.ready && " · जल्द आ रहा"}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="designs" className="mt-12 scroll-mt-12">
          <p className="text-tiny font-bold uppercase tracking-[0.2em] text-[#ffb36b]">Step 2</p>
          <h2 className="mt-1 font-display text-title font-extrabold">Choose a design · {occasionById(occasion)?.en}</h2>
          {occasion === "wedding" && (
            <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Community">
              {(Object.keys(COMMUNITY_LABEL) as Community[]).map((c) => (
                <button key={c} type="button" aria-pressed={community === c} onClick={() => setCommunity(c)} data-testid={`com-${c}`}
                  className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold transition ${community === c ? "border-gold bg-gold/15 text-[#ffd27a]" : "border-white/15 text-white/80 hover:bg-white/[0.06]"}`}>
                  {COMMUNITY_LABEL[c]}
                </button>
              ))}
            </div>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {designs.map((t) => (
              <article key={t.id} className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05]" data-testid="studio-design">
                <div className="relative grid h-56 place-items-center text-center" style={{ background: t.palette.coverBg, color: t.palette.coverInk }}>
                  <div className="absolute inset-3 rounded-md border" style={{ borderColor: "rgba(226,192,122,.45)" }} />
                  <div>
                    {t.blessing && <p className="mb-1 text-[0.85rem]" aria-hidden>{t.blessing.length > 2 ? "" : t.blessing}</p>}
                    <p className="text-[0.72rem] font-bold tracking-[0.06em]" style={{ color: t.palette.coverInk, opacity: .85 }}>{t.coverPre ?? (t.occasion === "wedding" ? "A wedding invitation" : "A birthday invitation")}</p>
                    <p className="mt-2 font-serif text-[2rem] leading-none" data-testid="design-names">{t.sample.nameA}{t.sample.nameB && <><i className="block text-[1.4rem] opacity-80">&amp;</i>{t.sample.nameB}</>}</p>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-display text-heading font-bold">{t.name} <span className="text-small font-semibold text-white/60" lang="hi">· {t.hi}</span></h3>
                  <p className="mt-1 text-small text-white/70">{t.blurb}</p>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/studio/view/?template=${t.id}`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-white/25 text-small font-bold">Preview</Link>
                    <button type="button" onClick={() => use(t.id)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-orange text-small font-extrabold text-navy" data-testid={`use-${t.id}`}>Use this design</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {error && <p role="alert" className="mt-3 text-small text-[#ffd0da]">{error}</p>}
          <section className="mt-8 rounded-3xl border border-gold/25 bg-gradient-to-b from-gold/10 to-transparent p-5 text-center" data-testid="price-note">
            <p className="font-display font-bold">Price · कीमत</p>
            <p className="mt-1 text-small text-white/75">Launch price, with GST, will be shown here before any payment. Try every design free in this demo.</p>
            <p className="mt-1 text-tiny text-white/60">Demo: your invitation is saved only on this phone. Publishing a link to share comes next.</p>
          </section>
        </section>
      </div>
    </main>
  );
}
