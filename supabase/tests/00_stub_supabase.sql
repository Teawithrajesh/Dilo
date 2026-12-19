-- LOCAL TESTS ONLY. A tiny stand-in for the parts of Supabase our migrations use
-- (roles, auth.users, auth.uid(), the extensions schema). Never applied to the real project.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb not null default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
create schema extensions;
create extension pgcrypto with schema extensions;
grant usage on schema public, extensions to anon, authenticated;
-- Supabase gives these roles broad default grants; mimic that so our REVOKEs are really tested.
alter default privileges in schema public grant all on tables to anon, authenticated;
-- Functions: like the live project, rights come only from explicit grants (or PUBLIC), not to these roles directly.
-- (The live project showed this: a revoke from PUBLIC really does take the right away.)
alter default privileges in schema public grant all on sequences to anon, authenticated;

-- Storage (Step 3b): just the two tables our policies touch.
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid default auth.uid(), created_at timestamptz default now(), metadata jsonb);
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to anon, authenticated;
