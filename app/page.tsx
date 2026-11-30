import { Glows } from "@/components/landing/Glows";
import { OButton } from "@/components/OButton";
import { AnimatedLogo } from "@/components/AnimatedLogo";

// Splash. The "O" in DILO is a raised key: press it to open the app (the founder's choice).
// O position inside the logo image (percent of width/height), measured from the image.
const O_BOX = { left: 62.91, top: 74.75, width: 27.63, height: 25.25 };

export default function Splash() {
  return (
    <main className="relative flex min-h-[calc(100dvh-2rem)] flex-col items-center justify-center overflow-hidden bg-navy px-4 text-center text-white">
      <Glows />
      <div className="relative">
        <div className="relative mx-auto w-52 sm:w-60">
          {/* Logo without its O, assembling itself once; the O is the key on top. */}
          <AnimatedLogo />
          <OButton
            href="/welcome/"
            style={{ left: `${O_BOX.left}%`, top: `${O_BOX.top}%`, width: `${O_BOX.width}%`, height: `${O_BOX.height}%` }}
          />
          {/* A bouncing arrow from the right, pointing at the O, so nobody wonders where to tap. */}
          <span
            aria-hidden
            data-testid="o-arrow"
            className="o-arrow pointer-events-none absolute"
            style={{ left: `${O_BOX.left + O_BOX.width + 2}%`, top: `${O_BOX.top + O_BOX.height / 2}%` }}
          >
            <svg viewBox="0 0 96 48" className="h-10 w-20 sm:h-12 sm:w-24">
              <defs>
                <linearGradient id="oArrowG" x1="1" x2="0"><stop offset="0" stopColor="#ff4f8f" /><stop offset="1" stopColor="#fe8f02" /></linearGradient>
              </defs>
              <path d="M90 24 H18 M34 8 L16 24 L34 40" fill="none" stroke="url(#oArrowG)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="mt-1 block whitespace-nowrap text-center font-display text-tiny font-extrabold uppercase tracking-[0.18em] text-[#ffb36b]">Tap</span>
          </span>
        </div>
        <p className="mt-8 text-balance font-display text-[1.0625rem] font-semibold tracking-tight text-white/90 sm:text-heading">
          Together, We Make Dreams Come True.
        </p>
        <p className="mt-3 text-small text-white/60">Dream · Share · Support · Celebrate</p>
        {/* Same pink→orange as the O key, so people see which letter to press. */}
        {/* DILO mascot points the way, next to the hint. */}
        <div className="mt-10 flex items-center justify-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/dilo-mascot.png"
            alt=""
            aria-hidden
            width={359}
            height={511}
            data-testid="splash-mascot"
            className="mascot-bob pointer-events-none h-28 w-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)] sm:h-32"
          />
          <p className="text-left text-small font-bold uppercase tracking-[0.2em]" data-testid="press-hint">
            <span className="bg-gradient-to-r from-[#ff4f8f] to-orange bg-clip-text text-transparent">
              Press the <span className="text-[1.3em] font-extrabold">O</span>{" "}<br />to begin
            </span>
          </p>
        </div>
      </div>
    </main>
  );
}
