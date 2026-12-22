import Link from "next/link";
import { Glows } from "@/components/landing/Glows";
import { GhostButton, PrimaryButton } from "@/components/landing/Buttons";
import { Icon, type IconName } from "@/components/Icon";
import { CelebrationIcon } from "@/components/celebrate/CelebrationIcon";
import { celebrations } from "@/lib/celebrations";
import { AccountDeleted } from "@/components/app/AccountDeleted";
import { KW, publicPage } from "@/lib/seo";
import { SiteJsonLd } from "@/components/seo/SiteJsonLd";

// Server-rendered page: lib/auth is client-only, so read the same build setting here.
// Live site (Supabase settings present) = real accounts only, no demo people.
const demoAllowed = () => !(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const metadata = publicPage("/welcome/", "DILO Wish · Wishlist app & digital invitation cards", "A private wishlist app for Indian families: make a gift wishlist for birthdays, engagements and weddings, create digital invitation cards online, and record who gave on a thank-you card. शादी का कार्ड, जन्मदिन और अपनों के सपने, मिलकर पूरे करें।", undefined, KW.home);

const nav = [
  { href: "/invitations/", label: "Invitation cards" },
  { href: "#how", label: "How it works" },
  { href: "#celebrations", label: "Celebrations" },
  { href: "#trust", label: "Trust" },
  { href: "#faq", label: "FAQ" },
];

const steps: { emoji: string; hi: string; en: string; text: string }[] = [
  { emoji: "💭", hi: "सपना लिखें", en: "Write the dream", text: "किसका दिन है, और उन्हें सच में क्या चाहिए। · Whose day, and what they truly need." },
  { emoji: "👨‍👩‍👧", hi: "अपनों को बुलाएँ", en: "Invite your people", text: "Private link से। कौन जुड़ेगा, आप approve करें। · A private link; you approve who joins." },
  { emoji: "🎉", hi: "मिलकर पूरा करें", en: "Make it come true", text: "कौन क्या दे रहा है, सबको दिखे। Duplicate gifts ख़त्म। · Everyone sees what's covered." },
];

// Sample event for the hero card (invented).
const sample = { tag: "💍 शादी · Wedding", title: "Anjali की शादी", date: "14 Feb", wishesTotal: 2, wishesDone: 1, people: 23, accent: "from-pink to-orange" };

const compare = [
  { old: "Messages get lost in a busy group chat", dilo: "One page per event with the wishlist and progress" },
  { old: "Someone keeps a spreadsheet by hand", dilo: "Everyone taps “I gave” and lands on the thank-you card" },
  { old: "No one knows what is still needed", dilo: "Each wish shows what's covered and what's left" },
  { old: "Hard to stay anonymous", dilo: "Give anonymously; only the organiser sees your name" },
];

const trust: { icon: IconName; title: string; text: string }[] = [
  { icon: "lock", title: "Private by default", text: "Every community is private. Outsiders see nothing." },
  { icon: "shield", title: "You approve every member", text: "People request to join; an admin says yes or no." },
  { icon: "receipt", title: "DILO never touches money", text: "You give the way you always do. DILO only keeps the record." },
  { icon: "eye", title: "Honest labels", text: "Every entry shows “Self-reported” until the organiser confirms it." },
];

const faqs = [
  { q: "Is DILO free?", a: "Yes. This preview is free, and there are no ads." },
  { q: "Does DILO collect or hold money?", a: "No. You give the way you already do (cash, UPI, bank). Then tap “I gave” in DILO, so you are on the family’s thank-you card when the wish comes true. DILO never asks how much." },
  { q: "Who can see my community?", a: "Only approved members. Communities are private by default, and new people must be approved by an admin or moderator." },
  { q: "Can I give anonymously?", a: "Yes. Other members see “Anonymous”. Only the event organiser sees your name, so they can say thank you." },
  { q: "Do I need to install an app?", a: "No. DILO works in your phone's browser, and you can add it to your home screen like an app." },
];


function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-tiny font-semibold uppercase tracking-[0.2em] text-orange">{eyebrow}</p>
      <h2 className="mt-3 text-balance text-title font-extrabold leading-tight sm:text-display">{title}</h2>
      {text && <p className="mt-3 text-balance text-white/70">{text}</p>}
    </div>
  );
}

