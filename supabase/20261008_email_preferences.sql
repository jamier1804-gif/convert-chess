-- ============================================================================
-- 20261008_email_preferences.sql — opt-in email preferences
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- Engagement email is opt-in only: no row (or review_reminders = false)
-- means no "reviews due" email. Turned on from the /review page, turned off
-- there or by the signed unsubscribe link in every reminder. Read and written
-- only by server endpoints (service role).

CREATE TABLE IF NOT EXISTS email_preferences (
  user_id           TEXT PRIMARY KEY,
  review_reminders  BOOLEAN NOT NULL DEFAULT false,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_preferences_review_reminders
  ON email_preferences (review_reminders) WHERE review_reminders;

ALTER TABLE public.email_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.email_preferences FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.email_preferences TO service_role;
