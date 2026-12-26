"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Turnstile, TURNSTILE_KEY } from "@/components/auth/Turnstile";
import { Alert, AuthShell, Field, PasswordField, PasswordRules, Spinner, field, primaryBtn, textLink } from "@/components/auth/AuthShell";
import {
  authEnabled, db, getSession, passwordProblem, rememberNext, requestReset, resendVerification, signInWithPassword, signUp,
  takeNext, updatePassword, validEmail, verifyEmailCode,
} from "@/lib/auth";

// Sign in with email + password (founder's decision, 10 Dec 2026). The email is verified once, when the account is
// made. Forgot the password? A reset link goes by email (a code from the same email works too).
// Order of screens: new account -> verify email -> short welcome tour (/onboarding/) -> Home. Returning: sign in -> Home.
// The same flow runs on /login/ (full page) and in the start card on /welcome/ (embedded, founder 26 Dec 2026:
// sign up and sign in where a newcomer first looks). Nothing is faked: on the phone copy, without accounts, the card says so.
const RESEND_AFTER = 60;

type Step = "signin" | "signup" | "verify" | "forgot" | "reset-sent" | "new-password" | "name";
type ShellProps = { title: string; subtitle?: string; children: React.ReactNode; below?: React.ReactNode };

/** The welcome page's start card: the same steps, in one glass card instead of a full page. */
function CardShell({ title, subtitle, children, below }: ShellProps) {
  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-[#e8c473]/35 bg-white/[0.05] p-5 text-left shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] backdrop-blur-md sm:p-6" data-testid="start-card">
      <span aria-hidden className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#e8c473]/70 to-transparent" />
      <h2 className="font-display text-heading font-extrabold">{title}</h2>
      {subtitle && <p className="mt-1 text-small text-white/70">{subtitle}</p>}
      <div className="mt-4">{children}</div>
      {below}
    </div>
  );
}

/** `embedded`: the welcome page card (starts on Create account; #signin / #signup links pick the tab).
 *  `live`: this build has real accounts (from the server, so the card never flashes the wrong thing). */
