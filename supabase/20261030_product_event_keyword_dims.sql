-- Adds Google Ads keyword/match-type dimensions (kw, mt) to the anonymous
-- daily product-event counter (see 20261027_aggregate_product_events.sql),
-- so the funnel can be sliced per search term the same way it already is
-- per campaign. Still anonymous and aggregate: a count per
-- (day, event, path, attribution) bucket, no per-visitor rows.
--
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.

ALTER TABLE public.product_event_counts
  ADD COLUMN IF NOT EXISTS kw TEXT NOT NULL DEFAULT '(none)',
  ADD COLUMN IF NOT EXISTS mt TEXT NOT NULL DEFAULT '(none)';

ALTER TABLE public.product_event_counts DROP CONSTRAINT IF EXISTS product_event_counts_pkey;
ALTER TABLE public.product_event_counts
  ADD PRIMARY KEY (day, event, path, affiliate, utm_source, utm_medium, utm_campaign, kw, mt);

-- Adding parameters changes the function's signature, so CREATE OR REPLACE
-- alone would leave the old 6-arg version behind as a separate overload
-- (Postgres resolves overloads by parameter types, not name) — drop it
-- first so there's exactly one increment_product_event again.
DROP FUNCTION IF EXISTS public.increment_product_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.increment_product_event(
  p_event TEXT, p_path TEXT, p_aff TEXT, p_utm_source TEXT, p_utm_medium TEXT, p_utm_campaign TEXT,
  p_kw TEXT DEFAULT '(none)', p_mt TEXT DEFAULT '(none)'
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.product_event_counts
    (day, event, path, affiliate, utm_source, utm_medium, utm_campaign, kw, mt, count)
  VALUES
    ((now() AT TIME ZONE 'utc')::date, p_event, p_path, p_aff, p_utm_source, p_utm_medium, p_utm_campaign, p_kw, p_mt, 1)
  ON CONFLICT (day, event, path, affiliate, utm_source, utm_medium, utm_campaign, kw, mt)
  DO UPDATE SET count = public.product_event_counts.count + 1;
$$;

REVOKE ALL ON FUNCTION public.increment_product_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_product_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;
