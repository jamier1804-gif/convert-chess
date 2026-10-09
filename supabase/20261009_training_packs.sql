-- ============================================================================
-- 20261009_training_packs.sql — the weekly personal training pack
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- One row per pack. A player's current pack is their newest row; a new one
-- is built when it's a week old (expires_at). `drills` is the fixed drill
-- list built in the browser from their games, site misses and weakest
-- endgame type (see src/lib/pack/); `results` maps drill id → first attempt.
-- Read and written only by the /api/pack endpoints (service role).

CREATE TABLE IF NOT EXISTS training_packs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL,
  platform    TEXT CHECK (platform IN ('lichess', 'chesscom')),
  username    TEXT,
  speeds      TEXT[] NOT NULL DEFAULT '{}',
  weakness    TEXT NOT NULL,
  drills      JSONB NOT NULL,
  results     JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_training_packs_user_created
  ON training_packs (user_id, created_at DESC);

ALTER TABLE public.training_packs ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.training_packs FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.training_packs TO service_role;
