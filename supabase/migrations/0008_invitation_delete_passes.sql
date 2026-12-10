-- Invitations, part 2 (10 Dec 2026, Phase C). APPLIED to the live project on 10 Dec 2026 (founder's approval).
-- Adds what 0007 left out:
--   1. unpublish_invitation  — takes the public link down (the versions stay, so it can be published again later).
--   2. delete_invitation     — removes an invitation for good, with its versions, photos list, replies and guest passes.
--   3. Guest Pass · मेहमान पास in the database: one personal link per family (their name, their functions, their seats),
--      readable only by the owner, opened by guests through a server function that checks the code.
--
-- Security rules (same as 0007):
--   * The owner is always auth.uid() inside a function; ids from the browser are never trusted.
--   * No direct client writes. Guests (anon) can only open a pass by slug + code and reply through it.
--   * Pass codes are made on the server (8 random characters, ~40 bits), so a family's link can't be guessed.
--   * Guest Pass needs a package that includes it (Premium / Luxury); a downgrade switches the links off.
-- Photos: the app deletes the invitation's files through the Storage API BEFORE calling delete_invitation (Supabase does
-- not allow deleting storage files from SQL). If that fails, the leftover files stay private: nobody can read them,
-- because invite_media_access needs the invitation row.
-- Run AFTER 0007.

-- ── Packages: which ones include Guest Pass (mirror of `passes` in lib/invite/packages.ts) ──
alter table public.invitation_packages add column passes boolean not null default false;
update public.invitation_packages set passes = (id in ('premium', 'luxury'));

-- ── 1. Unpublish ──
create function public.unpublish_invitation(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.invitations set current_version = null, published_at = null, published_paths = '{}'
  where id = p_id and owner_id = auth.uid();
  if not found then raise exception 'Invitation not found.'; end if;
end $$;

-- ── 2. Delete ──
-- Versions, the photos list, replies and guest passes go with the row (on delete cascade).
create function public.delete_invitation(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.invitations where id = p_id and owner_id = auth.uid();
  if not found then raise exception 'Invitation not found.'; end if;
end $$;

-- ── 3. Guest Pass ──
create table public.invitation_guest_passes (
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  code text not null check (code ~ '^[a-z0-9]{1,12}-[a-hjkmnp-z2-9]{8}$'),
  name text not null check (char_length(trim(name)) between 1 and 60),
  seats int not null check (seats between 1 and 20),
  events text[] not null default '{}' check (cardinality(events) <= 12),
  off boolean not null default false,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (invitation_id, code)
);
alter table public.invitation_guest_passes enable row level security;
revoke all on public.invitation_guest_passes from anon, authenticated;
grant select on public.invitation_guest_passes to authenticated;
create policy "passes of my invitations" on public.invitation_guest_passes for select to authenticated
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));

-- Which family a reply came from (null = the general link).
alter table public.invitation_rsvps add column pass_code text;

-- Adds families (one or many at once). Same seats and functions for all of them; empty functions = every function.
create function public.add_guest_passes(p_id uuid, p_names text[], p_seats int, p_events text[])
returns setof public.invitation_guest_passes language plpgsql security definer set search_path = public, extensions as $$
declare n text; base text; c text; alpha constant text := 'abcdefghjkmnpqrstuvwxyz23456789'; r bytea; k int;
begin
  if not exists (select 1 from public.invitations i join public.invitation_packages p on p.id = i.package_id
                 where i.id = p_id and i.owner_id = auth.uid() and p.passes) then
    raise exception 'Guest Pass is included in Premium and above.';
  end if;
  perform 1 from public.invitations where id = p_id for update; -- one add at a time, so the limit holds
  if p_names is null or cardinality(p_names) = 0 then raise exception 'Write the family''s name.'; end if;
  if cardinality(p_names) > 300 or (select count(*) from public.invitation_guest_passes where invitation_id = p_id) + cardinality(p_names) > 300
    then raise exception 'Up to 300 families.'; end if;
  if p_seats is null or p_seats not between 1 and 20 then raise exception 'Seats must be 1 to 20.'; end if;
  if cardinality(coalesce(p_events, '{}')) > 12 or exists (select 1 from unnest(coalesce(p_events, '{}')) e where e !~ '^[A-Za-z0-9_-]{1,40}$')
    then raise exception 'Bad function list.'; end if;
  foreach n in array p_names loop
    n := trim(n);
    if char_length(n) not between 1 and 60 then raise exception 'A family name must be 1 to 60 letters.'; end if;
    base := left(regexp_replace(lower(n), '[^a-z0-9]+', '', 'g'), 12);
    if base = '' then base := 'guest'; end if;
    loop
      r := gen_random_bytes(8); c := base || '-';
      for k in 0..7 loop c := c || substr(alpha, get_byte(r, k) % 31 + 1, 1); end loop;
      exit when not exists (select 1 from public.invitation_guest_passes where invitation_id = p_id and code = c);
    end loop;
    return query insert into public.invitation_guest_passes (invitation_id, code, name, seats, events)
      values (p_id, c, n, p_seats, coalesce(p_events, '{}')) returning *;
  end loop;
