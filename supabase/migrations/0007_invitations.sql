-- Invitations (9 Dec 2026, Phase B of the Royal Heritage brief). APPLIED to the live project on 9 Dec 2026 (founder's approval).
-- The paid product (T15): an interactive invitation that the owner edits in a private dashboard and shares by a permanent link.
--
-- How it fits together:
--   invitation_templates   the designs (configuration lives in the app; this table only says which ids exist and are on sale)
--   invitation_packages    what Basic / Premium / Luxury include (the same rules as lib/invite/packages.ts)
--   invitations            one row per invitation: owner, design, package, permanent slug, the PRIVATE draft
--   invitation_versions    every publish = a frozen copy; the public link shows only the current one
--   invitation_media       photos (paths in the private "invite-media" bucket, ≤ 200 KB each)
--   invitation_rsvps       guests' replies; only the owner can read them
--
-- Events (Haldi, Mehndi …) are part of the draft/version JSON, not a separate table: a publish must freeze the whole
-- invitation at once, so a half-edited schedule can never go live, and restoring a version brings its events back with it.
--
-- Security rules:
--   * The owner is always auth.uid() inside a function. An id sent by the browser is never trusted.
--   * Clients cannot write any table directly. Every write goes through a function that checks the owner (and the package).
--   * The package can only be changed by a DILO admin (no payment exists yet, T7).
--   * Visitors (anon) can only call get_published_invitation(slug) and submit_invitation_rsvp(...). Drafts are never returned.
--   * Photos: the owner reads/writes their invitation's folder; anyone may read a photo only while the CURRENT published
--     version uses it.
-- Run AFTER 0002 (needs has_payment_details, is_platform_admin) and 0005 (storage).

create table public.invitation_templates (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null check (char_length(name) <= 60),
  occasion text not null check (occasion in ('wedding', 'birthday', 'anniversary', 'engagement', 'baby', 'griha')),
  on_sale boolean not null default true
);
insert into public.invitation_templates (id, name, occasion) values
  ('royal-heritage', 'Royal Heritage', 'wedding'), ('black-gold', 'Luxury Black & Gold', 'birthday'),
  ('chandni-nikah', 'Chandni Nikah', 'wedding'), ('phulkari-karaj', 'Phulkari Karaj', 'wedding'),
  ('ivory-vows', 'Ivory Vows', 'wedding'), ('confetti-party', 'Confetti Party', 'birthday'),
  ('haveli-darwaza', 'Haveli Darwaza', 'wedding'), ('kamal-bloom', 'Kamal Bloom', 'wedding'),
  ('sitaron-ki-raat', 'Sitaron ki Raat', 'wedding'), ('prem-kahani', 'Prem Kahani', 'wedding'),
  ('velvet-gift', 'Velvet Gift', 'birthday');

create table public.invitation_packages (
  id text primary key check (id in ('basic', 'premium', 'luxury')),
  photos boolean not null, max_events int not null check (max_events between 1 and 12), music boolean not null,
  palettes boolean not null, rsvp boolean not null, extras boolean not null, gallery int not null check (gallery between 0 and 24),
  openings boolean not null
);
insert into public.invitation_packages values
  ('basic',   false, 1,  false, false, false, false, 0,  false),
  ('premium', true,  12, true,  true,  true,  true,  6,  false),
  ('luxury',  true,  12, true,  true,  true,  true,  24, true);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  template_id text not null references public.invitation_templates (id),
  package_id text not null default 'basic' references public.invitation_packages (id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 6 and 48),
  draft jsonb not null default '{}' check (jsonb_typeof(draft) = 'object' and octet_length(draft::text) <= 60000),
  draft_updated_at timestamptz not null default now(),
  current_version int,
  published_at timestamptz,
  published_paths text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index invitations_owner on public.invitations (owner_id);

create table public.invitation_versions (
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  version int not null check (version > 0),
  content jsonb not null check (octet_length(content::text) <= 60000),
  published_at timestamptz not null default now(),
  primary key (invitation_id, version)
);

create table public.invitation_media (
  path text primary key check (char_length(path) <= 120),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index invitation_media_inv on public.invitation_media (invitation_id);

create table public.invitation_rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  guest_key_hash text not null,
  name text not null check (char_length(trim(name)) between 1 and 60),
  answer text not null check (answer in ('yes', 'maybe', 'no')),
  guests int not null check (guests between 0 and 20),
  events text[] not null default '{}' check (cardinality(events) <= 12),
  message text not null default '' check (char_length(message) <= 200 and not public.has_payment_details(message)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invitation_id, guest_key_hash)
);
create index invitation_rsvps_recent on public.invitation_rsvps (invitation_id, updated_at);

alter table public.invitation_templates enable row level security;
alter table public.invitation_packages enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_versions enable row level security;
alter table public.invitation_media enable row level security;
alter table public.invitation_rsvps enable row level security;
revoke all on public.invitation_templates, public.invitation_packages, public.invitations, public.invitation_versions,
  public.invitation_media, public.invitation_rsvps from anon, authenticated;

-- Reading: designs and packages are public facts; everything else only for its owner. No direct writes at all.
grant select on public.invitation_templates, public.invitation_packages to anon, authenticated;
create policy "designs are public" on public.invitation_templates for select to anon, authenticated using (true);
create policy "packages are public" on public.invitation_packages for select to anon, authenticated using (true);
grant select on public.invitations, public.invitation_versions, public.invitation_media, public.invitation_rsvps to authenticated;
create policy "my invitations" on public.invitations for select to authenticated using (owner_id = auth.uid());
create policy "versions of my invitations" on public.invitation_versions for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));
create policy "photos of my invitations" on public.invitation_media for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));
create policy "replies to my invitations" on public.invitation_rsvps for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));

