# Shaadi Express — QA report (17 Dec 2026)

## Completed
- Shared `components/invite/book/`: `useBook` (buttons, dots, swipe, arrow keys), `useMusic`, `RsvpForm` (honest
  status, stamp only after a real save), `BookNav`, `BookFooter`, `savePicture`. The passport now uses them; its look and
  tests are unchanged.
- Shaadi Express (`wedding-express`, all communities, palettes "Peacock teal & marigold" and "Maroon & gold"):
  departure-board cover, punch-and-depart opening (instant with reduced motion / Skip), ticket with PNR and PNG
  download/share, station per function with Hindi names for known words only, route with jump-to-station, destination
  with directions, families, RSVP "Confirm your berth" with CNF stamp.
- Editor hides "Opening animation" for both book designs (`BOOK_COVERS`).
- Migration `0014_shaadi_express.sql` (one template row) — **not applied live**.

## Not implemented / limits
- The board flip is a CSS letter flip, not a mechanical split-flap.
- No railway name, logo or colours; the ticket says "A wedding ticket, not a railway ticket."
- Hindi station names only for known words (Haldi, Mehendi, Sangeet, Wedding, Reception, Nikah, …); other names show in English.

## Bugs found and fixed while building
- Board letters broke words across lines ("JUNCTIO / N") → each word is now a no-wrap group.
- Station pages had empty space → added "Next stop" and a train running on a track.

## Tests run
- `tsc` OK. `tests/express.spec.ts` + passport + invitations + studio + audit-mobile: 123 passed, 7 skipped.
- `test:contrast` 16/16. `test:db`: 160 / 52 / 38 / 15 passed, 0 failed.
- Full suite: 647 passed, 7 skipped, 0 failed (654 tests, phone + desktop).
