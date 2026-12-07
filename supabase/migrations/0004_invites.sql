-- Step 3a (7 Dec 2026): joining by invite link on the live app.
-- Adds: an optional note with a join request ("Priya's sister-in-law"), a safe preview of a link
-- (community name only), switching a link off, and the waiting requests with names for approvers.
-- Every function checks the caller. Run AFTER 0002.

alter table public.join_requests
  add column note text check (char_length(note) <= 120 and not public.has_payment_details(note));

-- What someone holding a link may see before joining: the community's name and type, and whether the link works.
-- Nothing else (no members, no celebrations). Tokens are 96-bit random, so they can't be guessed.
create function public.invite_info(p_token text)
returns table (community_id uuid, name text, type public.community_type, status text, is_member boolean, requested boolean)
language plpgsql stable security definer set search_path = public, extensions as $$
declare l public.invite_links; c public.communities;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{24}$' then return; end if;
  select * into l from public.invite_links where token_hash = encode(digest(p_token, 'sha256'), 'hex');
  if l.id is null then return; end if;
  select * into c from public.communities where id = l.community_id;
  if c.id is null or c.suspended then return; end if;
  return query select c.id, c.name, c.type,
    case when l.revoked then 'revoked' when l.expires_at < now() then 'expired' when l.uses >= l.max_uses then 'used-up' else 'ok' end,
    auth.uid() is not null and exists (select 1 from public.memberships m where m.community_id = c.id and m.user_id = auth.uid()),
    auth.uid() is not null and exists (select 1 from public.join_requests r where r.community_id = c.id and r.user_id = auth.uid() and r.status = 'pending');
end $$;

-- Same as before, plus an optional note, and a suspended community takes no new requests.
drop function public.request_to_join(text);
create function public.request_to_join(p_token text, p_note text default null)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare l public.invite_links; rid uuid; who text; cname text;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  select * into l from public.invite_links where token_hash = encode(digest(p_token, 'sha256'), 'hex');
  if l.id is null or l.revoked or l.expires_at < now() or l.uses >= l.max_uses
     or (select suspended from public.communities where id = l.community_id) then raise exception 'This invite link is not valid any more.'; end if;
  if exists (select 1 from public.memberships where community_id = l.community_id and user_id = auth.uid()) then raise exception 'You are already a member.'; end if;
  if char_length(trim(p_note)) > 120 then raise exception 'Please keep it under 120 characters.'; end if;
  if public.has_payment_details(p_note) then raise exception 'Please don''t share UPI IDs, account numbers or payment details here.'; end if;
  if (select count(*) from public.join_requests where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20
    then raise exception 'Daily limit reached: 20 join requests a day. Please try tomorrow.'; end if;
  insert into public.join_requests (community_id, user_id, invite_id, note) values (l.community_id, auth.uid(), l.id, nullif(trim(p_note), ''))
  on conflict (community_id, user_id) where status = 'pending' do nothing returning id into rid;
  if rid is null then raise exception 'Your request is already waiting.'; end if;
  update public.invite_links set uses = uses + 1 where id = l.id;
  select display_name into who from public.profiles where id = auth.uid();
  select name into cname from public.communities where id = l.community_id;
  insert into public.notifications (user_id, text, href)
  select user_id, left(coalesce(who, 'Someone') || ' asked to join ' || cname || '.', 300), '/community/members/?id=' || l.community_id
  from public.memberships where community_id = l.community_id and public.role_rank(role) >= 2;
  return rid;
end $$;

-- Switch a link off (moderators and above of that community).
create function public.revoke_invite(p_link uuid)
returns void language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select community_id into cid from public.invite_links where id = p_link;
  if cid is null or not public.is_member(cid) or public.my_rank(cid) < 2 then raise exception 'Only moderators and above can switch off a link.'; end if;
  update public.invite_links set revoked = true where id = p_link;
end $$;

-- Waiting requests with the person's name and note, for the people who approve. Nobody else.
create function public.pending_requests(p_community uuid)
returns table (request_id uuid, user_id uuid, display_name text, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_member(p_community) or public.my_rank(p_community) < 2 then return; end if;
  return query select r.id, r.user_id, p.display_name, r.note, r.created_at
    from public.join_requests r join public.profiles p on p.id = r.user_id
    where r.community_id = p_community and r.status = 'pending' order by r.created_at;
end $$;

-- New functions are callable by everyone by default in Postgres: lock them down, then open exactly what is needed.
revoke execute on function public.invite_info(text), public.request_to_join(text, text), public.revoke_invite(uuid), public.pending_requests(uuid) from public, anon;
grant execute on function public.invite_info(text) to anon, authenticated;
grant execute on function public.request_to_join(text, text), public.revoke_invite(uuid), public.pending_requests(uuid) to authenticated;
