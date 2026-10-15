-- ============================================================================
-- 20261015_funnel_step_counts_hourly.sql — hourly funnel step totals.
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- Daily totals can't separate "before" from "after" when a change goes live
-- mid-day. increment_funnel_step() now also counts into an hourly table
-- (UTC hour). Same contents as the daily table: step, campaign and a
-- count only, nothing about the visitor. No app code change needed.

CREATE TABLE IF NOT EXISTS funnel_step_counts_hourly (
  hour      TIMESTAMPTZ NOT NULL,
  step      TEXT        NOT NULL,
  campaign  TEXT        NOT NULL DEFAULT '(none)',
  count     BIGINT      NOT NULL DEFAULT 0,
  PRIMARY KEY (hour, step, campaign)
);

ALTER TABLE public.funnel_step_counts_hourly ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.funnel_step_counts_hourly FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.funnel_step_counts_hourly TO service_role;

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

  INSERT INTO funnel_step_counts_hourly (hour, step, campaign, count)
  VALUES (date_trunc('hour', now()), p_step, p_campaign, 1)
  ON CONFLICT (hour, step, campaign)
  DO UPDATE SET count = funnel_step_counts_hourly.count + 1;
$$;

REVOKE ALL ON FUNCTION public.increment_funnel_step(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_funnel_step(TEXT, TEXT) TO service_role;
