-- Security hardening applied to production on 2026-10-07 after the Supabase
-- Security Advisor reported server-only tables as exposed through the Data API.
-- Safe to re-run after all referenced tables/functions have been created.

ALTER TABLE public.course_copy_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.move_evals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lifecycle_emails ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE
  public.course_copy_overrides,
  public.custom_levels,
  public.analytics_events,
  public.skill_attempts,
  public.move_evals,
  public.lifecycle_emails
FROM anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.course_copy_overrides,
  public.custom_levels,
  public.analytics_events,
  public.skill_attempts,
  public.move_evals,
  public.lifecycle_emails
TO service_role;

REVOKE ALL PRIVILEGES ON SEQUENCE
  public.analytics_events_id_seq,
  public.skill_attempts_id_seq,
  public.move_evals_id_seq,
  public.lifecycle_emails_id_seq
FROM anon, authenticated;

GRANT USAGE, SELECT ON SEQUENCE
  public.analytics_events_id_seq,
  public.skill_attempts_id_seq,
  public.move_evals_id_seq,
  public.lifecycle_emails_id_seq
TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE USAGE, SELECT, UPDATE ON SEQUENCES FROM anon, authenticated;

-- Quota and account-deletion RPCs are called only by server code using the
-- service role. Fix their search paths and remove the default PUBLIC execute
-- privilege that Postgres gives newly created functions.
ALTER FUNCTION public.increment_quota_if_allowed(text, text, text, integer)
  SET search_path = public;

ALTER FUNCTION public.read_quota(text, text, text)
  SET search_path = public;

REVOKE ALL ON FUNCTION
  public.increment_quota_if_allowed(text, text, text, integer),
  public.read_quota(text, text, text),
  public.delete_account_data(text, text[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.increment_quota_if_allowed(text, text, text, integer),
  public.read_quota(text, text, text),
  public.delete_account_data(text, text[])
TO service_role;
