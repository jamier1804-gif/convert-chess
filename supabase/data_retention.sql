-- Application-side retention schedule. Run once in Supabase SQL Editor.
-- It installs a daily cleanup job using Supabase's pg_cron extension.

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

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
END;
$$;

REVOKE ALL ON FUNCTION public.apply_convertchess_retention() FROM PUBLIC, anon, authenticated;

SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname = 'convertchess-data-retention';

SELECT cron.schedule(
  'convertchess-data-retention',
  '17 3 * * *',
  'SELECT public.apply_convertchess_retention();'
);
