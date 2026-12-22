# DILO DreamLive — Phase 0: audit, plan and decisions (18 Dec 2026)

Founder's brief: "DILO DreamLive — Master Product & Development Prompt V2.0" (dream board + smart Android wallpaper).
The pasted brief stopped at "Phase 3 — Complete Integration"; anything after that is not covered here.
**This is Phase 0 only: documents, no code.** The brief itself asks for Phase 0 first, and the house rule is
"show findings and the plan before major architecture changes". Nothing is built until the founder decides
DL1–DL10 (section 12).

Contents: 1 audit · 2 overlap with planned modules · 3 product requirements · 4 architecture · 5 data model ·
6 wallpaper engine (Android) · 7 device compatibility · 8 security & privacy · 9 images & licensing ·
10 costs & dependencies · 11 tests · 12 founder decisions · 13 roadmap · 14 honest limits.

---

## 1. Audit of the current DILO repository

| Area | What exists today | Use for DreamLive |
|---|---|---|
| Framework | Next.js 16 **static export**, React 19, Tailwind 4. Two builds: `preview/` (phone, demo data) and `site/` (dilowish.com on Cloudflare Workers). | New route `app/dreamlive/` works in both builds. |
| Server code | **None.** All server logic is Postgres functions + Row Level Security in Supabase. | Any AI or image-search key needs a new Supabase Edge Function (decision DL5/DL6). |
| Auth | Email-code sign-in (Supabase Auth) in the live build; demo store on the phone build. | Dreams are tied to `auth.uid()`. |
| Database | Supabase Free, migrations `0001`–`0016`, insert/owner RLS patterns, `test:db` runs every migration on a local Postgres. | New migration `0017_dreamlive.sql`, owner-only RLS. |
| Photos | `lib/image.ts` compresses on the phone to **≤ 200 KB** (founder rule, 7 Dec 2026); private bucket pattern (`invite-media`). | Reuse, but see DL4: a sharp 1080×2400 wallpaper is hard to keep at ≤ 200 KB. |
| Canvas drawing | `drawExpressTicket`, passport cards: PNG made with `<canvas>` on the phone, saved via `savePicture()` (Web Share / download). | Same approach for the static wallpaper export. |
| Design system | Brand tokens in `app/globals.css`, `AppShell`, `DemoBanner`, 44 px touch targets, Hindi + English, reduced motion. | Reuse; keep DEMO DATA banner. |
| Tests | Playwright phone + desktop (~690 tests), `test:contrast`, `test:db`. Supabase faked in tests. | New `tests/dreamlive*.spec.ts`. |
| Android | **No Android code, no Android build anywhere.** The founder's phone does not compile. | A native companion needs a CI build (GitHub Actions) — see section 6. |

Name clash to know about: "dream" already means a **community Dream Wish** (`DreamCard`, `DreamsSpotlight`,
money rules T1). DreamLive is a different, private, personal feature; screens must say so clearly so nobody
thinks a personal dream asks friends for money.

## 2. Overlap with modules already planned (important)

- **Manifestation module** (branch `manifest-audit`, Phase 0 done 16 Dec, D2–D5 still open) already plans a
  vision board, affirmations, gratitude journal, guided visualisation and morning/evening routines.
  DreamLive's sections 18 (Manifestation Studio) and 19 (Daily Action Planner) are the **same features**.
- **Health module** (branch `health-plan`) waits for 6 decisions.
- House rule: **one major module at a time.**

**Recommendation (DL1):** make DreamLive *the* first module and fold the Manifestation plan into it
(vision board → DreamLive Canvas; affirmations/gratitude/reflection → DreamLive "Studio" later). The academy /
21-day course part of the Manifestation brief waits. Health stays after.

Colour conflict: the brief lists Dream Rose #E0457B, Infinity Violet #6C4CE0, Gold #F5B83D, Ink #1B1530.
On 16 Dec 2026 the founder decided (Manifestation D1) to **keep DILO's own brand colours** (T20).
**Recommendation (DL2):** DILO brand colours for the app screens; the *wallpaper designs* may use their own
palettes (the brief allows this).

## 3. Product requirements (MVP scope)

Goal: a beautiful personal dream board in about 3 minutes on a phone, then dreams on the phone's wallpaper.

**Phase 1 (web, free, no paid service):**
1. **Discovery:** 16 categories from the brief + unlimited custom categories (limit: 50 dreams per user).
2. **Dream Studio:** title (required), category (required), why it matters, target date, optional time,
   affirmation, dream photo, optional personal photo, milestones, action steps, progress %.
   Money amount is **optional, private and never shown on a wallpaper by default**.
