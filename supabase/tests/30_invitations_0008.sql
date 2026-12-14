-- Invitations part 2 (0008): unpublish, delete, Guest Pass. Runs after 20_invitations.sql (uses tests.ok / tests.throws).
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
\set admin '''00000000-0000-0000-0000-000000000005'''
truncate tests.results;

select tests.ok((select passes from public.invitation_packages where id = 'basic') = false
  and (select bool_and(passes) from public.invitation_packages where id in ('premium', 'luxury')), 'passes: Guest Pass is in Premium and Luxury only');

-- ── Priya makes a Basic invitation with 3 functions and publishes it ──
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select id as inv, slug from public.create_invitation('royal-heritage', 'Tara & Dev') \gset
select set_config('request.jwt.claim.sub', :admin, false);
select public.admin_set_invitation_package(:'inv', 'basic'); -- new ones start on Luxury (0012); these tests need Basic
select set_config('request.jwt.claim.sub', :priya, false);
select draft_updated_at as seen from public.invitations where id = :'inv' \gset
select public.save_invitation_draft(:'inv', '{"template":"royal-heritage","nameA":"Tara","events":[{"id":"e1","name":"Haldi"},{"id":"e2","name":"Sangeet"},{"id":"e3","name":"Wedding"}]}', :'seen');
select public.publish_invitation(:'inv');
select tests.throws(format($$select public.add_guest_passes(%L, '{Sharma family}', 2, '{}')$$, :'inv'), 'passes: Basic cannot make Guest Passes');

select set_config('request.jwt.claim.sub', :admin, false);
select public.admin_set_invitation_package(:'inv', 'premium');
select set_config('request.jwt.claim.sub', :priya, false);
select public.publish_invitation(:'inv');

-- ── Guest Pass ──
select code as sharma from public.add_guest_passes(:'inv', '{Sharma family}', 3, '{e2,e3}') \gset
select tests.ok(:'sharma' ~ '^sharmafamily-[a-hjkmnp-z2-9]{8}$', 'passes: the code is made on the server (name + 8 random letters)');
select tests.ok((select count(*) from public.add_guest_passes(:'inv', array['Verma ji', 'गुप्ता परिवार'], 2, '{}')) = 2, 'passes: many families can be added at once');
select tests.ok((select code from public.invitation_guest_passes where name = 'गुप्ता परिवार') ~ '^guest-', 'passes: a Hindi name still gets a working code');
select tests.throws(format($$select public.add_guest_passes(%L, '{X}', 25, '{}')$$, :'inv'), 'passes: more than 20 seats is refused');
select tests.throws(format($$select public.add_guest_passes(%L, '{"  "}', 2, '{}')$$, :'inv'), 'passes: an empty name is refused');
select tests.throws(format($$select public.add_guest_passes(%L, array_fill('X'::text, array[300]), 2, '{}')$$, :'inv'), 'passes: no more than 300 families');
select tests.throws(format($$insert into public.invitation_guest_passes (invitation_id, code, name, seats) values (%L, 'mine-abcdefgh', 'Me', 2)$$, :'inv'), 'passes: no direct inserts (codes come only from the server)');
select tests.ok((select count(*) from public.invitation_guest_passes) = 3, 'passes: the owner sees their list');

-- Amit sees and changes nothing.
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.invitation_guest_passes) = 0, 'passes: another customer cannot see the list');
select tests.throws(format($$select public.add_guest_passes(%L, '{Hacker}', 2, '{}')$$, :'inv'), 'passes: another customer cannot add a family');
select tests.throws(format($$select public.set_guest_pass_off(%L, %L, true)$$, :'inv', :'sharma'), 'passes: another customer cannot switch a link off');
select tests.throws(format($$select public.remove_guest_pass(%L, %L)$$, :'inv', :'sharma'), 'passes: another customer cannot remove a family');
select tests.throws(format($$select public.unpublish_invitation(%L)$$, :'inv'), 'invites: another customer cannot unpublish it');
select tests.throws(format($$select public.delete_invitation(%L)$$, :'inv'), 'invites: another customer cannot delete it');
reset role;

