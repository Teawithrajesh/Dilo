import type { DemoEvent } from "./data";

// Progress of a celebration = wishes that came true. DILO records who gave, never how much (decision of 5 Dec 2026).
export function wishProgress(e: DemoEvent) {
  const total = e.wishesTotal ?? 0;
  const done = e.wishesDone ?? 0;
  const givers = e.givers ?? 0;
  return { total, done, givers, pct: total ? Math.round((done / total) * 100) : 0, allDone: total > 0 && done === total };
}

export const giversText = (n: number) => (n === 1 ? "1 person gave" : `${n} people gave`);
