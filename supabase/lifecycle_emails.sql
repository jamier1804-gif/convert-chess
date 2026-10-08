-- ============================================================
-- lifecycle_emails.sql — send ledger for lifecycle/retention email.
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One row per email actually attempted. `dedupe_key` is UNIQUE so the same
-- logical send (e.g. "trial ending for user X's trial that ends at time T")
-- can never go out twice, even if the cron scan overlaps a previous run or
-- Lemon Squeezy retries a webhook. The server reserves this key BEFORE it
-- calls Resend, making the unique constraint an actual concurrency guard.
-- Service-role only — clients must not be able to inspect recipient IDs or
-- delivery metadata.

CREATE TABLE IF NOT EXISTS lifecycle_emails (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  user_id     TEXT NOT NULL,
  -- 'trial_ending' | 'abandoned_checkout' | 'cancellation_feedback' | 'review_due'
  kind        TEXT NOT NULL,
  dedupe_key  TEXT NOT NULL UNIQUE,

  sent        BOOLEAN NOT NULL,   -- false when RESEND_API_KEY wasn't configured — see $lib/server/email.ts
  resend_id   TEXT,               -- Resend's message id, when it actually sent
  meta        JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_lifecycle_emails_user
  ON lifecycle_emails (user_id, kind);

-- This table lives in Supabase's exposed `public` schema. "Only server code
-- uses it" is not an access-control boundary: lock it down explicitly and
-- let the service role bypass RLS for the lifecycle worker.
ALTER TABLE lifecycle_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE lifecycle_emails FROM anon, authenticated;
GRANT ALL ON TABLE lifecycle_emails TO service_role;
GRANT USAGE, SELECT ON SEQUENCE lifecycle_emails_id_seq TO service_role;
