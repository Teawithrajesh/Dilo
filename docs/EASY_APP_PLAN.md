# आसान DILO · Easy app plan (26 Dec 2026)

**What the founder asked (26 Dec):** people get confused after login: "लोगों को पता ही नहीं है कहाँ क्या हो रहा है".
Make one page that lists every useful DILO feature in order, with a simple explanation on tap, in a premium look.
Also put sign up / sign in where a newcomer expects it, and give every page a short explanation, so that someone
who knows nothing about DILO understands the app.

**Status: PLAN + DESIGN PREVIEW ONLY.** No app code has changed. The founder approves the design first.

Design preview (artifact, demo only): https://claude.ai/artifact/X1HpMuf7dhCoeHbRTZE9oT

## 1. What we found (audit of `main`, 26 Dec)

- **First visit:** `/` = splash (tap the O → `/welcome/`, founder's choice). `/welcome/` is a long page (≈5,750 px on a phone).
  "Sign in" is a small button in the top corner. "Start free" is there, but sign up and sign in are on other pages
  (`/login/`, demo picker `/signin/`), so a newcomer does not see one clear start.
- **Home after login (`app/home/page.tsx`):** 12 blocks in a row, ≈4,700 px on a phone, with no order or explanation:
  birthday card, Today card, admin card, pending invites, Coming up, My people (groups), Start your own community,
  Invitation Studio, Dreams that came true, Sparkles, Install, Feedback, plus a 10-step tour on top.
- **Features hidden elsewhere:** Gift finder only in Profile; DreamLive, horoscope and calendar only inside other pages;
  business invitations only inside Invitations. My Diary is not on `main` yet (branch `diary-voice`, preview stage).

## 2. Proposed new order

1. **dilowish.com → splash → Welcome.** Kept: the splash and tapping the O.
2. **Welcome, top of the page:** what DILO is, in one sentence, then one start card with two tabs:
   **नया account बनाएँ** (name + email + password) | **Sign in** (email + password, forgot password).
   Below it: "बिना account पहले देखना है? Demo देखें", what you can do (4 lines), start in 3 steps, and the trust lines.
   Both buttons stay visible in a bar at the bottom while scrolling. Sign-up rules stay the same (T-decisions of 5 Dec,
   email verified once).
3. **Sign up → email code → short tour → founder's letter → Home.** This is the same flow as today; only the entry point moves.
4. **Home = the map of DILO.** Greeting + one "Today" card. Then "DILO में क्या-क्या है?": 8 features in 3 groups,
   numbered 01–08. Tapping a row opens: what it is (2–3 lines), 3 steps, and one "open" button.
   - **बनाइए · Create:** 01 Invitation cards (personal + business), 02 My Diary (marked "जल्द · Soon" until it is built)
   - **अपनों के साथ · Family:** 03 Family groups, 04 Celebrations & wishes
   - **सिर्फ़ आपके लिए · For you:** 05 DreamLive, 06 Daily (calendar + horoscope), 07 Gift finder, 08 Sparkles
   - Small rows at the bottom: tour, install, feedback. Admin card and pending invites stay at the top when present.
5. **Every inner page gets a "यह क्या है?" panel** at the top: one sentence + 3 steps, "समझ गया, छुपाएँ" to close,
   and a **?** button in the header to open it again. The text comes from the same list as Home, so it says the same thing.
6. **Bottom tabs (proposal):** Home · परिवार · बनाएँ · Alerts · Profile. Today: Home · Communities · Daily · Notifications · Profile.

Nothing is deleted. Blocks move: Coming up → Daily/calendar; My people → Family tab; Dreams that came true →
Celebrations; Install/Feedback → small rows.

## 3. Build steps (after the founder's OK, one PR each)

- **A.** One feature list (`lib/features.ts`: title, Hindi, one line, more, 3 steps, link) + new Home + tests.
- **B.** "यह क्या है?" panel on every inner page + tests.
- **C.** Welcome with the start card (sign up / sign in tabs) + bottom bar; `/login/` stays for links + tests.
- **D.** Bottom tabs (only if the founder agrees).

Every step: `npm run preview:update`, Playwright phone + desktop, `test:contrast`; the DEMO DATA banner stays; ₹0.

## 4. Open questions for the founder

1. Is the order of the 8 features right? Should something be first or left out?
2. Should the bottom tabs change (Home · परिवार · बनाएँ · Alerts · Profile)?
3. Should My Diary show on Home as "जल्द · Soon" before it is built?
4. Gold + navy, serif headings: is this the premium look you want?
