-- Special Delivery design (17 Dec 2026): a baby-shower parcel. Design settings live in the app
-- (lib/invite/templates.ts); this table only lists which design ids exist. Applied live 17 Dec 2026 (founder approved).
insert into public.invitation_templates (id, name, occasion) values
  ('baby-delivery', 'Special Delivery', 'baby')
on conflict (id) do nothing;
