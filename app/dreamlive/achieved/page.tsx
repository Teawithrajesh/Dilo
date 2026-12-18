"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ImagePick } from "@/components/app/ImagePick";
import { DreamPhoto, DreamShell } from "@/components/dreamlive/DreamShell";
import { savePicture } from "@/components/invite/book/book";
import { DREAM_PHOTO } from "@/lib/image";
import { CARD, drawAchievementCard } from "@/lib/dreamlive/card";
import { deletePhoto, getPhoto, putPhoto, readDreams, useDreams, usePhoto } from "@/lib/dreamlive/store";
import { daysBetween, fmtDreamDate, LIMITS, todayIn, type Achievement, type Dream } from "@/lib/dreamlive/types";

// Achievement gallery (plan step 4). "/dreamlive/achieved/" = every dream that came true;
// "?id=…" = one achievement: date, real-life photo, story, and a "Dream vs Real" card to save or share.
// Private: saved only on this phone; the card is shared only when the user taps Share. Story on the card is opt-in.

const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold disabled:opacity-40";
const box = "mt-1 w-full rounded-2xl border border-white/15 bg-white/[0.06] px-4 py-3 text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none";
const blank: Achievement = { story: "", photo: "", shareStory: false };
const loadImg = (src: string) => new Promise<HTMLImageElement | null>((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

function Gallery({ dreams }: { dreams: Dream[] }) {
  const done = dreams.filter((d) => d.status === "achieved");
  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-gold/30 via-navy to-pink/30 p-6" data-testid="dl-gallery-hero">
        <p className="text-tiny font-semibold uppercase tracking-[0.25em] text-gold">Achievement gallery</p>
        <h1 className="mt-2 font-display text-title font-extrabold">Dreams that came true 🏆</h1>
        <p className="mt-1 text-white/85" lang="hi">जो सपने पूरे हुए।</p>
      </section>
      {done.length === 0
        ? <div className="mt-6 rounded-3xl border border-dashed border-white/20 p-6 text-center" data-testid="dl-gallery-empty">
            <p className="text-3xl" aria-hidden>🌱</p>
            <h2 className="mt-2 font-display text-heading font-bold">Nothing here yet</h2>
            <p className="mt-1 text-small text-white/75">When a dream comes true, tap “Achieved 🎉” on it. It will shine here.</p>
            <Link href="/dreamlive/" className={`${pill} mt-4 bg-white text-navy`}>Back to my dreams</Link>
          </div>
        : <ul className="mt-6 grid grid-cols-2 gap-3" data-testid="dl-gallery">
            {done.map((d) => <GalleryItem key={d.id} d={d} />)}
          </ul>}
    </>
  );
}

function GalleryItem({ d }: { d: Dream }) {
  const real = usePhoto(d.achievement?.photo ?? "");
  return (
    <li className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05]" data-testid="dl-gallery-item">
      <Link href={`/dreamlive/achieved/?id=${d.id}`} className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {real ? <img src={real} alt="" className="aspect-[4/5] w-full object-cover" /> : <DreamPhoto dream={d} className="aspect-[4/5] w-full" />}
        <div className="p-3">
          <p className="break-words font-display font-bold">{d.title}</p>
          <p className="mt-1 text-tiny text-white/75">{d.achievedOn ? `Achieved ${fmtDreamDate(d.achievedOn)}` : "Achieved"}{real ? "" : " · add a real photo"}</p>
        </div>
      </Link>
    </li>
  );
}

