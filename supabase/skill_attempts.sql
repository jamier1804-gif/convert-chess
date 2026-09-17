-- ============================================================
-- skill_attempts.sql — authoritative per-attempt log for ConvertChess Skill
-- Ratings.  Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One row per QUALIFYING attempt at a skill-bearing position (currently Safe
-- or Blunder and Position Evaluation). This is the trustworthy source of truth
-- for the profile skill dashboard — the localStorage stat blobs remain the
-- offline/arcade cache, but ratings are computed only from these rows.
--
-- Written ONLY by /api/skill-attempts with the service role, after verifying
-- the caller's bearer token (user_id is taken from the token, NEVER the body).
-- Anonymous clients cannot write here. No RLS policies are needed because no
-- one uses the anon key against this table; reads happen server-side in the
-- aggregate GET handler.
--
-- Dedupe: `previously_seen` is stamped true by the server when the user has
-- already attempted this (game_key, content_id). Rating math counts only
-- first-exposure rows, so replaying the same position never inflates a rating.

CREATE TABLE IF NOT EXISTS skill_attempts (
  id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  occurred_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  user_id         UUID NOT NULL,        -- auth.users.id, stamped from bearer token
  game_key        TEXT NOT NULL,        -- e.g. 'safe-or-blunder'
  skill_key       TEXT NOT NULL,        -- e.g. 'tactical-awareness'
  content_id      TEXT NOT NULL,        -- position/drill id (dedupe key within a game)

  correct         BOOLEAN NOT NULL,
  raw_score       INTEGER,              -- optional game-specific numeric
  difficulty      INTEGER,              -- known numeric difficulty when available
  difficulty_band TEXT,                 -- optional coarse band ('easy'|'medium'|'hard')
  response_ms     INTEGER,              -- optional response time
  previously_seen BOOLEAN NOT NULL DEFAULT false,  -- true = replay; excluded from rating

  meta            JSONB NOT NULL DEFAULT '{}'::jsonb  -- game-specific extras (no PII)
);

-- Dashboard / trend reads: the user's attempts for a skill over time.
CREATE INDEX IF NOT EXISTS idx_skill_attempts_user_skill_time
  ON skill_attempts (user_id, skill_key, occurred_at);

-- Seen-check: has this user already attempted this position?
CREATE INDEX IF NOT EXISTS idx_skill_attempts_user_game_content
  ON skill_attempts (user_id, game_key, content_id);

-- No RLS — service role (via /api/skill-attempts) is the only writer/reader.
