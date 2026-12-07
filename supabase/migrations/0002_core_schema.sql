-- DILO Phase 2, step 2: the real database (communities, celebrations, records, safety).
-- NOT APPLIED YET. Applying it to the live Supabase project needs the founder's approval.
-- Updated 7 Dec 2026 for the founder's decisions of 5 Dec 2026 (DILO_decisions.md):
--   "I gave · मैंने दिया" records have NO amount; an optional photo for the thank-you card needs the giver's tick;
--   the thank-you card goes to the wish person first; surprise celebrations stay hidden from that person;
--   daily limits against spam; payment details (UPI ids, account numbers) are refused in messages.
--
-- Security model ("deny by default"):
--   * Row Level Security is ON for every table. A table with no policy for an action refuses it.
--   * The browser uses only the public key. Visitors who are not signed in (anon) get NOTHING here.
--   * Anything that must follow rules (roles, joining, confirming, moderation) goes through a
--     database function below that checks the caller first. Tables themselves stay read-only or own-row-only.
--   * DILO never handles money: contributions are records of what people gave elsewhere.

-- ───────────────────────── Types ─────────────────────────
create type public.member_role as enum ('member', 'moderator', 'admin', 'owner');
create type public.celebration_kind as enum ('birthday', 'engagement', 'wedding', 'anniversary');
create type public.community_type as enum ('Family', 'Friends', 'Community');
create type public.wish_priority as enum ('high', 'medium', 'low');
create type public.contribution_status as enum ('self_reported', 'confirmed');
create type public.request_status as enum ('pending', 'approved', 'declined');
create type public.report_reason as enum ('spam', 'abuse', 'fake', 'privacy', 'other');
create type public.report_status as enum ('open', 'resolved');

-- ───────────────────────── Text rules ─────────────────────────
-- Mirrors lib/paymentGuard.ts on the server, so the rule can't be skipped. Emails and shopping links are fine.
create function public.has_payment_details(t text) returns boolean language sql immutable set search_path = public as $$
  select t is not null and (
       t ~* '[a-z0-9._-]{2,}@[a-z]{2,}\y(?!\.[a-z0-9])'                                    -- UPI ID (an email has a dot after @handle)
    or t ~* 'upi://'
    or t ~* '\y(razorpay\.me|rzp\.io|paytm\.me|paypal\.me|phon\.pe|pay\.google\.com|instamojo\.com|cashfree\.com|payu\.in)\y'
    or t ~ '\y[A-Z]{4}0[A-Z0-9]{6}\y'                                                       -- IFSC code
    or t ~ '(?<![0-9])[0-9]{11,18}(?![0-9])'                                                -- bank account number
    or t ~* '(gpay|google ?pay|phone ?pe|phonepe|paytm|bhim|\yupi\y|a/c|acc(oun)?t ?(no|number)|ifsc).{0,30}?(?<![0-9])[0-9]{9,18}(?![0-9])')
$$;

-- ───────────────────────── Tables ─────────────────────────
-- 1. What co-members may see about a person.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  bio text check (char_length(bio) <= 140 and not public.has_payment_details(bio)),
  avatar_path text check (char_length(avatar_path) <= 300),
  created_at timestamptz not null default now()
);

-- 2. What only the person may see (birthday, settings, consent).
create table public.profile_private (
  id uuid primary key references public.profiles (id) on delete cascade,
  birthday_day smallint check (birthday_day between 1 and 31),
  birthday_month smallint check (birthday_month between 1 and 12),
  share_birthday boolean not null default false,
  anonymous_default boolean not null default false,
  terms_version text check (char_length(terms_version) <= 10),
  terms_accepted_at timestamptz,
  check ((birthday_day is null) = (birthday_month is null)),
  check (birthday_month is null or birthday_day <= (array[31,29,31,30,31,30,31,31,30,31,30,31])[birthday_month]),
  check (not share_birthday or birthday_day is not null)
);

-- 3. DILO staff. Can see totals and report summaries, never private community content.
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- 4.
create table public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60 and not public.has_payment_details(name)),
  type public.community_type not null default 'Family',
  description text check (char_length(description) <= 200 and not public.has_payment_details(description)),
  cover_path text check (char_length(cover_path) <= 300),
  photo_path text check (char_length(photo_path) <= 300),
  -- Optional city id from the app's fixed list (lib/cities.ts). Only for the DILO admin's city totals.
  city text check (city ~ '^[a-z]{2,30}$'),
  created_by uuid not null references auth.users (id),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5.
