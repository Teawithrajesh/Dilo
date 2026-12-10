"use client";

import qrcode from "qrcode-generator";
import { useEffect, useMemo, useRef, useState } from "react";
import { inviteTitle } from "@/lib/invite/drafts";
import type { PackageId } from "@/lib/invite/packages";
import { GuestPasses, localPassStore, type PassStore } from "./GuestPasses";
import { publicPath, readReplies, restoreVersion, type GuestReply, type Published } from "@/lib/invite/publish";
import type { Invitation } from "@/lib/invite/types";

// After publishing: the permanent link (WhatsApp, copy, phone share, QR), published versions with restore,
// and the guests' RSVP replies (only the owner sees this panel).

const btn = "inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-white/15 px-4 text-small font-semibold";

export function SharePanel({ inv, pub, pkg, message, onClose, onRestored, cloud }: {
  inv: Invitation; pub: Published; pkg: PackageId; message: string; onClose: () => void; onRestored: (p: Published, content: Invitation) => void;
  /** Account invitation (live site): replies come from the database, restore runs there. Returns an error or "". */
  cloud?: { replies: GuestReply[]; restore: (v: number) => Promise<string>; passes: PassStore; unpublish: () => Promise<string> };
}) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [ask, setAsk] = useState<number | null>(null);
  const [restoreErr, setRestoreErr] = useState("");
  const [askDown, setAskDown] = useState(false);
  const [downBusy, setDownBusy] = useState(false);
  const [downErr, setDownErr] = useState("");
  const localStore = useMemo(() => localPassStore(pub.slug), [pub.slug]);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setUrl(`${window.location.origin}${publicPath(pub.slug)}`);
    setCanShare(typeof navigator.share === "function");
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [pub.slug, onClose]);

  const qr = useMemo(() => {
    if (!url) return "";
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }, [url]);

  const title = inviteTitle(inv);
  const text = `You're invited! ${title} 💌\n${url}`;
  const replies = cloud ? cloud.replies : readReplies(pub.slug);
  const yes = replies.filter((r) => r.answer === "yes");
  const copy = () => { navigator.clipboard?.writeText(url).then(() => setCopied(true), () => setCopied(false)); };
  const fmt = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 pt-12" role="dialog" aria-modal="true" aria-labelledby="share-h" data-testid="share-panel">
      <div className="mx-auto w-full max-w-lg rounded-3xl border border-white/15 bg-navy p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-tiny font-bold uppercase tracking-[0.18em] text-[#f3e2b3]">Your invitation link</p>
            <h2 id="share-h" className="font-display text-heading font-bold">{title}</h2>
          </div>
          <button ref={closeRef} type="button" className={btn} onClick={onClose} data-testid="share-close">✕ Close</button>
        </div>
        {message && <p className="mt-3 rounded-2xl bg-[#1f7a4d]/30 px-3 py-2 text-small" role="status" data-testid="share-msg">✓ {message}</p>}

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <p className="break-all font-mono text-small" data-testid="share-url">{url}</p>
          <p className="mt-1 text-tiny text-white/60">This link never changes. Every time you publish, it shows the newest version.</p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a className={`${btn} border-[#25d366] bg-[#25d366] font-bold text-[#08361b]`} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" data-testid="share-whatsapp">WhatsApp</a>
          <button type="button" className={btn} onClick={copy} data-testid="share-copy">{copied ? "✓ Copied" : "Copy link"}</button>
          {canShare && <button type="button" className={btn} onClick={() => navigator.share({ title, text: `You're invited! ${title} 💌`, url }).catch(() => {})}>Share…</button>}
          <a className={btn} href={publicPath(pub.slug)} target="_blank" rel="noopener" data-testid="share-open">Open link ↗</a>
        </div>

        <div className="mt-5 flex items-center gap-4">
          {qr && <div className="w-36 shrink-0 rounded-xl bg-white p-1" aria-label="QR code for the invitation link" role="img" data-testid="share-qr" dangerouslySetInnerHTML={{ __html: qr }} />}
          <div className="text-small text-white/80">
            <p className="font-semibold">QR code</p>
            <p className="mt-1 text-tiny text-white/65">Print it on a card or show it on a screen; guests scan it to open the invitation.</p>
            {qr && <a className={`${btn} mt-2`} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`} download={`${pub.slug}-qr.svg`} data-testid="share-qr-download">Download QR</a>}
          </div>
        </div>
        <p className="mt-4 rounded-2xl border border-dashed border-white/20 p-3 text-tiny text-white/70" data-testid="share-note">
          {cloud
            ? "Saved in your account: this link opens on every phone. WhatsApp may keep showing an older link preview picture for a while."
            : "Demo: invitations are kept on this phone, so the link opens only here for now. With real accounts the same link works on every phone, and WhatsApp may keep showing an older link preview picture for a while."}
        </p>

        <h3 className="mt-6 font-display font-bold">Versions</h3>
        <ul className="mt-2 space-y-2" data-testid="share-versions">
          {[...pub.versions].reverse().map((v) => (
            <li key={v.v} className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 px-3 py-2 text-small">
              <span>Version {v.v} <span className="text-white/60">· {fmt(v.at)}</span></span>
              {v.v === pub.current ? <b className="text-[#9be7b8]">Live</b> : ask === v.v ? (
                <span className="flex gap-1">
                  <button type="button" className={btn} onClick={() => setAsk(null)}>No</button>
                  <button type="button" className={`${btn} bg-white font-bold text-navy`} data-testid="share-restore-ok"
                    onClick={async () => {
                      setAsk(null);
                      if (cloud) { setRestoreErr(await cloud.restore(v.v)); return; }
                      const p = restoreVersion(pub.slug, v.v); if (p) onRestored(p, { ...v.content, id: inv.id });
                    }}>Yes, restore</button>
                </span>
              ) : (
                <button type="button" className={btn} onClick={() => setAsk(v.v)} data-testid="share-restore">Restore</button>
              )}
            </li>
          ))}
        </ul>
        {ask !== null && <p className="mt-2 text-tiny text-[#f3e2b3]">Restoring makes this version live again and replaces your draft with it.</p>}
        {restoreErr && <p className="mt-2 text-small text-[#ffd0da]" role="alert">{restoreErr}</p>}

        <GuestPasses pub={pub} pkg={pkg} title={title} store={cloud ? cloud.passes : localStore} replies={replies} />

        <h3 className="mt-6 font-display font-bold">Guest replies · RSVP</h3>
        {replies.length === 0 ? (
          <p className="mt-1 text-small text-white/65" data-testid="share-replies-empty">No replies yet.</p>
        ) : (
          <>
            <p className="mt-1 text-small" data-testid="share-replies-count">{yes.length} attending · {yes.reduce((n, r) => n + r.guests, 0)} guests · {replies.length} replies</p>
            <ul className="mt-2 space-y-2" data-testid="share-replies">
              {replies.map((r) => (
                <li key={r.id} className="rounded-2xl border border-white/10 px-3 py-2 text-small">
                  <b>{r.name}</b> · {r.answer === "yes" ? `Attending (${r.guests})` : r.answer === "maybe" ? "Maybe" : "Can't come"}
                  {r.events.length > 0 && <span className="block text-tiny text-white/65">{r.events.join(", ")}</span>}
                  {r.message && <span className="block text-tiny italic text-white/80">“{r.message}”</span>}
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-2 text-tiny text-white/55">Only you see replies. Guests never see each other&apos;s answers.</p>

        {cloud && (
          <section className="mt-6 rounded-2xl border border-white/10 p-3" data-testid="share-down">
            <h3 className="font-display font-bold">Stop sharing</h3>
            <p className="mt-1 text-tiny text-white/65">Takes the link down: the general link and every family&apos;s link show nothing. Your invitation, versions and replies stay in your account, and publishing again brings the same link back.</p>
            {askDown ? (
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" className={btn} onClick={() => setAskDown(false)}>No</button>
                <button type="button" className={`${btn} border-[#ff9b8a] text-[#ffb3a6]`} disabled={downBusy} data-testid="share-down-ok"
                  onClick={async () => { setDownBusy(true); const e = await cloud.unpublish(); setDownBusy(false); setAskDown(false); setDownErr(e); }}>
                  {downBusy ? "Taking down…" : "Yes, take the link down"}
                </button>
              </div>
            ) : (
              <button type="button" className={`${btn} mt-2`} onClick={() => setAskDown(true)} data-testid="share-down-ask">Take the link down</button>
            )}
            {downErr && <p className="mt-2 text-small text-[#ffd0da]" role="alert">{downErr}</p>}
          </section>
        )}
      </div>
    </div>
  );
}
