-- ============================================================
-- analyzed_games.sql — per-user record of which games they've already
-- analyzed via the My Games / game-review flow. Lets the UI badge
-- already-done games so users don't re-burn analysis on the same game.
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================
--
-- The "game_hash" is computed client-side from a few stable PGN fields
-- (white, black, date, result, time control, and the first few characters
-- of the moves). Same game on re-import yields the same hash; collisions
-- across different games are astronomically unlikely thanks to the move
-- slice. The server just stores the opaque string — it never inspects it.

CREATE TABLE IF NOT EXISTS analyzed_games (
  user_id      TEXT NOT NULL,
  game_hash    TEXT NOT NULL,
  analyzed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game_hash)
);

-- Reverse-chronological scans are useful if you ever want a "recently
-- analyzed" list. The PK already covers point lookups by (user, hash).
CREATE INDEX IF NOT EXISTS idx_analyzed_games_user_date
  ON analyzed_games (user_id, analyzed_at DESC);

ALTER TABLE analyzed_games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own analyzed games"
  ON analyzed_games FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users insert own analyzed games"
  ON analyzed_games FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

-- Server endpoints use the service-role key (bypasses RLS) and scope by
-- the authenticated user from requireUser(). Authenticated-role grants
-- are kept for parity in case a future client reads via the anon-key
-- Supabase client.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT ON public.analyzed_games TO authenticated;
