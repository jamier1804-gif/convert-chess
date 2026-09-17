-- ============================================================
-- auth_rls.sql — RLS policies for Supabase Auth
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================

-- profiles: replace open policy with auth-scoped reads/writes.
--
-- Was: "Profiles are publicly readable" USING (true) — any anon-key holder
-- (i.e. anyone, since the anon key ships in the client bundle) could read
-- every column of every user's row via a raw PostgREST call, including
-- lemonsqueezy_customer_id / lemonsqueezy_subscription_id and billing
-- status. That was never actually needed: leaderboards are denormalized
-- onto arcade_scores/countdown_scores (username + avatar stored directly
-- on each score row), and every browser-side query against `profiles` in
-- the app only ever fetches the signed-in user's own row. Server routes
-- use the service-role key, which bypasses RLS entirely, so this doesn't
-- affect them.
DROP POLICY IF EXISTS "Public profiles access" ON profiles;
DROP POLICY IF EXISTS "Profiles are publicly readable" ON profiles;

CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid()::text = user_id);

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
