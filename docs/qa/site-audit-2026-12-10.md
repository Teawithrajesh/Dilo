# DILO Wish: site audit, fixes and production readiness (10 Dec 2026)

Scope: the code in this repo (`site/` is exactly what dilowish.com serves; `preview/` is the same app without Supabase).
**Limitation:** this cloud session's network blocks `www.dilowish.com`, so the live URL itself was not opened. The
audit used the committed `site/` and `preview/` builds, the live Supabase project (read-only checks) and the tests.

## A. What exists and works

| Area | State |
|---|---|
| **Stack** | Next.js 16 static export, React 19, Tailwind 4, Cloudflare Workers (static assets), Supabase (Postgres + Auth + Storage). Playwright tests on phone and desktop. |
| **Community app** (wishes, events, "I gave · मैंने दिया" records, thank-you cards, memory wall, communities, invites, moderation, survey, early access, feedback) | Works on demo data. The live site has real email-code sign-in and Supabase tables with RLS. |
| **Invitation Studio** (`/invitations/` = `/studio/`) | Occasion choice (Wedding and Birthday ready, 4 "coming soon"), community filter (All · Hindu · Muslim · Sikh · Christian; universal designs always stay), 11 designs, Preview, Use this design. |
| **Builder** (`/studio/edit/`) | Names, parents, date and time, venue, address and map link, up to 12 functions, family, photos (≤ 200 KB), gallery, music on/off and track, colours, language, opening choice (Luxury), undo, autosave every 0.8 s, phone/tablet/desktop preview, packages (Basic/Premium/Luxury). |
| **My invitations** | Edit, Preview, Duplicate, Delete (with confirmation). |
| **Publish** | One permanent link per invitation (`/i/?s=<slug>`). Republishing keeps the same link and shows the new version. 3 versions kept with Restore. QR code, WhatsApp, Copy. |
| **RSVP** | Attending / Maybe / Can't come, number of guests, which functions, message. One reply per guest (sending again updates). Bot trap. The host sees replies. |
| **Guest Pass** | A personal link per family: their name, only their functions, seats cap the RSVP; opened / replied status; switch off. |
| **Database for invitations** | Migration 0007 is live: 6 tables, RLS on, no direct client writes, owner checks in every function, private 200 KB photo bucket. **The website does not use it yet** (Phase C). |

## B. Bugs found (and fixed in this PR)

