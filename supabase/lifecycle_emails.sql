-- ============================================================
-- lifecycle_emails.sql — send ledger for lifecycle/retention email.
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One row per email actually attempted. `dedupe_key` is UNIQUE so the same
-- logical send (e.g. "trial ending for user X's trial that ends at time T")
-- can never go out twice, even if the cron scan overlaps a previous run or
-- Lemon Squeezy retries a webhook. Service-role only — never touched by
-- clients, so no RLS policies are needed.

CREATE TABLE IF NOT EXISTS lifecycle_emails (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  user_id     TEXT NOT NULL,
  -- 'trial_ending' | 'abandoned_checkout' | 'cancellation_feedback'
  kind        TEXT NOT NULL,
  dedupe_key  TEXT NOT NULL UNIQUE,

  sent        BOOLEAN NOT NULL,   -- false when RESEND_API_KEY wasn't configured — see $lib/server/email.ts
  resend_id   TEXT,               -- Resend's message id, when it actually sent
  meta        JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_lifecycle_emails_user
  ON lifecycle_emails (user_id, kind);
