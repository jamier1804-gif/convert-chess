-- arcade_sessions: makes arcade leaderboard session tokens single-use.
-- Run in: Supabase Dashboard > SQL Editor.
--
-- The signed token itself (see $lib/server/arcadeToken.ts) only proved
-- "issued by us, for this user+mode, within the last hour" — nothing
-- stopped it being replayed against /api/arcade/score repeatedly with a
-- different fabricated score each time, up to MODE_MAX_SCORE, for the full
-- hour it stayed valid. This table gives each token a row to redeem exactly
-- once: /api/arcade/session inserts one at issuance, /api/arcade/score
-- claims it with an atomic `UPDATE ... WHERE consumed_at IS NULL`, and a
-- second submission with the same token finds zero rows to update.

CREATE TABLE IF NOT EXISTS arcade_sessions (
  jti          TEXT PRIMARY KEY,
  user_id      UUID NOT NULL,
  mode         TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  consumed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS arcade_sessions_created_at_idx ON arcade_sessions (created_at);

ALTER TABLE arcade_sessions ENABLE ROW LEVEL SECURITY;

-- Server only — the service role key bypasses RLS anyway, and this table
-- backs an anti-cheat check, so no anon/authenticated policies are granted.
