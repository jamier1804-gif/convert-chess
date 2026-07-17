-- ============================================================
-- user_quota_usage.sql — per-user, per-period counters for quota enforcement
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One row per (user, period, endpoint). The quota middleware increments
-- the relevant counter on every paid endpoint call and compares it to the
-- tier's limit before allowing the call through.
--
-- period is a deliberately-loose string so the same table serves daily,
-- weekly, monthly, and "current trial" buckets without schema gymnastics:
--   'd:2026-06-04'  — daily   (one per UTC day)
--   'w:2026-W23'    — weekly  (ISO week)
--   'm:2026-06'     — monthly (one per UTC month)
--   'lifetime'      — never resets (free-tier chat trial, lifetime game review)
--   't:<uuid>'      — current trial period (uuid = trial_started_at hash)
--
-- The endpoint can be anything the middleware tracks; current values:
--   'chat', 'narrative', 'explain', 'game-report', 'punish-blunder',
--   'import', 'drill_attempt'
--
-- Why not just COUNT() llm_usage? Two reasons: (a) llm_usage records the
-- expensive calls, but quotas often gate cheap or short-circuited calls
-- too (e.g. a cache hit on /explain still counts against your daily
-- "explanations viewed" quota); (b) llm_usage is append-only and growing
-- fast — counting it on every request gets slow.

CREATE TABLE IF NOT EXISTS user_quota_usage (
  user_id    TEXT NOT NULL,
  period     TEXT NOT NULL,                       -- see header for formats
  endpoint   TEXT NOT NULL,
  count      INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, period, endpoint)
);

-- Quick "what has user X done lately" lookup for the account page UI.
CREATE INDEX IF NOT EXISTS idx_quota_user_recent
  ON user_quota_usage (user_id, updated_at DESC);

-- ============================================================
-- 429 telemetry — every time we BLOCK a user with a quota response,
-- log it. This is the paywall hit-rate data that tells you which
-- limits are set wrong and which users to email with upgrade nudges.
-- ============================================================

CREATE TABLE IF NOT EXISTS quota_429s (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       TEXT,                             -- nullable for anon hits
  endpoint      TEXT NOT NULL,
  current_tier  TEXT NOT NULL,                    -- 'free' | 'premium' at time of block
  limit_kind    TEXT NOT NULL,                    -- 'lifetime' | 'daily' | 'monthly' etc.
  attempted_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  meta          JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_quota_429s_user_time
  ON quota_429s (user_id, attempted_at DESC);
CREATE INDEX IF NOT EXISTS idx_quota_429s_endpoint_time
  ON quota_429s (endpoint, attempted_at DESC);

-- No RLS — service role writes only; reads are admin-only.
