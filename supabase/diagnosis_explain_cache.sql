-- ============================================================
-- diagnosis_explain_cache.sql — global cache for "Show me why"
-- AI explanations on drill positions.
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- A single (fen, played_san, player_color) tuple deterministically maps
-- to the same engine analysis and therefore the same coaching prose.
-- Cache is GLOBAL (not user-scoped) — the explanation depends only on
-- the position and the move, never on who's looking at it. This means
-- every drill position only ever pays for one Claude call across the
-- entire user base.
--
-- Skips engine analysis too: the endpoint can short-circuit the whole
-- pipeline on a cache hit, saving Stockfish CPU as well as Claude tokens.

CREATE TABLE IF NOT EXISTS diagnosis_explain_cache (
  fen           TEXT NOT NULL,
  played_san    TEXT NOT NULL,
  player_color  TEXT NOT NULL,                -- 'white' | 'black'
  explanation   TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now(),

  PRIMARY KEY (fen, played_san, player_color)
);

-- No RLS — this is shared, anonymous, write-rarely / read-often. Service
-- role accesses it; clients hit it via the /api/diagnosis/explain endpoint.
