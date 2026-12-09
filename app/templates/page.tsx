"use client";

import { useEffect } from "react";

// The one-page Static cards were dropped (founder, 9 Dec 2026, decision T15). Old links go to the invitations page.
export default function TemplatesMoved() {
  useEffect(() => { window.location.replace("/invitations/"); }, []);
  return (
    <main className="grid min-h-[calc(100dvh-2rem)] place-items-center bg-navy px-4 text-center text-white">
      <a href="/invitations/" className="inline-flex min-h-12 items-center rounded-full bg-orange px-6 font-bold text-navy">Open invitations</a>
    </main>
  );
}
