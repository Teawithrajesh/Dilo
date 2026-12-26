"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { InvitationRenderer } from "./InvitationRenderer";
import { SharePanel } from "./SharePanel";
import { blankEvent, duplicateDraft, getDraft, inviteTitle, LIMITS, MAX_EVENTS, MAX_FAMILY, MAX_GALLERY, MAX_STORY, newId, safeMapLink, saveDraft } from "@/lib/invite/drafts";
import { PACKAGE_IDS, PACKAGES, packageLosses, type PackageId } from "@/lib/invite/packages";
import { getPackage, hasUnpublished, publish, publishedFor, setPackage, type GuestReply, type Published } from "@/lib/invite/publish";
import * as cloud from "@/lib/invite/cloud";
import { hasSession } from "@/lib/auth";
import { mediaSrc, useMedia, useMediaUrls } from "./useMedia";
import { compressPhoto, PHOTO_INPUT_MAX_BYTES, PHOTO_TYPES } from "@/lib/image";
import { MUSIC, previewTune, tuneOf, type MusicId } from "@/lib/invite/music";
import { FUNCTION_PRESETS, WORDS, isPair } from "@/lib/invite/occasions";
import { TEMPLATES, templateById, templatesFor } from "@/lib/invite/templates";
import type { CoverId, FamilyMember, Invitation, InviteEvent, StoryItem } from "@/lib/invite/types";
import { BOOK_COVERS } from "@/lib/invite/types";
import { PageHelp } from "@/components/app/PageHelp";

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

/** One step of the form. `locked` = the package doesn't include it: the step is shown, greyed out and read-only. */
/** The five steps of the editor (Creative Studio brief, 14 Dec 2026). The form stays one page, so nothing is hidden:
 *  the step bar jumps to each part, and "Preview" opens the live preview. */
const STEPS = [
  { id: "design", en: "Design", hi: "डिज़ाइन" },
  { id: "details", en: "Details", hi: "जानकारी" },
  { id: "look", en: "Appearance", hi: "रूप-रंग" },
  { id: "preview", en: "Preview", hi: "देखें" },
  { id: "publish", en: "Publish", hi: "प्रकाशित" },
] as const;
type StepId = (typeof STEPS)[number]["id"];
const stepNo = (id: StepId) => STEPS.findIndex((x) => x.id === id) + 1;

function Card({ step, title, children, locked }: { step: StepId; title: string; children: React.ReactNode; locked?: PackageId }) {
  return (
    <fieldset className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 sm:p-5" disabled={!!locked} data-locked={locked ? "true" : undefined}>
      <legend className="sr-only">{title}</legend>
      <p className="text-tiny font-bold uppercase tracking-[0.18em] text-[#ffb36b]">Step {stepNo(step)} · {STEPS[stepNo(step) - 1].en}</p>
      <h2 className="mb-4 mt-0.5 font-display text-heading font-bold">{title}</h2>
      {locked && <p className="-mt-2 mb-4 rounded-2xl border border-[#e8d6ac]/40 bg-[#e8d6ac]/10 px-3 py-2 text-small text-[#f3e2b3]" data-testid="builder-locked">🔒 Included in {PACKAGES[locked].name} and above. Change the package above to use it.</p>}
      <div className={`space-y-4 ${locked ? "opacity-50" : ""}`}>{children}</div>
    </fieldset>
  );
}

const OPENINGS: [CoverId, string][] = [["palace", "Palace doors"], ["envelope", "Sealed envelope"], ["curtain", "Velvet curtain"], ["doors", "Carved haveli doors"], ["lotus", "Lotus bloom"], ["lanterns", "Rising lanterns"], ["book", "Storybook"], ["mirror", "Mirror palace"], ["scroll", "Royal scroll"], ["arches", "Garden arches"], ["jewel", "Jewel box"], ["champagne", "Champagne pop"],
  ["ticket", "Boarding pass"], ["magazine", "Magazine cover"], ["clouds", "Cloud nine"], ["bangles", "Bangle stand"], ["key", "Key to the new home"], ["rangoli", "Kalash & rangoli"]];
const DEVICES = { phone: { w: 375, label: "📱 Phone" }, tablet: { w: 768, label: "Tablet" }, desktop: { w: 1280, label: "🖥 Desktop" } } as const;
type Device = keyof typeof DEVICES;

