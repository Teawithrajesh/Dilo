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
          {/* Feedback: people didn't know what to press. A small arrow beside the O nudges toward it.
              Decorative only: it never catches taps, so pressing near it still reaches the O. */}
          <span
            aria-hidden
            data-testid="o-arrow"
            className="pointer-events-none absolute -translate-y-1/2"
            style={{ left: `${O_BOX.left + O_BOX.width + 4}%`, top: `${O_BOX.top + O_BOX.height / 2}%` }}
          >
            <svg className="o-arrow block h-8 w-8" viewBox="0 0 32 32" fill="none">
              <defs>
                <linearGradient id="o-arrow-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ff4f8f" />
                  <stop offset="1" stopColor="#fe8f02" />
                </linearGradient>
              </defs>
              <path d="M27 16H7M14 8l-8 8 8 8" stroke="url(#o-arrow-grad)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <p className="mt-8 text-balance font-display text-[1.0625rem] font-semibold tracking-tight text-white/90 sm:text-heading">
          Together, We Make Dreams Come True.
        </p>
        <p className="mt-3 text-small text-white/60">Dream · Share · Support · Celebrate</p>
        {/* Same pink→orange as the O key, so people see which letter to press. */}
        <p className="mt-14 text-small font-bold uppercase tracking-[0.2em]" data-testid="press-hint">
          <span className="bg-gradient-to-r from-[#ff4f8f] to-orange bg-clip-text text-transparent">
            Press the <span className="text-[1.3em] font-extrabold">O</span> to begin
          </span>
        </p>
      </div>
    </main>
  );
}
