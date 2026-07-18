-- Drop tables exclusive to the removed "Review my games" (my-blunders) and
-- "Diagnose and drill" (diagnosis) features. Run manually in the Supabase
-- dashboard SQL editor when ready — nothing in the app code references
-- these tables anymore.
--
-- NOT included (left alone, unrelated or shared):
--   blunder_cache, game_report_cache, llm_usage, user_quota_usage,
--   quota_functions, user_progress, profiles*, daily_puzzle*,
--   threat_detection_threat_type, auth_rls

-- "Review my games" (my-blunders)
DROP TABLE IF EXISTS analyzed_games;

-- "Diagnose and drill" (diagnosis)
DROP TABLE IF EXISTS diagnosis_moments;
DROP TABLE IF EXISTS diagnosis_games;
DROP TABLE IF EXISTS diagnosis_contrast_positions;
DROP TABLE IF EXISTS diagnosis_transfer_bank;
DROP TABLE IF EXISTS diagnosis_explain_cache;
DROP TABLE IF EXISTS diagnosis_skills;
DROP TABLE IF EXISTS diagnosis_drill_queue;
DROP TABLE IF EXISTS diagnosis_streak;
DROP TABLE IF EXISTS diagnosis_summaries;
DROP TABLE IF EXISTS diagnosis_tc_snapshots;
