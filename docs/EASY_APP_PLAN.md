# आसान DILO · Easy app plan (26 Dec 2026)

**What the founder asked (26 Dec):** people get confused after login: "लोगों को पता ही नहीं है कहाँ क्या हो रहा है".
Make one page that lists every useful DILO feature in order, with a simple explanation on tap, in a premium look.
Also put sign up / sign in where a newcomer expects it, and give every page a short explanation, so that someone
who knows nothing about DILO understands the app.

**Status:** founder approved the 4 buttons on 26 Dec ("चारों बटन रखो और app में बनाना शुरू करो"). **Step A is built** (new Home, PR #123 merged). **Step B is built** ("यह क्या है?" strip, PR #124 merged). **Step C is built** (start card on Welcome, PR #125 merged). **Step D is built** (new bottom tabs; founder: "नीचे के tabs बदलो").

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
4. **Home = 4 big buttons (founder, 26 Dec: "मोटे मोटे कॉलम", one tap opens the next choices).**
   Greeting + one "Today" card, then 4 large premium tiles. Tapping a tile opens its next buttons in place:
   - **01 निमंत्रण कार्ड · Invitation cards** → शादी, सगाई, जन्मदिन, सालगिरह, गृह प्रवेश, गोद भराई, Business, मेरे निमंत्रण
   - **02 सपनों का Wallpaper · DreamLive** → नया सपना, मेरे सपने, Wallpaper बनाएँ, पूरे हुए सपने
   - **03 मेरी डायरी · My Diary** (marked "जल्द · Soon" until it is built) → आज का पन्ना, पुराने पन्ने, Photo और sketch, Cover चुनें
   - **04 परिवार और जश्न · Family & wishes** → मेरे groups, आने वाले जश्न, Calendar, नया group
     (the founder named 3 main things; this 4th tile keeps the groups, events and wishes that already work)
   - "और भी · More" (small): Gift finder, आज का राशिफल, Sparkles, Feedback. Admin card and pending invites stay
     at the top when present; install becomes a small row.
5. **Every inner page gets a "यह क्या है?" panel** at the top: one sentence + 3 steps, "समझ गया, छुपाएँ" to close,
   and a **?** button in the header to open it again. The text comes from the same list as Home, so it says the same thing.
6. **Bottom tabs (proposal):** Home · परिवार · बनाएँ · Alerts · Profile. Today: Home · Communities · Daily · Notifications · Profile.

Nothing is deleted. Blocks move: My people, Coming up and Dreams that came true → inside the "परिवार और जश्न" tile;
Gift finder, horoscope, Sparkles, Feedback → "और भी"; Install → a small row.

## 3. Build steps (after the founder's OK, one PR each)

- **A. (done, 26 Dec)** One feature list (`lib/features.ts`: tiles, their next buttons with links, the "what is this" text) + new Home + tests.
- **B. (done, 26 Dec)** "यह क्या है?" panel on every inner page + tests. The ? opens it again from a small button under the header (not in each header, since many pages have their own header).
- **C. (done, 26 Dec)** Welcome with the start card (sign up / sign in tabs); `/login/` stays for links + tests. The "bottom bar" became the final call's buttons (no fixed bar over the page).
- **D. (done, 26 Dec)** Bottom tabs Home · परिवार · बनाएँ · Alerts · Profile; बनाएँ opens the new `/create/` page; Daily moved to Home → और भी.

Every step: `npm run preview:update`, Playwright phone + desktop, `test:contrast`; the DEMO DATA banner stays; ₹0.

## 4. Open questions for the founder

1. Are the 4 big buttons and their next buttons right? Keep the 4th tile (परिवार और जश्न)?
2. Should the bottom tabs change (Home · परिवार · बनाएँ · Alerts · Profile)?
3. Should My Diary show on Home as "जल्द · Soon" before it is built?
4. Gold + navy, serif headings: is this the premium look you want?
