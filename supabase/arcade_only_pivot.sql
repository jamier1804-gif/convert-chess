-- Arcade-only pivot: the 11-course curriculum and 5 arcade modes
-- (scramble, book-or-hook, play-like-a-legend, position-evaluation,
-- pattern-hunter) were removed from the app. This drops the tables and rows
-- that only those features used. Run manually in the Supabase dashboard SQL
-- editor when ready — nothing in the app code references these anymore.
--
-- Live arcade modes kept: safe-or-blunder, countdown (Endgame Rush),
-- mate-rush, convert-it.
--
-- NOT touched (still in use or shared):
--   profiles*, arcade_scores (kept modes), analytics_events, skill_attempts
--   (safe-or-blunder rows), daily_puzzle*, quota_functions / user_quota_usage
--   (the quota RPC now stores per-mode keys like `arcade_run:mate-rush` in
--   the same free-text endpoint column — no schema change needed),
--   auth_rls, blunder_cache, game_report_cache, llm_usage.

-- Legacy per-course Countdown leaderboard (superseded by arcade_scores).
DROP TABLE IF EXISTS countdown_scores CASCADE;

-- "Read the Position" ground-truth pool — mode removed, validator removed.
DROP TABLE IF EXISTS position_eval_drills CASCADE;

-- Drop leaderboard rows for the removed arcade modes.
DELETE FROM arcade_scores
WHERE mode IN (
  'scramble', 'book-or-hook', 'play-like-a-legend',
  'position-evaluation', 'pattern-hunter'
);

-- Drop skill-rating rows for the removed diagnostic mode.
DELETE FROM skill_attempts
WHERE game_key = 'position-evaluation';
