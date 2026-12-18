# DreamLive step 1 — QA report (18 Dec 2026)

## Completed
- `/dreamlive/` dashboard and `/dreamlive/edit/` editor; works without signing in (T23), saved only on this phone
  (text in localStorage, photos in IndexedDB). DEMO DATA / EARLY VERSION banner kept.
- 16 categories + own category, name (required), date, time, time zone, affirmation (+ one-tap suggestion),
  dream photo + own photo (≤ 400 KB, ≤ 2160 px, re-encoded so EXIF is dropped), why, private amount, progress,
  milestones, action steps, "use for wallpapers" flag.
- Countdown in the dream's time zone; passed dates offer a new date (no blame words).
- Reorder, pause/resume, achieved (date recorded), archive/restore, delete with confirm (photos deleted too).
- Max 50 dreams; "out of space" message if the phone's storage is full.
- Daily tile "DreamLive".

## Not implemented yet (next steps, as planned)
- Wallpaper designs, auto layout, PNG export (step 2); canvas editor (step 3); achievement gallery (step 4).
- Account backup/sync and migration 0017 (later step). No AI, no web image search (T23: later).
- Leaving the editor by the back link (instead of Cancel) keeps a just-picked photo in IndexedDB (small known leak).

## Tests run
- `tsc` OK. `tests/dreamlive.spec.ts` (new, 9 tests × phone + desktop) + `daily.spec.ts`: 28 passed.
- Full suite: 704 passed, 7 skipped, 1 failed — my own reorder test read the list before it re-rendered after a
  reload (test race, not an app bug). Fixed with an auto-waiting check; `dreamlive.spec.ts` then ran 3× with 4
  workers: 54/54 passed.
- `test:contrast` 16/16. `test:db` not needed (no migration in this step).
