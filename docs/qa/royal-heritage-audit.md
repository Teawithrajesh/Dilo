# QA and security audit: Royal Heritage + customer dashboard (9 Dec 2026)

Branch `royal-heritage-studio`. This file reports only what actually ran.

## What was built
| Area | State |
|---|---|
| Royal Heritage design | **Done.** The opening:<br>• palace gate with jaali, gold monogram drawn on screen, gold dust<br>• marble doors open, then light, then a zoom into the invitation<br>• Skip button<br>• reduced-motion support<br>• music only after a tap<br><br>The palette uses the brief's colours. There are 3 approved palettes. |
| Sections | **Done:**<br>• welcome<br>• announcement<br>• bride and groom (portraits and parents)<br>• Our Story<br>• date reveal<br>• countdown<br>• family<br>• every function with its own page: Haldi / Mehndi / Sangeet / Wedding / Reception, with end time, description, photo, directions, calendar and per-function RSVP<br>• venue and map<br>• gallery<br>• wish box<br>• RSVP<br>• thank you |
| Dashboard (demo, on this phone) | **Done:**<br>• packages Basic / Premium / Luxury with locks<br>• autosave (0.8 s debounce), manual Save, save on leaving the page<br>• language Hindi / English / both<br>• palettes; opening choice (Luxury)<br>• events: add, edit, delete, reorder<br>• photos ≤ 200 KB<br>• live preview at Phone / Tablet / Desktop size<br>• draft preview badge<br>• Publish to a permanent link; "changes not published" state<br>• versions with Restore<br>• Share: WhatsApp, copy, native share, QR code with download<br>• RSVP replies list for the owner |
| Public link `/i/?s=…` | **Done (demo).** Shows only the published version, never the draft. |
| Database `0007_invitations.sql` | **Tested locally (52 tests), then applied to the live project on 9 Dec 2026** after the founder's approval. Live checks: RLS on for all 6 tables; no write grants; visitors blocked; private 200 KB bucket; existing data untouched. |
| Real accounts wired to the dashboard | **Not yet (Phase C).** The demo keeps invitations on the phone that made them. |

## Tests that ran (all on this branch)
- `tsc --noEmit`: clean.
- **Playwright, phone (Pixel 7) and desktop Chrome: 504 passed, 0 failed.** New in `tests/royal-heritage.spec.ts`:
  - palace opening and every section;
  - skip, and reduced motion;
  - autosave survives a reload;
  - package locks;
  - publish → permanent link → draft stays private → publish again (same link) → restore version 1;
  - Basic publish warning, and no RSVP or family on the public page;
  - RSVP from the public link reaches the owner's list; a second send updates the reply instead of duplicating it;
  - an unknown link shows nothing;
  - language, palette and device preview;
  - no sideways scrolling at 360, 375, 390 and 412 px, on both the invitation and the dashboard.
- a11y (axe) on the studio and invitation pages: included in the 504.
- `npm run test:db` (throwaway local Postgres, both migration orders): **160 + 52 passed, 0 failed.** The 52 invitation tests prove:
  - visitors can't read invitations, versions, photos or replies;
  - customer A can't see, edit, publish, restore or add photos to customer B's invitation;
  - a customer can't upgrade their own package; only a DILO admin can;
  - a stale copy from another device can't overwrite a newer save;
  - pasted (data:) photos and oversized drafts are refused;
  - an unpublished invitation is not public;
  - Basic is enforced on the server (1 function, no photos, RSVP, music, family or wish box);
  - draft changes are not public until published, and the link never changes;
  - a cash wish is removed on the server;
  - visitors see only photos used by the live version;
  - RSVP: one reply per guest (updated, not duplicated); guest key only stored as a hash; payment details refused; owner-only reading;
  - restore makes an old version live again;
  - RLS is on for every invitation table.
- Contrast check: 16/16 pass. Secret scan: no secrets in 760 files.

## Bugs found and fixed during the work
1. On the palace cover, names and button sat on top of the ivory doors and were hard to read. Moved the names into the maroon sky, put the monogram on the arch's keystone, and put the button on a shadowed plaque.
2. The hint pill overlapped the "← Studio" button on the full page. Removed it for this design (the button already says "Open Invitation").
3. A shared CSS animation reset the hint's centring transform. Fixed with an opacity-only animation.
4. Autosave skipped the first real change after loading. Fixed with a "first value after loading" flag.
5. The desktop preview was too small to judge. The frame now keeps its height and scales the page; the layout widens for tablet and desktop.
6. Some new controls were under 44 px (device tabs, gallery ✕), and the phone preview was scaled below 1. Fixed to 44 px, and the phone preview is now 375 px.
7. DB test: the "visitor" still carried a signed-in user's id from an earlier step, so a hidden photo looked visible. The test now clears it, as a real visitor has no id. The policy itself was right.
8. Old tests expected exact texts that changed ("Saved on this phone" now has a second line for publish state; the RSVP preview note). Updated, with the honest preview note kept.

## What is NOT done or NOT tested (honest list)
- **Sign-in:** the brief asks for registration, password and password reset. Founder decision 10 (5 Dec 2026) is **email-code sign-in, no passwords**. That already exists (`/login/`), so there is no password to reset. Kept the founder's decision.
- **Phase C, not built yet:** the dashboard saving and publishing to Supabase, photo uploads to the `invite-media` bucket, the public page reading from Supabase, and RSVP sent to the database.
  - Until then, links and replies work **only on the phone that published them**.
  - "Login from another device" and "same URL on every phone" can't be tested yet.
- **Per-invitation link preview picture (WhatsApp):**
  - The site is static, so every link shows the same DILO preview.
  - A per-invitation picture needs a small server step (for example a Cloudflare Worker).
  - WhatsApp also caches previews, so a changed picture can take time to appear.
- **Music:** only the 2 licensed tracks we have (wedding and birthday). More need licences (T14).
- **Payment:** not built (T7 pending). In the demo the organiser switches packages freely. In the database only an admin can.
- **Not run:** a real iPhone or Safari (only Chromium phone emulation); a real WhatsApp send; backups/restore of the live database; live Supabase (nothing was written to it).

## Config / approvals still needed
1. ~~Apply `0007_invitations.sql`~~ Done 9 Dec 2026.
2. Phase C (wiring). No new paid service is needed: Supabase Free; the private bucket is ≤ 200 KB per photo.
3. Founder decisions: price (T15), payment method (T7), affiliate commission (T8).
