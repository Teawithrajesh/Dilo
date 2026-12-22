"use client";

import { useState } from "react";
import { LIMITS, originalStyle, type Problem } from "@/lib/biz/format";
import { FONTS } from "@/lib/biz/paint";
import { BIZ_TEMPLATES, bizTemplateById, paletteOf } from "@/lib/biz/templates";
import { STYLE_TARGETS, type BizInvite, type FontId, type PhotoRef, type SlotId, type StyleTarget, type TextStyle } from "@/lib/biz/types";
import type { Img } from "@/lib/biz/paint";
import { BizCanvas } from "./BizCanvas";
import { Choice, Field, Section } from "./Fields";
import { PhotoSlot } from "./PhotoSlot";

export type Change = (next: BizInvite | ((cur: BizInvite) => BizInvite), group?: string, what?: string) => void;

// ───────────────────────────── Content (form sections A–F) ─────────────────────────────

export function ContentPanel({ inv, onSet, onPhoto, open, toggle, problems, aspects, focusSlot }: {
  inv: BizInvite;
  onSet: (path: string, value: string) => void;
  onPhoto: (slot: SlotId, ref: PhotoRef | undefined, what: string) => void;
  open: Record<string, boolean>;
  toggle: (id: string) => void;
  problems: Problem[];
  aspects: Record<SlotId, number>;
  focusSlot: SlotId | null;
}) {
  const err = (path: string) => problems.find((p) => p.field === path)?.message;
  const F = (p: Omit<Parameters<typeof Field>[0], "inv" | "onSet" | "error">) => <Field key={p.path} inv={inv} onSet={onSet} error={err(p.path)} {...p} />;
  const sum = (...xs: string[]) => xs.filter((x) => x.trim()).join(" · ");
  return (
    <div className="space-y-3">
      <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-small text-white/70">
        Every field is optional. Leave one empty and it disappears from the card; the design re-arranges itself.
        <span className="block text-tiny text-white/50" lang="hi">हर field optional है। खाली छोड़ें तो वह कार्ड पर नहीं छपेगा।</span>
      </p>

      <Section id="guest" title="Guest" hi="मेहमान" open={!!open.guest} onToggle={toggle} filled={sum(inv.recipient.greeting + " " + inv.recipient.name)}>
        {F({ path: "recipient.greeting", en: "Greeting", hi: "संबोधन", max: LIMITS.greeting, placeholder: "Dear / आदरणीय" })}
        {F({ path: "recipient.name", en: "Guest name", hi: "मेहमान का नाम", max: LIMITS.name, placeholder: "Mr. Arjun Mehta" })}
        {F({ path: "recipient.line", en: "Invitation line", hi: "निमंत्रण पंक्ति", max: LIMITS.line, placeholder: "You are cordially invited to", wide: true })}
        {F({ path: "recipient.message", en: "Personal message", hi: "निजी संदेश", max: LIMITS.message, area: true, wide: true, placeholder: "It would be an honour to have you with us." })}
      </Section>

      <Section id="event" title="Event" hi="कार्यक्रम" open={!!open.event} onToggle={toggle} filled={sum(inv.event.title, inv.event.date)}>
        {F({ path: "event.kind", en: "Category line", hi: "श्रेणी", max: LIMITS.kind, placeholder: "Business Meeting", hint: "Small line above the title." })}
        {F({ path: "event.title", en: "Event title", hi: "कार्यक्रम का नाम", max: LIMITS.title })}
        {F({ path: "event.purpose", en: "Purpose / description", hi: "उद्देश्य", max: LIMITS.purpose, area: true, wide: true })}
        {F({ path: "event.date", en: "Date", hi: "दिनांक", type: "date" })}
        {F({ path: "event.arrival", en: "Guest arrival", hi: "आगमन", type: "time" })}
        {F({ path: "event.start", en: "Start time", hi: "शुरू", type: "time" })}
        {F({ path: "event.end", en: "End time", hi: "समाप्त", type: "time" })}
        {F({ path: "event.tea", en: "Tea & refreshments", hi: "चाय-नाश्ता", type: "time" })}
        {F({ path: "event.lunch", en: "Lunch", hi: "दोपहर का भोजन", type: "time" })}
        {F({ path: "event.dinner", en: "Dinner", hi: "रात्रि भोज", type: "time" })}
      </Section>

      <Section id="venue" title="Venue" hi="स्थान" open={!!open.venue} onToggle={toggle} filled={sum(inv.venue.name, inv.venue.city)}>
        {F({ path: "venue.name", en: "Venue or hotel", hi: "होटल / स्थान", max: LIMITS.venueName, wide: true })}
        {F({ path: "venue.address", en: "Address", hi: "पता", max: LIMITS.address })}
        {F({ path: "venue.city", en: "City", hi: "शहर", max: LIMITS.city })}
        {F({ path: "venue.map", en: "Google Maps link", hi: "मैप लिंक", type: "url", inputMode: "url", max: LIMITS.map, placeholder: "https://maps.app.goo.gl/…", hint: "Adds a QR code guests can scan for directions.", wide: true })}
        {F({ path: "venue.about", en: "About the venue", hi: "स्थान के बारे में", max: LIMITS.about, area: true, wide: true })}
        <div className="sm:col-span-2"><PhotoSlot slot="venue" value={inv.venue.photo} aspect={aspects.venue} highlight={focusSlot === "venue"} onChange={(r, w) => onPhoto("venue", r, w)} /></div>
      </Section>

      <Section id="people" title="Speaker & chief guest" hi="वक्ता और मुख्य अतिथि" open={!!open.people} onToggle={toggle} filled={sum(inv.speaker.name, inv.chief.name)}>
        <p className="text-tiny text-white/55 sm:col-span-2">Both filled: two balanced cards. One filled: a single feature. None: the section is left out.</p>
        {F({ path: "speaker.name", en: "Speaker name", hi: "वक्ता", max: LIMITS.personName })}
        {F({ path: "speaker.role", en: "Speaker designation", hi: "पद", max: LIMITS.role })}
        {F({ path: "speaker.org", en: "Speaker organization", hi: "संस्था", max: LIMITS.org, wide: true })}
        <div className="sm:col-span-2"><PhotoSlot slot="speaker" value={inv.speaker.photo} aspect={aspects.speaker} highlight={focusSlot === "speaker"} onChange={(r, w) => onPhoto("speaker", r, w)} /></div>
        {F({ path: "chief.name", en: "Chief guest name", hi: "मुख्य अतिथि", max: LIMITS.personName })}
        {F({ path: "chief.role", en: "Chief guest designation", hi: "पद", max: LIMITS.role })}
        {F({ path: "chief.org", en: "Chief guest organization", hi: "संस्था", max: LIMITS.org, wide: true })}
        <div className="sm:col-span-2"><PhotoSlot slot="chief" value={inv.chief.photo} aspect={aspects.chief} highlight={focusSlot === "chief"} onChange={(r, w) => onPhoto("chief", r, w)} /></div>
      </Section>

      <Section id="host" title="Organizer" hi="आयोजक" open={!!open.host} onToggle={toggle} filled={sum(inv.host.name, inv.host.org)}>
        {F({ path: "host.name", en: "Organizer name", hi: "आयोजक", max: LIMITS.hostName })}
        {F({ path: "host.role", en: "Designation", hi: "पद", max: LIMITS.role })}
        {F({ path: "host.org", en: "Organization / company", hi: "कंपनी", max: LIMITS.org })}
        {F({ path: "host.phone", en: "Contact number", hi: "संपर्क नंबर", type: "tel", inputMode: "tel", max: LIMITS.phone })}
        <div className="sm:col-span-2"><PhotoSlot slot="logo" value={inv.host.logo} aspect={2} highlight={focusSlot === "logo"} onChange={(r, w) => onPhoto("logo", r, w)} /></div>
      </Section>

      <Section id="amount" title="Amount" hi="राशि (सिर्फ़ जानकारी)" open={!!open.amount} onToggle={toggle} filled={inv.amount.value ? `${inv.amount.label} · ₹${inv.amount.value}` : ""}>
        <p className="rounded-2xl border border-gold/30 bg-gold/10 p-3 text-small sm:col-span-2" data-testid="amount-note">
          For information only, for example an entry contribution guests settle with you. DILO does not collect, receive or check any payment, and the card never says “paid”.
          <span className="block text-tiny text-white/60" lang="hi">DILO पैसे नहीं लेता। यह सिर्फ़ जानकारी के लिए है।</span>
        </p>
        {F({ path: "amount.label", en: "Label", hi: "शीर्षक", max: LIMITS.amountLabel, placeholder: "Expected contribution", hint: "e.g. Expected contribution, Entry contribution, सहयोग राशि" })}
        {F({ path: "amount.value", en: "Amount in ₹", hi: "राशि", inputMode: "numeric", max: LIMITS.amountValue, placeholder: "1500", hint: "Digits only. Leave empty to hide." })}
      </Section>

      <Section id="more" title="More details" hi="और जानकारी" open={!!open.more} onToggle={toggle} filled={sum(inv.more.dress, inv.more.rsvp)}>
        {F({ path: "more.dress", en: "Dress code", hi: "ड्रेस कोड", max: LIMITS.dress })}
        {F({ path: "more.rsvp", en: "RSVP", hi: "कृपया सूचित करें", max: LIMITS.rsvp })}
        {F({ path: "more.notes", en: "Special instructions", hi: "विशेष निर्देश", max: LIMITS.notes, area: true, wide: true })}
        {F({ path: "more.message", en: "Additional message", hi: "अतिरिक्त संदेश", max: LIMITS.more, area: true, wide: true })}
        <div className="sm:col-span-2"><PhotoSlot slot="extra" value={inv.extra.photo} aspect={aspects.extra} highlight={focusSlot === "extra"} onChange={(r, w) => onPhoto("extra", r, w)} /></div>
        {inv.extra.photo && F({ path: "extra.caption", en: "Photo caption", hi: "फ़ोटो कैप्शन", max: LIMITS.caption, wide: true })}
      </Section>
    </div>
  );
}

