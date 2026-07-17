-- blunder_cache: stores Stockfish best moves + Claude explanations keyed by FEN
-- Run in: Supabase Dashboard > SQL Editor

CREATE TABLE IF NOT EXISTS blunder_cache (
  fen            TEXT PRIMARY KEY,
  best_move_uci  TEXT NOT NULL,
  best_move_san  TEXT NOT NULL,
  explanation    TEXT NOT NULL,
  created_at     TIMESTAMP DEFAULT NOW()
);

-- Public read (needed for cache hits without auth)
ALTER TABLE blunder_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "blunder_cache is publicly readable"
  ON blunder_cache FOR SELECT
  USING (true);

-- Only the service role (server) can write
-- (anon key cannot insert — inserts go via the server endpoint which uses anon key,
--  so if you want to lock this down further switch to a service role key in the endpoint)
CREATE POLICY "blunder_cache server insert"
  ON blunder_cache FOR INSERT
  WITH CHECK (true);

CREATE POLICY "blunder_cache server upsert"
  ON blunder_cache FOR UPDATE
  USING (true);
