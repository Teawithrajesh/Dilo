"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { CITIES } from "@/lib/cities";
import { callNumber, insertRow, remoteEnabled } from "@/lib/remote";
import { PRIVACY_VERSION } from "@/lib/site";
import { cleanContact, COMMENT_MAX, GIFT_LIMIT, GIFT_SPARKLES, QUESTIONS, surveyRow, visibleQuestions, type Answers, type QuestionId } from "@/lib/survey";

// Research survey: 11 short questions, one per screen. On dilowish.com answers go to Supabase (insert-only);
// in the phone preview they stay on this phone. Gift: 1000 Sparkles for the first 100 who ask, once DILO opens.

const LOCAL = "dilo-survey";
const box = "w-full rounded-2xl border border-white/20 bg-white/[0.06] px-4 text-white placeholder:text-white/45 focus:border-white/50 focus:outline-none";
const primary = "inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange px-5 font-display text-body font-extrabold text-navy shadow-[0_10px_28px_-10px_rgba(254,100,60,0.7)] transition active:scale-[0.98] disabled:opacity-45";
const ghost = "inline-flex min-h-13 items-center justify-center rounded-full border border-white/25 px-5 font-display font-bold";
const sparkles = GIFT_SPARKLES.toLocaleString("en-IN");

type Step = "intro" | QuestionId | "comment" | "about" | "done" | "already";

