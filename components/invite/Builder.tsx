"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InvitationRenderer } from "./InvitationRenderer";
import { ImagePick } from "@/components/app/ImagePick";
import { blankEvent, duplicateDraft, getDraft, inviteTitle, LIMITS, MAX_EVENTS, safeMapLink, saveDraft } from "@/lib/invite/drafts";
import { MUSIC } from "@/lib/invite/music";
import { FUNCTION_PRESETS } from "@/lib/invite/occasions";
import { templateById, templatesFor } from "@/lib/invite/templates";
import type { Invitation, InviteEvent } from "@/lib/invite/types";

// Guided invitation builder: a simple form on one side, the live invitation on the other.
// Saves automatically on this phone. Undo keeps the last 30 changes.

const box = "w-full rounded-2xl border border-white/15 bg-white/[0.05] px-4 text-white placeholder:text-white/40 focus:border-white/45 focus:outline-none";
const small = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 px-3 text-small font-semibold disabled:opacity-40";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-small font-semibold">
      {label}
      {hint && <span className="font-normal text-white/60"> {hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

function Card({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 sm:p-5">
      <legend className="sr-only">{title}</legend>
      <p className="text-tiny font-bold uppercase tracking-[0.18em] text-[#ffb36b]">Step {n}</p>
      <h2 className="mb-4 mt-0.5 font-display text-heading font-bold">{title}</h2>
      <div className="space-y-4">{children}</div>
    </fieldset>
  );
}

export function Builder({ id }: { id: string }) {
  const router = useRouter();
  const [inv, setInv] = useState<Invitation | null | undefined>(undefined);
  const [past, setPast] = useState<Invitation[]>([]);
  const [saved, setSaved] = useState<"idle" | "saved" | "error">("idle");
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [replay, setReplay] = useState(0);
  const lastPush = useRef(0);

  useEffect(() => { setInv(getDraft(id) ?? null); setPast([]); }, [id]);

  // Autosave after every change.
  useEffect(() => {
    if (!inv) return;
    // Saved straight away (it's a small local write), so leaving the page never loses the last change.
    setSaved(saveDraft(inv) ? "saved" : "error");
  }, [inv]);

  if (inv === undefined) return <div className="min-h-[calc(100dvh-2rem)] bg-navy" aria-busy="true" />;
  if (!inv) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-6 text-center text-white">
        <div>
          <p className="font-display text-heading font-bold">This invitation isn&apos;t on this phone</p>
          <Link href="/studio/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">Open Invitation Studio</Link>
        </div>
      </main>
    );
  }
  const cur = inv;
  const t = templateById(cur.template)!;
  const wedding = cur.occasion === "wedding";

  /** Every change goes through here. Typing in the same field within a second counts as one undo step. */
  function change(next: Partial<Invitation>, group = false) {
    const now = Date.now();
    if (!group || now - lastPush.current > 1000) setPast((p) => [...p.slice(-29), cur]);
    lastPush.current = now;
    setInv({ ...cur, ...next });
  }
  const text = (k: keyof Invitation, max: number) => ({
    value: cur[k] as string,
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [k]: e.target.value } as Partial<Invitation>, true),
  });
  const setEvent = (i: number, patch: Partial<InviteEvent>, group = true) => change({ events: cur.events.map((e, j) => (j === i ? { ...e, ...patch } : e)) }, group);
  const move = (i: number, d: -1 | 1) => {
    const ev = [...cur.events];
    [ev[i], ev[i + d]] = [ev[i + d], ev[i]];
    change({ events: ev });
  };
  const undo = () => { const prev = past[past.length - 1]; if (!prev) return; setPast(past.slice(0, -1)); setInv(prev); };
  const mapBad = cur.mapLink.trim() !== "" && !safeMapLink(cur.mapLink);
  const presets = (FUNCTION_PRESETS[cur.occasion] ?? []).filter((n) => !cur.events.some((e) => e.name === n));

  return (
    <div className="min-h-[calc(100dvh-2rem)] bg-navy pb-28 text-white">
      <header className="sticky top-8 z-30 border-b border-white/10 bg-navy/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <Link href="/studio/" className="inline-flex min-h-11 items-center gap-1 text-small font-semibold">← Studio</Link>
          <p className="truncate font-display text-small font-bold" data-testid="builder-title">{inviteTitle(cur)}</p>
          <span className="text-tiny text-white/60" role="status" data-testid="builder-saved">{saved === "saved" ? "✓ Saved on this phone" : saved === "error" ? "Couldn't save" : ""}</span>
        </div>
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2 px-4 pb-2 lg:hidden" role="tablist" aria-label="Builder view">
          {(["edit", "preview"] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={`min-h-11 rounded-full text-small font-bold ${tab === v ? "bg-white text-navy" : "bg-white/10"}`}>
              {v === "edit" ? "✏️ Edit · बदलें" : "👁 Live preview"}
            </button>
          ))}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-6 lg:grid-cols-[1fr_400px]">
        <form className={`space-y-5 ${tab === "edit" ? "" : "hidden lg:block"}`} onSubmit={(e) => e.preventDefault()} data-testid="builder-form">
          <Card n={1} title="Design">
            <Field label="Design · डिज़ाइन">
              <select className={`${box} min-h-12 [&>option]:bg-navy`} value={cur.template} onChange={(e) => change({ template: e.target.value })}>
                {templatesFor(cur.occasion).map((x) => <option key={x.id} value={x.id}>{x.name} · {x.hi}</option>)}
              </select>
            </Field>
          </Card>

          <Card n={2} title={wedding ? "The couple · वर-वधू" : "Birthday person · जिनका जन्मदिन है"}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={wedding ? "Bride's name · दुल्हन" : "Name · नाम"}><input className={`${box} min-h-12`} {...text("nameA", LIMITS.name)} /></Field>
              {wedding ? (
                <Field label="Groom's name · दूल्हा"><input className={`${box} min-h-12`} {...text("nameB", LIMITS.name)} /></Field>
              ) : (
                <Field label="Turning (age)" hint="(optional)"><input className={`${box} min-h-12`} inputMode="numeric" {...text("age", LIMITS.age)} onChange={(e) => change({ age: e.target.value.replace(/\D/g, "") }, true)} /></Field>
              )}
            </div>
            <div>
              <p className="text-small font-semibold">{wedding ? "Couple photo · जोड़े की फ़ोटो" : "Photo · जन्मदिन वाले की फ़ोटो"} <span className="font-normal text-white/60">(optional)</span></p>
              <div className="mt-1.5 flex items-center gap-3">
                <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-dashed border-white/30 bg-white/[0.05]" data-testid="builder-photo-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {cur.photo ? <img src={cur.photo} alt="" className="h-full w-full object-cover" /> : <span aria-hidden className="text-[1.6rem]">📷</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <ImagePick label={cur.photo ? "Change photo" : "Add photo"} onPick={(url) => change({ photo: url })} className={`${small} border-[#ff7a59] text-[#ffb36b]`} testId="builder-photo">
                    {cur.photo ? "Change photo · बदलें" : "＋ Add photo · फ़ोटो लगाएँ"}
                  </ImagePick>
                  {cur.photo && <button type="button" className={`${small} text-[#ffd0da]`} onClick={() => change({ photo: "" })}>Remove</button>}
                </div>
              </div>
              <p className="mt-1.5 text-tiny text-white/60">The photo is made smaller on this phone (under 200 KB). Nothing is uploaded in the demo.</p>
            </div>
            <Field label="Families / hosts · परिवार" hint="(one per line)"><textarea rows={3} className={`${box} py-3`} {...text("hosts", LIMITS.hosts)} /></Field>
            <Field label="Invitation message · संदेश"><textarea rows={3} className={`${box} py-3`} {...text("message", LIMITS.message)} /></Field>
          </Card>

          <Card n={3} title="Main date · मुख्य तारीख़">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date"><input type="date" className={`${box} min-h-12 [color-scheme:dark]`} value={cur.date} onChange={(e) => change({ date: e.target.value })} /></Field>
              <Field label="Time"><input type="time" className={`${box} min-h-12 [color-scheme:dark]`} value={cur.time} onChange={(e) => change({ time: e.target.value })} /></Field>
            </div>
          </Card>

          <Card n={4} title={wedding ? "Functions · रस्में" : "Plan for the day"}>
            <ol className="space-y-3" data-testid="builder-events">
              {cur.events.map((e, i) => (
                <li key={e.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3" data-testid="builder-event">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-tiny font-bold">{i + 1}</span>
                    <input aria-label={`Function ${i + 1} name`} className={`${box} min-h-11 flex-1`} value={e.name} maxLength={LIMITS.event} onChange={(ev) => setEvent(i, { name: ev.target.value })} placeholder="e.g. Haldi" />
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input aria-label={`Function ${i + 1} date`} type="date" className={`${box} min-h-11 [color-scheme:dark]`} value={e.date} onChange={(ev) => setEvent(i, { date: ev.target.value }, false)} />
                    <input aria-label={`Function ${i + 1} time`} type="time" className={`${box} min-h-11 [color-scheme:dark]`} value={e.time} onChange={(ev) => setEvent(i, { time: ev.target.value }, false)} />
                    <input aria-label={`Function ${i + 1} place`} className={`${box} min-h-11`} value={e.place} maxLength={LIMITS.place} onChange={(ev) => setEvent(i, { place: ev.target.value })} placeholder="Place" />
                    <input aria-label={`Function ${i + 1} dress code`} className={`${box} min-h-11`} value={e.dress} maxLength={LIMITS.dress} onChange={(ev) => setEvent(i, { dress: ev.target.value })} placeholder="Dress code" />
                  </div>
                  <div className="mt-2 flex justify-end gap-2">
                    <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${e.name || "function"} up`}>↑</button>
                    <button type="button" className={small} disabled={i === cur.events.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${e.name || "function"} down`}>↓</button>
                    <button type="button" className={`${small} text-[#ffd0da]`} onClick={() => change({ events: cur.events.filter((_, j) => j !== i) })} aria-label={`Remove ${e.name || "function"}`}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
            {cur.events.length < MAX_EVENTS ? (
              <div className="flex flex-wrap gap-2">
                {presets.map((n) => (
                  <button key={n} type="button" className={small} onClick={() => change({ events: [...cur.events, blankEvent(n)] })}>+ {n}</button>
                ))}
                <button type="button" className={`${small} border-[#ff7a59] text-[#ffb36b]`} onClick={() => change({ events: [...cur.events, blankEvent()] })} data-testid="add-event">+ Add your own</button>
              </div>
            ) : (
              <p className="text-small text-white/60">Up to {MAX_EVENTS} functions.</p>
            )}
          </Card>

          <Card n={5} title="Venue · स्थान">
            <Field label="Venue name"><input className={`${box} min-h-12`} {...text("venueName", LIMITS.venue)} /></Field>
            <Field label="Full address"><textarea rows={2} className={`${box} py-3`} {...text("venueAddress", LIMITS.address)} /></Field>
            <Field label="Map link" hint="(optional, from Google Maps → Share)">
              <input className={`${box} min-h-12`} inputMode="url" placeholder="https://maps.app.goo.gl/…" {...text("mapLink", LIMITS.map)} />
            </Field>
            {mapBad && <p role="alert" className="text-small text-[#ffd0da]">That doesn&apos;t look like a web link. Directions will use the address instead.</p>}
          </Card>

          <Card n={6} title="Closing · आख़िरी पंक्ति">
            <Field label="Closing line"><input className={`${box} min-h-12`} {...text("closing", LIMITS.closing)} /></Field>
            <Field label="Signed by"><input className={`${box} min-h-12`} {...text("signOff", LIMITS.signOff)} /></Field>
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-2">
              <span>
                <span className="block font-semibold">🎵 Background music · संगीत</span>
                <span className="block text-tiny text-white/65">{MUSIC[t.music].en} · <span lang="hi">{MUSIC[t.music].hi}</span> — plays when a guest opens the invitation</span>
              </span>
              <input type="checkbox" className="size-6 shrink-0 accent-[#fe8f02]" checked={!cur.musicOff} onChange={(e) => change({ musicOff: !e.target.checked })} data-testid="builder-music" />
            </label>
          </Card>

          <div className="rounded-3xl border border-dashed border-white/20 p-4 text-small text-white/70">
            📖 &ldquo;Our Story&rdquo; comes in the next step. 🔗 Publishing a link to share comes with real accounts.
          </div>
        </form>

        <aside className={`${tab === "preview" ? "" : "hidden lg:block"}`} aria-label="Live preview">
          <div className="lg:sticky lg:top-28">
            <div className="mx-auto h-[min(720px,calc(100dvh-13rem))] w-full max-w-[380px] overflow-hidden rounded-[2.2rem] border-[6px] border-[#1d2550] bg-black shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]" data-testid="builder-preview">
              <InvitationRenderer key={`${cur.template}-${replay}`} inv={cur} mode="embedded" />
            </div>
            <div className="mx-auto mt-3 flex max-w-[380px] gap-2">
              <button type="button" className={`${small} flex-1`} onClick={() => setReplay((r) => r + 1)}>↺ Replay opening</button>
              <Link href={`/studio/view/?id=${cur.id}`} className={`${small} flex-1`}>Full screen</Link>
            </div>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <button type="button" className={`${small} whitespace-nowrap`} onClick={undo} disabled={past.length === 0} data-testid="undo">↶ Undo</button>
          <button type="button" className={`${small} hidden whitespace-nowrap sm:inline-flex`} onClick={() => { const c = duplicateDraft(cur.id); if (c) router.push(`/studio/edit/?id=${c.id}`); }}>Duplicate</button>
          <button type="button" disabled className="ml-auto inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-white/10 px-4 text-small font-bold text-white/60" title="Coming with real accounts">Publish · जल्द</button>
          <Link href={`/studio/view/?id=${cur.id}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 text-small font-extrabold text-navy">Preview ▶</Link>
        </div>
      </div>
    </div>
  );
}
