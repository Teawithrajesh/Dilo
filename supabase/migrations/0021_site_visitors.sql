-- DILO site visitors (founder, 25 Dec 2026): how many people open dilowish.com, shown on the Admin page only.
-- Applied to the live project on 25 Dec 2026 with the founder's approval ("0021 migration Supabase mein laga do").
--
-- Counts only, nothing about who:
--   * site_views: one row per day (India time) with the number of pages opened.
--   * site_visitors: per day, how many browsers came for the first time that day, split by how many days had passed
--     since that browser's previous visit (1 … 30; 31 = 31 or more days, or never before). The browser keeps only the
--     date of its own last visit, in its own storage; the server never gets an id, IP address, name, page or device.
--     The gap lets the admin page count each browser once over "today", "7 days" and "30 days" (someone who comes on
--     3 days of a week is 1 visitor that week, not 3).
--   * DILO admins (signed in) are not counted: checked here, on the server. Bots are skipped by the browser code.
--   * Anyone can call record_visit (it's the website's counter), so the worst case is inflated numbers: the tables
--     cannot grow (at most 32 rows a day) and each day stops counting at 1,000,000.
-- Run AFTER 0002 (is_platform_admin).

create table public.site_views (
  day date primary key,
  views int not null default 0 check (views between 0 and 1000000)
);
create table public.site_visitors (
  day date not null,
  gap smallint not null check (gap between 1 and 31),
  n int not null default 0 check (n between 0 and 1000000),
  primary key (day, gap)
);
alter table public.site_views enable row level security;
alter table public.site_visitors enable row level security;
revoke all on public.site_views, public.site_visitors from anon, authenticated;

-- One page opened on the website. p_gap: only on the browser's first page of the day, the days since its previous
-- visit (31 = long ago or never); null on its other pages that day.
create function public.record_visit(p_gap int default null)
returns void language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if public.is_platform_admin() then return; end if;
  insert into public.site_views as v (day, views) values (today, 1)
    on conflict (day) do update set views = v.views + 1 where v.views < 1000000;
  if p_gap is not null then
    insert into public.site_visitors as s (day, gap, n) values (today, least(greatest(p_gap, 1), 31), 1)
      on conflict (day, gap) do update set n = s.n + 1 where s.n < 1000000;
  end if;
end $$;
revoke execute on function public.record_visit(int) from public;
grant execute on function public.record_visit(int) to anon, authenticated;

-- For the Admin page: visitors and page views today, in the last 7 days and in the last 30 days (India time),
-- and the first day counted.
create function public.admin_visitors()
returns table (today_visitors bigint, today_views bigint, week_visitors bigint, week_views bigint,
  month_visitors bigint, month_views bigint, since date)
language plpgsql stable security definer set search_path = public as $$
declare t date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not public.is_platform_admin() then raise exception 'Not allowed.'; end if;
  -- A first visit on day d (previous visit g days earlier) is that browser's first in a window starting on day w
  -- exactly when its previous visit was before w: d - g < w, i.e. g > d - w.
  return query select
    (select coalesce(sum(s.n), 0) from public.site_visitors s where s.day = t)::bigint,
    (select coalesce(sum(v.views), 0) from public.site_views v where v.day = t)::bigint,
    (select coalesce(sum(s.n), 0) from public.site_visitors s where s.day between t - 6 and t and s.gap > s.day - (t - 6))::bigint,
    (select coalesce(sum(v.views), 0) from public.site_views v where v.day between t - 6 and t)::bigint,
    (select coalesce(sum(s.n), 0) from public.site_visitors s where s.day between t - 29 and t and s.gap > s.day - (t - 29))::bigint,
    (select coalesce(sum(v.views), 0) from public.site_views v where v.day between t - 29 and t)::bigint,
    (select min(v.day) from public.site_views v);
end $$;
revoke execute on function public.admin_visitors() from public, anon;
grant execute on function public.admin_visitors() to authenticated;
