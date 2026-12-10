"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Glows } from "@/components/landing/Glows";
import { Turnstile, TURNSTILE_KEY } from "@/components/auth/Turnstile";
import {
  authEnabled, db, getSession, nextPath, passwordProblem, requestReset, resendVerification, signInWithPassword, signUp,
  updatePassword, validEmail, verifyEmailCode,
} from "@/lib/auth";

// Sign in with email + password (founder's decision, 10 Dec 2026). The email is verified once, when the account is
// made. Forgot the password? A reset link goes by email (a code from the same email works too).
const box = "w-full min-h-14 rounded-2xl border border-white/15 bg-black/20 px-4 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";
const primary = "flex min-h-14 w-full items-center justify-center rounded-full bg-white px-6 font-bold text-navy transition active:scale-[0.98] disabled:opacity-50";
const link = "min-h-11 underline underline-offset-4";
const RESEND_AFTER = 60;

type Step = "signin" | "signup" | "verify" | "forgot" | "reset-sent" | "new-password" | "name";

function Alert({ text }: { text: string }) {
  return text ? <p role="alert" className="rounded-2xl bg-[#ffb4c4]/15 px-4 py-3 text-small text-[#ffd0da]">{text}</p> : null;
}

function PasswordField({ label, value, onChange, autoComplete, testid }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string; testid: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block text-small font-semibold">
      {label}
      <span className="relative mt-1 block">
        <input type={show ? "text" : "password"} autoComplete={autoComplete} maxLength={72} value={value} onChange={(e) => onChange(e.target.value)} className={`${box} pr-20`} data-testid={testid} />
        <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-2 my-auto h-11 rounded-full px-3 text-tiny font-bold text-white/80" aria-label={show ? "Hide password" : "Show password"}>
          {show ? "Hide" : "Show"}
        </button>
      </span>
    </label>
  );
}

