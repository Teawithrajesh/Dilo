-- Site visitors (0021): counts only, admins only. Runs after 10_security.sql (its people and tests.ok / tests.throws).
-- Throwaway local database only, never the real project.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set admin '''00000000-0000-0000-0000-000000000005'''
truncate tests.results;

-- A visitor (signed out): can be counted, can't read anything.
set role anon;
select public.record_visit(31);
select public.record_visit(null);
select tests.throws('select * from public.site_views', 'visitors: a visitor cannot read the page counts');
select tests.throws('select * from public.site_visitors', 'visitors: a visitor cannot read the visitor counts');
select tests.throws('select * from public.admin_visitors()', 'visitors: a visitor cannot open the admin numbers');
select tests.throws($$insert into public.site_views values (current_date, 999)$$, 'visitors: no direct writes');
reset role;
select tests.ok((select views = 2 from public.site_views where day = (now() at time zone 'Asia/Kolkata')::date), 'visitors: every page opened counts as a page view (India date)');
select tests.ok((select sum(n) = 1 from public.site_visitors where day = (now() at time zone 'Asia/Kolkata')::date), 'visitors: a browser counts once a day');

-- A signed-in customer: counted, can't read.
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select public.record_visit(2);
select tests.throws('select * from public.admin_visitors()', 'visitors: a customer cannot open the admin numbers');
select tests.throws('select * from public.site_views', 'visitors: a customer cannot read the counts');
select tests.throws($$update public.site_views set views = 0$$, 'visitors: a customer cannot change the counts');

-- The DILO admin: not counted, can read the numbers.
select set_config('request.jwt.claim.sub', :admin, false);
select public.record_visit(31);
select public.record_visit(null);
select tests.ok((select today_views = 3 and today_visitors = 2 from public.admin_visitors()), 'visitors: the admin is not counted; today = 2 visitors, 3 page views');
reset role;

-- Odd gaps are kept in range.
set role anon;
select public.record_visit(0);
select public.record_visit(5000);
reset role;
select tests.ok((select count(*) = 0 from public.site_visitors where gap < 1 or gap > 31), 'visitors: gaps stay between 1 and 31');

-- Each browser once per window: one browser on days T-10 (first ever), T-3 and T; another only on T-40.
truncate public.site_views, public.site_visitors;
insert into public.site_views (day, views) select (now() at time zone 'Asia/Kolkata')::date - d, 4 from unnest(array[0, 3, 10, 40]) d;
insert into public.site_visitors (day, gap, n) values
  ((now() at time zone 'Asia/Kolkata')::date - 10, 31, 1),
  ((now() at time zone 'Asia/Kolkata')::date - 3, 7, 1),
  ((now() at time zone 'Asia/Kolkata')::date, 3, 1),
  ((now() at time zone 'Asia/Kolkata')::date - 40, 31, 1);
set role authenticated;
select set_config('request.jwt.claim.sub', :admin, false);
select tests.ok((select today_visitors = 1 and week_visitors = 1 and month_visitors = 1 from public.admin_visitors()), 'visitors: a browser that came on 3 days is 1 visitor today, this week and this month');
select tests.ok((select today_views = 4 and week_views = 8 and month_views = 12 from public.admin_visitors()), 'visitors: page views add up per window; 40 days ago is outside 30 days');
select tests.ok((select since = (now() at time zone 'Asia/Kolkata')::date - 40 from public.admin_visitors()), 'visitors: shows the first day counted');
reset role;
-- A second browser: first ever 20 days ago, back today. 1 more visitor today, this week and this month (not 2 more).
insert into public.site_visitors (day, gap, n) values
  ((now() at time zone 'Asia/Kolkata')::date - 20, 31, 1),
  ((now() at time zone 'Asia/Kolkata')::date, 20, 1);
set role authenticated;
select set_config('request.jwt.claim.sub', :admin, false);
select tests.ok((select today_visitors = 2 and week_visitors = 2 and month_visitors = 2 from public.admin_visitors()), 'visitors: a browser back after 20 days is counted once in each window');
reset role;

-- The daily cap: inflated numbers at worst, never an error or a bigger table.
update public.site_views set views = 1000000 where day = (now() at time zone 'Asia/Kolkata')::date;
set role anon;
select public.record_visit(null);
reset role;
select tests.ok((select views = 1000000 from public.site_views where day = (now() at time zone 'Asia/Kolkata')::date), 'visitors: a day stops counting at 1,000,000');
select tests.ok((select count(*) <= 32 from public.site_visitors where day = (now() at time zone 'Asia/Kolkata')::date), 'visitors: at most 32 rows a day');
truncate public.site_views, public.site_visitors;

\echo
select format('%s passed, %s failed (site visitors 0021)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
