"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { useDemo } from "@/lib/demo/store";
import { addDays, iso, itemsBetween, monthDays, todayIso, whenLabel, type CalItem } from "@/lib/calendar";
import { readReminders, saveReminders, type Reminder } from "@/lib/reminders";
import { PAYMENT_BLOCKED, findPaymentDetails } from "@/lib/paymentGuard";

const DOT: Record<CalItem["kind"], string> = { event: "bg-orange", birthday: "bg-pink", reminder: "bg-[#7fe0b5]" };
const WEEK = ["सो", "मं", "बु", "गु", "शु", "श", "र"];
const box = "w-full rounded-2xl border border-white/15 bg-black/20 px-4 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none [color-scheme:dark]";

function ItemRow({ it, today }: { it: CalItem; today: string }) {
  const body = (
    <span className="flex items-center gap-3">
      <span aria-hidden className={`h-3 w-3 shrink-0 rounded-full ${DOT[it.kind]}`} />
      <span className="min-w-0">
        <span className="block font-semibold">{it.kind === "event" ? `🎉 ${it.title}` : it.kind === "reminder" ? `🔔 ${it.title}` : it.title}</span>
        <span className="text-tiny text-white/65">{whenLabel(it.date, today)}</span>
      </span>
    </span>
  );
  return it.href ? <Link href={it.href} className="block min-h-11 rounded-2xl border border-white/10 bg-white/[0.04] p-3">{body}</Link> : <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">{body}</div>;
}

