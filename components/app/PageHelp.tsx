"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { HELP_HIDDEN_KEY, helpFor } from "@/lib/features";

/**
 * "यह क्या है?" strip for the page you are on (text in lib/features.ts).
 * Open on the first visit. "समझ गया, छुपाएँ" hides it on this device; "? यह क्या है?" opens it again.
 */
const EVT = "dilo-help-change";
let memory = ""; // used when the browser blocks storage, so hiding still works for this visit

function read(): string {
  try { return localStorage.getItem(HELP_HIDDEN_KEY) ?? memory; } catch { return memory; }
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVT, cb); };
}
function hiddenIds(raw: string): string[] {
  try { const v: unknown = JSON.parse(raw || "[]"); return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []; } catch { return []; }
}
function setHidden(id: string, hide: boolean) {
  const ids = hiddenIds(read()).filter((x) => x !== id);
  const next = JSON.stringify(hide ? [...ids, id] : ids);
  memory = next;
  try { localStorage.setItem(HELP_HIDDEN_KEY, next); } catch { /* storage blocked: memory only */ }
  window.dispatchEvent(new Event(EVT));
}

export function PageHelp({ className = "" }: { className?: string }) {
  const help = helpFor(usePathname() ?? "");
  // null while the page is pre-rendered: the strip appears once the phone has read what you hid.
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const moved = useRef<"opened" | "closed" | null>(null);
  const openBtn = useRef<HTMLButtonElement>(null);
  const hideBtn = useRef<HTMLButtonElement>(null);

  const open = raw !== null && !!help && !hiddenIds(raw).includes(help.id);
  useEffect(() => {
    // keep keyboard focus on the button that replaced the one you pressed
    if (moved.current === "opened") hideBtn.current?.focus();
    if (moved.current === "closed") openBtn.current?.focus();
    moved.current = null;
  }, [open]);

  if (!help || raw === null) return null;
  const panelId = `page-help-${help.id}`;

  if (!open) {
    return (
      <div className={`flex justify-end ${className}`}>
        <button
          ref={openBtn}
          type="button"
          onClick={() => { moved.current = "opened"; setHidden(help.id, false); }}
          aria-expanded={false}
          aria-controls={panelId}
          data-testid="page-help-open"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#e8c473]/45 px-3.5 text-small font-semibold text-[#f3d892] transition hover:bg-[#e8c473]/10"
        >
          <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-[#e8c473] font-display text-tiny font-extrabold text-navy">?</span>
          यह क्या है?
        </button>
      </div>
    );
  }

  return (
    <section
      id={panelId}
      aria-label="यह क्या है? · What is this page"
      data-testid="page-help"
      data-help={help.id}
      className={`rounded-[1.35rem] border border-[#e8c473]/45 bg-gradient-to-br from-[#e8c473]/[0.16] via-white/[0.04] to-white/[0.02] p-4 text-white ${className}`}
    >
      <p className="text-small font-bold text-[#e8c473]">यह क्या है? <span className="text-tiny tracking-[0.2em]">· WHAT IS THIS</span></p>
      <p className="mt-1.5 leading-relaxed text-white/90">{help.one}</p>
      <ol className="mt-3 grid grid-cols-3 gap-2">
        {help.steps.map((s, i) => (
          <li key={s} className="rounded-xl bg-black/25 px-1.5 py-2 text-center text-small leading-snug">
            <b className="block font-display text-[#e8c473]">{i + 1}</b>
            {s}
          </li>
        ))}
      </ol>
      <button
        ref={hideBtn}
        type="button"
        onClick={() => { moved.current = "closed"; setHidden(help.id, true); }}
        data-testid="page-help-hide"
        className="mt-2 inline-flex min-h-11 items-center text-small font-semibold text-[#f3d892] underline-offset-4 hover:underline"
      >
        समझ गया, छुपाएँ
      </button>
    </section>
  );
}
