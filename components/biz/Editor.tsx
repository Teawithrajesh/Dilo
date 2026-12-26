"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { problems as findProblems } from "@/lib/biz/format";
import { holdForEditing, inAccount, syncNow, syncSoon } from "@/lib/biz/cloud";
import { getDraft, saveDraft, saveThumb } from "@/lib/biz/store";
import { persistent } from "@/lib/biz/media";
import { whoFor, type RenderResult } from "@/lib/biz/render";
import { updateGuest } from "@/lib/biz/guests";
import { bizTemplateById } from "@/lib/biz/templates";
import { STYLE_TARGETS, type BizInvite, type ElementId, type PhotoRef, type SlotId, type StyleTarget } from "@/lib/biz/types";
import { BizCanvas } from "./BizCanvas";
import { fieldId, setAt } from "./Fields";
import { useCloud, useFonts, useHistory, useImages, useOwner } from "./hooks";
import { GuestsPanel } from "./Guests";
import { ContentPanel, DesignPanel, TARGET_NAMES, TextPanel, type Change } from "./Panels";
import { ExportSheet, PreviewSheet } from "./Sheets";
import { PageHelp } from "@/components/app/PageHelp";

// The Business Invitation editor: live canvas preview (tap anything to edit it), form, design and text controls,
// undo/redo, autosave on this device (and, on the live site, in the DILO account), previews, downloads and sharing.

type Tab = "content" | "design" | "guests" | "text";
const MODE_KEY = "dilo-biz-mode";

/** Where each part of the card is edited: the form section, the field to focus, the text style target. */
const WHERE: Partial<Record<ElementId, { sec: string; field?: string; slot?: SlotId; target?: StyleTarget; name: string }>> = {
  eyebrow: { sec: "event", field: "event.kind", target: "eyebrow", name: "Category line" },
  greeting: { sec: "guest", field: "recipient.name", target: "greeting", name: "Greeting" },
  title: { sec: "event", field: "event.title", target: "title", name: "Title" },
  purpose: { sec: "event", field: "event.purpose", target: "purpose", name: "Description" },
  details: { sec: "event", field: "event.date", target: "details", name: "Date, time & venue" },
  speaker: { sec: "people", field: "speaker.name", target: "people", name: "Speaker" },
  chief: { sec: "people", field: "chief.name", target: "people", name: "Chief guest" },
  people: { sec: "people", field: "speaker.name", target: "people", name: "Speaker & guest" },
  host: { sec: "host", field: "host.name", target: "host", name: "Organizer" },
  logo: { sec: "host", slot: "logo", name: "Logo" },
  notes: { sec: "more", field: "more.dress", target: "notes", name: "More details" },
  extra: { sec: "more", slot: "extra", name: "Additional photo" },
  venuePhoto: { sec: "venue", slot: "venue", name: "Venue photo" },
  qr: { sec: "venue", field: "venue.map", name: "Map QR code" },
  amount: { sec: "amount", field: "amount.value", name: "Amount" },
  number: { sec: "", name: "Invitation number" },
};

