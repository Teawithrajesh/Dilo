# DILO – The Art of Manifestation: Phase 0 audit and plan

This file is the founder's master prompt "DILO – THE ART OF MANIFESTATION" (16 Dec 2026), Phase 0. It is an audit and a
plan only. **No code has been written yet.** Each phase is built only after the founder approves it.

It was checked against `main` at 001a0fa3, the merge of PR #88. Only the code was read; no tests were run, because
nothing was changed.

## 0. Founder decisions so far

| # | Decision | Status |
|---|---|---|
| D1 | **Colours: keep DILO's brand colours (T20).** Navy #0a1440, pink #fd216e, violet #3a1ecf, orange #fe8f02, gold #ffb000, mist #f7f5fb. The brief's palette (#E0457B, #6C4CE0, #F5B83D, #1B1530) is **not** used. | **Decided 16 Dec 2026** |
| D2 | Name of the section. "DILO Dreams" clashes with "dream" = a wish (`DreamCard`, `DreamsSpotlight`). Suggested: "मन की शक्ति · The Art of Manifestation". | Open |
| D3 | AI Spiritual Companion. Needs a paid AI API, a server function, a monthly cap and an entry in `docs/COSTS.md`. Suggested: build the guided version without AI first. | Open |
| D4 | Meditation audio. There are no original recordings yet. Suggested: text-guided sessions first; Hindi voice later (ElevenLabs credits, needs approval). | Open |
| D5 | Order of work. The Health module plan (branch `health-plan`) still waits for 6 decisions. Build one major module at a time: which one goes first? | Open |

## 1. Current architecture

- **Stack:** Next.js 16 static export, React 19, Tailwind 4. There is no server code: Cloudflare Workers only serves the
  files.
- **Two builds** (`npm run preview:update`):
  - `preview/`: the phone/demo build. Data stays on the device (`localStorage`, `lib/demo/store.tsx`).
  - `site/`: dilowish.com. Data is in Supabase, called from the browser with the public publishable key only.
  - Every rule is enforced in Postgres (RLS plus `security definer` RPCs), because a static site cannot keep a secret.
- **Routing:** the `app/` folder, one folder per page; every page is static. Details use `?id=` query params, not dynamic
  routes.
- **Auth:** `lib/auth.ts`.
  - Email and password through Supabase Auth, with email verification and password reset.
  - The session is kept in `localStorage`. `nextPath()` returns the person to the page they came from.
  - Turnstile robot check (`components/auth/Turnstile.tsx`).
  - Database helpers: `db`, `rpc`, `publicRpc`, `storageFetch`, `publicStorageFetch`.
- **Roles:**
  - A normal person.
  - Community roles (`memberships`).
  - Platform admin (`platform_admins`, checked inside the DB).
- **Database:** 12 migrations, `0001`–`0012`.
  - People: `profiles` (public name) and `profile_private` (only the person).
  - Communities, events, wishes, contributions, notifications, activity, blocks, reports, moderation, survey.
  - Invitations, with templates, packages, versions, media, RSVPs and guest passes.
- **Navigation:** `components/app/AppShell.tsx` has 5 bottom tabs: Home, Communities, Daily, Notifications, Profile.
  `/daily/` has the "Everyday helpers" grid (`lib/daily/registry.ts`).
- **Tests:**
  - Playwright on the phone and desktop projects (about 611 tests). Includes axe accessibility checks and a 360 px audit
    (`tests/audit-mobile.spec.ts`).
  - `npm run test:db`: SQL tests on a throwaway Postgres, in both migration orders.
  - `npm run test:contrast`.
  - Tests fake Supabase and never touch the real database.

## 2. Reusable without breaking anything

### Auth and data
| What | Where | Use in Manifestation |
|---|---|---|
| Sign-in, session, return path | `lib/auth.ts`, `app/signin`, `app/login`, `components/auth/*` | Login only when saving private data. Welcome and the first lessons work without an account. |
| DB helpers | `db`, `rpc` in `lib/auth.ts` | All reads and writes |
| Demo + live store pattern | `lib/demo/store.tsx`, `lib/invite/cloud.ts` | `lib/manifest/store.ts`: `localStorage` in the demo, Supabase RPCs on the live site |
| Owner-only RLS + RPC limits | migrations 0007/0008 (invitations) | Same pattern for journals and progress |
| `profiles` / `profile_private` | migration 0002 | Display name; no new profile table needed |
| DB test harness | `npm run test:db`, `supabase/tests/*.sql` | New `supabase/tests/50_manifest.sql` |

### Components and logic
| What | Where | Use |
|---|---|---|
| App shell, bottom tabs | `components/app/AppShell.tsx` | Unchanged; the section opens from a Daily tile |
| Daily helpers grid | `lib/daily/registry.ts` | One new `live` tile, e.g. "✨ मन की शक्ति" |
| Disclaimer precedent | `/daily/horoscope/` ("for fun, not advice") | Same tone: "आस्था और आदत का अभ्यास; कोई गारंटी नहीं" |
| Daily streak | `lib/sparkles.ts` (`dayKey`, 7-day streak) | 21-day journey, calendar, missed-day recovery |
| Guided tour | `components/app/Tour.tsx`, `lib/tour.ts` | First-time walkthrough |
| Sounds | `lib/sound.ts` (bell made in the browser, no files) | Meditation start/end bell, breathing cues |
| Music player logic | `lib/invite/music.ts` (`startMusic`, `previewTune`), `public/music/` + `CREDITS.md` | Base for the meditation player and the licence log |
| Photo pick + ≤ 200 KB compression | `lib/image.ts`, `components/app/ImagePick.tsx` | Vision board images |
| Celebration effects | `Confetti.tsx`, `Sparkle.tsx` | Gentle "day complete" moment |
| Background glows, buttons | `components/landing/Glows.tsx`, `Buttons.tsx` | Welcome portal, CTAs |
| Demo banner, trust note | `DemoBanner.tsx`, `TrustNote.tsx` | Required on every in-app screen / honesty notes |

### Brand
- **Logo:** `public/brand/dilo-logo.png`. This is the only logo (CLAUDE.md).
- **Other brand files:**
  - Mascot `dilo-mascot.png`. It is used as it is and never redrawn.
  - `dilo-o.png`, plus `public/brand/anim/` (`infinity.png`, `star.png`, `dot-left/right.png`, `dil.png`).
- **Infinity animation:** already in `components/AnimatedLogo.tsx` and `components/OButton.tsx`. This is the base for
  the "infinity portal".
- **Colours (D1):** the tokens in `app/globals.css` (`--color-navy`, `--color-pink`, `--color-violet`, `--color-gold`,
  `--color-mist`).
  - Learning mode: mist background with navy text.
  - Spiritual mode: a navy → violet glow with gold light.
- **Fonts:** Inter (body), Plus Jakarta Sans (display), Cormorant Garamond (the spiritual / luxury headings), Noto Sans
  Devanagari.

## 3. Existing limitations

- **Live account deletion is missing.** Demo `deleteAccount` exists; the live site has none. Journals are private, so
  "delete all my manifestation data" is required, and full account deletion should follow.
- **No server code.** AI needs a Supabase Edge Function that holds the key (D3).
- **No original meditation audio** (D4).
- **Sparkles live only in `localStorage`.** The 21-day streak on the live site needs its own table.
- **Naming clash:** "dream" already means a wish (D2).

## 4. Proposed architecture

```
app/manifest/page.tsx              landing + welcome portal (no login needed)
app/manifest/start/page.tsx        intention discovery (multi-select + 3 questions, editable)
app/manifest/home/page.tsx         dashboard: next step, resume, progress
app/manifest/academy/page.tsx      8 chapters overview
app/manifest/chapter/page.tsx      ?id= chapter detail
app/manifest/lesson/page.tsx       ?id= lesson + exercise + reflection + quiz
app/manifest/journey/page.tsx      21-day dashboard + calendar
app/manifest/day/page.tsx          ?n= one day's practice
app/manifest/tools/*/page.tsx      vision board, gratitude, affirmations, meditation, scripting, rituals
app/manifest/companion/page.tsx    guided companion (rule-based first; AI only after D3)
app/manifest/progress/page.tsx     my journey
app/manifest/settings/page.tsx     privacy, reminders (consent), delete my data
components/manifest/*.tsx          portal, lesson reader, quiz, player, journal editor, calendar
lib/manifest/content/*.ts          8 chapters + 21 days, Hindi-first with English (typed data, in code)
lib/manifest/store.ts              demo: localStorage · live: Supabase RPCs
lib/manifest/affirm.ts             affirmation builder from templates (no AI)
```

- **Content lives in code, not the DB.** It is free, fast, versioned in Git, and works offline in the PWA.
- **No new tab.** The section opens from the Daily grid tile.
- **Two visual modes** use the same tokens. There is no new palette.

## 5. Database requirements (migration `0013` or `0014`; not applied live without approval)

All tables are **owner-only**: RLS is on, and the owner is `auth.uid()`. Nothing is visible to communities, other users
or admins.

| Table | Holds |
|---|---|
| `manifest_profiles` | user · language · level · chosen intention areas · reminder consent |
| `manifest_intentions` | user · area · "what it means" · "what to change" · "one small step" · updated_at |
| `manifest_lesson_progress` | user · lesson id · completed_at · quiz score (best) |
| `manifest_journey_days` | user · day 1–21 · completed_at · reflection |
| `manifest_entries` | user · kind (`gratitude` / `script` / `reflection` / `note`) · text · date |
| `manifest_affirmations` | user · area · text · favourite |
| `manifest_vision_items` | user · board name · title · description · photo path (private storage) |
| `manifest_rituals` | user · morning/evening steps JSON |
| `manifest_sessions` | user · meditation id · seconds listened · completed |

- **Limits are enforced in RPCs:**
  - Text length (for example ≤ 2,000 characters per entry).
  - Rows per day.
  - Vision items per board.
  - Photos ≤ 200 KB, in a private bucket.
- **Deletion:** `on delete cascade` from `auth.users`, plus an RPC `manifest_delete_my_data()`.
- **AI conversations** get a table only if D3 is approved. Even then, the default is not to store them.

## 6. Security and honesty

- Journals and intentions are sensitive: they are owner-only and never shared or shown to admins. There are no
  analytics on their text.
- No secret key in the frontend. AI is only through a server function (D3).
- **Wording rules** (a new decision for `DILO_decisions.md` when building):
  - Manifestation is never called guaranteed, magic or scientifically proven.
  - Spiritual belief, psychological technique and evidence-supported practice are labelled separately.
  - Nobody is blamed for illness, money trouble or setbacks.
  - No shaming for a missed day.
  - No religious symbols are forced in ("Never stereotype or force religious symbols into a design").
- **Reminders:** only with consent; they are gentle and can be turned off.
- Every in-app screen keeps the "DEMO DATA" banner (the demo build).

## 7. Development phases (one PR each, the founder approves each)

| Phase | What |
|---|---|
| 1 | Design: two modes from DILO tokens, portal animation from the existing infinity assets, content outline for 8 chapters and 21 days |
| 2 | Landing, welcome portal, intention discovery (demo store) |
| 3 | Academy: 8 chapters of real Hindi-first content, quizzes, progress |
| 4 | 21-day journey: streak, calendar, resume, missed-day recovery |
| 5 | Toolkit: gratitude, affirmations, scripting, rituals, vision board, text-guided meditation + player |
| 6 | Companion: rule-based guide; AI only after D3 |
| 7 | Live persistence: migration, RLS, RPCs, `test:db`, delete-my-data (live migration only with approval) |
| 8 | QA at 360/375/390/412 px, a11y, contrast, full suite → `DILO_MANIFESTATION_QA_REPORT.md` |

## 8. Risks

- **Content volume:** 8 chapters × 4–6 lessons plus 21 days is a large amount of writing. Quality Hindi needs the
  founder's review per chapter.
- **Claims risk:** wording that implies guarantees. Mitigation: the wording rules and a review checklist.
- **Scope collision** with the Health module (D5). Work on one major module at a time.
- **Bundle size:** content in code makes pages bigger. Mitigation: one file per chapter, loaded only on its page.
- **Live account deletion is missing:** this should be fixed before any journal data goes live.

## 9. Testing strategy

- **Unit-style Playwright checks:**
  - Quiz scoring.
  - Streak and missed-day logic.
  - Affirmation builder.
  - Content completeness: every lesson has all 7 parts and no empty fields.
- **Screen tests** on the phone and desktop (demo build): navigation, save/edit/delete, refresh persistence, empty and
  error states.
- **Live build with faked Supabase:** auth required for private saves, owner-only reads.
- **`test:db`:** RLS proves user A cannot read user B's journals; limits; cascade delete.
- **Existing checks:** a11y (axe), `test:contrast`, and the 360 px overflow audit for every new page.
- **Full suite** before each PR, with results reported honestly.
