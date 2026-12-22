"use client";

// Real accounts: email + password through Supabase Auth (founder's decision, 10 Dec 2026).
// The email is verified once, when the account is made. Forgot the password? A reset link (or code) goes by email.
// Passwords go straight to Supabase over HTTPS and are kept there only as a hash; DILO's code and tables never store one.
// Only the public publishable key is used. The session (short-lived access token + refresh token) stays in this
// browser's localStorage, like Supabase's own library does.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const STORE = "dilo-auth";

export const authEnabled = () => !!URL_ && !!KEY && !KEY.startsWith("sb_secret_");
/** Live site (dilowish.com): real accounts only, no demo people. The phone build (preview/) keeps the demo. */
export const demoAllowed = () => !authEnabled();

export type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email?: string } };
export type AuthResult<T = true> = { ok: true; value: T } | { ok: false; error: string };

const base = () => ({ apikey: KEY, "Content-Type": "application/json" });

export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim()) && e.trim().length <= 254;

type AuthError = { msg?: string; message?: string; error_description?: string; error_code?: string; code?: string };
function friendly(status: number, body: AuthError): string {
  const raw = (body.msg || body.message || body.error_description || "").toLowerCase();
  const code = body.error_code || body.code || "";
  if (status === 429 || raw.includes("rate limit") || code.startsWith("over_")) return "Too many tries. Please wait a few minutes and try again. · थोड़ी देर बाद फिर कोशिश करें।";
  if (raw.includes("captcha") || code.startsWith("captcha")) return "Please complete the \"I'm not a robot\" check again.";
  if (code === "invalid_credentials" || raw.includes("invalid login credentials")) return "Email or password is wrong. · Email या password गलत है।";
  if (code === "email_not_confirmed" || raw.includes("email not confirmed")) return "Please verify your email first: open the link we sent you. · पहले email में भेजा link खोलें।";
  if (code === "same_password" || raw.includes("should be different")) return "Your new password must be different from the old one.";
  if (code === "weak_password" || raw.includes("password should") || raw.includes("weak password")) return "Please choose a stronger password: at least 8 characters, with a letter, a number and a special character (like @ # ! $).";
  if (code === "user_already_exists" || raw.includes("already registered")) return "This email already has an account. Please sign in, or use \"Forgot password?\".";
  if (code === "otp_expired" || raw.includes("expired") || raw.includes("invalid")) return "This link or code has expired or was already used. Please ask for a new one.";
  return "Something went wrong. Please try again.";
}

