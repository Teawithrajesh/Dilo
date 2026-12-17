-- The Wedding Passport design (17 Dec 2026). Design settings live in the app (lib/invite/templates.ts);
-- this table only lists which design ids exist. Applied to the live project on 17 Dec 2026 (founder approved).
insert into public.invitation_templates (id, name, occasion) values
  ('wedding-passport', 'The Wedding Passport', 'wedding')
on conflict (id) do nothing;
