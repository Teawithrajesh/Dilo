"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QueryParam } from "@/components/app/QueryParam";
import { InvitationRenderer } from "@/components/invite/InvitationRenderer";
import { getPublished, openPass, passView, type GuestPass } from "@/lib/invite/publish";
import * as cloud from "@/lib/invite/cloud";
import { useMedia } from "@/components/invite/useMedia";
import type { Invitation } from "@/lib/invite/types";

function Missing({ pass }: { pass?: boolean }) {
  return (
    <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-6 text-center text-white" data-testid="public-missing">
      <div>
        <p className="font-display text-heading font-bold">{pass ? "This personal link isn't active" : "This invitation isn't available"}</p>
        <p className="mt-2 text-small text-white/70">
          {pass
            ? "The family may have switched it off or sent you a new link. Please ask them for your invitation link."
            : "The link may be wrong, or the invitation isn't published yet. In the demo, a link opens only on the phone that published it."}
        </p>
        <Link href="/invitations/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">See invitation designs</Link>
      </div>
    </main>
  );
}

/** Live site: the published version comes from the database, so the link opens on every phone. */
function CloudInvite({ slug }: { slug: string }) {
  const [state, setState] = useState<{ inv: Invitation | null; error: string } | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void cloud.getPublished(slug).then((r) => { if (live) setState(r.ok ? { inv: r.value, error: "" } : { inv: null, error: r.error }); });
    return () => { live = false; };
  }, [slug]);
  const shown = useMedia(state?.inv ?? null);
  if (state === undefined) return <div className="min-h-dvh bg-navy" aria-busy="true" />;
  if (!state.inv || !shown) {
    // An older demo invitation published on this phone (before accounts) still opens here.
    if (!state.error) return getPublished(slug) ? <LocalInvite slug={slug} code="" /> : <Missing />;
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-6 text-center text-white" data-testid="public-error">
        <div>
          <p className="font-display text-heading font-bold">Couldn&apos;t open the invitation</p>
          <p className="mt-2 text-small text-white/70">{state.error}</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-6 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">Try again</button>
        </div>
      </main>
    );
  }
  return <InvitationRenderer inv={shown} mode="full" slug={slug} onReply={(r, key) => cloud.sendReply(slug, r, key)} />;
}

// Public invitation: shows ONLY the published version, never the draft.
// With &g=<code> (Guest Pass) it shows that family's name, only their functions, and their seats.
function PublicInvite({ slug, code }: { slug: string; code: string }) {
  // Live site: the account version (personal Guest Pass links come to accounts later; the general link opens).
  if (cloud.cloudEnabled()) return <CloudInvite slug={slug} />;
  return <LocalInvite slug={slug} code={code} />;
}

function LocalInvite({ slug, code }: { slug: string; code: string }) {
  const [state, setState] = useState<{ inv: Invitation | null; pass: GuestPass | null } | undefined>(undefined);
  useEffect(() => {
    const inv = slug ? getPublished(slug) : null;
    setState({ inv, pass: inv && code ? openPass(slug, code) : null });
  }, [slug, code]);
  if (state === undefined) return <div className="min-h-dvh bg-navy" aria-busy="true" />;
  if (!state.inv) return <Missing />;
  if (code && !state.pass) return <Missing pass />;
  const { inv, pass } = state;
  return pass
    ? <InvitationRenderer inv={passView(inv, pass)} mode="full" slug={slug} pass={{ code: pass.code, name: pass.name, seats: pass.seats }} />
    : <InvitationRenderer inv={inv} mode="full" slug={slug} />;
}

export default function PublicInvitePage() {
  return <QueryParam name="s" render={(s) => <QueryParam name="g" render={(g) => <PublicInvite slug={s} code={g} />} />} />;
}
