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
insert into public.wishes (event_id, title, cost) values (:'eid', 'Reading glasses', 3000) returning id as wid \gset
select tests.ok((select count(*) from public.wishes where event_id = :'eid') = 1, 'the organiser can add a wish');

select set_config('request.jwt.claim.sub', :neha, false);
select public.record_contribution(:'eid', null, 'With love', true) as neha_c \gset
select tests.ok((select count(*) from information_schema.columns where table_name = 'contributions' and column_name = 'amount') = 0, '"I gave" records have no amount column (decision 5 Dec 2026)');
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select count(*) from public.notifications where text like '%said "I gave"%' and text like 'Someone%') = 1, 'the organiser is told someone gave (an anonymous giver stays "Someone")');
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
select tests.throws(format($$select public.record_contribution(%L)$$, :'eid'), 'an outsider cannot record');

-- Payment details and photos
select set_config('request.jwt.claim.sub', :amit, false);
select tests.throws(format($$select public.record_contribution(%L, null, 'Send to raj@okaxis')$$, :'eid'), 'a UPI ID in the message is refused');
select tests.throws(format($$select public.record_contribution(%L, null, 'A/c 123456789012')$$, :'eid'), 'a bank account number is refused');
select tests.throws(format($$select public.record_contribution(%L, null, 'GPay 9876543210')$$, :'eid'), 'a GPay number is refused');
select tests.ok(not public.has_payment_details('Blessings! write to raj@gmail.com'), 'an email address is fine');
select tests.throws(format($$select public.record_contribution(%L, null, null, false, %L, true)$$, :'eid', :neha || '/selfie.jpg'), 'you cannot use someone else''s photo');
select public.record_contribution(:'eid', :'wid', 'For your eyes, Dadi', false, :amit || '/selfie.jpg', true) as amit_c \gset
select public.record_contribution(:'eid', :'wid', null, false) as amit_again \gset
select set_config('request.jwt.claim.sub', :neha, false);
select public.record_contribution(:'eid', :'wid', null, true, :neha || '/selfie.jpg', true) as neha_anon \gset
select set_config('request.jwt.claim.sub', :priya, false);
select public.confirm_contribution(:'neha_c');
select tests.ok((select status from public.contributions_for(:'eid') c where c.id = :'neha_c') = 'confirmed', 'the organiser can confirm');

-- Wish comes true → the thank-you card goes to the wish person
select set_config('request.jwt.claim.sub', :amit, false);
select tests.throws(format($$update public.wishes set fulfilled_at = now() where id = %L$$, :'wid'), 'a wish can''t be marked done directly');
select tests.throws(format($$select public.set_wish_fulfilled(%L, true)$$, :'wid'), 'a non-organiser cannot mark a wish as come true');
select set_config('request.jwt.claim.sub', :priya, false);
select public.set_wish_fulfilled(:'wid', true);
select tests.ok((select count(*) from public.notifications where user_id = :priya and href = '/thanks/?wish=' || :'wid') = 1, 'the wish person gets the thank-you card');
select tests.ok((select count(*) from public.thank_card(:'wid')) = 2, 'the card shows everyone who gave for that wish, once each');
select tests.ok((select photo_path from public.thank_card(:'wid') where name = 'Amit') = :amit || '/selfie.jpg', 'a giver who ticked the photo appears with it');
select tests.ok((select photo_path is null and giver is null from public.thank_card(:'wid') where name = 'A well-wisher'), 'an anonymous giver is "A well-wisher", without photo or id');
select tests.ok((select count(*) from public.my_thank_cards()) = 1, 'the card is on the wish person''s memory wall');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.thank_card(:'wid')) = 0, 'only the wish person can open the card');
select tests.throws(format($$select public.record_contribution(%L, %L)$$, :'eid', :'wid'), 'you cannot say "I gave" for a wish that already came true');
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.notifications where text like 'Every wish%' or text like '%Every wish for%') = 1, 'every wish came true: each member told exactly once');
select tests.ok((select href from public.notifications where text like '%Every wish for%') = '/event/?id=' || :'eid', 'the celebration notice opens the celebration');

