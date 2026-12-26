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
import { HomeTiles } from "@/components/app/HomeTiles";
import { MORE_LINKS } from "@/lib/features";
import { SparklesCard } from "@/components/app/SparklesCard";
import { Cover } from "@/components/app/CommunityArt";
import { SectionTitle } from "@/components/app/ui";
import { Icon } from "@/components/Icon";
import { useDemo } from "@/lib/demo/store";
import { authEnabled } from "@/lib/auth";
import { LiveAdminCard } from "@/components/admin/LiveAdmin";

export default function Home() {
  const { me, myInvites, requestToJoin, isPlatformAdmin: d_isAdmin } = useDemo();
  // The date is only known on the phone (the page itself is built ahead of time).
  const [date, setDate] = useState("");
  useEffect(() => setDate(new Date().toLocaleDateString("hi-IN", { weekday: "long", day: "numeric", month: "long" })), []);
  return (
    <AppShell title="Home">
      <p className="font-display text-title font-extrabold leading-tight">नमस्ते {me?.short} 👋</p>
      <p className="min-h-5 text-small text-white/60" data-testid="today-date">{date}</p>
      <p className="mt-1 text-body text-white/80">आज क्या करना है? नीचे से एक चुनिए।</p>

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

      {authEnabled() && <LiveAdminCard />}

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

      {/* Four big buttons (founder, 26 Dec 2026). Family content lives inside the family tile. */}
      <HomeTiles
        family={
          <>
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
            <DreamsSpotlight />
          </>
        }
      />

      <div className="mt-8 flex items-center gap-3">
        <h2 className="text-small font-bold text-[#e8c473]">और भी <span className="text-tiny tracking-[0.2em]">· MORE</span></h2>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-[#e8c473]/45 to-transparent" />
      </div>
      {!d_isAdmin && <SparklesCard />}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {MORE_LINKS.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            data-testid={m.testid}
            className="flex min-h-14 flex-col justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-4 transition hover:bg-white/[0.07] [&:last-child:nth-child(odd)]:col-span-2"
          >
            <span className="text-small font-semibold">{m.label}</span>
            <span className="text-tiny text-white/65">{m.hi}</span>
          </Link>
        ))}
      </div>

      <InstallCard />
      <Tour tour="home" steps={homeTour} />
    </AppShell>
  );
}
