# The Wedding Passport: plan (written before any code)

> **Built 17 Dec 2026** after the founder's "हाँ, शुरू करो". Differences from this plan:
> - No new `layout` field on templates: the renderer checks `cover === "passport"` (smaller change).
> - `BoardingPass` and the stamps live inside `PassportRenderer.tsx` (one file, not three).
> - The editor hides "Opening animation" for this design (the passport has its own opening). That is the only Builder change.
> - `deviceKey()` moved from the renderer to `lib/invite/publish.ts` so both renderers share it.
> - The "Open your passport" button sits under the cover, not on it: the cover floats, so the button stays still and easy to tap.

This is the plan for the founder's brief "THE WEDDING PASSPORT EXPERIENCE" (17 Dec 2026). The work starts only after the
founder says "yes". It was checked against `main` at 001a0fa3.

## 1. The big decision: a new DILO design, not a new website

DILO's Invitation Studio already does most of what the brief asks, so the Passport becomes **one new wedding design**
inside the Studio. It gets its own renderer, its own pages and its own animations.

What the Studio already has:
- A private editor for each customer (`components/invite/Builder.tsx`), behind login on the live site.
- **A permanent link.** The slug is made once and never changes. "Update" publishes a new version to the **same URL**
  (`lib/invite/publish.ts`, `lib/invite/cloud.ts`, migrations 0007/0008).
- RSVP: name, number of guests, yes / maybe / no, which functions, a message. It has guest passes and DB limits
  (`invitation_rsvps`).
- Functions (Haldi, Mehendi…) that can be added, removed and reordered, each with a date, time, place, about and photo.
- Bride and groom photos (≤ 200 KB), parents, family lists, a message, a closing line and a sign-off.
- Music (licensed tracks), colour palettes, Hindi/English headings and the WhatsApp share.
- QR codes (`qrcode-generator` is already installed) and PNG download through canvas (the same pattern as
  `lib/thankCard.ts`).

This means there is **no new backend, no new login and no new dependency**. Customers' existing invitations are not
touched.

## 2. What the guest sees (8 screens)

| # | Screen | How |
|---|---|---|
| 1 | **Passport cover**: "THE WEDDING PASSPORT · REPUBLIC OF LOVE · TWO SOULS. ONE JOURNEY. · names · WEDDING EDITION" | New cover `passport`: burgundy leather texture (CSS), gold embossed text, a couple monogram emblem, slow float, a gold shine. Tap → the cover opens (3D page turn). |
| 2 | **Welcome, Dear Traveller!** | Travellers: Family & Friends · Destination: Forever Together · Journey Date · couple photo |
| 3 | **Identity page** | Bride photo left, groom photo right; names, parents/family, the personal message in handwriting style (Great Vibes), monogram, a machine-readable-style strip (decorative) |
| 4 | **Visa & stamp pages** | One page per function, built from the existing functions list (add/remove/reorder already work). Each has a title, date, time, venue, photo, about, and a unique round/rectangular stamp that "thumps" in when the page opens. |
| 5 | **Your destination awaits** | Venue, address, **"Get Directions"** (opens the map link the customer pasted, or a Google Maps search of the address: free, no API key) |
| 6 | **Two boarding passes** | THE BRIDE'S JOURNEY (LOVE-001) and THE GROOM'S JOURNEY (LOVE-002). Single Life → Forever Together, Seat SOULMATE, Gate CELEBRATION. Fictional airline "Forever Airways", decorative barcode, QR code of the invitation link, perforated edges, serial number, gold foil. Slide-in animation. **"Download tickets"** (PNG) and **"Share"** buttons. |
| 7 | **Final invitation** | "YOUR PRESENCE IS OUR GREATEST GIFT." + the families + an RSVP button |
| 8 | **RSVP** | The existing RSVP form with a passport-style "ENTRY APPROVED" stamp as the confirmation, shown **only after the save succeeds**. On failure it shows an honest error. |

- **Navigation:** swipe left/right on the phone, arrow buttons, and page dots.
- **Desktop:** an open-book spread (two pages side by side) with soft shadows.
- **Reduced motion:** no page turns, only fades.
- **Music toggle:** reuses the existing one.

## 3. Design

- **Colours:** this is a *design* palette, like the other templates' own palettes; DILO's app brand colours (T20) stay as
  they are.
  - Royal burgundy #5b1427
  - Midnight navy #0f1a3a
  - Champagne gold #d6b46a
  - Warm ivory #fbf6ec and cream #f3ead8
  - A second palette: navy cover with ivory pages.
  - All text is checked for AA contrast (`npm run test:contrast`).
