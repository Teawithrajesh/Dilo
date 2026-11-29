"use client";

import { MONTHS } from "@/lib/birthday";

const sel = "w-full rounded-2xl border border-white/15 bg-black/20 px-3 text-white focus:border-white/40 focus:outline-none [color-scheme:dark]";

/** Optional birthday (day + month only) and whether to tell the person's communities. */
export function BirthdayFields({ day, month, share, onChange }: { day: string; month: string; share: boolean; onChange: (v: { day: string; month: string; share: boolean }) => void }) {
  return (
    <fieldset className="space-y-3" data-testid="birthday-fields">
      <legend className="text-small font-semibold">
        🎂 Your birthday <span className="font-normal text-white/60">(optional, no year needed)</span>
      </legend>
      <div className="grid grid-cols-[5.5rem_1fr] gap-2">
        <label className="text-tiny text-white/70">
          Day
          <select aria-label="Birthday day" value={day} onChange={(e) => onChange({ day: e.target.value, month, share })} className={`${sel} mt-1 min-h-12`}>
            <option value="">–</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        <label className="text-tiny text-white/70">
          Month
          <select aria-label="Birthday month" value={month} onChange={(e) => onChange({ day, month: e.target.value, share })} className={`${sel} mt-1 min-h-12`}>
            <option value="">–</option>
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </label>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small">
        <input type="checkbox" checked={share} disabled={!day || !month} onChange={(e) => onChange({ day, month, share: e.target.checked })} className="h-5 w-5 accent-[#fe8f02]" />
        <span>
          Tell my communities on my birthday
          <span className="block text-tiny text-white/60">Off by default. Only people in your communities see it, on the day.</span>
        </span>
      </label>
    </fieldset>
  );
}

/** "" for empty, otherwise a birthday; undefined if only one of the two is chosen. */
export function toBirthday(day: string, month: string): { d: number; m: number } | null | undefined {
  if (!day && !month) return null;
  if (!day || !month) return undefined;
  return { d: Number(day), m: Number(month) };
}
