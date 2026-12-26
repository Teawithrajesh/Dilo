"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useCloud, useOwner } from "@/components/biz/hooks";
import { Thumb } from "@/components/biz/Thumb";
import { categoryById } from "@/lib/biz/categories";
import { inviteNumber } from "@/lib/biz/format";
import { ACCOUNT_PHOTO_LIMIT, syncNow, syncSoon } from "@/lib/biz/cloud";
import { deleteDraft, duplicateDraft, listDrafts, MAX_DRAFTS, readBook, setFavorite } from "@/lib/biz/store";
import { bizTemplateById } from "@/lib/biz/templates";
import type { BizInvite } from "@/lib/biz/types";
import { PageHelp } from "@/components/app/PageHelp";

// My business invitations: every invitation, with its guests and what happened to it. Live site: kept in the DILO
// account too (lib/biz/cloud.ts), so the same list shows on every phone the person signs in on.
// "Share opened" only means the share menu opened here; DILO can't see whether a message was sent.

type Filter = "all" | "upcoming" | "past" | "nodate" | "fav";
type Sort = "recent" | "date" | "name";

/** Days from today to the event (0 = today, negative = past), or null without a valid date. */
function daysTo(date: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  if (Number.isNaN(d.getTime())) return null;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - t.getTime()) / 86400000);
}
const when = (n: number) => (n === 0 ? "Today" : n === 1 ? "Tomorrow" : n > 1 ? `In ${n} days` : n === -1 ? "Yesterday" : `${-n} days ago`);
const dmy = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : dmy(iso);
};

function numberRange(d: BizInvite): string {
  if (!d.numbering.on || !d.recipients.length) return "";
  const seqs = d.recipients.map((r) => r.seq);
  const lo = inviteNumber(d, Math.min(...seqs) - 1), hi = inviteNumber(d, Math.max(...seqs) - 1);
  return lo === hi ? lo : `${lo} – ${hi}`;
}

