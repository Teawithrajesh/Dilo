# DILO My Diary · मेरी डायरी — Step 0: audit, plan and decisions (26 Dec 2026)

Step 0 is a plan only. No app code, no migration and no new dependency are part of it. Nothing is built until the
founder approves this plan. Then each step has its own branch and PR.

The brief was checked against the repo on 26 Dec 2026. It still matches: `main` is at `3fa629d` (PR #120 merged), the
last migration is `0021_site_visitors`, and the last founder decision is T28. The founder's decisions from the brief
are recorded as **T29** in `DILO_decisions.md`. The questions he still has to answer are in section 15.

> **Change of direction (26 Dec 2026, founder).** The own-handwriting feature is **cancelled**: "खुद की राइटिंग वाला
> काम कैंसिल करो". People would find it a headache, and their writing would never match the cut-out letters. New
> direction: **the person speaks, and the exact words in the language they speak (Hindi or English first) are printed on
> a stylish diary page in a good-looking handwriting-style font, with one photo per page.** The photo can stay as it is
> or become a **coloured sketch or a black-and-white sketch** (the person chooses). The date is marked automatically the
> day writing starts. The DILO logo and "dilowish.com" are on the cover and on every page. Speech: Basic uses the
> phone's own speech, Premium uses AI transcription (as before). The handwriting proof (Step 1, PR #122) was closed
> without merging; its branch `diary-step1` is kept for the record. Section 5 is kept below only as history.
> **First a preview for the founder to try** (a claude.ai link, demo only, nothing uploaded); only after his OK does it
> get built into dilowish.com as the new Step 1. The text below this box is the original Step 0 plan; where it talks
> about handwriting, this box wins.

Short version (original Step 0 plan; the handwriting parts are cancelled, see the box above):

- **The hard part is the handwriting.** Learning any handwriting from a random page needs a trained AI model, and DILO
  doesn't have one. Version 1 uses a **guided page** instead: the person copies short rows of letters onto plain paper
  and takes one photo. DILO cuts the letters out on the phone, the person checks every letter, and DILO then draws the
  spoken words with those letters.
- **Step 1 is a go / no-go test.** If the founder's own page doesn't look like his writing, or a test line comes out
  wrong, we stop and look at other options before building anything else.
- The quick letter set is **130 shapes, about 7 minutes of writing** for Hindi and English together (about 4 minutes
  for one script). The full set adds **114 shapes, about 6 minutes more**, any time later.
- Steps 0 to 5 cost ₹0. Payments and AI speech come only in Step 6, after the founder chooses the payment method (T7),
  a lawyer approves the membership terms, and the costs are approved.

---

## 1. Audit of the current repository

| Area | What exists today (checked in the code) | What the diary does with it |
|---|---|---|
| Hosting | `next.config.ts`: `output: "export"`, `trailingSlash: true`. Cloudflare serves static files. There are no API routes, server actions or middleware. | Server rules are Postgres functions and RLS only. Ids go in the query string (`/diary/write/?id=…`), as in the business editor. |
| Two builds | `scripts/build-all.mjs` makes `preview/` (demo, on the phone, no Supabase) and `site/` (dilowish.com, live). | The diary works in both. In the preview it keeps everything on the device with a demo name. On the live site it needs sign-in. |
| Sign-in and database | `lib/auth.ts`: `getSession`, `db`, `rpc`, `storageFetch` (uploads with the person's own token), `signOut` (clears only the session). | Reused as is. Signing out must also remove the diary from the phone (section 7.6). That needs new code; `signOut` itself stays the same. |
| Private documents in the account | Migration 0020 and `lib/biz/cloud.ts`, `lib/biz/store.ts`: one private row per document, writes only through `security definer` functions using `auth.uid()`, revision + change time, newer wins, the other phone's version is kept as a copy, tombstones (wiped at once, removed after 180 days), the open document is never replaced under the person's fingers. Database test: `supabase/tests/80_business_0020.sql`. | The diary migration copies this pattern exactly (section 8). |
| Photos on the phone | `lib/biz/media.ts`: IndexedDB `dilo-biz`, key = content hash; if IndexedDB is blocked, photos stay for this visit only and the app says so. | The diary gets its own database per account (`dilo-diary-<user id>`), so a second account on the same phone sees nothing. |
| Making photos small | `lib/image.ts` `compressPhoto(file, maxSide = 1280, max = 200 KB, target = 150 KB)`: JPEG, never enlarges, redrawing on a canvas drops EXIF (location). **If 8 rounds can't reach `max`, it still returns its best try.** `lib/biz/photo.ts`: `decode`, WebP where possible, `hashBlob`. | The diary calls `compressPhoto(file, 1600, 250 KB, 200 KB)` without changing the defaults, then checks the result itself and refuses anything above 250 KB with a clear message. The bucket refuses it too. |
| Page turning | `components/invite/book/book.tsx`: `useBook` (buttons, swipe over 50 px, arrow keys), `reducedMotion()`; `book.css`. | `useBook` is reused for the reading view. The 3D cover opening is new CSS. |
| PDF | `lib/biz/export.ts` `pdf()`: one page holding one JPEG. | Stays unchanged. The book download needs a new multi-page, vector PDF writer (Step 5). |
| Date | `lib/calendar.ts` `todayIso()`: uses `getFullYear / getMonth / getDate`, so it is the phone's local date. Correct in India before 5:30 am. | Reused for the entry date. `toISOString()` is never used for a date. |
| Lines | `lib/dreamLines.ts`: Hindi + English pairs, `lineFor(kind, seed)`. | `lib/diary/lines.ts` uses the same shape and the same seeded pick. |
| App frame | `components/app/AppShell.tsx`: 5 bottom tabs (Home, Communities, Daily, Notifications, Profile). `components/dreamlive/DreamShell.tsx`: a module with its own frame. | No sixth tab. A "मेरी डायरी · My Diary" card on Home opens the diary's own frame, like DreamLive. |
| Search | `lib/seo.ts`: `PUBLIC_PAGES` lists 7 public pages. Everything else keeps the root "noindex". | `/diary/` is never added to `PUBLIC_PAGES`. `/terms/` and `/refund/` (Step 4) are a separate decision (section 11). |
| Fonts | Self-hosted through `@fontsource` packages (Noto Sans Devanagari, Cormorant, Cinzel, Great Vibes and others). | The fallback handwriting font would be `@fontsource/kalam` (new dependency, asked for in Step 1; section 5.6). |
| Account deletion | There is **no "delete my account" button**. The privacy page says people can ask DILO. Deleting a user in the Supabase dashboard removes their table rows (`on delete cascade`), but **not their files in Storage**. | "Delete my diary" (Step 4) removes the files through the Storage API first. The founder's account-deletion checklist gets a storage step (section 12, risk 9). |
| Tests | Playwright on phone + desktop (881 passed on 25 Dec), `test:contrast`, `test:secrets`, `test:db` (each migration's own SQL test, in both orders). Supabase is always faked in Playwright. | New `tests/diary-*.spec.ts` and one `supabase/tests/` file per new migration. |

### Photo buckets today (for the shared 10-photo lock, Step 4A)

| Bucket | Size limit | Folders | Count limit today | How it is counted |
|---|---|---|---|---|
| `photos` (0005) | 200 KB | `<uid>/…` own photos, `c/<community>/…`, `e/<celebration>/…` | none | — |
| `invite-media` (0007) | 200 KB | `<uid>/<invitation>/…` (checked by `invite_media_access`) | 60 per invitation | in `invitation_add_media` |
| `dreamlive-media` (0017, 0018) | 250 KB | `<uid>/…` | 20 per person (decision 11a) | `dl_media_room()`, by folder name |
| `dreamlive-wall` (0019) | 300 KB | `<uid>/…` | 24 files | app-made wallpapers: **not counted** by the lock |
| `biz-media` (0020) | 200 KB | `<uid>/<hash>` | 20 per person (T27) | `biz_media_room()`, by folder name |

All the existing "room" checks count by folder with a plain `count(*)`. Two uploads at the same moment can both pass.
Community and celebration photos don't sit in the uploader's folder, so a folder count can't see them. Step 4A
replaces these checks with one function that counts by the uploader (`storage.objects.owner_id`) under a per-user lock
(section 8.1).

---

## 2. Overlap with other modules

- **DreamLive step 8, "Manifestation tools (affirmations, gratitude, reflection, planner)"** (`docs/DREAMLIVE_PLAN.md`,
  T23: the Manifestation plan from branch `manifest-audit` was folded into DreamLive). A gratitude journal is a diary.
  **Recommendation:** have one place for writing, My Diary. When DreamLive step 8 is built, its gratitude and
  reflection prompts open a diary page (marked with a small "gratitude" label) instead of a second journal with its
  own storage. DreamLive keeps the vision board and the affirmations. We decide this in detail when step 8 comes.
- **The word "dream"** already means a community Dream Wish (money rules T1). The diary is private and personal; its
  screens never use "dream" or "wish" wording.
- **One major module at a time.** DreamLive steps 1–7 are built and step 8 has not started. If the founder approves
  this plan, the diary becomes the active module and DreamLive step 8 waits.
- **The 10-photo lock touches every module that has photos** (community, celebration, invitations, business
  invitations, DreamLive). That is why it is its own step (4A) with its own PR and migration.
- **Payments:** the diary Premium membership is a DILO product, like the paid invitations. Decision 3 (DILO never
  touches money for gifts and wishes) does not change. T7 (payment method) is still open, so **no payment screen or
  payment code** is written before Step 6.

---

## 3. What version 1 contains

| # | Requirement | Step | How |
|---|---|---|---|
| R1 | Speak, and the diary writes it | 3 | Browser speech (free) with a typing fallback (section 6) |
| R2 | ~~Learn the handwriting from a photographed page~~ **Cancelled 26 Dec 2026** (founder) | — | — |
| R3 | Spoken words appear exactly, in the language spoken, in a good handwriting-style font (26 Dec 2026) | 1 | Hindi + English first; the person can choose from a few fonts that suit both scripts (font choice after the preview) |
| R4 | A photo with the text below | 1 | **One photo per page** (founder, 26 Dec 2026), pasted-print look, ≤ 200 KB |
| R5 | Premium look, name on the diary | 2 | Closed hardcover, foil-style name |
| R6 | Choose the cover and the inside pages | 2 | Cover step in setup + "डायरी का लुक · Diary look" |
| R7 | Closed hard cover, opens, page by page | 2 | 3D opening, `useBook`, one page on phones, a spread on wide screens |
| R8 | Date added automatically | 2 | Local date when the page is **started** (section 7.3) |
| R9 | Lines about the person | 2 | 60+ original lines, from the name and up to 3 chosen words |
| R10 | Saved and printable | 4, 5 | Account sync; print-ready PDFs (Premium) |
| R11 | Only in the person's own login | 2, 4 | Sign-in on the live site, RLS owner-only |
| R12 | Optional lock; share chosen pages | 4, 5 | 6-digit PIN on the phone; share one page as a picture |
| R13 | Its own space inside DILO | 2 | `/diary/` with its own frame, a card on Home |
| R14 | Basic (free) and Premium (membership), the only charge | 6 | One plan config used by the app and the database |
| R15 | Free: phone speech. Premium: AI transcription | 3, 6 | One speech interface, two engines |
| R16 | 10 photos in all of DILO for a free account | 4A | `photo_room()` on every counted bucket |
| R17 | Every photo made small automatically, 200–250 KB | 2 | `compressPhoto` with the diary sizes |
| R18 | Print book = download, Premium only | 5 | Made on the phone, never uploaded |
| R19 | Terms finished with the feature | 4, 6 | Drafts for the lawyer; general terms in Step 4, membership terms in Step 6 |
| R20 | Turn the page's photo into a sketch: **coloured or black-and-white**, the person chooses (founder, 26 Dec 2026) | 1 | Made on the phone, the original is kept, switch back any time (section 7.2a) |
| R21 | DILO logo and "dilowish.com" on the cover and on every page; stylish inside pages (founder, 26 Dec 2026) | 1 | Logo very small, in a corner next to "dilowish.com" (cover: bottom-right; pages: footer), never in the middle; the owner's name is the hero of the cover. 3 page designs to start |

Not in version 1: entries for a past day (unless the founder wants it, Q3), public share links, more than one photo
per entry, video, voice recordings, an Android app version, and printing or shipping by DILO.

---

## 4. Architecture

```
app/diary/                 closed book, opening, reading (one page / spread), jump to a date, search (Step 5)
app/diary/setup/           name → cover → inside look → words about me → handwriting
app/diary/write/?id=       today's page: photo, speak or type, live handwriting, done
app/diary/settings/        Diary look, handwriting (add or fix letters), PIN, lines on/off, delete my diary
app/diary/hand-test/       Step 1 only: hidden demo page for the handwriting proof (noindex, not linked)
components/diary/*         Cover, Book, Page, LookPicker, HandReview, SpeakBar, PhotoPrint, PinGate
lib/diary/types.ts         Entry, Book, HandSet, Look
lib/diary/store.ts         phone copy (IndexedDB per account), drafts
lib/diary/cloud.ts         account copy (Step 4), the 0020 pattern
lib/diary/media.ts         photos on the phone
lib/diary/speech.ts        one interface, browser engine (Step 3), AI engine (Step 6)
lib/diary/layout.ts        text → pages → positioned shapes (one engine for screen and PDF)
lib/diary/lines.ts         motivational lines
lib/diary/book.ts          multi-page PDF writer (Step 5)
lib/diary/hand/*           capture, cleaning, cutting out, tracing, shaping, drawing
lib/plans.ts               Basic / Premium limits, the same numbers the database uses (Step 4A)
```

- **The phone copy is always written first**, so the diary works offline. The account copy follows on the live site.
- **The screen page is an A5 page.** The reading view shows a real A5 page scaled to fit the screen, so page breaks on
  the phone, on a computer and in the PDF are identical.
- **Plain text is the only source.** Handwriting is always drawn from the text and never saved as a picture. A screen
  reader reads the text (it sits in the page as real, visually hidden text).
- Heavy work (cleaning the photo, cutting out letters, tracing) runs in a Web Worker so the screen never freezes.

---

## 5. Handwriting (`lib/diary/hand/`): CANCELLED 26 Dec 2026 (kept as history)

> The founder cancelled this feature on 26 Dec 2026 after Step 1 was built (PR #122, closed without merging; branch
> `diary-step1` kept). Nothing in this section will be built. The approved font dependency `@fontsource/kalam` stays,
> now as one of the diary fonts.

### 5.1 What we promise, honestly

- To the person: "Write one page, take one photo. DILO learns the shapes of your letters." Never "AI", and never "an
  exact copy of your handwriting".
- It is **their own letters, placed by rules**. Joined-up English (cursive) is not copied in version 1; each letter is
  drawn on its own, with small natural changes. Hindi words get one continuous top line (shirorekha), as people write.
- Before capture the person ticks **"यह मेरी अपनी लिखावट है · This is my own handwriting."** DILO never asks for a
  signature, and there is no tool that writes text in someone's handwriting outside their own diary.

### 5.2 Capture

**Way A: photo of a guided page (main way).**
- The app shows short rows to copy, for example `क ख ग घ च छ ज झ ट ठ`, one row at a time, with "leave a finger's gap
  between letters".
- Plain white paper is enough. People with a printer can print an optional A4 sheet with boxes and 4 corner marks:
  easier to cut out, so it is recommended when possible.
- **Steps on the phone, in a Web Worker:**
  1. Make the photo smaller (longest side 2400 px).
  2. Find the paper: the largest bright four-sided shape, or the 4 corner marks on the printed sheet.
  3. Straighten the perspective.
  4. Even out shadows by dividing by a heavily blurred copy of the page.
  5. Separate ink from paper with a local threshold.
  6. Remove ruled lines: long, thin, straight lines. Blue and red lines also go by colour.
  7. Find the rows of writing, then the gaps between letters. Parts that are close together (a dot, a matra) stay with
     their letter.
  8. Check every row has exactly the expected number of letters, and match each letter to its label in order.
  9. Trace each letter into a smooth vector outline (own code: contour tracing, simplification, curves), so print is
     sharp at any size.
  10. Measure baseline, height and, for Hindi, the top line and the stem position.
- **Bad photo checks, with plain words:** blurred ("Hold the phone still and tap to focus"), too dark ("Go near a
  window or turn on a light"), page cut off ("Fit the whole page in the photo"), wrong count in a row ("Row 3 has 9
  letters, we expected 10. Write that row again or fix it on the next screen").
- **The original photo is freed from memory after the review** and never uploaded.

**Way B: finger or stylus on the screen.** One letter at a time in a large box. For people without paper, and to fix,
add or redo a single letter at any time.

**Review screen (required):** every captured letter next to its label, large enough to judge. Redo (camera or
finger), swap with a neighbour, or delete. Shapes DILO derived itself (half forms, section 5.5) are shown too, marked
"made by DILO", and can be replaced. Nothing is saved until the person taps "These are my letters".

### 5.3 How a letter set is stored

```
HandSet { v: 1, scripts: ["deva","latn"], pen: 85, slant: 0, made: "2026-12-26",
          glyphs: [ { k: "क", n: 0, d: "120 40 6 -3 …;…", adv: 610, box: [x0,y0,x1,y1], head: [y,x0,x1], stem: 540,
                      br: 590, src: "photo" }, … ] }
```

- `k` = label, `n` = variant number (0, 1, 2), `d` = outline in units of 1/1000 of the letter height (whole numbers;
  each loop is a start point and small steps, loops split by `;`, drawn as smooth curves), `head` = the top line's
  height and ends for Hindi letters, `stem` = where the vertical bar is, `br` = right edge of the body (where `ा`
  joins), `pen` = pen width in the same units. Marks also keep their zone (`z`) and anchor (`ax`). `src` says where a
  shape came from: `photo`, `finger` or `dilo` (made by DILO).
- (Step 1 code, 26 Dec 2026: this is the real format, `lib/diary/hand/types.ts`.)
- Size: about 300 to 600 bytes per shape after simplification. The full set of 244 shapes is roughly 75–150 KB; the
  database limit is 400 KB.
- The set lives in the account (Step 4), private like the entries. It is not a photo, so the photo lock doesn't count it.

### 5.4 Drawing (rendering)

- `layout.ts` turns text into lines and pages from the shapes' widths, then into a list of placed shapes.
- Two outputs from that one list: the screen (SVG/canvas) and the PDF (vector paths). So page breaks always match.
- **Variation is seeded from the entry id** (a small fixed random-number generator, the seed made from the entry id and
  the position). The same page looks exactly the same every time, on every phone and in print. Changes are small and
  limited: slant ±2°, size ±3%, baseline ±1.5%, spacing ±4%, and one of up to 3 variants for common letters.
- **Never drop, swap or guess a letter.** If a shape is missing, that **whole word** is drawn in the fallback
  handwriting font (Kalam, section 5.6), and the page says "3 letters missing · add them". Tapping it opens Way B for
  exactly those letters.
- Hindi: one continuous top line across the word, in the person's own pen width, with a tiny wobble.

### 5.5 Hindi and English shapes (both first-class)

**Splitting text.** Text is split into Hindi syllables (orthographic clusters) with DILO's own rules, not with code
points and not only with `Intl.Segmenter`. Browsers disagree there: newer ones keep `क्ष` as one cluster (Unicode 15.1
rule GB9c), older ones split it. Precomposed nukta letters (`क़`, `ड़` as one code point) are first split into
letter + nukta.

**Building a cluster** (in this order):
1. A special conjunct written by the person (`क्ष`, `त्र`, `ज्ञ`, `श्र`, and from the full set `द्य`, `द्ध`, `द्व`,
   `ट्ट`, `ड्ड`, `ह्म`, `ह्य`) is used as one shape.
2. `र्` at the start of a cluster → reph, drawn above the end of the cluster.
3. Consonant + `्` + consonant → the half form of the first one (written in the full set, otherwise derived by removing
   its stem and shown in review). Letters without a half form (`ट ठ ड ढ द ह ङ छ`) get the visible halant sign
   (`द्‌य`), a correct way of writing it, until the person adds the special shape.
4. Consonant + `्र` → rakar: a small slanted stroke on the stem (`प्र`, `क्र`) or a caret below (`ट्र`, `ड्र`).
5. Nukta below. `ि` is drawn **before** the whole cluster, with its hook stretched over it. `ा ी ो ौ` after;
   `े ै ॅ` above; `ु ू ृ` below, except `रु` and `रू`, which are their own shapes.
6. `ं ँ` above the top line; `ः` after.

**The shape list** (counts from these rules; writing time measured at about 3 seconds per shape on a guided page):

| Group | Quick set (Step 1) | Added in the full set (any time later) |
|---|---|---|
| Hindi vowels | `अ इ ई उ ऊ ए` = 6 (`आ ओ औ ऑ ऐ` are built from these) | `ऋ` = 1 |
| Hindi consonants | `क ख ग घ च छ ज झ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह` = 31 | `ङ ञ` = 2 |
| Special conjuncts | `क्ष त्र ज्ञ श्र` = 4 | `द्य द्ध द्व ट्ट ड्ड ह्म ह्य` = 7 |
| Matras | `ा ि ी ु ू ृ े ै` + `रु रू` = 10 (`ो ौ ॉ` built from these) | — |
| Signs | dot (`ं` and nukta), chandra (`ँ ॅ`), halant `्`, danda `।`, reph, rakar on a stem, rakar below = 7 (`ः` = two dots, `॥` = two dandas) | — |
| Hindi digits | — (drawn in the fallback font until added) | `० १ २ ३ ४ ५ ६ ७ ८ ९` = 10 |
| Half forms | — (derived by DILO, shown in review) | written by hand: `क् ख् ग् घ् च् ज् झ् ञ् ण् त् थ् ध् न् प् फ् ब् भ् म् य् ल् व् श् ष् स्` = 24 |
| Extra variants (Hindi) | — | 2 more of `क र न म त स ल ह य व प ग द ा ि े` = 32 |
| English letters | `a–z` 26 + `A–Z` 26 = 52 | — |
| Digits and punctuation | `0–9` 10 + `. , ! ? " ' : - ( )` 10 = 20 | `; / & % @ ₹ + = # *` = 10 |
| Extra variants (English) | — | 2 more of `e t a o i n s r h l d c u m` = 28 |
| **Total** | **130 shapes ≈ 6½–7 minutes** | **+114 shapes ≈ 6 minutes** (244 in all) |

- The full set (about 12–13 minutes) is over the 10-minute target, so **the quick set comes first** and the rest can be
  added later from settings, a few rows at a time.
- Someone who writes only Hindi: 58 Hindi shapes + 20 digits and punctuation = 78 shapes, **about 4 minutes**. Only
  English: 72 shapes, **about 3½ minutes**. Setup asks "आप ज़्यादातर किसमें लिखते हैं? · Hindi / English / दोनों".
- These are planning numbers. Step 1 measures the real time on the founder's own page.

**The required test lines with the quick set.** Each one must come out complete and in order (clusters in = clusters
out):

| Line | Shapes and rules it needs | Quick set |
|---|---|---|
| `श्री कृष्ण की प्रार्थना` | `श्र` + `ी`, `ृ` below, half `ष` + `ण`, rakar `प्र`, reph on `थ` | ✓ |
| `क्षमा, ज्ञान और विद्या` | `क्ष`, `ज्ञ`, `औ` built, `ि` before `व`, `द्य` | ✓ (`द्य` as `द्‌य` until added) |
| `ट्रेन में बड़ी भीड़ थी` | rakar below `ट`, `े`, `ं`, `ड़` = `ड` + nukta | ✓ |
| `माँ ने कहा, "दुःख मत करो"` | `ँ`, `ः`, quotes, comma | ✓ |
| `स्कूल की छुट्टियाँ` | half `स`, `ू`, `छु`, `ट्ट` + `ि` before it, `याँ` | ✓ (`ट्ट` as `ट्‌ट` until added) |
| `पढ़ाई, हड़ताल, कर्म, धर्म, क्रम` | `ढ़`, `ई`, reph on `म`, rakar `क्र` | ✓ |
| `मैंने आज Office में presentation दी!` | `ै` + `ं`, capitals, `!` | ✓ |
| `26 दिसंबर २०२६, सुबह 11:45 बजे` | Latin and Hindi digits, `:` | `२०२६,` in the fallback font, "3 letters missing" (`२ ० ६`) |

### 5.6 The fallback font (new dependency, asked for in Step 1)

- **`@fontsource/kalam` 6.0.0**: licence **SIL OFL 1.1** (free, also for commercial use), unpacked package 746 KB (all
  weights and subsets). Only the Regular Devanagari + Latin files are loaded, and only when a word needs them. It covers
  both scripts, matches how DILO already self-hosts fonts, and needs no Google Fonts call.
- The PDF can't use the browser's font shaping, so in the print file a fallback word is drawn as a sharp 600 dpi
  picture of that word. Handwriting itself is always vector.

### 5.7 Go / no-go in Step 1

The founder writes the quick set on his own paper. The page stays only on his phone; nothing is uploaded or committed.
Go if **(a)** he says it looks like his writing and **(b)** all 8 test lines are complete and in order. If not, stop
and show the options with costs: more shapes per letter, joined English letters, the printed sheet only, or a paid
handwriting service (only with a cost estimate and approval).

### 5.8 Step 1 result (26 Dec 2026, branch `diary-step1`)

Built: the hidden page `/diary/hand-test/` (noindex, not linked, not in the sitemap) and `lib/diary/hand/`:
`sheet.ts` (guided rows), `shape.ts` (clusters and cluster rules), `image.ts` + `read.ts` (photo steps, in a Web Worker
through `worker.ts` / `client.ts`), `printsheet.ts` (optional A4 sheet with 4 corner squares), `trace.ts` + `letter.ts`
(outlines, top line, stem, marks), `layout.ts` + `svg.ts` (one placed-shape list; SVG now, PDF in Step 5), `store.ts`
(this phone only, `dilo-hand-v1`), `sample.ts` (a computer-drawn sample page in Kalam, for tests and the "Try a sample
page" button; never anyone's real writing).

- Guided rows as built: Hindi 6 rows (58 shapes; the stem rakar is written in `प्र`, the low one in `ट्र`; marks are
  written on `क`), English 8 rows of 9 (72 shapes).
- Measured on the sample pages (computer, Chromium): 58/58 Hindi and 72/72 English read in about 0.8–0.9 s a page,
  also from the printed sheet. Saved set with both scripts: 132 shapes ≈ 46 KB (≈ 350 bytes a shape). Not measured
  yet on a phone.
- The 8 test lines: complete and in order with the quick set; line 8 shows `२०२६,` in Kalam with "3 letters missing"
  and an "Add them" button that opens the finger pad for `२ ० ६`.
- Known limits: tested only on computer-drawn pages, so real handwriting is the open question (go / no-go); the low
  rakar (`ट्र`) came out faint on the sample; slant is not measured yet (0); one variant per letter in the quick set;
  if a phone can't start the Web Worker, the page reads the photo on the main screen (slower) and says so; Kalam loads
  when the test page opens (it is measured there).

---

## 6. Speaking (`lib/diary/speech.ts`, Step 3)

- One small interface: `start(lang)`, `stop()`, `onInterim(text)`, `onFinal(text)`, `onError(kind)`. The screens only
  know this interface, so the Premium engine (Step 6) plugs in without touching them.
- **Free engine:** `SpeechRecognition` / `webkitSpeechRecognition`, `hi-IN` or `en-IN`, switchable and remembered.
  Support is partial (Chrome on Android, Samsung Internet and iOS Safari partial; Firefox for Android none), so the
  feature is **detected at run time, never guessed from the browser name**.
- **Where the browser can recognise on the device** (the newer `processLocally` option with `available()` /
  `install()`), it is preferred. Otherwise the browser may send the audio to its own speech service (Google or Apple).
  **Before the first use** one plain sentence says so and asks for a yes: "बोलने पर आपका phone या browser आपकी आवाज़
  अपनी speech service (जैसे Google) को भेज सकता है। DILO खुद आवाज़ न record करता है, न रखता है।"
- **Fallback is part of the feature:** a large text box that works with the keyboard's own mic button, and typing.
  Nobody is ever stuck on a dead mic button.
- Handled: permission refused, no speech, no network, screen locked, app in the background, a phone call. Android may
  stop after a short silence, so DILO restarts only while the mic button is on, at most 20 times a session.
- **Each final result is added exactly once.** DILO tracks the result index and the last final text, so words don't
  repeat after a restart (a known failure that gets its own test).
- Interim words are shown in a lighter colour. The draft is saved on the phone after every final result. Speaking again
  always adds text and never replaces it. Edit, undo, new line and basic punctuation buttons. DILO never rewrites the
  person's words.

---

## 7. The diary

### 7.1 Cover and opening (Step 2)

- First screen: a **closed hardcover** with thickness, spine, page edges, ribbon and soft light; the name looks
  foil-stamped and always fits (long names and Hindi names shrink or wrap, never cut).
- Tap or swipe opens the cover in 3D. The first page: "यह डायरी … की है · This diary belongs to …", then today's page or
  the last written page.
- One page at a time on phones, a two-page spread on wide screens. Swipe, buttons, arrow keys. Jump to a date (month
  calendar) and search come in Step 5. `prefers-reduced-motion` gives a simple fade.
- Only the current page and its neighbours are drawn, so 300 entries stay smooth on a low-cost Android phone.
- **Choosing the cover is its own setup step.** Real closed diaries, one large at a time, swiped sideways, each with
  the person's own name. Tapping one opens it for a moment to show the inside. Lettering: 2 or 3 styles per cover;
  foil: gold, silver or rose gold, only readable combinations. Back cover, spine, ribbon and lining follow the front.
- Changing the look later ("डायरी का लुक · Diary look") shows a preview first and offers undo after. It never touches the
  entries. The same cover shows on every phone, on the Home card and as the first page of the PDF.
- Inside: 4 papers (ruled, plain, dotted, aged) and 4 ink colours.
- Premium covers are visible to Basic users, marked "Premium" before they are tapped. If Premium ends, the person keeps
  the cover they use.
- Original artwork only, drawn in code. No brands, characters or religious symbols by default.
- **8 cover ideas** for the founder to choose 6 from (sketches shown separately, Q6):

| # | Idea | Material and look | Lettering |
|---|---|---|---|
| 1 | Heritage leather | Oxblood leather with grain, blind-pressed border, gold foil, elastic band | Classic serif, gold foil |
| 2 | Pressed flowers | Cream linen, real-looking pressed flowers under a small window label | Elegant script |
| 3 | Bookcloth minimal | Deep green bookcloth, very quiet, small monogram, name low on the cover | Small spaced capitals, blind or foil |
| 4 | Velvet | Plum velvet with soft sheen, framed name plate | Rose-gold foil serif |
| 5 | Handmade paper | Khadi-style handmade paper with rough edges, jute thread, a stamped name tag | Brush-style |
| 6 | Midnight stars | Navy with foil stars and moon phases (no religious symbols) | Silver foil |
| 7 | Marbled quarter-bound | Marbled-paper boards, leather spine and corners, leather label | Gold on a dark label |
| 8 | Block print | Hand-block-print style cotton with an original pattern | Name on a plain cloth label |

- The bar for "premium": compare it with a good physical diary. If it looks like a web card with a gradient, it is not
  finished.

### 7.2 Writing a page (Step 2; speaking in Step 3)

- One big button "आज का पन्ना · Today's page", then: photo (optional), speak or type, watch the handwriting appear,
  done. The goal is under 30 seconds with one hand.
- Several entries a day are allowed; a long entry flows onto the next page.
- **Photo:** camera or gallery, `compressPhoto(file, 1600, 250 KB, 200 KB)`, checked ≤ 250 KB, location data gone
  (canvas redraw), never enlarged, placed like a pasted print with the text below. One photo per entry. Before choosing,
  the counter "फ़ोटो 6/10 · 6 of 10 photos" (Step 4A).

- **Opening a photo (learned in the preview, 26 Dec 2026):** the founder's first gallery photo failed to open. The
  real app opens a photo 3 ways (createImageBitmap → `<img>` from a blob URL → `<img>` from a data URL), detects
  HEIC/HEIF/AVIF from the file's first bytes and says so plainly, and shows a short error code when all fail.
  The founder's photo was HEIC (Brave on Android can't open it). Many Samsung and iPhone photos are HEIC, so the real
  app converts HEIC to JPEG **on the phone** with **heic-to** (free, LGPL-3.0, libheif inside; the CSP-safe build, loaded
  only when a HEIC photo is chosen, self-hosted from npm). This is a new dependency: it needs the founder's approval
  before Step 1, and the LGPL notice goes on the credits page.

### 7.2a Photo → sketch (founder, 26 Dec 2026; Step 2)

- **Changed 26 Dec 2026 (founder):** "रंगीन या ब्लैक एंड वाइट दोनों ऑप्शन दे दो". Three choices under the photo:
  **असली · Original**, **रंगीन स्केच · Colour sketch** (the photo's own colours, lighter, under the pencil lines) and
  **ब्लैक एंड वाइट स्केच · B&W sketch**. The preview builds both on the phone. The steps below are for the B&W
  sketch; the colour sketch multiplies the same pencil lines over a lighter, slightly more saturated copy of the photo.
- After choosing a photo, two buttons under the preview: **"फ़ोटो · Photo"** and **"स्केच · Sketch"**. Sketch
  turns it into a black-and-white pencil drawing. Three strengths: **हल्का · Light**, **मध्यम · Medium** (default),
  **गहरा · Dark**. The choice can be changed later from the entry, any number of times.
- **Made on the phone, ₹0, no AI and no upload for the effect.** DILO's own code in a Web Worker, no new dependency:
  1. make the photo grey (luminance) and stretch its contrast (2% / 98% levels);
  2. invert a copy and blur it (three box blurs ≈ a soft Gaussian, radius about 1/120 of the photo's side);
  3. "colour dodge" the grey photo with the blurred copy: flat areas go white, edges stay as pencil lines;
  4. strength = a darker curve (gamma) plus a little edge detection (Sobel) for Medium and Dark;
  5. a fine paper grain, the same on every phone (from the pixel position, not random).
- **The original photo is the one that is saved** (one photo, ≤ 250 KB, counted once in the photo lock). The entry
  only stores `photo_style` (`photo` or `sketch-1/2/3`), and the sketch is drawn again from the original when it is
  needed, then kept in the phone's cache. So nothing is lost and switching back always works. The same code makes
  the sketch for the screen, the shared page and the print file, so they all match.
- The sketch is pure grey, so it also prints well in a black-and-white book.
- Honest words: "स्केच जैसा बनाएँ · Sketch effect, made on your phone". Never "AI", "hand-drawn" or "by an artist".
- Limits we say plainly: very dark or blurred photos give a weak sketch (the preview shows it before saving); the
  effect is the same pencil style for every photo, not a real artist's drawing.
- A try-it page (made on 26 Dec for the founder) shows the effect on any photo from his phone, which stays on his phone.

### 7.3 The date rule

- **Founder, 26 Dec 2026:** "जब भी कोई लिखने लगे तो उस दिन का डेट रिमेंबर करके खुद वेबसाइट मार्क कर दे". The date is
  stamped by itself the moment the first word or photo goes on a page. Opening the diary on a new day lands on a fresh
  page. Writing more on an older page keeps its date and adds a small "बदला गया · edited" note with the day.

- The phone's local date (`todayIso()`) and the start time are stamped when the page is **started**. Stored as `day:
  "YYYY-MM-DD"`, `started: "HH:MM"` and the phone's time-zone offset.
- A page started at 11:58 pm keeps that date after midnight.
- The date is drawn in the person's handwriting with the weekday (`शुक्रवार, 26 दिसंबर 2026`). There is no date field.
- Tests: 00:10, 05:00 and 23:58 in Asia/Kolkata, an entry crossing midnight, and another time zone.

### 7.4 Lines about the person (Step 2)

- `lib/diary/lines.ts`: at least 60 original lines, each in Hindi and English, some with the first name
  ("आशा, आज का दिन भी आपकी कहानी का एक सुंदर पन्ना है").
- In setup the person may pick up to 3 words about themselves (brave, calm, funny, caring…). Lines are chosen from the
  name and those words, with the same seeded pick as `lineFor`.
- Never the meaning or origin of a name, never quotes from famous people, songs or films, and **never chosen by reading
  the diary text**. On the opening page and quietly at the foot of some pages. Can be turned off.

### 7.5 Privacy, lock and sharing (Steps 4 and 5)

- Live site: sign-in required. RLS: owner only. The admin board may show totals only, never text, titles or photos.
- Wording is honest: "Private to your login, protected by database rules." Never "nobody can ever read it" or
  "end-to-end encrypted".
- **PIN (optional, this phone only):** 6 digits; only a salted PBKDF2 hash is kept (Web Crypto, 210,000 rounds); a pause
  after 5 wrong tries that grows each time; locks again after 1 minute in the background. Forgot PIN = sign in again
  with the password. The screen says it plainly: "The PIN hides the diary on this phone. It doesn't encrypt it."
- **Sharing:** off by default, one page at a time: make a picture, show exactly what will be shared, open the phone's
  share menu. The app says "share menu opened", never "sent". No public links in version 1.
- Error messages, logs, page titles and URLs never contain diary text.

### 7.6 Saving (phone in Step 2, account in Step 4)

- The phone copy is written first (IndexedDB `dilo-diary-<user id>`, and `dilo-diary-demo` in the preview). The account
  copy follows. The status line always tells the truth: "Saved on this phone" or "Saved to your account".
- The browser is asked to keep the data (`navigator.storage.persist()`); if it says no, setup shows a short note to
  keep the diary in the account.
- **Signing out or switching account on a shared phone removes that person's diary from the phone.** If something is
  not in the account yet, a warning comes first, with "Save now" and "Sign out anyway".
- "Delete my diary" wipes entries, handwriting and photos from the phone and the account (photos through the Storage
  API, so no files are left behind).

### 7.7 Print-ready book (Step 5, Premium only)

- **DILO does not print, sell or ship.** The person downloads files and orders the book from any printer.
- "किताब डाउनलोड करें · Download my book" makes two files on the phone for a chosen date range:
  1. **Inside pages:** A5, handwriting and text as vectors, photos at their saved quality, page numbers, a wider inner
     margin for binding, 3 mm bleed, an even page count (blank pages added at the end).
  2. **Cover:** front, back and spine with the name. The spine width comes from the printer (the person types it in).
     Front and back are also given as separate pages.
- Page count and a full preview before the download; a warning if a photo will look soft in print.
- Help page (Hindi + English): what to tell the printer (A5, page count, hardcover, 3 mm bleed, RGB colours) and "check
  one sample copy before ordering many". No company recommended, no affiliate link.
- A new multi-page PDF writer (`lib/diary/book.ts`); `pdf()` in `lib/biz/export.ts` stays as it is. Built month by
  month with progress and a Stop button, so a long diary doesn't run out of memory. Nothing is uploaded.

---

## 8. Data model (migrations planned, not written yet)

Numbers: **0022** = the shared photo lock (Step 4A). **0023** = the diary (Step 4). Each one is applied to the live
project only with the founder's separate approval, and applied before its PR is merged.

### 8.1 Migration 0022: one photo lock for all of DILO (Step 4A)

- `public.account_plans (user_id, plan 'basic'|'premium'|'week', until timestamptz, changed_at)`: **no write access
  for users**. A missing row means Basic. Only a server-side function (Step 6, after a verified payment) or an admin
  changes it.
- `public.plan_limits (plan, photos, ai_minutes, download)`: Basic 10 / 0 / false, Premium 60 / 60 / true (if Q1 is
  confirmed), week 15 / 10 / false. `lib/plans.ts` holds the same numbers; a test checks they agree.
- `public.photo_room()` (`security definer`, `volatile`): takes `pg_advisory_xact_lock` on the user, **then** counts
  that user's objects in the five counted buckets by `owner_id`. Because the count runs after the lock in a volatile
  function, a second upload at the same moment waits and then sees the first one. A test proves it with two sessions.
- Each counted bucket's "add" policy becomes: its existing rule, unchanged, **and** `photo_room()`. The old
  `dl_media_room()` and `biz_media_room()` checks and the 60-per-invitation check are replaced by the shared limit.
- **To prove first:** that every current upload path sets `owner_id` (uploads use the person's own token, so Storage
  should record them as the owner), and that upsert or a resumable upload can't go around the policy.
- Over the limit already? Nothing is deleted; only new uploads stop. Published invitations keep working.
- `public.my_photos()`: every counted photo of mine with bucket, where it is used and its size, for the "मेरी फ़ोटो ·
  My photos" page and the counters.

### 8.2 Migration 0023: the diary (Step 4)

```
diary_books    (owner_id PK, doc jsonb ≤ 20 KB: name, look, words, lines on/off, language; rev, changed_at, synced_at)
diary_entries  (owner_id, id 'de-…', day date, started text 'HH:MM', tz_min int, text ≤ 20,000 characters,
                photo text null, photo_style text 'photo' | 'sketch-1' | 'sketch-2' | 'sketch-3', edited_at, rev, changed_at, deleted bool, synced_at)  PK (owner_id, id)
diary_hands    (owner_id PK, set jsonb ≤ 400 KB, rev, changed_at, synced_at)
bucket diary-media: private, 256000 bytes, image/jpeg + image/webp, path <uid>/<entry id>-<hash>
```

- Copies 0020: RLS "owner reads" only; writes only through `diary_save_book`, `diary_save_entry`,
  `diary_delete_entry`, `diary_save_hand`, `diary_delete_all`, each using `auth.uid()`; revision + change time; newer
  wins; the other version is kept as "· this phone's copy"; tombstones wiped at once and removed after 180 days.
- Limits enforced by the database: 5,000 entries per person (about 13 years of daily pages), 20,000 characters per
  entry, one photo per entry, the shared photo lock, 20 KB book settings, 400 KB letter set.
- A Basic user can't save a Premium cover: `diary_save_book` checks the plan.

---

## 9. Storage maths

| What | Size | Free plan (1 GB files, 500 MB database) | Pro (100 GB files, 8 GB database) |
|---|---|---|---|
| Basic photos | 10 × 250 KB = 2.5 MB at most (2 MB at the 200 KB target) | ≈ 400 full accounts (500 at 200 KB) | — |
| Premium photos | 60 × 250 KB = 15 MB at most | — | ≈ 6,800 full accounts |
| Entry text | ≈ 1.5 KB text + row ≈ 2 KB; a daily writer ≈ 0.7 MB a year | 500 MB ≈ 700 person-years of daily pages | 8 GB ≈ 11,000 person-years |
| Letter set | 75–150 KB per person (compressed by Postgres) | ≈ 3,000–6,000 people | ≈ 50,000+ people |

- **Outgoing data (egress) can run out before storage:** Free gives 5 GB a month. Photos are cached on the phone, small
  previews load first, and the diary is never downloaded all at once.
- The admin board warns at 70% and 90% of storage. Moving to Pro is the founder's decision.

---

## 10. Basic and Premium, and the cost check

| | Basic (free) | Premium (membership) |
|---|---|---|
| Speaking and typing | Yes, within the safety limits | Yes, within the safety limits |
| Own handwriting, date, lines, PIN, private login, delete | Yes | Yes |
| **Photos in all of DILO** | **10** (founder) | **60** (to confirm, Q1) |
| **Download of the print-ready book** | **No** | **Yes** (founder) |
| Speech | Phone or browser | AI transcription, 60 minutes a month (to confirm), then the phone's own |
| Looks | 2 covers, 2 papers | All covers and papers |
| Price | ₹0 | **₹99 a month or ₹999 a year** (founder) |

**Cost check with today's prices (26 Dec 2026).** US$1 = **₹92.9** (mid-market, xe.com and wise.com), not ₹88 as in
the brief. Supabase Pro US$25 = **≈ ₹2,323** a month (supabase.com/pricing). AI speech: OpenAI `gpt-transcribe`
**US$0.0045 a minute**; `whisper-1` and `gpt-4o-transcribe` are US$0.006 and shut down on 26 Feb 2027 (from
pricing-comparison pages that cite OpenAI's pricing page; Step 6 re-checks the official pages and compares at least 3
services). GST and the payment fee are assumptions: ask the CA about GST; the fee is taken as about 2% + GST on the fee.

| Per member | Monthly ₹99 | Yearly ₹999 | ₹10 for 7 days |
|---|---|---|---|
| Less 18% GST (if it applies, price includes it) | ₹83.9 | ₹846.6 | ₹8.5 |
| Less payment fee (≈ 2% + GST) | ≈ ₹81.6 | ≈ ₹823 | ≈ ₹8.2 |
| Less AI minutes if all used (60/month; 10 in the week) at US$0.0045 | − ₹25.1 → **≈ ₹56** a month | − ₹301 → ₹522 a year = **≈ ₹43** a month | − ₹4.2 → **≈ ₹4** |
| Same at US$0.006 | **≈ ₹48** a month | **≈ ₹35** a month | **≈ ₹2.7** |
| Members needed to pay Supabase Pro (₹2,323) | **≈ 41–48** | **≈ 53–66** | — |

- The ₹10 week roughly pays for itself only because AI is capped at 10 minutes. Unlimited AI in that week would not.
- AI speech is the biggest cost per member, so the monthly minute limit is enforced on the server (Step 6).
- Some gateways charge extra for UPI AutoPay mandates or have a minimum fee per payment. Step 6 compares at least 2
  gateways on their official pages.

---

## 11. Terms and conditions (drafts for the lawyer)

- **With Step 4** (diary in the account): general terms (`/terms/`) and the updated privacy page.
- **With Step 6** (payments): membership and refund terms (`/refund/`). **No real payment is switched on until the
  lawyer approves them.**
- Simple Hindi and English, a short summary at the top of each part, visible `[founder to fill]` marks for business
  name, address, GSTIN and grievance contact. Never presented as legal advice or as final.
- Content: brief section 7B points 1–11 (ownership, privacy, own handwriting only, not allowed, Basic and Premium
  limits, ₹10 week and AutoPay, when Premium ends, deleting and copies, the downloaded book, honest limits, age, law and
  complaints).
- Agreement is a tick the person makes (never pre-ticked), with version and time stored in the database. Key points
  (price, renewal, refund, download rule) stand next to the pay button. A test checks that the prices and limits on the
  terms page come from `lib/plans.ts`.
- Search: `/terms/` and `/refund/` should be public and readable without sign-in. **Recommended:** allow them in search
  (add to `PUBLIC_PAGES`), like `/privacy/`. The founder decides in Step 4.
- `docs/COSTS.md` now lists the lawyer for these terms as "quote needed".

---

## 12. Risks, biggest first

| # | Risk | What we do |
|---|---|---|
| 1 | The handwriting doesn't look like the person's | Step 1 is a go / no-go gate on the founder's own page. Variants, real pen width, Hindi top line. Options with costs if it fails. |
| 2 | Hindi shaping mistakes (wrong order, missing matra) | Own cluster rules, cluster count in = out, the 8 test lines, the fallback font for anything unknown. Never guess. |
| 3 | Plain-paper photos are hard to cut out (shadows, ruled lines, touching letters) | Count check per row, review screen, printed sheet option, Way B to fix single letters. |
| 4 | Browser speech is partial and may send audio to Google or Apple | Run-time detection, typing and keyboard-mic fallback, a plain consent sentence, on-device recognition where offered. |
| 5 | Repeated words after Android restarts | Commit-once logic with its own tests. |
| 6 | Two uploads at once pass the photo limit; `owner_id` not set on some path | Lock-then-count in `photo_room()`, a two-session test, prove `owner_id` on every upload path first (Step 4A). |
| 7 | The 10-photo lock surprises existing users (a wedding invitation needs many photos) | Nothing is deleted, counters before choosing, "My photos" page, the founder told plainly (Q1). |
| 8 | The phone deletes the diary (browser storage cleared) | Ask for persistent storage, account copy, honest status line. |
| 9 | Files left in Storage after a delete | Delete through the Storage API in every delete path; add a storage step to the founder's account-deletion checklist; check each module in Step 4A. |
| 10 | A shared phone shows someone else's diary | Per-account phone database, removed at sign-out, warning if unsaved. |
| 11 | Big PDFs crash a low-cost phone | Month-by-month building, progress, Stop, 100-page test. |
| 12 | Egress runs out before storage | Phone cache, small previews first, never the whole diary at once. |
| 13 | Payment rules (RBI e-mandate, dark-pattern guidelines) | Step 6 only, read the current texts and the gateway's documents, lawyer approval, "₹10 में 7 दिन", never "free trial". |
| 14 | Public repo | Only synthetic test letters (drawn by code) and made-up names. Never a real page, photo, key or password. |

---

## 13. Tests (they must exist and really run)

- **Handwriting (Step 1):** each 5.5 test line (clusters in = clusters out); same entry → same drawing twice; a missing
  shape → fallback + the right count; synthetic blurred, dark, rotated and cut-off pages → the right message;
  precomposed nukta; mixed Hindi + English lines.
- **Speech (Step 3, faked API):** each final result once, restart without duplicates, permission refused, unsupported
  browser, lost network, append and not replace.
- **Date (Step 2):** 00:10, 05:00 and 23:58 Asia/Kolkata, crossing midnight, another time zone.
- **Cover and book (Step 2):** choose in setup, change later, undo; every cover with a short, a long and a Hindi name;
  entries unchanged after a change; open, turn, 300 entries, reduced motion, 360 px with no sideways scroll, axe; the
  text available to screen readers.
- **Photos (Step 2):** a 12 MB camera photo → ≤ 250 KB, upright, no location data; a small photo not enlarged; an
  unreadable file → a clear message.
- **Sketch (Step 2):** the result is pure grey (R = G = B); the same photo gives the same sketch twice and on desktop
  and phone builds; the saved photo is unchanged; Photo → Sketch → Photo returns the original; the three strengths
  differ; a 4000 × 3000 photo finishes without freezing the screen (Worker); the sketch on screen, in the shared
  picture and in the PDF match.
- **Photo lock (Step 4A):** 10 photos over all five buckets accepted, the 11th refused in each; two uploads at once;
  upsert; swap at 10 of 10; delete frees a place; a community photo counts only for its uploader; an account already
  over 10 keeps everything; a user can't change their own plan; Premium (60) the same; every older database test still
  passes (or is updated with the reason written down).
- **Storage and account (Step 4):** offline then online, two phones, conflict copy, slow network, full phone storage,
  sign-out removes local data, a second account sees nothing; `npm run test:db`: another user, a signed-out visitor
  and an admin can't read an entry, a letter set or a photo; every limit enforced; a Basic user can't save a Premium
  cover.
- **Download (Step 5):** page count and breaks match the screen, Hindi correct, bleed, margins and spine to 1 mm, even
  page count, 100 pages without a crash, Basic gets no file, nothing uploaded.
- Every step: `npm run lint:types`, `npm run preview:update && npm test`, `npm run test:contrast`, `npm run test:secrets`,
  and real screenshots on phone and desktop looked at before a screen is called finished.
- **Not testable here** (listed as not tested, with steps for the founder): a real microphone, a real camera, a real
  paper page, a real low-cost phone.

---

## 14. Steps (one branch and one PR each; the founder approves each before the next)

| Step | Work | Needs |
|---|---|---|
| **0** | This plan, T29, costs, Hindi note, 8 cover sketches | Done (PR #121 merged) |
| ~~1~~ | ~~Handwriting proof~~ | **Cancelled 26 Dec 2026** (PR #122 closed, branch kept) |
| **Preview** | A claude.ai preview link: speak (Hindi / English) or type, stylish page, 1 photo with original / colour sketch / B&W sketch, automatic date, logo + website, 5 font samples, 3 page designs | The founder tries it on his phone and says OK |
| **1 (new)** | Speaking + the page, built into dilowish.com: cover, name, opening, page turning, date, speaking (section 6) with the typing fallback, 1 photo with both sketches, the chosen fonts and page designs (phone only) | **Built 26 Dec 2026 (branch `diary-app`)** with Kalam only, all 3 covers and 3 page designs as choices; HEIC photos are converted on the phone with heic-to (founder approved 26 Dec, T30). Any font besides Kalam is a new dependency to approve |
| **2** | Lines about the person, more covers and page designs, search | — |
| **4A** | The 10-photo lock for all of DILO: migration 0022, counters, "My photos" | Separate approval to apply 0022 live |
| **4** | Account: general terms + privacy update, migration 0023, sync, two phones, PIN, sign-out cleanup, delete | Separate approval to apply 0023 live; lawyer's look at the general terms before they go live |
| **5** | Keep and share: print-ready download (Premium), one-page sharing, search and calendar | Premium parts stay behind the plan check ("Coming soon") |
| **6** | Premium: payment (after T7), membership terms (lawyer), ₹10 week with AutoPay, AI speech, limits | Payment method, speech service, cost approval, lawyer approval |

---

## 15. Questions for the founder (recommendation first)

1. **Premium numbers.** Decided: Basic 10 photos in all of DILO, the download only in Premium, ₹10 for the first 7
   days, then ₹99 a month or ₹999 a year. **To confirm: Premium 60 photos (all of DILO together) and 60 AI minutes a
   month.** Recommended: yes (cost table in section 10). Please also know: a wedding invitation with many photos uses
   up most of a Basic person's 10.
2. **Payment guard inside the diary.** Recommended: no UPI / payment-text block inside the private diary ("आज ₹500
   दिए" is a normal sentence); the guard runs only when a page is shared.
3. **A page for a past day?** Recommended: not in version 1; the date is always automatic.
4. **Changing old entries?** Recommended: allowed; the original date stays and a small "edited" note shows.
5. **Under 18?** Recommended: adults only at launch, until a lawyer has checked the rules for children's data in India.
6. **Which 6 covers?** From the 8 sketches. Recommended: 1 Heritage leather, 2 Pressed flowers, 4 Velvet, 5 Handmade
   paper, 6 Midnight stars, 7 Marbled quarter-bound (Basic gets 1 and 6). The other two can come later.
7. **"Coming soon" wording for Premium** until payments exist (T22 forbids "free for now" on invitations).
   Recommended: "Premium · जल्द आ रहा है", with no price shown until payment is real.

If the founder doesn't answer one, the recommendation is used and recorded as "assumed" in T29.