export default function CalendarPage() {
  const { me, myUpcoming, calendarBirthdays } = useDemo();
  const today = todayIso();
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }));
  const [picked, setPicked] = useState(today);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(today);
  const [yearlyR, setYearlyR] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  useEffect(() => { if (me) setReminders(readReminders(me.id)); }, [me]);

  const events = useMemo(() => myUpcoming.map((e) => ({ id: e.id, title: e.title, date: e.date })), [myUpcoming]);
  const n = monthDays(ym.y, ym.m);
  const monthItems = itemsBetween(iso(ym.y, ym.m, 1), iso(ym.y, ym.m, n), events, calendarBirthdays, reminders);
  const next30 = itemsBetween(today, addDays(today, 30), events, calendarBirthdays, reminders);
  const pickedItems = monthItems.filter((i) => i.date === picked);
  const lead = (new Date(ym.y, ym.m - 1, 1).getDay() + 6) % 7; // Monday first
  const monthName = new Date(ym.y, ym.m - 1, 1).toLocaleDateString("hi-IN", { month: "long", year: "numeric" });
  const move = (d: number) => setYm(({ y, m }) => { const t = m + d; return t < 1 ? { y: y - 1, m: 12 } : t > 12 ? { y: y + 1, m: 1 } : { y, m: t }; });

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return;
    const t = title.trim();
    if (!t) return setMsg({ kind: "error", text: "Reminder का नाम लिखें।" });
    if (t.length > 60) return setMsg({ kind: "error", text: "60 अक्षर तक रखें।" });
    if (findPaymentDetails(t)) return setMsg({ kind: "error", text: PAYMENT_BLOCKED });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setMsg({ kind: "error", text: "तारीख़ चुनें।" });
    const next = [...reminders, { id: `${Date.now()}`, title: t, date, yearly: yearlyR }];
    setReminders(next); saveReminders(me.id, next);
    setTitle(""); setYearlyR(false); setMsg({ kind: "ok", text: "Reminder जुड़ गया।" });
  }

  return (
    <AppShell title="Family calendar">
      <p className="text-small text-white/75">परिवार के celebrations, जन्मदिन (जिन्होंने share किए) और आपके अपने reminders, एक जगह।</p>
      <p className="mt-2 flex flex-wrap gap-3 text-tiny text-white/70" aria-label="Legend">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-orange" />Celebration</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-pink" />जन्मदिन</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-[#7fe0b5]" />मेरा reminder</span>
      </p>

      <section className="mt-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4" aria-label="Month">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => move(-1)} aria-label="Previous month" className="grid h-11 w-11 place-items-center rounded-full border border-white/20">‹</button>
          <h2 className="font-display text-heading font-bold" data-testid="cal-month">{monthName}</h2>
          <button type="button" onClick={() => move(1)} aria-label="Next month" className="grid h-11 w-11 place-items-center rounded-full border border-white/20">›</button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-tiny text-white/60">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1" data-testid="cal-grid">
          {Array.from({ length: lead }, (_, k) => <span key={`x${k}`} />)}
          {Array.from({ length: n }, (_, k) => {
            const d = iso(ym.y, ym.m, k + 1);
            const its = monthItems.filter((i) => i.date === d);
            const kinds = Array.from(new Set(its.map((i) => i.kind)));
            return (
              <button
                key={d}
                type="button"
                onClick={() => setPicked(d)}
                aria-pressed={picked === d}
                aria-label={`${k + 1}${its.length ? `, ${its.length} item${its.length > 1 ? "s" : ""}` : ""}`}
                data-day={d}
                className={`flex min-h-11 flex-col items-center justify-center rounded-xl text-small ${picked === d ? "bg-white text-navy font-bold" : d === today ? "border border-orange" : "hover:bg-white/[0.06]"}`}
              >
                {k + 1}
                <span className="mt-0.5 flex h-1.5 gap-0.5">{kinds.map((kk) => <span key={kk} className={`h-1.5 w-1.5 rounded-full ${DOT[kk]}`} />)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 space-y-2" data-testid="cal-picked">
          {pickedItems.length === 0 ? <p className="text-small text-white/65">इस दिन कुछ नहीं है।</p> : pickedItems.map((it) => <ItemRow key={it.id} it={it} today={today} />)}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="next30">
        <h2 id="next30" className="font-display text-heading font-bold">अगले 30 दिन</h2>
        <div className="mt-3 space-y-2" data-testid="cal-next30">
          {next30.length === 0 ? <p className="text-small text-white/65">अगले 30 दिन में कुछ नहीं।</p> : next30.map((it) => <ItemRow key={it.id} it={it} today={today} />)}
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-4" aria-labelledby="addrem">
        <h2 id="addrem" className="font-display text-heading font-bold">🔔 मेरा reminder जोड़ें</h2>
        <p className="text-tiny text-white/65">सिर्फ़ आपको दिखेगा। जैसे: पापा की दवा, बिजली का bill, school fees।</p>
        <form noValidate onSubmit={add} className="mt-3 space-y-3">
          <label className="block text-small font-semibold">क्या याद दिलाना है?
            <input value={title} maxLength={60} onChange={(e) => { setTitle(e.target.value); setMsg(null); }} placeholder="जैसे: पापा की दवा लानी है" className={`${box} mt-1 min-h-12`} />
          </label>
          <label className="block text-small font-semibold">तारीख़
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${box} mt-1 min-h-12`} />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small">
            <input type="checkbox" checked={yearlyR} onChange={(e) => setYearlyR(e.target.checked)} className="h-5 w-5 accent-[#fe8f02]" />
            हर साल दोहराएँ (जैसे सालगिरह)
          </label>
          {msg && <p role={msg.kind === "error" ? "alert" : "status"} className={`rounded-2xl px-4 py-3 text-small ${msg.kind === "error" ? "bg-[#ffb4c4]/15 text-[#ffd0da]" : "bg-white/[0.06]"}`}>{msg.text}</p>}
          <button type="submit" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-orange font-display font-bold text-navy">Reminder जोड़ें</button>
        </form>
        {reminders.length > 0 && (
          <ul className="mt-4 space-y-2">
            {reminders.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-black/15 p-3" data-testid="reminder">
                <span className="min-w-0 text-small"><b>{r.title}</b><span className="block text-tiny text-white/65">{r.date}{r.yearly ? " · हर साल" : ""}</span></span>
                <button type="button" onClick={() => { if (!me) return; const next = reminders.filter((x) => x.id !== r.id); setReminders(next); saveReminders(me.id, next); }} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-white/20 px-3 text-tiny font-semibold">
                  हटाएँ<span className="sr-only"> {r.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="mt-6 text-tiny text-white/60">दूसरों के जन्मदिन तभी दिखते हैं जब उन्होंने Profile में "Tell my communities" चालू किया हो।</p>
    </AppShell>
  );
}
