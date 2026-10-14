-- ============================================================================
-- 20261014_funnel_step_counts.sql — anonymous daily funnel step totals.
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- One row per (UTC day, step, utm_campaign) holding a count. No visitor,
-- device, account or IP information is stored. Written only through
-- increment_funnel_step() by /api/metrics/step (service role).

CREATE TABLE IF NOT EXISTS funnel_step_counts (
  day       DATE   NOT NULL,
  step      TEXT   NOT NULL,
  campaign  TEXT   NOT NULL DEFAULT '(none)',
  count     BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, step, campaign)
);

ALTER TABLE public.funnel_step_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.funnel_step_counts FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.funnel_step_counts TO service_role;

CREATE OR REPLACE FUNCTION public.increment_funnel_step(p_step TEXT, p_campaign TEXT)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO funnel_step_counts (day, step, campaign, count)
  VALUES ((now() AT TIME ZONE 'utc')::date, p_step, p_campaign, 1)
  ON CONFLICT (day, step, campaign)
  DO UPDATE SET count = funnel_step_counts.count + 1;
$$;

REVOKE ALL ON FUNCTION public.increment_funnel_step(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_funnel_step(TEXT, TEXT) TO service_role;