-- A surprise stays hidden from the person it is for
select set_config('request.jwt.claim.sub', :priya, false);
select public.create_event(:'cid', 'anniversary', 'Neha''s surprise', '2027-02-01', 'A surprise dinner', 5000, :neha, true) as sid \gset
insert into public.wishes (event_id, title, cost) values (:'sid', 'Dinner', 3000) returning id as swid \gset
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.events where id = :'sid') = 0, 'surprise: hidden from the person it is for');
select tests.ok((select count(*) from public.wishes where event_id = :'sid') = 0, 'surprise: its wishes are hidden too');
select tests.ok((select count(*) from public.notifications where text like '%Neha''s surprise%') = 0, 'surprise: she is not told about it');
select tests.throws(format($$select public.record_contribution(%L)$$, :'sid'), 'surprise: she cannot record on it');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select count(*) from public.events where id = :'sid') = 1, 'surprise: other members see it');
select set_config('request.jwt.claim.sub', :priya, false);
select public.set_wish_fulfilled(:'swid', true);
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.notifications where text like '%Dinner%' or text like '%Neha''s surprise%') = 0, 'surprise: wish done, still nothing leaks to her');
select set_config('request.jwt.claim.sub', :priya, false);
select public.reveal_surprise(:'sid');
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.events where id = :'sid') = 1, 'revealed: now she sees it');
select tests.ok((select count(*) from public.notifications where text like '🎁 Surprise!%') = 1, 'revealed: she is told');
select tests.throws(format($$select public.create_event(%L, 'birthday', 'For an outsider', '2027-02-01', 'x', 100, %L)$$, :'cid', :ravi), 'a celebration can only be for a member');

-- Payment details are refused everywhere, not only in "I gave"
select set_config('request.jwt.claim.sub', :priya, false);
select tests.throws(format($$insert into public.wishes (event_id, title, cost) values (%L, 'Pay raj@okaxis', 100)$$, :'eid'), 'a UPI ID in a wish title is refused');
select tests.throws(format($$insert into public.wishes (event_id, title, cost, link) values (%L, 'Gift', 100, 'https://razorpay.me/@raj')$$, :'eid'), 'a payment link as a wish link is refused');
select tests.throws(format($$select public.create_event(%L, 'birthday', 'Bday', '2027-02-01', 'Send to A/c 123456789012', 100)$$, :'cid'), 'payment details in a dream are refused');
select tests.throws($$update public.profiles set bio = 'GPay 9876543210' where id = auth.uid()$$, 'payment details in a bio are refused');
insert into public.wishes (event_id, title, cost, link) values (:'eid', 'Shoes', 100, 'https://www.amazon.in/dp/B0TEST');
select tests.ok((select count(*) from public.wishes where title = 'Shoes') = 1, 'a shopping link is fine');
-- Live bug of 7 Dec: the payment check inside table rules must be runnable by signed-in people
update public.profiles set display_name = 'Priya Verma' where id = auth.uid();
select tests.ok((select display_name from public.profiles where id = auth.uid()) = 'Priya Verma', 'a signed-in person can save their own name (payment check runs)');
update public.profiles set bio = 'Loves chai' where id = auth.uid();
select tests.ok((select bio from public.profiles where id = auth.uid()) = 'Loves chai', 'a signed-in person can save a normal bio');
reset role;
select tests.ok(not has_function_privilege('anon', 'public.has_payment_details(text)', 'execute'), 'visitors still cannot run the payment check directly');
set role authenticated;
-- A long name at sign-up is shortened, never a failed sign-up
reset role;
insert into auth.users (id, raw_user_meta_data) values ('00000000-0000-0000-0000-000000000009', jsonb_build_object('display_name', repeat('x', 80)));
select tests.ok((select char_length(display_name) from public.profiles where id = '00000000-0000-0000-0000-000000000009') = 40, 'a too-long sign-up name is cut to 40, not refused');
set role authenticated;

