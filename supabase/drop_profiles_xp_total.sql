-- Drop the profiles.xp_total column. It was a cache of a user's total XP
-- for cheap leaderboard reads, but app code stopped writing/reading it —
-- XP is now computed directly where needed. Run manually in the Supabase
-- dashboard SQL editor when ready.
--
-- Note: arcade_scores.sql's header comment mentions deriving level from
-- profiles.xp_total; that was already stale (app code doesn't read it),
-- so no code changes are needed alongside this drop.

ALTER TABLE profiles
  DROP COLUMN IF EXISTS xp_total;