function readLocal(): { contact?: string | null; wants_gift?: boolean }[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(LOCAL) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default function Survey() {
  const [step, setStep] = useState<Step>("intro");
  const [answers, setAnswers] = useState<Answers>({});
  const [otherOccasion, setOtherOccasion] = useState("");
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [wantsGift, setWantsGift] = useState(false);
  const [contact, setContact] = useState("");
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [gotGift, setGotGift] = useState(false);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (remoteEnabled()) callNumber("survey_gifts_left").then(setLeft);
    else setLeft(Math.max(0, GIFT_LIMIT - readLocal().filter((r) => r.wants_gift).length));
  }, []);

  // New screen: start at the top and move screen-reader focus to its question.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (step !== "intro") heading.current?.focus();
  }, [step]);

  const shown = visibleQuestions(answers);
  const flow: Step[] = ["intro", ...shown.map((q) => q.id), "comment", "about"];
  const at = flow.indexOf(step);
  const total = shown.length + 1; // + the comment question
  const go = (d: 1 | -1) => { setError(null); setStep(flow[at + d]); };
  const giftsGone = left === 0;

  function pick(id: QuestionId, choice: string, multi: boolean) {
    setAnswers((a) => {
      if (!multi) return { ...a, [id]: [choice] };
      const cur = a[id] ?? [];
      // "None" can't be ticked together with a real problem/plan.
      let next = cur.includes(choice) ? cur.filter((c) => c !== choice) : [...cur, choice];
      if (choice === "none" && next.includes("none")) next = ["none"];
      else next = next.filter((c) => c !== "none" || choice === "none");
      return { ...a, [id]: next };
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    let clean: string | null = null;
    if (wantsGift) {
      clean = cleanContact(contact);
      if (!clean) return setError("कृपया सही 10 अंकों का mobile number या email लिखें। · Please enter a valid mobile number or email.");
    }
    setError(null);
    busy.current = true;
    setSending(true);
    const row = surveyRow(answers, { comment, otherOccasion, name, city, wantsGift, contact: clean, version: PRIVACY_VERSION });
    const finish = (s: Step) => { busy.current = false; setSending(false); setGotGift(wantsGift && !giftsGone); setStep(s); };
    if (remoteEnabled()) {
      const r = await insertRow("survey_responses", row);
      if (r.ok) return finish("done");
      if (r.duplicate) return finish("already");
      busy.current = false;
      setSending(false);
      return setError("अभी save नहीं हो पाया। Internet check करके फिर से भेजें। · We couldn't save that. Please check your internet and try again.");
    }
    // Demo without a database: keep it on this phone.
    const all = readLocal();
    if (clean && all.some((x) => x.contact === clean)) return finish("already");
    try { localStorage.setItem(LOCAL, JSON.stringify([{ ...row, at: new Date().toISOString() }, ...all])); } catch { /* ignore */ }
    finish("done");
  }

  const q = QUESTIONS.find((x) => x.id === step);
  const qNo = q ? shown.indexOf(q) + 1 : total;

  return (
    <main className="relative min-h-dvh overflow-hidden bg-navy px-4 pb-10 text-white">
      <Glows variant="soft" />
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col pt-4">
        <header className="flex items-center justify-between">
          <Link href="/welcome/" aria-label="DILO home" className="inline-flex min-h-11 items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="h-9 w-auto" />
          </Link>
          <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-tiny font-semibold text-white/80">
            {step === "intro" ? "⏱ सिर्फ़ 2 मिनट" : step === "about" ? "लगभग हो गया!" : step === "done" || step === "already" ? "धन्यवाद 💛" : "⏱ 2 मिनट"}
          </span>
        </header>

        {at > 0 && (
          <>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Survey progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(qNo, total)}>
              <div className="h-full rounded-full bg-gradient-to-r from-[#ff4f8f] to-orange transition-all" style={{ width: `${(Math.min(at, total) / total) * 100}%` }} />
            </div>
            <p className="mt-2 flex justify-between text-tiny font-semibold text-white/70">
              <span data-testid="survey-step">{step === "about" ? "आख़िरी कदम · optional" : `सवाल ${qNo} / ${total}`}</span>
              {!giftsGone && <span>✨ {sparkles} Sparkles आपका इंतज़ार कर रहे हैं</span>}
            </p>
          </>
        )}

        {step === "intro" && (
          <section className="flex flex-1 flex-col text-center" data-testid="survey-intro">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-mascot.png" alt="" aria-hidden width={359} height={511} className="mascot-bob mx-auto mt-6 h-32 w-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.5)]" />
            <p className="mx-auto mt-3 w-max rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-tiny font-bold text-[#ffd27a]">💛 आपकी राय, DILO की नींव</p>
            <h1 className="mt-4 text-balance font-display text-[1.75rem] font-extrabold leading-snug" lang="hi">
              अपनों के लिए <span className="bg-gradient-to-r from-[#ff4f8f] to-orange bg-clip-text text-transparent">मिलकर gift</span> देने का आपका अनुभव बताइए
            </h1>
            <p className="mt-3 text-white/80" lang="hi">11 छोटे सवाल, ज़्यादातर बस tap करें।</p>
            <p className="text-small text-white/60">11 quick questions · mostly tap to answer</p>

            <div className="relative mt-6 overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-gold/15 to-pink/10 p-5 text-left" data-testid="survey-gift">
              {giftsGone ? (
                <p className="font-display text-heading font-extrabold">🎁 पहले {GIFT_LIMIT} gifts ख़त्म हो गए</p>
              ) : (
                <p className="font-display text-heading font-extrabold">✨ पहले {GIFT_LIMIT} लोगों को <span className="text-gold">{sparkles} Sparkles</span></p>
              )}
              <ul className="mt-2 space-y-1.5 text-small font-semibold text-white/90">
                <li>🏅 सबको Founding Family badge</li>
                <li>🚀 सबको Early access</li>
              </ul>
              {left !== null && (
                <div className="mt-4">
                  <div className="h-2 overflow-hidden rounded-full bg-white/15">
                    <div className="h-full rounded-full bg-gradient-to-r from-[#ffd56a] to-gold" style={{ width: `${((GIFT_LIMIT - left) / GIFT_LIMIT) * 100}%` }} />
                  </div>
                  <p className="mt-1.5 flex justify-between text-tiny font-bold text-[#ffd27a]">
                    <span data-testid="gifts-left">🎁 बचे gift: {left} / {GIFT_LIMIT}</span>
                    <span>{GIFT_LIMIT - left} ले चुके</span>
                  </p>
                </div>
              )}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 text-tiny font-semibold">
              {["🔒 कोई login नहीं", "🙈 नाम optional", "🚫 कोई spam नहीं"].map((t) => (
                <span key={t} className="rounded-full border border-white/10 bg-white/[0.07] px-2.5 py-1">{t}</span>
              ))}
            </div>
            <div className="mt-auto pt-8">
              <button type="button" className={`${primary} w-full`} onClick={() => go(1)}>शुरू करें · Start →</button>
            </div>
          </section>
        )}

        {q && (
          <fieldset className="flex flex-1 flex-col" data-testid="survey-question">
            <legend className="sr-only">{q.en}</legend>
            <h1 ref={heading} tabIndex={-1} className="mt-6 font-display text-[1.4rem] font-extrabold leading-snug outline-none" lang="hi">{q.hi}</h1>
            <p className="mt-1 text-small text-white/65">{q.en}</p>
            {q.multi && <p className="mt-3 text-tiny font-semibold text-[#ffb36b]">☑ एक से ज़्यादा चुन सकते हैं · choose all that apply</p>}
            <div className="mt-4 space-y-2.5">
              {q.choices.map((c) => {
                const on = answers[q.id]?.includes(c.id) ?? false;
                return (
                  <label key={c.id} className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition ${on ? "border-[#ff7a59] bg-gradient-to-r from-[#ff4f8f]/15 to-orange/10" : "border-white/10 bg-white/[0.05]"}`}>
                    <input type={q.multi ? "checkbox" : "radio"} name={q.id} checked={on} onChange={() => pick(q.id, c.id, q.multi)} className="sr-only" />
                    <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center text-[0.8rem] font-extrabold text-navy ${q.multi ? "rounded-lg" : "rounded-full"} ${on ? "bg-gradient-to-br from-[#ff4f8f] to-orange" : "border-2 border-white/35"}`}>{on ? "✓" : ""}</span>
                    <span>
                      <span className="block font-semibold" lang="hi">{c.hi}</span>
                      {c.en !== c.hi && <span className="block text-tiny text-white/60">{c.en}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
            {q.id === "occasions" && answers.occasions?.includes("other") && (
              <label className="mt-3 block text-small font-semibold">
                दूसरा मौका · Other occasion <span className="font-normal text-white/60">(optional)</span>
                <input value={otherOccasion} maxLength={60} onChange={(e) => setOtherOccasion(e.target.value)} className={`${box} mt-2 min-h-12`} />
              </label>
            )}
            <div className="mt-auto flex gap-2.5 pt-8">
              <button type="button" className={`${ghost} w-28`} onClick={() => go(-1)}>← पीछे</button>
              <button type="button" className={primary} disabled={!answers[q.id]?.length} onClick={() => go(1)}>आगे · Next →</button>
            </div>
          </fieldset>
        )}

        {step === "comment" && (
          <section className="flex flex-1 flex-col">
            <h1 ref={heading} tabIndex={-1} className="mt-6 font-display text-[1.4rem] font-extrabold leading-snug outline-none" lang="hi">कोई बात जो आप कहना चाहें?</h1>
            <p className="mt-1 text-small text-white/65">Anything else you&apos;d like to tell us? (optional)</p>
            <label className="mt-5 block text-small font-semibold">
              <span className="sr-only">Anything else</span>
              <textarea value={comment} maxLength={COMMENT_MAX} rows={6} onChange={(e) => setComment(e.target.value)} placeholder="जैसे: पिछली शादी में क्या हुआ था…" className={`${box} py-3`} />
            </label>
            <p className="mt-1 text-right text-tiny text-white/60">{comment.length} / {COMMENT_MAX}</p>
            <div className="mt-auto flex gap-2.5 pt-8">
              <button type="button" className={`${ghost} w-28`} onClick={() => go(-1)}>← पीछे</button>
              <button type="button" className={primary} onClick={() => go(1)}>{comment.trim() ? "आगे · Next →" : "Skip · आगे →"}</button>
            </div>
          </section>
        )}

        {step === "about" && (
          <form onSubmit={submit} noValidate className="flex flex-1 flex-col" data-testid="survey-about">
            <h1 ref={heading} tabIndex={-1} className="mt-6 font-display text-[1.4rem] font-extrabold outline-none" lang="hi">
              थोड़ा अपने बारे में <span className="text-body font-semibold text-white/60">(optional)</span>
            </h1>
            <label className="mt-5 block text-small font-semibold">
              नाम · Name
              <input autoComplete="name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="जैसे: रीना" className={`${box} mt-2 min-h-12`} />
            </label>
            <label className="mt-4 block text-small font-semibold">
              शहर · City
              <select value={city} onChange={(e) => setCity(e.target.value)} className={`${box} mt-2 min-h-12 [&>option]:bg-navy`}>
                <option value="">चुनें · Choose</option>
                {CITIES.map((c) => <option key={c.id} value={c.id}>{c.en} · {c.hi}</option>)}
              </select>
            </label>
            <label className={`mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-small transition ${wantsGift ? "border-[#ff7a59] bg-gradient-to-r from-[#ff4f8f]/15 to-orange/10" : "border-white/15 bg-white/[0.05]"}`}>
              <input type="checkbox" checked={wantsGift} onChange={(e) => setWantsGift(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#fe8f02]" />
              <span>
                <span className="block font-semibold" lang="hi">
                  {giftsGone ? "हाँ, DILO खुलने पर मुझे बताएँ।" : <>हाँ, मुझे <span className="text-gold">{sparkles} Sparkles</span> चाहिए। DILO खुलने पर मुझे बताएँ।</>}
                </span>
                <span className="mt-1 block text-tiny text-white/65">
                  I&apos;m 18 or older and DILO may keep my phone/email only to tell me when DILO opens{giftsGone ? "" : " and to add my Sparkles"}. I can ask for it to be deleted any time.
                </span>
              </span>
            </label>
            {wantsGift && (
              <label className="mt-4 block text-small font-semibold">
                Phone या Email
                <input value={contact} maxLength={254} inputMode="email" autoComplete="email" onChange={(e) => setContact(e.target.value)} placeholder="98xxxxxx10" className={`${box} mt-2 min-h-12`} />
              </label>
            )}
            <p className="mt-3 text-tiny text-white/65" lang="hi">
              {!giftsGone && <>Sparkles DILO खुलने पर इसी phone/email वाले account में जुड़ेंगे। एक phone/email = एक gift। Sparkles पैसा नहीं हैं, इन्हें खरीदा, बेचा या बदला नहीं जा सकता। · </>}
              <Link href="/privacy/" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Privacy notice</Link>
            </p>
            {error && <p role="alert" className="mt-2 text-small text-[#ffd0da]">{error}</p>}
            <div className="mt-auto flex gap-2.5 pt-6">
              <button type="button" className={`${ghost} w-28`} onClick={() => go(-1)}>← पीछे</button>
              <button type="submit" className={primary} disabled={sending}>{sending ? "भेज रहे हैं…" : "🎁 भेजें · Submit"}</button>
            </div>
          </form>
        )}

        {(step === "done" || step === "already") && (
          <section role="status" className="mt-10 rounded-3xl border border-white/10 bg-white/[0.05] p-6 text-center" data-testid="survey-done">
            <p className="text-[2.6rem]" aria-hidden>{step === "done" ? "🎉" : "🙂"}</p>
            <h1 ref={heading} tabIndex={-1} className="mt-2 font-display text-heading font-extrabold outline-none" lang="hi">
              {step === "done" ? "धन्यवाद! आपके जवाब मिल गए।" : "यह phone/email पहले से दर्ज है"}
            </h1>
            <p className="mt-2 text-small text-white/75" lang="hi">
              {step === "already"
                ? "आपका gift पहले से सुरक्षित है। · Your gift is already saved."
                : gotGift
                  ? `DILO खुलने पर ${sparkles} Sparkles, Founding Family badge और early access आपके account में होंगे। · Thank you!`
                  : "आपकी राय DILO को बेहतर बनाएगी। · Your answers help shape DILO."}
            </p>
            <div className="mt-6 grid gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent("मैंने DILO का 2 मिनट का survey भरा, आप भी भरें 💛 https://dilowish.com/survey/")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#25d366] font-display font-bold text-navy"
              >
                WhatsApp पर दोस्तों को भेजें
              </a>
              <Link href="/welcome/" className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 font-semibold">DILO देखें · See DILO</Link>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
