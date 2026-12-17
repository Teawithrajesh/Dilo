# Special Delivery — QA report (17 Dec 2026)

## Completed
- `baby-delivery` (baby shower, all communities), palettes "Kraft & sage" and "Lavender & lemon".
- Parcel cover (tape, To/From label, sticker, family name on a Guest Pass link), opening: tape peels, lid lifts,
  balloons rise (instant with reduced motion / Skip).
- Tracking page: stable Order ID, 5-step timeline with the celebration highlighted, optional "Expected {due month}".
- Checkpoint page per function (only when 2+ functions), address with directions, note + family, RSVP with DELIVERED stamp
  only after a real save.
- New optional field `dueMonth` (max 20 chars); the editor shows it only for this design.
- Editor hides "Opening animation" (`BOOK_COVERS` includes `parcel`).
- Migration `0016_special_delivery.sql` (one template row) — **not applied live**.

## Not implemented / limits
- No download picture for this design (not in the plan).
- No gender reveal or guess anywhere (PCPNDT); neutral colours. The Due month field is free text; the hint says month only.
- No shop or courier name, logo or colours; the tracking page says it is a celebration parcel, not a real order.

## Tests run
- `tsc` OK. `tests/delivery.spec.ts` + occasions + audit-mobile: 45 passed, 7 skipped.
- `test:contrast` 16/16. `test:db`: all passed, 0 failed.
- Full suite: 686 passed, 7 skipped, 1 failed — `invitations.spec.ts:89` (Royal Heritage RSVP, phone: "clicking the
  checkbox did not change its state"). Not touched by this PR; rerun 3× on phone + desktop: 6/6 passed (flaky).
