"use client";

import { useRef, useState } from "react";
import { download, guestsZip, makeFile, shareInvite } from "@/lib/biz/export";
import { inviteNumber, LIMITS, MAX_GUESTS, type Problem } from "@/lib/biz/format";
import { addGuests, hasGaps, parseGuestList, removeGuest, renumber, updateGuest } from "@/lib/biz/guests";
import { kb } from "@/lib/biz/photo";
import type { Img } from "@/lib/biz/paint";
import { whoFor } from "@/lib/biz/render";
import type { BizInvite, Corner, Recipient } from "@/lib/biz/types";
import { Choice } from "./Fields";
import type { Change } from "./Panels";

// Numbers and guests: one design, many personalised copies. Every guest keeps their number for good.
// Sharing only says what DILO can know: the share menu opened. Never "sent" or "delivered".

const FORMATS = ["INVITE NO. {n}", "No. {n}", "VIP PASS {n}", "निमंत्रण क्रमांक {n}"];
const CORNERS: { id: Corner; name: string }[] = [
  { id: "top-left", name: "Top left" }, { id: "top-right", name: "Top right" }, { id: "bottom-left", name: "Bottom left" }, { id: "bottom-right", name: "Bottom right" },
];
const input = "mt-1 block w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-[1rem] text-white placeholder:text-white/35 focus:border-[#ffb36b] focus:outline-none";
const chip = "inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold disabled:opacity-40";
/** Row buttons: four fit on one line of a 360px phone. */
const rowBtn = "inline-flex min-h-11 items-center rounded-full border border-white/15 px-3 text-small font-semibold disabled:opacity-40";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function GuestsPanel({ inv, change, images, problems, guestId, onView, onLog }: {
  inv: BizInvite; change: Change; images: Map<string, Img>; problems: Problem[]; guestId: string | null; onView: (id: string | null) => void;
  /** Adds a line to the invitation's history without changing it (e.g. a download). */
  onLog: (what: string) => void;
}) {
  const [one, setOne] = useState("");
  const [paste, setPaste] = useState("");
  const [result, setResult] = useState("");
  const [filter, setFilter] = useState<"all" | "unshared">("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState("");
  const [askRemove, setAskRemove] = useState("");
  const [askRenumber, setAskRenumber] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [zipState, setZipState] = useState<{ done: number; total: number } | null>(null);
  const [zipNote, setZipNote] = useState("");
  const stop = useRef({ cancelled: false });

  const n = inv.numbering;
  const setNum = (patch: Partial<BizInvite["numbering"]>, what: string, group = "") => change((c) => ({ ...c, numbering: { ...c.numbering, ...patch } }), group, what);
  const blocked = problems.length > 0;
  const full = inv.recipients.length >= MAX_GUESTS;

  function add(list: { name: string; message?: string }[], how: string) {
    if (!list.length) { setResult("Type at least one name."); return; }
    const before = inv.recipients.length;
    const room = MAX_GUESTS - before;
    change((c) => addGuests(c, list).inv, "", how);
    const added = Math.min(room, list.length), skipped = list.length - added;
    setResult(`Added ${added} guest${added === 1 ? "" : "s"}.${skipped ? ` ${skipped} not added: one invitation can have up to ${MAX_GUESTS} guests.` : ""}`);
  }

  async function share(r: Recipient, index: number) {
    setBusy(r.id);
    setNotes((x) => ({ ...x, [r.id]: "" }));
    try {
      const who = whoFor(inv, index);
      const file = await makeFile("jpg", inv, images, who);
      const out = await shareInvite(file, `${inv.event.title}${who.name ? ` · for ${who.name}` : ""}`);
      if (out === "cancelled") { setNotes((x) => ({ ...x, [r.id]: "Sharing was cancelled. Nothing was sent." })); return; }
      change((c) => updateGuest(c, r.id, { sharedAt: new Date().toISOString() }), "", `Share opened for ${who.name || "a guest"}`);
      setNotes((x) => ({ ...x, [r.id]: out === "shared"
        ? "The share menu opened. DILO can't see whether the message was sent."
        : "The picture was saved and WhatsApp opened: attach the picture from your downloads." }));
    } catch (e) {
      setNotes((x) => ({ ...x, [r.id]: (e as Error)?.message || "Something went wrong. Please try again." }));
    } finally { setBusy(""); }
  }

  async function zipAll() {
    stop.current = { cancelled: false };
    setZipNote(""); setZipState({ done: 0, total: inv.recipients.length });
    try {
      const file = await guestsZip(inv, images, (done, total) => setZipState({ done, total }), stop.current);
      if (!file) { setZipNote("Stopped. Nothing was saved."); return; }
      download(file);
      setZipNote(`Saved ${inv.recipients.length} invitations in one ZIP file (${kb(file.size)}): ${file.name}`);
      onLog(`Downloaded all ${inv.recipients.length} guest invitations`);
    } catch (e) {
      setZipNote((e as Error)?.message || "The ZIP file could not be made. Please try again.");
    } finally { setZipState(null); }
  }

  const err = (i: number) => problems.find((p) => p.field.startsWith(`recipients.${i}.`))?.message;
  const shown = inv.recipients.map((r, i) => ({ r, i }))
    .filter(({ r }) => filter === "all" || !r.sharedAt)
    .filter(({ r }) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const opened = inv.recipients.filter((r) => r.sharedAt).length;

  return (
    <div className="space-y-6">
      {/* Numbers */}
      <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4" data-testid="num-section">
        <h3 className="font-display font-bold">Invitation numbers · क्रमांक</h3>
        <label className="mt-3 flex min-h-11 items-center gap-3 text-small font-semibold">
          <input type="checkbox" checked={n.on} onChange={(e) => setNum({ on: e.target.checked }, e.target.checked ? "Turned numbering on" : "Turned numbering off")} className="h-5 w-5 accent-[#ffb36b]" data-testid="num-on" />
          <span>Put a number on each invitation <span className="font-normal text-white/55">(for entry passes and seating)</span></span>
        </label>
        {n.on && (
          <div className="mt-3 space-y-4">
            <div>
              <p className="text-small font-semibold">Wording</p>
              <div className="mt-2"><Choice label="Number wording" testId="num-fmt" value={FORMATS.includes(n.format) ? n.format : ("" as string)} onPick={(v) => setNum({ format: v }, "Changed the number wording")}
                options={FORMATS.map((f) => ({ id: f, name: f.replace("{n}", "001") }))} /></div>
              <label className="mt-3 block text-small font-semibold" htmlFor="num-format">Or your own wording <span className="font-normal text-white/55">· put {"{n}"} where the number goes</span></label>
              <input id="num-format" className={input} value={n.format} maxLength={LIMITS.numberFormat} data-testid="num-format"
                onChange={(e) => setNum({ format: e.target.value }, "Changed the number wording", "num-format")} />
              {!n.format.includes("{n}") && <p className="mt-1 text-tiny text-[#ffd0da]">Without {"{n}"}, the number is added as “INVITE NO. 001”.</p>}
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <label className="block text-small font-semibold" htmlFor="num-start">First number
                <input id="num-start" type="number" inputMode="numeric" min={0} max={99999} value={n.start} data-testid="num-start" className={`${input} w-32`}
                  onChange={(e) => setNum({ start: Math.max(0, Math.min(99999, Math.round(Number(e.target.value) || 0))) }, "Changed the first number", "num-start")} />
              </label>
              <p className="pb-3 text-small text-white/70" data-testid="num-example">Main card: <b>{inviteNumber(inv, 0)}</b>{inv.recipients.length > 0 && <> · last guest: <b>{inviteNumber(inv, Math.max(...inv.recipients.map((r) => r.seq)) - 1)}</b></>}</p>
            </div>
            <div>
              <p className="text-small font-semibold">Corner</p>
              <div className="mt-2"><Choice label="Number corner" testId="num-pos" value={n.position} onPick={(v) => setNum({ position: v }, "Moved the number")} options={CORNERS} /></div>
            </div>
          </div>
        )}
      </section>

      {/* Guests */}
      <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4" data-testid="guest-section">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display font-bold">Guests · मेहमान</h3>
          <p className="text-tiny text-white/60" data-testid="guest-count">{inv.recipients.length} of {MAX_GUESTS}{opened > 0 && ` · share opened for ${opened}`}</p>
        </div>
        <p className="mt-1 text-small text-white/70">Each guest gets their own copy of this design, with their name{n.on ? " and number" : ""}. Everything else stays the same.
          <span className="block text-tiny text-white/50" lang="hi">हर मेहमान के लिए उसके नाम वाला अलग कार्ड।</span></p>

        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const g = parseGuestList(one); if (g.length) { add(g.slice(0, 1), `Added ${g[0].name}`); setOne(""); } }}>
          <label className="sr-only" htmlFor="guest-name">Guest name</label>
          <input id="guest-name" className={`${input} mt-0 flex-1`} value={one} onChange={(e) => setOne(e.target.value)} maxLength={LIMITS.name} placeholder="Guest name, e.g. Mr. Arjun Mehta" disabled={full} data-testid="guest-name" />
          <button type="submit" disabled={full || !one.trim()} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-orange px-5 text-small font-extrabold text-navy disabled:opacity-40" data-testid="guest-add">Add</button>
        </form>
        <details className="mt-3 rounded-2xl border border-white/10 p-3">
          <summary className="min-h-11 cursor-pointer content-center text-small font-semibold" data-testid="guest-paste-open">Add many at once</summary>
          <label className="mt-2 block text-tiny text-white/65" htmlFor="guest-paste">One guest per line. To add a personal line, write it after a | sign: <i>Mr. Arjun Mehta | Looking forward to seeing you</i></label>
          <textarea id="guest-paste" rows={5} className={`${input} resize-y`} value={paste} onChange={(e) => setPaste(e.target.value)} disabled={full} data-testid="guest-paste" placeholder={"Mr. Arjun Mehta\nMs. Kavya Iyer\nश्री राजेश शर्मा"} />
          <button type="button" disabled={full || !paste.trim()} onClick={() => { add(parseGuestList(paste), "Added guests from a list"); setPaste(""); }} className={`${chip} mt-2 bg-white/10`} data-testid="guest-paste-add">Add these guests</button>
        </details>
        {result && <p role="status" className="mt-2 text-small text-white/80" data-testid="guest-result">{result}</p>}

        {inv.recipients.length > 0 && (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Choice label="Show guests" testId="guest-filter" value={filter} onPick={setFilter} options={[{ id: "all", name: `All (${inv.recipients.length})` }, { id: "unshared", name: `Not shared yet (${inv.recipients.length - opened})` }]} />
              {inv.recipients.length > 8 && (
                <input type="search" aria-label="Find a guest" placeholder="Find a guest" value={q} onChange={(e) => setQ(e.target.value)} className={`${input} mt-0 w-full sm:w-48`} data-testid="guest-search" />
              )}
            </div>

            <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10" data-testid="guest-list">
              <li className={`flex min-h-14 items-center gap-3 px-3 py-2 ${guestId === null ? "bg-[#ffb36b]/10" : ""}`}>
                <span className="min-w-0 flex-1 text-small"><b>Main card</b> <span className="text-white/60">· {inv.recipient.name || "no guest name"}</span></span>
                <button type="button" className={chip} aria-pressed={guestId === null} onClick={() => onView(null)} data-testid="guest-view-main">View</button>
              </li>
              {shown.map(({ r, i }) => {
                const who = whoFor(inv, i);
                return (
                  <li key={r.id} className={`px-3 py-2 ${guestId === r.id ? "bg-[#ffb36b]/10" : ""}`} data-testid="guest-row" data-guest={r.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-white/20 px-2 py-0.5 text-tiny font-bold tabular-nums text-white/80" data-testid="guest-number">{who.number || `#${r.seq}`}</span>
                      <span className="min-w-0 flex-1 truncate font-semibold" data-testid="guest-row-name">{r.name}</span>
                      {r.sharedAt && <span className="text-tiny text-[#9be7b8]" data-testid="guest-shared" title="DILO can't see whether it was sent">Share opened · {day(r.sharedAt)}</span>}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button type="button" className={rowBtn} aria-pressed={guestId === r.id} onClick={() => onView(r.id)} data-testid="guest-view">View</button>
                      <button type="button" className={`${rowBtn} border-[#25d366]/40`} disabled={blocked || !!busy} onClick={() => void share(r, i)} data-testid="guest-share">{busy === r.id ? "Making…" : "Share"}</button>
                      <button type="button" className={rowBtn} onClick={() => setEditing(editing === r.id ? "" : r.id)} aria-expanded={editing === r.id} data-testid="guest-edit">Edit</button>
                      {askRemove !== r.id
                        ? <button type="button" className={`${rowBtn} border-transparent text-[#ffd0da]`} onClick={() => setAskRemove(r.id)} data-testid="guest-remove">Remove</button>
                        : <span role="alertdialog" aria-label={`Remove ${r.name}?`} className="flex flex-wrap items-center gap-2 text-small">
                            Remove {r.name}? Other guests keep their numbers.
                            <button type="button" className={rowBtn} onClick={() => setAskRemove("")}>Keep</button>
                            <button type="button" className={`${rowBtn} border-0 bg-[#ffb3a6] font-bold text-navy`} data-testid="guest-remove-ok"
                              onClick={() => { setAskRemove(""); if (guestId === r.id) onView(null); change((c) => removeGuest(c, r.id), "", `Removed ${r.name}`); }}>Remove</button>
                          </span>}
                    </div>
                    {editing === r.id && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="guest-editor">
                        <label className="block text-small font-semibold">Name
                          <input className={input} value={r.name} maxLength={LIMITS.name} data-testid="guest-edit-name" onChange={(e) => change((c) => updateGuest(c, r.id, { name: e.target.value }), `g-name-${r.id}`, "Edited a guest")} />
                        </label>
                        <label className="block text-small font-semibold">Greeting <span className="font-normal text-white/50">(empty = “{inv.recipient.greeting || "Dear"}”)</span>
                          <input className={input} value={r.greeting ?? ""} maxLength={LIMITS.greeting} data-testid="guest-edit-greeting" onChange={(e) => change((c) => updateGuest(c, r.id, { greeting: e.target.value }), `g-greet-${r.id}`, "Edited a guest")} />
                        </label>
                        <label className="block text-small font-semibold sm:col-span-2">Personal message <span className="font-normal text-white/50">(empty = the main card&apos;s message)</span>
                          <textarea rows={2} className={`${input} resize-y`} value={r.message ?? ""} maxLength={LIMITS.message} data-testid="guest-edit-message" onChange={(e) => change((c) => updateGuest(c, r.id, { message: e.target.value }), `g-msg-${r.id}`, "Edited a guest")} />
                        </label>
                        {n.on && (
                          <label className="block text-small font-semibold">Own number <span className="font-normal text-white/50">(empty = {String(n.start + r.seq - 1).padStart(3, "0")})</span>
                            <input className={input} value={r.number ?? ""} maxLength={LIMITS.manual} data-testid="guest-edit-number" onChange={(e) => change((c) => updateGuest(c, r.id, { number: e.target.value }), `g-num-${r.id}`, "Edited a guest")} />
                          </label>
                        )}
                        {r.sharedAt && (
                          <button type="button" className={`${chip} self-end`} onClick={() => change((c) => updateGuest(c, r.id, { sharedAt: undefined }), "", "Marked as not shared")} data-testid="guest-unshare">Mark as not shared yet</button>
                        )}
                      </div>
                    )}
                    {err(i) && <p role="alert" className="mt-2 text-small text-[#ffd0da]">{err(i)}</p>}
                    {notes[r.id] && <p role="status" className="mt-2 text-small text-white/75" data-testid="guest-note">{notes[r.id]}</p>}
                  </li>
                );
              })}
              {shown.length === 0 && <li className="px-3 py-4 text-small text-white/60">No guests match.</li>}
            </ul>

            <div className="mt-4 space-y-3">
              {zipState ? (
                <div role="status" data-testid="guest-zip-progress">
                  <p className="text-small">Making invitation {zipState.done} of {zipState.total} on your phone…</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-orange transition-all" style={{ width: `${(zipState.done / Math.max(1, zipState.total)) * 100}%` }} /></div>
                  <button type="button" className={`${chip} mt-2`} onClick={() => { stop.current.cancelled = true; }} data-testid="guest-zip-cancel">Stop</button>
                </div>
              ) : (
                <button type="button" disabled={blocked || !!busy} onClick={() => void zipAll()} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/[0.05] px-4 text-left disabled:opacity-50" data-testid="guest-zip">
                  <span><b className="font-display">Download all {inv.recipients.length} (ZIP)</b><span className="block text-tiny text-white/60">One JPG per guest, named with their number and name</span></span>
                  <span aria-hidden>↓</span>
                </button>
              )}
              {zipNote && <p role="status" className="text-small text-white/80" data-testid="guest-zip-note">{zipNote}</p>}
              {blocked && <p role="alert" className="text-small text-[#ffd0da]">{problems[0].message}</p>}
              {inv.numbering.on && hasGaps(inv) && (
                !askRenumber
                  ? <button type="button" className={chip} onClick={() => setAskRenumber(true)} data-testid="guest-renumber">Number guests 1 to {inv.recipients.length} again</button>
                  : <div role="alertdialog" aria-label="Renumber guests?" className="rounded-2xl border border-gold/30 bg-gold/10 p-3 text-small">
                      Some guests will get a new number. If you already shared their invitations, the numbers they have will no longer match.
                      <div className="mt-2 flex gap-2"><button type="button" className={chip} onClick={() => setAskRenumber(false)}>Cancel</button>
                        <button type="button" className={`${chip} border-0 bg-orange font-extrabold text-navy`} data-testid="guest-renumber-ok" onClick={() => { setAskRenumber(false); change((c) => renumber(c), "", "Renumbered the guests"); }}>Renumber</button></div>
                    </div>
              )}
              <p className="text-tiny text-white/50">“Share opened” means the share menu opened on this phone. DILO can&apos;t see whether a message was sent or read.</p>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
