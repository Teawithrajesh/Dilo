import type { FontId } from "./types";

// The five launch designs. Each one is its own composition (lib/biz/designs.ts draws them), not a recolour:
// its own layout, type system, ornaments and background treatments. This file holds their configuration.

export type ColorKey = "ink" | "muted" | "accent" | "gold" | "light";

export type BizPalette = {
  id: string;
  name: string;
  /** Background: main colour and the deeper second colour of its gradient. */
  bg: string;
  bg2: string;
  ink: string;
  muted: string;
  accent: string;
  /** Metal (gold / champagne / rose-gold): darker and lighter ends of its gradient. */
  gold: string;
  gold2: string;
  line: string;
  card: string;
  /** Text on top of photos. */
  light: string;
};

export type RoleId =
  | "eyebrow" | "greeting" | "line" | "title" | "purpose" | "label" | "value" | "valueSmall"
  | "name" | "role" | "body" | "caption" | "number" | "amount" | "brand";

/** A text role: size in design pixels (1080-wide portrait), CSS weight, line height, letter spacing (em). */
export type Role = { font: FontId; size: number; weight: number; lh: number; track?: number; upper?: boolean; italic?: boolean; color: ColorKey };

export type Option = { id: string; name: string };

export type BizTemplate = {
  id: string;
  name: string;
  hi: string;
  blurb: string;
  dark: boolean;
  palettes: BizPalette[];
  backgrounds: Option[];
  ornaments: Option[];
  roles: Record<RoleId, Role>;
};

const r = (font: FontId, size: number, weight: number, lh: number, color: ColorKey, more: Partial<Role> = {}): Role => ({ font, size, weight, lh, color, ...more });

const lightPal = (id: string, name: string, p: Omit<BizPalette, "id" | "name" | "card" | "light"> & { card?: string }): BizPalette =>
  ({ id, name, card: "#ffffff", light: "#ffffff", ...p });
const darkPal = (id: string, name: string, p: Omit<BizPalette, "id" | "name" | "card" | "light"> & { card?: string }): BizPalette =>
  ({ id, name, card: "rgba(255,255,255,0.06)", light: "#ffffff", ...p });

