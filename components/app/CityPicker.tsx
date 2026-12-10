"use client";

import { useId, useState } from "react";
import { STATES, citiesOf, stateOfCity } from "@/lib/cities";

/** Pick the State / UT first, then a city in it. Only the city id is saved (the state comes from the list). */
export function CityPicker({ value, onChange, selectClass, optional = false }: { value: string; onChange: (city: string) => void; selectClass: string; optional?: boolean }) {
  const id = useId();
  const [state, setState] = useState(() => stateOfCity(value));
  const opt = optional ? <span className="font-normal text-white/60"> (optional)</span> : null;
  const cities = citiesOf(state);
  function pickState(s: string) {
    setState(s);
    const list = citiesOf(s);
    onChange(list.length === 1 ? list[0].id : ""); // "Outside India" has nothing more to choose
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor={`${id}-state`} className="text-small font-semibold">राज्य · State{opt}</label>
        <select id={`${id}-state`} value={state} onChange={(e) => pickState(e.target.value)} className={`${selectClass} [&>option]:bg-navy`}>
          <option value="">चुनें · Choose a state</option>
          {STATES.map((s) => <option key={s.id} value={s.id}>{s.en} · {s.hi}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-city`} className="text-small font-semibold">शहर · City{opt}</label>
        <select id={`${id}-city`} value={value} disabled={!state} onChange={(e) => onChange(e.target.value)} className={`${selectClass} disabled:opacity-50 [&>option]:bg-navy`}>
          <option value="">{state ? "चुनें · Choose a city" : "पहले राज्य चुनें · Pick a state first"}</option>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.en} · {c.hi}</option>)}
        </select>
      </div>
    </div>
  );
}
