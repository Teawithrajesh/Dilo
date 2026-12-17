# Love Story Chat — QA report (17 Dec 2026)

## Completed
- `wedding-chat` (wedding) and `engagement-chat` (engagement), all communities, palettes "DILO navy & ivory" and "Plum & blush".
- Lock-screen cover (clock = invitation time, DILO Wish notification, family name on a Guest Pass link), Open chat / Skip.
- Self-playing chat with typing dots and "typing… / online" status; tap to advance; Show all; Replay.
- Date, function and venue cards (directions); "You were added to …"; reply card using the shared `RsvpForm`;
  thank-you line only after a real save.
- Reduced motion / Skip show the whole chat at once.
- Editor hides "Opening animation" (`BOOK_COVERS` now includes `chat`).
- Migration `0015_love_story_chat.sql` (two template rows) — **not applied live**.

## Not implemented / limits
- No real chat-app name, logo or colours. Messages are written by DILO from the family's data; the family can't edit each line.
- Story captions come from the family's "Our Story" (sample drafts fill default captions).
- Photos in the story show as photo bubbles; up to 6 story items.

## Bugs found and fixed while building
- Chat column was 100dvh under a 2rem sticky banner, so the footer went off-screen and the Studio button covered "Music on"
  → height is now `calc(100dvh - 2rem)`.
- "Show all" sat in the footer under the Studio button → moved to the chat header.

## Tests run
- `tsc` OK. `tests/chat.spec.ts` + invitations + studio + audit-mobile: 107 passed, 7 skipped.
- `test:contrast` 16/16. `test:db`: all passed, 0 failed.
- Full suite: 665 passed, 7 skipped, 2 failed (occasions count expected 2 engagement designs, now 3) → test updated; occasions.spec 18/18 passed.
