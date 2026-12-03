-- DILO research survey (/survey/). Same rules as 0001: visitors can ONLY add rows.
-- Nobody can read, change or delete answers through the public key. The founder reads them in the Supabase dashboard.
-- The only thing visitors can see is ONE number: how many of the 100 gifts are left (survey_gifts_left()).

create table public.survey_responses (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  had_group_gift text check (had_group_gift in ('1-2', '3+', 'no')),
  occasions text[] check (occasions <@ array['birthday','engagement','wedding','anniversary','farewell','child','other']::text[] and cardinality(occasions) between 1 and 7),
  other_occasion text check (char_length(other_occasion) <= 60),
  organiser text check (organiser in ('me', 'sibling', 'parent', 'cousin_friend', 'nobody')),
  coordination text[] check (coordination <@ array['whatsapp','calls','in_person','sheet','none']::text[] and cardinality(coordination) between 1 and 5),
  problems text[] check (problems <@ array['unknown_wish','duplicates','collecting','tracking','lost_messages','none']::text[] and cardinality(problems) between 1 and 6),
  pain smallint check (pain between 1 and 4),
  wishlist_feel text check (wishlist_feel in ('great', 'ok', 'awkward')),
  money_way text check (money_way in ('upi', 'cash', 'bank', 'buy_gift')),
  would_use text check (would_use in ('yes', 'maybe', 'no')),
  hard_times text check (hard_times in ('together', 'late', 'alone', 'never')),
  comment text check (char_length(comment) <= 1000),
  name text check (char_length(name) <= 60),
  city text check (city ~ '^[a-z]{2,30}$'),
  wants_gift boolean not null default false,
  -- A 10-digit mobile number or an email, and only when the person asked for the gift (their consent).
  contact text check (contact ~ '^[6-9][0-9]{9}$' or (char_length(contact) <= 254 and contact ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  consent_text_version text not null default 'v3' check (char_length(consent_text_version) <= 10),
  constraint survey_gift_needs_contact check (wants_gift = (contact is not null))
);
-- One gift per phone/email (case-insensitive). A second entry with the same contact is refused (HTTP 409).
create unique index survey_contact_unique on public.survey_responses (lower(contact)) where contact is not null;

alter table public.survey_responses enable row level security;
create policy "anyone can answer the survey" on public.survey_responses for insert to anon, authenticated with check (true);

revoke all on public.survey_responses from anon, authenticated;
grant insert (had_group_gift, occasions, other_occasion, organiser, coordination, problems, pain, wishlist_feel, money_way,
              would_use, hard_times, comment, name, city, wants_gift, contact, consent_text_version) on public.survey_responses to anon, authenticated;

-- Gifts left out of 100 (just a number, never who or what). The founder picks the first 100 by created_at.
create function public.survey_gifts_left() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, 100 - (select count(*) from public.survey_responses where wants_gift))::integer
$$;
revoke all on function public.survey_gifts_left() from public;
grant execute on function public.survey_gifts_left() to anon, authenticated;
