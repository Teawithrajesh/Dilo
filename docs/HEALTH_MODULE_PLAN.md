# Health & Fitness module: Phase 1 audit and Phase 2 plan

Founder's brief: "DILO PREMIUM MODULE – HEALTH & FITNESS" (14 Dec 2026). This file is the audit and the plan that the
brief asks for **before** any code. No code has been written yet. Each phase is built only after the founder approves it.

## 1. Audit: what DILO is today (checked against `main` at 001a0fa3)

- **Stack:** Next.js 16 static export, React 19, Tailwind 4. There is no server code: Cloudflare Workers only serves files.
  There are two builds:
  - `preview/`: the phone/demo build. Its data lives on the device in `localStorage`, via `lib/demo/store.tsx`.
  - `site/`: dilowish.com. Its data lives in Supabase, called directly from the browser with the public key. Every rule
    is enforced in Postgres (RLS plus `security definer` RPCs), because a static site cannot keep a secret.
- **Navigation:** `components/app/AppShell.tsx` has 5 bottom tabs: Home, Communities, Daily, Notifications, Profile.
  - `/daily/` already has an **"Everyday helpers"** grid (`lib/daily/registry.ts`).
  - That grid includes **`diet` · "खाना और calories" · "Coming soon"**. This is the natural door to the new module: no new
    tab and no change to the navigation.
- **Database:** 12 migrations.
  - People: `profiles` (public name), `profile_private` (only the person).
  - The rest: communities, events, wishes, contributions, invitations and their packages.
  - There is no health data and no account-level "Premium" anywhere.
  - The only paid-style idea is the invitation packages (Basic/Premium/Luxury). Since T22 those are **free for everyone**,
    and there is **no payment code** (T7).
- **Tests:**
  - Playwright on the phone and desktop projects (about 611 tests).
  - `npm run test:db`: SQL tests on a throwaway local Postgres, run in both migration orders.
  - `npm run test:contrast`, and axe accessibility checks.
  - Tests fake Supabase and never touch the real database.
- **Rules that apply here** (`DILO_decisions.md`):
  - **T20:** brand colours stay. **The brief's palette (#E0457B, #6C4CE0, #F5B83D, #1B1530) was already NOT adopted.**
    Official: navy #0a1440, pink #fd216e, violet #3a1ecf, orange #fe8f02, gold #ffb000, mist #f7f5fb.
  - **T7:** no payments.
  - **T22:** everything free; never write "free for now" or "paid later".
  - Every service must be prepaid or capped. The owner approves any paid API.
  - The `docs/roadmap.md` row "Diet & calories" already says: private to the user, "not medical advice", no advice for
    medical conditions.
- **Gap found (already there):** account deletion on the live site. In the demo it is `deleteAccount` in the store. On the
  live site, health data is removed through `on delete cascade` from `auth.users`. A "delete all my health data" button
  will be added, because health data is sensitive.

## 2. What will be built (by phase, one PR each)

| Phase | What | Needs before starting |
|---|---|---|
| 3 | BMI, BMR (Mifflin–St Jeor), daily calories (TDEE), water target. Free BMI calculator. | Plan approval |
| 4 | Indian food nutrition list (about 150 common foods: roti, dal, rice, sabzi, poha, idli…) with a **source for every number** | Data licence choice (see §6) |
| 5 | Personalised diet chart (veg / egg / non-veg / Jain; regional; goal) and hydration plan | Phase 3–4 |
| 6 | Family profiles, progress history (weight, BMI, water, meals) and graphs | DB migration 0013 (live only with approval) |
| 7 | AI food photo and AI nutrition assistant | **Paid AI + a server function. Cost approval needed** (see §6) |
| 8 | Premium access controls, enforced in the database, not only on screen | T7/T22 decision (see §6) |
| 9 | Integration, security and regression testing; full suite on both builds | — |

