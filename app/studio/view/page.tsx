"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { QueryParam } from "@/components/app/QueryParam";
import { InvitationRenderer } from "@/components/invite/InvitationRenderer";
import { getDraft, sampleInvitation } from "@/lib/invite/drafts";
import type { Invitation } from "@/lib/invite/types";

// Full-screen invitation. ?id= a draft on this phone, or ?template= a design's sample (Explore designs).
function View({ id, template }: { id: string; template: string }) {
  const [inv, setInv] = useState<Invitation | null | undefined>(undefined);
  useEffect(() => { setInv(id ? getDraft(id) ?? null : sampleInvitation(template)); }, [id, template]);
  if (inv === undefined) return <div className="min-h-dvh bg-navy" aria-busy="true" />;
  if (!inv) {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-6 text-center text-white">
        <div>
          <p className="font-display text-heading font-bold">This invitation isn&apos;t on this phone</p>
          <p className="mt-2 text-small text-white/70">In the demo, invitations are kept only on the phone that made them.</p>
          <Link href="/studio/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-bold text-navy">Open Invitation Studio</Link>
        </div>
      </main>
    );
  }
  return (
    <>
      <InvitationRenderer inv={inv} mode="full" />
      {id && <p className="pointer-events-none fixed left-1/2 top-10 z-40 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-tiny font-bold tracking-widest text-white" data-testid="view-draft">DRAFT PREVIEW · not public</p>}
      <Link
        href={id ? `/studio/edit/?id=${id}` : "/studio/"}
        className="fixed bottom-4 left-4 z-40 inline-flex min-h-11 items-center gap-1 rounded-full border border-white/20 bg-black/60 px-4 text-small font-semibold text-white backdrop-blur"
        data-testid="view-back"
      >
        ← {id ? "Edit" : "Studio"}
      </Link>
    </>
  );
}

export default function ViewPage() {
  return <QueryParam name="id" render={(id) => <QueryParam name="template" render={(t) => <View id={id} template={t} />} />} />;
}
