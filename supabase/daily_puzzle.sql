-- Tracks aggregate solve stats per puzzle date (no personal data stored here)
CREATE TABLE IF NOT EXISTS daily_puzzle_stats (
  puzzle_date  DATE PRIMARY KEY,
  attempts     INTEGER NOT NULL DEFAULT 0,
  correct      INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE daily_puzzle_stats ENABLE ROW LEVEL SECURITY;

-- Anyone can read stats
CREATE POLICY "Public read daily puzzle stats"
  ON daily_puzzle_stats FOR SELECT
  USING (true);

-- Anyone (anon key) can upsert via the API route
-- Dropped by supabase/migrations/20261017170000_lock_score_writes.sql — no
-- app code writes this table anymore; direct anon writes were an open hole.
CREATE POLICY "API can upsert daily puzzle stats"
  ON daily_puzzle_stats FOR ALL
  USING (true)
  WITH CHECK (true);
