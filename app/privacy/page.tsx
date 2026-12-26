import { publicPage } from "@/lib/seo";
import Link from "next/link";
import { CONTACT_EMAIL, PRIVACY_VERSION } from "@/lib/site";

export const metadata = publicPage("/privacy/", "Privacy notice · DILO Wish", "How DILO Wish handles your data in the demo, the survey and the early-access list, in plain language.");

// Plain-language notice for the demo + early-access stage. To be reviewed by a lawyer before real accounts.
export default function Privacy() {
  const h = "mt-8 font-display text-heading font-bold";
  return (
    <main className="min-h-[calc(100dvh-2rem)] bg-navy px-4 pb-16 text-white">
      <article className="mx-auto max-w-2xl pt-10 text-white/85">
        <Link href="/welcome/" className="inline-flex min-h-11 items-center text-small font-semibold text-white/70 hover:text-white">← DILO</Link>
        <h1 className="mt-4 font-display text-title font-extrabold text-white">Privacy notice</h1>
        <p className="mt-1 text-small text-white/60">Version {PRIVACY_VERSION} · for the DILO demo, survey and early-access list</p>

        <h2 className={h}>What this covers</h2>
        <p className="mt-2">DILO is not open yet. Right now you can try a demo and, if you like, join the early-access list. The demo uses made-up people; anything you type into it stays on your own phone.</p>

        <h2 className={h}>What we collect, and why</h2>
        <ul className="mt-2 list-disc space-y-2 pl-6">
          <li data-testid="account-note"><b>Your account (beta):</b> if you make an account, we keep your email (to sign you in, verify it once, and send a link if you forget your password) and the name you choose. Your password is kept by our sign-in provider (Supabase) only in a scrambled form (a hash); nobody at DILO can read it. Your email is never shown to other people; your name is shown only to people in your own communities. Emails are sent by our email provider (Resend), and an &ldquo;I&apos;m not a robot&rdquo; check by Cloudflare Turnstile protects the sign-in page from spam.</li>
          <li data-testid="photos-note"><b>Photos (beta):</b> photos you add (your profile, a community, a celebration, or your photo on a thank-you card if you tick it) are made small on your phone (about 200 KB) and kept in private storage at our database provider (Supabase). Only people in that community can see them, through links that stop working after an hour. When you change a photo, the old one is deleted.</li>
          <li data-testid="diary-note"><b>My Diary (beta):</b> what you write or say in My Diary, and its photos, stay only in this browser on your phone; nothing from the diary is sent to DILO. If you choose to speak, your phone or browser may send your voice to its own speech service (for example Google) to turn it into words; DILO itself never records or keeps your voice. HEIC photos are converted into normal photos on your phone. Clearing your browser&apos;s data deletes the diary.</li>
          <li><b>Early access:</b> your email (required), and your name and city if you choose to give them. We use them only to tell you when DILO opens and to invite you to try it.</li>
          <li data-testid="survey-note"><b>Survey:</b> your answers about how your family gives group gifts today, and your name and city if you choose to give them. If you ask for the survey gift, also your phone number or email, used only to tell you when DILO opens and to add your Sparkles. We use the answers only to understand what families need.</li>
          <li><b>Feedback:</b> what you write, your rating, and a name or phone/email only if you add them. We use it only to improve DILO.</li>
          <li data-testid="analytics-note"><b>Visit counts:</b> we use Cloudflare Web Analytics to count visits and see which pages are opened, from which country and type of device, and which site sent you (for example WhatsApp). It uses <b>no cookies</b>, doesn&apos;t follow you to other websites, and never tells us who you are. We use these totals only to understand how many people DILO reaches.</li>
        </ul>
        <p className="mt-2 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-small" lang="hi">
          <b>सरल शब्दों में:</b> हम Cloudflare Web Analytics से सिर्फ़ गिनती देखते हैं, जैसे कितने लोग आए और कौन सा page खुला। इसमें कोई cookie नहीं लगती और आपका नाम, email या phone हमें पता नहीं चलता।
        </p>
        <p className="mt-2">We don&apos;t sell or share your details, we don&apos;t use them for ads, and we never ask for your family members&apos; details or any bank or payment details.</p>

        <h2 className={h}>Where it&apos;s kept and who can see it</h2>
        <p className="mt-2">It&apos;s stored with our database provider (Supabase, data centre in Singapore). Only DILO&apos;s founder can read early-access, survey and feedback details. What you add inside your account is visible only to you and to the people in the communities you choose.</p>

        <h2 className={h}>How long</h2>
        <p className="mt-2">Early-access details and survey phone numbers/emails are kept until DILO opens and you&apos;ve been invited, or until you ask us to delete them. Feedback is kept for as long as it helps us improve DILO. Your account is kept until you delete it or ask us to.</p>

        <h2 className={h}>Your choices</h2>
        <p className="mt-2">You can ask to see, correct or delete your details, or withdraw your consent, at any time{CONTACT_EMAIL ? <> by writing to <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></> : <> through the <Link className="underline" href="/feedback/">feedback form</Link> (add your email so we can reply)</>}. This follows India&apos;s Digital Personal Data Protection Act, 2023.</p>

        <h2 className={h}>Age</h2>
        <p className="mt-2">Early access and the survey gift are for people aged 18 and over.</p>

        <h2 className={h}>Free software we use</h2>
        <p className="mt-2" data-testid="licences">
          To open HEIC photos (from many Samsung phones and iPhones) on your phone, My Diary uses <b>heic-to</b> 1.6.7, which has{" "}
          <b>libheif</b> inside. Both are free software under the GNU Lesser General Public License, version 3 (LGPL-3.0). We use heic-to
          unchanged, and it loads as its own separate file only when you pick a HEIC photo. Its source code:{" "}
          <a className="underline" href="https://github.com/hoppergee/heic-to" rel="noopener noreferrer">github.com/hoppergee/heic-to</a> and{" "}
          <a className="underline" href="https://github.com/strukturag/libheif" rel="noopener noreferrer">github.com/strukturag/libheif</a>. The licence:{" "}
          <a className="underline" href="https://www.gnu.org/licenses/lgpl-3.0.html" rel="noopener noreferrer">gnu.org/licenses/lgpl-3.0</a>.
        </p>
      </article>
    </main>
  );
}