### Safety rules built into the module (not optional)
- **Disclaimer on every health screen:** "जानकारी के लिए। यह medical advice नहीं है; बीमारी में doctor से पूछें।"
- **Children (under 18):** adult BMI categories are never used.
  - Ages 0–5: WHO Child Growth Standards.
  - Ages 5–18: WHO 2007 BMI-for-age (or IAP 2015, see §6), shown as a percentile with simple words.
  - Children never get a weight-loss or calorie-cut plan; they get only balanced-plate guidance and "doctor से मिलें"
    when the result is outside the normal range.
- **No calorie-cut plan** for pregnancy, breastfeeding, kidney disease, eating disorders, or anyone who ticks
  "doctor की देखरेख में". They get the general plan and a doctor note.
- **Never below a safe floor:** about 1,200 kcal (women) and 1,500 kcal (men) for adults. The weight-loss pace is capped
  at about 0.5 kg per week.
- **AI** (when approved) only reads food and gives estimates. Its answers carry the same disclaimer, it never gives
  medicine advice, and it refuses medical questions politely.

## 3. Existing files that will be modified (small, additive changes)

| File | Change |
|---|---|
| `lib/daily/registry.ts` | `diet` tile: status `soon` → `live`, `href: "/health/"`, title "सेहत · Health & Fitness" |
| `app/profile/page.tsx` | One link "परिवार की सेहत" (only if the founder wants it on Profile too) |
| `lib/demo/store.tsx` | Delete-account also clears demo health data (one line). Health has its own store, see below |
| `package.json` | Add `0013_health.sql` to the `test:db` migration list |
| `tests/a11y.spec.ts`, `tests/audit-mobile.spec.ts` | Add the new `/health/...` pages to the accessibility and 360 px checks |
| `DILO_decisions.md`, `DILO_status.md`, `docs/roadmap.md` | New decision T23 (health rules); status |

The bottom tabs, the logo, the colours, the communities, the invitations and the sign-in are **not touched**.

## 4. New files

```
app/health/layout.tsx              shell, disclaimer, fonts (loads only on /health/)
app/health/page.tsx                hub: family profiles + today's summary
app/health/bmi/page.tsx            free BMI / BMR / calorie calculator (works without an account)
app/health/profile/page.tsx        ?id= one person: details, growth/BMI, history graph
app/health/plan/page.tsx           ?id= diet chart + hydration plan
app/health/track/page.tsx          ?id= food log (search Indian foods, portions) + water taps
app/health/assistant/page.tsx      AI assistant + food photo (Phase 7, only after approval)
components/health/*.tsx            cards, charts (SVG, no new chart library), forms
lib/health/calc.ts                 BMI, BMR, TDEE, macro targets, water target (pure functions)
lib/health/growth.ts               WHO/IAP child tables (LMS method) → percentile and words
lib/health/foods.ts                Indian food list: per 100 g + household portions + source per item
lib/health/plan.ts                 diet chart builder (rules, no AI)
lib/health/access.ts               which features are open (reads the DB entitlement on the live site)
lib/health/store.ts                demo: localStorage · live: Supabase RPCs (same pattern as lib/invite/cloud.ts)
supabase/migrations/0013_health.sql
supabase/tests/40_health.sql
tests/health-calc.spec.ts          numbers (known BMI/BMR values, child percentile samples)
tests/health.spec.ts               screens on phone + desktop (demo build)
tests/health-cloud.spec.ts         live build with faked Supabase
docs/notes/health-module.md        Hindi learning note
```

## 5. Database changes (migration 0013, not applied live until the founder approves)

All tables: **RLS on, owner-only**. Nothing is shared with communities, admins or other users.

| Table | What it holds |
|---|---|
| `health_profiles` | `owner_id` (the account holder) · name · relation (self, spouse, child, parent…) · birth date · sex · height · activity level · diet preference · allergies · goal · "under a doctor's care" flag · `created_at` |
| `health_measurements` | profile · date · weight · height (history, used for graphs) |
| `health_food_logs` | profile · date · meal · food id · grams · kcal/protein/carbs/fat (copied at log time) |
| `health_water_logs` | profile · date · ml |
| `health_plans` | profile · plan JSON · created date (old plans kept as history) |
| `health_access` | `user_id` · tier (`basic`/`premium`) · **default `premium`** (free for everyone, T22); only an admin can change it |

