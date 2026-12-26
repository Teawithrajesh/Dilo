"use client";

import Link from "next/link";
import { useOwner } from "@/components/biz/hooks";
import { Diary } from "@/components/diary/Diary";

// My Diary · मेरी डायरी. On dilowish.com it needs sign-in (each account has its own diary on the phone);
// the phone copy uses a demo diary. Not for search engines: the root layout keeps "noindex" and /diary/ is not in PUBLIC_PAGES.
export default function DiaryPage() {
  const who = useOwner();
  if (who.state === "signin") {
    return (
      <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white">
        <div className="max-w-sm" data-testid="diary-signin">
          <p className="font-display text-title font-extrabold">Please sign in · अंदर आएँ</p>
          <p className="mt-2 text-white/75">आपकी डायरी आपके अपने account में खुलती है। · Your diary opens in your own account.</p>
          <Link href={`/login/?next=${encodeURIComponent("/diary/")}`} className="mt-5 inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-display font-extrabold text-navy">Sign in with email</Link>
        </div>
      </main>
    );
  }
  if (who.state === "loading") return <main className="min-h-[calc(100dvh-2rem)] bg-navy" aria-busy="true" />;
  return <Diary owner={who.owner} />;
}