create table public.memberships (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
create index memberships_user on public.memberships (user_id);

-- 6. The plain token is shown once to the inviter; only its SHA-256 hash is stored.
create table public.invite_links (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  token_hash text not null unique,
  created_by uuid not null references auth.users (id),
  expires_at timestamptz not null default now() + interval '7 days',
  max_uses int not null default 25 check (max_uses between 1 and 500),
  uses int not null default 0,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7.
create table public.join_requests (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  invite_id uuid references public.invite_links (id) on delete set null,
  status public.request_status not null default 'pending',
  decided_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create unique index join_requests_one_pending on public.join_requests (community_id, user_id) where status = 'pending';

-- 8.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  kind public.celebration_kind not null,
  title text not null check (char_length(title) between 2 and 80 and not public.has_payment_details(title)),
  event_date date not null,
  dream text not null check (char_length(dream) between 1 and 300 and not public.has_payment_details(dream)),
  goal int not null check (goal between 1 and 10000000), -- estimated budget, for planning only
  photo_path text check (char_length(photo_path) <= 300),
  invitation_path text check (char_length(invitation_path) <= 300),
  created_by uuid not null references auth.users (id),
  -- Who the celebration is for (a member). The thank-you card goes to them (or to the organiser if unset).
  for_person uuid references auth.users (id) on delete set null,
  -- Surprise: hidden from for_person until the organiser reveals it.
  surprise boolean not null default false,
  revealed_at timestamptz,
  check (not surprise or for_person is not null),
  -- every wish came true
  celebrated_at timestamptz,
  removed boolean not null default false,
  created_at timestamptz not null default now()
);
create index events_community on public.events (community_id);

-- 9.
create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80 and not public.has_payment_details(title)),
  cost int not null check (cost between 1 and 10000000),
  priority public.wish_priority not null default 'medium',
  link text check (char_length(link) <= 500 and (link is null or link ~* '^https?://') and not public.has_payment_details(link)),
  position int not null default 0,
  fulfilled_at timestamptz,
  created_at timestamptz not null default now()
);

-- 10. "I gave · मैंने दिया": a record that someone gave, the way they always do. NO amount (decision 5 Dec 2026).
-- Read through contributions_for(), which hides anonymous names, and thank_card().
create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  wish_id uuid references public.wishes (id) on delete set null,
  message text check (char_length(message) <= 120 and not public.has_payment_details(message)),
  anonymous boolean not null default false,
  -- Optional selfie for the thank-you card (Storage path, ≤ 500 KB). Shown only if the giver ticked show_photo.
  photo_path text check (char_length(photo_path) <= 300),
  show_photo boolean not null default false,
  check (not (show_photo and anonymous)),
  status public.contribution_status not null default 'self_reported',
  confirmed_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);
create index contributions_event on public.contributions (event_id);

-- 11.
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null check (char_length(text) <= 300),
  href text check (char_length(href) <= 200),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications (user_id, created_at desc);

-- 12.
create table public.activity (
  id bigint generated always as identity primary key,
  community_id uuid not null references public.communities (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  text text not null check (char_length(text) <= 300),
  created_at timestamptz not null default now()
);

-- 13.
create table public.blocks (
  blocker uuid not null references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

-- 14.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  reporter uuid not null references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('event', 'wish', 'contribution', 'member', 'community')),
  target_id uuid not null,
  summary text not null check (char_length(summary) <= 200),
  reason public.report_reason not null,
  note text check (char_length(note) <= 500),
  status public.report_status not null default 'open',
  created_at timestamptz not null default now()
);

