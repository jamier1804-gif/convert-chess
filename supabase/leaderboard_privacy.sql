-- Private-by-default leaderboard/profile visibility.
-- Run this in Supabase SQL Editor before deploying the matching app code.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS leaderboard_opt_in BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public profiles access" ON public.profiles;
DROP POLICY IF EXISTS "Profiles are publicly readable" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can manage own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can read own profile" ON public.profiles FOR SELECT
  USING (auth.uid()::text = user_id);
CREATE POLICY "Users can manage own profile" ON public.profiles FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);
REVOKE ALL ON public.profiles FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

-- Direct browser reads are no longer needed: the API returns only rows whose
-- owner has opted in. The service role used by that API bypasses RLS.
DROP POLICY IF EXISTS "Arcade scores are publicly readable" ON public.arcade_scores;
CREATE POLICY "Arcade scores are not directly public"
  ON public.arcade_scores FOR SELECT
  USING (false);

COMMENT ON COLUMN public.profiles.leaderboard_opt_in IS
  'Explicit opt-in to publish display name, chess avatar and arcade scores.';