export default function Login() {
  const router = useRouter();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [step, setStep] = useState<Step>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    setEnabled(authEnabled());
    const q = new URLSearchParams(window.location.search);
    if (q.get("mode") === "signup") setStep("signup");
    if (q.get("mode") === "new-password") { setStep("new-password"); return; } // came from a reset link
    if (q.get("mode") === "name") { // email just verified: choose the name others see
      getSession().then((s) => { if (s) { setUserId(s.user.id); setStep("name"); } });
      return;
    }
    getSession().then((s) => { if (s) router.replace(nextPath()); });
  }, [router]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const go = (s: Step) => { setStep(s); setError(""); setNote(""); };
  const usedCaptcha = () => { setCaptcha(null); setCaptchaReset((n) => n + 1); }; // a Turnstile token works only once
  const needCaptcha = () => (TURNSTILE_KEY && !captcha ? "Please complete the \"I'm not a robot\" check." : "");
  const rememberNext = () => { try { sessionStorage.setItem("dilo-next", nextPath()); } catch { /* ignore */ } };

  /** Signed in: old accounts without a name choose one; everyone else goes on. */
  async function afterSignIn(uid: string) {
    setUserId(uid);
    const p = await db<{ display_name: string }[]>(`profiles?id=eq.${uid}&select=display_name`);
    setBusy(false);
    if (p.ok && p.value[0] && p.value[0].display_name !== "New member") return router.replace(nextPath());
    go("name");
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!validEmail(email)) return setError("Please enter a valid email address. · सही email लिखें।");
    if (!password) return setError("Please type your password.");
    const c = needCaptcha(); if (c) return setError(c);
    setBusy(true);
    const r = await signInWithPassword(email, password, captcha ?? undefined);
    usedCaptcha();
    if (!r.ok) { setBusy(false); return setError(r.error); }
    await afterSignIn(r.value.user.id);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const n = name.trim();
    if (n.length < 2 || n.length > 40) return setError("Please write your name (2–40 letters).");
    if (!validEmail(email)) return setError("Please enter a valid email address. · सही email लिखें।");
    const p = passwordProblem(password, email); if (p) return setError(p);
    if (password !== password2) return setError("The two passwords are not the same.");
    const c = needCaptcha(); if (c) return setError(c);
    setBusy(true);
    rememberNext();
    const r = await signUp(email, password, n, captcha ?? undefined);
    usedCaptcha();
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.value.session) return router.replace(nextPath()); // email checks switched off in Supabase
    setPassword(""); setPassword2(""); setCode(""); setWait(RESEND_AFTER);
    go("verify");
  }

  async function resend() {
    setError(""); setNote("");
    const c = needCaptcha(); if (c) return setError(c);
    setBusy(true);
    const r = step === "verify" ? await resendVerification(email, captcha ?? undefined) : await requestReset(email, captcha ?? undefined);
    usedCaptcha();
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setWait(RESEND_AFTER); setNote("Sent again. Please check your email (and Spam).");
  }

  async function typedCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\d{6,10}$/.test(code.replace(/\s/g, ""))) return setError("Please type the code from the email (only numbers).");
    setBusy(true);
    const r = await verifyEmailCode(email, code, step === "verify" ? "email" : "recovery");
    if (!r.ok) { setBusy(false); return setError(r.error); }
    if (step === "reset-sent") { setBusy(false); setCode(""); return go("new-password"); }
    await afterSignIn(r.value.user.id);
  }

  async function forgot(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!validEmail(email)) return setError("Please enter a valid email address. · सही email लिखें।");
    const c = needCaptcha(); if (c) return setError(c);
    setBusy(true);
    rememberNext();
    const r = await requestReset(email, captcha ?? undefined);
    usedCaptcha();
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setCode(""); setWait(RESEND_AFTER);
    go("reset-sent");
  }

  async function newPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const s = await getSession();
    const p = passwordProblem(password, s?.user.email ?? ""); if (p) return setError(p);
    if (password !== password2) return setError("The two passwords are not the same.");
    setBusy(true);
    const r = await updatePassword(password);
    if (!r.ok) { setBusy(false); return setError(r.error); }
    setPassword(""); setPassword2("");
    if (s) await afterSignIn(s.user.id); else setBusy(false);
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

  const emailField = (
    <label className="block text-small font-semibold">
      Email
      <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${box} mt-1`} />
    </label>
  );
  const robot = <Turnstile onToken={setCaptcha} resetKey={captchaReset} />;
  const tabs = (
    <div className="mt-8 grid grid-cols-2 gap-1 rounded-full border border-white/15 p-1" role="tablist" aria-label="Sign in or create an account">
      {(["signin", "signup"] as const).map((t) => (
        <button key={t} type="button" role="tab" aria-selected={step === t} onClick={() => go(t)} data-testid={`login-tab-${t}`}
          className={`min-h-11 rounded-full text-small font-bold ${step === t ? "bg-white text-navy" : "text-white/80"}`}>
          {t === "signin" ? "Sign in" : "Create account"}
        </button>
      ))}
    </div>
  );
  const codeBox = (label: string) => (
    <form onSubmit={typedCode} noValidate className="space-y-3">
      <label className="block text-small font-semibold">
        {label}
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" className={`${box} mt-1 text-center text-heading tracking-[0.4em]`} />
      </label>
      <button type="submit" disabled={busy} className={primary}>{busy ? "Checking…" : "Continue · आगे बढ़ें"}</button>
    </form>
  );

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
        ) : step === "signin" ? (
          <>
            {tabs}
            <form onSubmit={signIn} noValidate className="mt-6 space-y-4" data-testid="login-email">
              <h1 className="text-center text-title font-extrabold">Sign in to DILO</h1>
              {emailField}
              <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" testid="login-password" />
              {robot}
              <Alert text={error} />
              <button type="submit" disabled={busy} className={primary}>{busy ? "Signing in…" : "Sign in · अंदर जाएँ"}</button>
              <div className="flex justify-between text-small">
                <button type="button" className={link} onClick={() => go("forgot")} data-testid="login-forgot">Forgot password?</button>
                <button type="button" className={link} onClick={() => go("signup")}>New here? Create account</button>
              </div>
            </form>
          </>
        ) : step === "signup" ? (
          <>
            {tabs}
            <form onSubmit={create} noValidate className="mt-6 space-y-4" data-testid="login-signup">
              <h1 className="text-center text-title font-extrabold">Create your DILO account</h1>
              <label className="block text-small font-semibold">
                Your name · आपका नाम
                <input autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunita Sharma" className={`${box} mt-1`} />
              </label>
              {emailField}
              <PasswordField label="Choose a password" value={password} onChange={setPassword} autoComplete="new-password" testid="signup-password" />
              <PasswordField label="Type it again" value={password2} onChange={setPassword2} autoComplete="new-password" testid="signup-password2" />
              <p className="text-tiny text-white/60">At least 8 characters, with a letter, a number and a special character (like @ # ! $). कम से कम 8 अक्षर: अक्षर, अंक और एक special character।</p>
              {robot}
              <Alert text={error} />
              <button type="submit" disabled={busy} className={primary}>{busy ? "Creating…" : "Create account · खाता बनाएँ"}</button>
              <p className="text-center text-tiny text-white/60">
                By continuing you agree to how we use your email in the <Link href="/privacy/" className="underline">privacy notice</Link>. We never show your email to other people.
              </p>
            </form>
          </>
        ) : step === "verify" || step === "reset-sent" ? (
          <section className="mt-8 space-y-4" data-testid={step === "verify" ? "login-verify" : "login-reset-sent"}>
            <h1 className="text-center text-title font-extrabold">Check your email</h1>
            <p className="text-center text-white/70">
              We sent an email to <b className="text-white">{email.trim().toLowerCase()}</b>.{" "}
              {step === "verify" ? "Open the link in it to verify your email (only this once)." : "Open the link in it to choose a new password."} It can take a minute; check Spam too.
            </p>
            {codeBox("Or type the code from the email")}
            <Alert text={error} />
            {note && <p role="status" className="text-center text-small text-[#9be7b8]">{note}</p>}
            {robot}
            <div className="flex justify-between text-small">
              <button type="button" className={link} onClick={() => go(step === "verify" ? "signup" : "forgot")}>Change email</button>
              <button type="button" className={`${link} disabled:no-underline disabled:opacity-60`} disabled={wait > 0 || busy} onClick={resend} data-testid="login-resend">
                {wait > 0 ? `Send again in ${wait}s` : "Send the email again"}
              </button>
            </div>
          </section>
        ) : step === "forgot" ? (
          <form onSubmit={forgot} noValidate className="mt-8 space-y-4" data-testid="login-forgot-form">
            <h1 className="text-center text-title font-extrabold">Forgot your password?</h1>
            <p className="text-center text-white/70">Write your email. We&apos;ll send a link to choose a new password. · नया password बनाने का link email पर आएगा।</p>
            {emailField}
            {robot}
            <Alert text={error} />
            <button type="submit" disabled={busy} className={primary}>{busy ? "Sending…" : "Send reset link"}</button>
            <button type="button" className={`${link} block w-full text-center text-small`} onClick={() => go("signin")}>Back to sign in</button>
          </form>
        ) : step === "new-password" ? (
          <form onSubmit={newPassword} noValidate className="mt-8 space-y-4" data-testid="login-new-password">
            <h1 className="text-center text-title font-extrabold">Choose a new password</h1>
            <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" testid="new-password" />
            <PasswordField label="Type it again" value={password2} onChange={setPassword2} autoComplete="new-password" testid="new-password2" />
            <p className="text-tiny text-white/60">At least 8 characters, with a letter, a number and a special character (like @ # ! $).</p>
            <Alert text={error} />
            <button type="submit" disabled={busy} className={primary}>{busy ? "Saving…" : "Save new password"}</button>
          </form>
        ) : (
          <form onSubmit={saveName} noValidate className="mt-8 space-y-4" data-testid="login-name">
            <h1 className="text-center text-title font-extrabold">Welcome to DILO! 💛</h1>
            <p className="text-center text-white/70">What should your family call you? This name is shown only to people in your communities.</p>
            <label className="block text-small font-semibold">
              Your name · आपका नाम
              <input autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunita Sharma" className={`${box} mt-1`} />
            </label>
            <Alert text={error} />
            <button type="submit" disabled={busy} className={primary}>{busy ? "Saving…" : "Continue · आगे बढ़ें"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
