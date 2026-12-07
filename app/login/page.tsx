"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Glows } from "@/components/landing/Glows";
import { Turnstile, TURNSTILE_KEY } from "@/components/auth/Turnstile";
import { authEnabled, db, getSession, sendCode, validEmail, verifyCode } from "@/lib/auth";

const box = "w-full min-h-14 rounded-2xl border border-white/15 bg-black/20 px-4 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";
const primary = "flex min-h-14 w-full items-center justify-center rounded-full bg-white px-6 font-bold text-navy transition active:scale-[0.98] disabled:opacity-50";
const RESEND_AFTER = 60;

type Step = "email" | "code" | "name";

export default function Login() {
  const router = useRouter();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);

  /** After login, go back where the person came from (e.g. an invite link). Only paths on this site. */
  const nextPath = () => {
    const n = new URLSearchParams(window.location.search).get("next") ?? "";
    return n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") ? n : "/account/";
  };

  useEffect(() => {
    setEnabled(authEnabled());
    getSession().then((s) => { if (s) router.replace(nextPath()); });
  }, [router]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setError("");
    if (!validEmail(email)) return setError("Please enter a valid email address. · सही email लिखें।");
    if (TURNSTILE_KEY && !captcha) return setError("Please complete the \"I'm not a robot\" check.");
    setBusy(true);
    const r = await sendCode(email, captcha ?? undefined);
    setBusy(false);
    setCaptcha(null); setCaptchaReset((n) => n + 1); // a Turnstile token works only once
    if (!r.ok) return setError(r.error);
    setStep("code"); setCode(""); setWait(RESEND_AFTER);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\d{6,10}$/.test(code.replace(/\s/g, ""))) return setError("Please type the code from the email (only numbers).");
    setBusy(true);
    const r = await verifyCode(email, code);
    if (!r.ok) { setBusy(false); return setError(r.error); }
    setUserId(r.value.user.id);
    const p = await db<{ display_name: string }[]>(`profiles?id=eq.${r.value.user.id}&select=display_name`);
    setBusy(false);
    if (p.ok && p.value[0] && p.value[0].display_name !== "New member") return router.replace(nextPath());
    setStep("name");
  }

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const n = name.trim();
    if (n.length < 2 || n.length > 40) return setError("Please write your name (2–40 letters).");
    setBusy(true);
    const r = await db(`profiles?id=eq.${userId}`, { method: "PATCH", body: { display_name: n }, prefer: "return=minimal" });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    router.replace(nextPath());
  }

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 py-10 text-white">
      <Glows variant="soft" />
      <div className="relative mx-auto max-w-md">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="mx-auto h-auto w-20" />

        {enabled === false ? (
          <section className="mt-8 text-center" data-testid="login-offline">
            <h1 className="text-title font-extrabold">Your own account</h1>
            <p className="mt-3 text-white/70">Real accounts work on <b className="text-white">dilowish.com</b>. This copy of the app runs only on your phone, so it shows the demo.</p>
            <Link href="/signin/" className={`${primary} mt-6`}>Try the demo</Link>
          </section>
        ) : step === "email" ? (
          <form onSubmit={send} noValidate className="mt-8 space-y-4" data-testid="login-email">
            <h1 className="text-center text-title font-extrabold">Sign in to DILO</h1>
            <p className="text-center text-white/70">अपने email से — कोई password नहीं। We&apos;ll email you a one-time code.</p>
            <label className="block text-small font-semibold">
              Email
              <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${box} mt-1`} />
            </label>
            <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
            {error && <p role="alert" className="rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{error}</p>}
            <button type="submit" disabled={busy} className={primary}>{busy ? "Sending…" : "Send code · कोड भेजें"}</button>
            <p className="text-center text-tiny text-white/60">
              By continuing you agree to how we use your email in the <Link href="/privacy/" className="underline">privacy notice</Link>. We never show your email to other people.
            </p>
          </form>
        ) : step === "code" ? (
          <form onSubmit={verify} noValidate className="mt-8 space-y-4" data-testid="login-code">
            <h1 className="text-center text-title font-extrabold">Check your email</h1>
            <p className="text-center text-white/70">We sent a code to <b className="text-white">{email.trim().toLowerCase()}</b>. It can take a minute; check Spam too.</p>
            <label className="block text-small font-semibold">
              Code from the email
              <input inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" className={`${box} mt-1 text-center text-heading tracking-[0.4em]`} />
            </label>
            {error && <p role="alert" className="rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{error}</p>}
            <button type="submit" disabled={busy} className={primary}>{busy ? "Checking…" : "Sign in · अंदर जाएँ"}</button>
            <div className="flex justify-between text-small">
              <button type="button" className="min-h-11 underline" onClick={() => { setStep("email"); setError(""); }}>Change email</button>
              <button type="button" className="min-h-11 underline disabled:no-underline disabled:opacity-60" disabled={wait > 0 || busy} onClick={() => { setStep("email"); setError(""); }}>
                {wait > 0 ? `New code in ${wait}s` : "Send a new code"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={saveName} noValidate className="mt-8 space-y-4" data-testid="login-name">
            <h1 className="text-center text-title font-extrabold">Welcome to DILO! 💛</h1>
            <p className="text-center text-white/70">What should your family call you? This name is shown only to people in your communities.</p>
            <label className="block text-small font-semibold">
              Your name · आपका नाम
              <input autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunita Sharma" className={`${box} mt-1`} />
            </label>
            {error && <p role="alert" className="rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{error}</p>}
            <button type="submit" disabled={busy} className={primary}>{busy ? "Saving…" : "Continue · आगे बढ़ें"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
