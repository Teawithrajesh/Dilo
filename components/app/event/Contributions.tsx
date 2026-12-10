"use client";

import { useRef, useState } from "react";
import type { Celebration } from "@/lib/celebrations";
import { useDemo } from "@/lib/demo/store";
import { Panel } from "@/components/celebrate/Theme";
import { ReportButton } from "@/components/app/ReportButton";
import { ImagePick } from "@/components/app/ImagePick";
import { PAYMENT_BLOCKED, findPaymentDetails } from "@/lib/paymentGuard";

const chip = "inline-flex min-h-11 items-center justify-center rounded-full px-4 text-small font-semibold transition active:scale-[0.98]";
const box = "w-full rounded-2xl border border-white/15 bg-black/20 px-4 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";

/** Honest labels: every record is self-reported until the organiser confirms it. */
function TrustLabel({ status }: { status: "self_reported" | "confirmed" }) {
  return status === "confirmed" ? (
    <span className="rounded-full bg-[#7fe0b5]/15 px-2 py-0.5 text-tiny font-semibold text-[#9ff0c9]" data-testid="trust-label">Confirmed by organiser</span>
  ) : (
    <span className="rounded-full bg-[#f6c26b]/15 px-2 py-0.5 text-tiny font-semibold text-[#f8d58f]" data-testid="trust-label">Self-reported</span>
  );
}

/**
 * "I gave · मैंने दिया" (decisions of 5 Dec 2026): people give directly, the way they always do, and tap here
 * so they are on the thank-you card when the wish comes true. No amount is asked or shown.
 */
