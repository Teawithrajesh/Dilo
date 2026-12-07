// Draws the group thank-you card (decisions of 5 Dec 2026) as a 1080×1350 image on the phone:
// the wish person in the centre, everyone who tapped "I gave" around them, and a warm line.
// Nothing is uploaded; the image is made in the browser and shared from the person's own phone.
import type { ThankCard } from "@/lib/demo/store";

export const CARD_W = 1080;
export const CARD_H = 1350;
const MAX_AROUND = 12;

const SERIF = '"Cormorant Garamond", "Noto Serif Devanagari", "Noto Serif", Georgia, serif';
const SANS = '"Plus Jakarta Sans Variable", "Inter Variable", "Noto Sans Devanagari", "Noto Sans", sans-serif';

/** The warm line on the card, in Hindi and English. */
export function cardLines(card: ThankCard) {
  const n = card.givers.length;
  return {
    hi: n === 1 ? `एक अपने के प्यार से “${card.wishTitle}” का सपना सच हुआ` : `${n} अपनों के प्यार से “${card.wishTitle}” का सपना सच हुआ`,
    en: n === 1 ? `“${card.wishTitle}” came true with the love of 1 person` : `“${card.wishTitle}” came true with the love of ${n} people`,
  };
}

/** A short personal thank-you for one giver: no one else's photo or name. */
export function personalThanks(card: ThankCard, giverName: string) {
  return `💛 ${giverName}, आपकी वजह से “${card.wishTitle}” का सपना सच हुआ। दिल से धन्यवाद!\nBecause of you, “${card.wishTitle}” (${card.eventTitle}) came true. Thank you! 💛`;
}

/** The message that goes with the card when it is shared with everyone. */
export function shareText(card: ThankCard) {
  const l = cardLines(card);
  return `💛 सबको धन्यवाद! ${l.hi}।\nThank you, everyone! ${l.en}. — ${card.eventTitle}`;
}

async function loadImage(src?: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  try {
    const img = new Image();
    // Photos from our private storage are on another site: ask for them with CORS so the card can still be saved as an image.
    if (/^https?:/.test(src)) img.crossOrigin = "anonymous";
    img.src = src;
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

function circleImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, r: number) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const s = Math.max((2 * r) / img.naturalWidth, (2 * r) / img.naturalHeight); // cover
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
  ctx.restore();
}

function initialCircle(ctx: CanvasRenderingContext2D, ch: string, x: number, y: number, r: number, colors: [string, string]) {
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0a1440";
  ctx.font = `800 ${Math.round(r * 0.95)}px ${SANS}`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(ch, x, y + r * 0.04);
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, width: number, color: string) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.35, x - s * 0.45, y - s, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.35, x, y + s * 0.35);
  ctx.fill();
}

/** Text that fits a width: shrinks the font, then trims with "…". */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, font: (px: number) => string, min = 22) {
  let px = size;
  ctx.font = font(px);
  while (ctx.measureText(text).width > maxW && px > min) { px -= 2; ctx.font = font(px); }
  let t = text;
  while (ctx.measureText(t).width > maxW && t.length > 2) t = t.slice(0, -2) + "…";
  ctx.fillText(t, x, y);
}

