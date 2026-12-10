"use client";

import { useEffect, useState } from "react";
import { PACKAGES, type PackageId } from "@/lib/invite/packages";
import {
  MAX_PASSES, MAX_SEATS, newPass, passPath, passReplyId, readPasses, savePasses,
  type GuestPass, type GuestReply, type Published,
} from "@/lib/invite/publish";
import type { Invitation } from "@/lib/invite/types";

// Guest Pass · मेहमान पास (host side, inside the share panel). Each family gets its own link with their name,
// only the functions they are invited to, and their seats. Only the host sees this list.
// Where the list lives: on this phone (demo, preview/) or in the account's database (live site, migration 0008).

const btn = "inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-white/15 px-4 text-small font-semibold";
const field = "mt-1 block min-h-11 w-full rounded-xl border border-white/20 bg-white/[0.06] px-3 text-body text-white";

/** Each action returns the new list, or an error to show. */
type Done = { ok: true; list: GuestPass[] } | { ok: false; error: string };
export type PassStore = {
  list: () => Promise<Done>;
  add: (names: string[], seats: number, events: string[], current: GuestPass[]) => Promise<Done>;
  setOff: (code: string, off: boolean, current: GuestPass[]) => Promise<Done>;
  remove: (code: string, current: GuestPass[]) => Promise<Done>;
};

/** Demo: the list is kept on this phone. */
export function localPassStore(slug: string): PassStore {
  const save = async (next: GuestPass[]): Promise<Done> => (savePasses(slug, next) ? { ok: true, list: next } : { ok: false, error: "This phone is out of space." });
  return {
    list: async () => ({ ok: true, list: readPasses(slug) }),
    add: (names, seats, events, current) => {
      const next = [...current];
      for (const n of names) next.push(newPass(slug, n, seats, events, next));
      return save(next);
    },
    setOff: (code, off, current) => save(current.map((x) => (x.code === code ? { ...x, off: off || undefined } : x))),
    remove: (code, current) => save(current.filter((x) => x.code !== code)),
  };
}

