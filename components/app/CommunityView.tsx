"use client";

import Link from "next/link";
import { AppShell } from "@/components/app/AppShell";
import { EventCard, SectionTitle } from "@/components/app/ui";
import { Avatar } from "@/components/app/Avatar";
import { CommunityPhoto, Cover } from "@/components/app/CommunityArt";
import { ImagePick } from "@/components/app/ImagePick";
import { Icon } from "@/components/Icon";
import { CelebrationIcon } from "@/components/celebrate/CelebrationIcon";
import { useState } from "react";
import { celebrations } from "@/lib/celebrations";
import { useDemo } from "@/lib/demo/store";
import { can, roleLabel } from "@/lib/permissions";

export function PrivateWall({ title = "This community is private" }: { title?: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center" data-testid="private-wall">
      <Icon name="lock" className="mx-auto h-10 w-10 text-orange" />
      <p className="mt-4 font-display text-heading font-bold">{title}</p>
      <p className="mt-2 text-small text-white/70">Only approved members can see it.</p>
      <Link href="/home/" className="mt-6 inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 text-small font-semibold">Back to Home</Link>
    </div>
  );
}

export function CommunityView({ id }: { id: string }) {
  const { community, roleIn, memberCount, eventsIn, requestsFor, members, setCommunityImages, feed, isSuspended } = useDemo();
  const c = community(id);
  const role = roleIn(id);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const changeImages = async (images: { coverImage?: string; photo?: string }) => {
    const r = await setCommunityImages(id, images);
    setPhotoError(r && !r.ok ? r.error : null);
  };

  if (!c || !can.seeCommunity(role)) {
    return (
      <AppShell title="Private">
        <PrivateWall />
      </AppShell>
    );
  }

  if (isSuspended(id)) {
    return (
      <AppShell title={c.name}>
        <div className="rounded-3xl border border-[#ffb4c4]/30 bg-white/[0.04] p-8 text-center" data-testid="suspended-wall">
          <Icon name="shield" className="mx-auto h-10 w-10 text-orange" />
          <p className="mt-4 font-display text-heading font-bold">This community is paused</p>
          <p className="mt-2 text-small text-white/70">DILO is reviewing a report. Your data is safe and nothing was deleted.</p>
        </div>
      </AppShell>
    );
  }

  const waiting = requestsFor(id).length;
  const events = eventsIn(id);
  const named = members(id);

  return (
    <AppShell title={c.name}>
      {/* Facebook-style header: cover banner, and the community photo overlapping it */}
      <div className="relative -mx-4 -mt-6">
        <Cover c={c} className="h-44 sm:h-56" />
        {can.editCommunity(role) && (
          <ImagePick
            label="Change cover photo"
            testId="cover-input"
            onPick={(url) => changeImages({ coverImage: url })}
            className="absolute bottom-3 right-3 z-10 inline-flex min-h-11 items-center gap-2 rounded-full bg-black/55 px-4 text-small font-semibold text-white backdrop-blur"
          >
            <Icon name="camera" className="h-4 w-4" /> {c.coverImage ? "Change cover" : "Add cover"}
          </ImagePick>
        )}
      </div>
      <div className="pointer-events-none relative -mt-12 px-1">
        <div className="pointer-events-auto relative inline-block">
          <CommunityPhoto c={c} size="h-24 w-24 text-title" ring />
          {can.editCommunity(role) && (
            <ImagePick
              label="Change community photo"
              testId="photo-input"
              onPick={(url) => changeImages({ photo: url })}
              className="absolute -bottom-1 -right-1 grid h-11 w-11 place-items-center rounded-full border-4 border-navy bg-white text-navy"
            >
              <Icon name="camera" className="h-4 w-4" />
            </ImagePick>
          )}
        </div>
      </div>
      <div className="mt-3">
        {photoError && <p role="alert" className="mb-2 text-small text-[#ffd0da]" data-testid="photo-error">{photoError}</p>}
        <p className="font-display text-title font-extrabold">{c.name}</p>
        {c.description && <p className="mt-1 text-small text-white/70">{c.description}</p>}
        <p className="mt-3 flex items-center gap-2 text-small text-white/60">
          <Icon name="lock" className="h-4 w-4" /> Private · {c.type} · {memberCount(id)} members · You: {roleLabel[role!]}
        </p>
        {can.invite(role) && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href={`/community/invite/?id=${id}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-orange font-display text-small font-bold text-navy">
              <Icon name="share" className="h-4 w-4" /> Invite
            </Link>
            <Link href={`/community/members/?id=${id}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/25 font-display text-small font-semibold">
              <Icon name="users" className="h-4 w-4" /> Manage
            </Link>
          </div>
        )}
      </div>

      {can.approveMembers(role) && (
        <Link
          href={`/community/members/?id=${id}`}
          className="mt-4 flex items-center justify-between rounded-3xl border border-orange/40 bg-orange/10 p-4 transition hover:bg-orange/15"
          data-testid="admin-panel"
        >
          <span>
            <span className="block font-display font-bold">Join requests</span>
            <span className="text-small text-white/70">{waiting === 0 ? "No one is waiting." : `${waiting} waiting for approval`}</span>
          </span>
          <span className="rounded-full bg-orange px-3 py-1 font-display text-small font-bold text-navy" data-testid="request-count">{waiting}</span>
        </Link>
      )}

      <SectionTitle>Add a celebration</SectionTitle>
      <div className="grid grid-cols-4 gap-2" data-testid="add-celebration">
        {celebrations.map((k) => (
          <Link
            key={k.slug}
            href={`/celebrate/${k.slug}/?community=${id}`}
            className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-tiny font-semibold transition hover:bg-white/[0.08]"
          >
            <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${k.accent} text-navy`}>
              <CelebrationIcon slug={k.slug} className="h-6 w-6" />
            </span>
            {k.title}
          </Link>
        ))}
      </div>
      <p className="mt-2 text-tiny text-white/60">Everyone in {c.name} gets a notification.</p>

      <SectionTitle>Celebrations</SectionTitle>
      {events.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-white/15 p-6 text-center text-small text-white/70">
          No celebrations yet. Add the first one above.
        </p>
      ) : (
        <div className="space-y-3">{events.map((e) => <EventCard key={e.id} e={e} />)}</div>
      )}

      <SectionTitle>Activity</SectionTitle>
      <ul className="space-y-2" data-testid="feed">
        {feed(id).length === 0 && <li className="text-small text-white/70">Nothing yet.</li>}
        {feed(id).slice(0, 8).map((a) => (
          <li key={a.id} data-testid="feed-item">
            {a.eventId ? (
              <Link href={`/event/?id=${a.eventId}`} className="flex min-h-11 items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3 transition hover:bg-white/[0.06]">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gradient-to-br from-pink to-orange" aria-hidden />
                <span className="text-small"><span className="block">{a.text}</span><span className="text-tiny text-white/60">{a.when}</span></span>
              </Link>
            ) : (
              <div className="flex items-start gap-3 rounded-2xl border border-white/5 bg-white/[0.03] p-3">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-white/40" aria-hidden />
                <span className="text-small"><span className="block">{a.text}</span><span className="text-tiny text-white/60">{a.when}</span></span>
              </div>
            )}
          </li>
        ))}
      </ul>

      <SectionTitle aside={<Link href={`/community/members/?id=${id}`} className="inline-flex min-h-11 items-center text-small font-semibold text-orange">See all</Link>}>
        Members
      </SectionTitle>
      <ul className="divide-y divide-white/10 rounded-3xl border border-white/10 bg-white/[0.04]">
        {named.slice(0, 4).map((m) => (
          <li key={m.personId} className="flex items-center gap-3 p-4">
            <Avatar person={m.person} />
            <span className="flex-1 font-semibold">{m.person.name}</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-tiny font-semibold">{roleLabel[m.role]}</span>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
