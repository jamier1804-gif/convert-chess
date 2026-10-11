-- Funnel measurement: authoritative billing records + one sign-up per account.
-- Run in: Supabase Dashboard > SQL Editor, BEFORE deploying the matching code.
-- (The webhook tolerates the table being missing, but billing reporting stays
-- empty until this has run.)

-- ── billing_events ────────────────────────────────────────────────────────
-- One row per Lemon Squeezy billing event we care about, written by
-- /api/lemonsqueezy/webhook. It exists for financial reporting (new paying
-- customers vs renewals, refunds, trials) on the admin funnel, independent
-- of analytics consent — it is a record of the paid service itself.
--
-- Privacy safeguards:
--  * No names, emails, addresses, card or tax details, and no raw webhook
--    payload — only ids, amounts and what kind of event it was.
--  * Server only: RLS on with no policies, and no grants to anon or
--    authenticated. The service role (webhook + admin API) bypasses RLS.
--  * Deleted with the account (it is in accountDeletionTables.ts) and
--    removed after 24 months by apply_convertchess_retention() below.
--    Lemon Squeezy, as merchant of record, keeps the legal invoice records.
--
-- provider_key ("<event_name>:<resource type>:<resource id>") is unique, so a
-- webhook delivered twice is stored once.

CREATE TABLE IF NOT EXISTS public.billing_events (
  id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  provider_key     TEXT NOT NULL UNIQUE,
  user_id          TEXT NOT NULL,
  kind             TEXT NOT NULL,   -- 'trial_started' | 'subscription_started' | 'payment' | 'refund' | 'payment_failed' | 'cancelled' | 'expired'
  subscription_id  TEXT,
  billing_reason   TEXT,            -- for payments: Lemon Squeezy's 'initial' | 'renewal' | 'updated'
  amount_cents     INTEGER,         -- payments and refunds, in the minor unit of `currency`
  currency         TEXT,
  test_mode        BOOLEAN NOT NULL DEFAULT false,
  occurred_at      TIMESTAMPTZ NOT NULL,
  received_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS billing_events_occurred_idx ON public.billing_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS billing_events_user_idx ON public.billing_events (user_id, occurred_at);

ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.billing_events FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.billing_events TO service_role;

-- ── One sign_up event per account ─────────────────────────────────────────
-- /api/analytics records a server-confirmed `sign_up` the first time a newly
-- created account sends (consented) analytics. This index makes a second one
-- for the same account impossible, so retries can't double-count sign-ups.
CREATE UNIQUE INDEX IF NOT EXISTS analytics_events_one_sign_up_per_user
  ON public.analytics_events (user_id)
  WHERE event = 'sign_up' AND user_id IS NOT NULL;

-- ── Retention: same as before, plus billing_events after 24 months ────────
CREATE OR REPLACE FUNCTION public.apply_convertchess_retention()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM analytics_events WHERE created_at < now() - interval '12 months';
  DELETE FROM lifecycle_emails WHERE created_at < now() - interval '12 months';
  DELETE FROM quota_429s WHERE attempted_at < now() - interval '90 days';
  DELETE FROM arcade_sessions WHERE created_at < now() - interval '30 days';
  DELETE FROM llm_usage WHERE created_at < now() - interval '12 months';
  DELETE FROM billing_events WHERE occurred_at < now() - interval '24 months';
END;
$$;

REVOKE ALL ON FUNCTION public.apply_convertchess_retention() FROM PUBLIC, anon, authenticated;
