// My Diary, Step 1: the guided page. Which shapes a person writes, in which rows, and how each one is stored.
// Plan: docs/DIARY_PLAN.md section 5. Quick set = 130 shapes (58 Hindi + 72 English).
//
// A "key" is the name of one stored shape. Letters use themselves as the key ("क", "a").
// Marks (matras and signs) can't be written alone on plain paper in the right place, so the person writes them on a
// carrier letter ("कु") and DILO keeps only the mark (section 5.2). `zone` says where the mark sits:
//   post   after the letter (ा ी)            pre   before the letter (ि)
//   top    above the top line (े ै ं ँ reph)  bottom below the letter (ु ू ृ ् and the rakar caret)
//   stem   on the letter's vertical bar (the rakar stroke in प्र)

export type Script = "deva" | "latn";
export type Zone = "post" | "pre" | "top" | "bottom" | "stem";
export type Item = { key: string; show: string; script: Script; carrier?: string; zone?: Zone };

const deva = (keys: string) => keys.split(" ").map((k): Item => ({ key: k, show: k, script: "deva" }));
const latn = (keys: string) => keys.split(" ").map((k): Item => ({ key: k, show: k, script: "latn" }));
const mark = (key: string, show: string, zone: Zone, carrier = "क"): Item => ({ key, show, script: "deva", carrier, zone });

export const REPH = "reph", RAKAR = "rakar", RAKAR_LOW = "rakar-low", DOT = "dot";

/** The rows of the guided page, in the order they are written. At most 10 shapes a row. (Plan: rakar on प, whose
 * lower left is empty, so the stroke can be cut out cleanly.) */
export const HINDI_ROWS: Item[][] = [
  deva("अ इ ई उ ऊ ए क्ष त्र ज्ञ श्र"),
  deva("क ख ग घ च छ ज झ ट ठ"),
  deva("ड ढ ण त थ द ध न प फ"),
  deva("ब भ म य र ल व श ष स"),
  [mark("ा", "का", "post"), mark("ि", "कि", "pre"), mark("ी", "की", "post"), mark("ु", "कु", "bottom"), mark("ू", "कू", "bottom"),
    mark("ृ", "कृ", "bottom"), mark("े", "के", "top"), mark("ै", "कै", "top"), ...deva("रु रू")],
  [...deva("ह"), mark("ं", "कं", "top"), mark("ँ", "कँ", "top"), mark("्", "क्", "bottom"), mark(REPH, "र्क", "top"),
    mark(RAKAR, "प्र", "stem", "प"), mark(RAKAR_LOW, "ट्र", "bottom", "ट"), ...deva("।")],
];

// 8 rows of 9. Every row has enough letters that sit on the line, so the line can be measured (not "( )" alone).
export const ENGLISH_ROWS: Item[][] = [
  latn("a b c d e f g h i"),
  latn("j k l m n o p q r"),
  latn("s t u v w x y z ."),
  latn("A B C D E F G H I"),
  latn("J K L M N O P Q R"),
  latn("S T U V W X Y Z ,"),
  latn("0 1 2 3 4 5 6 7 ("),
  latn(`8 9 ! ? " ' : - )`),
];

/** Shapes that don't sit on the writing line (they hang below it or float above it). The line is measured without them. */
export const OFF_LINE = new Set([..."gjpqyQ,()\"'-", "ु", "ू", "ृ", "्", RAKAR_LOW]);

/** Shapes of the full set that can be added later, one at a time with a finger (section 5.5). */
export const LATER: Item[] = [...deva("ऋ ङ ञ द्य द्ध द्व ट्ट ड्ड ह्म ह्य ० १ २ ३ ४ ५ ६ ७ ८ ९"), ...latn("; / & % @ ₹ + = # *")];

export type Choice = "deva" | "latn" | "both";
export const rowsFor = (c: Choice): Item[][] => (c === "deva" ? HINDI_ROWS : c === "latn" ? ENGLISH_ROWS : [...HINDI_ROWS, ...ENGLISH_ROWS]);

/** Shapes DILO makes from other shapes (shown in the review as "made by DILO"). */
export const DERIVED: Record<string, string> = { [DOT]: "ं", "ॅ": "ँ" };

/** Special joined letters written as one shape. */
export const CONJUNCTS = ["क्ष", "त्र", "ज्ञ", "श्र", "द्य", "द्ध", "द्व", "ट्ट", "ड्ड", "ह्म", "ह्य"];

/** What to show a person for a key (marks shown on their carrier, e.g. "कु"). */
export function labelOf(key: string): string {
  for (const row of [...HINDI_ROWS, ...ENGLISH_ROWS]) for (const it of row) if (it.key === key) return it.show;
  if (key === DOT) return "़";
  return key;
}

export const itemFor = (key: string): Item | undefined =>
  [...HINDI_ROWS.flat(), ...ENGLISH_ROWS.flat(), ...LATER].find((i) => i.key === key)
  ?? (/[\u0900-\u097F]/.test(key) ? { key, show: key, script: "deva" } : key.length === 1 ? { key, show: key, script: "latn" } : undefined);