export function Contributions({ eventId, c }: { eventId: string; c: Celebration }) {
  const d = useDemo();
  const list = d.contributionsFor(eventId);
  const org = d.isOrganiser(eventId);
  const all = d.wishesFor(eventId);
  const open_ = all.filter((w) => !w.fulfilled);
  const wishTitle = (id?: string) => all.find((w) => w.id === id)?.title;
  const [open, setOpen] = useState(false);
  const [wishId, setWishId] = useState("");
  const [message, setMessage] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [showPhoto, setShowPhoto] = useState(false);
  const [anonymous, setAnonymous] = useState(d.anonymousByDefault);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const myPhoto = d.me?.photo;
  /** The giver said "don't show my photo": a photo that finishes processing later must not tick it again. */
  const saidNo = useRef(false);

  function reset() { saidNo.current = false; setWishId(""); setMessage(""); setPhoto(undefined); setShowPhoto(false); setAnonymous(d.anonymousByDefault); }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await d.recordContribution(eventId, { wishId: wishId || undefined, message, anonymous, photo, showPhoto });
    if (!r.ok) return setMsg({ kind: "error", text: r.error });
    setMsg({ kind: "ok", text: "धन्यवाद! 💛 Saved. You'll be on the thank-you card when the wish comes true. It shows as Self-reported until the organiser confirms it." });
    reset(); setOpen(false);
  }

  return (
    <Panel gold={c.gold}>
      <h2 className="text-tiny font-semibold uppercase tracking-[0.3em]" style={{ color: c.gold }}>Who gave · किसने दिया</h2>
      <p className="mt-1 text-small text-white/70">
        Give directly, the way you always do. Then tap <b className="text-white">I gave</b>, so you&apos;re on the family&apos;s thank-you card when the wish comes true. DILO never handles money and never asks how much.
      </p>

      {msg && (
        <p role={msg.kind === "error" ? "alert" : "status"} className={`mt-4 rounded-2xl px-4 py-3 text-small ${msg.kind === "error" ? "bg-[#ffb4c4]/15 text-[#ffd0da]" : "bg-white/[0.08]"}`}>
          {msg.text}
        </p>
      )}

      {open ? (
        <form onSubmit={submit} noValidate className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4" data-testid="contribution-form">
          {open_.length > 0 && (
            <label className="block text-small font-semibold">
              For which wish? <span className="font-normal text-white/60">(optional)</span>
              <select value={wishId} onChange={(e) => setWishId(e.target.value)} className={`${box} mt-1 min-h-12 [color-scheme:dark]`}>
                <option value="">The celebration in general</option>
                {open_.map((w) => <option key={w.id} value={w.id}>{w.title}</option>)}
              </select>
            </label>
          )}
          <label className="block text-small font-semibold">
            A short message <span className="font-normal text-white/60">(optional)</span>
            <input value={message} maxLength={120} onChange={(e) => setMessage(e.target.value)} placeholder="Blessings! · ढेर सारा प्यार" className={`${box} mt-1 min-h-12`} />
          </label>
          {findPaymentDetails(message) && <p role="alert" data-testid="payment-warning" className="rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{PAYMENT_BLOCKED}</p>}

          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small">
            <input type="checkbox" checked={anonymous} onChange={(e) => { setAnonymous(e.target.checked); if (e.target.checked) setShowPhoto(false); }} className="h-5 w-5 accent-[#fe8f02]" />
            <span>
              Show as <b>Anonymous</b> to others
              <span className="block text-tiny text-white/60">Only the organiser will see your name. On the card you&apos;ll be &ldquo;A well-wisher&rdquo;.</span>
            </span>
          </label>

          {!anonymous && (
            <div className="rounded-2xl border border-white/10 p-3" data-testid="card-photo">
              <p className="text-small font-semibold">Your photo on the thank-you card <span className="font-normal text-white/60">(optional)</span></p>
              <div className="mt-2 flex items-center gap-3">
                <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-white/10 font-display text-heading font-bold">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photo || myPhoto ? <img src={photo ?? myPhoto} alt="" className="h-full w-full object-cover" /> : (d.me?.short[0] ?? "?")}
                </span>
                <ImagePick label="Add a selfie or photo for the card" onPick={(u) => { setPhoto(u); if (!saidNo.current && !anonymous) setShowPhoto(true); }} testId="giver-photo" className={`${chip} border border-white/20`}>
                  📷 {photo ? "Change photo" : myPhoto ? "Use another photo" : "Add a selfie"}
                </ImagePick>
              </div>
              <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-small">
                <input type="checkbox" checked={showPhoto} onChange={(e) => { saidNo.current = !e.target.checked; setShowPhoto(e.target.checked); }} disabled={!photo && !myPhoto} className="h-5 w-5 accent-[#fe8f02]" data-testid="photo-consent" />
                <span>
                  Yes, show my photo on the thank-you card
                  <span className="block text-tiny text-white/60">{photo || myPhoto ? "Without this tick, the card shows your initial." : "No photo? The card shows your initial."}</span>
                </span>
              </label>
            </div>
          )}

          <div className="flex gap-2">
            <button type="submit" className={`${chip} flex-1 bg-white font-bold text-navy`}>Save · सहेजें</button>
            <button type="button" onClick={() => { setOpen(false); reset(); }} className={`${chip} border border-white/20`}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => { setOpen(true); setMsg(null); setAnonymous(d.anonymousByDefault); }} className={`${chip} mt-4 w-full bg-white font-bold text-navy`}>
          💛 I gave · मैंने दिया
        </button>
      )}

      <ul className="mt-5 divide-y divide-white/10">
        {list.map((x) => (
          <li key={x.id} className="py-4" data-testid="contribution">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold" data-testid="contributor">
                  {x.shownName}
                  {x.anonymous && x.shownName !== "Anonymous" && <span className="text-tiny font-normal text-white/60"> (anonymous to others)</span>}
                  {x.isMine && <span className="text-tiny font-normal text-white/60"> · you</span>}
                </p>
                <p className="mt-0.5 text-tiny text-white/60">gave 💛{wishTitle(x.wishId) ? ` · for ${wishTitle(x.wishId)}` : ""} · {x.when}</p>
                {x.message && <p className="mt-1 font-serif text-[1.1rem] italic text-white/85">&ldquo;{x.message}&rdquo;</p>}
              </div>
              <div className="shrink-0 text-right">
                <TrustLabel status={x.status} />
              </div>
            </div>
            {(org && x.status === "self_reported") || (x.isMine && x.status === "self_reported") ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {org && x.status === "self_reported" && (
                  <button type="button" onClick={async () => { const r = await d.confirmContribution(x.id); if (!r.ok) setMsg({ kind: "error", text: r.error }); }} className={`${chip} border border-[#7fe0b5]/50 text-[#9ff0c9]`}>
                    Confirm
                  </button>
                )}
                {x.isMine && x.status === "self_reported" && (
                  <button type="button" onClick={async () => { const r = await d.removeContribution(x.id); if (!r.ok) setMsg({ kind: "error", text: r.error }); }} className={`${chip} border border-white/20 text-white/80`}>
                    Remove my record
                  </button>
                )}
              </div>
            ) : null}
            {!x.isMine && (
              <ReportButton communityId={d.event(eventId)!.communityId} target={{ type: "contribution", contributionId: x.id }} summary={`An "I gave" record by ${x.shownName} on ${d.event(eventId)!.title}`} label="Report" className="-ml-3" />
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
