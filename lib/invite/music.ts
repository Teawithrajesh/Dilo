// Background music for invitations: recorded tracks from Pixabay (free licence, see public/music/CREDITS.md),
// chosen by the founder, looped with a gentle fade-in. Music starts only after the guest taps
// (browsers block sound before a tap) and pauses when the tab is hidden.

export type MusicId = "wedding" | "birthday";

export const MUSIC: Record<MusicId, { en: string; hi: string; src: string }> = {
  wedding: { en: "Wedding Ceremony", hi: "शादी की धुन", src: "/music/wedding-ceremony.mp3" },
  birthday: { en: "Birthday", hi: "जन्मदिन की धुन", src: "/music/birthday.mp3" },
};

export type Player = { stop: () => void; setMuted: (m: boolean) => void };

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
    let steps = 0;
    fade = window.setInterval(() => {
      const d = target - a.volume;
      a.volume = Math.abs(d) <= 0.05 ? target : a.volume + Math.sign(d) * 0.05;
      // iPhones ignore volume changes, so stop after ~2 s whatever happens.
      if (a.volume === target || ++steps > 20) window.clearInterval(fade);
    }, 100);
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
  return playFile(MUSIC[id].src);
}
