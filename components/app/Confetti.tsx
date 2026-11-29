// A short burst of confetti (decoration only, hidden from screen readers, off for reduced motion).
const COLORS = ["#fd216e", "#fe8f02", "#ffb000", "#7b61ff", "#7fe0b5", "#ffffff"];

export function Confetti({ count = 28 }: { count?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden" data-testid="confetti">
      {Array.from({ length: count }, (_, i) => {
        const left = (i * 37) % 100;
        const dx = ((i * 53) % 80) - 40;
        const size = 6 + (i % 3) * 3;
        return (
          <span
            key={i}
            className="confetti-piece absolute top-0 block rounded-[2px]"
            style={{ left: `${left}%`, width: size, height: size * 1.6, background: COLORS[i % COLORS.length], ["--dx" as string]: `${dx}px`, ["--delay" as string]: `${(i % 7) * 0.12}s` }}
          />
        );
      })}
    </div>
  );
}