-- 15.
create table public.moderation_actions (
  id bigint generated always as identity primary key,
  report_id uuid references public.reports (id) on delete set null,
  community_id uuid not null references public.communities (id) on delete cascade,
  actor uuid not null references auth.users (id),
  action text not null check (action in ('dismiss', 'remove_content', 'warn', 'remove_member', 'suspend', 'unsuspend')),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

-- ───────────────────────── Row Level Security: on everywhere ─────────────────────────
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.platform_admins enable row level security;
alter table public.communities enable row level security;
alter table public.memberships enable row level security;
alter table public.invite_links enable row level security;
alter table public.join_requests enable row level security;
alter table public.events enable row level security;
alter table public.wishes enable row level security;
alter table public.contributions enable row level security;
alter table public.notifications enable row level security;
alter table public.activity enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;

-- Visitors who are not signed in get nothing from these tables.
revoke all on public.profiles, public.profile_private, public.platform_admins, public.communities, public.memberships,
  public.invite_links, public.join_requests, public.events, public.wishes, public.contributions, public.notifications,
  public.activity, public.blocks, public.reports, public.moderation_actions from anon, authenticated;

-- ───────────────────────── Helpers (run as the definer, read-only) ─────────────────────────
create function public.role_rank(r public.member_role) returns int language sql immutable set search_path = public as $$
  select case r when 'member' then 1 when 'moderator' then 2 when 'admin' then 3 when 'owner' then 4 end
$$;

create function public.my_rank(cid uuid) returns int language sql stable security definer set search_path = public as $$
  select coalesce((select public.role_rank(role) from public.memberships where community_id = cid and user_id = auth.uid()), 0)
$$;

create function public.is_member(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships m join public.communities c on c.id = m.community_id
                 where m.community_id = cid and m.user_id = auth.uid() and not c.suspended)
$$;

create function public.is_platform_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.platform_admins where user_id = auth.uid())
$$;

create function public.event_community(eid uuid) returns uuid language sql stable security definer set search_path = public as $$
  select community_id from public.events where id = eid
$$;

create function public.is_organiser(eid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events e where e.id = eid and not e.removed
                 and public.is_member(e.community_id)
                 and not (e.surprise and e.revealed_at is null and e.for_person = auth.uid())
                 and (e.created_by = auth.uid() or public.my_rank(e.community_id) >= 3))
$$;

-- A member sees a celebration unless it is a surprise for them that is not revealed yet.
create function public.can_see_event(eid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.events e where e.id = eid and not e.removed and public.is_member(e.community_id)
                 and not (e.surprise and e.revealed_at is null and e.for_person = auth.uid()))
$$;

-- The person the thank-you card goes to.
create function public.event_recipient(eid uuid) returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(for_person, created_by) from public.events where id = eid and public.can_see_event(eid)
$$;

create function public.shares_community(other uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships a join public.memberships b on a.community_id = b.community_id
                 where a.user_id = auth.uid() and b.user_id = other)
$$;

-- ───────────────────────── Policies (reads, and own-row writes only) ─────────────────────────
grant select, update (display_name, bio, avatar_path) on public.profiles to authenticated;
create policy "see myself and people in my communities" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_community(id));
create policy "edit my own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select, update (birthday_day, birthday_month, share_birthday, anonymous_default) on public.profile_private to authenticated;
create policy "only me" on public.profile_private for select to authenticated using (id = auth.uid());
create policy "only me can edit" on public.profile_private for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

grant select, update (name, type, description, cover_path, photo_path) on public.communities to authenticated;
create policy "members see their community" on public.communities for select to authenticated using (public.is_member(id));
create policy "admins edit their community" on public.communities for update to authenticated
  using (public.is_member(id) and public.my_rank(id) >= 3) with check (public.my_rank(id) >= 3);

grant select on public.memberships to authenticated;
create policy "members see who is in" on public.memberships for select to authenticated using (public.is_member(community_id));

grant select on public.invite_links to authenticated;
create policy "inviters see links" on public.invite_links for select to authenticated
  using (public.is_member(community_id) and public.my_rank(community_id) >= 2);

grant select on public.join_requests to authenticated;
create policy "my requests, or requests I can approve" on public.join_requests for select to authenticated
  using (user_id = auth.uid() or (public.is_member(community_id) and public.my_rank(community_id) >= 2));

grant select, update (title, event_date, dream, goal, photo_path, invitation_path) on public.events to authenticated;
create policy "members see celebrations" on public.events for select to authenticated using (public.can_see_event(id));
create policy "organisers edit celebrations" on public.events for update to authenticated
  using (public.is_organiser(id)) with check (public.is_organiser(id));

-- fulfilled_at changes only through set_wish_fulfilled(), which sends the thank-you card.
grant select, insert (event_id, title, cost, priority, link, position), update (title, cost, priority, link, position), delete on public.wishes to authenticated;
create policy "members see wishes" on public.wishes for select to authenticated using (public.can_see_event(event_id));
create policy "organisers add wishes" on public.wishes for insert to authenticated with check (public.is_organiser(event_id));
create policy "organisers edit wishes" on public.wishes for update to authenticated using (public.is_organiser(event_id)) with check (public.is_organiser(event_id));
create policy "organisers remove wishes" on public.wishes for delete to authenticated using (public.is_organiser(event_id));