-- ── Package rules (mirror of applyPackage in lib/invite/packages.ts) ──
-- Removes what the package does not include, and anything that asks for money (decision 3), before a version is frozen.
create function public.invitation_apply_package(p_content jsonb, p_package text)
returns jsonb language plpgsql stable set search_path = public as $$
declare k public.invitation_packages; c jsonb := p_content; money constant text :=
  '(₹|\mrs\.?\s*[0-9]|\mrupees?\M|\mcash\M|\mmoney\M|\mupi\M|paytm|phonepe|gpay|google ?pay|\mshagun\M|पैसे|पैसा|नकद|रुपये|रुपए|शगुन)';
begin
  select * into k from public.invitation_packages where id = p_package;
  if k.id is null then raise exception 'Unknown package.'; end if;
  c := jsonb_set(c, '{events}', coalesce((select jsonb_agg(e order by o) from jsonb_array_elements(coalesce(c->'events', '[]')) with ordinality x(e, o) where o <= k.max_events), '[]'));
  if not k.photos then
    c := c || '{"coverPhoto": "", "photoA": "", "photoB": ""}';
    c := jsonb_set(c, '{story}', coalesce((select jsonb_agg(s || '{"photo": ""}') from jsonb_array_elements(coalesce(c->'story', '[]')) s), '[]'));
    c := jsonb_set(c, '{events}', coalesce((select jsonb_agg(e || '{"photo": ""}') from jsonb_array_elements(c->'events') e), '[]'));
  end if;
  if not k.music then c := c || '{"musicOff": true}'; end if;
  if not k.palettes then c := c - 'palette'; end if;
  if not k.extras then c := c || '{"familyA": [], "familyB": [], "wishes": [], "wishNote": ""}'; end if;
  c := jsonb_set(c, '{gallery}', coalesce((select jsonb_agg(g order by o) from jsonb_array_elements(coalesce(c->'gallery', '[]')) with ordinality x(g, o) where o <= k.gallery), '[]'));
  if not k.openings then c := c - 'opening'; end if;
  c := c || jsonb_build_object('rsvpOff', not k.rsvp);
  c := jsonb_set(c, '{wishes}', coalesce((select jsonb_agg(w) from jsonb_array_elements(coalesce(c->'wishes', '[]')) w
    where not (coalesce(w->>'title', '') || ' ' || coalesce(w->>'note', '')) ~* money), '[]'));
  return c;
end $$;