3. **Image sources that are free and legal now:** gallery upload, camera, screenshots (same file picker),
   and a starter library (section 9). **Not in Phase 1:** web image search, URL import, AI generation
   (DL5, DL6) — buttons for them are not shown until they really work.
4. **Canvas:** one-tap "Auto layout", then simple editing: move/resize/crop (pinch), text, font (5 choices),
   colour, brightness/contrast, gradient overlay, layer order, undo/redo (30 steps), draft autosave.
5. **10 wallpaper designs** (Royal Gold … Personal Magazine Cover), each a different layout, not a recolour.
6. **Dashboard:** dreams with photo, days left (user's timezone), progress, next action; reorder, pause,
   mark achieved, archive, delete, "show on wallpaper" switch, preview. Missed dates say
   "Want to set a new date?" — never "failed".
7. **Static wallpaper export:** PNG at the phone's screen size (lock and home versions, safe areas for
   clock and notch), saved or shared. This works on **every** phone, Android and iPhone.
8. **Achievement gallery:** mark achieved, real photo, date, story, "dream vs real" card (private unless shared).

**Phase 2 (Android companion app):** smart rotating wallpaper (section 6).
**Phase 3:** automatic sync between website and app (section 4.3), daily planner and reflection tools.

## 4. Architecture

### 4.1 Web (Phase 1)
```
app/dreamlive/page.tsx            dashboard (empty state → "Create your first dream")
app/dreamlive/new/page.tsx        guided 3-step creation (category → details → photo)
app/dreamlive/edit/page.tsx       ?id=… dream studio (all fields)
app/dreamlive/wallpaper/page.tsx  ?id=… design picker, lock/home preview, PNG export (built, step 2)
app/dreamlive/canvas/page.tsx     ?id=… free canvas editor (built, step 3)
app/dreamlive/achieved/page.tsx   achievement gallery + ?id= one achievement with the Dream vs Real card (built, step 4)
lib/dreamlive/card.ts             the Dream vs Real share card (1080 × 1350)
lib/dreamlive/types.ts            Dream, Asset, Composition, WallpaperPrefs, Manifest
lib/dreamlive/store.ts            local store (demo + offline) and Supabase store (live), one interface
lib/dreamlive/render.ts           THE shared renderer: `Wall` JSON (spec 1) → canvas, with the 10 designs as
                                  layout rules inside it (built, step 2; one file instead of render + designs)
components/dreamlive/*            UI
```
Static export means query-string ids (`?id=`), like the invitation Studio.

### 4.2 One rendering specification (brief section 17)
A wallpaper is a **composition JSON** (versioned, `spec: 1`): canvas size, safe areas, layers
(image with crop/focal point/filters, text with font/size/colour, gradient, countdown, progress), and which
fields are visible. The same JSON is drawn by `render.ts` on the web and by a small Kotlin renderer in the
app. A shared fixture set (10 designs × 3 screen sizes) is rendered by both and compared in tests, so the
preview and the installed wallpaper cannot drift apart.

### 4.3 Sync (Phase 3)
- **Wallpaper manifest** = list of `{dreamId, version, compositionJson, imageHashes, updatedAt}` for dreams
  with "show on wallpaper" on.
- App signs in with the same email code, downloads the manifest and images once, caches them, and keeps the
  **last-known-good** set if a sync fails. Sync runs only when the app is opened or the user taps "Sync now"
  (plus at most one WorkManager job a day on Wi-Fi) — no polling.
- **Phase 2 first step (allowed by the brief):** no account needed — the website exports a
  `dreamlive-pack.zip` (manifest + images), the user opens it with the app via Android share.

> **22 Dec 2026, as built (step 7b):** founder chose (DL11–DL13): the app joins with a **link** made on dilowish.com
> (no password in the app), **at most 5** wallpaper dreams, sync when the app is opened + "Sync now" + once a day on
> Wi-Fi (JobScheduler, unmetered). The website draws the pictures (as for the pack) into the private bucket
> `dreamlive-wall` (migration 0019): `<user>/link.json` (link folder + phone size), `<user>/<link>/manifest.json`
> (pack manifest + `files` = 1-year signed links + `self` = a fresh signed link to the manifest) and
> `<user>/<link>/img/<dream>_<content hash>-lock|home.jpg`. Every sync on the website updates a connected app; only
> new pictures are uploaded/downloaded. The app keeps the last good pictures when a sync fails. "Disconnect the app"
> and "Delete my backup" remove the folder, so every link stops working. Code: `lib/dreamlive/wall.ts`,
> `android/core/.../Cloud.kt`, `android/app/.../Cloud.kt`.

