-- analyze_cache: caches the /api/analyze diagnosis pipeline result per
-- platform+username so two people (or one person re-analyzing) within the
-- TTL don't re-pull Lichess/Chess.com games and re-run the diagnosis.
-- Run in: Supabase Dashboard > SQL Editor.
--
-- Stores the FULL (unscoped, max-limit) AccountAnalysis; /api/analyze slices
-- sweepCandidates down per the caller's tier after reading the cache, so one
-- cached row serves both free and Premium callers correctly.

CREATE TABLE IF NOT EXISTS analyze_cache (
  platform    TEXT NOT NULL,
  username    TEXT NOT NULL,
  result      JSONB NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (platform, username)
);

ALTER TABLE analyze_cache ENABLE ROW LEVEL SECURITY;

-- Server only (service role key bypasses RLS anyway; no anon policies needed
-- since /api/analyze always reads/writes via the service role client).
