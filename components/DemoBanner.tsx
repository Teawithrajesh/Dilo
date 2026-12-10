"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { demoAllowed, hasSession } from "@/lib/auth";

// Shown on every screen of the Phase 1 prototype (acceptance check: "Honesty"). Kept quiet so it doesn't fight the design.
// With a real account on the live site the data is real, so it says so instead of "demo".
export function DemoBanner() {
  const path = usePathname();
  const [real, setReal] = useState(false);
  useEffect(() => {
    const check = () => setReal(hasSession());
    check();
    window.addEventListener("dilo-auth", check);
    window.addEventListener("storage", check);
    return () => {
      window.removeEventListener("dilo-auth", check);
      window.removeEventListener("storage", check);
    };
  }, []);
  // The survey collects real answers from real people, so it is not labelled as demo (founder's decision).
  if (path?.startsWith("/survey")) return null;
  return (
    <div
      role="status"
      data-testid={real ? "real-banner" : demoAllowed() ? "demo-banner" : "live-banner"}
      className="sticky top-0 z-50 flex h-8 items-center justify-center bg-navy text-tiny font-semibold tracking-wide text-white/80"
    >
      {real ? "EARLY VERSION · Your real account" : demoAllowed() ? "DEMO DATA · Prototype only, nothing is saved" : "EARLY VERSION · Sign in to use your real account"}
    </div>
  );
}
