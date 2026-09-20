-- Drop the schema footprint of the *current* homepage username/diagnosis
-- feature (connect Lichess/Chess.com -> analyze -> repair plan), removed
-- from app code in this same change. Run manually in the Supabase dashboard
-- SQL editor when ready.
--
-- This is a DIFFERENT, separate migration from
-- drop_review_and_diagnosis_features.sql, which drops tables belonging to
-- an EARLIER, already-replaced diagnosis implementation
-- (diagnosis_moments, diagnosis_games, etc.) that the current feature never
-- used. Both migrations are independent and both remain unapplied until run.
--
-- NOT included (left alone, unrelated or shared):
--   user_progress, arcade_scores, arcade_sessions, skill_attempts*,
--   lifecycle_emails, llm_usage, analytics_events, quota_functions,
--   user_quota_usage, daily_puzzle*, game_report_cache, blunder_cache,
--   profiles.tier / subscription_* / xp_total / any other profiles column

DROP TABLE IF EXISTS analyze_cache CASCADE;

ALTER TABLE profiles
  DROP COLUMN IF EXISTS linked_username,
  DROP COLUMN IF EXISTS linked_platform,
  DROP COLUMN IF EXISTS linked_games_at_link,
  DROP COLUMN IF EXISTS linked_at;