export function LoginFlow({ embedded = false, live = false }: { embedded?: boolean; live?: boolean }) {
  const router = useRouter();
  const Shell = embedded ? CardShell : AuthShell;
  const [enabled, setEnabled] = useState<boolean | null>(embedded ? live : null);
  const [signedIn, setSignedIn] = useState(false);
  // The card loads the robot check only once someone starts filling it in (no Cloudflare script for every visitor).
  const [touched, setTouched] = useState(!embedded);
  const [step, setStep] = useState<Step>(embedded ? "signup" : "signin");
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
    if (embedded) {
      const fromHash = () => {
        const h = window.location.hash;
        if (h === "#signin" || h === "#signup") { setStep(h.slice(1) as Step); setError(""); setNote(""); }
      };
      fromHash();
      window.addEventListener("hashchange", fromHash);
      getSession().then((s) => { if (s) setSignedIn(true); });
      return () => window.removeEventListener("hashchange", fromHash);
    }
    setEnabled(authEnabled());
    const q = new URLSearchParams(window.location.search);
    if (q.get("mode") === "signup") setStep("signup");
    if (q.get("mode") === "new-password") { setStep("new-password"); return; } // came from a reset link
    if (q.get("mode") === "name") { // email just verified: choose the name others see
      getSession().then((s) => { if (s) { setUserId(s.user.id); setStep("name"); } });
      return;
    }
    getSession().then((s) => { if (s) router.replace(takeNext()); });
  }, [router, embedded]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const go = (s: Step) => { setStep(s); setError(""); setNote(""); };
  const usedCaptcha = () => { setCaptcha(null); setCaptchaReset((n) => n + 1); }; // a Turnstile token works only once
  const needCaptcha = () => (TURNSTILE_KEY && !captcha ? "Please complete the \"I'm not a robot\" check." : "");

  /** Signed in: old accounts without a name choose one; everyone else goes on. */
  async function afterSignIn(uid: string) {
    setUserId(uid);
    const p = await db<{ display_name: string }[]>(`profiles?id=eq.${uid}&select=display_name`);
    setBusy(false);
    if (p.ok && p.value[0] && p.value[0].display_name !== "New member") return router.replace(takeNext());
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
    rememberNext("/onboarding/");
    const r = await signUp(email, password, n, captcha ?? undefined);
    usedCaptcha();
    setBusy(false);
    if (!r.ok) return setError(r.error);
    if (r.value.session) return router.replace(takeNext()); // email checks switched off in Supabase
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
    router.replace(takeNext());
  }

  const emailField = (
    <Field label="Email" icon="mail">
      <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={field} />
    </Field>
  );
  const robot = touched && (
    <div>
      <p className="mb-1.5 text-tiny font-semibold uppercase tracking-[0.14em] text-white/55">Security check · Cloudflare</p>
      <Turnstile onToken={setCaptcha} resetKey={captchaReset} />
    </div>
  );
  const tabs = (
    <div className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-black/25 p-1" role="tablist" aria-label="Sign in or create an account">
      {(embedded ? (["signup", "signin"] as const) : (["signin", "signup"] as const)).map((t) => (
        <button key={t} type="button" role="tab" aria-selected={step === t} onClick={() => go(t)} data-testid={`login-tab-${t}`}
          className={`min-h-11 rounded-xl text-small font-bold transition ${step === t ? "bg-white text-navy shadow" : "text-white/70 hover:text-white"}`}>
          {embedded ? (t === "signin" ? "Sign in · अंदर आएँ" : "नया account · Sign up") : t === "signin" ? "Sign in" : "Create account"}
        </button>
      ))}
    </div>
  );
  const submit = (idle: string, working: string) => (
    <button type="submit" disabled={busy} className={primaryBtn}>{busy ? <><Spinner /> {working}</> : idle}</button>
  );
  const codeBox = (label: string) => (
    <form onSubmit={typedCode} noValidate className="space-y-3">
      <label className="block text-small font-semibold text-white/85">
        {label}
        <input inputMode="numeric" autoComplete="one-time-code" maxLength={12} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456"
          className="mt-1.5 w-full min-h-14 rounded-2xl border border-white/12 bg-white/[0.06] px-4 text-center font-display text-heading tracking-[0.4em] text-white placeholder:text-white/30 focus:border-[#ff8a5c] focus:outline-none focus:ring-4 focus:ring-[#ff4f8f]/20" />
      </label>
      {submit("Continue · आगे बढ़ें", "Checking…")}
    </form>
  );

  if (embedded && enabled === false) {
    return (
      <CardShell title="शुरू करें · Get started" subtitle="यह phone वाली copy है: इसमें नमूना (demo) चलता है, कुछ save नहीं होता।">
        <section className="space-y-3" data-testid="start-demo">
          <p className="text-small text-white/75">असली account <b className="text-white">dilowish.com</b> पर बनता है। यहाँ एक नमूना परिवार चुनकर पूरा app देखिए।</p>
          <Link href="/signin/" className={primaryBtn}>Demo देखें · Try the demo</Link>
        </section>
      </CardShell>
    );
  }

  if (embedded && signedIn) {
    return (
      <CardShell title="आप अंदर हैं · You're signed in" subtitle="आपका DILO तैयार है।">
        <Link href="/home/" className={primaryBtn} data-testid="start-open">मेरा DILO खोलें · Open my DILO</Link>
      </CardShell>
    );
  }

  if (enabled === false) {
    return (
      <AuthShell title="Your own account" subtitle="Real accounts work on dilowish.com.">
        <section className="space-y-4 text-center" data-testid="login-offline">
          <p className="text-white/75">This copy of the app runs only on your phone, so it shows the demo. Real accounts work on <b className="text-white">dilowish.com</b>.</p>
          <Link href="/signin/" className={primaryBtn}>Try the demo</Link>
        </section>
      </AuthShell>
    );
  }

  if (step === "signin" || step === "signup") {
    const signin = step === "signin";
    return (
      <Shell
        title={embedded ? "शुरू करें · Get started" : signin ? "Welcome back" : "Create your account"}
        subtitle={signin ? "Sign in to your family's DILO. · अपने DILO में आएँ।" : "It takes a minute. You verify your email only once. · बस एक मिनट।"}
        below={embedded ? (
          <p className="mt-4 text-center text-small text-white/70">
            बिना account पहले देखना है?{" "}
            <Link href="/invitations/" className={textLink} data-testid="start-try">निमंत्रण कार्ड देखें →</Link>
          </p>
        ) : (
          <p className="mt-5 text-center text-small text-white/70">
            {signin ? "New to DILO? " : "Already have an account? "}
            <button type="button" className={textLink} onClick={() => go(signin ? "signup" : "signin")}>{signin ? "Create an account" : "Sign in"}</button>
          </p>
        )}
      >
        <div onFocusCapture={() => setTouched(true)} onPointerDownCapture={() => setTouched(true)}>
        {tabs}
        {signin ? (
          <form onSubmit={signIn} noValidate className="space-y-4" data-testid="login-email">
            {emailField}
            <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" testid="login-password"
              extra={<button type="button" className="inline-flex min-h-11 items-center text-tiny font-semibold text-[#ffd27a] hover:underline" onClick={() => go("forgot")} data-testid="login-forgot">Forgot password?</button>} />
            {robot}
            <Alert text={error} />
            {submit("Sign in · अंदर जाएँ", "Signing in…")}
          </form>
        ) : (
          <form onSubmit={create} noValidate className="space-y-4" data-testid="login-signup">
            <Field label="Your name · आपका नाम" icon="user">
              <input autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunita Sharma" className={field} />
            </Field>
            {emailField}
            <PasswordField label="Choose a password" value={password} onChange={setPassword} autoComplete="new-password" testid="signup-password" />
            <PasswordRules value={password} />
            <PasswordField label="Type it again" value={password2} onChange={setPassword2} autoComplete="new-password" testid="signup-password2" />
            {robot}
            <Alert text={error} />
            {submit("Create account · खाता बनाएँ", "Creating…")}
            <p className="text-center text-tiny text-white/60">
              By continuing you agree to how we use your email in the <Link href="/privacy/" className="underline underline-offset-2">privacy notice</Link>.
            </p>
          </form>
        )}
        </div>
      </Shell>
    );
  }

  if (step === "verify" || step === "reset-sent") {
    return (
      <Shell title="Check your email" subtitle={step === "verify" ? "One last step: verify your email (only this once)." : "We sent you a link to choose a new password."}>
        <section className="space-y-4" data-testid={step === "verify" ? "login-verify" : "login-reset-sent"}>
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#ff4f8f]/30 to-orange/30">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="M3 6h18v12H3zM3 7l9 7 9-7" /></svg>
            </span>
            <p className="text-small text-white/75">
              Sent to <b className="break-all text-white">{email.trim().toLowerCase()}</b>.{" "}
              {step === "verify" ? "Open the link in it to verify your email." : "Open the link in it to choose a new password."} It can take a minute; check Spam too.
            </p>
          </div>
          {codeBox("Or type the code from the email")}
          <Alert text={error} />
          {note && <p role="status" className="text-center text-small text-[#9be7b8]">{note}</p>}
          {robot}
          <div className="flex justify-between text-small">
            <button type="button" className={textLink} onClick={() => go(step === "verify" ? "signup" : "forgot")}>Change email</button>
            <button type="button" className={`${textLink} disabled:no-underline disabled:opacity-60`} disabled={wait > 0 || busy} onClick={resend} data-testid="login-resend">
              {wait > 0 ? `Send again in ${wait}s` : "Send the email again"}
            </button>
          </div>
        </section>
      </Shell>
    );
  }

  if (step === "forgot") {
    return (
      <Shell title="Forgot your password?" subtitle="Write your email. We'll send a link to choose a new one. · नया password बनाने का link email पर आएगा।"
        below={<p className="mt-5 text-center"><button type="button" className={textLink} onClick={() => go("signin")}>← Back to sign in</button></p>}>
        <form onSubmit={forgot} noValidate className="space-y-4" data-testid="login-forgot-form">
          {emailField}
          {robot}
          <Alert text={error} />
          {submit("Send reset link", "Sending…")}
        </form>
      </Shell>
    );
  }

  if (step === "new-password") {
    return (
      <Shell title="Choose a new password" subtitle="Use something only you know.">
        <form onSubmit={newPassword} noValidate className="space-y-4" data-testid="login-new-password">
          <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" testid="new-password" />
          <PasswordRules value={password} />
          <PasswordField label="Type it again" value={password2} onChange={setPassword2} autoComplete="new-password" testid="new-password2" />
          <Alert text={error} />
          {submit("Save new password", "Saving…")}
        </form>
      </Shell>
    );
  }

  return (
    <Shell title="Welcome to DILO! 💛" subtitle="What should your family call you? Only people in your communities see this name.">
      <form onSubmit={saveName} noValidate className="space-y-4" data-testid="login-name">
        <Field label="Your name · आपका नाम" icon="user">
          <input autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Sunita Sharma" className={field} />
        </Field>
        <Alert text={error} />
        {submit("Continue · आगे बढ़ें", "Saving…")}
      </form>
    </Shell>
  );
}
