-- ============================================================
-- daily_puzzle_solves.sql — per-user daily puzzle solve history
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================
--
-- The existing `daily_puzzle_stats` table records GLOBAL aggregate stats
-- (attempts/correct) per puzzle date, no user identity. To persist a
-- per-user solve streak across devices, we need a separate table keyed by
-- (user_id, puzzle_date). Streaks are derived on read by walking back
-- through consecutive dates ending at today or yesterday.
--
-- Storage cost: one tiny row per user per solved day. Even at 100k DAU
-- across a year that's ~36M rows of three columns — trivial for Postgres.

CREATE TABLE IF NOT EXISTS daily_puzzle_solves (
  user_id      TEXT NOT NULL,
  puzzle_date  DATE NOT NULL,
  solved_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, puzzle_date)
);

-- Reverse-chronological scans are the hot path: "give me this user's last
-- N solves so I can count the streak". The PK already covers (user_id,
-- puzzle_date) so an explicit DESC index isn't strictly required, but it
-- keeps the planner honest on large tables.
CREATE INDEX IF NOT EXISTS idx_daily_puzzle_solves_user_date
  ON daily_puzzle_solves (user_id, puzzle_date DESC);

ALTER TABLE daily_puzzle_solves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own solves"
  ON daily_puzzle_solves FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users insert own solves"
  ON daily_puzzle_solves FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

-- Server endpoints use the service-role key (which bypasses RLS) and scope
-- to the authenticated user from `requireUser()`. Authenticated role grants
-- are kept for parity in case a future client wants to read its own rows
-- through the anon-key Supabase client.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON public.daily_puzzle_solves TO authenticated;
