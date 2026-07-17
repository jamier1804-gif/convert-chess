-- ============================================================
-- analyzed_games_analysis_cache.sql — cache the full analysis result so
-- re-opening a previously-reviewed game is instant instead of re-running
-- Stockfish for 1–3 minutes.
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================
--
-- Stores the per-user Stockfish + heuristic output as a JSON blob keyed
-- by (user_id, game_hash). The blob shape is owned by the client — see
-- ANALYSIS_VERSION + the snapshot built in my-blunders/+page.svelte. If
-- you ever change the analysis pipeline in a way that produces a
-- different shape, bump ANALYSIS_VERSION and old blobs will be ignored
-- (the row stays, just isn't restored — the next analyse run overwrites).

ALTER TABLE analyzed_games
  ADD COLUMN IF NOT EXISTS analysis_blob    JSONB,
  ADD COLUMN IF NOT EXISTS analysis_version SMALLINT,
  ADD COLUMN IF NOT EXISTS cached_at        TIMESTAMPTZ;

-- We don't index analysis_blob — it's only ever read by point lookup on
-- the PK (user_id, game_hash), which already has an index.
