-- Fix (7 Dec 2026): saving your name after the first login failed on the live site with "Something went wrong".
-- Why: the "no payment details" check (has_payment_details) runs inside table rules (CHECK) as the signed-in
-- person, but 0002 took the right to run it away from everyone and never gave it back to signed-in people.
-- So every direct save to profiles, wishes, communities and events was refused.
-- It is a harmless read-only text check (no data access), so signed-in people may run it. Visitors still may not.
grant execute on function public.has_payment_details(text) to authenticated;