// ───────────────────────────── Design ─────────────────────────────

/** The same content in another design: the design's own colours and decoration, the person's text kept. */
export function withTemplate(inv: BizInvite, id: string): BizInvite {
  const s = originalStyle(id);
  return { ...inv, template: id, style: { ...s, spacing: inv.style.spacing, labels: inv.style.labels, qr: inv.style.qr } };
}

export function DesignPanel({ inv, change, pro, images, fonts }: { inv: BizInvite; change: Change; pro: boolean; images: Map<string, Img>; fonts: boolean }) {
  const tpl = bizTemplateById(inv.template) ?? BIZ_TEMPLATES[0];
  const [askReset, setAskReset] = useState(false);
  const style = (k: keyof BizInvite["style"], v: unknown, what: string) => change((c) => ({ ...c, style: { ...c.style, [k]: v } }), "", what);
  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-display font-bold">Design · डिज़ाइन</h3>
        <p className="text-tiny text-white/55">Your text and photos stay. Each design arranges them its own way.</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Design">
          {BIZ_TEMPLATES.map((t) => (
            <button key={t.id} type="button" role="radio" aria-checked={inv.template === t.id} data-testid={`tpl-${t.id}`}
              onClick={() => inv.template !== t.id && change((c) => withTemplate(c, t.id), "", `Changed the design to ${t.name}`)}
              className={`rounded-2xl border p-2 text-left transition ${inv.template === t.id ? "border-[#ffb36b] bg-[#ffb36b]/10" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.07]"}`}>
              <BizCanvas inv={withTemplate(inv, t.id)} images={images} fonts={fonts} scale={0.26} label={`${t.name} preview`} testId={`tpl-thumb-${t.id}`} />
              <span className="mt-2 block font-display text-small font-bold">{t.name}</span>
              <span className="block text-tiny text-white/55" lang="hi">{t.hi}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-display font-bold">Size · आकार</h3>
        <div className="mt-2">
          <Choice label="Size" testId="format" value={inv.format} onPick={(v) => change((c) => ({ ...c, format: v }), "", v === "portrait" ? "Changed to portrait" : "Changed to landscape")}
            options={[{ id: "portrait", name: "Portrait 4:5 · 1080×1350" }, { id: "landscape", name: "Landscape 5:4 · 1350×1080" }]} />
        </div>
      </div>

      <div>
        <h3 className="font-display font-bold">Colours · रंग</h3>
        <div className="mt-2 flex flex-wrap gap-3" role="radiogroup" aria-label="Colours">
          {tpl.palettes.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={inv.style.palette === p.id} onClick={() => style("palette", p.id, `Colours: ${p.name}`)} data-testid={`pal-${p.id}`}
              className={`flex min-h-11 items-center gap-2 rounded-full border py-1 pl-1 pr-4 text-small font-semibold ${inv.style.palette === p.id ? "border-[#ffb36b] bg-[#ffb36b]/15" : "border-white/15"}`}>
              <span aria-hidden className="flex overflow-hidden rounded-full border border-white/20">
                {[p.bg, p.accent, p.gold].map((c, i) => <span key={i} className="h-8 w-4" style={{ background: c }} />)}
              </span>
              {p.name}
            </button>
          ))}
        </div>
      </div>

      {pro && (
        <>
          <div>
            <h3 className="font-display font-bold">Background · बैकग्राउंड</h3>
            <div className="mt-2"><Choice label="Background" testId="bg" value={inv.style.background} onPick={(v) => style("background", v, "Changed the background")} options={tpl.backgrounds} /></div>
          </div>
          <div>
            <h3 className="font-display font-bold">Decoration · सजावट</h3>
            <div className="mt-2"><Choice label="Decoration" testId="orn" value={inv.style.ornament} onPick={(v) => style("ornament", v, "Changed the decoration")} options={tpl.ornaments} /></div>
          </div>
          <div>
            <h3 className="font-display font-bold">Spacing · दूरी</h3>
            <div className="mt-2"><Choice label="Spacing" testId="spacing" value={inv.style.spacing} onPick={(v) => style("spacing", v, "Changed the spacing")}
              options={[{ id: "compact", name: "Compact" }, { id: "balanced", name: "Balanced" }, { id: "airy", name: "Airy" }]} /></div>
          </div>
          <div>
            <h3 className="font-display font-bold">Labels language · लेबल की भाषा</h3>
            <p className="text-tiny text-white/55">Words like Date, Venue, Speaker.</p>
            <div className="mt-2"><Choice label="Labels language" testId="labels" value={inv.style.labels} onPick={(v) => style("labels", v, "Changed the label language")}
              options={[{ id: "en", name: "English" }, { id: "hi", name: "हिंदी" }, { id: "both", name: "Both · दोनों" }]} /></div>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-small font-semibold">
            <input type="checkbox" checked={inv.style.qr} onChange={(e) => style("qr", e.target.checked, e.target.checked ? "Showed the map QR code" : "Hid the map QR code")} className="h-5 w-5 accent-[#ffb36b]" data-testid="qr-toggle" />
            Show a QR code for the map link <span className="font-normal text-white/55">(when a link is added)</span>
          </label>
        </>
      )}

      <div className="rounded-2xl border border-white/10 p-3">
        {!askReset ? (
          <button type="button" onClick={() => setAskReset(true)} className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold" data-testid="reset-design">Reset to the original design</button>
        ) : (
          <div role="alertdialog" aria-label="Reset the design?" className="text-small">
            <p>Put back {tpl.name}&apos;s own colours, background, decoration and text styles? Your text and photos stay.</p>
            <div className="mt-2 flex gap-2 font-semibold">
              <button type="button" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4" onClick={() => setAskReset(false)}>Cancel</button>
              <button type="button" className="inline-flex min-h-11 items-center rounded-full bg-orange px-4 font-extrabold text-navy" data-testid="reset-design-ok"
                onClick={() => { setAskReset(false); change((c) => ({ ...c, style: originalStyle(c.template) }), "", "Reset the design"); }}>Yes, reset</button>
            </div>
          </div>
        )}
        <p className="mt-2 text-tiny text-white/50">You can also undo any change with ↶.</p>
      </div>
    </div>
  );
}