## 5. Data model (migration `0017_dreamlive.sql`, not applied live without approval)

> **19 Dec 2026, as built (step 7a):** simpler than the table below — `dl_dreams` keeps each dream as ONE private JSON
> document (the same shape the phone keeps, ≤ 40 KB) with version + last-change time (newer wins, deletes leave a wiped
> tombstone), and photos in the private `dreamlive-media` bucket (`<user id>/<photo key>`, ≤ 400 KB). No joins needed;
> the Android manifest can be built from these rows in step 7b. The table below was the Phase-0 sketch.

| Table | Key columns | Rules |
|---|---|---|
| `dl_dreams` | id uuid, owner_id, category, title (≤ 80), why (≤ 400), target_date, target_time, timezone, affirmation (≤ 160), amount (optional, private), progress 0–100, status (active/paused/achieved/archived), on_wallpaper bool, sort, version int, created_at, updated_at | owner-only RLS; max 50 per owner (trigger) |
| `dl_assets` | id, owner_id, dream_id, kind (dream/personal/achievement), storage path, width, height, bytes, source (upload/camera/library/ai), licence note | private bucket `dreamlive-media`; owner-only |
| `dl_compositions` | dream_id (pk), design_id, spec_version, json (≤ 30 KB), version | bumped on every save |
| `dl_milestones` / `dl_actions` | id, dream_id, title, done, due_date, sort | owner-only, ≤ 20 per dream |
| `dl_achievements` | dream_id, achieved_on, story (≤ 1000), photo asset, share_card bool | private unless shared |
| `dl_wallpaper_prefs` | owner_id (pk), mode (sequential/random/manual), min_interval_min (0/5/10/15/30/60), lock_fields, home_fields, privacy_mode | one row per user |

- **Delete:** deleting a dream deletes its rows and storage files (same pattern as invitation delete, migration 0008).
  "Delete my account" removes everything.
- **Manifest** is a database function `dl_wallpaper_manifest()` returning the current user's active wallpaper
  dreams — not a stored table, so it can never be stale.
- **Demo build:** the same data in `localStorage` with demo dreams, marked DEMO DATA.

## 6. Smart wallpaper engine (Android) — the honest version

A website or PWA **cannot** set or rotate a phone's wallpaper. A native Android app is required.

**Design: a Live Wallpaper (`WallpaperService`) that draws a pre-rendered still image and only changes it on
a visibility event.**
- Each dream's wallpaper is rendered **once** to a cached bitmap (screen size) when it changes — not every frame.
- `Engine.onVisibilityChanged(true)` (the wallpaper became visible: screen woken, home pressed, app closed) →
  if at least *N* minutes passed since the last change (user setting: every time / 5 / 10 / 15 / 30 / 60 min /
  manual), advance to the next dream (sequential or random without immediate repeat), draw it once, stop.
- While visible, nothing runs. While invisible, nothing runs. **No loop, no timer, no wake lock, no foreground
  service, no exact alarm, no network.** Countdown "days left" is recomputed at draw time (date change is
  picked up at the next visibility event).
