# Plan — three concept invitations (17 Dec 2026)

Founder asked for a plan for **Shaadi Express**, **Love Story Chat** and **Special Delivery**.
Nothing is built until the founder says yes. Same rules as the Wedding Passport: free (T7/T22), no payments,
no real brand look-alikes, no forced religious symbols, demo banner stays, tests never touch the real database.

## Status
- **PR C built (17 Dec 2026):** Special Delivery (`baby-delivery`, migration `0016_special_delivery.sql`, live 17 Dec).
  Optional "Due month" field (D2) shows in the editor only for this design. Palettes "Kraft & sage" and
  "Lavender & lemon" (no gender colours). Checkpoint pages appear only when there are 2+ functions.
- PR B is live (migration 0015 applied 17 Dec).
- **PR B built (17 Dec 2026):** Love Story Chat (`wedding-chat` + `engagement-chat`, migration `0015_love_story_chat.sql`,
  live 17 Dec). DILO navy & ivory (D1) plus a plum palette. The chat plays itself (typing dots, tap to go faster, Show all,
  Replay); reduced motion and Skip show everything at once. No real chat-app name, logo or green.
- PR A is live (migration 0014 applied 17 Dec).
- **PR A built (17 Dec 2026):** shared `components/invite/book/` (page turning, music, RSVP form, footer) + Shaadi Express
  (`wedding-express`, migration `0014_shaadi_express.sql`, not live). Founder said yes to D1–D5 as recommended.
  Small changes from the plan: the route page appears only when there are 2+ functions; station pages also show
  "Next stop" with a train running on a track; RSVP answers read "Coming / Waitlist / Can't travel".

## Why these three
- **Shaadi Express** (wedding): the most Indian travel metaphor; reuses the passport's page engine, so it is fast to build.
- **Love Story Chat** (wedding + engagement): speaks the phone's own language; built for screenshots and sharing.
- **Special Delivery** (baby / godh bharai): baby has only 2 designs today; this one is completely different.

## Shared groundwork (step 0, done once)
Today the passport has its own page turning and its own RSVP form. Before adding three more, move the reusable parts
into `components/invite/book/` so every concept shares them (and fixes land in one place):
- `useBook(pages)`: swipe, arrow keys, prev/next, dots, page-turn class, reduced motion.
- `RsvpForm`: answer chips, guest stepper, which functions, name, message, honeypot, honest status, and a
  `stamp` slot that shows only after a real save (passport: "ENTRY APPROVED", train: "CNF", parcel: "DELIVERED").
- `InvitationRenderer` picks the renderer by `cover` (`passport`, `train`, `chat`, `parcel`), not by an if-chain.
- Passport behaviour must not change: its 18 tests must stay green after the move.

No new editor fields, no new dependency, no backend change (RSVP uses the existing `saveReply`).

## 1. Shaadi Express 🚂 — `wedding-express` (wedding, all communities)
**Cover:** a long cream train ticket with a maroon band: "SHAADI EXPRESS · Train No. 1402" (from the date),
a station board whose letters flip one by one to show "ANANYA ⇄ KABIR", and the date. Button: "Board the train · सफ़र शुरू करें".
**Opening:** whistle-free (sound only if music is on); the board flips, the ticket slides up, the first page appears.
**Pages (swipe like the passport):**
1. **Your ticket:** PNR (stable serial), Coach LOVE, Berth SOULMATE, Class "Forever", Passenger = the guest-pass name or "Family & Friends".
2. **One station per function:** board style "Next station · अगला स्टेशन: Haldi Junction / हल्दी जंक्शन", platform no.,
   arrival date and time, venue, dress code. Station suffixes rotate: Junction, Nagar, Central, Terminal (Hindi + English).
3. **Route map:** all stations on one line, a small train moving to the current one.
4. **Destination:** venue + "Get directions".
5. **Final:** families + closing line.
6. **RSVP "Confirm your berth":** after a real save a **"CNF · Confirmed"** stamp; before that, nothing.
**Extras:** download the ticket as a PNG (same canvas way as the passport tickets).
**Safety:** no railway logo, name or colours of any real railway; footer note "A wedding ticket, not a railway ticket."