export function BizEditor({ id }: { id: string }) {
  const who = useOwner();
  const cloud = useCloud(who.owner, who.live);
  const fonts = useFonts();
  const [missing, setMissing] = useState(false);
  /** Not on this phone yet: looking in the DILO account (another phone may have made it). */
  const [looking, setLooking] = useState(false);
  /** The revision stored on this phone (the editor's own copy doesn't track it). */
  const [storedRev, setStoredRev] = useState(0);
  const hist = useHistory<BizInvite | null>(null);
  const inv = hist.value;
  const images = useImages(inv);
  const [tab, setTab] = useState<Tab>("content");
  const [pro, setPro] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ event: true });
  const [selected, setSelected] = useState<ElementId | null>(null);
  const [target, setTarget] = useState<StyleTarget>("title");
  const [focusSlot, setFocusSlot] = useState<SlotId | null>(null);
  const [sheet, setSheet] = useState<"" | "preview" | "export">("");
  const [saved, setSaved] = useState<"" | "saving" | "saved" | string>("");
  const [result, setResult] = useState<RenderResult | null>(null);
  const [aspects, setAspects] = useState<Record<SlotId, number>>({ venue: 16 / 9, speaker: 1, chief: 1, extra: 4 / 3, logo: 2 });
  const [onDevice, setOnDevice] = useState(true);
  /** The guest whose copy is shown (null = the main card). */
  const [guestId, setGuestId] = useState<string | null>(null);
  const what = useRef<string>("");
  const edited = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const thumbTimer = useRef<number>(0);

  // Load the draft once we know whose it is. Not on this phone (live site): look in the account first.
  useEffect(() => {
    if (who.state !== "ready") return;
    let on = true;
    const load = (d: BizInvite) => {
      hist.reset(d);
      setStoredRev(d.rev);
      try { setPro(localStorage.getItem(MODE_KEY) === "pro"); } catch { /* storage blocked */ }
      if (new URLSearchParams(window.location.search).get("tab") === "guests") setTab("guests");
      void persistent().then(setOnDevice);
    };
    const d = getDraft(who.owner, id);
    if (d) { load(d); return; }
    if (!who.live) { setMissing(true); return; }
    setLooking(true);
    void syncNow(who.owner).then(() => {
      if (!on) return;
      setLooking(false);
      const x = getDraft(who.owner, id);
      if (x) load(x); else setMissing(true);
    });
    return () => { on = false; };
  }, [who.state, who.owner, who.live, id]); // eslint-disable-line react-hooks/exhaustive-deps

  // While open here, the account sync never replaces this invitation; when the editor closes, it syncs again.
  useEffect(() => {
    if (!who.live || !who.owner) return;
    holdForEditing(id);
    return () => { holdForEditing(null); syncSoon(who.owner, 300); };
  }, [who.live, who.owner, id]);

  const change: Change = useCallback((next, group = "", label = "") => {
    if (label) what.current = label;
    hist.change((cur) => (cur ? (typeof next === "function" ? next(cur) : next) : cur), group);
  }, [hist.change]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSet = useCallback((path: string, value: string) => {
    if (!edited.current) { edited.current = true; what.current ||= "Edited the details"; }
    change((c) => setAt(c, path, value), path);
  }, [change]);

  const onPhoto = useCallback((slot: SlotId, ref: PhotoRef | undefined, label: string) => {
    const path = slot === "venue" ? "venue.photo" : slot === "logo" ? "host.logo" : slot === "extra" ? "extra.photo" : `${slot}.photo`;
    change((c) => setAt(c, path, ref), "", label);
  }, [change]);

  // Autosave on this device, shortly after each change. Undo/redo are saved too.
  const first = useRef(true);
  useEffect(() => {
    if (!inv) return;
    if (first.current) { first.current = false; return; }
    setSaved("saving");
    const t = window.setTimeout(() => {
      const r = saveDraft(who.owner, inv, what.current || undefined);
      what.current = "";
      setSaved(r.ok ? "saved" : r.error);
      if (r.ok) { setStoredRev(r.value.rev); if (who.live) syncSoon(who.owner); }
    }, 450);
    return () => window.clearTimeout(t);
  }, [inv, who.owner]);

  // Undo / redo from the keyboard (Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y), except while typing in a field.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || sheet) return;
      const el = e.target as HTMLElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) { e.preventDefault(); hist.undo(); }
      else if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") { e.preventDefault(); hist.redo(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [hist.undo, hist.redo, sheet]); // eslint-disable-line react-hooks/exhaustive-deps

  const rendered = useCallback((r: RenderResult, c: HTMLCanvasElement) => {
    setResult(r);
    canvasRef.current = c;
    // The crop view uses the exact frame each photo has in this design.
    const a: Partial<Record<SlotId, number>> = {};
    for (const b of r.boxes) {
      const slot: SlotId | undefined = b.id === "venuePhoto" ? "venue" : b.id === "speaker" || b.id === "chief" || b.id === "extra" ? b.id : undefined;
      if (slot && !a[slot] && b.h > 0) a[slot] = b.w / b.h;
    }
    setAspects((p) => ({ ...p, ...a }));
    window.clearTimeout(thumbTimer.current);
    thumbTimer.current = window.setTimeout(() => { if (canvasRef.current) void saveThumb(id, canvasRef.current); }, 1500);
  }, [id]);

  function select(el: ElementId | null) {
    setSelected(el);
    const w = el ? WHERE[el] : undefined;
    if (!w) return;
    if (el === "number") { setTab("guests"); return; }
    if (w.target) setTarget(w.target);
    if (tab !== "content" && !(tab === "text" && w.target)) setTab("content");
    if (tab === "text" && w.target) return;
    setOpen((o) => ({ ...o, [w.sec]: true }));
    setFocusSlot(w.slot ?? null);
    if (w.field) window.setTimeout(() => { const f = document.getElementById(fieldId(w.field!)); f?.focus({ preventScroll: true }); f?.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
  }

  const problems = useMemo(() => (inv ? findProblems(inv) : []), [inv]);
  const warnings = useMemo(() => {
    const out: string[] = [];
    if (!result) return out;
    if (result.hidden.includes("extra")) out.push("There is a lot on this card, so the additional photo is hidden. Shorten some text, or try Landscape, to show it.");
    if (result.hidden.includes("qr")) out.push("There is a lot on this card, so the map QR code is hidden. Shorten some text to show it.");
    if (result.overflow) out.push("Some details don't fit on this design. Shorten or clear a few fields, or try Landscape.");
    if (result.clipped) out.push("Some text was too long and ends with “…”. Shorten it to show all of it.");
    if (!result.overflow && result.fit.t < 0.82) out.push("Text is getting small because the card is very full. Clearing a few fields will make it easier to read.");
    return out;
  }, [result]);

  if (who.state === "signin") {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white">
        <div className="max-w-sm" data-testid="biz-signin">
          <p className="font-display text-title font-extrabold">Please sign in</p>
          <p className="mt-2 text-white/75">Business invitations are made in your DILO account. · अपने account में sign in करें।</p>
          <Link href={`/login/?next=${encodeURIComponent(`/invitations/business/edit/?id=${id}`)}`} className="mt-5 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-extrabold text-navy">Sign in with email</Link>
        </div>
      </main>
    );
  }
  if (looking) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white" aria-busy="true">
        <p className="text-white/80" role="status" data-testid="biz-looking">{cloud.slow ? "Slow internet · still looking in your account…" : "Looking in your DILO account…"}</p>
      </main>
    );
  }
  if (who.state === "loading" || (!inv && !missing)) return <main className="min-h-[calc(100dvh-2rem)] bg-navy" aria-busy="true" />;
  if (missing || !inv) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white">
        <div className="max-w-sm" data-testid="biz-missing">
          <p className="font-display text-title font-extrabold">Invitation not found</p>
          <p className="mt-2 text-white/75">{who.live ? "It is not in your DILO account. It may have been deleted." : "It may have been deleted, or it was made on another phone."}</p>
          {who.live && (cloud.phase === "offline" || cloud.phase === "error") && (
            <p className="mt-2 text-small text-[#ffd0da]" data-testid="biz-missing-cloud">
              Your account could not be checked: {cloud.error} <button type="button" className="underline" onClick={() => window.location.reload()}>Try again</button>
            </p>
          )}
          <Link href="/invitations/business/" className="mt-5 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-extrabold text-navy">Business invitations</Link>
        </div>
      </main>
    );
  }

  const tpl = bizTemplateById(inv.template);
  const gi = guestId ? inv.recipients.findIndex((r) => r.id === guestId) : -1;
  const viewWho = gi >= 0 ? whoFor(inv, gi) : undefined;
  const log = (w: string) => {
    const r = saveDraft(who.owner, inv, w);
    if (r.ok) { setStoredRev(r.value.rev); if (who.live) syncSoon(who.owner); }
    return r;
  };
  const held = who.live ? cloud.held[inv.id] : undefined;
  const status = saved === "saving" ? "Saving…"
    : saved && saved !== "saved" ? saved
    : !who.live ? `Saved on this ${onDevice ? "phone" : "visit only"}`
    : held ? "Saved on this phone only"
    : inAccount(who.owner, inv.id, storedRev) ? "Saved to your account"
    : cloud.phase === "offline" ? "Saved on this phone · goes to your account when you're online"
    : cloud.phase === "error" ? `Saved on this phone · ${cloud.error}`
    : cloud.slow ? "Slow internet · still saving to your account…"
    : "Saving to your account…";
  const sel = selected ? WHERE[selected] : undefined;
  const setMode = (p: boolean) => { setPro(p); if (!p && tab === "text") setTab("content"); try { localStorage.setItem(MODE_KEY, p ? "pro" : "simple"); } catch { /* storage blocked */ } };
  const tabs: { id: Tab; name: string; hi: string }[] = [{ id: "content", name: "Content", hi: "जानकारी" }, { id: "design", name: "Design", hi: "डिज़ाइन" }, { id: "guests", name: "Guests", hi: "मेहमान" }, ...(pro ? [{ id: "text" as Tab, name: "Text", hi: "टेक्स्ट स्टाइल" }] : [])];
  const iconBtn = "grid h-11 w-11 place-items-center rounded-full border border-white/15 text-[1.15rem] disabled:opacity-35";

  return (
    <main className="min-h-[calc(100dvh-2rem)] bg-navy pb-24 text-white" data-testid="biz-editor">
      <header className="sticky top-8 z-30 border-b border-white/10 bg-navy/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
          <Link href="/invitations/business/" aria-label="Back to business invitations" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-[1.2rem]">‹</Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-small font-bold" data-testid="biz-title" title={tpl?.name}>{inv.event.title || "Untitled invitation"}</p>
            <p className="truncate text-tiny text-white/55" role="status" data-testid="biz-saved" title={status}>{status}</p>
          </div>
          <button type="button" aria-label="Undo" title="Undo" disabled={!hist.canUndo} onClick={hist.undo} className={iconBtn} data-testid="biz-undo">↶</button>
          <button type="button" aria-label="Redo" title="Redo" disabled={!hist.canRedo} onClick={hist.redo} className={iconBtn} data-testid="biz-redo">↷</button>
        </div>
      </header>
      <PageHelp className="mx-auto mt-3 max-w-[min(42rem,calc(100%-1.5rem))]" />

      <div className="mx-auto grid max-w-6xl gap-5 px-3 pt-3 lg:grid-cols-[minmax(0,460px)_1fr] lg:gap-8 lg:px-6">
        {/* Preview: sticky and compact on phones so it stays in view while typing. */}
        <div className="sticky top-[5.75rem] z-20 -mx-3 border-b border-white/10 bg-navy px-3 pb-2 lg:border-0 lg:static lg:mx-0 lg:bg-transparent lg:px-0">
          <div className="lg:sticky lg:top-28">
            <BizCanvas inv={inv} images={images} fonts={fonts} selected={selected} onSelect={select} onRendered={rendered} who={viewWho}
              className={`mx-auto ${inv.format === "portrait" ? "w-[min(100%,calc(31dvh*0.8))] lg:w-full" : "w-[min(100%,calc(28dvh*1.25))] lg:w-full"}`} />
            {viewWho && (
              <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-center text-tiny text-white/80" data-testid="biz-viewing">
                <span>Copy for <b>{viewWho.name}</b>{viewWho.number && <> · {viewWho.number}</>}</span>
                <button type="button" className="min-h-8 underline" onClick={() => setGuestId(null)} data-testid="biz-viewing-main">Show main card</button>
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => setSheet("preview")} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-small font-bold" data-testid="biz-preview">Preview</button>
              <button type="button" onClick={() => setSheet("export")} className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 text-small font-extrabold text-navy" data-testid="biz-export">Download & share</button>
            </div>
            {sel && (
              <p className="mt-2 text-center text-tiny text-white/70" data-testid="biz-selected">
                Selected: <b>{sel.name}</b>{pro && sel.target && tab !== "text" && <> · <button type="button" className="underline" onClick={() => setTab("text")}>Style it</button></>}
              </p>
            )}
            <p className="mt-1 hidden text-center text-tiny text-white/50 sm:block">Tap any part of the invitation to edit it.</p>
          </div>
        </div>

        <div className="min-w-0">
          {held && <p role="status" className="mb-3 rounded-2xl border border-white/20 bg-white/[0.06] p-3 text-small" data-testid="biz-cloud-note">Not saved to your account yet: {held}</p>}
          {warnings.length > 0 && (
            <ul className="mb-3 space-y-2" data-testid="biz-warnings">
              {warnings.map((w, i) => <li key={i} className="rounded-2xl border border-gold/30 bg-gold/10 p-3 text-small">{w}</li>)}
            </ul>
          )}
          {problems.length > 0 && (
            <p role="alert" className="mb-3 rounded-2xl border border-[#ff9b8a]/40 bg-[#ff9b8a]/10 p-3 text-small" data-testid="biz-problems">{problems[0].message}</p>
          )}
          {!onDevice && <p className="mb-3 rounded-2xl border border-white/15 p-3 text-small text-white/75">This browser is not keeping photos after you close it (private mode). Download your invitation before leaving.</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="tablist" aria-label="Editor" className="flex gap-0.5 rounded-full bg-white/[0.06] p-1">
              {tabs.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} data-testid={`tab-${t.id}`}
                  className={`inline-flex min-h-11 items-center rounded-full px-3 text-small font-bold sm:px-4 ${tab === t.id ? "bg-white text-navy" : "text-white/75"}`}>
                  {t.name}<span className="sr-only"> · {t.hi}</span>
                </button>
              ))}
            </div>
            <div role="group" aria-label="Editor mode" className="flex rounded-full border border-white/15 p-0.5 text-tiny font-bold">
              <button type="button" aria-pressed={!pro} onClick={() => setMode(false)} className={`min-h-10 rounded-full px-3 ${!pro ? "bg-white/15" : "text-white/60"}`} data-testid="mode-simple">Simple</button>
              <button type="button" aria-pressed={pro} onClick={() => setMode(true)} className={`min-h-10 rounded-full px-3 ${pro ? "bg-white/15" : "text-white/60"}`} data-testid="mode-pro">Pro</button>
            </div>
          </div>

          <div className="mt-4" role="tabpanel">
            {tab === "content" && (
              <ContentPanel inv={inv} onSet={onSet} onPhoto={onPhoto} open={open} toggle={(s) => setOpen((o) => ({ ...o, [s]: !o[s] }))} problems={problems} aspects={aspects} focusSlot={focusSlot} />
            )}
            {tab === "design" && <DesignPanel inv={inv} change={change} pro={pro} images={images} fonts={fonts} />}
            {tab === "guests" && <GuestsPanel inv={inv} change={change} images={images} problems={problems} guestId={gi >= 0 ? guestId : null} onView={setGuestId} onLog={log} />}
            {tab === "text" && pro && <TextPanel inv={inv} change={change} target={STYLE_TARGETS.includes(target) ? target : "title"} setTarget={(t) => { setTarget(t); setSelected(t === "people" ? null : t); }} />}
          </div>
          {tab === "text" && <p className="mt-3 text-tiny text-white/50">Styling: {TARGET_NAMES[target]}</p>}
        </div>
      </div>

      {sheet === "preview" && <PreviewSheet inv={inv} images={images} fonts={fonts} who={viewWho} onClose={() => setSheet("")} onUseFormat={(f) => change((c) => ({ ...c, format: f }), "", f === "portrait" ? "Changed to portrait" : "Changed to landscape")} />}
      {sheet === "export" && <ExportSheet inv={inv} images={images} problems={problems} warnings={warnings} who={viewWho} onClose={() => setSheet("")}
        onDone={(w, shared) => { if (shared && gi >= 0) change((c) => updateGuest(c, guestId!, { sharedAt: new Date().toISOString() }), "", w); else log(w); }} />}
    </main>
  );
}
