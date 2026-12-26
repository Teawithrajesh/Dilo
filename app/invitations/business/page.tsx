"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { BizCanvas } from "@/components/biz/BizCanvas";
import { useCloud, useFonts, useOwner } from "@/components/biz/hooks";
import { Thumb } from "@/components/biz/Thumb";
import { CATEGORIES, categoryById } from "@/lib/biz/categories";
import { newBizInvite } from "@/lib/biz/format";
import { syncSoon } from "@/lib/biz/cloud";
import { createDraft, deleteDraft, duplicateDraft, listDrafts } from "@/lib/biz/store";
import { BIZ_TEMPLATES, bizTemplateById } from "@/lib/biz/templates";
import type { BizInvite } from "@/lib/biz/types";
import { PageHelp } from "@/components/app/PageHelp";

// Business Invitation Studio, part of the Invitation Studio (/invitations/). Pick a category, pick one of five
// designs, then edit everything. Live site: made in the person's account (sign-in needed); phone build: demo.

const NO_IMAGES = new Map();
const PICK = "dilo-biz-pick";

export default function BusinessStudio() {
  const router = useRouter();
  const who = useOwner();
  const cloud = useCloud(who.owner, who.live);
  const fonts = useFonts();
  const [cat, setCat] = useState("network");
  const [drafts, setDrafts] = useState<BizInvite[]>([]);
  const [error, setError] = useState("");
  const [askDel, setAskDel] = useState("");
  const [busy, setBusy] = useState("");

  const refresh = () => { if (who.state === "ready") setDrafts(listDrafts(who.owner)); };
  const changed = () => { refresh(); if (who.live) syncSoon(who.owner, 600); };
  // Invitations made on another phone appear once the account sync brings them.
  useEffect(() => { if (cloud.changed) refresh(); }, [cloud.changed]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    try { const s = sessionStorage.getItem(PICK); if (s && categoryById(s)) setCat(s); } catch { /* storage blocked */ }
  }, []);
  useEffect(() => { try { sessionStorage.setItem(PICK, cat); } catch { /* storage blocked */ } }, [cat]);
  useEffect(() => {
    if (who.state !== "ready") return;
    refresh();
    // Back from sign-in with a chosen design: make it now.
    const q = new URLSearchParams(window.location.search);
    const use = q.get("use"), c = q.get("cat");
    if (use && bizTemplateById(use)) start(use, c && categoryById(c) ? c : cat);
  }, [who.state, who.owner]); // eslint-disable-line react-hooks/exhaustive-deps

  function start(templateId: string, category = cat) {
    if (who.state === "signin") {
      router.push(`/login/?next=${encodeURIComponent(`/invitations/business/?use=${templateId}&cat=${category}`)}`);
      return;
    }
    if (who.state !== "ready" || busy) return;
    setBusy(templateId); setError("");
    const r = createDraft(who.owner, templateId, category);
    if (!r.ok) { setBusy(""); setError(r.error); return; }
    router.push(`/invitations/business/edit/?id=${r.value.id}`);
  }

  const category = categoryById(cat) ?? CATEGORIES[0];
  const ordered = useMemo(() => [...BIZ_TEMPLATES].sort((a, b) => rank(category.best, a.id) - rank(category.best, b.id)), [category]);
  const samples = useMemo(() => Object.fromEntries(BIZ_TEMPLATES.map((t) => {
    const s = newBizInvite(t.id, cat);
    s.recipient.name = "";
    return [t.id, s];
  })), [cat]);

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 pb-20 text-white">
      <Glows />
      <div className="relative mx-auto max-w-5xl">
        <header className="flex items-center justify-between pt-4">
          <Link href="/invitations/" className="inline-flex min-h-11 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-small font-bold tracking-wide text-white/80">Invitation Studio</span>
          </Link>
          <Link href="/invitations/" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold">All invitations</Link>
        </header>
        <PageHelp className="mx-auto mt-4 max-w-2xl" />

        <section className="pt-10 text-center" data-testid="biz-hero">
          <p className="mx-auto w-max rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-tiny font-bold text-[#ffd27a]">New · Business &amp; corporate</p>
          <h1 className="mt-5 text-balance font-serif text-[2.3rem] font-semibold leading-[1.1] sm:text-[3rem]">
            Business invitations that look <span className="italic text-[#ffd27a]">premium</span>, made in minutes.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-balance text-white/75">Meetings, seminars, launches and grand openings. Five editable designs, your photos and logo, English and Hindi. Download PNG, JPG or PDF, or share on WhatsApp.</p>
          <p className="mt-1 text-small text-white/60" lang="hi">बिज़नेस मीटिंग, सेमिनार, लॉन्च और उद्घाटन के लिए सुंदर invitation।</p>
        </section>

        {who.state === "signin" && (
          <p className="mx-auto mt-8 max-w-2xl rounded-3xl border border-white/10 bg-white/[0.04] p-4 text-center text-small text-white/75" data-testid="biz-signin-note">
            See every design here. To make your own invitation, <Link href={`/login/?next=${encodeURIComponent("/invitations/business/")}`} className="font-bold text-[#ffd27a] underline">sign in with your email</Link>.
          </p>
        )}

        {drafts.length > 0 && (
          <section className="mt-12" data-testid="biz-drafts">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-small font-semibold uppercase tracking-[0.15em] text-white/70">My business invitations · मेरे निमंत्रण</h2>
              <Link href="/invitations/business/mine/" className="inline-flex min-h-11 items-center text-small font-bold text-[#ffd27a] underline" data-testid="biz-dashboard-link">
                {drafts.length > 3 ? `See all ${drafts.length}` : "Open dashboard"} →
              </Link>
            </div>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {drafts.slice(0, 3).map((d) => (
                <li key={d.id} className="flex gap-3 rounded-3xl border border-white/10 bg-white/[0.05] p-3" data-testid="biz-draft">
                  <Thumb id={d.id} updated={d.updatedAt} landscape={d.format === "landscape"} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display font-bold">{d.event.title || "Untitled invitation"}</p>
                    <p className="text-tiny text-white/60">{bizTemplateById(d.template)?.name} · {new Date(d.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} {!who.live && " · On this phone"}</p>
                    <div className="mt-2 flex flex-wrap gap-2 text-small font-semibold">
                      <Link href={`/invitations/business/edit/?id=${d.id}`} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4" data-testid="biz-draft-edit">Edit</Link>
                      <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4" data-testid="biz-draft-dup"
                        onClick={() => { const r = duplicateDraft(who.owner, d.id); if (!r.ok) setError(r.error); changed(); }}>Duplicate</button>
                      {askDel !== d.id && <button type="button" className="inline-flex min-h-11 items-center rounded-full px-3 text-[#ffd0da]" onClick={() => setAskDel(d.id)} data-testid="biz-draft-del">Delete</button>}
                    </div>
                    {askDel === d.id && (
                      <div role="alertdialog" aria-label="Delete this invitation?" className="mt-2 rounded-2xl border border-[#ff9b8a]/40 bg-[#ff9b8a]/10 p-3 text-small" data-testid="biz-draft-del-ask">
                        <p>Delete <b>{d.event.title || "this invitation"}</b> {who.live ? " from your DILO account and from every phone" : " from this phone"}? Pictures you already downloaded stay. This can&apos;t be undone.</p>
                        <div className="mt-2 flex gap-2 font-semibold">
                          <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4" onClick={() => setAskDel("")}>No, keep it</button>
                          <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[#ffb3a6] px-4 font-bold text-navy" data-testid="biz-draft-del-ok"
                            onClick={async () => { setAskDel(""); const r = await deleteDraft(who.owner, d.id); if (!r.ok) setError(r.error); changed(); }}>Yes, delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-tiny text-white/55" data-testid="biz-drafts-note">{who.live ? "Saved in your DILO account: sign in on any phone to open them." : "Drafts are kept on this phone (demo)."}</p>
          </section>
        )}

        <section id="category" className="mt-12 scroll-mt-12">
          <p className="text-tiny font-bold uppercase tracking-[0.2em] text-[#ffb36b]">Step 1</p>
          <h2 className="mt-1 font-display text-title font-extrabold">What is the event? · कार्यक्रम चुनें</h2>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label="Event category">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={cat === c.id} onClick={() => setCat(c.id)} data-testid={`cat-${c.id}`}
                className={`min-h-16 rounded-2xl border p-3 text-left transition ${cat === c.id ? "border-[#ff7a59] bg-gradient-to-br from-[#ff4f8f]/20 to-orange/10" : "border-white/10 bg-white/[0.05]"}`}>
                <span aria-hidden className="text-[1.2rem]">{c.icon}</span>
                <span className="block font-display text-small font-bold leading-tight">{c.en}</span>
                <span className="block text-tiny text-white/60" lang="hi">{c.hi}</span>
              </button>
            ))}
          </div>
        </section>

        <section id="designs" className="mt-12 scroll-mt-12">
          <p className="text-tiny font-bold uppercase tracking-[0.2em] text-[#ffb36b]">Step 2</p>
          <h2 className="mt-1 font-display text-title font-extrabold">Choose a design · {category.en}</h2>
          <p className="mt-1 text-small text-white/65">Best for this event first. Every design fits every event, and you can switch later without losing your text.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ordered.map((t, i) => (
              <article key={t.id} className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05]" data-testid="biz-design">
                <div className="bg-black/20 p-4">
                  <BizCanvas inv={samples[t.id]} images={NO_IMAGES} fonts={fonts} scale={0.6} label={`${t.name}: sample invitation`} testId={`biz-design-canvas-${t.id}`} />
                </div>
                <div className="p-4">
                  <h3 className="font-display text-heading font-bold">{t.name} <span className="text-small font-semibold text-white/60" lang="hi">· {t.hi}</span>
                    {i < 3 && category.best.includes(t.id) && <span className="ml-2 rounded-full bg-gold/15 px-2 py-0.5 align-middle text-tiny font-bold text-[#ffd27a]">Best fit</span>}</h3>
                  <p className="mt-1 text-small text-white/70">{t.blurb}</p>
                  <button type="button" onClick={() => start(t.id)} disabled={!!busy || who.state === "loading"} aria-busy={busy === t.id}
                    className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-orange text-small font-extrabold text-navy" data-testid={`biz-use-${t.id}`}>
                    {busy === t.id ? "Opening…" : who.state === "signin" ? "Sign in & use" : "Use this design"}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {error && <p role="alert" className="mt-3 text-small text-[#ffd0da]" data-testid="biz-error">{error}</p>}
          <p className="mt-6 text-center text-tiny text-white/55">Sample names are placeholders. Add your own photos: DILO never adds stock photos of people. Free while DILO is new.</p>
        </section>
      </div>
    </main>
  );
}

const rank = (best: string[], id: string) => (best.includes(id) ? best.indexOf(id) : 99);
