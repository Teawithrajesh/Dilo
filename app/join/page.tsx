"use client";

import Link from "next/link";
import { Glows } from "@/components/landing/Glows";
import { QueryParam } from "@/components/app/QueryParam";
import { CommunityPhoto, Cover } from "@/components/app/CommunityArt";
import { Icon } from "@/components/Icon";
import { useDemo } from "@/lib/demo/store";
import { TrustNote } from "@/components/app/TrustNote";
import { useCallback, useEffect, useState } from "react";
import { authEnabled, publicRpc } from "@/lib/auth";
import { isRealToken, pick } from "@/lib/real/load";
import { coverChoices, type Community, type CommunityType } from "@/lib/demo/data";
import { PAYMENT_BLOCKED, findPaymentDetails } from "@/lib/paymentGuard";

const reasons = {
  "not-found": "This invite link isn't valid. Check the code, or ask for a new link.",
  expired: "This invite link has expired. Ask the person who invited you for a new one.",
  revoked: "This invite link was switched off. Ask for a new one.",
  "used-up": "This invite link has been used too many times. Ask for a new one.",
} as const;

/** Anyone who joins through an invite can start their own community too (e.g. for their spouse's family). */
function OwnCommunityNudge() {
  return (
    <div className="mt-4 rounded-2xl border border-white/10 p-4 text-left" data-testid="own-community-nudge">
      <p className="font-display text-small font-bold">Have your own side of the family?</p>
      <p className="mt-1 text-tiny text-white/70">Start a private community for them too. You&apos;ll be its owner.</p>
      <Link href="/communities/new/" className="mt-3 inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-small font-semibold">
        + Create my own community
      </Link>
    </div>
  );
}

type Info = { community_id: string; name: string; type: CommunityType; status: "ok" | "expired" | "revoked" | "used-up"; is_member: boolean; requested: boolean };
type Check = { ok: true; community: Community; isMember?: boolean; requested?: boolean } | { ok: false; reason: keyof typeof reasons };

/** Live site, real link: ask the database what this link is (only the community name), and whether I already asked. */
function useRealInvite(code: string, on: boolean, signedIn: boolean) {
  const [check, setCheck] = useState<Check | null>(null);
  const refresh = useCallback(async () => {
    const r = await publicRpc<Info[]>("invite_info", { p_token: code.trim() });
    const i = r.ok ? r.value?.[0] : undefined;
    if (!r.ok) return setCheck({ ok: false, reason: "not-found" });
    if (!i) return setCheck({ ok: false, reason: "not-found" });
    if (i.status !== "ok" && !i.is_member && !i.requested) return setCheck({ ok: false, reason: i.status });
    setCheck({ ok: true, community: { id: i.community_id, name: i.name, type: i.type, description: "", gradient: pick(coverChoices, i.community_id) }, isMember: i.is_member, requested: i.requested });
  }, [code]);
  useEffect(() => { if (on) refresh(); }, [on, signedIn, refresh]);
  return { check, refresh };
}

function Join({ code }: { code: string }) {
  const d = useDemo();
  const real = authEnabled() && isRealToken(code);
  const remote = useRealInvite(code, real, !!d.me);
  const demoCheck = d.checkInvite(code);
  const check: Check | null = real ? remote.check : demoCheck;
  const isMember = (cid: string) => (real && check?.ok ? !!check.isMember : !!d.roleIn(cid));
  const requested = (cid: string) => (real && check?.ok ? !!check.requested : d.hasRequested(cid));
  const signInHref = `${real ? "/login/" : "/signin/"}?next=${encodeURIComponent(`/join/?code=${code}`)}`;
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const payWarn = findPaymentDetails(note);

  return (
    <main className="relative grid min-h-[calc(100dvh-2rem)] place-items-center overflow-hidden bg-navy px-4 py-10 text-white">
      <Glows variant="soft" />
      <div className="relative w-full max-w-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="mx-auto h-auto w-24" />
        <p className="mt-4 text-center font-display text-body font-semibold text-white/90">Together, We Make Dreams Come True.</p>
        {!check ? (
          <p role="status" className="mt-6 text-center text-small text-white/70">Checking the link…</p>
        ) : !check.ok ? (
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-center" data-testid="invite-invalid">
            <Icon name="lock" className="mx-auto h-8 w-8 text-orange" />
            <p className="mt-3 font-display text-heading font-bold">Link not working</p>
            <p className="mt-2 text-small text-white/70">{reasons[check.reason]}</p>
            <Link href="/welcome/" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-white/25 px-5 text-small font-semibold">Go to DILO</Link>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]" data-testid="invite-preview">
            {/* Only the name and cover are shown before approval */}
            <Cover c={check.community} className="h-28" />
            <div className="-mt-10 flex justify-center"><CommunityPhoto c={check.community} size="h-20 w-20 text-heading" ring /></div>
            <div className="p-6 pt-3 text-center">
              <p className="text-small text-white/70">You&apos;re invited to</p>
              <h1 className="mt-1 font-display text-title font-extrabold">{check.community.name}</h1>
              <p className="mt-2 flex items-center justify-center gap-1 text-tiny text-white/60">
                <Icon name="lock" className="h-4 w-4" /> Private. You&apos;ll see more after an admin approves you.
              </p>
              {!d.ready ? null : !d.me || (real && !d.live) ? (
                <Link
                  href={signInHref}
                  className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-orange font-display font-bold text-navy"
                >
                  Sign in to ask to join
                </Link>
              ) : isMember(check.community.id) ? (
                <Link href={`/community/?id=${check.community.id}`} className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/25 font-display font-semibold">
                  You&apos;re already a member · Open
                </Link>
              ) : requested(check.community.id) ? (
                <>
                  <p role="status" className="mt-6 rounded-2xl bg-white/[0.06] px-4 py-3 text-small">Request sent. Waiting for approval.</p>
                  <OwnCommunityNudge />
                </>
              ) : (
                <>
                  <label className="mt-6 block text-left text-small font-semibold">
                    आप यहाँ किसे जानते हैं, और कैसे? <span className="font-normal text-white/60">(optional)</span>
                    <span className="block text-tiny font-normal text-white/60">Who do you know here? Only the people who approve requests see this.</span>
                    <textarea
                      value={note}
                      maxLength={120}
                      rows={2}
                      onChange={(e) => { setNote(e.target.value); setErr(null); }}
                      placeholder="जैसे: Priya की भाभी की बहन"
                      className="mt-2 w-full resize-none rounded-2xl border border-white/15 bg-black/20 px-4 py-3 text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
                    />
                  </label>
                  {(err || payWarn) && <p role="alert" className="mt-2 text-left text-small text-[#ffd0da]">{err ?? PAYMENT_BLOCKED}</p>}
                  <button
                    type="button"
                    onClick={async () => { const r = await d.requestToJoin(check.community.id, code, note); if (!r.ok) setErr(r.error); else if (real) await remote.refresh(); }}
                    className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-orange font-display font-bold text-navy"
                  >
                    Request to join
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        <TrustNote className="mt-4" />
      </div>
    </main>
  );
}

export default function JoinPage() {
  return <QueryParam name="code" render={(code) => <Join code={code} />} />;
}