-- An admin can't organise (or peek into) her own surprise
select set_config('request.jwt.claim.sub', :priya, false);
select public.set_role(:'cid', :neha, 'admin');
select public.create_event(:'cid', 'birthday', 'Neha''s 2nd surprise', '2027-03-01', 'Cake', 5000, :neha, true) as sid2 \gset
select set_config('request.jwt.claim.sub', :neha, false);
select tests.throws(format($$select public.reveal_surprise(%L)$$, :'sid2'), 'surprise: even an admin cannot reveal her own surprise');
select tests.ok(public.event_recipient(:'sid2') is null, 'surprise: she cannot look up who it is for');
select tests.ok(not public.is_organiser(:'sid2'), 'surprise: she is not its organiser');
select set_config('request.jwt.claim.sub', :priya, false);
select public.set_role(:'cid', :neha, 'member');

-- Daily limits
select set_config('request.jwt.claim.sub', :amit, false);
select tests.throws(format($$select public.record_contribution(%L) from generate_series(1, 25)$$, :'eid'), 'daily limit: at most 20 "I gave" records a day');
select tests.throws(format($$select public.create_event(%L, 'birthday', 'Spam ' || g, '2027-02-01', 'x', 100) from generate_series(1, 11) g$$, :'cid'), 'daily limit: at most 10 new celebrations a day');
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.throws($$select public.create_community('Spam ' || g) from generate_series(1, 6) g$$, 'daily limit: at most 5 new communities a day');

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
select tests.ok((select communities = 1 and birthdays = 2 and anniversaries = 1 and weddings = 0 from public.admin_city_demand() where city = 'jaipur'), 'the admin sees what each city needs (counts only)');
select tests.ok((select count(*) from public.communities) = 0 and (select count(*) from public.events) = 0, 'the admin cannot open private communities');
select public.set_suspended(:'cid', true);
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.events) = 0, 'a paused community is hidden from its members (nothing deleted)');
select set_config('request.jwt.claim.sub', :admin, false);
select public.set_suspended(:'cid', false);
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.events) = 2, 'unpaused: back as it was');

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

-- ── 11. Invite links on the live app (0004) ──
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
select public.create_invite(:'cid') as tok2 \gset
select id as lid from public.invite_links where token_hash = encode(extensions.digest(:'tok2', 'sha256'), 'hex') \gset
reset role;
set role anon;
select tests.ok((select name from public.invite_info(:'tok2')) = 'Sharma Family', 'invite: a visitor with the link sees only the community name');
select tests.ok((select status from public.invite_info(:'tok2')) = 'ok', 'invite: the link works');
select tests.ok((select count(*) from public.invite_info('0123456789abcdef01234567')) = 0, 'invite: an unknown link shows nothing');
select tests.ok((select count(*) from public.invite_info('x'' or 1=1 --')) = 0, 'invite: a malformed link shows nothing');
select tests.throws(format($$select public.request_to_join(%L)$$, :'tok2'), 'invite: visitors cannot ask to join without signing in');
select tests.throws(format($$select * from public.pending_requests(%L)$$, :'cid'), 'invite: visitors cannot list requests');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.ok((select not is_member and not requested from public.invite_info(:'tok2')), 'invite: Ravi is not a member and has not asked yet');
select tests.throws(format($$select public.request_to_join(%L, 'my UPI is ravi@okaxis')$$, :'tok2'), 'invite: payment details in the note are refused');
select tests.throws(format($$select public.request_to_join(%L, %L)$$, :'tok2', repeat('a', 121)), 'invite: the note is at most 120 characters');
select public.request_to_join(:'tok2', '  Priya''s cousin  ');
select tests.ok((select requested from public.invite_info(:'tok2')), 'invite: Ravi sees that his request is waiting');
select tests.ok((select count(*) from public.pending_requests(:'cid')) = 0, 'invite: the person asking cannot list requests');
select tests.throws(format($$select public.revoke_invite(%L)$$, :'lid'), 'invite: an outsider cannot switch a link off');
select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from public.pending_requests(:'cid')) = 0, 'invite: a plain member does not see requests');
select set_config('request.jwt.claim.sub', :amit, false);
select tests.ok((select display_name || ' / ' || note from public.pending_requests(:'cid') where user_id = :ravi) = 'Ravi / Priya''s cousin', 'invite: a moderator sees the name and the trimmed note');
select tests.ok((select count(*) from public.notifications where user_id = :amit and text like 'Ravi asked to join Sharma Family%') = 1, 'invite: approvers are told who asked');
select set_config('request.jwt.claim.sub', :priya, false);
select public.revoke_invite(:'lid');
select tests.ok((select status from public.invite_info(:'tok2')) = 'revoked', 'invite: the owner switched the link off');
select public.decide_request(request_id, false) from public.pending_requests(:'cid') where user_id = :ravi;
select set_config('request.jwt.claim.sub', :ravi, false);
select tests.throws(format($$select public.request_to_join(%L)$$, :'tok2'), 'invite: a switched-off link takes no new requests');
select tests.ok((select count(*) from public.communities) = 0, 'invite: declined Ravi still sees no community');
reset role;

