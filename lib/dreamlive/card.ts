// "Dream vs Real" share card (achievement gallery, plan step 4). Drawn on the phone with <canvas>, 1080 × 1350
// (4:5, fits WhatsApp status and Instagram). Shows the dream photo beside the real-life photo, the title and dates.
// Never drawn: the amount, the "why", the personal photo. The story only when the user switches it on.

import { categoryLabel, daysBetween, fmtDreamDate, type Dream } from "./types";

export const CARD = { w: 1080, h: 1350 };
const SERIF = "'Playfair Display', Georgia, serif";
const SANS = "'Plus Jakarta Sans Variable', system-ui, sans-serif";

function wrap(x: CanvasRenderingContext2D, text: string, width: number, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (x.measureText(t).width <= width || !cur) cur = t; else { out.push(cur); cur = w; } }
  if (cur) out.push(cur);
  if (out.length > max) { out.length = max; let l = out[max - 1]; while (l && x.measureText(`${l}…`).width > width) l = l.slice(0, -1); out[max - 1] = `${l.trimEnd()}…`; }
  return out;
}

/** A photo cropped to fill a rounded frame; without a photo, a soft gradient with a sign. */
function frame(x: CanvasRenderingContext2D, img: HTMLImageElement | null, X: number, Y: number, W: number, H: number, sign: string, from: string, to: string) {
  x.save();
  x.beginPath(); x.roundRect(X, Y, W, H, 36); x.clip();
  if (img) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight), sw = W / s, sh = H / s;
    x.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, X, Y, W, H);
  } else {
    const g = x.createLinearGradient(X, Y, X + W, Y + H); g.addColorStop(0, from); g.addColorStop(1, to);
    x.fillStyle = g; x.fillRect(X, Y, W, H);
    x.font = "120px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(sign, X + W / 2, Y + H / 2);
  }
  x.restore();
}

export function drawAchievementCard(x: CanvasRenderingContext2D, d: Dream, dreamImg: HTMLImageElement | null, realImg: HTMLImageElement | null, logo: HTMLImageElement | null) {
  const { w: W, h: H } = CARD;
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#0a1440"); bg.addColorStop(0.6, "#1a1060"); bg.addColorStop(1, "#3a1ecf");
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  x.textBaseline = "top"; x.textAlign = "center";

  x.fillStyle = "#ffb000"; x.font = `800 30px ${SANS}`; if ("letterSpacing" in x) x.letterSpacing = "8px";
  x.fillText("DREAM  →  REALITY", W / 2, 70);
  if ("letterSpacing" in x) x.letterSpacing = "0px";
  x.fillStyle = "#ffffff"; x.font = `900 68px ${SERIF}`;
  const title = wrap(x, d.title || categoryLabel(d).en, W - 160, 2);
  title.forEach((l, i) => x.fillText(l, W / 2, 130 + i * 80));
  let y = 130 + title.length * 80 + 40;

  const story = d.achievement?.shareStory ? d.achievement.story.trim() : "";
  // Without a story the photos take the free space.
  const pw = 440, ph = story ? 560 : 720 - (title.length - 1) * 80, gap = 40, left = (W - pw * 2 - gap) / 2;
  frame(x, dreamImg, left, y, pw, ph, categoryLabel(d).icon, "#3a1ecf", "#0a1440");
  frame(x, realImg, left + pw + gap, y, pw, ph, "🏆", "#fd216e", "#fe8f02");
  x.strokeStyle = "#ffb000"; x.lineWidth = 6; x.beginPath(); x.roundRect(left + pw + gap, y, pw, ph, 36); x.stroke();
  // labels on the photos
  for (const [label, cx] of [["THE DREAM", left + pw / 2], ["REAL LIFE", left + pw + gap + pw / 2]] as const) {
    x.font = `800 26px ${SANS}`;
    const tw = x.measureText(label).width + 40;
    x.fillStyle = "rgba(10,20,64,.82)"; x.beginPath(); x.roundRect(cx - tw / 2, y + ph - 70, tw, 48, 24); x.fill();
    x.fillStyle = "#ffffff"; x.fillText(label, cx, y + ph - 60);
  }
  y += ph + 44;

  x.fillStyle = "#e9e4ff"; x.font = `600 32px ${SANS}`;
  const dreamed = d.createdAt.slice(0, 10), done = d.achievedOn;
  x.fillText(done ? `Dreamed ${fmtDreamDate(dreamed)}  ·  Lived ${fmtDreamDate(done)}` : `Dreamed ${fmtDreamDate(dreamed)}`, W / 2, y);
  y += 50;
  const took = done ? daysBetween(dreamed, done) : -1;
  if (took > 0) { x.fillStyle = "#ffb000"; x.font = `800 34px ${SANS}`; x.fillText(`${took.toLocaleString("en-IN")} ${took === 1 ? "day" : "days"} from dream to real 🎉`, W / 2, y); y += 56; }

  if (story) {
    x.fillStyle = "#ffffff"; x.font = `italic 500 34px 'Cormorant Garamond', Georgia, serif`;
    const rows = wrap(x, `“${story}”`, W - 200, Math.max(1, Math.floor((H - 120 - y) / 42)));
    rows.forEach((l, i) => x.fillText(l, W / 2, y + i * 42));
  }

  // footer
  x.fillStyle = "rgba(255,255,255,.75)"; x.font = `700 26px ${SANS}`; x.textAlign = "left";
  const fy = H - 72;
  if (logo) x.drawImage(logo, 64, fy - 16, 54, 57);
  x.fillText("DILO DreamLive", logo ? 132 : 64, fy);
  x.textAlign = "right"; x.fillText("dilowish.com", W - 64, fy);
}
