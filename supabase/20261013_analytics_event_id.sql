-- Analytics delivery: per-event id so a retried batch is stored once.
-- Run in: Supabase Dashboard > SQL Editor, BEFORE deploying the matching code.
-- (The ingest endpoint falls back to plain inserts while this is missing, so
-- deploying first loses nothing — retries just aren't de-duplicated yet.)
--
-- The browser gives every event a random id (crypto.randomUUID) when it is
-- recorded. It identifies the event, not the person: it is new for every
-- event and is not derived from the device or browser. /api/analytics upserts
-- on it with ON CONFLICT DO NOTHING, so a batch that was stored but whose
-- response never reached the browser can be safely sent again.
--
-- Existing rows keep event_id NULL; NULLs never conflict with each other.
-- Historical data is not modified.

ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS event_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS analytics_events_event_id_key
  ON public.analytics_events (event_id);

-- Make the Data API see the new column straight away (Supabase usually does
-- this on its own after DDL; harmless to repeat).
NOTIFY pgrst, 'reload schema';

-- Check (expect: 1 row, is_unique = true, rows_with_id = 0 right after running):
--   SELECT i.indisunique AS is_unique,
--          (SELECT count(*) FROM public.analytics_events WHERE event_id IS NOT NULL) AS rows_with_id
--   FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
--   WHERE c.relname = 'analytics_events_event_id_key';
