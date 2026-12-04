// Background music for invitations. Music starts only after the guest taps (browsers block sound before a tap).
// - "wedding": a recorded track from Pixabay (free licence, see public/music/CREDITS.md), looped.
// - "musicbox": an original tune synthesised live with Web Audio (no file, no copyright).

export type MusicId = "wedding" | "musicbox";

export const MUSIC: Record<MusicId, { en: string; hi: string; src?: string }> = {
  wedding: { en: "Wedding Ceremony", hi: "शादी की धुन", src: "/music/wedding-ceremony.mp3" },
  musicbox: { en: "Music box", hi: "म्यूज़िक बॉक्स" },
};

export type Player = { stop: () => void; setMuted: (m: boolean) => void };

type Note = [number | null, number]; // [ratio to Sa (null = rest), beats]

// Music box: an original cheerful tune (C major).
const C = 1, Dm = 9 / 8, E = 5 / 4, F = 4 / 3, Gm = 3 / 2, A = 5 / 3, B = 15 / 8, C2 = 2, D2 = 9 / 4, E2 = 5 / 2;
const MUSICBOX: Note[] = [
  [E, 1], [Gm, 1], [C2, 1], [Gm, 1], [A, 1], [Gm, 1], [E, 2],
  [F, 1], [A, 1], [C2, 1], [A, 1], [Gm, 2], [null, 2],
  [E2, 1], [D2, 1], [C2, 1], [A, 1], [Gm, 1], [E, 1], [F, 1], [Dm, 1],
  [E, 1], [Gm, 1], [B, 1], [Dm * 2, 1], [C2, 3], [null, 1],
];

function pluck(ctx: AudioContext, out: AudioNode, f: number, t: number, decay: number, vol: number, type: OscillatorType = "triangle") {
  const o = ctx.createOscillator(), h = ctx.createOscillator(), g = ctx.createGain(), hg = ctx.createGain();
  o.type = type; o.frequency.value = f; h.type = "sine"; h.frequency.value = f * 2; hg.gain.value = 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g); h.connect(hg); hg.connect(g); g.connect(out);
  o.start(t); h.start(t); o.stop(t + decay + 0.05); h.stop(t + decay + 0.05);
}

/** A recorded track, looped, faded in. Pauses when the tab is hidden. */
function playFile(src: string): Player | null {
  if (typeof Audio === "undefined") return null;
  const a = new Audio(src);
  a.loop = true;
  a.preload = "auto";
  a.volume = 0;
  let muted = false, fade = 0;
  const fadeTo = (target: number) => {
    window.clearInterval(fade);
    fade = window.setInterval(() => {
      const d = target - a.volume;
      a.volume = Math.abs(d) <= 0.05 ? target : a.volume + Math.sign(d) * 0.05;
      if (a.volume === target) window.clearInterval(fade);
    }, 100); // about 1.6 s to full
  };
  const play = () => { void a.play().then(() => fadeTo(0.8)).catch(() => {}); };
  play();
  const onHide = () => { if (document.hidden) a.pause(); else if (!muted) play(); };
  document.addEventListener("visibilitychange", onHide);
  return {
    setMuted(m) { muted = m; if (m) { window.clearInterval(fade); a.pause(); } else play(); },
    stop() { window.clearInterval(fade); document.removeEventListener("visibilitychange", onHide); a.pause(); a.removeAttribute("src"); a.load(); },
  };
}

/** Starts looping music. Returns null where audio isn't available. */
export function startMusic(id: MusicId): Player | null {
  const src = MUSIC[id].src;
  if (src) return playFile(src);
  const AC = typeof window !== "undefined" ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext : undefined;
  if (!AC) return null;
  let ctx: AudioContext;
  try { ctx = new AC(); } catch { return null; }
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 2.5);
  master.connect(ctx.destination);
  void ctx.resume().catch(() => {});

  const tune = MUSICBOX;
  const sa = 523.25; // C5
  const beat = 0.3;
  let i = 0, next = ctx.currentTime + 0.4;

  const tick = () => {
    const ahead = ctx.currentTime + 0.6;
    while (next < ahead) {
      const [r, b] = tune[i % tune.length];
      if (r !== null) {
        pluck(ctx, master, sa * r, next, 1.1, 0.25, "sine");
        if (i % 4 === 0) pluck(ctx, master, sa / 2, next, 1.4, 0.12, "sine");
      }
      next += b * beat; i++;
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
