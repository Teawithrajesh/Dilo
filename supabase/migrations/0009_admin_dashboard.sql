-- 0009: the live Admin dashboard (founder, 10 Dec 2026: "Haan, admin dashboard bana do").
-- Read-only functions for DILO admins (people in platform_admins). Each one checks is_platform_admin() first and
-- refuses everyone else. Nothing here changes or deletes data. Tables stay as they are (insert-only for visitors).
-- Visitors (anon) may call none of these.

-- One row of totals.
create function public.admin_overview()
returns table (accounts bigint, communities bigint, members bigint, celebrations bigint, invitations bigint,
  invitations_published bigint, rsvps bigint, feedback bigint, early_access bigint, survey bigint, open_reports bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query select
    (select count(*) from auth.users),
    (select count(*) from public.communities),
    (select count(*) from public.memberships),
    (select count(*) from public.events where not removed),
    (select count(*) from public.invitations),
    (select count(*) from public.invitations where published_at is not null),
    (select count(*) from public.invitation_rsvps),
    (select count(*) from public.feedback),
    (select count(*) from public.early_access),
    (select count(*) from public.survey_responses),
    (select count(*) from public.reports where status = 'open');
end $$;

-- Newest feedback first.
create function public.admin_feedback(p_limit int default 200)
returns table (id bigint, created_at timestamptz, rating smallint, kind text, message text, name text, contact text, source text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query select f.id, f.created_at, f.rating, f.kind, f.message, f.name, f.contact, f.source
    from public.feedback f order by f.created_at desc limit least(greatest(coalesce(p_limit, 200), 1), 500);
end $$;

-- The early-access list, newest first.
create function public.admin_early_access(p_limit int default 200)
returns table (id bigint, created_at timestamptz, email text, name text, city text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query select e.id, e.created_at, e.email, e.name, e.city
    from public.early_access e order by e.created_at desc limit least(greatest(coalesce(p_limit, 200), 1), 500);
end $$;

-- Survey answers, newest first.
create function public.admin_survey(p_limit int default 200)
returns table (id bigint, created_at timestamptz, name text, city text, had_group_gift text, occasions text[], pain smallint,
  would_use text, money_way text, comment text, wants_gift boolean, contact text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query select s.id, s.created_at, s.name, s.city, s.had_group_gift, s.occasions::text[], s.pain,
      s.would_use, s.money_way, s.comment, s.wants_gift, s.contact
    from public.survey_responses s order by s.created_at desc limit least(greatest(coalesce(p_limit, 200), 1), 500);
end $$;

-- Invitations: who made it (display name), design, package, published or not, number of replies. No content.
create function public.admin_invitations(p_limit int default 200)
returns table (id uuid, created_at timestamptz, owner_name text, template_id text, package_id text, published boolean, slug text, replies bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  return query select i.id, i.created_at, coalesce(p.display_name, '—'), i.template_id, i.package_id,
      i.published_at is not null, i.slug, (select count(*) from public.invitation_rsvps r where r.invitation_id = i.id)
    from public.invitations i left join public.profiles p on p.id = i.owner_id
    order by i.created_at desc limit least(greatest(coalesce(p_limit, 200), 1), 500);
end $$;

revoke execute on function public.admin_overview(), public.admin_feedback(int), public.admin_early_access(int),
  public.admin_survey(int), public.admin_invitations(int) from public, anon;
grant execute on function public.admin_overview(), public.admin_feedback(int), public.admin_early_access(int),
  public.admin_survey(int), public.admin_invitations(int) to authenticated;
