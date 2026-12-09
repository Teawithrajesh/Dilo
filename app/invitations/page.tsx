import Link from "next/link";
import { Glows } from "@/components/landing/Glows";
import { StaticCard } from "@/components/templates/StaticCard";
import { staticTemplateById } from "@/lib/templates/catalog";
import { STATIC_PRICE_PAISE, rupees } from "@/lib/templates/price";

// A public front door for invitations (founder, 9 Dec 2026: "people can't reach it directly").
// Anyone can open it from the welcome page or a shared link; no sign-in needed.

const pair = ["mangal-kalash", "phulkari-rang"].map((id) => staticTemplateById(id)!);

export default function Invitations() {
  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 pb-20 text-white">
      <Glows />
      <div className="relative mx-auto max-w-4xl">
        <header className="flex items-center justify-between pt-4">
          <Link href="/welcome/"  className="inline-flex min-h-11 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-small font-bold tracking-wide text-white/80">Invitations</span>
          </Link>
          <Link href="/welcome/" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold">Home</Link>
        </header>

        <section className="pt-10 text-center">
          <h1 className="text-balance font-serif text-[2.4rem] font-semibold leading-[1.1] sm:text-[3rem]">
            Invitation cards <span className="block italic text-[#ffd27a]">निमंत्रण कार्ड</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-balance text-white/75">शादी और जन्मदिन के लिए सुंदर कार्ड बनाएँ और WhatsApp पर भेजें। Sign-in की ज़रूरत नहीं।</p>
        </section>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Link href="/templates/" data-testid="go-templates"
            className="group block rounded-3xl border border-gold/30 bg-gradient-to-b from-gold/10 to-white/[0.03] p-5 transition hover:border-gold/60">
            <div className="grid grid-cols-2 gap-3" aria-hidden>
              {pair.map((t) => <StaticCard key={t.id} t={t} lang={Object.keys(t.text)[0] as "hi" | "pa"} />)}
            </div>
            <h2 className="mt-5 font-display text-heading font-extrabold">Ready-made card designs</h2>
            <p className="mt-1 text-white/75">तैयार डिज़ाइन, बस अपना नाम, तारीख़ और जगह भरें। हिन्दी · English · ਪੰਜਾਬੀ</p>
            <p className="mt-3 text-small font-semibold text-[#ffd27a]">From {rupees(STATIC_PRICE_PAISE)} + GST · Animated & Premium coming soon</p>
            <span className="mt-4 inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-6 font-display font-bold text-navy">See designs →</span>
          </Link>

          <Link href="/studio/" data-testid="go-studio"
            className="group block rounded-3xl border border-white/10 bg-white/[0.04] p-5 transition hover:border-white/30">
            <div className="grid aspect-[8/5] place-items-center rounded-2xl bg-gradient-to-br from-[#3a1450] via-[#1b1f5c] to-[#0b2a4a] text-6xl" aria-hidden>💌</div>
            <h2 className="mt-5 font-display text-heading font-extrabold">Free digital invitation</h2>
            <p className="mt-1 text-white/75">एक link वाला चलता-फिरता निमंत्रण: countdown, जगह और RSVP के साथ।</p>
            <p className="mt-3 text-small font-semibold text-[#7ef0c4]">Free · मुफ़्त</p>
            <span className="mt-4 inline-flex min-h-12 items-center rounded-full border border-white/25 px-6 font-display font-bold">Open Invitation Studio →</span>
          </Link>
        </div>
        <p className="mt-8 text-center text-tiny text-white/60">Prototype: the designs show sample names. No payment is taken yet.</p>
      </div>
    </main>
  );
}
