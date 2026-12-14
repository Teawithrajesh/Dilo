-- Invitations (0007) security and behaviour tests. Runs after 10_security.sql (uses its people and tests.ok / tests.throws).
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
\set admin '''00000000-0000-0000-0000-000000000005'''
truncate tests.results;

-- ── Visitors ──
set role anon;
select tests.throws('select * from public.' || t, 'invites: anon cannot read ' || t)
  from unnest(array['invitations', 'invitation_versions', 'invitation_media', 'invitation_rsvps']) t;
select tests.ok((select count(*) from public.invitation_templates) >= 11, 'invites: anyone can list the designs');
select tests.ok((select count(*) from public.invitation_packages) = 3, 'invites: anyone can see what packages include');
select tests.throws($$select public.create_invitation('royal-heritage')$$, 'invites: anon cannot create an invitation');
reset role;

-- ── Priya makes one ──
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select id as inv, slug from public.create_invitation('royal-heritage', 'Riya & Kabir') \gset
select tests.ok(:'slug' ~ '^riya-kabir-[0-9a-f]{6}$', 'invites: the permanent link name comes from the names');
select tests.throws($$select public.create_invitation('not-a-design')$$, 'invites: an unknown design is refused');
select tests.throws($$insert into public.invitations (owner_id, template_id, slug) values (auth.uid(), 'royal-heritage', 'my-own-slug')$$, 'invites: no direct inserts');
select tests.throws(format($$update public.invitations set package_id = 'luxury' where id = %L$$, :'inv'), 'invites: the owner cannot upgrade their own package');
select tests.throws(format($$select public.admin_set_invitation_package(%L, 'luxury')$$, :'inv'), 'invites: only an admin can change a package');
select tests.ok((select package_id from public.invitations where id = :'inv') = 'luxury', 'invites: a new invitation starts on Luxury (free for now, 0012)');
-- The tests below check the Basic limits, so an admin puts this one on Basic first.
select set_config('request.jwt.claim.sub', :admin, false);
select public.admin_set_invitation_package(:'inv', 'basic');
select set_config('request.jwt.claim.sub', :priya, false);

-- Drafts: saved privately, with a stale-copy check and no pasted photos.
select draft_updated_at as seen from public.invitations where id = :'inv' \gset
select public.save_invitation_draft(:'inv', format('{"template":"royal-heritage","nameA":"Riya","nameB":"Kabir","coverPhoto":"inv/%s/cover.jpg",
  "events":[{"id":"e1","name":"Haldi","photo":"inv/%s/haldi.jpg"},{"id":"e2","name":"Sangeet"},{"id":"e3","name":"Wedding"}],
  "wishes":[{"id":"w1","title":"Indoor plants","note":""},{"id":"w2","title":"Cash in an envelope","note":""}],
  "familyA":[{"id":"f1","name":"Mom & Dad","relation":"Parents"}]}', :'inv', :'inv')::jsonb, :'seen') as seen2 \gset
select tests.throws(format($$select public.save_invitation_draft(%L, '{"nameA":"Old phone"}', %L)$$, :'inv', :'seen'), 'invites: a save from an out-of-date copy is refused');
select tests.throws(format($$select public.save_invitation_draft(%L, '{"coverPhoto":"data:image/png;base64,AAAA"}', %L)$$, :'inv', :'seen2'), 'invites: photos pasted into the data are refused');
select tests.throws(format($$select public.save_invitation_draft(%L, jsonb_build_object('message', repeat('x', 70000)), %L)$$, :'inv', :'seen2'), 'invites: an oversized draft is refused');

-- ── Amit (another customer) can do nothing with it ──
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.invitations) = 0, 'invites: another customer sees none of Priya''s invitations');
select tests.throws(format($$select public.save_invitation_draft(%L, '{"nameA":"Hacked"}', now())$$, :'inv'), 'invites: another customer cannot edit it');
select tests.throws(format($$select public.publish_invitation(%L)$$, :'inv'), 'invites: another customer cannot publish it');
select tests.throws(format($$select public.restore_invitation_version(%L, 1)$$, :'inv'), 'invites: another customer cannot restore it');
select tests.throws(format($$select public.add_invitation_photo(%L, %L)$$, :'inv', 'inv/' || :'inv' || '/x.jpg'), 'invites: another customer cannot add photos');

-- ── Before publishing, the link shows nothing ──
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select tests.ok(public.get_published_invitation(:'slug') is null, 'invites: an unpublished invitation is not public');
reset role;

