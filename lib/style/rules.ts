// "What to wear" — simple, well-known styling rules. No photo, no AI, no cost.
// Suggestions are general guidance, not a guarantee; every result offers another option.

export type Tone = "fair" | "wheatish" | "dusky" | "deep";
export type Undertone = "warm" | "cool" | "neutral";
export type Height = "short" | "medium" | "tall";
export type Build = "lean" | "balanced" | "fuller-lower" | "fuller-middle";
export type Wear = "women" | "men";
export type StylePref = "indian" | "western" | "both";
export type StyleCard = { tone: Tone; undertone: Undertone; height: Height; build: Build; wear: Wear; pref: StylePref };
export type Occasion = "office" | "college" | "casual" | "puja" | "wedding" | "haldi" | "mehendi" | "party" | "date";

export const OCCASIONS: { id: Occasion; label: string; emoji: string }[] = [
  { id: "office", label: "Office", emoji: "💼" },
  { id: "college", label: "College", emoji: "🎒" },
  { id: "casual", label: "Day out", emoji: "☀️" },
  { id: "puja", label: "Puja at home", emoji: "🪔" },
  { id: "wedding", label: "Wedding / reception", emoji: "🎊" },
  { id: "haldi", label: "Haldi", emoji: "💛" },
  { id: "mehendi", label: "Mehendi", emoji: "🌿" },
  { id: "party", label: "Party", emoji: "🎉" },
  { id: "date", label: "Dinner / date", emoji: "🕯️" },
];

export const TONES: { id: Tone; label: string; swatch: string }[] = [
  { id: "fair", label: "Fair", swatch: "#f3d3bd" },
  { id: "wheatish", label: "Wheatish", swatch: "#d9a77f" },
  { id: "dusky", label: "Dusky", swatch: "#a8714a" },
  { id: "deep", label: "Deep", swatch: "#6b4329" },
];

type Colour = { name: string; hex: string };
const C = (name: string, hex: string): Colour => ({ name, hex });

// Main colours that flatter each undertone (well-known colour-season basics).
const PALETTE: Record<Undertone, Colour[]> = {
  warm: [C("maroon", "#7b1e2b"), C("mustard", "#d4a017"), C("olive green", "#6b7a2a"), C("rust", "#b7472a"), C("peach", "#f4a582"), C("teal", "#1f7a7a")],
  cool: [C("navy blue", "#1f2f6b"), C("emerald green", "#0f7a4d"), C("royal blue", "#2747c2"), C("wine", "#6d1a36"), C("lavender", "#a58fd6"), C("rani pink", "#d4246f")],
  neutral: [C("teal", "#1f7a7a"), C("dusty pink", "#d49aa0"), C("burgundy", "#7a1f35"), C("bottle green", "#1d5c3a"), C("powder blue", "#9cc3e0"), C("coral", "#ef6f5e")],
};
const BASE: Colour[] = [C("off-white", "#f3eee2"), C("beige", "#d8c3a0"), C("black", "#1c1c1c"), C("white", "#ffffff")];
const METAL: Record<Undertone, string> = { warm: "gold", cool: "silver", neutral: "rose-gold" };

const AVOID: Record<Tone, string> = {
  fair: "very pale beige or washed-out pastels from head to toe can make the face look tired",
  wheatish: "neon and very ash-grey shades can make the skin look dull",
  dusky: "very muddy browns close to your skin tone can blend in; add contrast",
  deep: "dull greyish shades hide your glow; rich jewel tones and white shine on you",
};

const HEIGHT_TIP: Record<Height, string> = {
  short: "One colour top-to-bottom (or close shades) and vertical lines make you look taller; keep kurtas at or just above the knee.",
  medium: "Most lengths work; a contrast dupatta or jacket adds interest.",
  tall: "Long kurtas, anarkalis, wide-leg pants and contrast belts look great on you.",
};
const BUILD_TIP: Record<Build, string> = {
  lean: "Layers, prints and flared silhouettes add shape.",
  balanced: "Fitted waists and straight cuts keep the look sharp.",
  "fuller-lower": "Brighter colour or detail on top, darker and plain below, balances the look.",
  "fuller-middle": "A-line or straight cuts, a V-neck and an open jacket create a longer line.",
};

type Look = { outfit: string; shoes: string; accessories: string };
type Maker = (c1: Colour, c2: Colour, base: Colour, metal: string) => Look;

