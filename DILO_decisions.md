# DILO — Product decisions (5 Dec 2026)

Decided by the founder in a planning discussion. **These are requirements for everything built from now on.**
Where an older plan (`docs/phase2-plan.md`, `docs/roadmap.md`) says something different, this file wins.
New founder decisions are added to this file with their date. `CLAUDE.md` points here.
The family calendar and reminders are already in the plan and need nothing new.

## The decisions

1. **WhatsApp-first.**
   - Families live on WhatsApp, so DILO works behind a link people share there and does not compete with it.
   - Every wish has a shareable link that opens in the browser with no app install.
   - Don't build what WhatsApp already does well, such as festival greeting cards.
2. **Sharing.**
   - **Now:** a free "Share on WhatsApp" button (wa.me or the phone's share sheet) with a pre-filled message, card and link. It is sent from the user's own number, with no API and no cost.
   - **Later, only when users grow:** a WhatsApp Business API bot with a menu ("Create a wish", "My wishes", "Add a birthday") and WhatsApp Flows forms. Pay for it with a **prepaid** BSP wallet (AiSensy or Interakt), never postpaid.
3. **Money: DILO never touches money.**
   - People give directly; DILO keeps the record.
   - The giver taps **"I gave · मैंने दिया"**, with an optional short message or photo.
   - The UPI ID and payment-link block (`lib/paymentGuard.ts`) stays.
4. **Thank-you card**, the main reason to record a gift. When a wish is fulfilled, DILO auto-creates a group card:
   - the wish person's photo in the centre, with the givers' photos around it;
   - names and a warm line ("Dadi's pilgrimage came true with the love of 12 people");
   - a small "Made with DILO" mark.
   - **Only people who tapped "I gave" appear on it.**
5. **Who gets the card (privacy).**
   - The wish person gets it first, with a **"Thank everyone · सबको धन्यवाद भेजो"** button to share it.
   - Each giver can get a short personal thank-you with no one else's photos ("Because of you, Dadi's wish came true").
6. **Givers without a profile**, who arrive from a WhatsApp link.
   - On "I gave", offer an optional selfie or photo. If they skip it, the card shows their initial.
   - Invite them to make a profile.
   - **Ask for consent before putting anyone's photo on a card.**
7. **Memory wall · यादों की दीवार.** Every thank-you card is saved on the wish person's profile and becomes a family album over the years.
8. **Media.**
   - Photos only, no video.
   - Every photo is compressed on the phone to **under 200 KB (target about 150 KB)** before upload.
     *(Changed by the founder on 7 Dec 2026: was under 500 KB / about 200 KB.)*
   - Photos are the main storage cost.
9. **Costs: everything prepaid or capped. No postpaid service that can create a surprise bill.**
   - Supabase stays on Free (spend cap ON if it ever moves to Pro).
   - Cloudflare stays on Free (budget alerts if paid).
   - WhatsApp (later) uses a prepaid wallet with a low-balance alert and a daily limit.
10. **Abuse and scam protection.**
    - ~~**Phone OTP verification for every user.**~~ **Changed 5 Dec 2026 (founder): sign-in with an email code for now** (free). Phone OTP comes later, when users grow and the cost is approved (SMS needs DLT and is paid).
    - Per-user daily limits on wishes created and messages sent.
    - A report button on every wish.
11. **Backups.** Supabase Free has no automatic backup, so back up manually:
    - weekly in the pilot, daily once real users arrive (or Pro with daily backups), and always before a big change;
    - password-protected zips in two places (a laptop and a separate DILO Google account);
    - a test restore once a month.
12. **Account security.** Turn on two-step verification on Supabase, Cloudflare, the domain, email and the backup Google account.

## Where we stand (checked against the code on 5 Dec 2026)

| # | Decision | Today | What's needed | When |
|---|---|---|---|---|
| 1 | Wish link that opens without the app | Communities are private; no public wish link | A public read-only wish page behind an unguessable link (random token), showing only what the family chose to share | Phase 2 (needs real data) |
| 1 | No festival greeting cards | None in the app ✓ | Keep it that way | — |
| 2 | Share on WhatsApp button | Exists for community invites, the survey and dream cards (wa.me / `navigator.share`) | Add it to every wish, with the card image | **Can build now (demo)** |
| 3 | "I gave" record | **Done in the demo (5 Dec 2026)**: "💛 I gave · मैंने दिया", no amount (founder chose Option A), optional wish, message and selfie with a consent tick | Real records in Phase 2 | ✅ demo |
| 3 | UPI and payment-link block | Done (`lib/paymentGuard.ts`) ✓ | Also apply it to "I gave" messages | Now |
| 4–5 | Thank-you card with privacy flow | **Done in the demo**: `/thanks/?wish=…`, a canvas image made on the phone, only for the wish person (or the organiser on their behalf), "सबको धन्यवाद भेजो" share, save, and a personal WhatsApp thank-you per giver | Real sharing link in Phase 2 | ✅ demo |
| 6 | Guests without a profile | No guest records | Guest "I gave" with a name, optional photo and **consent tick**, and a profile invite | Phase 2 |
| 7 | Memory wall | **Done in the demo**: "यादों की दीवार" on the profile | Stored for years in Phase 2 | ✅ demo |
| 8 | Photos ≤ 200 KB (7 Dec; was 500 KB) | **Done**: every photo picked in the app is shrunk on the phone to about 150 KB (max 200 KB), from camera photos of up to 25 MB (`lib/image.ts`) | Same code for uploads in Phase 2 | ✅ |
| 9 | Prepaid / capped costs | `docs/COSTS.md` updated with these rules | Founder: spend cap ON before any Supabase upgrade | Founder task |
| 10 | Sign-in | **Decided 5 Dec 2026: email code now**, phone OTP later | Real accounts with an email code (Supabase Auth, free). Each person sees only their own communities. Phone OTP (SMS with DLT, or WhatsApp OTP through the BSP wallet) only after a cost estimate and approval | Now (email) · later (phone) |
| 10 | Daily limits, report on every wish | Report exists on contributions, events and members; no limits | Report button on each wish (demo now); daily limits enforced in the database | Report: now · limits: Phase 2 |
| 11 | Backups | Nothing set up | A written backup and restore checklist the founder can follow (needs the database password, which never goes in chat or Git) | Founder task, before the pilot |
| 12 | Two-step login everywhere | Domain: ON (per COSTS.md) | Founder turns it on for Supabase, Cloudflare, email and the backup Google account | Founder task |

## Open questions for the founder

1. ~~**Does "I gave" keep an amount?**~~ **Decided 5 Dec 2026: Option A, no amount.** Event progress is now "X of Y wishes came true · N people gave".
   - Option A: no amount at all. This is the most private and closest to "DILO only keeps the record".
   - Option B: amount optional and visible only to the wish person.
2. **Backup place "laptop":** the founder mostly works from a phone. If there is no laptop, the second copy can go to a pen drive or a second cloud account.
3. **Phone OTP provider (later):** SMS (MSG91 or similar, needs DLT) or WhatsApp OTP. Get a cost estimate before choosing. For now sign-in is by email code (decided 5 Dec 2026).
4. **WhatsApp number for the future bot (BSP):** the share button needs no number (it opens the person's own WhatsApp). A bot needs its own number on the WhatsApp Business Platform. Recommended: a new SIM just for DILO, not the founder's personal number. Decide when the bot is planned.
