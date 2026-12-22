-- 0019: the app's wallpaper pictures (private "dreamlive-wall" bucket). Runs after 60_*.sql.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
\set admin '''00000000-0000-0000-0000-000000000005'''
\set link  '''k7x2m9q4w8e1r5t3y6u0p2a4'''
truncate tests.results;
delete from storage.objects where bucket_id = 'dreamlive-wall';

select tests.ok((select not public and file_size_limit = 307200 and allowed_mime_types = array['image/jpeg', 'application/json'] from storage.buckets where id = 'dreamlive-wall'), 'dreamlive wall: private bucket, 300 KB, only jpeg + json');

set role anon;
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/link.json'), 'dreamlive wall: a visitor cannot add files');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
insert into storage.objects (bucket_id, name, metadata) values
  ('dreamlive-wall', :priya || '/link.json', '{"size": 120}'),
  ('dreamlive-wall', :priya || '/' || :link || '/manifest.json', '{"size": 4000}'),
  ('dreamlive-wall', :priya || '/' || :link || '/img/dr_goa001_1a2b3c4d5e-lock.jpg', '{"size": 200000}'),
  ('dreamlive-wall', :priya || '/' || :link || '/img/dr_goa001_1a2b3c4d5e-home.jpg', '{"size": 190000}');
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-wall') = 4, 'dreamlive wall: link, manifest and pictures in my own folder');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :amit || '/link.json'), 'dreamlive wall: no files in another person''s folder');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/notes.json'), 'dreamlive wall: only the expected file names');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/short/manifest.json'), 'dreamlive wall: link folder names are long random words');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/' || :link || '/img/../../x-lock.jpg'), 'dreamlive wall: no ../ in names');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/' || :link || '/img/dr_a-side.jpg'), 'dreamlive wall: pictures are only lock or home');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/' || :link || '/photo.png'), 'dreamlive wall: no other files');
update storage.objects set metadata = '{"size": 4100}' where name = :priya || '/' || :link || '/manifest.json';
select tests.ok((select metadata->>'size' = '4100' from storage.objects where name = :priya || '/' || :link || '/manifest.json'), 'dreamlive wall: I can replace my manifest (the app''s link keeps working)');

-- At most 24 files per person.
insert into storage.objects (bucket_id, name, metadata)
  select 'dreamlive-wall', :priya || '/' || :link || '/img/dr_p' || lpad(i::text, 4, '0') || '-lock.jpg', '{"size": 1000}' from generate_series(1, 20) i;
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-wall') = 24, 'dreamlive wall: 24 files are fine');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('dreamlive-wall', %L)$$, :priya || '/' || :link || '/img/dr_p0021-lock.jpg'), 'dreamlive wall: the 25th file is refused');

-- Another person: sees nothing of mine, changes nothing of mine, has their own room.
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-wall') = 0, 'dreamlive wall: nobody else sees my pictures');
update storage.objects set metadata = '{}' where bucket_id = 'dreamlive-wall';
delete from storage.objects where bucket_id = 'dreamlive-wall';
insert into storage.objects (bucket_id, name) values ('dreamlive-wall', :amit || '/link.json');
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-wall') = 24 and (select metadata->>'size' from storage.objects where name = :priya || '/' || :link || '/manifest.json') = '4100', 'dreamlive wall: nobody else can change or remove my pictures');

-- "Disconnect": I remove my folder, and there is room again.
delete from storage.objects where bucket_id = 'dreamlive-wall' and name like :priya || '/%';
select tests.ok((select count(*) from storage.objects where bucket_id = 'dreamlive-wall') = 0, 'dreamlive wall: disconnect removes every file');
reset role;

-- The admin board shows totals for this bucket too (0018).
set role authenticated;
select set_config('request.jwt.claim.sub', :admin, false);
select tests.ok((select files = 1 from public.admin_storage() where bucket = 'dreamlive-wall'), 'dreamlive wall: on the admin board (totals only)');
reset role;
delete from storage.objects where bucket_id = 'dreamlive-wall';

\echo
select format('%s passed, %s failed (dreamlive wall 0019)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