export function GuestPasses({ pub, pkg, title, store, replies }: { pub: Published; pkg: PackageId; title: string; store: PassStore; replies: GuestReply[] }) {
  const content: Invitation | undefined = pub.versions.find((v) => v.v === pub.current)?.content;
  const events = content?.events ?? [];
  const allowed = PACKAGES[pkg].can.passes;
  const [list, setList] = useState<GuestPass[]>([]);
  const [name, setName] = useState("");
  const [seats, setSeats] = useState(2);
  const [fns, setFns] = useState<string[]>(events.map((e) => e.id));
  const [bulk, setBulk] = useState("");
  const [origin, setOrigin] = useState("");
  const [msg, setMsg] = useState("");
  const [copied, setCopied] = useState("");
  const [ask, setAsk] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setOrigin(window.location.origin);
    if (!allowed) return;
    let live = true;
    void store.list().then((r) => { if (live) { if (r.ok) setList(r.list); else setMsg(r.error); } });
    return () => { live = false; };
  }, [store, allowed]);

  const run = async (job: Promise<Done>, note = "") => {
    setBusy(true);
    const r = await job;
    setBusy(false);
    if (!r.ok) { setMsg(r.error); return false; }
    setList(r.list); setMsg(note);
    return true;
  };
  const chosen = fns.length === events.length ? [] : fns; // all ticked = every function (also future ones)
  const add = (raw: string[]) => {
    const clean = raw.map((n) => n.trim()).filter(Boolean);
    if (!clean.length) { setMsg("Write the family's name."); return; }
    if (events.length && !fns.length) { setMsg("Tick at least one function."); return; }
    const room = MAX_PASSES - list.length;
    if (room <= 0) { setMsg(`Up to ${MAX_PASSES} families.`); return; }
    const names = clean.slice(0, room);
    void run(store.add(names, seats, chosen, list), names.length === 1 ? `Added ${names[0]}.` : `Added ${names.length} families.`)
      .then((ok) => { if (ok) { setName(""); setBulk(""); } });
  };
  const replyOf = (p: GuestPass) => replies.find((r) => r.id === passReplyId(p.code));
  const opened = list.filter((p) => p.openedAt).length;
  const replied = list.filter(replyOf).length;
  const url = (p: GuestPass) => `${origin}${passPath(pub.slug, p.code)}`;
  const fnNames = (p: GuestPass) => (p.events.length ? events.filter((e) => p.events.includes(e.id)).map((e) => e.name).join(", ") : "All functions");
  const status = (p: GuestPass) => {
    const r = replyOf(p);
    if (p.off) return { t: "Link off", c: "text-white/55" };
    if (r) return { t: r.answer === "yes" ? `Replied: coming (${r.guests})` : r.answer === "maybe" ? "Replied: maybe" : "Replied: can't come", c: "text-[#9be7b8]" };
    if (p.openedAt) return { t: "Opened", c: "text-[#f3e2b3]" };
    return { t: "Not opened", c: "text-white/65" };
  };

  return (
    <section className="mt-6" aria-labelledby="pass-h" data-testid="guest-pass">
      <h3 id="pass-h" className="font-display font-bold">Guest Pass · मेहमान पास</h3>
      <p className="mt-1 text-tiny text-white/65">Every family gets its own link: their name on the cover, only the functions you invite them to, and their seats.</p>
      {!allowed ? (
        <p className="mt-2 rounded-2xl border border-[#e8d6ac]/40 bg-[#e8d6ac]/10 px-3 py-2 text-small text-[#f3e2b3]" data-testid="pass-locked">🔒 Included in Premium and above. Change the package to use it.</p>
      ) : (
        <>
          <div className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <label className="block text-small font-semibold">Family name · परिवार का नाम
              <input className={field} value={name} maxLength={60} placeholder="e.g. Sharma family" onChange={(e) => { setName(e.target.value); setMsg(""); }} data-testid="pass-name" />
            </label>
            <div className="flex items-center justify-between gap-3">
              <span className="text-small font-semibold" id="pass-seats-l">Seats · कितने लोग</span>
              <div className="flex items-center gap-2" role="group" aria-labelledby="pass-seats-l">
                <button type="button" className={`${btn} w-11 px-0`} onClick={() => setSeats((s) => Math.max(1, s - 1))} disabled={seats <= 1} aria-label="One seat less">−</button>
                <output className="w-8 text-center font-bold" data-testid="pass-seats" aria-live="polite">{seats}</output>
                <button type="button" className={`${btn} w-11 px-0`} onClick={() => setSeats((s) => Math.min(MAX_SEATS, s + 1))} disabled={seats >= MAX_SEATS} aria-label="One seat more">+</button>
              </div>
            </div>
            {events.length > 1 && (
              <fieldset>
                <legend className="text-small font-semibold">Invited to · किन functions में</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {events.map((e) => {
                    const on = fns.includes(e.id);
                    return (
                      <label key={e.id} className={`${btn} cursor-pointer ${on ? "border-[#e8d6ac] bg-[#e8d6ac]/15" : ""}`}>
                        <input type="checkbox" className="sr-only" checked={on} data-testid="pass-fn"
                          onChange={() => setFns((f) => (on ? f.filter((x) => x !== e.id) : [...f, e.id]))} />
                        {on ? "✓ " : ""}{e.name || "Function"}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
            <button type="button" className="min-h-11 w-full rounded-full bg-orange px-4 text-small font-extrabold text-navy" onClick={() => add([name])} disabled={busy} data-testid="pass-add">{busy ? "Saving…" : "+ Add family"}</button>
            <details className="text-small">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold">Add many at once</summary>
              <label className="block text-tiny text-white/70">One family per line. Seats and functions above apply to all.
                <textarea className={`${field} py-2`} rows={4} value={bulk} onChange={(e) => setBulk(e.target.value)} data-testid="pass-bulk" />
              </label>
              <button type="button" className={`${btn} mt-2`} onClick={() => add(bulk.split("\n").slice(0, MAX_PASSES))} disabled={busy} data-testid="pass-bulk-add">Add all</button>
            </details>
            {msg && <p className="text-small text-[#f3e2b3]" role="status" data-testid="pass-msg">{msg}</p>}
          </div>

          {list.length > 0 && (
            <>
              <p className="mt-3 text-small" data-testid="pass-summary">{list.length} {list.length === 1 ? "family" : "families"} · {opened} opened · {replied} replied</p>
              <ul className="mt-2 space-y-2" data-testid="pass-list">
                {list.map((p) => {
                  const s = status(p);
                  return (
                    <li key={p.code} className={`rounded-2xl border border-white/10 px-3 py-2 text-small ${p.off ? "opacity-70" : ""}`} data-testid="pass-item">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                        <b>{p.name}</b>
                        <span className={`text-tiny font-semibold ${s.c}`} data-testid="pass-status">{s.t}</span>
                      </div>
                      <p className="text-tiny text-white/65">{p.seats} {p.seats === 1 ? "seat" : "seats"} · {fnNames(p)}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {!p.off && (
                          <>
                            <a className={`${btn} border-[#25d366] bg-[#25d366] font-bold text-[#08361b]`} data-testid="pass-wa" target="_blank" rel="noopener noreferrer"
                              href={`https://wa.me/?text=${encodeURIComponent(`Namaste ${p.name} 🙏\nYou're invited! ${title} 💌\n${url(p)}`)}`}>WhatsApp</a>
                            <button type="button" className={btn} data-testid="pass-copy"
                              onClick={() => navigator.clipboard?.writeText(url(p)).then(() => setCopied(p.code), () => setCopied(""))}>{copied === p.code ? "✓ Copied" : "Copy link"}</button>
                            <a className={btn} href={passPath(pub.slug, p.code)} target="_blank" rel="noopener" data-testid="pass-open">Open ↗</a>
                          </>
                        )}
                        <button type="button" className={btn} data-testid="pass-toggle" disabled={busy}
                          onClick={() => void run(store.setOff(p.code, !p.off, list), p.off ? `${p.name}'s link works again.` : `${p.name}'s link is off.`)}>
                          {p.off ? "Switch on" : "Switch off"}
                        </button>
                        {ask === p.code ? (
                          <button type="button" className={`${btn} border-[#ff9b8a] text-[#ffb3a6]`} data-testid="pass-remove-ok"
                            disabled={busy} onClick={() => { setAsk(""); void run(store.remove(p.code, list), `Removed ${p.name}.`); }}>Yes, remove</button>
                        ) : (
                          <button type="button" className={btn} onClick={() => setAsk(p.code)} data-testid="pass-remove">Remove</button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <p className="mt-2 text-tiny text-white/55">Only you see this list. A family never sees other families or functions they aren&apos;t invited to. The general link still works for everyone else.</p>
        </>
      )}
    </section>
  );
}
