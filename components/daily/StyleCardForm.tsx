"use client";

import { useState } from "react";
import { TONES, type Build, type Height, type StyleCard, type StylePref, type Tone, type Undertone, type Wear } from "@/lib/style/rules";

const chip = (on: boolean) => `inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-small font-semibold transition ${on ? "border-orange bg-orange/20 text-white" : "border-white/20 text-white/85 hover:border-white/40"}`;

function Choice<T extends string>({ legend, help, value, options, onChange }: { legend: string; help?: string; value: T | null; options: { id: T; label: string; swatch?: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-display font-bold">{legend}</legend>
      {help && <p className="text-tiny text-white/65">{help}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)} className={chip(value === o.id)}>
            {o.swatch && <span aria-hidden className="h-5 w-5 rounded-full border border-white/40" style={{ background: o.swatch }} />}
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Two-minute style card. No photo; only simple choices. Stays on this phone. */
export function StyleCardForm({ initial, onSave }: { initial?: StyleCard | null; onSave: (c: StyleCard) => void }) {
  const [wear, setWear] = useState<Wear | null>(initial?.wear ?? null);
  const [tone, setTone] = useState<Tone | null>(initial?.tone ?? null);
  const [undertone, setUndertone] = useState<Undertone | null>(initial?.undertone ?? null);
  const [height, setHeight] = useState<Height | null>(initial?.height ?? null);
  const [build, setBuild] = useState<Build | null>(initial?.build ?? null);
  const [pref, setPref] = useState<StylePref | null>(initial?.pref ?? "both");
  const [err, setErr] = useState<string | null>(null);

  return (
    <form
      noValidate
      data-testid="style-card-form"
      className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.04] p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!wear || !tone || !undertone || !height || !build || !pref) return setErr("Please choose one option in every section.");
        onSave({ wear, tone, undertone, height, build, pref });
      }}
    >
      <p className="text-small text-white/75">🔒 कोई photo नहीं। ये जानकारी सिर्फ़ आपके phone पर रहती है, किसी और को नहीं दिखती। · No photo. Only you see this.</p>
      <Choice legend="I usually wear" value={wear} onChange={setWear} options={[{ id: "women", label: "Women's styles" }, { id: "men", label: "Men's styles" }]} />
      <Choice legend="Skin tone" value={tone} onChange={setTone} options={TONES} />
      <Choice legend="Undertone" help="Look at the veins on your wrist in daylight: greenish = warm, bluish/purple = cool, can't tell = neutral." value={undertone} onChange={setUndertone} options={[{ id: "warm", label: "Warm (greenish veins)" }, { id: "cool", label: "Cool (bluish veins)" }, { id: "neutral", label: "Neutral / not sure" }]} />
      <Choice legend="Height" value={height} onChange={setHeight} options={[{ id: "short", label: "Short (under 5'3\")" }, { id: "medium", label: "Medium" }, { id: "tall", label: "Tall (over 5'8\")" }]} />
      <Choice legend="Body shape" value={build} onChange={setBuild} options={[{ id: "lean", label: "Lean" }, { id: "balanced", label: "Balanced" }, { id: "fuller-lower", label: "Fuller hips / lower body" }, { id: "fuller-middle", label: "Fuller middle" }]} />
      <Choice legend="I like" value={pref} onChange={setPref} options={[{ id: "indian", label: "Indian wear" }, { id: "western", label: "Western wear" }, { id: "both", label: "Both" }]} />
      {err && <p role="alert" className="text-small text-[#ffd0da]">{err}</p>}
      <button type="submit" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-orange font-display font-bold text-navy">Save my style card</button>
    </form>
  );
}
