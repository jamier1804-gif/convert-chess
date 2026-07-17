-- ============================================================
-- profiles_grants.sql — fix "permission denied for table profiles"
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================
--
-- The `profiles` table was created via raw SQL (profiles.sql) without
-- explicit table-level GRANTs. RLS is enabled and policies exist, but
-- Postgres checks GRANTs *before* RLS — so a role with no table-level
-- privilege gets "permission denied for table profiles" (PG error 42501)
-- before the RLS policy is ever evaluated.
--
-- This migration grants the standard Supabase privileges to the `anon`
-- and `authenticated` roles. RLS policies (defined in auth_rls.sql)
-- still gate which rows each role can read or write.

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- anon needs SELECT only (e.g. leaderboard reads via RLS USING (true))
GRANT SELECT ON public.profiles TO anon;

-- authenticated users insert/update their own row (RLS limits scope)
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

-- Same treatment for countdown_scores, which has the same pattern.
GRANT SELECT ON public.countdown_scores TO anon;
GRANT SELECT, INSERT ON public.countdown_scores TO authenticated;