-- Contributions: you see your own rows directly; everyone else reads through contributions_for().
grant select, delete on public.contributions to authenticated;
create policy "my own records" on public.contributions for select to authenticated using (user_id = auth.uid());
create policy "remove my unconfirmed record" on public.contributions for delete to authenticated
  using (user_id = auth.uid() and status = 'self_reported');

grant select, update (read) on public.notifications to authenticated;
create policy "my notifications" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "mark mine read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select on public.activity to authenticated;
create policy "members see the feed" on public.activity for select to authenticated using (public.is_member(community_id));

grant select, insert, delete on public.blocks to authenticated;
create policy "my blocks" on public.blocks for select to authenticated using (blocker = auth.uid());
create policy "block someone" on public.blocks for insert to authenticated with check (blocker = auth.uid());
create policy "unblock" on public.blocks for delete to authenticated using (blocker = auth.uid());

grant select on public.reports to authenticated;
create policy "my reports, or reports moderators handle" on public.reports for select to authenticated
  using (reporter = auth.uid() or (public.is_member(community_id) and public.my_rank(community_id) >= 2));

grant select on public.moderation_actions to authenticated;
create policy "moderators see actions" on public.moderation_actions for select to authenticated
  using (public.is_member(community_id) and public.my_rank(community_id) >= 2);

-- platform_admins: no policies → nobody reads or writes it through the app.

