-- DILO DreamLive step 7b (22 Dec 2026): the Android app gets its wallpaper pictures over the internet.
-- APPLIED to the live project on 22 Dec 2026 (founder's approval: "113 wala pehle supabase mein lgao"). Run AFTER 0017 and 0018.
-- Founder's choices (22 Dec 2026): the app is joined with a LINK made on dilowish.com (no password in the app),
-- at most 5 wallpaper dreams in the cloud, the app syncs when opened + once a day on Wi-Fi.
--
-- The website draws the wallpaper pictures (as for the .zip pack) and keeps them in a new PRIVATE bucket:
--   <my user id>/link.json                        which link folder is in use and the phone's screen size
--   <my user id>/<link id>/manifest.json          the same dream list as the pack, with 1-year signed links
--   <my user id>/<link id>/img/<dream>_<content hash>-lock.jpg / -home.jpg
-- The app only ever opens signed links (made by the owner, like a key to those files): no account, no password in
-- the app. "Disconnect" removes the folder, so every old link stops working at once. Only the owner can read,
-- add, change or remove these files; nobody can list or open another person's folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dreamlive-wall', 'dreamlive-wall', false, 307200, array['image/jpeg', 'application/json'])
on conflict (id) do update set public = false, file_size_limit = 307200, allowed_mime_types = array['image/jpeg', 'application/json'];

-- Only these exact names, inside my own folder.
create function public.dl_wall_mine(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and p_name is not null and p_name ~ (
    '^' || auth.uid()::text || '/(link\.json|[a-z0-9]{20,40}/(manifest\.json|img/[A-Za-z0-9_-]{1,64}-(lock|home)\.jpg))$'
  )
$$;
revoke execute on function public.dl_wall_mine(text) from public, anon;
grant execute on function public.dl_wall_mine(text) to authenticated;

-- At most 24 files per person: link + manifest + 5 dreams × 2 pictures, twice (new pictures are added before the
-- old ones are removed, so the app never finds a manifest whose pictures are gone), + room to replace the manifest
-- (a replace is checked like an add). About 7 MB at most; usually 2–12 files.
create function public.dl_wall_room()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    select count(*) from storage.objects
    where bucket_id = 'dreamlive-wall' and name like auth.uid()::text || '/%'
  ) < 24
$$;
revoke execute on function public.dl_wall_room() from public, anon;
grant execute on function public.dl_wall_room() to authenticated;

create policy "dreamlive wall: see" on storage.objects for select to authenticated
  using (bucket_id = 'dreamlive-wall' and public.dl_wall_mine(name));
create policy "dreamlive wall: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'dreamlive-wall' and public.dl_wall_mine(name) and public.dl_wall_room());
-- Update: the manifest and link.json are replaced in place (same name), so the app's link keeps working.
create policy "dreamlive wall: replace" on storage.objects for update to authenticated
  using (bucket_id = 'dreamlive-wall' and public.dl_wall_mine(name))
  with check (bucket_id = 'dreamlive-wall' and public.dl_wall_mine(name));
create policy "dreamlive wall: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'dreamlive-wall' and public.dl_wall_mine(name));
-- admin_storage() (0018) already lists every bucket, so the admin board shows this one too.
