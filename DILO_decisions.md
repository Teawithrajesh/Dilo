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
11a. **DreamLive backup limits (founder, 19 Dec 2026).** Backup copies of DreamLive photos are at most **250 KB** each
    (the app makes a smaller JPEG copy; the photo on the phone may still be up to 400 KB, T23) and at most **20 backup photos
    per person**; extra photos stay on that phone only (the dream itself is still backed up). The database enforces both
    (migration 0018). The admin board shows storage use against the free plan (1 GB files, 500 MB database).
11b. **Voice for DILO demo videos (founder, 19 Dec 2026): "Voice acha hai, esko memories kro".** Use the ElevenLabs
    library voice **"Raunak M – Viral & Relatable Reel Voice"** (voice_id `oHxj8sUpVpscBK7Mmroq`), model
    `eleven_multilingual_v2`, casual reel-style Hinglish in Devanagari ("यार…", "दबाओ", "Boom!", "try करो!").
    It is a stock library voice that sounds like the reel style the founder liked; nobody's real voice is cloned.
    ElevenLabs is on the free plan (10,000 credits a month; a 1-minute video ≈ 700 credits). Paid plan only with approval.
    First video: the 1-minute DreamLive wallpaper demo (19 Dec 2026).
12. **Account security.** Turn on two-step verification on Supabase, Cloudflare, the domain, email and the backup Google account.

## Templates business (founder's decisions, 9 Dec 2026)

A **separate paid product**: invitation cards people buy for their own events. It does not change decision 3:
community celebrations and Dream Wishes stay free and record-only. Full plan, the 8 premium cards and research links:
`docs/templates-business-handoff.md`.

T1. **No money for community / Dream Wishes.** DILO never takes money for community celebrations or Dream Wishes.
    Record-only: "I gave · मैंने दिया" (same as decision 3).
T2. **Separate Templates page, 3 categories:** Static (live first) · Animated ("Coming Soon") · Premium ("Coming Soon").
T3. **Communities and languages.** Hindu, Muslim, Sikh, Christian (Jain / Buddhist / Parsi later).
    Hindi, English, Punjabi (Gurmukhi). **No Urdu** unless user feedback asks for it.
T4. **Occasions.** First Wedding and Birthday. Then Engagement/Roka, Haldi, Mehndi, Sangeet, Reception, Save the Date,
    Anniversary, Naming ceremony, Baby shower, Griha Pravesh, Shop opening, Festival/event invites, Shraddhanjali.
T5. **Quality.** Premium look, better fonts. DiloWish logo + "dilowish.com" small at the bottom of every card.
T6. **Static price: ₹299 + 18% GST = ₹352.82**, paid by the customer.
    - GST and the total are shown **before** payment; a GST invoice is generated.
    - A strikethrough price (e.g. ~~₹499~~) only if it is a genuine earlier/reference price (consumer law).
    - Animated and Premium show "Coming Soon".
T7. **Payment method: ⏳ pending** — the founder decides later. **Do not build payment yet.**
T8. **Affiliate commission and rewards (single-level only).**
    - Commission **40% of ₹299 = ₹119.60** per sale, on **direct sales only**, unlimited.
    - **10 confirmed sales** → 1 Animated pack free. **25 confirmed sales** → 1 Premium pack free (all three unlocked).
    - Only **confirmed** sales count: after the 7-day refund window, no self-purchase.
    - Rewards are recorded as "pending" until Animated/Premium packs launch. Reward cards are not transferable.
    - A partner sees only their own direct buyers.
    - **Never MLM**: no upline/downline earnings (Direct Selling Rules 2021; Prize Chits & Money Circulation Schemes
      (Banning) Act 1978). Becoming a partner is free.
T9. **₹299 = one card, one occasion.** Buyer can browse all templates; preview has a watermark; download or share
    **locks** the card; one correction allowed within 24 hours.
T10. **Refunds.** No refund after download or share. Refund only if the template fails to open, or a technical fault is
     not fixed within 48 hours. The app logs usage automatically; the refund button is disabled after use. Buyer ticks
     an "I agree" box before paying. Commission is reversed on refund.
T11. **Packs.** Animated and Premium packs (bought or rewarded) = **3 cards for 3 different occasions**, each single-use.
     Static stays 1 card.
