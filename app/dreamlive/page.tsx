"use client";

import Link from "next/link";
import { useState } from "react";
import { BackupPanel } from "@/components/dreamlive/BackupPanel";
import { DreamPhoto, DreamShell } from "@/components/dreamlive/DreamShell";
import { useDreams } from "@/lib/dreamlive/store";
import { buildPack, packDreams } from "@/lib/dreamlive/pack";
import { phoneSize } from "@/lib/dreamlive/render";
import { categoryLabel, countdown, fmtDreamDate, fmtDreamTime, todayIn, type Dream } from "@/lib/dreamlive/types";

// DreamLive dashboard: every dream with its photo, date, days left, progress and next step.
// Private: saved only on this phone (T23). No guilt for a missed date — just an offer to pick a new one.

const pill = "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-small font-semibold disabled:opacity-40";

function Left({ d }: { d: Dream }) {
  const c = countdown(d);
  if (c.state === "none") return <span className="text-white/70">No date yet</span>;
  if (c.state === "today") return <span className="font-bold text-gold">Today is the day ✨ · आज का दिन</span>;
  if (c.state === "passed") return <Link href={`/dreamlive/edit/?id=${d.id}`} className="font-semibold text-gold underline underline-offset-4">The date has passed — set a new one? · नई तारीख चुनें</Link>;
  return <span className="font-bold text-white">{c.days.toLocaleString("en-IN")} {c.days === 1 ? "day" : "days"} to go <span className="font-normal text-white/70">· {c.days} दिन बाकी</span></span>;
}

function Card({ d, first, last, ops }: { d: Dream; first: boolean; last: boolean; ops: ReturnType<typeof useDreams> }) {
  const [ask, setAsk] = useState(false);
  const c = categoryLabel(d);
  const next = d.actions.find((a) => !a.done);
  const paused = d.status === "paused";
  return (
    <li className={`overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] ${paused ? "opacity-75" : ""}`} data-testid="dl-card" data-status={d.status}>
      <div className="flex gap-4 p-4">
        <DreamPhoto dream={d} className="h-28 w-20 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="text-tiny font-semibold uppercase tracking-[0.15em] text-white/70">{c.icon} {c.en}{paused && " · Paused"}</p>
          <h3 className="mt-1 break-words font-display text-heading font-bold" data-testid="dl-title">{d.title}</h3>
          {d.targetDate && <p className="mt-1 text-small text-white/80">{fmtDreamDate(d.targetDate)}{d.targetTime && ` · ${fmtDreamTime(d.targetTime)}`}</p>}
          <p className="mt-1 text-small" data-testid="dl-left">{d.status === "achieved" ? <span className="font-bold text-gold">Achieved {d.achievedOn && fmtDreamDate(d.achievedOn)} 🎉</span> : <Left d={d} />}</p>
          {d.progress > 0 && d.status !== "achieved" && (
            <div className="mt-2" data-testid="dl-progress">
              <div className="h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={d.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
                <div className="h-full rounded-full bg-gradient-to-r from-pink to-orange" style={{ width: `${d.progress}%` }} />
              </div>
              <p className="mt-1 text-tiny text-white/70">{d.progress}% done</p>
            </div>
          )}
          {next && d.status !== "achieved" && <p className="mt-2 text-small text-white/85" data-testid="dl-next">Next step: {next.title}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-white/10 p-3">
        <Link href={`/dreamlive/edit/?id=${d.id}`} className={`${pill} bg-white text-navy`} data-testid="dl-edit">Edit</Link>
        {d.status === "active" && d.targetDate && <Link href={`/dreamlive/live/?id=${d.id}`} className={pill} data-testid="dl-live-link">⏳ Live countdown</Link>}
        {d.status !== "archived" && <Link href={`/dreamlive/wallpaper/?id=${d.id}`} className={`${pill} bg-gradient-to-r from-pink to-orange border-transparent text-white`} data-testid="dl-wallpaper">🖼 Wallpaper</Link>}
        {(d.status === "active" || paused) && <>
          <button type="button" className={pill} onClick={() => ops.move(d.id, -1)} disabled={first} aria-label={`Move ${d.title} up`} data-testid="dl-up">↑</button>
          <button type="button" className={pill} onClick={() => ops.move(d.id, 1)} disabled={last} aria-label={`Move ${d.title} down`} data-testid="dl-down">↓</button>
          <button type="button" className={pill} onClick={() => ops.update(d.id, { status: paused ? "active" : "paused" })} data-testid="dl-pause">{paused ? "Resume" : "Pause"}</button>
          <button type="button" className={pill} onClick={() => ops.update(d.id, { status: "achieved", achievedOn: todayIn(d.timezone), progress: 100 })} data-testid="dl-achieve">Achieved 🎉</button>
          <button type="button" className={pill} onClick={() => ops.update(d.id, { status: "archived" })} data-testid="dl-archive">Archive</button>
        </>}
        {d.status === "achieved" && <Link href={`/dreamlive/achieved/?id=${d.id}`} className={`${pill} border-gold/60 text-gold`} data-testid="dl-celebrate-link">🏆 Real photo & card</Link>}
        {(d.status === "achieved" || d.status === "archived") && (
          <button type="button" className={pill} onClick={() => ops.update(d.id, { status: "active", achievedOn: "" })} data-testid="dl-restore">Back to my dreams</button>
        )}
        {!ask
          ? <button type="button" className={pill} onClick={() => setAsk(true)} data-testid="dl-delete">Delete</button>
          : <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm delete">
              <span className="text-small">Delete forever?</span>
              <button type="button" className={`${pill} border-transparent bg-pink-deep`} onClick={() => void ops.remove(d.id)} data-testid="dl-delete-yes">Yes, delete</button>
              <button type="button" className={pill} onClick={() => setAsk(false)}>No</button>
            </span>}
      </div>
    </li>
  );
}

/** Android test app: a wallpaper pack (.zip) the app imports. Made on this phone; nothing is uploaded. */
function AndroidPack({ dreams }: { dreams: Dream[] }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const n = packDreams(dreams).length;
  const make = async () => {
    setBusy(true); setNote("");
    try {
      const { bytes, manifest } = await buildPack(dreams, phoneSize());
      const file = new File([bytes as BlobPart], "dreamlive-pack.zip", { type: "application/zip" });
      let shared = false;
      try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: "DreamLive pack" }); shared = true; } } catch { /* fall back to download */ }
      if (!shared) {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a"); a.href = url; a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
      setNote(`Pack ready: ${manifest.dreams.length} ${manifest.dreams.length === 1 ? "dream" : "dreams"} (${Math.round(bytes.length / 1024).toLocaleString("en-IN")} KB). Open it with the DreamLive app.`);
    } catch {
      setNote("Sorry, the pack couldn't be made on this browser.");
    } finally { setBusy(false); }
  };
  return (
    <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.04] p-5" aria-labelledby="dl-android" data-testid="dl-android">
      <h2 id="dl-android" className="font-display text-heading font-bold">📱 Android app (test) · ऐप</h2>
      <p className="mt-1 text-small text-white/80">The DreamLive Android app changes your wallpaper to a new dream each time you turn the screen on, and keeps “days to go” right every day. It is in testing.</p>
      <p className="mt-2 text-small text-white/70">1. Make the pack below. 2. Open it with the app (Import pack). Your {n} active {n === 1 ? "dream" : "dreams"} with “use for wallpapers” on go in. The amount, your “why” and personal photos never do.</p>
      <p className="mt-2 text-small text-white/70">Signed in on dilowish.com? Turn on ☁️ Backup & sync and tap “📱 Connect the app”: the app then gets new pictures by itself, with no pack.</p>
      <button type="button" className={`${pill} mt-3 bg-white text-navy`} onClick={() => void make()} disabled={busy || n === 0} data-testid="dl-pack">{busy ? "Making…" : "⬇ Make wallpaper pack"}</button>
      {note && <p role="status" className="mt-3 text-small" data-testid="dl-pack-note">{note}</p>}
    </section>
  );
}