export default function MyBusinessInvitations() {
  const who = useOwner();
  const cloud = useCloud(who.owner, who.live);
  const [list, setList] = useState<BizInvite[]>([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [askDel, setAskDel] = useState("");
  const [log, setLog] = useState("");
  const [error, setError] = useState("");

  const refresh = () => { if (who.state === "ready") setList(listDrafts(who.owner)); };
  /** After a change here: refresh the list, and save the change in the account soon. */
  const changed = () => { refresh(); if (who.live) syncSoon(who.owner, 600); };
  useEffect(refresh, [who.state, who.owner, cloud.changed]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => ({
    total: list.length,
    upcoming: list.filter((d) => (daysTo(d.event.date) ?? -1) >= 0).length,
    guests: list.reduce((s, d) => s + d.recipients.length, 0),
    opened: list.reduce((s, d) => s + d.recipients.filter((r) => r.sharedAt).length, 0),
  }), [list]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = list.filter((d) => {
      const n = daysTo(d.event.date);
      if (filter === "upcoming" && !(n !== null && n >= 0)) return false;
      if (filter === "past" && !(n !== null && n < 0)) return false;
      if (filter === "nodate" && n !== null) return false;
      if (filter === "fav" && !d.favorite) return false;
      if (!term) return true;
      return [d.event.title, d.host.name, d.host.org, d.venue.name, categoryById(d.category)?.en ?? "", ...d.recipients.map((r) => r.name)]
        .some((s) => (s || "").toLowerCase().includes(term));
    });
    if (sort === "name") out.sort((a, b) => (a.event.title || "").localeCompare(b.event.title || ""));
    if (sort === "date") out.sort((a, b) => {
      const x = daysTo(a.event.date), y = daysTo(b.event.date);
      // Upcoming soonest first, then past (most recent first), then no date.
      const k = (n: number | null) => (n === null ? [2, 0] : n >= 0 ? [0, n] : [1, -n]);
      const [ka, kb] = [k(x), k(y)];
      return ka[0] - kb[0] || ka[1] - kb[1];
    });
    return out;
  }, [list, q, filter, sort]);

  if (who.state === "signin") {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white">
        <div className="max-w-sm" data-testid="biz-signin">
          <p className="font-display text-title font-extrabold">Please sign in</p>
          <p className="mt-2 text-white/75">Your business invitations are in your DILO account. · अपने account में sign in करें।</p>
          <Link href={`/login/?next=${encodeURIComponent("/invitations/business/mine/")}`} className="mt-5 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-extrabold text-navy">Sign in with email</Link>
        </div>
      </main>
    );
  }
  if (who.state === "loading") return <main className="min-h-[calc(100dvh-2rem)] bg-navy" aria-busy="true" />;

  const book = who.live ? readBook(who.owner) : null;
  const here = (d: BizInvite) => !!book && book.synced[d.id] !== d.rev; // on this phone only (not in the account yet)
  const waiting = list.filter(here).length;
  const chip = (on: boolean) => `inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold ${on ? "border-[#ff7a59] bg-[#ff7a59]/15 text-white" : "border-white/15 text-white/75"}`;
  const act = "inline-flex min-h-11 items-center rounded-full bg-white/10 px-4 text-small font-semibold";
  const FILTERS: { id: Filter; name: string }[] = [{ id: "all", name: "All" }, { id: "upcoming", name: "Upcoming" }, { id: "past", name: "Past" }, { id: "nodate", name: "No date" }, { id: "fav", name: "★ Starred" }];

  return (
    <main className="min-h-[calc(100dvh-2rem)] bg-navy pb-24 text-white" data-testid="biz-dashboard">
      <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        <Link href="/invitations/business/" className="inline-flex min-h-11 items-center text-small font-semibold text-white/70">‹ Business invitations</Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-title font-extrabold">My business invitations</h1>
            <p className="text-small text-white/65" lang="hi">मेरे बिज़नेस निमंत्रण</p>
          </div>
          <Link href="/invitations/business/#designs" className="inline-flex min-h-11 items-center rounded-full bg-orange px-5 text-small font-extrabold text-navy" data-testid="biz-new">+ New invitation</Link>
        </div>

        <PageHelp className="mt-4 max-w-2xl" />

        {who.live && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-small" role="status" data-testid="biz-sync" data-phase={cloud.phase}>
            {cloud.phase === "running" || cloud.phase === "idle" ? <p>{cloud.slow ? "Slow internet · still checking your DILO account…" : "Checking your DILO account…"}</p>
              : cloud.phase === "offline" || cloud.phase === "error" ? (
                <p>{cloud.phase === "offline" ? "You're offline. Your invitations are safe on this phone and go to your account when you're online." : `Your account could not be reached: ${cloud.error}`}{" "}
                  <button type="button" className="font-semibold underline" onClick={() => void syncNow(who.owner)} data-testid="biz-sync-retry">Try again</button></p>
              ) : waiting === 0 ? <p><span className="text-[#9be7b8]">✓</span> {list.length ? "All saved in your DILO account. Sign in on any phone to open them." : "Your DILO account is ready. Invitations you make are saved in it."}</p>
              : <p>{waiting} invitation{waiting === 1 ? " is" : "s are"} on this phone only (see below).{" "}
                  <button type="button" className="font-semibold underline" onClick={() => void syncNow(who.owner)} data-testid="biz-sync-retry">Try again</button></p>}
            {cloud.phoneOnly > 0 && <p className="mt-1 text-white/70" data-testid="biz-sync-photos">{cloud.phoneOnly} photo{cloud.phoneOnly === 1 ? " stays" : "s stay"} on this phone only: your account keeps up to {ACCOUNT_PHOTO_LIMIT} photos.</p>}
          </div>
        )}

        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="biz-stats">
          {[
            ["Invitations", `${stats.total}`, `of ${MAX_DRAFTS}`],
            ["Upcoming events", `${stats.upcoming}`, "with a date ahead"],
            ["Guests", `${stats.guests}`, "personal copies"],
            ["Share opened", `${stats.opened}`, "of those guests"],
          ].map(([k, v, s]) => (
            <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3">
              <dt className="text-tiny font-semibold uppercase tracking-[0.12em] text-white/60">{k}</dt>
              <dd className="mt-1 font-display text-title font-extrabold tabular-nums" data-testid={`stat-${k.toLowerCase().replace(/\s+/g, "-")}`}>{v}</dd>
              <dd className="text-tiny text-white/50">{s}</dd>
            </div>
          ))}
        </dl>

        {list.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center" data-testid="biz-empty">
            <p className="font-display text-heading font-bold">No business invitations yet</p>
            <p className="mt-1 text-small text-white/65">Pick one of five designs and make your first one.</p>
            <Link href="/invitations/business/#designs" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-orange px-5 text-small font-extrabold text-navy">Choose a design</Link>
          </div>
        ) : (
          <>
            <div className="mt-6 space-y-3">
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search invitations" placeholder="Search by title, host, venue or guest"
                className="block w-full rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-[1rem] text-white placeholder:text-white/40 focus:border-[#ffb36b] focus:outline-none" data-testid="biz-search" />
              <div className="flex flex-wrap items-center gap-2">
                <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
                  {FILTERS.map((f) => <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={chip(filter === f.id)} data-testid={`biz-filter-${f.id}`}>{f.name}</button>)}
                </div>
                <label className="ml-auto flex items-center gap-2 text-small text-white/70">Sort
                  <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-11 rounded-full border border-white/15 bg-navy px-3 text-white" data-testid="biz-sort">
                    <option value="recent">Last edited</option>
                    <option value="date">Event date</option>
                    <option value="name">Title A–Z</option>
                  </select>
                </label>
              </div>
            </div>
            {error && <p role="alert" className="mt-3 text-small text-[#ffd0da]">{error}</p>}

            <ul className="mt-4 space-y-3" data-testid="biz-cards">
              {shown.map((d) => {
                const n = daysTo(d.event.date);
                const opened = d.recipients.filter((r) => r.sharedAt).length;
                const range = numberRange(d);
                return (
                  <li key={d.id} className="rounded-3xl border border-white/10 bg-white/[0.05] p-3 sm:p-4" data-testid="biz-card" data-id={d.id}>
                    <div className="flex gap-3">
                      <Thumb id={d.id} updated={d.updatedAt} landscape={d.format === "landscape"} big />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2">
                          <p className="min-w-0 flex-1 font-display font-bold leading-snug" data-testid="biz-card-title">{d.event.title || "Untitled invitation"}</p>
                          <button type="button" aria-pressed={!!d.favorite} aria-label={d.favorite ? "Unstar" : "Star"} title={d.favorite ? "Starred" : "Star"} data-testid="biz-card-fav"
                            onClick={() => { const r = setFavorite(who.owner, d.id, !d.favorite); if (!r.ok) setError(r.error); changed(); }}
                            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-[1.2rem] ${d.favorite ? "text-[#ffd27a]" : "text-white/40"}`}>{d.favorite ? "★" : "☆"}</button>
                        </div>
                        <p className="text-tiny text-white/60">{categoryById(d.category)?.en} · {bizTemplateById(d.template)?.name} · {d.format === "portrait" ? "Portrait" : "Landscape"}</p>
                        <p className="mt-1 text-small" data-testid="biz-card-date">
                          {n === null ? <span className="text-white/55">No event date</span>
                            : <>{dmy(`${d.event.date}T00:00:00`)} · <b className={n >= 0 ? "text-[#9be7b8]" : "text-white/60"}>{when(n)}</b></>}
                        </p>
                        <p className="text-small text-white/75" data-testid="biz-card-guests">
                          {d.recipients.length ? <>{d.recipients.length} guest{d.recipients.length === 1 ? "" : "s"}{range && <> · {range}</>} · share opened for {opened}</> : "No guests added yet"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href={`/invitations/business/edit/?id=${d.id}`} className={act} data-testid="biz-card-edit">Edit</Link>
                      <Link href={`/invitations/business/edit/?id=${d.id}&tab=guests`} className={act} data-testid="biz-card-guests-link">Guests</Link>
                      <button type="button" className={act} data-testid="biz-card-dup" onClick={() => { const r = duplicateDraft(who.owner, d.id); if (!r.ok) setError(r.error); else setError(""); changed(); }}>Duplicate</button>
                      {d.history.length > 0 && (
                        <button type="button" className={act} aria-expanded={log === d.id} onClick={() => setLog(log === d.id ? "" : d.id)} data-testid="biz-card-history">Activity</button>
                      )}
                      {askDel !== d.id && <button type="button" className="inline-flex min-h-11 items-center rounded-full px-3 text-small font-semibold text-[#ffd0da]" onClick={() => setAskDel(d.id)} data-testid="biz-card-del">Delete</button>}
                    </div>
                    <p className="mt-2 text-tiny text-white/50">Last edited {ago(d.updatedAt)}{d.history[0] && <> · {d.history[0].what}</>}</p>
                    {book && (
                      <p className={`mt-1 text-tiny ${here(d) ? "text-[#ffd9a8]" : "text-[#9be7b8]"}`} data-testid="biz-card-cloud" data-in-account={here(d) ? "no" : "yes"}>
                        {!here(d) ? "✓ In your account" : cloud.held[d.id] ? `On this phone only · ${cloud.held[d.id]}` : cloud.phase === "running" ? "Saving to your account…" : "On this phone only · goes to your account at the next check"}
                      </p>
                    )}
                    {log === d.id && (
                      <ol className="mt-2 space-y-1 rounded-2xl border border-white/10 p-3 text-tiny text-white/75" data-testid="biz-card-log">
                        {d.history.slice(0, 10).map((h, i) => <li key={i}><span className="tabular-nums text-white/50">{dmy(h.at)}</span> · {h.what}</li>)}
                      </ol>
                    )}
                    {askDel === d.id && (
                      <div role="alertdialog" aria-label="Delete this invitation?" className="mt-2 rounded-2xl border border-[#ff9b8a]/40 bg-[#ff9b8a]/10 p-3 text-small" data-testid="biz-card-del-ask">
                        <p>Delete <b>{d.event.title || "this invitation"}</b>{d.recipients.length > 0 && <> and its {d.recipients.length} guest{d.recipients.length === 1 ? "" : "s"}</>} {who.live ? " from your DILO account and from every phone" : " from this phone"}? Pictures you already downloaded or shared stay. This can&apos;t be undone.</p>
                        <div className="mt-2 flex gap-2 font-semibold">
                          <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4" onClick={() => setAskDel("")}>No, keep it</button>
                          <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-[#ffb3a6] px-4 font-bold text-navy" data-testid="biz-card-del-ok"
                            onClick={async () => { setAskDel(""); const r = await deleteDraft(who.owner, d.id); if (!r.ok) setError(r.error); changed(); }}>Yes, delete</button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
              {shown.length === 0 && <li className="rounded-3xl border border-white/10 p-5 text-center text-small text-white/65" data-testid="biz-none">Nothing matches. Try another search or filter.</li>}
            </ul>
            <p className="mt-4 text-tiny text-white/55">{who.live ? "Saved in your DILO account and on this phone." : "Kept on this phone."} “Share opened” means the share menu opened on this device; DILO can&apos;t see whether a message was sent or read.</p>
          </>
        )}
      </div>
    </main>
  );
}
