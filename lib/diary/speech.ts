"use client";

// Speaking → words (Step 1: the phone's own browser speech, free). One small interface, so the Premium AI engine
// (Step 6, after T7) can plug in without touching the screens. DILO never records or keeps audio itself.
// Support differs by browser, so it is detected at run time, never guessed from the browser name.

export type SpeechError = "unsupported" | "denied" | "no-mic" | "network" | "failed";
export type SpeechHandlers = {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;   // each phrase exactly once
  onError: (kind: SpeechError) => void;
  onStop: (heardSomething: boolean) => void;
};

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void; stop: () => void;
};
type RecCtor = new () => Rec;

const ctor = (): RecCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};
export const speechSupported = () => !!ctor();

const MAX_RESTARTS = 400, MAX_MS = 15 * 60 * 1000;

/** Starts listening; the returned function stops. One phrase per round (continuous = false): Android repeats words
 *  in continuous mode, so DILO restarts after each phrase while the mic button is on (at most 15 minutes). */
export function listen(bcp: string, h: SpeechHandlers): () => void {
  const C = ctor();
  if (!C) { h.onError("unsupported"); h.onStop(false); return () => {}; }
  let want = true, restarts = 0, heard = false, final = "";
  const since = Date.now();
  let rec: Rec;
  const round = () => {
    rec = new C();
    rec.lang = bcp;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let fin = "", mid = "";
      for (let i = 0; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript; else mid += r[0].transcript; }
      final = fin;
      h.onInterim(mid);
    };
    rec.onerror = (e) => {
      const k: SpeechError | null = e.error === "not-allowed" || e.error === "service-not-allowed" ? "denied"
        : e.error === "audio-capture" ? "no-mic" : e.error === "network" ? "network" : null;
      if (k) { want = false; h.onError(k); }
    };
    rec.onend = () => {
      if (final.trim()) { heard = true; h.onFinal(final.trim()); }
      final = "";
      h.onInterim("");
      if (want && restarts < MAX_RESTARTS && Date.now() - since < MAX_MS) {
        restarts++;
        try { round(); return; } catch { /* fall through */ }
      }
      want = false;
      h.onStop(heard);
    };
    rec.start();
  };
  try { round(); } catch { want = false; h.onError("failed"); h.onStop(false); }
  return () => { want = false; try { rec.stop(); } catch { /* already stopped */ } };
}
