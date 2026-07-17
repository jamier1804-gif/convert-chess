-- ============================================================
-- auth_rls.sql — RLS policies for Supabase Auth
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================

-- profiles: replace open policy with auth-scoped writes
DROP POLICY IF EXISTS "Public profiles access" ON profiles;

-- Anyone can read profiles (needed for leaderboard join)
CREATE POLICY "Profiles are publicly readable"
  ON profiles FOR SELECT
  USING (true);

-- Only the authenticated user can write their own profile
CREATE POLICY "Users can manage own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

-- countdown_scores: add RLS if not already enabled
ALTER TABLE countdown_scores ENABLE ROW LEVEL SECURITY;

-- Anyone can read (leaderboard)
CREATE POLICY "Scores are publicly readable"
  ON countdown_scores FOR SELECT
  USING (true);

-- Only authenticated user can insert their own score
CREATE POLICY "Users can insert own scores"
  ON countdown_scores FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

-- ============================================================
-- Supabase Dashboard steps (one-time setup):
-- 1. Authentication > Providers > Google
--    - Enable Google provider
--    - Add Client ID + Client Secret from Google Cloud Console
--      (APIs & Services > Credentials > OAuth 2.0 Client IDs)
--    - Add to Google console Authorized redirect URIs:
--      https://<project-ref>.supabase.co/auth/v1/callback
-- 2. Authentication > Providers > Email
--    - Enable "Magic Link" (Email OTP)
--    - Optional: disable "Confirm email" for faster magic link flow
-- 3. Authentication > URL Configuration
--    - Set Site URL to your production domain
--    - Add redirect URLs for localhost: http://localhost:5173/
-- ============================================================