| # | Severity | Bug | Fix |
|---|---|---|---|
| 1 | **High (privacy)** | "I gave": a giver who unticked "show my photo" before their photo finished processing got it ticked again automatically, so the photo would appear on the thank-you card without consent. (Found because a test failed 1 time in 525.) | `components/app/event/Contributions.tsx`: once the giver unticks, a photo that arrives later never re-ticks it; no auto-tick when anonymous. |
| 2 | **Medium** | Deleting a published invitation left its public link live, with no way for the owner to edit or take it down. The confirmation didn't say this. | `lib/invite/publish.ts` `unpublish()`; `app/studio/page.tsx`: the warning says the link will stop working; delete removes the link, replies and guest list. |
| 3 | **Medium** | Royal Heritage: long names (for example "Venkata Lakshmi Narasimha & Siddharthbhai Chandrashekhar") ran into the palace monogram on the cover. | `InvitationRenderer.tsx` marks long names; `invite.css` gives them a smaller cover font on every design. |
| 4 | **Low** | Studio forgot the chosen occasion and community after Preview → Back or a reload (always back to Wedding · All). | `app/studio/page.tsx` remembers them for the visit (sessionStorage). |
| 5 | **Low** | My invitations said "Draft on this phone" even for published invitations; there was no quick way to open the live link. | Shows "Published · link is live" plus an **Open link** button. |
| 6 | **Low** | At 360 px the "DRAFT PREVIEW · not public" label wrapped to two lines and crowded the Skip button. | `app/studio/view/page.tsx`: a shorter one-line label at the top left. |
| 7 | Low (fixed 9 Dec, #66) | Preview opened at the end instead of the cover. | Already merged. |

## C. Missing features (not built yet)

1. **The website does not use the invitations database yet (Phase C).** Today drafts, published links, RSVPs and
   guest passes live in the browser's storage. On dilowish.com a shared link **opens only on the phone that published
   it**, so guests can't open it, and a new phone or cleared browser loses everything. The share panel says this
   honestly. **This is the main launch blocker.**
2. **Customer ownership with sign-in for invitations.** The database checks it (`owner = auth.uid()` in every
   function), but the studio doesn't ask the customer to sign in yet.
3. **Payment (T7 pending).** No payment and no fake "paid" state. Packages are freely switchable in the demo. The
   database lets only an admin set a package (`admin_set_invitation_package`).
4. **Pretty link** `dilowish.com/i/riya-kabir-wedding`. Today it is `/i/?s=riya-kabir-7k2f`. A static site can't make
   a page per slug, but the Cloudflare Worker can map `/i/<slug>` to it (small change, needs a deploy, so it needs
   approval).
5. **Per-invitation WhatsApp preview** (the couple's names and photo in the link card). Today the card is generic.
6. Anniversary, Engagement, Welcome Baby and Griha Pravesh designs ("coming soon").
7. A QR per Guest Pass family.

## D. Security

| Check | Result |
|---|---|
| Secrets in the code | ✅ None (786 tracked files scanned). Only the public publishable key and the Turnstile SITE key. |
| RLS | ✅ On for all 24 public tables (live check). |
| Direct writes from the browser | ✅ Only 4, each limited to the user's own rows: blocking someone, unblocking, removing one's own unconfirmed record, and an organiser removing a wish. All other writes go through checked functions. |
| Invitation ownership | ✅ The database refuses another person's invitation (52 database tests, including "a stranger can't edit/publish/read the draft"). ⚠️ In the demo nothing is checked on a server, which is why Phase C is needed before real customers. |
| Passwords | ✅ None stored. Sign-in is by email code (decision 10). The advisor's "leaked password protection" warning doesn't apply while there are no passwords. |
| Public functions (advisor warnings) | ℹ️ Expected and reviewed: `get_published_invitation` (published content only), `submit_invitation_rsvp` (validated, one reply per guest key), `invite_info`, `survey_gifts_left`, `invite_media_access` (published-only reads). |
| Uploads | ✅ The bucket is private, 200 KB maximum, images only, access only through the checked function. |
| Input | ✅ Length limits on every field; text that looks like code is shown as text; RSVP bot trap; money words are blocked where needed. |
| Payment | ✅ No payment collection anywhere, including the community wishes (decision 3). |

## E. Design and mobile

- **No sideways scroll** on 30 pages at 360, 375, 390, 412 and 430 px, and no script errors (new automatic test).
- **No broken internal links** (new automatic test).
- **All 11 designs** keep their text on screen with very long names, Hindi text and a 150-character address at 360 px.
  Swipe rows such as the functions and the story are meant to continue off screen.
- Touch targets are 44 px or more, and contrast passes WCAG AA (16 colour pairs).
- **Brand question for the founder:** the audit brief lists Dream Rose #E0457B, Infinity Violet #6C4CE0, Gold
  #F5B83D and Ink #1B1530. The current DILO brand in the code (`brand/tokens.json`, `app/globals.css`) is navy
  #0A1440, pink #FD216E, violet #3A1ECF, orange #FE8F02 and gold #FFB000. Only Mist #F7F5FB matches. The brand was
  **not** changed. Changing it is a founder decision.

## F. Files changed in this PR

- `components/app/event/Contributions.tsx`: photo consent fix (bug 1).
- `lib/invite/publish.ts`: `unpublish()` (bug 2).
- `app/studio/page.tsx`: delete warning, published state, Open link, remembers the choice (bugs 2, 4, 5).
- `components/invite/InvitationRenderer.tsx` and `app/studio/invite.css`: long names on the cover (bug 3).
- `app/studio/view/page.tsx`: draft label (bug 6).
- `tests/audit-mobile.spec.ts` (new): widths, page errors, every design with long text, internal links.
- `tests/audit-fixes.spec.ts` (new): one test per fix.

## G. Test results

| # | Area | Result | Evidence |
|---|---|---|---|
| 1 | Homepage loading | PASS | landing, home, a11y tests |
| 2 | Occasion selection | PASS | studio tests; occasion is remembered (audit-fixes) |
| 3 | Community filtering | PASS | "community filter: each community has its own design" |
| 4 | Template selection | PASS | "making one: pick the Sikh design…", 11 designs in the audit test |
| 5 | Invitation creation | PASS | studio and royal-heritage tests |
| 6 | Invitation editing | PASS | "wedding: edit names and five functions…", undo |
| 7 | Saving and refreshing | PASS | "autosave keeps changes after a reload" (on this phone only) |
| 8 | Stable invitation URL | PASS (demo) | "publish: one permanent link…". Across phones: **BLOCKED** until Phase C. |
| 9 | RSVP submission | PASS (demo) | the reply reaches the host list on the same phone. Real guests on other phones: **BLOCKED** until Phase C. |
| 10 | Duplication | PASS | "drafts: … duplicate and delete" |
| 11 | Deletion | PASS | confirmation, cancel keeps it, the link goes down (audit-fixes) |
| 12 | Customer ownership | PASS in the database (52 SQL tests); **NOT TESTED in the website** (not wired yet) |
| 13 | Mobile responsiveness | PASS | 5 widths × 30 pages, all 11 designs at 360 px |
| 14 | Invalid input | PASS | robustness tests (blocked/full storage, code-like text, double taps), RSVP without a name |
| 15 | Broken routes and links | PASS | 404 page test; internal-link test |
| — | Live dilowish.com in a browser | **BLOCKED** | this session's network doesn't allow the host |
| — | Real payment | **NOT TESTED** | no payment exists (T7) |

Totals for this PR's final run:
- TypeScript: clean.
- **Playwright on phone and desktop: 527 passed, 0 failed, 7 skipped.** The audit tests run only once, in the phone
  project, so their 7 desktop copies are skipped by design.
- Contrast: 16/16.
- Secrets: clean.
- Database tests: 160 + 52 passed.

## H. Production readiness (scores are judgements from the evidence above, out of 10)

| Area | Score | Why |
|---|---|---|
| UI/UX | 8 | Premium designs, AA contrast, 44 px targets, tested at 5 widths. Some text-heavy screens could be simpler. |
| Functionality (demo) | 8 | Every studio flow works and is tested, but only inside one browser. |
| Database | 7 | The schema, RLS and owner checks are live and tested; nothing in the studio uses them yet. |
| Security | 7 | No secrets and strong database rules. The demo has no server-side checks, so it is not for real customers. |
| Mobile responsiveness | 9 | Automatic checks on 5 widths and 11 designs. |
| Performance | 7 | Static site, photos ≤ 200 KB, music only after a tap. Not measured with Lighthouse on a low-end phone yet. |
| Customer dashboard | 4 | Complete UI with versions and a stable link, but no sign-in or cloud save. |
| Invitation sharing | 3 | The link, QR and WhatsApp buttons work, but **a shared link only opens on the publisher's phone**. |
| **Overall (for paying customers)** | **4** | Ready as a demo; **not ready to sell** until Phase C (and payment, T7). |

## Proposed plan: Phase C ("one invitation = one permanent link + an owner dashboard"). Needs the founder's approval.

1. **Sign-in in the studio:** the existing email-code login; the draft on the phone is moved to the account on first
   sign-in. No passwords.
2. **Cloud save:** the builder calls `create_invitation` and then `save_invitation_draft` (autosave, with a
   "changed on another phone" check). My invitations reads the owner's rows.
3. **Publish:** `publish_invitation` creates the slug once and never changes it. Restore uses
   `restore_invitation_version`.
4. **Public page `/i/?s=`:** reads `get_published_invitation`; RSVP goes through `submit_invitation_rsvp`. It works on
   every phone.
5. **Photos:** upload to the private `invite-media` bucket through `invite_media_access`.
6. **Guest Pass in the database:** a new `invitation_guests` table plus checks. **This is a new migration.**
7. **Pretty link `/i/<slug>`:** a Cloudflare Worker rewrite. **This needs a deploy.**
8. **Per-invitation link preview** for WhatsApp (later; needs server-side rendering on the Worker).
9. **Payment (T7)** only after the founder decides; the package is set only by the server.

Tests: Playwright with a faked Supabase (like `tests/live-site.spec.ts`) plus SQL tests for the new migration. Tests
never touch the real database.

**Progress (10 Dec):** steps 1–5 are built in PR `studio-cloud` (no new migration; uses 0007, which is live).
Tests: `tests/studio-cloud.spec.ts` (9 tests × phone + desktop, faked Supabase). Steps 6–9 are still open and each
needs the founder's approval (6 = a migration, 7 = a deploy, 9 = payment). Also open: delete / unpublish for account
invitations (needs a small migration, because 0007 has no delete function).
Step 6 + delete/unpublish: migration `0008_invitation_delete_passes.sql` and the website changes are in PR `invite-0008`
(38 new DB tests, 3 new Playwright tests). The migration is applied to the live project only after the founder approves.