- **Permissions:** only the owner reads and writes their family's profiles; limits are checked in RPCs, as with
  invitations.
  - Max 12 profiles per account.
  - Sensible ranges: height 40–250 cm, weight 2–300 kg, water ≤ 6 L/day.
  - Premium actions (diet plan, tracker, assistant) check `health_access` **inside the database**, not only on screen.
- **Later, not in v1:** an adult family member gets their own login and sees their own profile. In v1 the account holder
  manages everyone.
- **Children's data (DPDP Act):** the account holder confirms "मैं इस बच्चे का माता-पिता / guardian हूँ" when adding a child.
- **Delete:** delete one profile (all its history goes with it, by cascade), or "delete all my health data".
- Photos for the AI are **not stored**.

## 6. Decisions the founder must make (blocking)

1. **Colours:** keep DILO's brand (T20, recommended) or adopt the brief's palette? The brief says both "do not change
   colours" and "use #E0457B…"; those conflict, because the live site does not use the brief's palette.
2. **Premium:** "Premium" features are free for everyone (as T22), with the DB check ready for later. There is no payment
   (T7). Recommended.
3. **AI (Phase 7):** a food photo and an assistant need a paid AI API and a small server function (a Supabase Edge
   Function holds the key, never the website).
   - Rough cost: ₹0.2–0.5 per photo or question.
   - Needs: a monthly cap (for example ₹500), a per-user daily limit, and approval in `lab/COSTS.md`.
   - Recommended: build phases 3–6 and 8 first; do AI after.
   - Note: this overlaps the Khana Scanner idea (IDEA-010, on hold).
4. **Food data source:**
   - **IFCT 2017 (NIN):** the best Indian data, but commercial use needs NIN's permission. The founder could email NIN.
   - **USDA FoodData Central:** public domain, so free to use, but it has few Indian dishes.
   - Plan until permission arrives: USDA values for ingredients, and dishes calculated from standard recipes, each marked
     "अनुमान · estimate".
5. **Child growth tables:**
   - WHO tables are free to read, but their licence may be non-commercial. This needs a check.
   - IAP 2015 is the Indian standard; its reuse terms are unclear.
   - Until confirmed, the child screen shows the percentile with a "doctor से पुष्टि करें" note.
6. **Scope:** DILO's core is community wishes. Health is a new direction. Confirm it as decision T23 (with the safety
   rules in §2).

## 7. Existing features that could be affected

- **Daily page:** the tile changes from "soon" to "live". The existing tests for tiles will be updated.
- **Account delete:** must also clear health data (demo store + DB cascade).
- **App size:** health code loads only on `/health/` pages, so other pages are not slower. This will be checked as with
  the invitation code.
- **Migration test order and the admin dashboard:** the dashboard counts users and communities only; health stays
  invisible to admins.
- **Nothing else imports the new code,** so communities, events, wishes, invitations and sign-in are unchanged.

## 8. Testing strategy

1. **Numbers:**
   - BMI and BMR checked against hand-worked examples, and edge cases (very short or tall, age 18 boundary, child vs adult).
   - Child percentiles checked against published table rows.
   - The safe floors and "no cut plan" rules are tested.
2. **Database (`40_health.sql`):**
   - Anon users can read nothing.
   - Another user can read or change nothing.
   - Limits (12 profiles, ranges) hold.
   - Premium actions are refused when the tier is `basic`.
   - Cascade delete works.
   - Both migration orders pass.
3. **Screens (phone + desktop, demo build):**
   - Add a family member (adult + child).
   - BMI, plan, log food, water, history graph.
   - The disclaimer is visible.
   - No side-scroll at 360 px; 44 px tap targets; axe has no violations; contrast passes.
4. **Live build with faked Supabase:** the right RPCs are called; nothing writes to the real database.
5. **Regression:** the full Playwright suite (about 611 tests) plus `test:db` plus contrast on every phase PR.
   Results are reported honestly.
6. **Security review** (`security-reviewer` agent) before Phase 6 goes live: RLS, no health data in logs or URLs, no
   key in the frontend.
