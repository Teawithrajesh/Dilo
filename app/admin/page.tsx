"use client";

import { useEffect, useState } from "react";
import { clearFeedback, feedbackCsv, kindLabel, readFeedback, type Feedback } from "@/lib/feedback";
import { remoteEnabled } from "@/lib/remote";
import { AppShell } from "@/components/app/AppShell";
import { SectionTitle } from "@/components/app/ui";
import { Icon } from "@/components/Icon";
import { useDemo } from "@/lib/demo/store";
import { cityById, cityTotals, DEMAND_KINDS, type DemandKind } from "@/lib/cities";
import { authEnabled } from "@/lib/auth";
import { LiveAdmin } from "@/components/admin/LiveAdmin";

export default function Admin() {
  return authEnabled() ? <LiveAdmin /> : <DemoAdmin />;
}

// The phone copy (demo data): the demo "DILO Admin" person.
function DemoAdmin() {
  const d = useDemo();
  const [msg, setMsg] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  useEffect(() => setFeedback(readFeedback()), []);

  function downloadCsv() {
    const url = URL.createObjectURL(new Blob([feedbackCsv(feedback)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "dilo-feedback.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (!d.isPlatformAdmin) {
    return (
      <AppShell title="Admin">
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center" data-testid="admin-only">
          <Icon name="lock" className="mx-auto h-10 w-10 text-orange" />
          <p className="mt-4 font-display text-heading font-bold">Only the DILO admin can open this</p>
        </div>
      </AppShell>
    );
  }

  const s = d.adminStats;
  const tiles = [
    { label: "People", value: s.people },
    { label: "Communities", value: s.communities },
    { label: "Celebrations", value: s.celebrations },
    { label: "Records", value: s.records },
  ];

  return (
    <AppShell title="Admin">
      <p className="flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-small text-white/80">
        <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
        You see totals and reports only. Private communities, photos, wishes and amounts stay private, even from DILO.
      </p>
      {msg && <p role="status" className="mt-4 rounded-2xl bg-white/[0.08] px-4 py-3 text-small">{msg}</p>}

      <SectionTitle>Totals</SectionTitle>
      <dl className="grid grid-cols-2 gap-3" data-testid="admin-stats">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <dt className="text-tiny font-semibold uppercase tracking-[0.15em] text-white/60">{t.label}</dt>
            <dd className="mt-1 font-display text-display font-extrabold">{t.value}</dd>
          </div>
        ))}
      </dl>

      <SectionTitle>शहर के हिसाब से · By city</SectionTitle>
      <CityTotals list={d.allCommunities} celebrations={d.adminCelebrations} />

      <SectionTitle>{`Reports · ${s.openReports} open`}</SectionTitle>
      <ul className="space-y-2">
        {d.allReports.map((r) => (
          <li key={r.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" data-testid="admin-report">
            <p className="font-semibold">{r.summary}</p>
            <p className="mt-1 text-small text-white/70">{r.communityName} · {r.reason} · {r.status === "open" ? "Waiting for the community's moderators" : r.status === "removed" ? "Removed" : "Kept up"}</p>
          </li>
        ))}
      </ul>

      {remoteEnabled() && (
        <a
          href="https://supabase.com/dashboard/project/ieaczkseiggwyaetjcdd/editor"
          target="_blank"
          rel="noopener noreferrer"
          data-testid="supabase-link"
          className="mt-6 flex min-h-14 items-center justify-between gap-3 rounded-3xl border border-gold/40 bg-gold/10 px-5 py-3"
        >
          <span>
            <span className="block font-display font-bold">Feedback &amp; early-access list</span>
            <span className="text-small text-white/70">On the live site they go to Supabase. Open Table Editor → feedback / early_access.</span>
          </span>
          <span aria-hidden>↗</span>
        </a>
      )}

      <SectionTitle>{`Feedback · ${feedback.length}`}</SectionTitle>
      {feedback.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-white/15 p-4 text-small text-white/70">No feedback on this phone yet. People can send it from the landing page or their Profile.</p>
      ) : (
        <>
          <ul className="space-y-2">
            {feedback.map((f) => (
              <li key={f.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" data-testid="admin-feedback">
                <p className="text-tiny font-semibold uppercase tracking-[0.15em] text-white/60">
                  {kindLabel[f.kind]}
                  {f.rating ? ` · ${"★".repeat(f.rating)}${"☆".repeat(5 - f.rating)}` : ""}
                  {` · ${new Date(f.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{f.message}</p>
                <p className="mt-1 text-small text-white/60">{f.name ? `${f.name}${f.contact ? ` · ${f.contact}` : ""}` : "Anonymous"}</p>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={downloadCsv} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/25 text-small font-semibold">
              Download (CSV)
            </button>
            <button
              type="button"
              onClick={() => { if (window.confirm("Delete all feedback on this phone? Download it first if you need it.")) { clearFeedback(); setFeedback([]); } }}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#ffb4c4]/40 text-small font-semibold text-[#ffd0da]"
            >
              Clear all
            </button>
          </div>
        </>
      )}

      <SectionTitle>Communities</SectionTitle>
      <ul className="divide-y divide-white/10 rounded-3xl border border-white/10 bg-white/[0.04]">
        {d.allCommunities.map((c) => (
          <li key={c.id} className="flex items-center gap-3 p-4" data-testid="admin-community">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{c.name}</span>
              <span className="text-small text-white/60">{c.type}{cityById(c.city) ? ` · ${cityById(c.city)!.en}` : ""} · {c.members} members{c.suspended ? " · Suspended" : ""}</span>
            </span>
            <button
              type="button"
              onClick={async () => {
                if (!c.suspended && !window.confirm(`Suspend ${c.name}? Members will see a notice until you restore it.`)) return;
                const r = await d.setSuspended(c.id, !c.suspended);
                setMsg(r.ok ? `${c.name} ${c.suspended ? "restored" : "suspended"}.` : r.error);
              }}
              className={`inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-small font-semibold ${c.suspended ? "border border-white/25" : "border border-[#ffb4c4]/40 text-[#ffd0da]"}`}
            >
              {c.suspended ? "Restore" : "Suspend"}
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-tiny text-white/60">Every admin action is logged. In the real app the database enforces these limits.</p>
    </AppShell>
  );
}

function CityTotals({ list, celebrations }: { list: { id: string; city?: string; members: number }[]; celebrations: { communityId: string; kind: DemandKind; date: string }[] }) {
  const rows = cityTotals(list, celebrations);
  const top = Math.max(1, ...rows.map((r) => r.communities));
  const cities = rows.filter((r) => r.id !== "unset").length;
  if (rows.length === 0) return <p className="rounded-3xl border border-dashed border-white/15 p-4 text-small text-white/70">No communities yet.</p>;
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4" data-testid="admin-cities">
      <p className="text-small text-white/70">
        {cities} {cities === 1 ? "city" : "cities"} · किस शहर में क्या चाहिए, ताकि सही vendors ला सकें · What each city needs, for planning vendors. Counts only, nothing private.
      </p>
      <ul className="mt-3 space-y-3">
        {rows.map((r) => (
          <li key={r.id} data-testid="admin-city">
            <div className="flex items-baseline justify-between gap-3">
              <span className={`min-w-0 truncate font-semibold ${r.id === "unset" ? "text-white/60" : ""}`}>{r.label}</span>
              <span className="shrink-0 text-small text-white/80">
                <b className="font-display text-white">{r.communities}</b> {r.communities === 1 ? "group" : "groups"} · {r.members} people
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full ${r.id === "unset" ? "bg-white/30" : "bg-gradient-to-r from-pink to-orange"}`} style={{ width: `${(r.communities / top) * 100}%` }} />
            </div>
            <p className="mt-2 flex flex-wrap gap-1.5 text-tiny" data-testid="city-demand">
              {DEMAND_KINDS.filter((k) => r.kinds[k.id] > 0).map((k) => (
                <span key={k.id} className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1">
                  {k.emoji} {r.kinds[k.id]} {k.hi} · {k.en}
                </span>
              ))}
              {r.soon > 0 && <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 font-semibold text-gold">⏳ {r.soon} अगले 90 दिन में · in next 90 days</span>}
              {DEMAND_KINDS.every((k) => r.kinds[k.id] === 0) && <span className="text-white/60">अभी कोई celebration नहीं · No celebrations yet</span>}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
