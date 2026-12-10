"use client";

import Link from "next/link";
import { useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { Icon, type IconName } from "@/components/Icon";

// Shared look for sign-in, create account, email links and reset password (premium navy, 10 Dec 2026).
// Phone: back link, logo, title, one glass card. Desktop: a brand panel on the left, the card on the right.

export const field =
  "w-full min-h-14 rounded-2xl border border-white/12 bg-white/[0.06] pl-12 pr-4 text-body text-white placeholder:text-white/40 transition focus:border-[#ff8a5c] focus:bg-white/[0.09] focus:outline-none focus:ring-4 focus:ring-[#ff4f8f]/20";
export const primaryBtn =
  "flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#ff4f8f] to-orange px-6 font-display text-[1.02rem] font-bold text-navy shadow-[0_12px_30px_-10px_rgba(254,100,60,0.75)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
export const textLink = "inline-flex min-h-11 items-center font-semibold text-[#ffd27a] underline-offset-4 hover:underline";

const points: { icon: IconName; text: string }[] = [
  { icon: "lock", text: "Private family communities" },
  { icon: "shield", text: "You approve everyone who joins" },
  { icon: "receipt", text: "DILO never touches money" },
];

export function AuthShell({ title, subtitle, children, below }: { title: string; subtitle?: string; children: React.ReactNode; below?: React.ReactNode }) {
  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy text-white">
      <Glows variant="soft" />
      <div className="relative mx-auto grid min-h-[calc(100dvh-2rem)] max-w-6xl md:grid-cols-2 md:items-center md:gap-12 md:px-8">
        {/* Desktop brand panel */}
        <aside className="hidden md:block" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/dilo-logo.png" alt="" width={666} height={705} className="h-auto w-32" />
          <p className="mt-8 bg-gradient-to-r from-[#ffe2a0] via-gold to-[#ff8a5c] bg-clip-text font-serif text-[2.6rem] font-medium italic leading-[1.1] text-transparent">
            Connecting Hearts,<br />Creating Happiness
          </p>
          <p className="mt-4 max-w-sm text-white/70">अपनों के सपने, मिलकर पूरे करें। One private place for your family&apos;s celebrations.</p>
          <ul className="mt-8 space-y-3">
            {points.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-small text-white/80">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.07]"><Icon name={p.icon} className="h-[1.1rem] w-[1.1rem] text-orange" /></span>
                {p.text}
              </li>
            ))}
          </ul>
        </aside>

        <div className="mx-auto w-full max-w-md px-4 pb-10 pt-4 md:px-0 md:py-12">
          <div className="flex items-center justify-between">
            <Link href="/welcome/" className="inline-flex min-h-11 items-center gap-1.5 text-small font-semibold text-white/70 hover:text-white" data-testid="auth-back">
              <Icon name="arrow" className="h-4 w-4 rotate-180" /> DILO
            </Link>
            <Link href="/privacy/" className="inline-flex min-h-11 items-center text-small text-white/60 hover:text-white">Privacy</Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="mx-auto mt-2 h-auto w-16 md:hidden" />
          <h1 className="mt-5 text-center font-display text-[1.75rem] font-extrabold leading-tight md:mt-0 md:text-left">{title}</h1>
          {subtitle && <p className="mt-2 text-balance text-center text-white/70 md:text-left">{subtitle}</p>}

          <div className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.045] p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-md sm:p-6">
            <span aria-hidden className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#ff8a5c]/70 to-transparent" />
            {children}
          </div>
          {below}
          <p className="mt-6 flex items-center justify-center gap-2 text-tiny text-white/60">
            <Icon name="shield" className="h-4 w-4 text-[#9be7b8]" /> Secure sign-in · Your email is never shown to other people
          </p>
        </div>
      </div>
    </main>
  );
}

/** A labelled input with an icon on the left. */
export function Field({ label, icon, children }: { label: string; icon: IconName; children: React.ReactNode }) {
  return (
    <label className="block text-small font-semibold text-white/85">
      {label}
      <span className="relative mt-1.5 block">
        <Icon name={icon} className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/45" />
        {children}
      </span>
    </label>
  );
}

export function PasswordField({ label, value, onChange, autoComplete, testid, extra }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string; testid: string; extra?: React.ReactNode }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-small font-semibold text-white/85">
        <span className="flex items-center justify-between">{label}{extra}</span>
        <span className="relative mt-1.5 block">
          <Icon name="lock" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/45" />
          <input type={show ? "text" : "password"} autoComplete={autoComplete} maxLength={72} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} pr-20`} data-testid={testid} />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-2 my-auto h-10 rounded-xl px-3 text-tiny font-bold text-white/75 hover:bg-white/10" aria-label={show ? "Hide password" : "Show password"}>
            {show ? "Hide" : "Show"}
          </button>
        </span>
      </label>
    </div>
  );
}

/** Live checklist of the founder's password rules (same rules as passwordProblem in lib/auth). */
export function PasswordRules({ value }: { value: string }) {
  const rules = [
    { ok: value.length >= 8, text: "8+ characters" },
    { ok: /[A-Za-z]/.test(value), text: "A letter" },
    { ok: /[0-9]/.test(value), text: "A number" },
    { ok: /[^A-Za-z0-9\s]/.test(value), text: "A symbol (@ # ! $)" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-tiny" aria-label="Password rules" data-testid="password-rules">
      {rules.map((r) => (
        <li key={r.text} className={`flex items-center gap-1.5 ${r.ok ? "text-[#9be7b8]" : "text-white/60"}`} data-ok={r.ok}>
          <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full ${r.ok ? "bg-[#9be7b8]/20" : "border border-white/25"}`}>
            {r.ok && <Icon name="check" className="h-3 w-3" />}
          </span>
          {r.text}
        </li>
      ))}
    </ul>
  );
}

export function Alert({ text }: { text: string }) {
  return text ? <p role="alert" className="rounded-2xl border border-[#ffb4c4]/25 bg-[#ffb4c4]/10 px-4 py-3 text-small text-[#ffd0da]">{text}</p> : null;
}

export function Spinner() {
  return <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-navy/30 border-t-navy" />;
}
