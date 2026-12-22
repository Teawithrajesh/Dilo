"use client";

import type { BizInvite } from "@/lib/biz/types";

/** Returns a copy of `inv` with the value at "a.b.c" replaced (only the objects on that path are copied). */
export function setAt(inv: BizInvite, path: string, value: unknown): BizInvite {
  const keys = path.split(".");
  const root: Record<string, unknown> = { ...(inv as unknown as Record<string, unknown>) };
  let cur = root;
  keys.slice(0, -1).forEach((k) => {
    const next = cur[k];
    cur[k] = Array.isArray(next) ? [...next] : { ...(next as Record<string, unknown>) };
    cur = cur[k] as Record<string, unknown>;
  });
  cur[keys[keys.length - 1]] = value;
  return root as unknown as BizInvite;
}

export function getAt(inv: BizInvite, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), inv);
}

export const fieldId = (path: string) => `f-${path.replace(/\./g, "-")}`;

/** One labelled input. Empty is always allowed: an empty field simply isn't printed. */
export function Field({ path, inv, onSet, en, hi, max, type = "text", area = false, placeholder, hint, error, inputMode, wide = false }: {
  path: string;
  inv: BizInvite;
  onSet: (path: string, value: string) => void;
  en: string;
  hi?: string;
  max?: number;
  type?: "text" | "date" | "time" | "url" | "tel";
  area?: boolean;
  placeholder?: string;
  hint?: string;
  error?: string;
  inputMode?: "text" | "numeric" | "tel" | "url";
  wide?: boolean;
}) {
  const id = fieldId(path);
  const value = String(getAt(inv, path) ?? "");
  const cls = `mt-1 block w-full rounded-xl border bg-white/[0.06] px-3 py-2.5 text-[1rem] text-white placeholder:text-white/35 focus:border-[#ffb36b] focus:outline-none ${error ? "border-[#ff9b8a]" : "border-white/15"}`;
  return (
    <label htmlFor={id} className={`block text-small font-semibold ${wide ? "sm:col-span-2" : ""}`}>
      <span>{en}</span>{hi && <span className="font-normal text-white/55" lang="hi"> · {hi}</span>}
      {area
        ? <textarea id={id} data-testid={id} value={value} maxLength={max} rows={3} placeholder={placeholder} className={`${cls} resize-y`} onChange={(e) => onSet(path, e.target.value)} aria-invalid={!!error} />
        : <input id={id} data-testid={id} type={type} value={value} maxLength={max} placeholder={placeholder} inputMode={inputMode} className={`${cls} ${type === "date" || type === "time" ? "[color-scheme:dark]" : ""}`} onChange={(e) => onSet(path, e.target.value)} aria-invalid={!!error} />}
      {hint && !error && <span className="mt-1 block text-tiny font-normal text-white/50">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-tiny font-normal text-[#ffd0da]">{error}</span>}
    </label>
  );
}

/** A collapsible group of fields. */
export function Section({ id, title, hi, open, onToggle, children, filled }: { id: string; title: string; hi: string; open: boolean; onToggle: (id: string) => void; children: React.ReactNode; filled?: string }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.04]" data-testid={`sec-${id}`} data-open={open ? "1" : "0"}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`sec-body-${id}`} onClick={() => onToggle(id)} className="flex min-h-14 w-full items-center gap-3 px-4 text-left">
          <span className="flex-1">
            <span className="font-display font-bold">{title}</span> <span className="text-small text-white/55" lang="hi">· {hi}</span>
            {filled && !open && <span className="block truncate text-tiny text-white/50">{filled}</span>}
          </span>
          <span aria-hidden className={`text-white/60 transition ${open ? "rotate-180" : ""}`}>▾</span>
        </button>
      </h3>
      {open && <div id={`sec-body-${id}`} className="grid gap-3 px-4 pb-4 sm:grid-cols-2">{children}</div>}
    </section>
  );
}

/** A row of choice buttons (radio group). */
export function Choice<T extends string>({ label, value, options, onPick, testId }: { label: string; value: T; options: { id: T; name: string; style?: React.CSSProperties }[]; onPick: (v: T) => void; testId: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2" data-testid={testId}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onPick(o.id)} style={o.style} data-testid={`${testId}-${o.id}`}
          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold transition ${value === o.id ? "border-[#ffb36b] bg-[#ffb36b]/15 text-[#ffd9b3]" : "border-white/15 text-white/80 hover:bg-white/[0.06]"}`}>
          {o.name}
        </button>
      ))}
    </div>
  );
}
