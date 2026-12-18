"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ImagePick } from "@/components/app/ImagePick";
import { DreamShell } from "@/components/dreamlive/DreamShell";
import { DREAM_PHOTO } from "@/lib/image";
import { blankDream, deletePhoto, newId, putPhoto, readDreams, useDreams, usePhoto } from "@/lib/dreamlive/store";
import { CATEGORIES, LIMITS, suggestAffirmation, type Dream, type DreamStep } from "@/lib/dreamlive/types";

// Dream Studio: create or edit one dream. Only the category and the title are required; everything else is
// optional and can be changed later. "/dreamlive/edit/" = new dream, "?id=…" = edit.

const box = "mt-1 w-full rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none";
const label = "block text-small font-semibold text-white/90";
const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold";

function Steps({ title, hint, items, onChange, testid }: { title: string; hint: string; items: DreamStep[]; onChange: (s: DreamStep[]) => void; testid: string }) {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim().slice(0, LIMITS.step);
    if (!t || items.length >= LIMITS.steps) return;
    onChange([...items, { id: newId("st"), title: t, done: false }]); setText("");
  };
  return (
    <fieldset className="mt-5" data-testid={testid}>
      <legend className={label}>{title}</legend>
      <ul className="mt-2 space-y-1">
        {items.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <label className="flex min-h-11 flex-1 items-center gap-3">
              <input type="checkbox" className="h-5 w-5 accent-pink" checked={s.done} onChange={(e) => onChange(items.map((x) => (x.id === s.id ? { ...x, done: e.target.checked } : x)))} />
              <span className={s.done ? "text-white/60 line-through" : ""}>{s.title}</span>
            </label>
            <button type="button" className={pill} onClick={() => onChange(items.filter((x) => x.id !== s.id))} aria-label={`Remove ${s.title}`}>✕</button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <input className={`${box} mt-0 min-h-12 flex-1`} value={text} maxLength={LIMITS.step} placeholder={hint} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} data-testid={`${testid}-input`} />
        <button type="button" className={pill} onClick={add} disabled={items.length >= LIMITS.steps} data-testid={`${testid}-add`}>Add</button>
      </div>
    </fieldset>
  );
}

function PhotoField({ title, hint, value, onPick, onRemove, testid }: { title: string; hint: string; value: string; onPick: (url: string) => void; onRemove: () => void; testid: string }) {
  const url = usePhoto(value);
  return (
    <div className="mt-5">
      <p className={label}>{title} <span className="font-normal text-white/60">{hint}</span></p>
      <div className="mt-2 flex items-center gap-3">
        <div className="grid h-28 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/20 bg-white/[0.05]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={url} alt="" className="h-full w-full object-cover" data-testid={`${testid}-preview`} /> : <span aria-hidden className="text-2xl">📷</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <ImagePick label={title} onPick={onPick} testId={testid} size={DREAM_PHOTO} className={`${pill} bg-white text-navy`}>{value ? "Change photo" : "Add photo · फ़ोटो"}</ImagePick>
          {value && <button type="button" className={pill} onClick={onRemove} data-testid={`${testid}-remove`}>Remove</button>}
        </div>
      </div>
    </div>
  );
}

