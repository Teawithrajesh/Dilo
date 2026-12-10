"use client";

// Real accounts (Step 2): sign-in with a one-time email code through Supabase Auth.
// Only the public publishable key is used. The session (short-lived access token + refresh token)
// stays in this browser's localStorage, like Supabase's own library does. No passwords exist.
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

function friendly(status: number, body: { msg?: string; message?: string; error_description?: string; error_code?: string }): string {
  const raw = (body.msg || body.message || body.error_description || "").toLowerCase();
  if (status === 429 || raw.includes("rate limit") || body.error_code === "over_email_send_rate_limit") return "Too many tries. Please wait a few minutes and try again. · थोड़ी देर बाद फिर कोशिश करें।";
  if (raw.includes("captcha")) return "Please complete the \"I'm not a robot\" check again.";
  if (raw.includes("expired") || raw.includes("invalid") || body.error_code === "otp_expired") return "That code is wrong or has expired. Please check it, or ask for a new code.";
  return "Something went wrong. Please try again.";
}

async function post<T>(path: string, body: unknown, token?: string): Promise<AuthResult<T>> {
  try {
    const res = await fetch(`${URL_}/auth/v1/${path}`, {
      method: "POST",
      headers: { ...base(), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) return { ok: false, error: friendly(res.status, json) };
    return { ok: true, value: json as T };
  } catch {
    return { ok: false, error: "No internet? Please check your connection and try again." };
  }
}

/** Step 1: email a one-time code. Creates the account the first time. */
export function sendCode(email: string, captchaToken?: string) {
  return post<unknown>("otp", {
    email: email.trim().toLowerCase(),
    create_user: true,
    ...(captchaToken ? { gotrue_meta_security: { captcha_token: captchaToken } } : {}),
  });
}

/** Step 2: check the code and start the session. */
export async function verifyCode(email: string, code: string): Promise<AuthResult<Session>> {
  const r = await post<{ access_token: string; refresh_token: string; expires_in: number; expires_at?: number; user: Session["user"] }>("verify", {
    type: "email", email: email.trim().toLowerCase(), token: code.replace(/\s/g, ""),
  });
  if (!r.ok) return r;
  const s: Session = {
    access_token: r.value.access_token,
    refresh_token: r.value.refresh_token,
    expires_at: r.value.expires_at ?? Math.floor(Date.now() / 1000) + (r.value.expires_in || 3600),
    user: { id: r.value.user.id, email: r.value.user.email },
  };
  save(s);
  return { ok: true, value: s };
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
    const r = await post<{ access_token: string; refresh_token: string; expires_in: number; expires_at?: number; user: Session["user"] }>("token?grant_type=refresh_token", { refresh_token: s.refresh_token });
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
export async function storageFetch(path: string, init: { method?: string; body?: BodyInit; json?: unknown; type?: string } = {}): Promise<AuthResult<unknown>> {
  const s = await getSession();
  if (!s) return { ok: false, error: "Please sign in again." };
  try {
    const res = await fetch(`${URL_}/storage/v1/${path}`, {
      method: init.method ?? "GET",
      headers: { apikey: KEY, Authorization: `Bearer ${s.access_token}`, ...(init.json !== undefined ? { "Content-Type": "application/json" } : init.type ? { "Content-Type": init.type, "x-upsert": "false" } : {}) },
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    });
    const text = await res.text();
    if (!res.ok) return { ok: false, error: res.status === 413 ? "That photo is too big. Please choose another." : "The photo could not be saved. Please try again." };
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
