-- DreamLive backup (0017) security and behaviour tests. Runs after 10_security.sql (uses its people and tests.ok / tests.throws).
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
truncate tests.results;

set role anon;
select tests.throws('select * from public.dl_dreams', 'dreamlive: anon cannot read backups');
select tests.throws($$select public.dl_save_dream('dr_abcd1', '{"id":"dr_abcd1"}', 1, '2026-12-19T10:00:00.000Z')$$, 'dreamlive: anon cannot save');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok(public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"Goa home","why":"private","photo":"ph_abc123"}', 2, '2026-12-19T10:00:00.000Z'), 'dreamlive: a new dream is saved');
select tests.ok(not public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"OLD"}', 1, '2026-12-19T11:00:00.000Z'), 'dreamlive: a lower version never overwrites');
select tests.ok(not public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"OLD"}', 2, '2026-12-19T09:00:00.000Z'), 'dreamlive: same version changed earlier never overwrites');
select tests.ok(public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"Goa sea home"}', 3, '2026-12-19T12:00:00.000Z'), 'dreamlive: a newer copy is saved');
select tests.ok((select doc->>'title' from public.dl_dreams where id = 'dr_goa001') = 'Goa sea home', 'dreamlive: the newest copy is kept');
select tests.throws($$select public.dl_save_dream('dr_bad001', '{"id":"dr_bad001","photo":"data:image/png;base64,AAAA"}', 1, '2026-12-19T10:00:00.000Z')$$, 'dreamlive: pasted photos are refused');
select tests.throws($$select public.dl_save_dream('dr_bad002', '{"id":"dr_other"}', 1, '2026-12-19T10:00:00.000Z')$$, 'dreamlive: the document must be that dream');
select tests.throws($$select public.dl_save_dream('../x', '{"id":"../x"}', 1, '2026-12-19T10:00:00.000Z')$$, 'dreamlive: strange ids are refused');
select tests.throws(format($$select public.dl_save_dream('dr_big001', %L::jsonb, 1, '2026-12-19T10:00:00.000Z')$$, json_build_object('id', 'dr_big001', 'why', repeat('x', 41000))), 'dreamlive: over 40 KB is refused');
select tests.throws($$insert into public.dl_dreams (owner_id, id, doc, version, changed_at) values (auth.uid(), 'dr_direct1', '{}', 1, '2026-12-19T10:00:00.000Z')$$, 'dreamlive: no direct inserts');
select tests.throws($$update public.dl_dreams set doc = '{}' where id = 'dr_goa001'$$, 'dreamlive: no direct updates');

-- Amit can't see or touch Priya's dreams.
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.dl_dreams) = 0, 'dreamlive: another person sees none of my dreams');
select public.dl_delete_dream('dr_goa001', 99);
select tests.ok(public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"Amit own"}', 1, '2026-12-19T10:00:00.000Z'), 'dreamlive: the same dream id in another account is a separate dream');
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select doc->>'title' from public.dl_dreams where id = 'dr_goa001') = 'Goa sea home' and not (select deleted from public.dl_dreams where id = 'dr_goa001'), 'dreamlive: another person cannot delete or change my dream');

-- Delete leaves a wiped tombstone; a later edit (higher version) from another device brings it back.
select public.dl_delete_dream('dr_goa001', 3);
select tests.ok((select deleted and doc = '{}'::jsonb and version = 3 from public.dl_dreams where id = 'dr_goa001'), 'dreamlive: delete wipes the content and keeps a tombstone');
select tests.ok(not public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"stale"}', 3, '2026-12-19T12:00:00.000Z'), 'dreamlive: an old copy does not undo a delete');
select tests.ok(public.dl_save_dream('dr_goa001', '{"id":"dr_goa001","title":"Edited later"}', 4, '2026-12-20T08:00:00.000Z'), 'dreamlive: a newer edit brings the dream back');

-- 50-dream limit (tombstones don't count).
select count(*) from (select public.dl_save_dream('dr_n' || lpad(i::text, 4, '0'), json_build_object('id', 'dr_n' || lpad(i::text, 4, '0'))::jsonb, 1, '2026-12-19T10:00:00.000Z') from generate_series(1, 49) i) x;
select tests.throws($$select public.dl_save_dream('dr_n9999', '{"id":"dr_n9999"}', 1, '2026-12-19T10:00:00.000Z')$$, 'dreamlive: at most 50 dreams');
select public.dl_delete_dream('dr_n0001', 1);
select tests.ok(public.dl_save_dream('dr_n9999', '{"id":"dr_n9999"}', 1, '2026-12-19T10:00:00.000Z'), 'dreamlive: deleting one makes room');

-- Photos: only my own folder, only photo keys.
select tests.ok(public.dl_media_mine(:priya || '/ph_abc123'), 'dreamlive media: my folder is mine');
select tests.ok(not public.dl_media_mine(:amit || '/ph_abc123'), 'dreamlive media: someone else''s folder is not');
select tests.ok(not public.dl_media_mine(:priya || '/../x'), 'dreamlive media: strange names are refused');
select tests.ok(not public.dl_media_mine(:priya || '/ph_abc123/more'), 'dreamlive media: no sub-folders');
insert into storage.objects (bucket_id, name) values ('dreamlive-media', :priya || '/ph_abc123');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-media', %L)$$, :amit || '/ph_abc123'), 'dreamlive media: cannot upload into another person''s folder');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-media') = 0, 'dreamlive media: another person cannot see my photos');

-- Delete my whole backup.
select set_config('request.jwt.claim.sub', :priya, false);
select public.dl_delete_backup();
select tests.ok((select count(*) from public.dl_dreams) = 0, 'dreamlive: delete my backup removes all my rows');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.dl_dreams) = 1, 'dreamlive: and nobody else''s');
reset role;
select tests.ok((select file_size_limit = 256000 and not public from storage.buckets where id = 'dreamlive-media'), 'dreamlive media: private bucket, 250 KB (0018)');

\echo
select format('%s passed, %s failed (dreamlive 0017)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
