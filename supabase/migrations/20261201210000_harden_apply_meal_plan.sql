-- Hardening for apply_meal_plan, matching replace_meal_schedule:
-- a fixed search_path, and no execute grant for anonymous visitors
-- (Supabase grants anon execute on new functions by default, and
-- "revoke ... from public" does not remove that).
alter function public.apply_meal_plan(uuid, date) set search_path = public, pg_temp;
revoke all on function public.apply_meal_plan(uuid, date) from anon;
