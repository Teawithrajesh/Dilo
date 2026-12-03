-- DILO database security tests. Run: npm run test:db  (local throwaway Postgres, never the real project)
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = notice;

create schema tests;
grant usage on schema tests to anon, authenticated;
create table tests.results (n serial, name text, ok boolean);
grant insert, select on tests.results to anon, authenticated;
grant usage on sequence tests.results_n_seq to anon, authenticated;
create function tests.ok(cond boolean, name text) returns void language plpgsql as $$
begin
  insert into tests.results (name, ok) values (name, coalesce(cond, false));
  if not coalesce(cond, false) then raise exception 'FAIL: %', name; end if;
  raise notice 'PASS: %', name;
end $$;
create function tests.throws(q text, name text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    perform tests.ok(true, name || '  [' || left(sqlerrm, 60) || ']');
    return;
  end;
  perform tests.ok(false, name || '  (it did NOT fail)');
end $$;
grant execute on all functions in schema tests to anon, authenticated;

-- People (as the database owner, like Supabase Auth would)
insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000001', '{"display_name":"Priya"}'),
  ('00000000-0000-0000-0000-000000000002', '{"display_name":"Amit"}'),
  ('00000000-0000-0000-0000-000000000003', '{"display_name":"Neha"}'),
  ('00000000-0000-0000-0000-000000000004', '{"display_name":"Ravi"}'),
  ('00000000-0000-0000-0000-000000000005', '{"display_name":"DILO Admin"}');
insert into public.platform_admins values ('00000000-0000-0000-0000-000000000005');
\set priya '''00000000-0000-0000-0000-000000000001'''
\set amit  '''00000000-0000-0000-0000-000000000002'''
\set neha  '''00000000-0000-0000-0000-000000000003'''
\set ravi  '''00000000-0000-0000-0000-000000000004'''
\set admin '''00000000-0000-0000-0000-000000000005'''
select tests.ok((select count(*) from public.profiles) = 5 and (select count(*) from public.profile_private) = 5, 'a new account gets its profile rows');

-- ── 1. Visitors who are not signed in get nothing ──
set role anon;
select tests.throws('select * from public.' || t, 'anon cannot read ' || t)
  from unnest(array['profiles','profile_private','platform_admins','communities','memberships','invite_links','join_requests',
                    'events','wishes','contributions','notifications','activity','blocks','reports','moderation_actions']) t;
select tests.throws($$select public.create_community('x')$$, 'anon cannot call actions');
select tests.throws($$select public.admin_stats()$$, 'anon cannot call admin_stats');
select tests.throws($$select * from public.admin_city_demand()$$, 'anon cannot call admin_city_demand');
select tests.throws($$insert into public.communities (name, created_by) values ('x', gen_random_uuid())$$, 'anon cannot insert a community');
reset role;

-- ── 2. Build a family as real users would ──
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select public.create_community('Sharma Family', 'Family', null, 'jaipur') as cid \gset
select tests.throws($$select public.create_community('Bad City', 'Family', null, 'Jaipur; drop')$$, 'a city must be a plain id from the list');
select tests.ok(public.my_rank(:'cid') = 4, 'the creator is the owner');
select public.create_invite(:'cid') as tok \gset
select tests.ok((select count(*) from public.invite_links where token_hash = :'tok') = 0, 'the invite token itself is not stored (only its hash)');

select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.communities) = 0, 'before joining, Amit sees no community');
select public.request_to_join(:'tok');
select tests.throws(format($$select public.request_to_join(%L)$$, :'tok'), 'a second request while one is waiting is refused');
select set_config('request.jwt.claim.sub', :neha, false);
select public.request_to_join(:'tok');
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.throws($$select public.request_to_join('wrong-token')$$, 'a wrong invite token is refused');

select set_config('request.jwt.claim.sub', :priya, false);
select public.decide_request(id, true) from public.join_requests where status = 'pending';
select public.set_role(:'cid', :amit, 'moderator');
select tests.ok((select count(*) from public.memberships where community_id = :'cid') = 3, 'approved members are in');

-- ── 3. An outsider sees nothing private ──
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.ok((select count(*) from public.communities) = 0, 'outsider: 0 communities');
select tests.ok((select count(*) from public.memberships) = 0, 'outsider: 0 memberships');
select tests.ok((select count(*) from public.profiles) = 1, 'outsider: sees only his own profile');
select tests.ok((select count(*) from public.profile_private) = 1, 'outsider: sees only his own private row');
select tests.ok((select count(*) from public.invite_links) = 0, 'outsider: 0 invite links');