- **Fonts (all already installed):** Cinzel (embossed titles), Cormorant Garamond (body), Great Vibes (handwritten
  message), Space Mono (ticket data).
- **Textures:** leather grain, guilloche security lines, paper and perforations are all CSS/SVG made in code. There are
  no heavy image files, so it stays fast on slow phones.

## 4. Honesty and safety rules

- Every ticket has a small line: **"An artistic wedding ticket, not a travel document."** There is no real booking,
  airline or flight number.
- **There is no national emblem and no real country's passport look** (that would be legally risky). The emblem is
  only the couple's monogram, with "Republic of Love".
- **Date of birth is not asked**, to protect privacy. It is not needed for an invitation.
- **No religious symbol is forced in.** The design works for every community.
- **The RSVP never shows a fake success.**

## 5. Files

**New:**
```
components/invite/passport/PassportRenderer.tsx   the 8 screens, page turns, swipe
components/invite/passport/BoardingPass.tsx       one ticket (also drawn to canvas for the PNG download)
components/invite/passport/Stamp.tsx              stamp shapes (SVG) for each function
components/invite/passport/passport.css           textures, animations, reduced motion
lib/invite/passport.ts                             ticket data, serial numbers, PNG drawing (pure functions)
supabase/migrations/0013_wedding_passport.sql      one row in invitation_templates ('wedding-passport')
tests/passport.spec.ts                             screens, swipe, stamps, tickets, download, RSVP
```

**Changed (small):**
| File | Change |
|---|---|
| `lib/invite/templates.ts` | New template `wedding-passport` (wedding, all communities) with a sample fictional couple and `layout: "passport"` |
| `lib/invite/types.ts` | `CoverId` + `"passport"` (one word) |
| `components/invite/InvitationRenderer.tsx` | If the template's layout is `passport` → show `PassportRenderer` (other designs unchanged) |
| `package.json` | Add 0013 to the `test:db` migration list |
| `tests/a11y.spec.ts`, `tests/audit-mobile.spec.ts` | Add the passport view |
| `DILO_status.md` | Status |

## 6. Database

- **Only one new row:** `('wedding-passport', 'The Wedding Passport', 'wedding')`. The data shape is unchanged.
- **The live migration runs only after the founder approves.** Until then the design works on the phone build and in
  tests. On the live site it can be previewed, but not saved.

## 7. Honest limitations

- **Lazy scope (founder asked for the smallest change):** no new editor fields. Boarding time = the invitation's main
  time. Hotel and helper contact are left out of v1; add them later only if customers ask.

- **SEO:** dilowish.com is a static site, so each invitation's link preview uses the same passport OG image, not the
  couple's names. Per-invitation previews need a server, which is not part of this work.
- **Auto-update:** after an edit, the customer taps **"Update"**, and then the same link shows the new content. A
  draft does not go live by itself. This is deliberate: the standing rule is "do not change a published invitation
  without approval".
- **Real page-curl physics** (like a paper simulation) is too heavy for slow phones, so a 3D CSS page turn is used.
- **Selling:** DILO is free for everyone (T22) and there is no payment code (T7), so "commercially ready" means the
  design quality, not checkout.

## 8. Testing (before the PR)

- **Playwright on the phone and desktop:**
  - The cover opens.
  - Every page is reachable by swipe, arrows and dots.
  - A stamp page appears for each function (5 sample functions, and after add/remove).
  - The tickets show the names and date.
  - The download gives a PNG.
  - The QR contains the invitation link.
  - The RSVP succeeds and the stamp shows; with a failing save there is an error and no stamp.
  - Reduced motion works.
  - Widths 360/375/390/412 have no horizontal overflow.
  - No placeholder text in a published invitation.
  - No console errors.
- **Live build with faked Supabase:** the same link shows the new content after "Update", and a non-owner cannot edit.
- **Other checks:** `npm run test:db` (both orders), `npm run test:contrast`, axe a11y, `tsc`, the full suite, and
  `npm run preview:update`.
- **Audit report:** `docs/qa/WEDDING_PASSPORT_QA.md` lists what passed, what failed and what remains.

## 9. Order of work (one PR)

1. The renderer with the sample couple on the phone build (screens 1–8).
2. Tickets: PNG download, QR and Share.
3. The template registry entry (the editor is unchanged: every field already exists).
4. The migration file (not applied live), then tests, the QA report and the preview build.
5. PR → the founder checks on the phone → merge → the founder approves the live migration separately.
