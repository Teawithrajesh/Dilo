import { Glows } from "@/components/landing/Glows";
import { OButton } from "@/components/OButton";
import { AnimatedLogo } from "@/components/AnimatedLogo";
import { KW, publicPage } from "@/lib/seo";
import { SiteJsonLd } from "@/components/seo/SiteJsonLd";

// The splash has almost no text, so search engines are pointed at /welcome/ (canonical) for the home page.
export const metadata = publicPage("/welcome/", "DILO Wish · Wishlist app & digital invitation cards", "A private wishlist app for Indian families: make a gift wishlist for birthdays, engagements and weddings, create digital invitation cards online, and record who gave on a thank-you card. शादी का कार्ड, जन्मदिन और अपनों के सपने, मिलकर पूरे करें।", undefined, KW.home);

// Splash ("Minimal Luxe", the founder's choice): the logo, a glowing power-ON "O", one golden line.
// Pressing the O switches DILO on: the ring lights up, a light sweeps through the ∞, a soft flash, then the app opens.
// O position inside the logo image (percent of width/height), measured from the image.
const O_BOX = { left: 62.91, top: 74.75, width: 27.63, height: 25.25 };

// Golden dust in the background. Fixed positions (same on every visit), gently floating.
const DUST = Array.from({ length: 40 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { left: r(1) * 100, top: r(2) * 100, size: 1 + r(3) * 2.4, opacity: 0.2 + r(4) * 0.55, delay: -r(5) * 9 };
});

export default function Splash() {
  return (
    <main className="relative flex min-h-[calc(100dvh-2rem)] flex-col items-center justify-center overflow-hidden bg-navy px-4 text-center text-white">
      <SiteJsonLd />
      <Glows />
      <div aria-hidden className="pointer-events-none absolute inset-0" data-testid="splash-dust">
        {DUST.map((d, i) => (
          <span
            key={i}
            className="splash-dust absolute rounded-full bg-[#ffd27a]"
            style={{ left: `${d.left}%`, top: `${d.top}%`, width: d.size, height: d.size, opacity: d.opacity, boxShadow: `0 0 ${d.size * 3}px #ffb000`, animationDelay: `${d.delay}s` }}
          />
        ))}
      </div>

      <div className="relative -mt-[6vh]">
        <div className="relative mx-auto w-52 sm:w-60">
          {/* Logo without its O, assembling itself once; the O is the power button on top. */}
          <AnimatedLogo />
          {/* A light that sweeps through the logo when DILO is switched on */}
          <span aria-hidden className="power-sweep pointer-events-none absolute inset-0" />
          {/* Soft glow under the logo, as if it stood on glass */}
          <span aria-hidden className="pointer-events-none absolute inset-x-[8%] -bottom-3 h-4 rounded-[50%] bg-[radial-gradient(closest-side,rgba(255,120,120,0.35),transparent)] blur-md" />
          <OButton
            href="/welcome/"
            style={{ left: `${O_BOX.left}%`, top: `${O_BOX.top}%`, width: `${O_BOX.width}%`, height: `${O_BOX.height}%` }}
          />
        </div>
        <p
          className="mt-12 bg-gradient-to-r from-[#ffe2a0] via-gold to-[#ff8a5c] bg-clip-text font-serif text-[1.9rem] font-medium italic leading-[1.15] text-transparent sm:text-[2.2rem]"
          data-testid="splash-tagline"
        >
          Connecting Hearts,<br />Creating Happiness
        </p>
        <p className="mt-6 text-tiny font-semibold uppercase tracking-[0.18em] text-white/65" data-testid="press-hint">
          <span aria-hidden className="text-[#ffb36b]">⏻</span>&nbsp; दबाएँ · Tap to begin
        </p>
      </div>

      <p className="absolute inset-x-0 bottom-5 text-tiny font-medium tracking-[0.25em] text-white/60">dilowish.com</p>
      {/* The soft flash when DILO switches on */}
      <span aria-hidden className="power-flash pointer-events-none fixed inset-0 z-50" />
    </main>
  );
}