/** The preview at the real width of a phone, tablet or desktop, scaled down to fit. */
function DeviceFrame({ device, children }: { device: Device; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(380);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el);
    setAvail(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const w = DEVICES[device].w;
  const scale = Math.min(1, (avail - 12) / w);
  const h = 680; // shown height; the page inside is taller when it is scaled down
  return (
    <div ref={box} className="w-full" data-testid="builder-device" data-device={device}>
      <div className="mx-auto overflow-hidden rounded-[1.6rem] border-[6px] border-[#1d2550] bg-black shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]" style={{ width: w * scale + 12, height: `min(${h}px, calc(100dvh - 13rem))` }}>
        <div style={{ width: w, height: `calc(100% / ${scale})`, transform: `scale(${scale})`, transformOrigin: "0 0" }} data-testid="builder-preview">
          {children}
        </div>
      </div>
    </div>
  );
}

export function Builder({ id }: { id: string }) {
  const router = useRouter();
  /** Live site + an account invitation id: saved in the customer's account. Otherwise: on this phone (demo). */
  const inCloud = cloud.cloudEnabled() && cloud.isCloudId(id);
  const [inv, setInv] = useState<Invitation | null | undefined>(undefined);
  const [needSignIn, setNeedSignIn] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [saveErr, setSaveErr] = useState("");
  const [admin, setAdmin] = useState(false);
  const [cloudReplies, setCloudReplies] = useState<GuestReply[]>([]);
  /** Account: are there saved changes the link doesn't show yet? */
  const [dirty, setDirty] = useState(false);
  const seen = useRef("");
  const [publishing, setPublishing] = useState(false);
  const saving = useRef<Promise<boolean> | null>(null);
  const [past, setPast] = useState<Invitation[]>([]);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [pkg, setPkg] = useState<PackageId>("luxury");
  // "Listen" in the tune picker: one short preview at a time, stopped when the page closes.
  const [listening, setListening] = useState(false);
  const stopPreview = useRef<(() => void) | null>(null);
  useEffect(() => () => stopPreview.current?.(), []);
  const [pub, setPub] = useState<Published | undefined>();
  const [panel, setPanel] = useState(false);
  const [pubMsg, setPubMsg] = useState("");
  const [confirmLoss, setConfirmLoss] = useState<string[] | null>(null);
  const [device, setDevice] = useState<Device>("phone");
  const pending = useRef<Invitation | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const fresh = useRef(true); // the first value after loading is not a change
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [step, setStep] = useState<StepId>("design");
  const [replay, setReplay] = useState(0);
  const lastPush = useRef(0);
  const [photoMsg, setPhotoMsg] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);

  const passes = useMemo(() => cloud.passStore(id), [id]);
  const shown = useMedia(inv);
  const urls = useMediaUrls(inv);
  const img = (v?: string) => mediaSrc(urls, v);

  useEffect(() => {
    fresh.current = true; setPast([]);
    if (!inCloud) { setInv(getDraft(id) ?? null); setPkg(getPackage(id)); setPub(publishedFor(id)); return; }
    if (!hasSession()) { setNeedSignIn(true); setInv(null); return; }
    let live = true;
    void (async () => {
      const r = await cloud.loadOne(id);
      if (!live) return;
      if (!r.ok) { setLoadErr(r.error); setInv(null); return; }
      if (!r.value) { setInv(null); return; }
      const c = r.value;
      seen.current = c.seen;
      setPkg(c.pkg);
      setDirty(!c.publishedAt || c.seen > c.publishedAt);
      setInv(c.inv);
      const p = await cloud.publishedInfo(c);
      if (live && p.ok) setPub(p.value);
      if (live) setAdmin(await cloud.amAdmin());
    })();
    return () => { live = false; };
  }, [id, inCloud]);

  /** Account: one save at a time, each sending the time the database gave us last (so two phones never overwrite). */
  const saveCloud = async (): Promise<boolean> => {
    while (saving.current) await saving.current;
    const next = pending.current;
    if (!next) return true;
    pending.current = null;
    saving.current = (async () => {
      const r = await cloud.saveDraft(next, seen.current);
      if (r.ok) { seen.current = r.value; setSaved("saved"); setSaveErr(""); setDirty(true); return true; }
      pending.current ??= next;
      setSaved("error"); setSaveErr(r.error);
      return false;
    })();
    const ok = await saving.current;
    saving.current = null;
    return ok;
  };

  /** Writes the waiting change now (manual Save, leaving the page, publishing). */
  const flush = () => {
    window.clearTimeout(timer.current);
    if (inCloud) { void saveCloud(); return !pending.current; }
    const next = pending.current;
    if (!next) return true;
    pending.current = null;
    const ok = saveDraft(next);
    setSaved(ok ? "saved" : "error");
    return ok;
  };
  // Autosave: waits until typing pauses (0.8 s), so every key press isn't a write.
  useEffect(() => {
    if (!inv) return;
    if (fresh.current) { fresh.current = false; return; }
    pending.current = inv;
    setSaved("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inv]);
  // Leaving with a change not written yet: save it, and let the browser warn if that failed.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (pending.current && !flush()) { e.preventDefault(); e.returnValue = ""; } };
    const hide = () => { flush(); };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pagehide", hide);
    return () => { window.removeEventListener("beforeunload", warn); window.removeEventListener("pagehide", hide); flush(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (inv === undefined) return <div className="min-h-[calc(100dvh-2rem)] bg-navy" aria-busy="true" />;
  if (!inv && inCloud) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-6 text-center text-white" data-testid="builder-cloud-missing">
        <div>
          <p className="font-display text-heading font-bold">{needSignIn ? "Please sign in to edit your invitation" : loadErr ? "Couldn't open your invitation" : "This invitation isn't in your account"}</p>
          <p className="mt-2 text-small text-white/70">{needSignIn ? "Your invitations are saved in your DILO account." : loadErr || "It may belong to another account, or the link is wrong."}</p>
          <Link href={needSignIn ? `/login/?next=${encodeURIComponent(`/studio/edit/?id=${id}`)}` : "/invitations/"} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">{needSignIn ? "Sign in" : "My invitations"}</Link>
        </div>
      </main>
    );
  }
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
  const wedding = isPair(cur.occasion); // two names
  const isWedding = cur.occasion === "wedding";
  /** Engagement, baby shower, griha pravesh: their own labels (wedding and birthday keep theirs). */
  const w = isWedding || cur.occasion === "birthday" ? null : WORDS[cur.occasion];
  const can = PACKAGES[pkg].can;
  const minPkg = (ok: (c: typeof can) => boolean) => PACKAGE_IDS.find((p) => ok(PACKAGES[p].can)) ?? "luxury";
  const lockFor = (ok: (c: typeof can) => boolean) => (ok(can) ? undefined : minPkg(ok));
  const unpublished = inCloud ? !pub || dirty : hasUnpublished(cur, pkg);
  const gallery = cur.gallery ?? [];
  // Account: the package is set on the server (after a purchase; no payment yet, T7). Only a DILO admin may change it.
  const pkgLocked = inCloud && !admin;
  const choosePkg = async (p: PackageId) => {
    if (!inCloud) { setPkg(p); setPackage(cur.id, p); return; }
    if (!admin) return;
    const r = await cloud.adminSetPackage(cur.id, p);
    if (r.ok) setPkg(p); else setSaveErr(r.error);
  };
  async function doPublish(force = false) {
    const losses = packageLosses(cur, pkg);
    if (losses.length && !force) { setConfirmLoss(losses); return; }
    setConfirmLoss(null);
    if (!inCloud) {
      flush();
      const p = publish(cur, pkg);
      if (!p) { setPubMsg("This phone is out of space. Remove a photo and try again."); return; }
      setPub(p); setPubMsg("Published. Your link shows the new version now."); setPanel(true);
      return;
    }
    if (publishing) return;
    setPublishing(true);
    window.clearTimeout(timer.current);
    const ok = await saveCloud();
    const r = ok ? await cloud.publishInvitation(cur.id) : null;
    if (!r?.ok) { setPublishing(false); setSaveErr(r ? r.error : saveErr || "Couldn't save. Please try again."); return; }
    const row = await cloud.loadOne(cur.id);
    const info = row.ok && row.value ? await cloud.publishedInfo(row.value) : null;
    setPublishing(false);
    if (row.ok && row.value) seen.current = row.value.seen;
    if (info?.ok) setPub(info.value);
    setDirty(false);
    await openPanel();
    setPubMsg("Published. Your link shows the new version now.");
  }
  async function openPanel() {
    if (inCloud) { const r = await cloud.readReplies(cur.id); if (r.ok) setCloudReplies(r.value); }
    setPanel(true);
  }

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
      if (inCloud) {
        // Account: the photo goes to private storage; the invitation keeps only its path.
        const up = await cloud.uploadPhoto(cur.id, url);
        if (!up.ok) { setPhotoMsg(up.error); return; }
        change(apply(up.path));
        return;
      }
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

  /** Jump to a step: scroll to its part of the form, or open the live preview. */
  const goStep = (id: StepId) => {
    setStep(id);
    if (id === "preview") {
      setTab("preview"); setReplay((r) => r + 1);
      window.requestAnimationFrame(() => document.getElementById("builder-preview-pane")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      return;
    }
    setTab("edit");
    window.requestAnimationFrame(() => document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const nextBtn = (id: StepId) => (
    <button type="button" onClick={() => goStep(id)} data-testid={`builder-next-${id}`}
      className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/20 bg-white/[0.06] px-5 font-display text-small font-bold">
      Next: {STEPS[stepNo(id) - 1].en} · {STEPS[stepNo(id) - 1].hi} →
    </button>
  );
  const ready = [
    { ok: !!cur.nameA.trim() && (!wedding || !!cur.nameB.trim()), label: wedding ? "Both names" : "Name" },
    { ok: !!cur.date, label: "Main date" },
    { ok: !!cur.venueName.trim(), label: "Venue" },
  ];
  return (
    <div className="min-h-[calc(100dvh-2rem)] bg-navy pb-28 text-white">
      <header className="sticky top-8 z-30 border-b border-white/10 bg-navy/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
          <Link href="/studio/" className="inline-flex min-h-11 items-center gap-1 text-small font-semibold">← Studio</Link>
          <p className="truncate font-display text-small font-bold" data-testid="builder-title">{inviteTitle(cur)}</p>
          <span className="text-right text-tiny leading-tight text-white/70" role="status" data-testid="builder-saved">
            {saved === "saving" ? "Saving…" : saved === "saved" ? (inCloud ? "✓ Saved to your account" : "✓ Saved on this phone") : saved === "error" ? "Couldn't save" : inCloud ? "In your account" : "Draft"}
            <span className="block" data-testid="builder-pub-state">{!pub ? "Not published yet" : unpublished ? "● Changes not published" : "✓ Live version is up to date"}</span>
          </span>
        </div>
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2 px-4 pb-2 lg:hidden" role="tablist" aria-label="Builder view">
          {(["edit", "preview"] as const).map((v) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)} className={`min-h-11 rounded-full text-small font-bold ${tab === v ? "bg-white text-navy" : "bg-white/10"}`}>
              {v === "edit" ? "✏️ Edit · बदलें" : "👁 Live preview"}
            </button>
          ))}
        </div>
      </header>
      <PageHelp className="mx-auto mt-3 max-w-[min(42rem,calc(100%-2rem))]" />

      {saveErr && (
        <p className="mx-auto mt-3 max-w-6xl rounded-2xl border border-[#ffb3a6]/40 bg-[#ffb3a6]/10 px-4 py-3 text-small text-[#ffd0da]" role="alert" data-testid="builder-error">
          {saveErr}{/another device/i.test(saveErr) && <> <button type="button" className="ml-1 underline" onClick={() => window.location.reload()}>Reload</button></>}
        </p>
      )}
      <div className={`mx-auto grid gap-6 px-4 pt-6 ${device === "phone" ? "max-w-6xl lg:grid-cols-[1fr_400px]" : "max-w-[96rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]"}`}>
        <form className={`min-w-0 space-y-5 ${tab === "edit" ? "" : "hidden lg:block"}`} onSubmit={(e) => e.preventDefault()} data-testid="builder-form">
          <nav aria-label="Steps" className="-mx-1 overflow-x-auto pb-1">
            <ol className="flex min-w-max gap-2 px-1">
              {STEPS.map((x, i) => (
                <li key={x.id}>
                  <button type="button" onClick={() => goStep(x.id)} aria-current={step === x.id ? "step" : undefined} data-testid={`builder-step-${x.id}`}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-small font-semibold ${step === x.id ? "border-[#ffb36b] bg-[#ffb36b]/15 text-white" : "border-white/15 text-white/80"}`}>
                    <span aria-hidden className={`grid size-6 place-items-center rounded-full text-tiny font-bold ${step === x.id ? "bg-[#ffb36b] text-navy" : "bg-white/10"}`}>{i + 1}</span>
                    {x.en} <span lang="hi" className="text-white/60">· {x.hi}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <div id="step-design" className="scroll-mt-44 space-y-5">
          <section className="rounded-3xl border border-[#e8d6ac]/30 bg-gradient-to-br from-[#e8d6ac]/10 to-transparent p-4 sm:p-5" aria-labelledby="pkg-h">
            <p className="text-tiny font-bold uppercase tracking-[0.18em] text-[#f3e2b3]">Package · पैकेज</p>
            <h2 id="pkg-h" className="mb-1 mt-0.5 font-display text-heading font-bold">What your invitation includes</h2>
            {inCloud ? (
              <p className="mb-3 text-tiny text-white/65" data-testid="builder-pkg-note">
                {admin ? "DILO admin: you can set this invitation's package (no payment exists yet)." : `Your package: ${PACKAGES[pkg].name}. Upgrades open when payment is ready; until then DILO can upgrade it for you. Locked steps show what each package adds.`}
              </p>
            ) : (
              <p className="mb-3 text-tiny text-white/65">Demo: no payment yet, so you can switch to try each one. The real check happens when you publish.</p>
            )}
            <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Package">
              {PACKAGE_IDS.map((p) => (
                <button key={p} type="button" role="radio" aria-checked={pkg === p} onClick={() => void choosePkg(p)} data-testid={`pkg-${p}`} disabled={pkgLocked && pkg !== p}
                  className={`rounded-2xl border p-3 text-left disabled:opacity-50 ${pkg === p ? "border-[#e8d6ac] bg-[#e8d6ac]/15" : "border-white/15 bg-white/[0.03]"}`}>
                  <span className="block font-display font-bold">{PACKAGES[p].name} <span className="font-normal text-white/60">· {PACKAGES[p].hi}</span></span>
                  <span className="mt-1 block text-tiny text-white/70">{PACKAGES[p].blurb}</span>
                </button>
              ))}
            </div>
          </section>

          <Card step="design" title="Design">
            <Field label="Design · डिज़ाइन">
              <select className={`${box} min-h-12 [&>option]:bg-navy`} value={cur.template} onChange={(e) => change({ template: e.target.value })}>
                {templatesFor(cur.occasion).map((x) => <option key={x.id} value={x.id}>{x.name} · {x.hi}</option>)}
              </select>
            </Field>
          </Card>
            {nextBtn("details")}
          </div>
          <div id="step-details" className="scroll-mt-44 space-y-5">

          <Card step="details" title={w ? `Names · ${w.pre[0]}` : wedding ? "The couple · वर-वधू" : "Birthday person · जिनका जन्मदिन है"}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={w ? `${w.a[1]} · ${w.a[0]}` : wedding ? "Bride's name · दुल्हन" : "Name · नाम"}><input className={`${box} min-h-12`} {...text("nameA", LIMITS.name)} /></Field>
              {wedding ? (
                <Field label={w ? `${w.b[1]} · ${w.b[0]}` : "Groom's name · दूल्हा"}><input className={`${box} min-h-12`} {...text("nameB", LIMITS.name)} /></Field>
              ) : cur.occasion === "birthday" && (
                <Field label="Turning (age)" hint="(optional)"><input className={`${box} min-h-12`} inputMode="numeric" {...text("age", LIMITS.age)} onChange={(e) => change({ age: e.target.value.replace(/\D/g, "") }, true)} /></Field>
              )}
            </div>
            {t.cover === "parcel" && (
              <Field label="Due month · कब आ रहा है" hint="(optional, e.g. June 2027 — month only, no boy/girl guess)"><input className={`${box} min-h-12`} placeholder="June 2027" {...text("dueMonth", LIMITS.dueMonth)} data-testid="builder-due" /></Field>
            )}
            {isWedding && (
              <div className="grid gap-4 sm:grid-cols-2">
                {([["A", "Bride's parents", "parentsA", "photoA"], ["B", "Groom's parents", "parentsB", "photoB"]] as const).map(([k, l, pk, ph]) => (
                  <div key={k} className="space-y-2">
                    <Field label={l} hint="(shown under the portrait)"><input className={`${box} min-h-12`} {...text(pk, LIMITS.parents)} data-testid={`builder-${pk}`} /></Field>
                    <div className="flex items-center gap-3">
                      <div className="grid h-16 w-12 shrink-0 place-items-center overflow-hidden rounded-t-full border border-white/20 bg-white/[0.05]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {cur[ph] ? <img src={img(cur[ph])} alt="" className="h-full w-full object-cover" /> : <span aria-hidden>📷</span>}
                      </div>
                      <label className={`${small} ${can.photos ? "cursor-pointer" : "pointer-events-none opacity-40"} bg-white/10`}>
                        {cur[ph] ? "Change" : can.photos ? `${k === "A" ? "Bride" : "Groom"} photo` : "🔒 Photo (Premium)"}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={photoBusy || !can.photos} data-testid={`builder-${ph}`}
                          onChange={(e) => { void pickPhoto(e.target.files?.[0], (url) => ({ [ph]: url }) as Partial<Invitation>); e.target.value = ""; }} />
                      </label>
                      {cur[ph] && <button type="button" className={small} onClick={() => change({ [ph]: "" } as Partial<Invitation>)}>Remove</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Field label="Families / hosts · परिवार" hint="(one per line)"><textarea rows={3} className={`${box} py-3`} {...text("hosts", LIMITS.hosts)} /></Field>
            <Field label="Invitation message · संदेश"><textarea rows={3} className={`${box} py-3`} {...text("message", LIMITS.message)} /></Field>
          </Card>

          <Card step="details" title="Main date · मुख्य तारीख़">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Date"><input type="date" className={`${box} min-h-12 [color-scheme:dark]`} value={cur.date} onChange={(e) => change({ date: e.target.value })} /></Field>
              <Field label="Time"><input type="time" className={`${box} min-h-12 [color-scheme:dark]`} value={cur.time} onChange={(e) => change({ time: e.target.value })} /></Field>
            </div>
          </Card>

          <Card step="details" title={wedding ? "Functions · रस्में" : "Plan for the day"}>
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
                    <span className="col-span-2 -mb-1 text-tiny text-white/60">Ends at (optional)</span>
                    <input aria-label={`Function ${i + 1} end time`} type="time" className={`${box} col-span-2 min-h-11 [color-scheme:dark] sm:col-span-1`} value={e.endTime ?? ""} onChange={(ev) => setEvent(i, { endTime: ev.target.value }, false)} />
                    <span className="hidden sm:block" />
                    <input aria-label={`Function ${i + 1} place`} className={`${box} min-h-11`} value={e.place} maxLength={LIMITS.place} onChange={(ev) => setEvent(i, { place: ev.target.value })} placeholder="Place" />
                    <input aria-label={`Function ${i + 1} dress code`} className={`${box} min-h-11`} value={e.dress} maxLength={LIMITS.dress} onChange={(ev) => setEvent(i, { dress: ev.target.value })} placeholder="Dress code" />
                    <textarea aria-label={`Function ${i + 1} description`} rows={2} className={`${box} col-span-2 py-2`} value={e.about ?? ""} maxLength={LIMITS.about} onChange={(ev) => setEvent(i, { about: ev.target.value })} placeholder="A short description (optional)" />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {e.photo && <img src={img(e.photo)} alt="" className="h-11 w-16 rounded-lg object-cover" />}
                    <label className={`${small} ${can.photos ? "cursor-pointer" : "pointer-events-none opacity-40"}`}>
                      {e.photo ? "Change photo" : can.photos ? "📷 Function photo" : "🔒 Photo (Premium)"}
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Function ${i + 1} photo`} disabled={photoBusy || !can.photos}
                        onChange={(ev) => { void pickPhoto(ev.target.files?.[0], (url) => ({ events: cur.events.map((x, j) => (j === i ? { ...x, photo: url } : x)) })); ev.target.value = ""; }} />
                    </label>
                    {e.photo && <button type="button" className={small} onClick={() => setEvent(i, { photo: "" }, false)}>Remove photo</button>}
                  </div>
                  <div className="mt-2 flex justify-end gap-2">
                    <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${e.name || "function"} up`}>↑</button>
                    <button type="button" className={small} disabled={i === cur.events.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${e.name || "function"} down`}>↓</button>
                    <button type="button" className={`${small} text-[#ffd0da]`} onClick={() => change({ events: cur.events.filter((_, j) => j !== i) })} aria-label={`Remove ${e.name || "function"}`}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
            {cur.events.length >= can.maxEvents && cur.events.length < MAX_EVENTS ? (
              <p className="text-small text-[#f3e2b3]" data-testid="builder-events-locked">🔒 {PACKAGES[pkg].name} includes {can.maxEvents} function. Premium includes up to {MAX_EVENTS}.</p>
            ) : cur.events.length < MAX_EVENTS ? (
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

          <Card step="details" title="Venue · स्थान">
            <Field label="Venue name"><input className={`${box} min-h-12`} {...text("venueName", LIMITS.venue)} /></Field>
            <Field label="Full address"><textarea rows={2} className={`${box} py-3`} {...text("venueAddress", LIMITS.address)} /></Field>
            <Field label="Map link" hint="(optional, from Google Maps → Share)">
              <input className={`${box} min-h-12`} inputMode="url" placeholder="https://maps.app.goo.gl/…" {...text("mapLink", LIMITS.map)} />
            </Field>
            {mapBad && <p role="alert" className="text-small text-[#ffd0da]">That doesn&apos;t look like a web link. Directions will use the address instead.</p>}
          </Card>

          <Card step="details" title="Closing · आख़िरी पंक्ति">
            <Field label="Closing line"><input className={`${box} min-h-12`} {...text("closing", LIMITS.closing)} /></Field>
            <Field label="Signed by"><input className={`${box} min-h-12`} {...text("signOff", LIMITS.signOff)} /></Field>
          </Card>

          <Card step="details" title={wedding ? "Photos & our story · तस्वीरें" : "Photos & memories · तस्वीरें"} locked={lockFor((c) => c.photos)}>
            <p className="-mt-2 mb-4 text-tiny text-white/65">Photos are made small (under 200 KB) on this phone. In the demo they stay on this phone only.</p>
            <Field label={wedding ? "Couple photo · जोड़ी की तस्वीर" : "Main photo · मुख्य तस्वीर"} hint="(shown in the arch)">
              <div className="flex items-center gap-3">
                <div className="grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-t-full border border-white/20 bg-white/[0.05]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {cur.coverPhoto ? <img src={img(cur.coverPhoto)} alt="" className="h-full w-full object-cover" /> : <span aria-hidden className="text-2xl">📷</span>}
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
            <p className="mb-2 mt-5 text-small font-semibold text-white/85">{w ? `${w.story[1]} · ${w.story[0]}` : wedding ? "Our story · हमारी कहानी" : "Memories · यादें"} <span className="font-normal text-white/60">(up to {MAX_STORY} photos)</span></p>
            <ul className="space-y-3" data-testid="builder-story">
              {story.map((x, i) => (
                <li key={x.id} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3" data-testid="builder-story-item">
                  <label className="relative grid h-24 w-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-lg border border-dashed border-white/25 bg-white/[0.05] text-center text-tiny text-white/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.photo ? <img src={img(x.photo)} alt="" className="h-full w-full object-cover" /> : <span>📷<br />Add photo</span>}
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

          <Card step="details" title="Family · परिवार" locked={lockFor((c) => c.extras)}>
            <p className="-mt-2 mb-4 text-tiny text-white/65">Guests tap a side to see who is who. Leave a list empty to hide it.</p>
            {(wedding ? (["familyA", "familyB"] as const) : (["familyA"] as const)).map((k) => {
              const list: FamilyMember[] = cur[k] ?? [];
              const set = (next: FamilyMember[], group = false) => change({ [k]: next } as Partial<Invitation>, group);
              const label = w ? (k === "familyA" ? `${w.famA[1]} · ${w.famA[0]}` : `${w.famB[1]} · ${w.famB[0]}`) : !wedding ? "Family" : k === "familyA" ? `${cur.nameA || "Bride"}'s side · लड़की वाले` : `${cur.nameB || "Groom"}'s side · लड़के वाले`;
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

          <Card step="details" title="Photo gallery · तस्वीरें" locked={lockFor((c) => c.gallery > 0)}>
            <p className="-mt-2 mb-2 text-tiny text-white/65">Up to {Math.max(can.gallery, 6)} photos{can.gallery < MAX_GALLERY ? ` (Luxury: up to ${MAX_GALLERY})` : ""}. Each is made under 200 KB.</p>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" data-testid="builder-gallery">
              {gallery.map((x, i) => (
                <li key={x.id} className="relative" data-testid="builder-gallery-item">
                  <label className="grid aspect-square cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-white/25 bg-white/[0.05] text-center text-tiny text-white/70">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {x.photo ? <img src={img(x.photo)} alt="" className="h-full w-full object-cover" /> : <span>📷<br />{x.caption || "Add"}</span>}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Gallery photo ${i + 1}`} disabled={photoBusy}
                      onChange={(e) => { void pickPhoto(e.target.files?.[0], (url) => ({ gallery: gallery.map((y, j) => (j === i ? { ...y, photo: url } : y)) })); e.target.value = ""; }} />
                  </label>
                  <button type="button" className="absolute right-1 top-1 grid size-11 place-items-center rounded-full bg-black/70 text-tiny" onClick={() => change({ gallery: gallery.filter((_, j) => j !== i) })} aria-label={`Remove gallery photo ${i + 1}`}>✕</button>
                </li>
              ))}
            </ul>
            {gallery.length < Math.max(can.gallery, 1) && (
              <button type="button" className={small} onClick={() => change({ gallery: [...gallery, { id: newId("gl"), photo: "", year: "", caption: "" }] })} data-testid="builder-gallery-add">+ Add a photo</button>
            )}
          </Card>
            {nextBtn("look")}
          </div>
          <div id="step-look" className="scroll-mt-44 space-y-5">
          <Card step="look" title="Appearance · रूप-रंग">
            {t.palettes && t.palettes.length > 1 && (
              <div>
                <p className="text-small font-semibold">Colours · रंग {!can.palettes && <span className="font-normal text-[#f3e2b3]">🔒 more colours in Premium</span>}</p>
                <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Colours">
                  {t.palettes.map((x, i) => {
                    const on = (cur.palette ?? t.palettes![0].id) === x.id;
                    return (
                      <button key={x.id} type="button" role="radio" aria-checked={on} disabled={i > 0 && !can.palettes} onClick={() => change({ palette: i === 0 ? undefined : x.id })} data-testid="builder-palette"
                        className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3 text-small disabled:opacity-40 ${on ? "border-white bg-white/15" : "border-white/15"}`}>
                        <span aria-hidden className="flex">{[x.palette.bg, x.palette.accent, x.palette.gold].map((c) => <i key={c} className="-ml-1 block size-4 rounded-full border border-white/40 first:ml-0" style={{ background: c }} />)}</span>
                        {x.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <Field label="Language · भाषा">
              <select className={`${box} min-h-12 [&>option]:bg-navy`} value={cur.lang ?? "both"} onChange={(e) => change({ lang: e.target.value as Invitation["lang"] })} data-testid="builder-lang">
                <option value="both">Hindi + English (bilingual)</option>
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </Field>
            {!BOOK_COVERS.includes(t.cover) && (
            <Field label="Opening animation" hint={can.openings ? "" : "(🔒 Luxury)"}>
              <select className={`${box} min-h-12 [&>option]:bg-navy`} disabled={!can.openings} value={cur.opening ?? ""} onChange={(e) => change({ opening: (e.target.value || undefined) as CoverId | undefined })} data-testid="builder-opening">
                <option value="">The design&apos;s own ({OPENINGS.find(([c]) => c === t.cover)?.[1] ?? t.cover})</option>
                {OPENINGS.filter(([c]) => c !== t.cover && TEMPLATES.some((x) => x.cover === c && x.occasion === cur.occasion)).map(([c, l]) => <option key={c} value={c}>{l}</option>)}
              </select>
            </Field>
            )}
            <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-2">
              <span>
                <span className="block font-semibold">🎵 Background music · संगीत</span>
                <span className="block text-tiny text-white/65">{MUSIC[tuneOf(cur.music, t.music)].en} · <span lang="hi">{MUSIC[tuneOf(cur.music, t.music)].hi}</span> — plays when a guest opens the invitation</span>
              </span>
              <input type="checkbox" className="size-6 shrink-0 accent-[#fe8f02]" checked={can.music && !cur.musicOff} disabled={!can.music} onChange={(e) => change({ musicOff: !e.target.checked })} data-testid="builder-music" />
            </label>
            {!can.music && <p className="text-tiny text-[#f3e2b3]">🔒 Music is included in Premium.</p>}
            {can.music && !cur.musicOff && (
              <Field label="Tune · धुन" hint="(licensed tracks only)">
                <span className="flex gap-2">
                  <select className={`${box} min-h-12 min-w-0 flex-1 [&>option]:bg-navy [&>optgroup]:bg-navy`} value={tuneOf(cur.music, t.music)}
                    onChange={(e) => { stopPreview.current?.(); change({ music: e.target.value as MusicId }); }} data-testid="builder-tune">
                    {([["For this occasion · इस मौके के लिए", true], ["More tunes · और धुनें", false]] as const).map(([label, fits]) => (
                      <optgroup key={label} label={label}>
                        {(Object.keys(MUSIC) as MusicId[]).filter((m) => MUSIC[m].for.includes(cur.occasion) === fits).map((m) => <option key={m} value={m}>{MUSIC[m].en} · {MUSIC[m].hi}</option>)}
                      </optgroup>
                    ))}
                  </select>
                  <button type="button" aria-pressed={listening} data-testid="builder-tune-listen"
                    className="min-h-12 shrink-0 rounded-2xl border border-white/25 px-3 text-small font-bold text-white hover:bg-white/10"
                    onClick={(e) => {
                      e.preventDefault();
                      if (listening) return stopPreview.current?.();
                      setListening(true);
                      stopPreview.current = previewTune(tuneOf(cur.music, t.music), () => { setListening(false); stopPreview.current = null; });
                    }}>{listening ? "■ रोकें" : "▶ सुनें"}</button>
                </span>
              </Field>
            )}
          </Card>
            {nextBtn("preview")}
          </div>
          <section id="step-publish" className="scroll-mt-44 rounded-3xl border border-[#ffb36b]/30 bg-gradient-to-br from-[#ff4f8f]/10 to-transparent p-4 sm:p-5" aria-labelledby="pub-h" data-testid="builder-step-publish-card">
            <p className="text-tiny font-bold uppercase tracking-[0.18em] text-[#ffb36b]">Step 5 · Publish</p>
            <h2 id="pub-h" className="mt-0.5 font-display text-heading font-bold">Save and publish · सहेजें और प्रकाशित करें</h2>
            <ul className="mt-3 space-y-1.5 text-small" aria-label="Ready to publish?">
              {ready.map((r) => (
                <li key={r.label} className={r.ok ? "text-white/85" : "text-[#ffd0da]"} data-ok={r.ok ? "true" : undefined}>{r.ok ? "✓" : "•"} {r.label}{r.ok ? "" : " — please fill this in"}</li>
              ))}
              <li className="text-white/85">Package: {PACKAGES[pkg].name}</li>
            </ul>
            <p className="mt-3 text-tiny text-white/70">
              {!pub ? "Your draft is private. Publishing gives you one link to share." : unpublished ? "You have changes guests can't see yet. Publishing updates the same link: guests never need a new one." : "Guests see your latest version. The link stays the same after every change."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={small} onClick={() => flush()} data-testid="builder-save-step">Save draft</button>
              {pub && <button type="button" className={small} onClick={() => void openPanel()} data-testid="builder-share-step">Share link</button>}
              <button type="button" onClick={() => void doPublish()} disabled={publishing} aria-busy={publishing} data-testid="builder-publish-step"
                className="ml-auto inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 text-small font-extrabold text-navy">
                {publishing ? "Publishing…" : pub ? (unpublished ? "Publish changes" : "Published ✓") : "Publish"}
              </button>
            </div>
          </section>
        </form>

        <aside id="builder-preview-pane" className={`scroll-mt-44 ${tab === "preview" ? "" : "hidden lg:block"}`} aria-label="Live preview">
          <div className="lg:sticky lg:top-28">
            <div className="mx-auto mb-3 flex max-w-[380px] gap-1 rounded-full bg-white/[0.06] p-1" role="tablist" aria-label="Preview size">
              {(Object.keys(DEVICES) as Device[]).map((d) => (
                <button key={d} type="button" role="tab" aria-selected={device === d} onClick={() => setDevice(d)} data-testid={`device-${d}`}
                  className={`min-h-11 flex-1 rounded-full text-tiny font-bold ${device === d ? "bg-white text-navy" : "text-white/75"}`}>{DEVICES[d].label}</button>
              ))}
            </div>
            <DeviceFrame device={device}>
              <InvitationRenderer key={`${cur.template}-${cur.opening ?? ""}-${replay}`} inv={shown ?? cur} mode="embedded" />
            </DeviceFrame>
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
          <button type="button" className={`${small} hidden whitespace-nowrap sm:inline-flex`} onClick={async () => {
            if (!inCloud) { const c = duplicateDraft(cur.id); if (c) router.push(`/studio/edit/?id=${c.id}`); return; }
            // Photos stay with the original (each invitation has its own photo folder).
            const c = await cloud.createInvitation(cur.template, cloud.withMedia(cur, {}));
            if (c.ok) router.push(`/studio/edit/?id=${c.value.inv.id}`); else setSaveErr(c.error);
          }}>Duplicate</button>
          <button type="button" className={`${small} whitespace-nowrap`} onClick={() => flush()} data-testid="builder-save">Save</button>
          <Link href={`/studio/view/?id=${cur.id}`} onClick={() => flush()} className={`${small} ml-auto whitespace-nowrap`} data-testid="builder-preview-link">Preview ▶</Link>
          {pub && <button type="button" className={`${small} whitespace-nowrap`} onClick={() => void openPanel()} data-testid="builder-share">Share</button>}
          <button type="button" onClick={() => void doPublish()} data-testid="builder-publish" disabled={publishing} aria-busy={publishing}
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 text-small font-extrabold text-navy">
            {publishing ? "Publishing…" : pub ? (unpublished ? "Publish changes" : "Published ✓") : "Publish"}
          </button>
        </div>
      </div>
      {confirmLoss && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="loss-h" data-testid="builder-loss">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-navy p-5">
            <h2 id="loss-h" className="font-display text-heading font-bold">Not in {PACKAGES[pkg].name}</h2>
            <p className="mt-2 text-small text-white/80">These will be left out of the published invitation: <b>{confirmLoss.join(", ")}</b>. They stay in your draft.</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className={`${small} flex-1`} onClick={() => setConfirmLoss(null)}>Cancel</button>
              <button type="button" className="min-h-11 flex-1 rounded-full bg-orange px-4 text-small font-extrabold text-navy" onClick={() => void doPublish(true)} data-testid="builder-loss-ok">Publish anyway</button>
            </div>
          </div>
        </div>
      )}
      {panel && pub && (
        <SharePanel inv={cur} pub={pub} pkg={pkg} message={pubMsg} onClose={() => { setPanel(false); setPubMsg(""); }}
          cloud={inCloud ? {
            replies: cloudReplies,
            restore: async (v) => {
              const r = await cloud.restoreVersion(cur.id, v);
              if (!r.ok) return r.error;
              const row = await cloud.loadOne(cur.id);
              if (!row.ok || !row.value) return "Restored, but please reload the page.";
              const info = await cloud.publishedInfo(row.value);
              seen.current = row.value.seen; pending.current = null; fresh.current = true;
              setInv(row.value.inv); setDirty(false);
              if (info.ok && info.value) setPub(info.value);
              setPubMsg("Version restored. The link now shows it, and your draft matches it.");
              return "";
            },
            passes,
            unpublish: async () => {
              const r = await cloud.unpublishInvitation(cur.id);
              if (!r.ok) return r.error;
              setPub(undefined); setPanel(false); setPubMsg(""); setDirty(true);
              return "";
            },
          } : undefined}
          onRestored={(p, content) => { setPub(p); setInv(content); setPubMsg(`Version restored. The link now shows it, and your draft matches it.`); }} />
      )}
    </div>
  );
}