async function call<T>(path: string, body: unknown, token?: string, method = "POST"): Promise<AuthResult<T>> {
  try {
    const res = await fetch(`${URL_}/auth/v1/${path}`, {
      method,
      headers: { ...base(), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) return { ok: false, error: friendly(res.status, json) };
    return { ok: true, value: json as T };
  } catch {
    return { ok: false, error: "No internet? Please check your connection and try again." };
  }
}
const post = <T,>(path: string, body: unknown, token?: string) => call<T>(path, body, token);

const okPath = (n: string) => n.startsWith("/") && !n.startsWith("//") && !n.includes("\\");

/** After login, go back where the person came from (e.g. an invite link). Only paths on this site. Default: Home. */
export function nextPath(fallback = "/home/") {
  const n = new URLSearchParams(window.location.search).get("next") ?? "";
  if (okPath(n)) return n;
  try { const k = sessionStorage.getItem("dilo-next") ?? ""; if (okPath(k)) return k; } catch { /* ignore */ }
  return fallback;
}

/** Remember where to go after an email step (?next, else the fallback, e.g. the welcome tour for a new account). */
export function rememberNext(fallback?: string) {
  const n = new URLSearchParams(window.location.search).get("next") ?? "";
  try { sessionStorage.setItem("dilo-next", okPath(n) ? n : fallback ?? nextPath()); } catch { /* ignore */ }
}

/** Where to go now; forgets the remembered place so it is used only once. */
export function takeNext(fallback?: string) {
  const to = nextPath(fallback);
  try { sessionStorage.removeItem("dilo-next"); } catch { /* ignore */ }
  return to;
}

const clean = (email: string) => email.trim().toLowerCase();
const captchaOf = (t?: string) => (t ? { gotrue_meta_security: { captcha_token: t } } : {});
/** Where the links in DILO's emails come back to (must be in Supabase → URL Configuration → Redirect URLs). */
const back = () => `?redirect_to=${encodeURIComponent(`${window.location.origin}/auth/confirm/`)}`;

type TokenReply = { access_token: string; refresh_token: string; expires_in: number; expires_at?: number; user: Session["user"] };
function start(v: TokenReply): Session {
  const s: Session = {
    access_token: v.access_token,
    refresh_token: v.refresh_token,
    expires_at: v.expires_at ?? Math.floor(Date.now() / 1000) + (v.expires_in || 3600),
    user: { id: v.user.id, email: v.user.email },
  };
  save(s);
  return s;
}

/** A password DILO accepts: 8–72 characters with a letter, a number and a special character (founder, 10 Dec 2026),
 *  not an obvious one, not the email itself. */
const OBVIOUS = ["password", "password1", "12345678", "123456789", "1234567890", "qwerty123", "abcd1234", "iloveyou", "11111111", "00000000", "india123", "dilo1234"];
export function passwordProblem(pw: string, email = ""): string {
  if (pw.length < 8) return "Your password needs at least 8 characters.";
  if (pw.length > 72) return "Your password can be at most 72 characters.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw) || !/[^A-Za-z0-9\s]/.test(pw)) return "Please use a letter, a number and a special character (like @ # ! $) in your password. · अक्षर, अंक और एक special character (@ # ! $) ज़रूरी है।";
  if (/^(.)\1+$/.test(pw) || OBVIOUS.includes(pw.toLowerCase())) return "That password is too easy to guess. Please choose another.";
  const user = clean(email).split("@")[0];
  if (user.length >= 4 && pw.toLowerCase().includes(user)) return "Please don't use your email in your password.";
  return "";
}

export type SignUpResult = { session: Session | null };
/** Makes an account. Supabase emails a link (or code) to verify the address once; until then there is no session. */
export async function signUp(email: string, password: string, name: string, captchaToken?: string): Promise<AuthResult<SignUpResult>> {
  const r = await post<Partial<TokenReply>>(`signup${back()}`, { email: clean(email), password, data: { display_name: name.trim() }, ...captchaOf(captchaToken) });
  if (!r.ok) return r;
  return { ok: true, value: { session: r.value.access_token && r.value.user ? start(r.value as TokenReply) : null } };
}

/** Signs in with email + password. */
export async function signInWithPassword(email: string, password: string, captchaToken?: string): Promise<AuthResult<Session>> {
  const r = await post<TokenReply>("token?grant_type=password", { email: clean(email), password, ...captchaOf(captchaToken) });
  return r.ok ? { ok: true, value: start(r.value) } : r;
}

/** Sends the verification email again (account made, link not opened yet). */
export const resendVerification = (email: string, captchaToken?: string) =>
  post<unknown>(`resend${back()}`, { type: "signup", email: clean(email), ...captchaOf(captchaToken) });

/** Forgot password: emails a reset link (and code). Says nothing about whether the email has an account. */
export const requestReset = (email: string, captchaToken?: string) =>
  post<unknown>(`recover${back()}`, { email: clean(email), ...captchaOf(captchaToken) });

/** A code typed from the email: "email" = verify a new account, "recovery" = reset the password. Starts the session. */
export async function verifyEmailCode(email: string, code: string, type: "email" | "recovery"): Promise<AuthResult<Session>> {
  const r = await post<TokenReply>("verify", { type, email: clean(email), token: code.replace(/\s/g, "") });
  return r.ok ? { ok: true, value: start(r.value) } : r;
}

/** A link from the email (?token_hash=…&type=…). Starts the session. */
export async function verifyEmailLink(tokenHash: string, type: "email" | "signup" | "recovery"): Promise<AuthResult<Session>> {
  const r = await post<TokenReply>("verify", { type: type === "signup" ? "email" : type, token_hash: tokenHash });
  return r.ok ? { ok: true, value: start(r.value) } : r;
}

/** A link from the email in Supabase's default style (#access_token=…&refresh_token=…). Starts the session. */
export async function sessionFromLink(access: string, refresh: string, expiresIn: number): Promise<AuthResult<Session>> {
  const u = await call<Session["user"]>("user", undefined, access, "GET");
  if (!u.ok) return u;
  return { ok: true, value: start({ access_token: access, refresh_token: refresh, expires_in: expiresIn, user: u.value }) };
}

/** Sets a new password for the signed-in person (after a reset link). */
export async function updatePassword(password: string): Promise<AuthResult<null>> {
  const s = await getSession();
  if (!s) return { ok: false, error: "This reset link has expired. Please ask for a new one." };
  const r = await call<unknown>("user", { password }, s.access_token, "PUT");
  return r.ok ? { ok: true, value: null } : r;
}

function save(s: Session | null) {
  try { if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE); } catch { /* private mode */ }
  try { window.dispatchEvent(new Event("dilo-auth")); } catch { /* ignore */ }
}

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) || "null");
    return s && typeof s.access_token === "string" && typeof s.refresh_token === "string" && s.user?.id ? s : null;
  } catch { return null; }
}

