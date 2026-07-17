-- ============================================================
-- diagnosis_clock.sql — clock-data columns
-- Run in: Supabase Dashboard > SQL Editor (after diagnosis.sql)
-- ============================================================
--
-- Adds per-game time control parsing and per-moment time-spent tracking so
-- the diagnosis can distinguish "you blundered after 4 seconds" from "you
-- blundered after 90 seconds" — completely different mistakes, completely
-- different prescriptions.

-- diagnosis_games: derived from PGN TimeControl header (e.g. "300+3" → 300, 3).
ALTER TABLE diagnosis_games
  ADD COLUMN IF NOT EXISTS start_time_secs   INTEGER,
  ADD COLUMN IF NOT EXISTS increment_secs    INTEGER;

-- diagnosis_moments: per-move clock data from Lichess %clk annotations.
ALTER TABLE diagnosis_moments
  ADD COLUMN IF NOT EXISTS time_spent_secs        REAL,     -- how long the mover thought
  ADD COLUMN IF NOT EXISTS clock_remaining_secs   REAL;     -- what they had left after moving
