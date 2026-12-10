"use client";

import { useEffect, useRef } from "react";

// Cloudflare Turnstile: the free "I'm not a robot" check. Most people never have to tick anything.
// Only runs when a site key is configured (config/public-supabase.json → turnstileSiteKey).
export const TURNSTILE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

function loadScript(): Promise<TurnstileApi> {
  return new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    let s = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    if (!s) { s = document.createElement("script"); s.src = SRC; s.async = true; document.head.appendChild(s); }
    s.addEventListener("load", () => (window.turnstile ? resolve(window.turnstile) : reject()));
    s.addEventListener("error", () => reject());
  });
}

export function Turnstile({ onToken, resetKey }: { onToken: (t: string | null) => void; resetKey: number }) {
  const box = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  useEffect(() => {
    if (!TURNSTILE_KEY || !box.current) return;
    let id = ""; let gone = false;
    loadScript().then((t) => {
      if (gone || !box.current) return;
      id = t.render(box.current, {
        sitekey: TURNSTILE_KEY, theme: "dark", size: "flexible", language: "auto",
        callback: (tok: string) => cb.current(tok),
        "expired-callback": () => cb.current(null),
        "error-callback": () => cb.current(null),
      });
    }).catch(() => cb.current(null));
    return () => { gone = true; if (id) window.turnstile?.remove(id); };
  }, [resetKey]);
  if (!TURNSTILE_KEY) return null;
  return <div ref={box} className="min-h-[65px]" data-testid="turnstile" />;
}