export default function DreamEditor() {
  const router = useRouter();
  const { save, error } = useDreams();
  const [d, setD] = useState<Dream | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [missing, setMissing] = useState(false);
  const [err, setErr] = useState("");
  /** Photos replaced or removed while editing; deleted from the phone only after Save. */
  const [drop, setDrop] = useState<string[]>([]);
  /** Photos added while editing; deleted again if the user cancels. (Leaving by the back link keeps them: small, known leak.) */
  const [added, setAdded] = useState<string[]>([]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) { setD(blankDream()); return; }
    const found = readDreams().find((x) => x.id === id);
    if (found) { setD(found); setIsNew(false); } else setMissing(true);
  }, []);

  const zones = useMemo(() => {
    try { return (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? []; } catch { return []; }
  }, []);

  if (missing) {
    return <DreamShell back={{ href: "/dreamlive/", label: "← My dreams" }}><p className="rounded-2xl border border-white/15 p-6 text-center" data-testid="dl-missing">This dream isn&apos;t on this phone. <a href="/dreamlive/" className="underline">Back to my dreams</a></p></DreamShell>;
  }
  if (!d) return <DreamShell><p aria-busy="true" className="text-white/70">One moment…</p></DreamShell>;

  const set = (p: Partial<Dream>) => { setD({ ...d, ...p }); setErr(""); };
  const pick = (field: "photo" | "personalPhoto") => async (url: string) => {
    try {
      const key = await putPhoto(url);
      setAdded((x) => [...x, key]);
      if (d[field]) setDrop((x) => [...x, d[field]]);
      setD((cur) => (cur ? { ...cur, [field]: key } : cur));
    } catch { setErr("This phone couldn't keep the photo. Free some space and try again."); }
  };
  const unpick = (field: "photo" | "personalPhoto") => () => { setDrop((x) => [...x, d[field]]); set({ [field]: "" }); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.title.trim()) { setErr("Please give your dream a name."); return; }
    if (d.category === "custom" && !d.customCategory.trim()) { setErr("Please name your own category."); return; }
    if (!save({ ...d, title: d.title.trim(), customCategory: d.customCategory.trim() })) return;
    await Promise.all(drop.map(deletePhoto));
    router.push("/dreamlive/");
  };

  return (
    <DreamShell back={{ href: "/dreamlive/", label: "← My dreams" }}>
      <h1 className="font-display text-title font-extrabold">{isNew ? "A new dream · नया सपना" : "Edit dream · सपना बदलें"}</h1>
      <p className="mt-1 text-small text-white/75">Only the type and the name are needed. You can change anything later.</p>

      <form onSubmit={(e) => void submit(e)} className="mt-6" noValidate data-testid="dl-form">
        <fieldset>
          <legend className={label}>1 · What kind of dream? · कैसा सपना?</legend>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Dream type">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={d.category === c.id} onClick={() => set({ category: c.id })} data-testid={`dl-cat-${c.id}`}
                className={`min-h-12 rounded-2xl border px-3 py-2 text-left text-small ${d.category === c.id ? "border-gold bg-gold/15 font-bold" : "border-white/15"}`}>
                <span aria-hidden>{c.icon}</span> {c.en}<span className="block text-tiny text-white/65" lang="hi">{c.hi}</span>
              </button>
            ))}
          </div>
          {d.category === "custom" && (
            <label className={`${label} mt-3`}>Your own category · अपनी category
              <input className={box} value={d.customCategory} maxLength={LIMITS.custom} placeholder="e.g. Learn music" onChange={(e) => set({ customCategory: e.target.value })} data-testid="dl-custom" />
            </label>
          )}
        </fieldset>

        <fieldset className="mt-8">
          <legend className={label}>2 · Your dream · आपका सपना</legend>
          <label className={`${label} mt-2`}>Name of the dream <span className="text-gold">*</span>
            <input className={box} value={d.title} maxLength={LIMITS.title} placeholder="e.g. My dream villa in Kasauli" onChange={(e) => set({ title: e.target.value })} required aria-required data-testid="dl-title-input" />
          </label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={label}>Target date <span className="font-normal text-white/60">(optional)</span>
              <input type="date" className={`${box} min-h-12`} value={d.targetDate} onChange={(e) => set({ targetDate: e.target.value })} data-testid="dl-date" />
            </label>
            <label className={label}>Time <span className="font-normal text-white/60">(optional)</span>
              <input type="time" className={`${box} min-h-12`} value={d.targetTime} onChange={(e) => set({ targetTime: e.target.value })} data-testid="dl-time" />
            </label>
          </div>
          {zones.length > 0 && (
            <label className={`${label} mt-4`}>Time zone for the countdown
              <select className={`${box} min-h-12`} value={d.timezone} onChange={(e) => set({ timezone: e.target.value })} data-testid="dl-zone">
                {(zones.includes(d.timezone) ? zones : [d.timezone, ...zones]).map((z) => <option key={z} value={z} className="text-navy">{z}</option>)}
              </select>
            </label>
          )}
          <label className={`${label} mt-4`}>Affirmation · अपने शब्द <span className="font-normal text-white/60">(optional)</span>
            <textarea className={box} rows={2} value={d.affirmation} maxLength={LIMITS.affirmation} placeholder="e.g. I am working every day toward a beautiful home for my family." onChange={(e) => set({ affirmation: e.target.value })} data-testid="dl-affirmation" />
          </label>
          {!d.affirmation && <button type="button" className={`${pill} mt-2`} onClick={() => set({ affirmation: suggestAffirmation(d.title) })} data-testid="dl-suggest">✨ Suggest one</button>}
        </fieldset>

        <fieldset className="mt-8">
          <legend className={label}>3 · Photo · तस्वीर</legend>
          <PhotoField title="Dream photo" hint="(your own photo, a screenshot or a camera picture)" value={d.photo} onPick={(u) => void pick("photo")(u)} onRemove={unpick("photo")} testid="dl-photo-input" />
          <PhotoField title="Your photo" hint="(optional, for later wallpapers)" value={d.personalPhoto} onPick={(u) => void pick("personalPhoto")(u)} onRemove={unpick("personalPhoto")} testid="dl-me-input" />
          <p className="mt-3 text-tiny text-white/60">Photos are made smaller (under 400 KB) on this phone; location and camera details are removed. They are not uploaded.</p>
        </fieldset>

        <details className="mt-8 rounded-3xl border border-white/10 p-4" open={!isNew} data-testid="dl-more">
          <summary className="min-h-11 cursor-pointer font-display font-bold">More details · और जानकारी <span className="font-normal text-white/60">(optional)</span></summary>
          <label className={`${label} mt-3`}>Why does this dream matter to you?
            <textarea className={box} rows={3} value={d.why} maxLength={LIMITS.why} onChange={(e) => set({ why: e.target.value })} data-testid="dl-why" />
          </label>
          <label className={`${label} mt-4`}>Estimated cost (₹) <span className="font-normal text-white/60">— private, never shown on your wallpaper</span>
            <input className={`${box} min-h-12`} inputMode="numeric" value={d.amount} maxLength={LIMITS.amount} placeholder="e.g. 20000000" onChange={(e) => set({ amount: e.target.value.replace(/\D/g, "") })} data-testid="dl-amount" />
          </label>
          <label className={`${label} mt-4`}>Progress: {d.progress}%
            <input type="range" min={0} max={100} step={5} className="mt-2 h-11 w-full accent-pink" value={d.progress} onChange={(e) => set({ progress: Number(e.target.value) })} data-testid="dl-progress-input" />
          </label>
          <Steps title="Milestones · पड़ाव" hint="e.g. Save the first ₹5 lakh" items={d.milestones} onChange={(milestones) => set({ milestones })} testid="dl-milestones" />
          <Steps title="Action steps · अगले कदम" hint="e.g. Visit 3 locations" items={d.actions} onChange={(actions) => set({ actions })} testid="dl-actions" />
          <label className="mt-5 flex min-h-11 items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-pink" checked={d.onWallpaper} onChange={(e) => set({ onWallpaper: e.target.checked })} data-testid="dl-onwall" />
            <span className="text-small">Use this dream for my wallpapers <span className="text-white/60">(wallpapers come in the next update)</span></span>
          </label>
        </details>

        {(err || error) && <p role="alert" className="mt-5 rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]" data-testid="dl-error">{err || error}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="submit" className="inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-pink to-orange px-6 font-display font-bold text-white" data-testid="dl-save">Save dream · सहेजें</button>
          <button type="button" className={pill} onClick={() => void Promise.all(added.map(deletePhoto)).then(() => router.push("/dreamlive/"))} data-testid="dl-cancel">Cancel</button>
        </div>
      </form>
    </DreamShell>
  );
}