/** Wraps text into at most `lines` lines that fit `maxW`. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, lines: number) {
  const words = text.split(" ");
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > maxW && cur) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/.{0,2}$/, "…"); }
  return out;
}

/** Draws the card and returns it as a PNG data: URL. */
export async function drawThankCard(card: ThankCard): Promise<string> {
  try { await Promise.all([document.fonts.load(`600 60px "Cormorant Garamond"`), document.fonts.load(`800 40px "Plus Jakarta Sans Variable"`)]); } catch { /* fallback fonts */ }
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;

  // Background: DILO navy with a violet glow and soft gold confetti.
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, "#0a1440"); bg.addColorStop(1, "#140a3a");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CARD_W, CARD_H);
  const glow = ctx.createRadialGradient(540, 600, 60, 540, 600, 620);
  glow.addColorStop(0, "rgba(58,30,207,0.55)"); glow.addColorStop(1, "rgba(58,30,207,0)");
  ctx.fillStyle = glow; ctx.fillRect(0, 0, CARD_W, CARD_H);
  for (let i = 0; i < 70; i++) {
    const x = (i * 157) % CARD_W, y = (i * 263) % CARD_H, r = 3 + (i % 4) * 2;
    if (x > 90 && x < 990 && (y < 240 || y > 985)) continue; // keep the words clear
    ctx.fillStyle = ["#ffb000", "#fd216e", "#fe8f02", "#ffd27a"][i % 4];
    ctx.globalAlpha = 0.35 + (i % 3) * 0.15;
    if (i % 5 === 0) heart(ctx, x, y, r * 2, ctx.fillStyle as string);
    else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  // Gold frame
  ctx.strokeStyle = "rgba(255,210,122,0.55)"; ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, CARD_W - 72, CARD_H - 72);

  // Header
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffd27a";
  ctx.font = `600 84px ${SERIF}`;
  ctx.fillText("धन्यवाद", 540, 150);
  ctx.font = `600 italic 44px ${SERIF}`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText("Thank you, everyone", 540, 205);

  // Givers around the centre
  const cx = 540, cy = 575, R = 290;
  const shown = card.givers.slice(0, MAX_AROUND);
  const extra = card.givers.length - shown.length;
  const slots = shown.length + (extra > 0 ? 1 : 0);
  const gr = slots > 8 ? 52 : 60;
  const imgs = await Promise.all(shown.map((g) => loadImage(g.photo)));
  const palette: [string, string][] = [["#ffd27a", "#ffb000"], ["#ff8fb1", "#fd216e"], ["#ffb36b", "#fe8f02"], ["#b9a8ff", "#7b61ff"]];
  for (let i = 0; i < slots; i++) {
    const a = -Math.PI / 2 + (Math.PI * 2 * (i + 0.5)) / Math.max(slots, 1);
    const x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    if (i === shown.length) {
      initialCircle(ctx, `+${extra}`, x, y, gr, ["#ffffff", "#ffd27a"]);
      continue;
    }
    const g = shown[i];
    const img = imgs[i];
    if (img) circleImage(ctx, img, x, y, gr);
    else if (g.initial === "♥") { initialCircle(ctx, "", x, y, gr, ["#ff8fb1", "#fd216e"]); heart(ctx, x, y + 6, gr * 0.55, "#ffffff"); }
    else initialCircle(ctx, g.initial, x, y, gr, palette[i % palette.length]);
    ring(ctx, x, y, gr + 4, 5, "#ffd27a");
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
    fitText(ctx, g.name, x, y + gr + 38, 200, 28, (px) => `700 ${px}px ${SANS}`, 18);
  }

  // The wish person in the centre
  const center = await loadImage(card.centerPhoto);
  const CR = 170;
  if (center) circleImage(ctx, center, cx, cy, CR);
  else initialCircle(ctx, card.centerName.trim()[0]?.toUpperCase() ?? "♥", cx, cy, CR, ["#ff4f8f", "#fe8f02"]);
  ring(ctx, cx, cy, CR + 8, 10, "#ffd27a");
  ring(ctx, cx, cy, CR + 22, 3, "rgba(255,210,122,0.5)");

  // The warm line
  const l = cardLines(card);
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.font = `600 50px ${SANS}`;
  wrap(ctx, l.hi, 920, 2).forEach((t, i) => ctx.fillText(t, 540, 1045 + i * 60));
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `italic 500 38px ${SERIF}`;
  wrap(ctx, l.en, 920, 2).forEach((t, i) => ctx.fillText(t, 540, 1166 + i * 42));

  // Footer: event + small DILO mark
  ctx.fillStyle = "#ffd27a"; ctx.font = `700 26px ${SANS}`;
  fitText(ctx, card.eventTitle.toUpperCase(), 540, 1250, 700, 26, (px) => `700 ${px}px ${SANS}`, 18);
  const logo = await loadImage("/brand/dilo-logo.png");
  ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = `600 22px ${SANS}`;
  ctx.textAlign = "left";
  const tag = "Made with DILO";
  const tw = ctx.measureText(tag).width;
  const lx = 540 - (tw + 34) / 2;
  if (logo) ctx.drawImage(logo, lx, 1266, 28, 28 * (logo.naturalHeight / logo.naturalWidth));
  ctx.fillText(tag, lx + 34, 1290);

  return canvas.toDataURL("image/png");
}