// ───────────────────────────── Text styles (pro) ─────────────────────────────

export const TARGET_NAMES: Record<StyleTarget, string> = {
  eyebrow: "Category line", greeting: "Greeting", title: "Title", purpose: "Description", details: "Date, time & venue",
  people: "Speaker & guest", host: "Organizer", notes: "More details",
};

export function TextPanel({ inv, change, target, setTarget }: { inv: BizInvite; change: Change; target: StyleTarget; setTarget: (t: StyleTarget) => void }) {
  const tpl = bizTemplateById(inv.template) ?? BIZ_TEMPLATES[0];
  const pal = paletteOf(tpl, inv.style.palette);
  const cur: TextStyle = inv.style.text[target] ?? {};
  const set = (patch: Partial<TextStyle>, what: string, group = "") =>
    change((c) => ({ ...c, style: { ...c.style, text: { ...c.style.text, [target]: { ...(c.style.text[target] ?? {}), ...patch } } } }), group, what);
  const size = cur.size ?? 0;
  return (
    <div className="space-y-5">
      <div>
        <h3 className="font-display font-bold">Choose the text · टेक्स्ट चुनें</h3>
        <p className="text-tiny text-white/55">Or tap any text on the invitation.</p>
        <div className="mt-2"><Choice label="Text to style" testId="target" value={target} onPick={setTarget} options={STYLE_TARGETS.map((t) => ({ id: t, name: TARGET_NAMES[t] }))} /></div>
      </div>
      <div>
        <h3 className="font-display text-small font-bold">Font · फ़ॉन्ट</h3>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Font">
          {(Object.keys(FONTS) as FontId[]).map((f) => (
            <button key={f} type="button" role="radio" aria-checked={cur.font === f} onClick={() => set({ font: f }, `Font: ${FONTS[f].name}`)} data-testid={`font-${f}`}
              style={{ fontFamily: FONTS[f].family }}
              className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[1rem] ${cur.font === f ? "border-[#ffb36b] bg-[#ffb36b]/15" : "border-white/15"}`}>
              {FONTS[f].name}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={!cur.font} onClick={() => set({ font: undefined }, "Font: design default")}
            className={`inline-flex min-h-11 items-center rounded-full border px-4 text-small font-semibold ${!cur.font ? "border-[#ffb36b] bg-[#ffb36b]/15" : "border-white/15"}`}>Design default</button>
        </div>
      </div>
      <div>
        <h3 className="font-display text-small font-bold">Size · साइज़</h3>
        <div className="mt-2 flex items-center gap-3">
          <button type="button" aria-label="Smaller" disabled={size <= -2} onClick={() => set({ size: size - 1 }, "Text smaller", `size-${target}`)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-[1.1rem] font-bold disabled:opacity-40" data-testid="size-down">A−</button>
          <span className="min-w-24 text-center text-small" data-testid="size-value">{["Smallest", "Smaller", "Design size", "Larger", "Largest"][size + 2]}</span>
          <button type="button" aria-label="Larger" disabled={size >= 2} onClick={() => set({ size: size + 1 }, "Text larger", `size-${target}`)} className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-[1.1rem] font-bold disabled:opacity-40" data-testid="size-up">A+</button>
        </div>
        <p className="mt-1 text-tiny text-white/50">Sizes move in steps so titles always stay bigger than details.</p>
      </div>
      <div>
        <h3 className="font-display text-small font-bold">Weight · मोटाई</h3>
        <div className="mt-2"><Choice label="Weight" testId="weight" value={cur.weight ?? ("" as never)} onPick={(v) => set({ weight: v }, "Changed the text weight")}
          options={[{ id: "regular", name: "Regular" }, { id: "medium", name: "Medium" }, { id: "bold", name: "Bold" }]} /></div>
      </div>
      <div>
        <h3 className="font-display text-small font-bold">Alignment · संरेखण</h3>
        <div className="mt-2"><Choice label="Alignment" testId="align" value={cur.align ?? ("" as never)} onPick={(v) => set({ align: v }, "Changed the alignment")}
          options={[{ id: "left", name: "Left" }, { id: "center", name: "Center" }, { id: "right", name: "Right" }]} /></div>
      </div>
      <div>
        <h3 className="font-display text-small font-bold">Colour · रंग</h3>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Text colour">
          {(["ink", "muted", "accent", "gold"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={cur.color === k} aria-label={`Colour ${k}`} onClick={() => set({ color: k }, "Changed the text colour")} data-testid={`color-${k}`}
              className={`h-11 w-11 rounded-full border-2 ${cur.color === k ? "border-[#ffb36b]" : "border-white/20"}`} style={{ background: pal[k] }} />
          ))}
        </div>
        <p className="mt-1 text-tiny text-white/50">Colours come from the design, so text stays readable on its background.</p>
      </div>
      <button type="button" onClick={() => change((c) => { const t = { ...c.style.text }; delete t[target]; return { ...c, style: { ...c.style, text: t } }; }, "", `Reset the ${TARGET_NAMES[target].toLowerCase()} style`)}
        className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold" data-testid="reset-text">Reset this text</button>
    </div>
  );
}
