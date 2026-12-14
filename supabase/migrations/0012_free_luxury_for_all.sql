-- 0012 · "Free for now" (founder decision T22, 14 Dec 2026): every invitation gets every feature.
-- New invitations start on Luxury, and existing ones move up to Luxury. No one has paid for a package
-- (DILO has no payments), so nothing paid is lost. To end the free period later, an admin can set
-- packages again with admin_set_invitation_package, and the default can be put back with:
--   alter table public.invitations alter column package_id set default 'basic';
-- Applied to the live project on 14 Dec 2026 (founder approved).
alter table public.invitations alter column package_id set default 'luxury';
update public.invitations set package_id = 'luxury' where package_id <> 'luxury';
