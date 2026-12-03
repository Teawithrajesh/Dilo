"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { playChime, playDiloTune } from "@/lib/sound";

/**
 * The "O" of DILO as a round power-ON button, like on a gadget (founder's request).
 * Press: it sinks, a soft chime plays, the phone gives a tiny buzz, and DILO "switches on"
 * (ring lights up, a light sweeps slowly through the logo, a soft glow) with DILO's own tune, then the app opens.
 */
/** How long the power-on moment lasts before the app opens (matches the tune and the CSS). */
export const POWER_ON_MS = 2100;

export function OButton({ href, style }: { href: string; style: React.CSSProperties }) {
  const router = useRouter();
  const [pressed, setPressed] = useState(false);
  const leaving = useRef(false);
  // The splash's power-on effect listens to <html data-power="on">; clear it when we leave.
  useEffect(() => () => { delete document.documentElement.dataset.power; }, []);

  function go(e: React.MouseEvent) {
    e.preventDefault();
    if (leaving.current) return;
    leaving.current = true;
    setPressed(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // DILO's own tune plays with the slow power-on effect; a short chime when motion is reduced.
    if (still) playChime(); else playDiloTune();
    try { navigator.vibrate?.(still ? 12 : [12, 260, 18]); } catch { /* not supported */ }
    if (!still) document.documentElement.dataset.power = "on";
    window.setTimeout(() => router.push(href), still ? 260 : POWER_ON_MS);
  }

  return (
    <Link
      href={href}
      onClick={go}
      onPointerDown={() => setPressed(true)}
      onPointerLeave={() => !leaving.current && setPressed(false)}
      onPointerCancel={() => !leaving.current && setPressed(false)}
      aria-label="Enter DILO"
      data-pressed={pressed || undefined}
      className="o-key absolute block rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      style={style}
    >
      {/* Two soft rings that breathe around the button */}
      <span aria-hidden className="o-halo" data-testid="o-halo" />
      <span aria-hidden className="o-halo o-halo--outer" />
      {/* A round "power ON" button, like on a phone or TV (founder's choice, design B). */}
      <svg viewBox="0 0 100 100" aria-hidden className="o-key__face logo-pop block h-full w-full overflow-visible" data-testid="power-button">
        <defs>
          <linearGradient id="oPowerRing" gradientUnits="userSpaceOnUse" x1="5" y1="5" x2="95" y2="95">
            <stop offset="0" stopColor="#ff4f8f" />
            <stop offset="1" stopColor="#fe8f02" />
          </linearGradient>
          <radialGradient id="oPowerDisc" cx=".4" cy=".3" r=".8">
            <stop offset="0" stopColor="#2a3480" />
            <stop offset=".7" stopColor="#121a4a" />
            <stop offset="1" stopColor="#070b2a" />
          </radialGradient>
          <filter id="oPowerGlow"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <circle cx="50" cy="50" r="47" fill="none" stroke="url(#oPowerRing)" strokeWidth="6" filter="url(#oPowerGlow)" opacity=".9" />
        <circle cx="50" cy="50" r="46" fill="url(#oPowerDisc)" stroke="url(#oPowerRing)" strokeWidth="5" />
        <ellipse cx="50" cy="28" rx="30" ry="13" fill="#fff" opacity=".12" />
        <g className="o-key__icon">
          <path d="M36 33 A22 22 0 1 0 64 33" fill="none" stroke="url(#oPowerRing)" strokeWidth="8" strokeLinecap="round" filter="url(#oPowerGlow)" opacity=".7" />
          <path d="M36 33 A22 22 0 1 0 64 33" fill="none" stroke="url(#oPowerRing)" strokeWidth="8" strokeLinecap="round" />
          <line x1="50" y1="22" x2="50" y2="48" stroke="url(#oPowerRing)" strokeWidth="8" strokeLinecap="round" />
        </g>
      </svg>
    </Link>
  );
}
