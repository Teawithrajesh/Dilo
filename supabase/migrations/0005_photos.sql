-- Step 3b (7 Dec 2026): photos in Supabase Storage, private.
-- One private bucket "photos" (nothing is public; the app shows photos through short-lived signed links).
-- Founder's rule: photos ≤ 200 KB (7 Dec 2026; the app makes them ~150 KB). Only JPEG, PNG, WebP.
--
-- Where a photo lives decides who may see or add it:
--   <my user id>/...       my profile photo and my "I gave" selfies → I add/remove; people who share a community with me see them
--   c/<community id>/...   community cover and photo                → owners and admins add/remove; members see them
--   e/<celebration id>/... celebration photo and invitation card   → the organiser adds/removes; whoever may see the celebration sees them
--                                                                       (so a hidden surprise's photos stay hidden too)
-- Anything else in the bucket is refused. Run AFTER 0002.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 204800, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 204800, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Never casts a bad id (a strange file name must not break anyone's query): ids are checked with a pattern first.
create function public.photo_access(p_name text, p_write boolean)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare parts text[] := string_to_array(p_name, '/'); uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  if auth.uid() is null or p_name is null or p_name ~ '\.\.' or char_length(p_name) > 200 then return false; end if;
  -- my own folder: <uid>/<file>
  if array_length(parts, 1) = 2 and parts[1] ~ uuid_re then
    if parts[1]::uuid = auth.uid() then return true; end if;
    return not p_write and public.shares_community(parts[1]::uuid);
  end if;
  -- community: c/<cid>/<file>
  if array_length(parts, 1) = 3 and parts[1] = 'c' and parts[2] ~ uuid_re then
    if p_write then return public.is_member(parts[2]::uuid) and public.my_rank(parts[2]::uuid) >= 3; end if;
    return public.is_member(parts[2]::uuid);
  end if;
  -- celebration: e/<eid>/<file>
  if array_length(parts, 1) = 3 and parts[1] = 'e' and parts[2] ~ uuid_re then
    if p_write then return public.is_organiser(parts[2]::uuid); end if;
    return public.can_see_event(parts[2]::uuid);
  end if;
  return false;
end $$;
revoke execute on function public.photo_access(text, boolean) from public, anon;
grant execute on function public.photo_access(text, boolean) to authenticated;

create policy "dilo photos: see" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.photo_access(name, false));
create policy "dilo photos: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.photo_access(name, true));
create policy "dilo photos: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.photo_access(name, true));
-- No update policy: a changed photo is a new file (old one removed), so a link never silently shows something else.

-- The database only stores paths that follow the same folders, so nobody can point their profile at someone else's file.
alter table public.profiles add constraint avatar_in_my_folder check (avatar_path is null or avatar_path ~ ('^' || id::text || '/[A-Za-z0-9._-]{1,80}$'));
alter table public.communities add constraint community_photos_in_folder check (
  (cover_path is null or cover_path ~ ('^c/' || id::text || '/[A-Za-z0-9._-]{1,80}$')) and
  (photo_path is null or photo_path ~ ('^c/' || id::text || '/[A-Za-z0-9._-]{1,80}$')));
alter table public.events add constraint event_photos_in_folder check (
  (photo_path is null or photo_path ~ ('^e/' || id::text || '/[A-Za-z0-9._-]{1,80}$')) and
  (invitation_path is null or invitation_path ~ ('^e/' || id::text || '/[A-Za-z0-9._-]{1,80}$')));
alter table public.contributions add constraint gift_photo_in_my_folder check (photo_path is null or photo_path ~ ('^' || user_id::text || '/[A-Za-z0-9._-]{1,80}$'));
