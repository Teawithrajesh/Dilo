-- Creative Studio Phase 4 (14 Dec 2026): designs for three new occasions: engagement, baby shower (godh bharai)
-- and griha pravesh. The designs live in the app (lib/invite/templates.ts); this only adds their ids so invitations
-- can use them (invitations.template_id references this table). The occasions were already allowed by 0007.
-- Safe to run twice. NOT yet applied to the live project: needs the founder's approval.
insert into public.invitation_templates (id, name, occasion) values
  ('forever-pass', 'Boarding Pass to Forever', 'engagement'),
  ('sagai-issue', 'The Sagai Issue', 'engagement'),
  ('cloud-nine', 'Cloud Nine', 'baby'),
  ('chudi-khanak', 'Chudiyon ki Khanak', 'baby'),
  ('nayi-chaabi', 'Nayi Chaabi', 'griha'),
  ('shubh-aangan', 'Shubh Aangan', 'griha')
on conflict (id) do nothing;
