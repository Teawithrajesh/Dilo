// Background music for invitations: recorded tracks from Pixabay (free licence, see public/music/CREDITS.md),
// chosen by the founder, looped with a gentle fade-in. Music starts only after the guest taps
// (browsers block sound before a tap) and pauses when the tab is hidden.

export type MusicId =
  | "wedding" | "birthday" | "shehnai" | "royal-ceremony" | "wedding-invite" | "romantic-piano"
  | "ceremony-strings" | "kids-birthday" | "party-birthday" | "lullaby-birthday";

/** Approved tracks (all Pixabay Content License, see public/music/CREDITS.md). `for` = occasions it suits best. */
export const MUSIC: Record<MusicId, { en: string; hi: string; src: string; for: string[] }> = {
  wedding: { en: "Wedding Ceremony", hi: "शादी की धुन", src: "/music/wedding-ceremony.mp3", for: ["wedding"] },
  shehnai: { en: "Traditional Shehnai", hi: "शहनाई", src: "/music/shehnai.mp3", for: ["wedding", "griha"] },
  "royal-ceremony": { en: "Royal Ceremony", hi: "शाही समारोह", src: "/music/royal-ceremony.mp3", for: ["wedding", "engagement"] },
  "wedding-invite": { en: "Wedding Invitation", hi: "निमंत्रण की धुन", src: "/music/wedding-invite.mp3", for: ["wedding", "engagement"] },
  "romantic-piano": { en: "Romantic Piano", hi: "प्यार भरी धुन", src: "/music/romantic-piano.mp3", for: ["engagement", "wedding", "anniversary"] },
  "ceremony-strings": { en: "Ceremony Strings", hi: "शुभ अवसर", src: "/music/ceremony-strings.mp3", for: ["griha", "wedding", "anniversary"] },
  birthday: { en: "Birthday", hi: "जन्मदिन की धुन", src: "/music/birthday.mp3", for: ["birthday"] },
  "kids-birthday": { en: "Happy Birthday (kids)", hi: "बच्चों का जन्मदिन", src: "/music/kids-birthday.mp3", for: ["birthday", "baby"] },
  "party-birthday": { en: "Birthday Party", hi: "पार्टी की धुन", src: "/music/party-birthday.mp3", for: ["birthday"] },
  "lullaby-birthday": { en: "Sweet Lullaby", hi: "प्यारी लोरी", src: "/music/lullaby-birthday.mp3", for: ["baby", "birthday"] },
};

export const isMusicId = (id: unknown): id is MusicId => typeof id === "string" && id in MUSIC;
/** The track to use: the chosen one if it still exists, else the design's own. */
export const tuneOf = (chosen: unknown, fallback: MusicId): MusicId => (isMusicId(chosen) ? chosen : fallback);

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
  return playFile(MUSIC[tuneOf(id, "wedding")].src);
}

/** The organiser listens to a track before choosing it: plays the first 15 s once. Returns a stop function. */
export function previewTune(id: MusicId, onEnd: () => void): () => void {
  if (typeof Audio === "undefined") { onEnd(); return () => {}; }
  const a = new Audio(MUSIC[tuneOf(id, "wedding")].src);
  a.volume = 0.8;
  let done = false;
  const stop = () => { if (done) return; done = true; window.clearTimeout(timer); a.pause(); a.removeAttribute("src"); a.load(); onEnd(); };
  const timer = window.setTimeout(stop, 15_000);
  a.addEventListener("ended", stop);
  void a.play().catch(stop);
  return stop;
}
