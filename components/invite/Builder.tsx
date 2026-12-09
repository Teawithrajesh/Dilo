"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InvitationRenderer } from "./InvitationRenderer";
import { blankEvent, duplicateDraft, getDraft, inviteTitle, LIMITS, MAX_EVENTS, MAX_FAMILY, MAX_STORY, MAX_WISHES, mentionsMoney, newId, safeMapLink, saveDraft } from "@/lib/invite/drafts";
import { compressPhoto, PHOTO_INPUT_MAX_BYTES, PHOTO_TYPES } from "@/lib/image";
import { MUSIC } from "@/lib/invite/music";
import { FUNCTION_PRESETS } from "@/lib/invite/occasions";
import { templateById, templatesFor } from "@/lib/invite/templates";
import type { FamilyMember, Invitation, InviteEvent, StoryItem, Wish } from "@/lib/invite/types";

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
  const [photoMsg, setPhotoMsg] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);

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
    value: (cur[k] as string | undefined) ?? "",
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
  const story = cur.story ?? [];
  const setStory = (next: StoryItem[], group = false) => change({ story: next }, group);
  /** Makes the photo small (≤ 200 KB) on the phone, then keeps it only if the phone has room. */
  async function pickPhoto(file: File | undefined, apply: (url: string) => Partial<Invitation>) {
    if (!file) return;
    setPhotoMsg("");
    if (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_INPUT_MAX_BYTES) { setPhotoMsg("Please choose a JPG, PNG or WebP photo."); return; }
    setPhotoBusy(true);
    try {
      const url = await compressPhoto(file);
      const next = { ...cur, ...apply(url) };
      if (!saveDraft(next)) { setPhotoMsg("This phone is out of space for more photos. Remove one and try again."); return; }
      change(apply(url));
    } catch {
      setPhotoMsg("This photo couldn't be read. Please try another one.");
    } finally {
      setPhotoBusy(false);
    }
  }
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

          <Card n={7} title={wedding ? "Photos & our story · तस्वीरें" : "Photos & memories · तस्वीरें"}>
            <p className="-mt-2 mb-4 text-tiny text-white/65">Photos are made small (under 200 KB) on this phone. In the demo they stay on this phone only.</p>
            <Field label={wedding ? "Couple photo · जोड़ी की तस्वीर" : "Main photo · मुख्य तस्वीर"} hint="(shown in the arch)">
              <div className="flex items-center gap-3">
                <div className="grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-t-full border border-white/20 bg-white/[0.05]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {cur.coverPhoto ? <img src={cur.coverPhoto} alt="" className="h-full w-full object-cover" /> : <span aria-hidden className="text-2xl">📷</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className={`${small} cursor-pointer bg-white/10`}>
                    {cur.coverPhoto ? "Change photo" : "Add photo"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" data-testid="builder-cover-photo" disabled={photoBusy}
                      onChange={(e) => { void pickPhoto(e.target.files?.[0], (url) => ({ coverPhoto: url })); e.target.value = ""; }} />
                  </label>
                  {cur.coverPhoto && <button type="button" className={small} onClick={() => change({ coverPhoto: "" })} data-testid="builder-cover-remove">Remove</button>}
                </div>
              </div>
            </Field>
            <p className="mb-2 mt-5 text-small font-semibold text-white/85">{wedding ? "Our story · हमारी कहानी" : "Memories · यादें"} <span className="font-normal text-white/60">(up to {MAX_STORY} photos)</span></p>
            <ul className="space-y-3" data-testid="builder-story">
              {story.map((x, i) => (
                <li key={x.id} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3" data-testid="builder-story-item">
                  <label className="relative grid h-24 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border border-dashed border-white/25 bg-white/[0.05] text-center text-tiny text-white/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.photo ? <img src={x.photo} alt="" className="h-full w-full object-cover" /> : <span>📷<br />Add photo</span>}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Photo ${i + 1}`} data-testid="builder-story-photo" disabled={photoBusy}
                      onChange={(e) => { void pickPhoto(e.target.files?.[0], (url) => ({ story: story.map((y, j) => (j === i ? { ...y, photo: url } : y)) })); e.target.value = ""; }} />
                  </label>
                  <div className="min-w-0 flex-1 space-y-2">
                    <input aria-label={`Photo ${i + 1} year`} className={`${box} min-h-11`} inputMode="numeric" placeholder="Year (optional)" value={x.year} maxLength={LIMITS.year}
                      onChange={(e) => setStory(story.map((y, j) => (j === i ? { ...y, year: e.target.value.replace(/\D/g, "") } : y)), true)} />
                    <input aria-label={`Photo ${i + 1} line`} className={`${box} min-h-11`} placeholder="A short line" value={x.caption} maxLength={LIMITS.caption}
                      onChange={(e) => setStory(story.map((y, j) => (j === i ? { ...y, caption: e.target.value } : y)), true)} />
                    <button type="button" className={`${small} text-[#ffd0da]`} onClick={() => setStory(story.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`}>Remove</button>
                  </div>
                </li>
              ))}
            </ul>
            {story.length < MAX_STORY && (
              <button type="button" className={`${small} mt-3`} onClick={() => setStory([...story, { id: newId("st"), photo: "", year: "", caption: "" }])} data-testid="builder-story-add">+ Add a moment</button>
            )}
            <p className="mt-2 min-h-5 text-small text-[#ffd0da]" role="status" data-testid="builder-photo-msg">{photoBusy ? "Making the photo small…" : photoMsg}</p>
          </Card>

          <Card n={8} title="Family · परिवार">
            <p className="-mt-2 mb-4 text-tiny text-white/65">Guests tap a side to see who is who. Leave a list empty to hide it.</p>
            {(wedding ? (["familyA", "familyB"] as const) : (["familyA"] as const)).map((k) => {
              const list: FamilyMember[] = cur[k] ?? [];
              const set = (next: FamilyMember[], group = false) => change({ [k]: next } as Partial<Invitation>, group);
              const label = !wedding ? "Family" : k === "familyA" ? `${cur.nameA || "Bride"}'s side · लड़की वाले` : `${cur.nameB || "Groom"}'s side · लड़के वाले`;
              return (
                <div key={k} className="mb-5" data-testid={`builder-${k}`}>
                  <p className="mb-2 text-small font-semibold text-white/85">{label}</p>
                  <ul className="space-y-2">
                    {list.map((m, i) => (
                      <li key={m.id} className="grid grid-cols-[1fr_auto] gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2 sm:grid-cols-[1fr_10rem_auto]">
                        <input aria-label={`${label} person ${i + 1} name`} className={`${box} min-h-11`} placeholder="Name(s)" value={m.name} maxLength={LIMITS.member}
                          onChange={(e) => set(list.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)), true)} />
                        <button type="button" className={`${small} text-[#ffd0da] sm:order-last`} onClick={() => set(list.filter((_, j) => j !== i))} aria-label={`Remove ${m.name || `person ${i + 1}`}`}>✕</button>
                        <input aria-label={`${label} person ${i + 1} relation`} className={`${box} col-span-2 min-h-11 sm:col-span-1`} placeholder="Relation, e.g. Parents" value={m.relation} maxLength={LIMITS.relation}
                          onChange={(e) => set(list.map((y, j) => (j === i ? { ...y, relation: e.target.value } : y)), true)} />
                      </li>
                    ))}
                  </ul>
                  {list.length < MAX_FAMILY && (
                    <button type="button" className={`${small} mt-2`} onClick={() => set([...list, { id: newId("fm"), name: "", relation: "" }])} data-testid={`builder-${k}-add`}>+ Add a person</button>
                  )}
                </div>
              );
            })}
          </Card>

          <Card n={9} title="Wish Box · इच्छा-पेटी">
            <p className="-mt-2 mb-4 text-tiny text-white/65">Gift ideas: things or experiences. Guests can say &ldquo;I&apos;ll bring this&rdquo; so gifts don&apos;t repeat, then mark &ldquo;I gave · मैंने दिया&rdquo;. Record only: <b>no money, cash or UPI</b>. DILO never handles money.</p>
            <Field label="A short note on top"><textarea rows={2} className={`${box} py-3`} {...text("wishNote", LIMITS.wishNote)} /></Field>
            <ul className="mt-3 space-y-2" data-testid="builder-wishes">
              {(cur.wishes ?? []).map((w, i) => {
                const list: Wish[] = cur.wishes ?? [];
                const bad = mentionsMoney(`${w.title} ${w.note}`);
                return (
                  <li key={w.id} className={`space-y-2 rounded-2xl border p-2 ${bad ? "border-[#ff8fa3]" : "border-white/10"} bg-white/[0.03]`} data-testid="builder-wish">
                    <div className="flex gap-2">
                      <input aria-label={`Wish ${i + 1}`} className={`${box} min-h-11 flex-1`} placeholder="e.g. 🌿 Indoor plants" value={w.title} maxLength={LIMITS.wish}
                        onChange={(e) => change({ wishes: list.map((y, j) => (j === i ? { ...y, title: e.target.value } : y)) }, true)} />
                      <button type="button" className={`${small} text-[#ffd0da]`} onClick={() => change({ wishes: list.filter((_, j) => j !== i) })} aria-label={`Remove wish ${i + 1}`}>✕</button>
                    </div>
                    <input aria-label={`Wish ${i + 1} note`} className={`${box} min-h-11`} placeholder="A little note (optional)" value={w.note} maxLength={LIMITS.wishText}
                      onChange={(e) => change({ wishes: list.map((y, j) => (j === i ? { ...y, note: e.target.value } : y)) }, true)} />
                    {bad && <p role="alert" className="text-small text-[#ffd0da]" data-testid="builder-wish-money">Wishes can&apos;t ask for money, cash or UPI. This one won&apos;t be shown to guests.</p>}
                  </li>
                );
              })}
            </ul>
            {(cur.wishes ?? []).length < MAX_WISHES && (
              <button type="button" className={`${small} mt-2`} onClick={() => change({ wishes: [...(cur.wishes ?? []), { id: newId("ws"), title: "", note: "" }] })} data-testid="builder-wish-add">+ Add a wish</button>
            )}
          </Card>

          <div className="rounded-3xl border border-dashed border-white/20 p-4 text-small text-white/70">
            🔗 Publishing a link to share comes with real accounts.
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
