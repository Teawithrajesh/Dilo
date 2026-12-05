# DILO roadmap: referral, platform admin and earning

Status: **plan only** (26 Nov 2026). Nothing here is built yet. Each item needs the founder's approval before work starts. Paid services and payments need a cost estimate and approval first.

> **सार (Hindi):** पहले Phase 1 पूरा करो और 5–10 परिवारों से feedback लो। Referral और admin Phase 2–3 में आएँगे। कमाई (ads, affiliate, vendors, premium) तभी शुरू होगी जब असली users हों। लोगों का data कभी नहीं बेचना, हर ad पर "Sponsored" लिखना, और पैसे DILO के बीच से नहीं गुज़रेंगे।

> **Product decisions of 5 Dec 2026** (WhatsApp-first, "I gave", thank-you card, memory wall, costs, safety, backups): see `docs/decisions/2026-12-05-product-decisions.md`. They override anything below that disagrees.

## 1. Invites and referral

### 1a. Invite to a community (Phase 1 Step 5 as a demo, real in Phase 2)
1. Owner, admin or moderator taps **Invite**. DILO makes a link and a short code.
2. They share it on WhatsApp or SMS.
3. The new person opens it and sees only the community name and cover.
4. They tap **Request to join**. An owner, admin or moderator approves or rejects.
5. Links expire after 7 days, have a use limit, and can be revoked. Tokens are stored hashed.

### 1b. Referral (growing DILO) — Phase 3
- Every user gets a personal referral code; their profile shows how many families joined with it.
- Rewards are **not cash** (cash rewards bring tax and legal rules): premium themes, free invitation designs, extra photo storage, a "Founding Family" badge.
- Count a referral only when the new family creates a community and at least one celebration (stops fake sign-ups).
- Rate limits and duplicate checks (same phone/email) to prevent abuse.

## 2. Platform admin (the founder's role)

The **platform admin** sits above community owners. Privacy comes first: families must be able to trust that DILO itself does not look into their private communities.

| Can | Cannot |
|---|---|
| See totals: users, communities, celebrations (numbers only) | Open a private community's photos, wishes or amounts |
| Review content **after someone reports it**, remove it | Browse a family's data without a report |
| Suspend abusive users or communities | Sell or share anyone's personal data |
| Manage partners, ads, themes and app settings | Change contribution records |
| Answer grievances (legal requirement) | |

- Every admin action is written to an audit log.
- Built as a basic dashboard in Phase 1 Step 7 (demo data), and enforced by database rules in Phase 2.
- Law to follow: Digital Personal Data Protection Act, 2023 and its Rules (consent, deletion, breach reporting, grievance contact). A lawyer reviews the privacy policy and terms before real users.

## 3. Earning — around the four celebrations

Birthday, Engagement, Wedding and Anniversary all come with spending: cakes, decor, photographers, jewellery, venues, gifts, clothes.

| Model | How it works | Earliest | Notes |
|---|---|---|---|
| **Premium features** | Paid invitation templates, extra themes, larger photo album, custom community link | Phase 3 | Simple; no third parties |
| **Affiliate links** | "Buy this wish here" links in wishlists (gifts, cakes, decor) | Phase 3 | Commission paid by the seller, never taken from the family |
| **Contextual ads** | Wedding pages show photographers; birthday pages show cake shops | After ~5,000 users | Chosen by **celebration type and city**, never by personal data; always labelled "Sponsored"; families can hide ads with premium |
| **Vendor marketplace** | Photographers, decorators, caterers, venues pay for listings / "Featured" spots | After Beta | Needs vendor verification and reviews |
| **DILO's own products** | Gift boxes, e-invitation design service | Long term | Needs suppliers, stock, GST |

### Rules for earning (never break)
1. **Never sell or share personal data.** Ads use the celebration type and city only.
2. Every ad or partner item is clearly marked **"Sponsored"**.
3. **Money does not pass through DILO.** Families give each other money directly; partners pay DILO commissions or fees. Holding or moving money brings RBI and fundraising rules, so any payment feature needs a lawyer first.
4. No ads inside a community's private feed; only on celebration pages and suggestions.
5. Every paid service DILO uses is costed and approved first (lab cost register).

## 4. Growth ideas from the founder (26 Nov 2026)

### 4a. Milestone wishes: "DILO completes one lucky member's wish"
Founder's idea: when DILO reaches **1 lakh**, **10 lakh (1 million)** and **1 crore (10 million)**, DILO fulfils the wish of one lucky community member.

| Milestone | What counts | DILO gift (suggested cap) | Realistic timing |
|---|---|---|---|
| 10,000 families (suggested extra first step) | Communities with at least 1 celebration | Up to ₹25,000 | First year, if the pilot works |
| 1 lakh | same | Up to ₹1,00,000 | Years 2–3 |
| 10 lakh | same | Up to ₹5,00,000 | Only with strong growth |
| 1 crore | same | Decide later | Long term |

**Will it work?** Yes, as a story people share ("DILO made Dadi's dream come true") — it builds trust and word of mouth. Changes needed:
1. **Count real families, not sign-ups**: a community with at least one celebration and 3+ members. Stops fake accounts.
2. **Add an early milestone (10,000)**: 1 lakh is far away; people need a win they can see soon.
3. **Choose fairly and openly**: free to enter (no purchase, no fee), public rules, a recorded draw or a small jury, the winner's story shared **only with their consent**.
4. **Law and tax first**: lucky draws and prize schemes are regulated in India (state lottery laws, the Prize Chits and Money Circulation Schemes (Banning) Act, 1978). Free entry lowers the risk but a **lawyer must approve the rules**. Prizes above ₹10,000 have **30% TDS** (Income-tax Act, section 194B) that DILO must deduct or pay.
5. **DILO buys the wish item or service directly** (not cash to the winner), with a fixed budget cap approved in the cost register.

