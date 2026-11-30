import type { Suggestion } from "@/lib/style/rules";
import { OCCASIONS } from "@/lib/style/rules";

export function LookCard({ s, compact = false }: { s: Suggestion; compact?: boolean }) {
  const occ = OCCASIONS.find((o) => o.id === s.occasion)!;
  return (
    <article className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet/25 via-white/[0.04] to-orange/15 p-5" data-testid="look-card">
      <p className="text-tiny font-semibold uppercase tracking-[0.2em] text-orange">{occ.emoji} {occ.label} · {s.style === "indian" ? "Indian" : "Western"}</p>
      <div className="mt-3 flex gap-2" aria-label="Colours">
        {s.colours.map((c) => (
          <span key={c.name} className="flex flex-col items-center gap-1 text-tiny text-white/75">
            <span aria-hidden className="h-9 w-9 rounded-full border-2 border-white/40" style={{ background: c.hex }} />
            {c.name}
          </span>
        ))}
      </div>
      <dl className="mt-4 space-y-2 text-small">
        <div><dt className="inline font-semibold">👗 Outfit: </dt><dd className="inline" data-testid="look-outfit">{s.outfit}</dd></div>
        <div><dt className="inline font-semibold">👟 Shoes: </dt><dd className="inline">{s.shoes}</dd></div>
        <div><dt className="inline font-semibold">💍 Accessories: </dt><dd className="inline">{s.accessories}</dd></div>
      </dl>
      {!compact && (
        <>
          <p className="mt-4 text-small text-white/85">🎨 <b>Why:</b> {s.why}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-small text-white/80">{s.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="mt-2 text-small text-white/70">⚠️ <b>Avoid:</b> {s.avoid}.</p>
        </>
      )}
    </article>
  );
}