const L = (outfit: string, shoes: string, accessories: string): Look => ({ outfit, shoes, accessories });

const WOMEN: Record<Occasion, { indian: Maker[]; western: Maker[] }> = {
  office: {
    indian: [(a, b, z, m) => L(`${a.name} straight kurta with ${z.name} cigarette pants and a light ${b.name} dupatta`, "nude block heels or kolhapuris", `small ${m} studs, a slim watch, a structured tote`)],
    western: [(a, b, z, m) => L(`${z.name} shirt, ${a.name} trousers and a ${b.name} blazer`, "pointed flats or loafers", `${m} hoops, a leather watch, a work tote`)],
  },
  college: {
    indian: [(a, b, z) => L(`short ${a.name} kurti with blue jeans and a ${b.name} printed stole`, "white sneakers or juttis", "oxidised earrings, a sling bag")],
    western: [(a, b, z) => L(`${a.name} top or tee with denim and a ${z.name} overshirt`, "white sneakers", "a cap or scrunchie, a backpack, a simple watch")],
  },
  casual: {
    indian: [(a, b, z) => L(`${a.name} cotton kurta set with ${b.name} embroidery`, "juttis or flat sandals", "jhumkis, a cloth tote, sunglasses")],
    western: [(a, b, z) => L(`${a.name} midi dress or ${a.name} top with ${z.name} wide-leg pants`, "sandals or sneakers", "sunglasses, a crossbody bag, small hoops")],
  },
  puja: {
    indian: [(a, b, z, m) => L(`${a.name} silk or cotton suit with a ${b.name} dupatta (or a ${a.name} saree with a ${b.name} border)`, "kolhapuris or juttis", `${m} jhumkas, bangles, a small bindi`)],
    western: [(a, b, z, m) => L(`${a.name} kurta-style tunic with ${z.name} pants (puja feels best in Indian wear)`, "flat sandals", `${m} studs, a few bangles`)],
  },
  wedding: {
    indian: [(a, b, z, m) => L(`${a.name} lehenga or heavy suit with a ${m} / ${b.name} dupatta`, `${m} juttis or heels`, `statement ${m} jhumkas or chandbalis, maang tikka, a potli bag`), (a, b, z, m) => L(`${a.name} silk saree with a ${b.name} blouse`, "embellished heels", `${m} choker, bangles, a clutch`)],
    western: [(a, b, z, m) => L(`${a.name} gown or Indo-western cape set with ${m} details`, "strappy heels", `${m} earrings, a clutch`)],
  },
  haldi: {
    indian: [(a, b, z) => L(`yellow anarkali or kurta set with ${b.name} or white accents`, "juttis", "floral jewellery, flowers in the hair")],
    western: [(a, b, z) => L(`yellow sundress or co-ord set with white accents`, "flat sandals", "floral earrings, a small sling bag")],
  },
  mehendi: {
    indian: [(a, b, z, m) => L(`green or ${a.name} sharara or lehenga with mirror work and a ${b.name} dupatta`, "juttis", `${m} jhumkas, a passa or tikka, bangles`)],
    western: [(a, b, z) => L(`green or ${a.name} Indo-western skirt and crop top`, "juttis or block heels", "statement earrings")],
  },
  party: {
    indian: [(a, b, z, m) => L(`${a.name} sequin saree or a ${a.name} co-ord kurta set`, "heels", `${m} statement earrings, a clutch`)],
    western: [(a, b, z, m) => L(`${a.name} satin dress or black pants with a ${a.name} satin top`, "heels", `${m} earrings, a small clutch`)],
  },
  date: {
    indian: [(a, b, z, m) => L(`${a.name} chikankari kurta with ${z.name} palazzos`, "block heels or juttis", `${m} drop earrings, a light fragrance`)],
    western: [(a, b, z, m) => L(`${a.name} wrap dress or ${a.name} top with ${z.name} trousers`, "block heels", `${m} pendant, small earrings`)],
  },
};

