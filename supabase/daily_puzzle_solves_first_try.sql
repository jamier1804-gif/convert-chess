-- ============================================================================
-- daily_puzzle_solves: add first_try column
-- ============================================================================
-- Records whether the user solved that day's puzzle on the FIRST try — i.e. with
-- no wrong move and no hint. Powers the "first try" stat on the home page so it
-- syncs across devices instead of living only in localStorage.
--
-- The (user_id, puzzle_date) row is written once, on the first solve of the day,
-- and never downgraded (re-solving later with a hint must not flip first_try to
-- false). The POST endpoint enforces this with INSERT ... ON CONFLICT DO NOTHING.
--
-- Existing rows backfill to FALSE: we didn't track first-try historically, so the
-- honest default is "not a first-try". The `completed` count (all rows) is
-- retroactively correct; only the first-try count starts accruing from now on.
--
-- Run via: Supabase Dashboard > SQL Editor (or psql).
-- ============================================================================

ALTER TABLE daily_puzzle_solves
  ADD COLUMN IF NOT EXISTS first_try BOOLEAN NOT NULL DEFAULT FALSE;