T12. **Temporary prices and premium features.** Animated **₹799–999 + GST** for 3 cards; Premium **₹1,999–2,499 + GST**
     for 3 cards. Each premium card: short link (dilowish.com/names) + QR code; unlimited edits until the event date,
     then locked; online 6 months after the event; includes a free Static card of the same design.
T13. **Premium cards: every section opens (interactive).** Each event (Haldi, Mehndi, Sangeet, Wedding…) is its own page
     (its colour, animation, tune, map, add-to-calendar, dress code, per-event RSVP). Our Story (swipe photos/years),
     Family (accordion: bride side / groom side), Venue (map, directions, parking), Wish Box (guest can "claim" a wish
     and mark "I gave · मैंने दिया" — record only, no money), RSVP (guest count + which events; host sees a list),
     Blessings wall, QR code, WhatsApp share.
T14. **Content and legal guardrails.** Never copy competitor designs — make original ones. Sacred symbols small, at the
     top, once. Mantras / Gurbani / Ayat only if the family chooses. Only licensed music. No cartoon or brand characters
     (Disney etc.). Photos ≤ 200 KB (decision 8).

T15. **(9 Dec 2026, replaces T2, T6, T9, T11's Static parts) No one-page Static cards.** Founder: "a single page anyone
     can make free with AI; nobody will pay ₹299 for it." The paid product is the **interactive invitation** (the
     Invitation Studio: envelope/curtain cover, mauli reveal, every function, venue + directions, RSVP, music), made
     premium, with designs for every community (T3). `/invitations/` is its public page (no sign-in), linked from the
     welcome page. **Price: open** — the founder sets it; T12's Premium range (₹1,999–2,499 + GST for 3) is the reference.
     T8 commission (40% of ₹299) must be re-set on the new price. T13 features are the build list.

T16. **(9 Dec 2026) No Wish Box in invitations.** Founder: remove it from the interactive cards. Invitations no longer
     have a gift list ("I'll bring this / I gave"). T13's Wish Box item is dropped. The community Dream Wishes and its
     "I gave · मैंने दिया" record (decision 3) stay as they are. (The live database function `invitation_apply_package`
     still clears a `wishes` field if one is ever sent; that is harmless and needs no migration.)

T18. **(10 Dec 2026) Password login (changes decision 10).** Founder: "Jb account bne to sirf email verification ho na
     ki hr baar login ke liye otp email per aye ager password gum ho jaye to reset ke liye link email per jaye", then
     "Haan kro". Account = name + email + password; email verified once; sign-in = email + password; forgot password →
     reset link (a code in the same email also works). The email-code sign-in is removed. Passwords: 8–72 characters
     with a letter, a number and a special character (founder: "Special crecter pluse nomeric"), no obvious ones, not
     the email; kept only by Supabase as a hash. The Cloudflare "I'm not a robot" tick (Turnstile) guards sign in,
     create account, forgot password and "send again".

