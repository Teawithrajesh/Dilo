import type { CSSProperties } from "react";
import type { CardText, Lang, Motif, StaticTemplate } from "@/lib/templates/catalog";

// One Static card (founder's rules T5, T9, T14). Drawn with HTML + SVG so it is sharp on every phone.
// Every card ends with the DiloWish logo + "dilowish.com" (T5). Previews carry a "SAMPLE" watermark (T9).
// Styles: app/templates/templates.css.

function Ornament({ motif }: { motif: Motif }) {
  const common = { "aria-hidden": true, className: "tc-orn", viewBox: "0 0 200 250", preserveAspectRatio: "none" } as const;
  switch (motif) {
    case "kalash":
      return (
        <svg {...common}>
          <rect x="8" y="8" width="184" height="234" rx="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <rect x="13" y="13" width="174" height="224" rx="3" fill="none" stroke="currentColor" strokeWidth=".5" />
          {[[22, 22], [178, 22], [22, 228], [178, 228]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}><circle r="5" fill="none" stroke="currentColor" strokeWidth=".8" /><circle r="1.6" fill="currentColor" /></g>
          ))}
          <path d="M88 236 q12 -14 24 0" fill="none" stroke="currentColor" strokeWidth=".8" />
        </svg>
      );
    case "mehraab":
      return (
        <svg {...common}>
          <path d="M16 244 V92 Q16 40 100 14 Q184 40 184 92 V244" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <path d="M24 244 V96 Q24 50 100 24 Q176 50 176 96 V244" fill="none" stroke="currentColor" strokeWidth=".5" />
          {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={40 + i * 15} cy="236" r="1.4" fill="currentColor" />)}
        </svg>
      );
    case "phulkari":
      return (
        <svg {...common}>
          {Array.from({ length: 10 }, (_, i) => (
            <g key={i}>
              <path d={`M${10 + i * 20} 14 l10 -8 l10 8 l-10 8z`} fill="currentColor" opacity={i % 2 ? 0.55 : 0.9} />
              <path d={`M${10 + i * 20} 236 l10 -8 l10 8 l-10 8z`} fill="currentColor" opacity={i % 2 ? 0.9 : 0.55} />
            </g>
          ))}
          <rect x="6" y="26" width="188" height="198" fill="none" stroke="currentColor" strokeWidth=".6" strokeDasharray="3 3" />
        </svg>
      );
    case "vine":
      return (
        <svg {...common}>
          <path d="M10 240 C30 180 6 140 26 100 S16 30 40 10" fill="none" stroke="currentColor" strokeWidth="1" />
          <path d="M190 240 C170 180 194 140 174 100 S184 30 160 10" fill="none" stroke="currentColor" strokeWidth="1" />
          {[[22, 200], [18, 150], [28, 110], [24, 60], [178, 200], [182, 150], [172, 110], [176, 60]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="6" ry="2.6" transform={`rotate(${i < 4 ? -35 : 35} ${x} ${y})`} fill="currentColor" opacity=".7" />
          ))}
        </svg>
      );
    case "confetti":
      return (
        <svg {...common}>
          {Array.from({ length: 34 }, (_, i) => {
            const x = (i * 53) % 196 + 2, y = (i * 37) % 246 + 2;
            if (x > 30 && x < 170 && y > 40 && y < 210) return null; // keep the text area calm
            return i % 3 === 0
              ? <circle key={i} cx={x} cy={y} r="3" fill={["#ffd23f", "#ff7aa8", "#5ee6c8"][i % 3]} />
              : <rect key={i} x={x} y={y} width="7" height="3" rx="1" transform={`rotate(${i * 29} ${x} ${y})`} fill={["#ffd23f", "#ff7aa8", "#5ee6c8", "#8ab4ff"][i % 4]} />;
          })}
        </svg>
      );
    case "deco":
      return (
        <svg {...common}>
          <rect x="10" y="10" width="180" height="230" fill="none" stroke="currentColor" strokeWidth="1" />
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${70 + i * 15} 10 L100 ${34 - i * 2} L${130 - i * 15} 10`} fill="none" stroke="currentColor" strokeWidth=".6" />)}
          {[0, 1, 2, 3, 4].map((i) => <path key={`b${i}`} d={`M${70 + i * 15} 240 L100 ${216 + i * 2} L${130 - i * 15} 240`} fill="none" stroke="currentColor" strokeWidth=".6" />)}
        </svg>
      );
  }
}

export function StaticCard({ t, lang, text, watermark = true, className = "" }: { t: StaticTemplate; lang: Lang; text?: CardText; watermark?: boolean; className?: string }) {
  const x = text ?? t.text[lang] ?? Object.values(t.text)[0]!;
  const style = {
    "--tc-bg": t.palette.bg, "--tc-bg2": t.palette.bg2, "--tc-ink": t.palette.ink,
    "--tc-accent": t.palette.accent, "--tc-gold": t.palette.gold,
  } as CSSProperties;
  return (
    <div className={`tc tc-${t.motif} ${className}`} style={style} lang={lang} data-testid="static-card">
      <Ornament motif={t.motif} />
      <div className="tc-body">
        {t.symbol && <p className="tc-symbol" aria-hidden>{t.symbol}</p>}
        <p className="tc-title">{x.title}</p>
        <p className="tc-names">{x.names}</p>
        <p className="tc-line">{x.line}</p>
        <div className="tc-rule" aria-hidden />
        <p className="tc-date">{x.date}</p>
        <p className="tc-time">{x.time}</p>
        <p className="tc-venue">{x.venue}</p>
        <p className="tc-hosts">{x.hosts}</p>
      </div>
      <p className="tc-foot" data-testid="card-footer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-logo.png" alt="DiloWish" width={666} height={705} />
        <span>dilowish.com</span>
      </p>
      {watermark && <div className="tc-watermark" aria-hidden data-testid="watermark" />}
    </div>
  );
}