## 2. Love Story Chat 💬 — `wedding-chat` + `engagement-chat` (all communities)
**Look:** a chat screen in DILO navy and ivory (not green, so it never looks like WhatsApp). Header: two small photos,
"Ananya ❤ Kabir", "online".
**How it plays:** bubbles appear one by one with "typing…" dots (≈ 1 s each). Tap anywhere to go faster; "Show all" shows
everything at once; reduced motion shows everything at once.
**Where the lines come from (no new fields):**
- The couple's "Our Story" items become photo bubbles with their year and line.
- A fixed, warm script fills the rest from existing data, for example:
  Kabir: "Should we tell everyone? 🙈" → Ananya: "Yes! {date} 🎉" → event cards as shared "event" bubbles
  (name, date, time, venue, "Get directions") → the invitation message → a system line:
  **"You were added to 'Ananya ❤ Kabir — Wedding'"** (uses the guest-pass name when there is one).
- Engagement uses its own script ("She said yes! 💍").
**RSVP as quick replies:** chips "I'm coming 🎉 / Maybe 🤔 / Can't come 🙏". The guest's choice appears as their own
bubble, then the name/message form; after a real save the couple "replies" "Can't wait to see you! ❤" — only then.
**Safety:** no app logo or name; lines stay family-friendly in every community.

## 3. Special Delivery 📦 — `baby-delivery` (baby, all communities)
**Cover:** a parcel box with tape "FRAGILE · Handle with love", a label "To: Our Family & Friends · From: Neha & Vikram".
Button "Open the parcel · पार्सल खोलिए" → the tape peels, the lid opens, soft balloons/confetti (off with reduced motion).
**Pages:**
1. **Tracking:** "Order ID" (stable serial) and a timeline: Love confirmed ✓ → Packed with love ✓ →
   **Godh bharai celebration** (date, time, venue — highlighted) → Out for delivery → "Arriving soon 👶".
2. **One page per function** if there is more than one.
3. **Delivery address:** venue + "Get directions".
4. **Note from the parents:** the message + family names.
5. **RSVP "Confirm you'll be there":** after a real save a **"DELIVERED ✓"** stamp.
**Important (law + kindness):** no gender reveal, no "boy or girl" guess, no gender colours (India's PCPNDT law forbids
sex determination). Neutral colours only. No online-shop look or name.

## Step order and PRs (one at a time, founder approves each)
| Step | Work | PR |
|---|---|---|
| 0 + 1 | Shared `book/` parts (passport unchanged) + Shaadi Express | PR A |
| 2 | Love Story Chat (wedding + engagement) | PR B |
| 3 | Special Delivery | PR C |
Each PR: preview screenshots for the founder, `npm run preview:update`, Hindi learning note, status update, QA notes.
One migration per PR adding only its template rows (`0014_…`, `0015_…`, `0016_…`) — **not applied live** until the founder approves.

## Tests (each PR)
- Its own spec: open, walk every page (buttons, dots, swipe), the special effect (flip board / chat playback / parcel opening),
  download where there is one, RSVP preview shows no stamp, published link saves a reply (Supabase faked) and only then
  shows the stamp/reply, reduced motion, widths 360/375/390/412 with no sideways scroll, no page errors.
- Update design counts in `invitations.spec.ts` / `studio.spec.ts`, the `audit-mobile` list, `test:db` migration list.
- Then the full suite + `test:contrast` + `test:db`. Results reported honestly.

## Honest limits
- CSS animations only (no animation library). The station board "flip" is a CSS letter flip, not a physical split-flap.
- Chat lines are written by DILO from the invitation's data; families can't edit each line yet (possible later).
- Like every design: per-invitation link previews (OG image) are not possible on the static site; edits need "Update".

## Decisions for the founder
- **D1** Chat colours: DILO navy/ivory (recommended) — never chat-app green.
- **D2** Special Delivery: add one optional field "Due month" (e.g. "March 2027") for the "Arriving" step? Recommended: yes, optional.
- **D3** Order: Shaadi Express → Chat → Special Delivery, one PR each (recommended).
- **D4** Love Story Chat for engagement too? Recommended: yes.
- **D5** Station names in Hindi + English together (recommended).
