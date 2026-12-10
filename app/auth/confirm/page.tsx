"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Glows } from "@/components/landing/Glows";
import { db, nextPath, sessionFromLink, verifyEmailLink } from "@/lib/auth";

// Where the links in DILO's emails land: "verify your email" (once, after making an account) and "reset your password".
// Two link styles work: ?token_hash=…&type=… (DILO's own email templates; checked only when the person taps Continue,
// so an email scanner opening the link can't use it up) and Supabase's default #access_token=… style.
type State = { s: "loading" } | { s: "ask"; hash: string; type: "email" | "signup" | "recovery" } | { s: "error"; text: string };
const primary = "flex min-h-14 w-full items-center justify-center rounded-full bg-white px-6 font-bold text-navy transition active:scale-[0.98] disabled:opacity-50";

export default function Confirm() {
  const router = useRouter();
  const [state, setState] = useState<State>({ s: "loading" });
  const [busy, setBusy] = useState(false);

  async function done(uid: string, type: string) {
    if (type === "recovery") return router.replace("/login/?mode=new-password");
    const p = await db<{ display_name: string }[]>(`profiles?id=eq.${uid}&select=display_name`);
    if (p.ok && p.value[0]?.display_name === "New member") return router.replace("/login/?mode=name");
    router.replace(nextPath());
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const h = new URLSearchParams(window.location.hash.slice(1));
    const bad = "This link has expired or was already used. Please ask for a new one. · यह link पुराना हो गया है।";
    if (h.get("error") || q.get("error")) { setState({ s: "error", text: bad }); return; }
    const access = h.get("access_token"), refresh = h.get("refresh_token");
    if (access && refresh) {
      const type = h.get("type") ?? "";
      history.replaceState(null, "", window.location.pathname); // don't leave tokens in the address bar
      void sessionFromLink(access, refresh, Number(h.get("expires_in")) || 3600).then((r) => (r.ok ? done(r.value.user.id, type) : setState({ s: "error", text: bad })));
      return;
    }
    const hash = q.get("token_hash") ?? "", type = q.get("type") ?? "";
    if (/^[A-Za-z0-9_-]{10,200}$/.test(hash) && (type === "email" || type === "signup" || type === "recovery")) setState({ s: "ask", hash, type });
    else setState({ s: "error", text: bad });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function go() {
    if (state.s !== "ask") return;
    setBusy(true);
    const r = await verifyEmailLink(state.hash, state.type);
    if (!r.ok) { setBusy(false); setState({ s: "error", text: r.error }); return; }
    await done(r.value.user.id, state.type);
  }

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 py-10 text-white" data-testid="auth-confirm">
      <Glows variant="soft" />
      <div className="relative mx-auto max-w-md text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="mx-auto h-auto w-20" />
        {state.s === "loading" ? (
          <p className="mt-8 text-white/70" aria-busy="true">One moment…</p>
        ) : state.s === "ask" ? (
          <section className="mt-8 space-y-4">
            <h1 className="text-title font-extrabold">{state.type === "recovery" ? "Choose a new password" : "Verify your email"}</h1>
            <p className="text-white/70">{state.type === "recovery" ? "Tap Continue to set a new password for your DILO account." : "Tap Continue to finish making your DILO account. You only do this once."}</p>
            <button type="button" className={primary} disabled={busy} onClick={go} data-testid="confirm-continue">{busy ? "Checking…" : "Continue · आगे बढ़ें"}</button>
          </section>
        ) : (
          <section className="mt-8 space-y-4">
            <h1 className="text-title font-extrabold">Link not working</h1>
            <p role="alert" className="text-white/70" data-testid="confirm-error">{state.text}</p>
            <Link href="/login/" className={primary}>Go to sign in</Link>
          </section>
        )}
      </div>
    </main>
  );
}
