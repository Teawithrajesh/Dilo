import Link from "next/link";
import type { Metadata } from "next";
import { DESIGN_GROUPS, designAlt, designImage } from "@/lib/designs";
import { KW, publicPage } from "@/lib/seo";

// Public gallery of every invitation design with a real picture of each (founder, 22 Dec 2026: images in search).
export const metadata: Metadata = publicPage(
  "/designs/",
  "Invitation card designs: wedding, birthday & more · DILO Wish",
  "See every DILO Wish invitation card design: Hindu, Muslim, Sikh and Christian wedding cards, engagement, birthday, baby shower and griha pravesh invitations. शादी, सगाई और जन्मदिन के कार्ड डिज़ाइन।",
  undefined,
  KW.designs,
);

const HEADING: Record<string, string> = {
  wedding: "Wedding invitation card designs", birthday: "Birthday invitation card designs",
  engagement: "Engagement invitation card designs", baby: "Baby shower invitation card designs",
  griha: "Griha pravesh invitation card designs", anniversary: "Anniversary invitation card designs",
};

export default function DesignsPage() {
  let n = 0;
  return (
    <div className="min-h-dvh bg-navy text-white">
      <header className="sticky top-8 z-40 border-b border-white/10 bg-navy/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/welcome/" className="flex min-h-11 items-center" aria-label="DILO home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-11 w-auto" />
          </Link>
          <Link href="/invitations/#designs" className="inline-flex min-h-11 items-center rounded-full bg-orange px-5 font-display text-small font-extrabold text-navy">
            Make an invitation
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-10">
        <p className="text-tiny font-bold uppercase tracking-[0.2em] text-[#ffb36b]">Invitation card designs · <span lang="hi">कार्ड डिज़ाइन</span></p>
        <h1 className="mt-2 font-display text-title font-extrabold">Every DILO invitation design</h1>
        <p className="mt-3 max-w-2xl text-small text-white/75">
          Real designs from DILO Wish for weddings, engagements, birthdays, baby showers and griha pravesh. Each one opens with
          its own little animation: tap <b>Preview</b> to see it. <span lang="hi">शादी, सगाई, जन्मदिन, गोद भराई और गृह प्रवेश के कार्ड।</span>
        </p>
        <nav aria-label="Occasions" className="mt-6 flex flex-wrap gap-2">
          {DESIGN_GROUPS.map(({ occasion: o }) => (
            <a key={o.id} href={`#${o.id}`} className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 text-small font-semibold text-white/85 hover:bg-white/[0.06]">
              {o.emoji} {o.en} <span className="ml-1 text-white/60" lang="hi">· {o.hi}</span>
            </a>
          ))}
        </nav>

        {DESIGN_GROUPS.map(({ occasion: o, designs }) => (
          <section key={o.id} id={o.id} className="mt-12 scroll-mt-28" aria-labelledby={`h-${o.id}`}>
            <h2 id={`h-${o.id}`} className="font-display text-heading font-bold">
              {HEADING[o.id] ?? `${o.en} invitation designs`} <span className="text-small font-semibold text-white/60" lang="hi">· {o.hi}</span>
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {designs.map((t) => (
                <figure key={t.id} className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05]" data-testid="design-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={designImage(t)} alt={designAlt(t)} width={488} height={975} loading={n++ < 4 ? "eager" : "lazy"} decoding="async" className="aspect-[1/2] w-full object-cover" />
                  <figcaption className="flex flex-1 flex-col p-3">
                    <span className="font-display font-bold">{t.name}</span>
                    <span className="text-tiny text-white/65" lang="hi">{t.hi}</span>
                    <span className="mt-1 flex-1 text-tiny text-white/70">{t.blurb}</span>
                    <Link href={`/studio/view/?template=${t.id}`} className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border border-white/25 text-small font-bold">
                      Preview<span className="sr-only"> {t.name}</span>
                    </Link>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}

        <section className="mt-14 rounded-3xl border border-gold/25 bg-gradient-to-b from-gold/10 to-transparent p-6 text-center">
          <p className="font-display text-heading font-bold">Make yours · <span lang="hi">अपना कार्ड बनाइए</span></p>
          <p className="mt-1 text-small text-white/75">Pick a design, add your names, date and functions, and share the link with your guests.</p>
          <Link href="/invitations/#designs" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-extrabold text-navy">Open Invitation Studio</Link>
        </section>
      </main>

      <footer className="border-t border-white/10 px-4 py-8">
        <nav aria-label="Footer" className="mx-auto flex max-w-6xl flex-wrap justify-center gap-x-6 gap-y-2 text-small text-white/60">
          <Link href="/welcome/" className="inline-flex min-h-11 items-center hover:text-white">Home</Link>
          <Link href="/invitations/" className="inline-flex min-h-11 items-center hover:text-white">Invitations</Link>
          <Link href="/nimantran/" className="inline-flex min-h-11 items-center hover:text-white">Nimantran</Link>
          <Link href="/privacy/" className="inline-flex min-h-11 items-center hover:text-white">Privacy</Link>
        </nav>
      </footer>
    </div>
  );
}
