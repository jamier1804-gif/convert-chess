-- Drop tables exclusive to the removed "Review my games" (my-blunders) and
-- "Diagnose and drill" (diagnosis) features. Run manually in the Supabase
-- dashboard SQL editor when ready — nothing in the app code references
-- these tables anymore.
--
-- NOT included (left alone, unrelated or shared):
--   blunder_cache, game_report_cache, llm_usage, user_quota_usage,
--   quota_functions, user_progress, profiles*, daily_puzzle*,
--   threat_detection_threat_type, auth_rls

-- CASCADE is safe here: every table with a foreign key into another table
-- in this list (e.g. diagnosis_drill_queue / diagnosis_contrast_positions
-- -> diagnosis_moments) is itself being dropped in this same script, so
-- there's nothing CASCADE removes beyond what's already listed below.

-- "Review my games" (my-blunders)
DROP TABLE IF EXISTS analyzed_games CASCADE;

-- "Diagnose and drill" (diagnosis)
DROP TABLE IF EXISTS diagnosis_moments CASCADE;
DROP TABLE IF EXISTS diagnosis_games CASCADE;
DROP TABLE IF EXISTS diagnosis_contrast_positions CASCADE;
DROP TABLE IF EXISTS diagnosis_transfer_bank CASCADE;
DROP TABLE IF EXISTS diagnosis_explain_cache CASCADE;
DROP TABLE IF EXISTS diagnosis_skills CASCADE;
DROP TABLE IF EXISTS diagnosis_drill_queue CASCADE;
DROP TABLE IF EXISTS diagnosis_streak CASCADE;
DROP TABLE IF EXISTS diagnosis_summaries CASCADE;
DROP TABLE IF EXISTS diagnosis_tc_snapshots CASCADE;
