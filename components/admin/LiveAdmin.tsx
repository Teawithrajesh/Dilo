"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { SectionTitle } from "@/components/app/ui";
import { Icon } from "@/components/Icon";
import { rpc } from "@/lib/auth";
import { cityById } from "@/lib/cities";
import { PACKAGE_IDS, PACKAGES, type PackageId } from "@/lib/invite/packages";
import { templateById } from "@/lib/invite/templates";
import { stopCountingThisDevice } from "@/lib/visits";

// The live Admin dashboard (founder, 10 Dec 2026). Reads only through the admin_* database functions (0009), which
// check on the server that the signed-in person is a DILO admin. Read-only, except an invitation's package
// (allowed for admins while there is no payment, T7).

type Store = { bucket: string; files: number; bytes: number; db_bytes: number; backup_people: number };
// Supabase free plan: 1 GB for files, 500 MB for the database (checked 19 Dec 2026). Yellow from 70 %, red from 90 %.
const FREE_FILES = 1024 ** 3;
const FREE_DB = 500 * 1024 ** 2;
const mb = (b: number) => (b >= 1024 ** 3 ? `${+(b / 1024 ** 3).toFixed(1)} GB` : b < 1024 ** 2 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 ** 2).toFixed(b < 100 * 1024 ** 2 ? 1 : 0)} MB`);

function Meter({ label, used, of, id }: { label: string; used: number; of: number; id: string }) {
  const pct = Math.min(100, (used / of) * 100);
  const tone = pct >= 90 ? "bg-[#ff6b81]" : pct >= 70 ? "bg-gold" : "bg-[#5ee0a0]";
  return (
    <div className={card} data-testid={id}>
      <p className="text-tiny text-white/65">{label}</p>
      <p className="mt-1 font-display text-title font-extrabold">{mb(used)} <span className="text-small font-semibold text-white/65">of {mb(of)}</span></p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <div className={`h-full ${tone}`} style={{ width: `${Math.max(pct, 1)}%` }} />
      </div>
      <p className="mt-1 text-tiny text-white/65">{pct < 0.1 ? "under 0.1" : pct.toFixed(1)} % used{pct >= 90 ? " · almost full" : pct >= 70 ? " · getting full" : ""}</p>
    </div>
  );
}

// Site visitors (0021): counts only. Each phone or browser counts once per window; admins and bots aren't counted.
type Visits = { today_visitors: number; today_views: number; week_visitors: number; week_views: number; month_visitors: number; month_views: number; since: string | null };
const count = (v: number) => Number(v).toLocaleString("en-IN");

function VisitorsCard({ v }: { v: Visits | null | "error" }) {
  if (v === "error") return <Empty text="Visitor counts are not set up yet (database step 0021)." />;
  const rows: [string, string, string, number | undefined, number | undefined][] = [
    ["today", "Today", "आज", v?.today_visitors, v?.today_views],
    ["week", "7 days", "7 दिन", v?.week_visitors, v?.week_views],
    ["month", "30 days", "30 दिन", v?.month_visitors, v?.month_views],
  ];
  return (
    <div data-testid="admin-visitors">
      <dl className="grid grid-cols-3 gap-2">
        {rows.map(([id, en, hi, people, views]) => (
          <div key={id} className={`${card} px-3`} data-testid={`admin-visitors-${id}`}>
            <dt className="text-tiny text-white/65"><span className="block font-semibold">{en}</span><span className="block">{hi}</span></dt>
            <dd className="mt-1 font-display text-title font-extrabold">{people === undefined ? "–" : count(people)}</dd>
            <dd className="text-tiny text-white/65">{views === undefined ? "" : `${count(views)} ${Number(views) === 1 ? "page" : "pages"} opened`}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-tiny text-white/65" data-testid="admin-visitors-note">
        Visitors = different phones or computers that opened dilowish.com, each counted once in the period (India time
        {v?.since ? `, counting since ${new Date(`${v.since}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}).
        Only numbers are kept: no names, IP addresses or cookies. Your own admin visits (this phone too) and bots are not counted.
        Cloudflare Web Analytics counts differently, so its numbers can differ.
      </p>
    </div>
  );
}

type Overview = { accounts: number; communities: number; members: number; celebrations: number; invitations: number; invitations_published: number; rsvps: number; feedback: number; early_access: number; survey: number; open_reports: number };
type Fb = { id: number; created_at: string; rating: number | null; kind: string | null; message: string; name: string | null; contact: string | null; source: string | null };
type Ea = { id: number; created_at: string; email: string; name: string | null; city: string | null };
type Sv = { id: number; created_at: string; name: string | null; city: string | null; had_group_gift: string | null; occasions: string[] | null; pain: number | null; would_use: string | null; money_way: string | null; comment: string | null; wants_gift: boolean | null; contact: string | null };
type Inv = { id: string; created_at: string; owner_name: string; template_id: string; package_id: PackageId; published: boolean; slug: string; replies: number };
type City = { city: string; communities: number; members: number; weddings: number; engagements: number; birthdays: number; anniversaries: number; next_90_days: number };

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "invitations", label: "Invitations" },
  { id: "feedback", label: "Feedback" },
  { id: "early", label: "Early access" },
  { id: "survey", label: "Survey" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const cityName = (c: string | null) => (c ? cityById(c)?.en ?? c : "");
const card = "rounded-2xl border border-white/10 bg-white/[0.04] p-4";

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-white/15 p-4 text-small text-white/70">{text}</p>;
}

export function LiveAdmin() {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [o, setO] = useState<Overview | null>(null);
  const [cities, setCities] = useState<City[]>([]);
  const [fb, setFb] = useState<Fb[]>([]);
  const [ea, setEa] = useState<Ea[]>([]);
  const [sv, setSv] = useState<Sv[]>([]);
  const [inv, setInv] = useState<Inv[]>([]);
  const [st, setSt] = useState<Store[]>([]);
  const [vis, setVis] = useState<Visits | null | "error">(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    setErr("");
    const [a, b, c, d, e, f, g] = await Promise.all([
      rpc<Overview[]>("admin_overview"), rpc<City[]>("admin_city_demand"), rpc<Fb[]>("admin_feedback"),
      rpc<Ea[]>("admin_early_access"), rpc<Sv[]>("admin_survey"), rpc<Inv[]>("admin_invitations"), rpc<Store[]>("admin_storage"),
    ]);
    const bad = [a, b, c, d, e, f, g].find((r) => !r.ok);
    if (bad && !bad.ok) setErr(bad.error);
    if (a.ok) setO(a.value[0] ?? null);
    if (b.ok) setCities(b.value);
    if (c.ok) setFb(c.value);
    if (d.ok) setEa(d.value);
    if (e.ok) setSv(e.value);
    if (f.ok) setInv(f.value);
    if (g.ok) setSt(g.value);
    // Visitor counts load on their own: if their database step isn't there yet, the rest still works.
    const v = await rpc<Visits[]>("admin_visitors");
    setVis(v.ok && v.value[0] ? v.value[0] : "error");
  }

  useEffect(() => {
    rpc<boolean>("is_platform_admin").then((r) => {
      const yes = r.ok && r.value === true;
      setAdmin(yes);
      if (yes) {
        stopCountingThisDevice(); // the admin's own phone or browser never counts, even signed out
        void load();
      }
    });
  }, []);

  async function setPackage(id: string, p: PackageId) {
    setMsg("");
    const r = await rpc("admin_set_invitation_package", { p_id: id, p_package: p });
    if (!r.ok) return setErr(r.error);
    setInv((l) => l.map((x) => (x.id === id ? { ...x, package_id: p } : x)));
    setMsg(`Package changed to ${PACKAGES[p].name}.`);
  }

  if (admin === null) return <AppShell title="Admin"><p className="text-white/70" aria-busy="true">One moment…</p></AppShell>;
  if (!admin) {
    return (
      <AppShell title="Admin">
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center" data-testid="admin-only">
          <Icon name="lock" className="mx-auto h-10 w-10 text-orange" />
          <p className="mt-4 font-display text-heading font-bold">Only the DILO admin can open this</p>
        </div>
      </AppShell>
    );
  }

  const tiles: [string, number | undefined][] = [
    ["Accounts", o?.accounts], ["Communities", o?.communities], ["Members", o?.members], ["Celebrations", o?.celebrations],
    ["Invitations", o?.invitations], ["Published", o?.invitations_published], ["RSVP replies", o?.rsvps], ["Open reports", o?.open_reports],
    ["Feedback", o?.feedback], ["Early access", o?.early_access], ["Survey answers", o?.survey],
  ];

  return (
    <AppShell title="Admin">
      <div data-testid="live-admin">
        <p className="flex items-start gap-2 rounded-2xl border border-gold/30 bg-gold/10 p-4 text-small text-white/85">
          <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
          Only DILO admins see this page; the server checks it. Emails and phone numbers here are private: use them only to reply to these people.
        </p>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Admin sections">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} data-testid={`admin-tab-${t.id}`}
              className={`min-h-11 shrink-0 rounded-full px-4 text-small font-bold ${tab === t.id ? "bg-white text-navy" : "border border-white/15 text-white/80"}`}>
              {t.label}
            </button>
          ))}
          <button type="button" onClick={() => void load()} className="min-h-11 shrink-0 rounded-full border border-white/15 px-4 text-small font-semibold text-white/80">↻ Refresh</button>
        </div>
        {err && <p role="alert" className="mt-4 rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{err}</p>}
        {msg && <p role="status" className="mt-4 rounded-2xl bg-white/[0.08] px-4 py-3 text-small">{msg}</p>}

        {tab === "overview" && (
          <>
            <SectionTitle>Visitors · आने वाले</SectionTitle>
            <VisitorsCard v={vis} />
            <SectionTitle>Totals</SectionTitle>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="admin-overview">
              {tiles.map(([label, v]) => (
                <div key={label} className={card}>
                  <dt className="text-tiny text-white/65">{label}</dt>
                  <dd className="mt-1 font-display text-title font-extrabold">{v ?? "–"}</dd>
                </div>
              ))}
            </dl>
            <SectionTitle>Storage · जगह</SectionTitle>
            {st.length === 0 ? <Empty text="Storage use could not be read." /> : (
              <div data-testid="admin-storage">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Meter id="admin-storage-files" label="Photos & files" used={st.reduce((n, x) => n + Number(x.bytes), 0)} of={FREE_FILES} />
                  <Meter id="admin-storage-db" label="Database" used={Number(st[0].db_bytes)} of={FREE_DB} />
                </div>
                <ul className={`${card} mt-3 space-y-1 text-small text-white/80`}>
                  {st.map((x) => (
                    <li key={x.bucket} className="flex justify-between gap-3"><span>{x.bucket}</span><span>{x.files} files · {mb(Number(x.bytes))}</span></li>
                  ))}
                  <li className="flex justify-between gap-3"><span>DreamLive backup users</span><span>{st[0].backup_people}</span></li>
                </ul>
                <p className="mt-2 text-tiny text-white/65">Limits are Supabase's free plan. DreamLive backup: up to 20 photos × 250 KB per person.</p>
              </div>
            )}
            <SectionTitle>शहर के हिसाब से · By city</SectionTitle>
            {cities.length === 0 ? <Empty text="No communities yet." /> : (
              <ul className="space-y-2">
                {cities.map((c) => (
                  <li key={c.city} className={card}>
                    <p className="font-display font-bold">{c.city === "unset" ? "Not set · शहर नहीं चुना" : cityName(c.city)}</p>
                    <p className="text-small text-white/70">{c.communities} groups · {c.members} members · {c.weddings} weddings · {c.engagements} engagements · {c.birthdays} birthdays · {c.anniversaries} anniversaries · {c.next_90_days} in the next 90 days</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "invitations" && (
          <>
            <SectionTitle>{`Invitations · ${inv.length}`}</SectionTitle>
            {inv.length === 0 ? <Empty text="No invitations yet." /> : (
              <ul className="space-y-2">
                {inv.map((i) => (
                  <li key={i.id} className={card} data-testid="admin-invitation">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-display font-bold">{templateById(i.template_id)?.name ?? i.template_id}</p>
                        <p className="text-small text-white/70">By {i.owner_name} · {when(i.created_at)} · {i.published ? "Published" : "Draft"} · {i.replies} replies</p>
                        {i.published && <Link href={`/i/?s=${i.slug}`} className="text-small font-semibold text-[#ffd27a] underline underline-offset-4">Open the link</Link>}
                      </div>
                      <label className="shrink-0 text-tiny text-white/65">
                        Package
                        <select value={i.package_id} onChange={(e) => void setPackage(i.id, e.target.value as PackageId)} className="mt-1 block min-h-11 rounded-xl border border-white/15 bg-[#121a4a] px-2 text-small text-white" data-testid="admin-package">
                          {PACKAGE_IDS.map((p) => <option key={p} value={p}>{PACKAGES[p].name}</option>)}
                        </select>
                      </label>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "feedback" && (
          <>
            <SectionTitle>{`Feedback · ${fb.length}`}</SectionTitle>
            {fb.length === 0 ? <Empty text="No feedback yet." /> : (
              <ul className="space-y-2">
                {fb.map((f) => (
                  <li key={f.id} className={card} data-testid="admin-feedback">
                    <p className="text-tiny text-white/60">{when(f.created_at)}{f.kind ? ` · ${f.kind}` : ""}{f.rating ? ` · ${"★".repeat(f.rating)}` : ""}{f.source ? ` · ${f.source}` : ""}</p>
                    <p className="mt-1 whitespace-pre-wrap">{f.message}</p>
                    {(f.name || f.contact) && <p className="mt-1 text-small text-white/70">{[f.name, f.contact].filter(Boolean).join(" · ")}</p>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "early" && (
          <>
            <SectionTitle>{`Early access · ${ea.length}`}</SectionTitle>
            {ea.length === 0 ? <Empty text="Nobody on the list yet." /> : (
              <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.04]">
                {ea.map((e) => (
                  <li key={e.id} className="p-4" data-testid="admin-early">
                    <p className="font-semibold break-all">{e.email}</p>
                    <p className="text-small text-white/70">{[e.name, cityName(e.city), when(e.created_at)].filter(Boolean).join(" · ")}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {tab === "survey" && (
          <>
            <SectionTitle>{`Survey · ${sv.length}`}</SectionTitle>
            {sv.length === 0 ? <Empty text="No survey answers yet." /> : (
              <ul className="space-y-2">
                {sv.map((s) => (
                  <li key={s.id} className={card} data-testid="admin-survey">
                    <p className="text-tiny text-white/60">{when(s.created_at)}{s.name ? ` · ${s.name}` : ""}{s.city ? ` · ${cityName(s.city)}` : ""}</p>
                    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-small">
                      <dt className="text-white/60">Group gift</dt><dd>{s.had_group_gift ?? "–"}</dd>
                      <dt className="text-white/60">Occasions</dt><dd>{s.occasions?.join(", ") || "–"}</dd>
                      <dt className="text-white/60">Pain (1–5)</dt><dd>{s.pain ?? "–"}</dd>
                      <dt className="text-white/60">Would use</dt><dd>{s.would_use ?? "–"}</dd>
                      <dt className="text-white/60">Money way</dt><dd>{s.money_way ?? "–"}</dd>
                      {s.wants_gift && <><dt className="text-white/60">Gift contact</dt><dd className="break-all">{s.contact ?? "–"}</dd></>}
                    </dl>
                    {s.comment && <p className="mt-2 whitespace-pre-wrap text-small text-white/85">“{s.comment}”</p>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

/** A Home card that opens the dashboard, only for DILO admins on the live site. */
export function LiveAdminCard() {
  const [yes, setYes] = useState(false);
  useEffect(() => { rpc<boolean>("is_platform_admin").then((r) => setYes(r.ok && r.value === true)); }, []);
  if (!yes) return null;
  return (
    <Link href="/admin/" className="mt-6 flex items-center justify-between rounded-3xl border border-gold/40 bg-gold/10 p-5" data-testid="admin-card">
      <span>
        <span className="block font-display font-bold">Admin dashboard</span>
        <span className="text-small text-white/70">Totals, invitations, feedback, early access, survey</span>
      </span>
      <span aria-hidden className="font-display text-title">→</span>
    </Link>
  );
}