-- ── 12. Photos in Storage (0005) ──
set role authenticated;
select set_config('request.jwt.claim.sub', :priya, false);
insert into storage.objects (bucket_id, name) values ('photos', :priya || '/avatar-1.jpg');
insert into storage.objects (bucket_id, name) values ('photos', 'c/' || :'cid' || '/cover-1.jpg');
insert into storage.objects (bucket_id, name) values ('photos', 'e/' || :'eid' || '/photo-1.jpg');
insert into storage.objects (bucket_id, name) values ('photos', 'e/' || :'sid2' || '/photo-1.jpg');
update public.profiles set avatar_path = :priya || '/avatar-1.jpg' where id = :priya;
update public.communities set cover_path = 'c/' || :'cid' || '/cover-1.jpg' where id = :'cid';
select tests.ok((select cover_path from public.communities where id = :'cid') like 'c/%', 'photos: the owner set the community cover');
select tests.throws(format($$update public.profiles set avatar_path = %L where id = %L$$, :neha || '/x.jpg', :priya), 'photos: a profile can only point to its own folder');
select tests.throws(format($$update public.communities set cover_path = 'c/00000000-0000-0000-0000-0000000000ff/x.jpg' where id = %L$$, :'cid'), 'photos: a community can only point to its own folder');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('photos', %L)$$, :neha || '/fake.jpg'), 'photos: nobody can add files to someone else''s folder');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('photos', 'public/anything.jpg')$$, 'photos: files outside the known folders are refused');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('photos', 'c/not-a-uuid/x.jpg')$$, 'photos: a bad id is refused, not an error for others');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('photos', %L)$$, :priya || '/../x.jpg'), 'photos: no ".." tricks');

select set_config('request.jwt.claim.sub', :neha, false);
select tests.ok((select count(*) from storage.objects where name = :priya || '/avatar-1.jpg') = 1, 'photos: a member sees a fellow member''s profile photo');
select tests.ok((select count(*) from storage.objects where name like 'c/%') = 1, 'photos: a member sees the community cover');
select tests.ok((select count(*) from storage.objects where name = 'e/' || :'eid' || '/photo-1.jpg') = 1, 'photos: a member sees the celebration photo');
select tests.ok((select count(*) from storage.objects where name like 'e/' || :'sid2' || '/%') = 0, 'photos: a hidden surprise''s photo stays hidden from its person');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('photos', %L)$$, 'c/' || :'cid' || '/mine.jpg'), 'photos: a plain member cannot change the community cover');
select tests.throws(format($$insert into storage.objects (bucket_id, name) values ('photos', %L)$$, 'e/' || :'eid' || '/mine.jpg'), 'photos: only the organiser adds celebration photos');
delete from storage.objects where name = :priya || '/avatar-1.jpg';
select set_config('request.jwt.claim.sub', :priya, false);
select tests.ok((select count(*) from storage.objects where name = :priya || '/avatar-1.jpg') = 1, 'photos: a member cannot delete someone else''s photo');

select set_config('request.jwt.claim.sub', :ravi, false);
select tests.ok((select count(*) from storage.objects) = 0, 'photos: an outsider sees no photo at all');
reset role;
set role anon;
select tests.ok((select count(*) from storage.objects) = 0, 'photos: visitors see nothing');
reset role;
select tests.ok((select not public and file_size_limit = 204800 from storage.buckets where id = 'photos'), 'photos: the bucket is private and capped at 200 KB');

-- ── 9. RLS is on for every table ──
reset role;
select tests.ok(not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 'Row Level Security is on for every public table');

\echo
select format('%s passed, %s failed', count(*) filter (where ok), count(*) filter (where not ok)) as result from tests.results;
