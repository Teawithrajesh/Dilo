"use client";

import Link from "next/link";
import { useState } from "react";
import { Glows } from "@/components/landing/Glows";
import { PageHelp } from "@/components/app/PageHelp";

// Open to everyone, no login needed (founder, 13 Dec 2026: linked from the front page).
// Gift finder, version 1 (founder, 13 Dec 2026, decision T19): type a product name, model or barcode number, then
// compare it on Indian shops in one tap. Electronics first. No AI, no scraping, no affiliate links yet: plain search
// links, so it is free and within the shops' terms. Upgrade path: affiliate links, then real prices (needs approval).
const SHOPS = [
  { name: "Amazon.in", url: (q: string) => `https://www.amazon.in/s?k=${q}` },
  { name: "Flipkart", url: (q: string) => `https://www.flipkart.com/search?q=${q}` },
  { name: "Croma", url: (q: string) => `https://www.croma.com/searchB?q=${q}` },
  { name: "Reliance Digital", url: (q: string) => `https://www.reliancedigital.in/search?q=${q}` },
];
const IDEAS = ["Earphones", "Smartwatch", "Bluetooth speaker", "Power bank", "Mobile phone", "Trimmer", "Tablet", "Laptop"];

export default function Gifts() {
  const [q, setQ] = useState("");
  const query = q.trim().slice(0, 120);
  return (
    <main className="relative min-h-[calc(100dvh-2rem)] overflow-hidden bg-navy px-4 py-8 text-white">
      <Glows variant="soft" />
      <div className="relative mx-auto max-w-md">
        <Link href="/welcome/" className="inline-flex min-h-11 items-center text-small font-semibold text-white/70">← DILO</Link>
        <PageHelp className="mt-2" />
        <h1 className="mt-2 font-display text-[1.75rem] font-extrabold">🎁 Gift finder · गिफ़्ट खोजें</h1>
        <p className="mt-1 text-white/70">Type the product, model or barcode number. Then compare it on every shop in one tap. Electronics first.</p>

        <label className="mt-6 block text-small font-semibold">
          Product, model or barcode
          <input value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} placeholder="e.g. boAt Airdopes 141" data-testid="gift-query"
            className="mt-1.5 w-full min-h-14 rounded-2xl border border-white/12 bg-white/[0.06] px-4 text-white placeholder:text-white/40 focus:border-[#ff8a5c] focus:outline-none" />
        </label>
        <div className="mt-3 flex flex-wrap gap-2" aria-label="Ideas">
          {IDEAS.map((i) => (
            <button key={i} type="button" onClick={() => setQ(i)} className="min-h-11 rounded-full border border-white/15 px-4 text-small text-white/85">{i}</button>
          ))}
        </div>

        {query && (
          <ul className="mt-6 space-y-2" data-testid="gift-shops">
            {SHOPS.map((s) => (
              <li key={s.name}>
                <a href={s.url(encodeURIComponent(query))} target="_blank" rel="noopener noreferrer"
                  className="flex min-h-14 items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] px-4 font-semibold">
                  <span>{s.name}</span><span className="text-small text-[#ffd27a]">See price ↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-6 text-tiny text-white/60">
          Prices are on each shop&apos;s own site; check offers and delivery there. These are plain links: DILO does not sell anything and earns nothing from them.
          Found the gift? Paste its link into a wish on your celebration.
        </p>
      </div>
    </main>
  );
}
