-- Stop signed-in browsers writing user tables directly.
-- Run in: Supabase Dashboard > SQL Editor.
--
-- `authenticated` still had INSERT/UPDATE on profiles, and the row policy only
-- checks user_id, so any signed-in player could PATCH their own row to
-- tier = 'premium', subscription_status = 'active' with the public anon key
-- and get Premium for free (confirmed against production 2026-10-11).
-- The same grant let players rewrite their own synced stats and puzzle solves.
--
-- Every legitimate write already goes through a server route using the
-- service role (/api/profile, /api/progress, the Lemon Squeezy webhook), which
-- bypasses these grants. The browser only READS its own profile row
-- (src/lib/stores/tier.ts), so SELECT stays.

REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.user_progress FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.daily_puzzle_solves FROM anon, authenticated;

DROP POLICY IF EXISTS "Users can manage own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users upsert own progress" ON public.user_progress;
DROP POLICY IF EXISTS "Users update own progress" ON public.user_progress;
DROP POLICY IF EXISTS "Users insert own solves" ON public.daily_puzzle_solves;
