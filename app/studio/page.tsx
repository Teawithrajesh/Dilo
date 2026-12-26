"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { createDraft, deleteDraft, duplicateDraft, inviteTitle, readDrafts } from "@/lib/invite/drafts";
import { OCCASIONS, WORDS, occasionById } from "@/lib/invite/occasions";
import { publicPath, publishedFor, unpublish, type Published } from "@/lib/invite/publish";
import { COMMUNITY_LABEL, templateById, templatesFor, type Community } from "@/lib/invite/templates";
import type { Invitation, OccasionId } from "@/lib/invite/types";
import * as cloud from "@/lib/invite/cloud";
import { hasSession } from "@/lib/auth";
import { PageHelp } from "@/components/app/PageHelp";

// Invitation Studio home: pick an occasion, pick a design, or continue a draft.
// Phase 1 (demo): drafts are kept on this phone; publishing a link comes with real accounts.

const PICK = "dilo-studio-pick";

export default function Studio() {
  const router = useRouter();
  const [occasion, setOccasion] = useState<OccasionId>("wedding");
  const [community, setCommunity] = useState<Community>("all");
  const [drafts, setDrafts] = useState<Invitation[]>([]);
  const [pubs, setPubs] = useState<Record<string, Published | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  /** Live site: invitations are made in the customer's account (sign-in needed); the phone build keeps the demo. */
  const [live, setLive] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [mine, setMine] = useState<cloud.CloudInvitation[] | null>(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [askDel, setAskDel] = useState("");
  const [delErr, setDelErr] = useState("");
  const refresh = () => { const d = readDrafts(); setDrafts(d); setPubs(Object.fromEntries(d.map((x) => [x.id, publishedFor(x.id)]))); };
  useEffect(() => {
    refresh();
    const on = cloud.cloudEnabled();
    setLive(on);
    if (on && hasSession()) {
      setSignedIn(true);
      void cloud.listMine().then((r) => { if (r.ok) setMine(r.value); else setError(r.error); });
      // Back from sign-in with a chosen design: make it now.
      const want = new URLSearchParams(window.location.search).get("use");
      if (want && templateById(want)) void use(want);
    }
    // Coming back (e.g. after Preview) keeps the occasion and community the visitor chose.
    try {
      const s = JSON.parse(sessionStorage.getItem(PICK) ?? "null");
      if (s && OCCASIONS.some((o) => o.id === s.o && o.ready)) setOccasion(s.o);
      if (s && s.c in COMMUNITY_LABEL) setCommunity(s.c);
    } catch { /* storage blocked */ }
    // Home's invitation tile opens a chosen occasion (e.g. ?occasion=birthday); only occasions that are ready.
    const asked = new URLSearchParams(window.location.search).get("occasion");
    const askedOccasion = OCCASIONS.find((o) => o.id === asked && o.ready);
    if (askedOccasion) setOccasion(askedOccasion.id);
  }, []);
  useEffect(() => { try { sessionStorage.setItem(PICK, JSON.stringify({ o: occasion, c: community })); } catch { /* storage blocked */ } }, [occasion, community]);

  async function use(templateId: string) {
    if (cloud.cloudEnabled()) {
      if (!hasSession()) { router.push(`/login/?next=${encodeURIComponent(`/invitations/?use=${templateId}`)}`); return; }
      if (busy) return;
      setBusy(templateId); setError(null);
      const r = await cloud.createInvitation(templateId);
      setBusy("");
      if (!r.ok) return setError(r.error);
      router.replace(`/studio/edit/?id=${r.value.inv.id}`);
      return;
    }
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
        <PageHelp className="mx-auto mt-4 max-w-2xl" />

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

        <Link href="/invitations/business/" data-testid="studio-business"
          className="mt-10 flex items-center gap-4 rounded-3xl border border-gold/30 bg-gradient-to-r from-gold/10 via-white/[0.03] to-transparent p-4 transition hover:border-gold/50">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold/15 text-[1.5rem]">💼</span>
          <span className="min-w-0 flex-1">
            <span className="font-display font-bold">Business invitations</span> <span className="ml-1 rounded-full bg-gold/15 px-2 py-0.5 text-tiny font-bold text-[#ffd27a]">New</span>
            <span className="block text-small text-white/70">Meetings, seminars, launches and grand openings: five premium editable designs.</span>
            <span className="block text-tiny text-white/55" lang="hi">बिज़नेस मीटिंग, सेमिनार और उद्घाटन के invitation</span>
          </span>
          <span aria-hidden className="text-[1.3rem] text-white/60">→</span>
        </Link>

        {live && signedIn && mine && mine.length > 0 && (
          <section className="mt-14" data-testid="studio-mine">
            <h2 className="font-display text-small font-semibold uppercase tracking-[0.15em] text-white/70">My invitations · मेरे निमंत्रण</h2>
            <ul className="mt-3 space-y-3">
              {mine.map((c) => (
                <li key={c.inv.id} className="rounded-3xl border border-white/10 bg-white/[0.05] p-4" data-testid="studio-mine-item">
                  <p className="font-display font-bold">{inviteTitle(c.inv)}</p>
                  <p className="text-tiny text-white/60" data-testid="studio-mine-state">
                    {templateById(c.inv.template)?.name} · {c.current ? <span className="font-semibold text-[#9be7b8]">Published · link is live</span> : "Saved in your account, not shared yet"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-small font-semibold">
                    <Link href={`/studio/edit/?id=${c.inv.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Edit</Link>
                    <Link href={`/studio/view/?id=${c.inv.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Preview</Link>
                    {c.current && <Link href={publicPath(c.slug)} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Open link</Link>}
                    {askDel !== c.inv.id && (
                      <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4" onClick={() => setAskDel(c.inv.id)} data-testid="studio-mine-delete">Delete</button>
                    )}
                  </div>
                  {askDel === c.inv.id && (
                    <div className="mt-3 rounded-2xl border border-[#ff9b8a]/40 bg-[#ff9b8a]/10 p-3 text-small" role="alertdialog" aria-label="Delete this invitation?" data-testid="studio-mine-delete-ask">
                      <p>Delete <b>{inviteTitle(c.inv)}</b> for good? {c.current ? "Its link and every family's link will stop working. " : ""}Its versions, photos, RSVP replies and guest list will be deleted too. This can&apos;t be undone.</p>
                      <div className="mt-2 flex flex-wrap gap-2 font-semibold">
                        <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4" onClick={() => setAskDel("")}>No, keep it</button>
                        <button type="button" disabled={busy === c.inv.id} className="inline-flex min-h-11 items-center rounded-full bg-[#ffb3a6] px-4 font-bold text-navy" data-testid="studio-mine-delete-ok"
                          onClick={async () => {
                            setBusy(c.inv.id); setDelErr(""); setNote("");
                            const r = await cloud.deleteInvitation(c.inv.id);
                            setBusy(""); setAskDel("");
                            if (!r.ok) { setDelErr(r.error); return; }
                            setNote(`Deleted ${inviteTitle(c.inv)}.`);
                            const l = await cloud.listMine(); if (l.ok) setMine(l.value);
                          }}>{busy === c.inv.id ? "Deleting…" : "Yes, delete"}</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {delErr && <p role="alert" className="mt-2 text-small text-[#ffd0da]" data-testid="studio-mine-error">{delErr}</p>}
            <p className="mt-2 text-tiny text-white/55">Saved in your DILO account, so you can edit them from any phone. The link stays the same after every change.</p>
          </section>
        )}
        {live && !signedIn && (
          <p className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-4 text-center text-small text-white/75" data-testid="studio-signin-note">
            Try every design free. To make your own invitation, <Link href="/login/?next=%2Finvitations%2F" className="font-bold text-[#ffd27a] underline">sign in with your email</Link>: it is saved in your account and you can edit it any time.
          </p>
        )}
        {note && <p className="mt-4 text-center text-small text-[#9be7b8]" role="status" data-testid="studio-note">{note}</p>}

        {drafts.length > 0 && (
          <section className="mt-14" data-testid="studio-drafts">
            <h2 className="font-display text-small font-semibold uppercase tracking-[0.15em] text-white/70">{live ? "On this phone · इस फ़ोन पर" : "Your invitations · आपके निमंत्रण"}</h2>
            <ul className="mt-3 space-y-3">
              {drafts.map((d) => (
                <li key={d.id} className="rounded-3xl border border-white/10 bg-white/[0.05] p-4" data-testid="studio-draft">
                  <p className="font-display font-bold">{inviteTitle(d)}</p>
                  <p className="text-tiny text-white/60" data-testid="studio-draft-state">
                    {templateById(d.template)?.name} · {pubs[d.id] ? <span className="font-semibold text-[#9be7b8]">Published · link is live</span> : "Draft on this phone, not shared yet"}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-small font-semibold">
                    <Link href={`/studio/edit/?id=${d.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Edit</Link>
                    <Link href={`/studio/view/?id=${d.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Preview</Link>
                    {live && signedIn && (
                      <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[#e8d6ac]/20 px-4 text-[#f3e2b3]" data-testid="studio-move" disabled={!!busy}
                        onClick={async () => {
                          setBusy(d.id); setError(null);
                          // The new invitation starts on the Basic package, so photos pasted on this phone are left out.
                          const r = await cloud.createInvitation(d.template, cloud.dropPastedPhotos(d));
                          setBusy("");
                          if (!r.ok) return setError(r.error);
                          setNote(`"${inviteTitle(d)}" is now in your account. The copy on this phone is unchanged.`);
                          const l = await cloud.listMine(); if (l.ok) setMine(l.value);
                        }}>{busy === d.id ? "Moving…" : "Save to my account"}</button>
                    )}
                    <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4" onClick={() => { if (!duplicateDraft(d.id)) setError("This phone is out of space. Remove a photo and try again."); refresh(); }}>Duplicate</button>
                    {pubs[d.id] && <Link href={publicPath(pubs[d.id]!.slug)} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4">Open link</Link>}
                    <button type="button" className="inline-flex min-h-11 items-center rounded-full px-4 text-[#ffd0da]" onClick={() => {
                      const msg = pubs[d.id]
                        ? "Delete this invitation? Its shared link will stop working, and its RSVP replies and guest list will be deleted too. This can't be undone."
                        : "Delete this invitation from this phone? This can't be undone.";
                      if (window.confirm(msg)) { deleteDraft(d.id); unpublish(d.id); refresh(); }
                    }}>Delete</button>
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
                    <p className="text-[0.72rem] font-bold tracking-[0.06em]" style={{ color: t.palette.coverInk, opacity: .85 }}>{t.coverPre ?? WORDS[t.occasion].pre[1]}</p>
                    <p className="mt-2 font-serif text-[2rem] leading-none" data-testid="design-names">{t.sample.nameA}{t.sample.nameB && <><i className="block text-[1.4rem] opacity-80">&amp;</i>{t.sample.nameB}</>}</p>
                  </div>
                </div>
                <div className="p-4">
                  <h3 className="font-display text-heading font-bold">{t.name} <span className="text-small font-semibold text-white/60" lang="hi">· {t.hi}</span></h3>
                  <p className="mt-1 text-small text-white/70">{t.blurb}</p>
                  <div className="mt-4 flex gap-2">
                    <Link href={`/studio/view/?template=${t.id}`} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-white/25 text-small font-bold">Preview</Link>
                    <button type="button" onClick={() => void use(t.id)} disabled={!!busy} aria-busy={busy === t.id} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-orange text-small font-extrabold text-navy" data-testid={`use-${t.id}`}>{busy === t.id ? "Creating…" : live && !signedIn ? "Sign in & use" : "Use this design"}</button>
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
