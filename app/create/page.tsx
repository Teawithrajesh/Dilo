"use client";

import Link from "next/link";
import { AppShell } from "@/components/app/AppShell";
import { CREATE_LINKS, HOME_TILES } from "@/lib/features";

const tileOf = (id: string) => HOME_TILES.find((t) => t.id === id)!;

/** The "बनाएँ" tab: everything you can start, as big cards. Every card opens a page that really exists. */
export default function Create() {
  const diary = tileOf("diary");
  return (
    <AppShell title="बनाएँ">
      <h2 className="font-serif text-title font-bold text-[#f3d892]">क्या बनाना है?</h2>
      <p className="mt-1 text-small text-white/70">एक चुनिए, बाकी DILO बताता जाएगा।</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2" data-testid="create-list">
        {CREATE_LINKS.map((c) => {
          const t = tileOf(c.tile);
          return (
            <li key={c.id}>
              <Link href={c.href} data-testid={`create-${c.id}`}
                className={`relative flex min-h-28 flex-col justify-center overflow-hidden rounded-3xl border border-[#e8c473]/30 p-5 transition hover:border-[#e8c473]/70 ${t.bg}`}>
                <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="#e8c473" strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute -right-2 top-2 h-20 w-20 opacity-25">
                  <path d={t.icon} />
                </svg>
                <span className="font-display text-heading font-bold">{c.hi} <span aria-hidden className="text-[#e8c473]">→</span></span>
                <span className="text-small font-semibold text-white/75">{c.en}</span>
                <span className="mt-1.5 max-w-[17rem] text-small text-white/90">{c.one}</span>
              </Link>
            </li>
          );
        })}
        <li className={`relative overflow-hidden rounded-3xl border border-dashed border-[#e8c473]/30 p-5 ${diary.bg}`} data-testid="create-diary">
          <p className="font-display text-heading font-bold">
            {diary.hi} <span className="ml-1 rounded-full bg-[#e8c473] px-2 align-middle text-tiny font-bold text-navy">जल्द · Soon</span>
          </p>
          <p className="text-small font-semibold text-white/75">{diary.en}</p>
          <p className="mt-1.5 text-small text-white/90">अभी बन रही है। तैयार होते ही यहीं से शुरू होगी।</p>
        </li>
      </ul>
    </AppShell>
  );
}
