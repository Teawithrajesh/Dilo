"use client";

import Link from "next/link";
import { useState } from "react";
import { CommunityPhoto } from "@/components/app/CommunityArt";
import { Icon } from "@/components/Icon";
import { useDemo } from "@/lib/demo/store";
import { CIRCLES, type Circle } from "@/lib/demo/data";
import { roleLabel } from "@/lib/permissions";

/**
 * Home: my groups sorted into mother's side, father's side and friends — one clean tab at a time.
 * The sorting is only mine. The groups never see each other; only I see all of them.
 */
export function CircleColumns() {
  const d = useDemo();
  const by = (c: Circle) => d.myCommunities.filter((x) => d.circleOf(x.id) === c);
  const tabs = CIRCLES.filter((c) => c.id !== "other" || by("other").length > 0);
  const firstFull = tabs.find((t) => by(t.id).length > 0)?.id ?? "maternal";
  const [active, setActive] = useState<Circle | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const cur = active && tabs.some((t) => t.id === active) ? active : firstFull;
  const curInfo = CIRCLES.find((c) => c.id === cur)!;
  const list = by(cur);

  return (
    <section aria-labelledby="circles-title" data-tour="communities" className="mt-8">
      <h2 id="circles-title" className="font-display text-heading font-bold">मेरे अपने <span className="text-small font-medium text-white/55">· My people</span></h2>
      <p className="mt-1 flex items-center gap-1.5 text-tiny text-white/60" data-testid="circles-privacy">
        <Icon name="lock" className="h-3.5 w-3.5 shrink-0" /> तीनों group एक-दूसरे को नहीं दिखते · Private from each other
      </p>

      <div role="tablist" aria-label="My groups" className={`mt-3 grid gap-1 rounded-[1.75rem] border border-white/10 bg-white/[0.04] p-1 ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
        {tabs.map((t) => {
          const on = t.id === cur;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="circle-panel"
              data-testid={`tab-${t.id}`}
              onClick={() => { setActive(t.id); setMoving(null); }}
              className={`flex min-h-12 items-center justify-center rounded-full px-1 text-small font-semibold transition ${on ? `bg-gradient-to-r ${t.tint} text-navy shadow-[0_6px_20px_-6px_rgba(253,33,110,0.5)]` : "text-white/75 hover:text-white"}`}
            >
              <span className="flex flex-col items-center leading-tight">
                <span>{t.short} <span className={`text-tiny ${on ? "text-navy/70" : "text-white/50"}`}>{by(t.id).length}</span></span>
                <span className={`text-[0.68rem] font-medium ${on ? "text-navy/75" : "text-white/55"}`}>{t.en}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div id="circle-panel" role="tabpanel" aria-label={curInfo.hi} className="mt-3" data-testid={`circle-${cur}`}>
        {list.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-6 text-center">
            <span className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${curInfo.tint} text-[1.6rem]`} aria-hidden>{curInfo.emoji}</span>
            <p className="mt-3 font-display font-bold">{curInfo.hi} का अभी कोई group नहीं</p>
            <p className="text-small text-white/70">No {curInfo.en.toLowerCase()} group yet</p>
            <p className="mt-1 text-small text-white/65">एक private group बनाओ और सिर्फ़ उन्हीं अपनों को बुलाओ। · Create a private group and invite only them.</p>
            {cur !== "other" && (
              <Link href={`/communities/new/?circle=${cur}`} data-testid={`circle-new-${cur}`} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-small font-bold text-navy">
                + {curInfo.short} का group बनाओ · Create
              </Link>
            )}
          </div>
        ) : (
          <ul className="space-y-2">
            {list.map((c) => (
              <li key={c.id} className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
                <div className="flex items-center">
                  <Link href={`/community/?id=${c.id}`} data-testid="community-link" className="flex min-w-0 flex-1 items-center gap-3 p-4 transition hover:bg-white/[0.04]">
                    <CommunityPhoto c={c} />
                    <span className="min-w-0">
                      <span className="block truncate font-display font-bold">{c.name}</span>
                      <span className="text-small text-white/60">{d.memberCount(c.id)} members · {roleLabel[d.roleIn(c.id)!]}</span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setMoving((m) => (m === c.id ? null : c.id))}
                    aria-expanded={moving === c.id}
                    aria-label={`Move ${c.name} to another column`}
                    className="mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-[1.3rem] text-white/60 hover:bg-white/10 hover:text-white"
                  >
                    ⋯
                  </button>
                </div>
                {moving === c.id && (
                  <div className="border-t border-white/10 px-4 py-3" data-testid="move-panel">
                    <p className="text-tiny text-white/65">ये group किस column में दिखे? (सिर्फ़ आपके लिए) · Move to (only for you)</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {CIRCLES.filter((x) => x.id !== cur).map((x) => (
                        <button key={x.id} type="button" onClick={() => { d.setCircle(c.id, x.id); setMoving(null); setActive(x.id); }} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-white/20 px-3 text-small">
                          {x.emoji} {x.short} · {x.en}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </li>
            ))}
            {cur !== "other" && (
              <li>
                <Link href={`/communities/new/?circle=${cur}`} data-testid={`circle-new-${cur}`} className="flex min-h-11 items-center justify-center rounded-3xl border border-dashed border-white/15 p-3 text-small font-semibold text-white/75 hover:border-white/30">
                  + {curInfo.short} का नया group · New group
                </Link>
              </li>
            )}
          </ul>
        )}
      </div>
    </section>
  );
}
