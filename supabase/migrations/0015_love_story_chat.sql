-- Love Story Chat designs (17 Dec 2026): one for weddings, one for engagements. Design settings live in the app
-- (lib/invite/templates.ts); this table only lists which design ids exist. Not applied live until the founder approves.
insert into public.invitation_templates (id, name, occasion) values
  ('wedding-chat', 'Love Story Chat', 'wedding'),
  ('engagement-chat', 'Love Story Chat', 'engagement')
on conflict (id) do nothing;
