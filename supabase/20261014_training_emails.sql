-- ============================================================================
-- 20261014_training_emails.sql — unsubscribe flag for free-account training
-- emails (welcome + one come-back nudge). Run in: Supabase Dashboard > SQL
-- Editor. Safe to re-run.
-- ============================================================================
--
-- Soft opt-in: no row, or training_emails = true, means the account may get
-- them; the signed unsubscribe link in every email writes false. Read and
-- written only by server endpoints (service role). Creates the table too in
-- case 20261008_email_preferences.sql was never run.

CREATE TABLE IF NOT EXISTS email_preferences (
  user_id           TEXT PRIMARY KEY,
  review_reminders  BOOLEAN NOT NULL DEFAULT false,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE email_preferences
  ADD COLUMN IF NOT EXISTS training_emails BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.email_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.email_preferences FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.email_preferences TO service_role;