function Progress({ value, accent }: { value: number; accent: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Wishes that came true" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full bg-gradient-to-r ${accent}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function HeroCard() {
  const e = sample;
  const pct = Math.round((e.wishesDone / e.wishesTotal) * 100);
  return (
    <div className="relative w-[15.5rem] rotate-[-3deg] rounded-[2rem] border border-white/10 bg-white/[0.06] p-5 text-left shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-white/10 px-3 py-1 text-tiny font-semibold">{e.tag}</span>
        <span className="text-tiny text-white/60">Sample</span>
      </div>
      <p className="mt-4 font-display text-heading font-bold">{e.title}</p>
      <p className="text-small text-white/60">{e.date} · {e.people} लोग · {e.people} people</p>
      <div className="mt-5 flex items-end justify-between">
        <p className="font-display text-title font-extrabold">{pct}%</p>
        <p className="text-small text-white/70">सपना पूरा</p>
      </div>
      <div className="mt-2"><Progress value={pct} accent={e.accent} /></div>
      <ul className="mt-5 space-y-2 text-small">
        <li className="flex items-center justify-between rounded-xl bg-white/[0.06] px-3 py-2">
          <span>📸 Photography</span><span className="text-gold">बाकी</span>
        </li>
        <li className="flex items-center justify-between rounded-xl bg-white/[0.06] px-3 py-2">
          <span>🌿 Mehendi decor</span><span className="flex items-center gap-1 text-white/70"><Icon name="check" className="h-4 w-4" />हो गया</span>
        </li>
      </ul>
    </div>
  );
}

export default function Welcome() {
  return (
    <div className="bg-navy text-white">
      {/* 1. Header */}
      <header className="sticky top-8 z-40 border-b border-white/10 bg-navy/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/welcome/" className="flex min-h-11 items-center" aria-label="DILO home">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-11 w-auto" />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-8 text-small text-white/70 md:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="inline-flex min-h-11 items-center transition hover:text-white">{n.label}</a>
            ))}
          </nav>
          <Link
            href={demoAllowed() ? "/signin/" : "/login/"}
            className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 font-display text-small font-bold text-white transition hover:bg-white/10"
          >
            Sign in
          </Link>
        </div>
      </header>

      <AccountDeleted />
      <SiteJsonLd />
      <main>
        {/* 2. Hero: what DILO is, in 5 seconds, in Hindi first */}
        <section className="relative overflow-hidden">
          <Glows />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 md:grid-cols-2 md:pt-20">
            <div className="text-center md:text-left">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-tiny font-bold text-gold">💛 Connecting Hearts, Creating Happiness</p>
              <h1 className="mt-5 text-balance text-[2.35rem] font-extrabold leading-[1.15] sm:text-5xl">
                अपनों के सपने,{" "}
                <span className="bg-gradient-to-r from-[#ff4f8f] to-orange bg-clip-text text-transparent">मिलकर पूरे करें</span>
              </h1>
              <p className="mt-3 font-display font-bold text-white/80">Together, We Make Dreams Come True.</p>
              <p className="mx-auto mt-4 max-w-md text-balance text-white/70 md:mx-0">
                जन्मदिन, सगाई, शादी, सालगिरह: सपना, wishlist और countdown, सब एक private जगह पर। अब 3 pressure cooker नहीं, एक सच्ची ख़ुशी।
              </p>
              <div className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center md:justify-start">
                <Link
                  href={demoAllowed() ? "/signin/" : "/login/?mode=signup"}
                  className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-7 font-display text-[1.05rem] font-bold text-navy shadow-[0_10px_30px_-8px_rgba(254,100,60,0.7)] transition hover:brightness-105 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span aria-hidden>⏻</span> मुफ़्त में शुरू करें · Start free
                </Link>
                <GhostButton href="#how">कैसे काम करता है? · How it works</GhostButton>
              </div>
              <Link href="/invitations/" data-testid="welcome-invitations"
                className="mt-4 flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-gold/40 bg-gold/10 px-5 font-display font-bold text-[#ffd27a] transition hover:bg-gold/15 md:inline-flex">
                <span aria-hidden>💌</span> Invitation cards · निमंत्रण कार्ड <span aria-hidden>→</span>
              </Link>
              <Link href="/gifts/" data-testid="welcome-gifts"
                className="mt-3 flex min-h-14 items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] px-5 font-display font-bold text-white transition hover:bg-white/10 md:ml-3 md:inline-flex">
                <span aria-hidden>🎁</span> Gift finder · गिफ़्ट खोजें <span aria-hidden>→</span>
              </Link>
              <ul className="mt-5 flex flex-wrap justify-center gap-2 text-tiny font-semibold md:justify-start" aria-label="Why you can trust DILO">
                <li className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">🔒 Private group</li>
                <li className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">✅ आप approve करें</li>
                <li className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">💸 DILO पैसे नहीं छूता</li>
              </ul>
            </div>
            {/* The sample card with DILO cheering next to it */}
            <div className="relative mx-auto h-[20rem] w-full max-w-sm">
              <span aria-hidden className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,79,143,0.35),transparent_65%)]" />
              <div className="absolute left-0 top-10"><HeroCard /></div>
              <p className="absolute right-0 top-0 rounded-2xl rounded-br-md bg-white px-3 py-2 text-small font-bold text-navy shadow-xl">चलो, सपना पूरा करते हैं! ✨</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/dilo-mascot.png" alt="" aria-hidden width={359} height={511} className="mascot-bob pointer-events-none absolute -right-1 bottom-0 h-52 w-auto drop-shadow-[0_16px_24px_rgba(0,0,0,0.5)]" />
            </div>
          </div>
        </section>

        {/* 3. How it works: only 3 steps */}
        <section id="how" className="scroll-mt-28 border-t border-white/10 px-4 py-16">
          <SectionHeading eyebrow="How it works" title="सिर्फ़ 3 कदम · Just 3 steps" />
          <ol className="mx-auto mt-10 grid max-w-4xl gap-3 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.hi} className="flex items-start gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5 sm:flex-col sm:items-center sm:text-center">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-pink/30 to-orange/30 text-[1.6rem]" aria-hidden>{s.emoji}</span>
                <div>
                  <h3 className="font-display text-heading font-bold"><span className="text-orange">{i + 1}.</span> {s.hi} <span className="block text-small font-semibold text-white/60">{s.en}</span></h3>
                  <p className="mt-1 text-small text-white/70">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* 4. Before vs with DILO */}
        <section className="border-t border-white/10 px-4 py-16">
          <SectionHeading eyebrow="Why DILO" title="पहले vs DILO के साथ" />
          <div className="mx-auto mt-10 grid max-w-2xl grid-cols-2 gap-3">
            <div className="rounded-3xl border border-dashed border-white/20 bg-white/[0.03] p-5 text-center">
              <p aria-hidden className="text-[2rem] tracking-[-0.3em]">🍲🍲🍲</p>
              <p className="mt-2 font-display font-bold">3 एक जैसे gifts</p>
              <p className="text-small text-white/60">कोई नहीं जानता था क्या चाहिए · Three of the same gift</p>
            </div>
            <div className="rounded-3xl border border-orange/50 bg-gradient-to-br from-pink/20 to-orange/15 p-5 text-center">
              <p aria-hidden className="text-[2rem]">✨</p>
              <p className="mt-2 font-display font-bold">एक सच्चा सपना पूरा</p>
              <p className="text-small text-white/70">Less duplicate gifts, more meaningful wishes</p>
            </div>
          </div>
          <ul className="mx-auto mt-6 max-w-2xl space-y-2">
            {compare.map((c) => (
              <li key={c.old} className="flex gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-small">
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-orange" />
                <span><span className="text-white/55 line-through decoration-white/30">{c.old}</span><br />{c.dilo}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 4. Celebrations */}
        <section id="celebrations" className="scroll-mt-28 border-t border-white/10 px-4 py-20">
          <SectionHeading eyebrow="Celebrations" title="What are you celebrating?" text="Pick one to add the photo, invitation, dream and budget." />
          <div className="mx-auto mt-12 grid max-w-4xl grid-cols-2 gap-4 md:grid-cols-4">
            {celebrations.map((c) => (
              <Link
                key={c.slug}
                href={`/celebrate/${c.slug}/`}
                className="group relative flex aspect-square flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-white/25 hover:bg-white/[0.07] active:scale-[0.98]"
              >
                <span className={`absolute inset-x-6 top-6 h-20 rounded-full bg-gradient-to-r ${c.accent} opacity-20 blur-2xl transition group-hover:opacity-35`} aria-hidden />
                <span className={`relative grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br ${c.accent} text-navy shadow-lg`}>
                  <CelebrationIcon slug={c.slug} className="h-10 w-10" />
                </span>
                <span className="relative font-display text-body font-bold">{c.title}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. Trust & privacy */}
        <section id="trust" className="scroll-mt-28 border-t border-white/10 px-4 py-20">
          <SectionHeading eyebrow="Trust & privacy" title="Built for families, so built to be safe" />
          <div className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trust.map((t) => (
              <div key={t.title} className="rounded-3xl border border-white/10 bg-white/[0.04] p-6">
                <Icon name={t.icon} className="h-7 w-7 text-orange" />
                <h3 className="mt-4 font-display text-body font-bold">{t.title}</h3>
                <p className="mt-2 text-small text-white/70">{t.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 8. FAQ */}
        <section id="faq" className="scroll-mt-28 border-t border-white/10 px-4 py-20">
          <SectionHeading eyebrow="FAQ" title="Questions, answered" />
          <div className="mx-auto mt-12 max-w-2xl divide-y divide-white/10 rounded-3xl border border-white/10 bg-white/[0.04]">
            {faqs.map((f) => (
              <details key={f.q} className="group px-6">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-display font-semibold">
                  {f.q}
                  <Icon name="chevron" className="h-5 w-5 shrink-0 text-white/60 transition group-open:rotate-180" />
                </summary>
                <p className="pb-5 text-small text-white/70">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* 9. Final call */}
        <section className="relative overflow-hidden border-t border-white/10 px-4 py-24 text-center">
          <Glows variant="soft" />
          <div className="relative mx-auto max-w-xl">
            <h2 className="text-balance text-title font-extrabold sm:text-display">
              आपके परिवार का अगला <span className="bg-gradient-to-r from-[#ff4f8f] to-orange bg-clip-text text-transparent">celebration कब है?</span>
            </h2>
            <p className="mt-3 text-white/70">{demoAllowed() ? "DILO is opening to its first families soon. Join the list, and try the demo today." : "DILO is opening to its first families soon. Join the list, or sign in with your email."}</p>
            <div className="mt-8 flex flex-col items-center gap-3">
              <PrimaryButton href="/early-access/">Get early access</PrimaryButton>
              {demoAllowed() ? <GhostButton href="/signin/">Try the demo</GhostButton> : <GhostButton href="/login/">Sign in</GhostButton>}
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <footer className="border-t border-white/10 px-4 py-12">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center md:flex-row md:justify-between md:text-left">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-12 w-auto" />
            <p className="text-small text-white/60">Together, We Make Dreams Come True.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-small text-white/60">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="inline-flex min-h-11 items-center hover:text-white">{n.label}</a>
            ))}
            <Link href="/feedback/" className="inline-flex min-h-11 items-center font-semibold text-white hover:text-white">Feedback</Link>
            <Link href="/designs/" className="inline-flex min-h-11 items-center hover:text-white">Designs</Link>
            <Link href="/early-access/" className="inline-flex min-h-11 items-center hover:text-white">Early access</Link>
            <Link href="/privacy/" className="inline-flex min-h-11 items-center hover:text-white">Privacy</Link>
          </nav>
        </div>
        <p className="mt-8 text-center text-tiny text-white/60">© 2026 DILO · {demoAllowed() ? "Prototype on demo data" : "Early version"}</p>
      </footer>
    </div>
  );
}
