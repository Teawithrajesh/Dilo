"use client";

import Link from "next/link";
import { usePhoto } from "@/lib/dreamlive/store";
import { categoryLabel, type Dream } from "@/lib/dreamlive/types";
import { PageHelp } from "@/components/app/PageHelp";

/** DreamLive frame: works without signing in (T23), so it doesn't use the signed-in AppShell. */
export function DreamShell({ children, back }: { children: React.ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="min-h-[calc(100dvh-2rem)] bg-navy pb-16 text-white">
      <header className="sticky top-8 z-40 border-b border-white/10 bg-navy/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
          <Link href="/dreamlive/" className="flex min-h-11 items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/dilo-logo.png" alt="" width={666} height={705} className="h-9 w-auto" />
            <span className="font-display text-heading font-bold">DreamLive</span>
            <span className="text-small text-white/70" lang="hi">सपनों की दीवार</span>
          </Link>
          <Link href={back?.href ?? "/"} className="inline-flex min-h-11 items-center text-small font-semibold text-white/80">{back?.label ?? "← DILO"}</Link>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pt-6">
        <PageHelp className="mb-6" />
        {children}
      </main>
    </div>
  );
}

/** The dream's own photo, or a calm brand gradient with the category sign while there is none. */
export function DreamPhoto({ dream, className = "" }: { dream: Pick<Dream, "photo" | "category" | "customCategory">; className?: string }) {
  const url = usePhoto(dream.photo);
  const c = categoryLabel(dream);
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt="" className={`object-cover ${className}`} data-testid="dl-photo" />
    : <div aria-hidden className={`grid place-items-center bg-gradient-to-br from-violet/60 via-navy to-pink/40 text-3xl ${className}`}>{c.icon}</div>;
}
