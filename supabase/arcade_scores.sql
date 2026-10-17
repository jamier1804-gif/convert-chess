-- ============================================================
-- arcade_scores: generic per-mode leaderboard for the arcade games.
-- One row per submitted run. `mode` namespaces the leaderboards
-- (e.g. 'safe-or-blunder'), so new modes reuse the same table +
-- endpoints without schema changes. Level isn't stored here — it's
-- derived at read time from XP computed elsewhere.
-- ============================================================
CREATE TABLE IF NOT EXISTS arcade_scores (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      TEXT NOT NULL,
  mode         TEXT NOT NULL,
  username     TEXT NOT NULL,
  avatar_piece TEXT,
  score        INTEGER NOT NULL,
  accuracy     INTEGER,        -- 0–100, nullable
  best_combo   INTEGER,        -- longest streak in the run, nullable
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Leaderboard reads: order by score within a mode/time window.
CREATE INDEX IF NOT EXISTS arcade_scores_mode_score_idx
  ON arcade_scores (mode, score DESC, created_at DESC);

ALTER TABLE arcade_scores ENABLE ROW LEVEL SECURITY;

-- Anyone can read (public leaderboard).
DROP POLICY IF EXISTS "Arcade scores are publicly readable" ON arcade_scores;
CREATE POLICY "Arcade scores are publicly readable"
  ON arcade_scores FOR SELECT
  USING (true);

-- Only the authenticated user can insert their own score.
-- Dropped by supabase/migrations/20261017170000_lock_score_writes.sql — all
-- inserts now go through /api/arcade/score with the service role.
DROP POLICY IF EXISTS "Users can insert own arcade scores" ON arcade_scores;
CREATE POLICY "Users can insert own arcade scores"
  ON arcade_scores FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);