-- ── 4. Members can't give themselves power ──
select set_config('request.jwt.claim.sub', :neha, false);
select tests.throws(format($$select public.set_role(%L, %L, 'owner')$$, :'cid', :neha), 'a member cannot make herself owner');
select tests.throws(format($$select public.remove_member(%L, %L)$$, :'cid', :amit), 'a member cannot remove a moderator');
select tests.throws(format($$select public.create_invite(%L)$$, :'cid'), 'a member cannot create invite links');
select tests.throws(format($$insert into public.memberships (community_id, user_id, role) values (%L, %L, 'owner')$$, :'cid', :ravi), 'nobody can add members directly');
select tests.throws(format($$update public.memberships set role = 'owner' where user_id = %L$$, :neha), 'nobody can change a role directly');
update public.communities set name = 'Hacked' where id = :'cid';
select tests.ok((select name from public.communities where id = :'cid') = 'Sharma Family', 'a member cannot rename the community');

select set_config('request.jwt.claim.sub', :amit, false);
select tests.throws(format($$select public.remove_member(%L, %L)$$, :'cid', :priya), 'a moderator cannot remove the owner');
select tests.throws(format($$select public.set_role(%L, %L, 'admin')$$, :'cid', :neha), 'a moderator cannot change roles');
select set_config('request.jwt.claim.sub', :priya, false);
select tests.throws(format($$select public.leave_community(%L)$$, :'cid'), 'the last owner cannot leave');

-- ── 5. Celebrations, wishes and records ──
select public.create_event(:'cid', 'birthday', 'Dadi''s 75th', '2027-01-09', 'Reading glasses and lunch', 5000) as eid \gset
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.notifications where text like '%Dadi''s 75th%') = 1, 'members are told about a new celebration');
select tests.throws(format($$insert into public.wishes (event_id, title, cost) values (%L, 'x', 100)$$, :'eid'), 'a non-organiser cannot add a wish');
select set_config('request.jwt.claim.sub', :priya, false);
insert into public.wishes (event_id, title, cost) values (:'eid', 'Reading glasses', 3000);
select tests.ok((select count(*) from public.wishes where event_id = :'eid') = 1, 'the organiser can add a wish');

select set_config('request.jwt.claim.sub', :neha, false);
select public.record_contribution(:'eid', 3000, null, 'With love', true) as neha_c \gset
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select shown_name from public.contributions_for(:'eid') limit 1) = 'Anonymous', 'others see an anonymous record as Anonymous');
select tests.ok((select count(*) from public.contributions) = 0, 'members cannot read other people''s raw records');
select tests.throws(format($$select public.confirm_contribution(%L)$$, :'neha_c'), 'a non-organiser cannot confirm');
delete from public.contributions where id = :'neha_c';
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select shown_name from public.contributions_for(:'eid') limit 1) = 'Neha', 'the organiser sees who gave, to say thank you');
select tests.ok((select count(*) from public.contributions_for(:'eid')) = 1, 'someone else cannot delete my record');
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.ok((select count(*) from public.contributions_for(:'eid')) = 0, 'an outsider sees no records');
select tests.throws(format($$select public.record_contribution(%L, 100)$$, :'eid'), 'an outsider cannot record');

-- goal reached once → everyone told once
select set_config('request.jwt.claim.sub', :amit, false);
select public.record_contribution(:'eid', 2000);
select public.record_contribution(:'eid', 500);
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.notifications where text like '%reached its goal%') = 1, 'goal reached: each member told exactly once');
select tests.ok((select href from public.notifications where text like '%reached its goal%') = '/event/?id=' || :'eid', 'the goal notice opens the celebration');
select set_config('request.jwt.claim.sub', :priya, false);
select public.confirm_contribution(:'neha_c');
select tests.ok((select status from public.contributions_for(:'eid') c where c.id = :'neha_c') = 'confirmed', 'the organiser can confirm');