export default function DreamLiveHome() {
  const ops = useDreams();
  const { dreams, ready, error } = ops;
  const active = dreams.filter((d) => d.status === "active" || d.status === "paused");
  const achieved = dreams.filter((d) => d.status === "achieved");
  const archived = dreams.filter((d) => d.status === "archived");
  const list = (items: Dream[]) => (
    <ul className="mt-3 space-y-4">{items.map((d, i) => <Card key={d.id} d={d} first={i === 0} last={i === items.length - 1} ops={ops} />)}</ul>
  );

  return (
    <DreamShell>
      <section className="rounded-3xl bg-gradient-to-br from-violet/40 via-navy to-pink/30 p-6" data-testid="dl-hero">
        <p className="text-tiny font-semibold uppercase tracking-[0.25em] text-gold">DILO DreamLive</p>
        <h1 className="mt-2 font-display text-title font-extrabold">See your dreams. Live your dreams.</h1>
        <p className="mt-1 text-white/85" lang="hi">सपने देखिए, सपने जिइए।</p>
        <p className="mt-3 text-small text-white/75">Private: your dreams are saved on this phone (and in your account only if you turn on backup). Nobody else sees them.</p>
        <Link href="/dreamlive/edit/" className="mt-5 inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-pink to-orange px-6 font-display font-bold text-white" data-testid="dl-new">＋ New dream · नया सपना</Link>
      </section>

      {error && <p role="alert" className="mt-4 rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{error}</p>}

      {ready && dreams.length === 0 && (
        <div className="mt-6 rounded-3xl border border-dashed border-white/20 p-6 text-center" data-testid="dl-empty">
          <p className="text-3xl" aria-hidden>🌠</p>
          <h2 className="mt-2 font-display text-heading font-bold">Your dream board is empty</h2>
          <p className="mt-1 text-small text-white/75">Pick a dream — a home, a trip, a business — add a date and a photo. It takes about a minute.</p>
        </div>
      )}

      {active.length > 0 && (
        <section className="mt-8" aria-labelledby="dl-active">
          <h2 id="dl-active" className="font-display text-heading font-bold">My dreams · मेरे सपने <span className="text-white/60">({active.length})</span></h2>
          {list(active)}
        </section>
      )}
      {achieved.length > 0 && (
        <section className="mt-8" aria-labelledby="dl-done">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="dl-done" className="font-display text-heading font-bold">Achieved · पूरे हुए</h2>
            <Link href="/dreamlive/achieved/" className={pill} data-testid="dl-gallery-link">🏆 Gallery</Link>
          </div>
          {list(achieved)}
        </section>
      )}
      {archived.length > 0 && (
        <details className="mt-8" data-testid="dl-archived">
          <summary className="min-h-11 cursor-pointer font-display text-heading font-bold">Archived ({archived.length})</summary>
          {list(archived)}
        </details>
      )}
      {ready && <BackupPanel onChange={ops.reload} />}
      {ready && dreams.length > 0 && <AndroidPack dreams={dreams} />}
      <p className="mt-10 text-tiny text-white/60">DreamLive helps you picture your goals and plan small steps. It is not a promise that a dream will come true.</p>
    </DreamShell>
  );
}