const MEN: Record<Occasion, { indian: Maker[]; western: Maker[] }> = {
  office: {
    indian: [(a, b, z) => L(`${a.name} short kurta with ${z.name} trousers`, "loafers", "a leather watch and belt")],
    western: [(a, b, z) => L(`${z.name} shirt with ${a.name} chinos (add a ${b.name} blazer for meetings)`, "brown or black formal shoes", "a leather watch and matching belt")],
  },
  college: {
    indian: [(a, b, z) => L(`${a.name} short kurta with jeans`, "white sneakers or kolhapuris", "a sports watch, a backpack")],
    western: [(a, b, z) => L(`${a.name} tee or polo with jeans and a ${z.name} overshirt`, "white sneakers", "a cap, a backpack, a simple watch")],
  },
  casual: {
    indian: [(a, b, z) => L(`${a.name} linen kurta with ${z.name} pajama or jeans`, "kolhapuris or loafers", "sunglasses, a canvas watch")],
    western: [(a, b, z) => L(`${a.name} linen shirt with ${z.name} chinos`, "loafers or sneakers", "sunglasses, a canvas watch")],
  },
  puja: {
    indian: [(a, b, z) => L(`${a.name} kurta with ${z.name} pajama and a ${b.name} stole`, "kolhapuris or mojaris", "a simple watch")],
    western: [(a, b, z) => L(`${a.name} kurta-shirt with ${z.name} trousers (Indian wear suits puja best)`, "loafers", "a simple watch")],
  },
  wedding: {
    indian: [(a, b, z, m) => L(`${a.name} sherwani or kurta with a ${b.name} Nehru jacket and ${z.name} churidar`, "mojaris or juttis", `a ${m} brooch, a pocket square, a ${m}-tone watch`)],
    western: [(a, b, z, m) => L(`${a.name} suit or bandhgala with a ${z.name} shirt`, "polished formal shoes", `a ${m} watch, a pocket square, cufflinks`)],
  },
  haldi: {
    indian: [(a, b, z) => L(`yellow kurta with ${z.name} pajama`, "kolhapuris", "a floral or yellow stole")],
    western: [(a, b, z) => L(`yellow shirt with ${z.name} chinos`, "loafers", "sunglasses")],
  },
  mehendi: {
    indian: [(a, b, z) => L(`green or ${a.name} printed kurta with ${z.name} pajama`, "mojaris", "a contrast stole")],
    western: [(a, b, z) => L(`green or ${a.name} printed shirt with ${z.name} trousers`, "loafers", "a bracelet watch")],
  },
  party: {
    indian: [(a, b, z, m) => L(`${a.name} Nehru jacket over a ${z.name} kurta`, "loafers or mojaris", `a ${m} watch`)],
    western: [(a, b, z, m) => L(`${a.name} shirt with black trousers (or a ${a.name} blazer over a tee)`, "Chelsea boots or loafers", `a ${m} watch, a ring`)],
  },
  date: {
    indian: [(a, b, z) => L(`${a.name} short kurta with ${z.name} trousers`, "loafers", "a leather watch, a light fragrance")],
    western: [(a, b, z) => L(`${a.name} shirt with ${z.name} chinos`, "loafers or clean sneakers", "a leather watch, a light fragrance")],
  },
};

export type Suggestion = { occasion: Occasion; outfit: string; shoes: string; accessories: string; colours: Colour[]; why: string; tips: string[]; avoid: string; style: "indian" | "western" };