let refreshing: Promise<Session | null> | null = null;

/** The current session, refreshed if it is about to expire. Null when signed out. */
export async function getSession(): Promise<Session | null> {
  if (!authEnabled()) return null;
  const s = load();
  if (!s) return null;
  if (s.expires_at - 60 > Date.now() / 1000) return s;
  refreshing ??= (async () => {
    const r = await post<TokenReply>("token?grant_type=refresh_token", { refresh_token: s.refresh_token });
    const next = r.ok ? { access_token: r.value.access_token, refresh_token: r.value.refresh_token, expires_at: r.value.expires_at ?? Math.floor(Date.now() / 1000) + (r.value.expires_in || 3600), user: s.user } : null;
    save(next);
    return next;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

export async function signOut() {
  const s = load();
  save(null);
  if (s) await post("logout", {}, s.access_token);
}

/** Calls the database as the signed-in person. RLS decides what they may see or change. */
export async function db<T = unknown>(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<AuthResult<T>> {
  const s = await getSession();
  if (!s) return { ok: false, error: "Please sign in again." };
  try {
    const res = await fetch(`${URL_}/rest/v1/${path}`, {
      method: init.method ?? "GET",
      headers: { ...base(), Authorization: `Bearer ${s.access_token}`, ...(init.prefer ? { Prefer: init.prefer } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : null;
    if (!res.ok) {
      const m = String(json?.message ?? "");
      // Our database functions raise friendly English messages; show those, hide anything technical.
      return { ok: false, error: /^[A-Z][^{}<>]{3,160}$/.test(m) && !/violates|permission|relation|column|syntax/i.test(m) ? m : "Something went wrong. Please try again." };
    }
    return { ok: true, value: json as T };
  } catch {
    return { ok: false, error: "No internet? Please check your connection and try again." };
  }
}

/** True when this browser holds a real login (live build only). Synchronous, for first paint. */
export const hasSession = () => authEnabled() && !!load();

/** Calls a database function (RPC) as the signed-in person. */
export const rpc = <T = unknown,>(name: string, args: Record<string, unknown> = {}) => db<T>(`rpc/${name}`, { method: "POST", body: args });

/** Calls a database function that visitors may use too (e.g. invite_info). Signed in: as that person. */
export async function publicRpc<T = unknown>(name: string, args: Record<string, unknown> = {}): Promise<AuthResult<T>> {
  const s = await getSession();
  if (s) return rpc<T>(name, args);
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/${name}`, { method: "POST", headers: base(), body: JSON.stringify(args) });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: "Something went wrong. Please try again." };
    return { ok: true, value: (text ? JSON.parse(text) : null) as T };
  } catch {
    return { ok: false, error: "No internet? Please check your connection and try again." };
  }
}

/** Supabase Storage as the signed-in person (its own rules decide what is allowed). */
export async function storageFetch(path: string, init: { method?: string; body?: BodyInit; json?: unknown; type?: string; upsert?: boolean; cache?: string } = {}): Promise<AuthResult<unknown> & { status?: number }> {
  const s = await getSession();
  if (!s) return { ok: false, error: "Please sign in again." };
  try {
    const res = await fetch(`${URL_}/storage/v1/${path}`, {
      method: init.method ?? "GET",
      headers: { apikey: KEY, Authorization: `Bearer ${s.access_token}`, ...(init.json !== undefined ? { "Content-Type": "application/json" } : init.type ? { "Content-Type": init.type, "x-upsert": init.upsert ? "true" : "false", ...(init.cache ? { "cache-control": init.cache } : {}) } : {}) },
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, status: res.status, error: res.status === 413 ? "That photo is too big. Please choose another." : "The photo could not be saved. Please try again." };
    return { ok: true, value: text ? JSON.parse(text) : null };
  } catch {
    return { ok: false, error: "No internet? Please check your connection and try again." };
  }
}

export const supabaseUrl = () => URL_;

/** Storage for visitors too (signed in: as that person; otherwise with the public key only).
 *  Used to get short-lived links to photos of a PUBLISHED invitation; the storage rules decide. */
export async function publicStorageFetch(path: string, json: unknown): Promise<AuthResult<unknown>> {
  const s = await getSession();
  try {
    const res = await fetch(`${URL_}/storage/v1/${path}`, {
      method: "POST",
      headers: { ...base(), ...(s ? { Authorization: `Bearer ${s.access_token}` } : {}) },
      body: JSON.stringify(json),
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: "Photos could not be loaded." };
    return { ok: true, value: text ? JSON.parse(text) : null };
  } catch {
    return { ok: false, error: "No internet? Please check your connection and try again." };
  }
}