### 4b. Daily points and a 7-day streak
> **Update 27 Nov 2026:** built in the prototype as **✨ Daily Sparkles** (collect once a day, 7-day ladder 10→100). What Sparkles can be used for is still open. See `docs/notes/daily-sparkles.md`.
Founder's idea: points for being active every day, counted weekly.

**Will it work?** It brings people back, but points for *just opening the app* attract empty visits. Better:

| Earn points for | Points | Daily cap |
|---|---|---|
| Open DILO (once a day) | 1 | 1 |
| Add a wish, a photo or an invitation | 3 | 9 |
| Record or confirm a contribution | 3 | 9 |
| Invite someone who is approved | 10 | 30 |
| Reach a 7-day streak | +15 bonus | weekly |

- Show a **7-day row** (Mon–Sun) with today highlighted; the week resets every Monday.
- Rewards are **non-cash only**: premium invitation designs, themes, frames, "Celebration Star" badge. Points can never be bought, sold or turned into money (that would bring RBI/wallet rules).
- **No leaderboards about money**, and points are never shown next to contribution amounts — families should not feel competition about giving.
- Points per community member are private to the person; a community can show a friendly "most active this week" badge only if the owner turns it on.

### 4c. More ideas (Claude's suggestions)
- **Countdown + reminders**: "Dadi's birthday in 7 days" with a one-tap "add a wish".
- **Memory book**: after the celebration, photos and wishes turn into a shareable keepsake page (great for word of mouth).
- **WhatsApp-first sharing**: every celebration has a beautiful share card for WhatsApp status.
- **Festival templates**: Diwali, Raksha Bandhan, Eid, Christmas cards in the four themes.

## 5. Order of work

| When | What |
|---|---|
| **Now: Phase 1 (Steps 5–7)** | Invite + join demo, events/wishlist/contributions demo, profile/privacy + basic admin dashboard. Test with 5–10 families. |
| **Phase 2: Pilot (≤ 50 users)** | Real login and database (Supabase), real invites, privacy policy and terms reviewed by a lawyer. |
| **Phase 3: Beta (≤ 5,000 users)** | Referral codes, daily points + 7-day streak, premium features, first affiliate links. Lawyer reviews milestone-wish rules. |
| **After Beta** | Contextual ads, vendor marketplace, own products — only if users ask for them and the numbers make sense. |

## 6. Open questions for the founder
- Which city to start with (for local vendors and ads)?
- Should contribution amounts be visible to all members, or totals only?
- Hindi first, or English + Hindi together?
- Sign-in by email (free) or phone OTP (families prefer it, but each SMS costs money)?
- Milestone wishes: count communities or members? What budget cap per milestone?
- Points: build a demo of the 7-day streak in Phase 1 (Step 7), or wait for Phase 3?

## 7. DILO Daily — "Har din, aapke saath" (founder's ideas, 30 Nov 2026)
Feedback from families: DILO feels useful only around occasions. DILO Daily adds everyday value on its own tab, as tiles. Each tile is one line in `lib/daily/registry.ts` and its own page, added one PR at a time.

| Tile | Status | Notes |
|---|---|---|
| 📅 Family calendar | **Live (demo)** | Celebrations in my communities, shared birthdays, my own birthday, my private reminders (one-off or yearly); month view + next 30 days; on the Daily page. |
| 🔮 Today's horoscope | **Live (demo)** | Only the person's own, from their birthday (sun sign, day + month). Changes daily; family, work, self-care lines, lucky colour and number. "For fun, not advice." |
| 👗 What to wear + 🪞 Mirror | **Removed (30 Nov 2026)** | Founder decided families didn't find them useful; realistic 3D try-on (LUXE) parked as a separate idea. |
| 📍 My places | Later | Save food/travel reels by city + note; find them when in that city; optional location reminder (consent). Saves links only, never copies reels. |
| ⭐ Place reviews | Later | Users add menu photo, special dish, ambience, cost, family-friendly. Earn Shining Stars (Sparkles). Anti-fake rules: one review per place per 30 days, minimum text, daily cap, Report; stars are not money; no faces of strangers; moderation. |
| 🍽️ Diet & calories | Later | Health data: private to the user, "not medical advice", no advice for medical conditions. |

Rule: one feature at a time, show it to families, then the next.

## 8. "DILO साथ" — help in hard times (founder's idea, 3 Dec 2026) · Stage: Research
**Problem:** in celebrations everyone joins because there is an invitation. In hard times (illness, accident, job loss) there is no invitation: everyone waits for "someone else" to start, and the family in trouble is too ashamed to ask.

**Idea:** inside an existing private community, another member (not the person in trouble) quietly starts "हम साथ हैं". Members tap what they can do: 🩸 blood, 🏥 hospital night duty, 🍱 food, 🚗 rides, 👶 childcare, 📞 a doctor contact. Money, if any, goes directly between family members (UPI); DILO only records the offer (record-only rule).

**Rules if built:**
- Only inside existing private communities; never public, never strangers (scam risk).
- DILO never collects or holds money (that would be crowdfunding with legal duties).
- The person in trouble controls who sees it and can close it.
- "पहले 108/112 पर call करें" at the top; the app never replaces emergency services.
- Calm colours, its own tab, so it doesn't mix with the celebration feel.

**Validation first:** survey question 10 (`hard_times`). If 40–50 of 100 answer "late" or "alone", plan it for Phase 2. Not before celebrations are tested with real families.