-- ───────────────────────── New account → profile rows ─────────────────────────
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 40), ''), 'New member'));
  insert into public.profile_private (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ───────────────────────── Actions (each checks the caller) ─────────────────────────
create function public.notify_members(cid uuid, msg text, link text default null, skip uuid default null)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications (user_id, text, href)
  select user_id, msg, link from public.memberships where community_id = cid and user_id is distinct from skip
$$;
revoke execute on function public.notify_members(uuid, text, text, uuid) from public, anon, authenticated;

create function public.create_community(p_name text, p_type public.community_type default 'Family', p_description text default null, p_city text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  if (select count(*) from public.communities where created_by = auth.uid() and created_at > now() - interval '1 day') >= 5
    then raise exception 'Daily limit reached: 5 new communities a day. Please try tomorrow.'; end if;
  insert into public.communities (name, type, description, city, created_by) values (trim(p_name), p_type, p_description, nullif(p_city, ''), auth.uid()) returning id into cid;
  insert into public.memberships (community_id, user_id, role) values (cid, auth.uid(), 'owner');
  insert into public.activity (community_id, text) values (cid, 'The community was created.');
  return cid;
end $$;

-- Returns the plain token ONCE; only its hash is kept.
create function public.create_invite(p_community uuid, p_days int default 7, p_max_uses int default 25)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare tok text;
begin
  if not public.is_member(p_community) or public.my_rank(p_community) < 2 then raise exception 'Only moderators and above can invite.'; end if;
  tok := encode(gen_random_bytes(12), 'hex');
  insert into public.invite_links (community_id, token_hash, created_by, expires_at, max_uses)
  values (p_community, encode(digest(tok, 'sha256'), 'hex'), auth.uid(), now() + make_interval(days => least(greatest(p_days, 1), 30)), p_max_uses);
  return tok;
end $$;

create function public.request_to_join(p_token text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare l public.invite_links; rid uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  select * into l from public.invite_links where token_hash = encode(digest(p_token, 'sha256'), 'hex');
  if l.id is null or l.revoked or l.expires_at < now() or l.uses >= l.max_uses then raise exception 'This invite link is not valid any more.'; end if;
  if exists (select 1 from public.memberships where community_id = l.community_id and user_id = auth.uid()) then raise exception 'You are already a member.'; end if;
  insert into public.join_requests (community_id, user_id, invite_id) values (l.community_id, auth.uid(), l.id)
  on conflict (community_id, user_id) where status = 'pending' do nothing returning id into rid;
  if rid is null then raise exception 'Your request is already waiting.'; end if;
  update public.invite_links set uses = uses + 1 where id = l.id;
  insert into public.notifications (user_id, text, href)
  select user_id, 'Someone asked to join your community.', '/community/members/?id=' || l.community_id
  from public.memberships where community_id = l.community_id and public.role_rank(role) >= 2;
  return rid;
end $$;

create function public.decide_request(p_request uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r public.join_requests;
begin
  select * into r from public.join_requests where id = p_request and status = 'pending';
  if r.id is null then raise exception 'No such request.'; end if;
  if not public.is_member(r.community_id) or public.my_rank(r.community_id) < 2 then raise exception 'Only moderators and above can approve.'; end if;
  update public.join_requests set status = case when p_approve then 'approved'::public.request_status else 'declined' end, decided_by = auth.uid() where id = r.id;
  if p_approve then
    insert into public.memberships (community_id, user_id, role) values (r.community_id, r.user_id, 'member') on conflict do nothing;
    insert into public.notifications (user_id, text, href) values (r.user_id, 'Welcome! Your request was approved.', '/community/?id=' || r.community_id);
  else
    insert into public.notifications (user_id, text) values (r.user_id, 'Your request to join was not approved.');
  end if;
end $$;

-- You may change someone's role only if you are admin+ and above them; you can't give a role at or above your own.
create function public.set_role(p_community uuid, p_user uuid, p_role public.member_role)
returns void language plpgsql security definer set search_path = public as $$
declare target public.member_role; mine int := public.my_rank(p_community);
begin
  select role into target from public.memberships where community_id = p_community and user_id = p_user;
  if target is null then raise exception 'That person is not a member.'; end if;
  if not public.is_member(p_community) or mine < 3 or mine <= public.role_rank(target) or public.role_rank(p_role) >= mine
    then raise exception 'You cannot change this role.'; end if;
  update public.memberships set role = p_role where community_id = p_community and user_id = p_user;
end $$;

create function public.remove_member(p_community uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare target public.member_role; mine int := public.my_rank(p_community);
begin
  select role into target from public.memberships where community_id = p_community and user_id = p_user;
  if target is null then raise exception 'That person is not a member.'; end if;
  if p_user = auth.uid() then raise exception 'Use leave_community to leave.'; end if;
  if not public.is_member(p_community) or mine < 2 or mine <= public.role_rank(target) then raise exception 'You cannot remove this person.'; end if;
  delete from public.memberships where community_id = p_community and user_id = p_user;
end $$;

create function public.leave_community(p_community uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if (select role from public.memberships where community_id = p_community and user_id = auth.uid()) = 'owner'
     and (select count(*) from public.memberships where community_id = p_community and role = 'owner') <= 1
    then raise exception 'You are the last owner. Make someone else an owner first.'; end if;
  delete from public.memberships where community_id = p_community and user_id = auth.uid();
end $$;

create function public.create_event(p_community uuid, p_kind public.celebration_kind, p_title text, p_date date, p_dream text, p_goal int,
  p_for uuid default null, p_surprise boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare eid uuid; who text;
begin
  if not public.is_member(p_community) then raise exception 'Only members can add a celebration.'; end if;
  if p_for is not null and not exists (select 1 from public.memberships where community_id = p_community and user_id = p_for)
    then raise exception 'The celebration must be for a member of this community.'; end if;
  if p_surprise and (p_for is null or p_for = auth.uid()) then raise exception 'A surprise needs someone else to surprise.'; end if;
  if (select count(*) from public.events where created_by = auth.uid() and created_at > now() - interval '1 day') >= 10
    then raise exception 'Daily limit reached: 10 new celebrations a day. Please try tomorrow.'; end if;
  insert into public.events (community_id, kind, title, event_date, dream, goal, created_by, for_person, surprise)
  values (p_community, p_kind, trim(p_title), p_date, trim(p_dream), p_goal, auth.uid(), p_for, coalesce(p_surprise, false)) returning id into eid;
  select display_name into who from public.profiles where id = auth.uid();
  -- A surprise is never announced to the person it is for.
  insert into public.notifications (user_id, text, href)
  select user_id, who || ' added a new celebration: ' || trim(p_title), '/event/?id=' || eid
  from public.memberships where community_id = p_community and user_id <> auth.uid() and not (p_surprise and user_id = p_for);
  if not coalesce(p_surprise, false) then
    insert into public.activity (community_id, event_id, text) values (p_community, eid, who || ' added ' || trim(p_title) || '.');
  end if;
  return eid;
end $$;

-- The organiser reveals a surprise: the person it is for can now see it.
create function public.reveal_surprise(p_event uuid)
returns void language plpgsql security definer set search_path = public as $$
declare e public.events;
begin
  select * into e from public.events where id = p_event;
  if e.id is null or not public.is_organiser(p_event) then raise exception 'Only the organiser can reveal the surprise.'; end if;
  if not e.surprise or e.revealed_at is not null then return; end if;
  update public.events set revealed_at = now() where id = p_event;
  insert into public.notifications (user_id, text, href) values (e.for_person, '🎁 Surprise! Your family planned ' || e.title || ' for you.', '/event/?id=' || p_event);
  insert into public.activity (community_id, event_id, text) values (e.community_id, p_event, 'The surprise ' || e.title || ' was revealed. 🎁');
end $$;

-- Payment details are not allowed in messages (DILO never handles money).


-- "I gave · मैंने दिया": records that someone gave (no amount). Organisers are told.
create function public.record_contribution(p_event uuid, p_wish uuid default null, p_message text default null, p_anonymous boolean default false,
  p_photo_path text default null, p_show_photo boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare e public.events; cid uuid; who text; wt text;
begin
  select * into e from public.events where id = p_event and not removed;
  if e.id is null or not public.can_see_event(p_event) then raise exception 'Only members can say "I gave".'; end if;
  if p_wish is not null then
    select title into wt from public.wishes where id = p_wish and event_id = p_event and fulfilled_at is null;
    if wt is null then raise exception 'That wish is not open on this celebration.'; end if;
  end if;
  if public.has_payment_details(p_message) then raise exception 'Please don''t share UPI IDs, account numbers or payment details here.'; end if;
  if (select count(*) from public.contributions where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20
    then raise exception 'Daily limit reached: 20 "I gave" records a day. Please try tomorrow.'; end if;
  if p_photo_path is not null and p_photo_path !~ ('^' || auth.uid()::text || '/') then raise exception 'You can only use your own photo.'; end if;
  insert into public.contributions (event_id, user_id, wish_id, message, anonymous, photo_path, show_photo)
  values (p_event, auth.uid(), p_wish, nullif(trim(p_message), ''), coalesce(p_anonymous, false),
          case when coalesce(p_anonymous, false) then null else p_photo_path end,
          coalesce(p_show_photo, false) and not coalesce(p_anonymous, false)) returning id into cid;
  select case when coalesce(p_anonymous, false) then 'Someone' else display_name end into who from public.profiles where id = auth.uid();
  insert into public.notifications (user_id, text, href)
  select distinct x.u, who || ' said "I gave" for ' || coalesce('"' || wt || '"', e.title) || ' 💛', '/event/?id=' || p_event
  from (select e.created_by as u union select user_id from public.memberships where community_id = e.community_id and public.role_rank(role) >= 3) x
  where x.u <> auth.uid() and not (e.surprise and e.revealed_at is null and x.u = e.for_person);
  return cid;
end $$;

-- The organiser marks a wish as come true (or undoes it). The wish person gets their thank-you card;
-- when every wish has come true, the whole community is told once.
create function public.set_wish_fulfilled(p_wish uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
declare w public.wishes; e public.events; rcp uuid; hidden boolean;
begin
  select * into w from public.wishes where id = p_wish;
  if w.id is null or not public.is_organiser(w.event_id) then raise exception 'Only the organiser can mark a wish as come true.'; end if;
  select * into e from public.events where id = w.event_id;
  if p_on = (w.fulfilled_at is not null) then return; end if;
  update public.wishes set fulfilled_at = case when p_on then now() end where id = p_wish;
  if not p_on then return; end if;
  rcp := coalesce(e.for_person, e.created_by);
  hidden := e.surprise and e.revealed_at is null;
  if not hidden then
    insert into public.notifications (user_id, text, href)
    values (rcp, '💌 "' || w.title || '" came true! Your thank-you card for everyone who gave is ready.', '/thanks/?wish=' || p_wish);
  end if;
  if rcp <> auth.uid() then
    insert into public.notifications (user_id, text, href) values (auth.uid(),
      case when hidden then 'The thank-you card for "' || w.title || '" will be ready when the surprise is revealed.'
           else 'The thank-you card for "' || w.title || '" was sent to the wish person.' end, '/event/?id=' || e.id);
  end if;
  if e.celebrated_at is null and not exists (select 1 from public.wishes where event_id = e.id and fulfilled_at is null) then
    update public.events set celebrated_at = now() where id = e.id;
    insert into public.notifications (user_id, text, href)
    select user_id, '🎉 Every wish for ' || e.title || ' came true! DILO की ओर से बधाई — आप सबने मिलकर सपना सच किया।', '/event/?id=' || e.id
    from public.memberships where community_id = e.community_id and not (hidden and user_id = e.for_person);
    if not hidden then
      insert into public.activity (community_id, event_id, text) values (e.community_id, e.id, '🎉 Every wish for ' || e.title || ' came true!');
    end if;
  end if;
end $$;

-- The thank-you card: only for the wish person. Givers of that wish (or general givers if none), one per person.
-- Anonymous givers appear as "A well-wisher"; a photo appears only if the giver ticked show_photo.
create function public.thank_card(p_wish uuid)
returns table (giver_key text, name text, photo_path text, giver uuid)
language plpgsql stable security definer set search_path = public as $$
declare w public.wishes; e public.events; specific boolean;
begin
  select * into w from public.wishes where id = p_wish and fulfilled_at is not null;
  if w.id is null then return; end if;
  select * into e from public.events where id = w.event_id;
  if not public.can_see_event(e.id) or coalesce(e.for_person, e.created_by) <> auth.uid() then return; end if;
  specific := exists (select 1 from public.contributions c where c.wish_id = p_wish);
  return query
    select distinct on (c.user_id)
           case when c.anonymous then 'anon-' || c.id::text else c.user_id::text end,
           case when c.anonymous then 'A well-wisher' else p.display_name end,
           case when c.show_photo and not c.anonymous then coalesce(c.photo_path, p.avatar_path) end,
           case when c.anonymous then null else c.user_id end
    from public.contributions c join public.profiles p on p.id = c.user_id
    where c.event_id = e.id and (case when specific then c.wish_id = p_wish else c.wish_id is null end)
    order by c.user_id, c.show_photo desc, c.created_at;
end $$;

-- My memory wall: every wish that came true for me (cards I can open again).
create function public.my_thank_cards()
returns table (wish_id uuid, wish_title text, event_id uuid, event_title text, kind public.celebration_kind, fulfilled_at timestamptz)
language sql stable security definer set search_path = public as $$
  select w.id, w.title, e.id, e.title, e.kind, w.fulfilled_at
  from public.wishes w join public.events e on e.id = w.event_id
  where w.fulfilled_at is not null and coalesce(e.for_person, e.created_by) = auth.uid() and public.can_see_event(e.id)
  order by w.fulfilled_at desc
$$;

create function public.confirm_contribution(p_contribution uuid)
returns void language plpgsql security definer set search_path = public as $$
declare c public.contributions;
begin
  select * into c from public.contributions where id = p_contribution;
  if c.id is null or not public.is_organiser(c.event_id) then raise exception 'Only the organiser can confirm.'; end if;
  update public.contributions set status = 'confirmed', confirmed_by = auth.uid() where id = c.id;
  insert into public.notifications (user_id, text, href) values (c.user_id, 'The organiser confirmed that you gave. Thank you! 💛', '/event/?id=' || c.event_id);
end $$;

-- What members see: anonymous names are hidden from everyone except the giver and the organiser;
-- messages from people you blocked are hidden.
create function public.contributions_for(p_event uuid)
returns table (id uuid, shown_name text, is_mine boolean, wish_id uuid, message text, anonymous boolean, status public.contribution_status, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id,
         case when c.anonymous and c.user_id <> auth.uid() and not public.is_organiser(c.event_id) then 'Anonymous' else p.display_name end,
         c.user_id = auth.uid(), c.wish_id,
         case when exists (select 1 from public.blocks b where b.blocker = auth.uid() and b.blocked = c.user_id) then null else c.message end,
         c.anonymous, c.status, c.created_at
  from public.contributions c join public.profiles p on p.id = c.user_id
  where c.event_id = p_event and public.can_see_event(p_event)
  order by c.created_at desc
$$;

-- Birthdays today of people in my communities who chose to share them (day + month only).
create function public.todays_birthdays()
returns table (user_id uuid, display_name text)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name
  from public.profile_private pp join public.profiles p on p.id = pp.id
  where pp.share_birthday and p.id <> auth.uid() and public.shares_community(p.id)
    and ((pp.birthday_day = extract(day from now() at time zone 'Asia/Kolkata') and pp.birthday_month = extract(month from now() at time zone 'Asia/Kolkata'))
      or (pp.birthday_day = 29 and pp.birthday_month = 2 and extract(month from now() at time zone 'Asia/Kolkata') = 2 and extract(day from now() at time zone 'Asia/Kolkata') = 28
          and extract(day from (date_trunc('year', now() at time zone 'Asia/Kolkata') + interval '1 month 28 days')) <> 29))
$$;

create function public.report_content(p_community uuid, p_target_type text, p_target uuid, p_summary text, p_reason public.report_reason, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_member(p_community) then raise exception 'Only members can report.'; end if;
  if (select count(*) from public.reports where reporter = auth.uid() and created_at > now() - interval '1 day') >= 20
    then raise exception 'Daily limit reached for reports. Please try tomorrow.'; end if;
  insert into public.reports (community_id, reporter, target_type, target_id, summary, reason, note)
  values (p_community, auth.uid(), p_target_type, p_target, p_summary, p_reason, p_note) returning id into rid;
  insert into public.notifications (user_id, text, href)
  select user_id, 'A new report needs a look.', '/moderation/' from public.memberships where community_id = p_community and public.role_rank(role) >= 2;
  return rid;
end $$;

-- DILO staff: totals only. No names, no messages, no private content.
create function public.admin_stats()
returns table (communities bigint, members bigint, celebrations bigint, dreams_came_true bigint, open_reports bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query select (select count(*) from public.communities), (select count(*) from public.memberships),
    (select count(*) from public.events where not removed), (select count(*) from public.events where celebrated_at is not null),
    (select count(*) from public.reports where status = 'open');
end $$;

-- DILO staff: what each city needs (for planning vendors). Counts only: no names, titles, dreams or amounts.
create function public.admin_city_demand()
returns table (city text, communities bigint, members bigint, weddings bigint, engagements bigint, birthdays bigint, anniversaries bigint, next_90_days bigint)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query
    with g as (select id, coalesce(city, 'unset') as city from public.communities),
    m as (select g.city, count(*) as n from public.memberships x join g on g.id = x.community_id group by g.city),
    e as (select g.city,
            count(*) filter (where v.kind = 'wedding') as w, count(*) filter (where v.kind = 'engagement') as en,
            count(*) filter (where v.kind = 'birthday') as b, count(*) filter (where v.kind = 'anniversary') as an,
            count(*) filter (where v.event_date between current_date and current_date + 90) as soon
          from public.events v join g on g.id = v.community_id where not v.removed group by g.city)
    select g.city, count(*), coalesce(max(m.n), 0), coalesce(max(e.w), 0), coalesce(max(e.en), 0),
           coalesce(max(e.b), 0), coalesce(max(e.an), 0), coalesce(max(e.soon), 0)
    from g left join m on m.city = g.city left join e on e.city = g.city
    group by g.city order by 2 desc;
end $$;

create function public.set_suspended(p_community uuid, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  update public.communities set suspended = p_on where id = p_community;
  insert into public.moderation_actions (community_id, actor, action) values (p_community, auth.uid(), case when p_on then 'suspend' else 'unsuspend' end);
end $$;

-- Only signed-in people may call actions; visitors may call none of them.
revoke execute on all functions in schema public from public, anon;
-- On the live project this file runs AFTER 0003 (survey). Keep the survey's public gift counter working for visitors.
do $$ begin
  if to_regprocedure('public.survey_gifts_left()') is not null then
    grant execute on function public.survey_gifts_left() to anon, authenticated;
  end if;
end $$;
grant execute on function public.create_community, public.create_invite, public.request_to_join, public.decide_request,
  public.set_role, public.remove_member, public.leave_community, public.create_event, public.reveal_surprise, public.record_contribution,
  public.set_wish_fulfilled, public.thank_card, public.my_thank_cards,
  public.confirm_contribution, public.contributions_for, public.todays_birthdays, public.report_content,
  public.admin_stats, public.admin_city_demand, public.set_suspended to authenticated;
-- Helpers used inside policies must be callable by the signed-in role.
grant execute on function public.role_rank, public.my_rank, public.is_member, public.is_platform_admin,
  public.event_community, public.is_organiser, public.can_see_event, public.event_recipient, public.shares_community to authenticated;
