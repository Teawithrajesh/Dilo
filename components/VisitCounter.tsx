"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { countVisit } from "@/lib/visits";

// Counts each page opened on the live site (lib/visits.ts: counts only, nothing about who). Renders nothing.
export function VisitCounter() {
  const path = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === path) return; // the same page again (a re-render), not a new page
    last.current = path;
    void countVisit();
  }, [path]);
  return null;
}