T19. **(13 Dec 2026) Gift Scanner idea, small version first.** Founder's plan "DILO Gift Scanner" (photo/barcode →
     cheapest price on Indian shops + cheaper substitutes; wishlist; affiliate income), then "Idea darj karo aur chhota
     version banao, electronics pehle". Version 1 = `/gifts/`: type a product, model or barcode → one-tap search links to
     Amazon.in, Flipkart, Croma, Reliance Digital; electronics ideas. No AI, no scraping (against the shops' terms), no
     affiliate links yet. Rules for later versions: no per-person money share in group gifts (decision 3 stands); a
     clear "DILO may earn a commission" line on affiliate links; AI photo recognition and price fetching need a cost
     estimate and approval first, and a server function (dilowish.com is a static site). Still open: affiliate account
     (Amazon Associates / Flipkart / EarnKaro / Cuelinks).

T20. **(14 Dec 2026) Brand colours stay as they are.** Founder: "purane brand colours hi rakho". The Creative Studio
     brief's palette (#E0457B, #6C4CE0, #F5B83D, #1B1530) is NOT adopted. Official: navy #0a1440, pink #fd216e,
     violet #3a1ecf, orange #fe8f02, gold #ffb000, mist #f7f5fb (`app/globals.css`) and the existing logo.

T21. **(14 Dec 2026) New occasions get truly different designs.** Founder: Phase 4 for engagement, baby shower and
     griha pravesh, "design alg hone chahiye … tum ak pattern pkd kr usi mein kuch changes kr ke new invitation bna
     rhe ho … bilkul alg bnao", "Best concept aur artistic and elegant design". So each new design is its own idea
     (its own opening, colours, fonts and inside pages), not a recolour of the dark-and-gold wedding look. Religious
     symbols only where the occasion's tradition has them (Shubh Aangan is marked Hindu); each occasion also has a
     design for every family. Migration 0011 adds the six ids; it goes live only with the founder's approval.

T22. **(14 Dec 2026) Premium and Luxury are free for everyone; a promo invitation page.** Founder: "प्रीमियम को भी
     ऑन कर दो और सबके लिए भी फ़िलहाल फ्री करेंगे", and "ऐसा नहीं करना पेज में कि … कुछ टाइम के लिए फ्री है, उसके
     बाद ये पेड हो जाएगा". Every invitation starts on Luxury (demo default; live via migration 0012, applied only
     with the founder's approval). Pages say "free", never "free for now" or "paid later". `/nimantran/` is the DILO
     promo invitation: opens like an envelope, lists every occasion and design name, shows real tappable designs,
     the DILO app, the founder's closing line, a WhatsApp share link and a feedback request.

T17. **(10 Dec 2026) No demo accounts on the live site.** Founder: "jitne demo account hai unko htao", then chose
     "live site से demo हटाओ". On dilowish.com there are no demo people (Priya, Amit, Neha, Ravi, DILO Admin) and no
     sample groups; "Try the demo" becomes "Sign in" (email code), and `/signin/` goes to `/login/`. The banner there says
     "EARLY VERSION" instead of "DEMO DATA". The phone build (`preview/`) and the tests keep the demo unchanged. The live
     database had no demo accounts to delete (only one real account, which was kept).

T25. **(22 Dec 2026) Splash: no "Tap to begin" line.** Founder (screenshot of dilowish.com): "Esmein likha hai dbayen
     tab to begin esko htao". The splash `/` shows only the logo, the tagline "Connecting Hearts, Creating Happiness"
     and "dilowish.com". The O is still the button that opens `/welcome/` (for screen readers it is "Enter DILO").

T24. **(22 Dec 2026) DILO in Google search.** Founder: "dilo ko google mein search ke liye competable bnao". Only the
     live site (dilowish.com) may appear in Google, and only its public pages: `/welcome/` (the home page; the splash
     `/` points to it), `/invitations/`, `/studio/`, `/nimantran/`, `/early-access/`, `/privacy/` (list in
     `lib/seo.ts`, also the sitemap). The app, admin, private invitations `/i/`, Studio drafts and previews, DreamLive
     and every other page stay "noindex". The phone build stays out of search completely. Facts only in search data
     (no ratings, reviews or prices).
     Then: "Aur konse word viral hai unke sath tag bnao" → popular Google Trends (India) words in titles, descriptions
     and keywords, only for things DILO really does (no "video" or "AI"). List and hashtags: `docs/SEO_KEYWORDS.md`.
     Then: "Dilo ki images bhi search mein dalo" → public gallery `/designs/` with a real picture of every invitation
     design (`public/designs/<id>.jpg`, made from the real design by `scripts/design-images.mjs`; only the app's own
     buttons and banner are hidden in the picture), alt text = design name + occasion, and an image sitemap. Only
     DILO's own design pictures and brand images; never a customer's photo or invitation.
     Then: "Logo bhi google mein dilowish.com ke sath dikhe" and "Google index mein presence bnao" → favicon in
     48/96/192 px + `/favicon.ico`; Organization/WebSite data on the home page (`/` and `/welcome/`) with the square
     app icon as logo; `/studio/` counts as `/invitations/` (same page, canonical) and left the sitemap. Google Search
     Console needs the founder's own Google account: steps in `docs/GOOGLE_SEARCH_CONSOLE.md`.

T23. **(18 Dec 2026) DILO DreamLive — founder chose every recommendation (DL1–DL10), "सब recommended".** Plan:
     `docs/DREAMLIVE_PLAN.md`. DreamLive is the next big module; the Manifestation plan folds into it (Health after).
     App screens use DILO brand colours (T20); wallpaper designs may use their own palettes. Phase 1 = website only
     (dream board, dashboard, static PNG wallpaper for every phone); Android app after, first as a free test APK,
     Google Play (US$25) before public launch. **DreamLive photos may be up to 400 KB** (all other photos stay
     ≤ 200 KB). Web image search and paid AI images come later, AI only with a cost estimate first. Starter visuals are
     designed backgrounds + the user's own photos; licensed stock photos later. Works without an account (saved on
     the phone); sign-in later for backup and sync. Name on screens: "DILO DreamLive · सपनों की दीवार".
     **22 Dec 2026, step 7b (DL11–DL13):** the Android app joins the account with a link made on dilowish.com (no
     password in the app; the link shows only the wallpaper pictures), at most **5** wallpaper dreams go to the app,
     and it syncs when opened, on "Sync now" and once a day on Wi-Fi (no polling). The app may use the internet only
     for this, only after the person connects it.

