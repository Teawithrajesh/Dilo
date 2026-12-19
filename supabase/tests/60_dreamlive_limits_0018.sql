-- 0018: 20 backup photos per person, and storage totals for admins only. Runs after 50_*.sql.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
\set admin '''00000000-0000-0000-0000-000000000005'''
truncate tests.results;
delete from storage.objects where bucket_id = 'dreamlive-media';

-- 20 photos per person: the 21st upload is refused; another person still has room.
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
insert into storage.objects (bucket_id, name, metadata)
  select 'dreamlive-media', :priya || '/ph_p' || lpad(i::text, 4, '0'), jsonb_build_object('size', 1000) from generate_series(1, 20) i;
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-media') = 20, 'dreamlive limits: 20 backup photos are fine');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-media', %L)$$, :priya || '/ph_p0021'), 'dreamlive limits: the 21st backup photo is refused');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-media', %L)$$, :amit || '/ph_p0021'), 'dreamlive limits: still no uploads into another person''s folder');
select set_config('request.jwt.claim.sub', :amit, false);
insert into storage.objects (bucket_id, name, metadata) values ('dreamlive-media', :amit || '/ph_a0001', '{"size": 500}');
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-media') = 1, 'dreamlive limits: another person has their own 20');
select set_config('request.jwt.claim.sub', :priya, false);
delete from storage.objects where name = :priya || '/ph_p0001';
insert into storage.objects (bucket_id, name) values ('dreamlive-media', :priya || '/ph_p0021');
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-media') = 20, 'dreamlive limits: removing a photo makes room');

-- Storage totals: admins only.
select tests.throws('select * from public.admin_storage()', 'admin storage: a customer cannot see storage use');
select set_config('request.jwt.claim.sub', :admin, false);
select tests.ok((select files = 21 and bytes = 19500 from public.admin_storage() where bucket = 'dreamlive-media'), 'admin storage: files and bytes per bucket');
select tests.ok((select bool_and(db_bytes > 0) and count(*) >= 2 from public.admin_storage()), 'admin storage: every bucket and the database size');
reset role;
set role anon;
select tests.throws('select * from public.admin_storage()', 'admin storage: a visitor cannot call it');
reset role;
select tests.ok((select file_size_limit = 256000 from storage.buckets where id = 'dreamlive-media'), 'dreamlive limits: backup photos up to 250 KB');
delete from storage.objects where bucket_id = 'dreamlive-media';

\echo
select format('%s passed, %s failed (dreamlive limits 0018)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
