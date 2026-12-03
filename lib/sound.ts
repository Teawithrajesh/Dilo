// DILO's sounds, made in the browser (Web Audio). No sound files needed.
let ctx: AudioContext | null = null;

function audio() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** One soft bell note: a sine with two quiet overtones, gentle attack, long fade. */
function bell(c: BaseAudioContext, out: AudioNode, f: number, t: number, peak: number, len: number) {
  [
    { m: 1, p: 1 },
    { m: 2, p: 0.28 },
    { m: 3.01, p: 0.1 },
  ].forEach(({ m, p }) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak * p, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len / m);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  });
}

/**
 * "DILO ON": DILO's sound signature, about 2.2 s. It plays while the splash switches on.
 * A warm swell (power coming up) → four rising bell notes, "Di-lo, Di-LO" (C5 E5 G5 → C6) →
 * a soft golden sparkle as the screen glows. Original melody, written for DILO.
 * Built on any audio context, so the same tune can also be rendered offline.
 */
export function scheduleDiloTune(c: BaseAudioContext, dest: AudioNode, t0: number) {
  const out = c.createGain();
  out.gain.value = 1.6; // loud enough on phone speakers, peaks stay below -6 dB
  const tone = c.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 5200;
  tone.connect(out).connect(dest);

  // 1. Power coming up: a soft C-major pad that swells while its filter opens.
  const padF = c.createBiquadFilter();
  padF.type = "lowpass";
  padF.frequency.setValueAtTime(300, t0);
  padF.frequency.exponentialRampToValueAtTime(2400, t0 + 0.9);
  padF.connect(tone);
  [130.81, 196.0, 261.63, 329.63].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "triangle";
    o.frequency.value = f;
    o.detune.value = i % 2 ? 4 : -4;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 0.45);
    g.gain.setValueAtTime(0.05, t0 + 1.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.3);
    o.connect(g).connect(padF);
    o.start(t0);
    o.stop(t0 + 2.4);
  });

  // 2. The motif: "Di-lo, Di-LO", rising bells that land on a bright, held C6.
  bell(c, tone, 523.25, t0 + 0.3, 0.13, 0.9); // C5
  bell(c, tone, 659.25, t0 + 0.5, 0.13, 0.9); // E5
  bell(c, tone, 783.99, t0 + 0.7, 0.14, 1.0); // G5
  bell(c, tone, 1046.5, t0 + 1.0, 0.16, 1.4); // C6 (the "ON")
  bell(c, tone, 1318.51, t0 + 1.02, 0.06, 1.3); // E6, a quiet harmony

  // 3. Golden sparkle while the screen glows.
  [2093.0, 3135.96, 2637.02, 4186.01].forEach((f, i) => bell(c, tone, f, t0 + 1.15 + i * 0.09, 0.025, 0.5));
}

/** Plays "DILO ON" (on a tap, so the browser allows sound). */
export function playDiloTune() {
  try {
    const c = audio();
    if (c) scheduleDiloTune(c, c.destination, c.currentTime + 0.02);
  } catch {
    /* sound is a nice-to-have */
  }
}

/** A short two-note chime (used when motion is reduced: no long effects). */
export function playChime() {
  try {
    const c = audio();
    if (!c) return;
    const now = c.currentTime;
    bell(c, c.destination, 659.25, now, 0.14, 0.55);
    bell(c, c.destination, 987.77, now + 0.07, 0.1, 0.55);
  } catch {
    /* sound is a nice-to-have */
  }
}