-- A family opens their link (no account).
select set_config('request.jwt.claim.sub', '', false); set role anon;
select tests.throws('select * from public.invitation_guest_passes', 'passes: visitors cannot list the families');
select public.open_guest_pass(:'slug', :'sharma') as gp \gset
select tests.ok((:'gp'::jsonb#>>'{pass,name}') = 'Sharma family' and (:'gp'::jsonb#>>'{pass,seats}')::int = 3, 'passes: the family sees their name and seats');
select tests.ok(jsonb_array_length(:'gp'::jsonb->'events') = 2 and (:'gp'::jsonb#>>'{events,0,name}') = 'Sangeet', 'passes: the family sees only their functions (removed on the server)');
select tests.ok(public.open_guest_pass(:'slug', 'sharmafamily-aaaaaaaa') is null, 'passes: a guessed code opens nothing');
select tests.ok(public.open_guest_pass(:'slug', 'bad code') is null, 'passes: a malformed code opens nothing');
select public.submit_guest_pass_rsvp(:'slug', :'sharma', 'Sharma family', 'yes', 3, '{Wedding}', 'Aa rahe hain!');
select public.submit_guest_pass_rsvp(:'slug', :'sharma', 'Sharma family', 'yes', 2, '{Wedding}', '');
select tests.throws(format($$select public.submit_guest_pass_rsvp(%L, %L, 'Sharma', 'yes', 4, '{}', '')$$, :'slug', :'sharma'), 'passes: more guests than the seats is refused');
select tests.throws(format($$select public.submit_guest_pass_rsvp(%L, 'sharmafamily-aaaaaaaa', 'X', 'yes', 1, '{}', '')$$, :'slug'), 'passes: a reply through a guessed code is refused');
select tests.throws(format($$select public.submit_guest_pass_rsvp(%L, %L, 'X', 'yes', 1, '{}', 'send to name@okaxis')$$, :'slug', :'sharma'), 'passes: payment details in a reply are refused');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select opened_at is not null from public.invitation_guest_passes where code = :'sharma'), 'passes: the owner sees the link was opened');
select tests.ok((select count(*) from public.invitation_rsvps where pass_code = :'sharma') = 1
  and (select guests from public.invitation_rsvps where pass_code = :'sharma') = 2, 'passes: one reply per family, the latest wins, linked to the pass');
select public.set_guest_pass_off(:'inv', :'sharma', true);
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select tests.ok(public.open_guest_pass(:'slug', :'sharma') is null, 'passes: a switched-off link opens nothing');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select public.set_guest_pass_off(:'inv', :'sharma', false);
select set_config('request.jwt.claim.sub', :admin, false);
select public.admin_set_invitation_package(:'inv', 'basic');
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select tests.ok(public.open_guest_pass(:'slug', :'sharma') is null, 'passes: after a downgrade to Basic the links stop working');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :admin, false);
select public.admin_set_invitation_package(:'inv', 'premium');
select set_config('request.jwt.claim.sub', :priya, false);
select public.remove_guest_pass(:'inv', (select code from public.invitation_guest_passes where name = 'Verma ji'));
select tests.ok((select count(*) from public.invitation_guest_passes) = 2, 'passes: the owner can remove a family');

-- ── Unpublish: link down, versions kept, can publish again ──
select public.unpublish_invitation(:'inv');
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select tests.ok(public.get_published_invitation(:'slug') is null, 'invites: after unpublishing the link shows nothing');
select tests.ok(public.open_guest_pass(:'slug', :'sharma') is null, 'invites: after unpublishing family links show nothing');
select tests.throws(format($$select public.submit_invitation_rsvp(%L, 'guest-key-0000000009', 'X', 'yes', 1, '{}', '')$$, :'slug'), 'invites: no replies to an unpublished invitation');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select count(*) from public.invitation_versions where invitation_id = :'inv') > 0, 'invites: unpublishing keeps the versions');
select public.publish_invitation(:'inv');
select tests.ok((select slug from public.invitations where id = :'inv') = :'slug', 'invites: publishing again uses the same link');

-- ── Delete: everything goes ──
select public.delete_invitation(:'inv');
reset role;
select tests.ok(not exists (select 1 from public.invitations where id = :'inv')
  and not exists (select 1 from public.invitation_versions where invitation_id = :'inv')
  and not exists (select 1 from public.invitation_rsvps where invitation_id = :'inv')
  and not exists (select 1 from public.invitation_guest_passes where invitation_id = :'inv'), 'invites: deleting removes versions, replies and guest passes');
set role anon;
select tests.ok(public.get_published_invitation(:'slug') is null, 'invites: a deleted invitation''s link shows nothing');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.throws(format($$select public.delete_invitation(%L)$$, :'inv'), 'invites: deleting twice says not found');
reset role;

select tests.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'invitation%' and not c.relrowsecurity), 'invites: Row Level Security is on for every invitation table');

\echo
select format('%s passed, %s failed (invitations 0008)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