-- ── 6. Birthdays are private unless shared ──
select set_config('request.jwt.claim.sub', :neha, false);
update public.profile_private set birthday_day = extract(day from now() at time zone 'Asia/Kolkata'), birthday_month = extract(month from now() at time zone 'Asia/Kolkata'), share_birthday = false where id = auth.uid();
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select count(*) from public.todays_birthdays()) = 0, 'not shared: nobody is told');
select tests.ok((select count(*) from public.profile_private where id = :neha) = 0, 'nobody can read someone else''s birthday');
select set_config('request.jwt.claim.sub', :neha, false);
update public.profile_private set share_birthday = true where id = auth.uid();
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select display_name from public.todays_birthdays()) = 'Neha', 'shared: people in her community are told');
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.ok((select count(*) from public.todays_birthdays()) = 0, 'shared: an outsider is not told');
select tests.throws(format($$update public.profile_private set birthday_day = 31, birthday_month = 2 where id = %L$$, :ravi), 'a date that does not exist is refused');

-- ── 7. Notifications, blocks, reports ──
select set_config('request.jwt.claim.sub', :amit, false);
update public.notifications set read = true where user_id = :neha;
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.notifications where not read) > 0, 'nobody can mark someone else''s notifications read');
insert into public.blocks (blocker, blocked) values (auth.uid(), :amit);
select tests.throws(format($$insert into public.blocks (blocker, blocked) values (%L, %L)$$, :amit, :neha), 'nobody can block on someone else''s behalf');
select public.report_content(:'cid', 'event', :'eid', 'A celebration', 'spam');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.reports) = 1, 'moderators see reports in their community');
select tests.ok((select count(*) from public.blocks) = 0, 'blocks are private to the blocker');
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.ok((select count(*) from public.reports) = 0, 'outsiders see no reports');

-- ── 8. DILO staff: totals only, never private content ──
select tests.throws($$select * from public.admin_stats()$$, 'a normal user cannot see admin totals');
select tests.throws($$select * from public.admin_city_demand()$$, 'a normal user cannot see city demand');
select set_config('request.jwt.claim.sub', :admin, false);
select tests.ok((select communities from public.admin_stats()) = 1, 'the admin sees totals');
select tests.ok((select communities = 1 and birthdays = 1 and weddings = 0 from public.admin_city_demand() where city = 'jaipur'), 'the admin sees what each city needs (counts only)');
select tests.ok((select count(*) from public.communities) = 0 and (select count(*) from public.events) = 0, 'the admin cannot open private communities');
select public.set_suspended(:'cid', true);
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.events) = 0, 'a paused community is hidden from its members (nothing deleted)');
select set_config('request.jwt.claim.sub', :admin, false);
select public.set_suspended(:'cid', false);
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.events) = 1, 'unpaused: back as it was');

-- ── 10. Survey: visitors can only add answers and see one number ──
set role anon;
select tests.ok(public.survey_gifts_left() = 100, 'survey: 100 gifts left at the start');
insert into public.survey_responses (had_group_gift, occasions, problems, pain, would_use, city, wants_gift, contact)
  values ('1-2', array['birthday','wedding'], array['collecting'], 3, 'yes', 'jaipur', true, '9812345610');
insert into public.survey_responses (had_group_gift, would_use, hard_times) values ('no', 'maybe', 'late');
select tests.ok(public.survey_gifts_left() = 99, 'survey: only gift requests count towards the 100');
select tests.throws($$select * from public.survey_responses$$, 'survey: visitors cannot read answers');
select tests.throws($$update public.survey_responses set name = 'x'$$, 'survey: visitors cannot change answers');
select tests.throws($$delete from public.survey_responses$$, 'survey: visitors cannot delete answers');
select tests.throws($$insert into public.survey_responses (wants_gift, contact) values (true, '9812345610')$$, 'survey: one gift per phone number');
select tests.throws($$insert into public.survey_responses (wants_gift) values (true)$$, 'survey: a gift needs a phone or email');
select tests.throws($$insert into public.survey_responses (contact) values ('9812345611')$$, 'survey: no phone/email without asking for the gift');
select tests.throws($$insert into public.survey_responses (wants_gift, contact) values (true, '12345')$$, 'survey: the contact must be a mobile number or email');
select tests.throws($$insert into public.survey_responses (occasions) values (array['party'])$$, 'survey: answers must come from the list');
select tests.throws($$insert into public.survey_responses (pain) values (9)$$, 'survey: pain is 1 to 4');
select tests.throws($$insert into public.survey_responses (hard_times) values ('maybe')$$, 'survey: hard-times answer must come from the list');
select tests.throws($$insert into public.survey_responses (city) values ('Jaipur; drop')$$, 'survey: a city must be a plain id');
reset role;

-- ── 9. RLS is on for every table ──
reset role;
select tests.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 'Row Level Security is on for every public table');

\echo
select format('%s passed, %s failed', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
