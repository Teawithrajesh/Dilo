# DILO Phase 2 — database design (step 2)

Status: **written and tested locally; NOT applied to the live Supabase project.** Applying `supabase/migrations/0002_core_schema.sql` needs the founder's approval.

## Rule: deny by default
- Row Level Security is on for **every** table (a test checks this).
- Visitors who are not signed in (`anon`) get **nothing** from these tables and can call **no** actions.
- Tables are read-only or own-row-only for signed-in people. Everything with rules goes through a database function that checks the caller.
- The secret/service key is never used by the app.

## Tables (15)
| Table | Who can read | Who can change |
|---|---|---|
| profiles | me + people in my communities | me (name, intro, photo) |
| profile_private (birthday, settings) | only me | only me |
| platform_admins | nobody via the app | nobody via the app |
| communities | members (hidden while paused) | admins+ (name, type, description, photos) |
| memberships | members | only via functions (join, set_role, remove_member, leave) |
| invite_links (token stored as SHA-256 hash) | moderators+ | via create_invite |
| join_requests | the requester; moderators+ | via request_to_join, decide_request |
| events | members | organiser (creator or admin+); create via create_event |
| wishes | members | organiser |
| contributions | only my own raw rows; everyone via `contributions_for()` (anonymous names hidden, blocked people's messages hidden) | via record_contribution / confirm_contribution; I can delete my own unconfirmed record |
| notifications | only me | only me (mark read) |
| activity | members | functions only |
| blocks | only the blocker | the blocker |
| reports | the reporter; moderators+ of that community | via report_content |
| moderation_actions | moderators+ | functions only |

Plus `feedback` and `early_access` from migration 0001 (insert-only).

## Functions (each checks the caller)
`create_community`, `create_invite` (returns the token once), `request_to_join`, `decide_request`, `set_role` (admin+, only below your own rank), `remove_member` (moderator+, only people below you), `leave_community` (last owner can't leave), `create_event` (tells every member), `record_contribution` (tells every member once when the goal is reached), `confirm_contribution` (organiser), `contributions_for`, `todays_birthdays` (only shared birthdays of people in my communities; India time; 29 Feb → 28 Feb), `report_content`, `admin_stats` (totals only), `set_suspended` (platform admin).

## Tests
`npm run test:db` starts a throwaway local Postgres, adds a tiny stand-in for Supabase (`supabase/tests/00_stub_supabase.sql`), applies all migrations and runs `supabase/tests/10_security.sql`: **68 checks** — anon gets nothing, outsiders see 0 rows, members can't raise their own role, the last owner can't leave, anonymous names stay hidden, birthdays stay private unless shared, the admin sees totals but no private content, RLS on for every table.

## Next (step 3+)
Real sign-in (email code), then switch the app screens from the demo store to these tables and functions, one area at a time.
