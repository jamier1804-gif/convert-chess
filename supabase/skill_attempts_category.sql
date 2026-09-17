-- ============================================================
-- skill_attempts_category.sql — add the endgame-category axis.
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================
--
-- The two-skill taxonomy was scrapped in the endgame pivot. `skill_key` now
-- just mirrors `game_key`; the axis we actually report progress along is the
-- endgame TYPE of the position. This adds a nullable `category` column
-- (pawn | rook | minor | queen | other — see src/lib/endgame/categories.ts).
--
-- Written only by /api/skill-attempts (service role). NULL means "attempt
-- predates categorisation" — the reader treats those as uncategorised.

ALTER TABLE skill_attempts
  ADD COLUMN IF NOT EXISTS category TEXT;

-- Category reads: a user's first-exposure attempts bucketed by endgame type.
CREATE INDEX IF NOT EXISTS idx_skill_attempts_user_category_time
  ON skill_attempts (user_id, category, occurred_at)
  WHERE previously_seen = false;
