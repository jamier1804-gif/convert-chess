-- ============================================================
-- llm_usage.sql — per-call telemetry for every Claude request.
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One row per Claude API call. Captures the four token buckets Anthropic
-- bills separately (input, cache-creation, cache-read, output) plus a
-- pre-computed USD estimate so we can run cost-per-user dashboards
-- without re-applying the price table.
--
-- user_id is nullable because some endpoints (chat, explain) historically
-- weren't passed a user id. The endpoints have been updated to send it
-- where available; until then those rows track endpoint-level cost only.

CREATE TABLE IF NOT EXISTS llm_usage (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at            TIMESTAMPTZ DEFAULT now(),

  user_id               TEXT,                   -- nullable; not every call is user-attributable
  endpoint              TEXT NOT NULL,          -- 'narrative' | 'explain' | 'chat' | 'game-report' | 'punish-blunder'
  model                 TEXT NOT NULL,          -- exact model id used

  -- Four token buckets — Anthropic bills each at a different rate.
  input_tokens          INTEGER NOT NULL DEFAULT 0,
  cache_creation_tokens INTEGER NOT NULL DEFAULT 0,
  cache_read_tokens     INTEGER NOT NULL DEFAULT 0,
  output_tokens         INTEGER NOT NULL DEFAULT 0,

  -- Pre-computed cost so SUM(estimated_usd) just works on this column.
  -- Stored as NUMERIC for accuracy at high call volumes.
  estimated_usd         NUMERIC(12, 6) NOT NULL DEFAULT 0,

  -- Cache hit flag — when a CALL itself was short-circuited by our own
  -- DB cache (not Anthropic's prompt cache) and never hit Claude. Lets
  -- us compute hit-rate per endpoint.
  short_circuited       BOOLEAN NOT NULL DEFAULT false,

  success               BOOLEAN NOT NULL DEFAULT true,
  meta                  JSONB NOT NULL DEFAULT '{}'::jsonb   -- bucket, signature, etc.
);

CREATE INDEX IF NOT EXISTS idx_llm_usage_user_time
  ON llm_usage (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_llm_usage_endpoint_time
  ON llm_usage (endpoint, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_llm_usage_created_at
  ON llm_usage (created_at DESC);

-- No RLS — service role writes only; reads are dev/admin only.
