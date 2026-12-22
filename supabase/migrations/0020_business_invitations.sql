-- DILO Business Invitation Studio, Step 3: business invitations saved in the DILO account (founder, 22 Dec 2026).
-- Applied to the live project on 22 Dec 2026 with the founder's approval ("0020 migration Supabase mein laga do").
-- Why: so an invitation (its details, guest list and photos) opens on another phone too. The phone keeps its own copy,
-- so the editor works without internet; the account copy is updated as soon as the internet is back.
--
-- One row per invitation: the whole invitation as the app keeps it (a JSON document), like DreamLive (0017).
--   * Private: only the owner can read their rows. Guest names are other people's data: never public, no public function.
--   * No direct writes: every change goes through a function that uses auth.uid(), never an id sent by the browser.
--   * Newer wins: each save carries the invitation's revision and its last-change time; an older copy never overwrites a
--     newer one (the app keeps the other phone's changes as a separate copy, so nothing is lost).
--   * Same text rules as the editor: no payment details (UPI ID, bank account, payment links), the amount is digits only
--     and its label cannot say "paid" or "received" (DILO never collects or handles money).
--   * Deleting leaves a "tombstone" (deleted = true, the content wiped at once) so the other phones delete it too.
--     Tombstones older than 180 days are removed.
--   * Limits: 20 invitations per person (as on the phone), 300 guests each, 450 KB per invitation, 500 rows in all.
--   * Photos: private bucket "biz-media", folder <my user id>/<photo hash>, up to 200 KB each (the editor already makes
--     every photo ≤ 200 KB), JPEG or WebP, at most 20 photos per person (founder, 22 Dec 2026). A photo used by two
--     invitations is kept once. Extra photos stay on that phone only (the invitation itself is still saved).
-- Run AFTER 0002 (has_payment_details) and 0005 (storage set up).

create table public.biz_invitations (
  owner_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^biz-[a-z0-9]{4,30}$'),
  doc jsonb not null check (jsonb_typeof(doc) = 'object' and octet_length(doc::text) <= 450000),
  rev int not null check (rev between 0 and 10000000),
  changed_at text not null check (changed_at ~ '^\d{4}-\d{2}-\d{2}T[0-9:.]+Z$'),
  deleted boolean not null default false,
  synced_at timestamptz not null default now(),
  primary key (owner_id, id)
);

alter table public.biz_invitations enable row level security;
create policy "business invitations: owner reads" on public.biz_invitations for select to authenticated using (owner_id = auth.uid());
revoke all on public.biz_invitations from anon, authenticated;
grant select on public.biz_invitations to authenticated;

-- The editor's text rules (lib/biz/format.ts problems()), checked again by the database. Returns the reason, or null.
create function public.biz_problem(p jsonb)
returns text language plpgsql immutable set search_path = public as $$
declare t text; guests jsonb := case when jsonb_typeof(p->'recipients') = 'array' then p->'recipients' else '[]' end;
begin
  if p::text ~ '"data:' then return 'Photos must be uploaded, not pasted into the invitation.'; end if;
  for t in
    select p #>> f::text[] from unnest(array[
      '{recipient,name}', '{recipient,greeting}', '{recipient,line}', '{recipient,message}', '{event,kind}', '{event,title}',
      '{event,purpose}', '{venue,name}', '{venue,address}', '{venue,city}', '{venue,about}', '{host,name}', '{host,org}',
      '{host,role}', '{speaker,name}', '{speaker,role}', '{speaker,org}', '{chief,name}', '{chief,role}', '{chief,org}',
      '{extra,caption}', '{more,dress}', '{more,rsvp}', '{more,notes}', '{more,message}', '{amount,label}', '{numbering,format}']) f
    union all select g->>'name' from jsonb_array_elements(guests) g
    union all select g->>'message' from jsonb_array_elements(guests) g
  loop
    if public.has_payment_details(t) then return 'Payment details (UPI ID, bank account or payment link) are not allowed on DILO.'; end if;
  end loop;
  if coalesce(btrim(p #>> '{amount,value}'), '') !~ '^([0-9]{1,9})?$' then return 'Amount: digits only (for example 500).'; end if;
  if coalesce(p #>> '{amount,label}', '') ~* '\m(paid|payment\s*received|received|pay\s*now|deposit(ed)?|refund)\M' then
    return 'DILO does not take payments, so the label cannot say paid or received.';
  end if;
  return null;
end $$;
revoke execute on function public.biz_problem(jsonb) from public, anon, authenticated;

-- Saves one invitation if it is newer than the stored copy. Returns true if saved, false if the stored copy was newer.
create function public.biz_save_invitation(p_id text, p_doc jsonb, p_rev int, p_changed_at text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); cur public.biz_invitations; why text;
begin
  if me is null then raise exception 'Please sign in again.'; end if;
  if p_id is null or p_id !~ '^biz-[a-z0-9]{4,30}$' or p_doc is null or jsonb_typeof(p_doc) <> 'object'
     or p_doc->>'id' is distinct from p_id or p_doc->>'kind' is distinct from 'biz'
     or p_rev is null or p_rev not between 0 and 10000000 or p_changed_at is null or p_changed_at !~ '^\d{4}-\d{2}-\d{2}T[0-9:.]+Z$' then
    raise exception 'This invitation could not be saved.';
  end if;
  if octet_length(p_doc::text) > 450000 then
    raise exception 'This invitation is too big for your account. Remove some guests or shorten their messages.';
  end if;
  if jsonb_typeof(p_doc->'recipients') is distinct from 'array' or jsonb_array_length(p_doc->'recipients') > 300 then
    raise exception 'An invitation can have up to 300 guests.';
  end if;
  why := public.biz_problem(p_doc);
  if why is not null then raise exception '%', why; end if;

  delete from public.biz_invitations where owner_id = me and deleted and synced_at < now() - interval '180 days';
  select * into cur from public.biz_invitations where owner_id = me and id = p_id for update;
  if not found or cur.deleted then
    if (select count(*) from public.biz_invitations where owner_id = me and not deleted) >= 20 then
      raise exception 'You can keep up to 20 business invitations in your account. Delete one first.';
    end if;
  end if;
  if not found then
    if (select count(*) from public.biz_invitations where owner_id = me) >= 500 then raise exception 'Your account is full. Please contact DILO.'; end if;
    insert into public.biz_invitations (owner_id, id, doc, rev, changed_at) values (me, p_id, p_doc, p_rev, p_changed_at);
    return true;
  end if;
  -- After a delete, only a later edit (a higher revision) brings the invitation back.
  if cur.deleted and p_rev <= cur.rev then return false; end if;
  -- An older copy (lower revision, or the same revision changed earlier) never overwrites a newer one.
  if not cur.deleted and (cur.rev, cur.changed_at) >= (p_rev, p_changed_at) then return false; end if;
  update public.biz_invitations set doc = p_doc, rev = p_rev, changed_at = p_changed_at, deleted = false, synced_at = now()
    where owner_id = me and id = p_id;
  return true;
end $$;

-- Deletes an invitation from the account: the content (guest names included) is wiped at once; a tombstone stays
-- so the other phones delete it too.
create function public.biz_delete_invitation(p_id text, p_rev int)
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Please sign in again.'; end if;
  if p_id is null or p_id !~ '^biz-[a-z0-9]{4,30}$' then raise exception 'This invitation could not be deleted.'; end if;
  update public.biz_invitations set doc = '{}', deleted = true, rev = greatest(rev, coalesce(p_rev, 0)),
    changed_at = to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'), synced_at = now()
    where owner_id = me and id = p_id;
end $$;

revoke execute on function public.biz_save_invitation(text, jsonb, int, text), public.biz_delete_invitation(text, int) from public, anon;
grant execute on function public.biz_save_invitation(text, jsonb, int, text), public.biz_delete_invitation(text, int) to authenticated;

-- ── Photos: private bucket, only my own folder, at most 20 per person ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('biz-media', 'biz-media', false, 204800, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 204800, allowed_mime_types = array['image/jpeg', 'image/webp'];

create function public.biz_media_mine(p_name text)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and p_name is not null and p_name ~ ('^' || auth.uid()::text || '/[a-f0-9]{8,64}$')
$$;
create function public.biz_media_room()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    select count(*) from storage.objects where bucket_id = 'biz-media' and name like auth.uid()::text || '/%'
  ) < 20
$$;
revoke execute on function public.biz_media_mine(text), public.biz_media_room() from public, anon;
grant execute on function public.biz_media_mine(text), public.biz_media_room() to authenticated;

create policy "business media: see" on storage.objects for select to authenticated
  using (bucket_id = 'biz-media' and public.biz_media_mine(name));
create policy "business media: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'biz-media' and public.biz_media_mine(name) and public.biz_media_room());
create policy "business media: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'biz-media' and public.biz_media_mine(name));
-- No update policy: a photo's name is its content hash, so a changed photo is a new file; unused ones are removed by the app.