/** Same card + occasion + variant always gives the same answer; "another option" increases the variant. */
export function suggest(card: StyleCard, occasion: Occasion, variant = 0): Suggestion {
  const pal = PALETTE[card.undertone];
  const c1 = pal[variant % pal.length];
  const c2 = pal[(variant + 2) % pal.length];
  const z = BASE[variant % BASE.length];
  const metal = METAL[card.undertone];
  const style: "indian" | "western" = card.pref === "both" ? (variant % 2 === 0 ? "indian" : "western") : card.pref;
  const set = (card.wear === "men" ? MEN : WOMEN)[occasion][style];
  const look = set[Math.floor(variant / 2) % set.length](c1, c2, z, metal);
  const under = { warm: "warm (golden) undertone", cool: "cool (pink) undertone", neutral: "neutral undertone" }[card.undertone];
  const forced = occasion === "haldi" ? [C("yellow", "#f5c518")] : occasion === "mehendi" ? [C("green", "#3f9b4b")] : [];
  return {
    occasion,
    style,
    ...look,
    colours: [...forced, c1, c2, z],
    why: `${cap(c1.name)} and ${c2.name} flatter a ${under}; ${metal} jewellery suits it best.`,
    tips: [HEIGHT_TIP[card.height], BUILD_TIP[card.build]],
    avoid: AVOID[card.tone],
  };
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Today's look: a weekday occasion and a variant that changes every day. */
export function todaysLook(card: StyleCard, now = new Date()): Suggestion {
  const day = now.getDay();
  const occasion: Occasion = day === 0 || day === 6 ? "casual" : "office";
  const start = new Date(now.getFullYear(), 0, 0);
  const doy = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  return suggest(card, occasion, doy);
}

// ── Storage (this phone only in the demo; validated on read) ──
const cardKey = (pid: string) => `dilo-style-${pid}`;
const looksKey = (pid: string) => `dilo-looks-${pid}`;
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

export function readCard(pid: string): StyleCard | null {
  try {
    const o = JSON.parse(localStorage.getItem(cardKey(pid)) ?? "null");
    if (o && oneOf(o.tone, ["fair", "wheatish", "dusky", "deep"] as const) && oneOf(o.undertone, ["warm", "cool", "neutral"] as const)
      && oneOf(o.height, ["short", "medium", "tall"] as const) && oneOf(o.build, ["lean", "balanced", "fuller-lower", "fuller-middle"] as const)
      && oneOf(o.wear, ["women", "men"] as const) && oneOf(o.pref, ["indian", "western", "both"] as const)) return o as StyleCard;
  } catch { /* ignore */ }
  return null;
}
export function saveCard(pid: string, card: StyleCard) { try { localStorage.setItem(cardKey(pid), JSON.stringify(card)); } catch { /* ignore */ } }
export function clearCard(pid: string) { try { localStorage.removeItem(cardKey(pid)); localStorage.removeItem(looksKey(pid)); } catch { /* ignore */ } }

export type SavedLook = { id: string; occasion: Occasion; title: string; summary: string };
export function readLooks(pid: string): SavedLook[] {
  try {
    const v = JSON.parse(localStorage.getItem(looksKey(pid)) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && typeof x.summary === "string" && oneOf(x.occasion, OCCASIONS.map((o) => o.id))).slice(0, 30) : [];
  } catch { return []; }
}
export function saveLooks(pid: string, looks: SavedLook[]) { try { localStorage.setItem(looksKey(pid), JSON.stringify(looks.slice(0, 30))); } catch { /* ignore */ } }

// ── DILO Mirror: colours to drape, and how well each suits the style card ──
export const MIRROR_COLOURS: (Colour & { hi: string })[] = [
  { name: "maroon", hi: "मैरून", hex: "#7b1e2b" }, { name: "mustard", hi: "सरसों पीला", hex: "#d4a017" },
  { name: "rust", hi: "रस्ट", hex: "#b7472a" }, { name: "olive green", hi: "ऑलिव हरा", hex: "#6b7a2a" },
  { name: "peach", hi: "पीच", hex: "#f4a582" }, { name: "teal", hi: "टील", hex: "#1f7a7a" },
  { name: "navy blue", hi: "नेवी नीला", hex: "#1f2f6b" }, { name: "emerald green", hi: "पन्ना हरा", hex: "#0f7a4d" },
  { name: "royal blue", hi: "रॉयल नीला", hex: "#2747c2" }, { name: "wine", hi: "वाइन", hex: "#6d1a36" },
  { name: "rani pink", hi: "रानी पिंक", hex: "#d4246f" }, { name: "lavender", hi: "लैवेंडर", hex: "#a58fd6" },
  { name: "off-white", hi: "ऑफ़-व्हाइट", hex: "#f3eee2" }, { name: "black", hi: "काला", hex: "#1c1c1c" },
];
export type Fit = "great" | "ok" | "less";
/** How well a colour suits the card (by undertone palette). Without a card, every colour is "ok". */
export function colourFit(card: StyleCard | null, name: string): Fit {
  if (!card) return "ok";
  if (PALETTE[card.undertone].some((c) => c.name === name)) return "great";
  if (["off-white", "black", "teal", "wine"].includes(name)) return "ok";
  const other = (Object.keys(PALETTE) as Undertone[]).filter((u) => u !== card.undertone && u !== "neutral");
  return other.some((u) => PALETTE[u].some((c) => c.name === name)) && card.undertone !== "neutral" ? "less" : "ok";
}
export const METAL_FOR = (card: StyleCard | null) => (card ? METAL[card.undertone] : "gold");
