-- ============================================================
-- game_report_cache.sql — cache full game-report Claude outputs
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- Game review uses Sonnet at 2500 max_tokens — meaningful per-call cost.
-- The output is a pure function of (personality, gameContext, moments)
-- so once we've generated a report for a specific input, the next user
-- (or the same user re-opening) reuses it.
--
-- signature is a stable hash of the request body (computed in the
-- endpoint), so identical inputs collide cleanly. Cache is global
-- because the report depends only on the inputs, not the viewer.

CREATE TABLE IF NOT EXISTS game_report_cache (
  signature   TEXT PRIMARY KEY,
  body        JSONB NOT NULL,         -- the parsed Claude response, ready to return
  created_at  TIMESTAMPTZ DEFAULT now()
);
