-- Anonymous daily product-event totals plus checkout source attribution.
-- The Supabase CLI is not installed in this workspace, so this migration was
-- named with today's date instead of using `supabase migration new`.

CREATE TABLE IF NOT EXISTS public.product_event_counts (
  day          DATE   NOT NULL,
  event        TEXT   NOT NULL,
  path         TEXT   NOT NULL,
  affiliate    TEXT   NOT NULL DEFAULT '(none)',
  utm_source   TEXT   NOT NULL DEFAULT '(none)',
  utm_medium   TEXT   NOT NULL DEFAULT '(none)',
  utm_campaign TEXT   NOT NULL DEFAULT '(none)',
  count         BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (day, event, path, affiliate, utm_source, utm_medium, utm_campaign)
);

ALTER TABLE public.product_event_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.product_event_counts FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.product_event_counts TO service_role;

CREATE OR REPLACE FUNCTION public.increment_product_event(
  p_event TEXT, p_path TEXT, p_aff TEXT, p_utm_source TEXT, p_utm_medium TEXT, p_utm_campaign TEXT
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.product_event_counts
    (day, event, path, affiliate, utm_source, utm_medium, utm_campaign, count)
  VALUES
    ((now() AT TIME ZONE 'utc')::date, p_event, p_path, p_aff, p_utm_source, p_utm_medium, p_utm_campaign, 1)
  ON CONFLICT (day, event, path, affiliate, utm_source, utm_medium, utm_campaign)
  DO UPDATE SET count = public.product_event_counts.count + 1;
$$;

REVOKE ALL ON FUNCTION public.increment_product_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_product_event(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

ALTER TABLE public.billing_events
  ADD COLUMN IF NOT EXISTS affiliate_code TEXT,
  ADD COLUMN IF NOT EXISTS utm_source TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT,
  ADD COLUMN IF NOT EXISTS utm_term TEXT,
  ADD COLUMN IF NOT EXISTS utm_content TEXT;

CREATE INDEX IF NOT EXISTS billing_events_attribution_idx
  ON public.billing_events (affiliate_code, utm_source, utm_campaign, occurred_at DESC);
