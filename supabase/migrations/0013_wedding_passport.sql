-- The Wedding Passport design (17 Dec 2026). Design settings live in the app (lib/invite/templates.ts);
-- this table only lists which design ids exist. Not applied to the live project until the founder approves.
insert into public.invitation_templates (id, name, occasion) values
  ('wedding-passport', 'The Wedding Passport', 'wedding')
on conflict (id) do nothing;
