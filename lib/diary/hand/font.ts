// My Diary, Step 1: the fallback handwriting font (Kalam, OFL-1.1, self-hosted via @fontsource/kalam).
// Used only for whole words whose letters the person hasn't written yet. Sizes are measured in the browser so that
// Kalam's letters are as tall as the person's own (1000 units).

export const TEST_LINES = [
  "श्री कृष्ण की प्रार्थना",
  "क्षमा, ज्ञान और विद्या",
  "ट्रेन में बड़ी भीड़ थी",
  'माँ ने कहा, "दुःख मत करो"',
  "स्कूल की छुट्टियाँ",
  "पढ़ाई, हड़ताल, कर्म, धर्म, क्रम",
  "मैंने आज Office में presentation दी!",
  "26 दिसंबर २०२६, सुबह 11:45 बजे",
];

export async function kalamReady(): Promise<boolean> {
  if (typeof document === "undefined" || !document.fonts) return false;
  try {
    const [a, b] = await Promise.all([document.fonts.load("100px Kalam", "कखग"), document.fonts.load("100px Kalam", "Hag")]);
    return a.length > 0 && b.length > 0;
  } catch { return false; }
}

let ctx: CanvasRenderingContext2D | null = null;
const c2d = () => (ctx ??= document.createElement("canvas").getContext("2d"));

/** Font sizes (in units) that make Kalam's Hindi top line and English capitals 1000 units tall. */
export function kalamSizes(): { deva: number; latn: number } {
  const c = c2d();
  if (!c) return { deva: 1600, latn: 1450 };
  c.font = "1000px Kalam, cursive";
  const d = c.measureText("कनम").actualBoundingBoxAscent || 620, l = c.measureText("HEN").actualBoundingBoxAscent || 690;
  return { deva: Math.round((1000 * 1000) / d), latn: Math.round((1000 * 1000) / l) };
}

export function kalamMeasure(text: string, size: number): number {
  const c = c2d();
  if (!c) return text.length * size * 0.5;
  c.font = `${size}px Kalam, cursive`;
  return c.measureText(text).width;
}
