-- Admin dashboard (0009): only DILO admins can read; visitors and customers are refused. Runs after 30_*.sql.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;
\set priya '''00000000-0000-0000-0000-000000000001'''
\set admin '''00000000-0000-0000-0000-000000000005'''
truncate tests.results;

insert into public.feedback (rating, kind, message, name, contact, source) values (5, 'idea', 'Nice app', 'Reena', 'r@example.com', 'test');
insert into public.early_access (email, name, city, consent, consent_text_version) values ('e@example.com', 'Esha', 'Jaipur', true, 'v1');

-- Visitors: refused (no execute right at all).
set role anon;
select tests.throws('select * from public.admin_overview()', 'admin: a visitor cannot open the totals');
select tests.throws('select * from public.admin_feedback()', 'admin: a visitor cannot read feedback');
select tests.throws('select * from public.admin_early_access()', 'admin: a visitor cannot read the early-access list');
reset role;

-- A signed-in customer: refused.
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select tests.throws('select * from public.admin_overview()', 'admin: a customer cannot open the totals');
select tests.throws('select * from public.admin_feedback()', 'admin: a customer cannot read feedback');
select tests.throws('select * from public.admin_early_access()', 'admin: a customer cannot read the early-access list');
select tests.throws('select * from public.admin_survey()', 'admin: a customer cannot read the survey');
select tests.throws('select * from public.admin_invitations()', 'admin: a customer cannot list invitations');
select tests.throws('select count(*) from public.feedback', 'admin: customers still cannot read the feedback table');

-- The DILO admin: can read everything, read-only.
select set_config('request.jwt.claim.sub', :admin, false);
select tests.ok((select feedback >= 1 and early_access >= 1 and accounts >= 1 from public.admin_overview()), 'admin: totals include feedback, early access and accounts');
select tests.ok(exists (select 1 from public.admin_feedback() where message = 'Nice app' and contact = 'r@example.com'), 'admin: the admin reads feedback');
select tests.ok(exists (select 1 from public.admin_early_access() where email = 'e@example.com'), 'admin: the admin reads the early-access list');
select tests.ok((select count(*) from public.admin_survey()) >= 0, 'admin: the admin reads the survey');
select tests.ok((select count(*) from public.admin_invitations()) >= 0, 'admin: the admin lists invitations');
select tests.ok((select count(*) from public.admin_feedback(1)) = 1, 'admin: the list size is limited');
reset role;

\echo
select format('%s passed, %s failed (admin 0009)', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
