"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ComingUp } from "@/components/app/ComingUp";
import { TodayCard } from "@/components/app/TodayCard";
import { AppShell } from "@/components/app/AppShell";
import { DreamsSpotlight } from "@/components/app/DreamsSpotlight";
import { Tour } from "@/components/app/Tour";
import { BirthdayCard } from "@/components/app/BirthdayCard";
import { CircleColumns } from "@/components/app/CircleColumns";
import { InstallCard } from "@/components/app/InstallCard";
import { homeTour } from "@/components/app/tours";
import { SparklesCard } from "@/components/app/SparklesCard";
import { Cover } from "@/components/app/CommunityArt";
import { SectionTitle } from "@/components/app/ui";
import { Icon } from "@/components/Icon";
import { useDemo } from "@/lib/demo/store";

export default function Home() {
  const { me, myInvites, requestToJoin, isPlatformAdmin: d_isAdmin } = useDemo();
  // The date is only known on the phone (the page itself is built ahead of time).
  const [date, setDate] = useState("");
  useEffect(() => setDate(new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" })), []);
  return (
    <AppShell title="Home">
      <p className="font-display text-title font-extrabold leading-tight">नमस्ते {me?.short} 👋</p>
      <p className="min-h-5 text-small text-white/60" data-testid="today-date">{date}</p>

      <BirthdayCard />
      {/* One big card: what to do for my people today. */}
      <TodayCard />

      {d_isAdmin && (
        <Link href="/admin/" className="mt-6 flex items-center justify-between rounded-3xl border border-gold/40 bg-gold/10 p-5" data-testid="admin-card">
          <span>
            <span className="block font-display font-bold">Admin dashboard</span>
            <span className="text-small text-white/70">Totals, reports and suspensions</span>
          </span>
          <span aria-hidden className="font-display text-title">→</span>
        </Link>
      )}

      {myInvites.length > 0 && (
        <>
          <SectionTitle>Pending invites</SectionTitle>
          {myInvites.map(({ community, from, requested }) => (
            <div key={community.id} className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]" data-testid="invite-card">
              <Cover c={community} className="h-20" />
              <div className="p-5">
                <p className="text-small text-white/70">{from.name} invited you to</p>
                <p className="font-display text-heading font-bold">{community.name}</p>
                <p className="mt-1 flex items-center gap-1 text-tiny text-white/60">
                  <Icon name="lock" className="h-4 w-4" /> Private. You&apos;ll see more after an admin approves you.
                </p>
                {requested ? (
                  <p role="status" className="mt-4 rounded-2xl bg-white/[0.06] px-4 py-3 text-small">Request sent. Waiting for approval.</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => requestToJoin(community.id)}
                    className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-orange font-display font-bold text-navy"
                  >
                    Request to join
                  </button>
                )}
              </div>
            </div>
          ))}
        </>
      )}

      <ComingUp />

      <CircleColumns />

      {/* Everyone can start their own community — e.g. an uncle invited to one family can create one for his wife's side. */}
      <Link
        href="/communities/new/"
        data-testid="create-own"
        className="mt-3 flex min-h-12 items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-4 text-small transition hover:bg-white/[0.08]"
      >
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ff4f8f] to-orange font-display font-bold text-navy">+</span>
        <span className="font-semibold">Start your own community <span className="font-normal text-white/60">· नया group</span></span>
      </Link>
      <Link
        href="/studio/"
        data-testid="studio-card"
        className="mt-3 flex min-h-12 items-center gap-3 rounded-full border border-gold/30 bg-gradient-to-r from-gold/10 to-pink/10 px-4 text-small transition hover:bg-white/[0.08]"
      >
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ffd56a] to-gold text-[0.95rem]">💌</span>
        <span className="font-semibold">Invitation Studio <span className="font-normal text-white/60">· सुंदर निमंत्रण बनाएँ</span></span>
      </Link>
      <Link
        href="/templates/"
        data-testid="templates-card"
        className="mt-3 flex min-h-12 items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-4 text-small transition hover:bg-white/[0.08]"
      >
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ff4f8f] to-orange text-[0.95rem]">🎴</span>
        <span className="font-semibold">Templates <span className="font-normal text-white/60">· शादी और जन्मदिन के कार्ड</span></span>
      </Link>

      <DreamsSpotlight />

      {!d_isAdmin && <SparklesCard />}

      <InstallCard />
      <Link
        href="/feedback/"
        data-testid="feedback-card"
        className="mt-3 flex min-h-14 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 transition hover:bg-white/[0.07]"
      >
        <span aria-hidden className="text-[1.3rem]">💬</span>
        <span className="min-w-0 flex-1 text-small"><span className="block font-semibold">Help us improve DILO</span><span className="text-white/60">आपकी राय से DILO बेहतर बनेगा</span></span>
        <span className="text-small font-bold text-[#ffb36b]">Feedback</span>
      </Link>
      <Tour tour="home" steps={homeTour} />
    </AppShell>
  );
}