-- Every photo path inside a content object that belongs to this invitation's folder.
create function public.invitation_paths(p_id uuid, p_content jsonb)
returns text[] language sql immutable set search_path = public as $$
  select coalesce(array_agg(distinct v #>> '{}'), '{}') from jsonb_path_query(p_content, 'strict $.**') v
  where jsonb_typeof(v) = 'string' and (v #>> '{}') ~ ('^inv/' || p_id::text || '/[A-Za-z0-9._-]{1,80}$')
$$;

-- ── Owner actions ──
create function public.create_invitation(p_template text, p_names text default '')
returns table (id uuid, slug text) language plpgsql security definer set search_path = public, extensions as $$
declare base text; s text; nid uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  if not exists (select 1 from public.invitation_templates t where t.id = p_template and t.on_sale) then raise exception 'That design is not available.'; end if;
  if (select count(*) from public.invitations i where i.owner_id = auth.uid()) >= 20 then raise exception 'You have reached the limit of 20 invitations.'; end if;
  base := left(trim(both '-' from regexp_replace(lower(coalesce(p_names, '')), '[^a-z0-9]+', '-', 'g')), 30);
  if char_length(base) < 2 then base := 'invite'; end if;
  loop
    s := base || '-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 6);
    exit when not exists (select 1 from public.invitations i where i.slug = s);
  end loop;
  insert into public.invitations (owner_id, template_id, slug) values (auth.uid(), p_template, s) returning invitations.id into nid;
  return query select nid, s;
end $$;

-- Saves the private draft. p_seen = the draft_updated_at the editor loaded; if another device saved since, refuse
-- (so two phones never silently overwrite each other).
create function public.save_invitation_draft(p_id uuid, p_draft jsonb, p_seen timestamptz)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare i public.invitations; t timestamptz := clock_timestamp();
begin
  select * into i from public.invitations where id = p_id and owner_id = auth.uid() for update;
  if i.id is null then raise exception 'Invitation not found.'; end if;
  if p_draft is null or jsonb_typeof(p_draft) <> 'object' then raise exception 'Bad invitation data.'; end if;
  if octet_length(p_draft::text) > 60000 then raise exception 'This invitation is too big. Photos must be uploaded, not pasted.'; end if;
  if p_draft::text ~ '"data:' then raise exception 'Photos must be uploaded, not pasted into the invitation.'; end if;
  if p_draft ? 'template' and not exists (select 1 from public.invitation_templates where id = p_draft->>'template') then raise exception 'Unknown design.'; end if;
  if p_seen is distinct from i.draft_updated_at then raise exception 'This invitation was changed on another device. Please reload it.'; end if;
  update public.invitations set draft = p_draft, draft_updated_at = t,
    template_id = coalesce(p_draft->>'template', template_id) where id = p_id;
  return t;
end $$;

-- Freezes the draft as the next version (package rules applied here, on the server) and makes it live on the same link.
create function public.publish_invitation(p_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare i public.invitations; v int; c jsonb;
begin
  select * into i from public.invitations where id = p_id and owner_id = auth.uid() for update;
  if i.id is null then raise exception 'Invitation not found.'; end if;
  if (select count(*) from public.invitation_versions where invitation_id = p_id and published_at > now() - interval '1 hour') >= 30
    then raise exception 'Too many publishes. Please wait a little.'; end if;
  c := public.invitation_apply_package(i.draft || jsonb_build_object('template', i.template_id), i.package_id);
  v := coalesce((select max(version) from public.invitation_versions where invitation_id = p_id), 0) + 1;
  insert into public.invitation_versions (invitation_id, version, content) values (p_id, v, c);
  update public.invitations set current_version = v, published_at = now(), published_paths = public.invitation_paths(p_id, c) where id = p_id;
  delete from public.invitation_versions where invitation_id = p_id and version <= v - 10; -- keep the newest 10
  return v;
end $$;

-- Makes an older version live again as a new version, and puts it back in the draft.
create function public.restore_invitation_version(p_id uuid, p_version int)
returns int language plpgsql security definer set search_path = public as $$
declare i public.invitations; c jsonb; v int;
begin
  select * into i from public.invitations where id = p_id and owner_id = auth.uid() for update;
  if i.id is null then raise exception 'Invitation not found.'; end if;
  select content into c from public.invitation_versions where invitation_id = p_id and version = p_version;
  if c is null then raise exception 'That version does not exist any more.'; end if;
  c := public.invitation_apply_package(c, i.package_id); -- a downgraded package still applies
  v := coalesce((select max(version) from public.invitation_versions where invitation_id = p_id), 0) + 1;
  insert into public.invitation_versions (invitation_id, version, content) values (p_id, v, c);
  update public.invitations set current_version = v, published_at = now(), published_paths = public.invitation_paths(p_id, c),
    draft = c, draft_updated_at = clock_timestamp() where id = p_id;
  delete from public.invitation_versions where invitation_id = p_id and version <= v - 10;
  return v;
end $$;

-- Registers an uploaded photo (the upload itself is checked by the storage policies below).
create function public.add_invitation_photo(p_id uuid, p_path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.invitations i join public.invitation_packages k on k.id = i.package_id
                 where i.id = p_id and i.owner_id = auth.uid() and k.photos) then raise exception 'Photos are not included in this invitation''s package.'; end if;
  if p_path !~ ('^inv/' || p_id::text || '/[A-Za-z0-9._-]{1,80}$') then raise exception 'Bad photo path.'; end if;
  if (select count(*) from public.invitation_media where invitation_id = p_id) >= 60 then raise exception 'Too many photos for one invitation.'; end if;
  insert into public.invitation_media (path, invitation_id) values (p_path, p_id) on conflict do nothing;
end $$;

-- DILO admin only: set the package after a purchase (no payment exists yet, T7).
create function public.admin_set_invitation_package(p_id uuid, p_package text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Only DILO admins can change a package.'; end if;
  update public.invitations set package_id = p_package where id = p_id;
  if not found then raise exception 'Invitation not found.'; end if;
end $$;

-- ── Visitors ──
-- The public link: ONLY the current published version. Unknown or unpublished → nothing.
create function public.get_published_invitation(p_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select v.content || jsonb_build_object('slug', i.slug, 'version', v.version)
  from public.invitations i join public.invitation_versions v on v.invitation_id = i.id and v.version = i.current_version
  where i.slug = p_slug and p_slug ~ '^[a-z0-9-]{6,48}$'
$$;

-- A guest's RSVP. One reply per guest device (p_guest_key is a random key kept on the guest's phone; only its hash is stored):
-- sending again updates the reply. Limits: 300 new replies per invitation per day, and only when the package has RSVP.
create function public.submit_invitation_rsvp(p_slug text, p_guest_key text, p_name text, p_answer text, p_guests int, p_events text[], p_message text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare i public.invitations; h text;
begin
  select * into i from public.invitations where slug = p_slug and current_version is not null;
  if i.id is null then raise exception 'This invitation is not available.'; end if;
  if not (select rsvp from public.invitation_packages where id = i.package_id) then raise exception 'This invitation does not take replies.'; end if;
  if p_guest_key is null or p_guest_key !~ '^[A-Za-z0-9-]{16,64}$' then raise exception 'Bad request.'; end if;
  if public.has_payment_details(p_message) then raise exception 'Please don''t share payment details here.'; end if;
  h := encode(digest(i.id::text || ':' || p_guest_key, 'sha256'), 'hex');
  if not exists (select 1 from public.invitation_rsvps where invitation_id = i.id and guest_key_hash = h)
     and (select count(*) from public.invitation_rsvps where invitation_id = i.id and created_at > now() - interval '1 day') >= 300
    then raise exception 'Too many replies today. Please try again tomorrow.'; end if;
  insert into public.invitation_rsvps (invitation_id, guest_key_hash, name, answer, guests, events, message)
  values (i.id, h, trim(p_name), p_answer, case when p_answer = 'no' then 0 else p_guests end, coalesce(p_events, '{}'), coalesce(trim(p_message), ''))
  on conflict (invitation_id, guest_key_hash) do update set name = excluded.name, answer = excluded.answer, guests = excluded.guests,
    events = excluded.events, message = excluded.message, updated_at = now();
end $$;

revoke execute on function public.invitation_apply_package(jsonb, text), public.invitation_paths(uuid, jsonb), public.create_invitation(text, text),
  public.save_invitation_draft(uuid, jsonb, timestamptz), public.publish_invitation(uuid), public.restore_invitation_version(uuid, int),
  public.add_invitation_photo(uuid, text), public.admin_set_invitation_package(uuid, text), public.get_published_invitation(text),
  public.submit_invitation_rsvp(text, text, text, text, int, text[], text) from public, anon, authenticated;
grant execute on function public.create_invitation(text, text), public.save_invitation_draft(uuid, jsonb, timestamptz),
  public.publish_invitation(uuid), public.restore_invitation_version(uuid, int), public.add_invitation_photo(uuid, text),
  public.admin_set_invitation_package(uuid, text) to authenticated;
grant execute on function public.get_published_invitation(text), public.submit_invitation_rsvp(text, text, text, text, int, text[], text) to anon, authenticated;

-- ── Photos: private bucket "invite-media", folder inv/<invitation id>/<file> ──
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invite-media', 'invite-media', false, 204800, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 204800, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- p_mode: 'read' (owner, or anyone while the live version uses the photo), 'add' (owner, package with photos), 'remove' (owner).
create function public.invite_media_access(p_name text, p_mode text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare parts text[] := string_to_array(p_name, '/'); iid uuid;
begin
  if p_name is null or p_name ~ '\.\.' or array_length(parts, 1) <> 3 or parts[1] <> 'inv'
     or parts[2] !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or parts[3] !~ '^[A-Za-z0-9._-]{1,80}$' then return false; end if;
  iid := parts[2]::uuid;
  if p_mode = 'remove' then
    return auth.uid() is not null and exists (select 1 from public.invitations i where i.id = iid and i.owner_id = auth.uid());
  end if;
  if p_mode = 'add' then
    return auth.uid() is not null and exists (select 1 from public.invitations i join public.invitation_packages k on k.id = i.package_id
      where i.id = iid and i.owner_id = auth.uid() and k.photos);
  end if;
  if p_mode <> 'read' then return false; end if;
  return exists (select 1 from public.invitations i where i.id = iid and (i.owner_id = auth.uid() or p_name = any (i.published_paths)));
end $$;
revoke execute on function public.invite_media_access(text, text) from public;
grant execute on function public.invite_media_access(text, text) to anon, authenticated;

create policy "invite media: see" on storage.objects for select to anon, authenticated
  using (bucket_id = 'invite-media' and public.invite_media_access(name, 'read'));
create policy "invite media: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'invite-media' and public.invite_media_access(name, 'add'));
create policy "invite media: remove" on storage.objects for delete to authenticated
  using (bucket_id = 'invite-media' and public.invite_media_access(name, 'remove'));
