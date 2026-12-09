# DILO / DiloWish — Templates Business: founder handoff (9 Dec 2026)

Source: founder Raj, via a Claude chat session, pasted into Claude Code on 9 Dec 2026.
The **rules** are copied into `DILO_decisions.md` (section "Templates business", 9 Dec 2026) — that file wins if the two differ.
This file keeps the full plan, the 8 premium cards and the research links for reference.

## The 8 premium interactive cards (prototype)

Clickable design prototype (Claude Design canvas): https://claude.ai/artifact/3UNBPtaYCiFn8oTtU3v4ZF
Architecture: **one shared "Card" engine + a small config per card** (colours, fonts, names, events, opener animation).
In the repo: one `PremiumCard` component + 8 JSON configs.

| # | Card | Opener animation | Demo couple/person | Languages |
|---|---|---|---|---|
| 1 | Hindu Shubh Vivah | Mandap doors open | Ananya & Vivaan | hi, en |
| 2 | Nikah | Jali window opens | Zoya & Arman, Lucknow | hi, en |
| 3 | Anand Karaj | Phulkari cloth unfolds | Simran & Arjun, Ludhiana | pa, hi, en |
| 4 | Holy Matrimony | Flowers bloom | Grace & Joel, Kochi | en, hi |
| 5 | Kids Birthday | Balloons pop | Aarav, 7 | hi, en |
| 6 | Adult Birthday | Candle blow | Kabir, 40 | hi, en |
| 7 | Anniversary | Memory film reel | Sunita & Rajesh, 25th, Indore | hi, en, pa |
| 8 | Engagement / Roka | Ring box opens | Ishita & Kunal, Pune | hi, en, pa |

Every card has:
- cover with opener → home screen; language switch; music on/off (licensed music only);
- hero with gold photo frame (demo placeholder for now);
- names, tap-to-reveal date, countdown, add to Google Calendar (Asia/Kolkata);
- event tiles → each event opens its own page (Rule 13);
- 6 tiles: Story, Family, Venue, Wish Box, RSVP, Blessings wall;
- footer: WhatsApp share, DiloWish logo, dilowish.com, "DEMO DATA" note.

Status (9 Dec): all 8 built and published as a prototype. Audit started (all load; no script errors; only web fonts
blocked in the test environment). Full click-through audit was stopped by the founder on 9 Dec — continue in the repo.

## Suggested order in the repo (one branch/PR each, founder approves each step)

1. Templates page with 3 categories (Static live, Animated and Premium "Coming Soon").
2. Static card flow: browse → watermark preview → price + GST shown → agree box → (payment later, Rule 7) → lock + 24h correction.
3. `PremiumCard` engine + 8 configs (demo data only).
4. Affiliate dashboard (demo): own direct buyers, commission, reward progress 10/25, pending rewards.
5. Refund flow rules (usage log, disabled button).

## Market research (price/feature comparison only — never copy a design; re-check prices before launch)

Indian e-invite / website-invite makers and marketplaces:
- https://www.wedmegood.com/blog/10-gorgeous-video-wedding-invites-that-cost-under-5k
- https://www.wedmegood.com/profile/Celebrare-Invitation-24611930
- https://www.wedmegood.com/vendors/delhi-ncr/wedding-cards/
- https://www.wedmegood.com/blog/5-e-vites-perfect-for-destination-weddings-to-set-the-vibe/
- https://www.weddingwire.in/wedding-invitations/celebrare-wedding-invitation--e469704
- https://m.indiamart.com/celebrare
- https://m.indiamart.com/impcat/wedding-invites.html
- https://www.weddingbazaar.com/wedding-invitation-cards/pune/nimantran-digital-invites
- https://www.weddingbazaar.com/wedding-invitation-cards/kolkata/shaadinvite
- https://superprofile.bio/vp/mypatrika-we-make-it
- https://superprofile.bio/vp/mypatrika-partner-pack (partner / reseller model example)
- https://peerlist.io/harsharma/project/invitima (website invitation)
- https://digitalvows.onrender.com/ (website invitation)
- https://pareshbafna.notion.site/Portfolio-Web-Invites-323fa71653ca80f0b409fc78c745f944 (web invites portfolio)
- https://lbb.in/delhi/websites-wedding-invitations-online
- https://agpstudio.blogspot.com/2025/12/agp-studio-e-invite-charges-overview.html (e-invite price list)
- https://magical-star.pages.dev/blog/video-invitation-vs-static-e-invite-india
- https://premium-wedding-invites.pages.dev/blog/top-10-wedding-invitation-trends-2026
- https://www.craftyartapp.com/plans
- https://www.craftyartapp.com/templates/p/T2cMYWzB-buy-digital-marathi-wedding-invitations-at-law-prices

Global references:
- https://www.paperlesspost.com/cards/category/indian
- https://www.greenvelope.com/designs/invitations/wedding/lovephool
- https://www.canva.com/en_in/pricing/
- https://www.zazzle.com/indian_wedding_invitations-256140283071551808

Takeaway (founder's research): interactive website-style invites in India are sold mostly by small studios at roughly
₹300–400+ per simple card and much more for custom websites; DiloWish undercuts with 3-card packs.