T26. **(22 Dec 2026) Business Invitation Studio ("DILO Premium Invitation Studio" master prompt).** Founder: five
     real editable templates and a full working editor, built inside the existing DILO app (no separate site, nothing
     existing broken). Not five static pictures. Founder's answers:
     - **Three steps, one PR each, each approved before the next.**
       - Step 1: 14 categories, five designs, editor, photo engine, live preview, PNG/JPG/PDF, WhatsApp share, drafts.
       - Step 2: invitation numbering, amount field, one design → many personalised copies (auto-numbered),
         My Invitations dashboard.
       - Step 3: save to the account (migration 0020, separate approval), slow-network tests, 2/5/10 MB photo tests.
     - **Account required on the live site**; the phone build works as a demo without sign-in.
     - **Size 4:5:** portrait 1080×1350, landscape 1350×1080.
     Rules:
     - T15 ("no one-page static cards") does not apply to business invitations: these are one-page, editable,
       downloadable cards.
     - T20: app screens keep the brand colours. Designs may use their own palettes; Signature Rose uses Dream Rose /
       Infinity Violet as its own palette.
     - The amount field is information only. Never "Paid" or "Received"; DILO never takes payments. The payment guard
       runs on every text field, and export is blocked while payment details are present.
     - Every field is optional and empty fields disappear. Photo slots never show an empty box. Photos are made small
       on the phone: frame size, never enlarged, WebP/JPEG at 75–82%, ≤ 200 KB, EXIF removed, duplicates stored once.
     - Typography: Plus Jakarta Sans (headings), Inter (body), Noto Sans Devanagari (Hindi). The designs also use
       Cormorant, Cinzel and Playfair for their own look.
     - Sharing says only what is known: "the share menu opened". Never "delivered".
     - Never stock photos of people; a person's own photos only.

T27. **(22 Dec 2026) Business invitations in the DILO account (Step 3 of T26).** Founder approved the plan ("Plan ok hai,
     20 photo rakho, Step 3 shuru karo"):
     - On the live site every business invitation (details, guest list, photos) is saved in the person's DILO account
       automatically, so it opens on any phone they sign in on. The phone keeps its own copy, so the editor works
       without internet; the account copy is updated as soon as the internet is back.
     - **At most 20 photos per person in the account**, each ≤ 200 KB (≈ 4 MB at most). Extra photos stay on that phone
       only, and the app says so. 20 invitations per person, 300 guests each.
     - The newer copy wins and nothing is lost: if the same invitation was changed on two phones, the other version is
       kept as a separate copy ("· this phone's copy").
     - Guest names are other people's data: private to the owner, never public. Deleting wipes the content at once.
     - Payment details are refused by the database too (same rule as the editor). No money handling.
     - Cost ₹0 (Supabase Free). Migration 0020 applied to the live project on 22 Dec 2026 with the founder's approval.

T28. **(25 Dec 2026) Visitors on the Admin page.** Founder asked for a visitors column so DILO can see how many people
     open dilowish.com. Founder chose: DILO's own counter (not Cloudflare's numbers), showing today / 7 days / 30 days
     (visitors and pages opened), and the admin's own visits are not counted.
     - Counts only: no names, IP addresses, cookies, device ids or pages are stored. The browser remembers just the date
       of its last visit; the server gets "a page was opened" and, once a day, "N days since the last visit".
     - Each phone or computer counts once per period (someone who comes on 3 days of a week is 1 visitor that week).
     - Not counted: DILO admins (checked by the database), the admin's own phone or browser (after opening Admin once),
       robots and automated browsers. Live site only; the phone build counts nothing.
     - Cost ₹0 (Supabase Free). Migration 0021 applied to the live project on 25 Dec 2026 with the founder's approval.

