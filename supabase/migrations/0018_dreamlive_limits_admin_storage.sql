-- APPLIED to the live project on 19 Dec 2026 (founder: "admin board par storage dikhana laga do aur 1,2,3 point ok kro").
-- DILO: DreamLive backup limits + storage on the admin board (founder, 19 Dec 2026). Run AFTER 0017 (and 0009).
--   1. Backup photo copies are at most 250 KB (256000 bytes). The photo on the phone may still be up to 400 KB (T23);
--      the app makes a smaller copy for the backup.
--   2. At most 20 backup photos per person. Extra photos stay on that phone only (the dream itself is still backed up).
--   3. admin_storage(): how much of the free Supabase space is used (files per bucket, database size). Admins only.

-- 1. Size limit (the storage server refuses bigger files).
update storage.buckets set file_size_limit = 256000 where id = 'dreamlive-media';

-- 2. 20 photos per person: checked by the database on every upload, not only by the app.
create function public.dl_media_room()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    select count(*) from storage.objects
    where bucket_id = 'dreamlive-media' and name like auth.uid()::text || '/%'
  ) < 20
$$;
revoke execute on function public.dl_media_room() from public, anon;
grant execute on function public.dl_media_room() to authenticated;

drop policy "dreamlive media: add" on storage.objects;
create policy "dreamlive media: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'dreamlive-media' and public.dl_media_mine(name) and public.dl_media_room());

-- 3. Storage use for the admin board. Only totals: no file names, no people.
create function public.admin_storage()
returns table (bucket text, files bigint, bytes bigint, db_bytes bigint, backup_people bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query
    select b.id::text,
           count(o.id),
           coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint,
           pg_database_size(current_database()),
           (select count(distinct owner_id) from public.dl_dreams where not deleted)
    from storage.buckets b left join storage.objects o on o.bucket_id = b.id
    group by b.id order by b.id;
end $$;
revoke execute on function public.admin_storage() from public, anon;
grant execute on function public.admin_storage() to authenticated;