function One({ dream }: { dream: Dream }) {
  const { update, error } = useDreams();
  const [d, setD] = useState(dream);
  const [a, setA] = useState<Achievement>({ ...blank, ...dream.achievement });
  const [on, setOn] = useState(dream.achievedOn || todayIn(dream.timezone));
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [imgs, setImgs] = useState<{ dream: HTMLImageElement | null; real: HTMLImageElement | null; logo: HTMLImageElement | null }>({ dream: null, real: null, logo: null });
  const [ready, setReady] = useState(false);
  /** Photos added on this visit and not saved yet; removed again if the user leaves with Cancel. */
  const added = useRef<string[]>([]);
  const view = useRef<HTMLCanvasElement>(null);
  const real = usePhoto(a.photo);
  const today = todayIn(d.timezone);
  const preview: Dream = { ...d, achievedOn: on, achievement: a };

  useEffect(() => {
    void Promise.all([getPhoto(d.photo).then((u) => loadImg(u ?? "")), loadImg("/brand/dilo-logo.png"),
      Promise.all(["900 40px 'Playfair Display'", "800 40px 'Plus Jakarta Sans Variable'", "italic 500 40px 'Cormorant Garamond'"].map((f) => document.fonts.load(f).catch(() => [])))])
      .then(([dreamImg, logo]) => { setImgs((s) => ({ ...s, dream: dreamImg, logo })); setReady(true); });
  }, [d.photo]);
  useEffect(() => { void loadImg(real ?? "").then((r) => setImgs((s) => ({ ...s, real: r }))); }, [real]);
  useEffect(() => {
    const x = view.current?.getContext("2d");
    if (x && ready) drawAchievementCard(x, preview, imgs.dream, imgs.real, imgs.logo);
  });

  const pick = async (url: string) => {
    try { const k = await putPhoto(url); added.current.push(k); setA((p) => ({ ...p, photo: k })); setNote(""); }
    catch { setErr("This phone is out of space for photos. Remove one and try again."); }
  };
  const save = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(on) || on > today) { setErr("Please pick a date that isn't in the future."); return; }
    const story = a.story.trim().slice(0, LIMITS.story);
    const old = d.achievement?.photo ?? "";
    const next: Achievement = { ...a, story };
    if (!update(d.id, { status: "achieved", achievedOn: on, progress: 100, achievement: next })) return;
    // The old real photo is no longer used; photos added and then replaced on this visit neither.
    for (const k of [old, ...added.current]) if (k && k !== next.photo) void deletePhoto(k);
    added.current = [];
    setD({ ...d, achievedOn: on, achievement: next }); setErr("");
    setNote("Saved · सेव हो गया 🎉");
  };
  const out = async (how: "download" | "share") => {
    const c = document.createElement("canvas");
    c.width = CARD.w; c.height = CARD.h;
    const x = c.getContext("2d");
    if (!x) { setErr("Sorry, this browser couldn't make the picture."); return; }
    drawAchievementCard(x, preview, imgs.dream, imgs.real, imgs.logo);
    const name = `dreamlive-achieved-${(d.title || "dream").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "dream"}.png`;
    const pic = savePicture(c.toDataURL("image/png"), name, d.title);
    if (how === "share") await pic.share(); else pic.download();
    setNote("Card saved. Share it only if you want to — it's yours.");
  };
  const took = on ? daysBetween(d.createdAt.slice(0, 10), on) : 0;

  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-gold/30 via-navy to-pink/30 p-6 text-center" data-testid="dl-celebrate">
        <p className="text-5xl motion-safe:animate-bounce" aria-hidden>🏆</p>
        <h1 className="mt-3 font-display text-title font-extrabold">You did it! · आपने कर दिखाया!</h1>
        <p className="mt-1 break-words text-white/90">{d.title}</p>
        {took > 0 && <p className="mt-2 text-small text-gold" data-testid="dl-took">{took.toLocaleString("en-IN")} {took === 1 ? "day" : "days"} from dream to real</p>}
      </section>
      {d.status !== "achieved" && <p className="mt-4 rounded-2xl bg-white/[0.08] px-4 py-3 text-small">This dream isn&apos;t marked achieved yet. Saving here marks it achieved. 🎉</p>}

      <section className="mt-6" aria-labelledby="dl-ach-details">
        <h2 id="dl-ach-details" className="font-display text-heading font-bold">Your achievement · आपकी उपलब्धि</h2>
        <label className="mt-4 block text-small font-semibold">Achieved on
          <input type="date" className={box} value={on} max={today} onChange={(e) => { setOn(e.target.value); setErr(""); }} data-testid="dl-ach-date" />
        </label>
        <div className="mt-5">
          <p className="text-small font-semibold">Real-life photo <span className="font-normal text-white/60">— the dream, now real</span></p>
          <div className="mt-2 flex items-center gap-3">
            <div className="grid h-28 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/20 bg-white/[0.05]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {real ? <img src={real} alt="" className="h-full w-full object-cover" data-testid="dl-ach-photo-preview" /> : <span aria-hidden className="text-2xl">📷</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              <ImagePick label="Real-life photo" onPick={(u) => void pick(u)} testId="dl-ach-photo-input" size={DREAM_PHOTO} className={`${pill} bg-white text-navy`}>{a.photo ? "Change photo" : "Add photo · फ़ोटो"}</ImagePick>
              {a.photo && <button type="button" className={pill} onClick={() => setA((p) => ({ ...p, photo: "" }))} data-testid="dl-ach-photo-remove">Remove</button>}
            </div>
          </div>
        </div>
        <label className="mt-5 block text-small font-semibold">Your story <span className="font-normal text-white/60">(optional · {a.story.length}/{LIMITS.story})</span>
          <textarea className={`${box} min-h-32`} maxLength={LIMITS.story} value={a.story} placeholder="How did it happen? Who helped? What did it feel like?" onChange={(e) => setA((p) => ({ ...p, story: e.target.value }))} data-testid="dl-ach-story" />
        </label>
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-pink" checked={a.shareStory} onChange={(e) => setA((p) => ({ ...p, shareStory: e.target.checked }))} data-testid="dl-ach-share-story" />
          <span className="text-small">Put my story on the card <span className="text-white/60">(off = the story stays private)</span></span>
        </label>
        {(err || error) && <p role="alert" className="mt-3 text-small text-[#ffd0da]" data-testid="dl-ach-error">{err || error}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={`${pill} border-transparent bg-gradient-to-r from-pink to-orange font-display text-white`} onClick={save} data-testid="dl-ach-save">Save · सेव</button>
          <Link href="/dreamlive/achieved/" className={pill} onClick={() => { for (const k of added.current) void deletePhoto(k); }} data-testid="dl-ach-back">Cancel</Link>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="dl-card-h">
        <h2 id="dl-card-h" className="font-display text-heading font-bold">Dream vs Real card</h2>
        <p className="mt-1 text-small text-white/75">Never on the card: the amount, your “why” and your personal photo.</p>
        <canvas ref={view} width={CARD.w} height={CARD.h} className="mx-auto mt-3 block h-auto w-full max-w-sm rounded-3xl" data-testid="dl-ach-card" role="img" aria-label={`Dream vs Real card for ${d.title}`} />
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className={`${pill} bg-white text-navy`} onClick={() => void out("download")} data-testid="dl-ach-download">⬇ Save card</button>
          <button type="button" className={pill} onClick={() => void out("share")} data-testid="dl-ach-share">Share · WhatsApp</button>
        </div>
      </section>
      {note && <p role="status" className="mt-5 rounded-2xl bg-white/[0.08] px-4 py-3 text-small" data-testid="dl-ach-note">{note}</p>}
    </>
  );
}

function Achieved() {
  // The id comes from the address, so moving between the gallery and one achievement (same page) updates it.
  const id = useSearchParams().get("id");
  const [dreams, setDreams] = useState<Dream[] | null>(null);
  useEffect(() => { setDreams(readDreams()); }, [id]);
  if (!dreams) return <DreamShell><p aria-busy="true" className="text-white/70">One moment…</p></DreamShell>;
  if (!id) return <DreamShell back={{ href: "/dreamlive/", label: "← My dreams" }}><Gallery dreams={dreams} /></DreamShell>;
  const d = dreams.find((x) => x.id === id);
  return (
    <DreamShell back={{ href: "/dreamlive/achieved/", label: "← Gallery" }}>
      {d ? <One key={d.id} dream={d} /> : <p className="rounded-2xl border border-white/15 p-6 text-center" data-testid="dl-missing">This dream isn&apos;t on this phone. <a href="/dreamlive/" className="underline">Back to my dreams</a></p>}
    </DreamShell>
  );
}

export default function AchievedPage() {
  return <Suspense fallback={<DreamShell><p aria-busy="true" className="text-white/70">One moment…</p></DreamShell>}><Achieved /></Suspense>;
}
