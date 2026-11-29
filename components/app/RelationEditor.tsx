"use client";

import { useState } from "react";
import { useDemo } from "@/lib/demo/store";
import type { PersonId } from "@/lib/demo/data";

const SUGGESTIONS = ["पापा", "मम्मी", "भाई", "बहन", "दादा", "दादी", "नाना", "नानी", "चाचा", "चाची", "मामा", "मामी", "बुआ", "फूफा", "मौसी", "मौसा", "ताऊ", "ताई", "भाभी", "जीजा", "भतीजा", "भतीजी", "Cousin", "दोस्त"];
const box = "w-full rounded-2xl border border-white/15 bg-black/20 px-4 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";

/** "Who is this to me?" — a private label, like saving a contact's name. Only I see it. */
export function RelationEditor({ personId, name }: { personId: PersonId; name: string }) {
  const d = useDemo();
  const current = d.relationOf(personId);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(current ?? "");
  const [err, setErr] = useState<string | null>(null);

  function save(v: string) {
    const r = d.setRelation(personId, v);
    if (!r.ok) return setErr(r.error);
    setErr(null);
    setOpen(false);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => { setValue(current ?? ""); setOpen(true); }} className="inline-flex min-h-11 items-center rounded-full px-3 text-small font-semibold text-white/80">
        ✏️ {current ? "रिश्ता बदलें" : "रिश्ता जोड़ें"}<span className="sr-only"> · {name}</span>
      </button>
    );
  }
  return (
    <div className="mt-2 w-full rounded-2xl border border-white/10 bg-black/15 p-3" data-testid="relation-editor">
      <p className="text-small font-semibold">{name} आपके कौन हैं?</p>
      <p className="text-tiny text-white/65">सिर्फ़ आपको दिखेगा, जैसे phone में contact का नाम। · Only you see this.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" onClick={() => setValue(s)} className={`inline-flex min-h-11 items-center rounded-full border px-3 text-small ${value === s ? "border-orange bg-orange/20" : "border-white/20"}`}>
            {s}
          </button>
        ))}
      </div>
      <label className="mt-2 block text-tiny text-white/70">
        या ख़ुद लिखें · Or type it
        <input value={value} maxLength={24} onChange={(e) => setValue(e.target.value)} placeholder="जैसे: छोटी मामी" className={`${box} mt-1 min-h-11`} />
      </label>
      {err && <p role="alert" className="mt-2 text-small text-[#ffd0da]">{err}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => save(value)} className="inline-flex min-h-11 items-center rounded-full bg-orange px-5 text-small font-bold text-navy">Save</button>
        {current && <button type="button" onClick={() => save("")} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-small">Remove</button>}
        <button type="button" onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-small">Cancel</button>
      </div>
    </div>
  );
}