T29. **(26 Dec 2026) My Diary · मेरी डायरी.** A private diary inside DILO: the person speaks, and the diary writes it
     in their own handwriting. The plan is `docs/DIARY_PLAN.md` (Step 0); nothing is built before the founder approves it.
     Founder's decisions in the brief of 26 Dec 2026:
     - **Speak → own handwriting.** The handwriting is learned from a guided page the person writes and photographs
       (or writes with a finger). DILO cuts out the letters on the phone; the person checks every letter. The page photo
       is never uploaded. Hindi and English are both first-class.
     - **Premium look:** a closed hardcover with the person's name, chosen in setup from 6 truly different covers
       (T21); inside pages and ink chosen too; opens and turns page by page.
     - **Date added automatically** (the phone's local date when the page is started). Lines about the person from
       their name and up to 3 chosen words; never name meanings, never quotes from famous people.
     - **One photo per entry**, made small automatically to 200–250 KB.
     - **Private to the person's login** (email + password). Optional PIN on the phone; one page can be shared through
       the share menu.
     - **Basic (free) and Premium.** Premium costs **₹99 a month or ₹999 a year**, with **₹10 for the first 7 days**
       (with AutoPay; never called a "free trial"). It is the only charge in DILO. Basic speech uses the phone or
       browser; Premium uses AI transcription.
     - **Free accounts: 10 photos in all of DILO together** (community, celebration, invitations, business invitations,
       DreamLive backup and diary). Nobody loses a photo they already have; only new uploads stop.
     - **The print-ready book is a download, for Premium only.** DILO does not print, sell or ship.
     - **Terms and conditions are finished with the feature** (general terms with the account step, membership and
       refund terms with payments), approved by a lawyer before real payments.
     - No payment screen or payment code until T7 (payment method) is decided. Steps 0–5 cost ₹0.
     - **To confirm (section 15 of the plan):** Premium photos 60 and AI minutes 60 a month; no payment guard inside the
       private diary (only when a page is shared); no pages for past days in version 1; edits allowed with an "edited"
       note; adults only at launch; which 6 of the 8 cover sketches; "Premium · जल्द आ रहा है" wording until payment is
       real. An unanswered question uses the recommendation, recorded here as "assumed".
     - Overlap: DreamLive step 8 plans a gratitude journal. Recommended: one place for writing (My Diary), with
       DreamLive's prompts opening a diary page.
     - **(26 Dec 2026, added by the founder) Photo → sketch:** when a person adds a photo to the diary, they can turn
       it into a black-and-white pencil sketch. Plan: made on the phone (₹0, no AI, no upload for the effect), three
       strengths, the original is saved and the sketch is drawn from it, so switching back always works
       (`docs/DIARY_PLAN.md` section 7.2a, Step 2).
     - **(26 Dec 2026) Plan approved, Step 1 started.** Founder: "121 merge kar diya, Step 1 shuru karo" (the answer to
       "approve the plan and add `@fontsource/kalam` in Step 1?"). So `@fontsource/kalam` 6.0.0 is approved.
     - **Assumed (26 Dec 2026):** the 7 questions in section 15 were not answered, so the recommendations apply until the
       founder says otherwise: (1) Premium 60 photos in all of DILO and 60 AI minutes a month; (2) no payment guard inside
       the private diary, only when a page is shared; (3) no pages for past days in version 1; (4) old entries can be
       changed, with an "edited" note and the original date; (5) adults only at launch; (6) covers 1, 2, 4, 5, 6, 7
       (Basic gets 1 and 6); (7) "Premium · जल्द आ रहा है", with no price shown until payment is real.
     - **(26 Dec 2026, founder) Change of direction: own handwriting CANCELLED.** "खुद की राइटिंग वाला काम को कैंसिल
       करो… बंदा बस बोल के डायरी लिखे… जो भी वो लैंग्वेज बोले उसको एक्यूरेट वहाँ पर छप जाए। विद इमेजेस।" This replaces
       the "Speak → own handwriting" bullet above. Now:
       - The person **speaks**; the exact words, in the language spoken, are printed on the page. **Hindi + English
         first** (Marathi also works, being Devanagari). Typing stays as the fallback.
       - **Speech:** Basic = the phone's / browser's own speech (₹0); Premium = AI transcription (only after T7).
       - **Font:** a good-looking handwriting-style font that suits both Hindi and English ("जो राइटिंग में अच्छा लगे",
         not a plain basic one). The founder picks from samples in the preview; Kalam is already approved, any other
         font is a new dependency to approve.
       - **One photo per page.** The photo can stay as it is or become a **coloured sketch or a black-and-white
         sketch** — the person chooses ("रंगीन या ब्लैक एंड वाइट दोनों ऑप्शन दे दो").
       - **Stylish inside pages**, and the **DILO logo and "dilowish.com"** on the cover and on the pages.
         Founder, same day: the logo must be **very small, in a corner next to dilowish.com, never in the middle of
         the cover** ("जिसकी डायरी है उसकी वो डायरी दिखनी चाहिए… हमारा ज़्यादा दिखने का नहीं"). The owner's name is
         the main thing on the cover.
       - **The date is marked automatically** the day writing starts ("जब भी कोई लिखने लगे तो उस दिन का डेट… खुद
         मार्क कर दे"); a new day opens a fresh page.
       - **Preview first:** a claude.ai preview link for the founder to test on his phone; only after his OK is it
         built into dilowish.com. PR #122 (handwriting proof) was closed without merging; branch `diary-step1` is kept.

T30. **(26 Dec 2026) HEIC photos are converted on the phone with heic-to.** Founder: "heic-to जोड़ो". Many Samsung and
     iPhone photos are HEIC, which Chrome and Brave can't open (the founder's own photo was one). The free library
     **heic-to 1.6.7** (LGPL-3.0, libheif inside; the CSP-safe build) turns them into normal photos on the phone. Its
     ~3 MB code loads only when a HEIC photo is chosen; the photo is never uploaded. Used unchanged, as its own separate
     file; the LGPL notice and source links are on `/privacy/` ("Free software we use"). Cost: ₹0. First used in My
     Diary; other photo places can use it later.

T31. **(26 Dec 2026) The welcome letter is from "Rajesh Kumar", with no signature.** Founder: "राज की जगह Rajesh Kumar
     करो", then "sign की ज़रूरत नहीं है जब name लिखा जा रहा है". The letter (app, both languages) and the welcome
     emails end with "Warm regards," / "शुभकामनाओं सहित,", the printed name Rajesh Kumar / राजेश कुमार and
     "Founder, DILO Wish · dilowish.com". No signature image or signature font. A real signature is never put on the
     public site or in the public repo (it could be copied).

T32. **(26 Dec 2026) The meaning of the name, and the letter's look.** Founder: "DILO Wish का मतलब बताओ: DIL + O + Wish.
     DIL = दिल, O = your social circle, Wish = wish". The welcome letter explains it (DIL: your heart; O: your circle,
     family, friends and your own people; Wish: the dreams you hold for them) and says "we're excited to welcome you"
     and "we're committed to the best experience, please give feedback". It stays short (one page), has the DILO
     logo at the top (on a navy seal, its "DIL" is white), and the founder's chosen look ("इस तरह का font और page
     colour करो", with a screenshot of the earlier letter): cream paper #f8f1e6, Cormorant, dark ink, gold-brown
     labels, a double gold frame (fonts already in the app).

### Templates — open questions (added 9 Dec 2026, to check before taking any money)
- T7 payment method (founder).
- **GST registration:** charging 18% GST and issuing GST invoices needs a GSTIN. Check with a CA when it is required
  for online sales of digital cards.
- **Affiliate payouts:** commission may need TDS and the partner's PAN/KYC; check the rules with a CA before the first payout.
- **₹499 strikethrough:** show it only if cards were really sold at ₹499 before (otherwise drop it).
- **Music licences:** list each tune and its licence before Animated/Premium launch.
- Written Terms, Refund policy and Partner terms pages before launch.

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
| 10 | Sign-in | **Changed 10 Dec 2026: email + password**; the email is verified once when the account is made; forgot password → reset link by email. (Was: email code each time, 5 Dec 2026.) Phone OTP later | Real accounts with an email code (Supabase Auth, free). Each person sees only their own communities. Phone OTP (SMS with DLT, or WhatsApp OTP through the BSP wallet) only after a cost estimate and approval | Now (email) · later (phone) |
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
