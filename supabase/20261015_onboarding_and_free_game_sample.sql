-- Onboarding preferences and the one-time Free personal-endgame entitlement.
-- Browser writes to profiles are revoked by 20261011200000_lock_browser_writes.sql;
-- these fields are written only by authenticated server endpoints.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS rating_band text,
  ADD COLUMN IF NOT EXISTS training_focus jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS free_my_games_scan_used_at timestamptz,
  ADD COLUMN IF NOT EXISTS free_my_games_additional_count integer NOT NULL DEFAULT 0;

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_rating_band_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_rating_band_check CHECK (
  rating_band IS NULL OR rating_band IN
    ('under_1000', '1000_1399', '1400_1799', '1800_2199', '2200_plus', 'unknown')
);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_training_focus_array_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_training_focus_array_check
  CHECK (jsonb_typeof(training_focus) = 'array');

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_free_my_games_additional_count_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_free_my_games_additional_count_check
  CHECK (free_my_games_additional_count >= 0);

COMMENT ON COLUMN public.profiles.free_my_games_scan_used_at IS
  'Set by the server after a Free account successfully saves its one personal endgame sample. Disconnecting does not clear it.';
