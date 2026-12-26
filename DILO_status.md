# DILO — Status and handoff (every Claude session reads this)

The founder works with several Claude sessions (chat, voice, other cloud sessions). A session does **not** remember
another session. This file is the shared memory: **read it at the start, update it at the end of every task**
(newest first, with the date). Keep it short; details live in PRs, `DILO_decisions.md` and `docs/`.

## Right now (updated 26 Dec 2026)

- **26 Dec — Welcome letter: the meaning of "DILO Wish", logo, cream-paper look, no signature (same branch `letter-name`, PR #129).**
  - Founder (approved script + "logo भी add करो, font और page colour royal और unique हो, sign की ज़रूरत नहीं"):
    decisions T31 (updated) and T32.
  - Letter: welcome + "we're truly excited" → **What our name means** (three boxes: DIL / the gradient O from the logo /
    Wish) → what you can do (4 lines) → our promise (one line) → "we're committed to the best experience" + feedback →
    "Warm regards," + **Rajesh Kumar** (printed, Cormorant) + "Founder, DILO Wish · dilowish.com".
  - Look: the founder first asked for royal colours, then "light golden white", then sent a screenshot of the earlier
    letter: "इस तरह का font और page colour करो". So: cream paper (#f8f1e6), Cormorant (English) and the app's
    Devanagari font (Hindi), dark ink, gold-brown labels, a double gold frame, and the DILO logo on a small navy seal
    with a gold ring (its "DIL" is white). Only fonts already installed. No signature font.
  - One page: on a computer it is 640 × 1110 px (A4 is 1123 px). Emails rebuilt in the same royal style (logo from
    dilowish.com). Demo notice: "A welcome letter from Rajesh Kumar, founder of DILO Wish."
  - Tests (`tests/letter.spec.ts`): logo loads, meaning block (3 parts, gradient O), sections, no signature,
    name and subject in Cormorant, cream paper colour, ink and label contrast ≥ 4.5, ≤ 200 words, emails.
  - Full suite: 943 passed, 2 failed (the live-site sign-up test in `tests/login.spec.ts` still looked for the old line
    "Thank you for joining DILO"; fixed to "Welcome to the DILO Wish family."), then login + letter specs: 42 passed.
    Contrast 16 AA, types, secrets OK.
- **26 Dec — Welcome letter rewritten, more professional (same branch `letter-name`, PR #129).**
  - Founder: "Welcome letter professional बनाओ, अब तक DILO पर जो काम हुआ है उसे short में letter में summarize करो,
    और signature इतना बड़ा नहीं चाहिए".
  - Then: "Short में लिखो, एक page में आना चाहिए". Now about 150 words, one page: "Dear Neha," → thanks, who I am
    and why DILO (one paragraph) → **What you can do on DILO** (Family & wishes, Invitation cards + business,
    DreamLive, My Diary, Every day; one line each, only what is built) → **Our promises** (private groups, never
    touches money, details not sold or used for ads, as the privacy page says) → feedback line → "Warm regards," + sign.
  - Sign is smaller (about 27 px, was about 42 px). Hindi labels have no letter-spacing (it broke the joined letters).
    On a computer the letter is 640 × 1102 px, inside one A4 page (1123 px); on a phone it scrolls about 2 screens.
    Tests: letter + a11y + audit-mobile + app + login + page-help + tabs + landing: 127 passed, 7 skipped; contrast,
    types, secrets OK. (The full suite, 945 passed, ran on the first version of this branch.)
  - Same text in the welcome emails (`emails/`). Tests in `tests/letter.spec.ts` (sections, sign size).
  - Founder: "Welcome letter पर नाम बदलो, राज की जगह Rajesh Kumar करो, और मेरा real sign भी लगाओ या guide करो".
  - `lib/welcomeLetter.ts`: name Rajesh Kumar / राजेश कुमार everywhere in the letter (both languages), the demo Alerts
    notice, and the welcome emails (`emails/`, rebuilt by `scripts/build-emails.mjs`).
  - Sign-off is now professional: closing words → the sign "Rajesh Kumar" in a handwriting-style font (Great Vibes,
    already installed, ₹0, blue ink) → printed name → "Founder, DILO · dilowish.com".
  - **Not his real signature:** the site and the repo are public, and a real signature there could be copied onto
    papers. If he wants a real one, he can make a separate "public autograph" (not his bank signature); the steps are in
    `docs/notes/welcome-letter-sign.md`.
  - Tests: `tests/letter.spec.ts` checks the name, the sign font, printed name and title (both languages) and the emails.
    Full suite: 945 passed, 0 failed, 15 skipped; contrast, types, secrets OK.
- **26 Dec — My Diary: HEIC photos now work (heic-to, added to PR #127 on branch `diary-app`).**
  - Founder: "heic-to जोड़ो" (T30). PR #127 was still open (not merged), so this went into the same PR: one merge.
    Its Cloudflare "Workers Builds" check fails like on every earlier PR branch (#121–#126); `main` builds fine.
  - `heic-to` 1.6.7 (LGPL-3.0, CSP-safe build) in `package.json`. `lib/diary/photo.ts`: if the browser can't open the
    photo and it is HEIC, heic-to turns it into a picture **on the phone**, then the usual ≤ 200 KB JPEG. The page
    says "HEIC फ़ोटो को इसी phone पर JPEG में बदल रहे हैं…" meanwhile. The ~3 MB converter is a separate file, loaded
    only when a HEIC photo is chosen. Clear messages if it can't load (internet) or the file is broken.
  - `/privacy/`: new "My Diary (beta)" line (kept on the phone; speech may go to the browser's speech service) and
    "Free software we use" (heic-to + libheif, LGPL-3.0, source and licence links). Privacy version v3 → v4.
  - Tests: a real HEIC made for the test (`tests/fixtures/sample-landscape.heic`, 6 KB coloured picture) is
    converted to a ≤ 200 KB JPEG; converter not downloaded before; broken HEIC and failed download messages;
    privacy page checks. A 12 MP HEIC converted in about 1.4 s here (a phone will be slower).
    Full suite: 945 passed, 0 failed, 15 skipped; contrast, types, secrets OK.
  - Not checked: a real HEIC from the founder's phone in Brave (please try once after merge).
- **26 Dec — My Diary Step 1: speak → page, built into the app (branch `diary-app`).**
  - PR #126 (bottom tabs) was merged. Founder: "अब डायरी पर काम शुरू करो". Built from the founder-tested preview
    (`docs/diary-preview/`), branch `diary-voice` merged in (Kalam font, plan, T29).
  - New page `/diary/` (noindex, not in `PUBLIC_PAGES`): cover with the person's name (3 covers: leather, midnight,
    velvet; small logo + dilowish.com in the corner), opening animation, then dated pages. Speak (the phone's own
    speech; DILO asks first, the mic starts only on tap, nothing is recorded) or type; punctuation buttons; 1 photo per
    page made ≤ 200 KB on the phone, shown as it is or as a colour / B&W sketch (3 strengths); 3 page designs (ivory,
    rose, midnight); page turning with buttons or a swipe; new page; delete with a second tap. Date is marked the
    moment writing starts; a new day opens a fresh page; writing on an old page adds "बदला गया <date>".
  - Saved **only on this phone** (IndexedDB, one diary per account; demo diary on the phone copy). The page says so,
    shows "✓ इसी phone पर save हुआ" only after the save really finished, and warns if the browser can't keep it.
    No database, no upload. The account copy is Step 4 (migration 0023, separate approval).
  - Font: **Kalam only** (approved). The preview's other font samples need approval as new dependencies.
    HEIC photos get a clear message (take a screenshot of the photo, or use the camera); **no conversion yet**:
    heic-to needs the founder's approval.
  - Home diary tile is live ("आज का पन्ना", "नाम और कवर"); बनाएँ page has a "आज का पन्ना" card; the diary has its
    "यह क्या है?" strip; tour text updated.
  - Code: `lib/diary/{types,date,store,photo,speech}.ts`, `components/diary/Diary.tsx` + `diary.css`, `app/diary/page.tsx`.
    Tests: new `tests/diary.spec.ts` (fake speech engine; India time zone; real IndexedDB checks; live build signed out /
    signed in with fake Supabase, nothing written to the database). Note: `docs/notes/diary-app.md`.
    **PR #127.** Full suite: 943 passed, 0 failed, 15 skipped; contrast, types, secrets OK.
  - Not checked: real speech on a phone, a real HEIC photo, a real low-cost phone (need the founder).
- **26 Dec — आसान DILO Step D: new bottom tabs (branch `easy-tabs`).**
  - PR #125 (Step C, start card) was merged. Founder: "अब नीचे के tabs बदलो".
  - Tabs: Home · परिवार · बनाएँ · Alerts · Profile (was Home · Communities · Daily · Notifications · Profile).
    बनाएँ is a raised gold + button in the middle.
  - New page `/create/` ("क्या बनाना है?"): invitation card, business invitation, new dream, new group
    (all real links, from `CREATE_LINKS` in `lib/features.ts`); diary shows "जल्द · Soon" and is not a link. Has its "यह क्या है?" strip.
  - Daily is still reachable: Home → और भी → "रोज़ का" (`more-daily`). Page titles: Communities → परिवार, Notifications → Alerts.
    Home tour is now 11 steps (new "बनाएँ · Create" step).
  - Tests: tab names updated in the specs; new `tests/tabs.spec.ts`. Note: `docs/notes/bottom-tabs.md`.
    **PR #126.** Full suite: 921 passed, 0 failed, 15 skipped.
  - With this, all four steps (A–D) of `docs/EASY_APP_PLAN.md` are built.
- **26 Dec — आसान DILO Step C: sign-up / sign-in card on the Welcome page (branch `easy-start`).**
  - PR #124 (Step B, "यह क्या है?" strip) was merged. Founder: "अब sign-up sign-in card बनाओ".
  - The login flow moved from `app/login/page.tsx` into `components/auth/LoginFlow.tsx` (same code, same checks).
    `/login/` still shows it as a full page (email links go there). `/welcome/` shows it as the start card (`embedded`).
  - Card: tabs "नया account · Sign up" (default) and "Sign in · अंदर आएँ"; verify-email code also inside the card.
    Header "Sign in" → `#signin`. Signed-in visitors see "मेरा DILO खोलें". Turnstile loads only once someone starts.
  - Phone copy (preview, no accounts): the card says it is a demo and links "Demo देखें"; no form.
  - New section "DILO में आप क्या कर सकते हैं?" (the 4 Home tiles; invitation and gift finder links kept).
    The sample card + DILO mascot moved to the final call. Password "Show" button is now 44 px.
  - Tests: landing.spec and login.spec updated + new start-card tests (fake Supabase and fake Turnstile).
    Note: `docs/notes/start-card.md`. **PR #125.** Full suite: 915 passed, 0 failed, 15 skipped.
    Not checked against the real Supabase / Cloudflare: after merge, one real sign-in on dilowish.com is worth doing.
  - Next: Step D (bottom tabs) only if the founder agrees.
- **26 Dec — आसान DILO Step B: "यह क्या है?" strip on every inner page (branch `easy-help`).**
  - PR #123 (Step A, new Home with 4 tiles) was merged by the founder. He then asked: "अब यह क्या है पट्टी बनाओ".
  - `components/app/PageHelp.tsx` + `PAGE_HELP` in `lib/features.ts`: one sentence + 3 steps, "समझ गया, छुपाएँ",
    then a small "? यह क्या है?" button to open it again. Hidden per page on this device (`dilo-help-hidden`).
  - In AppShell and DreamShell (all their pages), plus studio, studio editor, business pages + editor, event, gifts.
    Not on Home (tiles explain), sign-in, letter, admin, feedback, account, guest pages, or the DreamLive canvas
    editor (the strip pushed the picture off the phone screen; the wallpaper page before it explains).
  - Also: Hindi text no longer gets wide letter-spacing ("यह क्या है?", "और भी") because it breaks the letters.
  - Tests: new `tests/page-help.spec.ts`. Note: `docs/notes/page-help.md`. **PR #124.**
    Full suite: 907 passed, 2 failed (canvas drag, fixed by removing the strip there), 15 skipped; after the fix the
    canvas, page-help, wallpaper and audit-mobile specs pass.
  - Next: Step C (Welcome with sign-up / sign-in card) and Step D (bottom tabs), each only after the founder's OK.
- **26 Dec — आसान DILO: one clear order (plan + design preview only; branch `easy-app`).**
  - Founder: people are confused after login; make one page listing every feature in order with a tap-to-explain,
    premium look; put sign up / sign in where a newcomer expects it; every page should explain itself.
  - Audit: Home has 12 blocks (≈4,700 px) with no order or explanation; sign up / sign in are on separate pages;
    Gift finder, DreamLive, horoscope and business cards are hidden inside other pages.
  - Plan: `docs/EASY_APP_PLAN.md` (Welcome with a sign-up / sign-in card at the top → same sign-up flow → Home = map of
    DILO → "यह क्या है?" panel on every page).
  - Founder then (26 Dec): Home = big buttons; one tap opens the next choices (Invitation → शादी, जन्मदिन, Business…).
    Design updated: 4 tiles = निमंत्रण कार्ड, सपनों का Wallpaper, मेरी डायरी (Soon), परिवार और जश्न; small "और भी".
  - Design preview (artifact, 3 phone screens, demo only): https://claude.ai/artifact/X1HpMuf7dhCoeHbRTZE9oT
  - Founder approved (26 Dec): "हाँ ठीक है, चारों बटन रखो और app में बनाना शुरू करो".
  - **Step A built (same branch):** new Home = 4 tiles (`lib/features.ts`, `components/app/HomeTiles.tsx`); invitation
    options open `/invitations/?occasion=…#designs` (studio reads `occasion`, ready occasions only; anniversary left out,
    not ready); DreamLive options = new dream, my dreams, achieved gallery; diary tile = coming soon, no links; family tile
    holds Coming up, My people, Start your own community, Dreams that came true; "और भी" = Sparkles, Gift finder,
    horoscope, Feedback; install card at the bottom. Home remembers the open tile (`dilo-home-tile`). Tour: 10 steps
    through the tiles. Tests: new `tests/home-tiles.spec.ts`; old specs open the family tile via `tests/helpers/home.ts`.
    Note: `docs/notes/easy-home.md`.
  - **PR #123** (branch `easy-app`). Tests: 895 passed, 15 skipped (phone-only on desktop), 0 failed; contrast, types, secrets OK.
  - Next: steps B ("यह क्या है?" panel on every page), C (Welcome with sign-up / sign-in card), D (bottom tabs, only if
    the founder agrees). Each needs the founder's OK after he sees Step A.
- **26 Dec — My Diary: new direction = speak → page (branch `diary-voice`, T29 updated).**
  - Founder **cancelled the own-handwriting feature** ("खुद की राइटिंग वाला काम को कैंसिल करो"). PR #122 closed
    without merging; branch `diary-step1` kept for the record. New: speak (Hindi + English first) → the exact words on
    a stylish page in a good handwriting-style font; 1 photo per page with original / colour sketch / B&W sketch; date
    marked by itself when writing starts (a new day opens a fresh page); DILO logo + dilowish.com on cover and pages.
    Speech: Basic = phone's own, Premium = AI (after T7). Recorded in T29 and `docs/DIARY_PLAN.md` (box at the top,
    R2–R4, R20, R21, 7.2a, 7.3, steps).
  - On this branch: `@fontsource/kalam` 6.0.0 (approved) + `site/` in tsconfig "exclude", carried over from
    `diary-step1`. No app code yet.
  - **Preview for the founder (artifact, demo only, nothing uploaded):** https://claude.ai/artifact/G6kFCd6ndjPtagywhymRjb
    — cover with name (the hero; logo only tiny in the corner next to dilowish.com, founder 26 Dec), 3 covers, speaking (browser speech, `speech` capability) + typing, 5 font samples (Kalam,
    Tillana, Amita, Yatra One, Kurale), 3 page designs, 1 photo ≤ 200 KB with colour / B&W sketch (3 strengths), auto
    date + "बदला गया" note, pages kept only in that browser. Speaking needs the link opened in **Chrome**; inside the
    Claude app the mic doesn't work (keyboard 🎤 still does). Checked here with a fake speech engine in Chromium
    (Pixel 7): phrases added once each, date marked, photo 23–44 KB, reload keeps pages, new-day page, no page errors.
    Not checked: real speech on a phone (needs the founder).
  - Founder's first test (26 Dec): a gallery photo would not add ("फ़ोटो नहीं खुल सकी"). Cause not known yet (likely a
    HEIC photo or the phone's browser). Fixed in the preview: the photo is opened 3 ways (createImageBitmap → blob
    image → data image), HEIC/AVIF is detected with a clear message, and any failure shows a small code (type · size ·
    format · step) for a screenshot. Checked in Chromium, also inside a sandboxed frame with a CSP like Claude's.
  - Founder's screenshot (26 Dec, Brave on Android): "(image/heic · 0.5 MB · heic · open-abc)" = the photo is **HEIC**,
    which Chrome/Brave can't open. Fixed in the preview: HEIC is converted to JPEG **on the phone** with the free
    library **heic-to 1.6.7** (LGPL-3.0, libheif inside; CSP-safe build, no eval), loaded from jsDelivr only when a
    HEIC photo is chosen; the photo is never uploaded. Checked in Chromium inside a sandboxed frame with a CSP like
    Claude's, with a stand-in for the CDN (the container can't reach jsDelivr): a 3000×4000 HEIC appeared in 1.4 s as
    61 KB; a broken HEIC shows a clear message with a code. Not checked: the real CDN and the founder's phone.
    For the real app heic-to would be a new dependency (founder's approval needed; LGPL notice in the credits).
  - Preview source saved in `docs/diary-preview/` (not part of the app), because this session's container was replaced
    and the old scratch files were lost.
  - Next: founder tests the preview, picks fonts/designs and says OK → build it into dilowish.com (new Step 1).
    Old artifacts: handwriting test copy (obsolete) https://claude.ai/artifact/7AQaTTXUWqvR1CF95nF9xe.
- **26 Dec — My Diary, Step 1: handwriting proof (branch `diary-step1`, PR #122 CLOSED 26 Dec, not merged; cancelled).**
  - Founder: "121 merge kar diya, Step 1 shuru karo" = plan approved + `@fontsource/kalam` 6.0.0 approved. The 7
    questions (section 15) were not answered: the recommendations are recorded as "assumed" in T29.
  - Built: hidden page `/diary/hand-test/` (noindex, not linked, not in the sitemap) + `lib/diary/hand/` +
    `components/diary/hand/`. Way A = photo of the guided rows (Web Worker, bad-photo messages, optional A4 sheet with
    corner squares); Way B = finger pad; required review (redo, swap, remove, "made by DILO" shapes, "यह मेरी अपनी
    लिखावट है" tick); the 8 test lines + a free text box; saved only on this phone (`dilo-hand-v1`). No upload.
  - Sample pages (computer-drawn in Kalam, never real writing): 58/58 Hindi, 72/72 English, ≈ 0.9 s a page; set ≈ 46 KB.
    Lines 1–7 complete; line 8 shows `२०२६,` in Kalam with "3 letters missing · Add them".
  - Known limits: only tested on computer-drawn pages; low rakar (`ट्र`) faint on the sample; slant not measured.
    Details: `docs/DIARY_PLAN.md` 5.8, note `docs/notes/diary-step1.md`. Also: `site/` added to tsconfig "exclude".
  - Tests (26 Dec, really run on the final build): full suite 901 passed, 15 skipped (old skips), 0 failed; new
    `tests/diary-hand.spec.ts` 20/20; `lint:types`, `test:contrast` (16/16) and `test:secrets` pass.
  - Test copy for the founder's phone before the merge (artifact, same code, private):
    https://claude.ai/artifact/7AQaTTXUWqvR1CF95nF9xe. In Claude's frame print and "Delete" don't work, and letters may
    be gone when the page is closed. After the merge: `dilowish.com/diary/hand-test/`.
  - Outcome: the founder cancelled the handwriting feature the same day (entry above).
- **26 Dec — My Diary · मेरी डायरी, Step 0: plan only (branch `diary-step0`, founder decision T29).**
  - Founder: "esko pura pdho aur sirf step 0 shuru kro" (the My Diary brief). No app code, migration or dependency.
  - Written: `docs/DIARY_PLAN.md` (repo audit, data model, shape lists, storage maths, cost check with 26 Dec prices,
    risks, tests, steps, 7 questions); T29 in `DILO_decisions.md`; diary rows in `docs/COSTS.md`;
    note `docs/notes/diary-step0.md`. 8 cover sketches as an artifact (not in the repo): https://claude.ai/artifact/N9ZyqbhHANo3Qx4BL63Jnk
  - Key numbers: quick letter set 130 shapes ≈ 7 min (full set +114 ≈ 6 min); US$1 = ₹92.9, Supabase Pro ≈ ₹2,323;
    ₹99 leaves ≈ ₹48–56 per member after GST, fee and 60 AI minutes.
  - Planned migrations: 0022 = one 10-photo lock for all of DILO (Step 4A), 0023 = diary (Step 4). Each needs the
    founder's separate approval to apply live.
  - Founder added (26 Dec): **photo → black-and-white pencil sketch** option in the diary. Planned in
    `docs/DIARY_PLAN.md` 7.2a (on the phone, ₹0, original kept, 3 strengths) and in T29. Try-it page (artifact):
    https://claude.ai/artifact/WzNd4sVoJThw88dxzWC5qb
  - PR #121 (merged 26 Dec). Step 1 started the same day (entry above).
  - Still open from before: live check of visitors after PR #120 was merged.
- **25 Dec — Migration 0021 applied to live Supabase** (founder: "0021 migration Supabase mein laga do").
  - Before: last migration 0020, no visitor tables. After: last migration `0021_site_visitors`.
  - RLS is on for `site_views` and `site_visitors`. `record_visit`: anyone may run it. `admin_visitors`: signed-in
    users can call it, and it refuses non-admins. Both function bodies match the repo file exactly (md5).
  - Live check:
    - two made-up page opens gave 2 page views, 1 visitor, on the India date (25 Dec);
    - signed out, reading the counts and the admin numbers is refused ("permission denied");
    - a non-admin account is refused ("Not allowed.").
    - The test counts were removed right after: both tables have 0 rows, so counting starts clean when PR #120 is
      merged.
  - Next: the founder merges PR #120, then a live check.
- **25 Dec — Visitors on the Admin page (branch `admin-visitors`, founder decision T28).**
  - Admin → Overview starts with "Visitors · आने वाले": three cards (today / 7 days / 30 days), each with visitors
    and pages opened (`components/admin/LiveAdmin.tsx`).
  - Every page opened on dilowish.com is counted (`lib/visits.ts`, `components/VisitCounter.tsx` in the root layout).
    Counts only: the browser keeps one date (its last visit); the server gets "a page was opened" and, once a day,
    "N days since the last visit". From that it counts each phone or computer once per period.
  - Not counted: DILO admins (checked in the database), the admin's own phone or browser after opening Admin once,
    robots and automated browsers. The phone build counts nothing.
  - **Migration 0021** (`supabase/migrations/0021_site_visitors.sql`, applied live 25 Dec, see above): tables `site_views` and
    `site_visitors` (no access for anyone), `record_visit` (anyone may call it), `admin_visitors` (admins only).
    At most 32 rows a day; each day stops at 1,000,000.
    If the PR is merged first, nothing breaks: the counter calls fail silently, and Admin says "Visitor counts are not
    set up yet".
  - Already there: Cloudflare Web Analytics is on for dilowish.com (Cloudflare dashboard → Analytics & Logs → Web
    Analytics). Its numbers can differ.
  - Tests (all really run): `npm run test:db` 0021: 17/17 in both migration orders (all older suites pass too);
    `tests/visitors.spec.ts` 6 tests × phone + desktop pass, also with `--repeat-each=2`; full suite 881 passed,
    0 failed, 15 skipped (12.0 min); contrast 16/16; secrets: none in 1215 files.
  - Note: `docs/notes/visitors.md`.
- **22 Dec — PR #118 merged by the founder and checked live on dilowish.com (step 3 of 3 is live).**
  - Cloudflare build on main (45995dd7): success.
  - Pages:
    - `/invitations/business/`: 200, "index, follow", in the sitemap.
    - `/mine/` and `/edit/`: 200, "noindex, nofollow".
    - Signed out (real browser, 360px): all three ask to sign in, no sideways scroll, no errors.
  - Live scripts:
    - contain the step 3 code (`biz_save_invitation`, `biz_delete_invitation`, "Saved to your account",
      "All saved in your DILO account", "this phone's copy", the 20-photo note);
    - use only the publishable key (the "sb_secret_" text found there is the guard that refuses a secret key).
  - The 7 step 3 tests were run against the **deployed** dilowish.com code (fake Supabase, nothing sent to the real
    database): 7/7 passed: two phones, edit, delete, conflict copy, slow internet, offline, lost reply,
    limits and payment rules.
  - Live database: last migration 0020; 0 business invitations, 0 photos (nobody has used it yet).
  - **Not done:** a real signed-in run on the live site with the real database. This container can't reach Supabase,
    and no test account is used. First real use: the founder makes one invitation on one phone and opens it on
    another.
- **22 Dec — Migration 0020 applied to live Supabase** (founder: "0020 migration Supabase mein laga do").
  - Before: last migration 0019, no `biz_invitations` table, no `biz-media` bucket.
  - After: last migration `0020_business_invitations`. RLS is on; the only table policy is "owner reads"; the only table
    grant is SELECT for signed-in users. Bucket `biz-media` is private, 200 KB, JPEG/WebP, with 3 storage policies.
    The 5 function bodies match the repo file exactly (md5 checked).
  - Live checks (nothing saved), using a made-up user inside one transaction:
    - a UPI ID is refused ("Payment details … are not allowed on DILO.");
    - a "Paid" label is refused;
    - the user sees 0 rows;
    - signed out, saving and reading are both refused ("permission denied").
  - Afterwards: 0 rows, 0 files, 5 users, DB 13 MB.
  - Security advisor: nothing new beyond the usual "signed-in users can run security-definer functions" notes, which
    apply to every DILO function and are expected (each one checks `auth.uid()`).
  - Next: the founder merges PR #118, then a live check.
- **22 Dec — Business Invitation Studio, step 3 of 3 (branch `biz-studio-3`, founder decisions T26 + T27).**
  - **Saved in the DILO account (live site):** every business invitation (details, guests, photos) is saved in the
    account automatically and opens on any phone after sign-in. The phone copy is written first, so the editor works
    without internet; the account copy follows (`lib/biz/cloud.ts`).
  - Status everywhere: editor "Saving to your account…" / "Saved to your account" / "Saved on this phone · goes to your
    account when you're online" / "Slow internet…"; dashboard line + "✓ In your account" on each card.
  - Newer wins (revision `rev` + time; the database refuses older copies). Changed on two phones → the other version
    becomes "· this phone's copy" (nothing lost). The open invitation is never replaced while editing.
    Delete → content wiped in the account at once → removed on other phones; unused photos leave the account.
  - Photos: private bucket `biz-media`, `<user>/<photo hash>`, ≤ 200 KB, **20 per person** (founder: "20 photo rakho").
    Extra photos stay on the phone and the app says so; another phone explains a missing photo.
  - **Migration 0020** (`supabase/migrations/0020_business_invitations.sql`, applied live 22 Dec, see above): table
    `biz_invitations` (owner-only read, writes only via `biz_save_invitation` / `biz_delete_invitation` with
    `auth.uid()`), payment-detail / amount rules checked by the database too, limits 20 invitations · 300 guests ·
    450 KB · 500 rows.
    Order: apply 0020 first, then merge the PR. (If merged before, nothing breaks or is lost: invitations stay on the
    phone and the editor says "Saved on this phone · Something went wrong. Please try again.")
  - Phone build (`preview/`) unchanged: "Saved on this phone" (demo, no Supabase).
  - Tests (all really run): `npm run test:db` 0020: 46/46 (both migration orders, all older suites pass too);
    `tests/biz-studio-3.spec.ts` 7 tests × phone + desktop pass (two phones, conflict copy, delete + photo cleanup,
    slow internet 3.5 s per request, offline → online, lost reply, 20-photo limit, payment details refused);
    the three business spec files with `--repeat-each=2`: 132 passed, 16 skipped, 0 failed;
    full suite 869 passed, 0 failed, 15 skipped (14.8 min); contrast 16/16; secrets: none in 1211 files.
  - Not done: a bulk "delete everything from my account" button (each invitation can be deleted); account photos of
    a deleted DILO account are not removed automatically (same as the other buckets).
- **22 Dec — PR #116 merged by the founder and checked live on dilowish.com.**
  - Cloudflare build on main (686df53c): success.
  - `/invitations/business/mine/`: 200, "noindex, nofollow", not in the sitemap. Signed out it shows
    "Please sign in" with `/login/?next=/invitations/business/mine/`. (Right after the deploy it gave 404 for
    under a minute, then 200.)
  - `/invitations/business/`: 200, "index, follow", own canonical, in the sitemap; in a real browser (phone size)
    14 categories, 5 designs drawn with nothing spilling, Hindi font loaded, no errors, no sideways scroll.
  - `/invitations/business/edit/`: "noindex, nofollow", signed out asks to sign in.
  - The live scripts contain the step 2 code (Guests tab, numbers, amount note, ZIP, "Share opened",
    dashboard link).
  - Not tried signed in on the live site (no test account is used there): the Guests tab, ZIP and dashboard
    with data were tested on the build in `tests/biz-studio-2.spec.ts`.
  - Next: step 3 (save to the account, migration 0020 with separate approval) after the founder approves.
- **22 Dec — Business Invitation Studio, step 2 of 3 (branch `biz-studio-2`, founder decision T26).**
  - **Numbers:** new Guests tab in the editor. Numbering on/off, wording presets (`INVITE NO.`, `No.`, `VIP PASS`,
    `निमंत्रण क्रमांक`) or own wording with `{n}`, first number, corner.
    The number pill has a soft backing; the "Created with DILO" line steps aside from it.
  - **Amount · राशि (information only):** new Content section. Digits only, shown as ₹2,50,000.
    Says clearly that DILO does not collect, receive or check payments; "paid/received" labels are refused.
  - **Many guests, one design:** add one by one or paste a list (`Name | personal line`), up to 300.
    - Each guest has their own name, greeting, message and number (`seq`, never changes when someone is removed;
      "renumber 1…N" asks first, undo works).
    - View a guest's copy on the card; Share their copy (marks "Share opened", never "sent/delivered");
      the Download & share sheet works on the guest being viewed.
    - Download all (ZIP): one JPG per guest (1080×1350), e.g. `001-mr-arjun-mehta.jpg`, Hindi names kept.
      Made on the phone with a small store-only ZIP writer (`lib/biz/zip.ts`), with progress and Stop.
  - **Dashboard** `/invitations/business/mine/` (noindex): stats, search (also by guest name), filters
    (upcoming / past / no date / starred), sort, date + days left, guests + number range, activity list;
    Edit, Guests (opens the Guests tab), Duplicate, Star (not counted as an edit), Delete with a question.
    The business page shows the 3 latest and links to it.
  - Also fixed: Hindi titles in download file names lost their vowel signs (now kept).
  - Code: `lib/biz/guests.ts`, `lib/biz/zip.ts`, `components/biz/Guests.tsx`, `components/biz/Thumb.tsx`,
    `app/invitations/business/mine/`. Tests: `tests/biz-studio-2.spec.ts`. Note: `docs/notes/business-invitations.md`.
  - **Not yet (step 3, needs approval):** save to the account (migration 0020, separate approval), open on another
    phone, slow-network tests. Until then everything stays on one device.
- **22 Dec — PR #114 merged by the founder and checked live on dilowish.com.**
  - Cloudflare build on main: success.
  - `/invitations/business/`: 200, "index, follow", own canonical, and in the sitemap.
  - In a real browser (phone size): 14 categories; 5 designs drawn with nothing spilling; all fonts loaded,
    including Noto Sans Devanagari; no errors; no sideways scroll.
  - Signed out, "Sign in & use" opens `/login/?next=…?use=<design>`.
  - The "Business invitations" card shows on `/invitations/`.
  - `/invitations/business/edit/` stays "noindex, nofollow".
  - The editor was not tried signed in on the live site: no test account is used there.
  - Next: Step 2 (numbering, amount, many recipients, dashboard) after the founder approves.
- **22 Dec — Business Invitation Studio, step 1 of 3 (branch `biz-studio-1`, founder decision T26).** New page
  `/invitations/business/` inside the Invitation Studio (card "Business invitations · New" on `/invitations/`):
  - 14 categories and five truly different editable designs: Signature Rose, Infinity Night, Royal Black Edition,
    Himalayan Luxe, Leadership Signature.
  - Editor `/invitations/business/edit/?id=` (noindex):
    - form A–F, every field optional, empty fields disappear;
    - tap the card to edit; Simple/Pro; text styles; undo/redo/reset;
    - 4 photo slots + logo with crop & position;
    - portrait 1080×1350 / landscape 1350×1080; previews (portrait, landscape, phone, full size);
    - PNG/JPG/PDF; WhatsApp share (honest wording: never "delivered");
    - payment guard blocks export; drafts + "My business invitations" (duplicate, delete with a question).
  - Code: `lib/biz/*` (one canvas engine for preview and downloads), `components/biz/*`.
  - Photos: made on the phone, ≤ 200 KB, WebP/JPEG; kept in IndexedDB.
  - Drafts: localStorage `dilo-biz:<account>` (demo on the phone build). The live site needs sign-in.
  - Tests: `tests/biz-studio.spec.ts`. Note: `docs/notes/business-invitations.md`.
  - **Not yet:**
    - Step 2: numbering, amount (information only), many recipients, dashboard.
    - Step 3: save to the account, migration 0020 (needs separate approval), slow-net tests.
    - Drafts stay on one device until step 3.
- **22 Dec — Splash without "दबाएँ · Tap to begin" (branch `splash-no-hint`).** Founder asked to remove the line under
  the tagline (decision T25). Removed from `app/page.tsx`; the O still opens `/welcome/`. Splash + landing tests 38/38.
- **22 Dec — Google Search Console done by the founder.** PR #110 checked live (favicon 48/96/192 + favicon.ico,
  home page site name + square logo, `/studio/` → `/invitations/`). dilowish.com verified as a Domain property
  (Cloudflare added the TXT record; never delete it); sitemap `https://dilowish.com/sitemap.xml` submitted:
  Success, 6 pages discovered. Request indexing done (founder, 22 Dec) for `/welcome/`, `/invitations/`,
  `/designs/`, `/nimantran/`: all four "Indexing requested".
  Next: check `site:dilowish.com` in a few days; Search Console → Pages shows what is indexed.
- **22 Dec — DreamLive step 7b (branch `dreamlive-7b`) — the Android app syncs from the account.** Founder's choices
  DL11–DL13 (link, 5 dreams, sync on open + daily Wi-Fi). Website: "📱 Connect the app" in ☁️ Backup & sync
  (`lib/dreamlive/wall.ts`); every sync updates a connected app; "Disconnect the app"; "Delete my backup" also
  disconnects. App: INTERNET + ACCESS_NETWORK_STATE, `dilodreamlive://connect` link (asks first), "Paste link",
  "Sync now", daily Wi-Fi job, last-known-good. **Migration `0019_dreamlive_wall.sql` APPLIED live on 22 Dec** (founder's
  approval; tested locally 16/16; checked live: private bucket, 300 KB, JPEG/JSON, 4 policies, own folder only).
  **PR #113 merged by the founder (22 Dec)**, so "Connect the app" works on dilowish.com. Not yet tried on a
  real phone. Note: `docs/notes/dreamlive-step7b.md`. Next: real-phone test, step 8.
- **22 Dec — Logo in Google + index presence (branch `seo-logo`).** PR #109 merged and checked live: `/designs/`
  indexable, 27 pictures with alt text, sitemap has 7 pages + 31 pictures, all pictures load (200). Web search for
  `site:dilowish.com` found nothing yet (expected: the site was hidden until today). This branch: favicon 48/96/192 +
  `/favicon.ico`, square logo (`/icons/icon-512.png`) and site name "DILO Wish" (also "DILO", "dilowish.com") in the
  home page's structured data; `/studio/` → canonical `/invitations/`, removed from the sitemap. **Founder next:**
  Google Search Console (`docs/GOOGLE_SEARCH_CONSOLE.md`): verify dilowish.com, submit the sitemap, request indexing.
- **22 Dec — DILO pictures in Google Images (branch `seo-images`).** PR #108 (SEO) merged and checked live: robots.txt,
  sitemap, index/noindex and titles all correct on dilowish.com. New public page `/designs/`: a real picture of all
  27 invitation designs (`public/designs/*.jpg`, 19–53 KB each, 880 KB in all) with name, Hindi name, description,
  alt text and a Preview link; image sitemap (designs, logo, mascot, nimantran photos); alt text on the nimantran
  photos; "Designs" link in the welcome footer. New designs: run `node scripts/design-images.mjs` (with
  `npm run serve`) and commit the new picture. New "DILO" cloud environment lets sessions open dilowish.com.
- **22 Dec — DILO in Google search (branch `seo-google`).** Founder: "dilo ko google mein search ke liye competable
  bnao". Live site only: 6 public pages (`/welcome/`, `/invitations/`, `/studio/`, `/nimantran/`, `/early-access/`,
  `/privacy/`) say "index" with title, description, canonical and link preview; `robots.txt` + `sitemap.xml`;
  Organization/WebSite structured data on `/welcome/`. Everything else (app, admin, `/i/`, Studio edit/view,
  DreamLive) stays "noindex"; the phone build stays out of search. Decision T24, note `docs/notes/seo-google.md`.
  After merge, founder task: add dilowish.com in Google Search Console (DNS check in Cloudflare) and submit the sitemap.
  Same PR: popular search words from Google Trends India (invitation card, wedding card, invitation card maker,
  grah pravesh invitation card +160%, wedding invitation website +250%) in titles/descriptions/keywords; hashtag
  list for posts in `docs/SEO_KEYWORDS.md`.
- **22 Dec — PR #56 closed without merge (founder: "56 band kar do").** Its birthday photo and "opens at the top" fixes
  are already in main in a newer form (`coverPhoto` + "Our Story", `InvitationRenderer.tsx` scrollTo). Branch kept.
- **21 Dec — DILO Wish product film (kept out of the repo, `/home/user/dilo-videos/` in that session).** Real preview
  screens with a cursor and filled forms, voice "Raunak M" (excited + warm Hinglish), music `royal-ceremony`
  (Pixabay, alex-morgan). 4K and 1080p versions.
- **19 Dec — DreamLive 1-minute demo video (kept out of the repo; `docs/demo/` is in .gitignore).** Recorded from the phone build (main) with a
  Playwright script, with a Hindi/Hinglish voiceover. The founder chose the reel-style voice "Raunak M" for all DILO
  videos (DILO_decisions.md 11b). The founder's reference reel was someone else's voice, so it was not cloned.

- **19 Dec — Storage safeguards + admin storage (same branch `dreamlive-7`, PR #106).** Founder: "admin board par storage
  dikhana laga do aur 1,2,3 point ok kro". (1) Backup photo copies ≤ 250 KB (big photos are re-made as a smaller JPEG for
  the backup; the phone keeps its own); (2) max 20 backup photos per person, extra ones stay on the phone with a note;
  (3) Admin → Overview → **Storage · जगह**: photos & files vs 1 GB, database vs 500 MB (green / yellow 70 % / red 90 %),
  per-bucket files and size, DreamLive backup users. Migration `0018_dreamlive_limits_admin_storage.sql` (bucket limit
  256000, `dl_media_room()` in the upload policy, admin-only `admin_storage()`): tested locally (10/10) and **APPLIED
  live 19 Dec 2026** (checked: limit 256000, new upload policy, anon can't call admin_storage). Live use then: photos 3
  files / 0.19 MB, database 13 MB.

- **19 Dec — DreamLive step 7a (branch `dreamlive-7`) — backup & sync on the website.** Dashboard "☁️ Backup & sync":
  off until the signed-in person turns it on (consent text says notes, amount and photos are saved privately). Sync
  when the dashboard opens + "Sync now": newer copy wins both ways, deletes reach the other phones (tombstones),
  replaced photos leave the backup, "Delete my backup" (dreams stay on the phone), "Turn off". Migration
  `0017_dreamlive.sql` (one private JSON row per dream, private `dreamlive-media` bucket, 50-dream limit, owner-only
  functions) was tested locally (30/30) and **APPLIED to the live project on 19 Dec 2026** (founder's approval; checked: RLS on,
  anon can't read or save, no direct inserts, private 400 KB bucket, 0 rows). PR #106 can be merged. Phone build shows "available on dilowish.com". PR #105 (live
  countdown) was still open; it also got a "✏️ Change photo, date or time" link. Next: 7b (Android app sync).
- **19 Dec — DreamLive live countdown page (branch `dreamlive-live`).** Step 6 merged (PR #104). Founder asked for a
  wallpaper whose countdown moves by itself on the website. Honest answer given: a website can't set or change the
  wallpaper; it built instead `/dreamlive/live/?id=` (dashboard "⏳ Live countdown" on active dreams with a date):
  full-screen dream photo, days · hours · minutes · seconds ticking every second to the exact date + time in the
  dream's own time zone (`timeLeft`/`targetInstant` in `lib/dreamlive/types.ts`), today / passed / no-date wording,
  ← → / swipe / arrow keys between active dreams, "Keep screen on" (Wake Lock, only where offered), Full screen,
  "Put it on my home screen" steps (Android Chrome, iPhone Safari). No amount, why or personal photo. On the phone only.
- **18 Dec — DreamLive step 6 (branch `dreamlive-6`) — Android: lock-screen fallback + device tests.** Step 5 merged
  (PR #103). App: **Lock-screen picture mode** (for phones whose lock screen ignores live wallpapers): puts a still
  dream picture on the lock screen only (`SET_WALLPAPER`, FLAG_LOCK), checks with JobScheduler every 15 min or the
  chosen interval (6 h for "only when I tap"), writes only when the dream or day changed; off until the person turns
  it on after a warning (their old lock picture is not kept). **Phone report**: model, Android version, events,
  dream changes, CPU time spent drawing — numbers only, shared only by the person. CI now also runs 7 device tests on
  Android 8 and Android 14 emulators (all 7 pass on both; one lock picture ≈ 20 ms on the emulator). Real phones + battery: not yet —
  `docs/DREAMLIVE_DEVICES.md` collects reports. Next: step 7 account sync (migration 0017, needs approval).
- **18 Dec — DreamLive step 5 (branch `dreamlive-5`) — Android test app.** Step 4 merged (PR #102). Dashboard has
  "📱 Android app pack": a `.zip` (pictures of the active "use for wallpapers" dreams, max 20, drawn WITHOUT the
  countdown + `manifest.json` saying where the app writes today's "N days to go"). New `android/` (Kotlin, no
  permissions, no internet, no AndroidX): `core/` (pack checker, rotation rules, countdown — 18 unit tests, one uses a
  real pack made by the website) and `app/` (live wallpaper: lock picture on the lock screen, home picture after
  unlock, new dream when the screen turns on — interval Every time / 5 / 10 / 15 / 30 / 60 min / Only when I tap,
  in order or random). `.github/workflows/android.yml` builds a test APK (Actions → Artifacts →
  dreamlive-test-apk, 14 days). Not yet tried on a real phone; battery not measured; some phones' lock screens
  don't show live wallpapers (step 6). Cloudflare "Workers Builds" fails on every branch (also PR #100–102); main is fine.
- **18 Dec — DreamLive step 4 (branch `dreamlive-4`) — Phase 1 (website) complete.** Step 3 merged (PR #101).
  Achieved dreams get "🏆 Real photo & card" and a 🏆 Gallery link. `/dreamlive/achieved/` = gallery of dreams that came
  true; `?id=` = "You did it!" page: achieved date (not in the future), real-life photo (≤ 400 KB), story (≤ 1000,
  private), and a "Dream vs Real" card (1080 × 1350: dream photo beside real photo, dates, days from dream to real,
  story only if switched on) to save or share. Amount, why and personal photo never on the card. Old/unused photos are
  removed from the phone. No migration (0017 stays with step 7 sync). Next: step 5 Android live wallpaper (needs
  founder go-ahead: Kotlin app, test APK).
- **18 Dec — DreamLive step 3 (branch `dreamlive-3`).** Step 2 merged (PR #100). New `/dreamlive/canvas/?id=`
  ("✏️ Edit freely" on the Wallpaper page): tap the picture to pick the photo, the design words or your own text;
  drag to move, pinch to resize (also arrow / A− A+ buttons and sliders, so it works without touch). Photo zoom
  (crop), brightness, contrast; 5 fonts; colours; colour wash (bottom/top/everywhere); up to 5 own text lines;
  layer order; undo/redo (30 steps); draft autosave on the phone (restored on reopen, Discard); warning when words
  go under the lock-screen clock or shortcuts; Save / Save picture / Reset. Edits live in `wall.edit` (still spec 1,
  checked by `normWall`). Next: step 4 achievement gallery.
- **18 Dec — DreamLive step 2 (branch `dreamlive-2`).** Step 1 merged (PR #99). New `/dreamlive/wallpaper/?id=`
  (🖼 Wallpaper button on each dream): 10 truly different designs (Royal Gold, Midnight Luxury, Cinematic Vision,
  Spiritual Aura, Billionaire Lifestyle, Elegant Minimalism, Himalayan Serenity, Modern Architectural, Golden
  Manifestation, Personal Magazine Cover), ✨ Auto layout (best design per category), lock/home preview with clock and
  icon guides, field toggles + Privacy mode (photo only), photo position/brightness, PNG sized for the phone's screen
  (Save / Share), style saved on the dream (`wall`, spec 1). Amount, "why" and personal photo are never drawn; home
  screen = title, date, days only. One renderer `lib/dreamlive/render.ts` (preview = export). A website can't set
  the wallpaper itself: the page shows the Gallery steps; the Android app (step 5) will do it. Next: step 3 canvas editor.
- **18 Dec — DreamLive step 1 (branch `dreamlive-1`).** Founder chose every recommendation (T23). `/dreamlive/` works
  without signing in, saved only on the phone: dashboard (photo, date, days left in the dream's time zone, progress,
  next step; reorder, pause, achieved, archive, delete with confirm), `/dreamlive/edit/` (16 categories + own category,
  name, date, time, time zone, affirmation with one-tap suggestion, dream photo and own photo up to 400 KB with EXIF
  removed, why, private amount, progress, milestones, action steps, "use for wallpapers"). Daily has a DreamLive tile.
  Next: step 2 — 10 wallpaper designs, auto layout, PNG export.
- **18 Dec — DILO DreamLive: Phase 0 plan (branch `feature/dilo-dreamlive`, docs only).** Founder's brief V2.0
  (dream board + smart Android wallpaper). Plan, data model, Android wallpaper design, device/battery/security/test
  plans and costs: `docs/DREAMLIVE_PLAN.md`. Overlaps the Manifestation plan (vision board, affirmations) — proposed
  to fold it in. Waiting for founder decisions DL1–DL10; nothing built.
- **17 Dec — Special Delivery is LIVE.** PR #96 merged; migration 0016 applied to the live Supabase project (founder
  approved; row `baby-delivery` checked). All three concept designs (Express, Chat, Delivery) are live.
- **17 Dec — Special Delivery (PR C, branch `delivery`).** New baby-shower design `baby-delivery`: a kraft parcel
  ("FRAGILE · Handle with love", To/From label) that opens with peeling tape, lid and balloons; tracking timeline with
  the Godh bharai highlighted and an optional "Due month"; a checkpoint per function; address; note; RSVP with a
  DELIVERED stamp only after a real save. Gender-neutral by rule (PCPNDT). New optional field `dueMonth` (editor shows
  it only for this design). Migration `0016_special_delivery.sql` — **not applied live yet**. All three concept PRs done.
- **17 Dec — Love Story Chat is LIVE.** PR #94 merged (with the filter names of PR #93); migration 0015 applied to the
  live Supabase project (founder approved; rows `wedding-chat`, `engagement-chat` checked). Next: PR C Special Delivery.
- **17 Dec — Love Story Chat (PR B, branch `chat`).** New design for wedding (`wedding-chat`) and engagement
  (`engagement-chat`): a phone lock-screen notification opens a chat where the couple "tell" the guest — story, "We're
  getting married/engaged!", date card, one card per function, venue card with directions, message, "You were added to
  …" (with the family's name on a Guest Pass link) and a reply card (RSVP). "Can't wait to see you" shows only after a
  real save. Migration `0015_love_story_chat.sql` — **not applied live yet**. Branch also carries the filter-name commit
  (PR #93). Next: PR C Special Delivery.
- **17 Dec — Wedding filter names (PR `community-labels`).** Founder asked: the Studio community filters now read
  "All Wedding Designs", "Hindu / Muslim / Sikh / Christian Wedding Design" (was "All", "Hindu", …).
- **17 Dec — Shaadi Express is LIVE.** PR #91 merged; migration 0014 applied to the live Supabase project (founder
  approved; row `wedding-express` checked).
- **17 Dec — Shaadi Express (PR A, branch `express`).** New wedding design `wedding-express`: departure-board cover,
  ticket (PNR, PNG download/share), one station per function (Hindi + English names), route, destination, "Confirm your
  berth" RSVP with a CNF stamp only after a real save. Shared `components/invite/book/` now holds page turning, music,
  RSVP form and footer for the passport and the train. Migration `0014_shaadi_express.sql` — applied live 17 Dec.
  Next: PR B Love Story Chat, then PR C Special Delivery (plan `docs/INVITE_CONCEPTS_PLAN.md`).

- **17 Dec — Plan: 3 concept invitations (branch `concepts-plan`, no PR yet).** Shaadi Express (train), Love Story Chat
  (wedding + engagement), Special Delivery (baby). Plan: `docs/INVITE_CONCEPTS_PLAN.md`. Waiting for founder decisions D1–D5
  and a yes; nothing built.

- **17 Dec — Wedding Passport is LIVE.** PR #89 merged, Cloudflare deploy succeeded, migration 0013 applied to the live
  Supabase project (founder approved; row `wedding-passport` checked). Round 2 added the real-passport cover (gold foil,
  compass, thread + plane, shiny chip, RSVP ticket peeking), opening sequence, passport data page, heart-loop flight
  path and RSVP boarding-pass card. Canva samples: passport cover DAHd9ErBArQ, boarding pass DAHd9NrOfuM; the airmail
  one failed (Canva AI credits used up, reset 12 Jan).
- **17 Dec — Wedding Passport design (PR `passport-plan`).** New wedding design "The Wedding Passport" (founder said yes).
  Its own renderer (`components/invite/passport/`): leather cover → welcome → identity → a visa stamp page per function
  → destination (directions) → two boarding passes (LOVE-001/002, PNG download, Share, QR on the published link,
  "not a travel document" note) → final → RSVP with an "ENTRY APPROVED" stamp only after a real save. Swipe, arrows,
  dots, desktop two-page spread, reduced motion. Same editor, link, RSVP and music as other designs. Migration
  `0013_wedding_passport.sql` (one template row) — applied live 17 Dec.
  Plan: `docs/WEDDING_PASSPORT_PLAN.md`, QA: `docs/qa/WEDDING_PASSPORT_QA.md`.
- **14 Dec — Music choices (PR `music-choices`).** 8 of the founder's 9 uploaded tracks are now tunes in the editor (10 in
  all), each checked on its Pixabay page (Pixabay Content License) and listed in `public/music/CREDITS.md`; trimmed to
  ≤ 1:30, 48 kbps mono (0.2–0.54 MB). The tune list shows "for this occasion" first, and "▶ सुनें" plays 15 s before
  choosing. New-occasion designs got their own tune (engagement: Romantic Piano / Royal Ceremony; baby shower:
  Sweet Lullaby / kids Happy Birthday; griha pravesh: Ceremony Strings / Shehnai). Not used: echoes_of_lumen (no
  Pixabay page found). No DB change.
- **14 Dec — Music library uploaded (PR `music-library`).** Founder's 9 tracks (3 birthday, 3 wedding invitation incl.
  one shehnai, 3 ceremony) are in `music-library/` with a table in its README. Not used by the app yet and not served
  on the site. File names look like Pixabay; licence still to be checked per track before any goes into
  `public/music/` (trim + 48 kbps mono first).
- **14 Dec — `/nimantran/` fix (PR `nimantran-fix`).** Live designs were cut off in the small phone frames (designs are
  made for a 375 px phone). Now they render at 375 px and are scaled down to fit. Hindi eyebrow lines no longer use
  letter-spacing (it broke Devanagari letters apart).
- **14 Dec — Promo invitation `/nimantran/` + everything free (PR `nimantran`).** Envelope opening, all occasions with
  every design name, 6 real tappable invitations, features, DILO app section, the founder's closing line, WhatsApp
  share link (wa.me with the occasion list), feedback link, OG image `public/nimantran/og.jpg`. Pictures from Canva
  AI are only small 160 px copies (canva.com is blocked here); full size is in the founder's Canva. Free for all (T22):
  demo default package is Luxury; **migration 0012 (and 0011) NOT applied live yet**, need the founder's OK.
- **14 Dec — Creative Studio Phase 4 (PR `studio-phase4`).** Engagement, Baby Shower, Griha Pravesh are open in the
  studio, two designs each, each with its own opening and inside look (T21): Boarding Pass to Forever (tear the
  ticket stub), The Sagai Issue (magazine cover, turn the page), Cloud Nine (pastel sky + cot mobile), Chudiyon ki
  Khanak (bangle stand), Nayi Chaabi (key + house lights up, blueprint inside), Shubh Aangan (kalash + rangoli,
  Hindu). New fonts: Playfair Display, Baloo 2, Space Mono (free, OFL). Occasion words in `lib/invite/occasions.ts`
  (`WORDS`, `isPair`). **Migration 0011 is NOT applied yet** (needs the founder's OK); until then the live site
  cannot save invitations with these six designs (preview works). Music: still the two tracks (no new music yet).
- **14 Dec — Smaller music (PR `music-smaller`).** Both tracks re-encoded to 48 kbps mono: wedding 1.51 MB → 0.76 MB,
  birthday 1.05 MB → 0.53 MB (same length). Music only downloads when a guest opens an invitation. Checked: invitation
  code is only on /invitations, /studio, /i (about 29 KB gz for all 16 designs). PR #82 (5-step editor) merged and live.
  Also made: Instagram post + story images and caption (not in the repo). Login confirmed: email + password, email only
  once at sign-up and for password reset (T18).
- **14 Dec — Creative Studio Phase 3: 5-step editor (PR `studio-steps`).** Builder now has a step bar Design →
  Details → Appearance → Preview → Publish, "Next" buttons, an Appearance card (colours, language, opening, music)
  and a Publish card with a ready-checklist and "same link" note. One page, nothing hidden; old tests unchanged.
  Brand colours: kept (T20). Still open: Urdu vs T3, Canva, AI cost.
- **14 Dec — Creative Studio brief: Phase 1–2 done, no code (PR `creative-studio-audit`).** `docs/CREATIVE_STUDIO_PLAN.md`
  (repo audit, gaps, conflicts, 9-phase plan) and `docs/CANVA_INTEGRATION_AUDIT.md` (Canva can't make the
  interactive same-URL card; native editor stays the core). Waiting for founder: brand colours, Urdu vs T3,
  Canva use, AI cost.
- **13 Dec — Luxury invitation collection (PR `lux-cards`).** Five new designs, each with a new opening never used
  before: Sheesh Mahal (mirror palace, Hindu wedding), Shahi Farmaan (royal scroll + wax seal, all weddings),
  Mughal Bagh (walk through arches, Nikah), Emerald Jewel Box (birthday), Champagne Toast (birthday). Luxury
  package can also pick these openings. Live site needs migration `0010_luxury_templates.sql` (adds the 5 ids)
  — **applied live 13 Dec 2026 (founder approved)**; safe to merge.
- **13 Dec — Gift finder on the front page (PR `gift-front`).** Founder: no login needed. `/welcome/` now has a
  "🎁 Gift finder" button under Invitation cards; `/gifts/` back link goes to `/welcome/`. Profile link stays.
- **13 Dec — Gift finder v1 (PR `gift-finder`, decision T19).** `/gifts/` (Profile → 🎁 Gift finder): type a product
  or barcode → search links to Amazon.in, Flipkart, Croma, Reliance Digital. No AI, scraping or affiliate yet.
  Next (each needs approval): camera barcode scan, affiliate links, real prices, substitutes.
- **10 Dec — Welcome letter in the app (PR `welcome-letter`, founder chose option A).** Live site: new account →
  verify email → welcome tour → **the founder's welcome letter** (`/letter/?welcome=1`, "Continue to my DILO") → Home.
  Profile → "💌 Welcome letter" opens it any time. No email is sent (option B, a welcome email via Resend, needs
  separate approval). Letter text now says "Write to me from Profile → Send feedback" instead of "reply to this email".
- **10 Dec — Live Admin dashboard (PR `admin-live`). Migration 0009 is LIVE (applied 10 Dec with the founder's "Haan, migration laga do"); checked: anon cannot call the admin_* functions, a non-admin gets "Not allowed.", advisor shows only the known kinds of notes.**
  `/admin/` on dilowish.com now uses the real account: tabs Overview (totals + by city), Invitations (change package),
  Feedback, Early access, Survey; a Home card for admins. Reads only through new admin-only functions
  (`admin_overview`, `admin_feedback`, `admin_early_access`, `admin_survey`, `admin_invitations`), each checking
  `is_platform_admin()` on the server; nothing changes or deletes data; tables stay closed to everyone else.
  DB tests 15/15 (both orders).
- **10 Dec — Founder is DILO Admin (live DB, founder's "Haan, mujhe admin bana do").** One row added to
  `platform_admins` (the founder's account, created 7 Dec). Now they can switch an invitation's package
  (Basic/Premium/Luxury) and open `/admin/`. Other users unchanged (Basic until payment, T7).
- **10 Dec — Reset link fix (PR `reset-link-fix`).** Logs showed the reset link was opened (Gmail → Supabase verify →
  redirect) but no new password was ever saved: Supabase sent people to the home page (our `/auth/confirm/` address is
  not yet on its Redirect URLs list), where the `#access_token` was ignored. Now any page forwards such links to
  `/auth/confirm/` → "Choose a new password". Founder should still add the Redirect URLs (docs/password-login-setup.md).
- **10 Dec — State + city picker (PR `city-state`).** Founder: "State complete नहीं है". Now: pick the **State / UT
  first** (all 28 states + 8 UTs + Outside India), then its city (~440 cities, each state also has "Other city in …").
  `lib/cities.ts` + `components/app/CityPicker.tsx`, used in New community and the Survey. Old city ids unchanged;
  no database change (ids still a–z, 2–30 letters).
- **10 Dec — Premium login + better screen order (PR `login-premium`).** New shared look `components/auth/AuthShell.tsx`
  (glass card, icons in fields, gradient button, live password checklist, full-width Cloudflare check, desktop brand
  panel) for `/login/` and `/auth/confirm/`. Order now: Splash → Welcome → "Start free" opens **Create account**
  (header "Sign in" opens sign in) → verify email once → **welcome tour** (`/onboarding/`) → **Home**. Returning
  sign in → Home (no longer the in-between `/account/` page). Invite links (`?next=`) still win.
- **10 Dec — Password login (PR `password-login`, decision T18).** Create account = name + email + password, email
  verified once (link, or the code in the same email); sign in = email + password; "Forgot password?" → reset link →
  new password. New page `/auth/confirm/` for email links (both `?token_hash=` and Supabase's `#access_token=` style).
  Works with today's Supabase settings; founder checklist for nicer emails: `docs/password-login-setup.md`.
  Founder's own account has no password yet → use "Forgot password?" once.
- **10 Dec — No demo people on dilowish.com (PR `live-no-demo`, decision T17).** Deploy happens on merge (Cloudflare
  Workers Builds; #69 deployed with "success" at 11:53 UTC). Live database checked: no demo accounts (1 real auth user,
  kept). Live build: `/signin/` → `/login/?next=…`; app screens send signed-out visitors to the email login; no sample
  people/groups in the app state; "Try the demo" → "Sign in"; banner "EARLY VERSION". `preview/` unchanged.
  Also fixed a test race: reading the share link before the panel filled it (royal-heritage, guest-pass, audit-fixes).
  Tests: full suite 550 passed / 1 failed (that race) / 7 skipped; after the fix the 3 files ×3 = 126/126.
- **10 Dec — Migration 0008 + website (PR #69 `invite-0008`). 0008 is LIVE (applied 10 Dec with the founder's "Yes").**
  Verified on the live project: packages basic/premium/luxury passes = false/true/true; RLS on the new table; anon can
  only call `open_guest_pass` and `submit_guest_pass_rsvp`; security advisor shows only the known kinds of notes
  (SECURITY DEFINER functions callable by design, leaked-password check N/A, `platform_admins` no-policy INFO).
  Existing data untouched (feedback 1, early_access 2, invitations 0). PR #69 can now be merged.
  - `unpublish_invitation`: "Take the link down" in the Share panel; versions stay, publishing again brings the same link back.
  - `delete_invitation`: Delete in My invitations (asks first); photos are removed through Storage first, then the row
    with its versions, replies and guest passes (cascade).
  - Guest Pass in the database: table `invitation_guest_passes` (owner-only read, RLS on), codes made on the server
    (8 random letters), `open_guest_pass` sends only the family's functions, `submit_guest_pass_rsvp` caps seats.
    Premium/Luxury only (new `passes` column on packages); a downgrade switches the links off.
  - Tests: DB 160 + 52 + 38 (new) passed, both migration orders. Playwright: see the PR.
- **10 Dec — Phase C part 1: invitations saved in the account (PR `studio-cloud`).** Live site only; `preview/` unchanged.
  - Making an invitation on dilowish.com needs sign-in (email code). Exploring designs stays free.
  - Autosave goes to the account (`save_invitation_draft`, with the "changed on another device" check + Reload).
  - Publish → one permanent link `/i/?s=<slug>` that opens on **every phone**; republish keeps the same link.
  - Guests' RSVPs go to the database (no account needed); the owner sees them in the Share panel.
  - Photos go to the private `invite-media` bucket; the invitation keeps only the path; signed links show them.
  - Packages start at **Basic**; only a DILO admin can change one (no payment yet, T7).
  - My invitations lists the account's invitations; a draft made on this phone earlier can be "Saved to my account".
  - Not yet (each needs approval): delete/unpublish in the account and Guest Pass in the database (migration),
    pretty `/i/<slug>` link (Worker deploy), per-invitation WhatsApp preview, payment.
  - Tests: 545 passed, 0 failed, 7 skipped (includes 18 new in `tests/studio-cloud.spec.ts`, faked Supabase);
    contrast 16/16; secrets clean; tsc clean.

- **main** = PR #42 merged (thank-you card, "I gave" without amounts, memory wall, photos ≤ 500 KB).
- **Open PR #43** `decision-email-login`: sign-in by email code now, phone OTP later. Waiting for the founder to merge.
- **7 Dec: the real database (0002) is LIVE on Supabase** (founder's "हाँ"), after a security pass. Verified: live
  functions, columns and 82 constraints match the tested file exactly; 122 local DB tests pass (both orders);
  Supabase security advisor shows only expected notes; survey/feedback/early-access data untouched (3/1/2 rows).
  The app still uses demo data — nothing writes to the new tables until Step 2.
- **Step 2a (7 Dec, PR `step2a-login`):** `/login/` (email → one-time code → name) and `/account/` on the live build,
  `lib/auth.ts` (Supabase Auth over plain fetch, no new dependency), Turnstile ready (needs the site key),
  privacy notice updated. Founder setup: `docs/step2-setup-checklist.md` (Resend + DNS, Supabase SMTP + 2 templates,
  Turnstile, rate limits). **PR #47 merged 7 Dec.**
- **10 Dec — Full site audit + fixes (PR `site-audit`).** Report: `docs/qa/site-audit-2026-12-10.md`.
  - Fixed:
    - photo consent could re-tick itself (privacy);
    - deleting a published invitation left its link live;
    - long names ran into the palace monogram;
    - the studio forgot the occasion and community;
    - My invitations now shows which are published;
    - the draft label crowded the Skip button at 360 px.
  - Also brings in the "Preview opened at the end" fix: its commit reached the #66 branch after #66 was merged, so it
    never reached main.
  - New automatic checks: 30 pages × 5 phone widths, all 11 designs with long text, internal links.
  - **Main blocker to selling:** invitations still live only in the browser, so a shared link opens only on the
    publisher's phone. The Phase C plan is in the report and is waiting for the founder's approval (it includes a
    migration and a deploy).
  - Founder question: the audit brief's brand colours differ from the current brand. The brand was not changed.
- **9 Dec — Fix: Preview opened at the end** (in #66). Tapping "Preview ▶" in a scrolled builder kept the scroll position; a full-page invitation now always starts at the top.
- **9 Dec — Guest Pass · मेहमान पास demo (PR `invite-guest-pass`, after #65):**
  - each family gets its own link `/i/?s=slug&g=code`: their name on the cover, only their functions, seats cap the RSVP;
  - host side lives in the Share panel: add a family or many at once, WhatsApp/copy/open, opened/replied status,
    switch off, remove;
  - Premium and Luxury only.
  - **Demo only, on this phone (localStorage).** The real version needs a new `invitation_guests` table plus checks in
    `get_published_invitation` and `submit_invitation_rsvp`. That is a migration, so it needs the founder's approval.
  - Not built yet: a QR per family.
- **9 Dec — Wish Box removed from invitations (PR `invite-remove-wishbox`, decision T16; #63 and #64 merged):**
  - builder step and invitation section removed;
  - samples and package text updated;
  - community Dream Wishes untouched.
  - Suggested next unique features: `docs/plans/invitation-next-features.md`. First pick: **Guest Pass** (each family
    gets its own invitation link). Waiting for the founder's go.
- **9 Dec — Royal Heritage + customer dashboard (PR `royal-heritage-studio`, built on #63):**
  - **Design:** new palace opening (gold monogram, marble doors, Skip, reduced motion), the brief's colours plus 3 approved
    palettes, bride & groom portraits with parents, countdown, gallery, function end time / description / photo.
  - **Dashboard:**
    - packages Basic / Premium / Luxury with locks; autosave with debounce plus Save;
    - language hi / en / both; phone / tablet / desktop preview;
    - **Publish → permanent link `/i/?s=…`** (draft private until published), versions plus Restore;
    - Share (WhatsApp, copy, QR); RSVP with name and message, replies list.
    - Demo: all on this phone.
  - **`0007_invitations.sql` is LIVE on Supabase (9 Dec, founder's "हाँ").** Checks after applying:
    - RLS is on for all 6 tables; no write grants; visitors can't read invitations or RSVPs, create, or run internal functions;
    - an unknown link returns nothing;
    - the `invite-media` bucket is private, 200 KB, images only;
    - the advisor shows only the expected notes;
    - feedback and early-access data are untouched (1/2 rows).
    The app still uses demo data; Phase C wires the dashboard to these tables.
  - Audit: `docs/qa/royal-heritage-audit.md`. The brief asked for password login; decision 10 (email code) was kept.
- **9 Dec — Family + Wish Box (PR `family-wishbox`; #61, #62 merged):** builder step 8 Family (bride's side / groom's
  side, or one family for a birthday; name + relation, up to 12 each) → invitation accordion "हमारा परिवार".
  Step 9 Wish Box: note + up to 12 gift ideas (things/experiences). Guest: "I'll bring this · मैं लाऊँगा" → "I gave ·
  मैंने दिया" (+ Undo), kept on the guest's phone in the demo. **Record only:** wishes mentioning money/cash/UPI/₹/shagun
  are flagged in the builder and never shown to guests; page says DILO never takes or handles money. Next: Blessings
  wall, short link + QR (both need publishing/real data).
- **9 Dec — Photos in invitations (PR `invite-photos`, builds on #61):** builder step 7 "Photos & our story":
  couple/main photo (shown in the arch) + "Our Story" / "Memories" up to 6 photos with year + line; photos made ≤ 200 KB
  on the phone; if the phone runs out of space the photo is not kept and a message says so. Invitation shows tilted
  polaroids to swipe; tap → big photo view (prev/next, Escape). Samples show "photo" frames. Demo: photos stay on this
  phone (upload to Storage comes with publishing).
- **9 Dec — Premium step 1 (PR `function-pages`):** every function opens its own page (own colour + icon + mood line,
  date/time/place/dress code, Directions, Add to calendar .ics, Yes/No RSVP, previous/next). Main RSVP now asks how many
  guests and which functions. **5 new designs, each opens differently:** Haveli Darwaza (carved doors + diyas, Hindu),
  Kamal Bloom (lotus blooms, every family), Sitaron ki Raat (lanterns rise in a starry sky, Muslim), Prem Kahani
  (leather storybook opens, every family), Velvet Gift (gift box: ribbon + lid, adult birthday). Fonts Cinzel and
  Great Vibes (OFL). Total: 8 wedding + 3 birthday designs. Next: photos (couple photo + Our Story), then Family,
  Wish Box, Blessings wall, short link + QR.
- **9 Dec — Static dropped; interactive invitations are the product (PR `interactive-invites`, decision T15):**
  founder: one-page cards won't sell. Removed the Static catalogue, card, editor and ₹299 price (old `/templates/`
  links redirect to `/invitations/`). `/invitations/` = the Studio (no sign-in) with a community filter and 4 new
  original interactive designs: **Chandni Nikah** (Muslim), **Phulkari Karaj** (Sikh, ੴ), **Ivory Vows** (Christian,
  curtain), **Confetti Party** (kids birthday), plus Royal Heritage and Black & Gold. Price note: "shown with GST before
  any payment" (price open). Next: T13 premium features — per-function pages with own colour + add-to-calendar + per-event
  RSVP, Our Story photos, Family (bride/groom side), Wish Box (record only), Blessings wall, short link + QR.
- **9 Dec — Templates step 2 + public Invitations page (PR `templates-step2`):** founder: "people can't reach the
  invitation page directly". New public `/invitations/` (no sign-in): two doors — ready-made designs (`/templates/`) and
  the free Invitation Studio (`/studio/`). Welcome page has a big "Invitation cards · निमंत्रण कार्ड" button (phone) and a
  nav link (desktop). Step 2: preview → "Make it yours" → `/templates/edit/?id=…` — type names, date, place etc. and the
  card changes live (card stays on top on phone); draft kept on this phone per language; Reset to sample; SAMPLE mark
  stays; price box + buy disabled (T7). Next: step 3 = payment (needs T7 decision), then download/share + lock (T9).
- **9 Dec — Templates step 1 (PR `templates-page`):** `/templates/` with 3 tabs: **Static (live)**, Animated and Premium
  ("Coming Soon", no price). 6 original static designs (Hindu, Muslim, Sikh, Christian weddings; kids + adult birthday)
  in हिन्दी / English / ਪੰਜਾਬੀ, filters (occasion, community, language), watermarked "SAMPLE · DILOWISH" previews,
  dilowish.com footer, price ₹299 + GST 18% ₹53.82 = ₹352.82 shown before payment, buy button disabled (T7 open).
  Home has a Templates link. Demo data only. **Punjabi text needs a native speaker's check.** Next: step 2 (fill your
  own names + live preview), then payment once T7 is decided.
- **9 Dec — Templates business rules recorded (PR `templates-rules`):** founder's 14 rules (T1–T14) added to
  `DILO_decisions.md` ("Templates business"), full handoff (8 premium cards, build order, research links) in
  `docs/templates-business-handoff.md`. Static ₹299 + GST; Animated/Premium "Coming Soon"; payment method pending (T7) —
  no payment code yet. Next (needs founder's go): step 1 = Templates page with 3 categories. Open: PR #56 (birthday photo +
  cover scroll) needs build + tests.
- **9 Dec — invitation bug fixed (PR `fix-invite-date`):** founder saw the date vanish right after opening the mauli
  and come back only after scrolling. Cause: the fade-in mark was a CSS class added by hand; React rewrote the section's
  className on reveal and wiped it. Now the mark is a `data-in` attribute React never touches. Test reproduces the bug
  (opacity 0 before the fix) and passes after; Playwright 434, contrast pass.
- **7 Dec — first real login worked** (founder's own email; code email arrived via Resend). Saving the name then
  failed ("Something went wrong"): live log showed `permission denied for function has_payment_details` — the payment
  check inside table rules wasn't allowed for signed-in people, so ALL direct saves (profile, wishes, community/event
  photos) were refused. Local tests missed it because the test stub gave functions to everyone. Fix: migration
  `0006_payment_check_grant.sql` (one grant) + the stub now matches live + 3 new DB tests (160 ×2). PR `fix-name-save`.
  **Applied live 7 Dec (founder's "हाँ").** Then a full audit on live, every write inside a transaction that was rolled back
  (nothing kept; verified 0 rows after): as the real user — name/bio, birthday, payment text blocked, community + cover
  path + photo upload, other-folder upload blocked, celebration + photo path, wishes add/move/edit, "I gave" with selfie,
  covered + thank card, invite create/preview, notifications, remove my record, birthdays — all OK. As an outsider:
  sees 0 of everything, can change nothing, can't invite/add wish/upload/"I gave". As a visitor: no access.
  Repo/build: no secrets (only the publishable key), npm audit 0. Supabase advisor: only known notes + performance
  hints (RLS `auth.uid()` → `(select auth.uid())`, foreign-key indexes) — fine at our size, do in Step 4.
- **Email login setup (7 Dec, founder + PR `turnstile-site-key`):** Resend account (Free) ✅, domain dilowish.com
  verified (Tokyo; only `send`, `rsend`, `resend._domainkey` records added, old MX untouched) ✅, Supabase custom SMTP
  (`login@dilowish.com` via smtp.resend.com) ✅, templates "Confirm sign up" + "Magic link" with `{{ .Token }}` ✅,
  Site URL + redirect `https://dilowish.com/**` ✅. Turnstile widget "DILO login" made; its public SITE key is in
  `config/public-supabase.json` (this PR). **Next, only after this PR is merged and live:** Supabase → Attack Protection
  → Captcha ON (Turnstile, secret key pasted there by the founder); then rate limits; then test login on dilowish.com.
- **Step 3b (7 Dec, PR `step3b-photos`):** photos in private Supabase Storage on the live app. New migration
  `0005_photos.sql` (private bucket `photos`, 200 KB, JPG/PNG/WebP; folders `<user>/` = my profile photo + "I gave"
  selfies, `c/<community>/` = cover/photo (owner/admin), `e/<event>/` = celebration photo/card (organisers);
  reading needs the same right as seeing the thing; photos are shown through 1-hour signed links). **Applied to
  Supabase 7 Dec (founder's "हाँ", after backup #4 ✅).** Verified live: bucket private, 200 KB, JPG/PNG/WebP;
  `photo_access` matches the tested file exactly (md5 de239ed4…); anon can't run it; 3 storage policies (see/add/remove,
  no update); 4 path checks; survey/feedback/early-access untouched (3/1/2). Advisor: only expected notes. App: upload/sign/remove (`lib/real/photos.ts`), a photo shows only after it
  is really saved (no local-only copies), every photo is now made ≤ 200 KB (founder, 7 Dec; was 500 KB), event photos too, the thank-you
  card shows givers' photos from the database. DB tests 157 ×2, Playwright 432, contrast pass.
- **PR #50 (Step 3b) merged 7 Dec 10:47 UTC.**
- **PR #49 (Step 3a) merged 7 Dec.**
- **Step 3a (7 Dec, PR `step3a-invites`):** joining by invite link on the live app. New migration
  `0004_invites.sql` (join note, `invite_info` preview = community name only, `revoke_invite`, `pending_requests`
  with names for approvers, 20 requests/day). **Applied to Supabase 7 Dec (founder's "हाँ", after backup #3 ✅).**
  Verified live: the 4 functions match the tested file exactly (md5 7cfe5c87…), anon can only run `invite_info`
  (+ survey counter), survey/feedback/early-access data untouched (3/1/2). Advisor: only expected notes. The code is shown
  only on the phone that created it (DB stores a hash). Login follows `?next=` (site paths only). DB tests 140 ×2,
  Playwright 420 pass. Next: 3b photos in Supabase Storage (needs another migration + "हाँ").
- **PR #48 (Step 2b) merged 7 Dec 07:48 UTC.**
- **Step 2b (7 Dec, PR `step2b-real-store`):** when a real account is signed in on the live build, the same store
  (`lib/demo/store.tsx`, "live mode") reads from Supabase (`lib/real/load.ts`) and writes through the database
  functions; demo people are hidden, banner says "EARLY VERSION · Your real account". Works live: create community,
  celebration (incl. surprise), wishes (add/edit/reorder/covered), "I gave", confirm/remove, reveal, notifications,
  profile + birthday, roles/remove/leave, block, report. **Not yet live (says "coming soon"):** invite links and
  join requests, moderation actions, admin, self-delete, photo uploads (photos stay on the phone) → Step 3/4.
  Preview build (phone) unchanged: demo only. Tests: 408 Playwright pass (8 new, fake Supabase).
- **Next (agreed 5 Dec):** make DILO live with real accounts — the **same app**, nothing rewritten. Only the data part
  (`lib/demo/store.tsx`) moves to Supabase. Start when the founder says "शुरू करो" (travelling on 5 Dec).
  1. ✅ Step 1 (done 7 Dec): update migration `supabase/migrations/0002_core_schema.sql` for the 5 Dec decisions (no amount, photo consent,
     thank-you cards) + a simple manual backup checklist. **Apply to Supabase only after the founder's separate "हाँ".**
  2. Step 2: email-code login + **"I'm not a robot" check (Cloudflare Turnstile, free; founder asked 7 Dec)** + the store on Supabase; each person sees only their own communities (RLS).
     Logged-in people do not see the demo personas (Priya, Neha, Amit…); the demo can stay as a "sample" on /welcome/.
  3. Step 3: photos in Supabase Storage (≈200 KB) and joining by invite link.
  4. Step 4: before going live — security, spam/abuse check, daily limits, report button on every wish,
     two-factor list (Supabase, Cloudflare, domain email, backup Google account).

## Founder's open questions / answers

- WhatsApp: the share button needs no number. A future bot needs its own number → a **new prepaid SIM** for DILO,
  not the personal number (registering a personal WhatsApp number on the Business Platform removes its chats).
- Backups: manual on the Supabase Free plan for now (weekly in the pilot).

## Log (newest first)

- **7 Dec 2026 (evening)** — PR #48 merged. First DB backup ✅ (run #3; after fixing the secrets: brackets left in the
  DB link). File kept in the DILO Google Drive (dilowish.hq). Step 3a invite links (PR #49); migration 0004 applied live.
- **7 Dec 2026 (later)** — Step 2a merged (PR #47). Step 2b: the app's store on Supabase for real accounts (PR `step2b-real-store`).

- **7 Dec 2026** — Security pass on 0002 (payment block on all text, surprise-organiser fix, signup-name fix,
  community limit); 0002 applied to Supabase. Step 1 (database preparation + backup checklist). Founder asked for a "not a robot" check at login → Turnstile in Step 2.

- **5 Dec 2026** — Decisions file (PR #41), thank-you card work (PR #42), email-login decision (PR #43), this status file.
- **4 Dec 2026** — Invitation Studio with Pixabay wedding/birthday music (PRs #39, #40).
- **3 Dec 2026** — Survey page (PRs #37, #38), splash + power-on tune, welcome and home redesign (PRs #32–#36).

## Other lab work

- Non-DILO work (e.g. the **Early Entry Index** crypto scanner built on 5 Dec, a claude.ai artifact) is tracked in the
  lab repo `ai-developer-lab`, file `lab/STATUS.md`.
