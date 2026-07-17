-- ============================================================
-- diagnosis_contrast.sql — contrast positions + transfer puzzle bank
-- Run in: Supabase Dashboard > SQL Editor (after diagnosis_facts.sql)
-- ============================================================
--
-- Two tables for the Phase 2 training sequence (see chess-coach's
-- app/analysis/contrast.py and src/lib/server/transferPuzzle.ts):
--
--   diagnosis_contrast_positions — cache of the procedurally-generated
--     "same move, now safe" position per moment. contrast_fen IS NULL means
--     we already asked chess-coach and no deterministic recipe validated —
--     that's a real, cached answer (don't ask again), not a missing row.
--
--   diagnosis_transfer_bank — curated fallback transfer puzzles, used only
--     when a player doesn't yet have a second real example of the same
--     (board_event, thinking_error) pattern in their own games. Starts
--     empty; seeded separately as content work, not by this migration.

-- ------------------------------------------------------------
-- diagnosis_contrast_positions — one row per moment (cache)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diagnosis_contrast_positions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moment_id             UUID NOT NULL REFERENCES diagnosis_moments(id) ON DELETE CASCADE,
  user_id               TEXT NOT NULL,                  -- denormalised for RLS

  contrast_fen          TEXT,                            -- NULL = no recipe validated for this moment
  candidate_move_uci    TEXT,
  candidate_move_san    TEXT,
  refutation_san        TEXT[] DEFAULT '{}',
  changed_fact          TEXT,
  original_answer       TEXT,
  contrast_answer       TEXT,
  teaching_rule         TEXT,
  pieces_changed         INTEGER,

  computed_at           TIMESTAMPTZ DEFAULT now(),

  UNIQUE (moment_id)
);

CREATE INDEX IF NOT EXISTS idx_diagnosis_contrast_user ON diagnosis_contrast_positions (user_id);

ALTER TABLE diagnosis_contrast_positions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own contrast positions"   ON diagnosis_contrast_positions;
DROP POLICY IF EXISTS "Users insert own contrast positions" ON diagnosis_contrast_positions;
CREATE POLICY "Users read own contrast positions"   ON diagnosis_contrast_positions FOR SELECT USING (auth.uid()::text = user_id);
CREATE POLICY "Users insert own contrast positions" ON diagnosis_contrast_positions FOR INSERT WITH CHECK (auth.uid()::text = user_id);

-- ------------------------------------------------------------
-- diagnosis_transfer_bank — curated fallback puzzles (tier 2, global content)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diagnosis_transfer_bank (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  board_event      TEXT NOT NULL,                  -- matches diagnosis_moments.board_event
  thinking_error   TEXT NOT NULL,                  -- matches diagnosis_moments.thinking_error
  fen              TEXT NOT NULL,
  best_move_san    TEXT NOT NULL,
  teaching_rule    TEXT,
  source           TEXT,                            -- e.g. 'curated', 'lichess-puzzle-<id>'
  created_at       TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_diagnosis_transfer_bank_pattern
  ON diagnosis_transfer_bank (board_event, thinking_error);

-- Global curated content, not user-scoped. RLS on with a read-only policy —
-- all writes go through the service role (bypasses RLS) as a content task.
ALTER TABLE diagnosis_transfer_bank ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read the transfer bank" ON diagnosis_transfer_bank;
CREATE POLICY "Anyone can read the transfer bank" ON diagnosis_transfer_bank FOR SELECT USING (true);
