"use client";

import { useEffect } from "react";
import { startInstallCapture } from "@/lib/install";

// Catch the install offer as early as possible (it can fire before any page mounts).
if (typeof window !== "undefined") startInstallCapture();

// Registers the service worker so Android Chrome can install DILO and show an offline notice.
export function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* not critical for the prototype */
      });
    }
  }, []);
  return null;
}
