"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QueryParam } from "@/components/app/QueryParam";
import { InvitationRenderer } from "@/components/invite/InvitationRenderer";
import { getPublished } from "@/lib/invite/publish";
import type { Invitation } from "@/lib/invite/types";

// Public invitation: shows ONLY the published version, never the draft.
function PublicInvite({ slug }: { slug: string }) {
  const [inv, setInv] = useState<Invitation | null | undefined>(undefined);
  useEffect(() => { setInv(slug ? getPublished(slug) : null); }, [slug]);
  if (inv === undefined) return <div className="min-h-dvh bg-navy" aria-busy="true" />;
  if (!inv) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-6 text-center text-white" data-testid="public-missing">
        <div>
          <p className="font-display text-heading font-bold">This invitation isn&apos;t available</p>
          <p className="mt-2 text-small text-white/70">The link may be wrong, or the invitation isn&apos;t published yet. In the demo, a link opens only on the phone that published it.</p>
          <Link href="/invitations/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">See invitation designs</Link>
        </div>
      </main>
    );
  }
  return <InvitationRenderer inv={inv} mode="full" slug={slug} />;
}

export default function PublicInvitePage() {
  return <QueryParam name="s" render={(s) => <PublicInvite slug={s} />} />;
}
