-- Business invitations in the account (0020): security and behaviour tests. Runs after 10_security.sql (its people
-- and tests.ok / tests.throws). Throwaway local database only, never the real project.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
truncate tests.results;

set role anon;
select tests.throws('select * from public.biz_invitations', 'business: a visitor cannot read invitations');
select tests.throws($$select public.biz_save_invitation('biz-abcd1', '{"kind":"biz","id":"biz-abcd1","recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: a visitor cannot save');
select tests.throws($$select public.biz_problem('{}')$$, 'business: a visitor cannot call the rules helper');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.throws($$select public.biz_problem('{}')$$, 'business: the rules helper is internal');
select tests.ok(public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"Product launch"},"recipients":[{"id":"g-abcd1","name":"Mr. Rao","seq":1}]}', 2, '2026-12-22T10:00:00.000Z'), 'business: a new invitation is saved');
select tests.ok(not public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"OLD"},"recipients":[]}', 1, '2026-12-22T11:00:00.000Z'), 'business: a lower revision never overwrites');
select tests.ok(not public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"OLD"},"recipients":[]}', 2, '2026-12-22T09:00:00.000Z'), 'business: same revision changed earlier never overwrites');
select tests.ok(public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"Product launch 2027"},"recipients":[]}', 3, '2026-12-22T12:00:00.000Z'), 'business: a newer copy is saved');
select tests.ok((select doc #>> '{event,title}' from public.biz_invitations where id = 'biz-launch1') = 'Product launch 2027', 'business: the newest copy is kept');

-- The editor's rules, again on the server.
select tests.throws($$select public.biz_save_invitation('biz-pay0001', '{"kind":"biz","id":"biz-pay0001","more":{"notes":"Pay to rahul@okaxis"},"recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: a UPI ID in the notes is refused');
select tests.throws($$select public.biz_save_invitation('biz-pay0002', '{"kind":"biz","id":"biz-pay0002","recipients":[{"id":"g-abcd1","name":"A","message":"A/c no 123456789012"}]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: a bank account in a guest message is refused');
select tests.throws($$select public.biz_save_invitation('biz-pay0003', '{"kind":"biz","id":"biz-pay0003","amount":{"label":"Amount paid","value":"500"},"recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: the amount label cannot say paid');
select tests.throws($$select public.biz_save_invitation('biz-pay0004', '{"kind":"biz","id":"biz-pay0004","amount":{"label":"Contribution","value":"5 lakh"},"recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: the amount is digits only');
select tests.ok(public.biz_save_invitation('biz-ok00001', '{"kind":"biz","id":"biz-ok00001","host":{"phone":"919876543210"},"venue":{"map":"https://maps.google.com/?q=12345678901234"},"amount":{"label":"Expected contribution","value":"500"},"recipients":[]}', 1, '2026-12-22T10:00:00.000Z'), 'business: a phone number, a map link and a plain amount are fine');
select tests.throws($$select public.biz_save_invitation('biz-pic0001', '{"kind":"biz","id":"biz-pic0001","venue":{"photo":"data:image/png;base64,AAAA"},"recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: pasted photos are refused');

-- Shape and size.
select tests.throws($$select public.biz_save_invitation('biz-bad0001', '{"kind":"biz","id":"biz-other1","recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: the document must be that invitation');
select tests.throws($$select public.biz_save_invitation('biz-bad0002', '{"kind":"dream","id":"biz-bad0002","recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: only business invitations');
select tests.throws($$select public.biz_save_invitation('../x', '{"kind":"biz","id":"../x","recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: strange ids are refused');
select tests.throws($$select public.biz_save_invitation('biz-bad0003', '{"kind":"biz","id":"biz-bad0003","recipients":[]}', 1, 'yesterday')$$, 'business: the change time must be a real time');
select tests.throws(format($$select public.biz_save_invitation('biz-big0001', %L::jsonb, 1, '2026-12-22T10:00:00.000Z')$$, json_build_object('kind', 'biz', 'id', 'biz-big0001', 'recipients', '[]'::json, 'more', json_build_object('notes', repeat('x', 460000)))), 'business: over 450 KB is refused');
select tests.throws(format($$select public.biz_save_invitation('biz-many001', %L::jsonb, 1, '2026-12-22T10:00:00.000Z')$$, json_build_object('kind', 'biz', 'id', 'biz-many001', 'recipients', (select json_agg(json_build_object('id', 'g-x' || i, 'name', 'G' || i)) from generate_series(1, 301) i))), 'business: at most 300 guests');
select tests.ok(public.biz_save_invitation('biz-full300', json_build_object('kind', 'biz', 'id', 'biz-full300', 'recipients', (select json_agg(json_build_object('id', 'g-x' || i, 'name', 'अतिथि ' || i, 'message', repeat('क', 240))) from generate_series(1, 300) i))::jsonb, 1, '2026-12-22T10:00:00.000Z'), 'business: 300 guests with long Hindi messages fit');
select tests.throws($$insert into public.biz_invitations (owner_id, id, doc, rev, changed_at) values (auth.uid(), 'biz-direct1', '{}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: no direct inserts');
select tests.throws($$update public.biz_invitations set doc = '{}' where id = 'biz-launch1'$$, 'business: no direct updates');
select tests.throws($$delete from public.biz_invitations where id = 'biz-launch1'$$, 'business: no direct deletes');

-- Amit can't see or touch Priya's invitations (guest names are private).
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.biz_invitations) = 0, 'business: another person sees none of my invitations');
select public.biz_delete_invitation('biz-launch1', 99);
select tests.ok(public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"Amit own"},"recipients":[]}', 1, '2026-12-22T10:00:00.000Z'), 'business: the same id in another account is a separate invitation');
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select doc #>> '{event,title}' = 'Product launch 2027' and not deleted from public.biz_invitations where id = 'biz-launch1'), 'business: another person cannot delete or change my invitation');

-- Delete wipes the content (guest names too) and keeps a tombstone; only a later edit brings it back.
select public.biz_delete_invitation('biz-launch1', 3);
select tests.ok((select deleted and doc = '{}'::jsonb and rev = 3 from public.biz_invitations where id = 'biz-launch1'), 'business: delete wipes the content and keeps a tombstone');
select tests.ok(not public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"stale"},"recipients":[]}', 3, '2026-12-22T12:00:00.000Z'), 'business: an old copy does not undo a delete');
select tests.ok(public.biz_save_invitation('biz-launch1', '{"kind":"biz","id":"biz-launch1","event":{"title":"Edited later"},"recipients":[]}', 4, '2026-12-23T08:00:00.000Z'), 'business: a newer edit brings it back');

-- 20 invitations per person (tombstones don't count). Priya has 3 now (launch1, ok00001, full300).
select count(*) from (select public.biz_save_invitation('biz-n' || lpad(i::text, 4, '0'), json_build_object('kind', 'biz', 'id', 'biz-n' || lpad(i::text, 4, '0'), 'recipients', '[]'::json)::jsonb, 1, '2026-12-22T10:00:00.000Z') from generate_series(1, 17) i) x;
select tests.throws($$select public.biz_save_invitation('biz-n9999', '{"kind":"biz","id":"biz-n9999","recipients":[]}', 1, '2026-12-22T10:00:00.000Z')$$, 'business: at most 20 invitations');
select public.biz_delete_invitation('biz-n0001', 1);
select tests.ok(public.biz_save_invitation('biz-n9999', '{"kind":"biz","id":"biz-n9999","recipients":[]}', 1, '2026-12-22T10:00:00.000Z'), 'business: deleting one makes room');
select tests.ok((select count(*) from public.biz_invitations where not deleted) = 20, 'business: 20 active invitations');

-- Photos: only my own folder, only photo hashes, at most 20.
select tests.ok(public.biz_media_mine(:priya || '/a1b2c3d4e5f6a1b2c3d4e5f6'), 'business media: my folder is mine');
select tests.ok(not public.biz_media_mine(:amit || '/a1b2c3d4e5f6a1b2c3d4e5f6'), 'business media: someone else''s folder is not');
select tests.ok(not public.biz_media_mine(:priya || '/../x'), 'business media: strange names are refused');
select tests.ok(not public.biz_media_mine(:priya || '/a1b2c3d4/more'), 'business media: no sub-folders');
select tests.ok(not public.biz_media_mine(:priya || '/thumb:biz-abcd1'), 'business media: only photos, no thumbnails');
insert into storage.objects (bucket_id, name, metadata)
  select 'biz-media', :priya || '/' || md5(i::text), jsonb_build_object('size', 1000) from generate_series(1, 20) i;
select tests.ok((select count(*) from storage.objects where bucket_id = 'biz-media') = 20, 'business media: 20 photos are fine');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('biz-media', %L)$$, :priya || '/' || md5('21')), 'business media: the 21st photo is refused');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('biz-media', %L)$$, :amit || '/' || md5('a1')), 'business media: no uploads into another person''s folder');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from storage.objects where bucket_id = 'biz-media') = 0, 'business media: another person cannot see my photos');
insert into storage.objects (bucket_id, name) values ('biz-media', :amit || '/' || md5('a1'));
select tests.ok((select count(*) from storage.objects where bucket_id = 'biz-media') = 1, 'business media: another person has their own 20');
select set_config('request.jwt.claim.sub', :priya, false);
delete from storage.objects where bucket_id = 'biz-media' and name = :priya || '/' || md5('1');
insert into storage.objects (bucket_id, name) values ('biz-media', :priya || '/' || md5('21'));
select tests.ok((select count(*) from storage.objects where bucket_id = 'biz-media') = 20, 'business media: removing a photo makes room');
reset role;
select tests.ok((select file_size_limit = 204800 and not public and allowed_mime_types = array['image/jpeg', 'image/webp'] from storage.buckets where id = 'biz-media'), 'business media: private bucket, 200 KB, JPEG/WebP');
delete from storage.objects where bucket_id = 'biz-media';

\echo
select format('%s passed, %s failed (business invitations 0020)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