end $$;

-- Switch a family's link off / on, or remove it (its reply, if any, stays in the replies list).
create function public.set_guest_pass_off(p_id uuid, p_code text, p_off boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.invitation_guest_passes g set off = coalesce(p_off, true)
  from public.invitations i where i.id = g.invitation_id and i.owner_id = auth.uid() and g.invitation_id = p_id and g.code = p_code;
  if not found then raise exception 'Guest Pass not found.'; end if;
end $$;

create function public.remove_guest_pass(p_id uuid, p_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.invitation_guest_passes g using public.invitations i
  where i.id = g.invitation_id and i.owner_id = auth.uid() and g.invitation_id = p_id and g.code = p_code;
  if not found then raise exception 'Guest Pass not found.'; end if;
end $$;

-- A family opens their link: the live version with ONLY their functions, plus their name and seats.
-- Unknown code, switched off, unpublished, or a package without Guest Pass → nothing. Marks the pass opened the first time.
create function public.open_guest_pass(p_slug text, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.invitations; g public.invitation_guest_passes; c jsonb;
begin
  if p_slug !~ '^[a-z0-9-]{6,48}$' or p_code !~ '^[a-z0-9]{1,12}-[a-z0-9]{8}$' then return null; end if;
  select * into i from public.invitations where slug = p_slug and current_version is not null;
  if i.id is null or not (select passes from public.invitation_packages where id = i.package_id) then return null; end if;
  select * into g from public.invitation_guest_passes where invitation_id = i.id and code = p_code and not off;
  if g.code is null then return null; end if;
  select content into c from public.invitation_versions where invitation_id = i.id and version = i.current_version;
  if cardinality(g.events) > 0 then
    c := jsonb_set(c, '{events}', coalesce((select jsonb_agg(e order by o) from jsonb_array_elements(coalesce(c->'events', '[]')) with ordinality x(e, o)
      where e->>'id' = any (g.events)), '[]'));
  end if;
  if g.opened_at is null then update public.invitation_guest_passes set opened_at = now() where invitation_id = i.id and code = g.code; end if;
  return c || jsonb_build_object('slug', i.slug, 'version', i.current_version,
    'pass', jsonb_build_object('code', g.code, 'name', g.name, 'seats', g.seats));
end $$;

-- A family's RSVP: one reply per pass (sending again updates it), guests capped at the pass's seats.
create function public.submit_guest_pass_rsvp(p_slug text, p_code text, p_name text, p_answer text, p_guests int, p_events text[], p_message text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare i public.invitations; g public.invitation_guest_passes; h text;
begin
  select * into i from public.invitations where slug = p_slug and current_version is not null;
  if i.id is null then raise exception 'This invitation is not available.'; end if;
  if not (select rsvp and passes from public.invitation_packages where id = i.package_id) then raise exception 'This invitation does not take replies.'; end if;
  select * into g from public.invitation_guest_passes where invitation_id = i.id and code = p_code and not off;
  if g.code is null then raise exception 'This personal link isn''t active.'; end if;
  if public.has_payment_details(p_message) then raise exception 'Please don''t share payment details here.'; end if;
  if p_guests is null or p_guests < 0 or p_guests > g.seats then raise exception 'Up to % seats for you.', g.seats; end if;
  h := encode(digest(i.id::text || ':pass:' || g.code, 'sha256'), 'hex');
  insert into public.invitation_rsvps (invitation_id, guest_key_hash, name, answer, guests, events, message, pass_code)
  values (i.id, h, trim(p_name), p_answer, case when p_answer = 'no' then 0 else p_guests end, coalesce(p_events, '{}'), coalesce(trim(p_message), ''), g.code)
  on conflict (invitation_id, guest_key_hash) do update set name = excluded.name, answer = excluded.answer, guests = excluded.guests,
    events = excluded.events, message = excluded.message, updated_at = now();
end $$;

revoke execute on function public.unpublish_invitation(uuid), public.delete_invitation(uuid),
  public.add_guest_passes(uuid, text[], int, text[]), public.set_guest_pass_off(uuid, text, boolean), public.remove_guest_pass(uuid, text),
  public.open_guest_pass(text, text), public.submit_guest_pass_rsvp(text, text, text, text, int, text[], text) from public, anon, authenticated;
grant execute on function public.unpublish_invitation(uuid), public.delete_invitation(uuid),
  public.add_guest_passes(uuid, text[], int, text[]), public.set_guest_pass_off(uuid, text, boolean), public.remove_guest_pass(uuid, text) to authenticated;
grant execute on function public.open_guest_pass(text, text), public.submit_guest_pass_rsvp(text, text, text, text, int, text[], text) to anon, authenticated;
