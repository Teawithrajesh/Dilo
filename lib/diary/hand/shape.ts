import { CONJUNCTS, DOT, RAKAR, RAKAR_LOW, REPH } from "./sheet";

// My Diary, Step 1: text → clusters → which shapes go where (DIARY_PLAN.md 5.5).
// DILO's own rules, not Intl.Segmenter (browsers disagree about clusters like "क्ष").
// Plain text is the only source: these functions never change, drop or guess a letter. Anything they can't build
// from the person's shapes is listed in `missing`, and the renderer then writes that whole word in the fallback font.

export type Cluster = { text: string; kind: "deva" | "plain" | "space" | "newline" };

const cp = (s: string) => s.codePointAt(0) ?? 0;
const inR = (c: number, a: number, b: number) => c >= a && c <= b;
export const isCons = (c: number) => inR(c, 0x915, 0x939) || inR(c, 0x958, 0x95f) || inR(c, 0x978, 0x97f);
const isVowel = (c: number) => inR(c, 0x904, 0x914) || inR(c, 0x960, 0x961) || inR(c, 0x972, 0x977);
const isMatra = (c: number) => inR(c, 0x93a, 0x93b) || inR(c, 0x93e, 0x94c) || inR(c, 0x94e, 0x94f) || inR(c, 0x955, 0x957) || inR(c, 0x962, 0x963);
const isBindu = (c: number) => inR(c, 0x900, 0x903);
const NUKTA = 0x93c, VIRAMA = 0x94d, ZWNJ = 0x200c, ZWJ = 0x200d;
const isCombining = (ch: string) => /\p{M}/u.test(ch);

/** Splits text into clusters. Precomposed letters (क़ as one code point) are split into letter + nukta first. */
export function clusters(text: string): Cluster[] {
  // A handwritten quote mark is one shape, so phone keyboards' curly quotes use it too.
  const s = Array.from(text.replace(/\r\n?/g, "\n").replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").normalize("NFD"));
  const out: Cluster[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i], c = cp(ch);
    if (ch === "\n") { out.push({ text: ch, kind: "newline" }); i++; continue; }
    if (/\s/u.test(ch)) { out.push({ text: ch, kind: "space" }); i++; continue; }
    let j = i + 1;
    if (isCons(c)) {
      for (;;) {
        if (cp(s[j] ?? "") === NUKTA) j++;
        if (cp(s[j] ?? "") !== VIRAMA) break;
        j++;
        if ([ZWJ, ZWNJ].includes(cp(s[j] ?? ""))) j++;
        if (!isCons(cp(s[j] ?? ""))) break;
        j++;
      }
    } else if (isVowel(c)) {
      if (cp(s[j] ?? "") === NUKTA) j++;
    } else if (!(isMatra(c) || isBindu(c) || c === NUKTA || c === VIRAMA)) {
      // Not Devanagari: one character, with any accents that belong to it.
      while (j < s.length && isCombining(s[j]) && !inR(cp(s[j]), 0x900, 0x97f)) j++;
      out.push({ text: s.slice(i, j).join(""), kind: "plain" });
      i = j;
      continue;
    }
    if (isCons(c) || isVowel(c)) {
      while (j < s.length && (isMatra(cp(s[j])) || cp(s[j]) === NUKTA)) j++;
      while (j < s.length && isBindu(cp(s[j]))) j++;
    }
    out.push({ text: s.slice(i, j).join(""), kind: "deva" });
    i = j;
  }
  return out;
}

/** Words = runs of clusters between spaces (newlines are their own entry). */
export function words(text: string): Cluster[][] {
  const res: Cluster[][] = [];
  let cur: Cluster[] = [];
  for (const c of clusters(text)) {
    if (c.kind === "space" || c.kind === "newline") {
      if (cur.length) res.push(cur);
      cur = [];
      if (c.kind === "newline") res.push([c]);
    } else cur.push(c);
  }
  if (cur.length) res.push(cur);
  return res;
}

export type Unit = { key: string; form: "full" | "half" | "halant"; nukta: boolean };
export type Shaped = {
  text: string; deva: boolean; units: Unit[]; reph: boolean; rakar: string | null;
  pre: string | null; post: string[]; top: string[]; bottom: string[]; visarga: boolean; missing: string[];
};
/** What the renderer knows about the person's shapes. */
export type Info = { has: (key: string) => boolean; stem: (key: string) => boolean };

/** Letters without a full vertical bar (a fixed list, the same for everyone): rakar is a caret below them (ट्र),
 * and they have no half form made by removing the bar. */
export const STEMLESS = new Set([..."टठडढदहङछर", ..."अइईउऊएऋ"]);
const STEM_CONJ = new Set(["क्ष", "त्र", "ज्ञ", "श्र", "द्य", "ह्य"]);
export const hasStem = (key: string) => (Array.from(key).length === 1 ? isCons(cp(key)) && !STEMLESS.has(key) : STEM_CONJ.has(key));

/** These letters have no half form; they keep a visible halant (द्‌य), a correct way of writing them. */
const NO_HALF = new Set(["ट", "ठ", "ड", "ढ", "द", "ह", "ङ", "छ", "क", "फ", "र"]);
const VOWEL_PARTS: Record<string, { base: string; post?: string; top?: string }> = {
  "आ": { base: "अ", post: "ा" }, "ओ": { base: "अ", post: "ा", top: "े" }, "औ": { base: "अ", post: "ा", top: "ै" },
  "ऑ": { base: "अ", post: "ा", top: "ॅ" }, "ऐ": { base: "ए", top: "े" },
};

