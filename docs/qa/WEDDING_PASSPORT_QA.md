# Wedding Passport — QA report (17 Dec 2026)

## Completed
- New design `wedding-passport` in Studio (wedding, all communities, palettes burgundy / midnight).
- Leather cover → opens into pages: welcome, identity, one visa stamp per event, destination (directions link), boarding-pass tickets, final page, RSVP.
- Swipe, arrow keys, prev/next buttons, page dots; two-page spread on desktop.
- Tickets download as PNG (canvas) and share via Web Share (falls back to download).
- QR of the invitation link on the published page.
- RSVP uses the existing save path; "APPROVED" stamp shows only after a real save.
- Reduced motion: page turn becomes a fade, other animations off.

## Partial / not implemented (by choice, lazy scope)
- No new editor fields (hotel / helper contact left out).
- CSS page turn, not a physics page-curl. No Framer Motion.
- Per-invitation link preview (OG image) is not possible on the static site.
- Migration `0013_wedding_passport.sql` is **not applied live** — needs the owner's approval.

## Bugs found and fixed
- Open button inside the floating cover → "element not stable"; moved under the cover.
- Emblem initials overlapped petal shapes → replaced with small diamonds.
- "CELEBRATION" wrapped on the ticket stub → stub column widened, smaller font.
- Identity photos too large on desktop → max width 9rem.
- Community filter test expected 3 shared designs; passport is the 4th → test updated.

## Tests run (actually executed)
- `tsc`: OK. `npm run test:contrast`: 16/16. `npm run test:db`: 0 failed (both orders).
- `tests/passport.spec.ts`: 18/18 (phone + desktop).
- Full Playwright suite: 627 passed, 7 skipped, 2 failed — both were the community-count test; after the fix `tests/invitations.spec.ts` 54/54 passed.

## Review round 2 (17 Dec 2026, owner's reference photos)
- Cover redone like a real passport invite: gold-foil "PASSPORT", compass with hearts, gold thread with a plane, shiny chip with a glint, RSVP boarding pass peeking out. Opening: plane flies off, thread drops, ticket slides out, cover swings open (instant with reduced motion / Skip).
- Concepts picked from the references: passport **data page** ("Passport to Wedding": type, code, passport no., date, time, location, stamp, two MRZ lines); **heart-loop flight path** (welcome, destination, desktop left page); **RSVP as a boarding-pass card** (gold band).
- Bug found in review and fixed: the cover chip used class `pp-chip`, the same as the RSVP answer buttons → renamed `pp-passchip`.
- Pages get bottom room so the Studio back button doesn't cover the ticket buttons.
- Tests: passport + invitations + audit-mobile + studio 105 passed / 7 skipped; contrast 16/16. Full suite not re-run this round.

## Risks
- Live site will show the design only after migration 0013 is applied (template row).
- Safety: no national emblem, no date of birth, tickets say "not a travel document".
