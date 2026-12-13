-- Luxury collection (13 Dec 2026): five new invitation designs. The designs themselves live in the app
-- (lib/invite/templates.ts); this only adds their ids so invitations can use them (invitations.template_id
-- references this table). Safe to run twice. NOT YET APPLIED to the live project: needs the founder's approval.
insert into public.invitation_templates (id, name, occasion) values
  ('sheesh-mahal', 'Sheesh Mahal', 'wedding'),
  ('shahi-farmaan', 'Shahi Farmaan', 'wedding'),
  ('mughal-bagh', 'Mughal Bagh', 'wedding'),
  ('emerald-jewel', 'Emerald Jewel Box', 'birthday'),
  ('champagne-toast', 'Champagne Toast', 'birthday')
on conflict (id) do nothing;
