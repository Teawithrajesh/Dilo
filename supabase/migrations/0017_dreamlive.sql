-- DILO DreamLive backup & sync (19 Dec 2026, plan step 7). APPLIED to the live project on 19 Dec 2026 (founder's approval).
-- DreamLive works without an account (T23); signing in only adds a private backup that keeps phones/browsers in step.
--
-- One row per dream: the whole dream as the app already keeps it (a JSON document, ≤ 40 KB), like invitation drafts.
-- (The Phase-0 plan sketched six tables; one document per dream is simpler, matches the app 1:1 and needs no
-- server-side joins. The wallpaper manifest for the Android app can be built from it later, step 7b.)
--   * Private: only the owner can read their rows. No direct writes: every change goes through a function that uses
--     auth.uid(), never an id sent by the browser.
--   * Newer wins: each save carries the dream's version and its last-change time; an older copy never overwrites a newer one.
--   * Deleting leaves a "tombstone" (deleted = true, the content wiped) so the other devices delete it too.
--   * Photos: private bucket "dreamlive-media", folder <my user id>/<photo key>, up to 400 KB (T23), JPEG/PNG/WebP.
--     Never inside the document.
--   * Limits: 50 dreams per person (as on the phone), 500 rows including tombstones.
-- Run AFTER 0002 (auth/storage set up as in 0005).

create table public.dl_dreams (
  owner_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^dr_[a-z0-9]{4,40}$'),
  doc jsonb not null check (jsonb_typeof(doc) = 'object' and octet_length(doc::text) <= 40000),
  version int not null check (version between 0 and 1000000),
  changed_at text not null check (changed_at ~ '^\d{4}-\d{2}-\d{2}T[0-9:.]+Z$'),
  deleted boolean not null default false,
  synced_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.dl_dreams enable row level security;
create policy "dreamlive: owner reads" on public.dl_dreams for select to authenticated using (owner_id = auth.uid());
revoke all on public.dl_dreams from anon, authenticated;
grant select on public.dl_dreams to authenticated;

-- Saves one dream if it is newer than the stored copy. Returns true if saved, false if the stored copy was newer.
create function public.dl_save_dream(p_id text, p_doc jsonb, p_version int, p_changed_at text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cur public.dl_dreams;
begin
  if me is null then raise exception 'Please sign in again.'; end if;
  if p_id is null or p_id !~ '^dr_[a-z0-9]{4,40}$' or p_doc is null or jsonb_typeof(p_doc) <> 'object' or p_doc->>'id' is distinct from p_id
     or p_version is null or p_changed_at is null or p_changed_at !~ '^\d{4}-\d{2}-\d{2}T[0-9:.]+Z$' then
    raise exception 'This dream could not be saved.';
  end if;
  if octet_length(p_doc::text) > 40000 then raise exception 'This dream is too long to back up.'; end if;
  if p_doc::text ~ '"data:' then raise exception 'Photos must be uploaded, not pasted into the dream.'; end if;
  select * into cur from public.dl_dreams where owner_id = me and id = p_id for update;
  if not found or cur.deleted then
    if (select count(*) from public.dl_dreams where owner_id = me and not deleted) >= 50 then
      raise exception 'You can keep up to 50 dreams. Archive or delete one first.';
    end if;
  end if;
  if not found then
    if (select count(*) from public.dl_dreams where owner_id = me) >= 500 then raise exception 'Your backup is full. Please contact DILO.'; end if;
    insert into public.dl_dreams (owner_id, id, doc, version, changed_at) values (me, p_id, p_doc, p_version, p_changed_at);
    return true;
  end if;
  -- After a delete, only a later edit (a higher version) brings the dream back.
  if cur.deleted and p_version <= cur.version then return false; end if;
  -- An older copy (lower version, or same version changed earlier) never overwrites a newer one.
  if not cur.deleted and (cur.version, cur.changed_at) >= (p_version, p_changed_at) then return false; end if;
  update public.dl_dreams set doc = p_doc, version = p_version, changed_at = p_changed_at, deleted = false, synced_at = now()
    where owner_id = me and id = p_id;
  return true;
end $$;

-- Deletes a dream from the backup: keeps only a tombstone (no title, no notes) so other devices delete it too.
create function public.dl_delete_dream(p_id text, p_version int)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in again.'; end if;
  if p_id is null or p_id !~ '^dr_[a-z0-9]{4,40}$' then raise exception 'This dream could not be deleted.'; end if;
  update public.dl_dreams set doc = '{}', deleted = true, version = greatest(version, coalesce(p_version, 0)),
    changed_at = to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), synced_at = now()
    where owner_id = me and id = p_id;
end $$;

-- "Delete my DreamLive backup": removes every row of mine (the app removes my photos from storage first).
create function public.dl_delete_backup()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in again.'; end if;
  delete from public.dl_dreams where owner_id = auth.uid();
end $$;

revoke execute on function public.dl_save_dream(text, jsonb, int, text), public.dl_delete_dream(text, int), public.dl_delete_backup() from public, anon;
grant execute on function public.dl_save_dream(text, jsonb, int, text), public.dl_delete_dream(text, int), public.dl_delete_backup() to authenticated;

-- ── Photos: private bucket, only my own folder ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dreamlive-media', 'dreamlive-media', false, 409600, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 409600, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

create function public.dl_media_mine(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and p_name is not null and p_name ~ ('^' || auth.uid()::text || '/ph_[a-z0-9]{4,40}$')
$$;
revoke execute on function public.dl_media_mine(text) from public, anon;
grant execute on function public.dl_media_mine(text) to authenticated;

create policy "dreamlive media: see" on storage.objects for select to authenticated
  using (bucket_id = 'dreamlive-media' and public.dl_media_mine(name));
create policy "dreamlive media: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'dreamlive-media' and public.dl_media_mine(name));
create policy "dreamlive media: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'dreamlive-media' and public.dl_media_mine(name));
-- No update policy: a changed photo gets a new key (new file); the old one is removed by the next sync.
