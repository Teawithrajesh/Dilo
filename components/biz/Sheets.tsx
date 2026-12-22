"use client";

import { useEffect, useState } from "react";
import { download, makeFile, shareInvite, SCALE, type ExportKind } from "@/lib/biz/export";
import type { Problem } from "@/lib/biz/format";
import { kb } from "@/lib/biz/photo";
import type { Img } from "@/lib/biz/paint";
import type { Who } from "@/lib/biz/render";
import { SIZE, type BizFormat, type BizInvite } from "@/lib/biz/types";
import { BizCanvas } from "./BizCanvas";

function Sheet({ title, onClose, children, testId }: { title: string; onClose: () => void; children: React.ReactNode; testId: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 flex items-end justify-center bg-[#050a22]/85 sm:items-center sm:p-4" data-testid={testId}>
      <div className="flex max-h-[94dvh] w-full max-w-3xl flex-col rounded-t-3xl border border-white/15 bg-navy text-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
          <p className="font-display font-bold">{title}</p>
          <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-4 text-small font-semibold" data-testid={`${testId}-close`}>Close</button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4">{children}</div>
      </div>
    </div>
  );
}

type View = "portrait" | "landscape" | "phone" | "full";

/** Portrait, landscape, how it looks on a phone, and the full-size picture (to check sharpness). */
export function PreviewSheet({ inv, images, fonts, onClose, onUseFormat, who }: { inv: BizInvite; images: Map<string, Img>; fonts: boolean; onClose: () => void; onUseFormat: (f: BizFormat) => void; who?: Who }) {
  const [view, setView] = useState<View>(inv.format);
  const asFormat = (f: BizFormat) => (inv.format === f ? inv : { ...inv, format: f });
  const tabs: { id: View; name: string }[] = [{ id: "portrait", name: "Portrait" }, { id: "landscape", name: "Landscape" }, { id: "phone", name: "On a phone" }, { id: "full", name: "Full size" }];
  return (
    <Sheet title="Preview · पूर्वावलोकन" onClose={onClose} testId="preview-sheet">
      <div role="tablist" aria-label="Preview" className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={view === t.id} onClick={() => setView(t.id)} data-testid={`pv-${t.id}`}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold ${view === t.id ? "border-[#ffb36b] bg-[#ffb36b]/15 text-[#ffd9b3]" : "border-white/15 text-white/80"}`}>{t.name}</button>
        ))}
      </div>
      <div className="mt-4" role="tabpanel">
        {(view === "portrait" || view === "landscape") && (
          <>
            <BizCanvas inv={asFormat(view)} images={images} fonts={fonts} who={who} testId="pv-canvas" className={`mx-auto ${view === "portrait" ? "max-w-md" : "max-w-2xl"}`} />
            <p className="mt-3 text-center text-tiny text-white/60">{SIZE[view].w} × {SIZE[view].h} px · downloads are drawn at 2× ({SIZE[view].w * SCALE.png} × {SIZE[view].h * SCALE.png}).</p>
            {inv.format !== view && (
              <div className="mt-3 text-center">
                <button type="button" onClick={() => { onUseFormat(view); onClose(); }} className="inline-flex min-h-11 items-center rounded-full bg-orange px-5 text-small font-extrabold text-navy" data-testid="pv-use">Use {view}</button>
              </div>
            )}
          </>
        )}
        {view === "phone" && (
          <div className="mx-auto w-[300px] rounded-[2.4rem] border-[10px] border-[#1d2233] bg-[#0f1522] p-3 shadow-2xl" data-testid="pv-phone">
            <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" aria-hidden />
            <p className="text-center text-[0.65rem] text-white/45">Today</p>
            <div className="ml-auto mt-2 w-[85%] rounded-2xl rounded-tr-sm bg-[#1e3a34] p-1.5">
              <BizCanvas inv={inv} images={images} fonts={fonts} who={who} testId="pv-phone-canvas" />
              <p className="px-1 pt-1 text-[0.7rem] text-white/85">{inv.event.title}</p>
            </div>
            <p className="mt-3 text-center text-[0.65rem] text-white/45">How the picture looks in a chat (shown about this size on most phones).</p>
          </div>
        )}
        {view === "full" && (
          <div className="max-h-[70dvh] overflow-auto rounded-xl border border-white/10" data-testid="pv-full">
            <div style={{ width: SIZE[inv.format].w }}>
              <BizCanvas inv={inv} images={images} fonts={fonts} who={who} scale={2} testId="pv-full-canvas" />
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

const SAMPLES: [string, (i: BizInvite) => string, string][] = [
  ["Guest name", (i) => i.recipient.name, "Mr. Arjun Mehta"],
  ["Organizer", (i) => i.host.name, "Ananya Kapoor"],
  ["Speaker", (i) => i.speaker.name, "Dr. Vikram Rao"],
  ["Chief guest", (i) => i.chief.name, "Shri R. K. Malhotra"],
  ["Venue", (i) => i.venue.name, "The Grand Ballroom, Hotel Aurum"],
];
/** Sample words a new invitation starts with that are still there. */
export const samplesLeft = (inv: BizInvite) => SAMPLES.filter(([, get, v]) => get(inv) === v).map(([n]) => n);

type Made = { name: string; size: number; px: string; note: string };

/** Download PNG / JPG / PDF, or share the picture. Shows exactly what was made, and never claims a message was delivered. */
export function ExportSheet({ inv, images, problems, warnings, onClose, onDone, who }: {
  inv: BizInvite; images: Map<string, Img>; problems: Problem[]; warnings: string[]; onClose: () => void;
  /** `shared` = the share menu opened (DILO can't know more). */
  onDone: (what: string, shared?: boolean) => void;
  /** A guest's copy; the main card when left out. */
  who?: Who;
}) {
  const [busy, setBusy] = useState<ExportKind | "share" | "">("");
  const [made, setMade] = useState<Made | null>(null);
  const [error, setError] = useState("");
  const left = samplesLeft(inv);
  const blocked = problems.length > 0;
  const { w, h } = SIZE[inv.format];

  async function run(kind: ExportKind | "share") {
    setBusy(kind); setError(""); setMade(null);
    try {
      const file = await makeFile(kind === "share" ? "jpg" : kind, inv, images, who);
      const sc = SCALE[kind === "share" ? "jpg" : kind];
      const px = `${Math.round(w * sc)} × ${Math.round(h * sc)}`;
      if (kind === "share") {
        const name = who ? who.name : inv.recipient.name;
        const text = `${inv.event.title}${name ? ` · for ${name}` : ""}`;
        const r = await shareInvite(file, text);
        const note = r === "shared" ? "The share menu opened. DILO can't see whether the message was sent, so please check in WhatsApp."
          : r === "cancelled" ? "Sharing was cancelled. Nothing was sent."
          : "This browser can't attach pictures to WhatsApp directly. The picture was saved, and WhatsApp opened: attach the picture from your downloads.";
        setMade({ name: file.name, size: file.size, px, note });
        if (r !== "cancelled") onDone(who ? `Share opened for ${who.name}` : "Shared the picture", true);
      } else {
        download(file);
        setMade({ name: file.name, size: file.size, px, note: kind === "pdf" && inv.venue.map.trim() && inv.style.qr ? "In the PDF, the QR code is also a tappable map link." : "" });
        onDone(`Downloaded ${kind.toUpperCase()}${who ? ` for ${who.name}` : ""}`);
      }
    } catch (e) {
      setError((e as Error)?.message || "Something went wrong. Please try again.");
    } finally { setBusy(""); }
  }

  const btn = "flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.05] px-4 text-left disabled:opacity-50";
  return (
    <Sheet title="Download & share · डाउनलोड और शेयर" onClose={onClose} testId="export-sheet">
      {who && <p className="mb-3 rounded-2xl border border-white/15 p-3 text-small" data-testid="export-for">Copy for <b>{who.name}</b>{who.number && <> · {who.number}</>}</p>}
      {blocked && (
        <div role="alert" className="mb-4 rounded-2xl border border-[#ff9b8a]/40 bg-[#ff9b8a]/10 p-3 text-small" data-testid="export-blocked">
          <p className="font-bold">Please fix this first:</p>
          <ul className="mt-1 list-disc pl-5">{problems.map((p, i) => <li key={i}>{p.message}</li>)}</ul>
        </div>
      )}
      {left.length > 0 && !blocked && (
        <p className="mb-3 rounded-2xl border border-gold/30 bg-gold/10 p-3 text-small" data-testid="export-samples">
          Sample text is still on the card: <b>{left.join(", ")}</b>. Replace or clear it before you share. · सैंपल नाम बदल लें।
        </p>
      )}
      {warnings.map((wn, i) => <p key={i} className="mb-3 rounded-2xl border border-white/15 bg-white/[0.04] p-3 text-small text-white/80">{wn}</p>)}
      <div className="grid gap-3">
        <button type="button" disabled={blocked || !!busy} onClick={() => void run("share")} className={`${btn} border-[#25d366]/40 bg-[#25d366]/10`} data-testid="export-share">
          <span><b className="font-display">Share on WhatsApp</b><span className="block text-tiny text-white/60">Opens your phone&apos;s share menu with the picture (JPG)</span></span>
          <span aria-hidden>{busy === "share" ? "…" : "↗"}</span>
        </button>
        <button type="button" disabled={blocked || !!busy} onClick={() => void run("png")} className={btn} data-testid="export-png">
          <span><b className="font-display">PNG · best quality</b><span className="block text-tiny text-white/60">{w * SCALE.png} × {h * SCALE.png} px, sharp for printing</span></span>
          <span aria-hidden>{busy === "png" ? "…" : "↓"}</span>
        </button>
        <button type="button" disabled={blocked || !!busy} onClick={() => void run("jpg")} className={btn} data-testid="export-jpg">
          <span><b className="font-display">JPG · smaller file</b><span className="block text-tiny text-white/60">{w * SCALE.jpg} × {h * SCALE.jpg} px, quick to send</span></span>
          <span aria-hidden>{busy === "jpg" ? "…" : "↓"}</span>
        </button>
        <button type="button" disabled={blocked || !!busy} onClick={() => void run("pdf")} className={btn} data-testid="export-pdf">
          <span><b className="font-display">PDF · one page</b><span className="block text-tiny text-white/60">For email and printing; the map QR is also a link</span></span>
          <span aria-hidden>{busy === "pdf" ? "…" : "↓"}</span>
        </button>
      </div>
      {busy && <p role="status" className="mt-3 text-small text-white/70">Making the file on your phone…</p>}
      {made && (
        <p role="status" className="mt-3 rounded-2xl border border-[#9be7b8]/30 bg-[#9be7b8]/10 p-3 text-small" data-testid="export-made">
          <b>{made.name}</b> · {made.px} px · {kb(made.size)}{made.note && <span className="block text-white/75">{made.note}</span>}
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-small text-[#ffd0da]">{error}</p>}
      <p className="mt-4 text-tiny text-white/50">Files are made on your phone. DILO keeps a draft here so you can change it later.</p>
    </Sheet>
  );
}
