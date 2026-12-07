"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Glows } from "@/components/landing/Glows";
import { db, getSession, signOut } from "@/lib/auth";

// Step 2a: the first real screen after login. Communities, celebrations and photos come in the next steps.
export default function Account() {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; email?: string } | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      if (!s) return router.replace("/login/");
      const p = await db<{ display_name: string }[]>(`profiles?id=eq.${s.user.id}&select=display_name`);
      setMe({ name: p.ok && p.value[0] ? p.value[0].display_name : "", email: s.user.email });
    })();
  }, [router]);

  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 py-10 text-white">
      <Glows variant="soft" />
      <div className="relative mx-auto max-w-md text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/dilo-logo.png" alt="DILO" width={666} height={705} className="mx-auto h-auto w-20" />
        {me && (
          <section className="mt-8" data-testid="account">
            <h1 className="text-title font-extrabold">Namaste, {me.name} 🙏</h1>
            <p className="mt-2 text-white/70">You&apos;re signed in{me.email ? <> as <b className="text-white">{me.email}</b></> : null}. Only you can see your email.</p>
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.05] p-5 text-left">
              <p className="font-display font-bold">Your own DILO is being set up</p>
              <p className="mt-1 text-small text-white/70">Next: create your own family community and invite people. Until then, you can explore the demo.</p>
              <Link href="/signin/" className="mt-4 inline-flex min-h-11 items-center underline">Explore the demo</Link>
            </div>
            <button type="button" className="mt-6 min-h-12 rounded-full border border-white/25 px-6 font-semibold" onClick={async () => { await signOut(); router.replace("/login/"); }}>
              Sign out
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
