// Background music for invitations, made live in the browser with Web Audio.
// No audio files, no downloads, no copyright: every tune here is original and synthesised.
// Music starts only after the guest taps (browsers block sound before a tap).

export type MusicId = "shehnai" | "musicbox";

export const MUSIC: Record<MusicId, { en: string; hi: string }> = {
  shehnai: { en: "Shehnai & tanpura", hi: "शहनाई और तानपुरा" },
  musicbox: { en: "Music box", hi: "म्यूज़िक बॉक्स" },
};

export type Player = { stop: () => void; setMuted: (m: boolean) => void };

type Note = [number | null, number]; // [ratio to Sa (null = rest), beats]

// Shehnai: an original slow phrase in a Yaman-like scale (Sa Re Ga Ma♯ Pa Dha Ni).
const S = 1, R = 9 / 8, G = 5 / 4, M = 45 / 32, P = 3 / 2, D = 5 / 3, N = 15 / 8, S2 = 2, n = 15 / 16;
const SHEHNAI: Note[] = [
  [n, 1], [R, 1], [G, 3], [null, 0.5],
  [R, 0.5], [G, 0.5], [M, 0.5], [P, 3], [null, 0.5],
  [M, 0.5], [D, 1], [P, 1], [M, 0.5], [G, 0.5], [R, 2.5], [null, 0.5],
  [G, 0.5], [M, 0.5], [P, 1], [D, 1], [N, 1], [S2, 3], [null, 0.5],
  [N, 0.5], [D, 0.5], [P, 1], [M, 0.5], [G, 1], [R, 0.5], [S, 4], [null, 2],
];

// Music box: an original cheerful tune (C major).
const C = 1, Dm = 9 / 8, E = 5 / 4, F = 4 / 3, Gm = 3 / 2, A = 5 / 3, B = 15 / 8, C2 = 2, D2 = 9 / 4, E2 = 5 / 2;
const MUSICBOX: Note[] = [
  [E, 1], [Gm, 1], [C2, 1], [Gm, 1], [A, 1], [Gm, 1], [E, 2],
  [F, 1], [A, 1], [C2, 1], [A, 1], [Gm, 2], [null, 2],
  [E2, 1], [D2, 1], [C2, 1], [A, 1], [Gm, 1], [E, 1], [F, 1], [Dm, 1],
  [E, 1], [Gm, 1], [B, 1], [Dm * 2, 1], [C2, 3], [null, 1],
];

function voiceShehnai(ctx: AudioContext, out: AudioNode, f: number, t: number, len: number, prev: number | null) {
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
  o1.type = "sawtooth"; o2.type = "square";
  const vib = ctx.createOscillator(), vibAmt = ctx.createGain();
  vib.frequency.value = 5.2; vibAmt.gain.setValueAtTime(0, t); vibAmt.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(len, 1.2));
  vib.connect(vibAmt); vibAmt.connect(o1.frequency); vibAmt.connect(o2.frequency);
  // meend: glide in from the previous note
  const start = prev ?? f;
  for (const o of [o1, o2]) { o.frequency.setValueAtTime(start, t); o.frequency.setTargetAtTime(f, t, 0.06); }
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1400; bp.Q.value = 0.9;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
  const g = ctx.createGain(), mix2 = ctx.createGain(); mix2.gain.value = 0.35;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.07); g.gain.setValueAtTime(0.22, t + len - 0.08); g.gain.linearRampToValueAtTime(0, t + len + 0.05);
  o1.connect(bp); o2.connect(mix2); mix2.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out);
  for (const o of [o1, o2, vib]) { o.start(t); o.stop(t + len + 0.1); }
}

function pluck(ctx: AudioContext, out: AudioNode, f: number, t: number, decay: number, vol: number, type: OscillatorType = "triangle") {
  const o = ctx.createOscillator(), h = ctx.createOscillator(), g = ctx.createGain(), hg = ctx.createGain();
  o.type = type; o.frequency.value = f; h.type = "sine"; h.frequency.value = f * 2; hg.gain.value = 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g); h.connect(hg); hg.connect(g); g.connect(out);
  o.start(t); h.start(t); o.stop(t + decay + 0.05); h.stop(t + decay + 0.05);
}

/** Starts looping music. Returns null where Web Audio isn't available. */
export function startMusic(id: MusicId): Player | null {
  const AC = typeof window !== "undefined" ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext : undefined;
  if (!AC) return null;
  let ctx: AudioContext;
  try { ctx = new AC(); } catch { return null; }
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(id === "shehnai" ? 0.75 : 0.9, ctx.currentTime + 2.5);
  master.connect(ctx.destination);
  void ctx.resume().catch(() => {});

  const shehnai = id === "shehnai";
  const tune = shehnai ? SHEHNAI : MUSICBOX;
  const sa = shehnai ? 277.18 : 523.25; // C♯4 for shehnai, C5 for the music box
  const beat = shehnai ? 0.5 : 0.3;
  let i = 0, next = ctx.currentTime + 0.4, prev: number | null = null, drone = ctx.currentTime + 0.2, droneStep = 0;

  const tick = () => {
    const ahead = ctx.currentTime + 0.6;
    while (next < ahead) {
      const [r, b] = tune[i % tune.length];
      const len = b * beat;
      if (r !== null) {
        const f = sa * r;
        if (shehnai) { voiceShehnai(ctx, master, f, next, len, prev); prev = f; }
        else { pluck(ctx, master, f, next, 1.1, 0.25, "sine"); if (i % 4 === 0) pluck(ctx, master, sa / 2, next, 1.4, 0.12, "sine"); }
      } else prev = null;
      next += len; i++;
    }
    // Tanpura: Pa, Sa, Sa, low Sa — soft, endless.
    while (shehnai && drone < ahead) {
      const f = [sa * 3 / 4, sa, sa, sa / 2][droneStep % 4];
      pluck(ctx, master, f, drone, 2.8, 0.09);
      drone += 0.75; droneStep++;
    }
  };
  tick();
  let muted = false;
  const timer = window.setInterval(tick, 150);
  const onHide = () => { if (document.hidden) void ctx.suspend().catch(() => {}); else if (!muted) void ctx.resume().catch(() => {}); };
  document.addEventListener("visibilitychange", onHide);

  return {
    setMuted(m) {
      muted = m;
      if (m) void ctx.suspend().catch(() => {});
      else void ctx.resume().catch(() => {});
    },
    stop() {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      try { master.gain.setTargetAtTime(0, ctx.currentTime, 0.2); } catch { /* closed */ }
      window.setTimeout(() => void ctx.close().catch(() => {}), 600);
    },
  };
}
