-- ============================================================
-- profiles_lichess_link.sql — persist linked Lichess account
-- Run in: Supabase Dashboard > SQL Editor (after profiles.sql)
-- ============================================================
--
-- Once a user imports games from Lichess we remember which account
-- they pulled from, plus the total game count Lichess reported at
-- the time their diagnosis was last refreshed. On future page loads
-- we re-fetch Lichess's current count and the delta becomes the
-- "you've played N new games — re-run your diagnosis" prompt.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS lichess_username       TEXT,
  ADD COLUMN IF NOT EXISTS lichess_games_at_link  INTEGER,
  ADD COLUMN IF NOT EXISTS lichess_linked_at      TIMESTAMPTZ;