-- ── Publish on Basic: the server removes what Basic doesn't include ──
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok(public.publish_invitation(:'inv') = 1, 'invites: first publish is version 1');
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select public.get_published_invitation(:'slug') as pub \gset
select tests.ok(jsonb_array_length(:'pub'::jsonb->'events') = 1, 'invites: Basic publishes 1 function (server-side check)');
select tests.ok((:'pub'::jsonb->>'coverPhoto') = '' and (:'pub'::jsonb#>>'{events,0,photo}') = '', 'invites: Basic publishes no photos');
select tests.ok((:'pub'::jsonb->>'rsvpOff')::boolean and (:'pub'::jsonb->>'musicOff')::boolean, 'invites: Basic has no RSVP and no music');
select tests.ok(jsonb_array_length(:'pub'::jsonb->'familyA') = 0 and jsonb_array_length(:'pub'::jsonb->'wishes') = 0, 'invites: Basic has no family or wish box');
select tests.throws(format($$select public.submit_invitation_rsvp(%L, 'guest-key-0000000001', 'Asha', 'yes', 2, '{}', '')$$, :'slug'), 'invites: no RSVP on a Basic invitation');
reset role;

-- ── Admin upgrades to Premium (after a purchase); publish again ──
set role authenticated;
select set_config('request.jwt.claim.sub', :admin, false);
select public.admin_set_invitation_package(:'inv', 'premium');
select set_config('request.jwt.claim.sub', :priya, false);
insert into storage.objects (bucket_id, name) values ('invite-media', 'inv/' || :'inv' || '/cover.jpg'), ('invite-media', 'inv/' || :'inv' || '/draft-only.jpg');
select public.add_invitation_photo(:'inv', 'inv/' || :'inv' || '/cover.jpg');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('invite-media', %L)$$, 'inv/' || :'inv' || '/../x.jpg'), 'invites: no ".." tricks in photo paths');
select tests.ok(public.publish_invitation(:'inv') = 2, 'invites: second publish is version 2');
select tests.ok((select slug from public.invitations where id = :'inv') = :'slug', 'invites: the link stays the same after publishing again');
select draft_updated_at as seen3 from public.invitations where id = :'inv' \gset
select public.save_invitation_draft(:'inv', '{"template":"royal-heritage","nameA":"Draft only name","events":[]}', :'seen3');
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select public.get_published_invitation(:'slug') as pub2 \gset
select tests.ok(jsonb_array_length(:'pub2'::jsonb->'events') = 3, 'invites: Premium publishes every function');
select tests.ok((:'pub2'::jsonb->>'coverPhoto') = 'inv/' || :'inv' || '/cover.jpg', 'invites: Premium keeps photos');
select tests.ok((:'pub2'::jsonb->>'nameA') = 'Riya', 'invites: draft changes are NOT public until published');
select tests.ok(jsonb_array_length(:'pub2'::jsonb->'wishes') = 1 and (:'pub2'::jsonb#>>'{wishes,0,title}') = 'Indoor plants', 'invites: a wish asking for cash is removed on the server');
select tests.ok((select count(*) from storage.objects where name = 'inv/' || :'inv' || '/cover.jpg') = 1, 'invites: visitors can see a photo the live version uses');
select tests.ok((select count(*) from storage.objects where name = 'inv/' || :'inv' || '/draft-only.jpg') = 0, 'invites: visitors cannot see photos that are not published');

-- RSVPs: one per guest device, private to the owner.
select public.submit_invitation_rsvp(:'slug', 'guest-key-0000000001', 'Asha', 'yes', 3, '{Haldi,Wedding}', 'So happy for you!');
select public.submit_invitation_rsvp(:'slug', 'guest-key-0000000001', 'Asha Verma', 'yes', 4, '{Wedding}', '');
select public.submit_invitation_rsvp(:'slug', 'guest-key-0000000002', 'Ravi', 'no', 5, '{}', '');
select tests.throws(format($$select public.submit_invitation_rsvp(%L, 'guest-key-0000000003', 'X', 'yes', 1, '{}', 'pay me at name@okaxis')$$, :'slug'), 'invites: payment details in an RSVP message are refused');
select tests.throws($$select public.submit_invitation_rsvp('no-such-link', 'guest-key-0000000004', 'X', 'yes', 1, '{}', '')$$, 'invites: RSVP to an unknown link is refused');
select tests.throws(format($$select public.submit_invitation_rsvp(%L, 'short', 'X', 'yes', 1, '{}', '')$$, :'slug'), 'invites: a bad guest key is refused');
select tests.throws('select * from public.invitation_rsvps', 'invites: visitors cannot read replies');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select count(*) from public.invitation_rsvps) = 2, 'invites: sending again updates the reply (no duplicates)');
select tests.ok((select guests from public.invitation_rsvps where name = 'Asha Verma') = 4 and (select guests from public.invitation_rsvps where name = 'Ravi') = 0, 'invites: the latest reply wins; "no" counts 0 guests');
select tests.ok((select count(*) from public.invitation_rsvps where guest_key_hash like 'guest-key%') = 0, 'invites: the guest key itself is not stored');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.invitation_rsvps) = 0, 'invites: another customer cannot see the replies');
select tests.ok((select count(*) from storage.objects where name like 'inv/%') = 1, 'invites: another customer sees only published photos');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('invite-media', %L)$$, 'inv/' || :'inv' || '/mine.jpg'), 'invites: another customer cannot upload into it');
delete from storage.objects where name = 'inv/' || :'inv' || '/cover.jpg';
reset role;
select tests.ok((select count(*) from storage.objects where name = 'inv/' || :'inv' || '/cover.jpg') = 1, 'invites: another customer cannot delete its photos');

-- Restore version 1: it becomes the live version again (as version 3) and the draft.
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok(public.restore_invitation_version(:'inv', 1) = 3, 'invites: restoring makes a new version');
select tests.ok((select current_version from public.invitations where id = :'inv') = 3 and (select draft->>'nameA' from public.invitations where id = :'inv') = 'Riya', 'invites: the restored version is live and back in the draft');
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select tests.ok(jsonb_array_length(public.get_published_invitation(:'slug')->'events') = 1, 'invites: the link shows the restored version');
reset role;

select tests.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'invitation%' and not c.relrowsecurity), 'invites: Row Level Security is on for every invitation table');

\echo
select format('%s passed, %s failed (invitations)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