export function shapeCluster(c: Cluster, info: Info): Shaped {
  const res: Shaped = { text: c.text, deva: c.kind === "deva", units: [], reph: false, rakar: null, pre: null, post: [], top: [], bottom: [], visarga: false, missing: [] };
  const need = new Set<string>();
  const s = Array.from(c.text);
  if (c.kind !== "deva") {
    if (c.text === "॥" && info.has("।")) res.units.push({ key: "।", form: "full", nukta: false }, { key: "।", form: "full", nukta: false });
    else res.units.push({ key: c.text, form: "full", nukta: false });
  } else {
    let i = 0;
    const first = cp(s[0]);
    if (isCons(first)) {
      const cons: { c: string; nukta: boolean; dead: boolean; keep?: boolean }[] = [];
      while (i < s.length && isCons(cp(s[i]))) {
        const u: { c: string; nukta: boolean; dead: boolean; keep?: boolean } = { c: s[i], nukta: false, dead: false };
        i++;
        if (cp(s[i] ?? "") === NUKTA) { u.nukta = true; i++; }
        if (cp(s[i] ?? "") === VIRAMA) { u.dead = true; i++; }
        if (cp(s[i] ?? "") === ZWNJ) u.keep = true;
        if ([ZWJ, ZWNJ].includes(cp(s[i] ?? ""))) i++;
        cons.push(u);
      }
      if (cons.length >= 2 && cons[0].c === "र" && !cons[0].nukta && cons[0].dead) { res.reph = true; cons.shift(); }
      const units: (Unit & { dead: boolean; keep?: boolean })[] = [];
      for (let k = 0; k < cons.length; k++) {
        const a = cons[k], b = cons[k + 1];
        const conj = b && a.dead && !a.nukta && !a.keep ? `${a.c}्${b.c}` : "";
        if (conj && CONJUNCTS.includes(conj) && info.has(conj)) { units.push({ key: conj, form: "full", nukta: b.nukta, dead: b.dead, keep: b.keep }); k++; }
        else units.push({ key: a.c, form: "full", nukta: a.nukta, dead: a.dead, keep: a.keep });
      }
      const last = units[units.length - 1];
      if (units.length >= 2 && last.key === "र" && !last.nukta && units[units.length - 2].dead) {
        units.pop();
        const base = units[units.length - 1];
        base.dead = last.dead;
        res.rakar = info.stem(base.key) ? RAKAR : RAKAR_LOW;
      }
      units.forEach((u, k) => {
        if (!u.dead) return;
        const lastOne = k === units.length - 1;
        u.form = !lastOne && !u.keep && !NO_HALF.has(u.key) && !CONJUNCTS.includes(u.key) && info.stem(u.key) ? "half" : "halant";
      });
      res.units = units.map(({ key, form, nukta }) => ({ key, form, nukta }));
    } else if (isVowel(first)) {
      i = 1;
      let nukta = false;
      if (cp(s[i] ?? "") === NUKTA) { nukta = true; i++; }
      const parts = VOWEL_PARTS[s[0]];
      if (parts && !info.has(s[0])) {
        res.units.push({ key: parts.base, form: "full", nukta });
        if (parts.post) res.post.push(parts.post);
        if (parts.top) res.top.push(parts.top);
      } else res.units.push({ key: s[0], form: "full", nukta });
    } else {
      // A mark with no letter before it: keep it as it is (it is drawn in the fallback font).
      need.add(c.text);
      i = s.length;
    }
    for (; i < s.length; i++) {
      const m = s[i];
      if (m === "ि") res.pre = m;
      else if (m === "ा" || m === "ी") res.post.push(m);
      else if (m === "ो") { res.post.push("ा"); res.top.push("े"); }
      else if (m === "ौ") { res.post.push("ा"); res.top.push("ै"); }
      else if (m === "ॉ") { res.post.push("ा"); res.top.push("ॅ"); }
      else if (m === "े" || m === "ै" || m === "ॅ" || m === "ं" || m === "ँ") res.top.push(m);
      else if (m === "ु" || m === "ू" || m === "ृ") {
        const u = res.units;
        const ru = `र${m}`;
        if (u.length === 1 && u[0].key === "र" && !u[0].nukta && (ru === "रु" || ru === "रू") && info.has(ru)) u[0].key = ru;
        else res.bottom.push(m);
      } else if (m === "ः") res.visarga = true;
      else if (cp(m) === NUKTA && res.units.length) res.units[res.units.length - 1].nukta = true;
      else need.add(m);
    }
  }
  for (const u of res.units) {
    need.add(u.key);
    if (u.nukta) need.add(DOT);
    if (u.form === "halant") need.add("्");
  }
  if (res.reph) need.add(REPH);
  if (res.rakar) need.add(res.rakar);
  if (res.pre) need.add(res.pre);
  [...res.post, ...res.top, ...res.bottom].forEach((k) => need.add(k));
  if (res.visarga) need.add(DOT);
  res.missing = [...need].filter((k) => !info.has(k));
  return res;
}