- Last index + time stored in `DataStore`, so it survives process death and reboot.
- Install only through the official picker (`WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER`); the user confirms.
- **Fallback for phones whose lock screen doesn't show live wallpapers:** "Static mode" — the app sets a still
  image for the lock screen with `WallpaperManager.setBitmap(…, FLAG_LOCK)` after the user turns it on, and
  rotates it at most every 15 minutes with JobScheduler (Android's minimum; built-in, so the app needs no extra library). This is less exact and is labelled so.
- Everywhere else (and on iPhone): the static PNG export from Phase 1.

"Screen activation" ≠ visibility: on some phones visibility also fires when leaving an app, and some OEM lock
screens never show a live wallpaper. We will **measure**, not promise (section 7).

Battery: measured with `adb shell dumpsys batterystats` against a normal static wallpaper over the same
24-hour script on at least 2 phones. No battery figure is published until measured.

Build: Kotlin, minSdk 26 (Android 8), no Play Services, ~1–2 MB APK. Built and unit-tested in GitHub Actions
(Gradle and Google's Maven are reachable from CI). The founder's phone never compiles. Distribution: DL8.

## 7. Device compatibility plan

| Behaviour | Expectation (to be verified, not promised) |
|---|---|
| Home screen live wallpaper | Supported on Android 8+ by all mainstream launchers. |
| Lock screen live wallpaper | Varies: many OEM lock screens (e.g. some Samsung One UI, Xiaomi HyperOS/MIUI versions) show their own lock wallpaper. Static-mode fallback covers these. |
| Visibility on screen wake | Usually fires; some launchers also fire it when returning from apps (handled by the minimum interval). |
| Battery savers (Xiaomi, Oppo, Vivo, Realme) | May kill background work; the live wallpaper itself is not killed while set. Static mode may be delayed. |

Test matrix before any "works on" claim: Pixel (stock), Samsung (One UI), Xiaomi/Redmi, Oppo or Vivo or
Realme, OnePlus — real devices (founder/testers) or Firebase Test Lab (free daily quota; needs approval if
it uses a Google Cloud project). The compatibility screen in the app shows "Tested on" only for devices
actually tested.

## 8. Security and privacy

- Private by default; owner-only RLS on every table; private storage bucket; signed URLs only.
- Lock screen default: title + date only. **Money, "why" and personal photo are off on the lock screen** unless
  turned on. A "Privacy mode" shows only a photo.
- Uploads: type allow-list (jpeg/png/webp), re-encoded on the phone through `<canvas>`, which also **removes
  EXIF** (location etc.); size limits (DL4).
- No server fetching of user URLs (no SSRF): URL import (if ever) happens in the user's browser only.
- Import pack (`.zip`) in the app: size cap, file count cap, path checks (no `../`), images re-decoded.
- AI with personal photos (if ever, DL6): separate explicit consent each time, never stored by the provider
  where avoidable.
- No dream content in analytics; no ads. Account deletion removes everything.
- Wording: "visualisation and goal-setting", never "guaranteed", no money/health promises.

## 9. Images and licensing

- **Starter library (Phase 1):** about 60 images (16 categories × 3–4) chosen from **Unsplash or Pexels**
  under their free licences (commercial use allowed; attribution stored with each image and shown in
  "Photo credits"). Downloaded once, compressed, committed to the repo (≈ 150 KB each ≈ 9 MB). Their
  websites aren't reachable from this cloud session; I need DL7 (how to fetch them).
- **Web image search (later):** Unsplash API / Pexels API are free with an API key and rate limits; the key must
  sit in an Edge Function. DL5.
- **AI generation (later):** paid per image (Gemini / OpenAI image APIs, or Canva AI credits which are
  monthly and limited). DL6, cost entry first.
- Users' own photos: their responsibility for rights; we never publish them.

## 10. Costs and dependencies

| Item | Phase | Cost | Status |
|---|---|---|---|
| Web MVP (Next.js, canvas, Supabase Free) | 1 | ₹0 | — |
| Supabase storage (Free 1 GB, shared with invitations) | 1 | ₹0 until ~1 GB | watch; DL4 affects it |
| Starter image library (Unsplash/Pexels licence) | 1 | ₹0 | DL7 |
| GitHub Actions Android build | 2 | ₹0 within free minutes (private repo: 2,000 min/month) | — |
| Google Play developer account | 2 | **US$25 one-time (≈ ₹2,100)** | DL8 |
| Image search API (Unsplash/Pexels) | later | ₹0 (rate-limited) | DL5 |
| AI image generation | later | paid per image — estimate before use | DL6 |
| New npm packages | 1 | none planned (canvas + pointer events are built in) | — |

## 11. Test plan

- **Web (Playwright, phone 360/390/412 + desktop):** create a dream in ≤ 3 steps; edit every field; upload
  photo (EXIF removed, ≤ limit); auto layout; undo/redo; each of 10 designs renders without overflow;
  countdown in a set timezone (fixed clock); missed date wording; reorder/pause/achieve/archive/delete;
  export PNG size = screen size; lock-screen privacy defaults; demo vs live (Supabase faked); reduced motion;
  Hindi/English; no console errors.
- **Database (`test:db`):** owner-only RLS (another user can't read/write), 50-dream limit, delete cascades,
  manifest returns only `on_wallpaper` + active dreams.
- **Shared renderer:** fixture compositions rendered on web vs Kotlin, pixel difference under a threshold.
- **Android (CI):** unit tests for rotation rules (interval, sequential/random, no repeat, reboot restore),
  import-pack validation; instrumented tests on an emulator in CI. Battery: manual measured run (section 6).
- Results reported as run — never "passed" without running.

## 12. Founder decisions — all decided 18 Dec 2026: every recommendation (DILO_decisions.md T23)

| # | Question | Recommendation |
|---|---|---|
| **DL1** | DreamLive replaces the Manifestation module as the next big module (its vision board/affirmations fold in; the academy waits; Health after)? | **Yes** |
| **DL2** | App screens in DILO brand colours (your 16 Dec decision), wallpapers free to use their own palettes? | **Yes** |
| **DL3** | Phase 1 = web only (dream board + dashboard + static PNG wallpaper for every phone), Android app after? | **Yes** |
| **DL4** | Photo limit: wallpaper photos up to **400 KB** (other photos stay ≤ 200 KB), else wallpapers look blurry? | **Yes, 400 KB for DreamLive only** |
| **DL5** | Web image search (Unsplash/Pexels API, free, needs an Edge Function + key) — now or later? | **Later (after Phase 1)** |
| **DL6** | AI image generation (paid) — not in the free MVP; decide later with a cost estimate? | **Later** |
| **DL7** | Starter library: you (or I via a connector) pick ~60 Unsplash/Pexels images; or start with gradient/illustrated backgrounds only + user photos? | **Illustrated backgrounds first, real photos when fetched** |
| **DL8** | Android app delivery: free APK from GitHub Releases (users allow "unknown apps") or Google Play (US$25 once, review)? | **APK for testing first; Play before public launch** |
| **DL9** | Should DreamLive need sign-in, or also work without an account (saved on the phone only)? | **Works without account; sign-in to back up and sync** |
| **DL10** | Name on screens: "DILO DreamLive · सपनों की दीवार"? (to avoid confusion with community Dream Wishes) | **Yes** |
| **DL11** | (22 Dec, step 7b) How does the app join the account? | **A link from dilowish.com** ("📱 Connect the app" → "Open in DreamLive app"); no password in the app |
| **DL12** | (22 Dec) How many wallpaper dreams in the cloud for the app? | **5** (≈ 3 MB per person) |
| **DL13** | (22 Dec) When does the app sync? | **When opened, "Sync now", once a day on Wi-Fi** (no polling) |

## 13. Roadmap (one PR each, the founder approves each)

| Step | Work |
|---|---|
| 1 | **Built 18 Dec 2026:** data types, phone store (text in localStorage, photos in IndexedDB), dashboard, create/edit dream, countdowns. No account and no migration needed yet (T23: works without an account); migration 0017 moves to the backup/sync step |
| 2 | Shared renderer + 10 designs + auto layout + static PNG export (lock/home, safe areas) — **built 18 Dec** |
| 3 | Canvas editor (move/resize/crop, text, filters, layers, undo/redo, drafts) — **built 18 Dec** |
| 4 | Achievement gallery + share card — **built 18 Dec**. Phase 1 (website) is complete. Migration 0017 stays with step 7 (sync), as decided in step 1 |
| 5 | Android: Kotlin live wallpaper + import pack + rotation rules + CI build (APK) — **built 18 Dec** (test APK from GitHub Actions; not yet tried on a real phone; no Play Store). Static-mode fallback stays in step 6 |
| 6 | Device tests + battery measurement + static-mode fallback — **built 18 Dec**: Lock-screen picture mode (JobScheduler, ≥ 15 min, off until turned on), Phone report (CPU time counters, no dream data), emulator tests in CI (Android 8 + 14). Real-phone tests and battery figures wait for the founder's phone reports (`docs/DREAMLIVE_DEVICES.md`) |
| 7 | Account sync (manifest, cache, last-known-good) — **7a built 19 Dec (website)**: opt-in backup & sync, migration 0017 (one private JSON row per dream + private photo bucket; applied live 19 Dec 2026 with the founder's approval; 0018 adds backup limits — 250 KB per photo, 20 photos per person — and storage use on the admin board, also applied 19 Dec). **7b built 22 Dec (Android app syncs from the account instead of the pack)**: DL11–DL13, migration 0019 (private `dreamlive-wall` bucket, 300 KB per file, 24 files per person; NOT yet applied live — needs the founder's approval), app gets INTERNET + ACCESS_NETWORK_STATE, last-known-good. Not yet tried on a real phone |
| 8 | Manifestation tools (affirmations, gratitude, reflection, planner) |

## 14. Honest limits

- No phone gets an "every screen wake" wallpaper from a website. It needs the Android app, and lock-screen
  support depends on the phone maker.
- iPhone: no app can rotate the wallpaper; iPhone users get the PNG export (and could use Apple's own
  Shortcuts automation themselves — we can't do it for them).
- The pasted brief ended at "Phase 3 — Complete Integration"; if there is more, please send the rest.