export const BIZ_TEMPLATES: BizTemplate[] = [
  {
    id: "biz-signature-rose",
    name: "Signature Rose",
    hi: "सिग्नेचर रोज़",
    blurb: "Editorial and soft: Dream Rose and Infinity Violet on silk, champagne-gold lines, an arched venue photograph and a quiet infinity watermark.",
    dark: false,
    palettes: [
      lightPal("rose", "Dream Rose", { bg: "#FBF4F2", bg2: "#F3E1E7", ink: "#24172B", muted: "#5F4C5E", accent: "#A8235C", gold: "#A9834A", gold2: "#E6CC9F", line: "#D6B888" }),
      lightPal("violet", "Infinity Violet", { bg: "#F6F3FC", bg2: "#E7DFF9", ink: "#1E1838", muted: "#554D72", accent: "#5136C4", gold: "#A9834A", gold2: "#E6CC9F", line: "#CDB98F" }),
      lightPal("champagne", "Champagne", { bg: "#FBF7EF", bg2: "#F0E4CE", ink: "#2A2016", muted: "#63543D", accent: "#97295A", gold: "#A47E42", gold2: "#E7CF9F", line: "#D4BA88" }),
    ],
    backgrounds: [{ id: "silk", name: "Silk" }, { id: "glow", name: "Rose glow" }, { id: "plain", name: "Plain" }],
    ornaments: [{ id: "infinity", name: "Infinity watermark" }, { id: "frame", name: "Fine frame" }, { id: "none", name: "None" }],
    roles: {
      eyebrow: r("inter", 19, 600, 1.3, "accent", { track: 0.3, upper: true }),
      greeting: r("cormorant", 34, 500, 1.2, "muted", { italic: true }),
      line: r("inter", 22, 400, 1.4, "muted", { track: 0.02 }),
      title: r("cormorant", 84, 600, 1.02, "ink"),
      purpose: r("inter", 24, 400, 1.42, "muted"),
      label: r("inter", 16, 600, 1.3, "accent", { track: 0.26, upper: true }),
      value: r("jakarta", 25, 600, 1.3, "ink"),
      valueSmall: r("inter", 20, 400, 1.38, "muted"),
      name: r("cormorant", 32, 600, 1.15, "ink"),
      role: r("inter", 18, 400, 1.35, "muted"),
      body: r("inter", 20, 400, 1.45, "muted"),
      caption: r("inter", 17, 400, 1.35, "muted"),
      number: r("inter", 16, 600, 1.2, "accent", { track: 0.22, upper: true }),
      amount: r("jakarta", 30, 700, 1.2, "ink"),
      brand: r("jakarta", 14, 600, 1.2, "muted", { track: 0.18 }),
    },
  },
  {
    id: "biz-infinity-night",
    name: "Infinity Night",
    hi: "इन्फ़िनिटी नाइट",
    blurb: "Deep violet and midnight with rose-gold light: a confident, contemporary invitation for VIP and leadership evenings.",
    dark: true,
    palettes: [
      darkPal("violet", "Violet night", { bg: "#26135C", bg2: "#0B0820", ink: "#F7F2FF", muted: "#CFC5EC", accent: "#F2B8A8", gold: "#D9A98F", gold2: "#F6DCCB", line: "rgba(242,184,168,0.42)" }),
      darkPal("midnight", "Midnight", { bg: "#14204F", bg2: "#04061A", ink: "#F3F5FF", muted: "#C4CBE8", accent: "#F0BCA6", gold: "#D6A88C", gold2: "#F4DCCB", line: "rgba(240,188,166,0.42)" }),
      darkPal("plum", "Plum", { bg: "#3D1344", bg2: "#11051A", ink: "#FFF2FB", muted: "#E2C6DB", accent: "#F3C2A0", gold: "#DDAE86", gold2: "#F7E0C9", line: "rgba(243,194,160,0.42)" }),
    ],
    backgrounds: [{ id: "glow", name: "Light & shadow" }, { id: "aurora", name: "Aurora" }, { id: "plain", name: "Plain" }],
    ornaments: [{ id: "orbit", name: "Infinity orbit" }, { id: "lines", name: "Rose-gold line" }, { id: "none", name: "None" }],
    roles: {
      eyebrow: r("jakarta", 18, 700, 1.3, "accent", { track: 0.32, upper: true }),
      greeting: r("jakarta", 26, 500, 1.3, "muted"),
      line: r("inter", 22, 400, 1.4, "muted"),
      title: r("jakarta", 76, 800, 1.03, "ink", { track: -0.01 }),
      purpose: r("inter", 24, 400, 1.42, "muted"),
      label: r("jakarta", 15, 700, 1.3, "accent", { track: 0.24, upper: true }),
      value: r("jakarta", 24, 600, 1.3, "ink"),
      valueSmall: r("inter", 19, 400, 1.38, "muted"),
      name: r("jakarta", 26, 700, 1.2, "ink"),
      role: r("inter", 18, 400, 1.35, "muted"),
      body: r("inter", 20, 400, 1.45, "muted"),
      caption: r("inter", 17, 400, 1.35, "muted"),
      number: r("jakarta", 15, 700, 1.2, "gold", { track: 0.24, upper: true }),
      amount: r("jakarta", 30, 800, 1.2, "ink"),
      brand: r("jakarta", 14, 600, 1.2, "muted", { track: 0.18 }),
    },
  },
  {
    id: "biz-royal-black",
    name: "Royal Black Edition",
    hi: "रॉयल ब्लैक एडिशन",
    blurb: "Charcoal and black with metallic gold: framed, symmetrical and executive, with refined spacing for high-level meetings.",
    dark: true,
    palettes: [
      darkPal("onyx", "Onyx", { bg: "#1C1C1C", bg2: "#050505", ink: "#F3EADA", muted: "#C0B4A1", accent: "#DDBB70", gold: "#9C7934", gold2: "#F2DA96", line: "rgba(221,187,112,0.55)", card: "rgba(255,255,255,0.04)" }),
      darkPal("graphite", "Graphite", { bg: "#2C2D31", bg2: "#111214", ink: "#F2EEE6", muted: "#C3BDB2", accent: "#DCBC75", gold: "#9A7835", gold2: "#F0D995", line: "rgba(220,188,117,0.55)", card: "rgba(255,255,255,0.04)" }),
      darkPal("noir", "Burgundy noir", { bg: "#2C0E16", bg2: "#0C0306", ink: "#F6EADF", muted: "#D2B9AD", accent: "#E0BD72", gold: "#A07B35", gold2: "#F3DA97", line: "rgba(224,189,114,0.55)", card: "rgba(255,255,255,0.04)" }),
    ],
    backgrounds: [{ id: "vignette", name: "Vignette" }, { id: "pinstripe", name: "Pinstripe" }, { id: "plain", name: "Plain" }],
    ornaments: [{ id: "double", name: "Double gold frame" }, { id: "deco", name: "Art deco" }, { id: "single", name: "Fine frame" }],
    roles: {
      eyebrow: r("cinzel", 19, 600, 1.3, "accent", { track: 0.34, upper: true }),
      greeting: r("cormorant", 32, 500, 1.2, "muted", { italic: true }),
      line: r("cormorant", 28, 500, 1.3, "muted", { italic: true }),
      title: r("cinzel", 62, 600, 1.14, "gold", { upper: true, track: 0.04 }),
      purpose: r("cormorant", 30, 500, 1.32, "muted", { italic: true }),
      label: r("cinzel", 16, 600, 1.3, "accent", { track: 0.3, upper: true }),
      value: r("cinzel", 27, 600, 1.28, "ink"),
      valueSmall: r("cormorant", 24, 500, 1.32, "muted"),
      name: r("cinzel", 23, 600, 1.2, "ink", { upper: true, track: 0.06 }),
      role: r("cormorant", 22, 500, 1.3, "muted", { italic: true }),
      body: r("cormorant", 23, 500, 1.4, "muted"),
      caption: r("cormorant", 20, 500, 1.3, "muted", { italic: true }),
      number: r("cinzel", 15, 600, 1.2, "accent", { track: 0.3, upper: true }),
      amount: r("cinzel", 30, 600, 1.2, "ink"),
      brand: r("jakarta", 14, 600, 1.2, "muted", { track: 0.18 }),
    },
  },
  {
    id: "biz-himalayan-luxe",
    name: "Himalayan Luxe",
    hi: "हिमालयन लक्स",
    blurb: "Ivory, warm beige and champagne on a natural paper texture: a large landscape or venue photograph and a calm, minimal layout.",
    dark: false,
    palettes: [
      lightPal("ivory", "Ivory", { bg: "#F6F0E5", bg2: "#E8DCC6", ink: "#2A251F", muted: "#5F5444", accent: "#33574A", gold: "#A88851", gold2: "#DCC59A", line: "#CDB58A", card: "#FBF8F2" }),
      lightPal("sand", "Warm sand", { bg: "#F3E9D8", bg2: "#E2D0B2", ink: "#2C2118", muted: "#63513D", accent: "#7A4726", gold: "#A6824C", gold2: "#DDC394", line: "#CBAF80", card: "#FAF4EA" }),
      lightPal("mist", "Mountain mist", { bg: "#EFF1EC", bg2: "#DCE2D9", ink: "#1F2622", muted: "#4F5A53", accent: "#34516A", gold: "#9C8656", gold2: "#D6C69D", line: "#BDB394", card: "#F8F9F6" }),
    ],
    backgrounds: [{ id: "paper", name: "Paper texture" }, { id: "linen", name: "Linen" }, { id: "plain", name: "Plain" }],
    ornaments: [{ id: "mountains", name: "Mountains" }, { id: "sun", name: "Sunrise line" }, { id: "none", name: "None" }],
    roles: {
      eyebrow: r("inter", 17, 600, 1.3, "accent", { track: 0.38, upper: true }),
      greeting: r("cormorant", 32, 500, 1.2, "muted", { italic: true }),
      line: r("inter", 21, 400, 1.4, "muted"),
      title: r("cormorant", 80, 500, 1.0, "ink"),
      purpose: r("inter", 23, 400, 1.45, "muted"),
      label: r("inter", 15, 600, 1.3, "accent", { track: 0.3, upper: true }),
      value: r("inter", 22, 500, 1.36, "ink"),
      valueSmall: r("inter", 19, 400, 1.38, "muted"),
      name: r("cormorant", 30, 600, 1.15, "ink"),
      role: r("inter", 17, 400, 1.35, "muted"),
      body: r("inter", 19, 400, 1.5, "muted"),
      caption: r("inter", 16, 400, 1.35, "muted"),
      number: r("inter", 15, 600, 1.2, "accent", { track: 0.3, upper: true }),
      amount: r("cormorant", 34, 600, 1.2, "ink"),
      brand: r("jakarta", 14, 600, 1.2, "muted", { track: 0.18 }),
    },
  },
  {
    id: "biz-leadership",
    name: "Leadership Signature",
    hi: "लीडरशिप सिग्नेचर",
    blurb: "Deep emerald, royal blue or charcoal with gold: a strong headline and dedicated speaker and chief guest sections for seminars.",
    dark: true,
    palettes: [
      darkPal("emerald", "Emerald", { bg: "#0F4434", bg2: "#06231A", ink: "#F8F4E9", muted: "#C3D6CB", accent: "#E2BE63", gold: "#B48D3A", gold2: "#F2DA94", line: "rgba(226,190,99,0.5)" }),
      darkPal("royal", "Royal blue", { bg: "#183379", bg2: "#091538", ink: "#F6F4EC", muted: "#C6CFE8", accent: "#E6C36A", gold: "#B8913E", gold2: "#F3DC98", line: "rgba(230,195,106,0.5)" }),
      darkPal("charcoal", "Charcoal", { bg: "#303237", bg2: "#131416", ink: "#F5F2EA", muted: "#C9C6BE", accent: "#E0BE66", gold: "#B18C3C", gold2: "#F1D993", line: "rgba(224,190,102,0.5)" }),
    ],
    backgrounds: [{ id: "band", name: "Headline band" }, { id: "diagonal", name: "Gold hairlines" }, { id: "plain", name: "Plain" }],
    ornaments: [{ id: "goldbar", name: "Gold bar" }, { id: "corners", name: "Gold corners" }, { id: "none", name: "None" }],
    roles: {
      eyebrow: r("jakarta", 18, 700, 1.3, "accent", { track: 0.3, upper: true }),
      greeting: r("inter", 24, 500, 1.35, "muted"),
      line: r("inter", 22, 400, 1.4, "muted"),
      title: r("jakarta", 70, 800, 1.02, "ink", { upper: true, track: -0.005 }),
      purpose: r("inter", 24, 400, 1.42, "muted"),
      label: r("jakarta", 15, 700, 1.3, "accent", { track: 0.26, upper: true }),
      value: r("jakarta", 24, 700, 1.3, "ink"),
      valueSmall: r("inter", 19, 400, 1.38, "muted"),
      name: r("jakarta", 29, 800, 1.15, "ink"),
      role: r("inter", 19, 400, 1.35, "muted"),
      body: r("inter", 20, 400, 1.45, "muted"),
      caption: r("inter", 17, 400, 1.35, "muted"),
      number: r("jakarta", 15, 700, 1.2, "accent", { track: 0.24, upper: true }),
      amount: r("jakarta", 32, 800, 1.2, "ink"),
      brand: r("jakarta", 14, 600, 1.2, "muted", { track: 0.18 }),
    },
  },
];

export const bizTemplateById = (id: string) => BIZ_TEMPLATES.find((t) => t.id === id);
export const paletteOf = (t: BizTemplate, id: string) => t.palettes.find((p) => p.id === id) ?? t.palettes[0];
